// App 5705313 on mench.com: Fork (@fork).
// The fork (the app @fork): a basic Mench that anyone can start their own from, on their own Postgres and their own copy of the
// code, as TalkToGenie.ai may.
//
// The code is open (github.com/askmench/webapp): a fork of it is GitHub's own. What this file makes is the other half,
// Mench to start it on: one SQL file that creates the schema in an empty database and writes the basic entities into
// it, with the ids, the birth handles and the versions they have here, since the code finds them by those.
//
//   in it        every entity the code names (a handle it was born with, written in quotes anywhere in the code, or its
//                id written as a number) that the founder wrote (whoever wrote the home site), the site
//                itself or another of these entities; every link type under the four kinds; every version of each of these
//                entities as it was born and as it is now; and the live links between them. Of the intents, the skills the core
//                engine works by and what they lead to (skills.js), and the loops the site keeps for itself (6172865.kept.js): the code
//                holds none of their words, so a fork starts with them as they read here.
//   not in it    anyone: no member, nobody with an email or a phone, nothing a member wrote, no site but the home one
//                (entity 2738), no space. No private value: nothing under a private field (@PrivateValues, the contacts, the old
//                service secrets), no value kept on a Follow but the entity it is for, no link of a hidden type, no value that reads like an
//                address or a key. No views, no sessions, no keys: whoever starts the fork makes its site key and sets it
//                as MENCH_SITE_KEY (sitekey.js).
//   rewritten    a fork starts its own Mench, so every interaction is written by its home site (domain 2738), and an interaction
//                whose writer is not in it is written by the home site too. A link starts there as it is now, with no
//                history. An entity keeps two interactions: the one it was born with (its id, and the handle the code finds it
//                by, or the handle it has today where the code goes by the number) and the one it reads as now, which replaces it. The
//                versions between are left out: the earlier platform once let two entities hold one handle while it moved from one to the other, which a replay
//                of every version would refuse. The caches are written from the last state, not replayed.
//
// The file is made from Mench as it is, at most once in six hours, and kept until then: GET /fork.sql gives it,
// /api/fork says what is in it.
'use strict';
const mench = require('../interactions'), { made } = require('../memory'), { picture } = require('./3898679.pictures');
const { under } = require('../db/keep');                      // the schema under a postfix
const { isRef } = require('../listed');
const fs = require('fs'), path = require('path');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const spaces = require('../spaces');                      // which entities are spaces

