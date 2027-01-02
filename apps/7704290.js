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
       with Genie        one that references @GenieSkillSet, open to everyone and written by whoever runs Mench, comes with Genie: it holds in every space with
                         listings Genie is on for, from its first day. A skill the space wrote itself comes before it (apps/7704294.wants.js, nearness), and
                         whoever runs the space leaves one out by a no, which stands until they take it back. So does their no to a saved reply a connection
                         brought in: it stays where it was, and Genie answers by it no more
       their yes         such an intent stands on the list @ApprovedSkills for that space (or on @DeclinedSkills), said by whoever
                         runs it, with the version they read as its number: changed since, it is asked for again
       who runs it       changes every skill that is kept to the space, whoever wrote it (apps/3897375.js, adminOf), and it stands
                         by them from then on. A no of theirs takes any out of use, one in force too, until it is changed or given a yes
       a tree            a skill that leads to another skill (#hashtag on a line of its own) is shown above it

   Who reads the list: the member, for the spaces they belong to. Who adds a skill: anybody in the space. One of whoever runs it is in
   force at once, any other waits for them.

   Tags. A skill's tags are the entities it references that say what it is about: not the kind, the spaces, the properties, the
   entities it is limited to, or a field a connection writes a value in. A saved reply's folder is a tag too. The page narrows
   the skills by them.

   The app shows them with the loops, and those that are pending on a tab of their own (apps/7704290.page.js, drawn as Apps is: apps/6287.page.js).

   In play. A skill is in play in every app it references by itself, and over what an app shows stands how many there are, its loops among them (inPlay, apps/6287.js; page/inview.js). What the site itself decides by is
   said by rules (apps/7949897.rules.js), and a rule is a skill as well: an intent that references one of the kinds of rules under @RulesThatAreSkills. A kind stands there once for each app its rules work in, which
   the link names, and a kind whose link names none has rules that name their app themselves. A rule is in force by what its kind says of who writes them.

   The core engine works by skills as well (skills.js): what Mench tells an AI, and the rules it is built by, are skills of the
   space @MENCH, the platform itself. Every member reads them, after their own; an administrator changes them, as any
   intent. They name a space that runs no property, so Genie answers no guest by them, and they are not counted beside the app's
   name.

   Most skills say what can be done with an app: they reference the app and name no space. There may be a hundred thousand of those, so they are never read whole: apps/7704290.many.js counts them, and gives a part of
   them at a time. What is read here is the rest (`all`): the skills of the spaces, those Mench works by, what the connections brought in, and what waits for a yes. An app is a place like a space, whose skills are those
   whoever runs Mench wrote for it, and whatever else they said yes to (appPlaces).

   What an AI model writes that references @Skill is a suggestion (`bot`): for the space or the app it names, or, where it names none, for the spaces of whoever asked it. It waits for a yes like any other. One that says when to
   run, as a line of @Loops does, suggests a loop (`runs`). An answer's own words never start one (server.js, settings), so its line of @Loops is plain words, and the answer is made a skill by its line (`suggested`, which ai.js
   asks). It waits for whoever asked, and with their yes it is written as a loop of theirs, with the same words: it runs as they do, on their keys (decide).

   A loop is a skill too when it references @Skill. Genie answers guests by the skills of a space, and a loop is work the
   site runs on a schedule, never something to say to a guest: Genie leaves out every skill that references @Loops, and as
   well what says how people are paid, what names an agent, since that is told to the agent alone, and the rules an app decides by (forSpace, inHouse).
   Each is listed like any other, under its tags. */
'use strict';
const mench = require('../interactions');
const { may, within, inside, byThen, among, holds, refused, no } = require('../rights'), WRITES = 'MayWriteSkills';
const APPROVES = 'MayApproveSkills';      // the key action of whoever says yes to a skill beside those who run its space (rights.js)
const { made, forget } = require('../memory');
const together = require('../together'), oneByOne = require('../onebyone');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const spaces = require('../spaces'), limits = require('../limits');                    // who ran a space when a skill was written, and whom an intent is for
const cron = require('./3904406.cron');                        // when a loop runs

