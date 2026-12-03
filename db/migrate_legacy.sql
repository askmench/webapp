-- Mench: migrate the 2017-2026 ledger (public.ideachains, public.posts, public.users) into the new one.
-- Run in a database that holds those three tables and db/schema.sql:
--   psql -d <db> -f db/schema.sql -f db/migrate_legacy.sql
-- Every chain is re-entered through mench.append(), so every hash is computed from scratch.
-- Nothing in the three old tables is changed.
-- Emails and phone numbers arrive as they were. db/seal_contacts.js seals them afterwards, with the site's own keys,
-- and recomputes the hashes: run it (or start the server once) before the ledger is shown to anyone.
\set ON_ERROR_STOP on
\pset pager off
SET client_min_messages = warning;
SET mench.bulk = 'on';

-- 1. What is carried over ----------------------------------------------------
-- Type 44176 is left behind entirely: cached pages, bug-report logs and login codes.
CREATE TEMP TABLE src AS
SELECT c.chainid AS id, c.chaintime AT TIME ZONE 'America/Los_Angeles' AS time,
       c.chainuserdomain AS domain, c.chainusercreator AS creator, c.chainusertype AS type,
       nullif(c.chainuserinput, 0) AS user_in, nullif(c.chainuseroutput, 0) AS user_out,
       nullif(c.chainpostinput, 0) AS post_in, nullif(c.chainpostoutput, 0) AS post_out,
       nullif(c.chainkey, 0) AS num, c.chainvalue AS value, nullif(c.chainvoid, 0) AS old_void, NULL::bigint AS voids
FROM public.ideachains c WHERE c.chainusertype <> 44176;
CREATE UNIQUE INDEX ON src (id);
CREATE INDEX ON src (old_void) WHERE old_void IS NOT NULL;

-- Posts: the posts table decides which posts exist. Post chains for anything else are orphans (no links, never shown).
DELETE FROM src s WHERE s.type = 12273 AND NOT EXISTS (SELECT 1 FROM public.posts p WHERE p.postid = s.post_in);
-- A post chain names its author in the user slot; in the new ledger the author is the chain's creator.
UPDATE src SET creator = coalesce(user_in, creator), user_in = NULL WHERE type = 12273;
-- The newest live chain of a post takes its name from the posts table; a name with no letter gets a 'Post' prefix.
WITH tag AS (
  SELECT s.id, CASE WHEN t.raw ~ '^[A-Za-z0-9]{1,55}$' THEN t.raw ELSE p.posthashtag END AS name,
         CASE WHEN strpos(s.value, E'\n') > 0 THEN substr(s.value, strpos(s.value, E'\n')) ELSE '' END AS rest
  FROM src s JOIN public.posts p ON p.postid = s.post_in
  CROSS JOIN LATERAL (SELECT CASE WHEN s.old_void IS NULL THEN p.posthashtag ELSE substr(split_part(coalesce(s.value, ''), E'\n', 1), 2) END AS raw) t
  WHERE s.type = 12273)
UPDATE src s SET value = '#' || left(CASE WHEN tag.name ~ '[A-Za-z]' THEN tag.name ELSE 'Post' || tag.name END, 55) || tag.rest FROM tag WHERE tag.id = s.id;

-- Posts the posts table still shows but whose chains the old ledger lost: write them again from the table,
-- under their own id, with every name in the text turned back into an id as the ledger stores it.
CREATE FUNCTION pg_temp.to_ids(txt text) RETURNS text LANGUAGE plpgsql AS $f$
DECLARE m text[]; id bigint;
BEGIN
  FOR m IN SELECT DISTINCT regexp_matches(txt, '([@#])([A-Za-z0-9]{1,55})', 'g') LOOP
    CONTINUE WHEN m[2] !~ '[A-Za-z]';
    IF m[1] = '#' THEN SELECT postid INTO id FROM public.posts WHERE lower(posthashtag) = lower(m[2]) AND postvoid = 0 LIMIT 1;
    ELSE SELECT userid INTO id FROM public.users WHERE lower(userhandle) = lower(m[2]) AND uservoid = 0 LIMIT 1; END IF;
    CONTINUE WHEN id IS NULL;
    txt := regexp_replace(txt, '(^|[^A-Za-z0-9/&=])' || m[1] || m[2] || '(?![A-Za-z0-9])', '\1' || m[1] || id, 'g');
  END LOOP;
  RETURN txt;
END $f$;
INSERT INTO src (id, time, domain, creator, type, post_in, value)
SELECT p.postid, coalesce(p.posttime, now()::timestamp) AT TIME ZONE 'America/Los_Angeles', 2738, coalesce(nullif(p.postcreator, 0), 2738), 12273, p.postid,
       '#' || left(CASE WHEN p.posthashtag ~ '[A-Za-z]' THEN p.posthashtag ELSE 'Post' || p.posthashtag END, 55) || E'\n' || pg_temp.to_ids(replace(coalesce(p.postmessageraw, ''), E'\r', ''))
FROM public.posts p
WHERE p.postvoid = 0 AND NOT EXISTS (SELECT 1 FROM src s WHERE s.type = 12273 AND s.post_in = p.postid) AND NOT EXISTS (SELECT 1 FROM src s WHERE s.id = p.postid);

-- Users: most old user chains hold no handle line, so every user chain is rebuilt as @handle, cover, title, bio.
-- The newest live chain takes all four from the users table; older versions keep what their own value says.
WITH parts AS (
  SELECT s.id, s.user_in, s.old_void, u.userhandle, u.usercover, u.username, u.userbio,
         (s.value ~ '^@[A-Za-z0-9]{1,55}(\n|$)') AS has_handle, string_to_array(coalesce(s.value, ''), E'\n') AS l
  FROM src s LEFT JOIN public.users u ON u.userid = s.user_in WHERE s.type = 12274)
