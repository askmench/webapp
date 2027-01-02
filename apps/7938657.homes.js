// App Page (@AppPage) on mench.com: the app whose page is a table of homes. What Mench is, in full: https://mench.com/about
'use strict';
/* Where the intent that says the page of an app names the homes Genie is on for as its list, the app is a table of them (7938657.list.js asks here), and has no code of its own. Custom Fields is one:

     @AppPage @CustomFields
     @AppEntities @GenieActivated                 a line for each of those homes its reader reads, a multi-unit before its units
     @AppColumns @PMSBedrooms, @Floor, @ListingCustomFields      what its PMS keeps of each: a field (of its license too), a custom field, one of a list of choices, or every custom field there is, the fullest first
     @AppColumns @Airbnb, @ListingChannels        how it stands on a channel, as Channels says it: one of them, or every one there is, a column each. That is read, and changed where the PMS has it

   A unit that says nothing itself shows what its multi-unit says (`up`), as whoever works by it is told. What a cell says from now on goes the way every change to a PMS goes, through the Editor of Listings (3900242.editor.js): whoever may not change it
   there may not here. What connections brought in is read by a member signed in on the site, never through a key: there are door codes among it.

     is(d), on()            whether the list of this page is the homes; the entity that stands for them
     page(me, d)            what 7938657.list.js gives of a page, and { homes: true, none, loading, progress }; a line also says { parent, shut: nothing of it is changed here }, a column { n: how many homes say something in it, as: what each PMS calls it },
                            and a cell { up: its multi-unit says it, at: when it was written }
     count(me), set(site, me, d, { of, key, to }), fields(me): what can be a column of one, as a new app asks for it */
const mench = require('../interactions'), { UNDER, titles } = require('../listorder'), M = require('./3900164.pmsmodel'), fromList = require('./3900164.named'), { KIND } = require('./4592');
const Sx = require('../say');
const { INCLUDE } = require('../ids'), N = Number, low = v => String(v || '').toLowerCase(), OWN = 'Listings', CUSTOM = 'ListingCustomFields', CHANNELS = 'ListingChannels', NUMERIC = ['decimal', 'percent'];
// the part of a listing a field is of, where it is one that is read by itself, such as its license
const partOf = k => (Object.entries(M.KINDS).find(([, x]) => x.as === 'part' && x.of === OWN && x.keys.includes(k)) || [OWN])[0], STANDS = { live: () => Sx('SayLive', "Live"), attention: () => Sx('SayNeedsAttention', "Needs attention"), off: () => Sx('SayNotLive', "Not live") };

/* engine, portfolio   what connections brought in, which homes of it somebody reads, and how each of them stands on the channels (3900164.pmsimport.js, 3900176.js: homesOn, exposure)
   editor              what changes a home at its PMS (3900242.editor.js)
   pages(me, kind, ids)  the page of a home at its PMS (listingPages, 3900164.js) */
