-- https://mench.com/@4341 Interactions
-- ============================================================================
-- Mench: the append-only list of interactions and its three caches     PostgreSQL 14+ (tested on 16)
--
--   mench.interactions      all that ever happened   13 columns   append-only, the only source of truth
--   mench.active_entities   cache of @entities        8 columns   the entities that stand, as they are now
--   mench.active_intents    cache of #intents         6 columns   the intents that stand, as they are now
--   mench.active_links      cache of links            9 columns   the links that stand
--
-- The one secret, the site key, is not in the database: it is the setting MENCH_SITE_KEY (sitekey.js).
--
-- Every value is written as it reads: nothing is encrypted and nothing is hashed. The
-- database is private to whoever runs it; it is not published, so there is nothing to prove to anyone.
--
-- An interaction is one of four things. Its slots show which, and its type has to say the same (mench.typed):
--
--   no slots, replaces set ......... a removal     type 44395 (Removals)
--   entity_in only, value '@...' ..... an entity (new, or a new version)      type 12274 (Entities)
--   intent_in only, value '#...' ..... an intent (new, or a new version)      type 12273 (Intents)
--   two or more slots .............. a link        a type that stands under one of the four kinds of link:
--                                                  32292 (Follows), 31777 (Views), 13550 (Mentions), 4486 (Ideas)
--   entity_in and entity_out only, replaces the entity_in's own version .... that entity merged into the other (see mench.project)
--
-- Nothing else is written, and a type is neither removed nor taken out of its kind while an interaction of it stands: what stands
-- of it is removed first. What a type means, its limits and its settings are read from the type tree by the application.
--
-- Everything is written through mench.append(), or mench.append_via() which also names the app an interaction
-- was written through. The caches can be dropped and rebuilt from the interactions at any time with mench.rebuild().
-- ============================================================================

CREATE SCHEMA mench;

-- ---------------------------------------------------------------------------
-- 1. THE INTERACTIONS
-- ---------------------------------------------------------------------------
-- Fixed-width columns first, so rows carry no padding. A column that names an entity begins with entity_, and one that names an intent with intent_.
CREATE TABLE mench.interactions (
  id              bigint       PRIMARY KEY,        -- its number (@InteractionID)
  time            timestamptz  NOT NULL,           -- UTC, to the microsecond
  entity_domain   bigint       NOT NULL,           -- the site it was made on
  entity_creator  bigint       NOT NULL,           -- the entity that made it
  entity_type     bigint       NOT NULL,           -- an entity, an intent, a removal, or the type of the link
  entity_app      bigint       NOT NULL DEFAULT 0, -- the app it was made through, an entity under @apps: the page or the window its writer
                                                   -- was in, or the job that ran. 0: none, or one older than this column
  entity_in       bigint,                          -- up
  entity_out      bigint,                          -- down
  intent_in       bigint,                          -- left
  intent_out      bigint,                          -- right
  num             bigint,                          -- a number it carries, such as a place in a list
  replaces        bigint,                          -- written once, on the NEW interaction: the one it takes the place of, or takes away
  value           text,                            -- the only content column, as it reads

  CONSTRAINT interactions_shape CHECK (
       (num_nonnulls(entity_in, entity_out, intent_in, intent_out) = 0 AND replaces IS NOT NULL)
    OR (num_nonnulls(entity_in, entity_out, intent_in, intent_out) = 1 AND entity_in IS NOT NULL AND left(value, 1) = '@')
    OR (num_nonnulls(entity_in, entity_out, intent_in, intent_out) = 1 AND intent_in IS NOT NULL AND left(value, 1) = '#')
    OR  num_nonnulls(entity_in, entity_out, intent_in, intent_out) >= 2)
);
CREATE SEQUENCE mench.interactions_id_seq OWNED BY mench.interactions.id;

-- The site's pages read the caches and not this table, so for them it carries three small partial indexes.
CREATE INDEX interactions_replaces ON mench.interactions (replaces) WHERE replaces IS NOT NULL;                              -- what took the place of one, or took it away
CREATE INDEX interactions_entity  ON mench.interactions (entity_in, id) WHERE entity_out IS NULL AND intent_in IS NULL;           -- every version of an entity
CREATE INDEX interactions_intent  ON mench.interactions (intent_in, id) WHERE entity_in IS NULL AND intent_out IS NULL;           -- every version of an intent
-- One page does read the table itself: /history lists every interaction for administrators, newest first, narrowed as they ask.
-- A list narrowed by type, creator, domain or time is read from an index that ends with the interaction id, already in order,
-- however rare or old its interactions are. The four places where an interaction names an entity or an intent have a plain index each:
-- those interactions are gathered first and put in order after. Words are looked for in what stands today (the indexes of the caches, below), and
-- not in every version there ever was. What a database lacks of all these indexes is made at the server's start (db/keep.js).
CREATE INDEX interactions_entity_type    ON mench.interactions (entity_type, id);
CREATE INDEX interactions_entity_creator ON mench.interactions (entity_creator, id);
CREATE INDEX interactions_entity_domain  ON mench.interactions (entity_domain, id);
CREATE INDEX interactions_time       ON mench.interactions (time, id);
CREATE INDEX interactions_entity_in  ON mench.interactions (entity_in)  WHERE entity_in  IS NOT NULL;
CREATE INDEX interactions_entity_out ON mench.interactions (entity_out) WHERE entity_out IS NOT NULL;
CREATE INDEX interactions_intent_in  ON mench.interactions (intent_in)  WHERE intent_in  IS NOT NULL;
CREATE INDEX interactions_intent_out ON mench.interactions (intent_out) WHERE intent_out IS NOT NULL;
CREATE INDEX interactions_entity_app ON mench.interactions (entity_app, id) WHERE entity_app <> 0;                          -- the interactions written through an app, in order: its views, and what was done in it
CREATE INDEX interactions_old_name ON mench.interactions (lower(left(split_part(value, E'\n', 1), 130))) WHERE entity_type IN (12273, 12274);   -- the name each interaction of an entity or an intent was written under: an old handle or hashtag still leads to it

-- Append-only. One edit is sanctioned, and it changes the value alone: blanking it (mench.takedown).
CREATE FUNCTION mench.interactions_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND (to_jsonb(NEW) - 'value') = (to_jsonb(OLD) - 'value')
     AND NEW.value IS NULL THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'mench.interactions is append-only';
END $$;
CREATE TRIGGER interactions_guard BEFORE UPDATE OR DELETE ON mench.interactions FOR EACH ROW EXECUTE FUNCTION mench.interactions_guard();

-- An interaction inserted with no word of its app has none
CREATE FUNCTION mench.interactions_app() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.entity_app := 0;
  RETURN NEW;
END $$;
CREATE TRIGGER interactions_app BEFORE INSERT ON mench.interactions FOR EACH ROW WHEN (NEW.entity_app IS NULL) EXECUTE FUNCTION mench.interactions_app();

-- ---------------------------------------------------------------------------
-- 2. THE THREE CACHES   (what is active, and nothing else: an entity, an intent or a link that is removed is deleted here)
-- ---------------------------------------------------------------------------
CREATE TABLE mench.active_entities (
  id       bigint PRIMARY KEY,            -- the interaction that created the entity
  version  bigint NOT NULL,               -- the interaction holding the current version
  entity_creator bigint NOT NULL,         -- whoever wrote it first
  handle   varchar(120),                  -- 'shervin' on Mench, or 'Instagram.shervin' for an entity of another platform
  name     text,                          -- the title line
  cover    text,
  bio      text,
  stats    jsonb NOT NULL DEFAULT '{}',   -- live links under this entity, counted by type
  CONSTRAINT active_entities_handle_ok CHECK (handle ~ '^[A-Za-z0-9]{1,55}(\.[A-Za-z0-9_]+(\.[A-Za-z0-9_]+)*)?$' AND handle ~ '[A-Za-z]')
) WITH (fillfactor = 85);
CREATE UNIQUE INDEX active_entities_handle ON mench.active_entities (lower(handle));
CREATE INDEX active_entities_entity_creator ON mench.active_entities (entity_creator, id DESC);               -- what an entity made, the newest first, and how many: counted beside a member's name on every page
CREATE INDEX active_entities_naming ON mench.active_entities (id) WHERE coalesce(cover, '') || E'\n' || coalesce(bio, '') ~ '(^|[\s(\["''])[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9]';      -- the few whose picture or description names another: looked through when one is renamed (mench.renamed)

