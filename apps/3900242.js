// App 3900242 on mench.com: Listings (@Listings), and its tab Mapping (@Mapping): what ties two listings to one another.
// What Mench is, in full: https://mench.com/about
'use strict';
/* On the ledger each is an Include link from one listing to the other, as every link between two entities is. Its value says what ties them: an entity of the
   list @ListingLinks, by its number (@123), which no rename changes. So one type of link holds every kind, and one more kind is one more entity on that list.

     @MirrorPricing    the second gets the prices of the first. Written by the connection that reads the pricing tool, and changed there alone
     @CalendarSync     a booking of the first closes the second. Written by the connection that reads the PMS, and changed there alone
     @SameRentalUnit   the two are one rental unit, listed more than once. Written as the member who maps them, here or in Direct Rentals

   Who wrote a link is where it comes from (apps/3900164.pmsimport.js, tie; joinsOf in portfolio.js). What @SameRentalUnit joins, one listing to the next, is one
   rental unit, a home below: two listings or ten, mapped at once or over time, by one member or by several. Direct Rentals (apps/7816010.js) shows it as one
   line with one rent, what its listings earned added up. Everywhere else each listing stays as it is.

   Mapped are listings by themselves and units, those Genie is on for whose settings the member may change (settable in portfolio.js), as in Direct Rentals.
   A multi-unit is several homes, and never mapped. */
const together = require('../together'), { titles } = require('../ledgerorder');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on the ledger
const N = Number, INCLUDE = 4230, VOID = 44395, low = s => String(s || '').toLowerCase().replace(/^@/, ''), MOST = 500;
const KINDS = { MirrorPricing: 'price', SameRentalUnit: 'unit', CalendarSync: 'calendar' };      // what the page calls each, as its menu does (apps/3900242.menus.js)

// What these links ({ a, b }) join: a function from an id to the one that stands for all it is joined with
function joined(links) {
  const up = new Map(), of = id => { let x = id; while (up.has(x)) x = up.get(x); return x; };
  for (const { a, b } of links) { const x = of(a), y = of(b); if (x !== y) up.set(y, x); }
  return of;
}
// The homes these listings are, multi-units aside: each the listings mapped to one another, by name, or one by itself. In the order of the first of each
function homesOf(listings, links) {
  const of = joined(links), at = new Map(listings.map((l, i) => [l.id, i])), homes = new Map();
  for (const l of listings) if (!l.multi) { const k = of(l.id); homes.set(k, [...(homes.get(k) || []), l]); }
  return [...homes.values()].map(home => home.sort((x, y) => titles(x.t, y.t))).sort((x, y) => at.get(x[0].id) - at.get(y[0].id));
}
/* Homes that look like one and are not mapped to one another yet: [{ homes, sure }]. One closes while the other is booked, and they are of one size or have one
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
/* Every two listings with a link between them, a line: { a, b, price, unit, calendar }, the one that leads the other first, else by name, and the lines by name.
   Of each kind there is, `by`: who wrote it; and `way`: '>' where a leads b, '<' where b leads a, '=' where each does. `is` finds a listing by its id, `of` what
   it is one rental unit with: two of one unit are so whichever of its other listings joins them; and `price` whether two have one price through others */
