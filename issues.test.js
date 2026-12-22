// Issues (issues.js; Shervin, 18 and 22 December 2026): from the report to the fix, each step a link on the ledger.
// Run: node issues.test.js
'use strict';
const assert = require('assert');
const make = require('./issues'), { stands } = make;
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } };
class Say extends Error {}
const NOW = Date.parse('2026-12-22T20:00:00Z'), U = { homeissues: 900, issuestep: 901 }, HANDLES = { 900: 'HomeIssues', 11: 'S1', 12: 'S2', 21: 'B1' };
// a ledger of two links and a list of tasks: what the module writes and reads, and nothing more
function world(o = {}) {
  const w = { steps: o.steps || [], states: [], made: [], tasks: o.tasks || [] };
  w.app = make({ now: () => NOW, born: { idsOf: async () => U }, pub: { Say }, log: () => {},
    q: async (sql, args) => /mench\.append/.test(sql) ? (w.steps.push({ post_out: args[3], user_in: args[1], value: args[4], at: '2026-12-22T19:00:00Z' }), []) : /FROM mench\.links/.test(sql) ? w.steps.filter(l => args[1].includes(l.post_out)) : /SELECT handle/.test(sql) ? [{ handle: 'HomeIssues' }] : args[0].filter(id => HANDLES[id]).map(id => ({ id, handle: HANDLES[id] })),
    tasks: { mapped: async (me, { refs }) => (assert.deepStrictEqual(refs, [900]), { tasks: w.tasks }), create: async (site, me, b) => (w.made.push(b), { hashtag: 'New1' }), setState: async (site, me, b) => (w.states.push(b), o.refuses ? { ok: false, error: 'no' } : { ok: true }) },
    skills: { projectsOf: async () => [{ handle: 'Superhost', name: 'Superhost', listings: 'listings' in o ? o.listings : [{ h: 'S1', t: 'R1' }, { h: 'S2', t: 'R2', parent: 'Barclay' }] }] },
    portfolio: { stayBook: async () => ({ homes: [{ id: 1, h: 'S1', t: 'R1', cur: 'CAD', owners: [{ h: 'O1', name: 'Olga' }] }, { id: 2, h: 'S2', t: 'R2', cur: 'CAD', owners: [] }], stays: [{ at: 1, h: 'B1', guest: 'Ana', in: '2026-12-10', out: '2026-12-14', ch: 'Airbnb' }, { at: 1, h: 'B2', guest: 'Old', in: '2026-10-01', out: '2026-10-04' }, { at: 1, h: 'B3', guest: 'Next', in: '2026-12-28', out: '2026-12-30' }] }) } });
  return w;
}
const T = (id, hashtag, refs, o = {}) => ({ id, hashtag, title: 'Drain blocked', text: 'Drain blocked\n\nSince Monday.\n\n@S1\n@B1\n@HomeIssues\n;@Superhost\n@todo', state: 'Pending', closed: false, time: '2026-12-20T10:00:00Z', stateAt: null, author: { handle: 'Shervin', name: 'Shervin' }, people: [], refs, ...o });
const ME = { id: 1 }, step = (id, value, at = '2026-12-21T10:00:00Z') => ({ post_out: id, user_in: 1, value, at });

