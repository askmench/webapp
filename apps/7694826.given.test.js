// An agent that was given an AI model answers whoever asks it with that (apps/7694826.js, apps/3467924.js), on a scratch PostgreSQL database named in MENCH_TEST_PG. Run: node apps/7694826.given.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const ID = require('../ids'), spaces = require('../spaces'), born = require('../born'), sitekey = require('../sitekey'), { SAID } = require('./3895805.tally'), N = Number, IN = ID.INCLUDE;
require('../skills').stub();                                   // what a model is told is on Mench; here each skill is the bare list of what it holds
let passed = 0;

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows, U = {};
  const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n', e); } };
  class Say extends Error {} class Refuse extends Error {}
  const add = async (by, type, c = {}) => N((await q(`SELECT mench.append(12274, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_num => $6, p_value => $7, p_id => $8) AS id`, [by, type, c.ui || null, c.uo || null, c.pi || null, c.num ?? null, c.v ?? null, c.id || null]))[0].id);
  const entity = async (h, { name = h, by = 'Shervin', id } = {}) => (U[h] = await add(U[by] || ID.ENTITY, ID.ENTITY, { v: '@' + h + '\n\n' + name, id })), under = async (p, c, { by = 'Shervin', num, v } = {}) => add(U[by], IN, { ui: U[p], uo: U[c], num, v });
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    for (const h of ['Shervin', 'Bo', 'Cy', 'Di', 'MENCH']) await entity(h); await entity('Mention', { id: ID.MENTION }); await add(ID.ENTITY, IN, { ui: ID.MENTIONS, uo: ID.MENTION }); for (const [h, id] of [['AIApps', ID.AI_APPS], ['ChatGPT', ID.CHATGPT], ['Grok', ID.GROK]]) await entity(h, { id }); await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`); for (const h of ['ChatGPTVersions', 'GrokVersions', 'GPT61Terra', 'Grok5', 'PMSConnections', 'AIAPIKey', 'AgentGroups', 'CustomAgents', 'AgentModel', 'AgentNotebooks', 'AgentConnections', 'AIAgentBudget', 'AIBudgetMonthly', 'Whole', 'Active', 'Skill']) await entity(h);
    await entity('Genie', { by: 'MENCH' }); await entity('Cook', { by: 'Cy' }); await under('CustomAgents', 'Cook', { by: 'Cy' }); await under('AgentGroups', 'Whole', { num: 1 }); await under('Whole', 'Genie', { num: 1 }); await under('Whole', 'Cook', { num: 2 });
    for (const [app, v, model] of [['ChatGPT', 'GPT61Terra', 'gpt-6.1-terra'], ['Grok', 'Grok5', 'grok-5']]) { await under('AIApps', app); await under(app, app + 'Versions'); await under(app + 'Versions', v, { v: model }); }
    for (const h of ['Shervin', 'Bo', 'Cy', 'Di']) await under('Active', h);
    const ring = { connections: crypto.randomBytes(32) }, connect = async (by, app) => { const h = app + 'Of' + by; await entity(h, { by }); await under('PMSConnections', h, { by }); await under(app, h, { by }); await under('AIAPIKey', h, { by, v: sitekey.lock(ring, U[h], 'key-of-' + by) }); return h; };
    await connect('Shervin', 'ChatGPT'); await connect('Cy', 'Grok'); spaces.use({ q, idsOf: born.idsOf, admins: new Set(), members: async () => [U.Active], pulse: async () => '1' });
    const memory = require('../memory'), again = () => { if (memory.forget) memory.forget(); born.forget(); }, away = new Set();
    const ai = require('./3467924')({ pool, q, keys: async () => ring, pub: { Say, Refuse, types: async () => ({ kinds: [] }) }, LIMITS: [], OPEN: 'true', byWhom: async () => [U.MENCH, U.Shervin], apart: async me => ({ met: new Set(away.has(me.id) ? [U.Shervin] : []) }) });
    const who = (h, more = {}) => ({ id: U[h], handle: h, name: h, ...more }), sh = who('Shervin', { admin: true }), [bo, cy, di] = ['Bo', 'Cy', 'Di'].map(h => who(h, { powers: ['mayaskgenie'] })), site = { id: U.MENCH };
    const agent = async (me, h) => (await ai.agents.usable(me)).find(a => a.handle === h), doer = async (me, h = 'Genie') => { const d = await ai.agentDoer(me, await agent(me, h), false); return d && [d.how, d.handle, d.by, d.h && d.h.key]; }, does = (me, body) => ai.agents.act(site, me, { agent: 'Genie', ...body }), refused = f => assert.rejects(f, e => !(e instanceof TypeError) && !!e.message);

    await test('until it is given one, an agent answers with an AI model of whoever asks, and nobody else\'s', async () => { assert.deepStrictEqual([await doer(sh), await doer(cy), await doer(bo)], [['default', 'ChatGPT', undefined, undefined], ['default', 'Grok', undefined, undefined], null]); });
    await test('only whoever answers for it gives it one, by the connection that is theirs', async () => {
      await refused(() => does(bo, { do: 'gives', model: 'ChatGPT', on: true })); await refused(() => does(cy, { do: 'gives', model: 'Grok', on: true })); await under('GrokOfCy', 'Genie', { by: 'Cy' }); again(); assert.strictEqual(await doer(bo), null, 'a link of anybody else\'s gives nothing');
      await refused(() => ai.agents.act(site, cy, { agent: 'Cook', do: 'gives', model: 'Grok', on: true }));      // (what @MayPayForAgents says: nobody but an administrator, until Mench says otherwise)
      assert.strictEqual((await does(sh, { do: 'gives', model: 'ChatGPT', on: true })).interactions, 1); assert.strictEqual((await does(sh, { do: 'gives', model: 'ChatGPT', on: true })).interactions, 0, 'said twice, nothing is written'); await refused(() => does(sh, { do: 'gives', model: 'Grok', on: true })); again();
    });
    await test('then it answers everybody with that, before an AI model of their own, and they are told who pays', async () => {
      const its = ['given', 'ChatGPT', 'Shervin', 'key-of-Shervin']; assert.deepStrictEqual([await doer(bo), await doer(cy)], [its, its]); assert.deepStrictEqual(await doer(sh), ['default', 'ChatGPT', undefined, undefined], 'whoever gave it asks with their own');
      for (const by of [{ viaKey: true }, { viaLoop: true }]) assert.strictEqual(await doer({ ...bo, ...by }), null, 'a key and a loop have none of it');
      assert.deepStrictEqual((await ai.agents.answering()).map(a => a.handle), ['Genie']); const page = await ai.agents.one(bo, U.Genie); assert.deepStrictEqual([page.lent, page.gives], [{ name: 'ChatGPT', by: 'Shervin', own: true, aday: 30 }, undefined]);
    });
    await test('whoever was not given that asks it at the cost of nobody else, a space they are in included, and is told so; with an AI model of their own it answers them', async () => {
      const plain = p => ({ ...p, powers: [] }); assert.deepStrictEqual([await doer(plain(bo)), await doer(plain(cy))], [null, ['default', 'Grok', undefined, undefined]]); assert.match(await ai.agents.whyNot(plain(bo), U.Genie), /^Only members who were given that may ask @Genie\./); assert.strictEqual(await ai.agents.whyNot(bo, U.Genie), '');
      for (const h of ['Workspaces', 'Crew']) await entity(h); await under('Workspaces', 'Crew'); await under('Crew', 'Bo'); await under('ChatGPTOfShervin', 'Crew'); spaces.use({ q, idsOf: born.idsOf, admins: new Set(), members: async () => [U.Active], pulse: async () => '2' }); again();
      assert.deepStrictEqual([await doer(plain(bo)), (await doer(bo))[0]], [null, 'given'], 'an AI model that is shared with a space of theirs answers what names that space, and not as this agent'); await q('DELETE FROM mench.active_links WHERE entity_in = $1 AND entity_out = $2', [U.ChatGPTOfShervin, U.Crew]); again();
    });
    await test('an AI model somebody chose for it themselves goes first', async () => { await does(cy, { do: 'model', to: 'Grok' }); assert.deepStrictEqual((await doer(cy)).slice(0, 2), ['chosen', 'Grok']); await does(cy, { do: 'model', to: '' }); assert.strictEqual((await doer(cy))[0], 'given'); });
    await test('nobody is answered with the key of somebody they blocked, or who blocked them', async () => { assert.strictEqual((await doer(di))[0], 'given'); away.add(di.id); assert.strictEqual(await doer(di), null); away.clear(); });
    await test('one person has so many answers a day, and is told so; whoever has an AI model of their own goes on with it', async () => {
      const answers = async (h, k) => { for (let i = 0; i < k; i++) { const id = await add(U.GPT61Terra, 12273, { v: '#Said' + h + i + '\nAn answer' }); for (const [u, v] of [['Genie', SAID.billed], [h, SAID.shared], ['Shervin', SAID.paid]]) await add(U.GPT61Terra, ID.MENTION, { ui: U[u], pi: id, v }); } };
      await answers('Bo', 29); await answers('Cy', 30); again(); assert.strictEqual((await doer(bo))[0], 'given'); assert.strictEqual(await ai.agents.whyNot(bo, U.Genie), ''); await add(U.GPT61Terra, 12273, { v: '#OneMore\nAn answer' }).then(async id => { for (const [u, v] of [['Genie', SAID.billed], ['Bo', SAID.shared]]) await add(U.GPT61Terra, ID.MENTION, { ui: U[u], pi: id, v }); });
      assert.strictEqual(await doer(bo), null); assert.match(await ai.agents.whyNot(bo, U.Genie), /^Genie gives each person 30 answers a day/); assert.deepStrictEqual((await doer(cy)).slice(0, 2), ['default', 'Grok']); assert.strictEqual((await doer(di))[0], 'given', 'and everybody else is answered');
      const { gives } = await ai.agents.one(sh, U.Genie); assert.deepStrictEqual([gives.answers, gives.people, gives.cap, gives.models], [60, 2, 50, [{ handle: 'ChatGPT', name: 'ChatGPT', cover: '', on: true }]], 'whoever pays sees what it did');
    });
    await test('the most it may cost is said by whoever pays', async () => {
      const cap = async () => ai.agents.givesMost(await agent(sh, 'Genie'), sh.id); await refused(() => does(sh, { do: 'givesmost', value: 'a lot' })); await refused(() => does(bo, { do: 'givesmost', value: '900' })); await does(sh, { do: 'givesmost', value: '$20' }); assert.strictEqual(await cap(), 20);
      await add(U.Cy, IN, { ui: U.AIBudgetMonthly, uo: U.Genie, v: '900' }); assert.strictEqual(await cap(), 20, 'and by nobody else'); await does(sh, { do: 'givesmost', value: '' }); assert.strictEqual(await cap(), 50, 'emptied, there is one all the same');
    });
    await test('where a member made an agent and pays, it is told nothing of what whoever asks connected', async () => {
      const pays = ai.agents.makerPays, cook = await agent(bo, 'Cook'), genie = await agent(bo, 'Genie'); assert.ok(cook.since && !genie.since); assert.deepStrictEqual([pays(cook, cy.id, bo), pays(cook, sh.id, bo), pays(cook, cy.id, cy), pays(genie, U.MENCH, bo), pays(null, cy.id, bo)], [true, false, false, false, false]);
    });
    await test('taken back, it answers as it did before', async () => { assert.strictEqual((await does(sh, { do: 'gives', model: 'ChatGPT', on: false })).interactions, 1); again(); assert.deepStrictEqual([await doer(di), (await doer(cy))[0]], [null, 'default']); });
  } finally { await pool.end(); }
}
(async () => {
  if (!process.env.MENCH_TEST_PG) return console.log('an agent that was given an AI model: set MENCH_TEST_PG to a scratch database to test it');
  await whole(process.env.MENCH_TEST_PG); console.log('an agent that was given an AI model: ' + passed + ' tests passed');
})().catch(e => { console.error(e); process.exit(1); });
