-- ============================================================================
-- Mench ledger: the append-only chain and its three caches     PostgreSQL 14+ (tested on 16)
--
--   mench.chains   the ledger          13 columns   append-only, the only source of truth
--   mench.users    cache of @users      8 columns   live users only
--   mench.posts    cache of #posts      6 columns   live posts only
--   mench.links    cache of links       9 columns   live links only
--
-- The one secret, the site key, is not in the database: it is the setting MENCH_SITE_KEY (sitekey.js).
--
-- Every value is written as it reads: nothing is encrypted and nothing is hashed. The
-- database is private to whoever runs it; it is not published, so there is nothing to prove to anyone.
--
-- A chain is one of four things. Its slots show which, and its type has to say the same (mench.typed):
--
--   no slots, voids set ............ a void        type 44395 (Void)
--   user_in only, value '@...' ..... a user (new, or a new version)      type 12274 (Sources)
--   post_in only, value '#...' ..... a post (new, or a new version)      type 12273 (Notes)
--   two or more slots .............. a link        a type that stands under one of the four kinds of link:
--                                                  32292 (Follows), 31777 (Views), 13550 (Mentions), 4486 (Ideas)
--   user_in and user_out only, voids the user_in's own version .... that user merged into the other (see mench.project)
--
-- Nothing else is written, and a type is neither removed nor taken out of its kind while a chain of it stands: what stands
-- of it is voided first. What a type means, its limits and its settings are read from the type tree by the application.
--
-- Everything is written through mench.append(), or mench.append_via() which also names the app a chain
-- was written through. The caches can be dropped and rebuilt from the ledger at any time with mench.rebuild().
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
  value     text,                          -- chainvalue, the only content column, as it reads
  app       bigint       NOT NULL DEFAULT 0,  -- chainapp: the app the chain was written through, a user under @apps: the page or the window
                                           -- its writer was in, or the job that ran. 0: none, or a chain older than this column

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
CREATE INDEX chains_app      ON mench.chains (app, id) WHERE app <> 0;                                         -- the chains written through an app, in order: its views, and what was done in it
CREATE INDEX chains_old_name ON mench.chains (lower(left(split_part(value, E'\n', 1), 130))) WHERE type IN (12273, 12274);   -- the name each chain of a user or a post was written under: an old handle or hashtag still leads to it

-- Append-only. One edit is sanctioned, and it changes the value alone: blanking it (mench.takedown).
CREATE FUNCTION mench.chains_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND (to_jsonb(NEW) - 'value') = (to_jsonb(OLD) - 'value')
     AND NEW.value IS NULL THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'mench.chains is append-only';
END $$;
CREATE TRIGGER chains_guard BEFORE UPDATE OR DELETE ON mench.chains FOR EACH ROW EXECUTE FUNCTION mench.chains_guard();

-- A chain inserted with no word of its app has none
CREATE FUNCTION mench.chains_app() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.app := 0;
  RETURN NEW;
END $$;
CREATE TRIGGER chains_app BEFORE INSERT ON mench.chains FOR EACH ROW WHEN (NEW.app IS NULL) EXECUTE FUNCTION mench.chains_app();

-- ---------------------------------------------------------------------------
-- 2. THE THREE CACHES   (live rows only: a voided user, post or link is deleted)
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
CREATE INDEX links_by        ON mench.links (creator, id DESC);                                -- the links a user made, newest first
CREATE INDEX links_contact   ON mench.links (user_in, value)       WHERE user_in IN (3288, 4783) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL;  -- a member by an email or a phone number (@EmailAddress, @Phone)
CREATE INDEX links_dated     ON mench.links (left(value, 10), post_in) WHERE user_out IS NULL AND post_out IS NULL AND value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}';  -- the links whose value is a date, by their day, for the calendar

