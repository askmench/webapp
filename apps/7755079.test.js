// Tests for apps/7755079.js: Unicode's list, the entities made of it, and what is read back. Run: node apps/7755079.test.js
'use strict';
const assert = require('assert');
const Module = require('module'), load = Module._load, writes = []; let world = null;
Module._load = function (name, ...rest) { return name === '../registry' ? { write: async (pool, o) => { writes.push(o); world.take(o); return { entities: o.entities.length }; } } : load.call(this, name, ...rest); };
const emojiOf = require('./7755079'), { parse, handleOf, places } = emojiOf, { MENUS } = require('./7748583');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.stack); process.exitCode = 1; } };
const LINES = `# group: Smileys & Emotion
# subgroup: face-smiling
1F600 ; fully-qualified # 😀 E1.0 grinning face
1FAEB ; fully-qualified # 🫫 E18.0 cracking face
263A FE0F ; fully-qualified # ☺️ E0.6 smiling face
263A ; unqualified # ☺ E0.6 smiling face
# group: People & Body
1F44B ; fully-qualified # 👋 E0.6 waving hand
1F44B 1F3FB ; fully-qualified # 👋🏻 E1.0 waving hand: light skin tone
# group: Component
1F3FB ; component # 🏻 E1.0 light skin tone
# group: Symbols
0023 FE0F 20E3 ; fully-qualified # #️⃣ E0.6 keycap: #
# group: Flags
1F1E8 1F1EE ; fully-qualified # 🇨🇮 E2.0 flag: Côte d’Ivoire
`;
// a list long enough to be Unicode's: the lines above, and a thousand made up in Objects
const LONG = LINES + '# group: Objects\n' + Array.from({ length: 1000 }, (_, i) => (0x20000 + i).toString(16).toUpperCase() + ' ; fully-qualified # ' + String.fromCodePoint(0x20000 + i) + ' E1.0 thing ' + i).join('\n');
const GROUPS = Object.entries(MENUS.EmojiGroups).filter(([k]) => k !== '_').map(([key, h], i) => ({ key, h: h.toLowerCase(), id: 100 + i }));
// a Mench of its own: what stands under each group, and every handle it ever held
function listed(held = [], ever = []) {
  const w = { links: held, ever: new Set([...ever, ...held.map(l => l.handle)].map(h => '@' + h.toLowerCase())), asked: [] };
  w.take = o => { for (const e of o.entities) { w.ever.add('@' + e.handle.toLowerCase()); const [at, num, edition] = e.under[0]; w.links.push({ at: GROUPS.find(g => g.h === at.toLowerCase()).id, num, edition, cover: e.cover, name: e.name, bio: e.bio, handle: e.handle }); } };
  w.q = async (sql, args) => /LEFT JOIN mench\.active_entities u ON u\.id = c\.id/.test(sql) ? GROUPS.filter(g => args[0].includes('@' + g.h)).map(g => ({ born: g.h, id: g.id, live: true }))
    : /SELECT DISTINCT/.test(sql) ? args[0].filter(h => w.ever.has(h)).map(h => ({ h })) : /FROM mench\.active_links l/.test(sql) ? [...w.links].sort((a, b) => a.at - b.at || a.num - b.num) : [];
  w.fetch = async url => { w.asked.push(url); return { ok: !w.down, status: w.down || 200, text: async () => /emoji-test/.test(url) ? LONG : JSON.stringify(/derived/.test(url) ? { annotationsDerived: { annotations: { '🇨🇮': { default: ['flag'] } } } } : { annotations: { annotations: { '😀': { default: ['face', 'grin'] }, '☺': { default: ['relaxed'] }, '🫫': { default: ['breaking'] } } } }) }; };
  require('../born').forget(); world = w; writes.length = 0; return Object.assign(w, emojiOf({ q: w.q, pool: {}, fetch: w.fetch }));
}

