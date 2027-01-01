// What an AI model proposed and what became of it, as it stands on Mench (5699954.kept.js). With MENCH_TEST_PG, the name of a scratch database, on a Mench. Run: node --test apps/5699954.kept.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const kept = require('./5699954.kept'), born = require('../born'), { given } = require('../facts'), { LISTS, STANDS, PART, linksOf, keptIn, lastDay, endsAt } = kept, N = Number;
const at = Object.fromEntries(Object.keys(LISTS).map((k, i) => [k, 4000 + i]));

test('a proposal is said link by link, each at its answer and for its connection, and read back with how it stands', () => {
  const p = { answer: 950, conn: 50, n: 2, says: 'Deploy web', tells: 77, tool: 'deploy', about: 'web', with: { id: 'srv-1', clear: false }, changes: [{ what: 'changed', path: 'a.js\nb', lines: ['- old', '+ new'] }, { what: 'change', path: 'Kits', lines: ['+4 pm'] }] }, links = linksOf(at, p);
  assert.ok(links.every(l => l.entity_in === 50 && l.intent_in === 950 && l.num === 2 && l.type === links[0].type)); assert.deepStrictEqual(links.map(l => [l.entity_out - 4000, l.value]), [[0, 'Deploy web'], [2, 'web'], [3, 'id: srv-1'], [3, 'clear: false'], [4, PART.changed + ' a.js b\n- old\n+ new'], [4, 'Kits\n+4 pm']]);
  assert.strictEqual(links[0].intent_out, 77); assert.deepStrictEqual(linksOf(at, { ...p, tells: 0, about: '', with: null, changes: [] }).map(l => [l.entity_out - 4000, l.value, l.intent_out]), [[0, 'Deploy web', undefined], [1, 'deploy', undefined]], 'a tool no intent tells of goes by its own name');
  const row = (l, i, by = 3000) => ({ ...l, id: i, creator: by, time: new Date(1e12 + i) }), stands = (i, by, value) => row({ entity_out: at.stands, entity_in: 50, intent_in: 950, num: 2, value }, i, by), rows = links.map((l, i) => row(l, i));
  const [is] = keptIn(at, rows); assert.deepStrictEqual({ ...is, with: given(is.with) }, { answer: 950, conn: 50, n: 2, by: 3000, at: 1e12, says: 'Deploy web', tells: 77, tool: '', about: 'web', with: { id: 'srv-1', clear: false }, changes: [{ what: 'changed', path: 'a.js b', lines: ['- old', '+ new'] }, { what: 'change', path: 'Kits', lines: ['+4 pm'] }], until: '', state: 'waiting', said: '', rule: 0 });
  const yes = [...rows, stands(20, 1, STANDS.approved)]; assert.strictEqual(keptIn(at, yes)[0].state, 'approved'); const [done] = keptIn(at, [...yes, stands(21, 50, STANDS.say('done', 'It is live /x')), row({ ...links[0], num: 3 }, 22)]); assert.deepStrictEqual([done.state, done.said], ['done', 'It is live /x']);
  assert.deepStrictEqual(keptIn(at, [stands(20, 1, STANDS.approved)]), [], 'what stands of no proposal says nothing');
  const [until] = linksOf(at, { ...p, until: '2027-01-05' }).filter(l => l.entity_out === at.until); assert.deepStrictEqual([until.value, linksOf(at, { ...p, until: '' }).some(l => l.entity_out === at.until)], ['2027-01-05', false]); assert.strictEqual(keptIn(at, [...rows, row({ ...until }, 9)])[0].until, '2027-01-05');
  const no = { ...stands(23, 1, STANDS.say('declined', 'Never on a Sunday')), intent_out: 88 }; assert.deepStrictEqual(keptIn(at, [...rows, stands(20, 1, STANDS.declined), no]).map(x => [x.state, x.said, x.rule]), [['declined', 'Never on a Sunday', 88]], 'why, and the rule that was made of it');
});

