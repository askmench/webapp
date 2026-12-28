// App 3900242 on mench.com: Listings (@Listings), and its tab Editor (@ListingEditor): many listings changed at once, as a sheet.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A line is a listing, a column something its PMS keeps of it. Which listings: the ones whose settings the member may change (settable in portfolio.js), kept by a connection whose PMS takes such a
   change (`writes` of its adapter). What is changed goes the way every change to a PMS goes (record in apps/3900164.js): written on the ledger as its member's, sent, and read back from the PMS. Here it is
   only looked at, unless the member says so once they have read all of it (`confirmed`).

   The columns stand in parts, the choices of the menu @EditorParts, one shown at a time. Two are of a listing's own fields, its words and all else, and three are a kind of their own at the connection, with a
   None, Read, or Read and write each: its custom fields, its amenities and its tags. */
const mench = require('../ledger');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on the ledger
const { INCLUDE } = require('../ids'), { UNDER, names } = require('../ledgerorder');
const M = require('./3900164.pmsmodel'), { marksIn } = require('./3900164');
const MOST = require('../numbers')({ title: 'CharactersInTheTitleOfAListing', changes: 'ListingChangesAtOnce', body: ['LargestListingChangesInMB', 1048576] });
const N = Number, low = s => String(s || '').toLowerCase().replace(/^@/, '');
const OWN = 'Listings', PARTS = { words: OWN, numbers: OWN, custom: 'ListingCustomFields', amenities: 'Amenities', tags: 'ListingTags' };      // the kind each part is of, by what the page calls it (apps/3900242.menus.js)
const LIST = new Set(['Amenities', 'ListingTags']);           // those a listing has or has not