CREATE TABLE mench.active_intents (
  id       bigint PRIMARY KEY,
  version  bigint NOT NULL,
  entity_creator bigint NOT NULL,
  hashtag  varchar(55),
  body     text,                          -- the message, references stored as ids. Its first line is the title
  stats    jsonb NOT NULL DEFAULT '{}',   -- live links pointing at this intent, counted by type
  CONSTRAINT active_intents_hashtag_ok CHECK (hashtag ~ '^[A-Za-z0-9]{1,55}$' AND hashtag ~ '[A-Za-z]')
) WITH (fillfactor = 85);
CREATE UNIQUE INDEX active_intents_hashtag ON mench.active_intents (lower(hashtag));
CREATE INDEX active_intents_entity_creator ON mench.active_intents (entity_creator, id DESC);                -- a profile's intents, newest first

CREATE TABLE mench.active_links (
  id             bigint PRIMARY KEY,      -- = interactions.id
  entity_type    bigint NOT NULL,
  entity_creator bigint NOT NULL,
  entity_in      bigint,
  entity_out     bigint,
  intent_in      bigint,
  intent_out     bigint,
  num            bigint,
  value          text
);
-- one index per question
CREATE INDEX active_links_of_intent   ON mench.active_links (intent_in, entity_type, num)  WHERE intent_in  IS NOT NULL;  -- an intent's references, settings, next intents and viewers
CREATE INDEX active_links_to_intent   ON mench.active_links (intent_out, entity_type)      WHERE intent_out IS NOT NULL;  -- what leads to an intent: parents, replies, choices
CREATE INDEX active_links_thread ON mench.active_links (intent_out, num DESC, id DESC) INCLUDE (intent_in, entity_creator) WHERE entity_type = 31834 AND num > 1000000000;  -- the messages of a thread, the newest first: each a reply to its first one, with the second it was sent for its number
CREATE INDEX active_links_entity_intent ON mench.active_links (entity_in, intent_in DESC) WHERE entity_in IS NOT NULL; -- what a reader has viewed; intents that mention an entity (the feed is "mentions @start")
CREATE INDEX active_links_mentions  ON mench.active_links (entity_in, id DESC)    WHERE intent_in IS NOT NULL AND entity_out IS NULL;  -- the intents that reference an entity, by the newest reference: the list Mentions of its page
CREATE INDEX active_links_member    ON mench.active_links (entity_out, entity_in)   WHERE entity_out IS NOT NULL;  -- is this entity under that entity; everything an entity is under
CREATE INDEX active_links_under     ON mench.active_links (entity_in, num)        WHERE entity_out IS NOT NULL;  -- everyone under an entity; find an entity by a blind index (email, API key)
CREATE INDEX active_links_by        ON mench.active_links (entity_creator, id DESC);                         -- the links an entity made, newest first
CREATE INDEX active_links_contact   ON mench.active_links (entity_in, value)       WHERE entity_in IN (3288, 4783) AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL;  -- a member by an email or a phone number (@EmailAddress, @Phone)
CREATE INDEX active_links_said      ON mench.active_links (value, entity_in, num)  WHERE entity_out IS NOT NULL AND value ~ '^@[0-9]+$';  -- the links that say a fact, by which one and by the entity it names, the best known first: every capital, and whose capital one is (apps/5736774.facts.js)
CREATE INDEX active_links_called    ON mench.active_links (lower(value) text_pattern_ops, num) WHERE entity_in = 9887456 AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL;  -- what goes by a name beside its own (@AlsoCalled), or by one that begins so, the best known first (apps/5736774.facts.js)
CREATE INDEX active_links_left_out  ON mench.active_links (entity_in, intent_in)   WHERE entity_type IN (26600, 43514);  -- the intents that say who must not read them (Excludes All, Excludes Any)
CREATE INDEX active_links_viewed    ON mench.active_links (intent_in, entity_type, intent_out) WHERE entity_type IN (40791, 40793, 44161, 44162);  -- the intents that say what has to be viewed first, or must not have been (Viewed Any and All, Unviewed Any and All)
CREATE INDEX active_links_dated     ON mench.active_links (left(value, 10), intent_in) WHERE entity_out IS NULL AND intent_out IS NULL AND value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}';  -- the links whose value is a date, by their day, for the calendar