(async () => {
  await test('the newest of each thing said stands, and what no list holds is not read', () => {
    const s = stands([{ value: 'stage:told', user_in: 1 }, { value: 'cost:80' }, { value: 'fixer:hired' }, { value: 'stage:fixing' }, { value: 'cost:120.5' }, { value: 'payer:nobody' }, { value: 'stage:flying' }, { value: 'genie:sent' }]);
    assert.deepStrictEqual([s.stage, s.fixer, s.payer, s.cost, s.said.length], ['fixing', 'hired', '', 120.5, 5]); assert.strictEqual(stands([]).stage, 'reported'); assert.strictEqual(stands([{ value: 'cost:5' }, { value: 'cost:' }]).cost, null, 'and a cost can be taken out again');
  });
  await test('the page says where, whose stay, who owns it and who reported it; the untold ones first, the closed ones last', async () => {
    const w = world({ tasks: [T(1, 'A', [900, 11, 21]), T(2, 'B', [900, 12]), T(3, 'C', [900, 11], { state: 'Finished', closed: true, stateAt: '2026-12-22T08:00:00Z' }), T(4, 'D', [900, 11], { state: 'Cancelled', closed: true, stateAt: '2026-12-21T08:00:00Z' })], steps: [step(1, 'stage:told'), step(1, 'cost:90'), step(3, 'stage:fixing')] });
    const r = await w.app.page(ME); assert.deepStrictEqual(r.issues.map(i => [i.hashtag, i.stage]), [['B', 'reported'], ['A', 'told'], ['C', 'fixed'], ['D', 'dropped']]); assert.deepStrictEqual([r.open, r.untold], [2, 1]);
    const a = r.issues[1]; assert.deepStrictEqual([a.home.t, a.stay.guest, a.owners[0].name, a.cost, a.cur, a.words, a.since], ['R1', 'Ana', 'Olga', 90, 'CAD', 'Since Monday.', '2026-12-21T10:00:00Z']);
    assert.deepStrictEqual(r.stays.map(s => s.h), ['B1'], 'stays under way or ended within a month'); assert.strictEqual(await w.app.count(ME), 2); assert.strictEqual(await w.app.untold(ME), 1);
  });
  await test('an issue is written as a task, kept to the home\'s team, and a word of its writer names nobody', async () => {
    const w = world(); await w.app.act({ id: 1 }, ME, { do: 'add', home: 's2', stay: '', text: 'The @owner said #1\r\nleaks  a lot' });
    assert.strictEqual(w.made[0].private, true); assert.strictEqual(w.made[0].text, 'The @\u200bowner said #\u200b1\n\nleaks a lot\n\n@S2\n@HomeIssues\n;@Superhost');
    await w.app.act({ id: 1 }, ME, { do: 'add', home: 'S1', stay: 'B1', text: 'Drain' }); assert.ok(/\n@S1\n@B1\n@HomeIssues\n/.test(w.made[1].text));
    for (const [b, why] of [[{ home: 'S9', text: 'x' }, /home from the list/], [{ home: 'S1', text: '  \nmore' }, /what is wrong/], [{ home: 'S1', text: 'x'.repeat(200) }, /160/], [{ home: 'S1', stay: 'B2', text: 'x' }, /stay of this home/], [{ home: 'S2', stay: 'B1', text: 'x' }, /stay of this home/]]) await assert.rejects(w.app.act({ id: 1 }, ME, { do: 'add', ...b }), why);
    assert.strictEqual(w.made.length, 2); await assert.rejects(world().app.act({ id: 1 }, null, { do: 'add' }), /Sign in/);
  });
  await test('each step is a link from who said it; fixed and dropped are its task\'s own states', async () => {
    const w = world({ tasks: [T(1, 'A', [900, 11])] }), say = (what, value) => w.app.act({ id: 1 }, ME, { do: 'say', issue: '#a', what, value }), values = () => w.steps.map(s => s.value);
    await say('stage', 'told'); await say('fixer', 'hired'); assert.deepStrictEqual(values(), ['stage:told', 'fixer:hired', 'stage:fixing'], 'once it is decided who fixes it, it is being fixed');
    await say('cost', '1,120.504'); await say('payer', 'guest'); await say('payer', ''); assert.deepStrictEqual(values().slice(3), ['cost:1120.5', 'payer:guest', 'payer:']); assert.deepStrictEqual(w.steps[0], { post_out: 1, user_in: 1, value: 'stage:told', at: '2026-12-22T19:00:00Z' });
    await say('stage', 'fixed'); await say('stage', 'dropped'); assert.deepStrictEqual(w.states, [{ task: 'A', state: 'Finished' }, { task: 'A', state: 'Cancelled' }]); assert.strictEqual(w.steps.length, 6);
    for (const [what, value] of [['stage', 'flying'], ['cost', 'a lot'], ['cost', '-5'], ['fixer', ''], ['title', 'x']]) await assert.rejects(say(what, value), /list|number/); await assert.rejects(w.app.act({ id: 1 }, ME, { do: 'say', issue: 'Zzz', what: 'stage', value: 'told' }), /not open to you/);
  });
  await test('one opened again is a task to do again; what the task refuses is said and nothing is written', async () => {
    const closed = [T(1, 'A', [900, 11], { state: 'Finished', closed: true })], w = world({ tasks: closed }); await w.app.act({ id: 1 }, ME, { do: 'say', issue: 'A', what: 'stage', value: 'reported' });
    assert.deepStrictEqual(w.states, [{ task: 'A', state: 'Pending' }]); assert.deepStrictEqual(w.steps.map(s => s.value), ['stage:reported']);
    const no = world({ tasks: closed, refuses: true }); assert.deepStrictEqual(await no.app.act({ id: 1 }, ME, { do: 'say', issue: 'A', what: 'stage', value: 'reported' }), { ok: false, error: 'no' }); assert.strictEqual(no.steps.length, 0);
  });
  await test('the lists on the ledger hold every stage, fixer and payer the code knows', () => {
    const menus = require('./issues.menus')((handle, name, cover, bio, entries) => ({ handle, keys: entries.map(e => e[0]) })), keys = h => menus.find(m => m.handle === h).keys;
    assert.deepStrictEqual(keys('IssueStages'), [...make.STAGES, 'fixed', 'dropped']); assert.deepStrictEqual(keys('IssueFixers'), make.FIXERS); assert.deepStrictEqual(keys('IssuePayers'), make.PAYERS);
  });
  console.log('issues: ' + passed + ' tests passed');
})();
