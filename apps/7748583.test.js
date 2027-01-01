// Menus on Mench (apps/7748583.js): the code holds a key for each choice and nothing else of a menu; its names, its icons, its
// order and what somebody placed since are Mench's; and the page reads a menu by the handle it was born with.
// Run: node apps/7748583.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const menus = require('./7748583'), { MENUS, KEYS } = menus;
let passed = 0; const waiting = [];
const test = (name, fn) => waiting.push(Promise.resolve().then(fn).then(() => passed++, e => { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; }));
const names = n => n.kids.map(k => k.name || '@' + k.handle), keys = n => n.kids.map(k => k.k), low = h => String(h).toLowerCase(), served = m => String((MENUS[m] || {})._ || '').split(' ').includes('server');

test('a menu is a map from what the code calls a choice to the handle that choice was born with, and no more', () => {
  const seen = new Set(), look = (menu, of) => { assert.ok(/^[A-Za-z][A-Za-z0-9]{1,54}$/.test(menu), menu + ' is no handle');
    for (const [key, v] of Object.entries(of)) { if (key === '_') { assert.ok(/^((names|tips|values|all)( (names|tips|values|all))*|server( all)?)$/.test(v), menu + ' asks for ' + v); continue; }
      const [h, more] = Array.isArray(v) ? v : [v]; assert.ok(/^[A-Za-z][A-Za-z0-9]{1,54}$/.test(h), menu + '.' + key + ': ' + h + ' is no handle: its name is Mench\'s to say'); if (more) look(h, more); } };
  for (const [menu, of] of Object.entries(MENUS)) { assert.ok(!seen.has(low(menu)), menu + ' is written twice'); seen.add(low(menu)); look(menu, of); assert.ok(Object.keys(of).length > 1 || /values|all/.test(of._), menu); }
  assert.ok(Object.keys(MENUS).length > 100, 'the menus of the apps are read with these');
});

