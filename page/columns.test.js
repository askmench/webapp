// A page as wide as the window (page/columns.js, web/styles.css "the width of a page"): where a card is put, what stays where it is as another grows, and that no page
// sets a width of its own. How it looks was tried in a browser, from 360 to 2560 pixels. Run: node page/columns.test.js What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8'), css = read('web/styles.css').replace(/\/\*[\s\S]*?\*\//g, ''), code = read('page/columns.js');
const pages = [...fs.readdirSync(path.join(root, 'page')).map(f => 'page/' + f), ...fs.readdirSync(path.join(root, 'apps')).map(f => 'apps/' + f)].filter(f => /^page\/[a-z]+\.js$|\.page(\.\w+)*\.js$/.test(f)).map(f => ({ f, text: read(f) })), all = pages.map(p => p.text).join('\n');
let passed = 0; const test = (what, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n', e.message); process.exitCode = 1; } };

// a box of cards, each a height, on a page with room for so many columns. What is kept on an element is kept as text, as a browser keeps it
const data = () => new Proxy({}, { set: (t, k, v) => { t[k] = String(v); return true; } }), boxOf = (...children) => ({ dataset: data(), children, get clientWidth() { return wide(say.columns); } });
const card = (high, kind = '', margin = 0) => ({ high, kind, margin, style: {}, dataset: data(), matches(q) { return !!this.kind && q.split(', ').includes('.' + this.kind); }, getBoundingClientRect() { return { height: this.high }; } });
const say = { columns: 3 }, wide = n => 32 + n * 452 - 12 + 90, { lay, cards, duo, columnsOf } = vm.runInNewContext(code + ';({ lay, cards, duo, columnsOf })', { window: {}, document: { querySelectorAll: () => [] }, $: () => null, Math, Array, String, Number, parseFloat,
  getComputedStyle: el => el.children ? { display: say.columns ? 'grid' : 'block', paddingLeft: '16px', paddingRight: '16px', columnGap: '12px', getPropertyValue: k => k === '--least' ? '440px' : '' } : { marginTop: '0px', marginBottom: el.margin + 'px' } });
const at = box => box.children.map(k => k.style.gridArea || '');

test('as many columns as the sheet lays: one more once a card of the least width fits, with the space between, and never none', () => {
  const at = w => columnsOf({ children: [], clientWidth: w }); say.columns = 1; assert.deepStrictEqual([300, 472, 923, 924, 1375, 1376].map(at), [1, 1, 1, 2, 2, 3]);
});
test('each card goes under the shortest column there is, and what belongs to all of them goes over all the columns', () => {
  say.columns = 3; const box = boxOf(card(100), card(300), card(50), card(80), card(40, 'more'), card(20)); lay(box);
  assert.deepStrictEqual(at(box), ['1 / 1 / span 100 / auto', '1 / 2 / span 300 / auto', '1 / 3 / span 50 / auto', '51 / 3 / span 80 / auto', '301 / 1 / span 40 / -1', '341 / 1 / span 20 / auto']); assert.strictEqual(box.dataset.n, '3');
});
test('a card that opens moves what is under it and nothing beside it, and one that comes later goes under the shortest', () => {
  say.columns = 2; const box = boxOf(card(100), card(120), card(60), card(60)); lay(box); assert.deepStrictEqual(box.children.map(k => k.dataset.c), ['0', '1', '0', '1']);
  box.children[0].high = 900; box.children.push(card(10)); lay(box);
  assert.deepStrictEqual(at(box), ['1 / 1 / span 900 / auto', '1 / 2 / span 120 / auto', '901 / 1 / span 60 / auto', '121 / 2 / span 60 / auto', '181 / 2 / span 10 / auto'], 'the third card left its column because the first one grew');
});
test('the space around a card is counted with it, and one that is hidden takes none', () => {
  say.columns = 2; const box = boxOf(card(100, '', 12), card(0), card(30), card(30)); lay(box); assert.deepStrictEqual(at(box), ['1 / 1 / span 112 / auto', '', '1 / 2 / span 30 / auto', '31 / 2 / span 30 / auto']);
});
test('the window changes: with other columns every card is placed anew, and with one, or on a phone, they are a list as ever', () => {
  say.columns = 3; const box = boxOf(card(100), card(100), card(100)); lay(box); say.columns = 2; lay(box); assert.deepStrictEqual(box.children.map(k => k.dataset.c), ['0', '1', '0']);
  for (const none of [1, 0]) { say.columns = 2; lay(box); say.columns = none; lay(box); assert.deepStrictEqual([box.dataset.n, ...at(box), ...box.children.map(k => k.dataset.c)], [undefined, '', '', '', undefined, undefined, undefined]); }
});
test('every page is as wide as the window leaves it beside the menu: no page has a width of its own', () => {
  for (const [, rule] of css.matchAll(/\.shell \{([^}]*)\}/g)) if (/grid-template-columns/.test(rule)) assert.match(rule, /grid-template-columns: (var\(--menu\)|76px) minmax\(0, 1fr\);/, 'the page is held to a width: ' + rule);
  for (const [rule] of css.matchAll(/(?:^|[\s}])(?:body[.\w]*\s)?(?:#main|\.main|\.shell)\s*\{[^}]*\}/g)) assert.ok(!/max-width|[^-]width: \d/.test(rule), rule);
  assert.ok(!/--page\b|body\.(roomy|full)\b/.test(css) && !/'(roomy|full)'/.test(read('page/shell.js')), 'a page of another width');
});
test('the cards of a page are placed as it is drawn, before it is seen, and its kinds have names nothing else has', () => {
  for (const f of ['page/inview.js', 'page/current.js']) assert.match(read(f), /innerHTML = [^;]*; columns\(\);/, f + ' draws a page and leaves its cards where they fall');
  assert.deepStrictEqual([cards('x'), cards('x', 'wide'), duo('a', 'b'), duo('a', 'b', 'who')], ['<div class="cards">x</div>', '<div class="cards cards-wide">x</div>', '<div class="duo"><div>a</div><div>b</div></div>', '<div class="duo duo-who"><div>a</div><div>b</div></div>']);
});
test('each list the sheet lays side by side is one a page draws, and each lies as one column on a phone', () => {
  const rule = /:is\(([^{]*)\) \{ display: grid; grid-template-columns: repeat\(auto-fill, minmax\(min\(100%, var\(--least/.exec(css); assert.ok(rule);
  const lists = rule[1].replace(/:not\([^)]*\)/g, '').split(', ').map(x => x.slice(1)); assert.ok(lists.length > 9);
  for (const l of lists) assert.ok(new RegExp('class="(?:[\\w -]* )?' + l + '[ "]').test(all), 'no page draws a list .' + l);
  const phone = css.slice(css.lastIndexOf('@media (max-width: 690px) { .cards')); for (const l of lists) assert.ok(phone.includes('.' + l), '.' + l + ' keeps its lines between columns on a phone');
});
console.log(passed + ' tests passed');
