// What an AI model may propose to change on Mench itself (apps/5699954.doing.js). Run: node apps/5699954.doing.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG, who and what it names is looked up on a real one. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const doing = require('./5699954.doing'), cron = require('./3904406.cron'), { PmsError } = require('./43017'), ID = require('../ids'), spaces = require('../spaces'), born = require('../born'), N = Number;
let passed = 0; const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n  ' + String(e.stack || e.message).slice(0, 1500)); } };
const refused = (run, says) => assert.rejects(run, e => e instanceof PmsError && e.kind === 'asked' && (!says || says.test(e.message)));

(async () => {
  await test('a loop is an intent of the member\'s own: its name, what it does, when it runs, who does it, and nobody else reads it', async () => {
    assert.strictEqual(doing.loopText({ name: 'Gaps of @tomorrow', does: 'Say which nobody has.', when: '0 1 * * *', loops: 'Loops', agent: 'Turnover', me: 'Ann' }), 'Gaps of @\u2060tomorrow\n\nSay which nobody has.\n\n@Loops 0 1 * * *\n@Turnover\n;@Ann'); assert.ok(cron.parse('0 1 * * *'));
  });
  await test('what an agent learns for a member is a skill of its own: how to work, what it works with and what for, and the skills it has', async () => {
    assert.strictEqual(doing.agentText({ title: 'Ask Dan first', says: 'For Kits Beach.', kind: 'Skills', agent: 'Turnover', uses: [{ handle: 'Tasks', says: 'who has it' }, { handle: 'Guesty', says: '' }], skills: ['FindGaps'], me: 'Ann' }), 'Ask Dan first\n\nFor Kits Beach.\n\n@Tasks who has it\n@Guesty\n#FindGaps\n\n@Skills\n@Turnover\n;@Ann');
    assert.strictEqual(doing.agentText({ title: 'Ask Dan first', says: 'For Kits Beach.', kind: 'Skills', agent: 'Turnover', uses: [], skills: [], me: 'Ann' }), 'Ask Dan first\n\nFor Kits Beach.\n\n@Skills\n@Turnover\n;@Ann');
  });
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  if (!process.exitCode) console.log('what a model may propose on Mench: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to name somebody on a Mench)'));
})().catch(e => { console.error(e); process.exitCode = 1; });

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 2, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, U = {}; let last = 9000000; class Say extends Error {} class Refuse extends Error {}
  const link = async (type, c, by = U.Ann) => q(`INSERT INTO mench.active_links(id, entity_type, entity_creator, entity_in, entity_out, value) VALUES ($1, $2, $3, $4, $5, $6)`, [++last, type, by, c.ui, c.uo, c.v ?? null]);
  const entity = async (h, name = h, by = 'Ann') => (U[h] = N((await q(`SELECT mench.append(12274, $1, 12274, p_value => $2) AS id`, [U[by] || 12274, '@' + h + '\n\n' + name]))[0].id));
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); require('../memory').forget && require('../memory').forget();
    for (const [h, name, by] of [['Ann', 'Ann Lee'], ['Dan', 'Dan Martell'], ['Dana', 'Dana Roy'], ['Eve', 'Eve Stranger'], ['Workspaces'], ['SubTeam'], ['Active'], ['Hosts', 'Superhost'], ['Elsewhere', 'Elsewhere', 'Eve'], ['DueDate', 'Due Date'], ['Loops'], ['Skill', 'Skills'], ['Tasks'], ['Turnover', 'Turnover Manager']]) await entity(h, name, by);
    for (const h of ['Ann', 'Dan', 'Dana', 'Eve']) await link(ID.INCLUDE, { ui: U.Active, uo: U[h] }, U[h]); for (const [h, by] of [['Hosts', 'Ann'], ['Elsewhere', 'Eve']]) await link(ID.INCLUDE, { ui: U.Workspaces, uo: U[h] }, U[by]);
    for (const [h, v] of [['Ann', 'admin'], ['Dan', 'member'], ['Dana', 'member']]) await link(ID.INCLUDE, { ui: U.Hosts, uo: U[h], v }); await link(ID.INCLUDE, { ui: U.Elsewhere, uo: U.Eve, v: 'admin' }, U.Eve);
    await q(`INSERT INTO mench.active_intents(id, version, entity_creator, hashtag, body) VALUES (8000001, 8000001, $1, 'FindGaps', 'Find gaps')`, [U.Ann]);
    spaces.use({ q, idsOf: born.idsOf, admins: new Set(), members: async () => [U.Active], pulse: async () => '1' });
    const me = { id: U.Ann, handle: 'Ann', name: 'Ann Lee' }, site = { id: 2738 }, agent = { id: U.Turnover, handle: 'Turnover', name: 'Turnover Manager', store: true }, calls = [], door = name => async (s, who, body) => { calls.push([name, who.id, body]); if (body.task === 'Shut') throw new Refuse('Only whoever runs it may'); if (name === 'state' && body.state === 'Cancelled') return { ok: false, error: 'It has steps' }; return name === 'lead' ? { lead: 'LeadOne', made: body.values.name !== 'Known' } : name === 'report' ? { hashtag: 'Drips', to: { name: 'Superhost' } } : { hashtag: 'Made' }; };
    const acts = doing({ q, Say, Refuse, doors: Object.fromEntries(['task', 'state', 'assign', 'edit', 'comment', 'message', 'lead', 'report', 'publish'].map(k => [k, door(k)])), names: async (...b) => Object.fromEntries(b.map(h => [h.toLowerCase(), h === 'Skill' ? 'Skills' : h])),
      tasks: { list: async () => ({ tasks: [{ hashtag: 'FixTap', title: 'Fix the tap', state: 'Pending', due: '2026-12-26 11:00', people: [{ name: 'Dan Martell', handle: 'Dan' }] }, { hashtag: 'Shut', title: 'Shut it', state: 'Pending', people: [] }, { hashtag: 'Old', title: 'Old one', done: true, state: 'Finished', people: [] }] }) },
      homes: { of: async who => (who.id !== U.Ann ? null : { rows: [{ h: 'Home1206', t: '1206', parent: '188 Keefer', all: [{ h: 'Home1206', t: '1206' }, { h: 'Home1206M', t: 'Keefer Monthly' }] }, { h: 'Home1207', t: '1207', parent: '188 Keefer', all: [{ h: 'Home1207', t: '1207' }] }] }) } });
    const act = k => acts.find(a => a.key === k), plan = (k, g) => act(k).plan({}, g, { me, site, agent }), run = (k, w) => act(k).run({}, w, { me, site });

    await test('each changes something and waits for a yes, but for asking another agent; what is an agent\'s own no other answer is offered', async () => {
      assert.deepStrictEqual(acts.map(a => [a.key, !!a.changes, !!a.agents, a.kind]), [['write_task', true, false, 'tasks'], ['change_task', true, false, 'tasks'], ['write_message', true, false, 'messages'], ['add_lead', true, false, 'Leads'], ['report', true, false, 'fix'], ['start_loop', true, true, 'loops'], ['change_agent', true, true, 'customagents'], ['ask_agent', false, true, 'customagents']]);
      for (const a of acts) assert.ok(a.changes ? a.plan && a.run : a.run && !a.plan, a.key);
    });
    await test('a task for somebody of a project, by a day: shown line by line, and written by the member\'s own press', async () => {
      const p = await plan('write_task', { title: 'Clean #1206', details: 'Two beds\n@Dan knows', due: '2026-12-31', for: 'dan martell', space: 'superhost' }); assert.strictEqual(calls.length, 0, 'planned, nothing is done');
      assert.deepStrictEqual(p.shows[0], { path: 'Superhost', what: 'change', lines: ['+Clean #\u20601206', '+Two beds', '+@\u2060Dan knows', '+Given to Dan Martell', '+Due 2026-12-31'] }); assert.strictEqual(p.with.text, 'Clean #\u20601206\nTwo beds\n@\u2060Dan knows\n\n@Hosts\n+@Dan\n@DueDate 2026-12-31', 'what a model wrote references nobody');
      assert.deepStrictEqual(await run('write_task', p.with), { said: '', address: '/Made' }); assert.deepStrictEqual(calls.pop().slice(0, 2), ['task', U.Ann]);
      const own = await plan('write_task', { title: 'Call the owner' }); assert.ok(own.with.private && own.with.mine && !own.with.space, 'one with no project is the member\'s alone');
      for (const [g, says] of [[{ title: 'ab' }], [{ title: 'Clean', due: 'Friday' }], [{ title: 'Clean', for: 'Eve' }, /Eve/], [{ title: 'Clean', for: 'Da' }], [{ title: 'Clean', space: 'Elsewhere' }, /Elsewhere/]]) await refused(() => plan('write_task', g), says);
      await refused(() => plan('write_task', { title: 'Clean', for: 'Martell Roy' }));
    });
    await test('what changes of a task is said as it was and as it would be', async () => {
      const p = await plan('change_task', { task: '#FixTap', state: 'done', due: '2026-12-31', for: ['Dana'], comment: 'Bring a ladder' }); assert.deepStrictEqual(p.shows[0].lines, ['-Pending', '+Finished', '-Due 2026-12-26', '+Due 2026-12-31', '-Dan Martell', '+Dana Roy', '+Bring a ladder']);
      await run('change_task', p.with); assert.deepStrictEqual(calls.splice(0).map(c => c[0]), ['assign', 'edit', 'comment', 'state']); assert.strictEqual((await plan('change_task', { task: 'fix the tap', state: 'working' })).with.task, 'FixTap', 'by its title too');
      for (const g of [{ task: 'Nothing', state: 'done' }, { task: 'FixTap' }, { task: 'FixTap', state: 'maybe' }, { task: 'Old one', state: 'done' }]) await refused(() => plan('change_task', g));
      await refused(() => run('change_task', { task: 'FixTap', state: 'Cancelled' }), /It has steps/); await refused(() => run('change_task', { task: 'Shut', comment: 'x' }), /Only whoever runs it may/); calls.length = 0;
    });
    await test('a message goes to somebody of a project, or to the group of one, and never to a stranger', async () => {
      const p = await plan('write_message', { to: ['Dan Martell', 'Dana'], words: 'See you\nat nine' }); assert.deepStrictEqual([p.with.to, p.on, p.shows[0].lines], [['Dan', 'Dana'], 'Dan Martell, Dana Roy', ['+See you', '+at nine']]); assert.deepStrictEqual((await plan('write_message', { to: 'Superhost', words: 'Hello' })).with.to, ['Hosts']);
      for (const g of [{ to: 'Eve', words: 'Hi' }, { to: 'Ann', words: 'Hi' }, { to: 'Dan', words: '  ' }]) await refused(() => plan('write_message', g)); await run('write_message', p.with); assert.strictEqual(calls.pop()[0], 'message');
    });
    await test('a lead is somebody they would like to win, and one that is there already is said to be', async () => {
      const p = await plan('add_lead', { would_be: 'Homeowner', name: 'Jo Park', place: '12 Elm Street', next_step: '2027-01-05', space: 'Hosts' }); assert.deepStrictEqual([p.with.kind, p.with.space, p.with.values], ['HomeOwners', 'Hosts', { name: 'Jo Park', place: '12 Elm Street', next: '2027-01-05' }]);
      assert.deepStrictEqual(await run('add_lead', p.with), { said: '', address: '/LeadOne' }); assert.ok(/already/.test((await run('add_lead', { ...p.with, values: { name: 'Known' } })).said)); calls.length = 0; for (const g of [{ would_be: 'friend', name: 'Jo' }, { would_be: 'guest', details: 'nice' }]) await refused(() => plan('add_lead', g));
    });
    await test('what is broken in a home of theirs, or runs out there, is a report for whoever takes care of it, with the home found by any name it has', async () => {
      const p = await plan('report', { what: 'broken', home: '1206', words: 'The tap drips\nSince noon, @Eve' }); assert.deepStrictEqual([p.on, p.with.what, p.with.home, p.with.later, p.says], ['1206', 'fix', 'Home1206', false, 'Report what is broken in 1206']); assert.ok(/^The tap drips\nSince noon, @\u2060?Eve$/.test(p.with.words) && !/@Eve/.test(p.with.words), 'it names nobody'); assert.strictEqual(p.shows[0].lines[0], '+The tap drips');
      const o = await plan('report', { what: 'supplies', home: 'keefer monthly', words: 'Towels', when: 'next_checkout' }); assert.deepStrictEqual([o.with.what, o.with.home, o.with.later, o.says, o.shows[0].lines], ['supplyorders', 'Home1206', true, 'Order supplies for 1206', ['+Towels', '+By the next checkout']]);
      calls.length = 0; assert.deepStrictEqual(await run('report', p.with), { said: 'It went to Superhost', address: '/Drips' }); assert.deepStrictEqual(calls.pop(), ['report', U.Ann, p.with]);
      await refused(() => plan('report', { what: 'broken', home: '188 Keefer', words: 'The tap drips' }), /fits 2/); for (const g of [{ what: 'lost', home: '1206', words: 'The tap drips' }, { what: 'broken', home: '9', words: 'The tap drips' }, { what: 'broken', home: '1206', words: ' ' }]) await refused(() => plan('report', g));
    });
    await test('an agent proposes a loop of its own, and what it should know from now on, for this member alone', async () => {
      const l = await plan('start_loop', { name: 'Gaps', when: '0 1 * * *', does: 'Say which nobody has.' }); assert.ok(/^@Loops 0 1 \* \* \*$/m.test(l.with.text) && /^@Turnover$/m.test(l.with.text) && /^;@Ann$/m.test(l.with.text)); for (const g of [{ name: 'Gaps', when: 'daily', does: 'Say it' }, { name: 'G', when: '0 1 * * *', does: 'Say it' }]) await refused(() => plan('start_loop', g));
      const c = await plan('change_agent', { title: 'Ask Dan first', says: 'For Kits Beach.', uses: ['@tasks who has it'], skills: ['#FindGaps'] }); assert.ok(/^@Tasks who has it$/m.test(c.with.text) && /^#FindGaps$/m.test(c.with.text) && /^@Skills$/m.test(c.with.text) && /^@Turnover$/m.test(c.with.text) && /^;@Ann$/m.test(c.with.text), c.with.text);
      await refused(() => plan('change_agent', { title: 'Ask Dan first', says: 'For Kits Beach.', uses: ['@Nobody'] }), /@Nobody/); await refused(() => plan('change_agent', { title: 'Ask Dan first', says: 'For Kits Beach.', skills: ['#Nothing'] }), /#Nothing/);
    });
    await test('another agent is asked at once, with whose name and what about', async () => { const asked = [], client = { consult: async (...a) => { asked.push(a); return { says: 'Dan can' }; } }; assert.deepStrictEqual(await act('ask_agent').run(client, { agent: '@Linen', question: 'How many towels?' }), { says: 'Dan can' }); assert.deepStrictEqual(asked, [['Linen', 'How many towels?']]); await refused(() => act('ask_agent').run(client, { agent: 'Linen' })); });
  } finally { spaces.use({}); born.forget(); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
