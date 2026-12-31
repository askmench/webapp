// Stats (apps/33292.js, apps/33292.page.js): what is active, and the two parts that add up to it; beside it what is archived, and what both make. Run: node apps/33292.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), born = require('../born'), { fits, remembers } = require('../tools/standin');
let n = 0; const all = [], test = (name, fn) => all.push([name, fn]);
const LEGEND = { stats: 1, nodes: 2, links: 3, removal: 4, interactions: 5, entities: 6, intents: 7 }, TOTAL = 5, ACTIVE = 20, ARCHIVED = 21, INCLUDE = 30, FOLLOW = 31, MENTION = 32;
const E = (id, handle, name, bio = '', cover = 'far fa-' + handle.toLowerCase()) => ({ id, handle, name, cover, bio }), HELD = [E(1, 'stats', 'Stats'), E(2, 'Nodes', 'Nodes', 'What it is made of.'), E(3, 'Links', 'Links'), E(5, 'Interactions', 'Interactions', 'All that happens.\nMore of it.'), E(6, 'Entities', 'Entities'), E(7, 'Intents', 'Intents'),
  E(20, 'ActiveInteractions', 'Active Interactions', 'What stands today.'), E(21, 'ArchivedInteractions', 'Archived', 'What no longer stands.'), E(40, 'Follows', 'Follows', '', 'fas fa-circle appender_40'), E(41, 'Mentions', 'Mentions'), E(42, 'Views', 'Views')];
// 37 interactions: 3 entities, 4 intents and 10 links that stand, and 20 that are archived
const HELD_NOW = { interactions: 37, entities: 3, intents: 4, links: { 30: 6, 31: 3, 32: 1 } };
/** @param {any} [o] */
function mench({ named = true, now = { ...HELD_NOW } } = {}) {
  const lists = { 1: [ACTIVE, 2, 3, ARCHIVED, 99], 2: [6, 7], 3: [40, 41, 42] }, asked = [], at = { last: 100, now };
  const word = id => { const w = HELD.find(x => x.id === id) || E(id, 'T' + id, 'T' + id); return { id: w.id, handle: w.handle, name: w.name, cover: w.cover, about: w.bio.split('\n')[0] }; };
  // (what is counted is asked in one question, from the one that was counted last)
  const q = async (sql, args) => { if (/json_object_agg/.test(sql)) { asked.push(args[0]); return [{ upto: at.last, since: args[0] ? at.last - args[0] : at.now.interactions, entities: at.now.entities, intents: at.now.intents, links: at.now.links }]; }
    if (/FROM mench\.interactions/.test(sql)) return [{ id: at.last, time: '2026-12-29T06:20:00Z' }]; if (/FROM mench\.active_entities/.test(sql)) return HELD.filter(fits(sql, args)); return []; };
  const kind = (key, id, types) => ({ key, id, types: types.map(t => ({ id: t })) });
  born.idsOf = async () => named ? { activeinteractions: ACTIVE, archivedinteractions: ARCHIVED } : {};
  const it = remembers(q, () => 1000), app = require('./33292')({ LEGEND, q: it.q, legend: async () => ({ statsEvery: 5 }), typesNow: async () => ({ kinds: [kind('follows', 40, [INCLUDE, FOLLOW]), kind('mentions', 41, [MENTION]), kind('views', 42, [])] }), asWord: u => word(u.id), under: async id => (lists[id] || []).map(word) });
  return { app, asked, at, wrote: it.wrote };
}

