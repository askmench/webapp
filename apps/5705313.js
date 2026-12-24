// App 5705313 on mench.com: Fork (@fork).
// The fork (the app @fork): a basic Mench that anyone can start their own from, on their own Postgres and their own copy of the
// code, as TalkToGenie.ai may.
//
// The code is open (github.com/askmench/webapp): a fork of it is GitHub's own. What this file makes is the other half,
// the ledger to start it on: one SQL file that creates the schema in an empty database and writes the basic users into
// it, with the ids, the birth handles and the versions they have here, since the code finds them by those.
//
//   in it        every user the code names (a handle it was born with, written in quotes anywhere in the code, or its
//                id written as a number) that the founder wrote (whoever wrote the home site), the site
//                itself or another of these users; every link type under the four kinds; every version of each of these
//                users as it was born and as it is now; and the live links between them. Of the posts, the skills the core
//                engine works by and what they lead to (skills.js): the code holds none of their words, so a fork starts
//                with them as they read here.
//   not in it    anyone: no member, nobody with an email or a phone, nothing a member wrote, no site but the home one
//                (user 2738), no space. No private value: nothing under a private field (@PrivateValues, the contacts, the old
//                service secrets), no value kept on a Follow, no link of a hidden type, no value that reads like an
//                address or a key. No views, no sessions, no keys: whoever starts the fork makes its site key and sets it
//                as MENCH_SITE_KEY (sitekey.js).
//   rewritten    a fork starts its own ledger, so every chain is written by its home site (domain 2738), and a chain
//                whose writer is not in it is written by the home site too. A link starts there as it is now, with no
//                history. A user keeps two chains: the one it was born with (its id, and the handle the code finds it
//                by) and the one it reads as now, which replaces it. The versions between are left out: the old
//                ledger once let two users hold one handle while it moved from one to the other, which a replay
//                of every version would refuse. The caches are written from the last state, not replayed.
//
// The file is made from the ledger as it is, at most once in six hours, and kept until then: GET /fork.sql gives it,
// /api/fork says what is in it.
'use strict';
const fs = require('fs'), path = require('path');
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const spaces = require('../spaces');                      // which sources are spaces

