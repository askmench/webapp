// App 7929284 on mench.com: Inventory (@Inventory), as pages of a phone app (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* The checks that are pending and those that are done, what each home has, and the items, each a view in the order Mench has them; and the check of a home: every item with how many there are, counted as somebody stands in
   front of it. Whoever reads no listing is shown the checks alone, and checks the homes they look after. */
const Sx = require('../say');
const SHOWS = require('../numbers')({ items: 'ItemsShownOfAHome' });
const few = i => i.should !== null && i.should !== undefined && i.now !== null && i.now !== undefined && i.now < i.should, of = i => (i.now === null || i.now === undefined ? '–' : i.now) + (i.should === null || i.should === undefined ? '' : '/' + i.should);

module.exports = async c => {
  const title = (await c.called('Inventory')).name; if (c.a.home) return count(c, title); if (c.a.check) return choose(c);
  const r = await c.read('inventory'), no = c.not(r, title); if (no) return no; if (!r.ready) return { title, wait: 5, rows: [] };
  const views = await c.menu('InventoryViews'), view = r.reads && views.some(v => v.key === c.a.view) ? c.a.view : 'checks', has = r.homes.filter(x => x.items.length), item = new Map(r.items.map(i => [i.h, i])), named = i => (item.get(i.i) || {}).name || '', x = c.a.of && r.homes.find(h => h.h === c.a.of);
  if (x) return { title: x.t, rows: x.items.length ? [...x.items].sort((p, q) => few(q) - few(p) || named(p).localeCompare(named(q))).map(i => ({ title: named(i), cover: (item.get(i.i) || {}).cover, about: i.at ? Sx('SayCountedBy6i2v', "counted {} by {}", c.ago(i.at), i.by || '') : Sx('SayNotCountedYet045f', "not counted yet"), value: of(i), tone: few(i) ? 'red' : undefined })) : [{ words: Sx('SayNothingIsKeptTrackOfHereYet4reg', "Nothing is kept track of here yet."), quiet: true }], does: x.check && x.items.length ? [{ name: Sx('SayCheckIt', "Check it"), at: c.here({ home: x.h }), main: true }] : undefined };
  const line = x => ({ title: x.t || x.title, about: [x.state, x.author && x.author.name, c.ago(x.at)].filter(Boolean).join(' · '), more: x.counts ? [...x.counts].sort((p, q) => few({ now: q.n, should: q.should }) - few({ now: p.n, should: p.should })).slice(0, SHOWS.items).map(i => i.name + ' ' + of({ now: i.n, should: i.should })).join(', ') : x.title, tone: x.short ? 'red' : undefined, at: !x.made && x.can && !x.done && x.mine && x.listing ? c.here({ home: x.listing }) : 'task/' + x.task });
  const open = r.reports.filter(x => !x.done), done = r.reports.filter(x => x.done), rows = view === 'listings' ? has.map(x => ({ title: x.t, about: x.with ? Sx('SayWith1333', "with {}", x.with.join(', ')) : x.up || undefined, more: [...x.items].sort((p, q) => few(q) - few(p)).slice(0, SHOWS.items).map(i => named(i) + ' ' + of(i)).join(', '), tone: x.items.some(few) ? 'red' : undefined, at: c.here({ of: x.h }) }))
    : view === 'items' ? r.items.map(i => ({ i, in: has.filter(x => x.items.some(y => y.i === i.h)) })).filter(x => x.in.length).map(({ i, in: at }) => { const all = at.map(x => x.items.find(y => y.i === i.h)), sum = k => (all.some(y => y[k] !== null && y[k] !== undefined) ? all.reduce((n, y) => n + (y[k] || 0), 0) : null), t = { now: sum('now'), should: sum('should') }; return { title: i.name, cover: i.cover, about: at.length === 1 ? Sx('Say1Listing25u1', "1 {listing}") : Sx('SayListings8f6b', "{} {listings}", c.n(at.length)), value: of(t), tone: all.some(few) ? 'red' : undefined }; })
      : [...open.map(line), ...(done.length ? [{ head: Sx('SayDone', "Done"), n: done.length }, ...done.slice(0, 40).map(line)] : [])];
  return { title, tabs: r.reads ? views.map(v => ({ name: v.name, at: c.here({ view: v.key === 'checks' ? '' : v.key }), on: v.key === view || undefined, n: v.key === 'checks' ? open.length || undefined : undefined })) : undefined,
    rows: rows.length ? rows : [{ words: view === 'checks' ? (r.sets ? Sx('SayNoInventoryReportIsPending', "No {inventory} report is pending") : Sx('SayAnAdministratorSaysFirstWhatEachHomeShouldHa4xch', "{An administrator} says first what each home should have. Then you check here whether it is there.")) : Sx('SayNothingIsKeptTrackOfYet', "Nothing is kept track of yet"), quiet: true }], does: r.sets ? [{ name: Sx('SayCheckInventory', "Check {inventory}"), at: c.here({ check: 1 }), main: true }] : undefined };
};
// which home: those somebody was asked to check first
async function choose(c) {
  const all = await c.more.inventory(c.me), find = String(c.a.q || '').trim().toLowerCase(), asks = (await c.read('inventory').catch(() => ({}))).form || [];
  return { title: (asks[0] && asks[0].home.t) || Sx('SayCheckInventory', "Check {inventory}"), find: all.length > 8 ? c.here({ check: 1, q: '' }) : undefined, typed: c.a.q || undefined, rows: all.filter(x => !find || x.t.toLowerCase().includes(find)).map(x => ({ title: x.t, about: [x.asked ? Sx('SayCheckIt', "Check it") : '', x.due ? c.day(x.due) : ''].filter(Boolean).join(' · ') || undefined, tone: x.asked ? 'red' : undefined, at: c.here({ home: x.h }) })) };
}
// what is there: each item with how many there are. One that is left empty stays as it was
async function count(c, title) {
  const r = await c.read('inventory', { home: c.a.home }), no = c.not(r, title); if (no) return no; const [asks] = r.asks || []; 
  return { title: r.t, rows: [{ words: (asks && asks.counts.t) || Sx('SayCheckInventory', "Check {inventory}") }, ...(asks && asks.counts.about ? [{ words: asks.counts.about, quiet: true }] : []), ...r.items.map(i => ({ asks: 'counts.' + i.h, kind: 'count', title: i.name, cover: i.cover, about: i.should === null ? undefined : Sx('SayOf8utm', "of {}", c.n(i.should)), most: i.should === null ? undefined : i.should })), { asks: 'note', kind: 'text', title: (asks && asks.note && asks.note.t) || Sx('SayAnythingToAdd4lxm', "Anything to add?") }],
    does: [{ name: Sx('SaySend', "Send"), to: 'inventory', with: { do: 'check', home: r.h }, main: true, then: 'back' }] };
}
