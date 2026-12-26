// App 3900242 on mench.com: Listings (@Listings), and its tab Mappings (@Mapping when it was born): what ties listings to one another.
// What Mench is, in full: https://mench.com/about
'use strict';
/* On the ledger each is an Include link from one listing to the other, as every link between two entities is. Its value says what ties them: an entity of the
   list @ListingLinks, by its number (@123), which no rename changes. So one type of link holds every kind, and one more kind is one more entity on that list.

     @MirrorPricing    the second gets the prices of the first. Written by the connection that reads the pricing tool, and changed there alone
     @CalendarSync     a booking of the first closes the second. Written by the connection that reads the PMS, and changed there alone
     @SameRentalUnit   the two are one rental unit, listed more than once. Written as the member who says so, here or in Arbitrage
     @SameTenancy      the two are let under one lease. Written as the member who says so, here or in Arbitrage

   Who wrote a link is where it comes from (apps/3900164.pmsimport.js, tie; joinsOf in portfolio.js). What a member's links of one kind join, one listing to the next, is
   one group, a home below: two listings or ten, tied at once or over time, by one member or by several. Arbitrage (apps/7816010.js) shows what either kind joins as one line
   with one rent, what its listings earned added up. Everywhere else each listing stays as it is.

   Tied are the listings whose settings the member may change, whether Genie is on for them or not (settable in portfolio.js); a price and a calendar are shown of those it is on for. A multi-unit stands for its units: tied to another listing it brings
   them all, and tied by itself, which is a link to the first of them, it says that its units belong together. One that is tied to nothing is no home, only its units are. */
const together = require('../together'), { titles } = require('../ledgerorder');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on the ledger
const { INCLUDE, VOID } = require('../ids');
const TIES = require('../numbers')({ most: 'ListingsTiedAtOnce' });
const N = Number, low = s => String(s || '').toLowerCase().replace(/^@/, '');
const READ = { price: 'MirrorPricing', calendar: 'CalendarSync' }, MINE = { unit: 'SameRentalUnit', tenancy: 'SameTenancy' };      // what a connection says, and what a member does: by what the page calls each, as its menu does (apps/3900242.menus.js)

// What these links ({ a, b }) join: a function from an id to the one that stands for all it is joined with
function joined(links) {
  const up = new Map(), of = id => { let x = id; while (up.has(x)) x = up.get(x); return x; };
  for (const { a, b } of links) { const x = of(a), y = of(b); if (x !== y) up.set(y, x); }
  return of;
}
// these links, and one from each multi-unit they tie to every unit of it
const whole = (listings, links) => { const tied = new Set(links.flatMap(l => [l.a, l.b])); return [...links, ...listings.filter(l => tied.has(l.up)).map(l => ({ a: l.up, b: l.id }))]; };
// The homes these listings are: each the listings that are tied to one another, by name, or one by itself. In the order of the first of each
function homesOf(listings, links) {
  const of = joined(whole(listings, links)), tied = new Set(links.flatMap(l => [l.a, l.b])), at = new Map(listings.map((l, i) => [l.id, i])), homes = new Map();
  for (const l of listings) if (!l.multi || tied.has(l.id)) { const k = of(l.id); homes.set(k, [...(homes.get(k) || []), l]); }
  return [...homes.values()].map(home => home.sort((x, y) => titles(x.t, y.t))).sort((x, y) => at.get(headsOf(x)[0].id) - at.get(headsOf(y)[0].id));
}
// the listings a home is known by: a unit whose multi-unit is in it is said with that one
const headsOf = home => home.filter(l => !home.some(m => m.id === l.up));
/* Homes that look like one and are not tied to one another yet: [{ homes, sure }]. One closes while the other is booked, and they are of one size or have one
   price (`sure`), or close with all the same others. A whole house closes with each of its rooms too, but is not of their size, and its rooms do not close
   one another */
