// Context (apps/7723776.js): the context of an entity and of an intent as a page shows it, and Optimize Context. (The rule itself: apps/7723776.context.test.js.)
// Mench and the AI are stood in for. With a scratch PostgreSQL database named in MENCH_TEST_PG the page is read from a real database too.
// Run: node apps/7723776.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const C = require('./7723776'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
require('./3467924'); require('./7723776.context');                      // each names the skills it reads
const S = require('../skills'); S.stub(); for (const id of [110, 111, 112, 113, 114]) S.put(id, 'Do this.');      // what a model is told is on Mench: here each skill stands in as the bare list of what it holds, and one is about each option
let passed = 0; const waits = [];
const test = (name, fn) => waits.push((async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.stack); process.exitCode = 1; } })());
class Say extends Error {}
const WJ = '\u2060';

// A Mench stood in for: a few entities and intents, answered by what each query asks
function world() {
  const entities = { 1: { id: 1, handle: 'Shervin', name: 'Shervin' }, 2: { id: 2, handle: 'Grumo', name: 'Grumo' }, 10: { id: 10, handle: 'R201', name: 'Unit 201' }, 100: { id: 100, handle: 'Context', name: 'Context' }, 101: { id: 101, handle: 'OptimizeContext', name: 'Optimize Context' }, 110: { id: 110, handle: 'OptimizeSummarize', name: 'Summarize' } };
  const born = Object.fromEntries(Object.values(entities).map(u => [u.handle.toLowerCase(), u.id])), intents = { 501: ['DeepClean', 'Deep clean at @10 every Friday', 2], 503: ['MyNote', 'Deep clean takes four hours\n@10\n;@1', 1] };      // id: [hashtag, body, creator]
  const q = async (sql, args = []) => {
    if (Array.isArray(args[0]) && typeof args[0][0] === 'string') return args[0].map(h => born[String(h).toLowerCase()] ? { id: born[String(h).toLowerCase()], handle: String(h), born: String(h).toLowerCase() } : null).filter(Boolean);
    if (/SELECT id, hashtag, body, entity_creator AS creator, version FROM mench\.active_intents p WHERE lower\(p\.hashtag\)/.test(sql)) { const e = Object.entries(intents).find(([, p]) => p[0].toLowerCase() === String(args[0]).toLowerCase()); return e ? [{ id: Number(e[0]), hashtag: e[1][0], body: e[1][1], creator: e[1][2], version: 9000 + Number(e[0]) }] : []; }
    if (/SELECT id FROM mench\.active_entities u WHERE lower\(u\.handle\) = \$1/.test(sql)) { const id = born[String(args[0]).toLowerCase()]; return id ? [{ id }] : []; }
    return /FROM mench\.active_entities u WHERE u\.id = \$1/.test(sql) && entities[args[0]] ? [entities[args[0]]] : [];
  };
  return { entities, q };
}
const named = (text, map) => String(text).replace(/@(\d+)/g, (m, id) => '@' + (map[id] || id));
function app(L, over = {}) {
  const published = [], asked = [];
  const pub = { Say, lookup: async () => null, named: t => named(t, Object.fromEntries(Object.values(L.entities).map(u => [u.id, u.handle]))), publish: async (pool, q, o) => { published.push(o); return { interactions: 2 }; } };
  const ai = { readAs: async (row, me) => pub.named(row.body), resolveModel: async () => ({ app: { handle: 'Claude' }, model: 'claude-x', handle: 'ClaudeOpus55', name: 'Claude Opus 5.5' }), modelChoices: async () => [],
    aside: async (site, me, o) => { asked.push(o); const said = o.reshape(over.answer || 'Deep clean on Fridays at @R201 with @Someone, see #Elsewhere'); return { text: said, hashtag: 'Draft1', id: 900, by: { handle: 'ClaudeOpus55', name: 'Claude Opus 5.5' } }; } };
  const m = C({ pool: null, q: L.q, pub, ai, context: { readEntities: async ids => ids.map(id => L.entities[id]).filter(Boolean) }, readers: {}, under: async id => id === 101 ? [{ id: 110, handle: 'OptimizeSummarize', name: 'Summarize', bio: 'Short' }] : [] });
  return { m, published, asked };
}
const me = { id: 1, handle: 'Shervin', name: 'Shervin' };