// The names and the numbers the code is written with: every word in quotes (a handle or a hashtag it may look for) and
// every number of three to eight digits (an id). Read from the code itself, so a fork of a changed code carries what that
// code needs. Tests and Genie's own app are left out.
function namesInCode(root = path.join(__dirname, '..')) {
  const words = new Set(), numbers = new Set(), files = [];
  const walk = dir => {
    for (const f of fs.readdirSync(dir)) {
      if (/^(node_modules|\.git|genie|coverage|extension)$/.test(f)) continue;      // (extension/: Mench for Chrome, a program of its own. What it names is asked below)
      const p = path.join(dir, f), st = fs.statSync(p);
      if (st.isDirectory()) walk(p); else if (/\.(js|html)$/.test(f) && !/\.test\.js$/.test(f)) files.push(p);
    }
  };
  walk(root);
  for (const f of files) {
    const t = fs.readFileSync(f, 'utf8');
    for (const m of t.matchAll(/['"`@#]([A-Za-z][A-Za-z0-9_]{1,54})(?=['"`\s,.:)\]])/g)) words.add(m[1].toLowerCase());
    for (const m of t.matchAll(/\b([A-Za-z][A-Za-z0-9_]{1,54}): 0\b/g)) words.add(m[1].toLowerCase());      // (server.js, WORDS: an entity found by its birth)
    for (const m of t.matchAll(/(?<![\w.#-])(\d{3,8})(?![\w.])/g)) numbers.add(m[1]);
  }
  for (const h of require('./7722704.set').asked.N) words.add(h.toLowerCase());      // the numbers Mench for Chrome goes by, which the site reads from its files and gives it
  return { words, numbers, files: files.length };
}

// A value that may be someone's: an email address, a phone number, or a long run of letters and digits (a key, a token)
// outside a web address. A link with such a value is left out of the fork.
const PERSONAL = v => {
  const s = String(v || '');
  if (!s) return false;
  if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(s)) return true;
  const address = /^https?:\/\/\S+$/.test(s);                       // a web address: its digits and long names are its own
  if (address && /[?&#](api[_-]?key|key|token|access[_-]?token|secret|sig|signature|password|auth|code)=/i.test(s)) return true;      // unless it carries a key
  if (!address && /(^|[^\d])\+?\d[\d ().-]{8,}\d([^\d]|$)/.test(s) && !/^\d{4}-\d{2}-\d{2}/.test(s)) return true;
  if (!address && /[A-Za-z0-9_-]{32,}/.test(s)) return true;
  return /\b(sk|pk|rk)[-_][A-Za-z0-9]/.test(s) || /\bAKIA[0-9A-Z]{12,}/.test(s);
};

// The three caches written from the last state of the interactions, and the next interaction number: the same statements for the file
// and for a fork made inside this database
const CACHES = [
  "INSERT INTO mench.active_entities (id, version, entity_creator, handle, name, cover, bio)",
  "  SELECT v.entity_in, v.id, b.entity_creator, substr(v.l[1], 2), v.l[3], v.l[2], nullif(array_to_string(v.l[4:], E'\\n'), '')",
  "  FROM (SELECT DISTINCT ON (entity_in) id, entity_in, string_to_array(value, E'\\n') AS l FROM mench.interactions",
  "        WHERE num_nonnulls(entity_in, entity_out, intent_in, intent_out) = 1 AND entity_in IS NOT NULL ORDER BY entity_in, id DESC) v",
  "  JOIN mench.interactions b ON b.id = v.entity_in;",
  "INSERT INTO mench.active_intents (id, version, entity_creator, hashtag, body)",
  "  SELECT v.intent_in, v.id, b.entity_creator, substr(split_part(v.value, E'\\n', 1), 2), substr(v.value, strpos(v.value, E'\\n') + 1)",
  "  FROM (SELECT DISTINCT ON (intent_in) id, intent_in, value FROM mench.interactions WHERE num_nonnulls(entity_in, entity_out, intent_in, intent_out) = 1 AND intent_in IS NOT NULL ORDER BY intent_in, id DESC) v",
  "  JOIN mench.interactions b ON b.id = v.intent_in;",
  "INSERT INTO mench.active_links (id, entity_type, entity_creator, entity_in, entity_out, intent_in, intent_out, num, value)",
  "  SELECT id, entity_type AS type, entity_creator AS creator, entity_in, entity_out, intent_in, intent_out, num, value FROM mench.interactions WHERE num_nonnulls(entity_in, entity_out, intent_in, intent_out) >= 2;",
  'SELECT mench.recount();',
  "SELECT setval('mench.interactions_id_seq', (SELECT max(id) FROM mench.interactions));"];

// One value in PostgreSQL's COPY text form
const cell = v => v === null || v === undefined ? '\\N' : String(v).replace(/\\/g, '\\\\').replace(/\t/g, '\\t').replace(/\n/g, '\\n').replace(/\r/g, '\\r');
const ID = require('../ids'), { NEXT, INTENT } = ID;
// The lists a fork takes along with everything in them, by the handles they were born with: the apps of a connector group, the
// fields of a profile a connection fills in, the tests, the menus, the words, the fonts, the prices and versions of the AI models, the lists of the numbers the site decides by (numbers.js), the superpowers (rights.js), the colors, which a sheet names as var(--blue)
const VERSIONS = /(versions|models)$/, WHOLE = new RegExp('(apps|profile|price)$|' + VERSIONS.source + '|^(pms|test|context|menus|words|ai|connectorgroups|channels|bookingchannels|timerange|optimizecontext|leftmenuwidgets|appkinds|appindustries|numbersthatdecide|numbersthatwait|numbersofhowmany|fontsize|bodyfontstyle|headerfontstyle|interface|colors$|superpowers$)');
const COLUMNS = ['id', 'time', 'entity_domain', 'entity_creator', 'entity_type', 'entity_in', 'entity_out', 'intent_in', 'intent_out', 'num', 'replaces', 'value'];

module.exports = ({ q, pool = null, born, HOME, INCLUDE, FOLLOW, ACTIVE, NOTIFY, CONTACTS, SECRET, KINDS, LIMITS, DOMAINS = 0, GUEST = ID.GUEST, ENTITY = ID.ENTITY, privateFields, hiddenTypes, skills = () => [], sites = async () => [], email = x => x, phone = x => x, build: commit = '', log = () => {} }) => {
  const N = Number, S$ = x => String(x);

  // The basic entities and the interactions that carry them. `withSites`: every site Mench gives a domain comes too (a fork made
  // inside this database, below); the file for an empty database starts with the home site alone, as before.
  async function basic(withSites) {
    const code = namesInCode();
    const BORN = born.BORN('u');
    const entities = await mench.entities(q, {}, `u.id, ${BORN} AS born`);
    const sets = async (sql, args) => new Set((await q(sql, args)).map(r => S$(r.id)));
    // people: the members (under @ActiveMembers or a state of @NotificationLevel) and whoever holds an email or a phone
    const people = await sets(`SELECT DISTINCT entity_out AS id FROM mench.active_links WHERE entity_type = $1 AND intent_in IS NULL AND intent_out IS NULL AND entity_out IS NOT NULL
      AND (entity_in = $2 OR entity_in IN (SELECT entity_out FROM mench.active_links WHERE entity_in = $3 AND entity_type = $1 AND intent_in IS NULL AND intent_out IS NULL))
      UNION SELECT DISTINCT entity_out FROM mench.active_links WHERE entity_in = ANY($4::bigint[]) AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL`, [INCLUDE, ACTIVE, NOTIFY, CONTACTS]);
    // what a fork starts without: every site but the home one, every connection a member made, every space (spaces.js)
    const domains = N(DOMAINS) || await born.idOf(q, 'Domains').catch(() => 0), connections = await born.idOf(q, 'PMSConnections').catch(() => 0);
    const theirs = await mench.links(sets, { entity_type: INCLUDE, entity_in: [domains, connections], entity_out: mench.SOME, alone: true }, 'DISTINCT entity_out AS id');
    for (const id of (await spaces.now()).byId.keys()) theirs.add(S$(id));
    theirs.delete(S$(HOME));
    const siteIds = withSites ? (await mench.links(q, { entity_type: INCLUDE, entity_in: domains, entity_out: mench.SOME, alone: true, value: { match: '[.]' } }, 'DISTINCT entity_out AS id')).map(r => S$(r.id)) : [];
    const site = new Set(siteIds);
    // the link types: the four kinds, and what is placed under them, two levels down
    const types = new Set(KINDS.map(S$));
    for (let front = [...types], d = 0; d < 2 && front.length; d++) {
      const got = await mench.links(q, { entity_type: INCLUDE, entity_in: front, entity_out: mench.SOME, alone: true }, 'DISTINCT entity_out');
      front = got.map(r => S$(r.entity_out)).filter(x => !types.has(x)); front.forEach(x => types.add(x));
    }
    const keep = new Set([S$(HOME), ...types]);
    for (const u of entities) if (code.words.has(u.born) || code.numbers.has(S$(u.id))) keep.add(S$(u.id));
    for (const id of [...keep]) if ((people.has(id) || theirs.has(id)) && id !== S$(HOME)) keep.delete(id);
    for (const id of site) keep.add(id);      // the sites, with their domains: kept whoever made them
    // written by the founder, the site, or one of these entities: an entity a member made that only shares a word with the code is theirs
    const writer = new Map((await mench.interactions(q, { id: [...keep] }, 'id, entity_creator AS creator')).map(r => [S$(r.id), S$(r.creator)]));
    const founder = writer.get(S$(HOME));
    for (let changed = true; changed;) {
      changed = false;
      for (const id of [...keep]) { const w = writer.get(id); if (!types.has(id) && !site.has(id) && id !== S$(HOME) && w !== founder && w !== S$(HOME) && w !== id && !keep.has(w)) { keep.delete(id); changed = true; } }
    }
    // what the platform's own lists hold (WHOLE): the code names the list and reads the rest from Mench. Only what the founder or the site made and placed there
    // (only those lists are asked for, and where each list of versions stands: under others the code names stand everybody, and every booking)
    const born$ = new Map(entities.map(u => [S$(u.id), u.born || ''])), placed = (end, ids) => q(`SELECT DISTINCT l.entity_in AS list, l.entity_out AS id FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_out
      WHERE l.entity_type = $1 AND l.${end} = ANY($2::bigint[]) AND l.intent_in IS NULL AND l.intent_out IS NULL AND l.entity_creator = ANY($3::bigint[]) AND u.entity_creator = ANY($3::bigint[])`, [INCLUDE, ids, [founder, S$(HOME)]]);
    const versions = await placed('entity_out', entities.filter(u => VERSIONS.test(u.born || '')).map(u => u.id));
    for (let front = [...keep]; front.length;) {
      const now = new Set(front), got = [...await placed('entity_in', front.filter(id => WHOLE.test(born$.get(id)))), ...versions.filter(r => now.has(S$(r.list)))];
      front = [...new Set(got.map(r => S$(r.id)))].filter(id => !keep.has(id) && !people.has(id) && !theirs.has(id)); front.forEach(id => keep.add(id));
    }
    // the skills the core engine works by, the loops the site keeps for itself, and every intent they lead to: open ones alone, by whoever wrote the skills
    const intents = (await q(`WITH RECURSIVE t AS (SELECT p.id FROM mench.active_intents p WHERE p.id = ANY($1::bigint[]) UNION
        SELECT p.id FROM t JOIN mench.active_links l ON l.intent_in = t.id AND l.entity_type = ${NEXT} AND l.entity_in IS NULL AND l.entity_out IS NULL JOIN mench.active_intents p ON p.id = l.intent_out AND p.entity_creator IN (SELECT entity_creator FROM mench.active_intents WHERE id = ANY($1::bigint[])))
      SELECT t.id FROM t WHERE NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = t.id AND x.entity_type = ANY($2::bigint[]))`, [(await skills()).map(N), LIMITS])).map(r => S$(r.id));
    for (const r of intents.length ? await mench.links(q, { intent_in: intents, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT entity_in AS id') : []) if (!people.has(S$(r.id)) && !theirs.has(S$(r.id))) keep.add(S$(r.id));      // and what they are about
    const entityIds = [...keep];

    // what may not leave: the private fields and the hidden types
    const secret = new Set([...SECRET, ...(await privateFields())].map(S$)), hidden = new Set([...(await hiddenTypes())].map(S$));

    // the interactions: each entity as it was born and as it reads now, then the live links between them
    const interactions = [], now = new Map((await mench.entities(q, { id: entityIds }, 'id, version, handle, cover, name')).map(r => [S$(r.id), r])), called = new Map(Object.entries(ID.CALLED).map(([name, id]) => [S$(id), name]));
    // (whom a description names is said by name here: a fork may not hold them. Those it holds are given their number at its first start: apps/31912.refnames.js)
    for (const r of await mench.interactions(q, { id: [...new Set([...entityIds, ...[...now.values()].map(u => S$(u.version))])] }, COLUMNS.map(k => (k === 'value' ? 'mench.by_name(value) AS value' : k)).join(', '), 'id')) {
      const id = S$(r.id), u = now.get(id);
      if (id !== S$(r.entity_in)) r.replaces = r.entity_in;          // the version it reads as now replaces the one it was born with
      // ...and that one says what the code finds it by, and what it is called now: nothing it was called on the way here
      else if (u && S$(u.version) !== id && r.value !== null) { const was = String(r.value).split('\n')[0].slice(1); r.value = ['@' + (called.get(id) || (code.numbers.has(id) && !code.words.has(was.toLowerCase()) ? u.handle : was)), u.cover || '', u.name || ''].join('\n'); }
      interactions.push(r);
    }
    // (which version each reads as is asked first: "this one or its version" in one question has every interaction there is read)
    const asNow = intents.length ? (await mench.intents(q, { id: intents }, 'version')).map(r => S$(r.version)) : [];
    for (const r of intents.length ? await mench.interactions(q, { id: [...new Set([...intents, ...asNow])] }, COLUMNS.join(', '), 'id') : []) {
      if (S$(r.id) !== S$(r.intent_in)) r.replaces = r.intent_in;
      interactions.push(r);
    }
    let dropped = 0;
    // between two of these entities, read from the one that stands under the other (a few lists hold everybody, and nobody stands under many); and what each of these intents says itself: laid by whoever wrote it, or changed it since
    const links = await q(`SELECT l.id, c.time, l.entity_type AS type, l.entity_creator AS creator, l.entity_in, l.entity_out, l.intent_in, l.intent_out, l.num, l.value FROM (
        SELECT l.* FROM unnest($1::bigint[]) AS k(id) JOIN mench.active_links l ON l.entity_out = k.id WHERE l.entity_in = ANY($1::bigint[]) AND l.intent_in IS NULL AND l.intent_out IS NULL
        UNION ALL SELECT l.* FROM mench.active_links l WHERE l.intent_in = ANY($2::bigint[]) AND l.entity_out IS NULL AND (l.entity_in = ANY($1::bigint[]) OR (l.entity_in IS NULL AND l.intent_out = ANY($2::bigint[]))) AND l.entity_creator IN (SELECT v.entity_creator FROM mench.interactions v WHERE v.intent_in = l.intent_in AND v.entity_type = ${INTENT} AND v.entity_in IS NULL AND v.entity_out IS NULL AND v.intent_out IS NULL)
      ) l JOIN mench.interactions c ON c.id = l.id`, [entityIds, intents]);
    for (const l of links) {
      // a value under a private field is a link from that field (to whoever holds it); where the field is placed carries none
      if (!keep.has(S$(l.type)) || hidden.has(S$(l.type)) || secret.has(S$(l.entity_in))) { dropped++; continue; }
      const value = N(l.type) === N(FOLLOW) && !isRef(l.value) ? null : l.value;      // what a follower keeps on a Follow (an app's key) stays here; what one is for (@NamedAfter, listed.js) goes along
      if (PERSONAL(value)) { dropped++; continue; }
      interactions.push({ id: l.id, time: l.time, entity_domain: HOME, entity_creator: l.creator, entity_type: l.type, entity_in: l.entity_in, entity_out: l.entity_out, intent_in: l.intent_in, intent_out: l.intent_out, num: l.num, replaces: null, value });
    }
    interactions.sort((a, b) => N(a.id) - N(b.id));
    const ids = new Set(interactions.map(c => S$(c.id)));
    for (const c of interactions) {
      c.entity_domain = HOME;
      if (!keep.has(S$(c.entity_creator))) c.entity_creator = HOME;                // written by someone the fork does not hold: written by its home site
      if (c.replaces !== null && !ids.has(S$(c.replaces))) c.replaces = null;   // a version that replaced one not carried over starts the entity afresh
      if (!keep.has(S$(c.entity_type))) c.entity_type = c.intent_in && !c.entity_in ? INTENT : ID.ENTITY;      // an entity or an intent, by the types the code writes them with
    }

    const linkCount = interactions.filter(c => [c.entity_in, c.entity_out, c.intent_in, c.intent_out].filter(x => x !== null && x !== undefined).length >= 2).length;
    return { interactions, entities: entityIds.length, intents: intents.length, links: linkCount, left: dropped, people: people.size, sites: siteIds.length };
  }

  async function make() {
    const t0 = Date.now(), b = await basic(false), interactions = b.interactions, dropped = b.left;
    const day = new Date().toISOString().slice(0, 10);
    const about = { made: new Date().toISOString(), day, build: commit || undefined, entities: b.entities, intents: b.intents, links: b.links, interactions: interactions.length, left: dropped,
      people: b.people, file: 'mench-basic-' + day + '.sql' };
    const schema = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
    const head = [
      Sx('SayABasicMenchTheSchemaAndTheEntitiesTheCodeNee45ur', "A basic {Mench}: the schema and the {entities} the code needs, to start {a Mench} of your own on an empty {PostgreSQL} database."),
      Sx('SayMadeFromBuildAt7sxi', "Made {} from build {}, at {}.", about.made, commit || '?', 'mench.com/fork'),
      Sx('SayEntitiesIntentsAndLinksInInteractionsNoMembe3lre', "{} {entities}, {} {intents} and {} {links}, in {} {interactions}. No {member}, no {private value}, no key.", about.entities, about.intents, about.links, about.interactions),
      Sx('SayLoadItOnceIntoAnEmptyDatabase2vtj', "Load it once, into an empty database: {}", 'psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f ' + about.file),
      Sx('SayThenRunTheCodeWithSetReadForTheRest2mfq', "Then run the code ({}) with {} set. Read {} for the rest.", 'github.com/askmench/webapp', 'DATABASE_URL', 'mench.com/fork')].map(l => '-- ' + l.replace(/\s+/g, ' ') + '\n').join('');
    const body = ['BEGIN;', 'COPY mench.interactions (' + COLUMNS.join(', ') + ') FROM stdin;',
      ...interactions.map(c => COLUMNS.map(k => cell(k === 'time' && c.time instanceof Date ? c.time.toISOString() : c[k])).join('\t')), '\\.',
      '-- the three caches, from the last state of the interactions (mench.rebuild() replays them, which this needs no more), and the next interaction number',
      ...CACHES, 'COMMIT;', ''].join('\n');
    const sql = head + '\n' + schema + '\n\n' + body;
    about.bytes = Buffer.byteLength(sql);
    log('the basic Mench: ' + about.entities + ' entities, ' + about.intents + ' intents, ' + about.links + ' links (' + dropped + ' left out), ' + Math.round(about.bytes / 1024) + ' KB, in ' + (Date.now() - t0) + ' ms');
    return { sql, about };
  }

  // the file as it was last made, while a new one is made where anything was written since
  const get = () => made('the basic Mench, as a file', make, { behind: true });
  /* ---------- a fork inside this database ----------
     "Update the fork app to allow for a new postfix to be added, which is going to be a required postfix ... recreate all
     four main tables of Mench for Genie: add an underline followed by that postfix ... create four tables ... in the same
     current database; populate those tables with the absolute core minimum clean variables of Mench ... asking for the
     first admin entity's username, email, and telephone number ... select the domain that it's launching on ... including
     all the current supported domains".

     One transaction makes mench.interactions_<postfix>, active_entities_<postfix>, active_intents_<postfix> and
     active_links_<postfix>, with the functions, the indexes and the sequence a Mench needs, each under the same postfix, so nothing of this
     Mench is touched; fills them with the basic entities (the same as the file's) and every site that has a domain; and
     writes the fork's first member through the fork's own append: their entity, their email and phone, their place among
     the members, under the site they launch on, and under @SuperpowerOfIdeation, which makes them its administrator.
     If anything fails, nothing is left behind.

     Not done here: the numbering. The fork keeps the ids its entities have on this Mench, because the code and the schema
     name 383 of them by number; its own interactions are numbered on from the highest of them. */
  const POSTFIX = /^[a-z][a-z0-9]{1,15}$/, TABLES = ['interactions', 'active_entities', 'active_intents', 'active_links'];
  // The forks this database holds: a table mench.interactions_<postfix> is one
  async function forks() {
    const out = [];
    for (const r of await q(`SELECT c.relname AS name FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND c.relkind = 'r' AND c.relname ~ '^interactions_[a-z][a-z0-9]{1,15}$' ORDER BY 1`)) {
      const sfx = r.name.slice(TABLES[0].length + 1);
      if (!(await q(`SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND c.relkind = 'r' AND c.relname = ANY($1::text[])`, [TABLES.slice(1).map(t => t + '_' + sfx)])).length) continue;
      const [c] = await q(`SELECT count(*)::int AS interactions, min(time) AS first, max(time) AS last, (SELECT count(*)::int FROM mench.active_entities_${sfx}) AS entities, (SELECT count(*)::int FROM mench.active_intents_${sfx}) AS intents, (SELECT count(*)::int FROM mench.active_links_${sfx}) AS links FROM mench.interactions_${sfx}`);
      out.push({ postfix: sfx, tables: TABLES.map(t => 'mench.' + t + '_' + sfx), interactions: c.interactions, entities: c.entities, intents: c.intents, links: c.links, last: c.last });
    }
    return out;
  }
  async function inside({ postfix, domain, handle, name, email: mail, phone: tel }) {
    const say = error => ({ ok: false, error });
    const sfx = String(postfix || '').trim().toLowerCase();
    if (!POSTFIX.test(sfx)) return say(Sx('SayThePostfixIs2To16LettersAndDigitsStartingWit5cw8', "The postfix is 2 to 16 letters and digits, starting with a letter: genie, for one"));
    const h = String(handle || '').trim().replace(/^@/, '');
    if (!/^[A-Za-z0-9]{1,55}$/.test(h) || !/[A-Za-z]/.test(h)) return say(Sx('SayTheFirstAdministratorsUsernameIsLettersAndDi1n4r', "The first {administrator}'s username is letters and digits only, with at least one letter, 55 at most"));
    const e = email(mail), t = phone(tel);
    if (!e) return say(Sx('SayEnterTheFirstAdministratorsEmailAddress9o9b', "Enter the first {administrator}'s email address"));
    if (!t) return say(Sx('SayEnterTheFirstAdministratorsPhoneNumberWithIt7em1', "Enter the first {administrator}'s phone number, with its country code"));
    const all = await sites(), host = String(domain || '').trim().toLowerCase();
    const site = all.find(x => String(x.hosts || '').split(/[\s,]+/).includes(host));
    if (!site) return say(Sx('SayChooseTheDomainTheForkLaunchesOnFromTheDomai7u0z', "Choose the {domain} the {fork} launches on, from the {domains} this {Mench} serves"));
    if (!pool) return say(Sx('SayNoDatabaseToMakeTheForkIn', "No database to make the {fork} in"));
    if ((await q(`SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND c.relname = ANY($1::text[])`, [TABLES.map(t => t + '_' + sfx)])).length)
      return say(Sx('SayThisDatabaseAlreadyHoldsSomethingNamedWithTh5kul', "This database already holds something named with the postfix {}: choose another", sfx));
    const t0 = Date.now(), b = await basic(true);
    if (!b.interactions.some(c => S$(c.id) === S$(site.id))) return say(Sx('SayTheSiteOfCouldNotBeCarriedIntoTheFork0dl4', "The {site} of {} could not be carried into the {fork}", host));
    const schema = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
    const rows = b.interactions.map(c => ({ ...c, time: c.time instanceof Date ? c.time.toISOString() : c.time }));
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL statement_timeout = 0');                             // a whole schema and its first interactions take the minutes they take
      await client.query(under(schema, sfx));
      await client.query(`INSERT INTO mench.interactions_${sfx} (${COLUMNS.join(', ')}) SELECT ${COLUMNS.join(', ')} FROM json_to_recordset($1::json)
        AS x(id bigint, time timestamptz, entity_domain bigint, entity_creator bigint, entity_type bigint, entity_in bigint, entity_out bigint, intent_in bigint, intent_out bigint, num bigint, replaces bigint, value text) ORDER BY id`, [JSON.stringify(rows)]);
      for (const line of under(CACHES.join('\n'), sfx).split(/;\n/)) if (line.trim()) await client.query(line);
      if ((await client.query(`SELECT 1 FROM mench.active_entities_${sfx} WHERE lower(handle) = lower($1)`, [h])).rows.length) throw Object.assign(new Error(Sx('SayIsTheHandleOfAnEntityEveryMenchStartsWithCho4yt0', "@{} is the {handle} of {an entity} every {Mench} starts with: choose another username", h)), { said: true });
      // the first member, written through the fork's own append on the site it launches on, as a sign-up writes one
      const add = async (creator, c) => N((await client.query(`SELECT mench.append_${sfx}($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_value => $6) AS id`, [N(site.id), creator, c.type || N(INCLUDE), c.entity_in ?? null, c.entity_out ?? null, c.value ?? null])).rows[0].id);
      const power = (await client.query(`SELECT id FROM mench.active_entities_${sfx} WHERE lower(handle) = 'superpowerofideation' OR id = ANY($1::bigint[]) ORDER BY (lower(handle) = 'superpowerofideation') DESC LIMIT 1`, [[N(await born.idOf(q, 'SuperpowerOfIdeation').catch(() => 0))].filter(Boolean)])).rows[0];
      if (!power) throw new Error('the fork holds no @SuperpowerOfIdeation to place its first administrator under');
      const id = await add(N(GUEST), { type: N(ENTITY), value: '@' + h + '\n' + picture('PictureOfAPerson') + '\n' + (String(name || '').replace(/\s+/g, ' ').trim().slice(0, 120) || h) });
      await add(id, { entity_in: N(CONTACTS[0]), entity_out: id, value: e });
      await add(id, { entity_in: N(CONTACTS[1]), entity_out: id, value: t });
      await add(id, { entity_in: N(ACTIVE), entity_out: id });
      await add(id, { entity_in: N(site.id), entity_out: id });
      await add(N(site.id), { entity_in: N(power.id), entity_out: id });
      const c = (await client.query(`SELECT (SELECT count(*)::int FROM mench.interactions_${sfx}) AS interactions, (SELECT count(*)::int FROM mench.active_entities_${sfx}) AS entities, (SELECT count(*)::int FROM mench.active_intents_${sfx}) AS intents, (SELECT count(*)::int FROM mench.active_links_${sfx}) AS links, (SELECT min(id) FROM mench.interactions_${sfx}) AS lowest, (SELECT max(id) FROM mench.interactions_${sfx}) AS highest`)).rows[0];
      await client.query('COMMIT');
      log('a fork was made in this database under the postfix ' + sfx + ': ' + c.entities + ' entities, ' + c.links + ' links, ' + c.interactions + ' interactions, ' + b.sites + ' sites, launching on ' + host + ', first administrator member ' + id + ', in ' + (Date.now() - t0) + ' ms');
      return { ok: true, postfix: sfx, tables: TABLES.map(t => 'mench.' + t + '_' + sfx), interactions: c.interactions, entities: c.entities, intents: c.intents, links: c.links, sites: b.sites, left: b.left,
        lowest: S$(c.lowest), highest: S$(c.highest), domain: host, site: { id: S$(site.id), name: site.name, handle: site.handle }, admin: { id: S$(id), handle: h } };
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      if (err.said) return say(err.message);
      log('a fork under the postfix ' + sfx + ' was not made: ' + err.message);
      return say(Sx('SayTheForkWasNotMadeAndNothingWasLeftBehind7eri', "The {fork} was not made, and nothing was left behind: {}", (String(err.message).slice(0, 200))));
    } finally { client.release(); }
  }
  return { get, about: async () => (await get()).about, inside, forks, under, domains: async () => (await sites()).flatMap(x => String(x.hosts || '').split(/[\s,]+/).filter(Boolean).map(hst => ({ host: hst, site: x.name }))) };
};
Object.assign(module.exports, { namesInCode, PERSONAL, cell, WHOLE });