-- Search, on PostgreSQL's own text indexes. mench.words() gives the words inside a name ("AtlasCamp2025" is "atlas camp 2025").
-- It is used inside two of the indexes, so its definition must not change once they exist.
-- (What a database lacks of all these indexes is made at the server's start: db/keep.js.)
CREATE FUNCTION mench.words(name text) RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE AS
$f$ SELECT lower(regexp_replace(regexp_replace(regexp_replace(coalesce($1, ''), '([a-z0-9])([A-Z])', '\1 \2', 'g'), '([A-Z])([A-Z][a-z])', '\1 \2', 'g'), '([A-Za-z])([0-9])', '\1 \2', 'g')) $f$;
CREATE INDEX users_name_search ON mench.users USING gin (to_tsvector('simple', mench.words(handle) || ' ' || lower(handle) || ' ' || coalesce(name, '')));   -- a user by handle or name
CREATE INDEX users_bio_search  ON mench.users USING gin (to_tsvector('simple', coalesce(bio, '')));                                                         -- a user by the words of their bio
CREATE INDEX posts_name_search ON mench.posts USING gin (to_tsvector('simple', mench.words(hashtag) || ' ' || lower(hashtag) || ' ' ||                      -- a post by hashtag or title: the title is its
  coalesce(btrim(substring(left(body, 4000) from '(?n)^(?![ \t]*[-+!?:;.,|=_~^*]?[@#][0-9]+(?![A-Za-z0-9]))[ \t]*([^ \t\n].*)$'), E' \t\r'), '')));        -- first line of text that is not a reference by id
CREATE INDEX posts_text_search ON mench.posts USING gin (to_tsvector('simple', coalesce(body, '')));                                                        -- a post by the words in it
-- names spelled nearly the same, and any words of a chain: by an extension the database may or may not offer
DO $do$ DECLARE at text; BEGIN
  BEGIN CREATE EXTENSION IF NOT EXISTS pg_trgm; EXCEPTION WHEN OTHERS THEN BEGIN CREATE EXTENSION IF NOT EXISTS pg_trgm SCHEMA mench; EXCEPTION WHEN OTHERS THEN RETURN; END; END;
  SELECT n.nspname INTO at FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace WHERE e.extname = 'pg_trgm';
  EXECUTE format('CREATE INDEX users_handle_like ON mench.users USING gin (lower(handle) %I.gin_trgm_ops)', at);
  EXECUTE format('CREATE INDEX users_name_like ON mench.users USING gin (lower(coalesce(name, '''')) %I.gin_trgm_ops)', at);
  EXECUTE format('CREATE INDEX posts_hashtag_like ON mench.posts USING gin (lower(hashtag) %I.gin_trgm_ops)', at);
  EXECUTE format('CREATE INDEX chains_value_like ON mench.chains USING gin (lower(value) %I.gin_trgm_ops) WHERE value IS NOT NULL AND left(value, 6) <> ''enc:1:''', at);
END $do$;

-- ---------------------------------------------------------------------------
-- 3. PROJECTION: ledger -> caches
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
  l     mench.links;                                    -- the link it took away, as the cache held it
  slots int := num_nonnulls(c.user_in, c.user_out, c.post_in, c.post_out);
  live  boolean := coalesce(current_setting('mench.bulk', true), '') <> 'on';
  lines text[];
  merged boolean := false;
BEGIN
  IF c.voids IS NOT NULL THEN
    SELECT * INTO STRICT t FROM mench.chains WHERE id = c.voids;
    IF num_nonnulls(t.user_in, t.user_out, t.post_in, t.post_out) >= 2 THEN
      DELETE FROM mench.links WHERE id = t.id RETURNING * INTO l;
      -- counted off the node it names in the cache, which a merge may have changed since the chain was written
      IF FOUND AND live THEN
        t.type := l.type; t.user_in := l.user_in; t.user_out := l.user_out; t.post_in := l.post_in; t.post_out := l.post_out;
        PERFORM mench.count_link(t, -1);
      END IF;
    ELSIF slots = 0 AND t.user_in IS NOT NULL THEN DELETE FROM mench.users WHERE id = t.user_in AND version = t.id;
    ELSIF slots = 0 AND t.post_in IS NOT NULL THEN DELETE FROM mench.posts WHERE id = t.post_in AND version = t.id;
    -- A user merged into another: a link from the user to another user, and nothing else, that
    -- voids the user's own version. The user ends there, and the other one is what it was: every user, post and link it
    -- wrote reads as written by the other, and every link that named it names the other. The chains keep what they said;
    -- the caches say who it is now, and mench.rebuild() comes to the same by reading this chain in its place.
    ELSIF slots = 2 AND c.post_in IS NULL AND c.post_out IS NULL AND c.user_in = t.user_in AND c.user_out <> c.user_in
          AND num_nonnulls(t.user_in, t.user_out, t.post_in, t.post_out) = 1 AND t.user_in IS NOT NULL THEN
      merged := true;
      DELETE FROM mench.users WHERE id = c.user_in;
      UPDATE mench.users SET creator = c.user_out WHERE creator = c.user_in;
      UPDATE mench.posts SET creator = c.user_out WHERE creator = c.user_in;
      UPDATE mench.links SET creator = c.user_out WHERE creator = c.user_in;
      UPDATE mench.links SET user_in = c.user_out WHERE user_in = c.user_in;
      UPDATE mench.links SET user_out = c.user_out WHERE user_out = c.user_in;
      IF live THEN                                        -- what was counted on the user is counted on the other now
        UPDATE mench.users SET stats = coalesce((SELECT jsonb_object_agg(x.type::text, x.n) FROM (SELECT type, count(*) AS n FROM mench.links
          WHERE user_in = c.user_out AND post_in IS NULL AND post_out IS NULL GROUP BY 1) x), '{}') WHERE id = c.user_out;
      END IF;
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
  ELSIF slots >= 2 AND NOT merged THEN                   -- a merge is a record on the ledger, not a link of the caches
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
-- 4. THE ONLY WRITE PATH
-- ---------------------------------------------------------------------------
-- Whether links are of this type: a user placed (type 4230, Include) under one of the four kinds
CREATE FUNCTION mench.kinded(t bigint) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM mench.links WHERE user_out = $1 AND user_in IN (32292, 31777, 13550, 4486) AND type = 4230 AND post_in IS NULL AND post_out IS NULL)
$$;
-- Whether a chain's type says what the chain is. The first link of a ledger is the one that places Include itself
CREATE FUNCTION mench.typed(c mench.chains) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT CASE num_nonnulls(c.user_in, c.user_out, c.post_in, c.post_out)
    WHEN 0 THEN c.type = 44395
    WHEN 1 THEN c.type = CASE WHEN c.user_in IS NULL THEN 12273 ELSE 12274 END
    ELSE mench.kinded(c.type) OR (c.type = 4230 AND c.user_in = 32292 AND c.user_out = 4230) END