// The names and the numbers the code is written with: every word in quotes (a handle or a hashtag it may look for) and
// every number of three to eight digits (an id). Read from the code itself, so a fork of a changed code carries what that
// code needs. Tests and Genie's own app are left out.
function namesInCode(root = path.join(__dirname, '..')) {
  const words = new Set(), numbers = new Set(), files = [];
  const walk = dir => {
    for (const f of fs.readdirSync(dir)) {
      if (/^(node_modules|\.git|genie|coverage|extension)$/.test(f)) continue;      // (extension/: Mench for Chrome, a program of its own that names nothing on the ledger)
      const p = path.join(dir, f), st = fs.statSync(p);
      if (st.isDirectory()) walk(p); else if (/\.(js|html)$/.test(f) && !/\.test\.js$/.test(f)) files.push(p);
    }
  };
  walk(root);
  for (const f of files) {
    const t = fs.readFileSync(f, 'utf8');
    for (const m of t.matchAll(/['"`@#]([A-Za-z][A-Za-z0-9_]{1,54})(?=['"`\s,.:)\]])/g)) words.add(m[1].toLowerCase());
    for (const m of t.matchAll(/\b([A-Za-z][A-Za-z0-9_]{1,54}): 0\b/g)) words.add(m[1].toLowerCase());      // (server.js, WORDS: a source found by its birth)
    for (const m of t.matchAll(/(?<![\w.#-])(\d{3,8})(?![\w.])/g)) numbers.add(m[1]);
  }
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

// The three caches written from the last state of the chains, and the next chain number: the same statements for the file
// and for a fork made inside this database
const CACHES = [
  "INSERT INTO mench.users (id, version, creator, handle, name, cover, bio)",
  "  SELECT v.user_in, v.id, b.creator, substr(v.l[1], 2), v.l[3], v.l[2], nullif(array_to_string(v.l[4:], E'\\n'), '')",
  "  FROM (SELECT DISTINCT ON (user_in) id, user_in, string_to_array(value, E'\\n') AS l FROM mench.chains",
  "        WHERE num_nonnulls(user_in, user_out, post_in, post_out) = 1 AND user_in IS NOT NULL ORDER BY user_in, id DESC) v",
  "  JOIN mench.chains b ON b.id = v.user_in;",
  "INSERT INTO mench.posts (id, version, creator, hashtag, body)",
  "  SELECT v.post_in, v.id, b.creator, substr(split_part(v.value, E'\\n', 1), 2), substr(v.value, strpos(v.value, E'\\n') + 1)",
  "  FROM (SELECT DISTINCT ON (post_in) id, post_in, value FROM mench.chains WHERE num_nonnulls(user_in, user_out, post_in, post_out) = 1 AND post_in IS NOT NULL ORDER BY post_in, id DESC) v",
  "  JOIN mench.chains b ON b.id = v.post_in;",
  "INSERT INTO mench.links (id, type, creator, user_in, user_out, post_in, post_out, num, value)",
  "  SELECT id, type, creator, user_in, user_out, post_in, post_out, num, value FROM mench.chains WHERE num_nonnulls(user_in, user_out, post_in, post_out) >= 2;",
  'SELECT mench.recount();',
  "SELECT setval('mench.chains_id_seq', (SELECT max(id) FROM mench.chains));"];

// One value in PostgreSQL's COPY text form
const cell = v => v === null || v === undefined ? '\\N' : String(v).replace(/\\/g, '\\\\').replace(/\t/g, '\\t').replace(/\n/g, '\\n').replace(/\r/g, '\\r');
const NEXT = 4228;                                            // a post leading to another
// The lists a fork takes along with everything in them, by the handles they were born with: the apps of a connector group, the
// fields of a profile a connection fills in, the tests, the menus, the words, the fonts, the prices and versions of the AI models
const VERSIONS = /(versions|models)$/, WHOLE = new RegExp('(apps|profile|price)$|' + VERSIONS.source + '|^(pms|test|context|menus|words|ai|connectorgroups|channels|bookingchannels|timerange|optimizecontext|leftmenuwidgets|fontsize|bodyfontstyle|headerfontstyle|interface)');
const COLUMNS = ['id', 'time', 'domain', 'creator', 'type', 'user_in', 'user_out', 'post_in', 'post_out', 'num', 'voids', 'value'];

module.exports = ({ q, pool = null, born, HOME, INCLUDE, FOLLOW, ACTIVE, NOTIFY, CONTACTS, SECRET, KINDS, LIMITS, DOMAINS = 0, GUEST = 14068, USER = 12274, privateFields, hiddenTypes, skills = () => [], sites = async () => [], email = x => x, phone = x => x, build: commit = '', log = () => {} }) => {
  const N = Number, S$ = x => String(x);
  const memo = { at: 0, made: null, running: null };

  // The basic users and the chains that carry them. `withSites`: every site the ledger gives a domain comes too (a fork made
  // inside this database, below); the file for an empty database starts with the home site alone, as before.
  async function basic(withSites) {
    const code = namesInCode();
    const BORN = born.BORN('u');
    const users = await q(`SELECT u.id, ${BORN} AS born FROM mench.users u`);
    const sets = async (sql, args) => new Set((await q(sql, args)).map(r => S$(r.id)));
    // people: the members (under @ActiveUsers or a state of @NotificationLevel) and whoever holds an email or a phone
    const people = await sets(`SELECT DISTINCT user_out AS id FROM mench.links WHERE type = $1 AND post_in IS NULL AND post_out IS NULL AND user_out IS NOT NULL
      AND (user_in = $2 OR user_in IN (SELECT user_out FROM mench.links WHERE user_in = $3 AND type = $1 AND post_in IS NULL AND post_out IS NULL))
      UNION SELECT DISTINCT user_out FROM mench.links WHERE user_in = ANY($4::bigint[]) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [INCLUDE, ACTIVE, NOTIFY, CONTACTS]);
    // other places a fork starts without: every site but the home one, every space (spaces.js)
    const domains = N(DOMAINS) || await born.idOf(q, 'Domains').catch(() => 0);
    const theirs = await sets(`SELECT DISTINCT user_out AS id FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [INCLUDE, domains]);
    for (const id of (await spaces.now()).byId.keys()) theirs.add(S$(id));
    theirs.delete(S$(HOME));
    const siteIds = withSites ? (await q(`SELECT DISTINCT user_out AS id FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL AND value ~ '[.]'`, [INCLUDE, domains])).map(r => S$(r.id)) : [];
    const site = new Set(siteIds);
    // the link types: the four kinds, and what is placed under them, two levels down
    const types = new Set(KINDS.map(S$));
    for (let front = [...types], d = 0; d < 2 && front.length; d++) {
      const got = await q(`SELECT DISTINCT user_out FROM mench.links WHERE type = $1 AND user_in = ANY($2::bigint[]) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [INCLUDE, front]);
      front = got.map(r => S$(r.user_out)).filter(x => !types.has(x)); front.forEach(x => types.add(x));
    }
    const keep = new Set([S$(HOME), ...types]);
    for (const u of users) if (code.words.has(u.born) || code.numbers.has(S$(u.id))) keep.add(S$(u.id));
    for (const id of [...keep]) if ((people.has(id) || theirs.has(id)) && id !== S$(HOME)) keep.delete(id);
    for (const id of site) keep.add(id);      // the sites, with their domains: kept whoever made them
    // written by the founder, the site, or one of these users: a user a member made that only shares a word with the code is theirs
    const writer = new Map((await q(`SELECT id, creator FROM mench.chains WHERE id = ANY($1::bigint[])`, [[...keep]])).map(r => [S$(r.id), S$(r.creator)]));
    const founder = writer.get(S$(HOME));
    for (let changed = true; changed;) {
      changed = false;
      for (const id of [...keep]) { const w = writer.get(id); if (!types.has(id) && !site.has(id) && id !== S$(HOME) && w !== founder && w !== S$(HOME) && w !== id && !keep.has(w)) { keep.delete(id); changed = true; } }
    }
    // what the platform's own lists hold (WHOLE): the code names the list and reads the rest from the ledger. Only what the founder or the site made and placed there
    const born$ = new Map(users.map(u => [S$(u.id), u.born || '']));
    for (let front = [...keep]; front.length;) {
      const got = await q(`SELECT DISTINCT l.user_in AS list, l.user_out AS id FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.type = $1 AND l.user_in = ANY($2::bigint[]) AND l.post_in IS NULL AND l.post_out IS NULL
        AND l.creator = ANY($3::bigint[]) AND u.creator = ANY($3::bigint[])`, [INCLUDE, front, [founder, S$(HOME)]]);
      front = [...new Set(got.filter(r => WHOLE.test(born$.get(S$(r.list))) || VERSIONS.test(born$.get(S$(r.id)))).map(r => S$(r.id)))].filter(id => !keep.has(id) && !people.has(id) && !theirs.has(id)); front.forEach(id => keep.add(id));
    }
    // the skills the core engine works by and every note they lead to, open ones alone, by whoever wrote the skills
    const posts = (await q(`WITH RECURSIVE t AS (SELECT p.id FROM mench.posts p WHERE p.id = ANY($1::bigint[]) UNION
        SELECT p.id FROM t JOIN mench.links l ON l.post_in = t.id AND l.type = ${NEXT} AND l.user_in IS NULL AND l.user_out IS NULL JOIN mench.posts p ON p.id = l.post_out AND p.creator IN (SELECT creator FROM mench.posts WHERE id = ANY($1::bigint[])))
      SELECT t.id FROM t WHERE NOT EXISTS (SELECT 1 FROM mench.links x WHERE x.post_in = t.id AND x.type = ANY($2::bigint[]))`, [skills().map(N), LIMITS])).map(r => S$(r.id));
    for (const r of posts.length ? await q(`SELECT DISTINCT user_in AS id FROM mench.links WHERE post_in = ANY($1::bigint[]) AND user_in IS NOT NULL AND user_out IS NULL AND post_out IS NULL`, [posts]) : []) if (!people.has(S$(r.id)) && !theirs.has(S$(r.id))) keep.add(S$(r.id));      // and what they are about
    const userIds = [...keep];

    // what may not leave: the private fields and the hidden types
    const secret = new Set([...SECRET, ...(await privateFields())].map(S$)), hidden = new Set([...(await hiddenTypes())].map(S$));

    // the chains: each user as it was born and as it reads now, then the live links between them
    const chains = [], now = new Map((await q(`SELECT id, version FROM mench.users WHERE id = ANY($1::bigint[])`, [userIds])).map(r => [S$(r.id), S$(r.version)]));
    for (const r of await q(`SELECT ${COLUMNS.join(', ')} FROM mench.chains WHERE id = ANY($1::bigint[]) ORDER BY id`, [[...new Set([...userIds, ...now.values()])]])) {
      if (S$(r.id) !== S$(r.user_in)) r.voids = r.user_in;          // the version it reads as now replaces the one it was born with
      chains.push(r);
    }
    for (const r of posts.length ? await q(`SELECT ${COLUMNS.join(', ')} FROM mench.chains WHERE id = ANY($1::bigint[]) OR id IN (SELECT version FROM mench.posts WHERE id = ANY($1::bigint[])) ORDER BY id`, [posts]) : []) {
      if (S$(r.id) !== S$(r.post_in)) r.voids = r.post_in;
      chains.push(r);
    }
    let dropped = 0;
    const links = await q(`SELECT l.id, c.time, l.type, l.creator, l.user_in, l.user_out, l.post_in, l.post_out, l.num, l.value FROM mench.links l JOIN mench.chains c ON c.id = l.id
      WHERE (l.post_in IS NULL AND l.post_out IS NULL AND l.user_in = ANY($1::bigint[]) AND (l.user_out IS NULL OR l.user_out = ANY($1::bigint[])))
        OR (l.post_in = ANY($2::bigint[]) AND l.user_out IS NULL AND (l.user_in = ANY($1::bigint[]) OR (l.user_in IS NULL AND l.post_out = ANY($2::bigint[]))) AND l.creator = (SELECT creator FROM mench.posts WHERE id = l.post_in))`, [userIds, posts]);
    for (const l of links) {
      // a value under a private field is a link from that field (to whoever holds it); where the field is placed carries none
      if (!keep.has(S$(l.type)) || hidden.has(S$(l.type)) || secret.has(S$(l.user_in))) { dropped++; continue; }
      const value = N(l.type) === N(FOLLOW) ? null : l.value;      // what a follower keeps on a Follow (an app's key) stays here
      if (PERSONAL(value)) { dropped++; continue; }
      chains.push({ id: l.id, time: l.time, domain: HOME, creator: l.creator, type: l.type, user_in: l.user_in, user_out: l.user_out, post_in: l.post_in, post_out: l.post_out, num: l.num, voids: null, value });
    }
    chains.sort((a, b) => N(a.id) - N(b.id));
    const ids = new Set(chains.map(c => S$(c.id)));
    for (const c of chains) {
      c.domain = HOME;
      if (!keep.has(S$(c.creator))) c.creator = HOME;                // written by someone the fork does not hold: written by its home site
      if (c.voids !== null && !ids.has(S$(c.voids))) c.voids = null;   // a version that replaced one not carried over starts the user afresh
      if (!keep.has(S$(c.type))) c.type = c.post_in && !c.user_in ? 12273 : 12274;      // a user or a post, by the types the code writes them with
    }

    const linkCount = chains.filter(c => [c.user_in, c.user_out, c.post_in, c.post_out].filter(x => x !== null && x !== undefined).length >= 2).length;
    return { chains, users: userIds.length, posts: posts.length, links: linkCount, left: dropped, people: people.size, sites: siteIds.length };
  }

  async function make() {
    const t0 = Date.now(), b = await basic(false), chains = b.chains, dropped = b.left;
    const day = new Date().toISOString().slice(0, 10);
    const about = { made: new Date().toISOString(), day, build: commit || undefined, users: b.users, posts: b.posts, links: b.links, chains: chains.length, left: dropped,
      people: b.people, file: 'mench-basic-' + day + '.sql' };
    const schema = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
    const head = [
      Sx('SayABasicMenchTheSchemaAndTheSourcesTheCodeNeed5ae2', "A basic {Mench}: the schema and the {sources} the code needs, to start {a Mench} of your own on an empty {PostgreSQL} database."),
      Sx('SayMadeFromBuildAt7sxi', "Made {} from build {}, at {}.", about.made, commit || '?', 'mench.com/fork'),
      Sx('SaySourcesNotesAndLinksInChainsNoMemberNoPrivat54a7', "{} {sources}, {} {notes} and {} {links}, in {} {chains}. No {member}, no {private value}, no key.", about.users, about.posts, about.links, about.chains),
      Sx('SayLoadItOnceIntoAnEmptyDatabase2vtj', "Load it once, into an empty database: {}", 'psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f ' + about.file),
      Sx('SayThenRunTheCodeWithSetReadForTheRest2mfq', "Then run the code ({}) with {} set. Read {} for the rest.", 'github.com/askmench/webapp', 'DATABASE_URL', 'mench.com/fork')].map(l => '-- ' + l.replace(/\s+/g, ' ') + '\n').join('');
    const body = ['BEGIN;', 'COPY mench.chains (' + COLUMNS.join(', ') + ') FROM stdin;',
      ...chains.map(c => COLUMNS.map(k => cell(k === 'time' && c.time instanceof Date ? c.time.toISOString() : c[k])).join('\t')), '\\.',
      '-- the three caches, from the last state of the chains (mench.rebuild() replays them, which this needs no more), and the next chain number',
      ...CACHES, 'COMMIT;', ''].join('\n');
    const sql = head + '\n' + schema + '\n\n' + body;
    about.bytes = Buffer.byteLength(sql);
    log('the basic Mench: ' + about.users + ' users, ' + about.posts + ' posts, ' + about.links + ' links (' + dropped + ' left out), ' + Math.round(about.bytes / 1024) + ' KB, in ' + (Date.now() - t0) + ' ms');
    return { sql, about };
  }

  // the file as it was last made, or a new one when that one is six hours old; one at a time
  async function get() {
    if (memo.made && Date.now() - memo.at < 6 * 3600000) return memo.made;
    if (!memo.running) memo.running = make().then(m => { Object.assign(memo, { at: Date.now(), made: m }); return m; }).finally(() => { memo.running = null; });
    return memo.running;
  }
  /* ---------- a fork inside this database ----------
     "Update the fork app to allow for a new postfix to be added, which is going to be a required postfix ... recreate all
     four main tables of Mench for Genie: add an underline followed by that postfix ... create four tables ... in the same
     current database; populate those tables with the absolute core minimum clean variables of Mench ... asking for the
     first admin user's username, email, and telephone number ... select the domain that it's launching on ... including
     all the current supported domains".

     One transaction makes mench.chains_<postfix>, users_<postfix>, posts_<postfix> and links_<postfix>, with the
     functions, the view, the indexes and the sequence a ledger needs, each under the same postfix, so nothing of this
     ledger is touched; fills them with the basic users (the same as the file's) and every site that has a domain; and
     writes the fork's first member through the fork's own append: their user, their email and phone, their place among
     the members, under the site they launch on, and under @SuperpowerOfIdeation, which makes them its administrator.
     If anything fails, nothing is left behind.

     Not done here: the numbering. The fork keeps the ids its users have on this ledger, because the code and the schema
     name 383 of them by number; its own chains are numbered on from the highest of them. */
  const POSTFIX = /^[a-z][a-z0-9]{1,15}$/;
  // The schema under a postfix: every object it makes in the schema `mench`, and every mention of one, takes the postfix; an
  // index is named beside its table, so its name takes it too. The schema itself is there already.
  function under(sql, sfx) {
    const schema = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
    const made = new Set([...schema.matchAll(/\bCREATE\s+(?:OR\s+REPLACE\s+)?(?:TABLE|SEQUENCE|FUNCTION|VIEW)\s+mench\.([a-z_0-9]+)/gi)].map(m => m[1]));
    return sql.replace(/^CREATE SCHEMA mench;\s*$/m, '')
      .replace(/\bmench\.([a-z_0-9]+)\b/g, (m, name) => made.has(name) ? 'mench.' + name + '_' + sfx : m)
      .replace(/\b(CREATE\s+(?:UNIQUE\s+)?INDEX\s+)([a-z_0-9]+)(\s+ON\s+mench\.)/gi, (m, a, name, b) => a + name + '_' + sfx + b);
  }
  // The forks this database holds: a table mench.chains_<postfix> is one
  async function forks() {
    const out = [];
    for (const r of await q(`SELECT c.relname AS name FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND c.relkind = 'r' AND c.relname ~ '^chains_[a-z][a-z0-9]{1,15}$' ORDER BY 1`)) {
      const sfx = r.name.slice(7);
      if (!(await q(`SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND c.relkind = 'r' AND c.relname = ANY($1::text[])`, [['users_' + sfx, 'posts_' + sfx, 'links_' + sfx]])).length) continue;
      const [c] = await q(`SELECT count(*)::int AS chains, min(time) AS first, max(time) AS last, (SELECT count(*)::int FROM mench.users_${sfx}) AS users, (SELECT count(*)::int FROM mench.posts_${sfx}) AS posts, (SELECT count(*)::int FROM mench.links_${sfx}) AS links FROM mench.chains_${sfx}`);
      out.push({ postfix: sfx, tables: ['chains', 'users', 'posts', 'links'].map(t => 'mench.' + t + '_' + sfx), chains: c.chains, users: c.users, posts: c.posts, links: c.links, last: c.last });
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
    if ((await q(`SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND c.relname = ANY($1::text[])`, [['chains', 'users', 'posts', 'links'].map(x => x + '_' + sfx)])).length)
      return say(Sx('SayThisDatabaseAlreadyHoldsSomethingNamedWithTh5kul', "This database already holds something named with the postfix {}: choose another", sfx));
    const t0 = Date.now(), b = await basic(true);
    if (!b.chains.some(c => S$(c.id) === S$(site.id))) return say(Sx('SayTheSiteOfCouldNotBeCarriedIntoTheFork0dl4', "The {site} of {} could not be carried into the {fork}", host));
    const schema = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
    const rows = b.chains.map(c => ({ ...c, time: c.time instanceof Date ? c.time.toISOString() : c.time }));
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL statement_timeout = 0');                             // a whole schema and its first chains take the minutes they take
      await client.query(under(schema, sfx));
      await client.query(`INSERT INTO mench.chains_${sfx} (${COLUMNS.join(', ')}) SELECT ${COLUMNS.join(', ')} FROM json_to_recordset($1::json)
        AS x(id bigint, time timestamptz, domain bigint, creator bigint, type bigint, user_in bigint, user_out bigint, post_in bigint, post_out bigint, num bigint, voids bigint, value text) ORDER BY id`, [JSON.stringify(rows)]);
      for (const line of under(CACHES.join('\n'), sfx).split(/;\n/)) if (line.trim()) await client.query(line);
      if ((await client.query(`SELECT 1 FROM mench.users_${sfx} WHERE lower(handle) = lower($1)`, [h])).rows.length) throw Object.assign(new Error(Sx('SayIsTheHandleOfASourceEveryMenchStartsWithChoo4a5m', "@{} is the {handle} of {a source} every {Mench} starts with: choose another username", h)), { said: true });
      // the first member, written through the fork's own append on the site it launches on, as a sign-up writes one
      const add = async (creator, c) => N((await client.query(`SELECT mench.append_${sfx}($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6) AS id`, [N(site.id), creator, c.type || N(INCLUDE), c.user_in ?? null, c.user_out ?? null, c.value ?? null])).rows[0].id);
      const power = (await client.query(`SELECT id FROM mench.users_${sfx} WHERE lower(handle) = 'superpowerofideation' OR id = ANY($1::bigint[]) ORDER BY (lower(handle) = 'superpowerofideation') DESC LIMIT 1`, [[N(await born.idOf(q, 'SuperpowerOfIdeation').catch(() => 0))].filter(Boolean)])).rows[0];
      if (!power) throw new Error('the fork holds no @SuperpowerOfIdeation to place its first administrator under');
      const id = await add(N(GUEST), { type: N(USER), value: '@' + h + '\nfar fa-at\n' + (String(name || '').replace(/\s+/g, ' ').trim().slice(0, 120) || h) });
      await add(id, { user_in: N(CONTACTS[0]), user_out: id, value: e });
      await add(id, { user_in: N(CONTACTS[1]), user_out: id, value: t });
      await add(id, { user_in: N(ACTIVE), user_out: id });
      await add(id, { user_in: N(site.id), user_out: id });
      await add(N(site.id), { user_in: N(power.id), user_out: id });
      const c = (await client.query(`SELECT (SELECT count(*)::int FROM mench.chains_${sfx}) AS chains, (SELECT count(*)::int FROM mench.users_${sfx}) AS users, (SELECT count(*)::int FROM mench.posts_${sfx}) AS posts, (SELECT count(*)::int FROM mench.links_${sfx}) AS links, (SELECT min(id) FROM mench.chains_${sfx}) AS lowest, (SELECT max(id) FROM mench.chains_${sfx}) AS highest`)).rows[0];
      await client.query('COMMIT');
      log('a fork was made in this database under the postfix ' + sfx + ': ' + c.users + ' users, ' + c.links + ' links, ' + c.chains + ' chains, ' + b.sites + ' sites, launching on ' + host + ', first administrator member ' + id + ', in ' + (Date.now() - t0) + ' ms');
      return { ok: true, postfix: sfx, tables: ['chains', 'users', 'posts', 'links'].map(x => 'mench.' + x + '_' + sfx), chains: c.chains, users: c.users, posts: c.posts, links: c.links, sites: b.sites, left: b.left,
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
Object.assign(module.exports, { namesInCode, PERSONAL, cell });
