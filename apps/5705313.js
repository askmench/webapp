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
//                engine works by and what they lead to (skills.js), the loops the site keeps for itself (6172865.kept.js), and whatever
//                else the site itself says of one of these entities (`ofTheSite`): the code holds none of their words, so a fork starts with them as they read here.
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
// A Mench that began with it takes over what is new here with each newer version of its code: apps/5705313.follow.js.
// The file is made from Mench as it is, for whoever asks for it (GET /fork.sql), and given out again for half an hour. That takes the database a quarter of a minute and more, so it is done as work
// nobody waits for does it (`behind`, server.js), and whoever only looks at the page starts none: /api/fork says what the last one held, where one was made.
'use strict';
const mench = require('../interactions'), { made, apart } = require('../memory'), { picture } = require('./3898679.pictures');
const { under } = require('../db/keep');                      // the schema under a postfix
const { isRef } = require('../listed');
const fs = require('fs'), path = require('path');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const spaces = require('../spaces');                      // which entities are spaces

// The names and the numbers the code is written with: every word in quotes (a handle or a hashtag it may look for), one of several in the same quotes too, and
// every number of three to eight digits (an id). `own`: the entities whose files these are, by the numbers the files say (apps/<id>.js, and the first lines of every other one). Read from the code itself, so a fork of a changed code
// carries what that code needs. Tests and Genie's own app are left out.
function namesInCode(root = path.join(__dirname, '..')) {
  const words = new Set(), numbers = new Set(), own = new Set(), files = [];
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
    for (const m of t.matchAll(/[{,(]\s*([A-Z][A-Za-z0-9_]{2,54}|[a-z][a-z0-9]{8,54}): /g)) words.add(m[1].toLowerCase());      // ({ OneName: …, anothername: … })
    for (const m of t.matchAll(/(['"`])((?:[A-Z][A-Za-z0-9_]{2,54} ?){2,})\1/g)) for (const w of m[2].trim().split(' ')) words.add(w.toLowerCase());      // ('OneName AnotherName'.split(' '))
    for (const m of [...path.basename(f).matchAll(/^(\d{3,8})\./g), ...t.slice(0, 400).matchAll(/mench\.com\/@(\d{3,8})\b/g)]) { own.add(m[1]); numbers.add(m[1]); }
    for (const m of t.matchAll(/(?<![\w.#-])(\d{3,8})(?![\w.])/g)) numbers.add(m[1]);
  }
  for (const h of require('./7722704.set').asked.N) words.add(h.toLowerCase());      // the numbers Mench for Chrome goes by, which the site reads from its files and gives it
  return { words, numbers, own, files: files.length };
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

// A fork numbers its own from a hundred million on, which this Mench is far from: no number means one thing here and another there, so what is new here later comes to it as it is (apps/5705313.follow.js)
const START = 100000000;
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
  "UPDATE mench.active_entities SET cover = mench.by_name(cover), bio = mench.by_name(bio) WHERE coalesce(cover, '') || E'\\n' || coalesce(bio, '') ~ '[@#]\\{[0-9]+\\}';",
  "INSERT INTO mench.active_links (id, entity_type, entity_creator, entity_in, entity_out, intent_in, intent_out, num, value)",
  "  SELECT id, entity_type AS type, entity_creator AS creator, entity_in, entity_out, intent_in, intent_out, num, value FROM mench.interactions WHERE num_nonnulls(entity_in, entity_out, intent_in, intent_out) >= 2;",
  'SELECT mench.recount();',
  `SELECT setval('mench.interactions_id_seq', (SELECT greatest(max(id), ${START}) FROM mench.interactions));`];

/* A long list, a piece at a time: between two pieces whoever else waits for the server has their turn. (With the places of the world it is some hundred thousand interactions, and in one go nobody would be answered for seconds) */
const PIECE = 2000, breath = () => new Promise(done => setImmediate(done)), eachOf = async (rows, work) => { for (let i = 0; i < rows.length; i += PIECE) { for (const row of rows.slice(i, i + PIECE)) work(row); await breath(); } };

// One value in PostgreSQL's COPY text form
const cell = v => v === null || v === undefined ? '\\N' : String(v).replace(/\\/g, '\\\\').replace(/\t/g, '\\t').replace(/\n/g, '\\n').replace(/\r/g, '\\r');
const ID = require('../ids'), { NEXT, INTENT, MENTION, REPLY, LOCATE_ENTITY: LIES } = ID;
// The lists a fork takes along with everything in them, by the handles they were born with. The code names such a list and reads the rest from Mench, so a new one is added here: the apps and the connectors of a group, the fields
// of a profile a connection fills in, the stages something goes through, the menus and the choices in them, the tests, the words, the days and the months, the fonts, the emoji, the prices and versions of the AI models, what is heard or done
// when something happens, whom a thing of the site is open to, the lists of the numbers the site decides by (numbers.js), the superpowers (rights.js), the colors, which a sheet names as var(--blue), the formats a file can be of (apps/12524.facts.js), the films the code draws (apps/12853345.js)
const VERSIONS = /(versions|models)$/, WHOLE = new RegExp('(apps|connectors|profile|price|stages)$|' + VERSIONS.source + '|^(pms|test|context|menus|words|ai|connectorgroups|agentgroups|channels|bookingchannels|timerange|optimizecontext|leftmenuwidgets|appkinds|appindustries'
  + '|numbersthatdecide|numbersthatwait|numbersofhowmany|fontsize|bodyfontstyle|headerfontstyle|interface|emojigroups|quickreactions|animalicons|when|opento|notifications|messagesdates|messagessnooze|calendar(weekstarts|timeformat|daystartsat)'
  + '|months$|daysoftheweek|daysinshort|timezones|countries$|currencies$|howfarback|scorecarddays|pacepickupdays|payoutdaysback|intentkinds|skillfacts|things?$|rating(patterns)?$|genietells|agentreturns|agentthatwelcomes|chromefeatures|foldedmenus'
  + '|leftmenuframefold|listingsarefoundby|roomtypesofawholehome|appsthatbecameanother|wherenothingwaschosen|teamroles|geniehomemenus|lawauthorities|superpowers$|colors$|mediaformat|drawnfilms)');
/* What an app reads by a mark: the open intents of whoever runs Mench that reference one of these: the law of short-term rentals, what guests want, the rules of Genie, and the page of an app that has no code of its own. So do the agents
   everybody may ask, each of which is told the intents that reference it and @Skill (`agents`) */
const MARKS = ['GenieLaw', 'GuestWants', 'GenieRules', 'AppPage'], SKILL = 'Skill', AGENTS = 'AgentGroups';
// What the site itself says comes along whole, but for what changed in its code (UPDATES), and for what can be done with the apps of others, which are a hundred and fifty thousand skills. With a site, those of the apps under TRADE do: what stands there
// is an industry, a group or an app, so whoever joins that site finds what their AI models and agents can do in the apps they have
const UPDATES = 'SiteUpdates', TRADE = 'SkillsACopyTakesAlong', DEEP = 3;
// What belongs to one site of this Mench and goes along with it: the intents its home page is made of and its footer leads to, by the hashtags they were born with, and the list its left menu stands on
const OF_A_SITE = ['GenieFinishesTheJob', 'PrivacyPolicy', 'TermsofService', 'Contact'], MENU = 'SiteLeftMenus';
// What is said here of the forks there are (apps/5705313.forks.js): each of these lists goes along, and nothing that stands under one
const OF_FORKS = ['ForksOfMench', 'ForkVersion', 'ForkUpdated', 'ForkTests', 'ForkCustomers'];
const COLUMNS = ['id', 'time', 'entity_domain', 'entity_creator', 'entity_type', 'entity_in', 'entity_out', 'intent_in', 'intent_out', 'num', 'replaces', 'value'];

module.exports = ({ q, pool = null, born, HOME, INCLUDE, FOLLOW, ACTIVE, NOTIFY, CONTACTS, SECRET, KINDS, LIMITS, DOMAINS = 0, GUEST = ID.GUEST, ENTITY = ID.ENTITY, privateFields, hiddenTypes, skills = () => [], makers = async () => [], sites = async () => [], email = x => x, phone = x => x, build: commit = '', behind = work => work(), log = () => {} }) => {
  const N = Number, S$ = x => String(x); let coded = null, last = null;      // (coded: what the code names, read from its files once: it does not change while it runs; last: what the basic file held that was made last)

  /* The intents an app reads by a mark (MARKS), those the agents everybody may ask are told, and the skills that answer one of them by replying to it: what whoever runs Mench wrote. `agents`: the ids of these agents; `own`: sites that
     go along, each with what its home page and its footer say and every intent it wrote itself. Whether one is open to everyone is looked at with the skills, in `basic` */
  const ids = rows => rows.map(r => N(r.id)), names = a => `${a}.entity_type = ${MENTION} AND ${a}.entity_out IS NULL AND ${a}.intent_out IS NULL`;
  async function marked(agents, own) {
    const at = await born.idsOf(q, [...MARKS, SKILL]), marks = MARKS.map(h => N(at[h.toLowerCase()])).filter(Boolean), skill = N(at[SKILL.toLowerCase()]) || 0, by = [...new Set([...(await makers()).map(N), N(HOME)])];
    const told = `EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = p.id AND k.entity_in = $3 AND ${names('k')})`;
    const roots = marks.length || agents.length ? ids(await q(`SELECT DISTINCT p.id FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in WHERE l.entity_in = ANY($1::bigint[]) AND ${names('l')} AND p.entity_creator = ANY($2::bigint[]) AND (l.entity_in = ANY($4::bigint[]) OR ${told})`, [[...marks, ...agents.map(N)], by, skill, marks])) : [];
    const answers = roots.length ? ids(await q(`SELECT DISTINCT p.id FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in WHERE l.intent_out = ANY($1::bigint[]) AND l.entity_type = ${REPLY} AND p.entity_creator = ANY($2::bigint[]) AND ${told}`, [roots, by, skill])) : [];
    const theirs = own.length ? [...ids(await mench.intents(q, { entity_creator: own.map(N) }, 'id')), ...[...(await born.intentsOf(q, OF_A_SITE)).values()].map(N)] : [];
    return [...new Set([...roots, ...answers, ...theirs])];
  }
  /* ...and every intent the site itself wrote that names one of these entities: the words an agent greets with, a connector that is described on Mench, a goal for everyone, what can be done in an app. So whatever is laid on Mench for the code to
     read comes along by itself, and no list here has to be told of it. `keep`: the entities of the file; `own`: a site goes along */
  async function ofTheSite(keep, own) {
    const at = await born.idsOf(q, [SKILL, UPDATES, TRADE, 'ConnectorGroups', 'AIApps', 'apps']), id = h => [N(at[h.toLowerCase()])].filter(Boolean), under = async list => (list.length ? ids(await mench.links(q, { entity_in: list, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'DISTINCT l.entity_out AS id')) : []);
    const ours = new Set(await under(id('apps'))), trade = new Set(); let front = own ? await under(id(TRADE)) : []; for (let d = 0; d < DEEP && front.length; d++) { front.forEach(x => trade.add(x)); front = (await under(front)).filter(x => !trade.has(x)); }
    const others = (await under([...await under(id('ConnectorGroups')), ...id('AIApps')])).filter(x => !ours.has(x) && !trade.has(x)), says = (a, list) => `EXISTS (SELECT 1 FROM mench.active_links ${a} WHERE ${a}.intent_in = p.id AND ${a}.entity_in = ANY(${list}::bigint[]) AND ${names(a)})`;
    return ids(await q(`SELECT p.id FROM mench.active_intents p WHERE p.entity_creator = $1 AND ${says('l', '$2')} AND NOT ${says('n', '$3')} AND NOT (${says('s', '$4')} AND ${says('o', '$5')})`, [HOME, keep, id(UPDATES), id(SKILL), others]));
  }
  // The basic entities and the interactions that carry them. `taken`: the sites that come too, by number: every one Mench gives a domain (a fork made inside this database, below), or the one the file was asked for with,
  // which brings what is its own (`own`). Without any, a fork starts with the home site alone.
  async function basic(taken = [], own = false) {
    const code = coded || (coded = namesInCode());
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
    for (const id of [HOME, ...taken, ...code.own]) theirs.delete(S$(id));      // (one whose files these are comes along though a site has its name: its domain stays here, below)
    const site = new Set(taken.map(S$));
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
    const born$ = new Map(entities.map(u => [S$(u.id), u.born || ''])), called$ = h => S$((entities.find(u => u.born === h.toLowerCase()) || {}).id || 0), placed = (end, ids, type = INCLUDE) => q(`SELECT DISTINCT l.entity_in AS list, l.entity_out AS id FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_out
      WHERE l.entity_type = $1 AND l.${end} = ANY($2::bigint[]) AND l.intent_in IS NULL AND l.intent_out IS NULL AND l.entity_creator = ANY($3::bigint[]) AND u.entity_creator = ANY($3::bigint[])`, [type, ids, [founder, S$(HOME)]]);
    const versions = await placed('entity_out', entities.filter(u => VERSIONS.test(u.born || '')).map(u => u.id));
    // (the agents everybody may ask stand in a group, and each group comes whole. What a member made for themselves stands in none)
    const groups = (await placed('entity_in', [called$(AGENTS)])).map(r => S$(r.id)), agents = (await placed('entity_in', groups)).map(r => S$(r.id)), whole = id => WHOLE.test(born$.get(id)) || groups.includes(id);
    // the left menu of a site that goes along is a list of its own
    const menus = own && taken.length ? await q(`SELECT DISTINCT a.entity_out AS id FROM mench.active_links a JOIN mench.active_links b ON b.entity_out = a.entity_out AND b.entity_in = $2 WHERE a.entity_in = ANY($1::bigint[]) AND a.entity_type = $3 AND b.entity_type = $3
      AND num_nonnulls(a.intent_in, a.intent_out, b.intent_in, b.intent_out) = 0`, [taken, called$(MENU), INCLUDE]) : []; for (const r of menus) keep.add(S$(r.id));
    for (let front = [...keep]; front.length;) {
      const now = new Set(front), got = [...await placed('entity_in', front.filter(whole)), ...versions.filter(r => now.has(S$(r.list)))];
      front = [...new Set(got.map(r => S$(r.id)))].filter(id => !keep.has(id) && !people.has(id) && !theirs.has(id)); front.forEach(id => keep.add(id));
    }
    // With a site, which is there to be used at once, the places its members' homes and guests lie in too (apps/3900164.places.js). Every country is there; here the states and the provinces of each, which are what lies in one and has letters by ISO
    const lying = async (ids, list) => { const its = new Set((await placed('entity_in', [called$(list)])).map(r => S$(r.id))); return (await placed('entity_in', ids, LIES)).filter(r => its.has(S$(r.id)) && !people.has(S$(r.id)) && !theirs.has(S$(r.id))); };
    const regions = own && taken.length ? await lying((await placed('entity_in', [called$('Countries')])).map(r => S$(r.id)), 'ISOCode') : []; for (const r of regions) keep.add(S$(r.id));
    // the skills the core engine works by, the loops the site keeps for itself, what the site says, what the apps read by a mark, and every intent they lead to: open ones alone, by whoever wrote these
    const begin = [...new Set([...(await skills()).map(N), ...await marked(agents, own ? taken : []), ...await ofTheSite([...keep].map(N), own && taken.length > 0)])], wrote = (await mench.intents(q, { id: begin }, 'DISTINCT entity_creator AS id')).map(r => N(r.id));
    const intents = (await q(`WITH RECURSIVE t AS (SELECT p.id FROM mench.active_intents p WHERE p.id = ANY($1::bigint[]) UNION
        SELECT p.id FROM t JOIN mench.active_links l ON l.intent_in = t.id AND l.entity_type = ${NEXT} AND l.entity_in IS NULL AND l.entity_out IS NULL JOIN mench.active_intents p ON p.id = l.intent_out AND p.entity_creator = ANY($3::bigint[]))
      SELECT t.id FROM t WHERE NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = t.id AND x.entity_type = ANY($2::bigint[]))`, [begin, LIMITS, wrote])).map(r => S$(r.id));
    const about = new Set((intents.length ? await mench.links(q, { intent_in: intents, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT entity_in AS id') : []).map(r => S$(r.id))); for (const id of about) if (!people.has(id) && !theirs.has(id)) keep.add(id);      // and what they are about
    // ...and every city of the countries one of these intents names a state of, as the law does: a city has rules of its own. Elsewhere a home lies in its state, and a guest in theirs, until somebody adds the city
    const lands = new Set(regions.filter(r => about.has(S$(r.id))).map(r => S$(r.list))), lawful = regions.filter(r => lands.has(S$(r.list))).map(r => S$(r.id)); for (const r of lawful.length ? await lying(lawful, 'Cities') : []) keep.add(S$(r.id));
    // (one whose first interaction Mench does not hold, from the platform before it, could not be told there from nobody)
    const begun = new Set((await mench.interactions(q, { id: [...keep] }, 'id')).map(r => S$(r.id))); for (const id of [...keep]) if (!begun.has(id)) keep.delete(id);
    const entityIds = [...keep];

    // what may not leave: the private fields and the hidden types
    const secret = new Set([...SECRET, ...(await privateFields()), ...Object.values(await born.idsOf(q, OF_FORKS))].map(S$)), hidden = new Set([...(await hiddenTypes())].map(S$));

    // the interactions: each entity as it was born and as it reads now, then the live links between them
    const interactions = [], now = new Map((await mench.entities(q, { id: entityIds }, 'id, version, handle, cover, name')).map(r => [S$(r.id), r])), called = new Map(Object.entries(ID.CALLED).map(([name, id]) => [S$(id), name]));
    // whom a description names is said by number, as Mench keeps it, and by name where the file does not hold them
    const rows = await mench.interactions(q, { id: [...new Set([...entityIds, ...[...now.values()].map(u => S$(u.version))])] }, COLUMNS.join(', '), 'id'), its = new Set(intents), away = new Map(), names = /([@#])\{(\d{1,18})\}/g;
    await eachOf(rows, r => { for (const [ref, sign, n] of String(r.value || '').matchAll(names)) if (!(sign === '@' ? keep : its).has(n)) away.set(ref, ref); });
    if (away.size) for (const r of await q(`SELECT x AS ref, left(x, 1) || mench.name_of(left(x, 1), substr(x, 3, length(x) - 3)::bigint) AS name FROM unnest($1::text[]) AS x`, [[...away.keys()]])) away.set(r.ref, r.name);
    await eachOf(rows, r => {
      const id = S$(r.id), u = now.get(id); if (away.size && r.value) r.value = r.value.replace(names, ref => away.get(ref) || ref);
      if (id !== S$(r.entity_in)) r.replaces = r.entity_in;          // the version it reads as now replaces the one it was born with
      // ...and that one says what the code finds it by, and what it is called now: nothing it was called on the way here
      else if (u && S$(u.version) !== id && r.value !== null) { const was = String(r.value).split('\n')[0].slice(1); r.value = ['@' + (called.get(id) || (code.numbers.has(id) && !code.words.has(was.toLowerCase()) ? u.handle : was)), u.cover || '', u.name || ''].join('\n'); }
      interactions.push(r);
    });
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
    await eachOf(links, l => {
      // a value under a private field is a link from that field (to whoever holds it); where the field is placed carries none. What an intent says of one is no such value: it stands in the words of the intent, which everybody may read and
      // which come along, and a connector finds by it which field it fills in
      const said = l.intent_in !== null; if (!keep.has(S$(l.type)) || hidden.has(S$(l.type)) || (!said && secret.has(S$(l.entity_in)))) { dropped++; return; }
      const value = N(l.type) === N(FOLLOW) && !isRef(l.value) ? null : l.value;      // what a follower keeps on a Follow (an app's key) stays here; what one is for (@NamedAfter, listed.js) goes along
      if (!said && (PERSONAL(value) || (N(l.entity_in) === N(domains) && S$(l.entity_out) !== S$(HOME) && !site.has(S$(l.entity_out))))) { dropped++; return; }
      interactions.push({ id: l.id, time: l.time, entity_domain: HOME, entity_creator: l.creator, entity_type: l.type, entity_in: l.entity_in, entity_out: l.entity_out, intent_in: l.intent_in, intent_out: l.intent_out, num: l.num, replaces: null, value });
    });
    const byId = new Map(); await eachOf(interactions, c => byId.set(N(c.id), c)); const inOrder = []; let linkCount = 0; await eachOf([...Float64Array.from(byId.keys()).sort()], id => inOrder.push(byId.get(id)));
    await eachOf(inOrder, c => {
      c.entity_domain = HOME;
      if (!keep.has(S$(c.entity_creator))) c.entity_creator = HOME;                // written by someone the fork does not hold: written by its home site
      if (c.replaces !== null && !byId.has(N(c.replaces))) c.replaces = null;   // a version that replaced one not carried over starts the entity afresh
      if (!keep.has(S$(c.entity_type))) c.entity_type = c.intent_in && !c.entity_in ? INTENT : ID.ENTITY;      // an entity or an intent, by the types the code writes them with
      if ([c.entity_in, c.entity_out, c.intent_in, c.intent_out].filter(x => x !== null && x !== undefined).length >= 2) linkCount++;
    });
    return { interactions: inOrder, entities: entityIds.length, intents: intents.length, links: linkCount, left: dropped, people: people.size, sites: taken.length };
  }

  async function make(site = null) {
    const t0 = Date.now(), b = await basic(site ? [N(site.id)] : [], true), interactions = b.interactions, dropped = b.left;
    const about = { made: new Date().toISOString(), build: commit || undefined, entities: b.entities, intents: b.intents, links: b.links, interactions: interactions.length, left: dropped,
      people: b.people, ...(site ? { site: site.handle } : {}), file: fileOf(site) };
    const schema = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
    const head = [
      Sx('SayABasicMenchTheSchemaAndTheEntitiesTheCodeNee45ur', "A basic {Mench}: the schema and the {entities} the code needs, to start {a Mench} of your own on an empty {PostgreSQL} database."),
      Sx('SayMadeFromBuildAt7sxi', "Made {} from build {}, at {}.", about.made, commit || '?', 'mench.com/fork'),
      ...(site ? [Sx('SayWithTheSiteAndWhatIsItsOwn8vjs', "With the {site} {} and what is its own.", site.name || site.handle)] : []),
      Sx('SayEntitiesIntentsAndLinksInInteractionsNoMembe3lre', "{} {entities}, {} {intents} and {} {links}, in {} {interactions}. No {member}, no {private value}, no key.", about.entities, about.intents, about.links, about.interactions),
      Sx('SayLoadItOnceIntoAnEmptyDatabase2vtj', "Load it once, into an empty database: {}", 'psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f ' + about.file),
      Sx('SayThenRunTheCodeWithSetReadForTheRest2mfq', "Then run the code ({}) with {} set. Read {} for the rest.", 'github.com/askmench/webapp', 'DATABASE_URL', 'mench.com/fork')].map(l => '-- ' + l.replace(/\s+/g, ' ') + '\n').join('');
    const parts = [Buffer.from(head + '\n' + schema + '\n\nBEGIN;\nCOPY mench.interactions (' + COLUMNS.join(', ') + ') FROM stdin;\n')], line = c => COLUMNS.map(k => cell(k === 'time' && c.time instanceof Date ? c.time.toISOString() : c[k])).join('\t') + '\n';
    for (let i = 0; i < interactions.length; i += PIECE) { parts.push(Buffer.from(interactions.slice(i, i + PIECE).map(line).join(''))); await breath(); }
    parts.push(Buffer.from(['\\.', '-- the three caches, from the last state of the interactions (mench.rebuild() replays them, which this needs no more), and the next interaction number', ...CACHES, 'COMMIT;', ''].join('\n')));
    const sql = Buffer.concat(parts); about.bytes = sql.length;
    log('the basic Mench' + (site ? ' with @' + site.handle : '') + ': ' + about.entities + ' entities, ' + about.intents + ' intents, ' + about.links + ' links (' + dropped + ' left out), ' + Math.round(about.bytes / 1024) + ' KB, in ' + (Date.now() - t0) + ' ms');
    if (!site) last = about; return { sql, about };
  }

  const fileOf = site => 'mench-' + (site ? site.handle.toLowerCase() : 'basic') + '-' + new Date().toISOString().slice(0, 10) + '.sql', LASTS = 1800000;
  // The file, one that was made within the half hour or a new one. `of`: the handle of a site of this Mench that is to go along; null where there is none of that name
  async function get(of = '') {
    const want = String(of || '').replace(/^@/, '').toLowerCase(), site = want ? (await sites()).find(x => N(x.id) !== N(HOME) && String(x.handle).toLowerCase() === want) : null; if (want && !site) return null;
    return made('the basic Mench, as a file' + (site ? ', with site ' + site.id : ''), () => behind(() => apart(() => make(site))), { names: () => [], lasts: LASTS });
  }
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
    const t0 = Date.now(), b = await basic(all.map(x => N(x.id)).filter(id => id !== N(HOME)));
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
  // when a Mench that began as a copy took over last what is new where it began (tools/begin.js). Nothing of one that did not
  const keeps = async () => { const field = await born.idOf(q, 'KeepsUpWith').catch(() => 0), [l] = field ? await mench.links(q, { entity_in: field, entity_out: HOME, entity_type: INCLUDE, alone: true, with: { c: 'id' } }, 'c.time', 'l.id DESC', 1) : []; return l ? l.time : undefined; };
  return { get, keeps, about: async () => ({ file: fileOf(), ...last, keeps: await keeps() }), inside, forks, under, domains: async () => (await sites()).flatMap(x => String(x.hosts || '').split(/[\s,]+/).filter(Boolean).map(hst => ({ host: hst, site: x.name }))) };
};
Object.assign(module.exports, { namesInCode, PERSONAL, cell, WHOLE, START, COLUMNS });
