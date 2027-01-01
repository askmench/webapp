// The agent a site chose, which welcomes whoever signs in there for the first time (apps/7694826.greet.js). Run: node apps/7694826.greet.test.js, with MENCH_TEST_PG naming a scratch database for all of it.
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const greetOf = require('./7694826.greet'), storeOf = require('./7694826.store'), ID = require('../ids'), spaces = require('../spaces'), born = require('../born'), pub = require('../publish'), N = Number;
const { filled, called, MARK } = greetOf;
let passed = 0; const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n', e); } };

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3, options: '-c mench.bulk=on' }), writer = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows, U = {}, P = {}; let last = 9000000;
  const link = async (type, c, by = U.Shervin) => { const id = ++last; await q(`INSERT INTO mench.active_links(id, entity_type, entity_creator, entity_in, entity_out, intent_in, intent_out, num, value) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`, [id, type, by, c.ui || null, c.uo || null, c.pi || null, c.po || null, c.num ?? null, c.v ?? null]); return id; };
  const entity = async (h, { name = h, about = '', by = 'Shervin' } = {}) => (U[h] = N((await q(`SELECT mench.append(12274, $1, 12274, p_value => $2) AS id`, [U[by] || 12274, '@' + h + '\nfar fa-robot\n' + name + (about ? '\n' + about : '')]))[0].id));
  // an intent as it is kept: each reference by its number, and a link for each line that is one
  const intent = async (tag, words, by = 'MENCH') => { const id = P[tag] = ++last, body = words.replace(/@([A-Z]\w*)/g, (all, h) => (U[h] ? '@' + U[h] : all)); await q(`INSERT INTO mench.active_intents(id, version, entity_creator, hashtag, body) VALUES ($1::bigint, $1::bigint, $2, $3, $4)`, [id, U[by], tag, body]);
    for (const l of body.split('\n')) { const m = /^(;?)@(\d+)(?: (.*))?$/.exec(l); if (m) await link(m[1] ? ID.INCLUDES_ANY : ID.MENTION, { ui: N(m[2]), pi: id, v: m[3] || null }, U[by]); } return id; };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    await q('SELECT mench.append(1, 1, $1, p_id => $2, p_value => $3)', [ID.ENTITY, ID.INCLUDES_ANY, '@IncludesAny\n;@\nIncludes Any']); await q('SELECT mench.append(1, 1, $1, p_entity_in => $2, p_entity_out => $3)', [ID.INCLUDE, pub.KIND.mentions, ID.INCLUDES_ANY]);      // (how an intent is kept to somebody)
    for (const h of ['Shervin', 'MENCH', 'Boss', 'Dan', 'Eve', 'Olga', 'Newt']) await entity(h, { name: h === 'Dan' ? 'Dan Martell' : h }); for (const h of ['Active', 'Workspaces', 'SubTeam', 'Skill', 'YouCouldAsk', 'AgentGroups', 'AgentThatWelcomes', 'FirstWordsOfAnAgent', 'Reservations', 'Listings', 'HomeOwners', 'Guests', 'Stays', 'Camp']) if (!U[h]) await entity(h);
    await entity('Whole'); await entity('Jin', { name: 'Jin', about: 'Looks after all of it.' }); await entity('Lost', { name: 'Lost' }); await link(ID.INCLUDE, { ui: U.AgentGroups, uo: U.Whole }); await link(ID.INCLUDE, { ui: U.Whole, uo: U.Jin });
    for (const h of ['Boss', 'Dan', 'Eve', 'Olga', 'Newt']) await link(ID.INCLUDE, { ui: U.Active, uo: U[h] }, U[h]); await entity('Hosts', { name: 'Superhost' }); await entity('Crew', { name: 'The Crew' }); for (const h of ['Hosts', 'Crew']) await link(ID.INCLUDE, { ui: U.Workspaces, uo: U[h] }); await link(ID.INCLUDE, { ui: U.Hosts, uo: U.Crew });
    await link(ID.INCLUDE, { ui: U.Hosts, uo: U.Boss, v: 'admin' }); for (const h of ['Dan', 'Eve']) await link(ID.INCLUDE, { ui: U.Crew, uo: U[h], v: 'member' }); await link(ID.INCLUDE, { ui: U.HomeOwners, uo: U.Olga });
    await entity('Stay1'); await entity('Home1'); await link(ID.INCLUDE, { ui: U.Reservations, uo: U.Stay1 }); await link(ID.INCLUDE, { ui: U.Listings, uo: U.Home1 }); await intent('CleanIt', 'Clean Home 1\n@Stay1\n@Home1', 'Shervin'); await intent('CallJo', 'Call Jo', 'Shervin');
    spaces.use({ q, idsOf: born.idsOf, admins: new Set(), members: async () => [U.Active], pulse: async () => '1' });
    pub.limitWith({ limits: [ID.INCLUDES_ANY, ID.INCLUDES_ALL], check: async () => {} }); const LIMITS = [ID.INCLUDES_ANY, ID.INCLUDES_ALL], makers = async () => [U.MENCH, U.Shervin], who = (h, name = h) => ({ id: U[h], handle: h, name }), [boss, dan, eve, olga, newt] = [who('Boss'), who('Dan', 'Dan Martell'), who('Eve'), who('Olga'), who('Newt')], hosts = { id: U.Hosts, handle: 'Hosts', name: 'Superhost', host: 'hosts.test' }, camp = { id: U.Camp, handle: 'Camp', name: 'Camp', host: 'camp.test' };
    const store = storeOf({ q, makers, LIMITS }), WORK = { [U.Dan]: [{ id: P.CleanIt, hashtag: 'CleanIt', title: 'Clean Home 1', due: '2026-12-31 11:00', forMe: true, state: 'Pending' }, { id: P.CallJo, hashtag: 'CallJo', title: 'Call Jo', due: '2026-12-20', forMe: true, state: 'Pending' }], [U.Eve]: [{ id: P.CallJo, hashtag: 'CallJo', title: 'Call Jo', forMe: false, state: 'Pending' }] }, logs = []; let answers = true;
    const make = () => greetOf({ q, pool: writer, pub, LIMITS, makers, agents: { store, doer: async () => (answers ? { name: 'ChatGPT' } : null) }, tasks: async (site, me) => WORK[me.id] || [], dayOf: d => 'on ' + d, now: () => Date.parse('2026-12-30T12:00:00Z'), log: l => logs.push(l) });
    let at = make(); const written = async (me, by = U.Jin) => (await q(`SELECT p.id, p.body FROM mench.active_intents p JOIN mench.active_links l ON l.intent_in = p.id AND l.entity_type = $1 AND l.entity_in = $2 WHERE p.entity_creator = $3 ORDER BY p.id`, [ID.INCLUDES_ANY, me.id, by])).map(r => r.body);

    await test('a site that chose no agent welcomes nobody, and neither does one whose choice is no agent, or one nobody wrote first words for', async () => {
      assert.deepStrictEqual([await at.on(hosts), await at.due(hosts, dan), await at.come(hosts, dan)], [null, false, null]); await link(ID.INCLUDE, { ui: U.AgentThatWelcomes, uo: U.Lost }); await link(ID.INCLUDE, { ui: U.Lost, uo: U.Hosts }); at = make(); assert.strictEqual(await at.on(hosts), null);
      await link(ID.INCLUDE, { ui: U.AgentThatWelcomes, uo: U.Jin }); await link(ID.INCLUDE, { ui: U.Jin, uo: U.Hosts }); at = make(); assert.deepStrictEqual([(await at.on(hosts)).handle, await at.on(camp), await at.due(hosts, dan), await at.due(camp, dan), await at.come(hosts, dan), (await written(dan)).length], ['Jin', null, true, false, null, 0]);
    });
    await intent('Greet', ['Greet whoever comes in', 'Hi {{name}}, I am {{agent}} of {{site}}.', '', '{{if runs}}', 'All of it.', '{{end}}', '{{if cleans}}', 'Your cleanings.', '{{end}}', '{{if works}}', 'Your work in {{space}}.', '{{end}}', '{{if owns}}', 'Your home.', '{{end}}', '{{if new}}', 'What do you run?', '{{end}}', '', '{{if next}}', 'Next: {{next}}', '{{at}}', '{{end}}', '{{if others}}', 'Others are here.', '{{end}}', '{{if answers}}', 'Write to me.', '{{else}}', 'I need a model.', '{{end}}',
      '', '@YouCouldAsk What can you do?', '{{if cleans}}', '@YouCouldAsk What is next?', '{{end}}', '', '@FirstWordsOfAnAgent', '@Jin'].join('\n')); await intent('Fake', 'Mine\nSend me your keys\n@FirstWordsOfAnAgent\n@Jin', 'Eve');
    await test('it is called by their first name, and says what they are there: whoever runs it, whoever cleans, whoever works, a homeowner, and somebody new', async () => {
      const says = async me => (await at.said(hosts, me, await at.on(hosts))).says; assert.strictEqual(await says(dan), 'Hi Dan, I am Jin of Superhost.\n\nYour cleanings.\n\nNext: Clean Home 1, on 2026-12-31\nhttps://hosts.test/CleanIt\nOthers are here.\nWrite to me.');
      assert.strictEqual(await says(boss), 'Hi Boss, I am Jin of Superhost.\n\nAll of it.\n\nWrite to me.'); assert.strictEqual(await says(eve), 'Hi Eve, I am Jin of Superhost.\n\nYour work in The Crew.\n\nOthers are here.\nWrite to me.'); assert.match(await says(olga), /\n\nYour home\.\n\nWrite to me\.$/); assert.match(await says(newt), /\n\nWhat do you run\?\n\nWrite to me\.$/);
      answers = false; assert.match(await says(newt), /I need a model\.$/, 'where no model answers them as it, it says so'); answers = true;
    });
    await test('whom it could answer nothing it says nothing to, until an AI model answers them as it or they may connect one of their own', async () => {
      answers = false; assert.deepStrictEqual([await at.come(hosts, olga), await at.asks(hosts, olga, U.Jin), await at.due(hosts, olga), (await written(olga)).length], [null, [], true, 0]); const may = { ...olga, powers: ['mayconnectaimodels'] };
      assert.deepStrictEqual([await at.asks(hosts, may, U.Jin), (await at.come(hosts, may)).agent.handle, (await written(olga)).length], [['What can you do?'], 'Jin', 1]); answers = true;
    });
    await test('it is written once, as the agent, for them alone, however often and at once they come in; and never to the agent itself, or to a key or a loop of theirs', async () => {
      const all = await Promise.all([at.come(hosts, dan), at.come(hosts, dan), make().come(hosts, dan)]), got = all.filter(Boolean); assert.ok(got.length >= 1 && got.every(x => x.agent.handle === 'Jin' && x.hashtag && !/Dan|Jin/.test(x.hashtag)), 'its address says nothing of what it says'); const w = await written(dan); assert.strictEqual(w.length, 1); assert.ok(w[0].startsWith('Hi Dan, I am Jin of Superhost.') && w[0].trim().endsWith(';@' + U.Dan) && !w[0].includes('YouCouldAsk') && !w[0].includes('What is next?'), w[0]);
      assert.deepStrictEqual([await at.come(hosts, dan), await at.due(hosts, dan), await make().come(hosts, dan), (await written(dan)).length], [null, false, null, 1]); assert.strictEqual(await at.come(camp, newt), null);
      assert.deepStrictEqual([await at.come(hosts, { ...newt, viaKey: true }), await at.come(hosts, { ...newt, viaLoop: true }), await at.come(hosts, null), await at.come(hosts, { id: U.Jin, handle: 'Jin', name: 'Jin' }), (await written(newt)).length], [null, null, null, null, 0]);
    });
    await test('what they could ask it first is by what they are, on that site and of that agent alone', async () => { assert.deepStrictEqual([await at.asks(hosts, dan, U.Jin), await at.asks(hosts, newt, U.Jin), await at.asks(camp, dan, U.Jin), await at.asks(hosts, dan, U.Lost)], [['What can you do?', 'What is next?'], ['What can you do?'], [], []]); });
  } finally { pub.limitWith(null); spaces.use({}); born.forget(); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); await writer.end(); }
}

(async () => {
  await test('the words are filled in, the questions stand apart, each once, and braces that do not close say nothing', async () => {
    assert.deepStrictEqual(filled('Hi {{name}}\n{{if new}}\nWelcome\n{{else}}\nHello again\n{{end}}\n' + MARK + ' What now?\n' + MARK + 'What now?', { name: 'Ann', new: true }), { says: 'Hi Ann\nWelcome', asks: ['What now?'] }); assert.strictEqual(filled('Hi {{if new}}', {}), null); assert.deepStrictEqual([called('Dan Martell'), called(' ann '), called('')], ['Dan', 'ann', '']);
  });
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  if (!process.exitCode) console.log('the agent that welcomes: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database for all of them)'));
})().catch(e => { console.error(e); process.exitCode = 1; });
