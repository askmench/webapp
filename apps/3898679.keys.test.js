// The keys of a keyboard that open something (apps/3898679.keys.js, page/begin.js). Run: node apps/3898679.keys.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), keys = require('./3898679.keys'), { fits } = require('../tools/standin');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), begin = read('page/begin.js'), shell = read('page/shell.js');
const from = begin.indexOf("  document.addEventListener('keydown', e => {\n    if (busy() || e.altKey"), code = begin.slice(from, begin.indexOf('\n  });', from) + 6);

// a page with what Mench says of its keys: what one press of `key` does there
const KEYS = [{ keys: ['n'], born: 'newidea', to: 'new:intent' }, { keys: ['u'], born: 'newsource', to: 'new:entity' }, { keys: ['s', 'cmd+k'], born: 'search', to: '/search' }, { keys: ['/'], born: 'apps', to: '/marketplace' }, { keys: ['t'], born: 'tasks', to: '/tasks' }];
function press(key, { all = KEYS, me = true, makes = true, typing = '', view = 'home', line = false, dialog = false, ...held } = {}) {
  const did = [], on = {}, box = line ? { focus: () => did.push('its line'), select() {} } : null, e = { key, metaKey: false, ctrlKey: false, altKey: false, repeat: false, preventDefault: () => { e.kept = true; }, ...held };
  new Function('document', 'busy', 'LEGEND', 'ME', '$', 'composer', 'late', 'route', 'APP_VIEWS', 'overOf', 'go', code)({ addEventListener: (k, f) => { on[k] = f; }, activeElement: { tagName: typing || 'BODY' } }, () => dialog, { keys: all }, me ? { id: 1 } : null,
    id => (id === 'memberbtn' ? (makes === null ? null : { hidden: !makes }) : { querySelector: () => box }), () => did.push('New'), what => did.push(what), () => [view], { explore: 'Search', apps: 'apps', skills: 'Skills' }, v => (v === 'skills' ? 'apps' : ''), to => did.push(to));
  on.keydown(e); return [did.join(), !!e.kept];
}
(async () => {
  await test('a link says its keys as a person writes them', () => {
    for (const [value, is] of [['N', ['n']], ['S, Cmd+K', ['s', 'cmd+k']], ['ctrl + k', ['cmd+k']], ['\u2318+J', ['cmd+j']], ['/', ['/']], [',', [',']], ['?', ['?']], ['\u00c9', ['\u00e9']], ['', []], [null, []], ['Enter', []], ['N N', []], ['s,S , s', ['s']]]) assert.deepStrictEqual(keys.keysIn(value), is, String(value));
    for (const k of ['A', 'C', 'V', 'X', 'Z']) assert.deepStrictEqual(keys.keysIn('Cmd+' + k), [], 'copying and undoing are the reader\'s own');
  });
  await test('what stands under @KeyboardKeys opens, in its order, and a key two of them say opens the first', async () => {
    const names = { 1: 'KeyboardKeys', 7: 'Search', 8: 'NewIdea', 9: 'Crew' }, links = [[8, 1, 'N'], [7, 2, 'S, Cmd+K, N'], [9, 3, ''], [9, 4, 'C']].map(([entity_out, num, value], i) => ({ id: 50 + i, type: 4230, entity_in: 1, entity_out, intent_in: null, intent_out: null, num, value }));
    const q = async (sql, p = []) => (/AS born, c\.id/.test(sql) ? [{ id: 1, born: 'keyboardkeys', live: true }] : /FROM mench\.active_links/.test(sql) ? links.filter(fits(sql, p, 'l')).map(l => ({ handle: names[l.entity_out], born: names[l.entity_out].toLowerCase(), value: l.value })) : []);
    require('../born').forget(); assert.deepStrictEqual(await keys.of(q), [{ keys: ['n'], born: 'newidea', handle: 'NewIdea' }, { keys: ['s', 'cmd+k'], born: 'search', handle: 'Search' }, { keys: ['c'], born: 'crew', handle: 'Crew' }]);
  });
  await test('each key opens what it did when it was typed in the code, and any other that Mench names', () => {
    assert.ok(from > 0, 'the page hears no key'); assert.deepStrictEqual([press('n'), press('N', { shiftKey: true }), press('u'), press('s'), press('/'), press('t')], [['New', true], ['New', true], ['newEntity', true], ['/search', true], ['/marketplace', true], ['/tasks', true]]);
    assert.deepStrictEqual([press('k', { metaKey: true }), press('k', { ctrlKey: true, typing: 'TEXTAREA' }), press('k')], [['/search', true], ['/search', true], ['', false]], 'with Cmd or Ctrl it is heard while something is typed too');
    assert.deepStrictEqual([press('s', { view: 'explore', line: true }), press('/', { view: 'apps', line: true }), press('/', { view: 'skills', line: true }), press('/', { view: 'explore', line: true })], [['its line', true], ['its line', true], ['its line', true], ['/marketplace', true]], 'a page that is open already gives its line of search');
  });
  await test('it is not heard where somebody types, over a window, with another key held, or by who has no such button; one held down opens once', () => {
    assert.deepStrictEqual(['INPUT', 'TEXTAREA', 'SELECT'].map(typing => press('n', { typing })), [['', false], ['', false], ['', false]]); assert.deepStrictEqual([press('n', { dialog: true }), press('n', { altKey: true }), press('n', { metaKey: true })], [['', false], ['', false], ['', false]]);
    assert.deepStrictEqual([press('n', { me: false }), press('u', { me: false }), press('u', { makes: false }), press('u', { makes: null }), press('s', { me: false })], [['', false], ['', false], ['', false], ['', false], ['/search', true]]); assert.deepStrictEqual(press('n', { repeat: true }), ['', true]);
  });
  await test('taken off Mench, a key opens nothing; and a button says the key Mench has for it', () => {
    assert.deepStrictEqual(press('n', { all: [] }), ['', false]); const at = shell.indexOf('  const keySaid = '), said = all => new Function('LEGEND', shell.slice(at, shell.indexOf('\n', at)) + '\nreturn keySaid;')({ keys: all });
    assert.deepStrictEqual([said(KEYS)('newidea'), said(KEYS)('search'), said(KEYS)('feed'), said([{ keys: ['cmd+j'], born: 'newidea' }])('newidea')], [' (N)', ' (S)', '', '']);
    for (const f of ['page/lists.js', 'page/begin.js', 'page/shell.js']) assert.ok(!/e\.key(\.toLowerCase\(\))? === '[a-zA-Z/]'|'(\s*\([A-Z]\))'/.test(read(f).replace(/\/\/.*$/gm, '')), f + ' types a key of its own');
  });
  console.log('keys: ' + passed + ' tests passed');
})();