-- Search, on PostgreSQL's own text indexes. mench.words() gives the words inside a name ("AtlasCamp2025" is "atlas camp 2025").
-- It is used inside two of the indexes, so its definition must not change once they exist.
-- (What a database lacks of all these indexes is made at the server's start: db/keep.js.)
CREATE FUNCTION mench.words(name text) RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE AS
$f$ SELECT lower(regexp_replace(regexp_replace(regexp_replace(coalesce($1, ''), '([a-z0-9])([A-Z])', '\1 \2', 'g'), '([A-Z])([A-Z][a-z])', '\1 \2', 'g'), '([A-Za-z])([0-9])', '\1 \2', 'g')) $f$;
CREATE INDEX active_entities_name_search ON mench.active_entities USING gin (to_tsvector('simple', mench.words(handle) || ' ' || lower(handle) || ' ' || coalesce(name, '')));   -- an entity by handle or name
CREATE INDEX active_entities_bio_search  ON mench.active_entities USING gin (to_tsvector('simple', coalesce(bio, '')));                                                         -- an entity by the words of their bio
CREATE INDEX active_intents_name_search ON mench.active_intents USING gin (to_tsvector('simple', mench.words(hashtag) || ' ' || lower(hashtag) || ' ' ||                      -- an intent by hashtag or title: the title is its
  coalesce(btrim(substring(left(body, 4000) from '(?n)^(?![ \t]*[-+!?:;.,|=_~^*]?[@#][0-9]+(?![A-Za-z0-9]))[ \t]*([^ \t\n].*)$'), E' \t\r'), '')));        -- first line of text that is not a reference by id
CREATE INDEX active_intents_text_search ON mench.active_intents USING gin (to_tsvector('simple', coalesce(body, '')));                                                        -- an intent by the words in it
-- names spelled nearly the same, and the words inside what a link says (but for long numbers and moments): by an extension the database may or may not offer
DO $do$ DECLARE at text; BEGIN
  BEGIN CREATE EXTENSION IF NOT EXISTS pg_trgm; EXCEPTION WHEN OTHERS THEN BEGIN CREATE EXTENSION IF NOT EXISTS pg_trgm SCHEMA mench; EXCEPTION WHEN OTHERS THEN RETURN; END; END;
  SELECT n.nspname INTO at FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace WHERE e.extname = 'pg_trgm';
  EXECUTE format('CREATE INDEX active_entities_handle_like ON mench.active_entities USING gin (lower(handle) %I.gin_trgm_ops)', at);
  EXECUTE format('CREATE INDEX active_entities_name_like ON mench.active_entities USING gin (lower(coalesce(name, '''')) %I.gin_trgm_ops)', at);
  EXECUTE format('CREATE INDEX active_intents_hashtag_like ON mench.active_intents USING gin (lower(hashtag) %I.gin_trgm_ops)', at);
  EXECUTE format('CREATE INDEX active_links_value_like ON mench.active_links USING gin (lower(value) %I.gin_trgm_ops) WHERE value !~ ''^[0-9]{10}'' AND value !~ ''^[0-9]{4}-[0-9]{2}-[0-9]{2}T''', at);
END $do$;

-- ---------------------------------------------------------------------------
-- 3. PROJECTION: interactions -> caches
-- ---------------------------------------------------------------------------
-- A name is a label, and a reference is a number. The words of an intent name others by number, @2738 and #114452, and its links say which they are. The picture and the description of an
-- entity do so too: @{2738} and #{114452}, in braces, because no link says there what is a reference and what is room #1205. So a rename is one interaction, of the one that is renamed. The
-- cache holds what a reader sees, each under the name it goes by today, and says the new one from the moment it is written.

-- What an entity ('@') or an intent ('#') goes by today: one merged into another by the other's name, one that is gone by the last it had
CREATE FUNCTION mench.name_of(sign text, node bigint) RETURNS text LANGUAGE plpgsql STABLE AS $$
DECLARE called text; last bigint; other bigint;
BEGIN
  IF sign = '#' THEN SELECT p.hashtag INTO called FROM mench.active_intents p WHERE p.id = node; ELSE SELECT u.handle INTO called FROM mench.active_entities u WHERE u.id = node; END IF;
  IF called IS NOT NULL THEN RETURN called; END IF;
  IF sign = '#' THEN
    SELECT substr(split_part(c.value, E'\n', 1), 2) INTO called FROM mench.interactions c WHERE c.intent_in = node AND c.entity_in IS NULL AND c.intent_out IS NULL AND c.entity_out IS NULL AND c.value IS NOT NULL ORDER BY c.id DESC LIMIT 1;
  ELSE
    SELECT c.id, substr(split_part(c.value, E'\n', 1), 2) INTO last, called FROM mench.interactions c WHERE c.entity_in = node AND c.entity_out IS NULL AND c.intent_in IS NULL AND c.intent_out IS NULL ORDER BY c.id DESC LIMIT 1;
    SELECT c.entity_out INTO other FROM mench.interactions c WHERE c.replaces = last AND c.entity_in = node AND c.entity_out <> node AND c.intent_in IS NULL AND c.intent_out IS NULL;
    IF other IS NOT NULL THEN RETURN mench.name_of('@', other); END IF;
  END IF;
  RETURN coalesce(called, node::text);
END $$;
-- Who goes by this name, or went by it last. (All who ever did are found first and put in order then: else the planner goes through every interaction backward)
CREATE FUNCTION mench.who_is(sign text, called text) RETURNS bigint LANGUAGE plpgsql STABLE AS $$
DECLARE node bigint;
BEGIN
  IF sign = '#' THEN SELECT p.id INTO node FROM mench.active_intents p WHERE lower(p.hashtag) = lower(called); ELSE SELECT u.id INTO node FROM mench.active_entities u WHERE lower(u.handle) = lower(called); END IF;
  IF node IS NULL THEN
    WITH had AS MATERIALIZED (SELECT c.id, coalesce(c.entity_in, c.intent_in) AS who FROM mench.interactions c WHERE c.entity_type IN (12273, 12274) AND lower(left(split_part(c.value, E'\n', 1), 130)) = lower(sign || called))
    SELECT had.who INTO node FROM had ORDER BY had.id DESC LIMIT 1;
  END IF;
  RETURN node;
END $$;
-- A text with each of its references by number said by the name of today, and the other way: with each name in it that anybody goes by, or went by, as a number (which words are one, engine/mench.js says)
CREATE FUNCTION mench.by_name(t text) RETURNS text LANGUAGE plpgsql STABLE AS $$
DECLARE r record;
BEGIN
  IF t ~ '[@#]\{[0-9]+\}' THEN
    FOR r IN SELECT DISTINCT m[1] AS sign, m[2] AS node FROM regexp_matches(t, '([@#])\{([0-9]{1,18})\}', 'g') AS m LOOP
      t := replace(t, r.sign || '{' || r.node || '}', r.sign || mench.name_of(r.sign, r.node::bigint));
    END LOOP;
  END IF;
  RETURN t;
END $$;
CREATE FUNCTION mench.by_number(t text) RETURNS text LANGUAGE plpgsql STABLE AS $$
DECLARE r record; node bigint;
BEGIN
  FOR r IN SELECT DISTINCT coalesce(m[1], m[3]) AS sign, coalesce(m[2], m[4]) AS called FROM regexp_matches(t, '(?:^|[\s(\["''])[-+!?:;.,|=_~^*]?(?:(@)([A-Za-z0-9]{1,55}(?:\.[A-Za-z0-9_]+)*)|(#)([A-Za-z0-9]{1,55}))', 'g') AS m LOOP
    node := mench.who_is(r.sign, r.called);
    IF node IS NOT NULL THEN
      t := regexp_replace(t, '(^|[\s(\["''])([-+!?:;.,|=_~^*]?)' || r.sign || replace(r.called, '.', '\.') || '(?!_*[A-Za-z0-9\u00C0-\u024F\u0300-\u052F\u1E00-\u1EFF]' || CASE r.sign WHEN '@' THEN '|\.[A-Za-z0-9_]' ELSE '' END || ')', '\1\2' || r.sign || '{' || node || '}', 'g');
    END IF;
  END LOOP;
  RETURN t;
END $$;
-- An entity or an intent that went by `was` goes by another name from here on: the caches of those that name it say so. Nothing is written of them. (It is looked for by its name, as a
-- reader sees it, and not by its number: one that was merged into it is said by its name too)
CREATE FUNCTION mench.renamed(sign text, was text) RETURNS void LANGUAGE sql AS $$
  UPDATE mench.active_entities u SET cover = x.cover, bio = x.bio
    FROM (SELECT e.id, mench.by_name(c.l[2]) AS cover, mench.by_name(nullif(array_to_string(c.l[4:], E'\n'), '')) AS bio
            FROM mench.active_entities e CROSS JOIN LATERAL (SELECT string_to_array(v.value, E'\n') AS l FROM mench.interactions v WHERE v.id = e.version) c
           WHERE coalesce(e.cover, '') || E'\n' || coalesce(e.bio, '') ~ '(^|[\s(\["''])[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9]'
             AND strpos(lower(coalesce(e.cover, '') || E'\n' || coalesce(e.bio, '')), lower(sign || was)) > 0) x
   WHERE u.id = x.id AND (u.cover, u.bio) IS DISTINCT FROM (x.cover, x.bio);
$$;

CREATE FUNCTION mench.bump(stats jsonb, type bigint, delta int) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN coalesce((stats ->> type::text)::bigint, 0) + delta > 0
              THEN jsonb_set(stats, ARRAY[type::text], to_jsonb(coalesce((stats ->> type::text)::bigint, 0) + delta))
              ELSE stats - type::text END
$$;
-- a link is counted on the node it points at: the entity above, the intent viewed or mentioned in, the intent replied to
CREATE FUNCTION mench.count_link(l mench.interactions, delta int) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF l.intent_in IS NULL AND l.intent_out IS NULL THEN
    UPDATE mench.active_entities SET stats = mench.bump(stats, l.entity_type, delta) WHERE id = l.entity_in;
  ELSIF l.entity_in IS NULL AND l.entity_out IS NULL THEN
    UPDATE mench.active_intents SET stats = mench.bump(stats, l.entity_type, delta) WHERE id = l.intent_out;
  ELSE
    UPDATE mench.active_intents SET stats = mench.bump(stats, l.entity_type, delta) WHERE id = coalesce(l.intent_in, l.intent_out);
  END IF;
END $$;

-- The emails (29399) and the texts (27676) that went out, each a link from whom it went to at which one it was: links of these two types stand among the
-- interactions alone, and in no cache. No page reads one but the history, which reads the interactions
CREATE FUNCTION mench.rests(t bigint) RETURNS boolean LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT $1 IN (29399, 27676)
$$;

CREATE FUNCTION mench.project(c mench.interactions) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  t     mench.interactions;                             -- the interaction this one replaces, if any
  l     mench.active_links;                                    -- the link it took away, as the cache held it
  slots int := num_nonnulls(c.entity_in, c.entity_out, c.intent_in, c.intent_out);
  live  boolean := coalesce(current_setting('mench.bulk', true), '') <> 'on';
  lines text[];
  was   text;                                           -- the name it went by until now
  merged boolean := false;
BEGIN
  IF c.replaces IS NOT NULL THEN
    SELECT * INTO STRICT t FROM mench.interactions WHERE id = c.replaces;
    IF num_nonnulls(t.entity_in, t.entity_out, t.intent_in, t.intent_out) >= 2 THEN
      DELETE FROM mench.active_links WHERE id = t.id RETURNING * INTO l;
      -- counted off the node it names in the cache, which a merge may have changed since the interaction was written
      IF FOUND AND live THEN
        t.entity_type := l.entity_type; t.entity_in := l.entity_in; t.entity_out := l.entity_out; t.intent_in := l.intent_in; t.intent_out := l.intent_out;
        PERFORM mench.count_link(t, -1);
      END IF;
    ELSIF slots = 0 AND t.entity_in IS NOT NULL THEN DELETE FROM mench.active_entities WHERE id = t.entity_in AND version = t.id;
    ELSIF slots = 0 AND t.intent_in IS NOT NULL THEN DELETE FROM mench.active_intents WHERE id = t.intent_in AND version = t.id;
    -- An entity merged into another: a link from the entity to another entity, and nothing else, that
    -- replaces the entity's own version. The entity ends there, and the other one is what it was: every entity, intent and link it
    -- wrote reads as written by the other, and every link that named it names the other. The interactions keep what they said;
    -- the caches say who it is now, and mench.rebuild() comes to the same by reading this interaction in its place.
    ELSIF slots = 2 AND c.intent_in IS NULL AND c.intent_out IS NULL AND c.entity_in = t.entity_in AND c.entity_out <> c.entity_in
          AND num_nonnulls(t.entity_in, t.entity_out, t.intent_in, t.intent_out) = 1 AND t.entity_in IS NOT NULL THEN
      merged := true;
      DELETE FROM mench.active_entities WHERE id = c.entity_in RETURNING handle INTO was;
      UPDATE mench.active_entities SET entity_creator = c.entity_out WHERE entity_creator = c.entity_in;
      UPDATE mench.active_intents SET entity_creator = c.entity_out WHERE entity_creator = c.entity_in;
      UPDATE mench.active_links SET entity_creator = c.entity_out WHERE entity_creator = c.entity_in;
      UPDATE mench.active_links SET entity_in = c.entity_out WHERE entity_in = c.entity_in;
      UPDATE mench.active_links SET entity_out = c.entity_out WHERE entity_out = c.entity_in;
      IF live THEN                                        -- what was counted on the entity is counted on the other now
        UPDATE mench.active_entities SET stats = coalesce((SELECT jsonb_object_agg(x.type::text, x.n) FROM (SELECT entity_type AS type, count(*) AS n FROM mench.active_links
          WHERE entity_in = c.entity_out AND intent_in IS NULL AND intent_out IS NULL GROUP BY 1) x), '{}') WHERE id = c.entity_out;
      END IF;
      PERFORM mench.renamed('@', was);
    END IF;
  END IF;

  IF slots = 1 AND c.entity_in IS NOT NULL THEN            -- value: @handle \n cover \n title \n bio...
    lines := string_to_array(c.value, E'\n');
    SELECT handle INTO was FROM mench.active_entities WHERE id = c.entity_in;
    INSERT INTO mench.active_entities (id, version, entity_creator, handle, name, cover, bio)
    VALUES (c.entity_in, c.id, c.entity_creator, substr(lines[1], 2), lines[3], mench.by_name(lines[2]), mench.by_name(nullif(array_to_string(lines[4:], E'\n'), '')))
    ON CONFLICT (id) DO UPDATE SET version = excluded.version, handle = excluded.handle, name = excluded.name, cover = excluded.cover, bio = excluded.bio;
    IF was <> substr(lines[1], 2) THEN PERFORM mench.renamed('@', was); END IF;
  ELSIF slots = 1 THEN                                   -- value: #hashtag \n message...
    SELECT hashtag INTO was FROM mench.active_intents WHERE id = c.intent_in;
    INSERT INTO mench.active_intents (id, version, entity_creator, hashtag, body)
    VALUES (c.intent_in, c.id, c.entity_creator, substr(split_part(c.value, E'\n', 1), 2), nullif(substr(c.value, strpos(c.value, E'\n') + 1), c.value))
    ON CONFLICT (id) DO UPDATE SET version = excluded.version, hashtag = excluded.hashtag, body = excluded.body;
    IF was <> substr(split_part(c.value, E'\n', 1), 2) THEN PERFORM mench.renamed('#', was); END IF;
  ELSIF slots >= 2 AND NOT merged AND NOT mench.rests(c.entity_type) THEN      -- a merge is an interaction, not a link of the caches
    INSERT INTO mench.active_links (id, entity_type, entity_creator, entity_in, entity_out, intent_in, intent_out, num, value)
    VALUES (c.id, c.entity_type, c.entity_creator, c.entity_in, c.entity_out, c.intent_in, c.intent_out, c.num, c.value);
    IF live THEN PERFORM mench.count_link(c, 1); END IF;
  END IF;
END $$;

-- every counter recomputed in one pass (after a bulk load or a rebuild)
CREATE FUNCTION mench.recount() RETURNS void LANGUAGE sql AS $$
  UPDATE mench.active_intents p SET stats = coalesce(s.j, '{}') FROM mench.active_intents q LEFT JOIN (
    SELECT intent, jsonb_object_agg(type::text, n) AS j FROM (
      SELECT CASE WHEN entity_in IS NULL AND entity_out IS NULL THEN intent_out ELSE coalesce(intent_in, intent_out) END AS intent, entity_type AS type, count(*) AS n
      FROM mench.active_links WHERE intent_in IS NOT NULL OR intent_out IS NOT NULL GROUP BY 1, 2) x GROUP BY 1) s ON s.intent = q.id
  WHERE p.id = q.id;
  UPDATE mench.active_entities u SET stats = coalesce(s.j, '{}') FROM mench.active_entities q LEFT JOIN (
    SELECT entity_in, jsonb_object_agg(type::text, n) AS j FROM (
      SELECT entity_in, entity_type AS type, count(*) AS n FROM mench.active_links WHERE intent_in IS NULL AND intent_out IS NULL GROUP BY 1, 2) x GROUP BY 1) s ON s.entity_in = q.id
  WHERE u.id = q.id;
$$;

-- ---------------------------------------------------------------------------
-- 4. THE ONLY WRITE PATH
-- ---------------------------------------------------------------------------
-- Whether links are of this type: an entity placed (type 4230, Include) under one of the four kinds
CREATE FUNCTION mench.kinded(t bigint) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM mench.active_links WHERE entity_out = $1 AND entity_in IN (32292, 31777, 13550, 4486) AND entity_type = 4230 AND intent_in IS NULL AND intent_out IS NULL)
$$;
-- Whether a link of this kind joins these: an entity (up), a second one (down), an intent (left), a second one (right). Follows joins an entity and another, Ideas an intent and another, Mentions an intent
-- and an entity it names, and Views an entity and an intent, with whatever else it says of the two: what they chose, the task it was done in
CREATE FUNCTION mench.joins(kind bigint, up boolean, down boolean, lft boolean, rght boolean) RETURNS boolean LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT CASE $1 WHEN 32292 THEN $2 AND $3 AND NOT $4 AND NOT $5 WHEN 4486 THEN $4 AND $5 AND NOT $2 AND NOT $3 WHEN 13550 THEN $2 AND $4 AND NOT $3 AND NOT $5 WHEN 31777 THEN ($2 OR $3) AND ($4 OR $5) ELSE false END
$$;
-- Whether an interaction's type says what the interaction is, and a link joins what the kind of its type joins. The first link of a Mench is the one that places Include itself
CREATE FUNCTION mench.typed(c mench.interactions) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT CASE num_nonnulls(c.entity_in, c.entity_out, c.intent_in, c.intent_out)
    WHEN 0 THEN c.entity_type = 44395
    WHEN 1 THEN c.entity_type = CASE WHEN c.entity_in IS NULL THEN 12273 ELSE 12274 END
    ELSE coalesce(c.entity_type = 4230 AND c.entity_in = 32292 AND c.entity_out = 4230, false)
      -- (an email or a text that went out joins two entities, whom it went to and which one it was, though both types stand under Views)
      OR (mench.rests(c.entity_type) AND num_nonnulls(c.entity_in, c.entity_out) = 2 AND num_nonnulls(c.intent_in, c.intent_out) = 0)
      OR EXISTS (SELECT 1 FROM mench.active_links k WHERE k.entity_out = c.entity_type AND k.entity_in IN (32292, 31777, 13550, 4486) AND k.entity_type = 4230 AND k.intent_in IS NULL AND k.intent_out IS NULL
        AND mench.joins(k.entity_in, c.entity_in IS NOT NULL, c.entity_out IS NOT NULL, c.intent_in IS NOT NULL, c.intent_out IS NOT NULL)) END
