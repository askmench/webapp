// The AI that is in what Genie costs (apps/5733853.included.js, apps/3467924.js), on a scratch PostgreSQL database named in MENCH_TEST_PG. Run: node apps/5733853.included.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), http = require('http'), path = require('path'), crypto = require('crypto');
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
    for (const h of ['Shervin', 'Bo', 'Cy', 'Di', 'Ed', 'MENCH']) await entity(h); await entity('Mention', { id: ID.MENTION }); await add(ID.ENTITY, IN, { ui: ID.MENTIONS, uo: ID.MENTION });
    for (const [h, id] of [['AIApps', ID.AI_APPS], ['ChatGPT', ID.CHATGPT], ['Grok', ID.GROK]]) await entity(h, { id }); await entity('Currencies', { id: ID.CURRENCIES }); await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    for (const h of ['ChatGPTVersions', 'GrokVersions', 'GPT61Terra', 'Grok5', 'PMSConnections', 'AIAPIKey', 'AgentGroups', 'CustomAgents', 'AgentModel', 'AgentNotebooks', 'AgentConnections', 'AIAgentBudget', 'AIBudgetMonthly', 'Whole', 'Active', 'Skill', 'AIFeatures', 'Auto', 'DefaultAI', 'GenieGuestReplies', 'HashtagSuggestion', 'GenieActivated', 'PMSCompanyOf', 'Workspaces', 'Rivers', 'Hills', 'GuestyOfBo', 'GuestyOfEd', 'Cabin', 'Chalet', 'AIInGeniesPrice', 'AIUsage', 'AICostUSD', 'usdollars']) await entity(h);
    await entity('Genie', { by: 'MENCH' }); await entity('Cook', { by: 'Bo' }); await under('CustomAgents', 'Cook', { by: 'Bo' }); await under('AgentGroups', 'Whole', { num: 1 }); await under('Whole', 'Genie', { num: 1 });
    for (const [app, v, model] of [['ChatGPT', 'GPT61Terra', 'gpt-6.1-terra'], ['Grok', 'Grok5', 'grok-5']]) { await under('AIApps', app); await under(app, app + 'Versions'); await under(app + 'Versions', v, { v: model }); } await under('AIApps', 'Auto'); await under('AIUsage', 'AICostUSD'); await under('usdollars', 'AICostUSD'); await under('Currencies', 'usdollars');
    for (const h of ['Shervin', 'Bo', 'Cy', 'Di', 'Ed']) await under('Active', h);
    // two companies with a home each: Genie is on for the one of Rivers alone. Bo and Cy are of Rivers, Ed of Hills, and Di of neither
    for (const [space, conn, home, people] of [['Rivers', 'GuestyOfBo', 'Cabin', ['Bo', 'Cy']], ['Hills', 'GuestyOfEd', 'Chalet', ['Ed']]]) { await under('Workspaces', space); await add(U[people[0]], IN, { ui: U.PMSCompanyOf, uo: U[conn], num: U[space] }); await under(conn, home); for (const p of people) await under(space, p); } await under('GenieActivated', 'Cabin', { by: 'Bo' });
    const ring = { connections: crypto.randomBytes(32) }, connect = async (by, app) => { const h = app + 'Of' + by; await entity(h, { by }); await under('PMSConnections', h, { by }); await under(app, h, { by }); await under('AIAPIKey', h, { by, v: sitekey.lock(ring, U[h], 'key-of-' + by) }); return h; };
    await connect('Shervin', 'ChatGPT'); await connect('Cy', 'Grok'); let beat = 1; const now = () => spaces.use({ q, idsOf: born.idsOf, admins: new Set(), members: async () => [U.Active], pulse: async () => String(beat++) }); now();
    const memory = require('../memory'), again = () => { if (memory.forget) memory.forget(); born.forget(); now(); };
    const ai = require('./3467924')({ pool, q, keys: async () => ring, pub: { Say, Refuse, types: async () => ({ kinds: [], byId: new Map([[ID.MENTION, { sign: '@' }]]) }) }, LIMITS: [], OPEN: 'true', byWhom: async () => [U.MENCH, U.Shervin], apart: async () => ({ met: new Set() }) });
    const who = (h, more = {}) => ({ id: U[h], handle: h, name: h, ...more }), sh = who('Shervin', { admin: true }), [bo, cy, di, ed] = ['Bo', 'Cy', 'Di', 'Ed'].map(h => who(h)), site = { id: U.MENCH }, it = ai.included;
    const doer = async (me, h = 'Genie') => { const a = (await ai.agents.usable(me)).find(x => x.handle === h), d = a && await ai.agentDoer(me, a, false); return d && [d.how, d.handle, !!d.included, d.h && d.h.key, d.h && d.h.shared && d.h.shared.space.handle]; }, refused = f => assert.rejects(f, e => !(e instanceof TypeError) && !!e.message);
    const gives = (me, on, model = 'ChatGPT') => it.act(site, me, { do: 'give', model, on }), most = (me, value, company) => it.act(site, me, { do: 'most', value, company }), ITS = ['given', 'ChatGPT', true, 'key-of-Shervin', 'Rivers'], OWN = ['default', 'Grok', false, undefined, undefined];
    // an answer that company was given: as the site writes one
    const answer = async (by, cost, k) => { const id = await add(U.GPT61Terra, 12273, { v: '#Answer' + k + '\nAn answer' }); for (const [u, v] of [['Rivers', SAID.billed], [by, SAID.shared], ['Shervin', SAID.paid]]) await add(U.GPT61Terra, ID.MENTION, { ui: U[u], pi: id, v }); if (cost) await add(U.GPT61Terra, ID.MENTION, { ui: U.AICostUSD, pi: id, v: String(cost) }); };

    await test('until somebody gives one, nobody is answered with the AI model of anybody else', async () => { assert.deepStrictEqual([await it.soon(di), await it.given(di)], [false, false]); assert.deepStrictEqual([await doer(bo), await doer(cy), await it.page(sh).then(p => p.models)], [null, OWN, [{ handle: 'ChatGPT', name: 'ChatGPT', cover: '', on: false }]]); });
    await test('only whoever speaks for Mench gives one, by the connection that is theirs', async () => {
      await refused(() => gives(bo, true)); await refused(() => gives(sh, true, 'Grok')); await refused(() => gives({ ...sh, viaKey: true }, true)); assert.strictEqual(await it.page(bo), undefined);
      await under('GrokOfCy', 'AIInGeniesPrice', { by: 'Cy' }); again(); assert.strictEqual(await doer(bo), null, 'a link of anybody else\'s gives nothing'); assert.strictEqual((await gives(sh, true)).ok, true); again(); assert.strictEqual((await it.page(sh)).models[0].on, true);
    });
    await test('then it answers whoever has none of their own, in a company Genie works for, and that company is billed', async () => {
      assert.deepStrictEqual([await doer(bo), await doer(ed), await doer(di), await doer(sh)], [ITS, null, null, ['default', 'ChatGPT', false, undefined, undefined]], 'Genie is on for no home of Hills, and Di is in no company'); const both = async me => [await it.soon(me), await it.given(me)]; assert.deepStrictEqual([await both(di), await both(ed), await both(bo), await both(cy), await both(sh), await both({ ...di, viaKey: true }), await both(null)], [[true, true], [true, true], [false, true], [false, true], [false, false], [false, false], [false, false]], 'it answers whoever begins from the day Genie is on for a home of theirs'); assert.deepStrictEqual(await doer(cy), OWN, 'an AI model of their own goes first');
    });
    await test('a loop of theirs has it too, a program of theirs and an agent they made do not', async () => { assert.deepStrictEqual([await doer({ ...bo, viaLoop: true }), await doer({ ...cy, viaLoop: true }), await doer({ ...bo, viaKey: true }), await doer(bo, 'Cook')], [ITS, OWN, null, null]); });
    await test('the page of the agent says that it is in what Genie costs, and names nobody who pays', async () => { const p = await ai.agents.one(bo, U.Genie); assert.deepStrictEqual([p.lent.name, p.lent.included, p.lent.own, p.lent.aday], ['ChatGPT', true, true, undefined]); });
    await test('a feature is done with it where Mench says so, once its member turned it on', async () => {
      const by = (me, own) => ai.featureBy(me, 'GenieGuestReplies', own); assert.deepStrictEqual([await by(bo, true), await by(bo)], [null, null], 'nothing of it stands under it yet'); await under('AIInGeniesPrice', 'GenieGuestReplies', { num: 1 }); again();
      assert.deepStrictEqual([await by(bo, true), await by(bo), await by(ed, true), await ai.featureBy(bo, 'HashtagSuggestion', true)], [{ name: 'ChatGPT', handle: 'ChatGPT', on: false, included: true, stops: undefined }, null, null, null], 'a question of their own is answered, and nothing by itself');
      await refused(() => ai.setFeature(site, ed, { feature: 'GenieGuestReplies', to: '' })); await refused(() => ai.setFeature(site, bo, { feature: 'HashtagSuggestion', to: '' })); assert.strictEqual((await ai.setFeature(site, bo, { feature: 'GenieGuestReplies', to: '' })).ok, true); again();
      assert.deepStrictEqual([(await by(bo)).on, (await by(bo)).included], [true, true]); await ai.setFeature(site, bo, { feature: 'GenieGuestReplies', to: 'off' }); again(); assert.deepStrictEqual([await by(bo), await by(bo, true)], [null, null]); await ai.setFeature(site, bo, { feature: 'GenieGuestReplies', to: '' }); again();
    });
    await test('the most one company may cost is said by whoever gives it, for all of them or for one', async () => {
      const cap = async () => { const p = await it.page(sh); return [p.most, p.companies.map(c => [c.handle, c.most, c.own])]; }; assert.deepStrictEqual(await cap(), [50, [['Rivers', 50, undefined]]]); await refused(() => most(sh, 'a lot')); await refused(() => most(bo, '900')); await refused(() => most(sh, '20', 'Hills'));
      await most(sh, '$30'); await most(sh, '20', 'Rivers'); assert.deepStrictEqual(await cap(), [30, [['Rivers', 20, 20]]]); await add(U.Bo, IN, { ui: U.AIInGeniesPrice, uo: U.Rivers, v: '900' }); assert.deepStrictEqual((await cap())[1], [['Rivers', 20, 20]], 'and by nobody else');
      await most(sh, '', 'Rivers'); assert.deepStrictEqual(await cap(), [30, [['Rivers', 30, undefined]]]); await most(sh, ''); assert.strictEqual((await cap())[0], 50, 'emptied, there is one all the same');
    });
    await test('what the company was answered counts, and once that reaches the most it waits and is told why', async () => {
      await most(sh, '5'); await answer('Bo', 3, 1); again(); assert.deepStrictEqual([(await it.page(sh)).companies[0].spent, (await doer(bo))[0]], [3, 'given']); await answer('Bo', 2, 2); again(); assert.strictEqual(await doer(bo), null); assert.match(await ai.agents.whyNot(bo, U.Genie), /^Rivers has used up the AI/);
      const by = await ai.featureBy(bo, 'GenieGuestReplies'); assert.match(by.stops, /^Rivers has used up the AI/); assert.deepStrictEqual(await doer(cy), OWN, 'an AI model of their own goes on'); await most(sh, '6'); again(); assert.strictEqual((await doer(bo))[0], 'given');
    });
    await test('a guest who writes is answered with it, and the answer says which company it is billed to, and names whoever pays with a reference that opens nothing', async () => {
      const asked = [], server = http.createServer((req, res) => { let b = ''; req.on('data', x => b += x); req.on('end', () => { asked.push([req.headers.authorization, req.url]); res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(/models$/.test(req.url) ? { data: [{ id: 'gpt-6.1-terra' }] } : { choices: [{ message: { content: 'Yes, until 4 pm.' }, finish_reason: 'stop' }], usage: { prompt_tokens: 10, completion_tokens: 5 } })); }); });
      await new Promise(go => server.listen(0, '127.0.0.1', go)); process.env.AI_BASE_CHATGPT = 'http://127.0.0.1:' + server.address().port + '/v1';
      try {
        const say = space => ai.converse(site, bo, { feature: 'GenieGuestReplies', space: U[space], system: 'You answer guests', text: 'May we check out late?' }), r = await say('Rivers'); assert.deepStrictEqual([r.text, r.lines.join('\n').split('\n').slice(0, 3)], ['Yes, until 4 pm.', ['@Bo ' + SAID.shared, '@Shervin ' + SAID.paid, '@Rivers ' + SAID.billed]]); assert.strictEqual(asked[asked.length - 1][0], 'Bearer key-of-Shervin');
        assert.ok((await say('Hills')).gone, 'not for a company Genie does not work for'); await most(sh, '5'); again(); const no = await say('Rivers'); assert.deepStrictEqual([no.rest, /^Rivers has used up the AI/.test(no.error)], [true, true]); await most(sh, '6'); again();
      } finally { delete process.env.AI_BASE_CHATGPT; server.close(); }
    });
    await test('taken back, each answers as before', async () => { await gives(sh, false); again(); assert.deepStrictEqual([await doer(bo), await ai.featureBy(bo, 'GenieGuestReplies', true), await doer(cy)], [null, null, OWN]); });
  } finally { await pool.end(); }
}
(async () => {
  if (!process.env.MENCH_TEST_PG) return console.log('the AI that is in what Genie costs: set MENCH_TEST_PG to a scratch database to test it');
  await whole(process.env.MENCH_TEST_PG); console.log('the AI that is in what Genie costs: ' + passed + ' tests passed');
})().catch(e => { console.error(e); process.exit(1); });
