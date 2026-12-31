// Custom Agents with Agent Notebooks (apps/7694826.js): the rules that need no database. With a scratch PostgreSQL database named in
// MENCH_TEST_PG: what an agent may use and spend, who may ask it, and the notebook of a loop, on a real database.
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert');
const A = require('./7694826');
require('../skills').stub();                                   // what a model is told is on Mench; here each skill is the bare list of what it holds
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

test('what the model is told when it answers as an agent', () => {
  const agent = { handle: 'ContractReviewer', name: 'Contract Reviewer', maker: 'Shervin', about: 'Reads contracts.' }, plain = A.roleText(agent, { on: false });
  for (const says of ['agent = ContractReviewer', 'name = Contract Reviewer', 'maker = Shervin', 'about = Reads contracts.']) assert.ok(plain.includes(says), says);
  assert.ok(!/keeps = /.test(plain) && !/keeps = /.test(A.roleText(agent, null)), 'an agent that keeps no notebook is asked for none: no tokens for it');
  const first = A.roleText(agent, { on: true, text: '' }), later = A.roleText(agent, { on: true, text: 'Pending: clause 4.' });
  assert.ok(/keeps = true/.test(first) && !/notebook = /.test(first) && /notebook = Pending: clause 4\./.test(later));
  assert.ok(!/about = /.test(A.roleText({ ...agent, about: '' }, null)));
  assert.ok(A.roleText(agent, { on: true, text: 'n'.repeat(9000) }).length < 2800, 'a long notebook is cut before it is told');
});
test('what the model is told on a run of a loop that keeps a notebook', () => {
  const first = A.loopText({ on: true, text: '' }), later = A.loopText({ on: true, text: 'Reported: the price cut.' });
  assert.ok(/most = 1500/.test(first) && !/notebook = /.test(first) && /notebook = Reported: the price cut\./.test(later));
  assert.ok(A.loopText({ on: true, text: 'n'.repeat(9000) }).length < 2200, 'a long one is cut before it is told');
});
test('a notebook as it is kept, and a name as it is taken', () => {
  assert.strictEqual(A.intentOf('  Did: a.  \n\n\n\nPending: b.\r\n'), 'Did: a.\n\nPending: b.');
  assert.strictEqual(A.intentOf(''), ''); assert.strictEqual(A.intentOf(null), '');
  assert.ok(A.intentOf('w '.repeat(3000)).length <= A.MOST.notebook + 2);
  assert.strictEqual(A.nameOf('  Contract\n@Reviewer  #One '), 'Contract Reviewer One');
  assert.ok(A.nameOf('x'.repeat(200)).length === A.MOST.name);
});