$$;
-- Whether an interaction of this type stands: one that nothing replaces or removes. Looked for from the newest back, which finds one at once
CREATE FUNCTION mench.carried(t bigint) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM (SELECT c.id FROM mench.interactions c WHERE c.entity_type = $1 AND NOT EXISTS (SELECT 1 FROM mench.interactions v WHERE v.replaces = c.id) ORDER BY c.id DESC LIMIT 1) x)
$$;
-- Whether a link of this type stands that joins what no kind of it does
CREATE FUNCTION mench.strays(t bigint) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM mench.active_links l WHERE l.entity_type = $1 AND NOT EXISTS (SELECT 1 FROM mench.active_links k WHERE k.entity_out = $1 AND k.entity_in IN (32292, 31777, 13550, 4486) AND k.entity_type = 4230
    AND k.intent_in IS NULL AND k.intent_out IS NULL AND mench.joins(k.entity_in, l.entity_in IS NOT NULL, l.entity_out IS NOT NULL, l.intent_in IS NOT NULL, l.intent_out IS NOT NULL)))
$$;
-- Every type that a link that stands is of, and whether it stands under one of the four kinds, as each of them has to. The
-- types are read one after the other from the index, and not by going through the interactions
CREATE FUNCTION mench.types_carried() RETURNS TABLE (type bigint, ok boolean) LANGUAGE sql STABLE AS $$
  WITH RECURSIVE t AS (SELECT min(c.entity_type) AS type FROM mench.interactions c
    UNION ALL SELECT (SELECT min(c.entity_type) FROM mench.interactions c WHERE c.entity_type > t.type) FROM t WHERE t.type IS NOT NULL)
  SELECT t.type, mench.kinded(t.type) FROM t WHERE t.type NOT IN (12273, 12274, 44395) AND mench.carried(t.type)
