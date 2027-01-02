// Payroll (apps/7687070.js and beside it): its periods, what stood when one closed, whom a task pays and by which payroll; and, on a real database, a company of two countries from its skill to what each person is paid
'use strict';
const assert = require('assert');
const payroll = require('./7687070'), past = require('./7687070.past'), { payer, paidFor } = require('./7687070.work'), { breakdown, totalOf, saysOf, woven } = require('./7687070.sheet'), { periodOf, nextOf, beforeOf, payDaysOf, amountOf } = payroll, { INCLUDE, ENTITY, INTENT, INCLUDES_ANY, LISTED_INTENT, REPLY, NEXT } = require('../ids');
let passed = 0; const N = Number; require('../skills').stub();
const t = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

const semi = { freq: 'semimonthly', pay: [22, 7] };
t('twice a month: the 1st to the 15th, paid on the 22nd', () => assert.deepStrictEqual(periodOf(semi, '2026-12-14'), { start: '2026-12-01', end: '2026-12-15', pay: '2026-12-22' }));
t('twice a month: the 16th to the end, paid on the 7th of the next month', () => assert.deepStrictEqual(periodOf(semi, '2026-12-16'), { start: '2026-12-16', end: '2026-12-31', pay: '2027-01-07' }));
t('twice a month: February ends on its last day', () => { assert.strictEqual(periodOf(semi, '2027-02-20').end, '2027-02-28'); assert.strictEqual(periodOf(semi, '2028-02-20').end, '2028-02-29'); });
t('twice a month: the next and the one before', () => {
  assert.strictEqual(nextOf(semi, periodOf(semi, '2026-12-14')).start, '2026-12-16');
  assert.strictEqual(nextOf(semi, periodOf(semi, '2026-12-20')).start, '2027-01-01');
  assert.strictEqual(beforeOf(semi, periodOf(semi, '2027-01-03')).start, '2026-12-16');
});
t('once a month: paid on the 7th of the next', () => assert.deepStrictEqual(periodOf({ freq: 'monthly', pay: [7] }, '2026-12-31'), { start: '2026-12-01', end: '2026-12-31', pay: '2027-01-07' }));
t('a pay day past the end of a short month falls on its last day', () => assert.strictEqual(periodOf({ freq: 'monthly', pay: [31] }, '2027-01-10').pay, '2027-02-28'));
t('every week, from the day weeks start on', () => {
  const w = { freq: 'weekly', pay: [5], anchor: '2026-12-07' };
  assert.deepStrictEqual(periodOf(w, '2026-12-14'), { start: '2026-12-14', end: '2026-12-20', pay: '2026-12-25' });
  assert.deepStrictEqual(periodOf(w, '2026-12-06'), { start: '2026-11-30', end: '2026-12-06', pay: '2026-12-11' });
});
t('every two weeks', () => {
  const b = { freq: 'biweekly', pay: [7], anchor: '2026-12-07' };
  assert.deepStrictEqual(periodOf(b, '2026-12-20'), { start: '2026-12-07', end: '2026-12-20', pay: '2026-12-27' });
  assert.strictEqual(nextOf(b, periodOf(b, '2026-12-20')).start, '2026-12-21');
  assert.strictEqual(beforeOf(b, periodOf(b, '2026-12-07')).start, '2026-11-23');
});
t('pay days read back, with what is missing taken from the usual', () => {
  assert.deepStrictEqual(payDaysOf('semimonthly', '22,7'), [22, 7]);
  assert.deepStrictEqual(payDaysOf('semimonthly', ''), [22, 7]);
  assert.deepStrictEqual(payDaysOf('semimonthly', '20'), [20, 7]);
  assert.deepStrictEqual(payDaysOf('monthly', '5'), [5]);
});
t('amounts as written', () => {
  assert.strictEqual(amountOf('90'), 90);
  assert.strictEqual(amountOf('$1,250.50'), 1250.5);
  assert.strictEqual(amountOf('-40'), -40);
  assert.strictEqual(amountOf('12,5'), 12.5);
  assert.strictEqual(amountOf('none'), null);
});
const ANN = { tasks: [{ custom: true, cur: 'CAD', amount: 130, hours: 6.5 }, { cur: 'CAD', amount: 80, hours: 3 }, { cur: 'USD', amount: 40 }, { custom: true, cur: '', amount: null, hours: 1 }], items: [{ cur: 'CAD', amount: 24.5, back: true }, { cur: 'CAD', amount: 10 }, { cur: 'CAD', amount: -200 }] };
t('a payroll\'s breakdown: every hour, the ones that are paid by the hour and what they paid, the tasks with a fixed payout, what is paid back, what is paid besides, what is taken off, and what it comes to', () => {
  assert.deepStrictEqual(breakdown(ANN), { worked: 10.5, hours: 7.5, unpriced: 1, hourly: { CAD: 130 }, fixed: { count: 2, paid: { CAD: 80, USD: 40 } }, back: { count: 1, paid: { CAD: 24.5 } }, added: { count: 1, paid: { CAD: 10 } }, off: { count: 1, paid: { CAD: -200 } }, net: { CAD: 44.5, USD: 40 } });
  assert.deepStrictEqual(totalOf([breakdown(ANN), breakdown({ tasks: [{ cur: 'CAD', amount: 1200, hours: 2 }], items: [] })]), { people: 2, hours: 12.5, expenses: { CAD: 24.5 }, net: { CAD: 1244.5, USD: 40 } });
});
t('what one is paid, in one line', () => assert.deepStrictEqual([saysOf(breakdown(ANN), 'CAD'), saysOf(breakdown({ tasks: [{ cur: 'CAD', amount: 1200 }], items: [] }), 'CAD'), saysOf(breakdown({ tasks: [], items: [] }), 'USD')], ['CAD 44.50, USD 40.00: 2 tasks, 10.5 h, 1 h with no rate, expenses CAD 24.50, paid besides CAD 10.00, taken off CAD -200.00', 'CAD 1,200.00: 1 task', 'USD 0.00']));
t('pay is worked out as its lines on Mench say it, and a payroll that had closed before one was changed as it stood then', () => {
  const S = require('../skills'), KEY = 'WorkOutWhatWorkPays', was = require('../sums.test.json')[KEY], now = was.replace('@HoursLogged × @PayrollHourlyRate', '@HoursLogged × @PayrollHourlyRate + 5').replace(' − @TakenOffAPayroll', ''), { payOf } = require('./7687070.work'), hours = at => payOf('PayOfHours', { HoursLogged: 2, PayrollHourlyRate: 25 }, at), net = at => breakdown({ tasks: [{ cur: 'CAD', amount: 90 }], items: [{ amount: -30, cur: 'CAD' }] }, at).net.CAD;
  try { S.put(KEY, now); S.say.held(KEY).were = [{ at: 2000, words: now }, { at: 1000, words: was }]; assert.deepStrictEqual([hours(), hours(2500), hours(1500), hours(10)], [55, 55, 50, 50]); assert.deepStrictEqual([net(), net(1500)], [90, 60]); } finally { S.put(KEY, was); }
});
t('a payroll\'s words: this app\'s lines are written anew under the title, what anybody else wrote stays, and it answers the loop that writes it now', () => {
  const ours = l => /^@(Sum|Dan|Bob)\b/.test(l), was = 'Payroll: USA\n\n@Sum 1\n@Dan 1\n\nBob comes back on Monday\n\n@Payroll\n+@Cara\n+#Older\n;@USA', now = woven(was, ['@Sum 2', '@Bob 2'], ours);
  assert.strictEqual(now, 'Payroll: USA\n\n@Sum 2\n@Bob 2\n\nBob comes back on Monday\n\n@Payroll\n+@Cara\n+#Older\n;@USA'); assert.strictEqual(woven(now, ['@Sum 2', '@Bob 2'], ours), now);
  assert.strictEqual(woven('Payroll: USA\n\n@Payroll\n+#Older\n;@USA', ['@Sum 3'], ours, 'Newer'), 'Payroll: USA\n\n@Sum 3\n\n@Payroll\n+#Newer\n;@USA');
});
const day = s => Date.parse(s + 'T12:00:00Z'), of = at => periodOf(semi, new Date(at).toISOString().slice(0, 10)), shut = p => past.closes(p, 'UTC'), spell = (from, until, more = {}) => ({ state: 1, from: day(from), until: until ? day(until) : Infinity, by: 5, id: 1, ...more });
t('a payroll closes at the end of its pay day, or when it was marked as paid, where that came first', () => {
  const p = periodOf(semi, '2026-12-14'); assert.strictEqual(new Date(past.closes(p, 'America/Vancouver')).toISOString(), '2026-12-23T07:00:00.000Z'); assert.strictEqual(past.closes({ ...p, paid: 5 }, 'America/Vancouver'), 5);
});
t('what was finished is paid once: with the first period it still stood finished in as that one closed', () => {
  const paid = list => { const w = past.where(list, { of, shut }); return w && w.period.start; };
  assert.deepStrictEqual([paid([spell('2026-12-10')]), paid([spell('2026-12-10', '2026-12-18')]), paid([spell('2026-12-10', '2026-12-18'), spell('2026-12-20')]), paid([spell('2026-12-10', '2026-12-28'), spell('2026-12-29')])], ['2026-12-01', null, '2026-12-16', '2026-12-01'], 'opened again before it closed it moves on, and after that it was paid');
});
t('what is approved is paid with the days it was logged in, and approved after those closed, with the days it was approved in', () => {
  const paid = (logged, list) => past.where(list, { of, shut, since: day(logged) }).period.start; assert.deepStrictEqual([paid('2026-12-14', [spell('2026-12-20')]), paid('2026-12-14', [spell('2026-12-24')])], ['2026-12-01', '2026-12-16']);
});
t('what was approved and then paid was approved all along, by whoever approved it; what was taken back in between was not', () => {
  const list = [spell('2026-12-10', '2026-12-12', { state: 2, id: 4 }), spell('2026-12-12', null, { state: 3, id: 7, by: 6 })], gap = [spell('2026-12-10', '2026-12-11', { state: 2, id: 4 }), spell('2026-12-12', null, { state: 3, id: 7 })];
  assert.deepStrictEqual([past.joined(list, [2, 3]), past.joined(gap, [2, 3]).length, past.joined(list, [2, 3], s => s.by === 5).map(s => s.until === Infinity), past.joined(list, [2, 3], s => s.by === 5, () => true).map(s => s.until === Infinity), past.joined(list, [3]).length], [[{ state: 2, from: day('2026-12-10'), until: Infinity, by: 5, id: 4 }], 2, [false], [true], 1]);
});
t('it stands in the end as at any moment, and words count where whoever runs the project wrote them, or where they were there when it was approved', () => {
  assert.deepStrictEqual([!!past.standing([spell('2026-12-10')], Infinity), !!past.standing([spell('2026-12-10', '2026-12-12')], Infinity), !!past.standing([spell('2026-12-10', '2026-12-12')], day('2026-12-11'))], [true, false, true]);
  const c = (id, by, at, gone) => ({ id, by, at: day(at), gone: gone || null }), hand = by => by === 5, list = [c(1, 9, '2026-12-01', c(3, 9, '2026-12-05')), c(2, 5, '2026-12-02'), c(4, 9, '2026-12-05')];
  assert.deepStrictEqual([past.stood(list, { hand }).map(x => x.id), past.stood(list, { hand, before: 3 }).map(x => x.id), past.stood(list, { at: day('2026-12-03') }).map(x => x.id)], [[2], [1, 2], [1, 2]], 'what its writer changed after it was approved does not count');
});
t('the payroll that pays: the one whose project a task is in; for another project of the company the one in the currency of the payout, and for hours the one with a rate', () => {
  const x = (id, code, tree, people, rates = []) => ({ id, code, tree: new Set(tree), people: new Set(people), rates: new Map(rates) }), all = [x(1, 'USD', [1, 11], [7, 8], [[7, 25]]), x(2, 'CAD', [2, 22], [7, 9], [[7, 30], [9, 20]])];
  assert.deepStrictEqual([[11, 'CAD', 7], [22, '', 7], [50, 'CAD', 7], [50, '', 7], [50, '', 9], [50, 'EUR', 9], [50, 'USD', 3]].map(([place, cur, who]) => payer(all, { place, cur, who })), [1, 2, 2, 1, 2, 2, 0]);
  assert.deepStrictEqual([paidFor([7, 8], new Set([8]), 7), paidFor([7, 8], new Set(), 7), paidFor([7, 8], new Set(), 5), paidFor([7], new Set([5]), 5)], [[8], [7], [7, 8], [7]]);
});