test('an intent is split into what may be rewritten and the lines of Mench, which stay as they are', () => {
  const s = C.split('Deep clean takes four hours\nand needs two people\n@AIMemory\n;@Shervin\n@Status Done\n#Parking\n\nEnd line');
  assert.strictEqual(s.prose, 'Deep clean takes four hours\nand needs two people\n\nEnd line');
  assert.deepStrictEqual(s.refs, ['@AIMemory', ';@Shervin', '@Status Done', '#Parking']);
  assert.strictEqual(C.split('Ask @R201 today').refs.length, 0, 'a reference inside a line of words is part of the words');
});

test('what comes back can make no new link: references the intent made stand, any other is inert, a line that begins with one is inert', () => {
  const had = C.refsOf('Clean @R201 and see #Plan');
  const v = C.versionOf('```\nClean @R201 with @Someone, see #Plan and #Other\n@Grumo will do it\n```', had);
  assert.ok(v.includes('@R201') && v.includes('#Plan'), v);
  assert.ok(v.includes('@' + WJ + 'Someone') && v.includes('#' + WJ + 'Other'), v);
  assert.ok(!/^@Grumo/m.test(v) && v.includes('@' + WJ + 'Grumo'), v);
  assert.ok(!v.includes('```'));
  assert.ok(/^\(RewriteContextAsAsked, shown\)\nto do = Summarize it\.\nown words = in French\nwords = words\nabout = R201$/.test(C.askFor('words', 'Summarize it.', 'in French', 'R201').text));
});

test('Optimize Context: only the member\'s own intent, its words alone sent, the draft by their model and limited to them', async () => {
  const L = world(), { m, asked } = app(L);
  await assert.rejects(m.act({ id: 1 }, { ...me, viaKey: true }, { do: 'make', intent: 'MyNote', option: 110 }), Say);
  await assert.rejects(m.act({ id: 1 }, me, { do: 'make', intent: 'DeepClean', option: 110 }), /only the intents you wrote/i);
  await assert.rejects(m.act({ id: 1 }, me, { do: 'make', intent: 'MyNote', option: 999 }), Say);
  const r = await m.act({ id: 1 }, me, { do: 'make', intent: 'MyNote', option: 110, entity: 'R201' });
  assert.strictEqual(asked.length, 1);
  assert.ok(/^words = Deep clean takes four hours\nabout = R201$/m.test(asked[0].text) && /^to do = /m.test(asked[0].text), 'Mench\'s lines are never sent');
  assert.deepStrictEqual(asked[0].limits, [';@1']); assert.deepStrictEqual(asked[0].refs, ['OptimizeContext']); assert.deepStrictEqual(asked[0].more, ['#MyNote']);
  assert.strictEqual(r.before, 'Deep clean takes four hours');
  assert.deepStrictEqual(r.kept, ['@R201', ';@Shervin']);
  assert.ok(r.after.includes('@' + WJ + 'R201') && r.after.includes('#' + WJ + 'Elsewhere'), 'a reference its words did not make is inert');
  assert.strictEqual(r.version, 9503);
});

test('a new version is saved only as the member read it, with the intent\'s own lines put back, and not over a newer change', async () => {
  const L = world(), { m, published } = app(L);
  await assert.rejects(m.act({ id: 1 }, me, { do: 'save', intent: 'MyNote', text: 'Four hours', version: 1 }), /changed since/i);
  await assert.rejects(m.act({ id: 1 }, me, { do: 'save', intent: 'MyNote', text: 'Four hours\n@Grumo too', version: 9503 }), /begins with a reference/i);
  await assert.rejects(m.act({ id: 1 }, me, { do: 'save', intent: 'DeepClean', text: 'x y', version: 9501 }), /only the intents you wrote/i);
  const same = await m.act({ id: 1 }, me, { do: 'save', intent: 'MyNote', text: 'Deep clean takes four hours', version: 9503 });
  assert.ok(same.same && !published.length, 'nothing changed, nothing written');
  const r = await m.act({ id: 1 }, me, { do: 'save', intent: 'MyNote', text: 'A deep clean takes four hours.', version: 9503 });
  assert.strictEqual(published.length, 1); assert.strictEqual(published[0].edit, 503);
  assert.strictEqual(published[0].text, 'A deep clean takes four hours.\n@R201\n;@Shervin');
  assert.strictEqual(r.interactions, 2);
});

