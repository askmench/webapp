'use strict';
// The forms of the apps (apps/6016312.trees.js): which step of a tree each part of what is sent is answered at, that every form names what Mench holds, and, on a real database, which trees are forms, and for whom
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const F = require('./6016312.trees'), ID = require('../ids'), { MENUS, births } = require('./7748583');

const steps = [{ hashtag: 'Top', kind: 'intro' }, { hashtag: 'Home', kind: 'pick', list: 9 }, { hashtag: 'Sum', kind: 'number', adds: [7] }, { hashtag: 'How', kind: 'choice', options: [{ hashtag: 'Off', adds: [21] }, { hashtag: 'Paid', adds: [20] }, { hashtag: 'Else' }] }, { hashtag: 'Day', kind: 'date', adds: [8] }, { hashtag: 'Words', kind: 'text' }, { hashtag: 'More', kind: 'text' }, { hashtag: 'Photos', kind: 'file' }];
test('each part of what is sent is answered at the step that adds to its entity, or picks from its list, or else at the first of its kind; and a choice says which entry of a menu each of its answers is', () => {
  const menu = Object.keys(MENUS).find(m => Object.keys(births(m)).length > 1), [a, b] = Object.entries(births(menu)), id = h => ({ List: 9, Paid: 7, Due: 8, [a[1]]: 20, [b[1]]: 21 })[h] || -1;
  assert.deepStrictEqual(F.bound(steps, { listing: 'List', amount: 'Paid', way: [menu], day: 'Due', words: 'text', note: 'text', files: 'file', lost: 'Nothing' }, id), { fields: { Home: 'listing', Sum: 'amount', How: 'way', Day: 'day', Words: 'words', More: 'note', Photos: 'files' }, values: { How: { Off: b[0], Paid: a[0] } } });
  assert.deepStrictEqual(F.bound([], { amount: 'Paid' }, id), { fields: {}, values: {} });
  const ways = [{ hashtag: 'Hours', id: 31, kind: 'date', time: true, adds: [8] }, { hashtag: 'Whole', id: 32, kind: 'date', adds: [8] }, { hashtag: 'Last', id: 33, kind: 'text' }, { hashtag: 'First', id: 34, kind: 'text' }, { hashtag: 'Some', id: 35, kind: 'picks', list: 9 }], at = h => ({ '#First': 34, '#Last': 33 })[h] || id(h);
  assert.deepStrictEqual(F.bound(ways, { start: 'Due', 'guest.first': '#First', 'guest.last': '#Last', listings: 'List' }, at).fields, { Hours: 'start', Whole: 'start', First: 'guest.first', Last: 'guest.last', Some: 'listings' }, 'each way through a tree may ask for the same part, and words are told apart by the step they are written at');
});
test('every form of an app with code says where it is sent, names menus there are, and stands in the file of its app', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  for (const [key, x] of Object.entries(F.CODED)) { assert.ok(new RegExp("[ {']" + x.to.replace('/', '\\/') + "'?: (?:(?:async )?\\(site, me, body|\\w+,)").test(server), key + ' is sent to /api/' + x.to + ', which nothing answers'); for (const at of Object.values(x.fields)) if (Array.isArray(at)) assert.ok(MENUS[at[0]], key + ' names a menu there is none of: ' + at[0]); }
});

if (process.env.MENCH_TEST_PG) test('on a real database: a tree is a form where its first intent references @Start and the app, by the hand of an administrator; whoever reads that intent is asked in its words, and nobody else', async () => {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 2, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, U = {}, P = {}, born = require('../born');
  const add = async (by, type, c) => N((await q(`SELECT mench.append(1, $1, $2, p_entity_in => $3, p_intent_in => $4, p_value => $5, p_id => $6) AS id`, [by, type, c.ui || null, c.pi || null, c.v || null, c.id || null]))[0].id);
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(fs.readFileSync(path.join(__dirname, '..', 'db/schema.sql'), 'utf8')); born.forget();
    for (const h of ['Start', 'Expenses', 'Boss', 'Ann']) U[h] = await add(1, ID.ENTITY, { v: '@' + h + '\n\n' + h, id: h === 'Start' && !(await q('SELECT 1 FROM mench.active_entities WHERE id = $1', [ID.START])).length ? ID.START : null }); U.Start = ID.START;
    const intent = async (tag, by, refs) => { P[tag] = await add(by, ID.INTENT, { v: '#' + tag + '\n' + tag }); for (const r of refs) await add(by, ID.MENTION, { ui: U[r], pi: P[tag] }); };
    await intent('Canada', U.Boss, ['Start', 'Expenses']); await add(U.Boss, ID.INCLUDES_ANY, { ui: U.Boss, pi: P.Canada }); await intent('Fake', U.Ann, ['Start', 'Expenses']); await intent('Text', U.Boss, ['Expenses']); await intent('Orders', U.Boss, ['Start']);
    const shape = [{ id: P.Canada, hashtag: 'Canada', title: 'Log an expense', kind: 'intro' }, { id: 2, hashtag: 'Sum', title: 'How much?', text: 'In dollars', kind: 'number', need: true, adds: [5] }, { id: 3, hashtag: 'What', title: 'What for?', kind: 'text' }], reads = me => !!me && me.id !== U.Ann;
    const said = { look: async () => new Map([['orders', { form: P.Orders, app: { id: 77 } }]]), of: async () => ({ app: { id: 77 }, goes: [], limits: null }), form: async d => ({ root: d.form, steps: d.form === P.Canada ? shape : [{ hashtag: 'Orders', title: 'An order', kind: 'intro' }], first: {} }), fills: async (f, me) => reads(me), asks: async (me, d) => ({ f: { steps: shape }, shown: { form: shape, mayFill: reads(me), files: 5, picks: {}, spaces: [{ handle: 'Crew' }], open: true, today: '2026-12-28' } }) };
    const forms = F({ q, born: { ...born, idsOf: async (q$, hs) => ({ ...await born.idsOf(q$, hs), payrollexpense: 5 }) }, said, byWhom: async () => [1, U.Boss], wordOf: b => b, placeOf: b => '/' + b.toLowerCase() }), all = await forms.look();
    assert.deepStrictEqual([...all].map(([id, x]) => [id, x.key, !!x.coded]), [[P.Orders, 'orders', false], [P.Canada, 'Expenses', true]], 'not the one a member wrote, nor one that is no form');
    const w = await forms.walk({ id: U.Boss }, P.Canada); assert.deepStrictEqual([w.name, w.href, w.to, w.with, w.fields, w.spaces, w.steps.Sum.kind], ['Expenses', '/expenses', 'expenses', { space: 'Boss' }, { Sum: 'amount', What: 'words' }, [], 'number']); assert.strictEqual((await forms.walk({ id: U.Boss }, P.Orders)).to, 'app/orders'); assert.strictEqual(await forms.walk({ id: U.Boss }, P.Text), null);
    assert.deepStrictEqual(await forms.says({ id: U.Boss }, 'Expenses'), [{ form: 'Canada', title: 'Log an expense', kept: ['Boss'], amount: { t: 'How much?', about: 'In dollars', need: true }, words: { t: 'What for?', about: undefined, need: undefined } }]); assert.strictEqual(await forms.says({ id: U.Ann }, 'Expenses'), undefined);
    assert.deepStrictEqual([(await forms.all({ id: U.Boss })).forms.map(f => [f.title, f.app.name, f.asks]), (await forms.all({ id: U.Ann })).forms, await forms.all(null)], [[['Log an expense', 'Expenses', 2], ['An order', 'orders', 0]], [], { signin: true }]);
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
});
