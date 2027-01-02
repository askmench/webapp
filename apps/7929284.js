// App 7929284 on mench.com: Inventory (@Inventory): what every listing has in stock. A tab of Operations.
// What Mench is, in full: https://mench.com/about
'use strict';
/* An item is an entity of its own, under @InventoryItems, made the first time somebody keeps track of it. Two links tie it to a listing, both of the one type Include:

     the item -> the listing       it is kept track of there. Its value: how many there should be (none where nobody said)
     the listing -> the item       how many there are. Its value: the number, written by whoever counted, when they counted

   A change writes the new link over the old one, so every number there ever was stays on Mench, with who counted it. Taking an item out of a listing takes back both.
   Nobody but this app writes such a link, and it asks who may first: so one counts whoever wrote it, and still does once they have left.

   Who sets it: whoever reads a listing sees what it has. Whoever made the connection that brought it in and whoever runs a space it is shared with (portfolio.stock), or was given that there (@MaySetStock, rights.js), say what is kept
   track of there and how many there should be, change the numbers, and ask for a check. Listings that are mapped as one rental (homesOf, apps/3900242.js) are one home here with one inventory, whichever of them the links stand on; the
   newest link says. A multi-unit has none, only its units have.

   Who checks it: whoever may ask something for a home (apps/3900242.homes.js), as for a repair or for supplies, once something was set there; they need to read no listing for it. What they send is one intent of theirs, a report
   like the others, and a task of whoever runs the project that looks after the home: it references @InventoryReport, the home, and each item with how many there are and how many there should be (@BathTowels 3/6), and
   its title says how it stands. Where everything is there it is finished as it is sent; where something is short it is pending, until somebody has seen to it. The numbers of the home are then what they counted.

   A check can be asked for as well: a task (apps/3897375.js) for each listing, in a space its connection is shared with, given to somebody there, that references @InventoryReport and the listing, and no item. Whoever
   may set the state of that task counts: what the form shows, and that the numbers they send stand, rests on the right of who asked. The report they send answers it, and it is finished. Whoever checks a home they
   were asked to answers the task, wherever they begin. */
