// The left menus of Mench: what each holds, whose it is, and who may change it. What Mench is, in full: https://mench.com/about
//
// One place holds a menu. A menu is one source on the ledger: what stands under it, in the order of its numbers, is the menu.
// Nothing else adds to it or takes from it: what a site or a member follows or blocks changes no menu.
//
//     @LeftMenu              everyone's menu, and the frame of all the others: the buttons, the member's own profile, the
//                            control that folds it (`says`)
//     @SiteLeftMenus     ->  a site's menu
//     @TeamLeftMenus     ->  a team's menu on one site: the team follows it
//     @PersonalLeftMenus ->  a member's menu on one site: they wrote it
//     the site           ->  each of those three: where it is used
//
//     a menu             ->  an app, its number its place: 1, 2, 3 ...
//     a menu             ->  another source, a person or a team, the same way, with the value `pin`
//     a menu             ->  a note, the same way, pinned as a site pins one on its home. (A member's own pins are links of
//                            the type @MenuPin between the two, as they were: server.js, pinsOf)
//     a menu             ->  a widget, with the value `on` or `off`, its number its place from 1000 on
//
// An entry is an app, or it is a note: one that stands under no @apps and says none of the words of the frame, but was born
// with the name a note was born with, leads to that note as a document. About is such an entry: write the note, place a source
// of its name under @LeftMenu, and a menu opens that note and all it leads to, whatever either is called later.
//
// Which one somebody has on a site: the closest, whole. Their own; their team's, or that of the team above it; the site's;
// everyone's. A menu with no entry under it says nothing of the entries, and a widget a menu does not name is as the next
// one has it, so emptying a menu (Reset) goes back one step.
//
// The menu of a team is had by the people in it. In several teams they have the menus of all, joined, the
// first team's on top; where one of those teams stands above another, the one under counts, which is closer to them. Whoever
// runs a team keeps the menu they would have without it, and what the team's adds comes after: a manager who gives the
// cleaners four entries is not left with four.
//
// Who is shown an entry is the ledger's to say as well: a visitor none that the ledger keeps for members
// (@RequireMemberApps), and anyone but an administrator none that sits under a superpower. Everyone's own list is not held
// to the second (@apps itself sits under one).
'use strict';
const born = require('./born');
const { made } = require('./memory');
const ledgerOrder = require('./ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const teams = require('./teams');
const Sx = require('./say');                                  // what the server says in its own words: each text a user on the ledger
const N = Number, INCLUDE = 4230, FOLLOW = 3453406, PIN = 34513, USER = 12274, VOID = 44395;
const LIVE = a => `${a}.post_in IS NULL AND ${a}.post_out IS NULL`;

const LIST = 'LeftMenu', WIDGETS = 'LeftMenuWidgets', KINDS = { site: 'SiteLeftMenus', team: 'TeamLeftMenus', own: 'PersonalLeftMenus' };
const MOST = 40, PINS = 24, WIDGETS_FROM = 1000;             // apps in one menu, people and notes in one, and the number of its first widget

/* ---------- everyone's menu, and the frame of all the others ---------- */
// What the link that places an entry under @LeftMenu says (its value), in words separated by commas. With none, the entry is
// in everyone's menu:
//
//     follow     it is not: a menu holds it where somebody put it in
//     profile    it stands for the member's own profile: shown under their own name, leading to their own page
//     button     it is the big button under the menu, for a member (New Note)
//     visitor    with button: the big button a visitor sees instead (Log in)
//     admin      with button: the second button (New Source), shown to every member who may open its app: every signed-in
//                member, or only the holders of a superpower the ledger places the app under
//     fold       it is the control that folds the menu to its icons
//     foot       it is listed at the foot of the menu (Who to Follow)
//     site       a widget that is off until a site turns it on in its own menu (Who to Follow, on four sites alone)
//     no bar     (for the short bar a phone once had) read, and changes nothing
const WORDS = new Map(Object.entries({ site: 'site', follow: 'follow', 'no bar': 'nobar', nobar: 'nobar', profile: 'profile', button: 'button', visitor: 'visitor', admin: 'admin', fold: 'fold', foot: 'foot' }));
function says(value) {
  const out = { site: false, follow: false, nobar: false, profile: false, button: false, visitor: false, admin: false, fold: false, foot: false };
  for (const part of String(value || '').toLowerCase().split(/[,\n]/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean)) if (WORDS.has(part)) out[WORDS.get(part)] = true;
  return out;
}
const framed = s => s.profile || s.button || s.fold || s.foot;      // a part of the frame, not an entry

// The menu as the ledger lists it, in its order: [{ id, born, handle, name, cover, about, says, members, gated, app, note }].
// `born` is the handle the entry was born with, in lower case. `members` and `gated`: placed under @RequireMemberApps, placed
// under a superpower. `note`: the hashtag of the note it leads to, or ''.
async function list(q) {
  const id = await born.idOf(q, LIST).catch(() => 0);
  if (!id) return [];
  const at = await born.idsOf(q, ['RequireMemberApps', 'apps']).catch(() => ({})), need = N(at.requirememberapps) || 0, seen = new Set();
  const rows = await q(`SELECT u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about, l.value, ${born.BORN('u')} AS born,
      EXISTS (SELECT 1 FROM mench.links m WHERE m.user_in = $3 AND m.user_out = u.id AND m.type = $2 AND ${LIVE('m')}) AS members,
      EXISTS (SELECT 1 FROM mench.links x JOIN mench.users g ON g.id = x.user_in WHERE x.user_out = u.id AND x.type = $2 AND ${LIVE('x')} AND ${born.BORN('g')} LIKE 'superpowerof%') AS gated,
      EXISTS (SELECT 1 FROM mench.links a WHERE a.user_in = $4 AND a.user_out = u.id AND a.type = $2 AND ${LIVE('a')}) AS app
    FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')} ORDER BY ${ledgerOrder.UNDER('l')} LIMIT 200`, [id, INCLUDE, need, N(at.apps) || 0]);
  const all = rows.filter(r => !seen.has(N(r.id)) && seen.add(N(r.id))).map(r => ({ id: N(r.id), born: r.born || String(r.handle).toLowerCase(), handle: r.handle, name: r.name || r.handle, cover: r.cover, about: r.about,
    says: says(r.value), members: !!r.members, gated: !!r.gated, app: !!r.app, note: '' }));
  const bare = all.filter(e => !e.app && !framed(e.says)), notes = bare.length ? await born.notesOf(q, bare.map(e => e.born)) : new Map();
  if (notes.size) { const now = new Map((await q(`SELECT id, hashtag FROM mench.posts WHERE id = ANY($1::bigint[])`, [[...notes.values()]])).map(p => [N(p.id), p.hashtag])); for (const e of bare) e.note = now.get(notes.get(e.born)) || ''; }
  return all;
}

/* The widgets: the sources under @LeftMenuWidgets, in the order they are drawn, each on for everyone where its link says "on".
   An app is a page one opens; a widget is a few lines of one, under the menu, and always after its entries. What each shows is read by server.js, which knows who may open what. */
const widgets = q => made('the widgets', async () => {
  const hold = N(await born.idOf(q, WIDGETS).catch(() => 0)) || 0; if (!hold) return [];
  const taken = new Set((await list(q)).filter(e => e.says.site).map(e => e.id));
  return (await q(`SELECT u.id, ${born.BORN('u')} AS born, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about, l.value
    FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')} ORDER BY ${ledgerOrder.UNDER('l')}`, [hold, INCLUDE]))
    .map(r => ({ id: N(r.id), born: r.born, handle: r.handle, name: r.name, cover: r.cover, about: r.about, on: String(r.value || '').trim().toLowerCase() === 'on' && !taken.has(N(r.id)) }));
});
// The widgets as somebody has them: everyone's, with what each menu says over them, the closest last. `layers`: [Map(widget → { on, num })]
function layered(every, layers) {
  const at = new Map(every.map((w, i) => [w.id, { w: { ...w }, num: WIDGETS_FROM + i, i }]));
  for (const l of layers) for (const [id, s] of l || []) { const x = at.get(id); if (x) { x.w.on = s.on; if (s.num !== null) x.num = s.num; } }
  return [...at.values()].sort((a, b) => a.num - b.num || a.i - b.i).map(x => x.w);
}

/* ---------- a menu as the ledger keeps it ---------- */
const numOf = r => r.num === null || r.num === undefined ? null : N(r.num);
const STATE = v => ['on', 'off'].includes(String(v || '').trim().toLowerCase());
// what stands under some menus: Map(menu → { rows: [{ link, what: 'app' | 'source', of, num }] in order, widgets: Map(id → { link, on, num }) }). The notes are asked for apart (`notes`), since who may read one is never kept
async function under(run, ids) {
  const out = new Map(ids.map(id => [id, { rows: [], widgets: new Map() }])); if (!ids.length) return out;
  for (const l of await run(`SELECT l.id, l.user_in, l.user_out, l.num, l.value FROM mench.links l WHERE l.user_in = ANY($1::bigint[]) AND l.type = $2 AND l.user_out IS NOT NULL AND ${LIVE('l')} ORDER BY ${ledgerOrder.UNDER('l')}`, [ids, INCLUDE])) {
    const m = out.get(N(l.user_in)), of = N(l.user_out);
    if (STATE(l.value)) m.widgets.set(of, { link: N(l.id), on: String(l.value).trim().toLowerCase() === 'on', num: numOf(l) });
    else if (!m.rows.some(r => r.of === of)) m.rows.push({ link: N(l.id), what: String(l.value || '').trim().toLowerCase() === 'pin' ? 'source' : 'app', of, num: numOf(l) });
  }
  return out;
}
// the notes in one menu, as links: for the one who writes it
const notesUnder = async (run, id) => (await run(`SELECT l.id, l.post_out, l.num FROM mench.links l WHERE l.user_in = $1 AND l.type = $2 AND l.post_out IS NOT NULL AND l.user_out IS NULL AND l.post_in IS NULL ORDER BY ${ledgerOrder.LEADS('l')}`, [id, PIN])).map(l => ({ link: N(l.id), what: 'note', of: N(l.post_out), num: numOf(l) }));
// Every menu a site has, for all there and for its teams: { site: a menu or null, teams: Map(team → a menu) }, a menu being
// { user: { id, handle, name }, rows, widgets }, and a team's saying which `team`. Of two for the same (two sites merged into one), the one saved last
async function onSite(run, siteId) {
  const ids = await born.idsOf(run, [KINDS.site, KINDS.team]), kinds = [ids[KINDS.site.toLowerCase()], ids[KINDS.team.toLowerCase()]].map(x => N(x) || 0), out = { kinds, site: null, teams: new Map() };
  if (!siteId || !kinds.some(Boolean)) return out;
  const found = await run(`SELECT u.id, u.handle, u.name, k.user_in AS kind, ARRAY(SELECT f.user_out FROM mench.links f WHERE f.user_in = u.id AND f.type = $4 AND f.user_out IS NOT NULL AND ${LIVE('f')} ORDER BY f.id) AS teams
    FROM mench.links k JOIN mench.links s ON s.user_in = $1 AND s.user_out = k.user_out AND s.type = $3 AND ${LIVE('s')} JOIN mench.users u ON u.id = k.user_out
    WHERE k.user_in = ANY($2::bigint[]) AND k.type = $3 AND ${LIVE('k')} ORDER BY (SELECT max(e.id) FROM mench.links e WHERE e.user_in = u.id AND e.type = $3) DESC NULLS LAST, u.id`, [N(siteId), kinds.filter(Boolean), INCLUDE, FOLLOW]);
  const held = await under(run, found.map(u => N(u.id)));
  for (const u of found) { const m = { user: { id: N(u.id), handle: u.handle, name: u.name || u.handle }, ...held.get(N(u.id)) };
    if (N(u.kind) === kinds[0]) out.site = out.site || m; else for (const t of (u.teams || []).map(N)) if (!out.teams.has(t)) out.teams.set(t, { ...m, team: t }); }
  return out;
}
// A member's own menu on a site: { kind, user, rows, widgets }, user null where they never saved one. Of two (accounts that were merged), the one saved last
async function ofMember(run, siteId, memberId) {
  const kind = N(await born.idOf(run, KINDS.own).catch(() => 0)) || 0, [u] = !kind ? [] : await run(`SELECT u.id, u.handle, u.name FROM mench.users u
      JOIN mench.links k ON k.user_in = $1 AND k.user_out = u.id AND k.type = $4 AND ${LIVE('k')}
      JOIN mench.links s ON s.user_in = $2 AND s.user_out = u.id AND s.type = $4 AND ${LIVE('s')}
    WHERE u.creator = $3 ORDER BY (SELECT max(e.id) FROM mench.links e WHERE e.user_in = u.id AND e.type = $4) DESC NULLS LAST, u.id LIMIT 1`, [kind, N(siteId), N(memberId), INCLUDE]);
  return { kind, user: u ? { id: N(u.id), handle: u.handle, name: u.name || u.handle } : null, ...(u ? (await under(run, [N(u.id)])).get(N(u.id)) : { rows: [], widgets: new Map() }) };
}
// The sources that keep a menu, of these kinds: what a copy of a site does not take, and what whoever made one has no say over by hand
async function sources(run, kinds = Object.values(KINDS)) {
  const ids = Object.values(await born.idsOf(run, kinds).catch(() => ({}))).map(N).filter(Boolean);
  return new Set(ids.length ? (await run(`SELECT l.user_out AS id FROM mench.links l WHERE l.user_in = ANY($1::bigint[]) AND l.type = $2 AND l.user_out IS NOT NULL AND ${LIVE('l')}`, [ids, INCLUDE])).map(r => N(r.id)) : []);
}

/* ---------- writing one ---------- */
const clean = s => String(s || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();
// what the source of a menu is called, and what it says of itself. `whose`: the team, or the member
const titleOf = (kind, site, whose) => (kind === 'site' ? clean(site.name || site.handle) + ' Default' : clean(whose.name || whose.handle) + ' ' + clean(site.host || site.name)).trim().slice(0, 180) + ' Left Menu';
const aboutOf = (kind, site, whose) => 'The left menu ' + (kind === 'site' ? 'of ' + clean(site.name || site.handle) + ', for everyone there with no menu closer to them'
  : 'of ' + (kind === 'team' ? 'the team ' : '') + '@' + whose.handle + ' on ' + clean(site.host || site.name)) + ': what stands under it, in the order of its numbers, is the menu. Changed from the cog at the foot of the menu.';
// the menu as it is kept at this moment, read inside a change to the ledger: { kind: the list it stands under, user, rows, widgets }
async function keptNow(run, kind, site, whose) {
  if (kind === 'own') return ofMember(run, site.id, whose.id);
  const at = await onSite(run, site.id);
  return { user: null, rows: [], widgets: new Map(), ...(kind === 'site' ? at.site : at.teams.get(N(whose.id))), kind: at.kinds[kind === 'site' ? 0 : 1] };
}
/* One menu, written inside the caller's own change to the ledger: made the first time, and after that only what differs.
     rows     every entry in its order: [{ what: 'app' | 'source' | 'note', of, num }]; null leaves them as they are
     states   every widget in its order: [{ id, on }]; null leaves them. `every`: how each is without this menu. One is written
              here once it differs from that, and from then on
   An entry that keeps its place is left as it is, one that moves is written over its old link, one that is gone is voided. */
async function write(run, { domain, by, kind, site, whose = null, rows = null, states = null, every = [], freeHandle, now = null }) {
  let made = 0;
  const add = async (type, c) => { made++; return N((await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_post_out => $6, p_num => $7, p_value => $8, p_voids => $9) AS id`,
    [N(domain), N(by), type, c.user_in ?? null, c.user_out ?? null, c.post_out ?? null, c.num ?? null, c.value ?? null, c.voids ?? null]))[0].id); };
  now = now || await keptNow(run, kind, site, whose);
  if (!now.kind) return { chains: 0, user: null };             // its list is not on this ledger yet: it waits for the next start
  const base = new Map(every.map((w, i) => [w.id, { on: w.on, num: WIDGETS_FROM + i }]));
  const turned = (states || []).map((w, i) => ({ id: N(w.id), on: !!w.on, num: WIDGETS_FROM + i, had: now.widgets.get(N(w.id)) })).filter(w => { const was = w.had || base.get(w.id); return !was || was.on !== w.on || was.num !== w.num; });
  let user = now.user;
  if (!user) {
    if (!(rows && rows.length) && !turned.length) return { chains: 0, user: null };
    const name = titleOf(kind, site, whose), handle = await freeHandle(run, name);
    const id = await add(USER, { value: '@' + handle + '\nfar fa-bars\n' + name + '\n' + aboutOf(kind, site, whose) });
    await add(INCLUDE, { user_in: now.kind, user_out: id });
    await add(INCLUDE, { user_in: N(site.id), user_out: id });
    if (kind === 'team') await add(FOLLOW, { user_in: id, user_out: N(whose.id) });
    user = { id, handle, name };
  }
  const gone = [];
  if (rows) {
    const had = [...now.rows, ...(now.user ? await notesUnder(run, user.id) : [])], kept = new Set();
    for (let i = 0; i < rows.length; i++) {
      const w = rows[i], num = w.num ?? i + 1, was = had.find(r => r.of === N(w.of) && (r.what === 'note') === (w.what === 'note') && !kept.has(r.link));
      if (was) { kept.add(was.link); if (was.num === num && was.what === w.what) continue; }
      await add(w.what === 'note' ? PIN : INCLUDE, { user_in: user.id, ...(w.what === 'note' ? { post_out: N(w.of) } : { user_out: N(w.of) }), num, value: w.what === 'source' ? 'pin' : null, voids: was ? was.link : null });
    }
    gone.push(...had.filter(r => !kept.has(r.link)).map(r => r.link));
  }
  for (const w of turned) await add(INCLUDE, { user_in: user.id, user_out: w.id, num: w.num, value: w.on ? 'on' : 'off', voids: w.had ? w.had.link : null });
  for (const id of gone.sort((a, b) => a - b)) await add(VOID, { voids: id });
  return { chains: made, user, made: !now.user || undefined };
}
// Reset: everything under a menu is taken back, and its source stays, ready for the next
async function empty(run, { domain, by, menu }) {
  if (!menu || !menu.user) return 0;
  const ids = [...menu.rows, ...await notesUnder(run, menu.user.id), ...menu.widgets.values()].map(r => r.link).sort((a, b) => a - b);
  if (ids.length) await run(`SELECT count(mench.append($1, $2, $3, p_voids => x.id)) FROM (SELECT unnest($4::bigint[]) AS id ORDER BY 1) x`, [N(domain), N(by), VOID, ids]);
  return ids.length;
}
// A copy of a site (Duplicate) starts with a menu of its own that says what the original's does: were the two to share one, saving the copy's would change the original's
async function copy(run, { domain, by, from, to, freeHandle }) {
  const { site: had } = await onSite(run, from); if (!had) return 0;
  const states = [...had.widgets].sort((a, b) => a[1].num - b[1].num).map(([id, w]) => ({ id, on: w.on }));
  return (await write(run, { domain, by, kind: 'site', site: to, rows: [...had.rows, ...await notesUnder(run, had.user.id)].sort((a, b) => (a.num ?? 1e9) - (b.num ?? 1e9)), states, freeHandle })).chains;
}

/* ---------- who may change which ----------
   Holders of Ideation change any menu. Anyone else by steps, each a source under @LeftMenuAccess, open to whoever stands
   under it: a member, a team or a list they stand in (teams.js), the site itself, or Active Humans. A block under a step
   leaves out. A step under which nobody stands is closed; and a step opens only what is theirs to change: `site`, a site they
   run; `team`, a team they run; `own` and `pins`, their own. So who may change a menu is said on the ledger, and never here.
   The steps are read whole and kept, so while they are closed they ask nothing of a member. */
const ACCESS = { site: 'SiteMenuAccess', own: 'OwnMenuAccess', pins: 'PinMenuAccess', team: 'TeamMenuAccess' };
const access = ({ q, block, everyone = 0, stands = async () => [], human = async () => false }) => {
  const steps = () => made('who may change a left menu', async () => {
    const ids = await born.idsOf(q, Object.values(ACCESS)), of = new Map(Object.entries(ACCESS).map(([k, h]) => [N(ids[h.toLowerCase()]) || 0, k])), out = Object.fromEntries(Object.keys(ACCESS).map(k => [k, { on: new Set(), off: new Set() }]));
    const known = [...of.keys()].filter(Boolean);
    for (const r of known.length ? await q(`SELECT l.user_in, l.user_out, l.type FROM mench.links l WHERE l.user_in = ANY($1::bigint[]) AND l.type = ANY($2::bigint[]) AND l.user_out IS NOT NULL AND ${LIVE('l')}`, [known, [INCLUDE, block]]) : []) out[of.get(N(r.user_in))][N(r.type) === INCLUDE ? 'on' : 'off'].add(N(r.user_out));
    return out;
  });
  // whether a step is open to a member on a site
  async function open(step, siteId, me) {
    const s = me && !me.viaKey ? (await steps())[step] : null, id = me && N(me.id);
    if (!s || !s.on.size || s.off.has(id) || s.off.has(N(siteId))) return false;
    const with_ = new Set((await stands(id)).map(N));
    if ([...s.off].some(x => with_.has(x))) return false;
    return s.on.has(id) || s.on.has(N(siteId)) || [...s.on].some(x => with_.has(x)) || (!!everyone && s.on.has(N(everyone)) && await human(id));
  }
  return { steps, open };
};

/* ---------- which one somebody has ---------- */
const same = (a, b) => a.of === b.of && (a.what === 'note') === (b.what === 'note');
const joined = lists => { const out = []; for (const l of lists) for (const r of l) if (!out.some(x => same(x, r))) out.push(r); return out; };
/* The menus a member's teams give them, as the head of this file says it. `p`: the teams (teams.now()); `how`: how the member
   stands in them (teams.stand); `T`: the menus the teams have here; `has`: what is looked for in one, its entries or its widgets.
   { base: those they have as members, in the order of the teams; more: those of the teams they run } */
function ofTeams(p, how, T, has) {
  const order = [], walk = id => { order.push(id); p.byId.get(id).kids.forEach(walk); }; p.tops.forEach(walk);
  const mine = order.filter(id => how.in.has(id) && !p.byId.get(id).archived), plain = mine.filter(id => how.in.get(id) !== 'admin');
  const near = id => [id, ...teams.above(p, id)].map(t => T.get(t)).find(m => m && has(m)), of = ids => [...new Set(ids.map(near).filter(Boolean))];
  const base = of(plain.filter(id => !plain.some(b => b !== id && teams.above(p, b).includes(id))));
  return { base, more: of(mine.filter(id => how.in.get(id) === 'admin')).filter(m => !base.includes(m)) };
}

/* What the server hands over:
     offer()             every app a menu can hold: [{ id, born, handle, name, cover, about, href, members, gated, hidden: from Apps, offered, everyone: its place in everyone's menu, or 0 }]
     notes(menus, me)    the notes in these menus that the reader may open: [{ menu, link, of, num, hashtag }]; me null: those open to everyone
     noteOf(tag, me)     one note they may open, by its hashtag: { id, hashtag, open }, or null
     pins                a member's own pins: { of(me), place(run, site, me, wanted) }
     boss(me)  do they hold Ideation?     may(step, siteId, me)  is a step open to them?     runs(me, site)  do they run this site?     admin(id)  is somebody an administrator? */
module.exports = ({ q, pool, pub, freeHandle, offer, notes = async () => [], noteOf = async () => null, pins = { of: async () => [], place: async () => 0 }, boss, may, runs = async () => false, admin = () => false, moved = () => {}, log = () => {} }) => {
  const { Say } = pub, bare = h => String(h || '').trim().replace(/^[@#]/, '').toLowerCase(), byId = async () => new Map((await offer()).map(a => [a.id, a]));
  const here = site => made('the left menus of site ' + N(site.id), () => onSite(q, N(site.id))), mineOn = (site, me) => made('the left menu of ' + N(me.id) + ' on ' + N(site.id), () => ofMember(q, site.id, me.id));
  const named = ids => made('the sources in left menus ' + ids.join(), async () => new Map((await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover FROM mench.users u WHERE u.id = ANY($1::bigint[])`, [ids])).map(u => [N(u.id), u])));
  const stand = async me => (me && me.id ? teams.stand(await teams.now(), N(me.id)) : null), rowsOf = l => l.map((r, i) => ({ ...r, num: i + 1 }));
  const everyone = async () => rowsOf((await offer()).filter(a => a.everyone).sort((a, b) => a.everyone - b.everyone).map(a => ({ what: 'app', of: a.id })));

  // whether somebody is shown an app. `me`: null for a visitor; 'all' where the page it goes to leaves out what its reader is not shown
  const shows = (a, me) => me === 'all' || (me ? !a.gated || !!me.admin : !a.members && !a.gated);
  // the entries of a menu as they are drawn, in order: the apps the reader is shown, the sources and the notes pinned among them. `key`: what the window calls one
  async function drawn(rows, me) {
    const apps = await byId(), ids = rows.filter(r => r.what === 'source').map(r => r.of).sort((a, b) => a - b), who = ids.length ? await named(ids) : new Map(), out = [];
    for (const r of rows) { const a = r.what === 'app' ? apps.get(r.of) : null, u = r.what === 'source' ? who.get(r.of) : null, num = r.num ?? undefined;
      if (a && shows(a, me)) out.push({ key: '@' + a.handle, born: a.born, handle: a.handle, name: a.name, cover: a.cover, href: a.href, members: a.members || undefined, gated: a.gated || undefined, num });
      else if (u) out.push({ key: '@' + u.handle, pin: 'user', born: '', handle: u.handle, name: u.name, cover: u.cover, href: '/@' + u.handle, num });
      else if (r.what === 'note') out.push({ key: '#' + r.hashtag, pin: 'post', born: '', hashtag: r.hashtag, name: '#' + r.hashtag, cover: '', href: '/' + r.hashtag, num }); }
    return out;
  }
  // these menus with their notes, each in its place, as this reader may open them (asked each time: who reads a note is never kept). `told`: one that says its notes already
  async function whole(menus, me) {
    const ids = menus.filter(m => m && m.user && !m.told).map(m => m.user.id), found = ids.length ? await notes(ids, me) : [];
    return menus.map(m => { const own = m && m.user && !m.told ? found.filter(n => n.menu === m.user.id).map(n => ({ link: n.link, what: 'note', of: n.of, num: n.num, hashtag: n.hashtag })) : [];
      return own.length ? { ...m, rows: [...m.rows, ...own].map((r, i) => ({ r, i })).sort((a, b) => (a.r.num ?? 1e9) - (b.r.num ?? 1e9) || a.i - b.i).map(x => x.r) } : m; });
  }

  /* The menu somebody has on a site.
       who      { me: null for a visitor, how: how they stand in the teams, own: may they have one of their own }
       instead  a menu as it would be saved, to say what it does before it is written: { kind, team, rows, widgets, told: true }
     { from: 'own' | 'team' | 'site' | 'everyone', rows, given: the teams' menus it is made of, added: those of the teams they run that added to it, widgets } */
  async function has(site, { me = null, how = null, own = false }, instead = null) {
    const at = await here(site), is = k => !!instead && instead.kind === k, T = is('team') ? new Map([...at.teams, [instead.team, instead]]) : at.teams;
    const p = T.size && how ? await teams.now() : null, teamed = p ? ofTeams(p, how, T, m => m.rows.length > 0) : { base: [], more: [] }, turned = p ? ofTeams(p, how, T, m => m.widgets.size > 0).base : [];
    const [S, M, ...rest] = await whole([is('site') ? instead : at.site, own && me ? (is('own') ? instead : await mineOn(site, me)) : null, ...teamed.base, ...teamed.more], me === 'all' ? null : me);
    const given = rest.slice(0, teamed.base.length), more = rest.slice(given.length), w = layered(await widgets(q), [S && S.widgets, ...turned.map(m => m.widgets).reverse(), M && M.widgets]);
    if (M && M.rows.length) return { from: 'own', rows: M.rows, given: [], added: [], widgets: w };
    const [from, rows] = given.length ? ['team', joined(given.map(m => m.rows))] : S && S.rows.length ? ['site', S.rows] : ['everyone', await everyone()], all = joined([rows, ...more.map(m => m.rows)]);
    return { from, rows: all, given, added: all.length > rows.length ? more : [], widgets: w };
  }

  /* ---------- what a page is sent ---------- */
  // Of the site's menu, the same whoever asks: the page leaves out what its reader is not shown. No list: it is everyone's
  async function ofSite(site) {
    const h = await has(site, { me: 'all' });
    return { list: h.from === 'site' ? (await drawn(h.rows, 'all')).map(({ key, num, ...e }) => e) : undefined, foot: h.widgets.some(w => w.born === 'whotofollow' && w.on) || undefined };
  }
  // Of a member's: `list` where theirs is not the site's, what they pinned (among the entries of a menu of their own, else after the menu they have), and what they may change here
  async function ofMine(site, me) {
    if (!me || me.viaKey) return { pins: [] };
    const r = await rights(site, me), how = await stand(me), out = { may: { own: r.own || undefined, pins: r.pins || undefined, any: r.own || r.site || r.teams.size > 0 || undefined } };
    const pinned = r.pins ? (await pins.of(me).catch(() => [])).map(x => ({ at: x.num, e: { pin: x.kind, born: '', handle: x.handle, hashtag: x.hashtag, name: x.name || '#' + x.hashtag, cover: x.cover || '', href: x.kind === 'user' ? '/@' + x.handle : '/' + x.hashtag } })) : [];
    let h = await has(site, { me, how, own: r.own }), list = await drawn(h.rows, me);
    if (h.from === 'own' && !list.length) { h = await has(site, { me, how }); list = await drawn(h.rows, me); }      // nothing in it can be opened any more
    const bareOnes = list.map(({ key, num, ...e }) => e);
    if (h.from !== 'own') return { ...out, from: h.from, list: h.from === 'team' || h.added.length ? bareOnes : undefined, pins: pinned.map(x => x.e) };
    return { ...out, from: 'own', pins: [], list: [...list.map((x, i) => ({ at: x.num ?? i + 1, e: bareOnes[i] })), ...pinned.map((x, i) => ({ at: x.at ?? 1e9 + i, e: x.e }))].sort((x, y) => x.at - y.at).map(x => x.e) };
  }
  // the widgets a member has, in order, each on or off
  const widgetsOf = async (site, me) => (await has(site, { me, how: await stand(me), own: (await rights(site, me)).own })).widgets;

  /* ---------- the window that changes one (page/leftmenueditor.js) ---------- */
  // which menus a member may change on a site: { boss, own, pins, site: true or false, teams: Set of ids }
  async function rights(site, me) {
    if (!me || me.viaKey) return { boss: false, own: false, pins: false, site: false, teams: new Set() };
    if (await boss(me)) return { boss: true, own: true, pins: true, site: true, teams: new Set((await teams.now()).byId.keys()) };
    const [own, pin, all, team] = await Promise.all(['own', 'pins', 'site', 'team'].map(s => may(s, N(site.id), me)));
    return { boss: false, own, pins: pin, site: all && await runs(me, site), teams: team ? (await stand(me)).runs : new Set() };
  }
  const NOT = () => new Say(Sx('SayThisMenuIsNotYoursToChange', "This menu is not yours to change"));
  // the menu that is asked for: { kind, whose: the team, menu: as it is kept, r: their rights, p: the teams, can: the member, as an administrator where they hold Ideation }
  async function asked(site, me, body) {
    if (!me || me.viaKey) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const r = await rights(site, me), p = await teams.now(), kind = ['own', 'site', 'team'].includes(body.of) ? body.of : r.own ? 'own' : r.site ? 'site' : 'team', whose = kind === 'team' && body.team ? teams.find(p, body.team) : null;
    if (kind === 'team' ? !whose || !r.teams.has(whose.id) : !r[kind]) throw NOT();
    const at = await here(site), menu = kind === 'own' ? await mineOn(site, me) : (kind === 'site' ? at.site : at.teams.get(whose.id));
    return { kind, whose, r, p, can: { ...me, admin: r.boss || !!me.admin }, menu: menu || { user: null, rows: [], widgets: new Map() } };
  }
  // one step back from it, where Reset goes: { from, team: the one above whose menu it is, rows, widgets }
  async function back(site, me, { kind, whose, p }) {
    if (kind === 'own') { const h = await has(site, { me, how: await stand(me) }); return { ...h, team: h.given.length === 1 ? p.byId.get(h.given[0].team) : null }; }
    if (kind === 'site') return { from: 'everyone', rows: await everyone(), widgets: await widgets(q) };
    const h = await has(site, { me: { id: 0 }, how: { in: new Map(teams.above(p, whose.id).slice(0, 1).map(id => [id, 'member'])) } }); return { ...h, team: h.given.length ? p.byId.get(h.given[0].team) : null };
  }
  // the kinds the window lists the apps by, as the ledger has them (@AppKinds), each with its apps in order
  const kinds = () => made('the kinds of apps', async () => { const id = await born.idOf(q, 'AppKinds').catch(() => 0); return !id ? [] : (await q(`SELECT k.handle, coalesce(nullif(k.name, ''), k.handle) AS name, ARRAY(SELECT a.user_out FROM mench.links a WHERE a.user_in = k.id AND a.type = $2 AND a.user_out IS NOT NULL AND ${LIVE('a')} ORDER BY ${ledgerOrder.UNDER('a')}) AS apps
    FROM mench.links g JOIN mench.users k ON k.id = g.user_out WHERE g.user_in = $1 AND g.type = $2 AND ${LIVE('g')} ORDER BY ${ledgerOrder.UNDER('g')}`, [id, INCLUDE])).map(k => ({ ...k, apps: (k.apps || []).map(N) })); });
  const one = e => ({ key: e.key, name: e.pin === 'post' ? e.hashtag : e.name, cover: e.cover, pin: e.pin });
  // What the window opens with, and turns to when another menu is chosen in it
  async function open(site, me, body = {}) {
    const at = await asked(site, me, body), { kind, whose, r, p, can } = at, next = await back(site, me, at), [menu] = await whole([at.menu], me), apps = await byId(), T = (await here(site)).teams;
    const reader = kind === 'own' ? can : 'all', held = e => !!e.gated && !can.admin, said = t => ({ handle: t.handle, name: t.name, cover: t.cover, people: t.people.size });
    let list = (await drawn(menu.rows.length ? menu.rows : next.rows, reader)).map((e, i) => ({ at: menu.rows.length ? e.num ?? i + 1 : i + 1, ...one(e), held: held(e) || undefined }));
    if (kind === 'own' && r.pins) list = [...list, ...(await pins.of(me)).map((x, i) => ({ at: menu.rows.length ? x.num ?? 1e9 + i : 1e9 + i, key: x.kind === 'post' ? '#' + x.hashtag : '@' + x.handle, name: x.kind === 'post' ? x.hashtag : x.name, cover: x.cover || '', pin: x.kind }))].sort((a, b) => a.at - b.at);
    const there = new Set(menu.rows.filter(x => x.what === 'app').map(x => x.of)), mine = [...apps.values()].filter(a => there.has(a.id) || (a.offered && shows(a, can)));
    return { ok: true, of: kind, team: whose ? { ...said(whose), mine: whose.people.get(N(me.id)) } : undefined, site: { handle: site.handle, name: site.name || site.host, host: site.host || '', cover: site.logo || '' }, saved: menu.rows.length > 0 || menu.widgets.size > 0 || undefined, user: menu.user ? menu.user.handle : undefined,
      list: list.map(({ at: _, ...x }) => x), widgets: layered(next.widgets, [menu.widgets]).map(w => ({ handle: w.handle, name: w.name, cover: w.cover, about: w.about, on: w.on })),
      back: { from: next.from, team: next.team ? next.team.name : undefined, list: (await drawn(next.rows, reader)).map(e => ({ ...one(e), held: held(e) || undefined })), widgets: next.widgets.map(w => [w.handle, w.on]) },
      may: { own: r.own, pins: r.pins, site: r.site, teams: [...treeOf(p, r.teams)].map(([t, deep]) => ({ ...said(t), deep, has: (T.has(t.id) && T.get(t.id).rows.length > 0) || undefined })) },
      apps: mine.map(a => ({ handle: a.handle, name: a.name, cover: a.cover, about: a.about || '', gated: a.gated || undefined, hidden: a.hidden || undefined, held: held(a) || undefined })), kinds: (await kinds()).map(k => ({ handle: k.handle, name: k.name, apps: k.apps.map(id => apps.get(id)).filter(a => a && mine.includes(a)).map(a => a.handle) })), most: MOST, pinsMost: PINS };
  }
  // the teams they may give a menu, as the tree has them, each with how deep it stands there
  function* treeOf(p, ids, at = p.tops, deep = 0) { for (const id of at) { const t = p.byId.get(id), on = ids.has(id) && !t.archived; if (on) yield [t, deep]; yield* treeOf(p, ids, t.kids, on ? deep + 1 : deep); } }

  /* What was put together in the window, read back: { rows, pinned: a member's own pins, states: every widget }.
       body.items    everything in the menu in its order: "@handle", an app or another source; "#hashtag", a note
       body.widgets  every widget in its order: [handle, on]
     An app only administrators open stays where one of them put it when somebody else saves, and nobody else puts one in. */
  async function wanted(me, { kind, menu, r, can }, body) {
    const apps = await byId(), byHandle = new Map([...apps.values()].map(a => [String(a.handle).toLowerCase(), a])), rows = [], pinned = [], seen = new Set();
    for (const x of (Array.isArray(body.items) ? body.items : []).slice(0, 200).map(x => String(x || '').trim()).filter(Boolean)) {
      const h = bare(x), note = x[0] === '#', a = note ? null : byHandle.get(h), num = rows.length + pinned.length + 1;
      if (seen.has((note ? '#' : '@') + h)) throw new Say(Sx('SayIsInTheMenuTwice8gpe', "{} is in the menu twice", x)); seen.add((note ? '#' : '@') + h);
      if (a) { if (shows(a, can)) rows.push({ what: 'app', of: a.id, num }); else if (kind === 'own' || !menu.rows.some(y => y.of === a.id)) throw new Say(Sx('SayIsNotAnAppYouCanPutInYourMenu1zpk', "@{} is not an app you can put in your menu", a.handle)); continue; }
      if (kind === 'own') { if (!r.pins) throw new Say(Sx('SayPinningSourcesAndNotesInTheLeftMenuIsNotOpen5djc', "Pinning sources and notes in the left menu is not open to you yet")); pinned.push({ kind: note ? 'post' : 'user', name: x.replace(/^[@#]/, ''), num }); continue; }
      const t = note ? await noteOf(h, me) : (await q(`SELECT u.id FROM mench.users u WHERE lower(u.handle) = $1`, [h]))[0]; if (!t) throw new Say(note ? Sx('SayIsNotANoteYouCanOpen9wah', "#{} is not a note you can open", h) : Sx('SayIsNotASource4rye', "@{} is not a source", h));
      if (note && kind === 'site' && !t.open) throw new Say(Sx('SayIsNotOpenToEveryoneSoItCannotBeInAMenuEveryo0ybm', "#{} is not open to everyone, so it cannot be in a menu everyone here has", t.hashtag));
      rows.push({ what: note ? 'note' : 'source', of: N(t.id), num, hashtag: t.hashtag });
    }
    if (rows.filter(x => x.what === 'app').length > MOST) throw new Say(Sx('SayAMenuHoldsAppsAtTheMost4lkq', "A menu holds {} apps at the most", MOST));
    if (rows.filter(x => x.what !== 'app').length + pinned.length > PINS) throw new Say(Sx('SayAMenuHoldsPinsAtTheMost4v9u', "A menu holds {} pins at the most", PINS));
    const kept = kind === 'own' || can.admin ? [] : menu.rows.map((x, i) => ({ x, i })).filter(({ x }) => x.what === 'app' && apps.has(x.of) && apps.get(x.of).gated);
    for (const { x, i } of kept) rows.splice(Math.min(i, rows.length), 0, { what: 'app', of: x.of });
    const every = await widgets(q), said = (Array.isArray(body.widgets) ? body.widgets : []).slice(0, 200).map(w => ({ w: every.find(x => String(x.handle).toLowerCase() === bare(w && w[0])), on: !!(w && w[1]) })).filter((x, i, l) => x.w && l.findIndex(y => y.w === x.w) === i).map(x => ({ id: x.w.id, on: x.on }));
    return { rows: kept.length ? rowsOf(rows) : rows, pinned, states: !Array.isArray(body.widgets) ? null : [...said, ...every.filter(w => !said.some(x => x.id === w.id)).map(w => ({ id: w.id, on: w.on }))] };
  }
  /* Save; or Reset (body.reset), which takes back everything under the menu, but for what a member pinned. The entries are
     written once they differ from the next menu's, and from then on: who only turns a widget on goes on having the next
     menu's entries, and what is added to it later. */
  async function save(site, me, body = {}) {
    const at = await asked(site, me, body), { kind, whose, r } = at, next = await back(site, me, at), want = body.reset ? null : await wanted(me, at, body);
    if (want && !want.rows.some(x => x.what !== 'note') && !want.pinned.length) throw new Say(Sx('SayAddAtLeastOneAppToYourMenuOrRestoreTheDefaul8h4d', "Add at least one app to your menu, or restore the default menu"));
    const by = { domain: site.id, by: me.id }, client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows; let done = { chains: 0, user: at.menu.user };
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      const now = await keptNow(run, kind, site, kind === 'own' ? me : whose);
      if (!now.kind) throw new Say(Sx('SayYourOwnMenuIsNotSetUpOnThisLedgerYet', "Your own menu is not set up on this ledger yet"));
      if (!want) done.chains = await empty(run, { ...by, menu: now });
      else {
        const alike = !now.rows.length && !want.pinned.length && want.rows.length === next.rows.length && want.rows.every((x, i) => same(x, next.rows[i]));
        done = await write(run, { ...by, kind, site, whose: kind === 'own' ? me : whose, rows: alike ? null : want.rows, states: want.states, every: next.widgets, freeHandle, now });
        if (kind === 'own' && r.pins) done.chains += await pins.place(run, site, me, want.pinned);
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
    moved();
    if (done.chains) log('[menu] @' + me.handle + ' ' + (want ? (done.made ? 'made' : 'changed') : 'reset') + ' ' + (kind === 'own' ? 'their own left menu' : 'the left menu of ' + (kind === 'site' ? 'everyone' : '@' + whose.handle)) + ' on ' + (site.host || site.name) + (done.user ? ' (@' + done.user.handle + ')' : '') + ', ' + done.chains + ' chains');
    return { ok: true, chains: done.chains, user: done.user ? done.user.handle : undefined };
  }
  /* "See it as": the menu somebody would have with what stands in the window, before it is saved. body.as: "visitor", "member",
     "team:handle" (somebody in that team and in no other), or "@handle", a person: whose menu that is, is an administrator's to
     look at, and of whoever runs a team they are in. */
  async function seen(site, me, body = {}) {
    const at = await asked(site, me, body), want = await wanted(me, at, body), next = await back(site, me, at), as = String(body.as || ''), alike = !at.menu.rows.length && want.rows.length === next.rows.length && want.rows.every((x, i) => same(x, next.rows[i]));
    const instead = { kind: at.kind, team: at.whose ? at.whose.id : 0, told: true, user: at.menu.user, rows: alike ? [] : want.rows, widgets: new Map((want.states || []).map((w, i) => [w.id, { on: w.on, num: WIDGETS_FROM + i }])) };
    let who = { me: null }, name = '';
    if (as === 'member') who = { me: { id: 0 } };
    else if (as.startsWith('team:')) { const t = teams.find(at.p, as.slice(5)); if (!t) throw NOT(); who = { me: { id: 0 }, how: { in: new Map([[t.id, 'member']]) } }; name = t.name; }
    else if (as !== 'visitor') {
      const [u] = await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name FROM mench.users u WHERE lower(u.handle) = $1`, [bare(as)]), how = teams.stand(at.p, N(u && u.id));
      if (!u || !(at.r.boss || N(u.id) === N(me.id) || [...how.in.keys()].some(t => at.r.teams.has(t)))) throw new Say(Sx('SayWhoseMenuThatIsIsNotYoursToLookAt7clr', "Whose menu that is, is not yours to look at"));
      const them = { id: N(u.id), handle: u.handle, admin: admin(N(u.id)) }; who = { me: them, how, own: (await rights(site, them)).own }; name = u.name;
    }
    const h = await has(site, who, instead), of = l => [...new Set(l.map(m => (at.p.byId.get(m.team) || {}).name).filter(Boolean))];
    return { ok: true, from: h.from, name, given: of(h.given), added: of(h.added), list: (await drawn(h.rows, who.me)).map(one), widgets: who.me ? h.widgets.filter(w => w.on).map(w => w.handle) : [] };
  }
  /* A site's first menu (Domains, apps/7763693.js): everyone's entries, with these apps before the last one, which is Apps.
     `begin` writes it, as its maker, inside the making of the site; `first` is the same as its maker sees it before that. */
  const start = async add => { const all = await everyone(); return !add.length ? all : rowsOf(joined([all.slice(0, -1), add.map(id => ({ what: 'app', of: N(id) })), all.slice(-1)])); };
  const begin = async (run, { domain, by, site, add }) => (add.length ? (await write(run, { domain, by, kind: 'site', site, rows: await start(add), freeHandle })).chains : 0);
  const first = async add => drawn(await start(add), { id: 0 });

  return { ofSite, ofMine, widgetsOf, rights, open, save, seen, begin, first, has };
};
Object.assign(module.exports, { KINDS, ACCESS, MOST, PINS, WIDGETS_FROM, says, framed, list, widgets, layered, onSite, ofMember, sources, titleOf, write, empty, copy, access, ofTeams });
