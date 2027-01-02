// Connectors, a connection as the page draws it (apps/3900164.page.js, apps/3900164.page.connections.js): the report of its last run stands under it steadily. Run: node apps/3900164.page.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const page = read('3900164.page.js'), conns = read('3900164.page.connections.js');
const cut = (src, from, to) => { const i = src.indexOf(from), j = src.indexOf(to, i + from.length); assert.ok(i >= 0 && j > i, from); return src.slice(i, j); }, fn = (src, from) => cut(src, from, '\n  }\n') + '\n  }\n';

// a run as the server says it in brief, in the list of connections and in its report alike
const run = (more = {}) => ({ what: 'import', state: 'done', started: '2027-01-02T16:10:00.000Z', finished: '2027-01-02T16:27:00.000Z', done: 1, of: 1, requests: 5, interactions: 41, error: '', ...more }), report = (r = run()) => ({ ok: true, run: r, kinds: [{ handle: 'PMSEmails', read: 3 }] });
const rules = kept => new Function('pmsKept', cut(page, '  const pmsShows = ', '  const pmsCard = ') + ' return { pmsShows, pmsRunOf, pmsHas, pmsSettled };')(kept);

{ // one rule says whether a report stands under a connection, and whether the page has to ask for it
  const kept = new Map(), { pmsShows, pmsHas, pmsSettled } = rules(kept), c = { handle: 'Mail', run: run() };
  assert.deepStrictEqual([pmsShows({ handle: 'Mail', run: null }), pmsShows({ handle: 'Mail', run: run({ how: 'sync' }) }), pmsShows(c), pmsShows({ handle: 'Mail', run: run({ how: 'update' }) })], [false, false, true, true], 'what the clock started has no report, anything else has, however long ago it ended');
  assert.deepStrictEqual([pmsHas(c), pmsSettled(c)], [false, false]); kept.set('mail', report());
  assert.deepStrictEqual([pmsHas(c), pmsSettled(c)], [true, true], 'the page holds it as it stands: nothing is asked for');
  assert.deepStrictEqual([pmsHas({ handle: 'Mail', run: run({ state: 'running', finished: null }) }), pmsSettled({ handle: 'Mail', run: run({ state: 'running', finished: null }) })], [true, false], 'one that goes on is asked for');
  assert.deepStrictEqual([pmsHas({ handle: 'Mail', run: run({ started: '2027-01-02T18:00:00.000Z' }) }), pmsHas({ handle: 'Mail', run: run({ what: 'preview' }) })], [false, false], 'a report of an earlier run is not the one of this run');
  assert.strictEqual(pmsSettled({ handle: 'Mail', run: run({ interactions: 42 }) }), false, 'the run says something else than the report the page holds');
}
{ // the card and what is asked for once it stands go by that rule, and by no age of the run
  const card = cut(page, "const first = !!c.run && c.run.state === 'running'", '\n');
  assert.ok(/pmsShows\(c\) \? \(pmsHas\(c\) \? pmsHtml\(c\.handle, pmsKept\.get\(key\)\) : pmsRunLine\(c\.run, c\.handle\)\) : ''/.test(card) && !/Date\.now\(\)/.test(card), 'a card is drawn with the report the page holds');
  const asked = [], kept = new Map([['held', report()], ['goes', report(run({ state: 'running', finished: null }))], ['gone', report()]]), r = { connections: [{ handle: 'Held', run: run() }, { handle: 'New', run: run() }, { handle: 'Goes', run: run({ state: 'running', finished: null }) }, { handle: 'Clock', run: run({ how: 'sync' }) }, { handle: 'Gone', run: null }] };
  const has = { pmsKept: kept, pmsWide: new Set(), location: { search: '', pathname: '/' }, history: { replaceState() {} }, URLSearchParams, toast() {}, setTimeout() {}, pmsMailOpen() {}, pmsFollow() {}, pmsReport: h => asked.push(h), ...rules(kept) };
  const cnLive = new Function(...Object.keys(has), 'let pmsSeen = null, pmsCame = 0;\n' + fn(page, '  function cnLive(r, of) {') + ' return cnLive;')(...Object.values(has));
  cnLive(r, 'GoogleWorkspace')(); assert.deepStrictEqual(asked, ['New', 'Goes'], 'asked for where the page has none, and where the run goes on'); assert.ok(!kept.has('gone'), 'a run the server no longer holds has no report');
  cnLive(r, 'GoogleWorkspace')(); assert.deepStrictEqual(asked, ['New', 'Goes', 'New', 'Goes'], 'a page drawn again asks the same, and never for what it holds');
}
{ // what stands under a connection is left as it is where the server says the same again
  let drawn = 0; const boxes = new Map(), kept = new Map(), box = of => ({ dataset: of ? { of } : {}, innerHTML: of ? 'as the card drew it' : 'the line of the run' });
  const has = { pmsKept: kept, pmsBox: h => boxes.get(h), pmsHtml: (h, r) => 'drawn ' + ++drawn + ' ' + r.run.interactions, pmsSay() {}, ...rules(kept) }, pmsDraw = new Function(...Object.keys(has), fn(conns, '  function pmsDraw(handle, r) {') + ' return pmsDraw;')(...Object.values(has));
  boxes.set('Mail', box()); pmsDraw('Mail', report()); assert.deepStrictEqual([drawn, boxes.get('Mail').innerHTML, boxes.get('Mail').dataset.of], [1, 'drawn 1 41', 'import 2027-01-02T16:10:00.000Z']);
  pmsDraw('Mail', report()); assert.strictEqual(drawn, 1, 'the same again: nothing is drawn');
  boxes.set('Mail', box('import 2027-01-02T16:10:00.000Z')); pmsDraw('Mail', report()); assert.deepStrictEqual([drawn, boxes.get('Mail').innerHTML], [1, 'as the card drew it'], 'a card drawn with what the page holds is not drawn over');
  boxes.set('Mail', box()); pmsDraw('Mail', report()); assert.strictEqual(drawn, 2, 'a card that had only the line of its run gets the report');
  pmsDraw('Mail', report(run({ interactions: 50 }))); assert.deepStrictEqual([drawn, boxes.get('Mail').innerHTML], [3, 'drawn 3 50'], 'and what changed is drawn');
  pmsDraw('Mail', { ok: true, run: null, kinds: [] }); assert.strictEqual(drawn, 3);
}
(async () => { // each connection with something under way is followed by itself, and the page is drawn again once when an import ends
  const timers = [], says = new Map(), drawn = [], live = new Set(); let renders = 0, at = 0;
  const has = { ask: async u => says.get(decodeURIComponent(u.split('=')[1]))(), pmsDraw: h => drawn.push(h), pmsLive: live, pmsHere: () => true, render: () => { renders++; }, setTimeout: f => { timers.push(f); return timers.length; }, clearTimeout: id => { if (id) timers[id - 1] = null; }, encodeURIComponent };
  const pmsReport = new Function(...Object.keys(has), cut(conns, '  const pmsTimers = new Map();', '  async function pmsReport(handle) {') + fn(conns, '  async function pmsReport(handle) {') + ' return pmsReport;')(...Object.values(has));
  const going = () => report(run({ state: 'running', finished: null })); says.set('One', going); says.set('Two', going);
  await pmsReport('One'); await pmsReport('Two'); assert.deepStrictEqual([timers.filter(Boolean).length, [...live]], [2, ['one', 'two']], 'two that go on at once are both followed');
  says.set('One', () => report()); at = timers.length; await timers[0](); assert.deepStrictEqual([renders, timers.slice(at).length, [...live]], [1, 0, ['two']], 'the one that ended is followed no more');
  await timers[1](); assert.deepStrictEqual([renders, timers.filter(Boolean).length, timers.length], [1, 1, 3], 'and the other goes on, with one question ahead of it');
  says.set('Three', () => report()); await pmsReport('Three'); assert.strictEqual(renders, 1, 'one that was over when it was asked for draws no page again');
  console.log('a connection on the page: the report of its last run stands in its card, is asked for only while the run goes on, and each run is followed by itself');
})().catch(e => { console.error(e); process.exit(1); });