function pairsOf(links, is, of, price = () => null) {
  const lines = new Map(); for (const l of links) { const key = Math.min(l.a, l.b) + ' ' + Math.max(l.a, l.b); lines.set(key, [...(lines.get(key) || []), l]); }
  return [...lines.values()].map(all => {
    const leads = kind => { const from = new Set(all.filter(l => l.kind === kind).map(l => l.a)); return from.size === 1 ? [...from][0] : 0; }, ends = [all[0].a, all[0].b].sort((x, y) => titles(is(x).t, is(y).t));
    const a = leads('MirrorPricing') || leads('CalendarSync') || ends[0], line = { a, b: ends.find(id => id !== a), ...(of(ends[0]) === of(ends[1]) ? { unit: { by: [] } } : {}) };
    for (const [kind, k] of Object.entries(KINDS)) { const those = all.filter(l => l.kind === kind); if (those.length) line[k] = { way: those.every(l => l.a === a) ? '>' : those.every(l => l.b === a) ? '<' : '=', by: [...new Set(those.map(l => l.by))] }; }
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
  const unitId = async () => N(await born.idOf(q, 'SameRentalUnit').catch(() => 0)) || 0;
  const signedIn = me => { if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };
  const linesOf = (got, price = pricesOf(got.priced, got.over)) => { const at = new Map([...got.listings, ...got.ends].map(l => [l.id, l])); return pairsOf(got.links, id => at.get(id), joined(got.same), price); };

  // What the tab shows: every two listings that are linked (`pairs`); the listings, `can` where one may be mapped; the rental units listed more than once
  // (`homes`), and the ones that look like one (`alike`); and who wrote the links (`by`), which a line names by their place in it
  async function page(me) {
    signedIn(me);
    if (!(await unitId())) return { ok: true, ready: false };
    const got = await portfolio.linked(me); if (!got) return { ok: true, ready: true, loading: true };
    if (got.none || !got.any) return { ok: true, ready: true, none: !!got.none, may: false, listings: [], pairs: [], homes: [], alike: [], by: [] };
    const price = pricesOf(got.priced, got.over), lines = linesOf(got, price), at = new Map([...got.listings, ...got.ends].map(l => [l.id, l])), can = new Set(got.listings.filter(l => !l.multi).map(l => l.id)), told = new Set([...can, ...lines.flatMap(x => [x.a, x.b])]), who = [...got.by.keys()];
    const says = l => ({ h: l.h, t: l.t, up: (at.get(l.up) || {}).t || '', pic: l.pic, where: l.where, beds: l.beds, baths: l.baths, guests: l.guests, inactive: l.inactive, multi: l.multi, off: l.off, can: can.has(l.id) || undefined }), of = x => x && { ...x, by: x.by.map(id => who.indexOf(id)), ...(x.through ? { of: x.of.map(got.called), through: got.called(x.through) } : {}) };
    const homes = homesOf(got.listings, got.same), hs = list => list.map(l => l.h);
    return { ok: true, ready: true, may: true, listings: [...at.values()].filter(l => told.has(l.id)).sort((x, y) => titles(x.t, y.t)).map(says), pairs: lines.map(x => ({ a: at.get(x.a).h, b: at.get(x.b).h, price: of(x.price), unit: of(x.unit), calendar: of(x.calendar) })),
      homes: homes.filter(home => home.length > 1).map(hs), alike: alike(homes, got.links, price).map(x => ({ of: hs(x.homes.flat()), sure: x.sure })), by: who.map(id => { const { handle, name, cover, app } = got.by.get(id); return { h: handle, name, cover, app }; }) };
  }
  // The number beside the tab: how many pairs of listings are linked. null while the listings are still being read
  async function count(me) { if (me.viaKey) return 0; const got = await portfolio.linked(me, { wait: 3000 }); return got ? linesOf(got).length : null; }

  // { do: 'map', homes: [[handles], …] }: the listings of each become one rental unit, with whatever they were mapped to already
  // { do: 'part', listings: [handles], confirmed }: each is taken out of its rental unit, whose other listings stay together
  async function act(site, me, body = {}) {
    signedIn(me);
    const says = await unitId(), got = says && await portfolio.payouts(me, [], { wait: 60000 });
    if (!got) throw new pub.Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const find = h => { const l = got.listings.find(x => low(x.h) === low(h)); if (!l) throw new pub.Refuse(Sx('SayThatIsNotAListingGenieIsOnForWhoseSettingsYo7hs9', "That is not {a listing} {Genie} is on for whose settings you may change"));
      if (l.multi) throw new pub.Say(Sx('SayIsAMultiUnitWhichIsSeveralRentalUnitsChooseI6y41', "{} is {a multi-unit}, which is several rental units. Choose its units", l.t)); return l; };
    const some = list => (Array.isArray(list) ? list : []).slice(0, MOST), was = joined(got.same), gone = [], links = [];
    if (body.do === 'map') {
      const wanted = some(body.homes).map(list => [...new Set(some(list).map(find))].sort((x, y) => titles(x.t, y.t)));
      if (!wanted.length || wanted.some(list => list.length < 2)) throw new pub.Say(Sx('SayChooseTheListingsThatAreTheSameRentalUnitTwo7i5b', "Choose the {listings} that are the same rental unit: two at the least"));
      for (const [a, ...rest] of wanted) for (const b of rest) { const of = joined([...got.same, ...links]); if (of(a.id) !== of(b.id)) links.push({ a: a.id, b: b.id }); }      // (only what no link joins yet)
    } else if (body.do === 'part') {
      const out = new Set(some(body.listings).map(h => find(h).id)), stay = got.same.filter(l => !out.has(l.a) && !out.has(l.b)), now = joined(stay), falls = new Map();
      if (body.confirmed !== true) throw new pub.Say(Sx('SayTakingAListingOutOfItsRentalUnitIsConfirmedI4n62', "Taking {a listing} out of its rental unit is confirmed in a second {step}"));
      for (const l of got.same) if (!stay.includes(l)) gone.push(l.id);
      for (const id of got.same.flatMap(l => [l.a, l.b])) if (!out.has(id)) falls.set(was(id), (falls.get(was(id)) || new Set()).add(now(id)));      // the pieces a unit falls into without it are joined again
      for (const [a, ...rest] of [...falls.values()].map(s => [...s])) for (const b of rest) links.push({ a, b });
    } else throw new pub.Say(Sx('SayUnknownAction', "Unknown action"));
    const chain = (run, c) => run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_value => $6, p_voids => $7)`, [N(site.id), N(me.id), c.voids ? VOID : INCLUDE, c.a ?? null, c.b ?? null, c.voids ? null : '@' + says, c.voids ?? null]);
    if (gone.length || links.length) await together(pool, async run => { for (const id of gone) await chain(run, { voids: id }); for (const l of links) await chain(run, l); });
    return { ok: true, chains: gone.length + links.length };
  }
  return { page, count, act };
};
Object.assign(module.exports, { homesOf, alike, pairsOf, pricesOf });