$$;
-- Whether a chain of this type stands: one that nothing voids. Looked for from the newest back, which finds one at once
CREATE FUNCTION mench.carried(t bigint) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM (SELECT c.id FROM mench.chains c WHERE c.type = $1 AND NOT EXISTS (SELECT 1 FROM mench.chains v WHERE v.voids = c.id) ORDER BY c.id DESC LIMIT 1) x)
$$;
-- Every type that a link that stands is of, and whether it stands under one of the four kinds, as each of them has to. The
-- types are read one after the other from the index, never chain by chain
CREATE FUNCTION mench.types_carried() RETURNS TABLE (type bigint, ok boolean) LANGUAGE sql STABLE AS $$
  WITH RECURSIVE t AS (SELECT min(c.type) AS type FROM mench.chains c
    UNION ALL SELECT (SELECT min(c.type) FROM mench.chains c WHERE c.type > t.type) FROM t WHERE t.type IS NOT NULL)
  SELECT t.type, mench.kinded(t.type) FROM t WHERE t.type NOT IN (12273, 12274, 44395) AND mench.carried(t.type)
$$;

-- New user or post:  append(domain, creator, type, p_value => '@handle...' or '#hashtag...')
-- Edit one:          the same, with its id in p_user_in or p_post_in and p_voids => its current version
-- New link:          append(domain, creator, type, two or more slots, p_num, p_value)
-- Change a link:     the new link with p_voids => the old one
-- Remove anything:   append(domain, creator, <void type>, p_voids => the chain)
-- Replaying today's ledger: pass p_id and p_time in id order, SET mench.bulk = 'on', finish with mench.recount().
--
-- Through an app:    append_via(app, domain, creator, type, ...) is every one of the above, and the chain also says which
--                    app it was written through: a user under @apps. The server sends every append this way, with the app
--                    in hand (applayer.js). append() itself is append_via() with no app, so a caller that names none
--                    writes a chain whose app is 0. The app comes first and has a name of its own, so the build that ran
--                    before the column existed can put its twelve-place append() back without the two being confused.
CREATE FUNCTION mench.append_via(
  p_app     bigint,
  p_domain  bigint, p_creator bigint, p_type bigint,
  p_user_in bigint DEFAULT NULL, p_user_out bigint DEFAULT NULL,
  p_post_in bigint DEFAULT NULL, p_post_out bigint DEFAULT NULL,
  p_num     bigint DEFAULT NULL, p_value    text   DEFAULT NULL, p_voids bigint DEFAULT NULL,
  p_id      bigint DEFAULT NULL, p_time timestamptz DEFAULT NULL
) RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE
  c mench.chains;
