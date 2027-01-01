// What is kept of the phone numbers that are answered on Mench (3541686.lines.js). With MENCH_TEST_PG, the name of a scratch database, it is kept on a Mench. Run: node --test apps/3541686.lines.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const Lines = require('./3541686.lines'), { SAYS, read, said } = Lines, born = require('../born'), ID = require('../ids'), mench = require('../interactions'), N = Number;
const ONE = '+16045550100', TWO = '+16045550101', PHONE = '+16045550142', WAS = { url: 'https://old.example.com/sms?key=SECRET', method: 'GET', app: '' };
const back = l => read(said(l).filter(x => !x.off));

test('what is switched on for a number is said thing by thing, and reads the same put together again', () => {
  for (const l of [{}, { sms: 1, smsWas: WAS }, { voice: 1, voiceTo: PHONE, voiceWas: { url: 'https://old.example.com/voice', method: 'POST', app: 'AP12' } }, { sms: 1, smsWas: { url: '', method: 'POST', app: 'AP9' }, ai: 1, agent: 900, space: 77 }, { wa: 1, waWas: 'old.example.org' }]) assert.deepStrictEqual(back(l), l, JSON.stringify(l));
  assert.deepStrictEqual(said({ sms: 1, smsWas: WAS, ai: 1, agent: 900 }).filter(x => !x.off).map(({ off, ...x }) => x), [{ key: 'sms', num: undefined, value: undefined }, { key: 'ai', num: undefined, value: '@900' }, { key: 'smsWas', num: 1, value: 'GET https://old.example.com/sms?key=SECRET' }]);
  assert.deepStrictEqual([back({ ai: 0, agent: 900 }), back({ voice: 1 }), back({ sms: 1, smsWas: { url: '', method: '', app: '' } })], [{}, {}, { sms: 1 }], 'an assistant that is off is not said, nor calls that are passed on to nobody, nor that nothing answered before');
});
if (process.env.MENCH_TEST_PG) test('on a Mench: each thing is a link to the number, only what changed is written, and what stood as one text is taken apart once', async () => {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const site = ID.ENTITY, at = {}, make = async list => { const ids = await mench.writeAll(q, site, site, list.map(handle => ({ type: ID.ENTITY, value: mench.entityOf({ handle, name: handle }) }))); list.forEach((h, i) => { at[h] = N(ids[i]); }); }; await make([...Object.values(SAYS), 'PhoneNumbers', 'Conn', 'Other', 'Ann', 'One', 'Two', 'Theirs', 'Agent', 'Space']);
    const brings = (conn, entity, number, num) => mench.write(q, site, at[conn], ID.INCLUDE, { entity_in: at.PhoneNumbers, entity_out: at[entity], num, value: number + '\nprint' }); await brings('Conn', 'One', ONE, 1); await brings('Other', 'Theirs', TWO, 2);
    // what the connection itself keeps, in memory, and a number it brings in as it is switched
    const kept = new Map(), took = [], pms = { engine: { ids: async () => ({ kind: new Map([['PhoneNumbers', at.PhoneNumbers]]) }) }, keptOf: async id => (kept.has(id) ? { text: kept.get(id) } : null), keep: async (own, by, id, list, text, num) => { took.push([list, num]); kept.set(id, text); }, holding: async () => [...kept.keys()], reach: async id => ({ own: { id: site }, conn: { id, creator: at.Ann } }), take: async (id, kind, [rec]) => { await brings('Conn', 'Two', rec.id, 3); } };
    const logs = [], lines = Lines({ q, pms, write: require('../together').bind(null, pool), log: l => logs.push(l) }), links = async who => (await mench.links(q, { with: { u: 'entity_in' }, entity_out: at[who], entity_creator: at.Ann, alone: true }, 'l.id, u.handle, l.num, l.value', 'l.id')).map(l => l.handle + (l.num === null ? '' : ' ' + l.num) + (l.value ? ' = ' + l.value : '')).sort();
    assert.strictEqual(await lines.of(at.Conn), null); const st = { t: 'word', v: 'again', n: { [ONE]: { sms: 1, smsWas: WAS, voice: 1, voiceTo: PHONE, ai: 1, agent: at.Agent, space: at.Space } } }; await lines.keep({ id: site }, at.Ann, at.Conn, st);
    assert.deepStrictEqual(await links('One'), [SAYS.space + ' = @' + at.Space, SAYS.ai + ' = @' + at.Agent, SAYS.voice + ' = ' + PHONE, SAYS.sms, SAYS.smsWas + ' 1 = GET ' + WAS.url].sort()); assert.deepStrictEqual([kept.get(at.Conn), took], ['{"t":"word","v":"again"}', [['pmslines', 'hook:word']]]); assert.deepStrictEqual(await lines.of(at.Conn), st); assert.deepStrictEqual(await lines.of(at.Other), null);
    // the same once more writes nothing; the calls go elsewhere, and only that is written; switched back, what was kept of it goes
    assert.strictEqual(await lines.keep({ id: site }, at.Ann, at.Conn, st), 0); st.n[ONE].voiceTo = '+16045550199'; assert.strictEqual(await lines.keep({ id: site }, at.Ann, at.Conn, st), 1); assert.strictEqual(took.length, 1, 'the words of its address are not written again'); st.n[ONE] = { voice: 1, voiceTo: '+16045550199', space: at.Space }; assert.strictEqual(await lines.keep({ id: site }, at.Ann, at.Conn, st), 3); assert.deepStrictEqual(await lines.of(at.Conn), st);
    // a number its connection has not brought in yet is brought in as it is switched; one nobody knows is said
    st.n[TWO] = { wa: 1, waWas: 'old.example.org' }; await assert.rejects(lines.keep({ id: site }, at.Ann, at.Conn, st), /1 numbers of connection \d+ are not on Mench yet/); await lines.keep({ id: site }, at.Ann, at.Conn, st, { id: TWO }); assert.deepStrictEqual(await links('Two'), [SAYS.waWas + ' = old.example.org', SAYS.wa].sort()); assert.deepStrictEqual(await links('Theirs'), [], 'the number of another connection is left alone');
    // one that stands as a text still
    kept.set(at.Conn, JSON.stringify({ t: 'word', v: 'again', n: { [ONE]: { sms: 1, ai: 0, agent: at.Agent } } })); assert.deepStrictEqual((await lines.of(at.Conn)).n, { [ONE]: { sms: 1, ai: 0, agent: at.Agent } }); assert.strictEqual(await lines.settled(), 1); assert.deepStrictEqual(await links('One'), [SAYS.sms]); assert.deepStrictEqual([kept.get(at.Conn), await lines.settled(), logs.length], ['{"t":"word","v":"again"}', 0, 1]);
  } finally { born.forget(); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
});
