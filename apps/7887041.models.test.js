// At Work on what AI models do for a member (workOf, apps/3467924.js), on a scratch PostgreSQL database named in MENCH_TEST_PG. Run: node apps/7887041.models.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const ID = require('../ids'), born = require('../born'), mench = require('../interactions'), failures = require('./5706136'), { SAID } = require('./3895805.tally'), N = Number, IN = ID.INCLUDE;
require('../skills').stub();
let passed = 0;

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3 }), asked = [], q = async (sql, args) => { asked.push(sql); return (await pool.query(sql, args)).rows; }, U = {};
  const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n', e); } };
  class Say extends Error {} class Refuse extends Error {}
  const add = async (by, type, c = {}) => N((await q(`SELECT mench.append(12274, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_num => $7, p_value => $8, p_id => $9) AS id`, [by, type, c.ui || null, c.uo || null, c.pi || null, c.po || null, c.num ?? null, c.v ?? null, c.id || null]))[0].id);
  const entity = async (h, { by = 'Ann', id } = {}) => (U[h] = await add(U[by] || ID.ENTITY, ID.ENTITY, { v: '@' + h + '\n\n' + h, id })), under = async (p, c, v) => add(U.Ann, IN, { ui: U[p], uo: U[c], v });
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    for (const h of ['Ann', 'Bo']) await entity(h); for (const [h, id, kind] of [['Mention', ID.MENTION, ID.MENTIONS], ['Reply', ID.REPLY, ID.IDEAS], ['Listed', ID.LISTED_INTENT, ID.VIEWS]]) if (!(await mench.entities(q, { id }, 'id')).length) { await entity(h, { id }); await add(ID.ENTITY, IN, { ui: kind, uo: id }); }
    for (const [h, id] of [['AIApps', ID.AI_APPS], ['ChatGPT', ID.CHATGPT], ['Grok', ID.GROK]]) await entity(h, { id }); await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    for (const h of ['ChatGPTVersions', 'GrokVersions', 'Terra', 'Grok5', 'FailedAnswer', 'HalfAnswer', 'BatchRun', 'AIJob', 'ModelAsked', 'ModelsThatWait', 'AIUsage', 'Currencies', 'usdollars', 'AICostUSD']) await entity(h);
    for (const [app, v, model] of [['ChatGPT', 'Terra', 'gpt-terra'], ['Grok', 'Grok5', 'grok-5']]) { await under('AIApps', app); await under(app, app + 'Versions'); await under(app + 'Versions', v, model); }
    const ai = require('./3467924')({ pool, q, pub: { Say, Refuse, lookup: async () => new Map(), named: t => t, types: async () => ({ kinds: [], byId: new Map([[ID.MENTION, { sign: '@' }]]) }) }, LIMITS: [], OPEN: 'true' });
    const ann = { id: U.Ann, handle: 'Ann' }, bo = { id: U.Bo, handle: 'Bo' }, intent = (by, tag, words = 'Words') => add(U[by], ID.INTENT, { v: '#' + tag + '\n' + words });
    // an answer of a model to an intent, written for whoever asked
    const answers = async (tag, to, by = 'Terra', whom = 'Ann', how = 'asked') => { const id = await intent(by, tag, 'An answer'); await add(U[by], ID.REPLY, { pi: id, po: to }); await add(U[by], ID.MENTION, { ui: U[whom], pi: id, v: SAID[how] }); return id; };
    const fails = (who, to, app, model, why = 'busy', says = {}) => failures.note(q, 12274, who, { list: U.FailedAnswer, who, intent: to, app: U[app], value: failures.whySays(why), says: { ...(model ? { model } : {}), ...says } }), of = async (me, o) => { const w = await ai.workOf(me, o); return Object.fromEntries(Object.entries(w).map(([k, l]) => [k, l.map(x => [x.kind, x.intent, x.answer, x.name].filter(v => v !== undefined))])); };
    const older = (id, days) => q(`ALTER TABLE mench.interactions DISABLE TRIGGER ALL; UPDATE mench.interactions SET time = now() - interval '${days} days' WHERE id <= ${N(id)}; ALTER TABLE mench.interactions ENABLE TRIGGER ALL`);

    const old = await intent('Ann', 'Old'), long = await answers('LongAgo', old); await older(long + 2, 3);
    const one = await intent('Ann', 'One'), first = await answers('First', one), second = await answers('Second', one, 'Grok5', 'Ann', 'shared'), his = await answers('His', one, 'Terra', 'Bo');

    await test('the answers that came lately, the newest first, each once, and those of nobody else', async () => {
      await add(U.Grok5, ID.MENTION, { ui: U.Ann, pi: second, v: SAID.paid }); const loose = await intent('Terra', 'Loose'); await add(U.Terra, ID.MENTION, { ui: U.Ann, pi: loose, v: SAID.asked });
      assert.deepStrictEqual(await of(ann), { now: [], waits: [], failed: [], done: [['answer', one, second, 'Grok5'], ['answer', one, first, 'Terra']]}, 'one that answers nothing is no answer'); assert.deepStrictEqual((await of(bo)).done, [['answer', one, his, 'Terra']]);
      assert.deepStrictEqual((await of(ann, { done: 30 * 86400000 })).done.length, 3); asked.length = 0; assert.deepStrictEqual((await of(ann, { done: 0 })).done, []); assert.ok(!asked.some(s => /intent_in >= /.test(s)), 'and nothing is asked where they are not shown');
    });
    await test('what did not come, until the same model answered after it', async () => {
      const two = await intent('Ann', 'Two'), three = await intent('Ann', 'Three'); await fails(U.Ann, two, 'ChatGPT', 'gpt-terra'); await fails(U.Ann, two, 'Grok', 'grok-5'); await fails(U.Bo, three, 'Grok', 'grok-5');
      assert.deepStrictEqual((await of(ann)).failed.sort(), [['answer', two, 'Grok5'], ['answer', two, 'Terra']]); await answers('Later', two); assert.deepStrictEqual((await of(ann)).failed, [['answer', two, 'Grok5']]); assert.deepStrictEqual((await of(bo)).failed, [['answer', three, 'Grok5']]);
      assert.deepStrictEqual((await of(ann, { failed: 0 })).failed, []);
    });
    await test('a question that asks so many models that its writer says yes first, and an answer that broke off, wait for them', async () => {
      const four = await intent('Ann', 'Four'), five = await intent('Ann', 'Five'), half = await answers('Half', five); await add(U.Terra, ID.MENTION, { ui: U.HalfAnswer, pi: half }); await fails(U.Ann, four, 'ChatGPT', '', 'waits', { asks: 7 });
      const w = await ai.workOf(ann); assert.deepStrictEqual(w.waits.map(x => [x.kind, x.intent, x.answer, x.models]).sort(), [['half', five, half, undefined], ['price', four, undefined, 7]]); assert.ok(!w.done.some(x => x.answer === half), 'one that broke off is not done'); assert.ok(!w.failed.some(x => x.intent === four)); assert.deepStrictEqual((await ai.workOf(bo)).waits, []);
      assert.deepStrictEqual((await ai.workOf(ann, { failed: 7 * 86400000, done: 0 })).waits.length, 2, 'as Messages asks for them');
    });
    await test('what is at a maker\'s batch service is under way', async () => {
      const six = await intent('Ann', 'Six'); await failures.note(q, 12274, U.Ann, { list: U.BatchRun, who: U.Ann, intent: six, app: U.Grok, value: 'batch_123', says: { model: 'grok-5' } }); assert.deepStrictEqual((await of(ann)).now.map(x => x.slice(0, 2)), [['batch', six]]); assert.deepStrictEqual((await of(bo)).now, []);
    });
  } finally { await pool.end(); }
}
(async () => {
  if (!process.env.MENCH_TEST_PG) return console.log('At Work on what AI models do: set MENCH_TEST_PG to a scratch database to test it');
  await whole(process.env.MENCH_TEST_PG); console.log('At Work on what AI models do: ' + passed + ' tests passed');
})().catch(e => { console.error(e); process.exit(1); });
