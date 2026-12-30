// The whole menu that pulls up from a phone's bar (page/wholemenu.js). What decides is run here on numbers and names; how it
// looks and moves was tried in a browser, by finger, mouse and keyboard, on six sizes of phone. Run: node page/wholemenu.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const page = read('page/wholemenu.js'), server = read('server.js');
const line = name => { const m = new RegExp('^  const ' + name + ' = .*$', 'm').exec(page); assert.ok(m, name + ' is not where it was'); return m[0]; };
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

(async () => {
  await test('typing narrows the entries: a word that opens with it first, then a name that holds it, else as they stood', () => {
    const { wholeFit, wholeBest } = vm.runInNewContext(line('wholeFit') + line('wholeBest') + ';({ wholeFit, wholeBest })');
    const names = ['Search', 'Messages', 'Genie Billing', 'Licenses', 'Listings', 'Domains', 'Omar Haddad'], find = w => wholeBest(names.map(n => ({ n, fit: wholeFit(n, w) })).filter(x => x.fit)).map(x => x.n);
    assert.deepStrictEqual([...find('')], names); assert.deepStrictEqual([...find('li')], ['Licenses', 'Listings', 'Genie Billing']);
    assert.deepStrictEqual([...find('oma')], ['Omar Haddad', 'Domains'], 'a person who is typed for stands under an app whose name happens to hold the letters');
    assert.deepStrictEqual([[...find('bill')], [...find('m')], [...find('zz')]], [['Genie Billing'], ['Messages'], []]);
  });

  await test('a pull ends where it was heading', () => {
    const wholeEnds = vm.runInNewContext(line('wholeEnds') + ';wholeEnds'), up = (at, went = 0) => wholeEnds({ open: false, bar: true, at, went }, 500), down = (at, went = 0, bar = false) => wholeEnds({ open: true, bar, at, went }, 500);
    assert.deepStrictEqual([up(349), up(351), up(480, -.5), up(100, .5)], [true, false, true, false], 'pulled up');
    assert.deepStrictEqual([down(174), down(176), down(20, .5), down(300, -.5), down(20, 0, true), down(8, 0, true)], [true, false, false, true, false, true], 'pulled down');
  });

  await test('a member has it on a phone and nowhere else; a visitor\'s bar stays the button that signs in', () => {
    const can = (ME, w, n = 5) => vm.runInNewContext(line('wholeCan') + ';wholeCan()', { ME, innerWidth: w, $: () => ({ children: { length: n } }) });
    assert.deepStrictEqual([can({ id: 1 }, 390), can({ id: 1 }, 690), can({ id: 1 }, 691), can(null, 390), can({ id: 1 }, 390, 0)], [true, true, false, false, false]);
  });

  await test('the field finds places: apps, people, spaces and listings, then intents, and none of the site\'s own words', async () => {
    const cut = server.slice(server.indexOf('async function placesNamed('), server.indexOf('// The site whose menu is meant'));
    const u = (id, handle, name, more = {}) => ({ id, handle, name, cover: '', ...more }), found = { apps: [{ handle: 'Domains', name: 'Domains', cover: 'far fa-globe', about: 'x', href: '/domains' }],
      entities: [u(1, 'Omar', 'Omar'), u(2, 'CalendarAll', 'All'), u(3, 'S0123456789abcd', 'Harbour Loft', { opens: 'listing' }), u(4, 'FrontDesk', 'Front desk'), u(5, 'PMSAPIKey', 'API Key')], intents: [{ id: 8, hashtag: 'HouseRules', title: 'House rules' }, { id: 7, hashtag: 'AnswerAGuest', title: 'Answer a guest' }, { hashtag: '', title: 'a reply' }] };
    const space = { people: new Set([1, 6]) }, box = { api: { search: async () => found }, spaces: { now: async () => ({ byId: new Map([[4, space]]) }) }, realPeople: async () => ({ human: new Set([1]) }), viewless: async (kind, ids) => new Set(ids.filter(id => id === 7)), calledBy: require('../apps/7697939').calledBy, String, Number };
    const { menuGo, menuFind } = vm.runInNewContext(cut + ';({ menuGo, menuFind })', box), go = JSON.parse(JSON.stringify(await menuGo({}, {}, 'o'))), at = JSON.parse(JSON.stringify(await menuGo({}, {}, '@o'))), lib = JSON.parse(JSON.stringify(await menuFind({}, {}, 'o')));
    assert.deepStrictEqual([go.apps.map(a => a.href), go.entities.map(x => x.handle), go.intents.map(x => x.hashtag)], [['/domains'], ['Omar', 'S0123456789abcd', 'FrontDesk'], ['HouseRules', 'AnswerAGuest']]); assert.strictEqual(go.entities[1].opens, 'listing');
    assert.strictEqual(at.entities.length, 5, 'a leading @ asks for any entity');
    assert.deepStrictEqual(lib.found.map(x => [x.key, x.space, x.view]), [['@Omar', undefined, undefined], ['@FrontDesk', 2, undefined], ['#HouseRules', undefined, undefined], ['#AnswerAGuest', undefined, false]], 'the library of the Left Menu window offers a person, a space and an intent, and no listing; and says which has nothing to open');
  });

  console.log(passed + ' tests of the whole menu on a phone passed.');
})();