$$;

-- New entity or intent:  append(domain, creator, type, p_value => '@handle...' or '#hashtag...')
-- Edit one:          the same, with its id in p_entity_in or p_intent_in and p_replaces => its current version
-- New link:          append(domain, creator, type, two or more slots, p_num, p_value)
-- Change a link:     the new link with p_replaces => the old one
-- Remove anything:   append(domain, creator, <removal type>, p_replaces => the interaction)
-- Replaying what Mench holds today: pass p_id and p_time in id order, SET mench.bulk = 'on', finish with mench.recount().
--
-- Through an app:    append_via(app, domain, creator, type, ...) is every one of the above, and the interaction also says which
--                    app it was written through: an entity under @apps. The server sends every append this way, with the app
--                    in hand (apps/6287.layer.js). append() itself is append_via() with no app, so a caller that names none
--                    writes an interaction whose app is 0.
--
-- At a moment:       append_at(moment, app, domain, creator, type, ...) is append_via() for what was done before it could be
--                    written, such as on a phone without signal (apps/3901682.phone.js). Its time says when it was done, its id
--                    stands where it was written.
CREATE FUNCTION mench.append_via(
  p_app     bigint,
  p_domain  bigint, p_creator bigint, p_type bigint,
  p_entity_in bigint DEFAULT NULL, p_entity_out bigint DEFAULT NULL,
  p_intent_in bigint DEFAULT NULL, p_intent_out bigint DEFAULT NULL,
  p_num     bigint DEFAULT NULL, p_value    text   DEFAULT NULL, p_replaces bigint DEFAULT NULL,
  p_id      bigint DEFAULT NULL, p_time timestamptz DEFAULT NULL
) RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE
  c mench.interactions;
  lines text[];
