// Payroll (apps/7687070.js and beside it): its periods, what stood when one closed, whom a task pays and by which payroll; and, on a real ledger, a company of two countries from its skill to what each person is paid
'use strict';
const assert = require('assert');
const payroll = require('./7687070'), past = require('./7687070.past'), { payer, paidFor } = require('./7687070.work'), { periodOf, nextOf, beforeOf, payDaysOf, amountOf, breakdown } = payroll, { INCLUDE, ENTITY, INTENT, INCLUDES_ANY, ENTITY_INCLUDE, LISTED_INTENT, LISTED_ENTITY } = require('../ids');
let passed = 0; const N = Number;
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
t('a payroll\'s breakdown: the hours and what they paid, the tasks with a fixed payout, what is paid besides, what is taken off, and what it comes to', () => {
  const b = breakdown({ tasks: [{ custom: true, cur: 'CAD', amount: 130, hours: 6.5 }, { cur: 'CAD', amount: 80 }, { cur: 'USD', amount: 40 }, { custom: true, cur: '', amount: null, hours: 1 }], items: [{ cur: 'CAD', amount: 24.5 }, { cur: 'CAD', amount: 10 }, { cur: 'CAD', amount: -200 }] });
  assert.deepStrictEqual(b, { hours: 7.5, unpriced: 1, hourly: { CAD: 130 }, fixed: { count: 2, paid: { CAD: 80, USD: 40 } }, added: { count: 2, paid: { CAD: 34.5 } }, off: { count: 1, paid: { CAD: -200 } }, net: { CAD: 44.5, USD: 40 } });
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

/* A company on a real ledger: the USA and Canada under it, each with its payroll, one skill over both. Ann runs the company, Cara the USA; Dan and Bob work, one in each country */
async function company(url) {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path'), pool = new Pool({ connectionString: url, max: 1, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, U = {}, P = {}, born = require('../born'), pub = require('../publish'), spaces = require('../spaces'), given = require('../given');
  let clock = Date.parse('2026-12-28T18:00:00Z');
  const add = async (by, type, c = {}) => N((await q(`SELECT mench.append(1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_num => $7, p_value => $8, p_voids => $9, p_id => $10) AS id`, [by, type, c.ui || null, c.uo || null, c.pi || null, c.po || null, c.num || null, c.v || null, c.voids || null, c.id || null]))[0].id);
  const at = async (id, when) => { await q('SET session_replication_role = replica'); await q('UPDATE mench.chains SET time = $2 WHERE id = $1', [id, new Date(when)]); await q('SET session_replication_role = origin'); };
  const entity = async (h, by = 1, name = h) => (U[h] = await add(by, ENTITY, { v: '@' + h + '\n\n' + name }));
  // an intent as publish.js writes it: its words with each reference by its number, and a link for each, an entity's with what the line says after it
  const intent = async (by, words, when = clock) => {
    const tag = 'I' + (Object.keys(P).length + 1), body = words.replace(/@([A-Za-z]\w*)/g, (all, h) => (U[h] ? '@' + U[h] : all)), id = P[tag] = await add(by, INTENT, { v: '#' + tag + '\n' + body }); await at(id, when);
    for (const l of body.split('\n')) for (const m of l.matchAll(/(?:^|\s)([;_+]?)@(\d+)(?!\S)/g)) { const v = l.trim().startsWith(m[0].trim()) ? l.slice(l.indexOf(m[0]) + m[0].length).trim() : ''; await at(await add(by, m[1] === ';' ? INCLUDES_ANY : m[1] ? given.TYPES()[0] : require('../ids').MENTION, { pi: id, ui: N(m[2]), v: v || null }), when); }
    return tag;
  };
  const held = new Map(), state = async (by, tag, to, when = clock) => { const id = await add(by, LISTED_INTENT, { ui: by, uo: U[to], pi: P[tag], po: P[tag], voids: held.get(tag) }); await at(id, when); held.set(tag, id); return { ok: true, hashtag: tag }; };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf8')); born.forget();
    for (const h of ['Ann', 'Cara', 'Dan', 'Bob', 'Company', 'USA', 'Canada', 'CleanSF', 'CleanVan', 'Payroll', 'PayrollProjects', 'PayrollFrequency', 'PayrollPayDays', 'PayrollStartsOn', 'PayrollStart', 'PayrollEnd', 'PayrollPayDate', 'PayrollExpense', 'PayrollAdjustment', 'EveryPayroll', 'PayrollHourlyRate', 'PayrollNextPeriod',
      'FixedPayoutCAD', 'FixedPayoutUSD', 'todo', 'Finished', 'Pending', 'Working', 'Cancelled', 'ArchivedTasks', 'DueDate', 'Skill', 'TimeTracked', 'TimeStarted', 'TimeEnded', 'PayrollWeekly', 'PayrollBiweekly', 'PayrollSemimonthly', 'PayrollMonthly', 'USDollars', 'CanadianDollars']) await entity(h);
    const has = people => Object.fromEntries(Object.entries(people).map(([h, role]) => [U[h], role]));
    spaces.stub([{ id: U.Company, handle: 'Company', name: 'The Company', people: has({ Ann: 'admin' }) }, { id: U.USA, handle: 'USA', name: 'USA', up: U.Company, people: has({ Cara: 'admin' }) }, { id: U.Canada, handle: 'Canada', name: 'Canada', up: U.Company }, { id: U.CleanSF, handle: 'CleanSF', name: 'Clean SF', up: U.USA, people: has({ Dan: 'member' }) }, { id: U.CleanVan, handle: 'CleanVan', name: 'Clean Van', up: U.Canada, people: has({ Bob: 'member' }) }]);
    require('../zones').stub({ site: 'America/Vancouver', own: { [U.USA]: 'America/Los_Angeles' } });
    const cur = { [U.USA]: { id: U.USDollars, handle: 'USDollars', name: 'US dollars', code: 'USD' }, [U.Canada]: { id: U.CanadianDollars, handle: 'CanadianDollars', name: 'Canadian dollars', code: 'CAD' } }, me = h => ({ id: U[h], handle: h, name: h }), site = { id: 1 }, edits = [], words = async tag => (await q('SELECT body FROM mench.intents WHERE id = $1', [P[tag]]))[0].body.replace(/@(\d+)/g, (all, id) => '@' + (Object.keys(U).find(h => U[h] === N(id)) || id));
    const app = payroll({ q, pool, pub: { ...pub, publish: async (p, qq, { me: m, text, edit }) => { if (edit) { edits.push([Object.keys(P).find(k => P[k] === edit), text]); return {}; } return { hashtag: await intent(m.id, text) }; } }, read: async (s, tag) => ({ text: await words(tag) }), idsOf: born.idsOf, OPEN: 'false', LIMITS: [], GRANTED: () => 'true', now: () => clock, portfolio: { teamUsers: async () => [] }, tasks: { setState: async (s, m, { task, state: to }) => state(m.id, task, to) },
      present: async rows => rows.map(r => ({ id: r.id, hashtag: r.hashtag, title: String(r.body).split('\n')[0] })), spacesApp: { money: async list => new Map(list.filter(id => cur[id]).map(id => [id, cur[id]])), choices: async () => ({ currencies: Object.values(cur) }), brief: async m => [...(await spaces.of(m)).runs].map(id => ({ id, handle: Object.keys(U).find(h => U[h] === id), name: '', runs: true })) } });
    const does = async (who, body) => { const [{ id }] = await q('SELECT max(id) AS id FROM mench.chains'); try { return await app.act(site, me(who), body); } finally { await q('SET session_replication_role = replica'); await q('UPDATE mench.chains SET time = $2 WHERE id > $1', [id, new Date(clock)]); await q('SET session_replication_role = origin'); } }, refused = (p, re) => assert.rejects(p, e => re.test(e.message) || assert.fail(e.stack)), team = (who, more) => app.page(me(who), more), own = (who, more) => app.history(me(who), more);

    // nobody is paid by anything yet; whoever runs a project whose currency is set starts its payroll, from the days that are running
    assert.deepStrictEqual([(await own('Dan')).none, (await team('Ann')).others.filter(x => x.code).map(x => x.handle)], [true, ['USA', 'Canada']]); await refused(does('Dan', { do: 'start', space: 'USA' }), /Only who runs/); await refused(does('Ann', { do: 'start', space: 'Company' }), /currency/);
    assert.deepStrictEqual([await does('Cara', { do: 'start', space: 'USA' }), await does('Ann', { do: 'start', space: 'Canada' })], [{ ok: true, first: '2026-12-16' }, { ok: true, first: '2026-12-16' }]);

    // the company's skill makes both payrolls; one of whoever does not run it makes none
    await intent(U.Dan, 'Pay me every week\n@Skill\n@Payroll\n@PayrollWeekly\n;@USA'); assert.strictEqual((await team('Cara')).set.skill, undefined);
    await intent(U.Ann, 'How the team is paid\n@Skill\n@Payroll\n@PayrollSemimonthly\n@PayrollPayDays 21, 6\n;@Company'); const s1 = await team('Cara'), s2 = await team('Ann', { space: 'Canada' });
    assert.deepStrictEqual([s1.space.handle, s1.set.pay, s1.set.skill, s1.period.pay, s2.set.skill.title, s2.period.pay], ['USA', [21, 6], {}, '2027-01-06', 'How the team is paid', '2027-01-06'], 'Cara does not open the project above hers: she is told there is a skill, and not its words');

    // work: a payout pays whoever finished the task, hours pay a rate, and a payout written by whoever has the task pays nothing
    const task = (by, title, to, place, pay = '') => intent(by, `${title}\n\n${pay ? pay + '\n' : ''}@todo\n_@${to}\n@DueDate 2026-12-27\n;@${place}`), sf = await task(U.Cara, 'Clean the lake house', 'Dan', 'CleanSF', '@FixedPayoutUSD 80'), van = await task(U.Ann, 'Clean the harbour flat', 'Bob', 'CleanVan', '@FixedPayoutCAD 90.50'), lamp = await task(U.Cara, 'Fix the lamp', 'Dan', 'CleanSF'), gift = await task(U.Dan, 'A payout of my own', 'Dan', 'CleanSF', '@FixedPayoutUSD 500'); await task(U.Cara, 'Clean the hill flat', 'Dan', 'CleanSF', '@FixedPayoutUSD 65');
    const time = await add(U.Dan, ENTITY, { v: '@TimeOne\n\nTime' }); for (const [k, v] of [['TimeStarted', '2026-12-28T10:00:00Z'], ['TimeEnded', '2026-12-28T12:30:00Z']]) await add(U.Dan, INCLUDE, { ui: U[k], uo: time, v }); await add(U.Dan, LISTED_INTENT, { ui: time, uo: U.TimeTracked, pi: P[lamp] });
    await does('Cara', { do: 'rate', space: 'USA', person: 'Dan', rate: '25' }); await refused(does('Cara', { do: 'rate', space: 'USA', person: 'Dan', rate: 'lots' }), /number/); for (const [who, x] of [['Dan', sf], ['Dan', lamp], ['Dan', gift], ['Bob', van]]) await state(U[who], x, 'Finished');
    const sum = r => Object.fromEntries(r.sheet.map(x => [x.handle, x.breakdown.net])), usa = () => team('Cara'), first = await usa();
    assert.deepStrictEqual([sum(first), first.left.map(x => [x.title, x.amount]), first.unsure.map(x => [x.title, x.amount, x.who]), sum(await team('Ann', { space: 'Canada' }))], [{ Dan: { USD: 142.5 } }, [['Clean the hill flat', 65]], [['A payout of my own', 500, ['Dan']]], { Bob: { CAD: 90.5 } }]);

    // a rent on every payroll, and something once; what is Cara's own waits for Ann, who runs the project above hers
    const rent = await does('Ann', { do: 'item', space: 'USA', person: 'Dan', way: 'off', amount: '200', note: 'Rent for @Dan', often: 'every', first: '2026-12-16' }), lunch = await does('Cara', { do: 'item', space: 'USA', person: 'Cara', amount: '10', note: 'Lunch' }); assert.deepStrictEqual([rent.waits, lunch.waits, lunch.for], [false, true, ['Ann']]);
    await refused(does('Dan', { do: 'item', space: 'USA', person: 'Dan', amount: '10', note: 'x' }), /Only who runs/); await refused(does('Cara', { do: 'item', space: 'USA', person: 'Dan', amount: '-3', note: 'x' }), /above 0/); await refused(does('Cara', { do: 'item', space: 'USA', person: 'Dan', amount: '3', note: ' ' }), /what it is for/);
    const with$ = await usa(); assert.deepStrictEqual([sum(with$), with$.waiting.map(x => [x.title, x.amount, x.who, !!x.can]), with$.every.map(x => [x.title, x.amount, x.first])], [{ Dan: { USD: -57.5 } }, [['Adjustment: Lunch', 10, 'Cara', false]], [['Adjustment for Dan: Rent for @\u200bDan', -200, '2026-12-16']]]);
    await refused(does('Cara', { do: 'decide', space: 'USA', item: lunch.hashtag, to: 'approve' }), /your own/); await does('Ann', { do: 'decide', space: 'USA', item: lunch.hashtag, to: 'approve' }); assert.deepStrictEqual(sum(await usa()), { Dan: { USD: -57.5 }, Cara: { USD: 10 } });

    // Dan sees nothing of it while its days run, and all of it from the first day after them; Bob nothing of the USA
    const now$ = await own('Dan'); assert.deepStrictEqual([now$.history, now$.next, now$.set.skill], [[], { start: '2026-12-16', end: '2026-12-31', seen: '2027-01-01' }, {}]); assert.deepStrictEqual((await own('Bob', { space: 'USA' })).spaces.map(x => x.handle), ['Canada']); assert.strictEqual((await team('Dan')).none, true);
    clock = Date.parse('2027-01-01T07:59:00Z'); assert.strictEqual((await own('Dan')).history.length, 0, 'it is still the 31st in Los Angeles'); clock = Date.parse('2027-01-01T08:01:00Z'); const [h1, ...more] = (await own('Dan')).history; assert.deepStrictEqual([more.length, h1.start, h1.breakdown.net, h1.tasks.map(x => x.title).sort()], [0, '2026-12-16', { USD: -57.5 }, ['Clean the lake house', 'Fix the lamp']]);

    // marked as paid it is closed: what changes later counts from the next one on, where the rent is again
    const paid = await does('Cara', { do: 'paid', space: 'USA', start: '2026-12-16', on: true }); clock += 3600000; assert.deepStrictEqual([(await words(paid.hashtag)).split('\n').slice(1), edits], [['', '@PayrollStart 2026-12-16', '@PayrollEnd 2026-12-31', '@PayrollPayDate 2027-01-06', '@Payroll', '@todo', '+@Cara', '@DueDate 2027-01-06', '@Dan', ';@USA'], []], 'its intent names whom it paid, and no amount'); await does('Cara', { do: 'item', space: 'USA', person: 'Dan', amount: '40', note: 'Late bonus' }); await does('Cara', { do: 'rate', space: 'USA', person: 'Dan', rate: '99' }); await state(U.Dan, sf, 'Pending');
    const then = await team('Cara', { start: '2026-12-16' }), next = await usa(); assert.deepStrictEqual([!!then.period.paid, sum(then).Dan, next.period.start, sum(next).Dan, next.period.before], [true, { USD: -57.5 }, '2027-01-01', { USD: -160 }, '2026-12-16']);
    await state(U.Dan, sf, 'Finished'); assert.deepStrictEqual(sum(await usa()).Dan, { USD: -160 }, 'a task finished again after it was paid is not paid twice'); await does('Ann', { do: 'decide', space: 'USA', item: rent.hashtag, to: 'stop' }); assert.deepStrictEqual([sum(await usa()).Dan, (await usa()).every.length], [{ USD: 40 }, 0]);
    // one the loop wrote as its days began names them once it is marked as paid, and only then
    const { found } = await app.loopRun(site, me('Cara'), { hashtag: 'I1' }), run = (await usa()).period.hashtag; assert.ok(found[0].includes('#' + run) && !(await words(run)).includes('@Dan')); await does('Cara', { do: 'paid', space: 'USA', on: true }); assert.deepStrictEqual([edits.length, edits[0][0], edits[0][1].split('\n').slice(-2)], [1, run, [';@USA', '@Dan']]);
    // ended, it is there for nobody
    await refused(does('Cara', { do: 'end', space: 'USA' }), /Confirm/); await does('Cara', { do: 'end', space: 'USA', confirmed: true }); assert.deepStrictEqual([(await own('Dan')).none, (await team('Cara')).none], [true, true]); passed++;
  } finally { await pool.end(); }
}
(async () => { if (process.env.MENCH_TEST_PG) await company(process.env.MENCH_TEST_PG); })().catch(e => { console.error('FAILED: a company of two countries, on a real ledger\n  ' + (e.stack || e)); process.exitCode = 1; }).finally(() => console.log('payroll: ' + passed + ' tests passed'));
