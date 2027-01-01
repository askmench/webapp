// https://mench.com/@3897375 Tasks
// A change of a task shows as it is made, and is written behind it (apps/3897375.page.soon.js): what lies over what the server said, in which order the changes are written, what a no takes back, and that only what differs is
// drawn. Run: node apps/3897375.soon.test.js      What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { read } = require('../pageparts'), is = assert.deepStrictEqual; let passed = 0; const tests = [], test = (name, fn) => tests.push([name, fn]), low = v => String(v || '').toLowerCase();
const part = read('apps/3897375.page.soon.js'), names = ['low', 'ME', 'tk', '$', 'route', 'taskDraw', 'taskPopTie', 'tasksTree', 'sideKeep', 'taskSift', 'massSync', 'appHead', 'taskNew', 'tasksHtml', 'document', 'taskAfter', 'sync', 'taskOpen', 'isDone', 'spentNow', 'wsBy', 'given', 'setTimeout', 'clearTimeout'];
const ANA = { handle: 'Ana', name: 'Ana', cover: '' }, BO = { handle: 'Bo', name: 'Bo', cover: '' }, LOFT = { handle: 'Loft', name: 'Loft', cover: '🏠', members: [ANA, BO] };
// the page of Ana, who has two tasks of Loft. Nothing is drawn here: what would be is read from the tasks themselves
function make(more = {}) {
  const tasks = [{ hashtag: 'Mop', title: 'Mop', state: 'Pending', due: '2027-01-04', people: [ANA], forMe: true, on: true, space: LOFT, read: 1 }, { hashtag: 'Dust', title: 'Dust', state: 'Working', due: '', people: [ANA, BO], forMe: true, on: true, read: 1, tracked: { spent: 60, live: [{ handle: 'Ana', since: '2027-01-04T10:00:00Z' }], mine: '2027-01-04T10:00:00Z' } }];
  const tk = { data: { tasks, spaces: [LOFT] }, cur: null, mass: {}, open: '', ...more }, asked = [], nothing = () => {};
  const by = { low, ME: ANA, tk, $: () => null, route: () => ['tasks'], sideKeep: () => nothing, isDone: s => ['Finished', 'Cancelled'].includes(s), spentNow: (spent, since) => spent + since.length * 10, wsBy: h => low(h) === 'loft' ? LOFT : null, given: () => false, sync: () => asked.push('again'), setTimeout: () => 0, clearTimeout: nothing };
  const on = new Function(...names, 'let stale = false; const tasksLaid = [];' + part.replace('function tasksLay() {', 'function tasksLay() { return true;') + ' return { soon, soonOver, soonDo, soonSet, soonShow, soonSaid, soonBusy, soonStops, soonLeft, soonLay };')(...names.map(n => by[n] || nothing));
  return { ...on, tk, asked, mop: tasks[0], dust: tasks[1] };
}
const later = () => { let say; const p = new Promise(r => { say = r; }); return Object.assign(p, { say }); }, turn = () => new Promise(r => setImmediate(r));

