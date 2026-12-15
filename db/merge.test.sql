-- Mench ledger: a user merged into another (mench.project). Run on an empty scratch database, never on production:
--   psql -d scratch -f db/schema.sql -f db/merge.test.sql
-- Two users, @ana and @anna, are the same person. @anna wrote a post and made a user; both are under @Guests; members
-- follow each. A link from @anna to @ana that voids @anna's own version merges her into @ana. The caches must then say
-- @ana wrote everything @anna wrote, every link that named @anna names @ana, @ana is counted for both, and a rebuild of the
-- caches from the chains must come back to exactly the same.
\set ON_ERROR_STOP on
\pset pager off
SELECT mench.append(1, 1, 1, p_value => E'@users\n@\nUsers\nType of every user chain');            -- 1
SELECT mench.append(1, 1, 1, p_value => E'@posts\n#\nPosts\nType of every post chain');            -- 2
SELECT mench.append(1, 1, 1, p_value => E'@MENCH\nM\nMench\nHome domain');                         -- 3
SELECT mench.append(3, 3, 1, p_value => E'@Mention\n@\nMention\nPlain @ reference');               -- 4
SELECT mench.append(3, 3, 1, p_value => E'@Include\n+\nInclude\nPuts a user under a user');        -- 5
SELECT mench.append(3, 3, 1, p_value => E'@Follow\nF\nFollow\nA member follows a user');           -- 6
SELECT mench.append(3, 3, 1, p_value => E'@chainvoid\nx\nVoid\nCancels a chain');                  -- 7
SELECT mench.append(3, 3, 1, p_value => E'@MergedInto\nm\nMerged Into\nA user merged into another');  -- 8
SELECT mench.append(3, 3, 1, p_value => E'@Guests\nG\nGuests\nEveryone who stayed');               -- 9
SELECT mench.append(3, 3, 1, p_value => E'@ana\nA\nAna\nStayed in May');                           -- 10  kept
SELECT mench.append(3, 3, 1, p_value => E'@anna\nA\nAnna\nStayed in June');                        -- 11  merged away
SELECT mench.append(3, 3, 1, p_value => E'@bo\nB\nBo\nA member');                                  -- 12
SELECT mench.append(3, 3, 1, p_value => E'@cy\nC\nCy\nA member');                                  -- 13
SELECT mench.append(3, 11, 1, p_value => E'@annasdog\nD\nAnna''s dog\nMade by @anna');            -- 14  a user @anna made
SELECT mench.append(3, 11, 2, p_value => E'#AnnaReview\nLoved it\n@12 was a great host');          -- 15  a post @anna wrote
SELECT mench.append(3, 11, 4, p_post_in => 15, p_user_in => 12, p_num => 0);                        -- 16  it mentions @bo
SELECT mench.append(3, 12, 2, p_value => E'#BoNote\nWelcome @11');                                 -- 17  a post that mentions @anna
SELECT mench.append(3, 12, 4, p_post_in => 17, p_user_in => 11, p_num => 0);                        -- 18
SELECT mench.append(3, 3, 5, p_user_in => 9, p_user_out => 10, p_num => 1);                         -- 19  @ana under @Guests
SELECT mench.append(3, 3, 5, p_user_in => 9, p_user_out => 11, p_num => 2);                         -- 20  @anna under @Guests
SELECT mench.append(3, 12, 6, p_user_in => 10, p_user_out => 12);                                   -- 21  @bo follows @ana
SELECT mench.append(3, 13, 6, p_user_in => 11, p_user_out => 13);                                   -- 22  @cy follows @anna
SELECT mench.append(3, 11, 6, p_user_in => 13, p_user_out => 11);                                   -- 23  @anna follows @cy
SELECT mench.append(3, 3, 5, p_user_in => 11, p_user_out => 14, p_value => 'her dog');             -- 24  @annasdog under @anna

\echo '== before: @ana and @anna =='
SELECT id, handle, stats FROM mench.users WHERE id IN (10, 11) ORDER BY id;

-- the app voids the duplicate first (@anna under @Guests: @ana is there already), then merges
SELECT mench.append(3, 3, 7, p_voids => 20);                                                        -- 25
SELECT mench.append(3, 3, 8, p_user_in => 11, p_user_out => 10, p_value => '@anna merged into @ana', p_voids => 11);   -- 26

\echo '== after =='
SELECT id, handle, creator, stats FROM mench.users WHERE id IN (10, 11, 14) ORDER BY id;
SELECT id, hashtag, creator FROM mench.posts ORDER BY id;
SELECT id, type, creator, user_in, user_out, post_in, post_out, value FROM mench.links ORDER BY id;