const mench = require('../interactions'), { picture } = require('./3898679.pictures');
const { may, inside, noKey } = require('../rights'), SETS = 'MaySetStock';
const together = require('../together'), { homesOf, headsOf } = require('./3900242'), spaces = require('../spaces');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on Mench
const { INCLUDE, REMOVAL, ENTITY, REPLY, MENTION } = require('../ids'), given = require('../given');
const N = Number, low = s => String(s || '').toLowerCase().replace(/^[@#]/, ''), LIST = 'InventoryItems', REPORT = 'InventoryReport';
const MOST = require('../numbers')({ note: 'CharactersInAMessage', items: 'ItemsOfOneListing', asked: 'InventoryReportsAskedForAtOnce', count: 'LargestCountOfAnItem', name: 'CharactersInTheNameOfAnItem', shown: 'InventoryReportsShown' });

// A number as somebody types it ("12", "1,200", "0.5"): null where nothing is said, undefined where it is no number
const numberOf = v => { const t = String(v ?? '').replace(/[\s,]/g, ''); return !t ? null : /^\d{1,7}(\.\d{1,2})?$/.test(t) && N(t) <= MOST.count ? N(t) : undefined; };
// A name in one line, of words alone: a sign before it would make a reference of it
const nameOf = v => String(v || '').replace(/\s+/g, ' ').trim().replace(/^[@#]+/, '').trim();
// a listing's name in a text that is written as an intent: it names nobody and makes no intent
const inert = v => String(v || '').replace(/\s+/g, ' ').trim().replace(/([@#])(?=[A-Za-z0-9_])/g, '$1​');

/* `homes`: the homes a member may ask something for (apps/3900242.homes.js); `write`: an intent as its member writes one; `asks`: what the form of a check asks, in the words of the tree of intents it is (apps/6016312.trees.js) */
module.exports = ({ q, pool, pub, portfolio, homes: places, tasks, born, freeHandle, write, asks = async () => undefined, iconFor = () => ({ icon: '' }), log = () => {} }) => {
  async function ids() { const at = await born.idsOf(q, [LIST, REPORT, 'Listings', 'todo']), out = { list: N(at[low(LIST)]) || 0, report: N(at[low(REPORT)]) || 0, kind: N(at.listings) || 0, todo: N(at.todo) || 0 }; return out.list && out.report ? out : null; }      // (kind: what every listing stands under)
  const signedIn = me => { if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };

  /* What this member reads: { got, homes }, null while their listings are still being read. A home: `of` its listings, `top` the ones it is known by, `on` the one a new link is written on, `may` whether
     they change it, `items`: Map(item → { should, now, at, by, links: [ids], counts: [ids] }), what the newest of each kind says and every link that says it */
  async function read(me, at, wait) {
    const got = await portfolio.stock(me, { wait }); if (!got) return null;
    if (got.none) return { got, homes: [], home: new Map() };
    const homes = homesOf(got.listings.filter((/** @type {any} */ l) => !l.waits), got.ties).map(of => ({ of, top: headsOf(of), on: (headsOf(of).find(l => !l.multi) || of.find(l => !l.multi) || {}).id || 0, may: of.every(l => l.may), items: new Map() })).filter(x => x.on);
    return { got, homes, home: await fill(homes, at) };
  }
  // What stands in some homes ({ of: their listings, items }), into `items`: Map(a listing → its home)
  async function fill(homes, at) {
    const home = new Map(homes.flatMap(x => x.of.map(l => [l.id, x]))), mine = [...home.keys()], ITEMS = `(SELECT i.entity_out FROM mench.active_links i WHERE i.entity_in = $2 AND i.entity_type = ${INCLUDE} AND i.entity_out IS NOT NULL AND i.intent_in IS NULL AND i.intent_out IS NULL)`;
    const rows = mine.length ? await q(`SELECT l.id, l.entity_in, l.entity_out, l.entity_creator AS creator, l.value, c.time FROM mench.active_links l JOIN mench.interactions c ON c.id = l.id WHERE l.entity_type = ${INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL
      AND ((l.entity_out = ANY($1::bigint[]) AND l.entity_in IN ${ITEMS}) OR (l.entity_in = ANY($1::bigint[]) AND l.entity_out IN ${ITEMS})) ORDER BY l.id`, [mine, at.list]) : [];
    const of = (x, item) => x.items.get(item) || x.items.set(item, { should: null, now: null, at: null, by: 0, links: [], counts: [] }).get(item);
    for (const r of rows) if (home.has(N(r.entity_out))) { const i = of(home.get(N(r.entity_out)), N(r.entity_in)); i.links.push(N(r.id)); i.should = numberOf(r.value) ?? null; }
    for (const r of rows) if (home.has(N(r.entity_in))) { const i = of(home.get(N(r.entity_in)), N(r.entity_out)); i.counts.push(N(r.id)); Object.assign(i, { now: numberOf(r.value) ?? null, at: r.time, by: N(r.creator) }); }
    for (const x of homes) for (const [item, i] of x.items) if (!i.links.length) x.items.delete(item);      // (counted once, and kept track of no more)
    return home;
  }
  // The homes a member may check: those they may ask something for in which something was set, [{ h, t, at: the projects that look after it, of, on, items }], null while the listings are being read
  async function theirs(me, at) {
    const got = await places.of(me); if (!got) return null;
    const all = got.rows.map(r => ({ h: r.h, t: r.t, at: r.at, of: r.all, on: r.id, items: new Map() })); await fill(all, at); return all.filter(x => x.items.size);
  }
  const itemsOf = (x, faces) => [...x.items].map(([id, i]) => { const u = faces.get(id); return u && { h: u.h, name: u.name, cover: u.cover, should: i.should, now: i.now, at: i.at || undefined }; }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
  const facesOf = async list => new Map((list.length ? await mench.entities(q, { id: [...new Set(list.map(N))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, entity_creator AS creator`) : []).map(u => [N(u.id), { h: u.handle, name: u.name, cover: u.cover, by: N(u.creator) }]));
  const face = u => (u ? { handle: u.h, name: u.name, cover: u.cover } : null);

  // The items a member may put in a listing: the ones in a home they change, and the ones they made that are in none yet
  async function known(me, at, homes) {
    const theirs = (await mench.links(q, { with: { u: 'entity_out' }, entity_in: at.list, entity_type: INCLUDE, 'u.entity_creator': me.id, alone: true }, 'u.id')).map(r => N(r.id));
    return facesOf([...theirs, ...homes.filter(x => x.may).flatMap(x => [...x.items.keys()])]);
  }
  // Who can be asked to count in a home: everybody in the spaces its connections are shared with, and in the ones under those: Map(member → the space the task is kept to)
  function askable(p, how, x) { const out = new Map(); for (const id of [...new Set(x.of.flatMap(l => l.in))]) if (p.byId.has(id) && (how.opens.has(id) || how.runs.has(id))) for (const who of spaces.everyone(p, id).keys()) if (!out.has(who)) out.set(who, id); return out; }

  /* The reports this member may read, the newest first: tasks that reference @InventoryReport, each with the listing it is of, how it stands and who has it. One that says how many there are of something was made (`made`, by its
     author, with `counts` and in `short` how many are too few); one that says none asks somebody for one, and once that was made it is told by the one that answers it (`answered`) */
  async function reports(me, at, home = new Map(), only = '') {
    const list = await tasks.naming(me, [at.report], MOST.shown, only), ids$ = list.map(t => t.id), said = new Map(ids$.map(id => [id, []])); if (!list.length) return [];
    for (const l of await mench.links(q, { intent_in: ids$, entity_type: MENTION, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, entity_in, value', 'id')) said.get(N(l.intent_in)).push({ u: N(l.entity_in), v: l.value });
    const named = [...new Set([...said.values()].flat().map(x => x.u))], under = async kind => new Set((await mench.links(q, { entity_in: kind, entity_type: INCLUDE, entity_out: named, alone: true }, 'entity_out')).map(l => N(l.entity_out))), items = await under(at.list), listings = await under(at.kind), who = await facesOf([...items, ...listings]);
    const answered = new Set((await mench.links(q, { entity_type: REPLY, intent_out: ids$, intent_in: ids$ }, 'intent_out')).map(l => N(l.intent_out)));
    return list.map(t => { const L = said.get(t.id), of = (L.find(x => listings.has(x.u)) || {}).u, x = home.get(of), l = x ? x.top[0] : null, counts = L.filter(y => items.has(y.u) && y.v !== null).map(y => { const [n, should] = String(y.v).split('/').map(numberOf), i = who.get(y.u); return { h: i.h, name: i.name, cover: i.cover, n: n ?? null, should: should ?? null }; });
      return { task: t.hashtag, listing: l ? l.h : (who.get(of) || {}).h || '', t: l ? l.t : (who.get(of) || {}).name || '', title: t.title, people: t.people, author: t.author, due: t.due, space: t.space || undefined, state: t.state, done: t.done, at: t.time, since: t.stateAt || undefined, mine: t.forMe, can: t.on || undefined,
        made: counts.length > 0 || undefined, counts: counts.length ? counts : undefined, short: counts.filter(tooFew).length || undefined, answered: answered.has(t.id) || undefined }; });
  }
  // those that are listed: one that asked for a report that was made is told by that one
  const listed = all => all.filter(r => r.made || !(r.done && r.answered)), tooFew = c => c.should !== null && c.n !== null && c.n < c.should;
  /* What there is to check, for a member who may read no listing: { sets: the homes they may check (theirs), form: what the form asks, reports: every one they may read }. A home is called by its nickname where they look after
     it, whether or not they read its listing */
  async function toCheck(me, at, home) {
    const named = new Map([...((await places.of(me)) || { rows: [] }).rows.flatMap(x => x.all.map(l => [l.id, { top: [{ h: x.h, t: x.t }] }])), ...home]), [sets, all, form] = await Promise.all([theirs(me, at), reports(me, at, named), asks(me)]);
    return { sets, form, reports: listed(all) };
  }

  // GET /api/inventory: every home this member reads with what it has, the items they may use, what there is to check and was checked, and who can be asked for a check
  async function page(me) {
    signedIn(me);
    const at = await ids(); if (!at) return { ok: true, ready: false };
    const all = await read(me, at); if (!all) return { ok: true, ready: true, loading: true };
    const { homes, home } = all, may = homes.some(x => x.may), check = await toCheck(me, at, home); if (!homes.length && !check.sets) return { ok: true, ready: true, loading: true };
    const can = new Set((check.sets || []).flatMap(x => x.of.map(l => l.id))), items = await known(me, at, homes), p = await spaces.now(), how = await spaces.of(me);
    const ask = may ? new Set(homes.filter(x => x.may).flatMap(x => [...askable(p, how, x).keys()])) : new Set(), faces = await facesOf([...homes.flatMap(x => [...x.items].flatMap(([id, i]) => [id, i.by])), ...ask].filter(Boolean)), of = id => items.get(id) || faces.get(id);
    return { ok: true, ready: true, reads: homes.length > 0, may, none: !homes.length || undefined, items: [...new Set([...items.keys(), ...homes.flatMap(x => [...x.items.keys()])])].map(id => { const u = of(id); return u && { h: u.h, name: u.name, cover: u.cover }; }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name)),
      homes: homes.map(x => { const [l] = x.top, up = l.up && !x.of.some(o => o.id === l.up) ? all.got.listings.find(o => o.id === l.up) : null;
        return { h: l.h, t: l.t, up: up ? up.t : '', with: x.top.length > 1 ? x.top.slice(1).map(o => o.t) : undefined, off: x.of.every(o => o.off) || undefined, inactive: x.of.every(o => o.inactive) || undefined, may: x.may || undefined, check: x.of.some(o => can.has(o.id)) || undefined,
          items: [...x.items].map(([id, i]) => ({ i: (of(id) || {}).h, should: i.should, now: i.now, at: i.at || undefined, by: (faces.get(i.by) || {}).name })).filter(i => i.i) }; }),
      sets: check.sets ? check.sets.length : undefined, form: check.form, reports: check.reports, people: [...ask].map(id => face(faces.get(id))).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name)) };
  }
  // How many reports are still open, for the number beside the tab and the one beside Operations: those that were asked for and are not made yet, and those where something is short that nobody has seen to
  async function open(me) { const at = me.viaKey ? null : await ids(); return at ? listed(await reports(me, at)).filter(r => !r.done).length : 0; }
  // The number beside the tab: the same; null where nothing is kept track of in any home this member reads or may check and no report is open, or while the listings are being read: then the tab is out of sight (WHILE_ANY, page/start.js)
  async function count(me) {
    const at = me.viaKey ? null : await ids(); if (!at) return null; const n = await open(me); if (n) return n;
    const [all, mine] = await Promise.all([read(me, at, 3000), theirs(me, at)]); return [...(all ? all.homes : []), ...(mine || [])].some(x => x.items.size) ? 0 : null;
  }
  // The homes a check can be of, by the number apps/3900242.homes.js knows each by: what its form finds one among
  const sets = async me => { const at = me && !me.viaKey ? await ids() : null, all = at && await theirs(me, at); return new Set((all || []).map(x => x.on)); };
  // May this member check this home (apps/3900242.homes.js)? Where something is set there
  const takes = async (me, home) => (await sets(me)).has(home.id);

  // GET /api/inventory?report=<the task's hashtag>: what a check that was asked for is of, for whoever may set the state of its task: what is kept track of there, and how many there were when it was last counted
  async function asked(me, wanted) {
    signedIn(me);
    const { t, x, faces } = await reportOf(me, wanted), l = x.top[0];
    return { ok: true, task: t.task, h: l.h, t: l.t, street: l.street || '', due: t.due, done: t.done, can: t.can, by: t.author, asks: await asks(me), items: itemsOf(x, faces) };
  }
  // GET /api/inventory?home=<its handle or its nickname>: the same of a home the member may check
  async function ofHome(me, wanted) {
    signedIn(me);
    const { x, faces } = await homeOf(me, wanted); return { ok: true, h: x.h, t: x.t, asks: await asks(me), items: itemsOf(x, faces) };
  }
  async function homeOf(me, wanted) {
    const at = await ids(), all = at && await theirs(me, at), want = low(wanted); if (!all) throw new pub.Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const x = all.find(y => y.of.some(l => low(l.h) === want)) || all.find(y => y.of.some(l => l.t.trim().toLowerCase() === want)); if (!x) throw new pub.Say(Sx('SayNothingIsSetForThatHomeYetAnAdministratorSay9z06', "Nothing is set for that home yet. {An administrator} says first what should be there"));
    return { at, x, faces: await facesOf([...x.items.keys()]) };
  }
  const asked$ = r => !r.made && r.mine && !r.done;      // one that somebody asked this member for, and that they have not made yet
  // Every home the member may check with its items, for the form as a tree of intents (apps/6016312.lists.js), the ones they were asked to check first
  async function forms(me) {
    const at = me && !me.viaKey ? await ids() : null, all = at && await theirs(me, at); if (!all || !all.length) return [];
    const faces = await facesOf(all.flatMap(x => [...x.items.keys()])), due = new Map((await reports(me, at)).filter(asked$).map(r => [low(r.listing), r.due || '']));
    return all.map(x => ({ h: x.h, t: x.t, asked: x.of.some(l => due.has(low(l.h))), due: x.of.map(l => due.get(low(l.h))).find(Boolean), items: itemsOf(x, faces) })).sort((a, b) => b.asked - a.asked);
  }
  // The task of a report, and the home it is of as who asked for it has it
  async function reportOf(me, wanted) {
    const at = await ids(), [t] = at && low(wanted) ? await reports(me, at, new Map(), low(wanted)) : [];
    if (!t || !t.listing || t.made) throw new pub.Say(Sx('SayThatReportIsNoLongerThereOrNotOpenToYou0m75', "That report is no longer there, or not open to you"));
    const [row] = await mench.intents(q, { named: low(t.task) }, 'entity_creator AS creator'), all = await read({ id: N(row.creator) }, at, 60000);
    if (!all) throw new pub.Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const x = all.homes.find(y => y.may && y.of.some(l => low(l.h) === low(t.listing)));
    if (!x) throw new pub.Say(Sx('SayWhoeverAskedForThisReportNoLongerLooksAfterT51am', "Whoever asked for this report no longer looks after that {listing}"));
    return { at, t, x, faces: await facesOf([...x.items.keys()]) };
  }

  /* ---------- what is changed ---------- */
  const interaction = (run, site, me, c) => mench.write(run, site.id, me.id, c.type ?? INCLUDE, { entity_in: c.a, entity_out: c.b, value: c.v, replaces: c.replaces });
  // One number of an item in a home, written over what said it before; `had`: every link that said it. With nothing to say, a count is taken back, and an item stays with no number that should be there
  async function put(run, site, me, x, item, what, value) {
    const i = x.items.get(item) || { links: [], counts: [] }, had = what === 'now' ? i.counts : i.links, v = value === null ? null : String(value), [last] = had.slice(-1);
    for (const id of had) if (id !== last || (what === 'now' && v === null)) await interaction(run, site, me, { type: REMOVAL, replaces: id });
    if (what === 'now' && v === null) return;
    await interaction(run, site, me, what === 'now' ? { a: x.on, b: item, v, replaces: last } : { a: item, b: x.on, v, replaces: last });
  }

  /* { do: 'track', name | item, should, listings: [handles] }    keep track of an item in these listings: one they know by that name or handle, else a new one. `should` where it is said
     { do: 'untrack', item, listings, confirmed }                 no more in these; in all of theirs with `every`
     { do: 'set', item, listing, what: 'now' | 'should', value }  one number; an empty one takes it back
     { do: 'ask', listings, who, due, note }                      ask a member for a check of each: a task each
     { do: 'check', home, counts: { item: number }, note }        a check, by whoever may ask something for that home: where they were asked for one there, it answers that
     { do: 'report', task, counts, note }                         the one a task asks for, by whoever it was given to */
  async function act(site, me, body = {}) {
    signedIn(me);
    if (body.do === 'report') return report(site, me, body); if (body.do === 'check') return check(site, me, body);
    const at = await ids(), all = at && await read(me, at, 60000);
    if (!all) throw new pub.Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const how = await spaces.of(me), find = h => { const x = all.homes.find(y => y.of.some(l => low(l.h) === low(h))); if (!x) throw new pub.Refuse(Sx('SayThatIsNotAListingWhoseSettingsYouMayChange', "That is not {a listing} whose settings you may change")); if (!x.may && !x.of.every(l => l.may || (l.in || []).some(s => inside(me, SETS, how, s)))) throw new pub.Refuse(noKey()); return x; };      // (asked once more, so that what is refused is this: rights.js, lacks)
    const some = list => [...new Set((Array.isArray(list) ? list : []).slice(0, 2000).map(find))], items = await known(me, at, all.homes), itemOf = h => { const [id] = [...items].find(([, u]) => low(u.h) === low(h)) || []; if (!id) throw new pub.Say(Sx('SayThatIsNotAnItemOfYours', "That is not an item of yours")); return id; };
    const amount = v => { const k = numberOf(v); if (k === undefined) throw new pub.Say(Sx('SayWriteANumberSuchAs69zrr', "Write a number, such as 6")); return k; };

    if (body.do === 'set') {
      const x = find(body.listing), item = itemOf(body.item), i = x.items.get(item), what = body.what === 'should' ? 'should' : body.what === 'now' ? 'now' : '', value = amount(body.value); if (!i || !what) throw new pub.Say(Sx('SayUnknownAction', "Unknown action"));
      if (i[what] === value) return { ok: true, interactions: 0 };
      await together(pool, run => put(run, site, me, x, item, what, value));
      return { ok: true, interactions: 1 };
    }
    if (body.do === 'track') {
      const homes = some(body.listings), should = amount(body.should), name = nameOf(body.name), had = body.item ? itemOf(body.item) : ([...items].find(([, u]) => u.name.toLowerCase() === name.toLowerCase()) || [])[0];
      if (!had && !name) throw new pub.Say(Sx('SayNameTheItemSuchAsBathTowels8p2b', "Name the item, such as Bath towels"));
      if (!had && name.length > MOST.name) throw new pub.Say(Sx('SayThatIsLongerThanCharacters44e6', "That is longer than {} characters", MOST.name));
      if (!homes.length) throw new pub.Say(Sx('SayChooseAtLeastOneListingForIt', "Choose at least one {listing} for it"));
      const full = homes.find(x => !x.items.has(had) && x.items.size >= MOST.items); if (full) throw new pub.Say(Sx('SayHasItemsAlreadyAsManyAsOneListingMayHave106l', "{} has {} items already, as many as one {listing} may have", full.top[0].t, MOST.items));
      let item = had, made = 0;
      await together(pool, async run => {
        if (!item) { const handle = await freeHandle(run, name); item = await mench.write(run, site.id, me.id, ENTITY, { value: mench.entityOf({ handle, cover: iconFor(name).icon || picture('PictureOfAThingInInventory'), name }) }); await interaction(run, site, me, { a: at.list, b: item }); }
        for (const x of homes) { const i = x.items.get(item); if (i && (should === null || i.should === should)) continue; await put(run, site, me, x, item, 'should', should); made++; } });
      const [u] = await mench.entities(q, { id: item }, `handle, name, coalesce(cover, '') AS cover`);
      return { ok: true, item: u.handle, name: u.name, cover: u.cover, fresh: !had, homes: made };
    }
    if (body.do === 'untrack') {
      const item = itemOf(body.item), homes = (body.every === true ? all.homes.filter(x => x.may) : some(body.listings)).filter(x => x.items.has(item));
      if (body.confirmed !== true) throw new pub.Say(Sx('SayTakingAnItemOutOfAListingIsConfirmedInASecon0oa7', "Taking an item out of {a listing} is confirmed in a second {step}"));
      const gone = homes.flatMap(x => [...x.items.get(item).links, ...x.items.get(item).counts]);
      if (gone.length) await together(pool, async run => { for (const id of gone) await interaction(run, site, me, { type: REMOVAL, replaces: id }); });
      return { ok: true, homes: homes.length, interactions: gone.length };
    }
    if (body.do === 'ask') return ask(site, me, body, at, some(body.listings));
    throw new pub.Say(Sx('SayUnknownAction', "Unknown action"));
  }

  // A check asked of a member: a task for each home, private to them, whoever asks and the space. One that is asked of them already and still open is left as it is
  async function ask(site, me, body, at, homes) {
    if (!homes.length) throw new pub.Say(Sx('SayChooseTheListingsToCount', "Choose the {listings} to count"));
    if (homes.length > MOST.asked) throw new pub.Say(Sx('SayThatIsMoreThanOneGoAsksForListingsAtMost8021', "That is more than one go asks for: {} {listings} at most", MOST.asked));
    const empty = homes.find(x => !x.items.size); if (empty) throw new pub.Say(Sx('SayNothingIsKeptTrackOfInYetAddItsItemsFirst8vud', "Nothing is kept track of in {} yet: add its items first", empty.top[0].t));
    const [who] = await mench.entities(q, { named: low(body.who) }, `id, handle, coalesce(nullif(name, ''), handle) AS name`), p = await spaces.now(), how = await spaces.of(me);
    if (!who) throw new pub.Say(Sx('SayChooseWhoCounts', "Choose who counts"));
    const at$ = homes.map(x => askable(p, how, x).get(N(who.id)) || 0), out = at$.indexOf(0); if (out >= 0) throw new pub.Say(Sx('SayIsInNoSpaceThatIsSharedWith1u5p', "{} is in no {space} that {} is shared with", who.name, homes[out].top[0].t));
    const named = new Map((await mench.entities(q, { id: at.report }, 'id, handle')).map(u => [N(u.id), u.handle])), note = String(body.note || '').replace(/\r\n?/g, '\n').trim().slice(0, MOST.note);
    const open = new Set((await reports(me, at)).filter(r => !r.made && !r.done && r.people.some(u => low(u.handle) === low(who.handle))).map(r => low(r.listing))); let made = 0, had = 0;
    for (const [i, x] of homes.entries()) {
      if (x.of.some(l => open.has(low(l.h)))) { had++; continue; }
      const text = [Sx('SayCountItsInventory6zwh', "{}: count its {inventory}", inert(x.top[0].t)), ...(note ? ['', inert(note)] : []), '', '@' + x.of.find(l => l.id === x.on).h, '@' + named.get(at.report), given.now.mark + who.handle].join('\n');
      try { await tasks.create(site, me, { text, private: true, space: p.byId.get(at$[i]).handle, due: body.due || undefined, importing: may(me, 'MayGoPastLimits'), maker: 'Inventory' }); made++; }
      catch (e) { if (!made || !(e instanceof pub.Say)) throw e; return { ok: true, made, had, left: homes.length - made - had, why: e.message }; }      // (as many as an hour allows)
    }
    log('[inventory] member ' + me.id + ' asked ' + N(who.id) + ' for ' + made + ' reports (' + had + ' open already)');
    return { ok: true, made, had, name: who.name };
  }

  // What was counted, item by item, from what the form sent: an item left empty stays as it was
  function countsOf(x, faces, sent) {
    const said = sent && typeof sent === 'object' ? sent : {}, counts = [...x.items].map(([id, i]) => ({ id, u: faces.get(id), should: i.should })).filter(c => c.u && Object.hasOwn(said, c.u.h)).map(c => ({ ...c, n: numberOf(said[c.u.h]) })), bad = counts.find(c => c.n === undefined); if (bad) throw new pub.Say(Sx('SayWriteANumberForSuchAs66om1', "Write a number for {}, such as 6", bad.u.name));
    const told = counts.filter(c => c.n !== null).sort((a, b) => a.u.name.localeCompare(b.u.name)); if (!told.length) throw new pub.Say(Sx('SayCountAtLeastOneItem', "Count at least one item")); return told;
  }
  /* What a report says: a title that says how it stands, what is not there and what is short, the words of whoever counted, and what it references: @InventoryReport, the home, and each item with how many there are of how many */
  function wordsOf(at, x, told, note) {
    const l = x.top ? x.top[0] : x, few = told.filter(c => tooFew(c)), none = few.filter(c => !c.n), some = few.filter(c => c.n), said = String(note || '').replace(/\r\n?/g, '\n').trim().slice(0, MOST.note), t = inert(l.t);
    const title = few.length ? (few.length === 1 ? Sx('Say1ItemOfItsInventoryIsShort24h2', "{}: 1 item of its {inventory} is short", t) : Sx('SayItemsOfItsInventoryAreShort44v5', "{}: {} items of its {inventory} are short", t, few.length)) : told.length === x.items.size && told.every(c => c.should !== null) ? Sx('SayAllOfItsInventoryIsThere559q', "{}: all of its {inventory} is there", t) : told.length === 1 ? Sx('Say1ItemOfItsInventoryIsCounted82fp', "{}: 1 item of its {inventory} is counted", t) : Sx('SayItemsOfItsInventoryAreCounted61dm', "{}: {} items of its {inventory} are counted", t, told.length);
    const says = [none.length ? Sx('SayNotThere4gkn', "Not there: {}", none.map(c => inert(c.u.name)).join(', ')) : '', some.length ? Sx('SayTooFew32x7', "Too few: {}", some.map(c => inert(c.u.name) + ' ' + c.n + '/' + c.should).join(', ')) : ''].filter(Boolean);
    return { short: few.length, lines: [title, ...(says.length ? ['', ...says] : []), ...(said ? ['', inert(said)] : []), '', '@' + at.word, '@' + x.of.find(y => y.id === x.on).h, ...told.map(c => '@' + c.u.h + ' ' + c.n + (c.should === null ? '' : '/' + c.should))] };
  }
  const store = (site, me, x, told) => together(pool, async run => { for (const c of told) await put(run, site, me, x, c.id, 'now', c.n); });
  /* One is written, for the project `to`: a task of whoever runs it, pending where something is short and finished where nothing is. `answers`: the task that asked for it, which is finished then */
  async function send(site, me, { at, x, faces, to, answers = '' }, body) {
    const told = countsOf(x, faces, body.counts), heads = spaces.heads(await spaces.now(), to.id), who = new Map((await mench.entities(q, { id: [at.report, at.todo, ...heads].filter(Boolean) }, 'id, handle')).map(u => [N(u.id), u.handle])), { lines, short } = wordsOf({ word: who.get(at.report) }, x, told, body.note), by = { id: me.id, handle: me.handle, site: site.id };
    const work = !at.todo ? [] : ['@' + who.get(at.todo), ...heads.filter(id => who.has(id)).map(id => given.now.mark + who.get(id))], limits = [spaces.held().marks.kept, ';@' + to.handle].filter(Boolean);
    const done = await write(site, me, [...lines, ...work, ...(answers ? ['+#' + answers] : []), ...limits].join('\n')); await store(site, me, x, told);
    if (!short) await tasks.settle(by, { task: done.hashtag, state: 'Finished' }); if (answers) await tasks.setState(site, me, { task: answers, state: 'Finished' });
    log('[inventory] member ' + me.id + ' checked ' + told.length + ' items of listing ' + x.on + ' (' + short + ' short)' + (answers ? ' for #' + answers : '')); return { ok: true, hashtag: done.hashtag, counted: told.length, short, for: short ? heads.length : 0 };
  }
  // The one a task asks for
  async function report(site, me, body) {
    const { t, x, faces, at } = await reportOf(me, body.task), p = await spaces.now(), to = t.space && spaces.find(p, t.space.handle); if (!t.can) throw new pub.Refuse(Sx('SayOnlyWhoeverThisCheckIsAskedOfSendsIt', "Only whoever this check is asked of sends it"));
    return send(site, me, { at, x, faces, to: to || p.byId.get(N(x.of.flatMap(l => l.in)[0])), answers: t.task }, body);
  }
  // One that somebody begins themselves, kept to the project that looks after the home. Where they were asked to check it, it answers that
  async function check(site, me, body) {
    const { at, x, faces } = await homeOf(me, body.home), wanted = (await reports(me, at)).find(r => asked$(r) && r.can && x.of.some(l => low(l.h) === low(r.listing))); if (wanted) return report(site, me, { ...body, task: wanted.task });
    const to = (await spaces.now()).byId.get(N(x.at[0])); if (!to) throw new pub.Say(Sx('SayNobodyTakesCareOfThatListingYetAskWhoeverRun5n5e', "Nobody takes care of that {listing} yet. Ask whoever runs your {space}")); return send(site, me, { at, x, faces, to }, body);
  }
  return { page, count, open, sets, takes, asked, ofHome, forms, act };
};
Object.assign(module.exports, { numberOf, nameOf });