function alike(homes, links, price = pricesOf(links.filter(l => l.kind === 'MirrorPricing'))) {
  const by = new Map(homes.flat().map(l => [l.id, l])), near = new Map(), pairs = [...new Map(links.filter(l => l.kind === 'CalendarSync' && by.has(l.a) && by.has(l.b)).map(l => [Math.min(l.a, l.b) + ' ' + Math.max(l.a, l.b), [l.a, l.b]])).values()];
  for (const [a, b] of pairs) for (const [x, y] of [[a, b], [b, a]]) near.set(x, (near.get(x) || new Set([x])).add(y));
  const size = l => l.beds !== null && l.baths !== null ? l.beds + '/' + l.baths : l.id, same = (a, b) => size(by.get(a)) === size(by.get(b)) || !!price(a, b), twins = (a, b) => near.get(a).size === near.get(b).size && [...near.get(a)].every(x => near.get(b).has(x));
  const mapped = homes.flatMap(home => home.slice(1).map(l => ({ a: home[0].id, b: l.id }))), was = joined(mapped), like = pairs.filter(([a, b]) => was(a) !== was(b) && (same(a, b) || twins(a, b))).map(([a, b]) => ({ a, b }));
  const now = joined([...mapped, ...like]), out = new Map();
  for (const home of homes) { const k = now(home[0].id); out.set(k, [...(out.get(k) || []), home]); }
  return [...out].filter(([, list]) => list.length > 1).map(([k, list]) => ({ homes: list, sure: like.every(l => now(l.a) !== k || same(l.a, l.b)) }));
}
/* Every two listings one of which follows the other, a line: { a, b, price, calendar }, the one that leads first, else by name, and the lines by name. Of each of the
   two, where there is one, `by`: who wrote it; and `way`: '>' where a leads b, '<' where b leads a, '=' where each does. `is` finds a listing by its id, and `price`
   whether two have one price through others */
function pairsOf(links, is, price = () => null) {
  const lines = new Map(); for (const l of links) if (Object.values(READ).includes(l.kind)) { const key = Math.min(l.a, l.b) + ' ' + Math.max(l.a, l.b); lines.set(key, [...(lines.get(key) || []), l]); }
  return [...lines.values()].map(all => {
    const leads = kind => { const from = new Set(all.filter(l => l.kind === kind).map(l => l.a)); return from.size === 1 ? [...from][0] : 0; }, ends = [all[0].a, all[0].b].sort((x, y) => titles(is(x).t, is(y).t));
    const a = leads(READ.price) || leads(READ.calendar) || ends[0], line = { a, b: ends.find(id => id !== a) };
    for (const [k, kind] of Object.entries(READ)) { const those = all.filter(l => l.kind === kind); if (those.length) line[k] = { way: those.every(l => l.a === a) ? '>' : those.every(l => l.b === a) ? '<' : '=', by: [...new Set(those.map(l => l.by))] }; }
    const through = line.price ? null : price(line.a, line.b); if (through) line.price = through;
    return line;
  }).sort((x, y) => titles(is(x.a).t, is(y.a).t) || titles(is(x.b).t, is(y.b).t));
}
/* Whether two listings have one price, by a link of their own or through others: { way, by, of: [the two the prices are linked at], through: the one they come from },
   or null. A unit has the prices of its multi-unit (`over`), and the ones mapped to one listing all have its prices: way '=' where neither of the two is it */
function pricesOf(priced, over = new Map()) {
  const lead = new Map(priced.map(l => [l.b, l])), any = new Set(priced.flatMap(l => [l.a, l.b])), at = x => any.has(x) ? x : any.has(over.get(x)) ? over.get(x) : 0, from = x => lead.has(x) ? lead.get(x).a : x;
  return (a, b) => { const x = at(a), y = at(b), z = x && from(x); if (!x || !y || x === y || z !== from(y)) return null; return { way: z === x ? '>' : z === y ? '<' : '=', by: [...new Set([x, y].filter(i => lead.has(i)).map(i => lead.get(i).by))], of: [x, y], through: z }; };
}