BEGIN
  PERFORM pg_advisory_xact_lock(64167);                 -- one writer at a time, held until commit: interactions are numbered in the order they are written

  c.id   := coalesce(p_id, nextval('mench.interactions_id_seq'));
  c.time := date_trunc('microseconds', coalesce(p_time, clock_timestamp()));
  c.entity_domain := p_domain; c.entity_creator := p_creator; c.entity_type := p_type;
  c.entity_in := p_entity_in; c.entity_out := p_entity_out; c.intent_in := p_intent_in; c.intent_out := p_intent_out;
  c.num := p_num; c.replaces := p_replaces; c.value := p_value;
  c.entity_app := coalesce(p_app, 0);

  -- a new node points at itself, so nothing is ever patched after insert
  IF num_nonnulls(c.entity_in, c.entity_out, c.intent_in, c.intent_out) = 0 AND c.replaces IS NULL THEN
    IF left(c.value, 1) = '@' THEN c.entity_in := c.id; ELSIF left(c.value, 1) = '#' THEN c.intent_in := c.id; END IF;
  END IF;

  -- whom the picture and the description of an entity name is kept by number (a replay says what was said)
  IF c.entity_type = 12274 AND c.value ~ E'\n' AND coalesce(current_setting('mench.bulk', true), '') <> 'on' THEN
    lines := string_to_array(c.value, E'\n');
    IF coalesce(lines[2], '') || E'\n' || array_to_string(lines[4:], E'\n') ~ '(^|[\s(\["''])[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9]' THEN
      c.value := array_to_string(ARRAY[lines[1], mench.by_number(lines[2]), lines[3]] || string_to_array(mench.by_number(array_to_string(lines[4:], E'\n')), E'\n'), E'\n');
    END IF;
  END IF;

  -- everything a live interaction names must exist (the first interaction names itself)
  IF coalesce(current_setting('mench.bulk', true), '') <> 'on' THEN
    IF c.entity_type <> c.id AND NOT EXISTS (SELECT 1 FROM mench.active_entities WHERE id = c.entity_type) THEN RAISE EXCEPTION 'type % is not an entity', c.entity_type; END IF;
    IF NOT mench.typed(c) THEN
      IF num_nonnulls(c.entity_in, c.entity_out, c.intent_in, c.intent_out) > 1 AND mench.kinded(c.entity_type) THEN
        RAISE EXCEPTION 'a link of type % does not join what this one would', c.entity_type USING ERRCODE = 'MT004', HINT = 'Under Follows a link joins two entities, under Ideas two intents, under Mentions an intent and an entity it names, and under Views an entity and an intent'; END IF;
      RAISE EXCEPTION 'type % is not one an interaction like this can have', c.entity_type USING ERRCODE = 'MT001', HINT = 'An interaction writes an entity, writes an intent, takes an earlier one away, or is a link of a type that stands under Follows, Views, Mentions or Ideas';
    END IF;
    IF c.entity_creator <> c.id AND NOT EXISTS (SELECT 1 FROM mench.active_entities WHERE id = c.entity_creator) THEN RAISE EXCEPTION 'creator % is not an entity', c.entity_creator; END IF;
    IF c.entity_in  IS NOT NULL AND c.entity_in <> c.id AND NOT EXISTS (SELECT 1 FROM mench.active_entities WHERE id = c.entity_in)  THEN RAISE EXCEPTION 'entity % does not exist', c.entity_in;  END IF;
    IF c.entity_out IS NOT NULL AND NOT EXISTS (SELECT 1 FROM mench.active_entities WHERE id = c.entity_out) THEN RAISE EXCEPTION 'entity % does not exist', c.entity_out; END IF;
    IF c.intent_in  IS NOT NULL AND c.intent_in <> c.id AND NOT EXISTS (SELECT 1 FROM mench.active_intents WHERE id = c.intent_in)  THEN RAISE EXCEPTION 'intent % does not exist', c.intent_in;  END IF;
    IF c.intent_out IS NOT NULL AND NOT EXISTS (SELECT 1 FROM mench.active_intents WHERE id = c.intent_out) THEN RAISE EXCEPTION 'intent % does not exist', c.intent_out; END IF;
    IF c.replaces   IS NOT NULL AND NOT EXISTS (SELECT 1 FROM mench.interactions WHERE id = c.replaces)   THEN RAISE EXCEPTION 'interaction % does not exist', c.replaces; END IF;
    -- the app says where an interaction came from and is never a reason to refuse it: one that is not an entity is written as none
    IF c.entity_app <> 0 AND NOT EXISTS (SELECT 1 FROM mench.active_entities WHERE id = c.entity_app) THEN c.entity_app := 0; END IF;
  END IF;

  -- a new type of link: only whoever made the kind it goes under adds one
  IF c.entity_type = 4230 AND c.entity_in IN (32292, 31777, 13550, 4486) AND c.entity_out IS NOT NULL AND coalesce(current_setting('mench.bulk', true), '') <> 'on'
      AND NOT mench.kinded(c.entity_out) AND c.entity_creator <> (SELECT entity_creator FROM mench.active_entities WHERE id = c.entity_in) THEN
    RAISE EXCEPTION 'entity % is no type of link, and only whoever made the kinds of link adds one', c.entity_out USING ERRCODE = 'MT003', HINT = 'Say it with a type there is, and with the entity the link names';
  END IF;

  INSERT INTO mench.interactions (id, time, entity_domain, entity_creator, entity_type, entity_in, entity_out, intent_in, intent_out, num, replaces, value, entity_app)
  VALUES (c.id, c.time, c.entity_domain, c.entity_creator, c.entity_type, c.entity_in, c.entity_out, c.intent_in, c.intent_out, c.num, c.replaces, c.value, c.entity_app);
  PERFORM mench.project(c);

  -- a type is not taken off Mench, nor out of its kind, while an interaction of it stands; nor put under another that does not join what its links do
  IF c.replaces IS NOT NULL AND coalesce(current_setting('mench.bulk', true), '') <> 'on' AND EXISTS (
      SELECT 1 FROM mench.interactions t WHERE t.id = c.replaces AND t.intent_in IS NULL AND t.intent_out IS NULL AND CASE
        WHEN t.entity_out IS NULL THEN NOT EXISTS (SELECT 1 FROM mench.active_entities WHERE id = t.entity_in) AND mench.carried(t.entity_in)
        ELSE t.entity_type = 4230 AND t.entity_in IN (32292, 31777, 13550, 4486) AND (c.entity_in, c.entity_out) IS DISTINCT FROM (t.entity_in, t.entity_out)
          AND CASE WHEN mench.kinded(t.entity_out) THEN mench.strays(t.entity_out) ELSE mench.carried(t.entity_out) END END) THEN
    RAISE EXCEPTION 'interaction % holds a type that others still have, so it stays', c.replaces USING ERRCODE = 'MT002', HINT = 'Take back the interactions of that type first';
  END IF;
  -- what a type does to who may read an intent is said by its place on three lists (Entity Filters, Intent Filters, List Exclusions: limits.js). It is not said otherwise while a link of the type
  -- stands: an intent that was closed by one stays as closed as it was. What the site lays by itself (tray.js) says so with mench.lays
  IF (c.replaces IS NOT NULL OR (c.entity_type = 4230 AND c.entity_in IN (43006, 40792, 40984))) AND coalesce(current_setting('mench.bulk', true), '') <> 'on' AND coalesce(current_setting('mench.lays', true), '') <> 'on' AND EXISTS (
      SELECT 1 FROM (SELECT x.entity_in AS list, x.entity_out AS type, x.value FROM (SELECT c.entity_type, c.entity_in, c.entity_out, c.value UNION ALL SELECT t.entity_type, t.entity_in, t.entity_out, t.value FROM mench.interactions t WHERE t.id = c.replaces) x
        WHERE x.entity_type = 4230 AND x.entity_in IN (43006, 40792, 40984) AND x.entity_out IS NOT NULL) y GROUP BY y.list, y.type, y.value HAVING count(*) = 1 AND mench.carried(y.type)) THEN
    RAISE EXCEPTION 'links of a type stand, so what it does to who may read stays as it is' USING ERRCODE = 'MT005', HINT = 'Entity Filters, Intent Filters and List Exclusions say what a type does. Take back its links first';
  END IF;
  RETURN c.id;
END $$;

CREATE FUNCTION mench.append(
  p_domain  bigint, p_creator bigint, p_type bigint,
  p_entity_in bigint DEFAULT NULL, p_entity_out bigint DEFAULT NULL,
  p_intent_in bigint DEFAULT NULL, p_intent_out bigint DEFAULT NULL,
  p_num     bigint DEFAULT NULL, p_value    text   DEFAULT NULL, p_replaces bigint DEFAULT NULL,
  p_id      bigint DEFAULT NULL, p_time timestamptz DEFAULT NULL
) RETURNS bigint LANGUAGE plpgsql AS $$
BEGIN
  RETURN mench.append_via(NULL, p_domain, p_creator, p_type, p_entity_in, p_entity_out, p_intent_in, p_intent_out, p_num, p_value, p_replaces, p_id, p_time);
END $$;

CREATE FUNCTION mench.append_at(
  p_moment  timestamptz, p_app bigint,
  p_domain  bigint, p_creator bigint, p_type bigint,
  p_entity_in bigint DEFAULT NULL, p_entity_out bigint DEFAULT NULL,
  p_intent_in bigint DEFAULT NULL, p_intent_out bigint DEFAULT NULL,
  p_num     bigint DEFAULT NULL, p_value    text   DEFAULT NULL, p_replaces bigint DEFAULT NULL
) RETURNS bigint LANGUAGE plpgsql AS $$
BEGIN
  RETURN mench.append_via(p_app, p_domain, p_creator, p_type, p_entity_in, p_entity_out, p_intent_in, p_intent_out, p_num, p_value, p_replaces, NULL, p_moment);
END $$;

