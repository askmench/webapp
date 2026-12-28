// App 7929284 on mench.com: Inventory (@Inventory): what every listing has in stock. A tab of Operations.
// What Mench is, in full: https://mench.com/about
'use strict';
/* An item is an entity of its own, under @InventoryItems, made the first time somebody keeps track of it. Two links tie it to a listing, both of the one type Include:

     the item -> the listing       it is kept track of there. Its value: how many there should be (none where nobody said)
     the listing -> the item       how many there are. Its value: the number, written by whoever counted, when they counted

   A change writes the new link over the old one, so every number there ever was stays on the ledger, with who counted it. Taking an item out of a listing voids both.
   Nobody but this app writes such a link, and it asks who may first: so one counts whoever wrote it, and still does once they have left.

   Who: whoever reads a listing sees what it has. Whoever made the connection that brought it in and whoever runs a space it is shared with (portfolio.stock) say what
   is kept track of there, change the numbers, and ask for a report. Listings that are mapped as one rental (homesOf, apps/3900242.js) are one home here with one inventory, whichever of
   them the links stand on; the newest link says. A multi-unit has none, only its units have.

   A report is asked for with a task (apps/3897375.js) for each listing, in a space its connection is shared with, given to somebody there: it references @InventoryReport and the listing. Whoever may
   set the state of that task counts, though they read no listing themselves: what the form shows, and that the numbers they send stand, rests on the right of who asked. What they send is a
   comment on the task that references @InventoryReport and each item with its number; the numbers of the listing are then what they counted, and the task is finished. */
