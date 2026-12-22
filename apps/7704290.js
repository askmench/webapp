// App 7704290 on mench.com: Skills (@Skill), as it was named on 16 December 2026.
/* Skills (Shervin, 16 December 2026, 1:44 am): "For Genie-activated properties, we want to create a new app called Skills.
   The idea here is that every skill is basically a post that's referencing a skill ... When we identify a certain post as
   a skill, essentially it means it's a foundational truth for the scope of that skill, depending on how it's been
   constrained. Regardless of that, that skill would be used in the core logic of Genie AI as the personal assistant ...
   we're going to constantly be adding skills to grow our skills database, which is basically this flat database. It could
   be hierarchical as well, but all the posts that reference the user skill are going to be a skill."

   Nothing here has a table of its own. A skill is a post, and what makes it one is the user it references:

       @Skill            the app's own user: a post that references it on a line of its own is a skill
       @Skills           (with an s) a field of the Burner Profile since long before. The saved replies a PMS connection
                         brought in were written referencing it (apps/3900164.pmsimport.js, 9 December), and are read as
                         skills as they were written; what an import writes from now on references @Skill

   What a skill says is its post's words: its first line the name, the lines up to the first empty line when it applies,
   the rest what to say or do. A line that only references (the kind, a property, the project) is the ledger's, not the
   skill's, and is left out of its words.

   How it is constrained is said by what it references, and by who wrote it:

       a project         it belongs to the projects it names (the app writes ;@project, which also keeps it to the
                         project's people). A saved reply belongs to the projects of the connection that brought it in.
                         One that names no project belongs to every project its writer runs
       a property        one that references listings applies to those alone, and to the units of a multi-unit it
                         names; one that references none applies to every property of its project Genie is on for
       its writer        Genie answers guests by its skills, so a skill is in force for a project only when whoever runs
                         that project wrote it (its maker, its administrators), or one of its connections did. Anyone
                         else's post that names the project is not a skill of it, whatever it says
       a tree            a skill that leads to another skill (#hashtag on a line of its own) is shown above it

   Who reads the list: the member, for the projects they belong to. Who adds a skill here: whoever runs the project.

   Tags (Shervin, 18 December 2026, 5:26 am: "When someone opens up the skills, let them group the skills by different tags,
   such as Loops or any other tags that they may have ... Not all the skills are Loops, and not necessarily all the Loops are
   skills, but most of them could be"). A skill's tags are the users it references that say what it is about: not the
   kind, the projects, the properties, the users it is limited to, or a field a connection writes a value in. A saved reply's
   folder is a tag too. The page groups and narrows the skills by them.

   The core engine works by skills as well (skills.js; Shervin, 22 December 2026, 11:06 am: "When I earlier told you to reference
   all these as 'System notes' I now realize I was referencing @skills which is system notes. Merge those ideas together"): what
   Mench tells an AI, and the rules it is built by, are skills of the team @MENCH, the platform itself. Everyone reads them here,
   last in the list of teams; an administrator changes them, as any note. They name a team that runs no property, so Genie
   answers no guest by them, and they are not counted beside the app's name.

   A loop is a skill too when it references @Skill. Genie answers guests by the skills of a project, and a loop is work the
   site runs on a schedule, never something to say to a guest: Genie leaves out every skill that references @Loops
   (forProject). It is listed here like any other, under its tags. */
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const M = require('./3900164.pmsmodel');                       // the one shape every PMS is brought into: what a listing's user is called

const N = Number;
const BORN = ['Skill', 'Skills'];                              // the users a skill references, by the handles they were born with: the app's own first
const MENTION = 31835, NEXT = 4228, ONLY = 27984;             // a reference to a user; a post leading to another; ;@ (Includes Any)
const MOST = { name: 120, when: 600, how: 6000, listings: 60, posts: 3000 };
const LISTING_HANDLE = /^S[0-9a-f]{14}$/;                      // the handle an import gives what it brings in