-- Remove content: an interaction that is the receipt says who took it down and why, then the value is blanked.
-- A live entity or intent keeps its name: an emptied version is appended first.
-- (`p_app`: the app it was done through, as in append_via: the server says it, apps/6287.layer.js)
CREATE FUNCTION mench.takedown_via(p_app bigint, p_interaction bigint, p_creator bigint, p_type bigint, p_reason text DEFAULT NULL)
RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE t mench.interactions; receipt bigint;
BEGIN
  SELECT * INTO STRICT t FROM mench.interactions WHERE id = p_interaction;
  IF t.value IS NULL THEN RETURN NULL; END IF;
  IF EXISTS (SELECT 1 FROM mench.active_intents WHERE version = t.id) THEN
    PERFORM mench.append_via(p_app, t.entity_domain, t.entity_creator, t.entity_type, p_intent_in => t.intent_in, p_replaces => t.id, p_value => split_part(t.value, E'\n', 1));
  ELSIF EXISTS (SELECT 1 FROM mench.active_entities WHERE version = t.id) THEN
    PERFORM mench.append_via(p_app, t.entity_domain, t.entity_creator, t.entity_type, p_entity_in => t.entity_in, p_replaces => t.id, p_value => split_part(t.value, E'\n', 1));
  END IF;
  receipt := mench.append_via(p_app, t.entity_domain, p_creator, p_type, p_replaces => t.id, p_value => p_reason);
  UPDATE mench.interactions SET value = NULL WHERE id = t.id;
  RETURN receipt;
END $$;
CREATE FUNCTION mench.takedown(p_interaction bigint, p_creator bigint, p_type bigint, p_reason text DEFAULT NULL)
RETURNS bigint LANGUAGE plpgsql AS $$
BEGIN
  RETURN mench.takedown_via(NULL, p_interaction, p_creator, p_type, p_reason);
END $$;

-- ---------------------------------------------------------------------------
-- 5. READS
-- ---------------------------------------------------------------------------
-- A whole conversation in one round trip. p_types = the idea types that sequence intents.
CREATE FUNCTION mench.tree(p_root bigint, p_types bigint[], p_max_depth int DEFAULT 64)
RETURNS TABLE (id bigint, parent bigint, depth int, num bigint) LANGUAGE sql STABLE AS $$
  WITH RECURSIVE t AS (
    SELECT p_root AS id, NULL::bigint AS parent, 0 AS depth, NULL::bigint AS num, ARRAY[p_root] AS path
    UNION ALL
    SELECT l.intent_out, t.id, t.depth + 1, l.num, t.path || l.intent_out
    FROM t JOIN mench.active_links l ON l.intent_in = t.id AND l.entity_type = ANY (p_types) AND l.intent_out IS NOT NULL
    WHERE l.intent_out <> ALL (t.path) AND t.depth < p_max_depth
  )
  SELECT id, parent, depth, num FROM t
$$;

-- ---------------------------------------------------------------------------
-- 6. THE CACHES, FROM THE INTERACTIONS ALONE
-- ---------------------------------------------------------------------------
-- What the three caches hold when they are made of nothing but the interactions: three temporary tables, now_entities, now_intents and
-- now_links. It comes to what mench.project() comes to one after the other, but reads them all at once. So a handle that
-- two entities held for a while, as the earlier platform allowed, is no trouble: only who holds it at the end counts.
CREATE FUNCTION mench.replay() RETURNS void LANGUAGE plpgsql SET work_mem = '256MB' AS $$
BEGIN
  DROP TABLE IF EXISTS now_merges, now_nodes, now_links, now_entities, now_intents;
  -- each merge, and who that entity is today, should the other have been merged too. It holds for the interactions between the merge
  -- of that entity before it (since) and itself
  CREATE TEMP TABLE now_merges ON COMMIT DROP AS
  WITH RECURSIVE m AS (
    SELECT c.id, c.entity_in AS was, c.entity_out AS other, coalesce(lag(c.id) OVER (PARTITION BY c.entity_in ORDER BY c.id), 0) AS since
      FROM mench.interactions c JOIN mench.interactions t ON t.id = c.replaces
     WHERE c.replaces IS NOT NULL AND c.entity_in IS NOT NULL AND c.entity_out <> c.entity_in AND c.intent_in IS NULL AND c.intent_out IS NULL
       AND t.entity_in = c.entity_in AND num_nonnulls(t.entity_out, t.intent_in, t.intent_out) = 0),
  w AS (SELECT id, was, since, other AS now, id AS at FROM m
        UNION ALL SELECT w.id, w.was, w.since, n.other, n.id FROM w JOIN m n ON n.was = w.now AND n.since < w.at AND n.id > w.at)
  SELECT DISTINCT ON (id) id, was, since, now FROM w ORDER BY id, at DESC;

  -- each entity and intent that stands: its last version, and the first of its present life, whose creator is its own. A life
  -- ends where the version that stood then was removed, or where the entity was merged
  CREATE TEMP TABLE now_nodes ON COMMIT DROP AS
  WITH v AS (SELECT id, coalesce(entity_in, intent_in) AS node, entity_in IS NOT NULL AS is_entity, entity_creator AS creator, lead(id) OVER (PARTITION BY coalesce(entity_in, intent_in) ORDER BY id) AS next
               FROM mench.interactions WHERE num_nonnulls(entity_in, entity_out, intent_in, intent_out) = 1),
  ends AS (SELECT v.node, d.id FROM v JOIN mench.interactions d ON d.replaces = v.id AND num_nonnulls(d.entity_in, d.entity_out, d.intent_in, d.intent_out) = 0 AND (v.next IS NULL OR d.id < v.next)
           UNION ALL SELECT was, id FROM now_merges),
  stands AS (SELECT l.node, l.is_entity, l.id AS version, coalesce(max(e.id), 0) AS after FROM v l LEFT JOIN ends e ON e.node = l.node WHERE l.next IS NULL GROUP BY 1, 2, 3 HAVING coalesce(max(e.id), 0) < l.id)
  SELECT DISTINCT ON (s.node) s.node, s.is_entity, s.version, v.id AS born, v.creator FROM stands s JOIN v ON v.node = s.node AND v.id > s.after ORDER BY s.node, v.id;

  -- each link nothing replaces or removes, naming whom its entities are today. A merge is an interaction, not a link of the caches, and what rests is in none
  CREATE TEMP TABLE now_links ON COMMIT DROP AS
  SELECT c.id, c.entity_type AS type, coalesce(mc.now, c.entity_creator) AS creator, coalesce(mi.now, c.entity_in) AS entity_in, coalesce(mo.now, c.entity_out) AS entity_out, c.intent_in, c.intent_out, c.num, c.value
    FROM mench.interactions c
    LEFT JOIN now_merges mc ON mc.was = c.entity_creator AND c.id < mc.id AND c.id > mc.since
    LEFT JOIN now_merges mi ON mi.was = c.entity_in  AND c.id < mi.id AND c.id > mi.since
    LEFT JOIN now_merges mo ON mo.was = c.entity_out AND c.id < mo.id AND c.id > mo.since
   WHERE num_nonnulls(c.entity_in, c.entity_out, c.intent_in, c.intent_out) >= 2 AND NOT mench.rests(c.entity_type)
     AND NOT EXISTS (SELECT 1 FROM mench.interactions v WHERE v.replaces = c.id) AND NOT EXISTS (SELECT 1 FROM now_merges m WHERE m.id = c.id);

  CREATE TEMP TABLE now_entities ON COMMIT DROP AS
  SELECT n.node AS id, n.version, coalesce(m.now, n.creator) AS creator, substr(l.lines[1], 2) AS handle, l.lines[3] AS name, l.lines[2] AS cover, nullif(array_to_string(l.lines[4:], E'\n'), '') AS bio, coalesce(s.stats, '{}') AS stats
    FROM now_nodes n JOIN mench.interactions c ON c.id = n.version CROSS JOIN LATERAL (SELECT string_to_array(c.value, E'\n') AS lines) l
    LEFT JOIN now_merges m ON m.was = n.creator AND n.born < m.id AND n.born > m.since
    LEFT JOIN (SELECT node, jsonb_object_agg(type::text, k) AS stats FROM (
        SELECT entity_in AS node, type, count(*) AS k FROM now_links WHERE intent_in IS NULL AND intent_out IS NULL GROUP BY 1, 2) x GROUP BY 1) s ON s.node = n.node
   WHERE n.is_entity;

  CREATE TEMP TABLE now_intents ON COMMIT DROP AS
  SELECT n.node AS id, n.version, coalesce(m.now, n.creator) AS creator, substr(split_part(c.value, E'\n', 1), 2) AS hashtag, nullif(substr(c.value, strpos(c.value, E'\n') + 1), c.value) AS body, coalesce(s.stats, '{}') AS stats
    FROM now_nodes n JOIN mench.interactions c ON c.id = n.version
    LEFT JOIN now_merges m ON m.was = n.creator AND n.born < m.id AND n.born > m.since
    LEFT JOIN (SELECT node, jsonb_object_agg(type::text, k) AS stats FROM (
        SELECT CASE WHEN entity_in IS NULL AND entity_out IS NULL THEN intent_out ELSE coalesce(intent_in, intent_out) END AS node, type, count(*) AS k
          FROM now_links WHERE intent_in IS NOT NULL OR intent_out IS NOT NULL GROUP BY 1, 2) x GROUP BY 1) s ON s.node = n.node
   WHERE NOT n.is_entity;
