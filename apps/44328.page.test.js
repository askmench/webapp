// App 44328 on mench.com: a walk through a tree of intents. How many steps are left, and what of a visitor's walk is kept in their browser until they sign in. What Mench is, in full: https://mench.com/about
// How it looks and moves was tried in a browser. Run: node apps/44328.page.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '44328.page.js'), 'utf8'), cut = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + from.length); assert.ok(a > 0 && b > a, 'not where it was: ' + from); return src.slice(a, b); };
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } };

// a tree: { hashtag: [what it leads to, what it asks, whether it says something of its own] }
const TREE = { Top: [['Ask', 'Rest', 'Pick', 'End']], Ask: [['Tent', 'Van'], 'single'], Tent: [['Pegs', 'Wind'], '', 'words'], Pegs: [[], '', 'words'], Wind: [[], '', 'words'], Van: [['Water'], '', 'words'], Water: [[], '', 'words'], Rest: [[], '', 'words'], Pick: [['One', 'Two'], 'multi'], One: [['Deep']], Deep: [[], '', 'words'], Two: [[]], End: [[], '', 'words'] };
function world({ signed = false, kept = {}, app } = {}) {
  const store = { ...kept }, saved = [], intents = Object.fromEntries(Object.entries(TREE).map(([hashtag, [next, input, text]]) => [hashtag, { hashtag, title: hashtag, text: text || '', next: [...next], input: input || null, pick: input || undefined, options: input ? next.map(h => ({ hashtag: h, title: h })) : undefined }]));
  const at = vm.runInNewContext(cut('  const fx = { box: null', '  // An intent that waits for the payment').replace(/const fxNow = [^\n]*/, 'const fxNow = () => null;') + cut('  // where the way leads from a step', '  /* A form of an app (apps/6016312.trees.js') + 'const fxApp = () => null, fxSettled = tag => tag === fx.data.settled, fxStep = () => ({}), fxTold = v => !!v, fxHeld = p => !p.quiet && p.input === "single" && !fxAns(p.hashtag).picks.length ? "held" : "";'
    + cut("  /* A visitor's walk is kept in their own browser", '  // what is written in each field of a step that asks several things, kept') + 'const fxTake = () => {};' + cut('  // The way from the first step on, as the answers lead', '  async function focusOpen') + ';({ fx, fxAns, fxAfter, fxToGo, fxKeep, fxWalks, fxForget, fxReach, fxEcho, fxGive })',
    { stored: k => store[k] ?? null, store: (k, v) => { if (v === null) delete store[k]; else store[k] = v; }, rich: t => ({ html: t }), JSON, Object, Map, Set, Math, String, setTimeout, clearTimeout });
  at.fx.data = { root: 'Top', signed, intents, app }; at.fx.path = [{ tag: 'Top', pending: [] }];
  const go = (...picks) => { const c = at.fx.path[at.fx.path.length - 1]; if (picks.length) at.fxAns(c.tag).picks = picks; let to = at.fxAfter(c); while (to && at.fxEcho(to.tag)) { at.fx.path.push({ ...to, echo: true }); to = at.fxAfter(at.fx.path[at.fx.path.length - 1]); } if (to) at.fx.path.push(to); return to && to.tag; };
  return { ...at, go, store, saved, count: () => [at.fx.path.filter(x => !x.echo).length, at.fxToGo()] };
}

