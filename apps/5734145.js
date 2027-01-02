// App 5734145 on mench.com: Spaces (@Spaces, born @Workspaces). Its page is apps/5734145.page.js.
'use strict';
/* Spaces: the spaces a member opens, as the page draws them, and everything that is changed about one. Who is in a space, what that
   opens and who runs it is spaces.js, and nothing here works it out again.

   Who changes what:

     a member            sees the space, its people and the spaces under it; leaves it; sorts the spaces at the top of their own list
     an administrator    renames it, adds people, takes them out, lets in who asks, makes administrators, adds spaces under it and
                         sorts them, says what it says of itself (its settings), puts it away. The same in every space under it
     its settings        are a dynamic profile (apps/42145.js): which there are, and what each can be, is Mench's to say (@TeamDefaults, a profile of whatever stands under @Workspaces), such as
                         its currency, its language and its time zone. Said by whoever runs it, and by whoever is in it and was given the key action @MayChangeProjectSettings, who changes its name and its picture too.
                         Two of them keep a rule of their own besides (`fixed`): closing it to the spaces above it takes an administrator of the space itself, and showing everybody who is in it, whoever runs it
     moving a space       takes who runs the space it leaves (at the top, the space itself) and the space it joins
     starting one         takes the key action @MayStartSpaces: a new one, an entity made one, a copy. But whoever signs up on a site
                         that takes companies on begins with one, their company (`begins`)
     whoever made it     is its first administrator, and steps down or leaves like any other. Somebody always runs a space
     who is one          is said by whoever runs it, and by whoever is in it and was given the key action @MayMakeAdministrators (rights.js), of anybody else in it
     adding somebody     who is placed in spaces under it asks whether those places go, since they open all of these from here
     a new teammate      somebody with no account yet: whoever runs the space and was given the key action (@MayAddTeammates) makes one for them, with a name and what they log in
                         with, and they are in the space from then on. Somebody who has an account already is never given another, nor another way to log in


   Until that day a parent's administrator could change nothing in the spaces under it, a subspace's could take it out with nobody's
   word, whoever made a space ran it for ever, and nobody could leave one by themselves. */
const mench = require('../interactions'), { picture } = require('./3898679.pictures');
const often = require('../often');
const together = require('../together');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const spaces = require('../spaces'), { ROLE } = spaces;
const listOrder = require('../listorder');
const zones = require('../zones');
const memory = require('../memory');
const { saysOf, saysAnyOf } = require('../listed');      // what is said of a member and of a space, by the entities that say it
const { needs, within, no } = require('../rights'), MAKES = 'MayMakeAdministrators', SETS = 'MayChangeProjectSettings', { spaced } = require('../sitekey');

const { REMOVAL, ENTITY, BLOCK, INCLUDES_ANY: KEPT, CURRENCIES } = require('../ids'), entities = require('../entities');
const MAY = require('../numbers')({ about: 'CharactersInADescription', changes: 'ChangesOfSpacesAnHour', name: 'CharactersInTheNameOfASpace' });
const N = Number, IN = spaces.IN;      // (KEPT: Includes Any, `;@`, what keeps an intent to a space)
const BORN = ['Workspaces', 'TeamDefaults', 'TeamOrder', 'ClosedTeams', 'ArchivedTasks', 'SpacesThatShowTheirPeople', 'ProjectCurrency', 'ProjectLanguage', 'GenieUserActivated', 'TimeZones', 'SettingsThatComeDown', zones.FIELD];
/* The number that puts one at a place in a list its numbers order: the numbers of the others, in order (0 is none, and those
   come after the ones that have one), and the place. A thousand past the last, or before the first; between two, halfway. Only
   where there is no room, or one before it has no number, are they numbered again, a thousand apart. Answers its number and
   theirs: { num, nums } */
function seat(nums, at) {
  const lo = at ? nums[at - 1] : null, hi = nums[at] || null, n = i => (i + 1) * 1000;
  if (nums.slice(0, at).every(Boolean)) {
    const num = lo === null ? (hi === null ? 1000 : hi - 1000 || -1) : hi === null ? lo + 1000 || 1 : Math.floor((lo + hi) / 2);
    if (num && (lo === null || num > lo) && (hi === null || num < hi)) return { num, nums }; }
  return { num: n(at), nums: nums.map((x, i) => i < at ? n(i) : x && n(i + 1)) };
}
const BARE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;
const oneLine = (text, max) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const bare = h => String(h || '').replace(/^@/, '').trim();

/* freeHandle  a handle nobody has, made from a name            isMember     has this entity an account?
   connections the connections a member reads (apps/3900164.js) staff        who the connections brought into these spaces: Map(space → [ids]), null while they are read
   paying      which of these spaces have a payroll set (apps/7687070.js): a Set
   login       how an account is made for somebody else: { newcomer, account } (apps/4269.js)          siteOf   a site by its entity's id, with the address it answers at
   lead        whom a lead is about: { whom(me, lead), joined(run, site, me, entity) } (apps/5699101.leads.js)
   begins      whether whoever signs up on a site begins there with a space of their own (the home page of one that says what Genie does: apps/7970506.page.js)
   profiles    the dynamic profiles of entities (apps/42145.js)          home        the home site's own space, which stands for the whole platform */
