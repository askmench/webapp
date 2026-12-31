// What an AI model proposed and what became of it, as it stands on Mench (5699954.kept.js). With MENCH_TEST_PG, the name of a scratch database, on a Mench. Run: node --test apps/5699954.kept.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const kept = require('./5699954.kept'), born = require('../born'), { given } = require('../facts'), { LISTS, STANDS, PART, linksOf, keptIn } = kept, N = Number;
const at = Object.fromEntries(Object.keys(LISTS).map((k, i) => [k, 4000 + i]));

test('a proposal is said link by link, each at its answer and for its connection, and read back with how it stands', () => {
  const p = { answer: 950, conn: 50, n: 2, says: 'Deploy web', tells: 77, tool: 'deploy', about: 'web', with: { id: 'srv-1', clear: false }, changes: [{ what: 'changed', path: 'a.js\nb', lines: ['- old', '+ new'] }, { what: 'change', path: 'Kits', lines: ['+4 pm'] }] }, links = linksOf(at, p);
  assert.ok(links.every(l => l.entity_in === 50 && l.intent_in === 950 && l.num === 2 && l.type === links[0].type)); assert.deepStrictEqual(links.map(l => [l.entity_out - 4000, l.value]), [[0, 'Deploy web'], [2, 'web'], [3, 'id: srv-1'], [3, 'clear: false'], [4, PART.changed + ' a.js b\n- old\n+ new'], [4, 'Kits\n+4 pm']]);
  assert.strictEqual(links[0].intent_out, 77); assert.deepStrictEqual(linksOf(at, { ...p, tells: 0, about: '', with: null, changes: [] }).map(l => [l.entity_out - 4000, l.value, l.intent_out]), [[0, 'Deploy web', undefined], [1, 'deploy', undefined]], 'a tool no intent tells of goes by its own name');
  const row = (l, i, by = 3000) => ({ ...l, id: i, creator: by, time: new Date(1e12 + i) }), stands = (i, by, value) => row({ entity_out: at.stands, entity_in: 50, intent_in: 950, num: 2, value }, i, by), rows = links.map((l, i) => row(l, i));
  const [is] = keptIn(at, rows); assert.deepStrictEqual({ ...is, with: given(is.with) }, { answer: 950, conn: 50, n: 2, by: 3000, at: 1e12, says: 'Deploy web', tells: 77, tool: '', about: 'web', with: { id: 'srv-1', clear: false }, changes: [{ what: 'changed', path: 'a.js b', lines: ['- old', '+ new'] }, { what: 'change', path: 'Kits', lines: ['+4 pm'] }], state: 'waiting', said: '' });
  const yes = [...rows, stands(20, 1, STANDS.approved)]; assert.strictEqual(keptIn(at, yes)[0].state, 'approved'); const [done] = keptIn(at, [...yes, stands(21, 50, STANDS.say('done', 'It is live /x')), row({ ...links[0], num: 3 }, 22)]); assert.deepStrictEqual([done.state, done.said], ['done', 'It is live /x']);
  assert.deepStrictEqual(keptIn(at, [stands(20, 1, STANDS.approved)]), [], 'what stands of no proposal says nothing');
});