UPDATE src s SET value = '@' ||
    CASE WHEN p.old_void IS NULL AND p.userhandle IS NOT NULL THEN p.userhandle WHEN p.has_handle THEN substr(p.l[1], 2) ELSE coalesce(p.userhandle, 'User' || p.user_in) END || E'\n' ||
    replace(coalesce(CASE WHEN p.old_void IS NULL THEN p.usercover WHEN p.has_handle THEN p.l[3] END, ''), E'\n', ' ') || E'\n' ||
    replace(coalesce(CASE WHEN p.old_void IS NULL THEN p.username WHEN p.has_handle THEN p.l[2] ELSE p.l[1] END, ''), E'\n', ' ') ||
    coalesce(E'\n' || nullif(CASE WHEN p.old_void IS NULL THEN p.userbio WHEN p.has_handle THEN array_to_string(p.l[4:], E'\n') END, ''), '')
FROM parts p WHERE p.id = s.id;

-- Emails and texts: the fact stays, the body does not. A delivery with no post names the sending domain.
UPDATE src SET value = NULL, user_out = CASE WHEN user_out IS NULL AND post_in IS NULL AND post_out IS NULL THEN domain ELSE user_out END WHERE type IN (29399, 27676);
-- Service credentials kept as settings never enter the new ledger.
UPDATE src SET value = NULL WHERE type = 4230 AND (user_in IN (30859, 30860, 44354, 44355) OR user_out IN (30859, 30860, 44354, 44355));

-- Shapes the new ledger cannot hold: no slots without being a void, or one slot without being a user or a post.
DELETE FROM src WHERE type <> 44395 AND (
     num_nonnulls(user_in, user_out, post_in, post_out) = 0
  OR (num_nonnulls(user_in, user_out, post_in, post_out) = 1 AND NOT ((type = 12274 AND user_in IS NOT NULL) OR (type = 12273 AND post_in IS NOT NULL))));

-- 2. Voids --------------------------------------------------------------------
-- Old: the voided row names the later chain that replaced it. New: the later chain names what it voids.
UPDATE src n SET voids = t.id FROM src t WHERE t.old_void = n.id AND t.type <> 44395;
-- A user or post chain "replaced" by a chain of a different user or post was really removed: void it at the end instead.
INSERT INTO src (id, time, domain, creator, type, voids)
SELECT (SELECT max(id) FROM src) + row_number() OVER (ORDER BY t.id), n.time, t.domain, t.creator, 44395, t.id
FROM src t JOIN src n ON n.voids = t.id
WHERE t.type IN (12273, 12274) AND n.type = t.type AND coalesce(n.user_in, n.post_in) <> coalesce(t.user_in, t.post_in);
UPDATE src n SET voids = NULL FROM src t WHERE n.voids = t.id AND n.type <> 44395 AND t.type IN (12273, 12274) AND n.type = t.type AND coalesce(n.user_in, n.post_in) <> coalesce(t.user_in, t.post_in);
UPDATE src SET voids = old_void WHERE type = 44395 AND old_void IS NOT NULL;
DELETE FROM src v WHERE v.type = 44395 AND NOT EXISTS (SELECT 1 FROM src t WHERE t.id = v.voids);      -- its target was left behind
-- A carried-over row whose voiding chain was not: write the void it is owed, under that chain's id.
INSERT INTO src (id, time, domain, creator, type, voids)
SELECT t.old_void, t.time, t.domain, t.creator, 44395, t.id FROM src t
WHERE t.type <> 44395 AND t.old_void IS NOT NULL AND NOT EXISTS (SELECT 1 FROM src n WHERE n.id = t.old_void);

SELECT count(*) AS chains_to_write, count(*) FILTER (WHERE type = 44395) AS voids, count(*) FILTER (WHERE voids IS NOT NULL AND type <> 44395) AS replacements FROM src;

-- 3. Re-enter every chain, in order ---------------------------------------------
DROP INDEX mench.users_handle; DROP INDEX mench.posts_hashtag;           -- names were not unique through history; checked again below
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM src ORDER BY id LOOP
    PERFORM mench.append(r.domain, r.creator, r.type, r.user_in, r.user_out, r.post_in, r.post_out, r.num, r.value, r.voids, r.id, r.time);
  END LOOP;
END $$;
SELECT setval('mench.chains_id_seq', (SELECT max(id) FROM mench.chains));
SELECT mench.recount();
CREATE UNIQUE INDEX users_handle ON mench.users (lower(handle));
CREATE UNIQUE INDEX posts_hashtag ON mench.posts (lower(hashtag));
RESET mench.bulk;
ANALYZE;

-- 4. Proof ---------------------------------------------------------------------
SELECT * FROM mench.verify();                       -- every hash recomputed: bad must be 0
SELECT (SELECT count(*) FROM mench.chains) AS chains, (SELECT count(*) FROM mench.users) AS users, (SELECT count(*) FROM public.users WHERE uservoid = 0) AS users_before,
       (SELECT count(*) FROM mench.posts) AS posts, (SELECT count(*) FROM public.posts WHERE postvoid = 0) AS posts_before, (SELECT count(*) FROM mench.links) AS links;
SELECT (SELECT count(*) FROM mench.users n FULL JOIN (SELECT userid FROM public.users WHERE uservoid = 0) o ON o.userid = n.id WHERE n.id IS NULL OR o.userid IS NULL) AS users_not_matching,
       (SELECT count(*) FROM mench.posts n FULL JOIN (SELECT postid FROM public.posts WHERE postvoid = 0) o ON o.postid = n.id WHERE n.id IS NULL OR o.postid IS NULL) AS posts_not_matching;
