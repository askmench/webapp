// App 7929284 on mench.com: Inventory (@Inventory): what every listing has in stock. A tab of Reports.
// What Mench is, in full: https://mench.com/about
'use strict';
/* An item is an entity of its own, under @InventoryItems, made the first time somebody keeps track of it. Two links tie it to a listing, both of the one type Include:

     the item -> the listing       it is kept track of there. Its value: how many there should be (none where nobody said)
     the listing -> the item       how many there are. Its value: the number, written by whoever counted, when they counted

   A change writes the new link over the old one, so every number there ever was stays on the ledger, with who counted it. Taking an item out of a listing voids both.
   Nobody but this app writes such a link, and it asks who may first: so one counts whoever wrote it, and still does once they have left.

   Who sets it: whoever reads a listing sees what it has. Whoever made the connection that brought it in and whoever runs a space it is shared with (portfolio.stock) say what is kept track of there and how
   many there should be, change the numbers, and ask for a check. Listings that are mapped as one rental (homesOf, apps/3900242.js) are one home here with one inventory, whichever of them the links stand on; the
   newest link says. A multi-unit has none, only its units have.

   Who checks it: whoever may ask something for a home (homes.js), as for a repair or for supplies, once something was set there; they need to read no listing for it. What they send is one intent of theirs, a report
   like the others: it references @InventoryReport, the home and each item with its number, and is kept to the project that looks after the home. The numbers of the home are then what they counted.

   A check can be asked for as well: a task (apps/3897375.js) for each listing, in a space its connection is shared with, given to somebody there, that references @InventoryReport and the listing. Whoever may set the
   state of that task counts: what the form shows, and that the numbers they send stand, rests on the right of who asked. Then the intent they send is a comment on that task, and the task is finished. Whoever checks a home
   they were asked to answers the task, wherever they begin. */