module.exports = ({ q, pub, pms, portfolio, born }) => {
  const E = pms.engine, signedIn = me => { if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };
  // Of the listings a member may change, those one of these connections keeps, each with the one it is changed through: their own, before one that is shared with them
  async function mine(me) {
    const got = await portfolio.edited(me); if (!got || got.none || !got.any) return { got, conns: [], rows: [] };
    const conns = await pms.editing(me), rows = got.listings.map(l => ({ ...l, c: conns.findIndex(c => l.keepers.includes(c.id)) })).filter(l => l.c >= 0);
    return { got, conns, rows };
  }
  // The fields of a part at one connection: [{ id, key, is, must }], the ones its PMS takes a change of; and for a list what is on it (`all`) and what each listing has (`on`)
  async function fieldsOf(c, part, objIds) {
    const kind = PARTS[part]; if (!(kind in c.perm) || c.perm[kind] === 'none') return { fields: [], on: new Map() };
    if (LIST.has(kind)) { const { all, on } = await E.optionsHeld(c.id, M.KINDS[kind].choice, objIds); return { fields: all.map(o => ({ ...o, key: '@' + o.id, is: 'marks' })), on }; }
    if (kind !== OWN) return { fields: (await E.fieldsHeld(c.id, kind)).map(f => ({ id: f.entity, key: '@' + f.entity, is: f.type === 'decimal' ? 'number' : f.type === 'date' ? 'date' : 'words' })) };
    const at = (await E.ids()).field; return { fields: c.fields.filter(f => (f.is === 'words') === (part === 'words') && at.get(f.key)).map(f => ({ ...f, id: N(at.get(f.key)) })) };
  }

  /* What the tab shows of one part: the connections (`perm` what each may do with this part, `can` whether the member changes it here); the columns, in the order of the ledger, and a custom field, an amenity
     or a tag by how many of these listings have it; and every listing, with what it holds (`v`, by column; of a list, the columns it has) where it is among those asked for (`genie`: on, off or either;
     `active`: active, inactive or either), and what of it waits to be sent, was refused, or asks which of two values stands (`w`) */
  async function page(me, { part = '', genie = '', active = '' } = {}) {
    signedIn(me);
    const at = Object.hasOwn(PARTS, part) ? part : 'words', kind = PARTS[at], { got, conns, rows } = await mine(me);
    if (!got) return { ok: true, ready: true, loading: true };
    if (!rows.length) return { ok: true, ready: true, none: !!got.none, may: !!got.any, part: at, connections: [], cols: [], rows: [] };
    const fits = l => (!genie || (genie === 'on') === !l.off) && (!active || (active === 'active') === !l.inactive), shown = rows.filter(fits), cols = new Map(), cells = new Map();
    for (const [i, c] of conns.entries()) {
      const its = shown.filter(l => l.c === i).map(l => l.id), { fields, on } = await fieldsOf(c, at, its), held = on ? null : await E.valuesHeld(c.id, its, fields.map(f => f.id));
      for (const f of fields) { const col = cols.get(f.id) || cols.set(f.id, { ...f, n: 0, by: [] }).get(f.id); col.by.push(i); }
      for (const id of its) { const v = on ? new Map([...(on.get(id) || [])].map(o => [o, 1])) : held.get(id) || new Map(); cells.set(id, v); for (const f of v.keys()) if (cols.has(f)) cols.get(f).n++; }
    }
    const ids = [...cols.keys()], said = new Map((ids.length ? await mench.entities(q, { id: ids }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(bio, '') AS about`) : []).map(u => [N(u.id), u])), place = kind === OWN ? await inOrder(ids) : new Map();
    const list = ids.filter(id => said.has(id)).sort((a, b) => (place.get(a) || 0) - (place.get(b) || 0) || (kind === OWN ? 0 : cols.get(b).n - cols.get(a).n) || names(said.get(a).name, said.get(b).name)), col = new Map(list.map((id, i) => [id, i]));
    const waits = new Map(); for (const c of conns) for (const w of (await pms.waitsOf(c.id)).filter(w => (w.part || OWN) === kind)) waits.set(w.obj, [...(waits.get(w.obj) || []), ...said$(w, id => col.get(id), await keysOf(at))]);
    return { ok: true, ready: true, may: true, part: at, kind, list: LIST.has(kind) || undefined, connections: conns.map(c => ({ h: c.handle, name: c.name, pms: c.pms, own: c.own, perm: c.perm[kind] || 'none', can: !!(c.can.get(kind) || {}).size, running: c.running })),
      cols: list.map(id => { const { key, is, must, n, by } = cols.get(id), u = said.get(id); return { k: key, h: u.handle, name: u.name, about: kind === OWN ? u.about : '', is, must: must || undefined, most: key === 'Title' ? MOST.title : undefined, n, by }; }),
      rows: rows.map(l => ({ h: l.h, t: l.t, up: l.up ? (rows.find(x => x.id === l.up) || {}).h : undefined, multi: l.multi, c: l.c, off: l.off, inactive: l.inactive, where: l.where,
        v: !cells.has(l.id) ? undefined : LIST.has(kind) ? [...cells.get(l.id).keys()].filter(id => col.has(id)).map(id => col.get(id)) : Object.fromEntries([...cells.get(l.id)].filter(([id]) => col.has(id)).map(([id, v]) => [col.get(id), v])), w: waits.get(l.id) })) };
  }
  // the place of each field in the profile of a listing, as the ledger orders it
  async function inOrder(ids) {
    const at = await born.idOf(q, M.KINDS[OWN].profiles[0]), rows = at && ids.length ? await mench.links(q, { entity_in: N(at), entity_out: ids, type: INCLUDE, alone: true }, 'l.entity_out AS id', UNDER('l')) : [];
    return new Map(rows.map((r, i) => [N(r.id), i + 1]));
  }
  const keysOf = async part => PARTS[part] === OWN ? (await E.ids()).field : new Map();
  // One such change, a line for each field of it that stands in a column: [{ k: the column, to, state, error, task }]
  const said$ = (w, col, at) => Object.entries(w.set).flatMap(([k, v]) => LIST.has(w.part) ? [...marksIn(v)].map(([id, comes]) => ({ k: col(id), to: comes ? 1 : 0 })) : [{ k: col(k[0] === '@' ? N(k.slice(1)) : N(at.get(k))), to: String(v) }])
    .filter(x => x.k !== undefined).map(x => ({ ...x, state: w.state, error: w.error || undefined, task: w.task || undefined }));

  // The changes of these listings that wait to be sent, that the PMS refused, or that ask which of two values stands (`task`), a line for each: what the page asks for while some are on their way, and what the
  // number beside the tab counts
  async function waiting(me) {
    signedIn(me);
    const { got, conns, rows } = await mine(me); if (!got) return { ok: true, loading: true };
    const at = new Map(rows.map(l => [l.id, l])), all = (await Promise.all(conns.map(c => pms.waitsOf(c.id)))).flat().filter(w => at.has(w.obj)), ids = await E.ids();
    const stuck = w => w.state !== 'waiting', of = w => LIST.has(w.part) ? [...marksIn(w.set[w.part]).keys()] : Object.keys(w.set).map(k => k[0] === '@' ? N(k.slice(1)) : N(ids.field.get(k))), bad = all.filter(stuck);
    const called = new Map((bad.length ? await mench.entities(q, { id: [...new Set(bad.flatMap(of))] }, `id, coalesce(nullif(name, ''), handle) AS name`) : []).map(u => [N(u.id), u.name]));
    return { ok: true, waits: all.map(w => ({ h: at.get(w.obj).h, p: w.part || OWN, state: w.state, n: of(w).length, ...(stuck(w) ? { t: at.get(w.obj).t, what: of(w).map(id => called.get(id)).filter(Boolean).join(', '), error: w.error || undefined, task: w.task || undefined } : {}) })) };
  }
  async function count(me) { if (me.viaKey) return 0; const r = await waiting(me); return r.loading ? null : r.waits.reduce((s, w) => s + w.n, 0); }

  /* { changes: [{ h: a listing, p: the kind a part is of, k: a column, to }], confirmed }: `to` is what it holds from now on, and of a list 1 where the listing has it and 0 where it has not. Each is looked at:
     what the connection holds now (`from`), and what does not fit (`no`). Nothing is written or sent until they are `confirmed` and all of them fit.
     { do: 'let', listings: [handles] }: what the PMS did not take of these is let go */
  async function act(site, me, body = {}) {
    signedIn(me);
    const { got, conns, rows } = await mine(me), at = new Map(rows.map(l => [low(l.h), l]));
    if (!got) throw new pub.Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const find = h => { const l = at.get(low(h)); if (!l || !conns[l.c].own) throw new pub.Refuse(Sx('SayThatIsNotAListingWhoseSettingsYouMayChange', "That is not {a listing} whose settings you may change")); return l; };
    if (body.do === 'let') { let n = 0; const list = (Array.isArray(body.listings) ? body.listings : []).slice(0, MOST.changes).map(find); for (const [i, c] of conns.entries()) n += await pms.letGo(site, me, c.id, list.filter(l => l.c === i).map(l => l.id)); return { ok: true, let: n }; }
    const asked = Array.isArray(body.changes) ? body.changes : [], groups = new Map(), ids = await E.ids();
    if (!asked.length) throw new pub.Say(Sx('SayThereIsNoChangeToSend', "There is no change to send"));
    if (asked.length > MOST.changes) throw new pub.Say(Sx('SayThatIsChangesAndAtMostGoAtOnceSendAPartOfThe5ivw', "That is {} changes, and at most {} go at once. Send a part of them first", asked.length, MOST.changes));
    for (const x of asked) {
      const l = find(x.h), kind = Object.values(PARTS).includes(x.p) ? x.p : '', of = LIST.has(kind), field = of ? N(ids.choice.get(M.KINDS[kind].choice)) : String(x.k)[0] === '@' ? N(String(x.k).slice(1)) : N(ids.field.get(String(x.k)));
      if (!kind || !field || (of && !/^@\d+$/.test(String(x.k)))) throw new pub.Say(Sx('SayUnknownAction', "Unknown action"));
      if (kind === 'Amenities' && l.up) throw new pub.Say(Sx('SayWhatItsMultiUnitSaysHoldsForIt3cvh', "{}: what its {multi-unit} says holds for it", l.t));
      const g = groups.get(l.c + ' ' + kind) || groups.set(l.c + ' ' + kind, { kind, things: new Map() }).get(l.c + ' ' + kind), list = g.things.get(l.id) || g.things.set(l.id, []).get(l.id);
      if (!of) list.push({ field, to: x.to, x }); else { const one = list[0] || (list[0] = { field, to: '', xs: [] }); one.to += (x.to ? ' +' : ' -') + x.k; one.xs.push(x); }
    }
    const called = new Map((await mench.entities(q, { id: [...new Set([...groups.values()].flatMap(g => [...g.things.values()].flat().map(i => i.field)))] }, `id, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), u.name]));
    for (const g of groups.values()) for (const list of g.things.values()) for (const it of list) it.name = called.get(it.field);
    const run = async dry => { const out = []; for (const g of groups.values()) out.push({ g, done: await pms.recordAll(me, g.things, g.kind === OWN ? '' : g.kind, dry) }); return out; };
    const looked = await run(true), says = [];
    for (const { g, done } of looked) for (const { id, set, from, nos } of done) for (const it of g.things.get(id)) {
      if (it.xs) { const now = marksIn(set[g.kind]); for (const x of it.xs) says.push({ h: x.h, p: x.p, k: x.k, to: x.to ? 1 : 0, same: !now.has(N(String(x.k).slice(1))) || undefined }); continue; }
      const key = it.x.k, no = (nos.find(n => n.field === it.field) || {}).no; says.push({ h: it.x.h, p: it.x.p, k: key, to: no ? String(it.to ?? '') : key in set ? set[key] : String(it.to ?? '').trim(), from: from[key], no, same: (!no && !(key in set)) || undefined });
    }
    const bad = says.filter(s => s.no).length, n = says.filter(s => !s.no && !s.same).length;
    if (body.confirmed !== true || bad) return { ok: true, sent: 0, bad, n, says };
    await run(false);
    return { ok: true, sent: n, says };
  }
  return { page, waiting, count, act, MOST };
};
module.exports.PARTS = PARTS;