test('the page chooses nothing itself and writes nothing but a new version: what brings which context is said in one place', () => {
  const own = read('apps/7723776.js'); assert.ok(!/UPDATE |DELETE |mench\.append\(/.test(own)); assert.ok(!/31835|34513/.test(own), 'it asks apps/7723776.context.js which intents, and looks for none itself');
});

// The page on a real database: a home with intents some may read and some may not, an intent with a tree, and an answer
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 1 }), q = async (sql, args) => (await pool.query(sql, args)).rows, spaces = require('../spaces'), born = require('../born'), N = Number;
  const src = read('server.js'), ids = src.indexOf('const ID = '), cut = src.slice(ids, src.indexOf(';', ids) + 1) + '\n' + src.slice(src.indexOf('const limits = require('), src.indexOf('// Who may see a file.')), { GRANTED, LIMITS, OPEN } = new Function('require', cut + '\nreturn { GRANTED, LIMITS, OPEN };')(n => require(path.join('..', n)));
  const U = {}, P = {}, IN = 4230, AT = 31835, ANY = 27984, NEXT = 4228; let last = 5000, lastIntent = 200;
  const link = (type, c, by = U.Shervin) => q(`INSERT INTO mench.active_links(id, entity_type, entity_creator, entity_in, entity_out, intent_in, intent_out, num, value) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`, [++last, type, by, c.ui || null, c.uo || null, c.pi || null, c.po || null, c.num || null, c.v || null]);
  const intent = async (tag, body, { at = [], to = [], leads = [], by = 'Shervin' } = {}) => { const id = P[tag] = ++lastIntent; await q(`INSERT INTO mench.active_intents(id, version, entity_creator, hashtag, body) VALUES ($1::bigint, $1::bigint, $2, $3, $4)`, [id, U[by], tag, body]); for (const h of at) await link(AT, { ui: U[h], pi: id }, U[by]); for (const h of to) await link(ANY, { ui: U[h], pi: id }, U[by]); for (const t of leads) await link(NEXT, { pi: id, po: P[t] }, U[by]); return id; };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(read('db/schema.sql')); await q(`SET mench.bulk = 'on'`); born.forget(); require('../memory').forget && require('../memory').forget();
    for (const h of ['Shervin', 'Bob', 'Heron', 'Context', 'AIApps', 'Claude', 'ContextEnds', 'AITold']) U[h] = N((await q(`SELECT mench.append(1, 1, 12274, p_value => $1) AS id`, ['@' + h + '\n\n' + h + (h === 'Heron' ? '\nTwelve rooms by the water' : '')]))[0].id);
    await link(IN, { ui: U.ContextEnds, uo: U.AIApps, v: '1' }); await link(IN, { ui: U.AIApps, uo: U.Claude });
    await intent('HeronBid', 'The bid for the roof was 9,000', { at: ['Heron'], to: ['Shervin'] }); await intent('HeronKey', 'The key is in the box'); await intent('HeronIn', 'How guests arrive', { at: ['Heron'], leads: ['HeronKey'] }); await intent('Me', 'Answer in plain words\n@' + U.Shervin, { at: ['Shervin'] });
    const ask = await intent('AskHeron', 'What of the roof?', { at: ['Heron', 'Claude'], to: ['Shervin'] }), answer = await intent('HeronSays', 'It cost 9,000', { to: ['Shervin'], by: 'Claude' });
    spaces.use({ q, idsOf: async () => ({}), admins: new Set(), members: async () => [], pulse: async () => '1' });
    const pub = { Say, lookup: async () => null, named: t => t }, readers = require('../readers')({ q, pub, LIMITS, OPEN, GRANTED, realPeople: async ids => ({ human: new Set(ids.map(N).filter(i => [U.Shervin, U.Bob].includes(i))) }) });
    const context = require('./7723776.context')({ q, pub, idsOf: born.idsOf, readers, LIMITS, bodies: async rows => new Map(rows.map(r => [String(r.id), r.body])) }), me = { id: U.Shervin, handle: 'Shervin', name: 'Shervin' };
    const reads = (row, who) => { const shut = [P.HeronBid, P.AskHeron, P.HeronSays].includes(N(row.id)); return shut && !(who && who.id === U.Shervin) ? null : row.body; };
    const ai = { readAs: async (row, who) => reads(row, who), depthOf: async () => 2, modelChoices: async () => [], resolveModel: async () => null, answeredFor: async (who, ids) => new Set(who.id === U.Shervin ? ids.filter(i => i === answer) : []), toldOf: async (who, id, text, them) => context.of({ me: who, p: { id }, text, them }) };
    const m = C({ pool, q, pub, readers, ai, context, under: async () => [] }), site = { id: 1 };
    const a = await m.page(site, null, { of: '@Heron' }), b = await m.page(site, me, { of: 'Heron' });
    assert.deepStrictEqual([a.intents.map(x => x.intent), b.intents.map(x => x.intent)], [['HeronIn'], ['AskHeron', 'HeronIn', 'HeronBid']], 'a visitor sees what everyone may read'); assert.ok(a.told.open && !a.told.mine && /9,000/.test(b.told.mine.text) && !/9,000/.test(b.told.open.text), 'both readings, where they differ'); assert.deepStrictEqual(b.intents.map(x => x.reads), ['me', 'everyone', 'me']); passed++;
    await intent('Both', 'The boat goes from one to the other', { at: ['Heron', 'Bob'] }); assert.deepStrictEqual((await m.page(site, me, { of: 'Heron' })).intents.map(x => [x.intent, x.refs.map(r => r.handle)]), [['Both', ['Heron', 'Bob']], ['AskHeron', ['Heron']], ['HeronIn', ['Heron']], ['HeronBid', ['Heron']]], 'each intent says which entities it references, and a part of the site is none of them');
    assert.deepStrictEqual((await m.page(site, me, { of: 'Shervin' })).intents.map(x => x.intent), ['Me'], 'what somebody only wrote is no part of their context'); await q('DELETE FROM mench.active_links WHERE intent_in = $1', [P.Both]); await q('DELETE FROM mench.active_intents WHERE id = $1', [P.Both]); passed++;
    assert.deepStrictEqual((await m.page(site, me, { of: 'Shervin' })).every.intents.map(x => x.intent), ['Me'], 'what goes with every question of theirs'); assert.ok((await m.page(site, me, { of: 'Claude' })).told.machine, 'a part of the site brings nothing'); assert.strictEqual(await m.tabOf(U.Claude), 0); assert.strictEqual(await m.tabOf(U.Heron), U.Context); passed++;
    const n = await m.page(site, me, { of: '#AskHeron' }); assert.deepStrictEqual(n.brings.entities.map(x => [x.handle, x.intents]), [['Shervin', 1], ['Heron', 2]]); assert.ok((await m.page(site, null, { of: '#AskHeron' })).missing, 'an intent not everyone may read is not there for a visitor'); assert.strictEqual((await m.page(site, null, { of: '#HeronIn' })).holds.intents, 2, 'an intent, with every intent it leads to'); passed++;
    await context.toldAt({ id: 1 }, me, { id: answer }, (await context.of({ me, p: { id: ask }, text: 'What of the roof?', them: { who: [me.id], limits: '', stop: 0, far: false } })).told, 5); const was = await m.answered(me, 'HeronSays');
    assert.deepStrictEqual(was.entities.map(x => [x.handle, x.intents.map(y => y.intent)]), [['Shervin', ['Me']], ['Heron', ['HeronIn', 'HeronBid']]]); assert.ok(was.cost > 0 && was.entities[1].intents[0].used === 1); await assert.rejects(m.answered({ id: U.Bob, handle: 'Bob' }, 'HeronSays'), Say); passed++;
    const t = await m.asText('Heron', 'https://mench.com'); assert.ok(/^# Heron\n/.test(t.text) && /How guests arrive/.test(t.text) && !/9,000/.test(t.text)); assert.strictEqual(await m.asText('Claude', ''), null, 'a handle and nothing more'); assert.deepStrictEqual((await m.abouts(me, 'Heron')).map(x => x.handle), ['Heron', 'Shervin']); await assert.rejects(m.aboutId(me, 'Claude'), Say); assert.strictEqual(await m.aboutId(me, ''), me.id); passed++;
  } finally { spaces.use({}); born.forget(); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}

Promise.all(waits).then(async () => { if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG); console.log('Context: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to read a Mench)')); }).catch(e => { console.error(e); process.exit(1); });