BEGIN
  PERFORM pg_advisory_xact_lock(64167);                 -- one writer at a time, held until commit: chains are numbered in the order they are written

  c.id   := coalesce(p_id, nextval('mench.chains_id_seq'));
  c.time := date_trunc('microseconds', coalesce(p_time, clock_timestamp()));
  c.domain := p_domain; c.creator := p_creator; c.type := p_type;
  c.user_in := p_user_in; c.user_out := p_user_out; c.post_in := p_post_in; c.post_out := p_post_out;
  c.num := p_num; c.voids := p_voids; c.value := p_value;
  c.app := coalesce(p_app, 0);

  -- a new node points at itself, so nothing is ever patched after insert
  IF num_nonnulls(c.user_in, c.user_out, c.post_in, c.post_out) = 0 AND c.voids IS NULL THEN
    IF left(c.value, 1) = '@' THEN c.user_in := c.id; ELSIF left(c.value, 1) = '#' THEN c.post_in := c.id; END IF;
  END IF;

  -- everything a live chain names must exist (the first chain names itself)
  IF coalesce(current_setting('mench.bulk', true), '') <> 'on' THEN
    IF c.type <> c.id AND NOT EXISTS (SELECT 1 FROM mench.users WHERE id = c.type) THEN RAISE EXCEPTION 'type % is not a user', c.type; END IF;
    IF NOT mench.typed(c) THEN RAISE EXCEPTION 'type % is not one a chain like this can have', c.type USING ERRCODE = 'MT001', HINT = 'A chain writes a source, writes a note, voids a chain, or is a link of a type that stands under Follows, Views, Mentions or Ideas'; END IF;
    IF c.creator <> c.id AND NOT EXISTS (SELECT 1 FROM mench.users WHERE id = c.creator) THEN RAISE EXCEPTION 'creator % is not a user', c.creator; END IF;
    IF c.user_in  IS NOT NULL AND c.user_in <> c.id AND NOT EXISTS (SELECT 1 FROM mench.users WHERE id = c.user_in)  THEN RAISE EXCEPTION 'user % does not exist', c.user_in;  END IF;
    IF c.user_out IS NOT NULL AND NOT EXISTS (SELECT 1 FROM mench.users WHERE id = c.user_out) THEN RAISE EXCEPTION 'user % does not exist', c.user_out; END IF;
    IF c.post_in  IS NOT NULL AND c.post_in <> c.id AND NOT EXISTS (SELECT 1 FROM mench.posts WHERE id = c.post_in)  THEN RAISE EXCEPTION 'post % does not exist', c.post_in;  END IF;
    IF c.post_out IS NOT NULL AND NOT EXISTS (SELECT 1 FROM mench.posts WHERE id = c.post_out) THEN RAISE EXCEPTION 'post % does not exist', c.post_out; END IF;
    IF c.voids    IS NOT NULL AND NOT EXISTS (SELECT 1 FROM mench.chains WHERE id = c.voids)   THEN RAISE EXCEPTION 'chain % does not exist', c.voids;   END IF;
    -- the app says where a chain came from and is never a reason to refuse it: one that is not a user is written as none
    IF c.app <> 0 AND NOT EXISTS (SELECT 1 FROM mench.users WHERE id = c.app) THEN c.app := 0; END IF;
  END IF;

  INSERT INTO mench.chains SELECT c.*;
  PERFORM mench.project(c);

  -- a type is not taken off the ledger, nor out of its kind, while a chain of it stands
  IF c.voids IS NOT NULL AND coalesce(current_setting('mench.bulk', true), '') <> 'on' AND EXISTS (
      SELECT 1 FROM mench.chains t WHERE t.id = c.voids AND t.post_in IS NULL AND t.post_out IS NULL AND CASE
        WHEN t.user_out IS NULL THEN NOT EXISTS (SELECT 1 FROM mench.users WHERE id = t.user_in) AND mench.carried(t.user_in)
        ELSE t.type = 4230 AND t.user_in IN (32292, 31777, 13550, 4486) AND NOT mench.kinded(t.user_out) AND mench.carried(t.user_out) END) THEN
    RAISE EXCEPTION 'chain % holds a type that chains on the ledger carry, so it stays', c.voids USING ERRCODE = 'MT002', HINT = 'Void the chains of that type first';
  END IF;
  RETURN c.id;
