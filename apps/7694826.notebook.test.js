// What an agent wrote down stays with it when a question it came from is taken back (apps/7694826.js, apps/3467924.js), on a scratch PostgreSQL database named in MENCH_TEST_PG. Run: node apps/7694826.notebook.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const ID = require('../ids'), spaces = require('../spaces'), born = require('../born'), mench = require('../interactions'), N = Number, LISTED = ID.LISTED_INTENT;
require('../skills').stub();                                   // what a model is told is on Mench; here each skill is the bare list of what it holds
let passed = 0;

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows, U = {};
  const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n', e); } };
  const write = async (by, type, c = {}) => N(await mench.write(q, U.MENCH || ID.ENTITY, by, type, c));
  const entity = async (h, { by = 'Shervin', id } = {}) => (U[h] = N((await q(`SELECT mench.append($1, $2, $3, p_value => $4, p_id => $5) AS id`, [ID.ENTITY, U[by] || ID.ENTITY, ID.ENTITY, '@' + h + '\n\n' + h, id || null]))[0].id)), under = (p, c, more = {}) => write(U.Shervin, ID.INCLUDE, { entity_in: U[p], entity_out: U[c], ...more });
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    for (const h of ['Shervin', 'Bo', 'MENCH']) await entity(h); for (const [h, id] of [['AIApps', ID.AI_APPS], ['ChatGPT', ID.CHATGPT], ['Mention', ID.MENTION], ['ListIntent', LISTED], ['LeadsTo', ID.NEXT]]) if (!(await mench.entities(q, { id }, '1')).length) await entity(h, { id }); await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    for (const h of ['ChatGPTVersions', 'GPT61Terra', 'AgentGroups', 'CustomAgents', 'AgentModel', 'AgentNotebooks', 'AgentConnections', 'AIAgentBudget', 'AIBudgetMonthly', 'Whole', 'Active']) await entity(h); await entity('Genie', { by: 'MENCH' });
    for (const [kind, type] of [[ID.MENTIONS, ID.MENTION], [ID.VIEWS, LISTED], [ID.IDEAS, ID.NEXT]]) if (!(await mench.links(q, { entity_in: kind, entity_out: type, entity_type: ID.INCLUDE, alone: true }, 'id')).length) await write(ID.ENTITY, ID.INCLUDE, { entity_in: kind, entity_out: type });
    await under('AgentGroups', 'Whole', { num: 1 }); await under('Whole', 'Genie', { num: 1 }); await under('AIApps', 'ChatGPT'); await under('ChatGPT', 'ChatGPTVersions'); await under('ChatGPTVersions', 'GPT61Terra', { value: 'gpt-6.1-terra' }); for (const h of ['Shervin', 'Bo']) await under('Active', h);
    spaces.use({ q, idsOf: born.idsOf, admins: new Set(), members: async () => [U.Active], pulse: async () => '1' });
    // who reads an intent, here as a table: those an intent names, or nobody in particular where it is open to everyone
    const reads = new Map(), intent = async (by, tag, who) => { const id = N((await q(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [U.MENCH, U[by], ID.INTENT, '#' + tag + '\n' + tag]))[0].id); reads.set(id, who); return id; };
    const readers = { everyone: async ({ id, also = [] }) => (reads.get(id) ? { who: [...new Set([...reads.get(id), ...also])] } : { open: true }), tells: async (them, ids) => new Set((await mench.intents(q, { id: ids }, 'id')).map(r => N(r.id)).filter(id => !reads.get(id) || (them.who || []).length && them.who.every(w => reads.get(id).includes(w)))) };
    class Say extends Error {} const ai = require('./3467924')({ pool, q, pub: { Say, Refuse: Say, types: async () => ({ kinds: [] }), named: t => t, lookup: async () => ({}) }, LIMITS: [], OPEN: 'true', readers, byWhom: async () => [U.MENCH, U.Shervin] });
    const sh = { id: U.Shervin, handle: 'Shervin', name: 'Shervin', admin: true }, me = [U.Shervin], both = [U.Shervin, U.Bo], genie = (await ai.agents.usable(sh)).find(a => a.handle === 'Genie');
    const first = await intent('Shervin', 'First', me), second = await intent('Shervin', 'Second', both), book = await intent('GPT61Terra', 'Book\nNotebook of Genie\nThe key of 302 is with Bo.\n@AgentNotebooks ' + first + ' ' + second, me);
    await write(U.GPT61Terra, ID.MENTION, { entity_in: U.AgentNotebooks, intent_in: book, value: first + ' ' + second }); await write(U.Shervin, ID.INCLUDE, { entity_in: U.AgentNotebooks, entity_out: U.Genie }); await write(U.Shervin, LISTED, { entity_in: U.Genie, entity_out: U.AgentNotebooks, intent_out: book });
    const alone = await intent('Shervin', 'AskedAlone', me), shared = await intent('Shervin', 'AskedByTwo', both), open = await intent('Shervin', 'AskedOpenly', null), told = async (id, pays = U.Shervin) => { const n = await ai.notebookFor({ id }, sh, genie, pays); return n && [n.text, [...n.from].sort((a, b) => a - b)]; };
    const gone = async id => { const [p] = await mench.intents(q, { id }, 'version'); await write(U.Shervin, ID.REMOVAL, { replaces: N(p.version) }); }, words = 'The key of 302 is with Bo.';

    await test('a notebook is told where everybody who reads the answer may read each question something in it came from', async () => { assert.deepStrictEqual([await told(alone), await told(shared), await told(open)], [[words, [first, second]], null, null]); });
    await test('a question that is taken back leaves the notebook to its agent, told where the member alone reads the answer', async () => { await gone(first); assert.deepStrictEqual([await told(alone), await told(shared), await told(open)], [[words, [second]], null, null], 'who could read it is known no more: nobody else is told what is left of it'); });
    await test('...and pays for it: whoever else pays reads the answer too', async () => { assert.strictEqual(await told(alone, U.Bo), null); });
    await test('and where every one of them is gone as well', async () => { await gone(second); assert.deepStrictEqual([await told(alone), await told(shared), await told(open)], [[words, []], null, null]); });
  } finally { await pool.end(); }
}
(async () => {
  if (!process.env.MENCH_TEST_PG) return console.log('the notebook of an agent: set MENCH_TEST_PG to a scratch database to test it');
  await whole(process.env.MENCH_TEST_PG); console.log('the notebook of an agent: ' + passed + ' tests passed');
})().catch(e => { console.error(e); process.exit(1); });
