// @ts-check
// App 9347229 on mench.com: Genie Law (@GenieLaw). Its pages in plain words, for whoever reads a page without running its program.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A page of Mench is drawn in the browser, and most of what looks pages up, a search engine or an AI that answers from the web, reads only what a page is sent with. So a page of the law is sent with its words in it to whoever is
   not signed in, and the browser draws over them. It says what the law on Mench says, and nothing else:

     /genielaw               the countries, their states and provinces, and the cities whose own rules are held
     the app of a place      its own rules by subject, its cities, and by their titles the rules that hold there from above
     /genielaw/@ACity        the city's own rules, and by their titles those that hold there from above
     an intent of the law    a rule with all it says, a law with its rules, a question with how every place settles it

   Found here is what the first intent leads to. Nothing else that names @GenieLaw is: what a member asked the agent names it too, and is theirs.

   One thing goes by one address, whichever opened it: a place by that of its app, a city by that of Genie Law with the city behind it, all else by that of its intent, at the site the first intent is at home on. That site lists
   them in /sitemap.xml, each with the day something of it was last written, and says in /robots.txt where the list is. */
const Sx = require('../say');
const { flat } = /** @type {any} */ (require('./7763693.sharecard')), { nearest, up } = /** @type {any} */ (require('./9347229'));
const low = (/** @type {any} */ v) => String(v || '').toLowerCase(), byName = (/** @type {any} */ a, /** @type {any} */ b) => a.name.localeCompare(b.name);

/** @param {{ law: any, home: (id: number) => Promise<string>, genie?: () => Promise<{ name: string, url: string } | null>, esc: (s: any) => string }} at
    law: the law as it is read (apps/9347229.js); home: the site an intent is at home on, as https://its.host; genie: the site that shows what Genie does */