END $$;

CREATE FUNCTION mench.append(
  p_domain  bigint, p_creator bigint, p_type bigint,
  p_user_in bigint DEFAULT NULL, p_user_out bigint DEFAULT NULL,
  p_post_in bigint DEFAULT NULL, p_post_out bigint DEFAULT NULL,
  p_num     bigint DEFAULT NULL, p_value    text   DEFAULT NULL, p_voids bigint DEFAULT NULL,
  p_id      bigint DEFAULT NULL, p_time timestamptz DEFAULT NULL
) RETURNS bigint LANGUAGE plpgsql AS $$
BEGIN
  RETURN mench.append_via(NULL, p_domain, p_creator, p_type, p_user_in, p_user_out, p_post_in, p_post_out, p_num, p_value, p_voids, p_id, p_time);
END $$;

-- Remove content: a receipt chain says who took it down and why, then the value is blanked.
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
  receipt := mench.append(t.domain, p_creator, p_type, p_voids => t.id, p_value => p_reason);
  UPDATE mench.chains SET value = NULL WHERE id = t.id;
  RETURN receipt;
END $$;

-- ---------------------------------------------------------------------------
-- 5. READS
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

-- The ledger as a person reads it. Ids are the names of things and never change, so they have gaps:
-- position counts every chain from 1.
CREATE VIEW mench.ledger AS
  SELECT row_number() OVER (ORDER BY id) AS position, id, time, domain, creator, type, user_in, user_out, post_in, post_out, num, voids, value, app
    FROM mench.chains;

