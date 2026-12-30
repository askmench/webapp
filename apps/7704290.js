// App 7704290 on mench.com: Skills (@Skill): what Mench knows how to do, what runs by itself, and what waits for a yes.
/* Skills: "For Genie-activated properties, we want to create a new app called Skills. The idea here is that every skill is
   basically an intent that's referencing a skill ... When we identify a certain intent as a skill, essentially it means it's a
   foundational truth for the scope of that skill, depending on how it's been constrained. Regardless of that, that skill would
   be used in the core logic of Genie AI as the personal assistant ... we're going to constantly be adding skills to grow our
   skills database, which is basically this flat database. It could be hierarchical as well, but all the intents that reference the
   entity skill are going to be a skill."

   Nothing here has a table of its own. A skill is an intent, and what makes it one is the entity it references:

       @Skill            the app's own entity: an intent that references it on a line of its own is a skill
       @Skills           (with an s) a field of the Burner Profile since long before. The saved replies a PMS connection
                         brought in were written referencing it (apps/3900164.pmsimport.js), and are read as
                         skills as they were written; what an import writes from now on references @Skill

   What a skill says is its intent's words: its first line the name, the lines up to the first empty line when it applies,
   the rest what to say or do. A line that only references (the kind, a property, the space) is Mench's, not the
   skill's, and is left out of its words.

   How it is constrained is said by what it references, and by who wrote it:

       a space         it belongs to the spaces it names (the app writes ;@space, which also keeps it to the
                         space's people). A saved reply belongs to the spaces of the connection that brought it in.
                         One that names no space belongs to every space its writer runs
       a property        one that references listings applies to those alone, and to the units of a multi-unit it
                         names; one that references none applies to every property of its space Genie is on for
       its writer        Genie answers guests by its skills, so a skill is in force for a space only when whoever runs
                         that space wrote it (its maker, its administrators), or one of its connections did, or whoever runs it
                         said yes to it. Until then it is pending, whatever it says
       their yes         such an intent stands on the list @ApprovedSkills for that space (or on @DeclinedSkills), said by whoever
                         runs it, with the version they read as its number: changed since, it is asked for again
       a tree            a skill that leads to another skill (#hashtag on a line of its own) is shown above it

   Who reads the list: the member, for the spaces they belong to. Who adds a skill: anybody in the space. One of whoever runs it is in
   force at once, any other waits for them.

   Tags. A skill's tags are the entities it references that say what it is about: not the kind, the spaces, the properties, the
   entities it is limited to, or a field a connection writes a value in. A saved reply's folder is a tag too. The page narrows
   the skills by them.

   The app shows them with the loops, and those that are pending on a tab of their own (apps/7704290.page.js, drawn as Apps is: apps/6287.page.js).

   The core engine works by skills as well (skills.js): what Mench tells an AI, and the rules it is built by, are skills of the
   space @MENCH, the platform itself. Every member reads them, after their own; an administrator changes them, as any
   intent. They name a space that runs no property, so Genie answers no guest by them, and they are not counted beside the app's
   name.

   A loop is a skill too when it references @Skill. Genie answers guests by the skills of a space, and a loop is work the
   site runs on a schedule, never something to say to a guest: Genie leaves out every skill that references @Loops
   (forSpace). It is listed like any other, under its tags. */
'use strict';
const mench = require('../interactions');
const { may } = require('../rights');
const { made } = require('../memory');
const together = require('../together');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const spaces = require('../spaces');                    // who ran a space when a skill was written

const N = Number;
const BORN = ['Skill', 'Skills'];                              // the entities a skill references, by the handles they were born with: the app's own first
const SAID = { yes: 'ApprovedSkills', no: 'DeclinedSkills' };      // the lists whoever runs a space puts a skill on that somebody else wrote for it
const { MENTION, NEXT, INCLUDES_ANY: ONLY, INCLUDE, LISTED_INTENT: LISTED, REMOVAL } = require('../ids');             // a reference to an entity; an intent leading to another; ;@ (Includes Any); an intent on a list
const MOST = require('../numbers')({ name: 'CharactersInTheNameOfASkill', when: 'CharactersInWhenASkillApplies', how: 'CharactersInHowASkillAnswers', listings: 'ListingsOfOneSkill',
  intents: 'SkillsRead' });