test('a change shows before the server has it, stays over an older answer, and lies over nothing once it was read anew', async () => {
  const p = make(), sent = later(), does = p.soonDo([['Mop', p.soonSet(p.mop, { state: 'Finished' })]], () => sent); is([p.mop.state, p.mop.done, p.asked], ['Finished', true, []], 'shown at once, and nothing was asked for it');
  const old = { ...make().mop, read: Date.now() }; is(p.soonOver(old).state, 'Finished', 'what was read while it is on its way does not put it back'); sent.say({ ok: true }); is((await does).ok, true); is(p.asked, ['again'], 'it is read again behind it');
  const since = { ...make().mop, read: Date.now() + 1, state: 'Cancelled' }; is(p.soonOver(since).state, 'Cancelled', 'what was read since says what it is now'); is(p.mop.state, 'Finished', 'and what was read before is shown as it was changed');
});
test('two changes of one task are written in the order they were made, those of another beside them; a no takes that one back alone', async () => {
  const p = make(), said = [], one = later(), two = later(), other = later(), write = (name, p) => () => { said.push(name); return p; };
  const a = p.soonDo([['Mop', { state: 'Working' }]], write('working', one)), b = p.soonDo([['mop', { state: 'Finished', due: '2027-01-05' }]], write('finished', two)), c = p.soonDo([['Dust', { due: '2027-01-06' }]], write('dust', other)); await turn();
  is([said, p.mop.state, p.mop.due, p.dust.due], [['working', 'dust'], 'Finished', '2027-01-05', '2027-01-06'], 'the second waits for the first, and shows all the same');
  one.say({ ok: true }); await a; await turn(); is([said.length, p.mop.state], [3, 'Finished']); two.say({ ok: false, error: 'no' }); is((await b).error, 'no'); is([p.mop.state, p.mop.due], ['Working', '2027-01-04'], 'the first stays, and the second is gone');
  other.say(Promise.reject(new Error('no network'))); is([await c, p.dust.due], [null, ''], 'one that did not arrive is taken back too');
});
test('a status starts and stops their clock, a person is shown with their picture, and whoever goes off a task has it no more', () => {
  const p = make(), off = p.soonSet(p.dust, { state: 'Pending' }), on = p.soonSet(p.mop, { state: 'Working' }); is([off.tracked, on.tracked.live.map(x => x.handle), on.tracked.mine === on.stateAt, on.stateBy], [{ spent: 70, live: [] }, ['Ana'], true, ANA]);
  is(p.soonSet({ ...p.mop, forMe: undefined, leads: true }, { state: 'Working' }).tracked, undefined, 'whoever runs the project has no clock on it'); const both = p.soonSet(p.mop, { people: ['Ana', 'bo'] }); is([both.people, both.forMe, both.unassigned], [[ANA, BO], true, undefined]);
  const gone = p.soonSet(p.mop, { people: [] }); is([gone.people, gone.forMe, gone.unassigned, gone.pick, gone.on, gone.dates], [[], undefined, true, true, false, false]); is(p.soonSet(p.mop, { space: '' }).space, null); is(p.soonSet(p.dust, { space: 'loft' }).space, { handle: 'Loft', name: 'Loft', cover: '🏠' }); is(p.soonSet(p.mop, { due: '', on: true }), { due: '', archived: true, archivedMine: true });
});
test('one clock runs at a time: the other task is known before anything shows, and goes back to Pending unless somebody else is on it', () => {
  const p = make(); is([p.soonBusy(p.mop), p.soonBusy(p.dust), p.soonBusy({ ...p.mop, forMe: false })], [p.dust, null, null]); is(p.soonStops(p.dust).state, 'Pending');
  const two = { ...p.dust, tracked: { ...p.dust.tracked, live: [...p.dust.tracked.live, { handle: 'Bo', since: '2027-01-04T11:00:00Z' }] } }; is(p.soonStops(two), { tracked: { spent: 70, live: [{ handle: 'Bo', since: '2027-01-04T11:00:00Z' }] } });
  is([p.soonLeft({ steps: [2, 5] }), p.soonLeft({ progress: [5, 5], steps: [{}] }), p.soonLeft({ steps: [{}] }), p.soonLeft({})], [3, 0, 0, 0], 'the steps still open, in the list and in the window');
});