const together = require('../together'), { homesOf, headsOf } = require('./3900242'), spaces = require('../spaces');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on the ledger
const { INCLUDE, VOID, ENTITY, REPLY } = require('../ids');
const N = Number, low = s => String(s || '').toLowerCase().replace(/^[@#]/, ''), LIST = 'InventoryItems', REPORT = 'InventoryReport';
const MOST = require('../numbers')({ items: 'ItemsOfOneListing', asked: 'InventoryReportsAskedForAtOnce', count: 'LargestCountOfAnItem', name: 'CharactersInTheNameOfAnItem', shown: 'InventoryReportsShown' });

// A number as somebody types it ("12", "1,200", "0.5"): null where nothing is said, undefined where it is no number
const numberOf = v => { const t = String(v ?? '').replace(/[\s,]/g, ''); return !t ? null : /^\d{1,7}(\.\d{1,2})?$/.test(t) && N(t) <= MOST.count ? N(t) : undefined; };
// A name in one line, of words alone: a sign before it would make a reference of it
const nameOf = v => String(v || '').replace(/\s+/g, ' ').trim().replace(/^[@#]+/, '').trim();
// a listing's name in a text that is written as an intent: it names nobody and makes no intent
const inert = v => String(v || '').replace(/\s+/g, ' ').trim().replace(/([@#])(?=[A-Za-z0-9_])/g, '$1​');

module.exports = ({ q, pool, pub, portfolio, tasks, born, admins = new Set(), freeHandle, iconFor = () => ({ icon: '' }), log = () => {} }) => {
  async function ids() { const at = await born.idsOf(q, [LIST, REPORT, 'Listings']), out = { list: N(at[low(LIST)]) || 0, report: N(at[low(REPORT)]) || 0, kind: N(at.listings) || 0 }; return out.list && out.report ? out : null; }      // (kind: what every listing stands under)
  const signedIn = me => { if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };
  const asSelf = id => ({ id: N(id), admin: admins.has(N(id)) });      // a member as whom something is asked: no more than their own rights

  /* What this member reads: { got, homes }, null while their listings are still being read. A home: `of` its listings, `top` the ones it is known by, `on` the one a new link is written on, `may` whether
     they change it, `items`: Map(item → { should, now, at, by, links: [ids], counts: [ids] }), what the newest of each kind says and every link that says it */
  async function read(me, at, wait) {
    const got = await portfolio.stock(me, { wait }); if (!got) return null;
    if (got.none) return { got, homes: [], home: new Map() };
    const homes = homesOf(got.listings, got.ties).map(of => ({ of, top: headsOf(of), on: (headsOf(of).find(l => !l.multi) || of.find(l => !l.multi) || {}).id || 0, may: of.every(l => l.may), items: new Map() })).filter(x => x.on), home = new Map(homes.flatMap(x => x.of.map(l => [l.id, x])));
    const mine = [...home.keys()], ITEMS = `(SELECT i.entity_out FROM mench.links i WHERE i.entity_in = $2 AND i.type = ${INCLUDE} AND i.entity_out IS NOT NULL AND i.intent_in IS NULL AND i.intent_out IS NULL)`;
    const rows = mine.length ? await q(`SELECT l.id, l.entity_in, l.entity_out, l.creator, l.value, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.type = ${INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL
      AND ((l.entity_out = ANY($1::bigint[]) AND l.entity_in IN ${ITEMS}) OR (l.entity_in = ANY($1::bigint[]) AND l.entity_out IN ${ITEMS})) ORDER BY l.id`, [mine, at.list]) : [];
    const of = (x, item) => x.items.get(item) || x.items.set(item, { should: null, now: null, at: null, by: 0, links: [], counts: [] }).get(item);
    for (const r of rows) if (home.has(N(r.entity_out))) { const i = of(home.get(N(r.entity_out)), N(r.entity_in)); i.links.push(N(r.id)); i.should = numberOf(r.value) ?? null; }
    for (const r of rows) if (home.has(N(r.entity_in))) { const i = of(home.get(N(r.entity_in)), N(r.entity_out)); i.counts.push(N(r.id)); Object.assign(i, { now: numberOf(r.value) ?? null, at: r.time, by: N(r.creator) }); }
    for (const x of homes) for (const [item, i] of x.items) if (!i.links.length) x.items.delete(item);      // (counted once, and kept track of no more)
    return { got, homes, home };
  }
  const facesOf = async list => new Map((list.length ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, creator FROM mench.entities WHERE id = ANY($1::bigint[])`, [[...new Set(list.map(N))]]) : []).map(u => [N(u.id), { h: u.handle, name: u.name, cover: u.cover, by: N(u.creator) }]));
  const face = u => (u ? { handle: u.h, name: u.name, cover: u.cover } : null);

  // The items a member may put in a listing: the ones in a home they change, and the ones they made that are in none yet
  async function known(me, at, homes) {
    const theirs = (await q(`SELECT u.id FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out WHERE l.entity_in = $1 AND l.type = ${INCLUDE} AND u.creator = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL`, [at.list, me.id])).map(r => N(r.id));
    return facesOf([...theirs, ...homes.filter(x => x.may).flatMap(x => [...x.items.keys()])]);
  }
  // Who can be asked to count in a home: everybody in the spaces its connections are shared with, and in the ones under those: Map(member → the space the task is kept to)
  function askable(p, how, x) { const out = new Map(); for (const id of [...new Set(x.of.flatMap(l => l.in))]) if (p.byId.has(id) && (how.opens.has(id) || how.runs.has(id))) for (const who of spaces.everyone(p, id).keys()) if (!out.has(who)) out.set(who, id); return out; }

  /* The reports that were asked for and that this member may read, the newest first: tasks that reference @InventoryReport, each with the listing it is of, who counts, and, once it was sent, what was
     counted: the newest answer to it that references @InventoryReport too */
  async function reports(me, at, home = new Map(), only = '') {
    const list = await tasks.naming(me, [at.report], MOST.shown, only); if (!list.length) return [];
    const at$ = list.map(t => t.id), refs = await q(`SELECT l.intent_in, l.entity_in FROM mench.links l WHERE l.intent_in = ANY($1::bigint[]) AND l.entity_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL
      AND EXISTS (SELECT 1 FROM mench.links k WHERE k.entity_in = $2 AND k.entity_out = l.entity_in AND k.type = ${INCLUDE} AND k.intent_in IS NULL AND k.intent_out IS NULL) ORDER BY l.id DESC`, [at$, at.kind]);
    const sent = await q(`SELECT p.id, p.hashtag, p.creator, c.time, r.intent_out AS task, (SELECT json_agg(json_build_object('u', x.entity_in, 'v', x.value) ORDER BY x.id) FROM mench.links x WHERE x.intent_in = p.id AND x.entity_in IS NOT NULL AND x.value IS NOT NULL AND x.entity_out IS NULL AND x.intent_out IS NULL) AS said
      FROM mench.links r JOIN mench.intents p ON p.id = r.intent_in JOIN mench.chains c ON c.id = p.id WHERE r.intent_out = ANY($1::bigint[]) AND r.type = ${REPLY} AND p.body IS NOT NULL
        AND EXISTS (SELECT 1 FROM mench.links m WHERE m.intent_in = p.id AND m.entity_in = $2 AND m.entity_out IS NULL AND m.intent_out IS NULL) ORDER BY p.id`, [at$, at.report]);
    const listing = new Map(refs.map(r => [N(r.intent_in), N(r.entity_in)])), answer = new Map(sent.map(r => [N(r.task), r])), items = new Set((await q(`SELECT entity_out FROM mench.links WHERE entity_in = $1 AND type = ${INCLUDE} AND entity_out = ANY($2::bigint[]) AND intent_in IS NULL AND intent_out IS NULL`, [at.list, [...new Set(sent.flatMap(r => (r.said || []).map(x => N(x.u))))]])).map(r => N(r.entity_out)));
    const who = await facesOf([...listing.values(), ...items, ...sent.map(r => N(r.creator))]);
    return list.map(t => { const of = listing.get(t.id), x = home.get(of), l = x ? x.top[0] : null, a = answer.get(t.id);
      return { task: t.hashtag, listing: l ? l.h : (who.get(of) || {}).h || '', t: l ? l.t : t.title, people: t.people, author: t.author, due: t.due, state: t.state, done: t.done, at: t.stateAt || t.time, mine: t.forMe, can: t.on || undefined,
        sent: a ? { hashtag: a.hashtag, at: a.time, by: face(who.get(N(a.creator))), counts: (a.said || []).filter(s => items.has(N(s.u))).map(s => { const i = who.get(N(s.u)); return { h: i.h, name: i.name, cover: i.cover, n: numberOf(s.v) ?? null }; }) } : undefined }; });
  }

  // GET /api/inventory: every home this member reads with what it has, the items they may use, the reports, and who can be asked for one
  async function page(me) {
    signedIn(me);
    const at = await ids(); if (!at) return { ok: true, ready: false };
    const all = await read(me, at); if (!all) return { ok: true, ready: true, loading: true };
    const { homes, home } = all, may = homes.some(x => x.may), list = await reports(me, at, home), items = await known(me, at, homes), p = await spaces.now(), how = await spaces.of(me);
    const ask = may ? new Set(homes.filter(x => x.may).flatMap(x => [...askable(p, how, x).keys()])) : new Set(), faces = await facesOf([...homes.flatMap(x => [...x.items].flatMap(([id, i]) => [id, i.by])), ...ask].filter(Boolean)), of = id => items.get(id) || faces.get(id);
    return { ok: true, ready: true, reads: homes.length > 0, may, none: !homes.length || undefined, items: [...new Set([...items.keys(), ...homes.flatMap(x => [...x.items.keys()])])].map(id => { const u = of(id); return u && { h: u.h, name: u.name, cover: u.cover }; }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name)),
      homes: homes.map(x => { const [l] = x.top, up = l.up && !x.of.some(o => o.id === l.up) ? all.got.listings.find(o => o.id === l.up) : null;
        return { h: l.h, t: l.t, up: up ? up.t : '', with: x.top.length > 1 ? x.top.slice(1).map(o => o.t) : undefined, off: x.of.every(o => o.off) || undefined, inactive: x.of.every(o => o.inactive) || undefined, may: x.may || undefined,
          items: [...x.items].map(([id, i]) => ({ i: (of(id) || {}).h, should: i.should, now: i.now, at: i.at || undefined, by: (faces.get(i.by) || {}).name })).filter(i => i.i) }; }),
      reports: list, people: [...ask].map(id => face(faces.get(id))).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name)) };
  }
  // The number beside the tab: the items kept track of in the listings this member reads; where they read none, the reports they are still asked for. null while the listings are being read
  async function count(me) {
    const at = me.viaKey ? null : await ids(); if (!at) return 0;
    const all = await read(me, at, 3000); if (!all) return null;
    return all.homes.length ? new Set(all.homes.flatMap(x => [...x.items.keys()])).size : (await reports(me, at)).filter(r => r.mine && !r.done).length;
  }

  // GET /api/inventory?report=<the task's hashtag>: the form of one report, for whoever may set the state of its task: what is kept track of there, and how many there were when it was last counted
  async function asked(me, wanted) {
    signedIn(me);
    const { t, x, faces } = await reportOf(me, wanted), l = x.top[0];
    return { ok: true, task: t.task, t: l.t, street: l.street || '', due: t.due, done: t.done, can: t.can, by: t.author, sent: t.sent, items: [...x.items].map(([id, i]) => { const u = faces.get(id); return u && { h: u.h, name: u.name, cover: u.cover, should: i.should, now: i.now, at: i.at || undefined }; }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name)) };
  }
  // The task of a report, and the home it is of as who asked for it has it
  async function reportOf(me, wanted) {
    const at = await ids(), [t] = at && low(wanted) ? await reports(me, at, new Map(), low(wanted)) : [];
    if (!t || !t.listing) throw new pub.Say(Sx('SayThatReportIsNoLongerThereOrNotOpenToYou0m75', "That report is no longer there, or not open to you"));
    const [row] = await q(`SELECT creator FROM mench.intents WHERE lower(hashtag) = lower($1)`, [low(t.task)]), all = await read(asSelf(row.creator), at, 60000);
    if (!all) throw new pub.Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const x = all.homes.find(y => y.may && y.of.some(l => low(l.h) === low(t.listing)));
    if (!x) throw new pub.Say(Sx('SayWhoeverAskedForThisReportNoLongerLooksAfterT51am', "Whoever asked for this report no longer looks after that {listing}"));
    return { at, t, x, faces: await facesOf([...x.items.keys()]) };
  }

  /* ---------- what is changed ---------- */
  const chain = (run, site, me, c) => run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_value => $6, p_voids => $7) AS id`, [N(site.id), N(me.id), c.type ?? INCLUDE, c.a ?? null, c.b ?? null, c.v ?? null, c.voids ?? null]);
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
     { do: 'ask', listings, who, due, note }                      ask a member for a report of each: a task each
     { do: 'report', task, counts: { item: number }, note }       the report itself, by whoever the task was given to */
  async function act(site, me, body = {}) {
    signedIn(me);
    if (body.do === 'report') return report(site, me, body);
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
        if (!item) { const handle = await freeHandle(run, name); [{ id: item }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [N(site.id), N(me.id), ENTITY, '@' + handle + '\n' + (iconFor(name).icon || 'far fa-box') + '\n' + name]); item = N(item); await chain(run, site, me, { a: at.list, b: item }); }
        for (const x of homes) { const i = x.items.get(item); if (i && (should === null || i.should === should)) continue; await put(run, site, me, x, item, 'should', should); made++; } });
      const [u] = await q(`SELECT handle, name, coalesce(cover, '') AS cover FROM mench.entities WHERE id = $1`, [item]);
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

  // A report asked of a member: a task for each home, private to them, whoever asks and the space. One that is asked of them already and still open is left as it is
  async function ask(site, me, body, at, homes) {
    if (!homes.length) throw new pub.Say(Sx('SayChooseTheListingsToCount', "Choose the {listings} to count"));
    if (homes.length > MOST.asked) throw new pub.Say(Sx('SayThatIsMoreThanOneGoAsksForListingsAtMost8021', "That is more than one go asks for: {} {listings} at most", MOST.asked));
    const empty = homes.find(x => !x.items.size); if (empty) throw new pub.Say(Sx('SayNothingIsKeptTrackOfInYetAddItsItemsFirst8vud', "Nothing is kept track of in {} yet: add its items first", empty.top[0].t));
    const [who] = await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name FROM mench.entities WHERE lower(handle) = lower($1)`, [low(body.who)]), p = await spaces.now(), how = await spaces.of(me);
    if (!who) throw new pub.Say(Sx('SayChooseWhoCounts', "Choose who counts"));
    const at$ = homes.map(x => askable(p, how, x).get(N(who.id)) || 0), out = at$.indexOf(0); if (out >= 0) throw new pub.Say(Sx('SayIsInNoSpaceThatIsSharedWith1u5p', "{} is in no {space} that {} is shared with", who.name, homes[out].top[0].t));
    const named = new Map((await q(`SELECT id, handle FROM mench.entities WHERE id = $1`, [at.report])).map(u => [N(u.id), u.handle])), note = String(body.note || '').replace(/\r\n?/g, '\n').trim().slice(0, 1000);
    const open = new Set((await reports(me, at)).filter(r => !r.done && r.people.some(u => low(u.handle) === low(who.handle))).map(r => low(r.listing))); let made = 0, had = 0;
    for (const [i, x] of homes.entries()) {
      if (x.of.some(l => open.has(low(l.h)))) { had++; continue; }
      const text = [Sx('SayCountTheInventoryOf41wc', "Count the {inventory} of {}", inert(x.top[0].t)), ...(note ? ['', inert(note)] : []), '', '@' + x.of.find(l => l.id === x.on).h, '@' + named.get(at.report), '_@' + who.handle].join('\n');
      try { await tasks.create(site, me, { text, private: true, space: p.byId.get(at$[i]).handle, due: body.due || undefined, importing: !!me.admin }); made++; }
      catch (e) { if (!made || !(e instanceof pub.Say)) throw e; return { ok: true, made, had, left: homes.length - made - had, why: e.message }; }      // (as many as an hour allows)
    }
    log('[inventory] member ' + me.id + ' asked ' + N(who.id) + ' for ' + made + ' reports (' + had + ' open already)');
    return { ok: true, made, had, name: who.name };
  }

  // The report: what was counted, written as whoever counted. An item left empty stays as it was
  async function report(site, me, body) {
    const { t, x, faces, at } = await reportOf(me, body.task), said = body.counts && typeof body.counts === 'object' ? body.counts : {}; if (!t.can) throw new pub.Refuse(Sx('SayOnlyWhoeverThisReportIsAskedOfSendsIt', "Only whoever this report is asked of sends it"));
    const counts = [...x.items.keys()].map(id => ({ id, u: faces.get(id) })).filter(c => c.u && Object.hasOwn(said, c.u.h)).map(c => ({ ...c, n: numberOf(said[c.u.h]) })), bad = counts.find(c => c.n === undefined); if (bad) throw new pub.Say(Sx('SayWriteANumberForSuchAs66om1', "Write a number for {}, such as 6", bad.u.name));
    const told = counts.filter(c => c.n !== null).sort((a, b) => a.u.name.localeCompare(b.u.name)), note = String(body.note || '').replace(/\r\n?/g, '\n').trim().slice(0, 1000); if (!told.length) throw new pub.Say(Sx('SayCountAtLeastOneItem', "Count at least one item"));
    const [word] = await q(`SELECT handle FROM mench.entities WHERE id = $1`, [at.report]);
    const c = await tasks.comment(site, me, { task: t.task, text: [Sx('SayCountedTheInventoryOf56lo', "Counted the {inventory} of {}", inert(x.top[0].t)), ...(note ? ['', inert(note)] : []), '', ...told.map(z => '@' + z.u.h + ' ' + z.n), '@' + word.handle].join('\n') });
    await together(pool, async run => { for (const z of told) await put(run, site, me, x, z.id, 'now', z.n); });
    const set = t.done ? { ok: true } : await tasks.setState(site, me, { task: t.task, state: 'Finished' });
    log('[inventory] member ' + me.id + ' sent a report of ' + told.length + ' items for #' + t.task);
    return { ok: true, hashtag: c.hashtag, counted: told.length, done: !!(set && set.ok) };
  }
  return { page, count, asked, act };
};
Object.assign(module.exports, { numberOf, nameOf });
