// What a member keeps for themselves and finds again on every device (apps/5736774.keeps.js). Run: node apps/5736774.keeps.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), { fits, writes } = require('../tools/standin');
class Say extends Error {} class Refuse extends Error {}
const FIELD = { secondmenuwidth: 1, recentemoji: 2, arenanameshidden: 3, phoneforcalls: 4, multicalendarkept: 5, foldedmenus: 6, foldedspaces: 7, editorcolumnwidths: 8, payoutdayskept: 9, payouttagkept: 10, payoutchannelkept: 11, sheetfieldheight: 12 };
// a stand-in Mench: links that are written and taken back, and never changed
function world(fields = FIELD) {
  const links = []; let id = 100;
  const run = async (sql, args) => {
    if (/^BEGIN|^COMMIT|^ROLLBACK|advisory/.test(sql)) return { rows: [] };
    const wrote = writes(sql, args, c => { if (c.replaces) links.find(l => l.id === c.replaces).gone = true; else links.push({ id: ++id, ...c }); return id; }); if (wrote) return { rows: wrote };
    return { rows: links.filter(l => !l.gone && fits(sql, args)(l)).map(l => ({ ...l })) };
  };
  const at = require('./5736774.keeps')({ q: async (sql, args) => (await run(sql, args)).rows, pool: { connect: async () => ({ query: run, release() {} }) }, idsOf: async (q, handles) => Object.fromEntries(handles.map(h => [h.toLowerCase(), fields[h.toLowerCase()]]).filter(x => x[1])),
    tidy: v => /^\+\d{8,15}$/.test(String(v || '').replace(/[\s()-]/g, '')) ? String(v).replace(/[\s()-]/g, '') : '', own: async () => '+16045550100', Say, Refuse });
  return { at, links, live: () => links.filter(l => !l.gone) };
}
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const SITE = { id: 9 }, ME = { id: 5 }, OTHER = { id: 6 };
(async () => {
  await test('the width of each menu is kept beside the others, and one that is no width is refused', async () => {
    const w = world(); await w.at.keep(SITE, ME, 'widths', { tasks: 260 }); await w.at.keep(SITE, ME, 'widths', { messages: 319.6 });
    assert.deepStrictEqual((await w.at.of(ME)).widths, { tasks: 260, messages: 320 }); assert.strictEqual(w.live()[0].value, 'tasks=260 messages=320');
    for (const bad of [{ tasks: 20 }, { tasks: 'wide' }, { other: 300 }]) await assert.rejects(w.at.keep(SITE, ME, 'widths', bad), Say);
    assert.strictEqual(w.live().length, 1, 'one link, whatever was tried');
  });
  await test('the columns of Editor are as wide as they were drawn, each by its entity, and the ones not touched stay', async () => {
    const w = world(); await w.at.keep(SITE, ME, 'sheet', { 711: 240, 712: 90.4 }); await w.at.keep(SITE, ME, 'sheet', { 711: 300 });
    assert.deepStrictEqual([w.live()[0].value, (await w.at.of(ME)).sheet], ['712=90 711=300', { 711: 300, 712: 90 }]);
    for (const bad of [{ 711: 20 }, { 711: 900 }, { 711: 'wide' }, { Title: 200 }, { 0: 200 }]) await assert.rejects(w.at.keep(SITE, ME, 'sheet', bad), Say);
    await w.at.keep(SITE, ME, 'sheet', Object.fromEntries(Array.from({ length: 210 }, (x, i) => [i + 1, 100]))); assert.strictEqual(w.live()[0].value.split(' ').length, 200, 'the last 200 that were drawn');
  });
  await test('the field over a sheet is as high as it was dragged, and one as small as it begins leaves no link', async () => {
    const w = world(); await w.at.keep(SITE, ME, 'field', 412.4); assert.deepStrictEqual([w.live()[0].value, (await w.at.of(ME)).field], ['412', 412]);
    for (const small of [0, 68, 'high', 9000]) { await w.at.keep(SITE, ME, 'field', 300); await w.at.keep(SITE, ME, 'field', small); assert.deepStrictEqual([w.live().length, (await w.at.of(ME)).field], [0, undefined]); }
  });
  await test('the menus folded are kept, each beside the left menu open and folded, and the left menu open leaves no link', async () => {
    const w = world(); await w.at.keep(SITE, ME, 'folds', { menu: true, 'tasks.wide': false, 'messages.slim': true, other: true, 'tasks.slim': 'yes' });
    assert.strictEqual(w.live()[0].value, 'menu=1 tasks.wide=0 messages.slim=1'); assert.deepStrictEqual((await w.at.of(ME)).folds, { menu: true, 'tasks.wide': false, 'messages.slim': true });
    await w.at.keep(SITE, ME, 'folds', { menu: false }); assert.deepStrictEqual([(await w.at.of(ME)).folds, w.live().length], [undefined, 0]);
  });
  await test('the spaces folded away are kept by their ids, 300 at the most, the last ones folded', async () => {
    const w = world(); await w.at.keep(SITE, ME, 'shut', [12, '34', 12, -1, 'x', 1.5]); assert.deepStrictEqual([w.live()[0].value, (await w.at.of(ME)).shut], ['12 34', [12, 34]]);
    await w.at.keep(SITE, ME, 'shut', Array.from({ length: 310 }, (x, i) => i + 1)); const has = (await w.at.of(ME)).shut; assert.deepStrictEqual([has.length, has[0], has[299]], [300, 11, 310]);
    await w.at.keep(SITE, ME, 'shut', []); assert.strictEqual(w.live().length, 0);
  });
  await test('the emoji used last are kept once each, 24 at the most, and nothing else is', async () => {
    const w = world(); await w.at.keep(SITE, ME, 'emoji', ['🎉', '😀', '🎉', '<b>', 'word', '🇨🇦', '1️⃣']);
    assert.deepStrictEqual((await w.at.of(ME)).emoji, ['🎉', '😀', '🇨🇦', '1️⃣']);
    await w.at.keep(SITE, ME, 'emoji', Array.from({ length: 40 }, (x, i) => String.fromCodePoint(0x1F600 + i))); assert.strictEqual((await w.at.of(ME)).emoji.length, 24);
  });
  await test('the same again writes nothing, and what is given up leaves no link', async () => {
    const w = world(); assert.strictEqual((await w.at.keep(SITE, ME, 'blind', true)).interactions, 1); assert.strictEqual((await w.at.keep(SITE, ME, 'blind', true)).interactions, 0);
    assert.strictEqual((await w.at.of(ME)).blind, true); assert.strictEqual((await w.at.of(OTHER)).blind, undefined, 'each for themselves');
    await w.at.keep(SITE, ME, 'blind', false); assert.deepStrictEqual([(await w.at.of(ME)).blind, w.live().length], [undefined, 0]);
  });
  await test('what is looked at in Payout Monitor is kept as a link for each: the days as they are said, a tag and a channel by their entities, and nothing for what everybody opens on', async () => {
    const w = world(); await w.at.keep(SITE, ME, 'payoutDays', '180'); await w.at.keep(SITE, ME, 'payoutTag', '7892113'); await w.at.keep(SITE, ME, 'payoutChannel', 19976); assert.deepStrictEqual(w.live().map(l => l.value), ['180', '@7892113', '@19976']);
    const { payoutDays, payoutTag, payoutChannel } = await w.at.of(ME); assert.deepStrictEqual([payoutDays, payoutTag, payoutChannel], ['180', '7892113', '19976']); await w.at.keep(SITE, ME, 'payoutDays', 'all'); assert.strictEqual((await w.at.of(ME)).payoutDays, 'all');
    for (const [what, given] of [['payoutDays', ''], ['payoutTag', 'North'], ['payoutChannel', '']]) await w.at.keep(SITE, ME, what, given); assert.strictEqual(w.live().length, 0, 'and none for what is no number of an entity');
  });
  await test('what Multi Calendar is narrowed to is kept by the entities of its tags, and its first view leaves no link', async () => {
    const w = world(); await w.at.keep(SITE, ME, 'calendar', { pms: '', listed: 'unlisted', tags: [411, 412, 411, 'x', -3] });
    assert.strictEqual(w.live()[0].value, 'pms= listed=unlisted tags=411,412'); assert.deepStrictEqual((await w.at.of(ME)).calendar, { pms: '', listed: 'unlisted', tags: [411, 412] });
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
