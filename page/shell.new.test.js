// https://mench.com/@3904759 Left Menu
// The two buttons under the left menu, New and New Entity, and the plus at the foot of a phone: who has them. The function that draws the menu is run here on boxes that only keep what is written into them.
// Run: node page/shell.new.test.js      What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), shell = read('shell.js'), from = shell.indexOf('  function menuDraw(name) {'), code = shell.slice(from, shell.indexOf("  // On a site's home page its background", from)), rights = /const mayAll = [^\n]+/.exec(read('start.js'))[0];
assert.ok(from > 0 && code.length > 1000, 'the function that draws the menu is not where it was');
const PINS = [{ pin: 'intent', hashtag: 'HouseRules', name: '#HouseRules', href: '/HouseRules' }, { pin: 'entity', handle: 'Deck', name: 'Deck', app: 'Tasks', by: 'Tasks', href: '/tasks/@Deck' }, { born: 'search', name: 'Search', handle: 'Search', href: '/search' }];
const LIST = [{ born: 'search', name: 'Search', href: '/search', page: true, cover: '', says: {} }, { born: 'newidea', name: 'New', cover: '', says: { button: true } }, { born: 'login', name: 'Log In', href: '/login', cover: '', says: { button: true, visitor: true } }, { born: 'newsource', name: 'New Entity', gated: 'newsource', cover: '', says: { button: true, admin: true } }];

// what somebody is drawn: { big: the name on the button under the menu, or '' where there is none, opens: whether it opens the writing window, plus: the plus of a phone, bar: how many entries its bar has, second: New Entity }
function drawn(me) {
  const boxes = {}, box = id => boxes[id] || (boxes[id] = { innerHTML: '', hidden: false, on: new Set(), classList: { toggle() {} }, setAttribute() {}, toggleAttribute(k, v) { this.on[v ? 'add' : 'delete'](k); }, after() {}, querySelector: () => null });
  const has = { ME: me, LEGEND: { leftMenu: LIST, phoneBar: ['menu', 'profile', 'button'] }, SITE: { name: 'MENCH' }, APP_VIEWS: {}, TAB_OF: {}, WIDE: new Set(), FULL: new Set(), SHEETS: new Set(), BARE: new Set(), sug: { all: true }, location: { pathname: '/search', search: '', hash: '' }, document: { body: { classList: { toggle() {} } }, createElement: () => box('memberbtn') },
    $: id => (id === 'tabstrip' || (id === 'memberbtn' && !boxes.memberbtn) ? null : box(id)), esc: String, urlOf: v => '/' + v, menuMay: () => false };
  // (everything else the function calls draws some other part of the page: here it says nothing)
  const page = new Proxy(has, { has: (t, k) => typeof k === 'string' && !(k in globalThis && !(k in t)), get: (t, k) => (k === Symbol.unscopables ? undefined : k in t ? t[k] : () => '') });
  new Function('page', 'with (page) { ' + rights + code + '; menuDraw("search"); }')(page);
  const big = boxes.intentbtn, bar = boxes.tabbar.innerHTML; return { big: big.hidden ? '' : big.innerHTML.replace(/<[^>]*>/g, ''), opens: big.on.has('data-compose'), plus: /data-compose/.test(bar), bar: (bar.match(/<a /g) || []).length, second: !!boxes.memberbtn && !boxes.memberbtn.hidden, nav: boxes.nav.innerHTML };
}
const has = (me, want, why) => { const { nav, ...got } = drawn(me); assert.deepStrictEqual(got, want, why); };

const maya = { id: 7, handle: 'Maya', name: 'Maya' };
has(maya, { big: '', opens: true, plus: false, bar: 2, second: false }, 'a member who was not given it has neither, and keeps the rest of the menu');
has({ ...maya, powers: ['mayusenewbutton'] }, { big: 'New', opens: true, plus: true, bar: 3, second: false }, 'whoever was given it has both');
has({ ...maya, powers: ['mayusenewentitybutton'], opens: ['newsource'] }, { big: '', opens: true, plus: false, bar: 2, second: true }, 'the button under it is given by itself');
assert.deepStrictEqual([drawn({ ...maya, powers: ['mayusenewentitybutton'] }).second, drawn({ ...maya, opens: ['newsource'] }).second], [false, false], 'and takes the app it opens as well, where that is shut to others');
has({ ...maya, admin: true }, { big: 'New', opens: true, plus: true, bar: 3, second: true }, 'an administrator has every one');
has(null, { big: 'Log In', opens: false, plus: false, bar: 1, second: false }, 'and a visitor the one that signs in');
// and a pin has a plus of its own, for whoever has the button: an app has none
const plus = me => [...drawn({ ...me, menu: { list: PINS } }).nav.matchAll(/data-with="([^"]*)"/g)].map(m => m[1]); assert.deepStrictEqual([plus({ ...maya, powers: ['mayusenewbutton'] }), plus(maya)], [['#HouseRules', '@Deck'], []]);
console.log('the buttons under the left menu: 7 readers, each with what is theirs');