module.exports = ({ q, born, engine, portfolio, editor, pages = async () => new Map(), Say, Refuse }) => {
  const on = async () => N(await born.idOf(q, 'GenieActivated').catch(() => 0)), is = async d => { const [its$, E] = await Promise.all([on(), engine.ids()]), its = [its$, N(E.kind.get(OWN))].filter(Boolean); return d.rows.some(x => x.sign === '@' && its.includes(N(x.id))); };
  const signedIn = me => { if (!me || me.viaKey) throw new Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };
  const ofOptions = async (choices, keepers) => (choices.length ? mench.links(q, { with: { u: 'entity_out' }, entity_in: choices, entity_creator: keepers, entity_type: INCLUDE, alone: true }, `DISTINCT l.entity_in AS of, u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`) : []);

  // The channels there are, each with how the homes stand on it: Map(its entity → { name, at: Map(the handle of a home → { state, page }) })
  async function channels(me) {
    const r = await portfolio.exposure(me), rows = r && r.channels ? [...r.rows, ...r.tucked] : [];
    return new Map(rows.length ? r.channels.filter(c => c.id).map(c => [N(c.id), { name: c.name, at: new Map(rows.map(x => [low(x.h), x.channels.find(k => k.name === c.name)]).filter(x => x[1])) }]) : []);
  }
  /* The columns it names, each once: { key, id, handle, name, of: the part of a listing it is of, k: what the Editor calls it, is: the type of its data, as, options: of a choice, on: of a channel, how each home stands there, every: the list that every one of was asked for } */
  async function columns(me, want, t) {
    const E = await engine.ids(), keyOf = new Map([...E.field].map(([k, id]) => [N(id), k])), choiceOf = new Map([...E.choice].map(([k, id]) => [N(id), k])), list = N(E.kind.get(CUSTOM)), asked = want.filter(c => c.sign === '@');
    const own = new Map(); for (const m of await engine.calledBy(CUSTOM, t.keepers)) { const as = own.get(m.id) || own.set(m.id, []).get(m.id), c = t.conns.find(x => x.ids.includes(m.by)); if (c && !as.some(x => x.conn === c.handle)) as.push({ conn: c.handle, name: m.name }); }
    const held = id => own.has(id) || keyOf.has(id) || choiceOf.has(id), every = asked.some(c => N(c.id) !== list && !held(N(c.id))) ? N(await born.idOf(q, CHANNELS).catch(() => 0)) : 0, on$ = every ? await channels(me) : new Map();
    const from = new Map(); for (const c of asked) for (const id of N(c.id) === list ? own.keys() : every && N(c.id) === every ? on$.keys() : [N(c.id)]) if (!from.has(id)) from.set(id, id === N(c.id) ? 0 : N(c.id));      // (each once, and the list it came by, where every one of a list is asked for)
    const ids = [...from.keys()].filter(id => held(id) || on$.has(id)), said = new Map(asked.map(c => [N(c.id), c.words])), [named, kinds, options] = ids.length ? await Promise.all([
      mench.entities(q, { id: ids }, `id, handle, coalesce(nullif(name, ''), handle) AS name`), mench.links(q, { entity_in: Object.keys(KIND).map(N), entity_out: ids, entity_type: INCLUDE, alone: true }, 'l.entity_in, l.entity_out', 'l.id'), ofOptions(ids.filter(id => choiceOf.has(id)), t.keepers)]) : [[], [], []];
    const at = new Map(named.map(u => [N(u.id), u])), type = new Map(kinds.map(l => [N(l.entity_out), KIND[N(l.entity_in)]]));
    return ids.filter(id => at.has(id)).map(id => { const u = at.get(id), pick = choiceOf.get(id); if (on$.has(id)) return { key: '@' + id, id, handle: u.handle, name: said.get(id) || on$.get(id).name, of: CHANNELS, k: '', is: 'text', on: on$.get(id).at, every: from.get(id) }; return { key: '@' + id, id, every: from.get(id), handle: u.handle, name: said.get(id) || u.name, of: pick && M.choiceOf.has(pick) ? OWN : pick || own.has(id) ? (pick ? pick : CUSTOM) : partOf(keyOf.get(id)), k: pick || (own.has(id) ? '@' + id : keyOf.get(id)), is: type.get(id) || 'text', as: own.get(id), pick,
      options: pick ? options.filter(o => N(o.of) === id).map(o => ({ id: N(o.id), name: o.name })).filter((o, i, all) => all.findIndex(x => x.id === o.id) === i).sort((a, b) => titles(a.name, b.name)) : undefined }; });
  }
  // what these homes say in these columns, the newest of each: Map(home → Map(column → { t, v, at }))
  async function values(t, cols) {
    const objs = [...new Set(t.rows.flatMap(x => [x.id, x.pid]).filter(Boolean))], out = new Map(objs.map(id => [id, new Map()])), plain = cols.filter(c => !c.pick && !c.on), picks = new Map(cols.filter(c => c.pick).flatMap(c => c.options.map(o => [o.id, { c, name: o.name }]))); if (!objs.length) return out; const E = await engine.ids(), where = { entity_out: objs, entity_creator: t.keepers };
    const [says, has] = await Promise.all([fromList.said(q, E.lists, plain.map(c => c.id), where), picks.size ? mench.links(q, { ...where, entity_in: [...picks.keys()], entity_type: INCLUDE, value: mench.NONE, alone: true }, 'l.id, l.entity_in, l.entity_out', 'l.id DESC') : []]), when = new Map(says.length + has.length ? (await mench.interactions(q, { id: [...says, ...has].map(l => N(l.id)) }, 'c.id, c.time')).map(c => [N(c.id), c.time]) : []);
    const number = new Set(plain.filter(c => NUMERIC.includes(c.is)).map(c => c.id));
    for (const l of says) { const its = out.get(l.obj), v = String(l.value ?? '').trim(); if (!its || its.has(l.field) || !v) continue; const x = number.has(l.field) && /^-?[\d,]+(\.\d+)?$/.test(v) ? N(v.replace(/,/g, '')) : NaN; its.set(l.field, { t: String(l.value), v: isNaN(x) ? undefined : x, to: /^https?:\/\/\S+$/.test(v) ? v : undefined, at: when.get(l.id) }); }
    for (const l of has) { const its = out.get(N(l.entity_out)), { c, name } = picks.get(N(l.entity_in)); if (!its) continue; const had = its.get(c.id); if (!had) its.set(c.id, { t: name, at: when.get(N(l.id)) }); else if (!had.t.split(', ').includes(name)) had.t += ', ' + name; }
    for (const c of cols) if (c.on) for (const x of t.rows) { const s = c.on.get(low(x.h)); if (s && STANDS[s.state]) out.get(x.id).set(c.id, { t: STANDS[s.state](), to: (s.page && s.page.url) || undefined }); }
    return out;
  }
  async function page(me, d) {
    signedIn(me); const t = await portfolio.homesOn(me), empty = { homes: true, columns: [], rows: [], total: 0 }; if (t.none || t.loading) return { ...empty, none: t.none, loading: t.loading, progress: t.progress };
    const cols = await columns(me, d.columns, t), [says, may, at] = await Promise.all([values(t, cols), editor.may(me), pages(me, cols.length && cols.every(c => c.of === CUSTOM) ? CUSTOM : OWN, t.rows.map(x => x.id)).catch(() => new Map())]), own = (x, c) => (says.get(x.id) || new Map()).get(c.id);
    const n = new Map(cols.map(c => [c.id, t.rows.filter(x => own(x, c)).length])), runs = []; for (const c of cols) { const last = runs[runs.length - 1]; if (c.every && last && last[0].every === c.every) last.push(c); else runs.push([c]); } const list = runs.flatMap(r => r.sort((a, b) => n.get(b.id) - n.get(a.id) || titles(a.name, b.name)));      // (of every one of a list, such as the custom fields, the fullest is first; those that are named stand as they were named)
    return { homes: true, columns: [{ key: 'title', name: Sx('SayListing', "{Listing}"), how: 'title' }, { key: 'pms', name: Sx('SayPMSURL6veg', "{PMS} URL"), how: 'link' },
      ...list.map(c => ({ key: c.key, name: c.name, h: c.handle, n: n.get(c.id), as: c.as && c.as.length ? c.as : undefined, how: c.pick || c.on ? 'entity' : NUMERIC.includes(c.is) ? 'number' : 'said', edit: !c.pick && !c.on && [...may.values()].some(kinds => kinds.has(c.of)) ? { how: 'says', is: c.is } : undefined }))],
    rows: t.rows.map(x => { const pg = at.get(x.id), its = may.get(x.h), up = x.pid && says.get(x.pid); return { id: x.id, h: x.h, href: '/@' + x.h, title: x.t, parent: x.parent || undefined, multi: x.multi, src: x.src, shut: its && its.size ? undefined : true,
      cells: [{ t: x.t }, pg ? { to: pg.url, tip: pg.pms } : null, ...list.map(c => own(x, c) || (up && up.get(c.id) ? { ...up.get(c.id), up: true } : null))] }; }), total: t.rows.length };
  }
  const count = async me => { if (!me || me.viaKey) return null; const t = await portfolio.homesOn(me); return t.loading ? null : t.rows.length; };
  /* A cell says something else: it is sent to the PMS of that home and read back from it, as from the Editor of Listings */
  async function set(site, me, d, { of, key, to }) {
    signedIn(me); const t = await portfolio.homesOn(me), h = String(of || '').replace(/^@/, '').toLowerCase(), [c] = (await columns(me, d.columns, t)).filter(x => x.key === key); if (!c || c.pick || c.on || !t.rows.some(x => x.h.toLowerCase() === h)) throw new Say(Sx('SayThatIsNoLongerThere', "That is no longer there"));
    const r = await editor.act(site, me, { changes: [{ h, p: c.of, k: c.k, to: String(to ?? '') }], confirmed: true }), no = (r.says || []).find(x => x.no); if (no) throw new Say(no.no); return { ok: true, sent: r.sent, interactions: r.sent };
  }
  /** What can be a column of such a table: what the page of a listing holds, in its order, what its license says, each channel, and each custom field, the one most homes say something in first */
  async function fields(me) {
    signedIn(me); const t = await portfolio.homesOn(me); if (t.loading) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment")); const E = await engine.ids(), at = N(await born.idOf(q, 'ListingContent').catch(() => 0)), list = N(E.kind.get(CUSTOM)), such = id => ({ sign: '@', id: N(id), words: '' }), more = [...M.KINDS.PMSLicenses.keys.map(k => E.field.get(k)), await born.idOf(q, CHANNELS).catch(() => 0), list].filter(Boolean).map(such);
    const content = at ? (await mench.links(q, { entity_in: at, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'l.entity_out AS id', UNDER('l'))).map(r => such(r.id)) : [], cols = t.none ? [] : await columns(me, [...content, ...more], t), says = await values(t, cols), n = c => t.rows.filter(x => (says.get(x.id) || new Map()).has(c.id)).length;
    return { ok: true, total: t.rows.length, fields: cols.map(c => ({ handle: c.handle, name: c.name, how: c.pick || c.on ? 'picks' : 'says', n: n(c), own: c.of === CUSTOM })).filter(c => c.n).sort((a, b) => Number(a.own) - Number(b.own) || (a.own ? b.n - a.n || titles(a.name, b.name) : 0)).map(({ own, ...c }) => c) };
  }
  return { is, on, page, count, set, fields };
};
