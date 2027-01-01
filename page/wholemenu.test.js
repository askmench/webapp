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

  // the strip of a phone's bar: `n` entries of `wide` pixels with room for `room`, moved by `at`; the cog behind them is no link
  const strip = (n, wide, room, at = 0) => ({ clientWidth: room, querySelectorAll: q => (q === 'a' ? Array.from({ length: n }, (_, i) => ({ offsetLeft: i * wide - at, offsetWidth: wide })) : []) });
  await test('it is there where the bar cannot show every entry at once, and only there', () => {
    const can = s => vm.runInNewContext(line('wholeCan') + ';wholeCan()', { $: id => (id === 'tabstrip' ? s : null) });
    assert.deepStrictEqual([strip(4, 56, 279), strip(6, 46, 298), strip(7, 46, 298), strip(15, 46, 298)].map(can), [false, false, true, true], 'four and six fit, where the cog behind six is cut; of seven the last is cut');
    assert.deepStrictEqual([strip(7, 54, 376), strip(15, 46, 298, 200), strip(7, 46, 298, 24)].map(can), [false, true, true], 'the same seven fit on a wider phone; and a strip that was moved holds as many as before');
    assert.deepStrictEqual([null, strip(0, 0, 0), strip(15, 0, 0)].map(can), [false, false, false], 'a visitor, whose bar is the button that signs in; a menu with nothing in it; a window in which the bar is not drawn');
  });

  await test('the handle comes and goes with it, as the menu is drawn and as the window changes; and what was up goes with it', () => {
    const heard = {}, els = { tabstrip: strip(4, 56, 279), tabbar: { before: h => { els[h.id] = h; } } }, made = () => ({ setAttribute() {}, remove() { delete els[this.id]; } });
    const box = vm.createContext({ $: id => els[id] || null, Tx: (k, t) => t, window: {}, document: { addEventListener() {}, createElement: made }, addEventListener: (k, f) => { heard[k] = f; } });
    vm.runInContext(page + '\n;let drawn = 0; wholeDraw = () => { drawn++; }; wholeSet = on => { whole.open = on; wholeHandle(); }; this.is = () => [!!$(\'tabpull\'), whole.open, drawn];', box); const is = () => [...box.is()];
    box.wholeHandle(); assert.deepStrictEqual(is(), [false, false, 0], 'four entries'); els.tabstrip = strip(7, 46, 298); box.wholeHandle(); assert.deepStrictEqual(is(), [true, false, 0], 'a menu drawn with seven');
    box.wholeSet(true); assert.deepStrictEqual(is(), [true, true, 1]); heard.resize(); assert.deepStrictEqual(is(), [true, true, 1], 'the keys of a phone make the window lower: it stays as it is');
    els.tabstrip = strip(7, 54, 376); heard.resize(); assert.deepStrictEqual(is(), [false, false, 1], 'the phone is turned, and all seven fit'); els.tabstrip = strip(7, 46, 298); heard.resize(); assert.deepStrictEqual(is(), [true, false, 1], 'and turned back');
  });

  await test('a pin stands in it with its plus, as in the menu of a wide window, narrowed or not; an app stands alone', () => {
    const made = (name, pin) => ({ outerHTML: '<a href="/' + name + '"><span>' + name + '</span></a>', lastElementChild: { textContent: name }, getAttribute: () => '/' + name, nextElementSibling: pin ? { matches: q => q === '.nplus', outerHTML: '[+' + name + ']' } : { matches: () => false } });
    const nav = [made('Tasks'), made('HouseRules', true), made('Omar', true)], els = { nav: { querySelectorAll: () => nav }, mslist: { scrollTop: 0, querySelector: () => null, classList: { toggle() {} } }, msheet: { querySelector: () => ({}) }, msfind: { value: '' } };
    const box = vm.createContext({ $: id => els[id] || null, Hx: (k, t) => t, Tx: (k, t) => t, esc: String, icon: () => '', searchAt: () => '', menuMay: () => true, menuPaint() {}, window: {}, document: { addEventListener() {} }, addEventListener() {}, setTimeout }); vm.runInContext(page, box);
    const grid = word => { els.msfind.value = word; box.wholeDraw(); return (/<div class="msgrid">(.*?)<\/div>(?=<div class="msfound">|$)/.exec(els.mslist.innerHTML) || [])[1]; };
    assert.strictEqual(grid(''), '<a href="/Tasks"><span>Tasks</span></a><div class="mspin"><a href="/HouseRules"><span>House<wbr>Rules</span></a>[+HouseRules]</div><div class="mspin"><a href="/Omar"><span>Omar</span></a>[+Omar]</div>');
    assert.strictEqual(grid('om'), '<div class="mspin"><a href="/Omar"><span>Omar</span></a>[+Omar]</div>');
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
