// https://mench.com/@3904759 Left Menu
// The left menu on a window it is taller than, on a tablet and in the bar of a phone, and the second menu of Tasks and Messages: the code that decides
// is run here on a menu made of numbers. How it looks was tried in a browser, on eight sizes of window. Run: node page/shell.menu.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const shell = read('page/shell.js'), css = require('../pageparts').styles().replace(/\/\*[\s\S]*?\*\//g, '');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

test('an edge with entries past it is marked; a page arrived at brings its entry in, once, and never after a press inside the menu', () => {
  const from = shell.indexOf('let railAt = null'), to = shell.indexOf("document.addEventListener('click', e => { railPressed");
  assert.ok(from > 0 && to > from, 'railFit is not where it was');
  // a menu of 22 entries of 32px under a logo of 60, on a window of 690 whose foot holds the group's 150
  const run = (path, current, pressed) => { const marks = new Set(), rail = { scrollTop: 0, offsetHeight: 690, style: { setProperty() {} }, classList: { toggle: (k, on) => on ? marks.add(k) : marks.delete(k) } };
    const row = i => ({ getBoundingClientRect: () => ({ top: 61 + i * 32 - rail.scrollTop, bottom: 61 + i * 32 + 32 - rail.scrollTop, height: 32 }) }), at = y => ({ offsetHeight: 60, getBoundingClientRect: () => ({ top: y, bottom: y }) });
    const nav = { firstElementChild: row(0), lastElementChild: row(21), querySelector: () => current === null ? null : row(current) };
    const box = { location: { pathname: path }, document: { querySelector: () => rail }, $: id => id === 'nav' ? nav : id === 'brand' ? at(60) : at(540), Math };
    vm.createContext(box); vm.runInContext(shell.slice(from, to) + ';railPressed = ' + pressed + ';railFit(true); this.fit = railFit;', box);
    return { rail, marks, fit: box.fit }; };
  const top = run('/search', 0, false); assert.strictEqual(top.rail.scrollTop, 0); assert.deepStrictEqual([...top.marks], ['under'], 'entries are past the foot and it is not marked, or the logo is');
  const far = run('/loops', 20, false); assert.strictEqual(far.rail.scrollTop, 61 + 21 * 32 - 540 + 32, 'the open page\'s entry, past the foot, was not brought in with one more'); assert.ok(far.marks.has('over'), 'entries are past the logo and it is not marked');
  far.rail.scrollTop = 0; far.fit(true); assert.strictEqual(far.rail.scrollTop, 0, 'the menu moved under a reader who had moved it themselves');
  assert.strictEqual(run('/loops', 20, true).rail.scrollTop, 0, 'a press inside the menu moved it');
  assert.strictEqual(run('/anote', null, false).rail.scrollTop, 0, 'a page with no entry moved the menu');
});