test('the steps left are the ones the answers lead to; of a choice not made yet the shortest way counts, and of one that may be passed none', () => {
  const w = world(); assert.deepStrictEqual(w.count(), [1, 6], 'Ask, its shorter way (Van, Water), Rest, Pick and End');
  assert.strictEqual(w.go(), 'Ask'); assert.deepStrictEqual(w.count(), [2, 5]);
  assert.strictEqual(w.go('Tent'), 'Tent'); assert.deepStrictEqual(w.count(), [3, 5], 'they took the longer one'); assert.deepStrictEqual([w.go(), w.go(), w.go(), w.go()], ['Pegs', 'Wind', 'Rest', 'Pick']); assert.deepStrictEqual(w.count(), [7, 1]);
  assert.strictEqual(w.go('One', 'Two'), 'Deep', 'an answer that says nothing more is passed through'); assert.deepStrictEqual(w.count(), [8, 1], 'and is counted nowhere'); assert.strictEqual(w.go(), 'End'); assert.deepStrictEqual(w.count(), [9, 0]);
});
test('a visitor finds their walk where they left it, with what they answered, and a member\'s is on Mench alone', () => {
  const w = world(); w.go(); w.go('Tent'); w.go(); w.fxKeep(); assert.deepStrictEqual(JSON.parse(w.store['mench.walk']), { top: { at: 'Pegs', said: { Ask: { picks: ['Tent'] } } } });
  const again = world({ kept: w.store }), kept = again.fxWalks().top; again.fxAns('Ask').picks = [...kept.said.Ask.picks]; assert.strictEqual(again.fxReach(c => c.tag !== kept.at), true); assert.deepStrictEqual([...again.fx.path].map(x => x.tag), ['Top', 'Ask', 'Tent', 'Pegs']); assert.strictEqual(again.go(), 'Wind', 'and goes on from there');
  const m = world({ signed: true }); m.go(); m.go('Van'); m.fxKeep(); assert.deepStrictEqual(m.store, {});
  assert.strictEqual(again.fxReach(c => c.tag !== 'Gone'), false, 'a step that is no longer there'); assert.deepStrictEqual([...again.fx.path].map(x => x.tag), ['Top'], 'begins the walk at its start');
});
test('what the link of a form names is settled: it is passed over and counted nowhere, and what it leads to is asked; what stands after its question mark is filled in, and can be changed', () => {
  const w = world(); w.fx.data.settled = 'Rest'; assert.deepStrictEqual(w.count(), [1, 5]); w.go(); w.go('Van'); assert.deepStrictEqual([w.go(), w.go()], ['Water', 'Pick'], 'Rest is not asked'); assert.deepStrictEqual(w.count(), [5, 1]);
  const v = world(); Object.assign(v.fx.data.intents.End, { input: 'text' }); v.fxAns('Pick').picks = ['Two']; v.fxGive({ ask: '#van,Tent', PICK: 'One', End: 'Two words', Rest: 'x', utm_source: 'mail' });
  assert.deepStrictEqual([[...v.fxAns('Ask').picks], [...v.fxAns('Pick').picks], v.fxAns('End').value, v.fxAns('Rest').value], [['Tent'], ['Two'], 'Two words', ''], 'of one choice one answer, the first in the order of the tree; what was answered stands; and what asks nothing is left alone'); assert.strictEqual(v.go(), 'Ask', 'each step is shown all the same');
  const kept = world(); kept.fx.data.visit = true; kept.go(); kept.go('Tent'); kept.fxKeep(); assert.deepStrictEqual(kept.store, {}, 'and nothing of such a form is kept in the browser of a visitor: the next one is another');
});
test('a dozen walks are kept, the last ones; one that never went on is not; and what is forgotten leaves nothing behind', () => {
  const w = world(); w.fxKeep(); assert.deepStrictEqual(w.store, {}, 'opened and left');
  for (let i = 0; i < 15; i++) { w.fx.data.root = 'Tree' + i; w.fx.path = [{ tag: 'Top', pending: [] }, { tag: 'Ask', pending: [] }]; w.fxKeep(); } const keys = Object.keys(JSON.parse(w.store['mench.walk'])); assert.deepStrictEqual([keys.length, keys[0], keys[11]], [12, 'tree3', 'tree14']);
  for (const k of keys) w.fxForget(k.toUpperCase()); assert.deepStrictEqual(w.store, {});
  assert.deepStrictEqual({ ...world({ kept: { 'mench.walk': '{broken' } }).fxWalks() }, {}, 'what cannot be read is nothing');
});
test('a page a visitor opens is told once, a few at a time and as the walk is left; of a member, the form of an app, a list and the end, nothing', () => {
  const sent = [], timers = [], fx = { data: { root: 'Top', signed: false }, path: [{ tag: 'Top' }], done: false, told: new Set(), tells: [], telling: 0 }; let app = null;
  const at = vm.runInNewContext(cut('  const FX_TELLS = ', "  /* A visitor's walk is kept in their own browser") + ';({ fxCount, fxTell })',
    { fx, fxCur: () => fx.path[fx.path.length - 1], fxApp: () => app, post: (to, body, how) => { sent.push([to, body.tree, body.pages.join(' '), how && how.keepalive ? 'as it is left' : '']); return Promise.resolve({ ok: true }); }, setTimeout: (f, ms) => timers.push([f, ms]), clearTimeout: () => {}, Set });
  const go = tag => { fx.path.push({ tag }); at.fxCount(); };
  at.fxCount(); go('Ask'); go('Tent'); fx.path.pop(); at.fxCount(); go('Tent'); assert.deepStrictEqual(sent, [], 'not before it has been quiet for a moment'); assert.strictEqual(timers[timers.length - 1][1], 4000);
  timers.pop()[0](); assert.deepStrictEqual(sent, [['/api/opened', 'Top', 'Top Ask Tent', '']], 'each once, however often it is gone back to'); at.fxTell(); assert.strictEqual(sent.length, 1, 'and nothing twice');
  go('Pegs'); at.fxTell({ keepalive: true }); assert.deepStrictEqual(sent[1], ['/api/opened', 'Top', 'Pegs', 'as it is left']);
  fx.done = true; go('Wind'); fx.done = false; fx.data.signed = true; go('Van'); fx.data.signed = false; fx.data.list = true; go('Water'); fx.data.list = false; fx.data.visit = true; go('Rest'); fx.data.visit = false; app = {}; go('Pick'); app = null; at.fxTell(); assert.strictEqual(sent.length, 2);
  fx.data = null; at.fxCount(); at.fxTell(); assert.strictEqual(sent.length, 2, 'a walk that is closed tells nothing');
});
test('the tree map is opened with the hashtag first and what it is called second, wherever it is opened from', () => {
  for (const file of ['44328.page.js', '6287.page.js']) { const calls = [...fs.readFileSync(path.join(__dirname, file), 'utf8').matchAll(/late\('treeMap', ([^,)]+)/g)].map(m => m[1].trim()); assert.ok(calls.length && calls.every(x => !x.startsWith('{')), file + ': ' + calls.join(' | ')); }
  assert.ok(/async function treeMap\(tag, entry\)/.test(fs.readFileSync(path.join(__dirname, '44335.page.js'), 'utf8')));
});
console.log('walk: ' + passed + ' tests passed');