-- ---------------------------------------------------------------------------
-- 6. THE CACHES, FROM THE LEDGER ALONE
-- ---------------------------------------------------------------------------
-- What the three caches hold when they are made of nothing but the chains: three temporary tables, now_users, now_posts and
-- now_links. It comes to what mench.project() comes to chain by chain, but reads the ledger all at once. So a handle that
-- two users held for a while, as the earlier platform allowed, is no trouble: only who holds it at the end counts.
CREATE FUNCTION mench.replay() RETURNS void LANGUAGE plpgsql SET work_mem = '256MB' AS $$
BEGIN
  DROP TABLE IF EXISTS now_merges, now_nodes, now_links, now_users, now_posts;
  -- each merge, and who that user is today, should the other have been merged too. It holds for the chains between the merge
  -- of that user before it (since) and itself
  CREATE TEMP TABLE now_merges ON COMMIT DROP AS
  WITH RECURSIVE m AS (
    SELECT c.id, c.user_in AS was, c.user_out AS other, coalesce(lag(c.id) OVER (PARTITION BY c.user_in ORDER BY c.id), 0) AS since
      FROM mench.chains c JOIN mench.chains t ON t.id = c.voids
     WHERE c.voids IS NOT NULL AND c.user_in IS NOT NULL AND c.user_out <> c.user_in AND c.post_in IS NULL AND c.post_out IS NULL
       AND t.user_in = c.user_in AND num_nonnulls(t.user_out, t.post_in, t.post_out) = 0),
  w AS (SELECT id, was, since, other AS now, id AS at FROM m
        UNION ALL SELECT w.id, w.was, w.since, n.other, n.id FROM w JOIN m n ON n.was = w.now AND n.since < w.at AND n.id > w.at)
  SELECT DISTINCT ON (id) id, was, since, now FROM w ORDER BY id, at DESC;

  -- each user and post that stands: its last version, and the first of its present life, whose creator is its own. A life
  -- ends where the version that stood then was voided, or where the user was merged
  CREATE TEMP TABLE now_nodes ON COMMIT DROP AS
  WITH v AS (SELECT id, coalesce(user_in, post_in) AS node, user_in IS NOT NULL AS is_user, creator, lead(id) OVER (PARTITION BY coalesce(user_in, post_in) ORDER BY id) AS next
               FROM mench.chains WHERE num_nonnulls(user_in, user_out, post_in, post_out) = 1),
  ends AS (SELECT v.node, d.id FROM v JOIN mench.chains d ON d.voids = v.id AND num_nonnulls(d.user_in, d.user_out, d.post_in, d.post_out) = 0 AND (v.next IS NULL OR d.id < v.next)
           UNION ALL SELECT was, id FROM now_merges),
  stands AS (SELECT l.node, l.is_user, l.id AS version, coalesce(max(e.id), 0) AS after FROM v l LEFT JOIN ends e ON e.node = l.node WHERE l.next IS NULL GROUP BY 1, 2, 3 HAVING coalesce(max(e.id), 0) < l.id)
  SELECT DISTINCT ON (s.node) s.node, s.is_user, s.version, v.id AS born, v.creator FROM stands s JOIN v ON v.node = s.node AND v.id > s.after ORDER BY s.node, v.id;

  -- each link nothing voids, naming whom its users are today. A merge is a record on the ledger, not a link of the caches
  CREATE TEMP TABLE now_links ON COMMIT DROP AS
  SELECT c.id, c.type, coalesce(mc.now, c.creator) AS creator, coalesce(mi.now, c.user_in) AS user_in, coalesce(mo.now, c.user_out) AS user_out, c.post_in, c.post_out, c.num, c.value
    FROM mench.chains c
    LEFT JOIN now_merges mc ON mc.was = c.creator  AND c.id < mc.id AND c.id > mc.since
    LEFT JOIN now_merges mi ON mi.was = c.user_in  AND c.id < mi.id AND c.id > mi.since
    LEFT JOIN now_merges mo ON mo.was = c.user_out AND c.id < mo.id AND c.id > mo.since
   WHERE num_nonnulls(c.user_in, c.user_out, c.post_in, c.post_out) >= 2
     AND NOT EXISTS (SELECT 1 FROM mench.chains v WHERE v.voids = c.id) AND NOT EXISTS (SELECT 1 FROM now_merges m WHERE m.id = c.id);

  CREATE TEMP TABLE now_users ON COMMIT DROP AS
  SELECT n.node AS id, n.version, coalesce(m.now, n.creator) AS creator, substr(l.lines[1], 2) AS handle, l.lines[3] AS name, l.lines[2] AS cover, nullif(array_to_string(l.lines[4:], E'\n'), '') AS bio, coalesce(s.stats, '{}') AS stats
    FROM now_nodes n JOIN mench.chains c ON c.id = n.version CROSS JOIN LATERAL (SELECT string_to_array(c.value, E'\n') AS lines) l
    LEFT JOIN now_merges m ON m.was = n.creator AND n.born < m.id AND n.born > m.since
    LEFT JOIN (SELECT node, jsonb_object_agg(type::text, k) AS stats FROM (
        SELECT user_in AS node, type, count(*) AS k FROM now_links WHERE post_in IS NULL AND post_out IS NULL GROUP BY 1, 2) x GROUP BY 1) s ON s.node = n.node
   WHERE n.is_user;

  CREATE TEMP TABLE now_posts ON COMMIT DROP AS
  SELECT n.node AS id, n.version, coalesce(m.now, n.creator) AS creator, substr(split_part(c.value, E'\n', 1), 2) AS hashtag, nullif(substr(c.value, strpos(c.value, E'\n') + 1), c.value) AS body, coalesce(s.stats, '{}') AS stats
    FROM now_nodes n JOIN mench.chains c ON c.id = n.version
    LEFT JOIN now_merges m ON m.was = n.creator AND n.born < m.id AND n.born > m.since
    LEFT JOIN (SELECT node, jsonb_object_agg(type::text, k) AS stats FROM (
        SELECT CASE WHEN user_in IS NULL AND user_out IS NULL THEN post_out ELSE coalesce(post_in, post_out) END AS node, type, count(*) AS k
          FROM now_links WHERE post_in IS NOT NULL OR post_out IS NOT NULL GROUP BY 1, 2) x GROUP BY 1) s ON s.node = n.node
   WHERE NOT n.is_user;
END $$;