test('the last day it is of use on: what the model says, else what the change says of itself, else the last day it would be done with', () => {
  const on = (x, days = 3) => lastDay(x, '2027-01-01', days);
  assert.deepStrictEqual([on({}), on({ until: '2027-01-03', with: { to: '2027-01-22' } }), on({ with: { nights: [{ from: '2027-01-20', to: '2027-01-22' }], price: 200 } }), on({ with: { at: '2027-01-05T10:00' } }), on({ until: 'tonight' })], ['', '2027-01-03', '2027-01-22', '2027-01-05', '']);
  assert.deepStrictEqual([on({ with: { text: 'Clean it\n@DueDate 2027-01-09', id: '2027-01-091', about: 'from 2027-01-09 on' } }), on({ with: { booked: '2026-12-20' } }), on({ until: '2026-12-31' }), on({ until: '2027-01-01' })], ['', '', '', '2027-01-01'], 'a day among other words says nothing, and so does one that was over as it was proposed');
  assert.deepStrictEqual([on({ its: '2027-01-02', stays: true }), on({ its: '2027-01-04', stays: true }), on({ its: '2027-01-02' })], ['', '2027-01-04', '2027-01-02'], 'what is to be done stays to be done after its day');
  const start = day => Date.parse(day + 'T08:00:00Z'); assert.deepStrictEqual([endsAt({ at: start('2027-01-01'), until: '' }, 3, start), endsAt({ at: 0, until: '2027-01-31' }, 3, start)], [start('2027-01-04'), start('2027-02-01')], 'so many days after it was made, or as its last day is over');
});

if (process.env.MENCH_TEST_PG) test('on a Mench: kept as the model, and decided as its member', async () => {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (sql, args) => (await pool.query(sql, args)).rows, mench = require('../interactions'), ID = require('../ids'), named = require('../named');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const site = ID.ENTITY, me = ID.INTENT, entity = (handle, by = me) => mench.write(q, site, by, ID.ENTITY, { value: '@' + handle + '\n\n' + handle }), intent = tag => mench.write(q, site, me, ID.INTENT, { value: '#' + tag + '\nWords' });
    if (!(await mench.entities(q, { id: ID.LISTED_INTENT }, 'id')).length) { const made = await entity('ListIntent'); ID.LISTED_INTENT = made; }
    for (const h of [...Object.values(LISTS), 'ActionApproved', 'ActionDeclined', 'ActionCarriedOut', 'ActionNotTaken', 'PartIsNew', 'PartIsDeleted', 'PartIsChanged', 'PartIsGiven']) await entity(h);
    const other = await entity('Bo'), model = await entity('ModelX'), conn = await entity('Host'), theirs = await entity('Theirs', other), [a, b, skill] = [await intent('AnswerA'), await intent('AnswerB'), await intent('DeployAService')]; born.forget(); await named.look(q);
    const K = kept({ q, pool }), p = n => ({ answer: a, conn, n, says: 'Deploy web ' + n, tells: skill, about: 'web', with: { id: 'srv-1' }, changes: [{ what: 'new', path: 'a.js', lines: ['+ x'] }] });
    for (const n of [2, 1]) await K.keep(site, model, p(n)); await K.keep(site, model, { ...p(1), answer: b, conn: theirs }); const all = await K.of([a, b]); assert.deepStrictEqual(all.map(x => [x.answer, x.n, x.conn, x.by, x.tells, x.about, x.with, x.state]), [[a, 1, conn, model, skill, 'web', ['id: srv-1'], 'waiting'], [a, 2, conn, model, skill, 'web', ['id: srv-1'], 'waiting'], [b, 1, theirs, model, skill, 'web', ['id: srv-1'], 'waiting']]);
    assert.deepStrictEqual([await K.waiting(me), await K.waiting(other), await K.waiting(model)], [[a], [b], []]);
    // what is over by now is not among them: of what has no last day, by when it was made; else by that day
    const later = { since: Date.now() + 60000, today: '2027-01-05' }, c = await intent('AnswerC'), d = await intent('AnswerD'); assert.deepStrictEqual([await K.waiting(me, later), await K.waiting(me, { ...later, since: Date.now() - 60000 })], [[], [a]]); await K.keep(site, model, { ...p(1), answer: c, until: '2027-01-05' }); await K.keep(site, model, { ...p(1), answer: d, until: '2027-01-04' });
    assert.deepStrictEqual([await K.waiting(me, later), (await K.of([c]))[0].until], [[c], '2027-01-05']); for (const x of await K.of([c, d])) await K.stand(site, me, x, 'declined', 'Not now', { rule: skill }); assert.deepStrictEqual((await K.of([c, d])).map(x => [x.state, x.said, x.rule]), [['declined', 'Not now', skill], ['declined', 'Not now', skill]]);
    await K.stand(site, me, all[0], 'approved'); await K.stand(site, conn, all[0], 'done', 'It is live'); assert.deepStrictEqual((await K.of([a])).map(x => [x.n, x.state, x.said]), [[1, 'done', 'It is live'], [2, 'waiting', '']]); assert.deepStrictEqual(await K.waiting(me), [a], 'the other one waits still'); await K.stand(site, me, all[1], 'declined'); assert.deepStrictEqual(await K.waiting(me), []);
  } finally { await pool.end(); }
});