module.exports = ({ law, home, genie = async () => null, esc }) => {
  const kept = new WeakMap();      // what stands at which address, for the law as it was last read
  /** @param {any} h */
  function plan(h) {
    if (kept.has(h)) return kept.get(h);
    const named = (/** @type {number} */ id) => h.names.get(id) || { handle: '', name: '' }, top = '/' + low(named(h.root.app).handle), tree = new Set(), places = new Map(), towns = new Map(), parts = new Map(), found = new Map();
    (function walk(/** @type {any} */ x) { if (!x || tree.has(x)) return; tree.add(x); for (const id of x.kids) walk(h.nodes.get(id)); })(h.root);
    for (const p of h.places.values()) { places.set(p.node, p); for (const s of [...p.laws, ...p.cities]) { const x = h.nodes.get(s.id); if (p.cities.includes(s)) towns.set(x, { p, c: s }); for (const r of s.rules) parts.set(r, { p, of: x }); parts.set(x, { p }); } }
    const app = (/** @type {any} */ p) => '/' + low(named(p.app).handle), city = (/** @type {any} */ t) => '/@' + named(t.c.place).handle;
    const address = (/** @type {any} */ x) => (x === h.root ? top : places.has(x) ? app(places.get(x)) : towns.has(x) ? top + city(towns.get(x)) : '/' + x.hashtag);
    for (const x of tree) for (const at of ['/' + x.hashtag, address(x), ...(places.has(x) ? [top + '/@' + named(places.get(x).id).handle] : towns.has(x) ? [app(towns.get(x).p) + city(towns.get(x))] : [])]) found.set(low(at), x);
    const out = { named, tree, places, towns, parts, found, address }; kept.set(h, out); return out;
  }
  const link = (/** @type {string} */ to, /** @type {string} */ text) => '<a href="' + esc(to) + '">' + esc(text) + '</a>', list = (/** @type {string[]} */ rows) => (rows.length ? '<ul>' + rows.map(r => '<li>' + r + '</li>').join('') + '</ul>' : '');
  const words = (/** @type {string} */ t) => String(t || '').split('\n').filter(l => l.trim()).map(l => '<p>' + esc(l) + '</p>').join(''), titled = (/** @type {number} */ n, /** @type {string} */ inside, /** @type {string} */ rest) => (rest ? '<h' + n + '>' + inside + '</h' + n + '>' + rest : '');

  /** What an address shows of the law, for whoever reads the page as it is sent: { title, about, one, at, md: what a link to it says (apps/7763693.sharecard.js), head, body: what the page is sent with }, or null where it shows none of it
      @param {string} path */
  async function of(path) {
    const h = await law.now(), x = h.root && plan(h).found.get(low(path).replace(/\/+$/, '')); if (!x) return null;
    const { named, places, towns, parts, address } = plan(h), p = places.get(x), t = towns.get(x), its = parts.get(x), question = h.questions.find((/** @type {any} */ y) => y.id === x.id), origin = await home(h.root.id), site = await genie().catch(() => null);
    const title = (/** @type {any} */ y) => (towns.has(y) ? law.titleOf(h, towns.get(y).p, towns.get(y).c.place) : places.has(y) || y === h.root ? named(y.app).name : y.title), to = (/** @type {any} */ y) => link(address(y), title(y));
    const facts = (/** @type {any} */ r) => { const l = law.line(h, r); return '<p>' + [l.v && esc(Sx('SayItComesTo0deh', "It comes to {}", l.v)), l.cite && (l.url ? link(l.url, l.cite) : esc(l.cite)), l.who.length && esc(Sx('SayEnforcedBy4uwm', "Enforced by {}", l.who.map((/** @type {any} */ w) => w.name).join(', '))), l.changes && esc(Sx('SayItChangesOn6iln', "It changes on {}: {}", l.changes.slice(0, 10), l.changes.slice(10).trim())), l.sure && esc(l.sure.name + (l.read ? ', ' + l.read : ''))].filter(Boolean).join(' · ') + '</p>'; };
    const rule = (/** @type {number} */ n) => (/** @type {any} */ r) => titled(n, to(r), words(r.says) + facts(r)), city = (/** @type {any} */ c) => link(address(h.nodes.get(c.id)), named(c.place).name), cities = (/** @type {any} */ y) => y.cities.map((/** @type {any} */ c) => ({ name: named(c.place).name, says: city(c) })).sort(byName).map((/** @type {any} */ c) => c.says);
    const below = (/** @type {any[]} */ all, full = false) => list(all.map(b => ({ name: named(b.id).name, says: link(address(b.node), named(b.id).name) + (full && b.cities.length ? ': ' + cities(b).join(', ') : '') })).sort(byName).map(b => b.says));
    const above = (/** @type {any[][]} */ own, /** @type {any[]} */ levels) => { const holds = nearest([...own, ...levels.map(a => a.rules)]); return levels.map(a => titled(2, to(a.node), list(holds.filter((/** @type {any} */ r) => !r.city && r.of === a.id).map(to)))).join(''); };
    const settled = (/** @type {number} */ answer, /** @type {(r: any) => string} */ says) => list(h.rules.filter((/** @type {any} */ r) => r.answer === answer).sort((/** @type {any} */ a, /** @type {any} */ b) => a.where.localeCompare(b.where)).map((/** @type {any} */ r) => link(address(r), r.where + says(r))));
    const body = x === h.root ? words(x.when) + h.lands.map((/** @type {any} */ l) => titled(2, to(l.node), below(l.below, true))).join('') + list(x.kids.map((/** @type {number} */ id) => h.nodes.get(id)).filter((/** @type {any} */ y) => y && !places.has(y)).map(to))
      : p ? words(x.when) + h.subjects.map((/** @type {any} */ s) => titled(2, to(h.nodes.get(s.id)), s.questions.flatMap((/** @type {any} */ y) => p.rules.filter((/** @type {any} */ r) => r.question === y.id)).map(rule(3)).join(''))).join('') + titled(2, esc(Sx('SayTheRulesOfEachCityAndCountyInIt', "The rules of each city and county in it")), list(cities(p))) + titled(2, esc(Sx('SayTheLawOfEachPlaceInIt', "The law of each place in it")), below(p.below)) + above([p.rules], up(p.above))
      : t ? words(x.when) + t.c.rules.map(rule(2)).join('') + above([t.c.rules], up(t.p))
      : its && its.of ? words(x.when) + words(x.says) + facts(x) + (h.answers.has(x.answer) ? titled(2, to(h.nodes.get(x.question)), '<p>' + to(h.answers.get(x.answer).answer) + '</p>') : '') + titled(2, to(its.of), list(its.of.kids.map((/** @type {number} */ id) => h.nodes.get(id)).filter((/** @type {any} */ r) => r && r !== x).map(to)))
      : its ? words(x.when) + words(x.says) + x.kids.map((/** @type {number} */ id) => h.nodes.get(id)).filter(Boolean).map(rule(2)).join('')
      : question ? words(x.when) + words(x.says) + question.answers.map((/** @type {any} */ a) => titled(2, to(a), settled(a.id, r => (r.value ? ' (' + r.value + ')' : '')))).join('')
      : words(x.when) + words(x.says) + (h.answers.has(x.id) ? titled(2, to(h.nodes.get(h.answers.get(x.id).question.id)), settled(x.id, r => ': ' + r.title)) : list(x.kids.map((/** @type {number} */ id) => h.nodes.get(id)).filter(Boolean).map(to)));
    // where it stands, from the top: what a search engine shows above a result, and the way from one page to the next
    const way = [h.root, ...(p || its ? up(p || its.p).reverse().map(a => a.node) : []), ...(its && its.of ? [its.of] : []), x].filter((y, i, all) => all.indexOf(y) === i), name = (/** @type {any} */ y) => (towns.has(y) ? named(towns.get(y).c.place).name : places.has(y) ? named(places.get(y).id).name : title(y));
    return { ...(p || t || x === h.root ? { title: t ? title(x) : law.titleOf(h, p) } : {}), ...(t ? { about: flat(t.c.rules.map((/** @type {any} */ r) => r.title).join('. ') + '.', 200) } : {}), one: origin + address(x), at: origin + address(x), md: '/' + x.hashtag + '.md',
      head: '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: way.map((y, i) => ({ '@type': 'ListItem', position: i + 1, name: name(y), item: origin + address(y) })) }).replace(/</g, '\\u003c') + '</script>\n',
      body: '<div class="head"><h1>' + esc(title(x)) + '</h1></div><div class="amseo">' + body + '<p>' + way.slice(0, -1).map(y => link(address(y), name(y))).join(' › ') + '</p><p>' + esc(Sx('SayThisIsInformationNotLegalAdvice7ezp', "This is information, not legal advice.")) + '</p>'
        + (site ? '<p>' + esc(Sx('SayGenieAIGoesByTheseRulesWhenItAnswersYourGues5pj7', "{Genie AI} goes by these rules when it answers your {guests}. See what it does: {}", '\u0001')).replace('\u0001', () => link(site.url, site.name)) + '</p>' : '') + '</div>' };
  }
  /** Whether this is the site the law is at home on @param {string} origin */
  const here = async origin => { const h = await law.now(); return !!h.root && await home(h.root.id) === origin; };
  /** Every address of the law, for a search engine: /sitemap.xml, or '' on a site the law is not at home on @param {string} origin */
  async function map(origin) {
    if (!await here(origin)) return ''; const h = await law.now(), { tree, places, towns, address } = plan(h), last = (/** @type {any} */ x) => [x, ...((places.get(x) || (towns.get(x) || {}).c || {}).rules || [])].map(y => y.time).sort().pop().slice(0, 10);
    return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + [...tree].map(x => '<url><loc>' + esc(origin + address(x)) + '</loc><lastmod>' + last(x) + '</lastmod></url>').join('\n') + '\n</urlset>\n';
  }
  return { of, here, map };
};
