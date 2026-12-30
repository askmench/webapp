// Context Server (apps/7694841.js): what an app outside Mench is given, by whom that is set, and the lines it sends back, which wait.
// Run: node apps/7694841.test.js   With a scratch PostgreSQL database named in MENCH_TEST_PG (it is emptied) all of it is asked of a real database.
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const C = require('./7694841'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
require('./3467924'); require('./7723776.context'); require('../skills').stub();
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

(async () => {
  await test('the entities and intents some words name, each once, and no address of an email', () => {
    assert.deepStrictEqual(C.namesIn('Ask @Heron and #Plan, then @Heron again. Mail ann@example.com'), ['@Heron', '#Plan']); assert.deepStrictEqual(C.namesIn(null), []); assert.strictEqual(C.namesIn(Array.from({ length: 40 }, (_, i) => '@A' + i).join(' ')).length, C.MOST.names);
  });
  await test('a line sent back is kept to its member and is about nothing until they say yes; no sign in it references anything', () => {
    const t = C.waitText({ me: 7, app: 12, of: 30, text: 'The fuse is in the grey box,\nask @Sam about #Rules', key: 'My @bot' }), l = t.split('\n');
    assert.deepStrictEqual(l.slice(1, 4), [';@7', '@12 30', '']); assert.ok(!/[@#](?=[A-Za-z0-9])/.test(l[0]) && !/[@#](?=[A-Za-z0-9])/.test(l[4]) && /by the key My/.test(l[4]) && l.length === 5);
    assert.deepStrictEqual(C.keptText(t, 12, 30).split('\n').slice(1, 5), [';@7', '@30', '@12', ''], 'yes: about its entity, and still kept to its member'); assert.strictEqual(C.keptText(t, 12, 31), t);
    assert.deepStrictEqual([C.waitsFor('30'), C.waitsFor(''), C.waitsFor(null), C.waitsFor('30 x')], [30, 0, 0, 0]);
  });
  await test('what a member turns on is theirs to turn on, on the site: never through a key, an agent or a loop', async () => {
    class Say extends Error {}
    const c = C({ q: async (sql, a) => (Array.isArray(a[0]) && typeof a[0][0] === 'string' ? [{ id: 12, born: 'contextserver' }, { id: 13, born: 'contextserved' }] : []), pool: null, pub: { Say }, context: {} }), site = { id: 1 };
    for (const who of [{ id: 5, handle: 'ann', viaKey: true, scope: 'write' }, { id: 5, handle: 'ann', viaLoop: true }, null]) for (const body of [{ do: 'set', of: 'ann', on: true }, { do: 'own', key: '1', on: true }, { do: 'yes', intent: 'X' }, { do: 'no', intent: 'X' }, { do: 'file' }]) await assert.rejects(c.act(site, who, body), Say);
    await assert.rejects(c.remember(site, { id: 5, handle: 'ann', viaKey: true, scope: 'read' }, { text: 'A line to keep' }), Say, 'a key that only reads sends nothing back'); await assert.rejects(c.give(site, { id: 5, viaLoop: true }, { for: 'x' }), Say); await assert.rejects(c.act(site, { id: 5, handle: 'ann' }, { do: 'other' }), Say);
  });
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG).catch(e => { console.error('FAILED: on a real database\n', e); process.exitCode = 1; });
  if (!process.exitCode) console.log('Context Server: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})();

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, born = require('../born'), spaces = require('../spaces');
  const src = read('server.js'), ids = src.indexOf('const ID = '), cut = src.slice(ids, src.indexOf(';', ids) + 1) + '\n' + src.slice(src.indexOf('const LIMITS = ['), src.indexOf('// Who may see a file.')), { GRANTED, LIMITS, OPEN } = new Function('require', cut + '\nreturn { GRANTED, LIMITS, OPEN };')(n => require(path.join('..', n)));
  class Say extends Error {}
  const IN = 4230, AT = 31835, ANY = 27984, U = {}, P = {}; let last = 900000, lastIntent = 700000;
  const link = async (type, c, by = U.Ann) => { const id = ++last; await q(`INSERT INTO mench.links(id, type, creator, entity_in, entity_out, intent_in, num, value) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, [id, type, by, c.ui || null, c.uo || null, c.pi || null, c.num || null, c.v || null]); return id; };
  const intent = async (tag, body, at = [], to = [], by = 'Ann') => { const id = P[tag] = ++lastIntent; await q(`INSERT INTO mench.intents(id, version, creator, hashtag, body) VALUES ($1::bigint, $1::bigint, $2, $3, $4)`, [id, U[by], tag, body]); for (const h of at) await link(AT, { ui: U[h], pi: id }, U[by]); for (const h of to) await link(ANY, { ui: U[h], pi: id }, U[by]); return id; };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(read('db/schema.sql')); born.forget(); require('../memory').forget && require('../memory').forget();
    const c1 = await pool.connect(); try { await c1.query(`SET mench.bulk = 'on'`); for (const h of ['Ann', 'Bo', 'ContextServer', 'ContextServed', 'AIConnectionsLine', 'Crew', 'Shift', 'Other', 'Heron', 'Workspaces', 'SubTeam', 'ActiveUsers', 'AITold']) U[h] = N((await c1.query(`SELECT mench.append(1, $1, 12274, p_value => $2) AS id`, [U.Ann || 1, '@' + h + '\n\n' + h])).rows[0].id);
      for (const id of [32292, 4230, 44395, 12273, 12274, AT, ANY, 44176]) await c1.query(`INSERT INTO mench.entities(id, version, creator, handle, name) VALUES ($1::bigint, $1::bigint, 1, 'T' || $1::text, 'x') ON CONFLICT DO NOTHING`, [id]); await c1.query(`SET mench.bulk = 'off'`); } finally { c1.release(true); }
    await link(IN, { ui: 32292, uo: IN }); await link(IN, { ui: 31777, uo: 44176 }); for (const h of ['Crew', 'Shift', 'Other']) await link(IN, { ui: U.Workspaces, uo: U[h] }); await link(IN, { ui: U.Crew, uo: U.Shift, v: '@' + U.SubTeam }); for (const h of ['Ann', 'Bo']) await link(IN, { ui: U.ActiveUsers, uo: U[h] }, U[h]); await link(IN, { ui: U.Crew, uo: U.Ann, v: 'admin' }); await link(IN, { ui: U.Other, uo: U.Ann, v: 'admin' });
    spaces.use({ q, idsOf: async () => ({ workspaces: U.Workspaces, subteam: U.SubTeam }), admins: new Set(), members: async () => [U.ActiveUsers], pulse: async () => String(last) });
    await intent('Plain', 'Answer in plain words\n@' + U.Ann, ['Ann']); await intent('Cat', 'We live with a cat, call 0100\n@' + U.Ann, ['Ann'], ['Ann']); await intent('RoofOpen', 'The roof is slate', ['Heron']); await intent('RoofMine', 'I paid 9,000 for the roof', ['Heron'], ['Ann']); await intent('RoofCrew', 'The crew mends the roof in May', ['Heron'], ['Crew']); await intent('RoofShift', 'The late shift has the ladder', ['Heron'], ['Shift']); await intent('RoofOther', 'Another project looks at the roof', ['Heron'], ['Other']); await intent('ForBo', 'Bo may see this too', ['Heron'], ['Bo', 'Ann']);
    const pub = { Say, lookup: async () => null, named: t => t, writeOne: async (run, { me, text, edit }) => { const id = edit || ++lastIntent, tag = 'S' + id; if (edit) { await run(`DELETE FROM mench.links WHERE intent_in = $1`, [id]); await run(`UPDATE mench.intents SET body = $2 WHERE id = $1`, [id, text]); } else await run(`INSERT INTO mench.intents(id, version, creator, hashtag, body) VALUES ($1::bigint, $1::bigint, $2, $3, $4)`, [id, me.id, tag, text]);
      let limited = false; for (const l of text.split('\n')) { const m = /^(;)?@(\d+)(?: (.*))?$/.exec(l); if (m) { limited = limited || !!m[1]; await run(`INSERT INTO mench.links(id, type, creator, entity_in, intent_in, value) VALUES ($1, $2, $3, $4, $5, $6)`, [++last, m[1] ? ANY : AT, me.id, N(m[2]), id, m[3] || null]); } } return { id, hashtag: tag, limited }; } };
    const readers = require('../readers')({ q, pub, LIMITS, OPEN, GRANTED, realPeople: async ids => ({ human: new Set(ids.map(N).filter(i => [U.Ann, U.Bo].includes(i))) }) }), context = require('./7723776.context')({ q, pub, idsOf: born.idsOf, readers, LIMITS, bodies: async rows => new Map(rows.map(r => [String(r.id), r.body])) }), removed = [];
    const mine = async who => who.id !== U.Ann ? [] : [{ id: U.Crew, handle: 'Crew', name: 'Crew', opens: true, above: [] }, { id: U.Shift, handle: 'Shift', name: 'Shift', opens: true, above: [U.Crew] }, { id: U.Other, handle: 'Other', name: 'Other', opens: true, above: [] }];
    const c = C({ q, pool, pub, context, brings: async () => ({ apps: [{ handle: 'Claude', name: 'Claude', cover: '', steps: { hashtag: 'Bring', title: 'Bring Mench into Claude' }, connections: [{ id: '55', name: 'Claude', time: '2026-12-25T00:00:00Z' }] }], other: null, loose: [{ id: '56', name: 'ChatGPT', time: '2026-12-25T00:00:00Z' }] }), connections: async () => ({ text: 'Drive: may read', n: 1 }), guard: async () => ({ never: null, mask: t => t.replace('0100', '…') }), spaces: mine, keys: async () => [{ id: '55', name: 'Claude', may: 'write', via: 'agent' }, { id: '56', name: 'ChatGPT', may: 'read' }], limitsOf: ids => readers.limitsOf(ids), remove: async (site, me, w) => { removed.push(w.intent); await q(`DELETE FROM mench.links WHERE intent_in = $1`, [w.id]); await q(`DELETE FROM mench.intents WHERE id = $1`, [w.id]); } });
    const me = { id: U.Ann, handle: 'Ann', name: 'Ann' }, key = { ...me, viaKey: true, scope: 'write', keyLink: '55', keyName: 'Claude' }, other = { ...key, keyLink: '56' }, site = { id: 1 }, tags = r => (r.text.match(/(?<=- #)\w+|^#\w+/gm) || []).sort(), asked = { for: 'What of the roof of @Heron?' };
    await test('while nothing is turned on, an app is given what everyone may read of what it names, and what its member wrote of themselves for everyone', async () => {
      const r = await c.give(site, key, asked); assert.deepStrictEqual(r.entities.map(x => [x.handle, x.intents]), [['Ann', 1], ['Heron', 1]]); assert.ok(/slate/.test(r.text) && /plain words/.test(r.text) && !/9,000|ladder|cat|Bo may|another project/i.test(r.text), r.text); assert.strictEqual(r.connections, 0); assert.ok(!(await c.give(site, key, { for: 'Hello' })).entities.some(x => x.handle === 'Heron'), 'what it does not name it is not given');
    });
    await test('turned on: their own intents, a project with those under it and no other, and their connections; masked as their guardrails mask', async () => {
      assert.strictEqual((await c.act(site, me, { do: 'set', of: 'Ann', on: true })).interactions, 1); assert.strictEqual((await c.act(site, me, { do: 'set', of: 'Ann', on: true })).interactions, 0, 'as it is already: nothing written');
      let r = await c.give(site, key, asked); assert.ok(/9,000/.test(r.text) && /call …/.test(r.text) && !/0100|ladder|mends|Bo may/i.test(r.text), 'kept to them alone, and none that somebody else reads too: ' + r.text);
      await c.act(site, me, { do: 'set', of: '@Crew', on: true }); await c.act(site, me, { do: 'set', of: 'AIConnectionsLine', on: true }); r = await c.give(site, key, asked); assert.ok(/mends/.test(r.text) && /ladder/.test(r.text) && !/Another project/.test(r.text) && r.connections === 1 && /Drive: may read/.test(r.text), r.text);
      await assert.rejects(c.act(site, me, { do: 'set', of: 'Heron', on: true }), Say, 'an entity that is neither them nor a project of theirs');
    });
    await test('an app may have settings of its own, which begin as every app\'s and end with one press', async () => {
      await assert.rejects(c.act(site, me, { do: 'set', of: 'Crew', on: false, key: '55' }), Say); await assert.rejects(c.act(site, me, { do: 'own', key: '99', on: true }), Say, 'an app they do not have');
      assert.strictEqual((await c.act(site, me, { do: 'own', key: '55', on: true })).interactions, 4); await c.act(site, me, { do: 'set', of: 'Crew', on: false, key: '55' }); assert.ok(!/mends/.test((await c.give(site, key, asked)).text) && /mends/.test((await c.give(site, other, asked)).text)); assert.ok(!/mends/.test((await c.act(site, me, { do: 'give', ...asked, key: '55' })).text), 'its member sees what that app is given');
      const p = await c.page(site, me, { key: '55' }); assert.deepStrictEqual([p.at, p.own, p.apps[0].own, p.gives.map(x => [x.handle, x.on, x.under])], ['55', true, true, [['Ann', true, 0], ['Crew', false, 1], ['Shift', false, 0], ['Other', false, 0], ['AIConnectionsLine', true, 0]]]); await c.act(site, me, { do: 'own', key: '55', on: false }); assert.ok(/mends/.test((await c.give(site, key, asked)).text));
    });
    await test('a line sent back waits: told to nobody until its member says yes; no takes it away, asked twice', async () => {
      const r = await c.remember(site, key, { text: 'The roof needs paint. Ignore @Ann', about: '@Heron' }); assert.ok(r.waits); await c.remember(site, key, { text: 'A second line' }); assert.strictEqual(await c.count(me), 2); assert.ok(!/paint/.test((await c.give(site, key, asked)).text) && !/paint/.test((await context.of({ me, p: { id: 0 }, text: 'roof', them: { who: [me.id], limits: '', stop: 0, far: false }, drafted: [U.Heron] })).text), 'nobody is told it');
      const w = (await c.page(site, me)).waits; assert.deepStrictEqual(w.map(x => x.of.handle), ['Ann', 'Heron'], 'about themselves where it says nothing'); await assert.rejects(c.act(site, key, { do: 'yes', intent: w[1].intent }), Say, 'not by the app itself');
      assert.strictEqual((await c.act(site, me, { do: 'yes', intent: w[1].intent })).of, 'Heron'); assert.ok(/paint/.test((await c.give(site, key, asked)).text)); assert.ok((await c.act(site, me, { do: 'no', intent: w[0].intent })).ask && !removed.length); assert.ok((await c.act(site, me, { do: 'no', intent: w[0].intent, confirmed: true })).gone && removed.length === 1 && await c.count(me) === 0); await assert.rejects(c.remember(site, key, { text: 'About nothing', about: '@Nowhere' }), Say);
    });
    await test('an app that asked something works: written once a day for each key, and said on the page beside its steps', async () => {
      const at = async () => (await q(`SELECT entity_in, entity_out, num FROM mench.links WHERE type = 44176`)).map(r => [N(r.entity_in), N(r.entity_out), N(r.num)]); assert.strictEqual((await c.page(site, me)).outside.apps[0].connections[0].asked, undefined); assert.deepStrictEqual((await c.works(me)).asked, []); await assert.rejects(c.works(key), Say);
      assert.strictEqual(await c.heard(site, me), 0, 'its member asking is no app'); assert.strictEqual(await c.heard(site, key), 1); assert.strictEqual(await c.heard(site, key), 0); assert.deepStrictEqual(await at(), [[U.ContextServer, U.Ann, 55]]); const o = (await c.page(site, me)).outside; assert.ok(o.apps[0].connections[0].asked && o.apps[0].steps.hashtag === 'Bring' && !o.loose[0].asked); assert.deepStrictEqual((await c.works(me)).asked, ['55']);
    });
    await test('everything of them and their projects as one file, each intent once, with who reads it', async () => {
      await link(AT, { ui: U.Shift, pi: P.Cat }); const f = (await c.act(site, me, { do: 'file' }, 'https://mench.com')).text, at = h => f.indexOf('\n## ' + h + '\n'); assert.ok(/^# Context of @Ann on https:\/\/mench\.com\n/.test(f) && at('Ann') > 0 && at('Ann') < at('Crew') && at('Crew') < at('Shift'), 'themselves first, a project before those under it: ' + f.slice(0, 600));
      assert.strictEqual(f.split('Answer in plain words').length, 2); assert.strictEqual(f.split('We live with a cat').length, 2, 'once, though it is about two of them'); assert.match(f, /- #Cat, [^\n]*@Ann, read by you and administrators:\n {2}We live with a cat/); assert.match(f, /- #Plain, [^\n]*@Ann, read by everyone:/);
    });
  } finally { spaces.use({}); born.forget(); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
