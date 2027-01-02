// The names offered as somebody writes in Messages: their own before the rest (apps/3541686.names.js). Run: node apps/3541686.names.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), make = require('./3541686.names'), { fit, fitting, oneList } = make;
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const own = (id, handle, name = handle) => ({ id, handle, name }), names = (...list) => list.map(x => ({ sign: '@', name: x, title: x, cover: '' })), home = (h, t, city = '', parent = '') => ({ h, t, city, parent }), shown = list => list.map(x => (x.home === undefined ? '@' + x.name : x.title)).join(' ');
const FOLK = [own(1, 'Ann'), own(2, 'Nadine', 'Nadine Byrne'), own(3, 'Vera9', 'Véra Lund'), own(4, 'Payman')], PLACES = [own(20, 'CleanKits', 'CLEAN🍁Kits'), own(21, 'HarbourStays', 'Harbour Stays'), own(22, 'HarbourClean', 'Harbour Clean Canada')];

(async () => {
  await test('a name fits by its beginning or by a word in it, whatever its marks and capitals', () => {
    assert.deepStrictEqual([fit(FOLK[1], 'nad'), fit(FOLK[1], 'byr'), fit(FOLK[1], 'nadine'), fit(FOLK[1], 'adi'), fit(FOLK[2], 'vera'), fit(PLACES[0], 'kits'), fit(PLACES[0], 'cleank'), fit(PLACES[2], 'clean can'), fit(FOLK[0], '')], [2, 1, 3, 0, 2, 1, 2, 1, 0]);
    assert.deepStrictEqual(fitting([...FOLK, ...PLACES], 'clean').map(x => x.handle), ['CleanKits', 'HarbourClean'], 'the one that begins so first');
  });
  await test('their own stand first, and homes before them where a number is typed; two of the list stay for everybody else, and nobody stands there twice', () => {
    const of = (typed, more) => shown(oneList({ names: [], own: [], homes: { by: [], more: [] }, typed, most: 8, ...more })), many = n => Array.from({ length: n }, (_, i) => own(50 + i, 'Cl' + i)), homes = n => Array.from({ length: n }, (_, i) => home('S' + i, 'L' + i));
    assert.strictEqual(of('nad', { names: names('Nad', 'NamibianDollar', 'nadine', 'Nada'), own: [FOLK[1]] }), '@Nad @Nadine @NamibianDollar @Nada'); assert.strictEqual(of('5', { names: names('V5'), own: [own(9, 'K5')], homes: { by: [home('S1', '5 Elm'), home('S2', '5 Oak')], more: [] } }), '5 Elm 5 Oak @K5 @V5');
    assert.strictEqual(of('cl', { names: names('Cleo', 'Clay', 'Clio'), own: many(9) }), '@Cl0 @Cl1 @Cl2 @Cl3 @Cl4 @Cl5 @Cleo @Clay'); assert.strictEqual(of('cl', { names: names('Cleo', 'Clay', 'Clio'), own: many(9), homes: { by: homes(9), more: [] } }), '@Cl0 @Cl1 @Cl2 @Cl3 L0 L1 @Cleo @Clay'); assert.strictEqual(of('cl', { own: many(2), homes: { by: homes(3), more: [home('S9', 'Far')] } }), '@Cl0 @Cl1 L0 L1 L2 Far');
  });
  await test('only a member on the site itself is offered their own: not themselves, nor anybody they blocked; homes that are still being read are waited for where there is nothing else to show', async () => {
    const at = (named, o = {}) => make({ homes: { named }, people: async () => FOLK, projects: async () => PLACES, away: async () => new Set([4]), ...o }), none = async () => ({ by: [], more: [] }), ann = own(1, 'Ann'), had = names('Ana', 'Payday');
    assert.strictEqual(shown(await at(none)(ann, had, 'a')), '@Ana @Payday'); assert.strictEqual(shown(await at(none)(ann, [], 'pay')), ''); assert.strictEqual(shown(await at(none)(own(2, 'Nadine'), [], 'ann')), '@Ann'); for (const who of [null, { ...ann, viaKey: 1 }, { ...ann, viaLoop: 1 }]) assert.strictEqual(await at(none)(who, had, 'harb'), had); assert.strictEqual(await at(none)(ann, had, '?'), had);
    const later = ms => () => new Promise(done => setTimeout(done, ms, { by: [home('S1', 'LOFT-5', 'Vancouver', 'LOFTS')], more: [] })), t0 = Date.now(); assert.strictEqual(shown(await at(later(900))(ann, had, 'lo')), '@Ana @Payday'); assert.ok(Date.now() - t0 < 850);
    assert.deepStrictEqual(await at(later(600))(ann, [], 'lo'), [{ sign: '@', name: 'S1', title: 'LOFT-5', cover: '', home: 'LOFTS · Vancouver' }]); assert.strictEqual(shown(await at(async () => { throw new Error('not now'); }, { people: async () => { throw new Error('nor these'); } })(ann, had, 'har')), '@HarbourClean @HarbourStays @Ana @Payday'.replace('@HarbourClean @HarbourStays', '@HarbourStays @HarbourClean'));
  });
  if (!process.exitCode) console.log('names offered in Messages: ' + passed + ' tests passed');
})();