const mench = require('../ledger');
const { may } = require('../rights');
const together = require('../together'), { homesOf, headsOf } = require('./3900242'), spaces = require('../spaces');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on the ledger
const { INCLUDE, VOID, ENTITY, REPLY, MENTION } = require('../ids');
const N = Number, low = s => String(s || '').toLowerCase().replace(/^[@#]/, ''), LIST = 'InventoryItems', REPORT = 'InventoryReport';
const MOST = require('../numbers')({ items: 'ItemsOfOneListing', asked: 'InventoryReportsAskedForAtOnce', count: 'LargestCountOfAnItem', name: 'CharactersInTheNameOfAnItem', shown: 'InventoryReportsShown' });

// A number as somebody types it ("12", "1,200", "0.5"): null where nothing is said, undefined where it is no number
const numberOf = v => { const t = String(v ?? '').replace(/[\s,]/g, ''); return !t ? null : /^\d{1,7}(\.\d{1,2})?$/.test(t) && N(t) <= MOST.count ? N(t) : undefined; };
// A name in one line, of words alone: a sign before it would make a reference of it
const nameOf = v => String(v || '').replace(/\s+/g, ' ').trim().replace(/^[@#]+/, '').trim();
// a listing's name in a text that is written as an intent: it names nobody and makes no intent
const inert = v => String(v || '').replace(/\s+/g, ' ').trim().replace(/([@#])(?=[A-Za-z0-9_])/g, '$1​');

/* `homes`: the homes a member may ask something for (homes.js); `write`: an intent as its member writes one; `asks`: what the form of a check asks, in the words of the tree of intents it is (forms.js); OPEN, LIMITS and GRANTED: who may read an intent (readers.js) */
module.exports = ({ q, pool, pub, portfolio, homes: places, tasks, born, freeHandle, write, asks = async () => undefined, OPEN = 'true', LIMITS = [], GRANTED = () => 'false', iconFor = () => ({ icon: '' }), log = () => {} }) => {
  async function ids() { const at = await born.idsOf(q, [LIST, REPORT, 'Listings']), out = { list: N(at[low(LIST)]) || 0, report: N(at[low(REPORT)]) || 0, kind: N(at.listings) || 0 }; return out.list && out.report ? out : null; }      // (kind: what every listing stands under)
  const signedIn = me => { if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };

  /* What this member reads: { got, homes }, null while their listings are still being read. A home: `of` its listings, `top` the ones it is known by, `on` the one a new link is written on, `may` whether
     they change it, `items`: Map(item → { should, now, at, by, links: [ids], counts: [ids] }), what the newest of each kind says and every link that says it */
  async function read(me, at, wait) {
    const got = await portfolio.stock(me, { wait }); if (!got) return null;
    if (got.none) return { got, homes: [], home: new Map() };
    const homes = homesOf(got.listings, got.ties).map(of => ({ of, top: headsOf(of), on: (headsOf(of).find(l => !l.multi) || of.find(l => !l.multi) || {}).id || 0, may: of.every(l => l.may), items: new Map() })).filter(x => x.on);
    return { got, homes, home: await fill(homes, at) };
  }
  // What stands in some homes ({ of: their listings, items }), into `items`: Map(a listing → its home)
  async function fill(homes, at) {
    const home = new Map(homes.flatMap(x => x.of.map(l => [l.id, x]))), mine = [...home.keys()], ITEMS = `(SELECT i.entity_out FROM mench.links i WHERE i.entity_in = $2 AND i.type = ${INCLUDE} AND i.entity_out IS NOT NULL AND i.intent_in IS NULL AND i.intent_out IS NULL)`;
    const rows = mine.length ? await q(`SELECT l.id, l.entity_in, l.entity_out, l.creator, l.value, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.type = ${INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL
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
  const facesOf = async list => new Map((list.length ? await mench.entities(q, { id: [...new Set(list.map(N))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, creator`) : []).map(u => [N(u.id), { h: u.handle, name: u.name, cover: u.cover, by: N(u.creator) }]));
  const face = u => (u ? { handle: u.h, name: u.name, cover: u.cover } : null);

  // The items a member may put in a listing: the ones in a home they change, and the ones they made that are in none yet
  async function known(me, at, homes) {
    const theirs = (await mench.links(q, { with: { u: 'entity_out' }, entity_in: at.list, type: INCLUDE, 'u.creator': me.id, alone: true }, 'u.id')).map(r => N(r.id));
    return facesOf([...theirs, ...homes.filter(x => x.may).flatMap(x => [...x.items.keys()])]);
  }
  // Who can be asked to count in a home: everybody in the spaces its connections are shared with, and in the ones under those: Map(member → the space the task is kept to)
  function askable(p, how, x) { const out = new Map(); for (const id of [...new Set(x.of.flatMap(l => l.in))]) if (p.byId.has(id) && (how.opens.has(id) || how.runs.has(id))) for (const who of spaces.everyone(p, id).keys()) if (!out.has(who)) out.set(who, id); return out; }

  /* The reports that were asked for and that this member may read, the newest first: tasks that reference @InventoryReport, each with the listing it is of, who counts, and, once it was sent, what was
     counted: the newest answer to it that references @InventoryReport too */
  async function reports(me, at, home = new Map(), only = '') {
    const list = await tasks.naming(me, [at.report], MOST.shown, only); if (!list.length) return [];
    const at$ = list.map(t => t.id), refs = await mench.links(q, { intent_in: at$, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: `EXISTS (SELECT 1 FROM mench.links k WHERE k.entity_in = :kind AND k.entity_out = l.entity_in AND k.type = ${INCLUDE} AND k.intent_in IS NULL AND k.intent_out IS NULL)`, given: { kind: at.kind } }, 'l.intent_in, l.entity_in', 'l.id DESC');
    const sent = await mench.links(q, { with: { p: 'intent_in', c: 'p.id' }, intent_out: at$, type: REPLY, 'p.body': mench.SOME, if: 'EXISTS (SELECT 1 FROM mench.links m WHERE m.intent_in = p.id AND m.entity_in = :report AND m.entity_out IS NULL AND m.intent_out IS NULL)', given: { report: at.report } }, `p.id, p.hashtag, p.creator, c.time, l.intent_out AS task, (SELECT json_agg(json_build_object('u', x.entity_in, 'v', x.value) ORDER BY x.id) FROM mench.links x WHERE x.intent_in = p.id AND x.entity_in IS NOT NULL AND x.value IS NOT NULL AND x.entity_out IS NULL AND x.intent_out IS NULL) AS said`, 'p.id');
    const listing = new Map(refs.map(r => [N(r.intent_in), N(r.entity_in)])), answer = new Map(sent.map(r => [N(r.task), r])), items = new Set((await mench.links(q, { entity_in: at.list, type: INCLUDE, entity_out: [...new Set(sent.flatMap(r => (r.said || []).map(x => N(x.u))))], alone: true }, 'entity_out')).map(r => N(r.entity_out)));
    const who = await facesOf([...listing.values(), ...items, ...sent.map(r => N(r.creator))]);
    return list.map(t => { const of = listing.get(t.id), x = home.get(of), l = x ? x.top[0] : null, a = answer.get(t.id);
      return { task: t.hashtag, listing: l ? l.h : (who.get(of) || {}).h || '', t: l ? l.t : t.title, people: t.people, author: t.author, due: t.due, state: t.state, done: t.done, at: t.stateAt || t.time, mine: t.forMe, can: t.on || undefined,
        sent: a ? { hashtag: a.hashtag, at: a.time, by: face(who.get(N(a.creator))), counts: (a.said || []).filter(s => items.has(N(s.u))).map(s => { const i = who.get(N(s.u)); return { h: i.h, name: i.name, cover: i.cover, n: numberOf(s.v) ?? null }; }) } : undefined }; });
  }

  /* The checks nobody asked for that this member may read, the newest first, in the same form: the intents that reference @InventoryReport, a home and what was counted there, and answer no task */
  async function checks(me, at, home = new Map()) {
    const rows = await mench.intents(q, { with: { c: 'id' }, body: mench.SOME, if: `(${OPEN.replace('$L', ':lim')} OR p.creator = :me OR ${GRANTED('p', ':me')}) AND EXISTS (SELECT 1 FROM mench.links m WHERE m.intent_in = p.id AND m.entity_in = :report AND m.type = :mention AND m.entity_out IS NULL AND m.intent_out IS NULL)
      AND NOT EXISTS (SELECT 1 FROM mench.links a WHERE a.intent_in = p.id AND a.type = :reply)`, given: { lim: LIMITS, me: me.id, report: at.report, mention: MENTION, reply: REPLY } }, 'p.id, p.hashtag, p.creator, c.time', 'p.id DESC', MOST.shown); if (!rows.length) return [];
    const said = new Map(); for (const l of await mench.links(q, { intent_in: rows.map(r => N(r.id)), type: MENTION, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, entity_in, value', 'id')) said.set(N(l.intent_in), [...(said.get(N(l.intent_in)) || []), { u: N(l.entity_in), v: l.value }]);
    const named = [...new Set([...said.values()].flat().map(x => x.u))], under = async list => new Set((named.length ? await mench.links(q, { entity_in: list, type: INCLUDE, entity_out: named, alone: true }, 'entity_out') : []).map(l => N(l.entity_out))), items = await under(at.list), listings = await under(at.kind), who = await facesOf([...items, ...listings, ...rows.map(r => N(r.creator))]);
    return rows.map(r => { const L = said.get(N(r.id)) || [], of = (L.find(x => listings.has(x.u)) || {}).u, counts = L.filter(x => items.has(x.u) && x.v !== null).map(x => { const i = who.get(x.u); return i && { h: i.h, name: i.name, cover: i.cover, n: numberOf(x.v) ?? null }; }).filter(Boolean); if (!of || !counts.length) return null;
      const x = home.get(of), l = x && x.top[0], by = face(who.get(N(r.creator))); return { hashtag: r.hashtag, listing: l ? l.h : (who.get(of) || {}).h || '', t: l ? l.t : (who.get(of) || {}).name || '', done: true, at: r.time, mine: N(r.creator) === me.id, sent: { hashtag: r.hashtag, at: r.time, by, counts } }; }).filter(Boolean);
  }
  /* What there is to check, for a member who may read no listing: { sets: the homes they may check (theirs), form: what the form asks, reports: every check they may read, those still to be made first }. A home is called
     by its nickname where they look after it, whether or not they read its listing */
  async function toCheck(me, at, home) {
    const named = new Map([...((await places.of(me)) || { rows: [] }).rows.flatMap(x => x.all.map(l => [l.id, { top: [{ h: x.h, t: x.t }] }])), ...home]), [sets, asked$, own, form] = await Promise.all([theirs(me, at), reports(me, at, named), checks(me, at, named), asks(me)]);
    return { sets, form, reports: [...asked$.filter(r => !r.done), ...[...asked$.filter(r => r.done), ...own].sort((a, b) => new Date((b.sent || b).at) - new Date((a.sent || a).at))] };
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
  // The number beside the tab: the items kept track of in the homes this member reads or may check; where there is none, the checks they are still asked for. null while the listings are being read
  async function count(me) {
    const at = me.viaKey ? null : await ids(); if (!at) return 0;
    const [all, mine] = await Promise.all([read(me, at, 3000), theirs(me, at)]), some = new Set([...(all ? all.homes : []), ...(mine || [])].flatMap(x => [...x.items.keys()])).size; if (!some && (!all || !mine)) return null;
    return some || (await reports(me, at)).filter(r => r.mine && !r.done).length;
  }
  // How many checks that were asked for are still to be sent, for the number beside Reports
  async function open(me) { const at = me.viaKey ? null : await ids(); return at ? (await reports(me, at)).filter(r => !r.done).length : 0; }
  // The homes a check can be of, by the number homes.js knows each by: what its form finds one among
  const sets = async me => { const at = me && !me.viaKey ? await ids() : null, all = at && await theirs(me, at); return new Set((all || []).map(x => x.on)); };

  // GET /api/inventory?report=<the task's hashtag>: what a check that was asked for is of, for whoever may set the state of its task: what is kept track of there, and how many there were when it was last counted
  async function asked(me, wanted) {
    signedIn(me);
    const { t, x, faces } = await reportOf(me, wanted), l = x.top[0];
    return { ok: true, task: t.task, t: l.t, street: l.street || '', due: t.due, done: t.done, can: t.can, by: t.author, sent: t.sent, items: itemsOf(x, faces) };
  }
  // GET /api/inventory?home=<its handle or its nickname>: the same of a home the member may check
  async function ofHome(me, wanted) {
    signedIn(me);
    const { x, faces } = await homeOf(me, wanted); return { ok: true, h: x.h, t: x.t, items: itemsOf(x, faces) };
  }
  async function homeOf(me, wanted) {
    const at = await ids(), all = at && await theirs(me, at), want = low(wanted); if (!all) throw new pub.Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const x = all.find(y => y.of.some(l => low(l.h) === want)) || all.find(y => y.of.some(l => l.t.trim().toLowerCase() === want)); if (!x) throw new pub.Say(Sx('SayNothingIsSetForThatHomeYetAnAdministratorSay9z06', "Nothing is set for that home yet. {An administrator} says first what should be there"));
    return { at, x, faces: await facesOf([...x.items.keys()]) };
  }
  // GET /api/inventory?view=check: every home the member may check with its items, for the form as a tree of intents (formlists.js), the ones they were asked to check first
  async function forms(me) {
    const at = me && !me.viaKey ? await ids() : null, all = at && await theirs(me, at); if (!all || !all.length) return [];
    const faces = await facesOf(all.flatMap(x => [...x.items.keys()])), due = new Map((await reports(me, at)).filter(r => r.mine && !r.done).map(r => [low(r.listing), r.due || '']));
    return all.map(x => ({ h: x.h, t: x.t, asked: x.of.some(l => due.has(low(l.h))), due: x.of.map(l => due.get(low(l.h))).find(Boolean), items: itemsOf(x, faces) })).sort((a, b) => b.asked - a.asked);
  }
  // The task of a report, and the home it is of as who asked for it has it
  async function reportOf(me, wanted) {
    const at = await ids(), [t] = at && low(wanted) ? await reports(me, at, new Map(), low(wanted)) : [];
    if (!t || !t.listing) throw new pub.Say(Sx('SayThatReportIsNoLongerThereOrNotOpenToYou0m75', "That report is no longer there, or not open to you"));
    const [row] = await mench.intents(q, { named: low(t.task) }, 'creator'), all = await read({ id: N(row.creator) }, at, 60000);
    if (!all) throw new pub.Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const x = all.homes.find(y => y.may && y.of.some(l => low(l.h) === low(t.listing)));
    if (!x) throw new pub.Say(Sx('SayWhoeverAskedForThisReportNoLongerLooksAfterT51am', "Whoever asked for this report no longer looks after that {listing}"));
    return { at, t, x, faces: await facesOf([...x.items.keys()]) };
  }

  /* ---------- what is changed ---------- */
  const chain = (run, site, me, c) => mench.write(run, site.id, me.id, c.type ?? INCLUDE, { entity_in: c.a, entity_out: c.b, value: c.v, voids: c.voids });
  // One number of an item in a home, written over what said it before; `had`: every link that said it. With nothing to say, a count is taken back, and an item stays with no number that should be there
  async function put(run, site, me, x, item, what, value) {
    const i = x.items.get(item) || { links: [], counts: [] }, had = what === 'now' ? i.counts : i.links, v = value === null ? null : String(value), [last] = had.slice(-1);
    for (const id of had) if (id !== last || (what === 'now' && v === null)) await chain(run, site, me, { type: VOID, voids: id });
    if (what === 'now' && v === null) return;
    await chain(run, site, me, what === 'now' ? { a: x.on, b: item, v, voids: last } : { a: item, b: x.on, v, voids: last });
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
    const find = h => { const x = all.homes.find(y => y.of.some(l => low(l.h) === low(h))); if (!x || !x.may) throw new pub.Refuse(Sx('SayThatIsNotAListingWhoseSettingsYouMayChange', "That is not {a listing} whose settings you may change")); return x; };
    const some = list => [...new Set((Array.isArray(list) ? list : []).slice(0, 2000).map(find))], items = await known(me, at, all.homes), itemOf = h => { const [id] = [...items].find(([, u]) => low(u.h) === low(h)) || []; if (!id) throw new pub.Say(Sx('SayThatIsNotAnItemOfYours', "That is not an item of yours")); return id; };
    const amount = v => { const k = numberOf(v); if (k === undefined) throw new pub.Say(Sx('SayWriteANumberSuchAs69zrr', "Write a number, such as 6")); return k; };

    if (body.do === 'set') {
      const x = find(body.listing), item = itemOf(body.item), i = x.items.get(item), what = body.what === 'should' ? 'should' : body.what === 'now' ? 'now' : '', value = amount(body.value); if (!i || !what) throw new pub.Say(Sx('SayUnknownAction', "Unknown action"));
      if (i[what] === value) return { ok: true, chains: 0 };
      await together(pool, run => put(run, site, me, x, item, what, value));
      return { ok: true, chains: 1 };
    }
    if (body.do === 'track') {
      const homes = some(body.listings), should = amount(body.should), name = nameOf(body.name), had = body.item ? itemOf(body.item) : ([...items].find(([, u]) => u.name.toLowerCase() === name.toLowerCase()) || [])[0];
      if (!had && !name) throw new pub.Say(Sx('SayNameTheItemSuchAsBathTowels8p2b', "Name the item, such as Bath towels"));
      if (!had && name.length > MOST.name) throw new pub.Say(Sx('SayThatIsLongerThanCharacters44e6', "That is longer than {} characters", MOST.name));
      if (!homes.length) throw new pub.Say(Sx('SayChooseAtLeastOneListingForIt', "Choose at least one {listing} for it"));
      const full = homes.find(x => !x.items.has(had) && x.items.size >= MOST.items); if (full) throw new pub.Say(Sx('SayHasItemsAlreadyAsManyAsOneListingMayHave106l', "{} has {} items already, as many as one {listing} may have", full.top[0].t, MOST.items));
      let item = had, made = 0;
      await together(pool, async run => {
        if (!item) { const handle = await freeHandle(run, name); item = await mench.write(run, site.id, me.id, ENTITY, { value: mench.entityOf({ handle, cover: iconFor(name).icon || 'far fa-box', name }) }); await chain(run, site, me, { a: at.list, b: item }); }
        for (const x of homes) { const i = x.items.get(item); if (i && (should === null || i.should === should)) continue; await put(run, site, me, x, item, 'should', should); made++; } });
      const [u] = await mench.entities(q, { id: item }, `handle, name, coalesce(cover, '') AS cover`);
      return { ok: true, item: u.handle, name: u.name, cover: u.cover, fresh: !had, homes: made };
    }
    if (body.do === 'untrack') {
      const item = itemOf(body.item), homes = (body.every === true ? all.homes.filter(x => x.may) : some(body.listings)).filter(x => x.items.has(item));
      if (body.confirmed !== true) throw new pub.Say(Sx('SayTakingAnItemOutOfAListingIsConfirmedInASecon0oa7', "Taking an item out of {a listing} is confirmed in a second {step}"));
      const gone = homes.flatMap(x => [...x.items.get(item).links, ...x.items.get(item).counts]);
      if (gone.length) await together(pool, async run => { for (const id of gone) await chain(run, site, me, { type: VOID, voids: id }); });
      return { ok: true, homes: homes.length, chains: gone.length };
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
    const named = new Map((await mench.entities(q, { id: at.report }, 'id, handle')).map(u => [N(u.id), u.handle])), note = String(body.note || '').replace(/\r\n?/g, '\n').trim().slice(0, 1000);
    const open = new Set((await reports(me, at)).filter(r => !r.done && r.people.some(u => low(u.handle) === low(who.handle))).map(r => low(r.listing))); let made = 0, had = 0;
    for (const [i, x] of homes.entries()) {
      if (x.of.some(l => open.has(low(l.h)))) { had++; continue; }
      const text = [Sx('SayCountTheInventoryOf41wc', "Count the {inventory} of {}", inert(x.top[0].t)), ...(note ? ['', inert(note)] : []), '', '@' + x.of.find(l => l.id === x.on).h, '@' + named.get(at.report), '_@' + who.handle].join('\n');
      try { await tasks.create(site, me, { text, private: true, space: p.byId.get(at$[i]).handle, due: body.due || undefined, importing: may(me, 'MayGoPastLimits') }); made++; }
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
  /* What a check says, whoever asked for it: a title that says how it stands, what is short, the words of whoever counted, and what it references: @InventoryReport, the home, and each item with its number */
  async function wordsOf(at, x, told, note) {
    const [word] = await mench.entities(q, { id: at.report }, 'handle'), l = x.top ? x.top[0] : x, short = told.filter(c => c.should !== null && c.n < c.should), said = String(note || '').replace(/\r\n?/g, '\n').trim().slice(0, 1000);
    const title = !short.length ? told.every(c => c.should !== null) ? Sx('SayInventoryOfEverythingIsThere9an7', "{Inventory} of {}: everything is there", inert(l.t)) : Sx('SayInventoryOfCounted4r9q', "{Inventory} of {}: {} counted", inert(l.t), told.length) : short.length === 1 ? Sx('SayInventoryOf1ItemIsShort2l0c', "{Inventory} of {}: 1 item is short", inert(l.t)) : Sx('SayInventoryOfItemsAreShort6bnk', "{Inventory} of {}: {} items are short", inert(l.t), short.length);
    return { short: short.length, text: [title, ...(short.length ? ['', Sx('SayShort3vd0', "Short: {}", short.map(c => inert(c.u.name) + ' ' + c.n + '/' + c.should).join(', '))] : []), ...(said ? ['', inert(said)] : []), '', '@' + word.handle, '@' + x.of.find(y => y.id === x.on).h, ...told.map(c => '@' + c.u.h + ' ' + c.n)].join('\n') };
  }
  const store = (site, me, x, told) => together(pool, async run => { for (const c of told) await put(run, site, me, x, c.id, 'now', c.n); });
  // The one a task asks for: a comment on it, by whoever counted, and the task is finished
  async function report(site, me, body) {
    const { t, x, faces, at } = await reportOf(me, body.task); if (!t.can) throw new pub.Refuse(Sx('SayOnlyWhoeverThisCheckIsAskedOfSendsIt', "Only whoever this check is asked of sends it"));
    const told = countsOf(x, faces, body.counts), { text, short } = await wordsOf(at, x, told, body.note), c = await tasks.comment(site, me, { task: t.task, text }); await store(site, me, x, told);
    const set = t.done ? { ok: true } : await tasks.setState(site, me, { task: t.task, state: 'Finished' });
    log('[inventory] member ' + me.id + ' sent a check of ' + told.length + ' items for #' + t.task);
    return { ok: true, hashtag: c.hashtag, counted: told.length, short, done: !!(set && set.ok) };
  }
  // One that somebody begins themselves: an intent of theirs, kept to the project that looks after the home. Where they were asked to check it, what they counted answers that
  async function check(site, me, body) {
    const { at, x, faces } = await homeOf(me, body.home), asked$ = (await reports(me, at)).find(r => r.mine && r.can && !r.done && x.of.some(l => low(l.h) === low(r.listing))); if (asked$) return report(site, me, { ...body, task: asked$.task });
    const told = countsOf(x, faces, body.counts), { text, short } = await wordsOf(at, x, told, body.note), p = await spaces.now(), to = p.byId.get(N(x.at[0])); if (!to) throw new pub.Say(Sx('SayNobodyTakesCareOfThatListingYetAskWhoeverRun5n5e', "Nobody takes care of that {listing} yet. Ask whoever runs your {space}"));
    const done = await write(site, me, [text, spaces.held().marks.kept, ';@' + to.handle].filter(Boolean).join('\n')); await store(site, me, x, told);
    log('[inventory] member ' + me.id + ' checked ' + told.length + ' items of listing ' + x.on + ' (' + short + ' short)'); return { ok: true, hashtag: done.hashtag, counted: told.length, short };
  }
  return { page, count, open, sets, asked, ofHome, forms, act };
};
Object.assign(module.exports, { numberOf, nameOf });