test('what is active, and the two parts it is made of, nodes and links, each by what it is; everything else is archived, and both make all there are', async () => {
  const s = await mench().app.stats(); assert.deepStrictEqual([s.active, s.archived, s.total].map(x => [x.name, x.about, x.count]), [['Active Interactions', 'What stands today.', 17], ['Archived', 'What no longer stands.', 20], ['Interactions', 'All that happens.', 37]], 'each under the name Mench has for it');
  assert.deepStrictEqual(s.parts.map(p => [p.is, p.name, p.count, p.rows.map(r => [r.is, r.name, r.count])]), [['nodes', 'Nodes', 7, [['entities', 'Entities', 3], ['intents', 'Intents', 4]]], ['links', 'Links', 10, [['follows', 'Follows', 9], ['mentions', 'Mentions', 1], ['views', 'Views', 0]]]]);
  const sum = l => l.reduce((t, x) => t + x.count, 0); assert.strictEqual(sum(s.parts), s.active.count, 'the parts add up to what is active'); assert.strictEqual(s.active.count + s.archived.count, s.total.count); for (const p of s.parts) assert.strictEqual(sum(p.rows), p.count, p.name + ' is what stands under it');
  assert.deepStrictEqual([s.app.name, s.every, s.last.id], ['Stats', 5, '100']);
});
test('a new Mench that has no word for either counts what stands, as interactions', async () => {
  const s = await mench({ named: false }).app.stats(); assert.deepStrictEqual([s.active.name, s.active.count, s.archived, s.parts.map(p => p.is)], ['Interactions', 17, null, ['nodes', 'links']]);
});
test('nothing is counted anew until something was written; then only what came since, while the last count is given at once', async () => {
  const m = mench(); await m.app.stats(); await m.app.stats(); assert.deepStrictEqual(m.asked, [0], 'all of it, once');
  m.at.last = 103; m.at.now.entities = 4; m.wrote(5); const was = await m.app.stats(); assert.strictEqual(was.last.id, '100'); await new Promise(r => setTimeout(r, 5));
  const now = await m.app.stats(); assert.deepStrictEqual([m.asked, now.active.count, now.archived.count, now.total.count, now.parts.map(p => p.count)], [[0, 100], 18, 22, 40, [8, 10]], 'the three since are added to what was counted');
});
test('the page: what is active first, short beside its name what is archived and what both make, then one column, each line with its share of what is active as a bar and in percent', async () => {
  const code = fs.readFileSync(path.join(__dirname, '33292.page.js'), 'utf8'), esc = s => String(s ?? ''), say = (h, t, ...v) => t.replace(/\{\}/g, () => v.shift());
  const draw = new Function('esc', 'n', 'num', 'Tx', 'coverIcon', code.slice(code.indexOf('  const shareOf ='), code.indexOf('  const statShape =')) + '\nreturn statsHtml;')(esc, v => Number(v).toLocaleString('en'), v => 'short ' + v, say, () => '');
  const html = draw(await mench().app.stats()), lines = [...html.matchAll(/<a class="strow( two)?" href="([^"]+)".*?<span class="nm">([^<]+)<.*?<i class="([^"]*)" data-bar="\d+" style="width:([^"]+)">.*?title="([^"]+)">([^<]+)<\/i><b data-n="\d+">([^<]+)<\/b>/g)].map(m => m.slice(1));
  const top = html.slice(html.indexOf('<div class="stall">'), html.indexOf('<section')); assert.ok(top.includes('<b data-n="20">17</b>'), 'the number that is active stands over them, whole');
  assert.strictEqual(top.replace(/<b data-n.*?<\/b>|<[^>]+>/g, ''), 'Active Interactions + short 20 Archived = short 37 Interactions'); assert.deepStrictEqual([...top.matchAll(/data-short="(\d+)" title="([^"]+)"/g)].map(m => m.slice(1)), [['21', '20'], ['5', '37']], 'and each short number says the whole one where the pointer rests');
  assert.deepStrictEqual(lines.map(l => [l[0] ? 2 : 1, l[1], l[6], l[7]]), [[1, '/@Nodes', '41.2%', '7'], [2, '/@Entities', '17.6%', '3'], [2, '/@Intents', '23.5%', '4'], [1, '/@Links', '58.8%', '10'], [2, '/@Follows', '52.9%', '9'], [2, '/@Mentions', '5.9%', '1'], [2, '/@Views', '0.0%', '0']]);
  assert.deepStrictEqual([lines[4][3], lines[4][4], lines[4][5]], ['appender_40', '52.94%', 'Of all 17 active {interactions}'], 'a bar in the color of its kind'); assert.ok(html.includes('<p class="hint">What it is made of.</p>') && !/<details|<button/.test(html), 'nothing to open');
});

(async () => { for (const [name, fn] of all) { try { await fn(); n++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } } console.log(process.exitCode ? 'stats: some tests failed' : 'stats: ' + n + ' tests passed'); })();
