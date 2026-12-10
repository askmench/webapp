-- Mench ledger: test scenario. Run on an empty scratch database, never on production:
--   psql -d scratch -f db/schema.sql -f db/schema.test.sql
-- It writes a small conversation, edits a post, voids a link and a post, takes content down,
-- rebuilds the caches and checks they come back identical.
-- The last block must be refused eleven times, and the ledger must be unchanged afterwards.
\set ON_ERROR_STOP on
\pset pager off
-- types and people (ids 1, 2, 3, ...). The first chain names itself.
SELECT mench.append(1, 1, 1, p_value => E'@users\n@\nUsers\nType of every user chain');            -- 1
SELECT mench.append(1, 1, 1, p_value => E'@posts\n#\nPosts\nType of every post chain');            -- 2
SELECT mench.append(1, 1, 1, p_value => E'@MENCH\nM\nMench\nHome domain');                         -- 3
SELECT mench.append(3, 3, 1, p_value => E'@Next\n#\nNext\nPlain # reference');                     -- 4
SELECT mench.append(3, 3, 1, p_value => E'@Mention\n@\nMention\nPlain @ reference');               -- 5
SELECT mench.append(3, 3, 1, p_value => E'@SingleChoice\n1\nSingle Choice\nReader picks one');     -- 6
SELECT mench.append(3, 3, 1, p_value => E'@start\n>\nStart\nReader started a conversation');       -- 7
SELECT mench.append(3, 3, 1, p_value => E'@Choose\n?\nChoose\nReader chose a next post');          -- 8
SELECT mench.append(3, 3, 1, p_value => E'@Include\n+\nInclude\nPuts a user under a user');        -- 9
SELECT mench.append(3, 3, 1, p_value => E'@chainvoid\nx\nVoid\nCancels a chain');                  -- 10
SELECT mench.append(3, 3, 1, p_value => E'@EmailAddress\ne\nEmail Address\nProfile field');        -- 11
SELECT mench.append(3, 3, 1, p_value => E'@ada\nA\nAda\nWrites conversations');                    -- 12
SELECT mench.append(3, 3, 1, p_value => E'@ben\nB\nBen\nReads them');                              -- 13
-- a small conversation by @ada: root -> a, b ; a -> c
SELECT mench.append(3, 12, 2, p_value => E'#JoinCamp\nJoining our camp\nPick what fits you.');     -- 14
SELECT mench.append(3, 12, 2, p_value => E'#Builder\nI want to build');                            -- 15
SELECT mench.append(3, 12, 2, p_value => E'#Guest\nI want to visit');                              -- 16
SELECT mench.append(3, 12, 2, p_value => E'#BuildWeek\nBuild week starts on the 20th');            -- 17
SELECT mench.append(3, 12, 5, p_post_in => 14, p_user_in => 6, p_num => 0);                         -- 18 mention @SingleChoice
SELECT mench.append(3, 12, 4, p_post_in => 14, p_post_out => 15, p_num => 1);                       -- 19
SELECT mench.append(3, 12, 4, p_post_in => 14, p_post_out => 16, p_num => 2);                       -- 20
SELECT mench.append(3, 12, 4, p_post_in => 15, p_post_out => 17, p_num => 0);                       -- 21
-- @ben reads it, and has a private profile field (ciphertext, with a blind index in num)
SELECT mench.append(3, 13, 7, p_user_in => 13, p_post_in => 14);                                    -- 22 start
SELECT mench.append(3, 13, 8, p_user_in => 13, p_post_in => 14, p_post_out => 15);                  -- 23 choose
SELECT mench.append(3, 13, 9, p_user_in => 11, p_user_out => 13, p_value => 'enc:1:bm9uY2U:Y2lwaGVydGV4dA', p_num => 8246132901);  -- 24
SELECT mench.append(3, 3, 1, p_value => E'@Instagram\nI\nInstagram\nAnother platform on the network') AS scope_user;
SELECT mench.append(3, 3, 1, p_value => E'@Instagram.dusty_lantern.camp\nDL\nDusty Lantern\n') AS scoped_user;
\echo '== caches =='
SELECT id, handle, cover, name FROM mench.users WHERE id >= 12 ORDER BY id;
SELECT id, version, hashtag, split_part(body, E'\n', 1) AS title, stats FROM mench.posts ORDER BY id;
SELECT count(*) AS live_links FROM mench.links;
-- edit a post (same id, new version), remove a link, void a whole post
SELECT mench.append(3, 12, 2, p_post_in => 15, p_voids => 15, p_value => E'#Builder\nI want to build things') AS new_version;
SELECT mench.append(3, 12, 10, p_voids => 20) AS void_link;
SELECT mench.append(3, 12, 10, p_voids => 16) AS void_post;
\echo '== after edit and voids: #Guest is gone from the cache, #Builder kept its id =='
SELECT id, version, hashtag, split_part(body, E'\n', 1) AS title FROM mench.posts ORDER BY id;
SELECT count(*) AS live_links FROM mench.links;
\echo '== the tree from #JoinCamp, one query =='
SELECT t.depth, p.hashtag FROM mench.tree(14, ARRAY[4]::bigint[]) t JOIN mench.posts p ON p.id = t.id ORDER BY t.depth, t.num;
\echo '== the feed is "posts that mention a user": here, posts mentioning @SingleChoice =='
SELECT p.hashtag FROM mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.user_in = 6 ORDER BY l.post_in DESC;
\echo '== takedown: content gone, name kept, the receipt says why =='
SELECT mench.takedown(17, 3, 10, 'test takedown') AS receipt;
SELECT id, version, hashtag, body FROM mench.posts WHERE id = 17;
SELECT value FROM mench.chains WHERE voids = 17 AND num_nonnulls(user_in, user_out, post_in, post_out) = 0;
\echo '== rebuild the caches from the ledger alone =='
CREATE TEMP TABLE before AS SELECT
  (SELECT md5(string_agg(u::text, '|' ORDER BY id)) FROM mench.users u) AS users,
  (SELECT md5(string_agg(p::text, '|' ORDER BY id)) FROM mench.posts p) AS posts,
  (SELECT md5(string_agg(l::text, '|' ORDER BY id)) FROM mench.links l) AS links;
