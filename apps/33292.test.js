// Stats (apps/33292.js, apps/33292.page.js): what is active is counted as the tables have it, and everything else as inactive. Run: node apps/33292.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), born = require('../born'), { fits } = require('../tools/standin');
let n = 0; const all = [], test = (name, fn) => all.push([name, fn]);
const LEDGER = { stats: 1, nodes: 2, links: 3, voided: 4, chains: 5, entities: 6, intents: 7, forms: 8, groups: 9, byMembers: 10, mentionOf: 11, placedBy: 12 }, ACTIVE = 20, INACTIVE = 21, INCLUDE = 30, FOLLOW = 31, MENTION = 32, GONE = 33;
const E = (id, handle, name, bio = '') => ({ id, handle, name, cover: 'far fa-' + handle.toLowerCase(), bio }), WORDS = [E(1, 'stats', 'Stats'), E(2, 'RecordNodes', 'Record Nodes'), E(3, 'RecordLinks', 'Record Links'), E(4, 'RecordRemovals', 'Record Removals'), E(5, 'Records', 'Records'), E(6, 'entities', 'Entities'), E(7, 'intents', 'Intents'),
  E(8, 'Forms', 'Forms'), E(9, 'Groups', 'Groups'), E(20, 'ActiveRecords', 'Active Records', 'What holds.\nMore of it.'), E(21, 'InactiveRecords', 'Inactive Records', 'What holds no more.')];
// 3 entities, one of them written twice, and one that was removed; 4 intents, one written three times; 10 links that stand, 5 that were taken back, 2 of a type that is no type any more
const TABLES = { entities: 3, intents: 4, links: { 30: 6, 31: 3, 32: 1 }, chains: { 6: 5, 7: 6, 30: 8, 31: 6, 32: 1, 33: 2, 4: 9 } };
/** @param {any} [o] */
function mench({ named = true, tables = TABLES } = {}) {
  const lists = { 1: [ACTIVE, 2, 3, 4, INACTIVE].filter(id => named || id < 20), 2: [6, 7], 3: [40, 41, 42], 8: [], 9: [] }, asked = []; let last = 100;
  const word = id => { const w = WORDS.find(x => x.id === id) || { id, handle: 'T' + id, name: 'T' + id, cover: '', bio: '' }; return { id: w.id, handle: w.handle, name: w.name, cover: w.cover, about: String(w.bio).split('\n')[0] }; };
  const q = async (sql, args) => { asked.push(sql); if (/json_object_agg/.test(sql)) return [JSON.parse(JSON.stringify(tables))]; if (/FROM mench\.chains/.test(sql)) return [{ id: last, time: '2026-12-29T06:20:00Z' }]; if (/FROM mench\.entities/.test(sql)) return WORDS.filter(fits(sql, args)); return []; };
  const kind = (key, id, types) => ({ key, id, handle: key, name: key, cover: '', about: '', types: types.map(t => ({ id: t, handle: 'T' + t, name: 'T' + t, prefix: null, sign: '', icon: '', about: '' })) });
  const app = require('./33292')({ LEDGER, q, quiet: e => e.message, legend: async () => ({ statsEvery: 5 }), typesNow: async () => ({ kinds: [kind('follows', 40, [INCLUDE, FOLLOW]), kind('mentions', 41, [MENTION]), kind('views', 42, [])] }),
    asWord: u => word(u.id), under: async id => (lists[id] || []).map(word) });
  return { app, asked, moves: () => { last++; } };
}
born.idsOf = async (q, want) => Object.fromEntries(want.map(h => [h.toLowerCase(), WORDS.find(w => w.handle === h)]).filter(x => x[1] && born.on).map(([h, w]) => [h, w.id])); born.on = true;

