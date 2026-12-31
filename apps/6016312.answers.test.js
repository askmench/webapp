// Several answers to one intent, each a link of its own, and read together (apps/6016312.answers.js). With MENCH_TEST_PG the question is asked of a real database (it is emptied).
// Run: node apps/6016312.answers.test.js      What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), ID = require('../ids');
const { MARK, FORM, SAID, AT, written, unpack, partOf, plain, same } = require('./6016312.answers');
const several = o => MARK + JSON.stringify(o);

{ const w = written({ url: 'https://example.com/a', text: 'We arrive late', number: '3', date: '' });
  assert.deepStrictEqual(w, { value: '', rest: [[FORM.text, 'We arrive late'], [FORM.number, '3'], [FORM.url, 'https://example.com/a']] }, 'each on the list of the form that asked, in one order, and what was left empty nowhere');
  assert.deepStrictEqual(written({ sign: 'Ada Lovelace\nM1 2L3 4', text: 'late' }), { value: 'Ada Lovelace\nM1 2L3 4', rest: [[FORM.text, 'late']] }, 'a signature stays what the link says that they went through'); }
{ const v = several({ text: 'late', number: '3', sign: 'Ada Lovelace\nM1 2L3 4' });
  assert.deepStrictEqual(unpack(v), { text: 'late', number: '3', sign: 'Ada Lovelace\nM1 2L3 4' }); assert.strictEqual(plain(v), 'late · 3 · Ada Lovelace');
  assert.strictEqual(partOf(v, 'number'), '3'); assert.strictEqual(partOf(v, 'url'), ''); assert.strictEqual(partOf('We arrive late', 'text'), 'We arrive late', 'one answer is its words'); assert.strictEqual(plain('one'), 'one'); }
for (const v of ['We arrive late', '{"text":"typed by a member"}', '', MARK + 'abc', MARK + '{not json', MARK + '[1,2]', MARK + '0123456789abcdef0123456789abcdef']) assert.strictEqual(unpack(v), null, v);
assert.strictEqual(unpack(null), null); assert.deepStrictEqual(unpack(several({ text: 'a', evil: 'x', url: 5 })), { text: 'a' });
assert.ok(same(several({ text: 'a', url: 'b' }), MARK + '{"url": "b", "text": "a"}') && !same('a', 'b') && same(null, ''));

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (text, args) => (await pool.query(text, args)).rows, sql = f => fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'), SITE = 12274, N = Number;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(sql(f)); await q(`SELECT setval('mench.interactions_id_seq', 9000000)`);
    const add = async (by, type, c = {}) => N((await q(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_intent_out => $7, p_value => $8, p_id => $9) AS id`, [SITE, by, type, c.ui ?? null, c.uo ?? null, c.pi ?? null, c.po ?? null, c.v ?? null, c.id ?? null]))[0].id);
    for (const [h, id, kind] of [['Went', ID.WENT, ID.VIEWS], ['ListIntent', ID.LISTED_INTENT, ID.VIEWS], ['Text', ID.TEXT], ['Date', ID.DATE], ['Number', ID.NUMBER], ['Address', ID.URL]]) {
      if (!(await q('SELECT 1 FROM mench.active_entities WHERE id = $1', [id])).length) await add(SITE, ID.ENTITY, { id, v: '@' + h + '\n\n' + h }); if (kind && !(await q('SELECT 1 FROM mench.active_links WHERE entity_in = $1 AND entity_out = $2', [kind, id])).length) await add(SITE, ID.INCLUDE, { ui: kind, uo: id }); }
    const Ann = await add(SITE, ID.ENTITY, { v: '@Ann\n\nAnn' }), Ben = await add(SITE, ID.ENTITY, { v: '@Ben\n\nBen' }), [trip, start, other] = [await add(Ann, ID.INTENT, { v: '#Trip\nWhen do you arrive?' }), await add(Ann, ID.INTENT, { v: '#Start\nYour trip' }), await add(Ann, ID.INTENT, { v: '#Other\nAnother tree' })];
    const went = (who, parts, root = start) => (async () => { const w = written(parts), id = await add(who, ID.WENT, { ui: who, pi: trip, po: root, v: w.value || null }); for (const [list, v] of w.rest) await add(who, ID.LISTED_INTENT, { ui: who, uo: list, pi: trip, po: root, v }); return id; })();
    const a = await went(Ann, { text: 'We "arrive"\nlate', date: '2026-12-31' }), b = await went(Ben, { text: 'On time' }, other), c = await add(Ben, ID.WENT, { ui: Ben, pi: trip, po: start, v: 'one answer' }), d = await went(Ann, { sign: 'Ada\nM1 2', url: 'https://a.example' }, other);
    const said = new Map((await q(`SELECT l.id, ${SAID('l')} AS value FROM mench.active_links l WHERE l.entity_type = ${ID.WENT} ORDER BY l.id`)).map(r => [N(r.id), r.value]));
    assert.deepStrictEqual([a, b, c, d].map(id => unpack(said.get(id)) || said.get(id)), [{ text: 'We "arrive"\nlate', date: '2026-12-31' }, { text: 'On time' }, 'one answer', { url: 'https://a.example', sign: 'Ada\nM1 2' }], 'each member\'s own, of the tree they started');
    const at = AT(Ann, trip, start); assert.deepStrictEqual((await require('../interactions').links(q, at, 'entity_out, value', 'entity_out')).map(r => [N(r.entity_out), r.value]).sort(), [[ID.DATE, '2026-12-31'], [ID.TEXT, 'We "arrive"\nlate']].sort());
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
(process.env.MENCH_TEST_PG ? whole(process.env.MENCH_TEST_PG) : Promise.resolve()).then(() => console.log('answers: all passed'), e => { console.error(e); process.exitCode = 1; });
