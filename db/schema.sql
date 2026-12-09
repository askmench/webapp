-- ============================================================================
-- Mench ledger: the append-only chain and its three caches     PostgreSQL 14+ (tested on 16)
--
--   mench.chains   the ledger          13 columns   append-only, the only source of truth
--   mench.users    cache of @users      8 columns   live users only
--   mench.posts    cache of #posts      6 columns   live posts only
--   mench.links    cache of links       9 columns   live links only
--   mench.keyring  the keys             2 columns   the one thing a chain cannot hold
--
-- The database knows nothing about types. Kind, limits and settings are read
-- from the type tree by the application, exactly as the memory cache does today.
-- The database only knows the shape of a chain, which is visible in its slots:
--
--   no slots, voids set ............ void
--   user_in only, value '@...' ..... a user (new, or a new version)
--   post_in only, value '#...' ..... a post (new, or a new version)
--   two or more slots .............. a link
--
-- Everything is written through mench.append(). The caches can be dropped and
-- rebuilt from the ledger at any time with mench.rebuild().
-- ============================================================================

CREATE SCHEMA mench;

-- ---------------------------------------------------------------------------
-- 1. THE LEDGER
-- ---------------------------------------------------------------------------
-- Fixed-width columns first, so rows carry no padding.
CREATE TABLE mench.chains (
  id        bigint       PRIMARY KEY,      -- chainid
  time      timestamptz  NOT NULL,         -- chaintime, now UTC to the microsecond
  domain    bigint       NOT NULL,         -- chainuserdomain
  creator   bigint       NOT NULL,         -- chainusercreator
  type      bigint       NOT NULL,         -- chainusertype
  user_in   bigint,                        -- chainuserinput
  user_out  bigint,                        -- chainuseroutput
  post_in   bigint,                        -- chainpostinput
  post_out  bigint,                        -- chainpostoutput
  num       bigint,                        -- chainkey
  voids     bigint,                        -- chainvoid, written once on the NEW chain: the chain it replaces or cancels
  hash      bytea        NOT NULL,         -- chainhash, SHA-256. chainprevious is gone: it always equalled the hash of the row before
  value     text,                          -- chainvalue, the only content column

  CONSTRAINT chains_shape CHECK (
       (num_nonnulls(user_in, user_out, post_in, post_out) = 0 AND voids IS NOT NULL)
    OR (num_nonnulls(user_in, user_out, post_in, post_out) = 1 AND user_in IS NOT NULL AND left(value, 1) = '@')
    OR (num_nonnulls(user_in, user_out, post_in, post_out) = 1 AND post_in IS NOT NULL AND left(value, 1) = '#')
    OR  num_nonnulls(user_in, user_out, post_in, post_out) >= 2)
);
CREATE SEQUENCE mench.chains_id_seq OWNED BY mench.chains.id;

-- The site's pages read the caches, not the ledger, so for them it carries three small partial indexes.
CREATE INDEX chains_voids ON mench.chains (voids) WHERE voids IS NOT NULL;                                    -- what replaced or cancelled a chain
CREATE INDEX chains_user  ON mench.chains (user_in, id) WHERE user_out IS NULL AND post_in IS NULL;           -- every version of a user
CREATE INDEX chains_post  ON mench.chains (post_in, id) WHERE user_in IS NULL AND post_out IS NULL;           -- every version of a post
-- One page does read the ledger itself: /history lists every chain for administrators, newest first, narrowed as they ask.
-- A list narrowed by type, creator, domain or time is read from an index that ends with the chain id, already in order,
-- however rare or old its chains are. The four places where a chain names a user or a post have a plain index each:
-- those chains are gathered first and put in order after. The last one serves the order "longest values first".
-- The server creates the same indexes at its start if they are missing and, where the database offers pg_trgm,
-- one more for the words inside values (chains_value_like).
CREATE INDEX chains_type     ON mench.chains (type, id);
CREATE INDEX chains_creator  ON mench.chains (creator, id);
CREATE INDEX chains_domain   ON mench.chains (domain, id);
CREATE INDEX chains_time     ON mench.chains (time, id);
CREATE INDEX chains_user_in  ON mench.chains (user_in)  WHERE user_in  IS NOT NULL;
CREATE INDEX chains_user_out ON mench.chains (user_out) WHERE user_out IS NOT NULL;
CREATE INDEX chains_post_in  ON mench.chains (post_in)  WHERE post_in  IS NOT NULL;
CREATE INDEX chains_post_out ON mench.chains (post_out) WHERE post_out IS NOT NULL;
CREATE INDEX chains_size     ON mench.chains (octet_length(value), id) WHERE value IS NOT NULL;
CREATE INDEX chains_old_name ON mench.chains (lower(left(split_part(value, E'\n', 1), 130))) WHERE type IN (12273, 12274);   -- the name each chain of a user or a post was written under: an old handle or hashtag still leads to it