if (process.env.MENCH_TEST_PG) test('on a Mench: kept as the model, decided as its member, and one kept as a text before is said link by link at the time it was made', async () => {
  const { Pool } = require('pg'), pool = require('./6287.layer').track(new Pool({ connectionString: process.env.MENCH_TEST_PG })), q = async (sql, args) => (await pool.query(sql, args)).rows, mench = require('../interactions'), ID = require('../ids'), named = require('../named');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const site = ID.ENTITY, me = ID.INTENT, entity = (handle, by = me) => mench.write(q, site, by, ID.ENTITY, { value: '@' + handle + '\n\n' + handle }), intent = tag => mench.write(q, site, me, ID.INTENT, { value: '#' + tag + '\nWords' });
    if (!(await mench.entities(q, { id: ID.LISTED_INTENT }, 'id')).length) { const made = await entity('ListIntent'); ID.LISTED_INTENT = made; }
    for (const h of [...Object.values(LISTS), 'ActionApproved', 'ActionDeclined', 'ActionCarriedOut', 'ActionNotTaken', 'PartIsNew', 'PartIsDeleted', 'PartIsChanged', 'PartIsGiven']) await entity(h);
    const other = await entity('Bo'), model = await entity('ModelX'), conn = await entity('Host'), theirs = await entity('Theirs', other), [a, b, skill] = [await intent('AnswerA'), await intent('AnswerB'), await intent('DeployAService')]; born.forget(); await named.look(q);
    const K = kept({ q, pool }), p = n => ({ answer: a, conn, n, says: 'Deploy web ' + n, tells: skill, about: 'web', with: { id: 'srv-1' }, changes: [{ what: 'new', path: 'a.js', lines: ['+ x'] }] });
    for (const n of [2, 1]) await K.keep(site, model, p(n)); await K.keep(site, model, { ...p(1), answer: b, conn: theirs }); const all = await K.of([a, b]); assert.deepStrictEqual(all.map(x => [x.answer, x.n, x.conn, x.by, x.tells, x.about, x.with, x.state]), [[a, 1, conn, model, skill, 'web', ['id: srv-1'], 'waiting'], [a, 2, conn, model, skill, 'web', ['id: srv-1'], 'waiting'], [b, 1, theirs, model, skill, 'web', ['id: srv-1'], 'waiting']]);
    assert.deepStrictEqual([await K.waiting(me), await K.waiting(other), await K.waiting(model)], [[a], [b], []]);
    await K.stand(site, me, all[0], 'approved'); await K.stand(site, conn, all[0], 'done', 'It is live'); assert.deepStrictEqual((await K.of([a])).map(x => [x.n, x.state, x.said]), [[1, 'done', 'It is live'], [2, 'waiting', '']]); assert.deepStrictEqual(await K.waiting(me), [a], 'the other one waits still'); await K.stand(site, me, all[1], 'declined'); assert.deepStrictEqual(await K.waiting(me), []);
    // kept before as one text each: one that waits, and one that was carried out
    const list = N((await born.idsOf(q, ['PMSActions'])).pmsactions), old = j => mench.write(q, site, j.s === 1 ? model : me, ID.INCLUDE, { entity_in: list, entity_out: me, num: 12345, value: JSON.stringify({ v: 1, member: me, model, app: 'Mench', who: 'Mench', on: 'Ops', shows: [{ path: 'Ops', what: 'change', lines: ['+ Clean'] }], ...j }) });
    await old({ i: 1, s: 1, intent: b, act: 'write_task', says: 'Write the task', with: { text: 'Clean', space: 'Ops' }, at: Date.parse('2026-12-20T10:00:00Z') }); await old({ i: 2, s: 2, intent: b, act: 'send', says: 'Send it', at: Date.parse('2026-12-20T11:00:00Z'), did: { at: Date.parse('2026-12-20T12:00:00Z'), by: me, said: 'Sent' } });
    const asked = []; assert.strictEqual(await K.settle(async (c, act) => { asked.push([c, act]); return act === 'send' ? skill : 0; }), 2); assert.deepStrictEqual(asked, [[me, 'write_task'], [me, 'send']]); assert.strictEqual(await K.settle(async () => 0), 0, 'once');
    const now = (await K.of([b])).filter(x => x.conn === me); assert.deepStrictEqual(now.map(x => [x.n, x.by, new Date(x.at).toISOString(), x.says, x.tells, x.tool, given(x.with), x.state, x.said]), [[1, model, '2026-12-20T10:00:00.000Z', 'Write the task', 0, 'write_task', { text: 'Clean', space: 'Ops' }, 'waiting', ''], [2, model, '2026-12-20T11:00:00.000Z', 'Send it', skill, '', {}, 'done', 'Sent']]);
    const said = await mench.links(q, { with: { c: 'id' }, entity_type: ID.LISTED_INTENT, intent_in: b, num: 2, value: { like: '@%' } }, 'l.value, l.entity_creator AS by, c.time', 'l.id'); assert.deepStrictEqual(said.map(l => [STANDS.of(l.value), N(l.by), new Date(l.time).toISOString()]), [['approved', me, '2026-12-20T12:00:00.000Z'], ['done', me, '2026-12-20T12:00:00.000Z']]);
    assert.strictEqual((await mench.links(q, { entity_in: list, alone: true }, 'l.id')).length, 0); assert.deepStrictEqual(await K.waiting(me), [b]);
  } finally { await pool.end(); }
});