test('a member\'s own line in the menu wears their own picture, and leads to their profile', () => {
  const from = shell.indexOf('  const ownPic = '), to = shell.indexOf('\n', from); assert.ok(from > 0);
  const pic = cover => vm.runInNewContext(shell.slice(from, to) + ';ownPic()', { ME: { handle: 'Ann', name: 'Ann', cover }, ICON_CLASS: /^fa[rs] fa-/, isEmoji: c => c === '\u{1F98A}', coverIcon: c => 'plain ' + c, avatar: u => 'round ' + (u.cover || u.name[0]), String });
  assert.deepStrictEqual(['https://x.example/a.jpg', 'far fa-fox', '\u{1F98A}', ''].map(pic), ['round https://x.example/a.jpg', 'plain far fa-fox', 'plain \u{1F98A}', 'round A'], 'a photo and a letter round, an icon and an emoji plain');
  assert.ok(/mine = ME \? \['\/@' \+ ME\.handle, '', '', ME\.name \|\| ME\.handle, ownPic\(\)/.test(shell), 'the line is theirs'); assert.ok(read('apps/7661209.page.js').includes('<span>\' + ownPic() + \'</span>'), 'and so it is where the menu of a phone is shown');
});

test('the second menu starts as wide as Mench says, which the styles hold and the page asks them for, and gives way in Messages down to 240px', () => {
  assert.ok(css.includes('--side: min(var(--side-w, var(--in-tasks)), 100% - 360px)') && css.includes('--side: min(var(--side-w, max(min(240px, var(--in-messages)), min(var(--in-messages), 100% - 480px))), 100% - 360px)'));
  assert.ok(shell.includes("getPropertyValue('--in-' + kind)"), 'the page has a width of its own for it');
});

test('it starts open where the page beside it keeps 480px, and always beside a menu that is its icons; the reader\'s own choice counts first', () => {
  const from = shell.indexOf('  const sideSaid = '), sides = shell.slice(from, shell.indexOf('  const sideStyle = ', from)); assert.ok(from > 0);
  const at = (page, { open = true, kept = null, own = 0, app = 'messages', said = { '--in-tasks': '241px', '--in-messages': '365px' } } = {}) => vm.runInNewContext(sides + ';fold2("' + app + '") ? "folded" : "open"', { ME: { kept: { widths: own ? { [app]: own } : {} } }, $: () => ({ clientWidth: page }), railWide: () => open, foldKept: () => (kept === null ? undefined : kept), fold2At: k => k, Math, parseInt, document: {}, getComputedStyle: () => ({ getPropertyValue: k => ' ' + said[k] }) });
  assert.deepStrictEqual([720, 721, 846, 926].map(w => at(w)), ['folded', 'open', 'open', 'open'], '240px for the list, and 480 beside it');
  assert.deepStrictEqual([at(685, { open: false }), at(846, { own: 324 }), at(800, { own: 324 }), at(1166, { kept: true }), at(700, { kept: false })], ['open', 'open', 'folded', 'folded', 'open']);
  assert.deepStrictEqual([at(721, { app: 'tasks' }), at(720, { app: 'tasks' }), at(779, { app: 'tasks', said: { '--in-tasks': '300px' } }), at(780, { app: 'tasks', said: { '--in-tasks': '300px' } }), at(700, { said: { '--in-messages': '200px' } })], ['open', 'folded', 'folded', 'open', 'open'], 'another width on Mench, and the page follows');
});

test('on a tablet one press opens the whole menu over the page, which waits; a press beside it, Escape, Minimize Menu or going somewhere closes it', () => {
  const from = shell.indexOf('  let railOver = false'), code = shell.slice(from, shell.indexOf('  /* A menu taller than the window', from)); assert.ok(from > 0);
  const on = {}, cls = new Set(), main = { inert: false }, shade = [], focus = [], rail = { style: { setProperty: (k, v) => { rail[k] = v; } }, getBoundingClientRect: () => ({ left: 44.5 }) };
  const document = { body: { classList: { toggle: (k, v) => { v ? cls.add(k) : cls.delete(k); } }, appendChild: x => shade.push(x) }, querySelector: q => ({ '.rail': rail, '.main': main, '.railshade': shade[0], '[data-fold]': { focus: () => focus.push('arrow') } })[q] || null,
    createElement: () => ({ addEventListener: (k, f) => { on['beside ' + k] = f; }, remove: () => shade.pop() }), addEventListener: (k, f) => { on[k] = f; } }, nothing = () => {};
  const box = { document, $: () => ({ querySelector: () => ({ focus: () => focus.push('entry') }) }), railDraw: nothing, tools: nothing, sugDraw: nothing, railFit: nothing, backCloses: () => nothing, addEventListener: (k, f) => { on[k] = f; }, setTimeout: f => f(), Math };
  const { set, is } = vm.runInNewContext(code + ';({ set: railOverSet, is: () => railOver })', box), state = () => [is(), cls.has('railover'), main.inert, shade.length];
  const open = () => { set(true); assert.deepStrictEqual(state(), [true, true, true, 1]); }, shut = how => assert.deepStrictEqual(state(), [false, false, false, 0], how);
  open(); assert.strictEqual(rail['--rail-x'], '44.5px', 'its icons would move'); on['beside click'](); shut('a press beside it'); open(); let kept = 0; on.keydown({ key: 'Escape', preventDefault: () => kept++ }); shut('Escape'); assert.strictEqual(kept, 1);
  open(); on.click({ target: { closest: q => q.includes('.rail a') } }); shut('going somewhere'); open(); on.click({ target: { closest: () => null } }); assert.strictEqual(is(), true, 'a press on the menu itself closed it'); on.popstate(); shut('a page back'); assert.deepStrictEqual(focus.slice(0, 2), ['entry', 'arrow']);
});

test('the bar of a phone holds the entries of the menu, the member\'s own profile and the plus in the order Mench says, each as wide as an entry and with no line between them. A visitor has the button that signs in alone', () => {
  const from = shell.indexOf('    const inBar = {'), code = shell.slice(from, shell.indexOf(';\n    const strip = ', from)).replace("$('tabbar').innerHTML = ", 'bar.html = '); assert.ok(from > 0 && code.length < 2600 && code.includes('bar.html = '), 'the bar is not made where it was');
  const bar = (ME, may, big = ME && {}, phoneBar = ['menu', 'profile', 'button']) => vm.runInNewContext(code + '; bar.html', { bar: {}, LEGEND: { phoneBar }, ME, menuMay: () => may, menu: ['tasks', 'messages'], mine: 'me', barRow: (e, cls) => '<a ' + (cls || e) + '></a>', icon: k => '<i ' + k + '></i>', esc: x => x, Hx: (k, x) => x, bigName: 'New', big, urlOf: k => '/' + k, name: 'tasks' });
  const order = h => [...h.matchAll(/<(a tasks|a messages|a tabme|button|\/div|a class="tabnew")|id="(tabstrip)"/g)].map(m => m[2] || m[1].split(' ').pop().replace(/^class="(.*)"$/, '$1'));
  assert.deepStrictEqual(order(bar({}, true)), ['tabstrip', 'tasks', 'messages', 'button', '/div', 'tabme', 'tabnew']); assert.deepStrictEqual(order(bar({}, false)), ['tabstrip', 'tasks', 'messages', '/div', 'tabme', 'tabnew']); assert.deepStrictEqual(order(bar({}, false, null)), ['tabstrip', 'tasks', 'messages', '/div', 'tabme'], 'whoever was not given the plus');
  assert.deepStrictEqual(order(bar({}, false, {}, ['button', 'menu', 'profile'])), ['tabnew', 'tabstrip', 'tasks', 'messages', '/div', 'tabme'], 'sorted on Mench, it is another one'); assert.deepStrictEqual(order(bar({}, false, {}, ['menu'])), ['tabstrip', 'tasks', 'messages', '/div'], 'what is taken out there is not in it');
  const visitor = bar(null, false, null, []); assert.strictEqual((visitor.match(/<a /g) || []).length, 1); assert.ok(/class="tabsignin"/.test(visitor) && !/tabstrip|tabnew/.test(visitor));
  // the strip takes a part of the bar for each it holds, as far as they fit, and the profile and the plus one each
  assert.deepStrictEqual([bar({}, true), bar({}, false)].map(h => /--k:(\d+)/.exec(h)[1]), ['3', '2']); const strip = (/\.tabstrip \{([^}]*)\}/.exec(css) || [])[1] || '';
  assert.ok(strip.includes('flex: min(var(--k), var(--shown)) 1 0;') && css.includes('.tabstrip > a, .tabstrip > .tabcog { flex: 1 0 calc(100% / var(--shown));') && css.includes('.tabbar > :is(.tabme, .tabnew) { flex: 1 1 0;')); assert.ok(!/border/.test(strip), 'a line parts them');
});

console.log(passed + ' tests of the menu on a small window passed.');