const PAGE = require('../pageparts').code(), READS = /\bmenu(Node|Kids|Choices|Pairs|Entry|Say|Opts|Heads|Cells)\('([A-Za-z]+)'/g;
test('the page reads no menu that is not declared, and every menu declared is read by the page', () => {
  const declared = new Set(menus.ROOTS), read = new Set([...PAGE.matchAll(READS)].map(m => m[2])), entries = new Set(menus.entries().map(low));
  assert.deepStrictEqual([...read].filter(h => !declared.has(h) && !entries.has(low(h))), [], 'the page asks for a menu nobody declares: it would be drawn empty');
  assert.deepStrictEqual([...declared].filter(h => !read.has(h) && !served(h) && !Object.values(menus.ROWS).includes(h) && !new RegExp("'" + h + "'").test(PAGE)), [], 'a menu the page never draws');
});
test('every key the page asks a menu of names for is a key of that menu, and a menu asked one by one is one of names', () => {
  const all = of => Object.entries(of).flatMap(([key, v]) => key === '_' ? [] : [key, ...(Array.isArray(v) && v[1] ? all(v[1]) : [])]), wrong = new Set(), of = m => String((MENUS[m] || {})._ || '');
  for (const m of PAGE.matchAll(/\bmenu(?:Say|Entry)\('([A-Za-z]+)', '([A-Za-z0-9_]*)'/g)) if (!MENUS[m[1]] || !all(MENUS[m[1]]).includes(m[2])) wrong.add(m[1] + ' ' + m[2]);
  for (const m of PAGE.matchAll(/\bmenu(?:Say|Entry)\('([A-Za-z]+)', /g)) if (MENUS[m[1]] && !of(m[1]).includes('names')) wrong.add(m[1] + ' is asked for a name, and is not one of names');
  // where the page reads `.about` of a menu's choice, that menu is one of tips
  for (const line of PAGE.split('\n')) for (const m of line.matchAll(/menuChoices\('([A-Za-z]+)'\)(?:\.filter\([^]*?\))?\.map\((\w+) => ([^]{0,900})/g))
    if (new RegExp('\\b' + m[2] + '\\.about\\b').test(m[3].split('menuChoices(')[0]) && MENUS[m[1]] && !of(m[1]).includes('tips')) wrong.add(m[1] + ' says what its choices are, and is not one of tips');
  assert.deepStrictEqual([...wrong], []);
});

// a stand-in for Mench: the entities it holds by the handle each was born with, and what the one read of the trees answers
// `holds`: the choices that hold where nothing was chosen (entities.js, usual)
const world = ({ ids, rows = [], held = [], holds = [] }) => { const asked = [], w = {};
  const q = async (sql, args) => { asked.push(sql); if (/WITH RECURSIVE/.test(sql)) w.args = args; return /AS born, c\.id/.test(sql) ? (args[0].includes('@wherenothingwaschosen') ? [{ born: 'wherenothingwaschosen', id: 90, live: true }] : []) : /FROM mench\.active_links/.test(sql) && args && args[0] === 90 ? holds.map(id => ({ entity_out: id })) : /WITH RECURSIVE/.test(sql) ? rows : /FROM mench\.active_entities WHERE id = ANY/.test(sql) ? held.filter(r => args[0].includes(r.id)) : []; };
  return { q, asked, get args() { return w.args; }, opt: { idsOf: async (run, handles) => Object.fromEntries(handles.filter(h => ids[h]).map(h => [h, ids[h]])), include: 4230, order: a => a + '.num' } }; };
const R = (id, depth, pos, path, above, handle, name) => ({ id, depth, pos, path, above, handle, name, cover: 'far fa-star', about: 'About ' + name });

test('Mench\'s answer is put together in its own order, and an entity placed since is an entry with no key', async () => {
  const ids = { newnotemenu: 10, newnoteadd: 11, newnotereply: 12, newnotewho: 13, posttype: 4737, newnotepublic: 20 };
  const l = world({ ids, rows: [R(10, 0, 0, '10', '', 'NewNoteMenu', 'New Menu'),
    R(13, 1, 1, '10.1', '10', 'WhoReads', 'Readers'), R(12, 1, 2, '10.2', '10', 'NewNoteReply', 'Answer'), R(11, 1, 3, '10.3', '10', 'NewNoteAdd', 'Add'),      // re-sorted and renamed on Mench
    R(20, 2, 1, '10.1.1', '10.1', 'NewNotePublic', 'Everyone'), R(4737, 2, 1, '10.2.1', '10.2', 'FormBuilder', 'Human Replies'), R(999, 2, 2, '10.2.2', '10.2', 'Surveys', 'Surveys')] });
  const t = (await menus.tree(l.q, l.opt)).newnotemenu;
  assert.deepStrictEqual(keys(t), ['newnotewho', 'newnotereply', 'newnoteadd']);        // the order of the followers, not of this file
  assert.deepStrictEqual(names(t), ['Readers', 'Answer', 'Add']);                       // and the names Mench gives them today
  assert.strictEqual(t.kids[0].handle, 'WhoReads');                                     // found by the handle it was born with, whatever it is called
  const reply = t.kids[1];
  assert.deepStrictEqual(reply.kids.map(k => [k.k, k.id, k.name]), [['posttype', 4737, 'Human Replies'], ['', 999, 'Surveys']]);
  assert.strictEqual(t.kids[0].kids[0].about, 'About Everyone');
  assert.strictEqual(l.asked.filter(s => /WITH RECURSIVE/.test(s)).length, 1, 'the trees are read in one question');
  const sql = l.asked.find(s => /WITH RECURSIVE/.test(s));
  assert.ok(/l\.entity_type = \$2 AND l\.intent_in IS NULL AND l\.intent_out IS NULL/.test(sql) && sql.includes('ORDER BY ' + require('../listorder').UNDER('l')), 'the entries are not the entities placed under it, in Mench\'s order');
  assert.ok(/t\.own OR \(t\.upown AND NOT \(t\.id = ANY\(\$3::bigint\[\]\)\)\)/.test(sql) && /t\.depth < 3/.test(sql) && /LIMIT 60/.test(sql), 'a long list of Mench is walked into, or the read has no end');
  assert.deepStrictEqual(l.asked.find(x => /WITH RECURSIVE/.test(x)) && l.args[3].slice().sort(), [10, 11, 12, 13, 20], 'the entities this file wrote are not told to the read');
});

test('Mench\'s answer says each choice\'s key, whatever it is called today and wherever it stands; one placed since has none', async () => {
  const ids = { payrolltabs: 30, payrolltabsmypayroll: 31, payrolltabsteampayroll: 32, payrolltabstasks: 34 };
  const l = world({ ids, rows: [R(30, 0, 0, '30', '', 'PayrollTabs', 'Payroll tabs'), R(34, 1, 1, '30.1', '30', 'PayTasks', 'Work done'), R(31, 1, 2, '30.2', '30', 'PayrollTabsMyPayroll', 'Mine'), R(77, 1, 3, '30.3', '30', 'Bonuses', 'Bonuses')] });
  const t = (await menus.tree(l.q, l.opt)).payrolltabs;
  assert.deepStrictEqual(t.kids.map(e => [e.key, e.name]), [['tasks', 'Work done'], ['mine', 'Mine'], [undefined, 'Bonuses']]);
});

test('a choice that stands for a number goes by the number of its link, and one more is offered as soon as it stands there', async () => {
  const ids = { messagessnooze: 40, messagessnoozecustom: 41, calendarsettings: 50, calendardaystartsat: 51 }, V = (r, value) => ({ ...r, value });
  const l = world({ ids, rows: [R(40, 0, 0, '40', '', 'MessagesSnooze', 'Snooze'), V(R(61, 1, 1, '40.1', '40', 'OneHour', '1 hour'), '1'), V(R(62, 1, 2, '40.2', '40', 'AWeek', 'A week'), '168'), R(41, 1, 3, '40.3', '40', 'MessagesSnoozeCustom', 'Pick a time'), R(63, 1, 4, '40.4', '40', 'Later', 'Later'),
    R(50, 0, 0, '50', '', 'CalendarSettings', 'Settings'), R(51, 1, 1, '50.1', '50', 'CalendarDayStartsAt', 'Day starts at'), V(R(71, 2, 1, '50.1.1', '50.1', 'Six', '6 am'), '6'), V(R(72, 2, 2, '50.1.2', '50.1', 'Seven', '7 am'), '7')], holds: [72] });
  const t = await menus.tree(l.q, l.opt), sent = menus.wire(t);
  assert.deepStrictEqual(t.messagessnooze.kids.map(e => e.key), ['1', '168', 'at', undefined], 'one with neither a number nor a key of the code means nothing to the page');
  assert.deepStrictEqual(sent.messagessnooze.s.map(e => e[0]), ['1', '168', 'at']);
  const day = t.calendarsettings.kids[0]; assert.deepStrictEqual([day.key, day.kids.map(c => [c.key, !!c.first])], ['dayFrom', [['6', false], ['7', true]]]);
});

test('where the code knows none of the entries, whichever entity stands there is one, by its number', async () => {
  const l = world({ ids: { quickreactions: 80 }, rows: [R(80, 0, 0, '80', '', 'QuickReactions', 'Quick Reactions'), { ...R(91, 1, 1, '80.1', '80', 'EmojiRedHeart', 'Red heart'), cover: '\u2764\uFE0F' }, { ...R(92, 1, 2, '80.2', '80', 'EmojiFire', 'Fire'), cover: '\u{1F525}' }] });
  const sent = menus.wire(await menus.tree(l.q, l.opt)).quickreactions;
  assert.deepStrictEqual(sent.s, [['91', 'Red heart', { c: '\u2764\uFE0F' }], ['92', 'Fire', { c: '\u{1F525}' }]]);
});

// the page's side: the small functions of page/start.js that read a tree, tried as they are written there
const start = fs.readFileSync(path.join(__dirname, '..', 'page', 'start.js'), 'utf8');
const lines = ['let treeFrom = null, treeAt = new Map();', 'const menuOpen = (k, t) => {', 'const menuNode = key => {', 'const menuKids = key =>', 'const menuChoices = list =>', 'const menuHolds = (n, key) =>'].map(head => { const i = start.indexOf(head); assert.ok(i >= 0, 'not in page/start.js: ' + head);
  const end = head === 'const menuOpen = (k, t) => {' ? start.indexOf(' };\n  const menuNode', i) + 4 : head === 'const menuNode = key => {' ? start.indexOf('\n  };\n', i) + 6 : start.indexOf('\n', i) + 1; return start.slice(i, end); });
const reader = new Function('LEGEND', lines.join('') + '\nreturn { menuNode, menuKids, menuChoices, menuHolds, set: l => { LEGEND = l; } };');

test('what the page is sent of a menu opens again to what Mench said of it', () => {
  const full = menus.plains(), r = reader({ tree: menus.wire(full) }), same = (x, y, at) => { assert.deepStrictEqual(y.kids.map(k => [k.key, k.name]), x.kids.map(k => [k.key, k.name]), at); x.kids.forEach((k, i) => same(k, y.kids[i], at)); };
  for (const m of Object.keys(MENUS)) if (served(m)) assert.ok(!(low(m) in menus.wire(full)), m + ' is a rule the server keeps, and is sent to no page'); else same(full[low(m)], r.menuNode(m), m);
  // one placed since is not sent, and one taken out of a menu of names is sent aside, so what is in that state keeps its name
  const tree = JSON.parse(JSON.stringify(full)); tree.checkoutstates.off = tree.checkoutstates.kids.splice(0, 1); tree.checkoutstates.kids.push({ k: '', id: 9, handle: 'Else', name: 'Else', cover: '', about: '', kids: [] });
  const s = reader({ tree: menus.wire(tree) }), first = full.checkoutstates.kids[0];
  assert.ok(!s.menuChoices('CheckoutStates').some(e => e.name === 'Else' || e.key === first.key)); assert.strictEqual(s.menuNode('CheckoutStates').off[0].name, first.name);
});

test('the page reads the choices of a menu with their keys, in Mench\'s order, and leaves out one that has none', () => {
  const t = JSON.parse(JSON.stringify(menus.plains()));
  t.payrolltabs.kids.reverse(); t.payrolltabs.kids.splice(1, 0, { k: '', id: 9, handle: 'Bonuses', name: 'Bonuses', cover: '', about: '', kids: [] });
  const r = reader({ tree: t });
  assert.deepStrictEqual(r.menuChoices('PayrollTabs').map(e => [e.key, e.name]), [['tasks', 'Tasks'], ['members', 'Team Members'], ['payroll', 'Team Payroll'], ['mine', 'My Payroll']]);
  assert.deepStrictEqual(r.menuChoices('ReservationsOrder').map(e => e.key), ['', 'in', 'booked', 'price']);      // (a key may be the empty string: the order a list starts in)
  assert.deepStrictEqual(r.menuChoices('NoSuchMenu'), []);
});

const at = (k, name, kids = []) => ({ k, id: 1, handle: k, name, cover: '', about: '', kids });
const BAR = () => ({ newnotemenu: at('newnotemenu', 'New Menu', [at('newnoteadd', 'Add'), at('newnotereply', 'Reply', [at('posttype', 'Human Replies'), at('newnoteaireplies', 'AI Replies', [at('aiapps', 'AI Apps')])]), at('newnotewho', 'Who can read this intent', [at('newnotepublic', 'Public')])]) });
test('the page finds an entry by the handle it was born with, and what stands under it in Mench\'s order', () => {
  const r = reader({ tree: BAR() });
  assert.deepStrictEqual(r.menuKids('NewNoteMenu').map(e => e.k), ['newnoteadd', 'newnotereply', 'newnotewho']);
  assert.strictEqual(r.menuNode('NEWNOTEPUBLIC').k, 'newnotepublic');
  assert.ok(r.menuHolds(r.menuNode('NewNoteAIReplies'), 'AIApps') && !r.menuHolds(r.menuNode('NewNoteReply'), 'AIApps'));
  assert.deepStrictEqual(r.menuKids('NoSuchMenu'), []); assert.strictEqual(r.menuNode('NoSuchMenu'), null);
});

test('when Mench is read again the page reads the trees again, and a page with no trees draws none', () => {
  const r = reader({ tree: BAR() }), again = BAR();
  again.newnotemenu.kids.reverse(); again.newnotemenu.kids[0].name = 'Readers';
  assert.strictEqual(r.menuNode('NewNoteWho').name, 'Who can read this intent');
  r.set({ tree: again });
  assert.deepStrictEqual(r.menuKids('NewNoteMenu').map(e => e.k), ['newnotewho', 'newnotereply', 'newnoteadd']);
  assert.strictEqual(r.menuNode('NewNoteWho').name, 'Readers');
  r.set({ words: {} }); assert.deepStrictEqual(r.menuKids('NewNoteMenu'), []);
});

Promise.all(waiting).then(() => console.log('menus: ' + passed + ' tests passed'));