const N = Number;
const BORN = ['Skill', 'Skills', 'ProposedSkill'], SET = 'GenieSkillSet';      // the entities a skill references, by the handles they were born with: the app's own first, and last that of one somebody suggests who may not write one there (7704290.keep.js); and the one that says it comes with Genie
const RULES = 'RulesThatAreSkills';                            // the kinds of rules whose intents are skills as well, each with the apps they work in
const SAID = { yes: 'ApprovedSkills', no: 'DeclinedSkills' };      // the lists whoever runs a space puts a skill on that somebody else wrote for it
const { MENTION, NEXT, INCLUDES_ANY: ONLY, INCLUDE, LISTED_INTENT: LISTED, REMOVAL } = require('../ids'), { ANSWERS } = require('../readers');             // a reference to an entity; an intent leading to another; ;@ (Includes Any); an intent on a list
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
/** The line of an AI model's words that says when to run, read as a loop's is, though it is no reference there: { line: which it is, spec }, or null. loops: what the entity of the loops is called. Pure @param {string} text @param {string[]} loops */
function runsAt(text, loops) {
  const lines = String(text ?? '').replace(/\r/g, '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const m = /^[ \t]*[`*]*@[\u200b\u2060]?([A-Za-z0-9_]+)((?:[ \t]+\S+){4})[ \t]+(\S+)[ \t]*$/.exec(lines[i]); if (!m || !loops.some(h => h.toLowerCase() === m[1].toLowerCase())) continue;
    const last = m[3].replace(/`/g, ''), spec = cron.parse(m[2] + ' ' + (/^\*+$/.test(last) ? '*' : last.replace(/\*+$/, ''))); if (spec) return { line: i, spec };      // (what sets the line in bold or as code is no part of when it runs)
  }
  return null;
}
/** Whether a line of an AI model's words says no more than the name of the skills, which is what makes them one: it is no reference there. Pure @param {string} line @param {{ own?: { handle: string } | null }} K */
const isKind = (line, K) => { const m = /^[ \t]*[`*]*@\u200b?([A-Za-z0-9_]+)[`*]*[ \t\r]*$/.exec(line); return !!m && [...BORN, (K.own || {}).handle].some(h => String(h).toLowerCase() === m[1].toLowerCase()); };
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
     s        { creator, version, by: who wrote that version, places: [the spaces it names, or the apps where it names no space], limits: [the entities it is limited to with ;@], answers: [{ id, space, yes, version, by }]: what was said of it for a space,
                the newest last; bot: an AI model wrote it, for `asker`; idea: it is only proposed (@ProposedSkill) }
     set      it comes with Genie (all, below)
     p        { id, runners: Set (who runs it), wrote: (who, version) → did they run it, or could they say yes to its skills, when they wrote that (spaces.js, ran; rights.js),
                conns: Set (its connections, with the earlier ones each took up) }
   '' when it is in force, or the reason it is not: 'other' (it is another space's, or kept to someone else),
   'writer' (it is not written by whoever runs the space, and they have not said yes to it as it stands. One that names the space stays its own after its writer has left), 'declined' (they said no to it as it stands) */
function inForce(s, p) {
  const limits = (s.limits || []).map(N), creator = N(s.creator), named = (s.places || s.spaces || []).map(N), ran = (who, at) => (p.wrote ? p.wrote(who, at) : p.runners.has(who));
  const word = (s.answers || []).filter(a => N(a.space) === N(p.id) && ran(N(a.by), a.id)), said = word.filter(a => N(a.version) === N(s.version)).pop(), out = word.length && !word[word.length - 1].yes ? 'declined' : '';      // out: their no to what nobody wrote for them, which stands whatever becomes of its words
  if (s.set) return p.conns.size ? out : 'other';                                         // what comes with Genie, in a space whose connections bring listings
  if (s.bot) return (named.length ? !named.includes(N(p.id)) : !p.runners.has(N(s.asker))) ? 'other' : !said ? 'writer' : said.yes ? '' : 'declined';      // an AI model suggests, and whoever its answer was kept to is no rule
  if (p.conns.has(creator)) return limits.some(id => p.conns.has(id)) ? out : 'other';      // what one of its connections brought in, kept to that connection
  if (named.length) { if (!named.includes(N(p.id))) return 'other'; if (said && !said.yes) return 'declined'; }
  else if (limits.some(id => id !== creator)) return 'other';                             // kept to someone else: not this space's
  return (!s.idea && (named.length ? ran(creator, s.version) || (!!s.by && ran(N(s.by), s.version)) : p.runners.has(creator))) || (said && said.yes) ? '' : said ? 'declined' : 'writer';      // (what is only proposed, `idea`, waits whoever wrote it: the site itself proposes what an AI model is to be told, and its owner reads that first)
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
// is it for the company's own work: one that says so (it references @NotForGuests), a loop, how its people are paid (it references @Payroll, apps/7687070.skill.js), how an agent works (it names one on a line of its own, apps/7694826.md), what comes with a superpower (told whoever holds that: apps/10957.skills.js), or a rule an app decides by, such as when each channel pays (ruleKinds)? What a guest is told never comes from one
const inHouse = (s, K) => isLoop(s, K) || [K && K.shut, K && K.payroll].some(id => !!id && (s.names || []).includes(N(id))) || (s.agents || []).length > 0 || (s.powers || []).length > 0 || !!s.rule;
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
// (`tell`: somebody's phone is told. `decided`: what the engine itself works by changed. `models`: which of these entities are AI models. `askable`: which of them are asked by an intent that names them, their handles. `agents`: which of them are agents, a Set, and `powers`: which are superpowers. `bareOf`: the words of an answer of one, without what the site says of it, such as who asked and what it took. `over`: which app each that is a tab of another is a tab of)
module.exports = ({ q, pool, pub, pms, spacesApp, portfolio, born, mayOpen, LIMITS = [], byWhom, wants = async () => [], facts = async () => new Set(), tell = () => {}, decided = async () => {}, page = async () => '', models = async () => [], askable = async () => [], agents = async () => new Set(), powers = async () => new Set(), bareOf = async body => body, over = async () => new Map(), worksOn = async () => null, gone = async () => new Map(), past = async () => new Map(), many = null, log = () => {}, now = () => Date.now() }) => {
  const Say = pub.Say;
  many = many || require('./7704290.many')({ q, pub, kinds: async () => (await kinds()).ids, spaces: async () => { const K = await kinds(); return [...(await spaces.now()).byId.keys(), ...[K.set, K.idea].filter(Boolean)]; }, makers: async () => (await byWhom()).map(N), over, worksOn, LIMITS, now, log });      // the skills of the apps
  // the entities a skill references: { ids: [@Skill, @Skills], own: { id, handle, name, cover } (the app's: what a new skill references) }
  const listsOf = async () => { const at = await born.idsOf(q, Object.values(SAID)); return { yes: N(at[SAID.yes.toLowerCase()]) || 0, no: N(at[SAID.no.toLowerCase()]) || 0 }; };
  const kinds = () => made('the entities a skill references', async () => {
    const at = await born.idsOf(q, [...BORN, SET, 'Loops', 'Payroll', 'NotForGuests']), ids = BORN.map(h => N(at[h.toLowerCase()]) || 0).filter(Boolean);
    const [own] = at.skill ? await mench.entities(q, { id: at.skill }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, coalesce(bio, '') AS about`) : [];
    const [loops] = at.loops ? await mench.entities(q, { id: at.loops }, 'handle') : [];
    return { ids, set: N(at[SET.toLowerCase()]) || 0, loops: N(at.loops) || 0, loopsAs: loops ? loops.handle : 'Loops', payroll: N(at.payroll) || 0, shut: N(at.notforguests) || 0, idea: N(at.proposedskill) || 0, own: own ? { id: N(own.id), handle: own.handle, name: own.name, cover: own.cover, about: own.about } : null };
  });
  /** The kinds of rules that are skills too: Map(the entity its rules reference → the apps they work in, none where each names its own) */
  const ruleKinds = () => made('the kinds of rules that are skills', async () => { const list = N((await born.idsOf(q, [RULES]))[RULES.toLowerCase()]) || 0; return oneByOne.names(list ? await mench.links(q, { entity_in: list, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'entity_out, value', 'id') : []); });
  // The spaces a member belongs to whose connections bring in a property Genie is on for, each with who runs it and its connections:
  // [{ id, handle, name, cover, runs (this member does), opens (they are in it), runners: Set, conns: Set, list: [its connections] }]. What is not whole, while the listings are read, is not kept
  const spacesOf = (me, patience = 0) => made('the spaces Genie is on for, of ' + me.id + (patience ? ', as far as they are known' : ''), async () => {
    const soon = work => (patience ? Promise.race([work, new Promise(r => setTimeout(() => r(null), patience))]) : work);      // patience: how long somebody waits for the listings, who asks for something else besides
    const out = [], read = (await spacesApp.mine(me)).filter(p => p.connections.length)
      .map(p => ({ p, conns: [...new Set(p.connections.flatMap(c => [c.id, ...(c.kin || [])]).map(N))] }));
    // the properties of each that Genie is on for, asked side by side: null while the listings are read (it is offered meanwhile)
    const held = await Promise.all(read.map(x => soon(portfolio.genieChoices(me, x.conns).catch(() => null)))), ran = await spaces.ranEach(read.map(x => x.p.id)), then = await Promise.all(read.map(x => byThen(APPROVES, x.p.id)));
    read.forEach(({ p, conns }, i) => {
      const has = held[i];
      if (has && !(has.rows || []).length) return;                               // a space whose connections bring no property Genie is on for (MENCH's: AWS, PayPal)
      // who runs it, by a space above it too, and the site's administrators (spaces.js)
      const people = new Set(p.members.map(m => N(m.id))), runners = new Set(p.runners);
      out.push({ id: p.id, handle: p.handle, name: p.name, cover: p.cover, runs: !!p.runs, opens: !!p.opens, runners, wrote: (who, at) => (ran.has(N(p.id)) && ran.get(N(p.id))(who, at)) || then[i](who, at), people, conns: new Set(conns), known: !!has, listings: has ? has.rows || [] : null,
        list: p.connections.map(c => ({ id: N(c.id), kin: (c.kin || []).map(N), handle: c.handle, name: c.name, app: c.app || '' })) });
    });
    out.sort((a, b) => (b.known ? 1 : 0) - (a.known ? 1 : 0));      // the ones known to hold such a property first: the page opens on the first
    return out;
  }, { of: out => [me.id, ...out.flatMap(p => [p.id, ...p.conns])], lasts: out => (out.some(p => !p.known) ? 0 : 300000) });
  // whose rules and skills the site works by (byWhom): whoever may change any intent, and whoever was given the key action @MayChangeRules (rights.js)
  const governs = me => may(me, 'MayChangeIntents') || may(me, 'MayChangeRules');
  /** Is this intent a rule or a skill the site works by: open to everybody, of somebody whose rules and skills it works by, and about Mench itself, about an app or a superpower, or of a kind an app decides by? Whoever was given those changes it as its writer does (server.js)
      @param {any} run @param {{ id: any, creator: any }} p */
  async function ofTheSite(run, p) {
    if (!(await byWhom()).map(N).includes(N(p.creator))) return false; const [K, decide, apps, at] = await Promise.all([kinds(), ruleKinds(), many.apps(), born.idsOf(q, ['MENCH', RULES])]), about = new Set([N(at.mench), ...apps.map(a => N(a.id))]), rule = N(at[RULES.toLowerCase()]);
    const refs = (await mench.links(run, { intent_in: p.id, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: "coalesce(l.value, '') = ''" }, 'DISTINCT l.entity_in AS id')).map(r => N(r.id)); for (const id of await powers(refs)) about.add(N(id));
    return !refs.includes(K.loops) && (refs.some(id => decide.has(id)) || (refs.some(id => K.ids.includes(id) || id === rule) && refs.some(id => about.has(id)))) && !(await limits.whom(run, [N(p.id)])).kept.has(N(p.id));
  }
  // the platform's own space, whose skills are what the core engine works by: for everyone to read, run by whoever may change any intent, and by whoever was given these (governs). What
  // the site wrote in its own name is among them, as the engine reads it (skills.js)
  async function coreSpace(me) {
    const id = N((await born.idsOf(q, ['MENCH'])).mench) || 0, [u] = id ? await mench.entities(q, { id }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : [];
    return u ? [{ id, handle: u.handle, name: u.name, cover: u.cover, runs: governs(me), runners: new Set([...(await byWhom()).map(N), id]), people: new Set(), conns: new Set(), known: true, listings: [], list: [], core: true }] : [];
  }
  // a member, as the place their own are for: a loop an AI model suggested to them; and where they run no space, the skills they wrote or were suggested
  const self = me => ({ id: me.id, handle: me.handle || '', name: me.name || me.handle || '', runs: true, self: true, runners: new Set([me.id]), people: new Set(), conns: new Set(), known: true, listings: [], list: [] });
  // These apps, each as the place its skills are for: whoever runs Mench says yes to what somebody else writes for one
  async function appPlaces(me, ids) {
    const runs = governs(me), by = (await byWhom()).map(N);
    return (ids.length ? await mench.entities(q, { id: ids }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, entity_creator AS creator`) : []).map(u => ({ id: N(u.id), handle: u.handle, name: u.name, cover: u.cover, runs, runners: new Set([...by, N(u.creator)]), people: new Set(), conns: new Set(), known: true, listings: [], list: [], app: true }));
  }
  // Every space whose skills a member reads: their own, then the platform's. Where the platform's own is one of theirs, what the site wrote in its own name is in force there all the same
  async function placesOf(me, patience = 0) {
    const theirs = await spacesOf(me, patience), [core] = await coreSpace(me), at = core && theirs.find(p => p.id === core.id); if (!core) return theirs;
    return !at ? [...theirs, core] : theirs.map(p => (p !== at ? p : { ...p, runs: p.runs || core.runs, runners: new Set([...p.runners, ...core.runners]), wrote: (who, when) => core.runners.has(who) || p.wrote(who, when) }));
  }

  /** A project as `inForce` and `decides` ask of it, whether or not its connections bring in a home: the people who clean keep what they learn in one of their own (7704290.keep.js) @param {any} me @param {any} id */
  const placeAt = async (me, id) => (await placesAt(me, [id]))[0];
  // the same of several, asked at once: those of these that are projects
  async function placesAt(me, ids) {
    const p = await spaces.now(), how = spaces.stand(p, N(me.id)), its = [...new Set(ids.map(N))].map(id => p.byId.get(id)).filter(Boolean), [ran, then] = await Promise.all([spaces.ranEach(its.map(t => t.id)), Promise.all(its.map(t => byThen(APPROVES, t.id)))]);
    return its.map((t, i) => ({ id: t.id, handle: t.handle, name: t.name, cover: t.cover || '', runs: how.runs.has(t.id), opens: how.opens.has(t.id), runners: new Set(spaces.runners(p, t.id)), wrote: (who, at) => ran.get(t.id)(who, at) || then[i](who, at), people: new Set([...t.people.keys(), ...spaces.over(p, t.id).keys()]), conns: new Set(), known: true, listings: [], list: [], bare: true }));
  }
  // ...and of the projects these skills name, those of this member that are none of the ones at hand
  async function besides(me, at, every) { const p = await spaces.now(), { opens } = spaces.stand(p, N(me.id)); return placesAt(me, every.flatMap(s => s.spaces).filter(id => opens.has(id) && !at.some(x => x.id === id))); }
  // does this member say yes or no to the skills of this place: whoever runs it, and whoever was given that and is in it
  const decides = (me, p) => (p.core || p.app || p.self ? !!p.runs : within(me, APPROVES, p));

  /* Every intent that is a skill, but for those of the apps, as Mench holds it, with what it references: [{ id, hashtag, body, creator, time,
     names: [every entity it references], limits: [the entities it is limited to with ;@], limited (it carries a limit),
     listings: [the listings it references plainly], agents: [the agents it is for], powers: [the superpowers it comes with], spaces, apps: [the spaces and the apps it references], places: [those it is for: its spaces, or the apps where it names none. What an AI model suggests is for whoever asked, whatever app it is about],
     bot, asker }], newest first. Nothing is opened here: who may read which is the caller's to say. `these`: of these intents alone, whatever makes them skills, the rules among them (`rule`) */
  async function all(these = null) {
    const K = await kinds();
    if (!K.ids.length) return [];
    const own = these || (await many.look()).own, rules = await ruleKinds(); if (!(own.size ?? own.length)) return [];
    const rows = await mench.intents(q, these ? { id: these, body: mench.SOME } : { id: [...own], body: mench.SOME, if: `EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = p.id AND k.entity_in = ANY(:ids::bigint[]) AND k.entity_type = :mention AND k.entity_out IS NULL AND k.intent_out IS NULL AND coalesce(k.value, '') = '')`, given: { ids: K.ids, mention: MENTION } }, 'p.id, p.version, p.hashtag, p.body, p.entity_creator AS creator, (SELECT c.time FROM mench.interactions c WHERE c.id = p.id) AS time, (SELECT v.entity_creator FROM mench.interactions v WHERE v.id = p.version) AS by', 'p.id DESC', MOST.intents);
    if (!rows.length) return [];
    const by = new Map(rows.map(r => [N(r.id), { id: N(r.id), version: N(r.version), hashtag: r.hashtag, body: String(r.body || ''), creator: N(r.creator), by: N(r.by), time: r.time, names: [], mentions: [], limits: [], readers: [], limited: false, plain: [], listings: [], answers: [] }]));
    const { yes, no } = await listsOf(); if (yes) for (const l of await mench.links(q, { entity_type: LISTED, entity_out: [yes, no].filter(Boolean), intent_in: [...by.keys()] }, 'l.id, l.intent_in, l.entity_in, l.entity_out, l.num, l.entity_creator AS creator', 'l.id')) by.get(N(l.intent_in)).answers.push({ id: N(l.id), space: N(l.entity_in), yes: N(l.entity_out) === yes, version: N(l.num), by: N(l.creator) });
    for (const l of await mench.links(q, { intent_in: [...by.keys()], entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_type AS type, l.entity_in, l.value', 'l.id')) {
      const s = by.get(N(l.intent_in)), u = N(l.entity_in), t = N(l.type);
      if (s && rules.has(u) && t === MENTION && !(l.value || '')) s.rule = true;
      if (s && u === (K.own || {}).id) s.said = true;      // (it says so by the app's own entity: the older one is a field of a profile as well)
      if (s && u === K.idea) s.idea = true;      // (somebody suggests it, who may not write one there)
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
    const isListing = new Set(plain.length && E ? (await mench.links(q, { entity_in: N(E.kind.get('Listings')) || 0, entity_out: plain, entity_type: INCLUDE, alone: true }, 'entity_out AS id')).map(r => N(r.id)) : []);
    // what an AI model wrote is a suggestion, for whoever asked it: the writer of what it answered. One that only speaks of the skills in a sentence of its answer suggests none: it names them on a line of its own
    const bots = new Set((await models([...new Set([...by.values()].map(s => s.creator))])).map(m => N(m.id))), theirs = bots.size ? [...by.values()].filter(s => bots.has(s.creator)).map(s => s.id) : [], isApp = new Set((await many.apps()).map(a => a.id)), isAgent = plain.length ? await agents(plain) : new Set(), isPower = plain.length ? await powers(plain) : new Set();
    const askers = new Map((theirs.length ? await mench.links(q, { with: { p: 'intent_out' }, intent_in: theirs, entity_type: ANSWERS, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, p.entity_creator AS creator', 'l.id') : []).map(r => [N(r.intent_in), N(r.creator)]));
    const ours = K.set ? new Set((await byWhom()).map(N)) : new Set();
    for (const s of by.values()) { s.set = (!!K.set && !s.limited && !s.idea && ours.has(s.creator) && s.plain.includes(K.set)) || undefined; s.agents = s.plain.filter(id => isAgent.has(id)); s.powers = s.plain.filter(id => isPower.has(id)); s.listings = s.plain.filter(id => isListing.has(id)); s.spaces = s.names.filter(id => isSpace.has(id)); s.apps = s.plain.filter(id => isApp.has(id)); s.places = s.spaces.length || bots.has(s.creator) ? s.spaces : s.apps; if (bots.has(s.creator)) { const body = await bareOf(s.body), alone = [...body.matchAll(/^[ \t]*@(\d+)[ \t]*$/gm)].map(m => N(m[1])); Object.assign(s, { bot: true, asker: askers.get(s.id) || 0, body, mentions: s.mentions.filter(id => new RegExp('@' + id + '(?!\\d)').test(body)), refs: s.plain.filter(id => alone.includes(id)), runs: runsAt(body, [K.loopsAs, 'Loops']) }); if (!K.ids.some(id => alone.includes(id))) s.part = true; } s.part = s.part || (!!part && s.names.includes(part)); delete s.plain; }
    return [...by.values()].filter(s => !s.part);
  }
  // the words of intents as they read, each name put back: Map(id → text). What an AI model suggests, without the lines that say that it is one and when it runs, which is said beside them
  async function wordsOf(rows) {
    const names = await pub.lookup(q, rows.map(r => r.body), []), K = rows.some(r => r.bot) ? await kinds() : { own: null };
    return new Map(rows.map(r => [r.id, pub.named(r.bot ? r.body.split('\n').filter((l, i) => !(r.runs && i === r.runs.line) && !isKind(l, K)).join('\n') : r.body, names)]));
  }
  /* The skills in force for one space, each read: [{ id, hashtag, name, when, how, creator, time, scope, listings }].
     `listings`: the properties of the space Genie is on for, as portfolio.genieChoices gives them ({ id, pid, h, t }).
     This is what Genie AI answers by (apps/7704294.js): no reader is asked about, since the space's own rule says what
     counts. */
  async function forSpace(p, listings, every = null) {
    const K = await kinds();
    // one that gives way to another (apps/3904406.tied.js, gone) is answered by the words of that one: once, where that is a skill in force here as well. One whose day is over is answered by no more (apps/7723776.until.js, past)
    const less = await gone(), over = await past(), held = (every || await all()).filter(s => !inForce(s, p) && !inHouse(s, K) && !over.has(s.id)), rows = held.filter(s => !held.some(o => o.id === less.get(s.id))), words = await wordsOf(rows), others = [...new Set(rows.map(s => less.get(s.id)).filter(Boolean))];
    if (others.length) { const its = await wordsOf((await mench.intents(q, { id: others, body: mench.SOME }, 'p.id, p.body', 'p.id DESC')).map(r => ({ id: N(r.id), body: String(r.body) }))); for (const s of rows) if (its.has(less.get(s.id))) words.set(s.id, its.get(less.get(s.id))); }
    return rows.map(s => ({ ...s, ...parse(words.get(s.id)), scope: scopeOf(s.listings, listings) }));
  }

  // what whoever runs a space left out of what comes with Genie and of what its connections brought in, by name: [{ hashtag, version, name }]
  async function leftOut(p) {
    const rows = (await all()).filter(s => (s.set || p.conns.has(s.creator)) && inForce(s, p) === 'declined'), words = await wordsOf(rows);
    return rows.map(s => ({ hashtag: s.hashtag, version: s.version, name: parse(words.get(s.id)).name })).sort((a, b) => a.name.localeCompare(b.name));
  }

  /* The skills among what GET /api/skills gives (known, apps/6287.js): every skill this member reads, but for those of the apps, each once, newest first: what stands in their spaces, and what Mench itself
     works by. Each says the spaces it stands in (`in`), the skill that leads to it (`under`) and its place there,
     and, where it is in force in none of them, for which it waits (`waits`). With them the spaces, the listings
     Genie is on for in each, and the tags, most used first */
  async function list(me, patience = 0, these = null) {      // (these: of these intents alone)
    if (!me) return { signin: true };
    const K = await kinds();
    if (!K.own) return { ok: true, ready: false, spaces: [], listings: [], skills: [], tags: [] };
    const first = await placesOf(me, patience), every = first.length ? await all(these) : [], spaces = [...first, ...await besides(me, first, every)], homes = new Map(), ours = new Set((await byWhom()).map(N)), mine$ = s => s.creator === me.id || (!!s.bot && s.asker === me.id);
    const forApps = every.filter(s => s.places === s.apps && s.apps.length), apps = await appPlaces(me, [...new Set(forApps.flatMap(s => s.apps))]);
    // What stands in a space: what is in force there, and what is pending: whatever its own people wrote, an AI model or the site itself, that whoever runs it has not said yes to. What somebody offers the platform itself, or an app, is told whoever runs that, and them
    // What the site itself wrote for no space and no app says what can be done with Mench itself: it is in place there, and waits for nobody. A rule of a kind the site goes by holds for everybody, whichever of those who may change any
    // intent wrote it
    const [site] = await coreSpace(me), its = s => !!site && !s.bot && !s.set && !s.limited && (s.rule ? !s.spaces.length && ours.has(s.creator) : !s.places.length && s.creator === site.id); for (const s of every) if (its(s) && (!s.idea || site.runs)) homes.set(s, [{ p: site, why: s.idea ? inForce(s, site) : '' }]);      // (what it only proposes is there for whoever may say yes to it)
    const says = p => decides(me, p), took = (s, p) => s.answers.filter(a => a.space === N(p.id) && (p.wrote ? p.wrote(a.by, a.id) : p.runners.has(a.by))).some((a, i, all) => i === all.length - 1 && a.yes), offered = (s, p) => mine$(s) || (p.core || p.app ? p.runs : p.people.has(s.creator) || ours.has(s.creator) || (!!s.bot && says(p)) || (says(p) && took(s, p)));      // (took: they took it on once, and it was changed since)
    for (const p of [...spaces, ...apps]) for (const s of p.app ? forApps : every) {
      if (s.runs || its(s) || (p.core && !s.spaces.includes(p.id))) continue;
      const why = p.app && s.limited && !s.bot ? (s.apps.includes(p.id) ? '' : 'other') : inForce(s, p);      // (one for an app that is kept to some is theirs: it asks nobody)
      if (!why || (why === 'writer' && offered(s, p)) || (why === 'declined' && (says(p) || mine$(s)))) homes.set(s, [...(homes.get(s) || []), { p, why }]);
    }
    // a loop an AI model suggested waits for whoever asked it, and once they said yes it is a loop of theirs, which is listed as that. So do the skills it suggests to whoever runs no space
    const alone = !spaces.some(p => p.runs && !p.core), theirs = s => (s.bot ? s.asker === me.id && (!!s.runs || (alone && !s.places.length)) : alone && s.creator === me.id && !s.places.length);
    for (const s of every) if (theirs(s) && !homes.has(s)) { const p = self(me), why = inForce(s.bot ? { ...s, places: [me.id] } : s, p); if (why ? s.bot : !s.runs) homes.set(s, [{ p, why }]); }
    // what other members wrote for everybody, for no space and no app: there to be found, each with whose it is, and in force for nobody but its writer
    const shared = every.filter(s => s.said && !homes.has(s) && !s.bot && !s.limited && !s.runs && !s.places.length && s.creator !== me.id && !ours.has(s.creator)); for (const s of shared) { const p = self(me), on = took(s, p); homes.set(s, [on ? { p, why: inForce(s, p) } : { p: self({ id: s.creator }), why: '' }]); }      // (or for whoever took it on, apps/7704290.taken.js)
    // What this member may read of it: their own, what is open to everyone, what names them or a group they are placed under, and what one of
    // the space's connections brought in (they read that connection: it is their space's)
    const cand = [...homes.keys()], opened = cand.length ? await mayOpen(cand.filter(s => s.limited && s.creator !== me.id), me) : new Set();
    const mine = cand.filter(s => s.creator === me.id || !s.limited || opened.has(String(s.id)) || homes.get(s).some(({ p }) => s.limits.some(id => p.conns.has(id)) && p.conns.has(s.creator))).sort((a, b) => b.id - a.id);
    const words = await wordsOf(mine), ids = mine.map(s => s.id), conns = new Map(spaces.flatMap(p => p.list.flatMap(c => [[c.id, c.name], ...c.kin.map(k => [k, c.name])])));
    // who wrote each, and the skill it stands under: one another skill leads to
    const who = new Map((mine.length ? await mench.entities(q, { id: [...new Set(mine.map(s => s.creator))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []).map(u => [N(u.id), u]));
    const up = new Map();
    if (ids.length > 1) for (const [i, l] of (await mench.links(q, { entity_type: NEXT, intent_in: ids, intent_out: ids, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, l.intent_out', 'l.num NULLS LAST, l.id')).entries()) if (!up.has(N(l.intent_out)) && N(l.intent_in) !== N(l.intent_out)) up.set(N(l.intent_out), { id: N(l.intent_in), place: i });
    // what a connection keeps of a saved reply besides its words: its folder and its language
    const E = await pms.engine.ids().catch(() => null), fField = E ? N(E.field.get('ReplyFolder')) || 0 : 0, lField = E ? N(E.field.get('Language')) || 0 : 0, kept = new Map();
    const brought = mine.filter(s => conns.has(s.creator)).map(s => s.id);
    if (brought.length && (fField || lField)) for (const l of await mench.links(q, { intent_in: brought, entity_in: [fField, lField].filter(Boolean), entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME }, 'intent_in, entity_in, value', 'id')) {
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
    const led = (s, hs) => (s.bot || isLoop(s, K) ? [] : hs.filter(h => h.p.runs && !h.p.core && !h.p.self && !h.p.app && s.places.includes(h.p.id)));      // (the spaces it is kept to that this member runs: they change it, whoever wrote it)
    const skills = mine.map(s => {
      const x = parse(words.get(s.id)), hs = homes.get(s), scope = scopeOf(s.listings, hs.some(h => h.p.bare) ? listings : listed(hs)), u = who.get(s.creator), k = kept.get(s.id), another = hs.every(h => h.p.self && h.p.id !== me.id);      // (what another member wrote for everybody)
      return { tag: s.hashtag, name: x.name, when: x.when.slice(0, MOST.when * 2), how: x.how.slice(0, MOST.how * 2), time: s.time, mine: s.creator === me.id || undefined, shared: another || undefined, took: (!another && s.creator !== me.id && hs.filter(h => !h.why && took(s, h.p)).map(h => h.p.handle)) || undefined, bot: s.bot, set: s.set, in: another ? [] : hs.map(h => h.p.handle), core: hs.every(h => h.p.core) || undefined,
        by: conns.has(s.creator) ? { connection: conns.get(s.creator), folder: k && k.folder || undefined, language: k && k.language || undefined } : { handle: u ? u.handle : '', name: u ? u.name : '' },
        shut: s.names.includes(K.shut) || undefined, every: scope.every || undefined, listings: scope.every ? undefined : scope.ids.map(id => byId.get(id).h), off: scope.off || undefined, limited: s.limited || undefined,
        // pending: for which spaces it waits, whether this member says yes or no there, and the version that is read
        ...(another ? { version: s.version } : {}), ...(hs.every(h => h.why) ? { waits: hs.map(h => ({ space: h.p.handle, name: h.p.name, yours: says(h.p) || undefined, no: h.why === 'declined' || undefined, self: h.p.self })), version: s.version } : {}),
        // ends: where it is in place, and this member takes it out of use
        led: led(s, hs).length > 0 || undefined, ...(led(s, hs).some(h => !h.why) ? { ends: led(s, hs).find(h => !h.why).p.handle, version: s.version } : {}), under: up.has(s.id) ? tagOf.get(up.get(s.id).id) : undefined, place: up.has(s.id) ? up.get(s.id).place : undefined, tags: keysOf(s), loop: isLoop(s, K) || undefined, runs: s.runs ? { cron: s.runs.spec.text, says: cron.say(s.runs.spec), often: cron.often(s.runs.spec) } : undefined };
    });
    return { ok: true, ready: true, kind: { handle: K.own.handle, name: K.own.name, about: K.own.about }, loading: spaces.some(p => p.listings === null) || undefined,
      spaces: spaces.map(x => ({ handle: x.handle, name: x.name, cover: x.cover, runs: says(x), ...(x.core ? { core: true } : {}), ...(x.bare ? { bare: true } : {}) })),
      listings: listings.map(l => ({ h: l.h, t: l.t, parent: l.parent || undefined, multi: l.multi || undefined, address: l.address || undefined, in: spaces.filter(p => (p.listings || []).some(y => N(y.id) === N(l.id))).map(p => p.handle) })), skills, tags };
  }

  // who says yes or no to the skills of a place
  const approvers = async p => [...new Set([...p.runners, ...await among(APPROVES, p.people, p.id)])].map(N);
  // POST /api/skills { space, name, when, how, listings: [handles], want }: one skill, written as the member, kept to the space. `want`: what guests want that it answers
  async function add(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    if (me.viaKey || me.viaLoop) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteAddsASkill', "Only a person signed in on the {site} adds {a skill}"));
    const K = await kinds();
    if (!K.own) throw new Say(Sx('SaySkillsAreNotReadyOnThisSiteYet', "{Skills} are not ready on this {site} yet"));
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
    log('[skills] member ' + me.id + ' added a skill for space ' + p.id + (listings.length ? ', for ' + listings.length + ' properties' : '') + ': #' + done.hashtag + (decides(me, p) ? '' : ', which waits for whoever runs it'));
    // Genie answers guests by it, so one of somebody who does not run the space waits for whoever does, who is told
    if (!decides(me, p)) { const to = await page(); for (const id of await approvers(p)) tell(id, { title: Sx('SayANewSkillWaitsForYourYes', "A new {skill} waits for your yes"), body: name + ' · ' + p.name, to, tag: 'skill' + done.id }); }
    return { ok: true, hashtag: done.hashtag, waits: decides(me, p) ? undefined : p.name };
  }

  // POST /api/skills/decide { skill, space, version, yes }: what whoever runs a space says of a skill somebody else wrote for it. It holds for the words they read (`version`): one that is changed after is asked for again.
  // With a no they also leave out what comes with Genie, and what a connection brought in
  async function decide(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    if (me.viaKey || me.viaLoop) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteApprovesASkill', "Only a person signed in on the {site} approves {a skill}"));
    const at = await listsOf(); if (!at.yes || !at.no) throw new Say(Sx('SaySkillsAreNotReadyOnThisSiteYet', "{Skills} are not ready on this {site} yet"));
    const bare = (v, sign) => String(v || '').replace(new RegExp('^' + sign), '').toLowerCase(), want = bare(body.space, '@'), tag = bare(body.skill, '#'), s = (await all()).find(x => x.hashtag.toLowerCase() === tag); if (s && s.runs) return decideLoop(site, me, s, body, at);
    const app = (await many.apps()).find(a => a.handle.toLowerCase() === want), own = !!s && want === String(me.handle || '').toLowerCase() && (s.bot ? s.asker === me.id && !s.places.length : !s.limited), p = own ? self(me) : [...await placesOf(me), ...(s ? await besides(me, [], [s]) : [])].find(x => x.handle.toLowerCase() === want) || (app ? (await appPlaces(me, [app.id]))[0] : null);
    if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours")); if (!decides(me, p)) throw new Say(no(p.name));
    const why = s ? inForce(own ? { ...s, places: [me.id] } : s, p) : 'other', said = s ? s.answers.filter(a => a.space === N(p.id)) : [];
    if (why === 'other') throw new Say(Sx('SayThatIsNoSkillOf9kq6', "That is no {skill} of {}", p.name)); if (!why && body.yes && !said.some(a => a.yes && a.version === s.version)) throw new Say(Sx('SayItIsInPlaceAlreadyWhoeverWroteItRuns2ihw', "It is in place already: whoever wrote it runs {}", p.name));
    if (N(body.version) !== s.version) throw new Say(Sx('SayItWasChangedSinceYouReadItReadItOnceMore6xe0', "It was changed since you read it. Read it once more"));
    if (own && s.bot && body.yes && !(await holds(me, WRITES))) throw new Say(refused());      // (what an AI model wrote for them is a skill of theirs from then on)
    if (body.yes && s.idea && p.runs) await adopted(site, me, s); else await answered(site, me, at, p.id, s, body.yes); log('[skills] member ' + me.id + ' said ' + (body.yes ? 'yes' : 'no') + ' to #' + s.hashtag + ' for space ' + p.id); if (p.core) await decided(s.id);
    if (s.creator !== me.id && !s.bot && !s.set && !p.conns.has(s.creator)) tell(s.creator, { title: body.yes ? Sx('SayYourSkillWasApproved', "Your {skill} was approved") : !why ? Sx('SayYourSkillWasTakenOutOfUse', "Your {skill} was taken out of use") : Sx('SayYourSkillWasDeclined', "Your {skill} was declined"), body: parse((await wordsOf([s])).get(s.id)).name + ' · ' + p.name, to: '/' + s.hashtag, tag: 'skill' + s.id });
    return { ok: true };
  }
  /* GET /api/skills/take?part=: for whom this reader may take it on, themselves and each project they run, and who of these did: { version, name, loop, whom: [{ handle, name, you, on, again: it was changed since they read it }] } */
  async function takes(me, part) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first")); const s = await shared(me, part), p = await spaces.now(), how = spaces.stand(p, me.id), runs = spaces.order(p).filter(id => inside(me, APPROVES, how, id) && !p.byId.get(id).archived), last = id => s.answers.filter(a => a.space === id).pop();
    const at = id => { const a = last(id); return { on: !!a && a.yes, again: (!!a && a.yes && a.version !== s.version) || undefined }; };
    return { ok: true, version: s.version, name: parse((await wordsOf([s])).get(s.id)).name, loop: isLoop(s, await kinds()) || undefined, whom: [{ handle: me.handle, name: me.name || me.handle, you: true, ...at(me.id) }, ...runs.map(id => ({ handle: p.byId.get(id).handle, name: p.byId.get(id).name, ...at(id) }))] };
  }
  // a skill, a rule or a loop this member may read, whoever wrote it, and that nobody has to say yes to first
  async function shared(me, part) {
    const [x] = await mench.intents(q, { named: String(part || '').replace(/^#/, '') }, 'id'), s = x ? (await all([N(x.id)]))[0] : null; if (!s || s.bot || (s.limited && s.creator !== me.id && !(await mayOpen([s], me)).has(String(s.id)))) throw new Say(Sx('SayThatIsNotThereToBeTakenOn', "That is not there to be taken on")); return s;
  }
  /* POST /api/skills/take { part, for, version, on }: a skill, a rule or a loop somebody shares, taken on by a member for themselves (`for` empty) or for a project they run, or let go of (apps/7704290.taken.js). Nothing is copied: it is their yes to it, with
     the version they read. A loop runs as whoever began it, so of one they begin a loop of their own, which leads to it: what its writer makes of it is what runs */
  async function take(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first")); if (me.viaKey || me.viaLoop) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteApprovesASkill', "Only a person signed in on the {site} approves {a skill}"));
    const at = await listsOf(), h = String(body.for || '').replace(/^@/, '').toLowerCase(), held = await spaces.now(), t = h && h !== String(me.handle || '').toLowerCase() ? spaces.find(held, h) : null, s = await shared(me, body.part), K = await kinds();
    if (!at.yes || !at.no) throw new Say(Sx('SaySkillsAreNotReadyOnThisSiteYet', "{Skills} are not ready on this {site} yet")); if (h && !t && h !== String(me.handle || '').toLowerCase()) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    if (t && !inside(me, APPROVES, spaces.stand(held, me.id), t.id)) throw new Say(no(t.name));
    if (isLoop(s, K)) {
      const text = (await wordsOf([s])).get(s.id), runs = runsAt(text, [K.loopsAs, 'Loops']), asks = [...await askable(s.names), ...(await mench.entities(q, { id: s.agents }, 'handle')).map(u => u.handle)]; if (!runs) throw new Say(Sx('SayThatIsNotThereToBeTakenOn', "That is not there to be taken on"));
      const done = await pub.publish(pool, q, { site, me: { id: me.id }, text: [parse(text).name, '', '#' + s.hashtag, '', '@' + K.loopsAs + ' ' + runs.spec.text, ...asks.map(a => '@' + a), ';@' + (t ? t.handle : me.handle)].join('\n') }); log('[skills] member ' + me.id + ' began #' + done.hashtag + ', which goes by the loop #' + s.hashtag); return { ok: true, loop: done.hashtag };
    }
    const place = t ? t.id : me.id; if (body.on && body.version && N(body.version) !== s.version) throw new Say(Sx('SayItWasChangedSinceYouReadItReadItOnceMore6xe0', "It was changed since you read it. Read it once more"));
    if (body.on) await answered(site, me, at, place, s, true); else await together(pool, async run => { for (const l of await mench.links(run, { entity_type: LISTED, entity_out: at.yes, entity_in: place, intent_in: s.id }, 'l.id')) await mench.write(run, site.id, me.id, REMOVAL, { replaces: N(l.id) }); });
    log('[skills] member ' + me.id + (body.on ? ' took on #' : ' let go of #') + s.hashtag + ' for ' + place); return { ok: true };
  }
  // One somebody suggested who may not write one there (@ProposedSkill): with the yes of whoever runs the project it is a skill like any other, and its versions say who made it that
  async function adopted(site, me, s) {
    const K = await kinds(), [idea] = await mench.entities(q, { id: K.idea }, 'handle'), names = await pub.lookup(q, [s.body], []);
    return pub.publish(pool, q, { site, me, edit: String(s.id), text: pub.named(s.body, names).split('\n').map(l => (l.trim() === '@' + idea.handle ? '@' + K.own.handle : l)).join('\n') });
  }
  // the yes or the no, on its list for that place, with the version they read. The last word stands alone
  const answered = (site, me, at, place, s, yes) => together(pool, async run => {
    const had = (await mench.links(run, { entity_type: LISTED, entity_out: [at.yes, at.no], entity_in: place, intent_in: s.id }, 'l.id', 'l.id')).map(r => N(r.id)); await mench.write(run, site.id, me.id, LISTED, { entity_in: place, entity_out: yes ? at.yes : at.no, intent_in: s.id, num: s.version, replaces: had.pop() || null });
    for (const id of had) await mench.write(run, site.id, me.id, REMOVAL, { replaces: id });
  });
  // What whoever asked says to a loop an AI model suggested. With a yes it is written as a loop of theirs: the words they read, when it runs, what it names, and whom it asks: the AI models it names, or else the one that wrote it
  async function decideLoop(site, me, s, body, at) {
    const p = self(me), why = s.asker === me.id ? inForce({ ...s, places: [me.id] }, p) : 'other', K = await kinds(); if (why === 'other' || !why) throw new Say(Sx('SayThatLoopWasNotFoundAmongYours', "That {loop} was not found among yours"));
    if (N(body.version) !== s.version) throw new Say(Sx('SayItWasChangedSinceYouReadItReadItOnceMore6xe0', "It was changed since you read it. Read it once more"));
    let done = null;
    if (body.yes) {
      const x = parse((await wordsOf([s])).get(s.id)), named = s.refs.filter(id => id !== s.asker && id !== s.creator && !K.ids.includes(id)), asks = await askable(named), of = new Map((await mench.entities(q, { id: [...named, s.creator] }, 'id, handle')).map(u => [N(u.id), u.handle]));
      const lines = [...new Set([...named.map(id => of.get(id)), ...(asks.length ? [] : [of.get(s.creator)])].filter(Boolean))].map(h => '@' + h);
      done = await pub.publish(pool, q, { site, me: { id: me.id }, text: [inert(x.name), ...(x.when ? [inert(x.when)] : []), '', inert(x.how), '@' + K.loopsAs + ' ' + s.runs.spec.text, ...lines, '@' + K.own.handle].join('\n').replace(/\n{3,}/g, '\n\n') });
    }
    await answered(site, me, at, me.id, s, body.yes);
    log('[skills] member ' + me.id + ' said ' + (body.yes ? 'yes' : 'no') + ' to the loop suggested in #' + s.hashtag + (done ? ', which is #' + done.hashtag : '')); return { ok: true, hashtag: done ? done.hashtag : undefined };
  }
  /** The line that makes an answer of an AI model a suggestion, of a skill where it names the skills on a line of its own, of a loop where it says when to run: the reference to the entity of the skills, which a model's own words never make (protocol,
      apps/3467924.js). '' for every other answer @param {string} text */
  async function suggested(text) { const K = await kinds(); return K.own && (String(text ?? '').split('\n').some(l => isKind(l, K)) || runsAt(text, [K.loopsAs, 'Loops'])) ? '@' + K.own.handle : ''; }

  /** Some of the skills of the apps, fifty at a time: { rows: [{ tag, name, when, how, apps: [the handles of its apps], effect: what using it comes to }], more, n, cut }. `of`: the apps they are to be of (ids), every one where it is null; `words`: what somebody typed
      @param {{ of?: number[] | null, words?: string, from?: number }} asked */
  async function some(asked) {
    const r = await many.part(asked), text = await wordsOf(r.rows), apps = await many.apps(), by = new Map(apps.map(a => [a.id, a.handle])), names = new Map(apps.map(a => [a.id, by.get(a.at) || a.handle]));
    return { n: r.n, cut: r.cut, more: r.more, rows: r.rows.map(p => { const x = parse(text.get(p.id)); return { tag: p.hashtag, name: x.name, when: x.when, how: x.how, apps: [...new Set(p.apps.map(id => names.get(id)).filter(Boolean))], effect: p.effect }; }) };
  }
  /** The skills about a home that hold for whoever looks after it, those no guest is told among them, the newest first: [{ tag, name, when, how, shut: no guest is told it }]. `ids`: every listing of that home @param {any} me @param {number[]} ids */
  async function ofHome(me, ids) {
    const K = await kinds(), one = "coalesce(l.value, '') = '' AND EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = l.intent_in AND k.entity_in = ANY(:kinds::bigint[]) AND k.entity_type = " + MENTION + ' AND k.entity_out IS NULL AND k.intent_out IS NULL)'; if (!me || !ids.length || !K.ids.length) return [];
    const named = (await mench.links(q, { entity_in: ids, entity_type: MENTION, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: one, given: { kinds: K.ids } }, 'DISTINCT l.intent_in AS id', 'id DESC', 300)).map(r => N(r.id)), rows = named.length ? (await all(named)).filter(s => s.spaces.length && !s.bot && !s.rule && !isLoop(s, K) && !s.agents.length && !s.powers.length) : []; if (!rows.length) return [];
    const [open, over, less, at] = await Promise.all([mayOpen(rows.filter(s => s.limited && s.creator !== N(me.id)), me), past(), gone(), Promise.all([...new Set(rows.flatMap(s => s.spaces))].map(async id => [id, await placeAt(me, id)])).then(x => new Map(x))]);
    const its = rows.filter(s => (!s.limited || s.creator === N(me.id) || open.has(String(s.id))) && !over.has(s.id) && !less.has(s.id) && s.spaces.some(id => !inForce(s, at.get(id)))), words = await wordsOf(its);
    return its.map(s => ({ tag: s.hashtag, ...parse(words.get(s.id)), shut: s.names.includes(K.shut) || undefined }));
  }
  /** How many skills each app has in place: { counts: Map(its number → how many), n: of all of them } */
  const counts = async () => { const { counts: of, n } = await many.look(); return { counts: of, n }; };
  /** The skills in play in these apps, as `list` gives them, for this member: what references one of them by itself and is a skill, and the rules of a kind that works in one, or that name one
      @param {any} me @param {number[]} apps */
  async function inPlay(me, apps) {
    const K = await kinds(), of = await ruleKinds(), theirs = [...of].filter(x => x[1].some(id => apps.includes(id))).map(x => x[0]); if (!me || !K.ids.length || !apps.length) return { spaces: [], skills: [] };
    const named = async at => (at.length ? await mench.links(q, { entity_in: at, entity_type: MENTION, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: "coalesce(l.value, '') = ''" }, 'DISTINCT l.intent_in AS id', '', 2000) : []).map(r => N(r.id)), [about, rules] = await Promise.all([named(apps), named(theirs)]);
    const skill = about.length ? (await mench.links(q, { intent_in: about, entity_in: [...K.ids, ...of.keys()], entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, if: "coalesce(l.value, '') = ''" }, 'DISTINCT l.intent_in AS id')).map(r => N(r.id)) : [], ids = [...new Set([...skill, ...rules])];
    return ids.length ? list(me, 60, ids) : { spaces: [], skills: [] };      // (it waits for no listing: which ones a skill names is not said here)
  }

  /** How many skills wait for this member's yes (At Work, apps/7887041.js). Every skill they read is read for it: it is handed out as it was while it is counted anew, and what they say of one themselves counts at once (`heard`) @param {any} me */
  const WAIT = 'how many skills wait for the yes of ', waiting = me => made(WAIT + me.id, async () => ((await list(me, 60)).skills || []).filter(s => (s.waits || []).some(w => w.yours && !w.no)).length, { of: [me.id], behind: true });
  const heard = work => async (site, me, body) => { try { return await work(site, me, body); } finally { if (me) forget(WAIT + me.id); } };

  return { list, waiting, add: heard(add), decide: heard(decide), take: heard(take), takes, suggested, kinds, all, forSpace, ofHome, leftOut, spacesOf, placeAt, decides, approvers, some, counts, inPlay, ofTheSite };
};
Object.assign(module.exports, { BORN, MOST, REF_LINE, LISTING_HANDLE, parse, runsAt, inert, compose, inForce, scopeOf, appliesTo, tagsOf, isLoop, inHouse });