/* ---------- the rules: pure, no ledger ---------- */
// a line that only references: a user with what follows it as the link's value, or a post it leads to
const REF_LINE = /^[ \t]*[-+!?:;.,|=_~^*]?(@[A-Za-z0-9_.]+([ \t].*)?|#[A-Za-z0-9]+[ \t]*)$/;
const tidy = s => String(s ?? '').replace(/[​⁠]/g, '').replace(/[ \t]+$/gm, '');
// A skill, read from a post's words as they read with every name put back: { name, when, how }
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
// of theirs becomes a reference or a limit (Supply Orders and Expenses do the same); what reads it takes the space out
const inert = v => String(v ?? '').replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '').replace(/([@#])(?=[A-Za-z0-9_])/g, '$1​');
// The words of the post a skill is written as: its name, when it applies, an empty line, what to say or do, then what it
// references: the kind, each property it is for, and the project it is kept to.
function compose({ name, when, how, kind, listings = [], project }) {
  const one = s => inert(s).split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' ');
  const body = inert(how).split('\n').map(l => l.replace(/^[ \t]+$/, '')).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return [one(name), ...(one(when) ? [one(when)] : []), '', body, '@' + kind, ...listings.map(h => '@' + h), ';@' + project].join('\n');
}
/* Whether a skill is in force for a project, and why not: fixed rules, on what its post references and who wrote it.
     s        { creator, projects: [the projects it names], limits: [the users it is limited to with ;@] }
     p        { id, runners: Set (who runs it), conns: Set (its connections, with the earlier ones each took up) }
   '' when it is in force, or the reason it is not: 'other' (it is another project's, or kept to someone else),
   'writer' (it is not written by whoever runs the project) */
function inForce(s, p) {
  const limits = (s.limits || []).map(N), creator = N(s.creator), named = (s.projects || []).map(N);
  if (p.conns.has(creator)) return limits.some(id => p.conns.has(id)) ? '' : 'other';      // what one of its connections brought in, kept to that connection
  if (named.length) { if (!named.includes(N(p.id))) return 'other'; }
  else if (limits.some(id => id !== creator)) return 'other';                             // kept to someone else: not this project's
  return p.runners.has(creator) ? '' : 'writer';
}
/* Which properties a skill applies to, among those Genie is on for in its project.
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
/* A skill's tags: the users its words reference (a save or a like by a member is no reference) that say what it is about. Not the users it is limited to, the projects it
   belongs to, the properties it is for, or a field a connection writes a value in (its folder, its language, its part).
     s        { names, limits, projects, listings }
     fields   Set of the ids of the fields a connection writes */
function tagsOf(s, fields = new Set()) {
  const not = new Set([...(s.limits || []), ...(s.readers || []), ...(s.projects || []), ...(s.listings || [])].map(N));
  return (s.mentions || s.names || []).map(N).filter(id => !not.has(id) && !fields.has(id));
}
// does a skill apply to this property? (its scope, as scopeOf gives it)
const appliesTo = (scope, listingId) => !!scope && (scope.every || scope.ids.includes(N(listingId)));

/* ---------- the ledger ---------- */
module.exports = ({ q, pool, pub, pms, portfolio, born, mayOpen, LIMITS = [], admins = new Set(), log = () => {}, now = () => Date.now() }) => {
  const Say = pub.Say;
  // the users a skill references: { ids: [@Skill, @Skills], own: { id, handle, name, cover } (the app's: what a new skill references) }
  let kindKept = null;
  async function kinds() {
    if (kindKept && now() - kindKept.at < 60000) return kindKept;
    const at = await born.idsOf(q, [...BORN, 'Loops']), ids = BORN.map(h => N(at[h.toLowerCase()]) || 0).filter(Boolean);
    const [own] = at.skill ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, coalesce(bio, '') AS about FROM mench.users WHERE id = $1`, [at.skill]) : [];
    const out = { at: now(), ids, loops: N(at.loops) || 0, own: own ? { id: N(own.id), handle: own.handle, name: own.name, cover: own.cover, about: own.about } : null };
    if (out.own) kindKept = out;
    return out;
  }
  // The projects a member belongs to whose connections bring in a property Genie is on for, each with who runs it and its connections:
  // [{ id, handle, name, cover, runs (this member does), runners: Set, conns: Set, list: [its connections] }]. Kept half a minute.
  const projKept = new Map();
  async function projectsOf(me) {
    const had = projKept.get(me.id);
    if (had && now() - had.at < 30000) return had.list;
    const all = await pms.workspaces(me), out = [];
    const read = (await Promise.all(all.list.filter(x => !x.personal).map(w => pms.project(me, w.handle).catch(() => null)))).filter(p => p && p.ok && (p.connections || []).length)
      .map(p => ({ p, conns: [...new Set(p.connections.flatMap(c => [c.id, ...(c.kin || [])]).map(N))] }));
    // the properties of each that Genie is on for, asked side by side: null while the listings are read (it is offered meanwhile)
    const held = await Promise.all(read.map(x => portfolio.genieChoices(me, x.conns).catch(() => null)));
    read.forEach(({ p, conns }, i) => {
      const has = held[i];
      if (has && !(has.rows || []).length) return;                               // a project whose connections bring no property Genie is on for (MENCH's: AWS, PayPal)
      // who runs it: its maker and its administrators, the site's administrators, and this member where the project says they do
      const people = new Set((p.members || []).map(m => N(m.id)).filter(Boolean));
      const runners = new Set([...(p.members || []).filter(m => m.role === 'maker' || m.role === 'admin').map(m => N(m.id)), ...(p.project.site ? [] : [N(p.project.creator)]), ...[...admins].map(N), ...(p.runs ? [me.id] : [])].filter(Boolean));
      out.push({ id: N(p.project.id), handle: p.project.handle, name: p.project.name, cover: p.project.cover, runs: !!p.runs, runners, people, conns: new Set(conns), known: !!has, listings: has ? has.rows || [] : null,
        list: p.connections.map(c => ({ id: N(c.id), kin: (c.kin || []).map(N), handle: c.handle, name: c.name, app: c.app || '' })) });
    });
    out.sort((a, b) => (b.known ? 1 : 0) - (a.known ? 1 : 0));      // the ones known to hold such a property first: the page opens on the first
    if (out.some(p => !p.known)) return out;                         // while the listings are read, nothing is kept: the next asking looks again
    if (projKept.size > 500) projKept.clear();
    projKept.set(me.id, { at: now(), list: out });
    return out;
  }
  const forget = me => { if (me) projKept.delete(me.id); else projKept.clear(); };
  // the platform's own team, whose skills are what the core engine works by: for everyone to read, run by the administrators
  async function coreTeam(me) {
    const id = N((await born.idsOf(q, ['MENCH'])).mench) || 0, [u] = id ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover FROM mench.users WHERE id = $1`, [id]) : [];
    return u ? [{ id, handle: u.handle, name: u.name, cover: u.cover, runs: !!me.admin, runners: new Set([...admins].map(N)), people: new Set(), conns: new Set(), known: true, listings: [], list: [], core: true }] : [];
  }

  /* Every post that is a skill, as the ledger holds it, with what it references: [{ id, hashtag, body, creator, time,
     names: [every user it references], limits: [the users it is limited to with ;@], limited (it carries a limit),
     listings: [the listings it references plainly] }], newest first. Nothing is opened here: who may read which is the
     caller's to say. */
  async function all() {
    const K = await kinds();
    if (!K.ids.length) return [];
    const rows = await q(`SELECT p.id, p.hashtag, p.body, p.creator, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time FROM mench.posts p
      WHERE p.body IS NOT NULL AND p.id IN (SELECT k.post_in FROM mench.links k WHERE k.user_in = ANY($1::bigint[]) AND k.type = $2 AND k.post_in IS NOT NULL AND k.user_out IS NULL AND k.post_out IS NULL AND coalesce(k.value, '') = '')
      ORDER BY p.id DESC LIMIT ${MOST.posts}`, [K.ids, MENTION]);
    if (!rows.length) return [];
    const by = new Map(rows.map(r => [N(r.id), { id: N(r.id), hashtag: r.hashtag, body: String(r.body || ''), creator: N(r.creator), time: r.time, names: [], mentions: [], limits: [], readers: [], limited: false, plain: [], listings: [] }]));
    for (const l of await q(`SELECT l.post_in, l.type, l.user_in, l.value FROM mench.links l WHERE l.post_in = ANY($1::bigint[]) AND l.user_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL ORDER BY l.id`, [[...by.keys()]])) {
      const s = by.get(N(l.post_in)), u = N(l.user_in), t = N(l.type);
      if (!s || K.ids.includes(u)) continue;
      if (!s.names.includes(u)) s.names.push(u);
      if (LIMITS.includes(t)) { s.limited = true; if (!s.readers.includes(u)) s.readers.push(u); }      // who may read it (any kind of limit): never a tag
      if (t === ONLY && !s.limits.includes(u)) s.limits.push(u);
      if (t === MENTION && (l.value === null || l.value === '') && !s.plain.includes(u)) s.plain.push(u);
      if (t === MENTION && !s.mentions.includes(u)) s.mentions.push(u);      // what its words reference (a save, a like or a view by a member is no reference)
    }
    // which of the users referenced plainly are listings: what an import brought in under that name
    const plain = [...new Set([...by.values()].flatMap(s => s.plain))];
    const isListing = new Set(plain.length ? (await q(`SELECT id FROM mench.users WHERE id = ANY($1::bigint[]) AND name = $2 AND handle ~ '^S[0-9a-f]{14}$'`, [plain, M.KINDS.Listings.one])).map(r => N(r.id)) : []);
    // which of the users it names are projects, and which posts are a later part of a long saved reply (the first part is the skill)
    const isProject = await pms.projectsAmong([...new Set([...by.values()].flatMap(s => s.names))]);
    const E = await pms.engine.ids().catch(() => null), part = E ? N(E.field.get('PartNumber')) || 0 : 0;
    for (const s of by.values()) { s.listings = s.plain.filter(id => isListing.has(id)); s.projects = s.names.filter(id => isProject.has(id)); s.part = !!part && s.names.includes(part); delete s.plain; }
    return [...by.values()].filter(s => !s.part);
  }
  // the words of posts as they read, each name put back: Map(id → text)
  async function wordsOf(rows) {
    const names = await pub.lookup(q, rows.map(r => r.body), []);
    return new Map(rows.map(r => [r.id, pub.named(r.body, names)]));
  }
  /* The skills in force for one project, each read: [{ id, hashtag, name, when, how, creator, time, scope, listings }].
     `listings`: the properties of the project Genie is on for, as portfolio.genieChoices gives them ({ id, pid, h, t }).
     This is what Genie AI answers by (apps/7704294.js): no reader is asked about, since the project's own rule says what
     counts. */
  async function forProject(p, listings, every = null) {
    const K = await kinds();
    const rows = (every || await all()).filter(s => !inForce(s, p) && !isLoop(s, K)), words = await wordsOf(rows);
    return rows.map(s => ({ ...s, ...parse(words.get(s.id)), scope: scopeOf(s.listings, listings) }));
  }

  // GET /api/skills: the projects, the properties of the one chosen that Genie is on for, and its skills as this member reads them
  async function page(me, query = {}) {
    if (!me) return { signin: true };
    const K = await kinds();
    if (!K.own) return { ok: true, ready: false, projects: [], skills: [] };
    const theirs = await projectsOf(me), projects = [...theirs, ...(await coreTeam(me)).filter(c => !theirs.some(x => x.id === c.id))], want = String(query.project || '').replace(/^@/, '').toLowerCase();
    const p = projects.find(x => x.handle.toLowerCase() === want) || projects[0] || null;
    const said = projects.map(x => ({ handle: x.handle, name: x.name, cover: x.cover, runs: x.runs, ...(x.core ? { core: true } : {}) }));
    const kind = { handle: K.own.handle, name: K.own.name, about: K.own.about };
    if (!p) return { ok: true, ready: true, kind, projects: said, project: '', listings: [], skills: [], can: { add: false } };
    const listings = p.listings || [];                             // (null while the listings are read: said as loading, and asked again)
    const every = await all(), scoped = p;
    // The project's skills, and what its own people wrote that is not in force yet (not written by whoever runs it). What this
    // member may read of them: their own, what is open to everyone, what names them or a group they are placed under,
    // and what one of the project's connections brought in (they read that connection: it is their project's)
    const cand = every.filter(s => { if (p.core) return s.projects.includes(p.id) && !inForce(s, p); const why = inForce(s, scoped); return !why || (why === 'writer' && (s.creator === me.id || p.people.has(s.creator))); });
    const opened = cand.length ? await mayOpen(cand.filter(s => s.limited && s.creator !== me.id), me) : new Set();
    const mine = cand.filter(s => s.creator === me.id || !s.limited || opened.has(String(s.id)) || (s.limits.some(id => p.conns.has(id)) && p.conns.has(s.creator)));
    const words = await wordsOf(mine), ids = mine.map(s => s.id);
    // who wrote each, and the tree: a skill another skill leads to
    const who = new Map((mine.length ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = ANY($1::bigint[])`, [[...new Set(mine.map(s => s.creator))]]) : []).map(u => [N(u.id), u]));
    const up = new Map();
    if (ids.length > 1) for (const l of await q(`SELECT l.post_in, l.post_out FROM mench.links l WHERE l.type = $2 AND l.post_in = ANY($1::bigint[]) AND l.post_out = ANY($1::bigint[]) AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY l.num NULLS LAST, l.id`, [ids, NEXT])) if (!up.has(N(l.post_out)) && N(l.post_in) !== N(l.post_out)) up.set(N(l.post_out), { id: N(l.post_in), place: up.size });
    // what a connection keeps of a saved reply besides its words: its folder and its language
    const E = await pms.engine.ids().catch(() => null), fField = E ? N(E.field.get('ReplyFolder')) || 0 : 0, lField = E ? N(E.field.get('Language')) || 0 : 0, kept = new Map();
    const brought = mine.filter(s => p.conns.has(s.creator)).map(s => s.id);
    if (brought.length && (fField || lField)) for (const l of await q(`SELECT post_in, user_in, value FROM mench.links WHERE post_in = ANY($1::bigint[]) AND user_in = ANY($2::bigint[]) AND type = $3 AND user_out IS NULL AND post_out IS NULL AND value IS NOT NULL ORDER BY id`, [brought, [fField, lField].filter(Boolean), MENTION])) {
      const k = kept.get(N(l.post_in)) || {}; if (N(l.user_in) === fField) k.folder = String(l.value).slice(0, 80); else k.language = String(l.value).slice(0, 12); kept.set(N(l.post_in), k);
    }
    const tagOf = new Map(mine.map(s => [s.id, s.hashtag])), byId = new Map(listings.map(l => [N(l.id), l])), connName = new Map(p.list.flatMap(c => [[c.id, c.name], ...c.kin.map(k => [k, c.name])]));
    // the tags: the users the skills reference that say what they are about, and the folders their connections kept them in
    const fields = new Set(E && E.field ? [...E.field.values()].map(N).filter(Boolean) : []), tagIds = new Map(mine.map(s => [s.id, tagsOf(s, fields)]));
    const tagUsers = new Map(tagIds.size ? (await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [[...new Set([...tagIds.values()].flat())]])).map(u => [N(u.id), u]) : []);
    const keysOf = s => { const k = kept.get(s.id); return [...(tagIds.get(s.id) || []).filter(id => tagUsers.has(id)).map(id => '@' + tagUsers.get(id).handle), ...(k && k.folder ? ['f:' + k.folder] : [])]; };
    const tally = new Map();
    for (const s of mine) for (const key of keysOf(s)) tally.set(key, (tally.get(key) || 0) + 1);
    const tags = [...tally].map(([key, count]) => { const u = key.startsWith('@') ? [...tagUsers.values()].find(x => '@' + x.handle === key) : null;
      return { key, name: u ? u.name : key.slice(2), cover: u ? u.cover : '', folder: !u || undefined, count }; })
      .sort((a, b) => b.count - a.count || String(a.name).localeCompare(String(b.name)));
    const skills = mine.map(s => {
      const x = parse(words.get(s.id)), scope = scopeOf(s.listings, listings), why = inForce(s, scoped), u = who.get(s.creator), k = kept.get(s.id);
      return { tag: s.hashtag, name: x.name, when: x.when.slice(0, MOST.when * 2), how: x.how.slice(0, MOST.how * 2), time: s.time, mine: s.creator === me.id || undefined,
        by: p.conns.has(s.creator) ? { connection: connName.get(s.creator) || (u ? u.name : ''), folder: k && k.folder || undefined, language: k && k.language || undefined } : { handle: u ? u.handle : '', name: u ? u.name : '' },
        every: scope.every || undefined, listings: scope.every ? undefined : scope.ids.map(id => byId.get(id).h), off: scope.off || undefined, limited: s.limited || undefined,
        waits: why === 'writer' ? true : undefined, under: up.has(s.id) ? tagOf.get(up.get(s.id).id) : undefined, place: up.has(s.id) ? up.get(s.id).place : undefined, tags: keysOf(s), loop: isLoop(s, K) || undefined };
    });
    return { ok: true, ready: true, kind, projects: said, project: p.handle, loading: p.listings === null || undefined,
      listings: listings.map(l => ({ h: l.h, t: l.t, parent: l.parent || undefined, multi: l.multi || undefined, address: l.address || undefined })), skills, tags,
      loopTag: K.loops && tagUsers.has(K.loops) ? '@' + tagUsers.get(K.loops).handle : undefined, ...(p.core ? { core: true } : {}), can: { add: p.runs && !p.core } };
  }

  // POST /api/skills { project, name, when, how, listings: [handles] }: one skill, written as the member, kept to the project
  async function add(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    if (me.viaKey || me.viaLoop) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteAddsASkill', "Only a person signed in on the site adds a skill"));
    const K = await kinds();
    if (!K.own) throw new Say(Sx('SaySkillsIsNotReadyOnThisSiteYet', "Skills is not ready on this site yet"));
    forget(me);
    const projects = await projectsOf(me), want = String(body.project || '').replace(/^@/, '').toLowerCase(), p = projects.find(x => x.handle.toLowerCase() === want);
    if (!p) throw new Say(Sx('SayChooseATeamOfYours', "Choose a team of yours"));
    if (!p.runs) throw new Say(Sx('SayGenieAnswersGuestsByItsSkillsSoOnlyWhoeverRu6zp1', "Genie answers guests by its skills, so only whoever runs {} adds one", p.name));
    const name = String(body.name || '').replace(/\s+/g, ' ').trim(), when = String(body.when || '').replace(/\s+/g, ' ').trim(), how = String(body.how || '').replace(/\r\n?/g, '\n').trim();
    if (name.length < 3) throw new Say(Sx('SayGiveTheSkillAName', "Give the skill a name"));
    if (name.length > MOST.name) throw new Say(Sx('SayTheNameIsTooLongCharactersAtMost1rop', "The name is too long: {} characters at most", MOST.name));
    if (when.length > MOST.when) throw new Say(Sx('SayWhenItAppliesIsTooLongCharactersAtMost6cbz', "When it applies is too long: {} characters at most", MOST.when));
    if (how.length < 3) throw new Say(Sx('SayWriteWhatGenieSaysOrDoes8l6o', "Write what Genie says or does"));
    if (how.length > MOST.how) throw new Say(Sx('SayWhatGenieSaysOrDoesIsTooLongCharactersAtMost10n5', "What Genie says or does is too long: {} characters at most", MOST.how.toLocaleString('en-US')));
    const asked = [...new Set((Array.isArray(body.listings) ? body.listings : []).map(h => String(h || '').replace(/^@/, '')).filter(h => LISTING_HANDLE.test(h)))];
    if (asked.length > MOST.listings) throw new Say(Sx('SayASkillIsForPropertiesAtMostLeaveThemOutToHav4c7e', "A skill is for {} properties at most: leave them out to have it apply to every one", MOST.listings));
    let listings = [];
    if (asked.length) {
      const choices = await portfolio.genieChoices(me, [...p.conns]);
      if (choices === null) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your listings are still being read. Try again in a moment"));
      const known = new Set((choices.rows || []).map(l => l.h));
      if (asked.some(h => !known.has(h))) throw new Say(Sx('SayChooseThePropertiesFromTheListTheOnesGenieIs83d2', "Choose the properties from the list: the ones Genie is on for in {}", p.name));
      listings = asked;
    }
    const text = compose({ name, when, how, kind: K.own.handle, listings, project: p.handle });
    const done = await pub.publish(pool, q, { site, me: { id: me.id, admin: !!me.admin }, text });
    counted.delete(me.id);
    log('[skills] member ' + me.id + ' added a skill for project ' + p.id + (listings.length ? ', for ' + listings.length + ' properties' : '') + ': #' + done.hashtag);
    return { ok: true, hashtag: done.hashtag };
  }

  // the number beside it in a menu: the skills in force in the member's projects (kept a minute)
  const counted = new Map();
  async function count(me) {
    if (!me) return 0;
    const had = counted.get(me.id);
    if (had && now() - had.at < 60000) return had.n;
    const projects = await projectsOf(me), every = projects.length ? await all() : [], seen = new Set();
    for (const p of projects) for (const s of every) if (!inForce(s, p)) seen.add(s.id);
    if (counted.size > 2000) counted.clear();
    counted.set(me.id, { at: now(), n: seen.size });
    return seen.size;
  }

  return { page, add, count, kinds, all, forProject, projectsOf, forget };
};
Object.assign(module.exports, { BORN, MOST, REF_LINE, parse, inert, compose, inForce, scopeOf, appliesTo, tagsOf, isLoop });