// On a real database. The AI models, the words of an intent and the member's connections are stood in for
async function whole(url) {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path'), spaces = require('../spaces'), born = require('../born'), N = Number;
  const pool = new Pool({ connectionString: url, max: 1 }), q = async (sql, args) => (await pool.query(sql, args)).rows, U = {}; class Say extends Error {} class Refuse extends Error {}
  const add = async (run, site, by, type, c) => N((await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_num => $6, p_value => $7, p_replaces => $8) AS id`, [site.id, by, type, c.entity_in || null, c.entity_out || null, c.num || null, c.value ?? null, c.replaces || null]))[0].id);
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    for (const h of ['Shervin', 'Bob', 'Cy', 'MENCH', 'CustomAgents', 'AgentModel', 'AgentNotebooks', 'AgentConnections', 'AIAgentBudget', 'PMSConnections', 'Workspaces', 'SubTeam', 'Active', 'Crew', 'Night', 'Mail', 'Books', 'ChatGPT', 'Claude']) U[h] = N((await q(`SELECT mench.append(12274, $2, 12274, p_value => $1) AS id`, ['@' + h + '\n\n' + h, U.Shervin || 12274]))[0].id);      // each made by Shervin, the teams among them too
    const site = { id: U.MENCH }, who = h => ({ id: U[h], handle: h, name: h }), [sh, bob, cy] = ['Shervin', 'Bob', 'Cy'].map(who), IN = 4230;
    for (const p of [sh, bob, cy]) await add(q, site, p.id, IN, { entity_in: U.Active, entity_out: p.id }); for (const t of ['Crew', 'Night']) await add(q, site, sh.id, IN, { entity_in: U.Workspaces, entity_out: U[t] });
    await add(q, site, sh.id, IN, { entity_in: U.Crew, entity_out: U.Night, value: '@' + U.SubTeam }); await add(q, site, sh.id, IN, { entity_in: U.Crew, entity_out: sh.id, value: 'admin' }); await add(q, site, sh.id, IN, { entity_in: U.Night, entity_out: bob.id });
    born.forget(); let beat = 0; const idsOf = born.idsOf; spaces.use({ q, idsOf, admins: new Set(), members: async () => [U.Active], pulse: async () => String(beat) });
    let spent = 0, books = 0; const intents = new Map(), choices = { [sh.id]: ['ChatGPT', 'Claude'], [bob.id]: ['Claude'], [cy.id]: [] };
    const keep = async (by, text) => { const id = N((await q(`SELECT mench.append($1, $2, 12273, p_value => $3) AS id`, [site.id, by, '#Book' + (++books) + '\n' + text]))[0].id); intents.set(id, text); return { id, hashtag: 'Book' + books }; };
    const m = A({ q, idsOf, add, write: async f => f(q), freeHandle: async (run, name) => name.replace(/\W/g, ''), Say, Refuse, forAlone: async me => ';@' + me.handle, paidAs: async () => spent,
      features: { resolve: async (me, id) => { const has = choices[me.id], h = has.find(x => U[x] === id) || has[0]; return h ? { handle: h, name: h, how: id && U[h] === id ? 'chosen' : 'default' } : null; }, choiceId: async (me, h) => choices[me.id].includes(h) ? U[h] : 0, choices: async me => choices[me.id] },
      readAs: async (row, me) => N(row.creator) === me.id || [U.ChatGPT, U.Claude].includes(N(row.creator)) ? intents.get(N(row.id)) : null, connections: async me => me.id === sh.id ? [{ id: U.Mail, handle: 'Mail', name: 'Mail' }, { id: U.Books, handle: 'Books', name: 'Books' }] : [],
      keep: async (st, me, o) => keep(U[o.app.handle], o.title + '\n' + o.body), publish: async (st, me, text) => keep(me.id, text) });
    const does = (me, body) => m.act(site, me, { agent: 'Reviewer', ...body }), refused = f => assert.rejects(f, e => e instanceof Say || e instanceof Refuse), agent = async me => (await m.usable(me)).find(a => a.handle === 'Reviewer');
    assert.strictEqual((await does(sh, { do: 'new', name: 'Reviewer', about: 'Reads contracts.' })).agent, 'Reviewer');
    // the connections it may use
    assert.strictEqual(await m.usesOf(await agent(sh)), null, 'whichever its member may, until its maker chooses');
    assert.strictEqual((await does(sh, { do: 'uses', only: true, connections: ['Mail', 'Nobodys'] })).interactions, 2); assert.deepStrictEqual([...await m.usesOf(await agent(sh))], [U.Mail], 'the one chosen, and none its maker does not have');
    assert.strictEqual((await does(sh, { do: 'uses', only: true, connections: ['Mail'] })).interactions, 0, 'said twice, nothing is written');
    await does(sh, { do: 'uses', only: true, connections: [] }); assert.strictEqual((await m.usesOf(await agent(sh))).size, 0, 'none at all');
    await does(sh, { do: 'uses', only: false }); assert.strictEqual(await m.usesOf(await agent(sh)), null);
    // what it may spend
    await refused(() => does(sh, { do: 'limit', value: 'a lot' })); await does(sh, { do: 'limit', value: '$5' }); spent = 4.99;
    assert.deepStrictEqual([await m.limitOf(await agent(sh)), await m.over(await agent(sh))], [5, null]); spent = 5; assert.deepStrictEqual(await m.over(await agent(sh)), { cap: 5, spent: 5 }, 'reached, it answers nobody');
    // who may ask it
    assert.ok(!(await agent(bob)) && !(await agent(cy)), 'nobody but its maker'); await refused(() => does(sh, { do: 'space', space: 'Night9', on: true })); await does(sh, { do: 'space', space: 'Crew', on: true }); beat++;
    const seen = await agent(bob); assert.ok(seen && seen.maker === 'Shervin' && seen.spaces[0].handle === 'Crew' && !(await agent(cy)), 'who opens a space under the one it is shared with may, and nobody else');
    for (const body of [{ do: 'uses', only: true }, { do: 'limit', value: '' }, { do: 'space', space: 'Crew', on: false }, { do: 'remove', confirmed: true }]) await refused(() => does(bob, body));      // what it is stays its maker's to change
    await does(sh, { do: 'model', to: 'ChatGPT' }); assert.strictEqual((await m.modelOf(bob, seen)).handle, 'Claude', 'answered with an AI model of whoever asks'); assert.strictEqual((await m.modelOf(sh, await agent(sh))).handle, 'ChatGPT');
    await does(bob, { do: 'notebook', on: true }); assert.deepStrictEqual([(await m.notebookOf(bob, seen)).on, (await m.notebookOf(sh, seen)).on], [true, false], 'a notebook each');
    await does(sh, { do: 'space', space: 'Crew', on: false }); assert.ok(!(await agent(bob)), 'shared no more');
    // the notebook of a loop: one where it asks one AI, whoever answers; one each where it asks several
    const loop = await keep(sh.id, 'What is new?'), apps = ['ChatGPT', 'Claude'].map(h => ({ id: U[h], handle: h })), run = async (h, said, o) => { const b = await m.loopBook(sh, loop.id, U[h], o); if (b.on) await m.loopKeep(site, sh, loop, U[h], said, { app: { handle: h } }, { was: b.text, among: o.among }); return b; };
    assert.deepStrictEqual(await run('ChatGPT', 'one', { among: 1 }), { on: false, text: '' }); await m.loopAct(site, sh, loop, { on: true }, apps); assert.strictEqual((await m.loopAct(site, sh, loop, { on: true }, apps)).interactions, 0);
    assert.strictEqual((await run('ChatGPT', 'one', { among: 1 })).text, ''); assert.strictEqual((await run('Claude', 'two', { among: 1 })).text, 'one', 'another that answers goes on from what the last one wrote'); assert.strictEqual((await run('ChatGPT', 'three', { among: 1 })).text, 'two');
    assert.deepStrictEqual((await m.loopBooks(sh, [loop.id])).get(loop.id).books.map(b => [b.app, b.text]), [[U.ChatGPT, 'three']], 'one notebook');
    assert.strictEqual((await run('Claude', 'four', { among: 2 })).text, ''); assert.strictEqual((await run('ChatGPT', 'five', { among: 2 })).text, 'three'); assert.strictEqual((await run('Claude', 'four', { among: 2 })).text, 'four', 'of several, each its own');
    assert.strictEqual((await m.loopBook(sh, loop.id, U.Books, { among: 2, standsFor: U.ChatGPT })).text, 'five', 'one that stands in for another goes on from that one\'s');
    assert.ok(!(await m.loopBook(bob, loop.id, U.ChatGPT, { among: 1 })).on, 'it is its writer\'s'); await refused(() => m.loopAct(site, { ...sh, viaKey: true }, loop, { on: false }, apps));
    await m.loopAct(site, sh, loop, { app: 'ChatGPT', text: 'mine' }, apps); assert.deepStrictEqual([(await m.loopBook(sh, loop.id, U.ChatGPT, { among: 2 })).text, (await m.loopBook(sh, loop.id, U.ChatGPT, { among: 2 })).mine], ['mine', true]);
    await m.loopAct(site, sh, loop, { on: false }, apps); assert.strictEqual((await m.loopBooks(sh, [loop.id])).size, 0); await m.loopAct(site, sh, loop, { on: true }, apps); assert.strictEqual((await m.loopBook(sh, loop.id, U.ChatGPT, { among: 1 })).text, '', 'turned off, what was written down is let go of');
    passed++;
    // a notebook is tied to the intent that holds it by the link itself. One written before that, by its number, is read the same and tied once
    const ID = require('../ids'), tiedTo = async (where, args) => (await q('SELECT num, intent_out, intent_in FROM mench.active_links WHERE ' + where + ' ORDER BY id', args)).map(l => [N(l.num || 0), N(l.intent_out || 0), N(l.intent_in || 0)]);
    const reviewer = await agent(sh), mine = async () => [await tiedTo('entity_in = $1 AND entity_out = $2 AND entity_creator = $3', [U.AgentNotebooks, reviewer.id, sh.id]), await tiedTo('entity_out = $1 AND entity_in = $2 AND entity_creator = $3', [U.AgentNotebooks, reviewer.id, sh.id])], ofLoop = id => tiedTo('entity_out = $1 AND entity_creator = $2 AND (intent_out = $3 OR intent_in = $3) AND value IS NOT NULL', [U.AgentNotebooks, sh.id, id]);
    await does(sh, { do: 'intents', text: 'kept by me' }); const kept = (await m.notebookOf(sh, reviewer)).id; assert.ok(kept); assert.deepStrictEqual(await mine(), [[[0, 0, 0]], [[0, kept, 0]]], 'that it keeps one, and the intent tied to it: no link says a number');
    await does(sh, { do: 'notebook', on: false }); const other = await keep(sh.id, 'Watch the price.'), old = await keep(U.ChatGPT, 'from before');
    const write = (type, c) => q('SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_out => $6, p_num => $7, p_value => $8)', [site.id, sh.id, type, c.ui, c.uo, c.po || null, c.num || null, c.v || null]);
    await write(IN, { ui: U.AgentNotebooks, uo: reviewer.id, num: old.id }); await write(ID.LISTED_INTENT, { ui: sh.id, uo: U.AgentNotebooks, po: other.id }); await write(ID.LISTED_INTENT, { ui: sh.id, uo: U.AgentNotebooks, po: other.id, num: old.id, v: String(U.ChatGPT) });
    const reads = async () => [(await m.notebookOf(sh, reviewer)).id, (await m.loopBooks(sh, [other.id])).get(other.id).books.map(b => [b.app, b.id])], before = await reads();
    assert.deepStrictEqual(before, [old.id, [[U.ChatGPT, old.id]]], 'read by its number while it has no tie');
    assert.strictEqual(await m.tie(), 2); assert.deepStrictEqual(await reads(), before, 'and the same once it has one');
    assert.deepStrictEqual([await mine(), await ofLoop(other.id)], [[[[0, 0, 0]], [[0, old.id, 0]]], [[0, other.id, old.id]]]);
    await does(sh, { do: 'notebook', on: false }); assert.deepStrictEqual(await mine(), [[], []], 'turned off, it is let go of');
    assert.strictEqual(await m.tie(), 0, 'once');
    passed++;
  } finally { spaces.use({}); born.forget(); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
(process.env.MENCH_TEST_PG ? whole(process.env.MENCH_TEST_PG) : Promise.resolve()).then(() => { if (!process.exitCode) console.log('customagents: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to write on a Mench)')); }).catch(e => { console.error('FAILED: on a real database\n', e); process.exitCode = 1; });
