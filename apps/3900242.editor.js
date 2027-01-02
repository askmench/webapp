// App 3900242 on mench.com: Listings (@Listings), and its tab Editor (@ListingEditor): many listings changed at once, a sheet for each part of it.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A line is a listing, a column something its PMS keeps of it. Which listings: the ones whose settings the member may change (settable in apps/3900176.js), kept by a connection whose PMS takes such a
   change (`writes` of its adapter). Of a connection somebody else made that is whoever runs a space it is shared with, and whoever is in one and was given the key action @MayChangeListings; with @MayChangeListingContent what its page says alone, with @MayChangeListingFields its custom fields. What is changed goes the way every change to a PMS goes (record in apps/3900164.js): written on Mench as its member's, sent, and read back from the PMS. Here it is
   only looked at, unless the member saves it (`confirmed`).

   The sheets are the choices of the menu @EditorParts, one shown at a time. Content, Financials, Property and Check-in hold fields of the listing itself, each the ones that stand under it on Mench:

     Content         a listing's own fields: which, and in which order, is what stands under @ListingContent. One its PMS takes no change of is shown and not typed in
     Checklist       what a listing has or has not: its amenities, then its tags
     Custom fields   what whoever runs it added to its PMS

   The last two are kinds of their own at a connection, with a None, Read, or Read and write each: its custom fields, its amenities and its tags. */
const mench = require('../interactions');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on Mench
const { INCLUDE } = require('../ids'), { UNDER, names } = require('../listorder');
const M = require('./3900164.pmsmodel'), { marksIn } = require('./3900164');
const MOST = require('../numbers')({ title: 'CharactersInTheTitleOfAListing', changes: 'ListingChangesAtOnce', body: ['LargestListingChangesInMB', 1048576] });
const N = Number, low = s => String(s || '').toLowerCase().replace(/^@/, '');
const OWN = 'Listings', SHEETS = require('./3900242.menus').EditorParts, LISTED = { checklist: ['Amenities', 'ListingTags'], custom: ['ListingCustomFields'] };
// the kinds each sheet is of, by what the page calls it (apps/3900242.menus.js): the checklist and the custom fields are kinds of their own, and every other sheet holds fields of the listing itself, the ones that stand under its choice of @EditorParts
const PARTS = Object.fromEntries(Object.keys(SHEETS).filter(k => k !== '_').map(k => [k, LISTED[k] || [OWN]])), KINDS = [...new Set(Object.values(PARTS).flat())], FIRST = Object.keys(PARTS)[0];
const { shut, stance } = require('../rights'), RIGHTS = { [OWN]: ['MayChangeListingContent', 'MayChangeListings'], ListingCustomFields: ['MayChangeListingFields', 'MayChangeListings'], all: ['MayChangeListings'] };      // what each part takes of whoever did not make the connection, the smaller first
const LIST = new Set(PARTS.checklist);                        // those a listing has or has not

