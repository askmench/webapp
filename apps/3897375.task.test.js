'use strict';
// App 3897375 on mench.com: a task in its window. What is said of it and who may change it there, its words without what the top says already, its tabs, its checklist and its history.  What Mench is, in full: https://mench.com/about
const assert = require('assert'); let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const page = require('../pageparts').code(), cut = (from, to) => { const a = page.indexOf(from), b = page.indexOf(to, a + from.length); assert.ok(a >= 0 && b > a, from + ' is not there'); return page.slice(a, b); };
const low = v => String(v || '').toLowerCase(), same = String, said = (h, w, ...v) => { let i = 0; return w.replace(/\{\}/g, () => v[i++]).replace(/\{(\w[\w ]*)\}/g, '$1'); };

test('the words of a task leave out what is said at its top and what its checklist shows, and name a home by its name', () => {
  const plain = new Function('low', cut('  const MEANT = ', '  function meantSaid(') + cut('  const REFS_ALONE = ', '  function taskWords(t) {') + ' return plainWords;')(low), said$ = new Set(['todo', 'duedate', 'startafter', 'homes', 'fixedpayout', 'bo']), steps = new Set(['kitchen', 'windowsshut']);
  const w = plain('The code is 4821.\n\n#Kitchen\n#Kitchen #WindowsShut\nBring #Kitchen towels\n@Unit5 @Booking7\n+@Bo\n;@Homes\n@Bo\n@FixedPayout 85\n@DueDate 2026-12-31\n@ToDo\n+#TheLoop\n#AnotherIntent\nAsk @Bo first\n@Parking 12', { said: said$, steps });
  assert.strictEqual(w.text, 'The code is 4821.\n\nBring #Kitchen towels\n#AnotherIntent\nAsk @Bo first\n@Parking 12'); assert.deepStrictEqual([...w.alone], ['unit5', 'booking7']);
  assert.strictEqual(plain('@todo\n;@Homes', { said: said$, steps }).text, '', 'one with no words has no description');
});
test('a web address in the words is a link that opens in a new tab, without the bracket or the full stop behind it', () => {
  const web = new Function(cut('  function webIn(html) {', "  // An intent's text, with every reference") + ' return webIn;')(), links = t => [...web(t).matchAll(/<a class="web" href="([^"]*)" rel="noopener nofollow" target="_blank">([^<]*)<\/a>/g)].map(m => m[1]), rest = t => web(t).replace(/<[^>]*>/g, '');
  assert.deepStrictEqual(links('Guide: https://a.example.com/x, and (https://b.example.com/y). www.c.example.com/z!'), ['https://a.example.com/x', 'https://b.example.com/y', 'https://www.c.example.com/z']); assert.strictEqual(rest('Guide: https://a.example.com/x, and (https://b.example.com/y).'), 'Guide: a.example.com/x, and (b.example.com/y).');
  assert.deepStrictEqual(links('https://en.example.org/wiki/Loft_(home) &quot;https://d.example.com/?a=1&amp;b=2&quot; {https://e.example.com/{unit}} https://f.example.com/{unit}'), ['https://en.example.org/wiki/Loft_(home)', 'https://d.example.com/?a=1&amp;b=2', 'https://e.example.com/{unit}', 'https://f.example.com/{unit}'], 'a bracket that is part of it stays');
  assert.deepStrictEqual([links('mail me@www.example.com, see a.example.com and <a href="https://x.example.com">x</a>'), links('ahttps://no.example.com')], [[], []]);
});