SELECT mench.rebuild() AS chains_replayed;
SELECT b.users = (SELECT md5(string_agg(u::text, '|' ORDER BY id)) FROM mench.users u) AS users_same,
       b.posts = (SELECT md5(string_agg(p::text, '|' ORDER BY id)) FROM mench.posts p) AS posts_same,
       b.links = (SELECT md5(string_agg(l::text, '|' ORDER BY id)) FROM mench.links l) AS links_same FROM before b;
\set ON_ERROR_STOP off
\echo '== each of these must be refused =='
UPDATE mench.chains SET creator = 99 WHERE id = 14;
UPDATE mench.chains SET value = E'#Edited\nIn place' WHERE id = 14;            -- a value is never rewritten (only a sealed one was written back, once)
DELETE FROM mench.chains WHERE id = 14;
SELECT mench.append(3, 12, 4, p_post_out => 14);                         -- one slot that is not a node
SELECT mench.append(3, 12, 10);                                          -- no slots and nothing to void
SELECT mench.append(3, 3, 1, p_value => E'@ADA\nA\nImpostor\n');         -- handle taken, whatever the case
SELECT mench.append(3, 12, 2, p_value => E'#12345\nAll digits');         -- a name needs a letter
SELECT mench.append(3, 12, 4, p_post_in => 14, p_post_out => 16);        -- #Guest was voided
SELECT mench.append(3, 12, 999, p_post_in => 14, p_post_out => 15);      -- no such type
SELECT mench.append(3, 3, 1, p_value => E'@Instagram.\nx\nx\n');          -- a scoped handle cannot end in a dot
SELECT mench.append(3, 3, 1, p_value => E'@bad_name\nx\nx\n');            -- underscores only after a scope
\echo '== ledger unchanged by the failures =='
SELECT count(*) AS chains FROM mench.chains;