-- Append-only. The single sanctioned edit is blanking a value (mench.takedown).
CREATE FUNCTION mench.chains_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.value IS NULL AND (to_jsonb(NEW) - 'value') = (to_jsonb(OLD) - 'value') THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'mench.chains is append-only';
END $$;
CREATE TRIGGER chains_guard BEFORE UPDATE OR DELETE ON mench.chains FOR EACH ROW EXECUTE FUNCTION mench.chains_guard();

-- ---------------------------------------------------------------------------
-- 2. THE HASH
-- ---------------------------------------------------------------------------
-- hash = sha256( hex(hash of the chain before) + "\n" + line )
-- line = id|time|domain|creator|type|user_in|user_out|post_in|post_out|num|voids|vhash
--        time = microseconds since 1970-01-01 UTC · NULL = empty · vhash = hex(sha256(value)) or empty
-- The first chain follows 64 zeros. Hashing the value on its own lets it be blanked later.
CREATE FUNCTION mench.value_hash(value text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN value IS NULL THEN '' ELSE encode(sha256(convert_to(value, 'UTF8')), 'hex') END
$$;
CREATE FUNCTION mench.chain_hash(before bytea, c mench.chains, vhash text) RETURNS bytea LANGUAGE sql IMMUTABLE AS $$
  SELECT sha256(convert_to(encode(coalesce(before, decode(repeat('00', 32), 'hex')), 'hex') || E'\n' || concat_ws('|',
    c.id, (extract(epoch FROM c.time) * 1000000)::bigint, c.domain, c.creator, c.type,
    coalesce(c.user_in::text, ''), coalesce(c.user_out::text, ''), coalesce(c.post_in::text, ''), coalesce(c.post_out::text, ''),
    coalesce(c.num::text, ''), coalesce(c.voids::text, ''), vhash), 'UTF8'))
$$;

-- ---------------------------------------------------------------------------
-- 3. THE THREE CACHES   (live rows only: a voided user, post or link is deleted)
-- ---------------------------------------------------------------------------
CREATE TABLE mench.users (
  id       bigint PRIMARY KEY,            -- the chain that created the user
  version  bigint NOT NULL,               -- the chain holding the current version
  creator  bigint NOT NULL,
  handle   varchar(120),                  -- 'shervin' on Mench, or 'Instagram.shervin' for a user of another platform
  name     text,                          -- the title line
  cover    text,
  bio      text,
  stats    jsonb NOT NULL DEFAULT '{}',   -- live links under this user, counted by type
  CONSTRAINT users_handle_ok CHECK (handle ~ '^[A-Za-z0-9]{1,55}(\.[A-Za-z0-9_]+(\.[A-Za-z0-9_]+)*)?$' AND handle ~ '[A-Za-z]')
) WITH (fillfactor = 85);
CREATE UNIQUE INDEX users_handle ON mench.users (lower(handle));

CREATE TABLE mench.posts (
  id       bigint PRIMARY KEY,
  version  bigint NOT NULL,
  creator  bigint NOT NULL,
  hashtag  varchar(55),
  body     text,                          -- the message, references stored as ids. Its first line is the title
  stats    jsonb NOT NULL DEFAULT '{}',   -- live links pointing at this post, counted by type
  CONSTRAINT posts_hashtag_ok CHECK (hashtag ~ '^[A-Za-z0-9]{1,55}$' AND hashtag ~ '[A-Za-z]')
) WITH (fillfactor = 85);
CREATE UNIQUE INDEX posts_hashtag ON mench.posts (lower(hashtag));
CREATE INDEX posts_creator ON mench.posts (creator, id DESC);                              -- a profile's posts, newest first

CREATE TABLE mench.links (
  id        bigint PRIMARY KEY,           -- = chains.id
  type      bigint NOT NULL,
  creator   bigint NOT NULL,
  user_in   bigint,
  user_out  bigint,
  post_in   bigint,
  post_out  bigint,
  num       bigint,
  value     text
);
-- six indexes, one per question
CREATE INDEX links_of_post   ON mench.links (post_in, type, num)  WHERE post_in  IS NOT NULL;  -- a post's references, settings, next posts and viewers
CREATE INDEX links_to_post   ON mench.links (post_out, type)      WHERE post_out IS NOT NULL;  -- what leads to a post: parents, replies, choices
CREATE INDEX links_user_post ON mench.links (user_in, post_in DESC) WHERE user_in IS NOT NULL; -- what a reader has viewed; posts that mention a user (the feed is "mentions @start")
CREATE INDEX links_member    ON mench.links (user_out, user_in)   WHERE user_out IS NOT NULL;  -- is this user under that user; everything a user is under
CREATE INDEX links_under     ON mench.links (user_in, num)        WHERE user_out IS NOT NULL;  -- everyone under a user; find a user by a blind index (email, API key)
CREATE INDEX links_by        ON mench.links (creator, id DESC);                                -- the links a user made, newest first (the server creates it at its start if it is missing)

-- Search, on PostgreSQL's own text indexes. mench.words() gives the words inside a name ("AtlasCamp2025" is "atlas camp 2025").
-- It is used inside two of the indexes, so its definition must not change once they exist.
-- The server creates the same function and indexes at its start if they are missing, and, where the database offers pg_trgm,
-- three more for names spelled nearly the same (users_handle_like, users_name_like, posts_hashtag_like).
CREATE FUNCTION mench.words(name text) RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE AS
$f$ SELECT lower(regexp_replace(regexp_replace(regexp_replace(coalesce($1, ''), '([a-z0-9])([A-Z])', '\1 \2', 'g'), '([A-Z])([A-Z][a-z])', '\1 \2', 'g'), '([A-Za-z])([0-9])', '\1 \2', 'g')) $f$;
CREATE INDEX users_name_search ON mench.users USING gin (to_tsvector('simple', mench.words(handle) || ' ' || lower(handle) || ' ' || coalesce(name, '')));   -- a user by handle or name
CREATE INDEX users_bio_search  ON mench.users USING gin (to_tsvector('simple', coalesce(bio, '')));                                                         -- a user by the words of their bio
CREATE INDEX posts_name_search ON mench.posts USING gin (to_tsvector('simple', mench.words(hashtag) || ' ' || lower(hashtag) || ' ' ||                      -- a post by hashtag or title: the title is its
  coalesce(btrim(substring(left(body, 4000) from '(?n)^(?![ \t]*[-+!?:;.,|=_~^*]?[@#][0-9]+(?![A-Za-z0-9]))[ \t]*([^ \t\n].*)$'), E' \t\r'), '')));        -- first line of text that is not a reference by id
CREATE INDEX posts_text_search ON mench.posts USING gin (to_tsvector('simple', coalesce(body, '')));                                                        -- a post by the words in it

-- ---------------------------------------------------------------------------
-- 4. PROJECTION: ledger -> caches
-- ---------------------------------------------------------------------------
CREATE FUNCTION mench.bump(stats jsonb, type bigint, delta int) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN coalesce((stats ->> type::text)::bigint, 0) + delta > 0
              THEN jsonb_set(stats, ARRAY[type::text], to_jsonb(coalesce((stats ->> type::text)::bigint, 0) + delta))
              ELSE stats - type::text END
$$;
-- a link is counted on the node it points at: the user above, the post viewed or mentioned in, the post replied to
CREATE FUNCTION mench.count_link(l mench.chains, delta int) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF l.post_in IS NULL AND l.post_out IS NULL THEN
    UPDATE mench.users SET stats = mench.bump(stats, l.type, delta) WHERE id = l.user_in;
  ELSIF l.user_in IS NULL AND l.user_out IS NULL THEN
    UPDATE mench.posts SET stats = mench.bump(stats, l.type, delta) WHERE id = l.post_out;
  ELSE
    UPDATE mench.posts SET stats = mench.bump(stats, l.type, delta) WHERE id = coalesce(l.post_in, l.post_out);
  END IF;
END $$;

CREATE FUNCTION mench.project(c mench.chains) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  t     mench.chains;                                   -- the chain this one voids, if any
  slots int := num_nonnulls(c.user_in, c.user_out, c.post_in, c.post_out);
  live  boolean := coalesce(current_setting('mench.bulk', true), '') <> 'on';
  lines text[];
BEGIN
  IF c.voids IS NOT NULL THEN
    SELECT * INTO STRICT t FROM mench.chains WHERE id = c.voids;
    IF num_nonnulls(t.user_in, t.user_out, t.post_in, t.post_out) >= 2 THEN
      DELETE FROM mench.links WHERE id = t.id;
      IF FOUND AND live THEN PERFORM mench.count_link(t, -1); END IF;
    ELSIF slots = 0 AND t.user_in IS NOT NULL THEN DELETE FROM mench.users WHERE id = t.user_in AND version = t.id;
    ELSIF slots = 0 AND t.post_in IS NOT NULL THEN DELETE FROM mench.posts WHERE id = t.post_in AND version = t.id;
    END IF;
  END IF;

  IF slots = 1 AND c.user_in IS NOT NULL THEN            -- value: @handle \n cover \n title \n bio...
    lines := string_to_array(c.value, E'\n');
    INSERT INTO mench.users (id, version, creator, handle, name, cover, bio)
    VALUES (c.user_in, c.id, c.creator, substr(lines[1], 2), lines[3], lines[2], nullif(array_to_string(lines[4:], E'\n'), ''))
    ON CONFLICT (id) DO UPDATE SET version = excluded.version, handle = excluded.handle, name = excluded.name, cover = excluded.cover, bio = excluded.bio;
  ELSIF slots = 1 THEN                                   -- value: #hashtag \n message...
    INSERT INTO mench.posts (id, version, creator, hashtag, body)
    VALUES (c.post_in, c.id, c.creator, substr(split_part(c.value, E'\n', 1), 2), nullif(substr(c.value, strpos(c.value, E'\n') + 1), c.value))
    ON CONFLICT (id) DO UPDATE SET version = excluded.version, hashtag = excluded.hashtag, body = excluded.body;
  ELSIF slots >= 2 THEN
    INSERT INTO mench.links (id, type, creator, user_in, user_out, post_in, post_out, num, value)
    VALUES (c.id, c.type, c.creator, c.user_in, c.user_out, c.post_in, c.post_out, c.num, c.value);
    IF live THEN PERFORM mench.count_link(c, 1); END IF;
  END IF;
END $$;

-- every counter recomputed in one pass (after a bulk load or a rebuild)
CREATE FUNCTION mench.recount() RETURNS void LANGUAGE sql AS $$
  UPDATE mench.posts p SET stats = coalesce(s.j, '{}') FROM mench.posts q LEFT JOIN (
    SELECT post, jsonb_object_agg(type::text, n) AS j FROM (
      SELECT CASE WHEN user_in IS NULL AND user_out IS NULL THEN post_out ELSE coalesce(post_in, post_out) END AS post, type, count(*) AS n
      FROM mench.links WHERE post_in IS NOT NULL OR post_out IS NOT NULL GROUP BY 1, 2) x GROUP BY 1) s ON s.post = q.id
  WHERE p.id = q.id;
  UPDATE mench.users u SET stats = coalesce(s.j, '{}') FROM mench.users q LEFT JOIN (
    SELECT user_in, jsonb_object_agg(type::text, n) AS j FROM (
      SELECT user_in, type, count(*) AS n FROM mench.links WHERE post_in IS NULL AND post_out IS NULL GROUP BY 1, 2) x GROUP BY 1) s ON s.user_in = q.id
  WHERE u.id = q.id;
$$;

-- ---------------------------------------------------------------------------
-- 5. THE ONLY WRITE PATH
-- ---------------------------------------------------------------------------
-- New user or post:  append(domain, creator, type, p_value => '@handle...' or '#hashtag...')
-- Edit one:          the same, with its id in p_user_in or p_post_in and p_voids => its current version
-- New link:          append(domain, creator, type, two or more slots, p_num, p_value)
-- Change a link:     the new link with p_voids => the old one
-- Remove anything:   append(domain, creator, <void type>, p_voids => the chain)
-- Replaying today's ledger: pass p_id and p_time in id order, SET mench.bulk = 'on', finish with mench.recount().
CREATE FUNCTION mench.append(
  p_domain  bigint, p_creator bigint, p_type bigint,
  p_user_in bigint DEFAULT NULL, p_user_out bigint DEFAULT NULL,
  p_post_in bigint DEFAULT NULL, p_post_out bigint DEFAULT NULL,
  p_num     bigint DEFAULT NULL, p_value    text   DEFAULT NULL, p_voids bigint DEFAULT NULL,
  p_id      bigint DEFAULT NULL, p_time timestamptz DEFAULT NULL
) RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE
  c mench.chains; before bytea;
BEGIN
  PERFORM pg_advisory_xact_lock(64167);                 -- one writer at a time, held until commit
  SELECT hash INTO before FROM mench.chains ORDER BY id DESC LIMIT 1;

  c.id   := coalesce(p_id, nextval('mench.chains_id_seq'));
  c.time := date_trunc('microseconds', coalesce(p_time, clock_timestamp()));
  c.domain := p_domain; c.creator := p_creator; c.type := p_type;
  c.user_in := p_user_in; c.user_out := p_user_out; c.post_in := p_post_in; c.post_out := p_post_out;
  c.num := p_num; c.voids := p_voids; c.value := p_value;

  -- a new node points at itself, so nothing is ever patched after insert
  IF num_nonnulls(c.user_in, c.user_out, c.post_in, c.post_out) = 0 AND c.voids IS NULL THEN
    IF left(c.value, 1) = '@' THEN c.user_in := c.id; ELSIF left(c.value, 1) = '#' THEN c.post_in := c.id; END IF;
  END IF;

  -- everything a live chain names must exist (the first chain names itself)
  IF coalesce(current_setting('mench.bulk', true), '') <> 'on' THEN
    IF c.type <> c.id AND NOT EXISTS (SELECT 1 FROM mench.users WHERE id = c.type) THEN RAISE EXCEPTION 'type % is not a user', c.type; END IF;
    IF c.creator <> c.id AND NOT EXISTS (SELECT 1 FROM mench.users WHERE id = c.creator) THEN RAISE EXCEPTION 'creator % is not a user', c.creator; END IF;
    IF c.user_in  IS NOT NULL AND c.user_in <> c.id AND NOT EXISTS (SELECT 1 FROM mench.users WHERE id = c.user_in)  THEN RAISE EXCEPTION 'user % does not exist', c.user_in;  END IF;
    IF c.user_out IS NOT NULL AND NOT EXISTS (SELECT 1 FROM mench.users WHERE id = c.user_out) THEN RAISE EXCEPTION 'user % does not exist', c.user_out; END IF;
    IF c.post_in  IS NOT NULL AND c.post_in <> c.id AND NOT EXISTS (SELECT 1 FROM mench.posts WHERE id = c.post_in)  THEN RAISE EXCEPTION 'post % does not exist', c.post_in;  END IF;
    IF c.post_out IS NOT NULL AND NOT EXISTS (SELECT 1 FROM mench.posts WHERE id = c.post_out) THEN RAISE EXCEPTION 'post % does not exist', c.post_out; END IF;
    IF c.voids    IS NOT NULL AND NOT EXISTS (SELECT 1 FROM mench.chains WHERE id = c.voids)   THEN RAISE EXCEPTION 'chain % does not exist', c.voids;   END IF;
  END IF;

  c.hash := mench.chain_hash(before, c, mench.value_hash(c.value));
  INSERT INTO mench.chains SELECT c.*;
  PERFORM mench.project(c);
  RETURN c.id;
END $$;

-- Remove content, keep the proof: a receipt chain holds the fingerprint, then the value is blanked.
-- A live user or post keeps its name: an emptied version is appended first.
CREATE FUNCTION mench.takedown(p_chain bigint, p_creator bigint, p_type bigint, p_reason text DEFAULT NULL)
RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE t mench.chains; receipt bigint;
BEGIN
  SELECT * INTO STRICT t FROM mench.chains WHERE id = p_chain;
  IF t.value IS NULL THEN RETURN NULL; END IF;
  IF EXISTS (SELECT 1 FROM mench.posts WHERE version = t.id) THEN
    PERFORM mench.append(t.domain, t.creator, t.type, p_post_in => t.post_in, p_voids => t.id, p_value => split_part(t.value, E'\n', 1));
  ELSIF EXISTS (SELECT 1 FROM mench.users WHERE version = t.id) THEN
    PERFORM mench.append(t.domain, t.creator, t.type, p_user_in => t.user_in, p_voids => t.id, p_value => split_part(t.value, E'\n', 1));
  END IF;
  receipt := mench.append(t.domain, p_creator, p_type, p_voids => t.id, p_value => mench.value_hash(t.value) || coalesce(E'\n' || p_reason, ''));
  UPDATE mench.chains SET value = NULL WHERE id = t.id;
  RETURN receipt;
END $$;

-- ---------------------------------------------------------------------------
-- 6. READS AND CHECKS
-- ---------------------------------------------------------------------------
-- A whole conversation in one round trip. p_types = the idea types that sequence posts.
CREATE FUNCTION mench.tree(p_root bigint, p_types bigint[], p_max_depth int DEFAULT 64)
RETURNS TABLE (id bigint, parent bigint, depth int, num bigint) LANGUAGE sql STABLE AS $$
  WITH RECURSIVE t AS (
    SELECT p_root AS id, NULL::bigint AS parent, 0 AS depth, NULL::bigint AS num, ARRAY[p_root] AS path
    UNION ALL
    SELECT l.post_out, t.id, t.depth + 1, l.num, t.path || l.post_out
    FROM t JOIN mench.links l ON l.post_in = t.id AND l.type = ANY (p_types) AND l.post_out IS NOT NULL
    WHERE l.post_out <> ALL (t.path) AND t.depth < p_max_depth
  )
  SELECT id, parent, depth, num FROM t
$$;

-- Recompute every hash against the chain before it. A blanked value is checked against its takedown receipt.
CREATE FUNCTION mench.verify() RETURNS TABLE (chains bigint, bad bigint) LANGUAGE sql STABLE AS $$
  SELECT count(*), count(*) FILTER (WHERE (s.c).hash <> mench.chain_hash(s.before, s.c, coalesce(
      (SELECT left(r.value, 64) FROM mench.chains r
        WHERE (s.c).value IS NULL AND r.voids = (s.c).id AND r.value ~ '^[0-9a-f]{64}'
          AND num_nonnulls(r.user_in, r.user_out, r.post_in, r.post_out) = 0 ORDER BY r.id LIMIT 1),
      mench.value_hash((s.c).value))))
  FROM (SELECT x AS c, lag(x.hash) OVER (ORDER BY x.id) AS before FROM mench.chains x) s
$$;

-- The ledger as a person reads it. Ids are the names of things and never change, so they have gaps:
-- position counts every chain from 1, and previous is the hash each chain was built on (the first follows 64 zeros).
CREATE VIEW mench.ledger AS
  SELECT row_number() OVER (ORDER BY id) AS position, id, time, domain, creator, type, user_in, user_out, post_in, post_out, num, voids,
         encode(coalesce(lag(hash) OVER (ORDER BY id), decode(repeat('00', 32), 'hex')), 'hex') AS previous, encode(hash, 'hex') AS hash, value
    FROM mench.chains;

-- Empty the three caches and rebuild them from the ledger alone.
CREATE FUNCTION mench.rebuild() RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE c mench.chains; n bigint := 0;
BEGIN
  PERFORM pg_advisory_xact_lock(64167);
  PERFORM set_config('mench.bulk', 'on', true);
  TRUNCATE mench.users, mench.posts, mench.links;
  FOR c IN SELECT * FROM mench.chains ORDER BY id LOOP PERFORM mench.project(c); n := n + 1; END LOOP;
  PERFORM mench.recount();
  PERFORM set_config('mench.bulk', 'off', true);
  RETURN n;
END $$;

-- ---------------------------------------------------------------------------
-- 7. THE KEYRING
-- ---------------------------------------------------------------------------
-- Row 0 is the site key, locked with a secret the host keeps outside the database (MENCH_SECRET).
-- Every other row is one person's key, locked with the site key. Values that must stay private
-- (an email, a phone number, a service credential) are sealed with it before they reach
-- mench.append(), so the ledger holds only ciphertext, with a blind index in num. See seal.js.
-- Deleting a row here erases that person's private values for good. No chain changes.
CREATE TABLE mench.keyring (
  user_id bigint PRIMARY KEY,
  key     bytea  NOT NULL
);
