// What a member keeps for themselves and finds again on every device (apps/5736774.keeps.js). Run: node apps/5736774.keeps.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), { fits, writes } = require('../tools/standin');
class Say extends Error {} class Refuse extends Error {}
const { REMOVAL } = require('../ids'), { births } = require('./7748583'), named = require('../named'), { changes } = require('./5736774.keeps');
const FIELD = { secondmenuwidth: 1, recentemoji: 2, arenanameshidden: 3, phoneforcalls: 4, multicalendarkept: 5, foldedmenus: 6, foldedspaces: 7, editorcolumnwidths: 8, reviewcolumnskept: 9, canvaslayoutkept: 10, phonestotell: 11, payoutdayskept: 12, payouttagkept: 13, payoutchannelkept: 14, sheetfieldheight: 15 };
const APP = named({ tasks: 'tasks', messages: 'Messages' }), MENU = named({ menu: 'LeftMenu', open: 'LeftMenuViewsOpen', slim: 'LeftMenuViewsMinimized' }), COLUMN = named(births('ReviewColumns')), PMS = named({ every: 'ListingsPMSStatusActiveOrInactive', inactive: 'ListingsPMSStatusInactive' }), LISTED = named({ unlisted: 'ListingsListedUnlisted' });
// a stand-in Mench: links that are written, one in place of another, and taken back. An emoji is the entity of its own number
const faceOf = e => 5000000 + [...e].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 900000, 7);
function world(fields = FIELD, links = []) {
  let id = 100; const faces = new Map();
  const run = async (sql, args) => {
    if (/^BEGIN|^COMMIT|^ROLLBACK|advisory/.test(sql)) return { rows: [] };
    const wrote = writes(sql, args, c => { if (c.replaces) links.find(l => String(l.id) === String(c.replaces)).gone = true; if (Number(c.type) !== REMOVAL) links.push({ ...c, id: ++id, entity_type: c.type }); return id; }); if (wrote) return { rows: wrote };
    return { rows: links.filter(l => !l.gone && fits(sql, args)(l) && (!/!~/.test(sql) || !/^@[0-9]/.test(l.value))).map(l => ({ ...l })) };
  };
  const at = require('./5736774.keeps')({ q: async (sql, args) => (await run(sql, args)).rows, pool: { connect: async () => ({ query: run, release() {} }) }, idsOf: async (q, handles) => Object.fromEntries(handles.map(h => [h.toLowerCase(), fields[h.toLowerCase()]]).filter(x => x[1])),
    tidy: v => /^\+\d{8,15}$/.test(String(v || '').replace(/[\s()-]/g, '')) ? String(v).replace(/[\s()-]/g, '') : '', own: async () => '+16045550100', Say, Refuse,
    emoji: { named: async list => new Map(list.filter(e => e !== '🫥').map(e => { faces.set(faceOf(e), e); return [e, faceOf(e)]; })), faces: async ids => new Map(ids.filter(x => faces.has(x)).map(x => [x, faces.get(x)])) } });
  return { at, links, live: () => links.filter(l => !l.gone), says: () => links.filter(l => !l.gone).map(l => (l.value || '') + (l.num === null || l.num === undefined ? '' : ' ' + l.num)) };
}
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const SITE = { id: 9 }, ME = { id: 5 }, OTHER = { id: 6 };
(async () => {
  await test('which links to write and which to take back: what stands already stays, and another number takes the place of the one before', () => {
    const rows = [{ id: 1, value: '@7', num: 1 }, { id: 2, value: '@8', num: 2 }, { id: 3, value: '@9', num: 0 }];
    assert.deepStrictEqual(changes(rows, [['@8', 2], ['@7', 5], ['@6']]), { add: [{ value: '@7', num: 5, replaces: 1 }, { value: '@6', num: null }], back: [3] }); assert.deepStrictEqual(changes(rows, [['@9'], ['@7', 1], ['@8', 2]]), { add: [], back: [] }); assert.deepStrictEqual(changes([], [['']]), { add: [{ value: null, num: null }], back: [] });
    assert.deepStrictEqual(changes(rows, [['@8', 2], ['@9'], ['@7', 1]], true), { add: [{ value: '@7', num: 1, replaces: 1 }], back: [] }, 'where the newest comes first, one that comes forward is written anew, and the rest stands');
  });
  await test('the width of each menu is kept by its app, and one that is no width is refused', async () => {
    const w = world(); await w.at.keep(SITE, ME, 'widths', { tasks: 260 }); const one = w.live()[0].id; assert.strictEqual((await w.at.keep(SITE, ME, 'widths', { messages: 319.6 })).interactions, 1);
    assert.deepStrictEqual([(await w.at.of(ME)).widths, w.says(), w.live()[0].id], [{ tasks: 260, messages: 320 }, [APP.tasks + ' 260', APP.messages + ' 320'], one], 'a link each, and the first is not touched by the second');
    for (const bad of [{ tasks: 20 }, { tasks: 'wide' }, { other: 300 }]) await assert.rejects(w.at.keep(SITE, ME, 'widths', bad), Say); assert.strictEqual(w.live().length, 2);
  });
  await test('the columns of Editor are as wide as they were drawn, each by its entity, and the ones not touched stay', async () => {
    const w = world(); await w.at.keep(SITE, ME, 'sheet', { 711: 240, 712: 90.4 }); assert.strictEqual((await w.at.keep(SITE, ME, 'sheet', { 711: 300 })).interactions, 1); assert.strictEqual((await w.at.keep(SITE, ME, 'sheet', { 712: 90 })).interactions, 0);
    assert.deepStrictEqual([w.says(), (await w.at.of(ME)).sheet], [['@712 90', '@711 300'], { 711: 300, 712: 90 }]);
    for (const bad of [{ 711: 20 }, { 711: 900 }, { 711: 'wide' }, { Title: 200 }, { 0: 200 }]) await assert.rejects(w.at.keep(SITE, ME, 'sheet', bad), Say);
    await w.at.keep(SITE, ME, 'sheet', Object.fromEntries(Array.from({ length: 210 }, (x, i) => [i + 1, 100]))); assert.strictEqual(w.live().length, 200, 'two hundred at the most');
  });
  await test('the field over a sheet is as high as it was dragged, and one as small as it begins leaves no link', async () => {
    const w = world(); await w.at.keep(SITE, ME, 'field', 412.4); assert.deepStrictEqual([w.says(), (await w.at.of(ME)).field], [[' 412'], 412]);
    for (const small of [0, 68, 'high', 9000]) { await w.at.keep(SITE, ME, 'field', 300); await w.at.keep(SITE, ME, 'field', small); assert.deepStrictEqual([w.live().length, (await w.at.of(ME)).field], [0, undefined]); }
  });
  await test('the menus folded are kept, each beside the left menu open and folded, and the left menu open leaves no link', async () => {
    const w = world(); await w.at.keep(SITE, ME, 'folds', { menu: true, 'tasks.wide': false, 'messages.slim': true, other: true, 'tasks.slim': 'yes' });
    assert.deepStrictEqual([w.says(), (await w.at.of(ME)).folds], [[MENU.menu + ' 1', APP.tasks + ' ' + MENU.open + ' 0', APP.messages + ' ' + MENU.slim + ' 1'], { menu: true, 'tasks.wide': false, 'messages.slim': true }]);
    await w.at.keep(SITE, ME, 'folds', { menu: false }); assert.deepStrictEqual([(await w.at.of(ME)).folds, w.live().length], [undefined, 0]);
  });
  await test('each space folded away is a link to it, 300 at the most, the last ones folded', async () => {
    const w = world(); await w.at.keep(SITE, ME, 'shut', [12, '34', 12, -1, 'x', 1.5]); assert.deepStrictEqual([w.says(), (await w.at.of(ME)).shut], [['@12', '@34'], [12, 34]]); assert.strictEqual((await w.at.keep(SITE, ME, 'shut', [34, 56])).interactions, 2, 'one goes and one comes');
    await w.at.keep(SITE, ME, 'shut', Array.from({ length: 310 }, (x, i) => i + 1)); const has = (await w.at.of(ME)).shut; assert.deepStrictEqual([has.length, Math.min(...has), Math.max(...has)], [300, 11, 310]);
    await w.at.keep(SITE, ME, 'shut', []); assert.strictEqual(w.live().length, 0);
  });
  await test('each emoji used last is a link to its entity, the newest first, 24 at the most, and nothing else is', async () => {
    const w = world(), keep = list => w.at.keep(SITE, ME, 'emoji', list), has = async () => (await w.at.of(ME)).emoji; await keep(['🎉', '😀', '🎉', '<b>', 'word', '🇨🇦', '🫥', '1️⃣']);
    assert.deepStrictEqual([await has(), w.says()[3]], [['🎉', '😀', '🇨🇦', '1️⃣'], '@' + faceOf('🎉')]); assert.deepStrictEqual([(await keep(['🇨🇦', '🎉', '😀', '1️⃣'])).interactions, await has()], [1, ['🇨🇦', '🎉', '😀', '1️⃣']], 'one used again comes first, and nothing else is written');
    await keep(Array.from({ length: 40 }, (x, i) => String.fromCodePoint(0x1F600 + i))); assert.strictEqual((await has()).length, 24);
  });
  await test('the columns of the reviews and the layout of a business model are the entities of their menus', async () => {
    const w = world(); await w.at.keep(SITE, ME, 'columns', ['rating', 'words', 'nothing', 'came']); await w.at.keep(SITE, ME, 'canvas', 'columns'); const { columns, canvas } = await w.at.of(ME);
    assert.deepStrictEqual([columns, canvas, w.says().slice(0, 3)], [['rating', 'words', 'came'], 'columns', [COLUMN.rating + ' 1', COLUMN.words + ' 2', COLUMN.came + ' 3']]); await w.at.keep(SITE, ME, 'canvas', 'canvas'); await w.at.keep(SITE, ME, 'columns', []); assert.deepStrictEqual(await w.at.of(ME), {});
  });
  await test('what was kept as one text is said by a link for each thing, once, and says the same', async () => {
    const old = (field, value, k) => ({ id: k, entity_type: 4230, entity_in: field, entity_out: 5, intent_in: null, intent_out: null, num: null, value }), links = [old(1, 'tasks=260 messages=320', 1), old(2, '🎉 😀', 2), old(3, null, 3), old(4, '+16045550199', 4), old(5, 'pms=inactive listed=unlisted tags=411,412', 5), old(6, 'menu=1 tasks.wide=0', 6), old(7, '12 34', 7), old(8, '712=90 711=300', 8), old(9, 'rating words', 9), old(10, 'columns', 10), old(12, '180', 11), old(15, '420', 12)];
    const w = world(FIELD, links); assert.strictEqual(await w.at.renew(SITE), 10); assert.deepStrictEqual(await w.at.of(ME), { widths: { tasks: 260, messages: 320 }, folds: { menu: true, 'tasks.wide': false }, shut: [12, 34], emoji: ['🎉', '😀'], blind: true, calendar: { pms: 'inactive', listed: 'unlisted', tags: [411, 412] }, sheet: { 711: 300, 712: 90 }, columns: ['rating', 'words'], payoutDays: '180', canvas: 'columns', field: 420 });
    assert.strictEqual((await w.at.phone(ME)).phone, '+16045550199'); assert.ok(w.says().every(v => !v || /^([@+]| \d)/.test(v)), w.says().join(', ')); const n = w.links.length; assert.deepStrictEqual([await w.at.renew(SITE), w.links.length], [0, n]);
  });
  await test('the same again writes nothing, and what is given up leaves no link', async () => {
    const w = world(); assert.strictEqual((await w.at.keep(SITE, ME, 'blind', true)).interactions, 1); assert.strictEqual((await w.at.keep(SITE, ME, 'blind', true)).interactions, 0);
    assert.strictEqual((await w.at.of(ME)).blind, true); assert.strictEqual((await w.at.of(OTHER)).blind, undefined, 'each for themselves');
    await w.at.keep(SITE, ME, 'blind', false); assert.deepStrictEqual([(await w.at.of(ME)).blind, w.live().length], [undefined, 0]);
  });
  await test('what is looked at in Payout Monitor is kept as a link for each: the days by their number, a tag and a channel by their entities, and nothing for what everybody opens on', async () => {
    const w = world(); await w.at.keep(SITE, ME, 'payoutDays', '180'); await w.at.keep(SITE, ME, 'payoutTag', '7892113'); await w.at.keep(SITE, ME, 'payoutChannel', 19976); assert.deepStrictEqual(w.says(), [' 180', '@7892113', '@19976']);
    const { payoutDays, payoutTag, payoutChannel } = await w.at.of(ME); assert.deepStrictEqual([payoutDays, payoutTag, payoutChannel], ['180', '7892113', '19976']); await w.at.keep(SITE, ME, 'payoutDays', 'all'); assert.deepStrictEqual([(await w.at.of(ME)).payoutDays, w.live().length], ['all', 3]);
    for (const [what, given] of [['payoutDays', ''], ['payoutTag', 'North'], ['payoutChannel', '']]) await w.at.keep(SITE, ME, what, given); assert.strictEqual(w.live().length, 0, 'and none for what is no number of an entity');
  });
  await test('what Multi Calendar is narrowed to is kept by the entities of its tags, and its first view leaves no link', async () => {
    const w = world(); await w.at.keep(SITE, ME, 'calendar', { pms: '', listed: 'unlisted', tags: [411, 412, 411, 'x', -3] });
    assert.deepStrictEqual(w.says(), [PMS.every, LISTED.unlisted, '@411', '@412']); assert.deepStrictEqual((await w.at.of(ME)).calendar, { pms: '', listed: 'unlisted', tags: [411, 412] });
    await w.at.keep(SITE, ME, 'calendar', { pms: 'inactive', listed: 'elsewhere' }); assert.deepStrictEqual((await w.at.of(ME)).calendar, { pms: 'inactive', listed: '', tags: [] });
    await w.at.keep(SITE, ME, 'calendar', { pms: 'active', listed: '', tags: [] }); assert.deepStrictEqual([(await w.at.of(ME)).calendar, w.live().length], [undefined, 0]);
  });
  await test('the phone for calls is the one called with last, else the one in the profile, and never comes with the page', async () => {
    const w = world(); assert.strictEqual((await w.at.phone(ME)).phone, '+16045550100');
    await w.at.keep(SITE, ME, 'phone', '+1 (604) 555-0199'); assert.strictEqual((await w.at.phone(ME)).phone, '+16045550199');
    await w.at.keep(SITE, ME, 'phone', 'not a number'); assert.strictEqual((await w.at.phone(ME)).phone, '+16045550199', 'what is no number changes nothing');
    assert.ok(!('phone' in await w.at.of(ME)));
    for (const who of [null, { id: 5, viaKey: 1 }, { id: 5, viaLoop: 1 }]) await assert.rejects(w.at.phone(who), Refuse);
  });
  await test('a Mench without their entities keeps nothing and breaks nothing, and nothing else can be kept', async () => {
    const w = world({}); assert.strictEqual((await w.at.keep(SITE, ME, 'emoji', ['🎉'])).interactions, 0); assert.deepStrictEqual(await w.at.of(ME), {});
    await assert.rejects(world().at.keep(SITE, ME, 'constructor', 1), Say);
  });
  console.log('keeps: ' + passed + ' tests passed');
})();