const LISTING_HANDLE = /^S[0-9a-f]{14}$/;                      // the handle an import gives what it brings in

/* ---------- the rules: pure: no database ---------- */
// a line that only references: an entity with what follows it as the link's value, or an intent it leads to
const REF_LINE = /^[ \t]*[-+!?:;.,|=_~^*]?(@[A-Za-z0-9_.]+([ \t].*)?|#[A-Za-z0-9]+[ \t]*)$/;
const tidy = s => String(s ?? '').replace(/[​⁠]/g, '').replace(/[ \t]+$/gm, '');
// A skill, read from an intent's words as they read with every name put back: { name, when, how }
function parse(text) {
  const lines = String(text ?? '').replace(/\r/g, '').split('\n'), at = lines.findIndex(l => l.trim());
  if (at < 0) return { name: '', when: '', how: '' };
  const name = tidy(lines[at]).trim(), rest = lines.slice(at + 1).filter(l => !REF_LINE.test(l)).map(tidy);
  const gap = rest.findIndex(l => !l.trim());
  const when = (gap < 0 ? rest : rest.slice(0, gap)).map(l => l.trim()).filter(Boolean).join(' ');
  const how = gap < 0 ? '' : rest.slice(gap + 1).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return { name, when, how };
}
// a member's words in a skill written here, made inert: a sign before a name keeps a zero-width space after it, so no word
// of theirs becomes a reference or a limit (Supply Orders and Expenses do the same); what reads it takes the space out. `keep`: the names that stay
// references all the same (the facts a skill works with, apps/7704294.wants.js), in small letters
const inert = (v, keep = null) => String(v ?? '').replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '').replace(/([@#])(?=([A-Za-z0-9_]+))/g, (sign, s2, name) => (keep && sign === '@' && keep.has(name.toLowerCase()) ? sign : sign + '\u200b'));
// The words of the intent a skill is written as: its name, when it applies, an empty line, what to say or do, then what it
// references: the kind, each property it is for, the space it is kept to, and what it answers of what guests want (apps/7704294.wants.js).
function compose({ name, when, how, kind, listings = [], space, want = '', facts = null }) {
  const one = s => inert(s).split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' ');
  const body = inert(how, facts).split('\n').map(l => (REF_LINE.test(l) ? inert(l) : l.replace(/^[ \t]+$/, ''))).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return [one(name), ...(one(when) ? [one(when)] : []), '', body, '@' + kind, ...listings.map(h => '@' + h), ';@' + space, ...(want ? ['+#' + want] : [])].join('\n');
}
/* Whether a skill is in force for a space, and why not: fixed rules, on what its intent references and who wrote it.
     s        { creator, version, spaces: [the spaces it names], limits: [the entities it is limited to with ;@], answers: [{ id, space, yes, version, by }]: what was said of it for a space, the newest last }
     p        { id, runners: Set (who runs it), wrote: (who, version) → did they run it when they wrote that (spaces.js, ran),
                conns: Set (its connections, with the earlier ones each took up) }
   '' when it is in force, or the reason it is not: 'other' (it is another space's, or kept to someone else),
   'writer' (it is not written by whoever runs the space, and they have not said yes to it as it stands. One that names the space stays its own after its writer has left), 'declined' (they said no to it as it stands) */
function inForce(s, p) {
  const limits = (s.limits || []).map(N), creator = N(s.creator), named = (s.spaces || []).map(N);
  if (p.conns.has(creator)) return limits.some(id => p.conns.has(id)) ? '' : 'other';      // what one of its connections brought in, kept to that connection
  if (named.length) { if (!named.includes(N(p.id))) return 'other'; }
  else if (limits.some(id => id !== creator)) return 'other';                             // kept to someone else: not this space's
  const ran = (who, at) => (p.wrote ? p.wrote(who, at) : p.runners.has(who)), said = (s.answers || []).filter(a => N(a.space) === N(p.id) && N(a.version) === N(s.version) && ran(N(a.by), a.id)).pop();
  return (named.length ? ran(creator, s.version) : p.runners.has(creator)) || (said && said.yes) ? '' : said ? 'declined' : 'writer';
}
/* Which properties a skill applies to, among those Genie is on for in its space.
     named      the listings it references (ids)
     listings   [{ id, pid (the multi-unit it is a unit of, or 0) }]
   { every: true } where it names none; else { ids: the listings it applies to (a multi-unit's units with it), off: how many it names that Genie is not on for } */
function scopeOf(named, listings) {
  const want = new Set((named || []).map(N));
  if (!want.size) return { every: true, ids: [], off: 0 };
  const ids = listings.filter(l => want.has(N(l.id)) || (l.pid && want.has(N(l.pid)))).map(l => N(l.id)), known = new Set(listings.map(l => N(l.id)));
  return { every: false, ids, off: [...want].filter(id => !known.has(id)).length };
}
// is it a loop as well as a skill? (it references @Loops): never what Genie tells a guest
const isLoop = (s, K) => !!(K && K.loops) && (s.names || []).includes(N(K.loops));
// is it for the company's own work: a loop, or how its people are paid (it references @Payroll, apps/7687070.skill.js)? What a guest is told never comes from one
const inHouse = (s, K) => isLoop(s, K) || (!!(K && K.payroll) && (s.names || []).includes(N(K.payroll)));
/* A skill's tags: the entities its words reference (a save or a like by a member is no reference) that say what it is about. Not the entities it is limited to, the spaces it
   belongs to, the properties it is for, or a field a connection writes a value in (its folder, its language, its part).
     s        { names, limits, spaces, listings }
     fields   Set of the ids of the fields a connection writes */
function tagsOf(s, fields = new Set()) {
  const not = new Set([...(s.limits || []), ...(s.readers || []), ...(s.spaces || []), ...(s.listings || [])].map(N));
  return (s.mentions || s.names || []).map(N).filter(id => !not.has(id) && !fields.has(id));
}
// does a skill apply to this property? (its scope, as scopeOf gives it)
const appliesTo = (scope, listingId) => !!scope && (scope.every || scope.ids.includes(N(listingId)));

/* ---------- Mench ---------- */
// (`tell`: somebody's phone is told. `decided`: what the engine itself works by changed)
module.exports = ({ q, pool, pub, pms, spacesApp, portfolio, born, mayOpen, LIMITS = [], byWhom, wants = async () => [], facts = async () => new Set(), tell = () => {}, decided = async () => {}, page = async () => '', log = () => {}, now = () => Date.now() }) => {
  const Say = pub.Say;
  // the entities a skill references: { ids: [@Skill, @Skills], own: { id, handle, name, cover } (the app's: what a new skill references) }
  const listsOf = async () => { const at = await born.idsOf(q, Object.values(SAID)); return { yes: N(at[SAID.yes.toLowerCase()]) || 0, no: N(at[SAID.no.toLowerCase()]) || 0 }; };
  const kinds = () => made('the entities a skill references', async () => {
    const at = await born.idsOf(q, [...BORN, 'Loops', 'Payroll']), ids = BORN.map(h => N(at[h.toLowerCase()]) || 0).filter(Boolean);
    const [own] = at.skill ? await mench.entities(q, { id: at.skill }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, coalesce(bio, '') AS about`) : [];
    return { ids, loops: N(at.loops) || 0, payroll: N(at.payroll) || 0, own: own ? { id: N(own.id), handle: own.handle, name: own.name, cover: own.cover, about: own.about } : null };
  });
  // The spaces a member belongs to whose connections bring in a property Genie is on for, each with who runs it and its connections:
  // [{ id, handle, name, cover, runs (this member does), runners: Set, conns: Set, list: [its connections] }]. Kept half a minute.
  const spaceKept = new Map();
  async function spacesOf(me, patience = 0) {
    const had = spaceKept.get(me.id), soon = work => (patience ? Promise.race([work, new Promise(r => setTimeout(() => r(null), patience))]) : work);      // patience: how long somebody waits for the listings, who asks for something else besides
    if (had && now() - had.at < 30000) return had.list;
    const out = [], read = (await spacesApp.mine(me)).filter(p => p.connections.length)
      .map(p => ({ p, conns: [...new Set(p.connections.flatMap(c => [c.id, ...(c.kin || [])]).map(N))] }));
    // the properties of each that Genie is on for, asked side by side: null while the listings are read (it is offered meanwhile)
    const held = await Promise.all(read.map(x => soon(portfolio.genieChoices(me, x.conns).catch(() => null)))), wrote = await Promise.all(read.map(x => spaces.ran(x.p.id)));
    read.forEach(({ p, conns }, i) => {
      const has = held[i];
      if (has && !(has.rows || []).length) return;                               // a space whose connections bring no property Genie is on for (MENCH's: AWS, PayPal)
      // who runs it, by a space above it too, and the site's administrators (spaces.js)
      const people = new Set(p.members.map(m => N(m.id))), runners = new Set(p.runners);
      out.push({ id: p.id, handle: p.handle, name: p.name, cover: p.cover, runs: !!p.runs, runners, wrote: wrote[i], people, conns: new Set(conns), known: !!has, listings: has ? has.rows || [] : null,
        list: p.connections.map(c => ({ id: N(c.id), kin: (c.kin || []).map(N), handle: c.handle, name: c.name, app: c.app || '' })) });
    });
    out.sort((a, b) => (b.known ? 1 : 0) - (a.known ? 1 : 0));      // the ones known to hold such a property first: the page opens on the first
    if (out.some(p => !p.known)) return out;                         // while the listings are read, nothing is kept: the next asking looks again
    if (spaceKept.size > 500) spaceKept.clear();
    spaceKept.set(me.id, { at: now(), list: out });
    return out;
  }
  const forget = me => { if (me) spaceKept.delete(me.id); else spaceKept.clear(); };
  // the platform's own space, whose skills are what the core engine works by: for everyone to read, run by whoever may change any intent (rights.js). What
  // the site wrote in its own name is among them, as the engine reads it (skills.js)
  async function coreSpace(me) {
    const id = N((await born.idsOf(q, ['MENCH'])).mench) || 0, [u] = id ? await mench.entities(q, { id }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : [];
    return u ? [{ id, handle: u.handle, name: u.name, cover: u.cover, runs: may(me, 'MayChangeIntents'), runners: new Set([...(await byWhom()).map(N), id]), people: new Set(), conns: new Set(), known: true, listings: [], list: [], core: true }] : [];
  }
  // Every space whose skills a member reads: their own, then the platform's. Where the platform's own is one of theirs, what the site wrote in its own name is in force there all the same
  async function placesOf(me, patience = 0) {
    const theirs = await spacesOf(me, patience), [core] = await coreSpace(me), at = core && theirs.find(p => p.id === core.id); if (!core) return theirs;
    return !at ? [...theirs, core] : theirs.map(p => (p !== at ? p : { ...p, runs: p.runs || core.runs, runners: new Set([...p.runners, ...core.runners]), wrote: (who, when) => core.runners.has(who) || p.wrote(who, when) }));
  }

  /* Every intent that is a skill, as Mench holds it, with what it references: [{ id, hashtag, body, creator, time,
     names: [every entity it references], limits: [the entities it is limited to with ;@], limited (it carries a limit),
     listings: [the listings it references plainly] }], newest first. Nothing is opened here: who may read which is the
     caller's to say. */
  async function all() {
    const K = await kinds();
    if (!K.ids.length) return [];
    const rows = await mench.intents(q, { body: mench.SOME, if: `p.id IN (SELECT k.intent_in FROM mench.links k WHERE k.entity_in = ANY(:ids::bigint[]) AND k.type = :mention AND k.intent_in IS NOT NULL AND k.entity_out IS NULL AND k.intent_out IS NULL AND coalesce(k.value, '') = '')`, given: { ids: K.ids, mention: MENTION } }, 'p.id, p.version, p.hashtag, p.body, p.creator, (SELECT c.time FROM mench.interactions c WHERE c.id = p.id) AS time', 'p.id DESC', MOST.intents);
    if (!rows.length) return [];
    const by = new Map(rows.map(r => [N(r.id), { id: N(r.id), version: N(r.version), hashtag: r.hashtag, body: String(r.body || ''), creator: N(r.creator), time: r.time, names: [], mentions: [], limits: [], readers: [], limited: false, plain: [], listings: [], answers: [] }]));
    const { yes, no } = await listsOf(); if (yes) for (const l of await mench.links(q, { type: LISTED, entity_out: [yes, no].filter(Boolean), intent_in: [...by.keys()] }, 'l.id, l.intent_in, l.entity_in, l.entity_out, l.num, l.creator', 'l.id')) by.get(N(l.intent_in)).answers.push({ id: N(l.id), space: N(l.entity_in), yes: N(l.entity_out) === yes, version: N(l.num), by: N(l.creator) });
    for (const l of await mench.links(q, { intent_in: [...by.keys()], entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.type, l.entity_in, l.value', 'l.id')) {
      const s = by.get(N(l.intent_in)), u = N(l.entity_in), t = N(l.type);
      if (!s || K.ids.includes(u)) continue;
      if (!s.names.includes(u)) s.names.push(u);
      if (LIMITS.includes(t)) { s.limited = true; if (!s.readers.includes(u)) s.readers.push(u); }      // who may read it (any kind of limit): never a tag
      if (t === ONLY && !s.limits.includes(u)) s.limits.push(u);
      if (t === MENTION && (l.value === null || l.value === '') && !s.plain.includes(u)) s.plain.push(u);
      if (t === MENTION && !s.mentions.includes(u)) s.mentions.push(u);      // what its words reference (a save, a like or a view by a member is no reference)
    }
    // which of the entities referenced plainly are listings: what an import placed under @Listings
    const plain = [...new Set([...by.values()].flatMap(s => s.plain))];
    // which of the entities it names are spaces, and which intents are a later part of a long saved reply (the first part is the skill)
    const isSpace = await spacesApp.among([...new Set([...by.values()].flatMap(s => s.names))]);
    const E = await pms.engine.ids().catch(() => null), part = E ? N(E.field.get('PartNumber')) || 0 : 0;
    const isListing = new Set(plain.length && E ? (await mench.links(q, { entity_in: N(E.kind.get('Listings')) || 0, entity_out: plain, type: INCLUDE, alone: true }, 'entity_out AS id')).map(r => N(r.id)) : []);
    for (const s of by.values()) { s.listings = s.plain.filter(id => isListing.has(id)); s.spaces = s.names.filter(id => isSpace.has(id)); s.part = !!part && s.names.includes(part); delete s.plain; }
    return [...by.values()].filter(s => !s.part);
  }
  // the words of intents as they read, each name put back: Map(id → text)
  async function wordsOf(rows) {
    const names = await pub.lookup(q, rows.map(r => r.body), []);
    return new Map(rows.map(r => [r.id, pub.named(r.body, names)]));
  }
  /* The skills in force for one space, each read: [{ id, hashtag, name, when, how, creator, time, scope, listings }].
     `listings`: the properties of the space Genie is on for, as portfolio.genieChoices gives them ({ id, pid, h, t }).
     This is what Genie AI answers by (apps/7704294.js): no reader is asked about, since the space's own rule says what
     counts. */
  async function forSpace(p, listings, every = null) {
    const K = await kinds();
    const rows = (every || await all()).filter(s => !inForce(s, p) && !inHouse(s, K)), words = await wordsOf(rows);
    return rows.map(s => ({ ...s, ...parse(words.get(s.id)), scope: scopeOf(s.listings, listings) }));
  }

  /* The skills among what GET /api/skills gives (known, apps/6287.js): every skill this member reads, each once, newest first: what stands in their spaces, and what Mench itself
     works by. Each says the spaces it stands in (`in`), the skill that leads to it (`under`) and its place there,
     and, where it is in force in none of them, for which it waits (`waits`). With them the spaces, the listings
     Genie is on for in each, and the tags, most used first */
  async function list(me, patience = 0) {
    if (!me) return { signin: true };
    const K = await kinds();
    if (!K.own) return { ok: true, ready: false, spaces: [], listings: [], skills: [], tags: [] };
    const spaces = await placesOf(me, patience), every = spaces.length ? await all() : [], homes = new Map(), ours = new Set((await byWhom()).map(N));
    // What stands in a space: what is in force there, and what is pending: whatever its own people wrote, or the site itself, that whoever runs it has not said yes to. What somebody offers the platform itself is told whoever runs that, and them
    const offered = (s, p) => s.creator === me.id || (p.core ? p.runs : p.people.has(s.creator) || ours.has(s.creator));
    for (const p of spaces) for (const s of every) {
      if (p.core && !s.spaces.includes(p.id)) continue;
      const why = inForce(s, p); if (!why || (why === 'writer' && offered(s, p)) || (why === 'declined' && (p.runs || s.creator === me.id))) homes.set(s, [...(homes.get(s) || []), { p, why }]);
    }
    // What this member may read of it: their own, what is open to everyone, what names them or a group they are placed under, and what one of
    // the space's connections brought in (they read that connection: it is their space's)
    const cand = [...homes.keys()], opened = cand.length ? await mayOpen(cand.filter(s => s.limited && s.creator !== me.id), me) : new Set();
    const mine = cand.filter(s => s.creator === me.id || !s.limited || opened.has(String(s.id)) || homes.get(s).some(({ p }) => s.limits.some(id => p.conns.has(id)) && p.conns.has(s.creator))).sort((a, b) => b.id - a.id);
    const words = await wordsOf(mine), ids = mine.map(s => s.id), conns = new Map(spaces.flatMap(p => p.list.flatMap(c => [[c.id, c.name], ...c.kin.map(k => [k, c.name])])));
    // who wrote each, and the skill it stands under: one another skill leads to
    const who = new Map((mine.length ? await mench.entities(q, { id: [...new Set(mine.map(s => s.creator))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []).map(u => [N(u.id), u]));
    const up = new Map();
    if (ids.length > 1) for (const [i, l] of (await mench.links(q, { type: NEXT, intent_in: ids, intent_out: ids, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, l.intent_out', 'l.num NULLS LAST, l.id')).entries()) if (!up.has(N(l.intent_out)) && N(l.intent_in) !== N(l.intent_out)) up.set(N(l.intent_out), { id: N(l.intent_in), place: i });
    // what a connection keeps of a saved reply besides its words: its folder and its language
    const E = await pms.engine.ids().catch(() => null), fField = E ? N(E.field.get('ReplyFolder')) || 0 : 0, lField = E ? N(E.field.get('Language')) || 0 : 0, kept = new Map();
    const brought = mine.filter(s => conns.has(s.creator)).map(s => s.id);
    if (brought.length && (fField || lField)) for (const l of await mench.links(q, { intent_in: brought, entity_in: [fField, lField].filter(Boolean), type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME }, 'intent_in, entity_in, value', 'id')) {
      const k = kept.get(N(l.intent_in)) || {}; if (N(l.entity_in) === fField) k.folder = String(l.value).slice(0, 80); else k.language = String(l.value).slice(0, 12); kept.set(N(l.intent_in), k);
    }
    // the tags: the entities the skills reference that say what they are about, and the folders their connections kept them in
    const fields = new Set(E && E.field ? [...E.field.values()].map(N).filter(Boolean) : []), tagIds = new Map(mine.map(s => [s.id, tagsOf(s, fields)]));
    const tagEntities = new Map(tagIds.size ? (await mench.entities(q, { id: [...new Set([...tagIds.values()].flat())] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`)).map(u => [N(u.id), u]) : []);
    const keysOf = s => { const k = kept.get(s.id); return [...(tagIds.get(s.id) || []).filter(id => tagEntities.has(id)).map(id => '@' + tagEntities.get(id).handle), ...(k && k.folder ? ['f:' + k.folder] : [])]; };
    const tally = new Map(), tagOf = new Map(mine.map(s => [s.id, s.hashtag])), entityOf = new Map([...tagEntities.values()].map(u => ['@' + u.handle, u]));
    for (const s of mine) for (const key of keysOf(s)) tally.set(key, (tally.get(key) || 0) + 1);
    const tags = [...tally].map(([key, count]) => { const u = entityOf.get(key); return { key, name: u ? u.name : key.slice(2), cover: u ? u.cover : '', folder: !u || undefined, count }; }).sort((a, b) => b.count - a.count || String(a.name).localeCompare(String(b.name)));
    // the listings of these spaces, each once
    const listed = hs => [...new Map(hs.flatMap(({ p }) => (p.listings || []).map(l => [N(l.id), l]))).values()], listings = listed(spaces.map(p => ({ p }))), byId = new Map(listings.map(l => [N(l.id), l]));
    const skills = mine.map(s => {
      const x = parse(words.get(s.id)), hs = homes.get(s), scope = scopeOf(s.listings, listed(hs)), u = who.get(s.creator), k = kept.get(s.id);
      return { tag: s.hashtag, name: x.name, when: x.when.slice(0, MOST.when * 2), how: x.how.slice(0, MOST.how * 2), time: s.time, mine: s.creator === me.id || undefined, in: hs.map(h => h.p.handle), core: hs.every(h => h.p.core) || undefined,
        by: conns.has(s.creator) ? { connection: conns.get(s.creator), folder: k && k.folder || undefined, language: k && k.language || undefined } : { handle: u ? u.handle : '', name: u ? u.name : '' },
        every: scope.every || undefined, listings: scope.every ? undefined : scope.ids.map(id => byId.get(id).h), off: scope.off || undefined, limited: s.limited || undefined,
        // pending: for which spaces it waits, whether this member says yes or no there, and the version that is read
        ...(hs.every(h => h.why) ? { waits: hs.map(h => ({ space: h.p.handle, name: h.p.name, yours: h.p.runs || undefined, no: h.why === 'declined' || undefined })), version: s.version } : {}), under: up.has(s.id) ? tagOf.get(up.get(s.id).id) : undefined, place: up.has(s.id) ? up.get(s.id).place : undefined, tags: keysOf(s), loop: isLoop(s, K) || undefined };
    });
    return { ok: true, ready: true, kind: { handle: K.own.handle, name: K.own.name, about: K.own.about }, loading: spaces.some(p => p.listings === null) || undefined,
      spaces: spaces.map(x => ({ handle: x.handle, name: x.name, cover: x.cover, runs: x.runs, ...(x.core ? { core: true } : {}) })),
      listings: listings.map(l => ({ h: l.h, t: l.t, parent: l.parent || undefined, multi: l.multi || undefined, address: l.address || undefined, in: spaces.filter(p => (p.listings || []).some(y => N(y.id) === N(l.id))).map(p => p.handle) })), skills, tags };
  }

  // POST /api/skills { space, name, when, how, listings: [handles], want }: one skill, written as the member, kept to the space. `want`: what guests want that it answers
  async function add(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    if (me.viaKey || me.viaLoop) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteAddsASkill', "Only a person signed in on the {site} adds {a skill}"));
    const K = await kinds();
    if (!K.own) throw new Say(Sx('SaySkillsAreNotReadyOnThisSiteYet', "{Skills} are not ready on this {site} yet"));
    forget(me);
    const spaces = await spacesOf(me), want = String(body.space || '').replace(/^@/, '').toLowerCase(), p = spaces.find(x => x.handle.toLowerCase() === want);
    if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    const name = String(body.name || '').replace(/\s+/g, ' ').trim(), when = String(body.when || '').replace(/\s+/g, ' ').trim(), how = String(body.how || '').replace(/\r\n?/g, '\n').trim();
    if (name.length < 3) throw new Say(Sx('SayGiveTheSkillAName', "Give the {skill} a name"));
    if (name.length > MOST.name) throw new Say(Sx('SayTheNameIsTooLongCharactersAtMost1rop', "The name is too long: {} characters at most", MOST.name));
    if (when.length > MOST.when) throw new Say(Sx('SayWhenItAppliesIsTooLongCharactersAtMost6cbz', "When it applies is too long: {} characters at most", MOST.when));
    if (how.length < 3) throw new Say(Sx('SayWriteWhatGenieSaysOrDoes8l6o', "Write what {Genie} says or does"));
    if (how.length > MOST.how) throw new Say(Sx('SayWhatGenieSaysOrDoesIsTooLongCharactersAtMost10n5', "What {Genie} says or does is too long: {} characters at most", MOST.how.toLocaleString('en-US')));
    const asked = [...new Set((Array.isArray(body.listings) ? body.listings : []).map(h => String(h || '').replace(/^@/, '')).filter(h => LISTING_HANDLE.test(h)))];
    if (asked.length > MOST.listings) throw new Say(Sx('SayASkillIsForListingsAtMostLeaveThemOutToHaveI60pz', "{A skill} is for {} {listings} at most: leave them out to have it apply to every one", MOST.listings));
    let listings = [];
    if (asked.length) {
      const choices = await portfolio.genieChoices(me, [...p.conns]);
      if (choices === null) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
      const known = new Set((choices.rows || []).map(l => l.h));
      if (asked.some(h => !known.has(h))) throw new Say(Sx('SayChooseTheListingsFromTheListTheOnesGenieIsOn2ni9', "Choose the {listings} from the list: the ones {Genie} is on for in {}", p.name));
      listings = asked;
    }
    const asks = String(body.want || '').replace(/^#/, '').toLowerCase(), its = asks ? (await wants(p)).find(w => w.tag.toLowerCase() === asks) : null;
    if (asks && !its) throw new Say(Sx('SayChooseWhatTheGuestWantsFromTheList', "Choose what the {guest} wants from the list"));
    const text = compose({ name, when, how, kind: K.own.handle, listings, space: p.handle, want: its ? its.tag : '', facts: await facts() });
    const done = await pub.publish(pool, q, { site, me: { id: me.id }, text });
    log('[skills] member ' + me.id + ' added a skill for space ' + p.id + (listings.length ? ', for ' + listings.length + ' properties' : '') + ': #' + done.hashtag + (p.runs ? '' : ', which waits for whoever runs it'));
    // Genie answers guests by it, so one of somebody who does not run the space waits for whoever does, who is told
    if (!p.runs) { const to = await page(); for (const id of p.runners) tell(id, { title: Sx('SayANewSkillWaitsForYourYes', "A new {skill} waits for your yes"), body: name + ' · ' + p.name, to, tag: 'skill' + done.id }); }
    return { ok: true, hashtag: done.hashtag, waits: p.runs ? undefined : p.name };
  }

  // POST /api/skills/decide { skill, space, version, yes }: what whoever runs a space says of a skill somebody else wrote for it. It holds for the words they read (`version`): one that is changed after is asked for again
  async function decide(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    if (me.viaKey || me.viaLoop) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteApprovesASkill', "Only a person signed in on the {site} approves {a skill}"));
    const at = await listsOf(); if (!at.yes || !at.no) throw new Say(Sx('SaySkillsAreNotReadyOnThisSiteYet', "{Skills} are not ready on this {site} yet"));
    forget(me); const bare = (v, sign) => String(v || '').replace(new RegExp('^' + sign), '').toLowerCase(), want = bare(body.space, '@'), tag = bare(body.skill, '#'), p = (await placesOf(me)).find(x => x.handle.toLowerCase() === want);
    if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours")); if (!p.runs) throw new Say(Sx('SayOnlyWhoeverRunsApprovesItsSkills7ufw', "Only whoever runs {} approves its {skills}", p.name));
    const s = (await all()).find(x => x.hashtag.toLowerCase() === tag), why = s ? inForce(s, p) : 'other', said = s ? s.answers.filter(a => a.space === N(p.id)) : [];
    if (why === 'other') throw new Say(Sx('SayThatIsNoSkillOf9kq6', "That is no {skill} of {}", p.name)); if (!why && !said.some(a => a.yes && a.version === s.version)) throw new Say(Sx('SayItIsInPlaceAlreadyWhoeverWroteItRuns2ihw', "It is in place already: whoever wrote it runs {}", p.name));
    if (N(body.version) !== s.version) throw new Say(Sx('SayItWasChangedSinceYouReadItReadItOnceMore6xe0', "It was changed since you read it. Read it once more"));
    await together(pool, async run => {
      const had = (await mench.links(run, { type: LISTED, entity_out: [at.yes, at.no], entity_in: p.id, intent_in: s.id }, 'l.id', 'l.id')).map(r => N(r.id)); await mench.write(run, site.id, me.id, LISTED, { entity_in: p.id, entity_out: body.yes ? at.yes : at.no, intent_in: s.id, num: s.version, replaces: had.pop() || null });
      for (const id of had) await mench.write(run, site.id, me.id, REMOVAL, { replaces: id });
    });
    log('[skills] member ' + me.id + ' said ' + (body.yes ? 'yes' : 'no') + ' to #' + s.hashtag + ' for space ' + p.id); if (p.core) await decided(s.id);
    if (s.creator !== me.id) tell(s.creator, { title: body.yes ? Sx('SayYourSkillWasApproved', "Your {skill} was approved") : Sx('SayYourSkillWasDeclined', "Your {skill} was declined"), body: parse((await wordsOf([s])).get(s.id)).name + ' · ' + p.name, to: '/' + s.hashtag, tag: 'skill' + s.id });
    return { ok: true };
  }

  return { list, add, decide, kinds, all, forSpace, spacesOf, forget };
};
Object.assign(module.exports, { BORN, MOST, REF_LINE, parse, inert, compose, inForce, scopeOf, appliesTo, tagsOf, isLoop, inHouse });