-- Whether the caches hold what the ledger alone says. It changes nothing. Asked in a transaction that is REPEATABLE READ it
-- reads one moment of the ledger, and nobody waits for it. For each cache: how many rows it holds, how many are the same in
-- the replay, how many the cache lacks, how many it has that the ledger does not say, and how many differ; then the counters.
CREATE FUNCTION mench.compare() RETURNS TABLE (cache text, held bigint, same bigint, lacks bigint, extra bigint, differ bigint) LANGUAGE plpgsql AS $$
BEGIN
  PERFORM mench.replay();
  RETURN QUERY SELECT 'users', count(u.id), count(*) FILTER (WHERE u.version = n.version AND u.creator = n.creator AND u.handle = n.handle AND (u.name, u.cover, u.bio) IS NOT DISTINCT FROM (n.name, n.cover, n.bio)),
      count(*) FILTER (WHERE u.id IS NULL), count(*) FILTER (WHERE n.id IS NULL), count(*) FILTER (WHERE u.id = n.id AND NOT (u.version = n.version AND u.creator = n.creator AND u.handle = n.handle AND (u.name, u.cover, u.bio) IS NOT DISTINCT FROM (n.name, n.cover, n.bio)))
    FROM mench.users u FULL JOIN now_users n ON n.id = u.id;
  RETURN QUERY SELECT 'posts', count(p.id), count(*) FILTER (WHERE p.version = n.version AND p.creator = n.creator AND p.hashtag = n.hashtag AND p.body IS NOT DISTINCT FROM n.body),
      count(*) FILTER (WHERE p.id IS NULL), count(*) FILTER (WHERE n.id IS NULL), count(*) FILTER (WHERE p.id = n.id AND NOT (p.version = n.version AND p.creator = n.creator AND p.hashtag = n.hashtag AND p.body IS NOT DISTINCT FROM n.body))
    FROM mench.posts p FULL JOIN now_posts n ON n.id = p.id;
  RETURN QUERY SELECT 'links', count(l.id), count(*) FILTER (WHERE (l.type, l.creator, l.user_in, l.user_out, l.post_in, l.post_out, l.num, l.value) IS NOT DISTINCT FROM (n.type, n.creator, n.user_in, n.user_out, n.post_in, n.post_out, n.num, n.value)),
      count(*) FILTER (WHERE l.id IS NULL), count(*) FILTER (WHERE n.id IS NULL), count(*) FILTER (WHERE l.id = n.id AND (l.type, l.creator, l.user_in, l.user_out, l.post_in, l.post_out, l.num, l.value) IS DISTINCT FROM (n.type, n.creator, n.user_in, n.user_out, n.post_in, n.post_out, n.num, n.value))
    FROM mench.links l FULL JOIN now_links n ON n.id = l.id;
  RETURN QUERY SELECT 'counts of users', count(*), count(*) FILTER (WHERE u.stats = n.stats), 0::bigint, 0::bigint, count(*) FILTER (WHERE u.stats <> n.stats) FROM mench.users u JOIN now_users n ON n.id = u.id;
  RETURN QUERY SELECT 'counts of posts', count(*), count(*) FILTER (WHERE p.stats = n.stats), 0::bigint, 0::bigint, count(*) FILTER (WHERE p.stats <> n.stats) FROM mench.posts p JOIN now_posts n ON n.id = p.id;
  -- and the types of the links that stand: those under one of the four kinds, and any that is not
  RETURN QUERY SELECT 'types of links', count(*), count(*) FILTER (WHERE x.ok), 0::bigint, count(*) FILTER (WHERE NOT x.ok), 0::bigint FROM mench.types_carried() x;
END $$;

-- Empty the three caches and fill them from the ledger alone. Nothing is written or read meanwhile.
CREATE FUNCTION mench.rebuild() RETURNS bigint LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(64167);
  PERFORM mench.replay();
  TRUNCATE mench.users, mench.posts, mench.links;
  INSERT INTO mench.users (id, version, creator, handle, name, cover, bio, stats) SELECT id, version, creator, handle, name, cover, bio, stats FROM now_users ORDER BY id;
  INSERT INTO mench.posts (id, version, creator, hashtag, body, stats) SELECT id, version, creator, hashtag, body, stats FROM now_posts ORDER BY id;
  INSERT INTO mench.links (id, type, creator, user_in, user_out, post_in, post_out, num, value) SELECT id, type, creator, user_in, user_out, post_in, post_out, num, value FROM now_links ORDER BY id;
  RETURN (SELECT count(*) FROM mench.chains);
END $$;

-- ---------------------------------------------------------------------------
-- 7. THE SITE KEY
-- ---------------------------------------------------------------------------
-- Not here. It signs sessions and sign-in codes, makes the fingerprint an import finds its records by, and locks the
-- files of limited posts in the public file store; it protects no value on the ledger. It is the setting MENCH_SITE_KEY,
-- outside the database, so that no change to the database can lose it and no copy of it carries it. See sitekey.js.