module.exports = ({ q, pub, pms, portfolio, born, live = null }) => {
  const E = pms.engine, signedIn = me => { if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };
  // The listings a member changes here, each with the connection it is changed through: their own, before one that is shared with them. They may change its settings, or were lent what somebody else's connection keeps of it. `rest`: the others they read
  async function mine(me) {
    const got = await portfolio.edited(me); if (!got || got.none) return { got, conns: [], rows: [], rest: [] };
    const conns = await pms.editing(me), by = (l, may) => conns.findIndex(c => (!may || c.may) && l.keepers.includes(c.id)), all = got.listings.map(l => ({ ...l, c: by(l, true) < 0 ? by(l) : by(l, true) })), its = l => l.may || (l.c >= 0 && conns[l.c].lent.length > 0), rows = all.filter(l => l.c >= 0 && its(l));
    return { got: { ...got, any: got.any || rows.length > 0 }, conns, rows, rest: all.filter(l => !its(l)) };
  }
  // The columns of a sheet of the listing's own fields: the fields and the choices of a listing that stand under its choice of @EditorParts (@ListingContent), in Mench's order; where none stands under the first, the fields these connections take a change of
  async function contentOf(conns, part) {
    const { field, choice } = await E.ids(), keys = new Map([...field, ...choice].map(([k, id]) => [N(id), k])), at = await born.idOf(q, SHEETS[part]).catch(() => 0);
    const list = (at ? await mench.links(q, { entity_in: N(at), entity_type: INCLUDE, alone: true }, 'l.entity_out AS id', UNDER('l')) : []).map(r => ({ id: N(r.id), key: keys.get(N(r.id)) })).filter(f => f.key);
    return list.length || part !== FIRST ? list : [...new Set(conns.flatMap(c => c.fields.map(f => f.key)))].filter(k => field.get(k)).map(key => ({ id: N(field.get(key)), key }));
  }
  /* The columns of a kind at one connection, and what each of these listings holds in them: { fields: [{ id, key, is, must, ro }], held: a listing → { a column → what it says; of a list, 1 where it has it } }. `ro`: its PMS takes no
     change of it. A choice (its property type) is said by what was chosen */
  async function fieldsOf(c, kind, objIds, content) {
    if (!(kind in c.perm) || c.perm[kind] === 'none') return { fields: [], held: new Map() };
    const is = type => type === 'decimal' ? 'number' : type === 'date' ? 'date' : 'words', values = fields => E.valuesHeld(c.id, objIds, fields.map(f => f.id));
    if (LIST.has(kind)) { const { all, on } = await E.optionsHeld(c.id, M.KINDS[kind].choice, objIds); return { fields: all.map(o => ({ id: o.id, key: '@' + o.id, is: 'marks' })), held: new Map([...on].map(([id, has]) => [id, new Map([...has].map(x => [x, 1]))])) }; }
    if (kind !== OWN) { const fields = (await E.fieldsHeld(c.id, kind)).map(f => ({ id: f.entity, key: '@' + f.entity, is: is(f.type) })); return { fields, held: await values(fields) }; }
    const takes = new Map(c.fields.map(f => [f.key, f])), chosen = f => M.choiceOf.has(f.key), fields = content.map(f => ({ ...(takes.get(f.key) || { is: is((M.fieldOf.get(f.key) || {}).type), ro: true }), ...f })), held = await values(fields.filter(f => !chosen(f)));
    for (const f of fields.filter(chosen)) { const { all, on } = await E.optionsHeld(c.id, f.key, objIds), name = new Map(all.map(o => [o.id, o.name])); for (const [id, has] of on) (held.get(id) || held.set(id, new Map()).get(id)).set(f.id, [...has].map(x => name.get(x)).join(', ')); }
    return { fields, held };
  }

  /* What the tab shows of one sheet: the connections (`perm` what each may do with a kind, `can` the kinds the member changes here); the columns, each with its kind (`p`), Content in the order of Mench, and a custom field, an
     amenity or a tag by how many of these listings have it; and every listing, with what it holds (`v`, by column; of the Checklist, the columns it has) where it is among those asked for (`genie`: on, off or either;
     `active`: active, inactive or either), and what of it waits to be sent, was refused, or asks which of two values stands (`w`) */
  async function page(me, { part = '', genie = '', active = '' } = {}) {
    signedIn(me);
    const at = Object.hasOwn(PARTS, part) ? part : FIRST, kinds = PARTS[at], lists = kinds.every(k => LIST.has(k)), own = kinds[0] === OWN, { got, conns, rows } = await mine(me);
    if (!got) return { ok: true, ready: true, loading: true };
    if (!rows.length) return { ok: true, ready: true, none: !!got.none, may: !!got.any, part: at, connections: [], cols: [], rows: [] };
    const fits = l => (!genie || (genie === 'on') === !l.off) && (!active || (active === 'active') === !l.inactive), shown = rows.filter(fits), cols = new Map(), cells = new Map(), content = own ? await contentOf(conns, at) : [];
    for (const [i, c] of conns.entries()) for (const kind of kinds) {
      const its = shown.filter(l => l.c === i).map(l => l.id), { fields, held } = await fieldsOf(c, kind, its, content);
      for (const f of fields) { const col = cols.get(f.id) || cols.set(f.id, { ...f, p: kind, n: 0, by: [] }).get(f.id); col.by.push(i); if (!f.ro) delete col.ro; }
      for (const id of its) { const all = cells.get(id) || cells.set(id, new Map()).get(id); for (const [f, v] of held.get(id) || []) if (cols.has(f)) { all.set(f, v); cols.get(f).n++; } }
    }
    const ids = [...cols.keys()], said = new Map((ids.length ? await mench.entities(q, { id: ids }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(bio, '') AS about`) : []).map(u => [N(u.id), u])), of = id => cols.get(id), first = new Map(ids.map((id, i) => [id, i]));
    const list = ids.filter(id => said.has(id)).sort((a, b) => kinds.indexOf(of(a).p) - kinds.indexOf(of(b).p) || (own ? first.get(a) - first.get(b) : of(b).n - of(a).n || names(said.get(a).name, said.get(b).name))), col = new Map(list.map((id, i) => [id, i]));
    const waits = new Map(), key = own ? (await E.ids()).field : new Map(); for (const c of conns) for (const w of (await pms.waitsOf(c.id)).filter(w => kinds.includes(w.part || OWN))) waits.set(w.obj, [...(waits.get(w.obj) || []), ...said$(w, id => col.get(id), key)]);
    return { ok: true, ready: true, may: true, part: at, connections: conns.map(c => ({ h: c.handle, name: c.name, pms: c.pms, own: c.own, may: c.may, running: c.running, perm: Object.fromEntries(kinds.map(k => [k, c.perm[k] || 'none'])), can: kinds.filter(k => (c.can.get(k) || {}).size), lent: c.own ? undefined : kinds.filter(k => c.lent.includes(k)) })),
      kinds: await calledOf(kinds.filter(k => k !== OWN)),
      cols: list.map(id => { const { key, p, is, must, ro, n, by } = of(id), u = said.get(id); return { k: key, p, e: id, h: u.handle, name: u.name, about: p === OWN ? u.about : '', is, must: must || undefined, ro, most: key === 'Title' ? MOST.title : undefined, n, by }; }),
      rows: rows.map(l => ({ h: l.h, t: l.t, up: l.up ? (rows.find(x => x.id === l.up) || {}).h : undefined, multi: l.multi, c: l.c, off: l.off, inactive: l.inactive, where: l.where,
        v: !cells.has(l.id) ? undefined : lists ? [...cells.get(l.id).keys()].filter(id => col.has(id)).map(id => col.get(id)) : Object.fromEntries([...cells.get(l.id)].filter(([id]) => col.has(id)).map(([id, v]) => [col.get(id), v])), w: waits.get(l.id) })) };
  }
  /* The same, as whoever has it open asks for it (apps/13790.live.js): whole, or what is new since the mark they have. A line is known by its listing. Where there is nothing to change yet it is asked afresh each time */
  const open = (me, { part = '', genie = '', active = '', since, wait, gone } = {}) => {
    signedIn(me); const what = { part: Object.hasOwn(PARTS, part) ? part : FIRST, genie: ['on', 'off'].includes(genie) ? genie : '', active: ['active', 'inactive'].includes(active) ? active : '' };
    return !live ? page(me, what) : live.open(['editor', me.id, ...Object.values(what), stance(me, Object.values(RIGHTS).flat())].join(' '), () => page(me, what), { id: r => r.h, keeps: s => s.rows.length > 0, since, wait, gone });
  };
  // what these kinds are called: a kind → its name
  const calledOf = async kinds => { const at = (await E.ids()).kind, said = new Map((await mench.entities(q, { id: kinds.map(k => N(at.get(k))).filter(Boolean) }, `id, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), u.name])); return Object.fromEntries(kinds.map(k => [k, said.get(N(at.get(k))) || k])); };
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
  /** What of each listing this member may change, by its handle: the kinds its PMS takes a change of, and they were given. For a table of homes (apps/7938657.homes.js) @returns {Promise<Map<string, Set<string>>>} */
  async function may(me) { const { conns, rows } = me && !me.viaKey ? await mine(me) : { conns: [], rows: [] }; return new Map(rows.map(l => [l.h, new Set(KINDS.filter(k => (conns[l.c].can.get(k) || {}).size && (conns[l.c].own || conns[l.c].lent.includes(k))))])); }
  async function count(me) { if (me.viaKey) return 0; const r = await waiting(me); return r.loading ? null : r.waits.reduce((s, w) => s + w.n, 0); }

  /* { changes: [{ h: a listing, p: the kind a part is of, k: a column, to }], confirmed }: `to` is what it holds from now on, and of a list 1 where the listing has it and 0 where it has not. Each is looked at:
     what the connection holds now (`from`), and what does not fit (`no`). Nothing is written or sent until they are `confirmed` and all of them fit.
     { do: 'let', listings: [handles] }: what the PMS did not take of these is let go */
  async function act(site, me, body = {}) {
    signedIn(me);
    const { got, conns, rows, rest } = await mine(me), at = new Map(rows.map(l => [low(l.h), l]));
    if (!got) throw new pub.Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    // (one they read, and may not change: what they lack is said of the part that is changed, in the spaces it is in)
    const NO = () => Sx('SayThatIsNotAListingWhoseSettingsYouMayChange', "That is not {a listing} whose settings you may change"), find = (h, kind = OWN) => { const l = at.get(low(h)), c = l && conns[l.c]; if (c && (c.own || c.lent.includes(kind))) return l; const x = l || rest.find(y => low(y.h) === low(h)); throw new pub.Refuse(x ? shut(me, RIGHTS[kind] || RIGHTS.all, x.in, NO()) : NO()); };
    if (body.do === 'let') { let n = 0; const list = (Array.isArray(body.listings) ? body.listings : []).slice(0, MOST.changes).map(h => at.get(low(h))).filter(Boolean); for (const [i, c] of conns.entries()) n += await pms.letGo(site, me, c.id, list.filter(l => l.c === i).map(l => l.id)); return { ok: true, let: n }; }
    const asked = Array.isArray(body.changes) ? body.changes : [], groups = new Map(), ids = await E.ids();
    if (!asked.length) throw new pub.Say(Sx('SayThereIsNoChangeToSend', "There is no change to send"));
    if (asked.length > MOST.changes) throw new pub.Say(Sx('SayThatIsChangesAndAtMostGoAtOnceSendAPartOfThe5ivw', "That is {} changes, and at most {} go at once. Send a part of them first", asked.length, MOST.changes));
    for (const x of asked) {
      const kind = KINDS.includes(x.p) ? x.p : '', l = find(x.h, kind || OWN), of = LIST.has(kind), field = of ? N(ids.choice.get(M.KINDS[kind].choice)) : String(x.k)[0] === '@' ? N(String(x.k).slice(1)) : N(ids.field.get(String(x.k)));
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
  return { page, open, waiting, count, may, act, MOST };
};
module.exports.PARTS = PARTS;