END $$;

-- Whether the caches hold what the interactions alone say. It changes nothing. Asked in a transaction that is REPEATABLE READ it
-- reads one moment of Mench, and nobody waits for it. For each cache: how many rows it holds, how many are the same in
-- the replay, how many the cache lacks, how many it has that the interactions do not say, and how many differ; then the counters.
CREATE FUNCTION mench.compare() RETURNS TABLE (cache text, held bigint, same bigint, lacks bigint, extra bigint, differ bigint) LANGUAGE plpgsql AS $$
BEGIN
  PERFORM mench.replay();
  UPDATE now_entities SET cover = mench.by_name(cover), bio = mench.by_name(bio) WHERE coalesce(cover, '') || E'\n' || coalesce(bio, '') ~ '[@#]\{[0-9]+\}';
  RETURN QUERY SELECT 'entities', count(u.id), count(*) FILTER (WHERE u.version = n.version AND u.entity_creator = n.creator AND u.handle = n.handle AND (u.name, u.cover, u.bio) IS NOT DISTINCT FROM (n.name, n.cover, n.bio)),
      count(*) FILTER (WHERE u.id IS NULL), count(*) FILTER (WHERE n.id IS NULL), count(*) FILTER (WHERE u.id = n.id AND NOT (u.version = n.version AND u.entity_creator = n.creator AND u.handle = n.handle AND (u.name, u.cover, u.bio) IS NOT DISTINCT FROM (n.name, n.cover, n.bio)))
    FROM mench.active_entities u FULL JOIN now_entities n ON n.id = u.id;
  RETURN QUERY SELECT 'intents', count(p.id), count(*) FILTER (WHERE p.version = n.version AND p.entity_creator = n.creator AND p.hashtag = n.hashtag AND p.body IS NOT DISTINCT FROM n.body),
      count(*) FILTER (WHERE p.id IS NULL), count(*) FILTER (WHERE n.id IS NULL), count(*) FILTER (WHERE p.id = n.id AND NOT (p.version = n.version AND p.entity_creator = n.creator AND p.hashtag = n.hashtag AND p.body IS NOT DISTINCT FROM n.body))
    FROM mench.active_intents p FULL JOIN now_intents n ON n.id = p.id;
  RETURN QUERY SELECT 'links', count(l.id), count(*) FILTER (WHERE (l.entity_type, l.entity_creator, l.entity_in, l.entity_out, l.intent_in, l.intent_out, l.num, l.value) IS NOT DISTINCT FROM (n.type, n.creator, n.entity_in, n.entity_out, n.intent_in, n.intent_out, n.num, n.value)),
      count(*) FILTER (WHERE l.id IS NULL), count(*) FILTER (WHERE n.id IS NULL), count(*) FILTER (WHERE l.id = n.id AND (l.entity_type, l.entity_creator, l.entity_in, l.entity_out, l.intent_in, l.intent_out, l.num, l.value) IS DISTINCT FROM (n.type, n.creator, n.entity_in, n.entity_out, n.intent_in, n.intent_out, n.num, n.value))
    FROM mench.active_links l FULL JOIN now_links n ON n.id = l.id;
  RETURN QUERY SELECT 'counts of entities', count(*), count(*) FILTER (WHERE u.stats = n.stats), 0::bigint, 0::bigint, count(*) FILTER (WHERE u.stats <> n.stats) FROM mench.active_entities u JOIN now_entities n ON n.id = u.id;
  RETURN QUERY SELECT 'counts of intents', count(*), count(*) FILTER (WHERE p.stats = n.stats), 0::bigint, 0::bigint, count(*) FILTER (WHERE p.stats <> n.stats) FROM mench.active_intents p JOIN now_intents n ON n.id = p.id;
  -- and the types of the links that stand: those under one of the four kinds, and any that is not
  RETURN QUERY SELECT 'types of links', count(*), count(*) FILTER (WHERE x.ok), 0::bigint, count(*) FILTER (WHERE NOT x.ok), 0::bigint FROM mench.types_carried() x;
  -- and what the links join: what the kind of their type does, and any that joins something else
  RETURN QUERY SELECT 'ends of links', coalesce(sum(x.n), 0)::bigint, coalesce(sum(x.n) FILTER (WHERE x.ok), 0)::bigint, 0::bigint, 0::bigint, coalesce(sum(x.n) FILTER (WHERE NOT x.ok), 0)::bigint FROM (
    SELECT p.n, EXISTS (SELECT 1 FROM mench.active_links k WHERE k.entity_out = p.type AND k.entity_in IN (32292, 31777, 13550, 4486) AND k.entity_type = 4230 AND k.intent_in IS NULL AND k.intent_out IS NULL AND mench.joins(k.entity_in, p.up, p.down, p.lft, p.rght)) AS ok
      FROM (SELECT entity_type AS type, entity_in IS NOT NULL AS up, entity_out IS NOT NULL AS down, intent_in IS NOT NULL AS lft, intent_out IS NOT NULL AS rght, count(*) AS n FROM mench.active_links GROUP BY 1, 2, 3, 4, 5) p) x;
END $$;

-- Empty the three caches and fill them from the interactions alone. Nothing is written or read meanwhile.
CREATE FUNCTION mench.rebuild() RETURNS bigint LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(64167);
  PERFORM mench.replay();
  TRUNCATE mench.active_entities, mench.active_intents, mench.active_links;
  INSERT INTO mench.active_entities (id, version, entity_creator, handle, name, cover, bio, stats) SELECT id, version, creator, handle, name, cover, bio, stats FROM now_entities ORDER BY id;
  INSERT INTO mench.active_intents (id, version, entity_creator, hashtag, body, stats) SELECT id, version, creator, hashtag, body, stats FROM now_intents ORDER BY id;
  INSERT INTO mench.active_links (id, entity_type, entity_creator, entity_in, entity_out, intent_in, intent_out, num, value) SELECT id, type, creator, entity_in, entity_out, intent_in, intent_out, num, value FROM now_links ORDER BY id;
  UPDATE mench.active_entities SET cover = mench.by_name(cover), bio = mench.by_name(bio) WHERE coalesce(cover, '') || E'\n' || coalesce(bio, '') ~ '[@#]\{[0-9]+\}';
  RETURN (SELECT count(*) FROM mench.interactions);
END $$;

-- ---------------------------------------------------------------------------
-- 7. THE SITE KEY
-- ---------------------------------------------------------------------------
-- Not here. It signs sessions and sign-in codes, makes the fingerprint an import finds its records by, and locks the
-- files of limited intents in the public file store; it protects no value on Mench. It is the setting MENCH_SITE_KEY,
-- outside the database, so that no change to the database can lose it and no copy of it carries it. See sitekey.js.