// A page made of the few things the drawing asks of one: el('ul.list', { … }, …children), a text as a string
function page() {
  class El { constructor(kind, data, kids) { const [tag, ...cls] = kind.split('.'); Object.assign(this, { nodeType: 1, nodeName: tag.toUpperCase(), classList: cls, dataset: {}, at: new Map(), childNodes: [], parent: null }); if (cls.length) this.at.set('class', cls.join(' ')); for (const [k, v] of Object.entries(data)) { this.at.set(k, v); if (k.startsWith('data-')) this.dataset[k.slice(5)] = v; } for (const k of kids) this.insertBefore(typeof k === 'string' ? { nodeType: 3, nodeName: '#text', data: k } : k, null); }
    get id() { return this.at.get('id') || ''; } get attributes() { return [...this.at].map(([name, value]) => ({ name, value })); } get firstChild() { return this.childNodes[0] || null; } hasAttribute(k) { return this.at.has(k); } getAttribute(k) { return this.at.has(k) ? this.at.get(k) : null; } setAttribute(k, v) { this.at.set(k, v); } removeAttribute(k) { this.at.delete(k); }
    matches(s) { return s.split(', ').some(x => x === this.nodeName.toLowerCase() || (x[0] === '.' && this.classList.includes(x.slice(1))) || (x[0] === '#' && this.id === x.slice(1))); } appendChild(x) { this.insertBefore(x, null); }
    insertBefore(x, at) { if (x.parent) { El.moves++; x.remove(); } const all = this.childNodes; all.splice(at ? all.indexOf(at) : all.length, 0, x); x.parent = this; x.remove = () => { const s = x.parent.childNodes; s.splice(s.indexOf(x), 1); x.parent = null; }; Object.defineProperty(x, 'nextSibling', { configurable: true, get: () => x.parent.childNodes[x.parent.childNodes.indexOf(x) + 1] || null }); }
    says() { return this.nodeName.toLowerCase() + (this.at.get('class') ? '.' + this.at.get('class') : '') + '(' + this.childNodes.map(x => x.nodeType === 1 ? x.says() : x.data).join(' ') + ')'; } } El.moves = 0;
  return { El, el: (kind, data = {}, ...kids) => new El(kind, data, kids) };
}
test('a list is drawn over itself: a row that says the same is the same one, one that moved is moved alone, and the tree beside it is let be', () => {
  const { soonLay } = make(), { El, el } = page(), row = (tag, says) => el('li.trow', { 'data-task': tag }, el('b', {}, says)), same = tag => el('li.trow', { 'data-task': tag, 'data-same': '' }), group = (key, n, ...rows) => el('section.tgroup', { 'aria-labelledby': 'tg-' + key }, el('h2', {}, String(n)), el('ul.tlist', {}, ...rows));
  const had = el('div.tasks', {}, el('nav.tside', {}, el('ul.tstree', {}, 'the tree')), group('today', 4, row('A', 'a'), row('B', 'b'), row('C', 'c'), row('D', 'd')), group('later', 1, row('E', 'e'))), lists = () => had.childNodes.slice(1).map(s => s.childNodes[1]), [a, b, c, d] = lists()[0].childNodes, e = lists()[1].childNodes[0];
  El.moves = 0; soonLay(had, el('div.tasks.f2', {}, el('nav.tside', {}, el('ul.tstree')), group('today', 4, el('li.trow.fin', { 'data-task': 'A' }, el('b', {}, 'a, done')), same('B'), same('C'), same('D')), group('later', 1, same('E'))));
  is([El.moves, lists()[0].childNodes[0] === a, a.says(), had.childNodes[0].says(), had.at.get('class')], [0, true, 'li.trow fin(b(a, done))', 'nav.tside(ul.tstree(the tree))', 'tasks f2'], 'what changed of a row is changed in it, and nothing else is touched');
  El.moves = 0; soonLay(had, el('div.tasks', {}, el('nav.tside', {}, el('ul.tstree')), group('today', 3, same('B'), same('C'), row('A', 'a')), group('later', 2, row('D', 'd, later'), same('E')))); const [now, then] = lists().map(l => l.childNodes);
  is([now[0] === b, now[1] === c, now[2] === a, then[0].says(), then[1] === e, had.childNodes[1].childNodes[0].says()], [true, true, true, 'li.trow(b(d, later))', true, 'h2(3)']); assert.ok(El.moves <= 2, 'one row went to the end, and the others were moved for it: ' + El.moves); assert.ok(!now.includes(d));
});
(async () => { for (const [name, fn] of tests) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } } console.log('a change of a task, shown as it is made: ' + passed + ' tests passed'); })();