DO $$
DECLARE n bigint;
BEGIN
  IF EXISTS (SELECT 1 FROM mench.users WHERE id = 11) THEN RAISE EXCEPTION '@anna is still a user'; END IF;
  IF (SELECT creator FROM mench.posts WHERE id = 15) <> 10 THEN RAISE EXCEPTION 'her post is not @ana''s'; END IF;
  IF (SELECT creator FROM mench.users WHERE id = 14) <> 10 THEN RAISE EXCEPTION 'the user she made is not @ana''s'; END IF;
  IF EXISTS (SELECT 1 FROM mench.links WHERE 11 IN (creator, user_in, user_out)) THEN RAISE EXCEPTION 'a link still names @anna'; END IF;
  IF EXISTS (SELECT 1 FROM mench.links WHERE id = 26) THEN RAISE EXCEPTION 'the merge is a record, not a link'; END IF;
  IF (SELECT user_in FROM mench.links WHERE id = 18) <> 10 THEN RAISE EXCEPTION 'the mention of @anna does not name @ana'; END IF;
  IF (SELECT user_in FROM mench.links WHERE id = 22) <> 10 THEN RAISE EXCEPTION '@cy does not follow @ana'; END IF;
  IF (SELECT (creator, user_out) FROM mench.links WHERE id = 23) <> (10::bigint, 10::bigint) THEN RAISE EXCEPTION '@anna''s follow is not @ana''s'; END IF;
  -- counted on @ana: two followers (6), her dog under her (5)
  IF (SELECT stats FROM mench.users WHERE id = 10) <> '{"5": 1, "6": 2}'::jsonb THEN RAISE EXCEPTION 'counts on @ana: %', (SELECT stats FROM mench.users WHERE id = 10); END IF;
  IF (SELECT stats FROM mench.users WHERE id = 9) <> '{"5": 1}'::jsonb THEN RAISE EXCEPTION 'counts on @Guests: %', (SELECT stats FROM mench.users WHERE id = 9); END IF;
  -- a chain cannot name @anna any more
  BEGIN
    PERFORM mench.append(3, 12, 6, p_user_in => 11, p_user_out => 12);
    RAISE EXCEPTION 'a link to @anna was written';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'user 11 does not exist%' THEN RAISE; END IF;
  END;
  -- @cy unfollows: the follow it wrote to @anna is taken away, and counted off @ana
  PERFORM mench.append(3, 13, 7, p_voids => 22);
  IF (SELECT stats FROM mench.users WHERE id = 10) <> '{"5": 1, "6": 1}'::jsonb THEN RAISE EXCEPTION 'after the unfollow, counts on @ana: %', (SELECT stats FROM mench.users WHERE id = 10); END IF;
  -- the value of a moved link changed: a new version of the chain, now naming @ana
  PERFORM mench.append(3, 10, 5, p_user_in => 10, p_user_out => 14, p_value => 'our dog', p_voids => 24);
  IF (SELECT count(*) FROM mench.links WHERE user_out = 14) <> 1 OR (SELECT value FROM mench.links WHERE user_out = 14) <> 'our dog' THEN RAISE EXCEPTION 'the dog''s link'; END IF;
  RAISE NOTICE 'merge: every check passed';
END $$;

\echo '== rebuild: the caches come back the same from the chains =='
CREATE TEMP TABLE u0 AS SELECT * FROM mench.users;
CREATE TEMP TABLE p0 AS SELECT * FROM mench.posts;
CREATE TEMP TABLE l0 AS SELECT * FROM mench.links;
SELECT mench.rebuild() AS chains;
DO $$
BEGIN
  IF EXISTS ((SELECT * FROM u0 EXCEPT SELECT * FROM mench.users) UNION ALL (SELECT * FROM mench.users EXCEPT SELECT * FROM u0)) THEN RAISE EXCEPTION 'users differ after the rebuild'; END IF;
  IF EXISTS ((SELECT * FROM p0 EXCEPT SELECT * FROM mench.posts) UNION ALL (SELECT * FROM mench.posts EXCEPT SELECT * FROM p0)) THEN RAISE EXCEPTION 'posts differ after the rebuild'; END IF;
  IF EXISTS ((SELECT * FROM l0 EXCEPT SELECT * FROM mench.links) UNION ALL (SELECT * FROM mench.links EXCEPT SELECT * FROM l0)) THEN RAISE EXCEPTION 'links differ after the rebuild'; END IF;
  RAISE NOTICE 'rebuild: identical';
END $$;