// a task as the server tells it, and how its reader stands with it
const T = (over = {}) => ({ hashtag: 'Clean', title: 'Clean', isTask: true, state: 'Pending', space: { handle: 'Homes', name: 'Homes' }, people: [{ handle: 'Bo', name: 'Bo' }], due: '2026-12-31', start: '2026-12-30', terms: [{ handle: 'FixedPayout', name: 'Fixed Payout', value: '85', unit: 'CAD' }], text: '', known: [], comments: [], entries: [], steps: [], may: {}, ...over });
const BO = { on: true, dates: true, forMe: true, may: { state: true, time: true } }, ANN = { on: true, dates: true, set: true, edit: true, edits: true, give: true, may: { state: true, edit: true } };
const top = (() => { const names = ['taskClosed', 'taskGroup', 'whenBoth', 'refsOf', 'coverIcon', 'esc', 'fieldOf', 'fieldLine', 'termSays', 'avatar', 'nobody', 'W', 'stateBtn', 'ago', 'icon', 'fieldCell', 'listHref', 'wsIcon', 'Hx', 'Tx', 'taskHref', 'rxSafe', 'whenSays', 'whenOf', 'n', 'low'];
  return new Function(...names, cut('  const hpWhere = ', '  const hpChosen = ') + cut('  const taskNames = ', '  // a task that is also a form') + ' return taskTop;')(() => false, () => 'later', same, () => null, () => '', same, () => ['decimal'], (face, F, h, v, n, edits) => (edits ? '[change ' + h + ']' : '[' + v + ']'), x => x.value + ' ' + x.unit, () => '', () => '', same, t => (t.on ? '[status]' : 'status'), () => '', () => '', (t, k) => '[' + k + ']', same, () => '', said, said, same, same, same, d => 'on ' + d, String, low); })();
test('at its top whoever has the task sets its status and its due date and leaves it; its writer and whoever runs its space change the rest', () => {
  const does = t => [...top(t).matchAll(/\[[^\]]+\]|data-t(take|leave)/g)].map(m => m[1] || m[0].slice(1, -1));
  assert.deepStrictEqual(does(T(BO)), ['status', 'leave', 'due']); assert.deepStrictEqual(does(T(ANN)), ['status', 'space', 'people', 'start', 'due', 'change FixedPayout']); assert.deepStrictEqual(does(T({ people: [], unassigned: true, pick: true })), ['take']); assert.deepStrictEqual(does(T()), [], 'to everybody else it is only said');
  assert.ok(top(T(BO)).includes('<b>85 CAD</b>'));
});
test('it says who of those who have it is off on the day it is due, and in whose place somebody has it', () => {
  const rows = t => [...top(t).matchAll(/<dt>([^<]*)<\/dt><dd>(.*?)<\/dd>/g)].map(m => [m[1], m[2].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()]), of = (t, k) => (rows(t).find(r => r[0] === k) || [])[1];
  assert.deepStrictEqual([of(T({ away: ['bo', 'cy'] }), 'Given to'), of(T({ away: ['cy'] }), 'Given to'), of(T({ instead: [{ handle: 'Cy', name: 'Cy' }] }), 'InPlaceOf'), of(T(), 'InPlaceOf')], ['Bo Bo: off that day', 'Bo', 'Cy', undefined]);
});
test('the listing it is for stands right after its status, with what that one belongs to, and not under its words again', () => {
  const loft = { handle: 'Unit5', name: 'LOFT-5', cover: '', listing: true }, stay = { handle: 'Booking7', name: 'HM123', cover: '' }, about = [loft, stay], text = 'The code is on the door.\n@Unit5\n@Booking7', home = { h: 'Unit5', t: 'LOFT-5', parent: 'LOFTS @ 12 Main', city: 'Vancouver', also: ['LOFT-5B'] };
  const rows = t => [...top(t).matchAll(/<dt>([^<]*)<\/dt><dd>(.*?)<\/dd>/g)].map(m => [m[1], m[2].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()]), second = over => rows(T({ about, text, ...over }))[1];
  assert.deepStrictEqual(rows(T({ about, text })).slice(0, 3).map(r => r[0]), ['TaskStatus', 'Listing', 'workspace']); assert.deepStrictEqual(second({ reports: { home } }), ['Listing', 'LOFT-5 LOFTS @ 12 Main · with LOFT-5B · Vancouver']);
  assert.deepStrictEqual(second({ about: [{ ...loft, handle: 'Unit5b', name: 'LOFT-5B' }], reports: { home } }), ['Listing', 'LOFT-5B LOFTS @ 12 Main · with LOFT-5 · Vancouver'], 'one of two listings of a home says the other'); assert.deepStrictEqual(second(), ['Listing', 'LOFT-5'], 'whoever may ask nothing for it reads its name');
  assert.deepStrictEqual(second({ about: [stay] })[0], 'workspace', 'a task for no listing has no such row'); assert.match(top(T({ about, text })), /<a href="\/@Unit5" data-glance="@Unit5">/);
  const ahead = x => rows(T({ about, text, ahead: x }))[2]; assert.deepStrictEqual([ahead({ in: '2027-01-08', out: '2027-01-12', guests: 4 }), ahead({ in: '2027-01-08', out: '2027-01-12', guests: 1 })[1], ahead({ sleeps: 6 })[1], ahead({ sleeps: 0 })[1], ahead()[0]],
    [['Next guests', '4 guests , from on 2027-01-08 to on 2027-01-12'], '1 guest , from on 2027-01-08 to on 2027-01-12', 'Nobody is booked after this yet. It sleeps 6.', 'Nobody is booked after this yet.', 'workspace'], 'and under it for how many it is got ready');
  const words = new Function('menuChoices', 'low', 'H', 'rich', 'editsOf', 'mediaOf', 'Hx', 'esc', 'coverIcon', cut('  const taskNames = ', '  function taskHome(t) {') + cut('  const MEANT = ', '  function meantSaid(') + cut('  const REFS_ALONE = ', '  /* ---------- the tabs of a task') + ' return taskWords;')(() => [], low, same, html => ({ html, media: [] }), same, () => '', said, same, () => '');
  assert.deepStrictEqual([/LOFT-5|Unit5/.test(words(T({ about, text }))), /HM123/.test(words(T({ about, text }))), words(T({ about: [loft], text: '@Unit5' }))], [false, true, '']);
});