test('entities, intents and links are counted as their tables have them, and everything else is inactive', async () => {
  const { app } = mench(), s = await app.stats(), part = is => s.sections.find(x => x.is === is);
  assert.deepStrictEqual([s.entities, s.intents, s.links, s.active], [3, 4, 10, 17], 'the rows of the three tables'); assert.deepStrictEqual([s.chains, s.inactive], [37, 20], 'and every other record there ever was');
  assert.deepStrictEqual([s.total.name, s.total.about], ['Active Records', 'What holds.'], 'the number over the page goes by the name Mench has for it');
  assert.deepStrictEqual(part('nodes').items.map(x => [x.is, x.count]), [['entities', 3], ['intents', 4]]); assert.deepStrictEqual([part('nodes').count, part('links').count], [7, 10]);
  assert.deepStrictEqual(s.kinds.map(k => [k.key, k.count, k.types.map(t => t.count)]), [['follows', 9, [6, 3]], ['mentions', 1, [1]], ['views', 0, []]], 'the links of each type are the ones that stand');
  assert.deepStrictEqual(part('inactive').rows.map(r => [r.name, r.count]), [['Entities', 2], ['Intents', 2], ['Record Links', 7], ['Record Removals', 9]], 'an earlier version, what was taken back, and what took it back'); assert.strictEqual(part('inactive').count, 20);
});
test('the parts always add up: of the active, of the inactive, and the two of every record', async () => {
  const s = await mench().app.stats(), sum = l => l.reduce((t, x) => t + x.count, 0);
  assert.strictEqual(sum(s.sections.filter(x => x.is === 'nodes' || x.is === 'links')), s.active); assert.strictEqual(sum(s.kinds), s.links); assert.strictEqual(sum(s.sections.find(x => x.is === 'inactive').rows), s.inactive); assert.strictEqual(s.active + s.inactive, s.chains);
  const { app, asked } = mench(); await app.stats(); assert.strictEqual(asked.filter(x => /count\(\*\)/.test(x) && /mench\.(entities|intents|links|chains)\b/.test(x) && !/WHERE/.test(x)).length, 1, 'all of it is counted in one question: read apart, a link written in between stood in no part');
});
test('the removals are no part of their own once there is one for the inactive; a new Mench without it says them as before', async () => {
  assert.deepStrictEqual((await mench().app.stats()).sections.map(x => x.handle), ['RecordNodes', 'RecordLinks', 'InactiveRecords']);
  born.on = false; try { const s = await mench({ named: false }).app.stats(); assert.deepStrictEqual([s.total.name, s.sections.map(x => x.handle)], ['Records', ['RecordNodes', 'RecordLinks', 'RecordRemovals']]); } finally { born.on = true; }
});
test('nothing is counted anew until something was written, and then the last count is given while it is', async () => {
  const m = mench(), counted = () => m.asked.filter(x => /json_object_agg/.test(x)).length; await m.app.stats(); await m.app.stats(); assert.strictEqual(counted(), 1);
  m.moves(); const was = await m.app.stats(); assert.strictEqual(was.last.id, '100'); await new Promise(r => setImmediate(r)); assert.strictEqual(counted(), 2);
});
test('the page says the active first, each part with its share of them, and the inactive by themselves', async () => {
  const code = fs.readFileSync(path.join(__dirname, '33292.page.js'), 'utf8'), esc = s => String(s ?? ''), ic = () => '', say = (h, t, ...v) => t.replace(/\{\}/g, () => v.shift());
  const draw = new Function('esc', 'n', 'W', 'Hx', 'coverIcon', 'typeIcon', 'icon', 'given', 'urlOf', 'cards', code.slice(code.indexOf('  function statValues('), code.indexOf("  document.addEventListener('click'")) + '\nreturn statsHtml;')(esc, v => Number(v).toLocaleString('en'), k => k, say, ic, ic, ic, () => false, p => '/' + p, h => h);
  const html = draw(await mench().app.stats()), shares = [...html.matchAll(/data-pc="([^"|]+)\|([^"]+)"[^>]*title="([^"]+)">([^<]+)</g)].map(m => m.slice(1)), of = key => shares.find(x => x[0] === key);
  assert.ok(html.includes('<b data-n="active">17</b>') && html.includes('>Active Records</a>') && html.includes('<b data-n="s_21">20</b>'));
  assert.deepStrictEqual(of('i_6'), ['i_6', 'active', 'Of all 17 Active Records', '17.6%']); assert.deepStrictEqual(of('t_30'), ['t_30', 'active', 'Of all 17 Active Records', '35.3%']); assert.strictEqual(of('s_21'), undefined, 'the inactive are no share of the active');
  assert.deepStrictEqual(shares.filter(x => x[1] === 's_21').map(x => [x[0], x[2], x[3]]), [['o_6', 'Of all 20 Inactive Records', '10.0%'], ['o_7', 'Of all 20 Inactive Records', '10.0%'], ['o_3', 'Of all 20 Inactive Records', '35.0%'], ['o_4', 'Of all 20 Inactive Records', '45.0%']]);
});

(async () => { for (const [name, fn] of all) { try { await fn(); n++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } } console.log(process.exitCode ? 'stats: some tests failed' : 'stats: ' + n + ' tests passed'); })();