(async () => {
  await test('the list is read whole, without skin tones, parts and spellings that are not to be typed', () => {
    assert.deepStrictEqual(parse(LINES).map(e => [e.emoji, e.group, e.edition, e.name]), [['😀', 'Smileys & Emotion', '1.0', 'grinning face'], ['🫫', 'Smileys & Emotion', '18.0', 'cracking face'], ['☺️', 'Smileys & Emotion', '0.6', 'smiling face'], ['👋', 'People & Body', '0.6', 'waving hand'], ['#️⃣', 'Symbols', '0.6', 'keycap: #'], ['🇨🇮', 'Flags', '2.0', 'flag: Côte d’Ivoire']]);
    assert.deepStrictEqual(['flag: Côte d’Ivoire', 'keycap: #', 'keycap: *', 'keycap: 10', 'A button (blood type)', 'man: beard'].map(handleOf), ['EmojiFlagCoteDIvoire', 'EmojiKeycapNumberSign', 'EmojiKeycapAsterisk', 'EmojiKeycap10', 'EmojiAButtonBloodType', 'EmojiManBeard']);
  });
  await test('a new one stands between the two it stands between in the list', () => {
    assert.deepStrictEqual(places([{}, {}, {}]), [100, 200, 300]); assert.deepStrictEqual(places([{ num: 100 }, {}, {}, {}, { num: 200 }, {}]), [100, 125, 150, 175, 200, 300]); assert.deepStrictEqual(places([{}, { num: 100 }]), [50, 100]);
    assert.deepStrictEqual(places([{ num: 100 }, {}, { num: 101 }]), [100, 101, 101], 'and beside the next where there is no room');
  });
  await test('a Mench that holds none is given all of them, each under its group with its words; and the day after nothing is written, and only the list is read', async () => {
    const w = listed(), added = await w.look({ site: { id: 1 }, creator: 7 }); assert.strictEqual(added.length, 1006); assert.strictEqual(writes.length, 5, 'group by group'); assert.ok(writes.every(o => o.domain === 1 && o.creator === 7));
    const smile = w.links.find(l => l.cover === '☺️'); assert.deepStrictEqual([smile.name, smile.num, smile.edition, smile.handle], ['Smiling face', 300, '0.6', 'EmojiSmilingFace']); assert.ok(/^relaxed/.test(smile.bio));
    w.asked.length = 0; writes.length = 0; assert.deepStrictEqual(await w.look({ site: { id: 1 }, creator: 7 }), []); assert.strictEqual(writes.length, 0); assert.strictEqual(w.asked.length, 1);
    const all = JSON.parse(await w.json()); assert.deepStrictEqual(all.map(g => [g.g, g.e.length]), [['Smileys & Emotion', 3], ['People & Body', 1], ['Symbols', 1], ['Flags', 1]], 'what is no emoji is not offered'); assert.deepStrictEqual(all[0].e[1], ['🫫', 'Cracking face', 'breaking', '18.0']);
  });
  await test('the new one of a new edition is written, where it belongs; one that was taken out on Mench stays out', async () => {
    const w = listed(); await w.look({ site: { id: 1 } }); w.links = w.links.filter(l => l.cover !== '👋' && l.cover !== '🫫'); w.ever.delete('@emojicrackingface'); writes.length = 0;
    assert.deepStrictEqual(await w.look({ site: { id: 1 } }), [{ emoji: '🫫', name: 'cracking face' }]); assert.deepStrictEqual(writes.map(o => o.entities.map(e => [e.handle, e.under])), [[['EmojiCrackingFace', [['EmojiGroupsSmileysEmotion', 200, '18.0']]]]]);
    writes.length = 0; assert.deepStrictEqual(await w.look({ site: { id: 1 } }), []); assert.strictEqual(writes.length, 0);
  });
  await test('a list that cannot be read, or is not whole, writes nothing and says so', async () => {
    const w = listed(); w.down = 503; await assert.rejects(() => w.look({ site: { id: 1 } }), /www\.unicode\.org answered 503/); w.down = 0; w.fetch = null;
    await assert.rejects(() => emojiOf({ q: w.q, pool: {}, fetch: async () => ({ ok: true, text: async () => LINES }) }).look({ site: { id: 1 } }), /the list holds 6 emoji/); assert.strictEqual(writes.length, 0);
  });
  await test('what is placed in a group and is no emoji, or could be read as HTML, is not sent', async () => {
    const w = listed([['far fa-house', 'a'], ['https://x.org/a.png', 'b'], ['<b>😀</b>', 'c'], ['🏠', 'EmojiHouse']].map(([cover, handle], i) => ({ at: 100, num: i + 1, edition: '1.0', cover, name: 'House', bio: 'Home, Building', handle })));
    assert.deepStrictEqual(JSON.parse(await w.json()), [{ g: 'Smileys & Emotion', e: [['🏠', 'House', 'home building', '1.0']] }]);
  });
  console.log('emoji: ' + passed + ' tests passed');
})();