const window$ = (tk = {}, more = {}) => { const names = { low, esc: same, icon: () => '', stateIcon: () => '', coverIcon: () => '', Hx: said, Tx: said, W: same, isDone: s => ['Finished', 'Cancelled'].includes(s), taskClosed: t => ['Finished', 'Cancelled'].includes(t.state), menuChoices: () => ['steps', 'updates', 'time', 'history'].map(key => ({ key, name: key })), dayOf: d => d.toISOString().slice(0, 10),
  clockOf: same, spentNow: same, spanOf: s => s + 's', avatar: () => '', termSays: x => x.value + ' ' + x.unit, whenOf: v => v, whenSays: v => 'on ' + v, ME: { handle: 'Bo', name: 'Bo' }, taskSteps: () => '', taskSays: () => '', taskTime: () => '', doEntry: () => ({ name: 'Keep as a Skill' }), n: String, tk, ...more };
  return new Function(...Object.keys(names), cut('  const taskTabs = ', '  function taskTabbed(t) {') + cut('  function taskNext(t) {', "  document.addEventListener('click', async e => { const b = e.target.closest('#tdlg [data-tgo]')") + cut('  // what somebody did, after their name', '  /* ---------- a task, changed in its window') + cut('  function taskKnows(t) {', '  /* ---------- the tabs of a task') + ' return { taskTabs, taskNext, taskKnows, pastSays };')(...Object.values(names)); };