module.exports = ({ tell = async () => 0, pool, q, pub, Refuse, idsOf, freeHandle, bosses, openers = bosses, isMember = async () => true, connections = async () => [], staff = async () => null, paying = async () => new Set(), login = () => ({}), lead = { whom: async () => 0, joined: async () => {} }, siteOf = async () => null, begins = () => false, profiles = () => null, moved = () => {}, home = 0, log = () => {}, now = Date.now }) => {
  const { Say } = pub;
  const made = often(Infinity, { now });                                      // changes an hour by one member
  const ids = () => idsOf(q, BORN);
  async function write(work) {
    const out = await together(pool, work);
    moved(); return out;
  }
  const add = async (run, site, me, type, c) => await mench.write(run, site.id, me.id, type, { entity_in: c.entity_in, entity_out: c.entity_out, num: c.num, value: c.value, replaces: c.replaces });
  const take = (run, site, me, id) => add(run, site, me, REMOVAL, { replaces: N(id) });

  // entities by their ids, as a page shows them: Map(id → { id, handle, name, cover })
  async function named(list) {
    const want = [...new Set([...list].map(N).filter(Boolean))];
    return new Map((want.length ? await mench.entities(q, { id: want }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), { id: N(u.id), handle: u.handle, name: u.name, cover: u.cover }]));
  }
  const shown = t => ({ id: t.id, handle: t.handle, name: t.name, cover: t.cover });
  const find = spaces.find;
  const signIn = me => { if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); };

  /* ---------- what a page shows ---------- */
  /* The spaces a member opens, in the order they are drawn: each space, then the spaces under it. A space whose space above the member
     does not open is drawn at the top. A closed space under one of theirs is listed too, with nothing but its name and its count.
       members   everyone in it and in the spaces under it who has an account, each once; direct: placed in the space itself
       staff     who the connections brought in, the same way: they have no account, and read nothing
       under     the nearest space above it that they open; level, below: where it stands in the whole tree
       reach     with `reads`: who can open an intent kept to it, { n, in, under, above, signed, site } as `reach` below says them, and
                 `used`, how many of the newest four hundred intents that name the space are this member's, kept to it */
  async function list(me, { find: typed = '', reads = false } = {}) {
    signIn(me);
    const p = await spaces.now(), how = await spaces.of(me), see = new Set([...how.opens, ...how.shut]), say = oneLine(bare(typed), 60).toLowerCase();
    // looking for a space to join: the ones by that name they do not open, and nothing else
    if (say) return { ok: true, found: say.length < 2 ? [] : [...p.byId.values()].filter(t => !see.has(t.id) && !t.archived && (t.name.toLowerCase().includes(say) || t.handle.toLowerCase().includes(say))).slice(0, 10).map(t => ({ ...shown(t), asked: t.asking.includes(me.id) })) };
    const crew = await staff(me, [...how.opens]).catch(() => null), out = [];
    const up = id => { let t = p.byId.get(id); while (t && t.up && !how.opens.has(t.up)) t = p.byId.get(t.up); return t ? t.up : 0; };
    const row = (id, depth) => { const t = p.byId.get(id), shut = !how.opens.has(id), all = [id, ...spaces.under(p, id, true)], kids = shut ? [] : t.kids.filter(k => see.has(k));
      out.push({ ...shown(t), under: up(id), level: spaces.level(p, id), below: spaces.height(p, id) - 1, depth, kids: kids.length, members: spaces.everyone(p, id).size,
        ...(shut ? { shut: true } : { role: how.in.get(id) || '', direct: t.people.size, ...(crew ? { staff: new Set(all.flatMap(x => crew.get(x) || [])).size } : {}) }),
        ...(how.runs.has(id) ? { runs: true, asking: t.asking.length || undefined } : within(me, SETS, { id, opens: how.opens.has(id) }) ? { sets: true } : {}), ...(t.closed ? { closed: true } : {}), ...(t.archived ? { archived: true } : {}), ...(id === N(home) ? { everywhere: true } : {}) });
      for (const k of kids) row(k, depth + 1); };
    for (const t of top(p, how, await sorted(me))) row(t.id, 0);
    if (reads) {
      const mine = out.filter(w => !w.shut), often = new Map((await mench.links(q, { entity_in: mine.map(w => w.id), intent_in: mench.SOME, newest: { most: 400, each: 'entity_in', order: 'l.intent_in DESC' }, if: `l.entity_creator = :me AND l.entity_type = ${KEPT}`, by: '1', given: { me: me.id } }, 'l.entity_in AS id, count(*) AS n')).map(r => [N(r.id), N(r.n)]));
      for (const w of mine) { w.reach = await reached(me, [w.id]); w.used = often.get(w.id) || 0; }
    }
    return { ok: true, list: out, asked: [...p.byId.values()].filter(t => t.asking.includes(me.id)).map(shown), deepest: spaces.DEEPEST };
  }
  /* The spaces drawn at the top for a member: those with no space above them that they open. Everyone sees the spaces under one in
     the same order; the order of the ones at the top is each member's own, as @SpaceOrder says it of them: a link
     for each space they sorted, its number the space and its value the place. What they never sorted stands after, as the list of spaces has it. [{ id, num, link }] */
  const sorted = async me => { const at = await ids(); return new Map(!at.teamorder ? [] : (await mench.links(q, { entity_out: me.id, if: saysOf('l', ':teamorder'), given: { teamorder: at.teamorder } }, 'l.id, l.num AS space, l.value', 'l.id')).map(l => [N(l.space), { id: N(l.space), num: N(l.value) || 0, link: N(l.id) }])); };
  function top(p, how, mine) {
    const rows = [...p.byId.values()].filter(t => how.opens.has(t.id) && !spaces.above(p, t.id).some(a => how.opens.has(a))), own = t => mine.get(t.id) || { id: t.id, num: 0, link: 0 };
    const [sorted, rest] = [t => own(t).num, t => !own(t).num].map(f => rows.filter(f)), order = (list, at) => listOrder.under(list.map(t => ({ ...at(t), t }))).map(x => own(x.t));      // (two with one number: the newer first, as in every list)
    return [...order(sorted, t => ({ id: own(t).link, num: own(t).num })), ...order(rest, t => t.place || { id: t.id, num: 0 })];
  }

  // the same as ids alone, for a list drawn elsewhere: Tasks (apps/3897375.js)
  const order = async me => !me ? [] : top(await spaces.now(), await spaces.of(me), await sorted(me)).map(x => x.id);

  // The spaces a member opens, lightly, in that order, each space before the spaces under it: what the shape already says (role:
  // placed in the space itself, and as what)
  async function brief(me) {
    if (!me) return [];
    const p = await spaces.now(), how = await spaces.of(me), out = [], walk = id => { const t = p.byId.get(id); if (how.opens.has(id)) out.push({ ...shown(t), runs: how.runs.has(id), role: how.in.get(id) || '', direct: t.people.size, archived: t.archived }); t.kids.forEach(walk); };
    (await order(me)).forEach(walk);
    return out;
  }
  /* The same, each with its own people and its connections, in one reading: what Log Expense, Order Supply, Skills and Unassign
     go through. members: who is placed in the space itself (a payroll pays nobody else); runners: everyone who runs it, by a
     space above it too */
  async function mine(me, only = null) {
    signIn(me);
    const p = await spaces.now(), how = await spaces.of(me), want = only ? [p.byId.get(only)] : (await brief(me)).map(t => p.byId.get(t.id));
    if (!want.length) return [];
    const at = await ids(), conns = await connections(me), who = await named(want.flatMap(t => [...t.people.keys()])), z = await zones.now(q);
    const set = await goesBy(want.map(t => t.id), [at.projectcurrency, at.projectlanguage].map(N).filter(Boolean));      // (what each goes by: its own word, or that of the space above it where such a setting comes down)
    const code = await letters(), inIts = c => c ? { ...c, code: code.get(c.id) || '' } : null;      // a currency with its letters
    return want.map(t => ({ ...shown(t), creator: t.creator, site: t.site, closed: t.closed, archived: t.archived, up: t.up, runs: how.runs.has(t.id), opens: how.opens.has(t.id), role: how.in.get(t.id) || '', runners: [...spaces.runners(p, t.id)],
      members: [...t.people].map(([id, role]) => ({ ...who.get(id), role })).filter(m => m.id), currency: inIts(set.get(N(at.projectcurrency) + ':' + t.id)), language: set.get(N(at.projectlanguage) + ':' + t.id) || null,
      zone: { own: z.own(t.id), above: z.of(t.up), from: z.from(t.up) ? shown(p.byId.get(z.from(t.up))) : null },      // the one it says itself, and the one it goes by where it says none, with the space above it that says so (none: the site's)
      connections: conns.filter(c => (c.spaces || []).map(N).includes(t.id)).map(c => ({ id: N(c.id), kin: (c.kin || []).map(N), handle: c.handle, name: c.name, app: c.app ? c.app.name : '' })) }));
  }
  /* A setting that comes down: a space that does not say it goes by what the nearest space above it says, as every space does for its time zone (zones.js). Which settings do is the list @SettingsThatComeDown: a field of the settings of a
     space that is placed there comes down, with no code. Where Mench holds no such list, each space goes by its own word alone */
  const comesDown = () => memory.made('the settings that come down', async () => { const at = await ids(); return new Set(at.settingsthatcomedown ? (await entities.under(q, N(at.settingsthatcomedown))).map(f => N(f.id)) : []); });
  /** What each of these spaces goes by for each of these settings: Map(field + ':' + space → { id, handle, name, cover, from }). `from`: the space above it whose word that is, 0 where it says so itself. Of two words of one space the newest stands
      @param {any[]} list @param {any[]} fields */
  async function goesBy(list, fields) {
    const p = await spaces.now(), down = await comesDown(), line = new Map(list.map(id => [N(id), [N(id), ...spaces.above(p, N(id))]])), all = [...new Set([...line.values()].flat())], said = new Map(), out = new Map(); if (!all.length || !fields.length) return out;
    for (const l of await mench.links(q, { with: { u: 'num' }, entity_out: all, if: saysAnyOf('l', ':x::bigint[]'), given: { x: fields.map(N) } }, `l.entity_in AS says, l.entity_out AS space, u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover`, 'l.id'))
      said.set(N(l.says) + ':' + N(l.space), { id: N(l.id), handle: l.handle, name: l.name, cover: l.cover });
    for (const [id, up] of line) for (const f of fields.map(N)) { const at = (down.has(f) ? up : [id]).find(x => said.has(f + ':' + x)); if (at) out.set(f + ':' + id, { ...said.get(f + ':' + at), from: at === id ? 0 : at }); }
    return out;
  }
  // The currency each of these spaces works in, its own or that of the space above it: Map(space → { id, handle, name, code, from })
  async function money(list) {
    const at = await ids(), code = await letters(), cur = N(at.projectcurrency) || 0, by = cur && list.length ? await goesBy(list, [cur]) : new Map();
    return new Map(list.map(N).filter(id => by.has(cur + ':' + id)).map(id => { const c = by.get(cur + ':' + id); return [id, { id: c.id, handle: c.handle, name: c.name, code: code.get(c.id) || '', from: c.from }]; }));
  }
  /* One space as whoever opens it sees it:
       members   placed in it, each with their role. `also`: a space above it they are in too; `places`: how many spaces under it
       above     who opens it from a space above it (`via`), for whoever runs it
       below     who is only in spaces under it, and so does not open it: `via` the first of them, and `places` how many */
  async function one(me, handle) {
    signIn(me);
    const p = await spaces.now(), t = find(p, handle), how = await spaces.of(me); console.log('[probe] ' + Date.now() + ' one me=' + (me && me.id) + ' space=' + (t && t.id) + ' opens=' + (!!t && how.opens.has(t.id)) + ' runs=' + (!!t && how.runs.has(t.id)) + ' boss=' + how.boss + ' held bosses=' + [...spaces.held().bosses].join(','));
    if (!t) throw new Say(Sx('SayThatIsNotASpace', "That is not {a space}"));
    if (!how.opens.has(t.id) && !how.runs.has(t.id)) throw new Say(Sx('SayYouDoNotBelongToThatSpace', "You do not belong to that {space}"));
    const at$ = await ids(), [w] = await mine(me, t.id), all = spaces.everyone(p, t.id), over = spaces.over(p, t.id), who = await named([...all.keys(), ...(w.runs ? over.keys() : []), ...t.others, ...t.asking]), sets = within(me, SETS, w), says = sets ? await asked(me, t, at$) : undefined;
    const at = id => shown(p.byId.get(id)), places = id => spaces.placed(p, t.id, id).length || undefined;
    const under = t.kids.map(id => p.byId.get(id)).map(k => ({ ...shown(k), members: spaces.everyone(p, k.id).size, closed: k.closed || undefined }));
    const below = [...all].filter(([id]) => !t.people.has(id) && !over.has(id) && who.has(id)).map(([id, from]) => ({ ...who.get(id), via: at(from), places: places(id) }));
    const above = !w.runs ? [] : [...over].filter(([id]) => !t.people.has(id) && who.has(id)).map(([id, from]) => ({ ...who.get(id), role: p.byId.get(from).people.get(id), via: at(from) }));
    return { ok: true, space: { ...shown(t), creator: t.creator, site: t.site, closed: t.closed, archived: t.archived, up: t.up ? shown(p.byId.get(t.up)) : null }, runs: w.runs, roles: within(me, MAKES, w) || undefined, sets: sets || undefined, role: w.role,
      members: w.members.map(m => ({ ...m, places: places(m.id), ...(w.runs && over.has(m.id) ? { also: at(over.get(m.id)) } : {}) })), above, below, subspaces: under, entities: t.others.map(id => who.get(id)).filter(Boolean), asking: w.runs ? t.asking.map(id => who.get(id)).filter(Boolean) : [],
      settings: says, connections: w.connections };
  }
  /* What a space says of itself beyond its name and its picture, as its settings ask it: the fields of one profile of it (@TeamDefaults), each as the editor of an entity shows it. A space has other profiles, such as what its AI models go by, which stand in that editor */
  const settings = at => N(at.teamdefaults) || -1, asked = async (me, t, at) => profiles().shown(await profiles().of(q, me, { id: t.id }, null, settings(at))).profiles.flatMap(x => x.fields);
  /* Those of them this member may not change, whoever they are beside that: it is closed to the spaces above it, and opened again, by an administrator placed in it itself, and where one is above it; and whether everybody may see who is in it is said by whoever runs it.
     `wrong`: why a field of a space cannot be said now. One is closed only while somebody of its own runs it, as nobody above does any more */
  const fixed = async (me, u) => { const t = (await spaces.now()).byId.get(N(u.id)); if (!t) return new Set(); const at = await ids(), how = await spaces.of(me), closes = (t.up || t.closed) && (t.people.get(me.id) === 'admin' || how.boss);
    return new Set([closes ? 0 : at.closedteams, how.runs.has(t.id) ? 0 : at.spacesthatshowtheirpeople].map(N).filter(Boolean)); };
  const wrong = async (u, field) => { const t = (await spaces.now()).byId.get(N(u.id)); return t && N(field) === N((await ids()).closedteams) && ![...t.people.values()].includes('admin') ? Sx('SayGiveAnAdministratorOfItsOwnFirst1g29', "Give {} {an administrator} of its own first", t.name) : ''; };
  // what it goes by where it does not say: the time zone of the nearest space above it that says one, or that of the site; and of every other setting that comes down (comesDown) what the nearest space above it says. In words, by the field: Map(number → words)
  async function unsaid(me, u) {
    const p = await spaces.now(), t = p.byId.get(N(u.id)), at = t ? await ids() : {}, field = N(at[zones.FIELD.toLowerCase()]) || 0, out = new Map(); if (!t) return out;
    if (field) { const z = await zones.now(q), from = z.from(t.up) ? p.byId.get(z.from(t.up)) : null, zone = z.of(t.up), name = (new Map(await zoneNames())).get(zone) || zone; out.set(field, from ? Sx('SayAsHasIt64yf', "{}, as {} has it", name, from.name) : Sx('SayUntilYouChooseOne5fz2', "{}, until you choose one", name)); }
    const down = [...await comesDown()].filter(f => f !== field), above = t.up && down.length ? await goesBy([t.up], down) : new Map();      // (as the space above it has it, by its own word or by one further up)
    for (const f of down) { const c = above.get(f + ':' + N(t.up)), from = c && p.byId.get(c.from || N(t.up)); if (from) out.set(f, Sx('SayAsHasIt64yf', "{}, as {} has it", c.name, from.name)); }
    return out;
  }
  // may this member change what a space is called and how it looks: whoever runs it, and whoever was given its settings there. The number of the one profile of it they change with that, or 0
  const changes = async (me, u) => { const p = await spaces.now(), t = u && p.byId.get(N(u.id)); if (!me || !t) return 0; const how = await spaces.of(me); return within(me, SETS, { id: t.id, runs: how.runs.has(t.id), opens: how.opens.has(t.id) }) ? settings(await ids()) : 0; };
  // (entities: what is placed in it that has no account, and so is in no space: `others` is Payroll's, the staff it could take)
  // Which of these entities are spaces; whether a member runs one; how many a member has: the number beside Spaces in a left menu and on its tab in People, and the one its page says over the list. One
  // that is put away is not counted, nor is any under it, nor one that is closed to them
  const among = async list => { const p = await spaces.now(); return new Set((list || []).map(N).filter(id => p.byId.has(id))); };
  const runsSpace = async (me, u) => !!me && !!u && (await among([u.id])).size > 0 && (await spaces.of(me)).runs.has(N(u.id));
  const count = async me => { if (!me) return 0; const p = await spaces.now(), { opens } = await spaces.of(me); return [...opens].filter(id => ![id, ...spaces.above(p, id)].some(x => opens.has(x) && p.byId.get(x).archived)).length; };
  /* The teammates of these spaces, as People lists them beside the staff of a PMS: everyone with an account who is in one of them, or in one above or under it, of those this member opens.
     [{ id, handle, name, cover, spaces: [their names], places: [each of those, with their role in it], runs: whether this member runs one of those, runners: everybody who does }] */
  const around = (p, id) => [id, ...spaces.above(p, id), ...spaces.under(p, id, true)];
  async function mates(me, list) {
    const p = await spaces.now(), how = await spaces.of(me), near = new Set([...list].map(N).filter(id => p.byId.has(id)).flatMap(id => around(p, id))), at = new Map();
    for (const id of near) if (how.opens.has(id) && !p.byId.get(id).archived) for (const who of p.byId.get(id).people.keys()) at.set(who, [...(at.get(who) || []), id]);
    const who = await named(at.keys()); return [...at].filter(([id]) => who.has(id)).map(([id, ids]) => ({ ...who.get(id), spaces: ids.map(x => p.byId.get(x).name), places: ids.map(x => ({ ...shown(p.byId.get(x)), role: p.byId.get(x).people.get(id) })), runs: ids.some(x => how.runs.has(x)), runners: [...new Set(ids.flatMap(x => [...spaces.runners(p, x)]))] }));
  }
  /* Who can read an intent kept to these spaces (New): how many, and who they are: placed in one of them, only in a space under,
     in a space above, signed up on its site, or an administrator of the whole site (`site`), who reads any intent they open. `only`:
     the intent goes no further than its space */
  async function reach(me, handles, { only = false } = {}) {
    signIn(me);
    const p = await spaces.now(), how = await spaces.of(me);
    return { ok: true, ...await reached(me, [...new Set((handles || []).map(h => find(p, h)).filter(t => t && how.opens.has(t.id)).map(t => t.id))].slice(0, 20), only) };
  }
  async function reached(me, list, only = false) {
    const who = await spaces.readers(list, { only }), by = { in: 0, under: 0, above: 0, signed: 0, site: 0 }; if (list.length) { if (!who.has(me.id)) who.set(me.id, 'in'); for (const a of await openers()) if (!who.has(a)) who.set(a, 'site'); }      // whoever writes an intent reads it, and so does who administers the site
    for (const w of who.values()) by[w]++;
    return { n: who.size, ...by };
  }

  /* ---------- what is changed ---------- */
  const only = Sx => { throw new Refuse(Sx); };
  /* Where spaces go, one after the other: steps [{ t, to, before }]. `to` is the space it goes under, null the top, and left out
     where it is only sorted among the spaces it stands with; `before` the space it then stands before, null the last place, and
     left out for the place Mench's own order has it at. Worked out on a copy of the shape, so that each step stands on the
     ones before it, and nothing at all is written where one of them may not be. Under a space the order is everyone's, and who
     runs that space sets it; at the top of a member's list it is their own.
     Answers { hang: [the spaces under another, or taken out from under one: { id, up, num, moved }], own: [the places in their own list],
     gone: [the links that gave a place at the top to a space that now stands under one they open] } */
  function arrange(p, how, mine, steps) {
    const s = { byId: new Map([...p.byId].map(([id, t]) => [id, { ...t, kids: [...t.kids], hung: { num: 0, ...t.hung } }])) }, runs = t => how.runs.has(t.id);
    const tops = top(p, how, mine).map(x => ({ ...x }));
    for (const { t, to, before } of steps) {
      const x = s.byId.get(t.id), from = x.up ? s.byId.get(x.up) : null, own = tops.findIndex(o => o.id === x.id);
      if (to !== undefined) {
        // whoever runs the space it leaves (at the top, the space itself), and the space it joins
        if (from ? !runs(from) : !runs(x)) only(from ? Sx('SayIsUnderOnlyWhoRunsTakesItOut2ql0', "{} is under {}. Only who runs {} takes it out", x.name, from.name, from.name) : Sx('SayOnlyAnAdministratorOfDoesThat0lpt', "Only {an administrator} of {} does that", x.name));
        if (to && !runs(to)) only(Sx('SayOnlyWhoRunsPutsASpaceUnderIt54jn', "Only who runs {} puts {a space} under it", to.name));
        if (to && (to.id === x.id || spaces.above(s, to.id).includes(x.id))) throw new Say(Sx('SayASpaceDoesNotGoUnderItselfOrASpaceUnderIt', "{A space} does not go under itself or {a space} under it"));
        if (to && spaces.level(s, to.id) + spaces.height(s, x.id) > spaces.DEEPEST) throw new Say(Sx('SaySpacesGoLevelsDeepAtMost3eta', "{Spaces} go {} levels deep at most", spaces.DEEPEST));
        if (before === undefined && x.up === (to ? to.id : 0)) continue;      // there already
        if (from) from.kids = from.kids.filter(k => k !== x.id);
        x.up = to ? to.id : 0; if (own >= 0 && to) tops.splice(own, 1); if (own < 0 && !to && x.people.has(how.id)) tops.push({ id: x.id, num: 0, link: 0, ...mine.get(x.id) });
      } else if (own < 0 && (!from || !runs(from))) only(Sx('SayOnlyAnAdministratorOfDoesThat0lpt', "Only {an administrator} of {} does that", (from || x).name));
      const up = to === undefined && own >= 0 ? null : x.up ? s.byId.get(x.up) : null;
      if (!up && (before === undefined || !tops.some(o => o.id === x.id))) continue;
      const list = (up ? up.kids.map(k => s.byId.get(k)) : tops).filter(o => o.id !== x.id), i = before ? list.findIndex(o => o.id === before.id) : list.length, slot = o => up ? o.hung : o;
      if (i < 0) throw new Say(Sx('SayThatSpaceStandsSomewhereElse', "That {space} stands somewhere else"));
      const me = up ? x : tops.find(o => o.id === x.id), put = seat(list.map(o => slot(o).num), i); list.forEach((o, k) => { slot(o).num = put.nums[k]; }); slot(me).num = put.num; list.splice(i, 0, me);
      if (up) up.kids = list.map(o => o.id); else tops.splice(0, tops.length, ...list);
    }
    return { hang: [...s.byId.values()].map(x => ({ id: x.id, up: x.up, num: x.hung.num, moved: x.up !== p.byId.get(x.id).up })).filter(x => x.moved || (x.up && x.num !== p.byId.get(x.id).hung.num)), own: tops.filter(x => x.num && x.num !== (mine.get(x.id) || {}).num),
      gone: [...mine.values()].filter(x => x.link && s.byId.has(x.id) && spaces.above(s, x.id).some(a => how.opens.has(a))).map(x => x.link) };
  }
  async function place(run, site, me, at, { hang, own, gone = [] }) {
    if (own.length && !at.teamorder) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    const had = new Map(); for (const l of hang.length ? await mench.links(run, { entity_type: IN, value: spaces.asSpace(), entity_out: hang.map(x => x.id), entity_in: mench.SOME, alone: true }, 'id, entity_out', 'id') : []) had.set(N(l.entity_out), [...(had.get(N(l.entity_out)) || []), N(l.id)]);
    let n = 0;
    for (const x of hang) { const old = had.get(x.id) || [];
      for (const l of x.up ? old.slice(0, -1) : old) { await take(run, site, me, l); n++; }
      if (x.up) { await add(run, site, me, IN, { entity_in: x.up, entity_out: x.id, num: x.num, value: spaces.asSpace(), replaces: old[old.length - 1] || null }); n++; } }
    for (const x of own) { await add(run, site, me, IN, { entity_in: at.teamorder, entity_out: me.id, num: x.id, value: String(x.num), replaces: x.link || null }); n++; }
    for (const l of gone) { await take(run, site, me, l); n++; }
    return n;
  }
  async function act(site, me, body = {}) {
    signIn(me);
    const at = await ids(), what = String(body.do || '');
    if (!at.workspaces) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    if (!made(me.id, MAY.changes)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    const p = await spaces.now(), how = await spaces.of(me), runs = t => how.runs.has(t.id), done = (line, out = {}) => { log('[spaces] member ' + me.id + ' ' + line); return { ok: true, ...out }; };
    const space = h => { const t = find(p, h); if (!t) throw new Say(Sx('SayThatIsNotASpace', "That is not {a space}")); return t; };
    const mustRun = t => { if (!runs(t)) only(Sx('SayOnlyAnAdministratorOfDoesThat0lpt', "Only {an administrator} of {} does that", t.name)); return t; };
    const first = what === 'new' && !body.under && begins(site) && ![...p.byId.values()].some(t => t.creator === me.id);      // (the company somebody signs up with: one, and at the top)
    if (['new', 'adopt', 'duplicate'].includes(what) && !first) needs(me, 'MayStartSpaces');
    const above = body.under && (what === 'new' || what === 'adopt') ? mustRun(space(body.under)) : null; if (above && spaces.level(p, above.id) >= spaces.DEEPEST) throw new Say(Sx('SaySpacesGoLevelsDeepAtMost3eta', "{Spaces} go {} levels deep at most", spaces.DEEPEST));
    // a space that has just been made or found, in its place: the last under the space it goes under, or the first of this member's own
    const settle = async (run, id, mine) => { const t = { id, name: '', up: 0, hung: null, kids: [], people: new Map([[me.id, 'admin']]) }, s = { byId: new Map(p.byId).set(id, t) }, tops = above ? [] : top(p, how, mine), first = tops[0];
      if (!above && (!first || (!first.num && !((p.byId.get(first.id).place || {}).num)))) return 0;      // (the newest stands first by itself, until something there is numbered)
      return place(run, site, me, at, arrange(s, { ...how, id: me.id, runs: new Set([...how.runs, id]), opens: new Set([...how.opens, id]) }, mine, [above ? { t, to: above, before: null } : { t, before: first }])); };

    // A space made on the spot: all it needs is a name. Whoever makes it is its first administrator
    if (what === 'new') {
      const name = oneLine(body.name, MAY.name), want = bare(body.handle);
      if (name.length < 2) throw new Say(Sx('SayGiveTheSpaceAName', "Give the {space} a name"));
      if (want && (!/^[A-Za-z0-9]{1,55}$/.test(want) || !/[A-Za-z]/.test(want))) throw new Say(Sx('SayAHandleIsLettersAndDigitsWithAtLeastOneLette2u8b', "{A handle} is letters and digits, with at least one letter"));
      const mine = await sorted(me), out = await write(async run => {
        if (want && (await mench.entities(run, { named: want }, '1', '', 1)).length) throw new Say(Sx('SayIsTaken0p99', "@{} is taken", want));
        const handle = want || await freeHandle(run, name), id = await add(run, site, me, ENTITY, { value: '@' + handle + '\n' + (await coverOf(run, body.cover)) + '\n' + name + (body.bio ? '\n' + String(body.bio).replace(/\r/g, '').trim().slice(0, MAY.about) : '') });
        await add(run, site, me, IN, { entity_in: at.workspaces, entity_out: id });
        await add(run, site, me, IN, { entity_in: id, entity_out: me.id, value: ROLE.admin });
        return { id, handle, interactions: 3 + await settle(run, id, mine) }; });
      return done('made space ' + out.id + (above ? ' under ' + above.id : ''), { space: out.handle, handle: out.handle, name, id: out.id, interactions: out.interactions });
    }
    // An entity that exists made a space, by whoever made it or a site administrator. It keeps its name and everything it holds; who
    // is placed under it is in it from then on, which is asked once more when there are some
    if (what === 'adopt') {
      const h = bare(body.entity), [u] = h ? await mench.entities(q, { named: h }, `id, handle, coalesce(nullif(name, ''), handle) AS name, entity_creator AS creator`) : [];
      if (!u) throw new Say(Sx('SayNoEntityHasTheHandle0zc6', "No {entity} has the {handle} @{}", h.slice(0, 55)));
      const id = N(u.id), had = p.byId.get(id), listed = !!had && (await mench.links(q, { entity_in: at.workspaces, entity_out: id, entity_type: IN, alone: true }, '1', '', 1)).length > 0;
      if (id === me.id || await isMember(id)) throw new Say(Sx('SayAMemberIsNotMadeASpaceMakeASpaceAndAddThemTo0l5l', "{A member} is not made {a space}. Make {a space} and add them to it"));
      if (!how.boss && N(u.creator) !== me.id) only(Sx('SayOnlyWhoeverMadeOrAnAdministratorMakesItASpac4p34', "Only whoever made @{}, or {an administrator}, makes it {a space}", u.handle));
      if (listed) throw new Say(Sx('SayIsASpaceAlready03hz', "{} is {a space} already", u.name));
      if (!had) { const [holds] = await mench.links(q, { entity_in: id, entity_type: IN, entity_out: mench.SOME, alone: true, if: 'l.entity_out <> :id', given: { id } }, 'count(DISTINCT l.entity_out) AS n');
        if (N(holds.n) && body.confirmed !== true) return { ok: false, ask: Sx('SayAlreadyHoldsEntitiesAsASpaceTheOnesItsMakerO0of7', "{} already holds {} {entities}. As {a space}, the ones its maker or {an administrator} placed there are its {members}.", u.name, N(holds.n)) }; }
      const mine = await sorted(me);
      await write(async run => { await add(run, site, me, IN, { entity_in: at.workspaces, entity_out: id }); if (!had && N(u.creator) !== me.id) await add(run, site, me, IN, { entity_in: id, entity_out: me.id, value: ROLE.admin }); if (!had) await settle(run, id, mine); });
      return done('made entity ' + id + ' a space' + (above ? ' under ' + above.id : ''), { space: u.handle, handle: u.handle, name: u.name, id });
    }
    /* Put somewhere else: one space ({ space, under, before }) or several, each { space, under, before } in `steps`, all of
       them or none. `under` a space, or empty for the top; left out, it is only sorted. `before` the space it stands before, or
       empty for the last place. The answer says how many people can open a space they could not before, and how many no longer can */
    if (what === 'move') {
      const said = Array.isArray(body.steps) ? body.steps.slice(0, 200) : [body], steps = said.map(x => ({ t: space(x.space), to: x.under === undefined ? undefined : x.under ? space(x.under) : null, before: x.before === undefined ? undefined : x.before ? space(x.before) : null }));
      const plan = arrange(p, { ...how, id: me.id }, await sorted(me), steps); if (!plan.hang.length && !plan.own.length) return { ok: true, already: true };
      // at the top, a space is run by its own administrators and nobody above: there has to be one, and whoever gives it up is asked
      const up = plan.hang.filter(x => x.moved), free = up.filter(x => !x.up).map(x => p.byId.get(x.id)), lone = free.find(t => !t.site && ![...t.people.values()].includes('admin'));
      if (lone) throw new Say(Sx('SayGiveAnAdministratorFirstNobodyWouldRunItAtTh3low', "Give {} {an administrator} first: nobody would run it at the top", lone.name));
      const gone = free.filter(t => !t.people.has(me.id) || (t.people.get(me.id) !== 'admin' && !how.boss));
      if (gone.length && body.confirmed !== true) return { ok: false, ask: Sx('SayAtTheTopIsRunByItsOwnAdministratorsAlone9ulq', "At the top, {} is run by its own {administrators} alone.", gone.map(t => t.name).join(', ')) + (gone.some(t => !t.people.has(me.id)) ? ' ' + Sx('SayYouNoLongerOpenIt5tf0', "You no longer open it.") : '') };
      const open = async () => { const out = new Map(); for (const x of up) out.set(x.id, await spaces.readers([x.id], { only: true })); return out; }, was = await open();
      const interactions = await write(run => place(run, site, me, at, plan)), is = await open(), more = new Set(), fewer = new Set();
      for (const x of up) { for (const w of is.get(x.id).keys()) if (!was.get(x.id).has(w)) more.add(w); for (const w of was.get(x.id).keys()) if (!is.get(x.id).has(w)) fewer.add(w); }
      return done((up.length ? 'moved' : 'sorted') + ' space ' + steps.map(x => x.t.id + (x.to ? ' under ' + x.to.id : x.to === null ? ' to the top' : '')).join(', '), { interactions, gained: more.size, lost: fewer.size });
    }
    const t = space(body.space);
    if (what === 'join') {
      if (how.in.has(t.id)) return { ok: true, already: true };
      // asking: the member places themself under it, saying so. It opens nothing (spaces.js)
      if (!t.asking.includes(me.id)) { await write(run => add(run, site, me, IN, { entity_in: t.id, entity_out: me.id, value: ROLE.join }));
        for (const id of spaces.runners(p, t.id)) if (id !== me.id) Promise.resolve(tell(id, { title: Sx('SayAsksToJoin0g81', "{} asks to join {}", me.name || '@' + me.handle, t.name), to: '/@' + me.handle, tag: 'j' + t.id + '-' + me.id })).catch(() => {}); }      // whoever runs it, on their phone (apps/3541686.phone.js)
      return done('asked to join space ' + t.id, { asked: t.handle });
    }
    if (what === 'archive' || what === 'unarchive') {
      mustRun(t); if (!at.archivedtasks) throw new Say(Sx('SayArchivingIsBeingPreparedTryAgainInAMinute117y', "Archiving is being prepared. Try again in a minute"));
      if (t.archived === (what === 'archive')) return { ok: true, already: true, handle: t.handle, interactions: 0 };
      const interactions = await write(async run => { if (what === 'archive') { await add(run, site, me, IN, { entity_in: at.archivedtasks, entity_out: t.id }); return 1; }
        const rows = await mench.links(run, { entity_out: t.id, if: saysOf('l', ':archivedtasks'), given: { archivedtasks: at.archivedtasks } }, 'l.id'); for (const l of rows) await take(run, site, me, l.id); return rows.length; });
      return done((what === 'archive' ? 'put away' : 'brought back') + ' space ' + t.id, { handle: t.handle, interactions });
    }
    // A new space like this one: its name (and "copy"), picture and description, and the same people, under the same space where
    // whoever makes it runs that one
    if (what === 'duplicate') {
      mustRun(t); const up = t.up && how.runs.has(t.up) ? p.byId.get(t.up).handle : '', [u] = await mench.entities(q, { id: t.id }, 'name, cover, bio'), out = await act(site, me, { do: 'new', under: up, name: Sx('SayCopy4hip', "{} copy", String(u.name).slice(0, MAY.name - 5)), cover: u.cover || '', bio: String(u.bio || '').split('\n').slice(0, 20).join('\n') });
      const folk = [...t.people].filter(([id]) => id !== me.id);
      if (folk.length) await write(async run => { for (const [id, role] of folk) await add(run, site, me, IN, { entity_in: out.id, entity_out: id, value: ROLE[role] }); });
      return done('made space ' + out.id + ' like space ' + t.id, { handle: out.handle, id: out.id, interactions: out.interactions + folk.length });
    }
    // Taken off Mench: every link to and from it, then the entity itself. Its tasks stay, without it, and the spaces under it
    // go up to the very place it stood at
    if (what === 'delete') {
      mustRun(t); if (body.confirmed !== true) throw new Say(Sx('SayConfirmFirst', "Confirm first"));
      if (t.site || (await connections(me)).some(c => (c.spaces || []).map(N).includes(t.id))) throw new Say(Sx('SayIsAlsoASiteOrHasConnectionsPutItAwayInstead6t4j', "{} is also {a site}, or has {connections}: put it away instead", t.name));
      const to = t.up ? p.byId.get(t.up) : null, plan = to && t.kids.length ? arrange(p, { ...how, id: me.id, runs: new Set(p.byId.keys()) }, new Map(), t.kids.map(k => ({ t: p.byId.get(k), to, before: t }))) : { hang: [], own: [] };
      const interactions = await write(async run => { let n = await place(run, site, me, at, { ...plan, own: [] });
        for (const l of await mench.links(run, { alone: true, if: '(entity_in = :t OR entity_out = :t)', given: { t: t.id } }, 'id', 'id')) { await take(run, site, me, l.id); n++; }
        const [u] = await mench.entities(run, { id: t.id }, 'version'); if (u && u.version) { await take(run, site, me, u.version); n++; }
        return n; });
      return done('took space ' + t.id + ' off Mench', { handle: t.handle, interactions });
    }
    if (what === 'settings') {
      if (!within(me, SETS, { id: t.id, runs: runs(t), opens: how.opens.has(t.id) })) only(no(t.name));
      const n = await write(run => profiles().save(run, site, me, { id: t.id }, { fields: body.fields, sure: body.confirmed === true }, settings(at))).catch(e => { if (e instanceof profiles().Ask) return e.list; throw e; }); if (Array.isArray(n)) return { ok: false, ask: n };      // (an answer that is given up is asked once more)
      return n ? done('changed the settings of space ' + t.id) : { ok: true, already: true };
    }
    /* A new teammate: { name, email, phone, role, lead }. The account first, on the entity they are already where they are somebody's lead, then their place here, as anybody is added. One of the two is enough to log in with. Where somebody has one of them already nothing
       is written, and the answer says who (`there`): they are added like any other member. Answers also where they log in: the site of the space, or of the nearest above it that has one */
    if (what === 'teammate') {
      needs(me, 'MayAddTeammates'); mustRun(t); const { newcomer, account } = login(), who = await newcomer(body);
      if (who.has.length) { const had = await named(who.has.map(x => x.id)), [a, b] = who.has.map(x => ({ ...had.get(x.id), text: spaced(x.text) }));
        if (b) throw new Say(Sx('SayBelongsToAndToEnterOnlyOneOfTheTwo23hg', "{} belongs to {} (@{}) and {} to {} (@{}). Enter only one of the two", a.text, a.name, a.handle, b.text, b.name, b.handle));
        return { ok: false, there: { handle: a.handle, name: a.name, cover: a.cover }, already: t.people.has(a.id), ask: Sx('SayHasAnAccountAlreadyWith1b2w', "{} has an account already, with {}.", a.name, a.text) }; }
      // Genie is on for them from the start where it works for the space: where a connection is shared with it, or with one above or under it (People, apps/3900176.js)
      const near = around(p, t.id), genie = at.genieuseractivated && (await connections(me)).some(c => (c.spaces || []).some(x => near.includes(N(x))));
      const is = body.lead ? await lead.whom(me, body.lead) : 0;
      const u = await write(async run => { const made = await account(run, site, { ...who, by: me.id, is }); if (is) await lead.joined(run, site, me, is); if (genie) await add(run, site, me, IN, { entity_in: at.genieuseractivated, entity_out: made.id }); return made; });
      const role = body.role === 'admin' ? 'admin' : 'member'; await act(site, me, { do: 'add', space: t.handle, member: u.handle, role });
      let at$ = null; for (let x = t; x && !at$; x = p.byId.get(x.up)) if (x.site) { const s = await siteOf(x.id); if (s && s.host) at$ = s; }
      return done('made an account for member ' + u.id + ', in space ' + t.id, { handle: u.handle, name: who.name, space: t.handle, in: t.name, role, contacts: who.contacts.map(([, text]) => spaced(text)), site: { name: (at$ || site).name, host: (at$ || site).host || '' } });
    }
    /* Its people. add { member, role, below }, role { member, role }, letin { member, below }, decline { member, confirmed }, remove { member, confirmed }, and
       leave, which is remove of oneself. Every link is written by who does it; the newest word on somebody replaces the ones before.

       Whoever is added opens every space under this one from here, so a place of theirs in one of those opens nothing more.
       Whoever adds them says whether these places go: `below` is 'out' or 'keep', and without it nothing is written and the
       answer is the places, to be asked about. A space closed to the ones above it is not opened from here, so a place there
       always stays */
    if (['add', 'role', 'letin', 'decline', 'remove', 'leave'].includes(what)) {
      const h = what === 'leave' ? me.handle : bare(body.member), [u] = h ? await mench.entities(q, { named: h }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : [];
      if (!u) throw new Say(Sx('SayNoMemberHasThatHandle', "No {member} has that {handle}"));
      const id = N(u.id), self = id === me.id, has = t.people.get(id), out = what === 'remove' || what === 'leave', role = body.role === 'admin' ? 'admin' : 'member';
      // who is an administrator is for whoever runs the space to say, and for whoever is in it and was given that: of anybody else in it, never of themselves
      if (what === 'role') { if (!within(me, MAKES, { id: t.id, runs: runs(t), opens: !self && how.opens.has(t.id) })) only(no(t.name)); } else if (!(self && out)) mustRun(t);
      if ((what === 'letin' || what === 'decline') && !t.asking.includes(id)) throw new Say(Sx('SayThatMemberHasNotAskedToJoin', "That {member} has not asked to join"));
      if ((what === 'role' || out) && !has && !t.others.includes(id)) throw new Say(Sx('SayThatMemberIsNotInThisSpace', "That {member} is not in this {space}"));
      if ((what === 'decline' || out) && body.confirmed !== true) throw new Say(Sx('SayConfirmFirst', "Confirm first"));
      if (what === 'add' && !(await isMember(id))) throw new Say(Sx('SayOnlyAMemberOfMenchCanBeAddedToASpace3e94', "Only {a member} of {Mench} can be added to {a space}"));
      const places = what === 'add' || what === 'letin' ? spaces.placed(p, t.id, id) : [], go = places.filter(x => !x.shut);
      if (go.length && !['out', 'keep'].includes(body.below)) { const pays = await paying(places.map(x => x.id)).catch(() => new Set());
        return { ok: false, name: u.name, places: places.map(x => ({ ...shown(p.byId.get(x.id)), role: x.role, ...(x.shut ? { shut: true } : {}), ...(pays.has(x.id) ? { pays: true } : {}) })),
          ask: go.length === 1 ? Sx('SayIsPlacedIn1SpaceUnderAndOpensItFromTooSayWhe93u6', "{} is placed in 1 {space} under {}, {}, and opens it from {} too. Say whether that place goes.", u.name, t.name, p.byId.get(go[0].id).name, t.name) : Sx('SayIsPlacedInSpacesUnderAndOpensThemAllFromTooS6mhi', "{} is placed in {} {spaces} under {}, and opens them all from {} too. Say whether those places go.", u.name, go.length, t.name, t.name) }; }
      const out$ = body.below === 'out' ? go.map(x => p.byId.get(x.id)) : [];
      if (what === 'add' && has && has === role && !out$.length) return { ok: true, already: true };
      // a space keeps somebody who runs it: another administrator of its own, or whoever runs a space above it
      const last = has === 'admin' && ![...t.people].some(([x, r]) => x !== id && r === 'admin'), every = new Set((await bosses()).map(N)), over = !!t.up && !t.closed && [...spaces.runners(p, t.up)].some(x => !every.has(x));
      if (last && (out || (what === 'role' && role === 'member')) && !over) throw new Say(Sx('SayMakeSomebodyElseAnAdministratorFirstSomebody06ik', "Make somebody else {an administrator} first: somebody has to run {}", t.name));
      // what a space says of them, said anew: a role, or nothing; whoever made a space and leaves it is blocked from it, or it would be theirs again
      const say = async (run, x, value, which = () => true) => { const made = id === x.creator, out = !value && made && which !== ASKED;      // (value: a key of ROLE)
        const old = (await mench.links(run, { entity_in: x.id, entity_out: id, entity_type: made ? [IN, BLOCK] : IN, alone: true }, 'id, entity_type AS type, value', 'id')).filter(l => (!x.site || N(l.type) === BLOCK || ROLE.of(l.value)) && which(l)).map(l => N(l.id));      // (a site's own links to who signed up are not Spaces' to take)
        for (const l of value || out ? old.slice(0, -1) : old) await take(run, site, me, l);
        if (value || out) await add(run, site, me, out ? BLOCK : IN, { entity_in: x.id, entity_out: id, value: out ? null : ROLE[value], replaces: old[old.length - 1] || null }); };
      await write(async run => {
        // whoever made a space runs it while nobody is said to: said now, when somebody else is made an administrator, so they go on running it
        const [mk] = !self && role === 'admin' && (what === 'add' || what === 'role') && t.people.get(t.creator) === 'admin' && t.creator !== id ? await mench.links(run, { entity_in: t.id, entity_type: IN, entity_out: mench.SOME, alone: true }, `count(*) FILTER (WHERE ${ROLE.is('l.value', 'admin')}) AS said`) : [];
        if (mk && !N(mk.said)) await add(run, site, me, IN, { entity_in: t.id, entity_out: t.creator, value: ROLE.admin });
        if (what === 'decline') await say(run, t, null, ASKED); else if (!(has === role && what === 'add')) await say(run, t, out ? null : what === 'letin' ? 'member' : role);
        for (const x of out$) await say(run, x, null);
      });
      // taken out of the space itself, they may still open it from a space above, and still be listed from one under it
      const left = out ? [...spaces.above(p, t.id), ...spaces.under(p, t.id, true)].map(x => p.byId.get(x)).filter(x => x.people.has(id)).map(shown) : undefined;
      return done({ add: 'added', role: 'changed the role of', letin: 'let in', decline: 'declined', remove: 'took out', leave: 'took out' }[what] + ' member ' + id + (value$(what, role)) + ': space ' + t.id + (out$.length ? ', and out of ' + out$.length + ' under it' : ''), { name: u.name, still: left && left.length ? left : undefined, out: out$.length || undefined });
    }
    throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does"));
  }
  const ASKED = l => ROLE.of(l.value) === 'join';
  const value$ = (what, role) => what === 'add' || what === 'role' ? ' as ' + role : '';
  // its picture: an emoji, icon classes, the https address of an image, or @ and the handle of a photo on Mench
  async function coverOf(run, wanted, none = picture('PictureOfASpace')) {
    let c = oneLine(wanted, 400) || none;
    if (/^@[A-Za-z0-9]{1,60}$/.test(c)) { const [f] = await mench.entities(run, { named: c.slice(1) }, 'cover'); c = f && /^https:\/\//.test(f.cover || '') ? f.cover : none; }
    return /^(https:\/\/\S+|(fa[a-z-]* )?fa-[a-z0-9-]+( fa-[a-z0-9-]+)*|\S{1,16})$/u.test(c) ? c : none;
  }
  // the currencies, by name: the entities under @PaymentCurrency whose place there says their letters (CAD), [{ id, handle, name, cover, code }]; and the time zones Mench knows, each by what the time zone database calls it: [[America/Vancouver, its name]]
  const currencies = () => memory.made('the currencies there are', async () => (await entities.under(q, CURRENCIES)).map(({ id, handle, name, cover, value }) => ({ id, handle, name, cover, code: value.trim().toUpperCase() })).filter(c => c.code).sort((a, b) => a.name.localeCompare(b.name))), letters = async () => new Map((await currencies()).map(c => [c.id, c.code]));
  const zoneNames = () => memory.made('the time zones Mench knows', async () => { const at = await ids(); return at.timezones ? (await entities.under(q, at.timezones)).filter(z => zones.ok(z.value)).map(z => [z.value, z.name]) : []; });
  return { Refuse, list, order, brief, mine, one, money, act, among, runsSpace, changes, fixed, wrong, unsaid, count, reach, currencies, mates, coverOf };
};
module.exports.seat = seat;