/* A company on a real database: the USA and Canada under it, each with its payroll, one skill over both. Ann runs the company, Cara the USA; Dan and Bob work, one in each country */
async function company(url) {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path'), pool = new Pool({ connectionString: url, max: 1, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, U = {}, P = {}, born = require('../born'), pub = require('../publish'), spaces = require('../spaces'), given = require('../given');
  let clock = Date.parse('2026-12-28T18:00:00Z');
  const add = async (by, type, c = {}) => N((await q(`SELECT mench.append(1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_num => $7, p_value => $8, p_replaces => $9, p_id => $10) AS id`, [by, type, c.ui || null, c.uo || null, c.pi || null, c.po || null, c.num || null, c.v || null, c.replaces || null, c.id || null]))[0].id);
  const at = async (id, when) => { await q('SET session_replication_role = replica'); await q('UPDATE mench.interactions SET time = $2 WHERE id = $1', [id, new Date(when)]); await q('SET session_replication_role = origin'); };
  const entity = async (h, by = 1, name = h) => (U[h] = await add(by, ENTITY, { v: '@' + h + '\n\n' + name }));
  // an intent as publish.js writes it: its words with each reference by its number, and a link for each, an entity's with what the line says after it, an intent's that it answers or leads to. `edit`: the one that is written anew
  const intent = async (by, words, when = clock, edit = '') => {
    const tag = edit || 'I' + (Object.keys(P).length + 1), body = words.replace(/@([A-Za-z]\w*)/g, (all, h) => (U[h] ? '@' + U[h] : all)), had = edit ? await q('SELECT version FROM mench.active_intents WHERE id = $1', [P[edit]]) : [], id = await add(by, INTENT, { v: '#' + tag + '\n' + body, pi: P[edit], replaces: had[0] && had[0].version }); if (!edit) P[tag] = id; await at(id, when);
    for (const l of edit ? await q('SELECT id FROM mench.active_links WHERE intent_in = $1 AND intent_out IS NULL', [P[edit]]) : []) await at(await add(by, require('../ids').REMOVAL, { replaces: l.id }), when);
    for (const l of body.split('\n')) { for (const m of l.matchAll(/(?:^|\s)([;_+]?)@(\d+)(?!\S)/g)) { const v = l.trim().startsWith(m[0].trim()) ? l.slice(l.indexOf(m[0]) + m[0].length).trim() : ''; await at(await add(by, m[1] === ';' ? INCLUDES_ANY : m[1] ? given.TYPES()[0] : require('../ids').MENTION, { pi: P[tag], ui: N(m[2]), v: v || null }), when); }
      const to = /^(\+?)#(I\d+)$/.exec(l.trim()); if (to && P[to[2]] && !edit) await at(await add(by, to[1] ? REPLY : NEXT, { pi: P[tag], po: P[to[2]] }), when); }
    return tag;
  };
  const held = new Map(), state = async (by, tag, to, when = clock) => { const id = await add(by, LISTED_INTENT, { ui: by, uo: U[to], pi: P[tag], po: P[tag], replaces: held.get(tag) }); await at(id, when); held.set(tag, id); return { ok: true, hashtag: tag }; }, stands = async tag => { const [r] = held.has(tag) ? await q('SELECT entity_out FROM mench.interactions WHERE id = $1', [held.get(tag)]) : []; return r ? Object.keys(U).find(h => U[h] === N(r.entity_out)) : ''; };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf8')); born.forget();
    for (const h of ['Ann', 'Cara', 'Dan', 'Bob', 'Eve', 'Fay', 'Company', 'USA', 'Canada', 'CleanSF', 'CleanVan', 'Payroll', 'PayrollProjects', 'PayrollFrequency', 'PayrollPayDays', 'PayrollStartsOn', 'PayrollStart', 'PayrollEnd', 'PayrollPayDate', 'PayrollExpense', 'PayrollAdjustment', 'EveryPayroll', 'PayrollHourlyRate', 'PayrollNextPeriod',
      'PayrollSumPayout', 'PayrollSumHours', 'PayrollSumExpenses', 'EstimatedMinutes', 'FixedPayoutCAD', 'FixedPayoutUSD', 'todo', 'Finished', 'Pending', 'Working', 'Cancelled', 'ArchivedTasks', 'DueDate', 'Skill', 'TimeTracked', 'PayrollWeekly', 'PayrollBiweekly', 'PayrollSemimonthly', 'PayrollMonthly', 'USDollars', 'CanadianDollars']) await entity(h);
    const has = people => Object.fromEntries(Object.entries(people).map(([h, role]) => [U[h], role]));
    const world = more => spaces.stub([{ id: U.Company, handle: 'Company', name: 'The Company', people: has({ Ann: 'admin' }) }, { id: U.USA, handle: 'USA', name: 'USA', up: U.Company, people: has({ Cara: 'admin', ...more }) }, { id: U.Canada, handle: 'Canada', name: 'Canada', up: U.Company }, { id: U.CleanSF, handle: 'CleanSF', name: 'Clean SF', up: U.USA, people: has({ Dan: 'member' }) }, { id: U.CleanVan, handle: 'CleanVan', name: 'Clean Van', up: U.Canada, people: has({ Bob: 'member' }) }]), GIVEN = {}; world();
    require('../zones').stub({ site: 'America/Vancouver', own: { [U.USA]: 'America/Los_Angeles' } });
    const cur = { [U.USA]: { id: U.USDollars, handle: 'USDollars', name: 'US dollars', code: 'USD' }, [U.Canada]: { id: U.CanadianDollars, handle: 'CanadianDollars', name: 'Canadian dollars', code: 'CAD' } }, me = h => ({ id: U[h], handle: h, name: h, powers: GIVEN[h] }), site = { id: 1 }, edits = [], words = async tag => (await q('SELECT body FROM mench.active_intents WHERE id = $1', [P[tag]]))[0].body.replace(/@(\d+)/g, (all, id) => '@' + (Object.keys(U).find(h => U[h] === N(id)) || id));
    // a task as Tasks has it: its status, what follows when somebody sets it (apps/7931624.js), and what the site says in its replies
    const says = [], tasks = { setState: async (s, m, { task, state: to }) => { const r = await state(m.id, task, to); await app.follows(s, m, P[task]); return r; }, settle: async (m, { task, state: to, text }) => { if (text) says.push([task, await intent(m.id, text + '\n+#' + task), text]); if (to) await state(m.id, task, to); return true; } };
    const app = payroll({ q, pool, pub: { ...pub, publish: async (p, qq, { me: m, text, edit }) => { const was = edit && Object.keys(P).find(k => P[k] === edit); if (was) edits.push([was, text]); return { hashtag: await intent(m.id, text, clock, was) }; } }, read: async (s, tag) => ({ text: await words(tag) }), accounts: async list => new Set(list.filter(id => ['Ann', 'Cara', 'Dan', 'Bob'].some(h => U[h] === id))), idsOf: born.idsOf, OPEN: 'false', LIMITS: [], GRANTED: () => 'true', now: () => clock, portfolio: { teamUsers: async () => [] }, tasks,
      present: async rows => rows.map(r => ({ id: r.id, hashtag: r.hashtag, title: String(r.body).split('\n')[0] })), spacesApp: { money: async list => new Map(list.filter(id => cur[id]).map(id => [id, cur[id]])), currencies: async () => Object.values(cur), brief: async m => [...(await spaces.of(m)).runs].map(id => ({ id, handle: Object.keys(U).find(h => U[h] === id), name: '', runs: true })) } });
    const does = async (who, body) => { const [{ id }] = await q('SELECT max(id) AS id FROM mench.interactions'); try { return await app.act(site, me(who), body); } finally { await q('SET session_replication_role = replica'); await q('UPDATE mench.interactions SET time = $2 WHERE id > $1', [id, new Date(clock)]); await q('SET session_replication_role = origin'); } }, refused = (p, re) => assert.rejects(p, e => re.test(e.message) || assert.fail(e.stack)), team = (who, more) => app.page(me(who), more), own = (who, more) => app.history(me(who), more);

    // nobody is paid by anything yet; whoever runs a project whose currency is set starts its payroll, from the days that are running
    assert.deepStrictEqual([(await own('Dan')).none, (await team('Ann')).others.filter(x => x.code).map(x => x.handle)], [true, ['USA', 'Canada']]); await refused(does('Dan', { do: 'start', space: 'USA' }), /Only whoever runs this .*, and .* who were given it, see/); await refused(does('Ann', { do: 'start', space: 'Company' }), /currency/);
    assert.deepStrictEqual([await does('Cara', { do: 'start', space: 'USA' }), await does('Ann', { do: 'start', space: 'Canada' })], [{ ok: true, first: '2026-12-16' }, { ok: true, first: '2026-12-16' }]);

    // the company's skill makes both payrolls; one of whoever does not run it makes none
    await intent(U.Dan, 'Pay me every week\n@Skill\n@Payroll\n@PayrollWeekly\n;@USA'); assert.strictEqual((await team('Cara')).set.skill, undefined);
    await intent(U.Ann, 'How the team is paid\n@Skill\n@Payroll\n@PayrollSemimonthly\n@PayrollPayDays 21, 6\n;@Company'); const s1 = await team('Cara'), s2 = await team('Ann', { space: 'Canada' });
    assert.deepStrictEqual([s1.space.handle, s1.set.pay, s1.set.skill, s1.period.pay, s2.set.skill.title, s2.period.pay], ['USA', [21, 6], {}, '2027-01-06', 'How the team is paid', '2027-01-06'], 'Cara does not open the project above hers: she is told there is a skill, and not its words');

    // work: a payout pays whoever finished the task, hours pay a rate, and a payout written by whoever has the task pays nothing
    const task = (by, title, to, place, pay = '') => intent(by, `${title}\n\n${pay ? pay + '\n' : ''}@todo\n_@${to}\n@DueDate 2026-12-27\n;@${place}`), sf = await task(U.Cara, 'Clean the lake house', 'Dan', 'CleanSF', '@FixedPayoutUSD 80'), van = await task(U.Ann, 'Clean the harbour flat', 'Bob', 'CleanVan', '@FixedPayoutCAD 90.50'), lamp = await task(U.Cara, 'Fix the lamp', 'Dan', 'CleanSF'), gift = await task(U.Dan, 'A payout of my own', 'Dan', 'CleanSF', '@FixedPayoutUSD 500'); await task(U.Cara, 'Clean the hill flat', 'Dan', 'CleanSF', '@FixedPayoutUSD 65');
    await add(U.Dan, LISTED_INTENT, { ui: U.Dan, uo: U.TimeTracked, pi: P[lamp], v: '2026-12-28T10:00:00.000Z/2026-12-28T12:30:00.000Z' });
    await does('Cara', { do: 'rate', space: 'USA', person: 'Dan', rate: '25' }); await refused(does('Cara', { do: 'rate', space: 'USA', person: 'Dan', rate: 'lots' }), /number/); for (const [who, x] of [['Dan', sf], ['Dan', lamp], ['Dan', gift], ['Bob', van]]) await state(U[who], x, 'Finished');
    const sum = r => Object.fromEntries(r.sheet.map(x => [x.handle, x.breakdown.net])), usa = () => team('Cara'), first = await usa();
    assert.deepStrictEqual([sum(first), first.left.map(x => [x.title, x.amount]), first.unsure.map(x => [x.title, x.amount, x.who]), sum(await team('Ann', { space: 'Canada' }))], [{ Dan: { USD: 142.5 } }, [['Clean the hill flat', 65]], [['A payout of my own', 500, ['Dan']]], { Bob: { CAD: 90.5 } }]);

    // a rent on every payroll, and something once; what is Cara's own waits for Ann, who runs the project above hers
    const rent = await does('Ann', { do: 'item', space: 'USA', person: 'Dan', way: 'off', amount: '200', note: 'Rent for @Dan', often: 'every', first: '2026-12-16' }), lunch = await does('Cara', { do: 'item', space: 'USA', person: 'Cara', amount: '10', note: 'Lunch' }); assert.deepStrictEqual([rent.waits, lunch.waits, lunch.for, held.has(lunch.hashtag)], [false, true, ['Ann'], false], 'what waits for a yes is pending');
    await refused(does('Dan', { do: 'item', space: 'USA', person: 'Dan', amount: '10', note: 'x' }), /Only whoever runs this .*, and .* who were given it, see/); await refused(does('Cara', { do: 'item', space: 'USA', person: 'Dan', amount: '-3', note: 'x' }), /above 0/); await refused(does('Cara', { do: 'item', space: 'USA', person: 'Dan', amount: '3', note: ' ' }), /what it is for/);
    const with$ = await usa(); assert.deepStrictEqual([sum(with$), with$.waiting.map(x => [x.title, x.amount, x.who, !!x.can]), with$.every.map(x => [x.title, x.amount, x.first])], [{ Dan: { USD: -57.5 } }, [['Adjustment: Lunch', 10, 'Cara', false]], [['Adjustment for Dan: Rent for @\u200bDan', -200, '2026-12-16']]]);
    await refused(does('Cara', { do: 'decide', space: 'USA', item: lunch.hashtag, to: 'approve' }), /your own/); await does('Ann', { do: 'decide', space: 'USA', item: lunch.hashtag, to: 'approve' }); assert.deepStrictEqual(sum(await usa()), { Dan: { USD: -57.5 }, Cara: { USD: 10 } });
    assert.deepStrictEqual([await stands(lunch.hashtag), says.map(x => [x[0], x[2]])], ['Working', [[lunch.hashtag, 'Approved. It is on the payroll of USA, Dec 16 to Dec 31, 2026, paid by January 6, 2027.']]], 'approved it is on its way, and a reply says with which payroll');
    // whoever runs the project sees every payroll of it with what it comes to, and has the number of those that are over and not paid: none yet
    const all = await app.overview(me('Ann')); assert.deepStrictEqual([all.rows.map(x => [x.space.handle, x.start, !!x.running, x.people + ' of ' + x.team, x.hours, x.net, x.expenses]), all.spaces.map(x => [x.handle, x.next, x.none.length]), await app.open(me('Ann')), await app.open(me('Dan'))],
      [[['USA', '2026-12-16', true, '2 of 2', 2.5, { USD: -47.5 }, {}], ['Canada', '2026-12-16', true, '1 of 1', 0, { CAD: 90.5 }, {}]], [['USA', '2027-01-01', 1], ['Canada', '2027-01-01', 1]], 0, 0]); assert.strictEqual((await app.overview(me('Dan'))).none, true);

    // Dan sees nothing of it while its days run, and all of it from the first day after them; Bob nothing of the USA
    const now$ = await own('Dan'); assert.deepStrictEqual([now$.history, now$.next, now$.set.skill], [[], { start: '2026-12-16', end: '2026-12-31', seen: '2027-01-01' }, {}]); assert.deepStrictEqual((await own('Bob', { space: 'USA' })).spaces.map(x => x.handle), ['Canada']); assert.strictEqual((await team('Dan')).none, true);
    clock = Date.parse('2027-01-01T07:59:00Z'); assert.strictEqual((await own('Dan')).history.length, 0, 'it is still the 31st in Los Angeles'); clock = Date.parse('2027-01-01T08:01:00Z'); const [h1, ...more] = (await own('Dan')).history; assert.deepStrictEqual([more.length, h1.start, h1.breakdown.net, h1.tasks.map(x => x.title).sort()], [0, '2026-12-16', { USD: -57.5 }, ['Clean the lake house', 'Fix the lamp']]); const sees = async (who, more) => { const h = await own(who, more); return [h.history.map(x => x.start), h.pending, h.settled]; }, counts = async more => { const o = await app.overview(me('Ann'), more); return [o.rows.map(x => x.space.handle + ' ' + x.start), o.pending, o.settled]; };
    assert.deepStrictEqual([await sees('Dan'), await sees('Dan', { done: '1' }), await counts()], [[['2026-12-16'], 1, 0], [[], 1, 0], [['USA 2027-01-01', 'Canada 2027-01-01', 'USA 2026-12-16', 'Canada 2026-12-16'], 2, 0]], 'pending until it is paid; the days that are running are no payroll yet');

    // on the first day after them the loop makes the payroll of the days that are over, one for each project, saying what each person is paid; run once more it writes nothing, and what changes is written into it
    const loop = await intent(U.Ann, 'Make our two payrolls\n@Skill\n@Payroll\n@PayrollNextPeriod\n;@Company'), { found, trouble } = await app.loopRun(site, me('Ann'), { hashtag: loop }), made = async h => (await app.overview(me('Ann'))).rows.filter(x => x.space.handle === h && !x.running).map(x => x.hashtag);
    const [run] = await made('USA'), [other] = await made('Canada'); assert.deepStrictEqual([trouble, found.map(f => f.replace(/#\w+/, '#')), (await words(run)).split('\n')], [[], ['made the payroll of @USA for Dec 16 to Dec 31, 2026 as #: 2 people, 2.5 h, expenses USD 0.00, total USD -47.50', 'made the payroll of @Canada for Dec 16 to Dec 31, 2026 as #: 1 person, 0 h, expenses CAD 0.00, total CAD 90.50'],
      ['Payroll: USA, Dec 16 to Dec 31, 2026', '', '@PayrollSumPayout USD -47.50', '@PayrollSumHours 2.5', '@PayrollSumExpenses USD 0.00', '@Cara USD 10.00: paid besides USD 10.00', '@Dan USD -57.50: 1 task, 2.5 h, taken off USD -200.00', '', '@PayrollStart 2026-12-16', '@PayrollEnd 2026-12-31', '@PayrollPayDate 2027-01-06', '@Payroll', '@todo', '+@Cara', '@DueDate 2027-01-06', '+#' + loop, ';@USA']]);
    assert.deepStrictEqual([await app.loopRun(site, me('Ann'), { hashtag: loop }), edits, await app.open(me('Ann')), await app.open(me('Dan')), await app.open(me('Bob'))], [{ found: [], trouble: [] }, [], 2, 1, 1]);
    // for Cash Flow: what is still to be paid, and on which day; one whose days are not over comes to what the last ones did, and a payroll that comes to nothing, or less, is none
    const comes = async (who, to) => (await app.ahead(me(who), to, 3)).map(p => [p.space.handle, p.start, p.pay, !!p.guess, p.net]); assert.deepStrictEqual([await comes('Ann', '2027-02-10'), await comes('Ann', '2027-01-06'), await comes('Dan', '2027-02-10')], [[['Canada', '2026-12-16', '2027-01-06', false, { CAD: 90.5 }], ['Canada', '2027-01-01', '2027-01-21', true, { CAD: 90.5 }], ['Canada', '2027-01-16', '2027-02-06', true, { CAD: 90.5 }]], [['Canada', '2026-12-16', '2027-01-06', false, { CAD: 90.5 }]], []]);
    const taxi = await app.items.add(site, me('Dan'), await app.ids(), { project: (await app.company(await app.ids(), U.USA))[0], who: me('Dan'), amount: 12, back: true, words: 'Taxi' }); await does('Cara', { do: 'decide', space: 'USA', item: taxi.hashtag, to: 'approve' }); await app.quiet();
    assert.ok((await words(run)).includes('@PayrollSumPayout USD -47.50'), 'what was logged after its days is on the next one'); await does('Cara', { do: 'item', space: 'USA', person: 'Dan', amount: '5', note: 'Keys' }); await app.quiet(); assert.strictEqual(edits.length, 0);

    // the window of a person in People says what the payrolls somebody runs pay them: nothing to whoever runs none that does, themselves among them
    const paysOf = async (who, person) => { const r = await app.ofPerson(me(who), { person }); return r.none ? null : r.pays.map(x => [x.space.handle, x.rate, x.due, x.history.map(p => [p.start, !!p.current, !!p.paid, p.breakdown.net])]); };
    assert.deepStrictEqual([await paysOf('Cara', '@Dan'), await paysOf('Ann', 'bob'), await paysOf('Dan', 'Dan'), await paysOf('Cara', 'Bob'), await paysOf('Ann', 'Nobody')], [[['USA', 25, { USD: -57.5 }, [['2027-01-01', true, false, { USD: -183 }], ['2026-12-16', false, false, { USD: -57.5 }]]]], [['Canada', null, { CAD: 90.5 }, [['2026-12-16', false, false, { CAD: 90.5 }]]]], null, null, null]);

    // marked as paid it is closed: what it paid once is finished, with a reply that says so, and what changes later counts from the next one on, where the rent is again
    const paid = await does('Cara', { do: 'paid', space: 'USA', start: '2026-12-16', on: true }); clock += 3600000; assert.deepStrictEqual([paid.hashtag, await stands(run), await stands(lunch.hashtag), await stands(taxi.hashtag), await stands(rent.hashtag), says.slice(2).map(x => [x[0], x[2]]), await app.open(me('Ann')), await app.open(me('Dan'))],
      [run, 'Finished', 'Finished', 'Working', 'Working', [[lunch.hashtag, 'Paid on January 1, 2027, with the payroll of USA, Dec 16 to Dec 31, 2026: USD 10.00.\n\n#' + run]], 1, 0]);
    assert.deepStrictEqual([await sees('Dan'), await sees('Dan', { done: '1' }), await counts(), await counts({ done: '1' })], [[[], 0, 1], [['2026-12-16'], 0, 1], [['USA 2027-01-01', 'Canada 2027-01-01', 'Canada 2026-12-16'], 1, 1], [['USA 2026-12-16'], 1, 1]], 'paid, it stands among those that are settled'); assert.deepStrictEqual((await paysOf('Ann', 'Dan'))[0].slice(2).map(x => (Array.isArray(x) ? x.map(p => [p[0], p[2]]) : x)), [{}, [['2027-01-01', false], ['2026-12-16', true]]], 'and nothing of it is left to pay');
    await does('Cara', { do: 'item', space: 'USA', person: 'Dan', amount: '40', note: 'Late bonus' }); await does('Cara', { do: 'rate', space: 'USA', person: 'Dan', rate: '99' }); await state(U.Dan, sf, 'Pending');
    const then = await team('Cara', { start: '2026-12-16' }), next = await usa(); assert.deepStrictEqual([!!then.period.paid, sum(then).Dan, next.period.start, sum(next).Dan, next.period.before], [true, { USD: -57.5 }, '2027-01-01', { USD: -143 }, '2026-12-16']);
    await state(U.Dan, sf, 'Finished'); assert.deepStrictEqual(sum(await usa()).Dan, { USD: -143 }, 'a task finished again after it was paid is not paid twice'); await does('Ann', { do: 'decide', space: 'USA', item: rent.hashtag, to: 'stop' }); assert.deepStrictEqual([sum(await usa()).Dan, (await usa()).every.length], [{ USD: 57 }, 0]);
    // not paid after all, they wait for it again, and paid once more they are finished once more
    await does('Cara', { do: 'paid', space: 'USA', start: '2026-12-16', on: false }); assert.deepStrictEqual([await stands(run), await stands(lunch.hashtag), says[says.length - 1][2].split('\n')[0]], ['Pending', 'Working', 'The payroll of USA, Dec 16 to Dec 31, 2026, was not paid after all. This waits for it again.']); clock += 3600000;
    await does('Cara', { do: 'paid', space: 'USA', start: '2026-12-16', on: true }); assert.deepStrictEqual([await stands(lunch.hashtag), says.filter(x => /^Paid on/.test(x[2])).length], ['Finished', 2]);
    // whoever runs the project may have the payroll of the days that are running, without waiting for the loop (the task that stood unfinished as the one before was paid again is on it)
    const early = await does('Cara', { do: 'make', space: 'USA' }); assert.deepStrictEqual([early.already, /(^|[\s:,])#/.test(await words(early.hashtag)), (await words(early.hashtag)).includes('@PayrollSumExpenses USD 12.00\n'), (await words(early.hashtag)).includes('@Dan USD 137.00: 1 task, expenses USD 12.00, paid besides USD 45.00'), await stands(early.hashtag), (await does('Cara', { do: 'make', space: 'USA' })).already], [false, false, true, true, '', true], 'an expense it pays back is no step of it, which would have to be finished before it is'); await app.quiet(); assert.strictEqual(other !== run, true);
    // somebody in the project who was given its payrolls sees them, makes them and marks them as paid, and says nothing of what anybody is paid; who was given what people spend says yes or no to that alone, and sees no payroll
    world({ Eve: 'member', Fay: 'member' }); assert.strictEqual((await team('Eve')).none, true); const rights = require('../rights'), since = async () => N((await q('SELECT max(id) AS id FROM mench.interactions'))[0].id), gave = { mayrunpayrolls: [{ who: U.Eve, from: await since(), to: 0 }], mayapproveexpenses: [{ who: U.Fay, from: await since(), to: 0 }] }; rights.stub(gave); GIVEN.Eve = ['mayrunpayrolls']; GIVEN.Fay = ['mayapproveexpenses'];
    const k$ = await app.ids(), one = async who => (await app.theirs(me(who), k$))[0], spent = await app.items.add(site, me('Dan'), k$, { project: (await app.company(k$, U.USA))[0], who: me('Dan'), amount: 30, back: true, words: 'Paint' }), asks = await app.items.add(site, me('Cara'), k$, { project: (await app.company(k$, U.USA))[0], who: me('Cara'), amount: 50, words: 'A bonus of my own' }), hers = await team('Eve');
    assert.deepStrictEqual([hers.space.runs, hers.space.sets, sum(hers).Dan, hers.waiting.map(x => !!x.can), (await usa()).space.sets, (await app.overview(me('Eve'))).spaces.map(x => x.handle)], [true, undefined, sum(await usa()).Dan, [false, false], true, ['USA']]); assert.deepStrictEqual([(await team('Fay')).none, (await own('Fay')).space.sets, await app.open(me('Fay'))], [true, undefined, 0]);
    for (const [who, body] of [['Eve', { do: 'item', person: 'Dan', amount: '5', note: 'x' }], ['Eve', { do: 'rate', person: 'Dan', rate: '1' }], ['Fay', { do: 'rate', person: 'Dan', rate: '1' }]]) await refused(does(who, { space: 'USA', ...body }), /^Only whoever runs the space does this/); for (const [who, body] of [['Eve', { do: 'decide', item: spent.hashtag, to: 'approve' }], ['Fay', { do: 'paid' }], ['Fay', { do: 'decide', item: asks.hashtag, to: 'approve' }], ['Dan', { do: 'decide', item: spent.hashtag, to: 'approve' }]]) await refused(does(who, { space: 'USA', ...body }), /were given it|Only who runs/);
    const list = async who => (await app.logged(me(who), k$, await one(who))).map(x => [x.hashtag, !!x.can]).filter(([h]) => [spent.hashtag, asks.hashtag].includes(h)); assert.deepStrictEqual([await list('Fay'), await list('Eve'), await list('Dan'), await app.waiting(me('Fay'), k$, await one('Fay'))], [[[spent.hashtag, true]], [[asks.hashtag, false], [spent.hashtag, false]], [[spent.hashtag, false]], 2], 'the taxi waits to be paid, and the paint for a yes');
    await does('Fay', { do: 'decide', space: 'USA', item: spent.hashtag, to: 'approve' }); await app.quiet(); assert.ok((await words(early.hashtag)).includes('@PayrollSumExpenses USD 42.00\n'), 'what it comes to is written anew, though who approved it reads none of it'); const own$ = await app.items.add(site, me('Fay'), k$, { project: (await app.company(k$, U.USA))[0], who: me('Fay'), amount: 9, back: true, words: 'Tape' }); await refused(does('Fay', { do: 'decide', space: 'USA', item: own$.hashtag, to: 'approve' }), /your own/);
    await does('Eve', { do: 'paid', space: 'USA', start: '2026-12-16', on: false }); assert.strictEqual(await stands(run), 'Pending'); await does('Eve', { do: 'paid', space: 'USA', start: '2026-12-16', on: true }); assert.deepStrictEqual([await stands(run), !!(await team('Cara', { start: '2026-12-16' })).period.paid], ['Finished', true]);
    // taken back from them, what they said while they could stands, and nothing they say after it
    for (const a of Object.values(gave)) a[0].to = await since() + 1; delete GIVEN.Eve; delete GIVEN.Fay; await add(1, ENTITY, { v: '@Later\n\nLater' }); const late = await app.items.add(site, me('Dan'), k$, { project: (await app.company(k$, U.USA))[0], who: me('Dan'), amount: 7, back: true, words: 'Glue' }); await state(U.Fay, late.hashtag, 'Working'); const after = await usa();
    assert.deepStrictEqual([!!(await team('Cara', { start: '2026-12-16' })).period.paid, after.sheet.find(x => x.handle === 'Dan').breakdown.back.paid, after.waiting.some(x => x.hashtag === late.hashtag), (await team('Eve')).none], [true, { USD: 42 }, true, true]); rights.stub();
    // ended, it is there for nobody
    await refused(does('Cara', { do: 'end', space: 'USA' }), /Confirm/); await does('Cara', { do: 'end', space: 'USA', confirmed: true }); assert.deepStrictEqual([(await own('Dan')).none, (await team('Cara')).none], [true, true]); passed++;
  } finally { await pool.end(); }
}
(async () => { if (process.env.MENCH_TEST_PG) await company(process.env.MENCH_TEST_PG); })().catch(e => { console.error('FAILED: a company of two countries, on a real database\n  ' + (e.stack || e)); process.exitCode = 1; }).finally(() => console.log('payroll: ' + passed + ' tests passed'));