test('its tabs are the checklist, where it has one, the updates, the time and the history', () => {
  const { taskTabs } = window$(); assert.deepStrictEqual([T({ steps: [{}] }), T({ hidden: 2 }), T()].map(t => taskTabs(t).map(e => e.key).join(' ')), ['steps updates time history', 'steps updates time history', 'updates time history']);
  assert.deepStrictEqual(Object.values(require('./3897375.menus').TaskWindowTabs), ['TaskChecklist', 'TaskUpdates', 'TaskTime', 'TaskHistory']);
});
test('at the foot whoever has it is asked to begin, and to finish once nothing on the checklist is open; the last check finishes nothing by itself', () => {
  const { taskNext } = window$(), next = t => (/data-tgo="(\w+)"/.exec(taskNext(t)) || [])[1];
  assert.deepStrictEqual([T(BO), T({ ...BO, progress: [0, 4] }), T({ ...BO, state: 'Working', progress: [3, 4] }), T({ ...BO, state: 'Working', progress: [4, 4] }), T({ ...BO, state: 'Finished', progress: [4, 4] })].map(next), ['Working', 'Working', undefined, 'Finished', undefined]);
  assert.deepStrictEqual([T(ANN), T({ ...ANN, progress: [4, 4] }), T({ progress: [4, 4] })].map(next), [undefined, 'Finished', undefined], 'whoever runs its space has no clock on it, and may finish it; somebody else may not');
});
test('what is good to know at its home stands in it, the newest few at once; and once it is finished, whoever had it is asked what they learned there', () => {
  const { taskNext, taskKnows } = window$(), its = k => Array.from({ length: k }, (_, i) => ({ tag: 'K' + i, name: 'Know ' + i, ...(i ? {} : { says: 'And how' }) })), plain = html => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(), done = { ...BO, state: 'Finished', knows: { home: 'LOFT-5', its: [] } };
  assert.deepStrictEqual([T(), T({ knows: { home: 'LOFT-5', its: [] } }), T({ knows: { home: 'LOFT-5', its: its(1) } }), T({ knows: { its: its(6) } })].map(t => plain(taskKnows(t))), ['', '', 'Good to know about LOFT-5 Know 0 And how', 'Good to know Know 0 And how Know 1 Know 2 Know 3 2 more Know 4 Know 5']);
  assert.match(taskNext(T(done)), /Did you learn something about <b>LOFT-5<\/b>\?.*data-skkeep="[^"]+" data-blank>.*Keep as a Skill/); assert.deepStrictEqual([T({ ...done, knows: undefined }), T({ ...done, forMe: false }), T({ ...done, state: 'Cancelled' })].map(taskNext), ['', '', '']);
});
test('whoever works on a task finds its window at what is next on the checklist, and everybody else at its top', () => {
  const at = (t, again) => { const went = [], d = { style: { setProperty() {} }, querySelector: s => s === '[data-tnext]' ? { scrollIntoView: o => went.push(o.block) } : s === '.wrhead' ? { offsetHeight: 60 } : null };
    new Function('$', 'drawIn', 'heldIn', 'taskPanel', cut('  function taskDraw(t, ', '  // A task opened over a page') + ' return taskDraw;')(() => d, () => {}, (x, draw) => draw(), () => '')(t, 'Clean', again); return went.length; };
  assert.deepStrictEqual([at(T({ ...BO, state: 'Working' })), at(T(BO)), at(T({ ...ANN, state: 'Working' })), at(null), at(T({ ...BO, state: 'Working' }), true)], [1, 0, 0, 0, 0], 'read again, it stays where it was');
});
test('a window opens on what the list says of its task, and the rest of it comes as it is read', () => {
  const now = (tk, tag) => new Function('tk', 'isTask', 'tagNow', cut('  const taskNow = ', '  // Both drawn as they now stand') + ' return taskNow();')({ open: tag, ...tk }, h => t => low(t.hashtag) === low(h), same), row = { hashtag: 'Clean', title: 'Clean', on: true, dates: true, forMe: true, steps: [2, 5] }, soon = now({ cur: null, data: { tasks: [row] } }, 'clean');
  assert.deepStrictEqual([soon.coming, soon.progress, soon.steps, soon.comments, soon.may], [true, [2, 5], [], [], { state: true, dates: true, pick: false, time: true }]); assert.strictEqual(now({ cur: null, data: null }, 'Clean'), null); const cur = T(); assert.strictEqual(now({ cur, data: { tasks: [row] } }, 'Clean'), cur);
});
test('a task that asks a yes or a no opens on the steps that wait for one, each under what it belongs to; one just answered stays, and everybody else reads what was said', () => {
  const tk = { only: null, now: new Set() }, none = () => '', names = { low, tk, isDone: s => ['Finished', 'Cancelled'].includes(s), taskClosed: () => false, plainWords: x => ({ text: x || '' }), rich: x => ({ html: x }), mediaOf: none, Tx: said, Hx: said, esc: same, W: same, coverIcon: none, icon: none, termSays: none, taskGroup: none, dueLabel: none, askForm: none, stepTime: none,
    menuChoices: () => [{ key: 'yes', name: 'Yes' }, { key: 'no', name: 'No' }], menuSay: (list, key) => (key === 'yes' ? 'Yes' : 'No'), tansKey: s => s.in + ':' + low(s.hashtag) }, draw = new Function(...Object.keys(names), cut('  function taskSteps(t) {', '  const stepTime = ') + ' return taskSteps;')(...Object.values(names));
  const step = (hashtag, depth, more) => ({ hashtag, title: hashtag, depth, in: 'Mend', may: true, state: 'Pending', ...more }), steps = [step('Kitchen', 1), step('Floor', 2), step('Sink', 2, { said: 'yes', saidAt: '2026-12-31T12:00:00Z' }), step('Hall', 1), step('Lamp', 2, { state: 'Cancelled', said: 'no', saidAt: '2026-12-31T12:00:00Z' }), step('Door', 1, { state: 'Working', said: 'yes', saidAt: '2026-12-31T12:00:00Z' })];
  const sees = t => { const html = draw(t); return [...html.matchAll(/<li.*?<\/li>/g)].map(m => /tcktitle">(\w+)/.exec(m[0])[1] + [...m[0].matchAll(/data-tsay="(\w+)"[^>]*aria-pressed="true"/g)].map(x => ' ' + x[1]).join('') + (/data-tsay/.test(m[0]) ? ' ?' : /class="tyn dim"/.test(m[0]) ? ' said' : '')).join(', '); };
  assert.strictEqual(sees({ yn: true, steps }), 'Kitchen, Floor ?'); assert.match(draw({ yn: true, steps }), /1 step waits for your yes or no.*Show all steps/); tk.now.add('Mend:lamp'); assert.strictEqual(sees({ yn: true, steps }), 'Kitchen, Floor ?, Hall, Lamp no ?');
  tk.only = false; assert.strictEqual(sees({ yn: true, steps }), 'Kitchen, Floor ?, Sink yes ?, Hall, Lamp no ?, Door said'); assert.strictEqual(sees({ yn: true, steps: steps.map(s => ({ ...s, may: false })) }), 'Kitchen, Floor, Sink said, Hall, Lamp said, Door said');
  Object.assign(tk, { only: null, now: new Set() }); assert.strictEqual(sees({ yn: true, steps: steps.slice(2) }), 'Sink yes ?, Hall, Lamp no ?, Door said', 'with nothing left to answer it shows them all'); assert.strictEqual(sees({ steps }), 'Kitchen, Floor, Sink, Hall, Lamp, Door', 'and one that asks nothing has neither');
});
test('its history says what each did', () => {
  const { pastSays } = window$(), says = (what, more = {}) => pastSays({ what, by: { handle: 'Bo', name: 'Bo' }, ...more }).replace(/<[^>]*>/g, ''), ana = { handle: 'Ana', name: 'Ana' }, bo = { handle: 'Bo', name: 'Bo' }, at = { start: '2026-12-29T09:00:00', end: '2026-12-29T10:00:00' };
  assert.deepStrictEqual([says('made'), says('made', { did: { given: [{ ...ana, on: true }] } }), says('state', { state: 'Finished', spent: 60 }), says('step', { state: 'Finished', step: { title: 'Sink' } }), says('step', { state: 'Pending', step: { title: 'Sink' } }), says('update', { tag: 'X' }), says('shelf', { on: true })],
    ['wrote the task', 'wrote the task and gave it to Ana', 'set it to Finished 60s on the clock', 'checked Sink', 'took the check off Sink', 'wrote an update', 'put it in the archive']);
  assert.deepStrictEqual([says('changed', { did: { given: [{ ...bo, on: true }] } }), says('changed', { did: { given: [{ ...bo, off: true }] } }), says('changed', { did: { given: [{ ...ana, off: true }, { handle: 'Cy', name: 'Cy', on: true }] } }), says('changed', { title: true, words: true }), says('changed')], ['took it', 'left it', 'gave it to Cy, took Ana off it', 'changed its title, changed its description', 'changed the task']);
  assert.deepStrictEqual([says('changed', { did: { field: [{ name: 'Due Date', unit: 'date', now: '2027-01-02', was: '2026-12-31', on: true, off: true }, { name: 'Fixed Payout', unit: 'CAD', now: '95', on: true }] } }), says('changed', { did: { space: [{ name: 'Homes', off: true }, { name: 'Boats', on: true }], reads: [{ name: 'Boats', on: true }] } })], ['changed Due Date from on 2026-12-31 to on 2027-01-02, set Fixed Payout to 95 CAD', 'put it in Boats, let Boats read it']);
  assert.match(says('time', { how: 'changed', whose: ana, ...at, was: at }), /^changed the time of Ana: .* is now /); assert.match(says('time', { how: 'removed', ...at }), /^removed 3600s: /);
});
test('ribbons fly for a finished task alone, and for nobody who asks for less motion', () => {
  assert.strictEqual((page.match(/\bribbons\(\)/g) || []).length, 2, 'called where a status is set (3897375.atonce.test.js)'); let made = 0;
  new Function('matchMedia', 'document', cut('  function ribbons() {', '  // Leaving a task') + ' ribbons();')(() => ({ matches: true }), { createElement: () => { made++; } }); assert.strictEqual(made, 0);
});
console.log('a task in its window: ' + passed + ' tests passed');