module.exports = ({ q, pool, pub, portfolio, born }) => {
  const kindId = async k => N(await born.idOf(q, MINE[k]).catch(() => 0)) || 0, tiesOf = (got, k) => got.ties.filter(l => l.kind === MINE[k]);
  const signedIn = me => { if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };
  // every listing a page of these says something of, by its id: the member's own, and the ones at the other end
  const isOf = got => new Map([...got.listings, ...got.ends].map(l => [l.id, l])), linesOf = (got, price = pricesOf(got.priced, got.over)) => { const at = isOf(got); return pairsOf(got.links, id => at.get(id), price); };
  /* What the member's links of one kind join, each a group: { of, by, seen }: the listings it is known by, who said so, and whether a line of two listings (`lines`) shows it
     already, since it is of those two alone */
  const groupsOf = (got, k, lines) => { const ties = tiesOf(got, k); return homesOf([...got.listings, ...got.ends], ties).filter(home => home.length > 1).map(home => { const of = headsOf(home), ids = new Set(home.map(l => l.id));
    return { of, by: [...new Set(ties.filter(l => ids.has(l.a) || ids.has(l.b)).map(l => l.by))], seen: of.length === 2 && lines.some(x => of.every(l => l.id === x.a || l.id === x.b)) || undefined }; }); };

  // What the tab shows: every two listings one of which follows the other (`pairs`); what the member's own kinds join (`groups`: { unit, tenancy }); the listings, `can` where one may be
  // tied; the rental units that look listed more than once (`alike`); and who wrote the links (`by`), which the others name by their place in it
  async function page(me) {
    signedIn(me);
    if (!(await kindId('unit'))) return { ok: true, ready: false };
    const got = await portfolio.linked(me); if (!got) return { ok: true, ready: true, loading: true };
    if (got.none || !got.any) return { ok: true, ready: true, none: !!got.none, may: false, listings: [], pairs: [], groups: { unit: [], tenancy: [] }, alike: [], by: [] };
    const price = pricesOf(got.priced, got.over), lines = linesOf(got, price), at = isOf(got), can = new Set(got.listings.map(l => l.id)), who = [...got.by.keys()], hs = list => list.map(l => l.h), names = ids => ids.map(id => who.indexOf(id)).filter(i => i >= 0);
    const says = l => ({ h: l.h, t: l.t, up: (at.get(l.up) || {}).t || '', of: (at.get(l.up) || {}).h, units: l.multi ? got.listings.filter(x => x.up === l.id).length : undefined, pic: l.pic, street: l.street, where: l.where, beds: l.beds, baths: l.baths, guests: l.guests, inactive: l.inactive, multi: l.multi, off: l.off, can: can.has(l.id) || undefined });
    const link = x => x && { ...x, by: names(x.by), ...(x.through ? { of: x.of.map(got.called), through: got.called(x.through) } : {}) }, groups = k => groupsOf(got, k, lines).map(g => ({ ...g, of: hs(g.of), by: names(g.by) }));
    return { ok: true, ready: true, may: true, listings: [...at.values()].sort((x, y) => titles(x.t, y.t)).map(says), pairs: lines.map(x => ({ a: at.get(x.a).h, b: at.get(x.b).h, price: link(x.price), calendar: link(x.calendar) })), groups: { unit: groups('unit'), tenancy: groups('tenancy') },
      alike: alike(homesOf(got.listings.filter(l => !l.off), tiesOf(got, 'unit')), got.links, price).map(x => ({ of: hs(x.homes.flatMap(headsOf)), sure: x.sure })), by: who.map(id => { const { handle, name, cover, app } = got.by.get(id); return { h: handle, name, cover, app }; }) };
  }
  // The number beside the tab: its lines, and the groups none of them shows. null while the listings are still being read
  async function count(me) { if (me.viaKey) return 0; const got = await portfolio.linked(me, { wait: 3000 }), lines = got && linesOf(got); return got ? lines.length + Object.keys(MINE).flatMap(k => groupsOf(got, k, lines)).filter(g => !g.seen).length : null; }

  // { do: 'map', kind: 'unit' | 'tenancy', homes: [[handles], …], out: [handles], confirmed }: each of `out` is taken out of what this kind ties it to, whose other listings stay
  // together; then the listings of each home are tied, with whatever they were tied to already. A multi-unit alone is a home of its units
  async function act(site, me, body = {}) {
    signedIn(me);
    const kind = Object.hasOwn(MINE, String(body.kind)) ? String(body.kind) : '', says = kind && await kindId(kind), got = says && await portfolio.payouts(me, [], { wait: 60000 });
    if (body.do !== 'map' || !says) throw new pub.Say(Sx('SayUnknownAction', "Unknown action"));
    if (!got) throw new pub.Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const find = h => { const l = got.listings.find(x => low(x.h) === low(h)); if (!l) throw new pub.Refuse(Sx('SayThatIsNotAListingWhoseSettingsYouMayChange', "That is not {a listing} whose settings you may change")); return l; };
    const some = list => (Array.isArray(list) ? list : []).slice(0, TIES.most), ties = tiesOf(got, kind), tied = (links, l) => links.some(x => x.a === l.id || x.b === l.id), units = l => got.listings.filter(x => x.up === l.id);
    const out = new Set(some(body.out).map(find).flatMap(l => tied(ties, l) ? [l, ...units(l)] : [l]).map(l => l.id)), stay = ties.filter(l => !out.has(l.a) && !out.has(l.b)), gone = ties.filter(l => !stay.includes(l)).map(l => l.id), links = [];
    const homes = some(body.homes).map(list => { const all = headsOf([...new Set(some(list).map(find))]).sort((x, y) => titles(x.t, y.t)), [l] = all; return all.length === 1 && l.multi ? [l, tied(stay, l) ? l : units(l)[0]].filter(Boolean) : all; });
    if (homes.some(home => home.length < 2) || (!homes.length && !out.size)) throw new pub.Say(Sx('SayChooseTheListingsThatBelongTogetherTwoAtTheL2iom', "Choose the {listings} that belong together: two at the least, or {a multi-unit} for all its units"));
    if (out.size && body.confirmed !== true) throw new pub.Say(Sx('SayTakingAListingOutOfAMappingIsConfirmedInASec391w', "Taking {a listing} out of {a mapping} is confirmed in a second {step}"));
    const tie = (a, b) => { const of = joined([...stay, ...links]); if (of(a) !== of(b)) links.push({ a, b }); };      // (only what no link joins yet)
    const was = joined(whole(got.listings, ties)), now = joined(whole(got.listings, stay)), left = new Set([...out].map(was)), falls = new Map();      // the pieces a home falls into without them are tied again
    for (const id of ties.flatMap(l => [l.a, l.b])) if (!out.has(id) && left.has(was(id))) falls.set(was(id), (falls.get(was(id)) || new Set()).add(now(id)));
    for (const [a, ...rest] of [...falls.values()].map(s => [...s])) for (const b of rest) tie(a, b);
    for (const [a, ...rest] of homes) for (const b of rest) tie(a.id, b.id);
    const chain = (run, c) => run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_value => $6, p_voids => $7)`, [N(site.id), N(me.id), c.voids ? VOID : INCLUDE, c.a ?? null, c.b ?? null, c.voids ? null : '@' + says, c.voids ?? null]);
    if (gone.length || links.length) await together(pool, async run => { for (const id of gone) await chain(run, { voids: id }); for (const l of links) await chain(run, l); });
    return { ok: true, chains: gone.length + links.length };
  }
  return { page, count, act };
};
Object.assign(module.exports, { joined, homesOf, headsOf, alike, pairsOf, pricesOf });
