// Menus on the ledger (menus.js). Shervin, 21 December 2026, 11:06 am: "All the main menus, or any type of menu which
// represents a form of a decision tree, should be mapped on Mench ... there's only code that reads the chain." What is
// checked here: the trees this file writes are whole and say what the screen said the day the ledger took them over, the
// registry is handed every user and every placement of them once, the ledger's answer is put together in its own order
// with a user somebody placed since, and the page reads a tree by the handle an entry was born with.
// Run: node menus.test.js   (the read itself was tried on a real PostgreSQL holding a copy of the ledger; the notes say how)
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const menus = require('./menus');
let passed = 0; const waiting = [];
const test = (name, fn) => waiting.push(Promise.resolve().then(fn).then(() => passed++, e => { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; }));
const names = n => n.kids.map(k => k.name || '@' + k.handle), keys = n => n.kids.map(k => k.k);

test('the New Note bar is a tree of three levels: the plus, Ask, who reads it, each with what it opens', () => {
  const bar = menus.plains().newnotemenu;
  assert.deepStrictEqual(keys(bar), ['newnoteadd', 'newnotereply', 'newnotewho']);
  const [add, reply, who] = bar.kids;
  assert.deepStrictEqual(keys(add), ['newnoteupload', 'newnotetosource', 'newnotetonote', 'newnoteemoji']);
  assert.deepStrictEqual(keys(reply), ['posttype', 'newnoteaireplies']);          // the forms (Human Replies), then the AI
  assert.deepStrictEqual(keys(reply.kids[1]), ['aiapps']);
  assert.deepStrictEqual(keys(who), ['newnoteasanswered', 'newnotepublic', 'newnoteforteam', 'newnotejustme', 'workspaces']);
  assert.deepStrictEqual(keys(add.kids[1]), ['mentions']); assert.deepStrictEqual(keys(add.kids[2]), ['ideas']);
});

test('every name is what the bar said on 21 December 2026, word for word, but the four that said post and user', () => {
  const bar = menus.plains().newnotemenu, [add, reply, who] = bar.kids;
  assert.deepStrictEqual([add.name, reply.name], ['Add to your note', 'Ask']);      // Reply until 22 December 2026
  assert.deepStrictEqual(names(add), ['Upload', 'To a source', 'To a note', 'Emoji']);
  assert.strictEqual(reply.kids[1].name, 'AI Replies');
  assert.strictEqual(who.name, 'Who can read this note');
  // Shervin's yes of 22 December 2026: each is renamed once, only while it still reads as it did, and the tree says the new name
  for (const [handle, was, now, by] of menus.RENAMES) { assert.ok((/post|user/.test(was) && /note|source/.test(now) || handle === 'NewNoteReply') && by === 'Shervin', handle); assert.ok(menus.treeSpec().users.some(u => u.handle === handle && u.name === now), handle + ' is written with another name'); }
  assert.deepStrictEqual(who.kids.slice(0, 4).map(k => [k.name, k.about]), [['Same as the note', 'Whoever can read the note it answers can read your reply'], ['Public', 'Everyone can read it'], ['Public, for a team', 'Everyone can read it, and it belongs to one of your teams'], ['Just me', 'Only you can read it']]);
});

test('every user a tree writes has a handle of letters and digits, a name, an icon and a description, and no handle is written twice', () => {
  const { users } = menus.treeSpec(), seen = new Set();
  assert.ok(users.length >= 12);
  for (const u of users) {
    assert.ok(/^[A-Za-z][A-Za-z0-9]{1,54}$/.test(u.handle), u.handle + ' is no handle');
    assert.ok(u.name && u.name.length <= 233 && !/\n/.test(u.name), u.handle + ' has no name of one line');
    assert.ok(/^fa[a-z]? fa-[a-z0-9-]+( fa-[a-z0-9-]+)*$/.test(u.cover), u.handle + ' has no icon: ' + u.cover);
    assert.ok(u.bio && u.bio.length >= 10, u.handle + ' is not described');
    assert.ok(!seen.has(u.handle.toLowerCase()), u.handle + ' is written twice'); seen.add(u.handle.toLowerCase());
    assert.ok(Array.isArray(u.under) && u.under.length >= 1 && u.under.every(x => typeof x[0] === 'string' && (x[1] === null || (Number.isInteger(x[1]) && x[1] >= 1))), u.handle + ' is placed nowhere');
  }
});

test('every menu stands in the group of its app, and every group under @Menus, which stands under @Legend', () => {
  const { users, place } = menus.treeSpec(), home = users.find(u => u.handle === 'Menus');
  assert.deepStrictEqual(home.under, [['Legend', null]]);
  menus.GROUPS.forEach((g, i) => { assert.ok(/^[A-Z][A-Za-z]+Menus$/.test(g.handle) && g.menus.length, g.handle); assert.deepStrictEqual(users.find(u => u.handle === g.handle).under, [['Menus', i + 1]]); });
  assert.ok(menus.GROUPS.length <= 55, 'more groups than a list can be sorted by hand');
  for (const t of menus.TREES) {
    const g = menus.GROUPS.find(x => x.handle === t.group), at = g.menus.indexOf(t.root) + 1;
    assert.ok(users.find(u => u.handle === t.root.handle).under.some(x => x[0] === t.group && x[1] === at), t.root.handle + ' is not written in its group');
    assert.ok(place.some(p => p[0] === t.group && p[1] === t.root.handle && p[2] === at), t.root.handle + ' is not placed in its group where the ledger held it before');
  }
  // the eleven of 21 December leave @Menus itself once they stand in their group
  assert.strictEqual(menus.MOVES.length, 11);
  for (const [from, to, [h], by] of menus.MOVES) assert.ok(from === 'Menus' && by === 'Shervin' && menus.TREES.some(t => t.root.handle === h && t.group === to), h);
});

// a menu of one level, and the part of the page that draws it: [the menu, the file]
// (every menu is drawn somewhere: found by its name in the page's own functions; the eleven of 21 December are held to their file)
const DRAWN = [['ReservationsOrder', 'apps/3900264.page.js'], ['ReservationsQuick', 'apps/3900264.page.js'], ['RatingsTabs', 'apps/3900252.page.js'], ['PayrollTabs', 'apps/7687070.page.js'],
  ['GenieAITabs', 'apps/7704294.page.js'], ['ChannelsOrder', 'apps/5709957.page.js'], ['AppStoreGroups', 'page/screens.js'], ['LicensesTabs', 'apps/7676676.page.js'], ['LicensesShow', 'apps/7676676.page.js'],
  ['SortFollowersBy', 'page/sortfollowers.js']];
const PAGE = require('./pageparts').code();
const READS = /\bmenu(Node|Kids|Choices|Pairs|Entry|Say|Opts|Heads|Cells)\('([A-Za-z]+)'/g;

test('a menu of one level gives each choice the key the code calls it by, and a handle made of the menu\'s and its own words', () => {
  const t = menus.plains();
  assert.deepStrictEqual(t.reservationsorder.kids.map(e => [e.key, e.name, e.handle]), [['', 'Coming up first', 'ReservationsOrderComingUpFirst'], ['in', 'By check-in', 'ReservationsOrderByCheckIn'], ['booked', 'Newest booked first', 'ReservationsOrderNewestBookedFirst'], ['price', 'Highest price first', 'ReservationsOrderHighestPriceFirst']]);
  assert.strictEqual(t.reservationsquick.kids[0].handle, 'ReservationsQuickTodaysCheckIns');      // (an apostrophe leaves no letter of its own in a handle)
  assert.deepStrictEqual(t.ratingstabs.kids.map(e => [e.k, e.key]), [['ratingstabsratings', 'ratings'], ['listings', 'listings'], ['ratingstabspatterns', 'patterns'], ['pmsconnections', 'connections'], ['ratingstabschannels', 'channels']]);
  assert.deepStrictEqual(menus.KEYS().payrolltabs, { payrolltabsmypayroll: 'mine', payrolltabsteampayroll: 'payroll', payrolltabsteammembers: 'team', payrolltabstasks: 'tasks' });
  for (const [menu] of DRAWN) { const m = t[menu.toLowerCase()]; assert.ok(m && m.kids.length >= 2, menu + ' is no menu of this file'); const keys = m.kids.map(e => e.key); assert.ok(keys.every(k => typeof k === 'string') && new Set(keys).size === keys.length, menu + ' has a choice with no key, or two with the same'); }
});

test('a user of the ledger that is a choice of a menu is a place the read stops at', () => {
  for (const h of ['posttype', 'aiapps', 'mentions', 'ideas', 'workspaces', 'listings', 'pmsconnections', 'multicalendar', 'fileupload']) assert.ok(menus.stops().includes(h), h + ' would be read through');
});

test('the page draws each of these menus from the ledger and types none of its choices', () => {
  for (const [menu, file] of DRAWN) {
    const src = fs.readFileSync(path.join(__dirname, file), 'utf8'), m = menus.plains()[menu.toLowerCase()];
    assert.ok(src.includes("menuChoices('" + menu + "')"), file + ' no longer draws ' + menu + ' from the ledger');
    const line = src.split('\n').find(l => l.includes("menuChoices('" + menu + "')"));
    for (const e of m.kids) if (e.name) assert.ok(!line.includes('"' + e.name + '"'), '"' + e.name + '" is typed again where ' + menu + ' is drawn');
  }
});

test('the page reads no menu that is not declared, and every menu declared is read by the page', () => {
  const declared = new Set(menus.TREES.map(t => t.root.handle)), read = new Set([...PAGE.matchAll(READS)].map(m => m[2]));
  const entries = new Set(menus.entries());
  assert.deepStrictEqual([...read].filter(h => !declared.has(h) && !entries.has(h)), [], 'the page asks for a menu nobody declares: it would be drawn empty');
  const loose = [...declared].filter(h => !read.has(h) && !new RegExp("'" + h + "'").test(PAGE));
  assert.deepStrictEqual(loose, [], 'a menu the page never draws');
});

test('every key the page asks a menu of names for is a key of that menu, and a menu asked one by one is one of names', () => {
  const by = new Map(menus.TREES.map(t => [t.root.handle, t.root])), all = n => n.kids.flatMap(k => [k.key, ...(k.kids ? all(k) : [])]), wrong = [];
  for (const m of PAGE.matchAll(/\bmenu(?:Say|Entry)\('([A-Za-z]+)', '([A-Za-z0-9_]*)'/g)) { const t = by.get(m[1]); if (!t || !all(t).includes(m[2])) wrong.push(m[1] + ' ' + m[2]); else if (!t.names && t.flat) wrong.push(m[1] + ' is not one of names'); }
  assert.deepStrictEqual(wrong, []);
  for (const m of PAGE.matchAll(/\bmenu(?:Say|Entry)\('([A-Za-z]+)', [^')]/g)) if (by.get(m[1]) && !by.get(m[1]).names) wrong.push(m[1] + ' is asked for a name, and is not one of names');
  assert.deepStrictEqual([...new Set(wrong)], []);
});

test('a menu whose descriptions the page says is sent them, and no other menu is', () => {
  const w = menus.wire(menus.plains());
  for (const t of menus.TREES) { if (!t.root.flat) continue; const has = JSON.stringify(w[t.root.handle.toLowerCase()].s).includes('"a":'); assert.strictEqual(has, !!t.root.tips, t.root.handle); }
  // where the page reads `.about` of a menu's choice, that menu is one of tips
  for (const line of PAGE.split('\n')) for (const m of line.matchAll(/menuChoices\('([A-Za-z]+)'\)(?:\.filter\([^]*?\))?\.map\((\w+) => ([^]{0,900})/g)) if (new RegExp('\\b' + m[2] + '\\.about\\b').test(m[3].split('menuChoices(')[0])) assert.ok(menus.TREES.find(t => t.root.handle === m[1]).root.tips, m[1] + ' says a description it is not sent');
});

test('what the page is sent of a menu opens again to what the ledger said of it', () => {
  const full = menus.plains(), w = menus.wire(full), r = reader({ tree: w });
  assert.ok(w.newnotemenu.kids && !w.newnotemenu.s, 'the bar is no longer sent whole');
  for (const t of menus.TREES) { if (!t.root.flat) continue;
    const a = full[t.root.handle.toLowerCase()], b = r.menuNode(t.root.handle), same = (x, y) => { assert.deepStrictEqual(y.kids.map(k => [k.key, k.name, k.cover]), x.kids.map(k => [k.key, k.name, k.cover || x.cover]), t.root.handle); x.kids.forEach((k, i) => same(k, y.kids[i])); };
    assert.strictEqual(b.name, a.name); same(a, b); }
  // one placed since is not sent, and one taken out of a menu of names is sent aside, so what is in that state keeps its name
  const tree = JSON.parse(JSON.stringify(full)); tree.checkoutstates.off = tree.checkoutstates.kids.splice(0, 1); tree.checkoutstates.kids.push({ k: '', id: 9, handle: 'Else', name: 'Else', cover: '', about: '', kids: [] });
  const s = reader({ tree: menus.wire(tree) }), first = full.checkoutstates.kids[0];
  assert.ok(!s.menuChoices('CheckoutStates').some(e => e.name === 'Else' || e.key === first.key));
  assert.strictEqual(s.menuNode('CheckoutStates').off[0].name, first.name);
});

test('each entry is placed under the one above it at the place it stands in, a user of the ledger among them counted too', () => {
  const { users, place } = menus.treeSpec(), under = h => users.find(u => u.handle === h).under[0];
  assert.deepStrictEqual(users.find(u => u.handle === 'NewNoteMenu').under, [['NewIdea', 1], ['NotesMenus', 1]]);      // the bar belongs to the New Note window, and stands among the menus
  assert.deepStrictEqual([under('NewNoteAdd'), under('NewNoteReply'), under('NewNoteWho')], [['NewNoteMenu', 1], ['NewNoteMenu', 2], ['NewNoteMenu', 3]]);
  assert.deepStrictEqual(under('NewNoteAIReplies'), ['NewNoteReply', 2]);            // after the forms, which the ledger already holds
  assert.ok(place.some(p => p[0] === 'NewNoteReply' && p[1] === 'PostType' && p[2] === 1));
  assert.ok(place.some(p => p[0] === 'NewNoteWho' && p[1] === 'Workspaces' && p[2] === 5));
  assert.ok(place.some(p => p[0] === 'NewNoteAIReplies' && p[1] === 'AIApps' && p[2] === 1));
});

test('the registry is handed the menus of one level and the trees together', () => {
  const s = menus.spec();
  assert.strictEqual(s.users.length, menus.treeSpec().users.length);
  for (const [app, items] of menus.MENUS) items.forEach((h, i) => assert.ok(s.place.some(p => p[0] === app && p[1] === h && p[2] === i + 1), h + ' is not placed under ' + app));
  for (const p of menus.treeSpec().place) assert.ok(s.place.includes(p) || s.place.some(x => x.join() === p.join()));
});

// a stand-in for the ledger: the users it holds by the handle each was born with, and what the one read of the trees answers
const ledger = ({ ids, rows = [], held = [] }) => { const asked = [], w = {};
  const q = async (sql, args) => { asked.push(sql); if (/WITH RECURSIVE/.test(sql)) w.args = args; return /WITH RECURSIVE/.test(sql) ? rows : /FROM mench\.users WHERE id = ANY/.test(sql) ? held.filter(r => args[0].includes(r.id)) : []; };
  return { q, asked, get args() { return w.args; }, opt: { idsOf: async (run, handles) => Object.fromEntries(handles.filter(h => ids[h]).map(h => [h, ids[h]])), include: 4230, order: a => a + '.num' } }; };
const R = (id, depth, pos, path, above, handle, name) => ({ id, depth, pos, path, above, handle, name, cover: 'far fa-star', about: 'About ' + name });

test('the ledger\'s answer is put together in its own order, and a user placed since is an entry with no key', async () => {
  const ids = { newnotemenu: 10, newnoteadd: 11, newnotereply: 12, newnotewho: 13, posttype: 4737, newnotepublic: 20 };
  const l = ledger({ ids, rows: [R(10, 0, 0, '10', '', 'NewNoteMenu', 'New Note Menu'),
    R(13, 1, 1, '10.1', '10', 'WhoReads', 'Readers'), R(12, 1, 2, '10.2', '10', 'NewNoteReply', 'Answer'), R(11, 1, 3, '10.3', '10', 'NewNoteAdd', 'Add'),      // re-sorted and renamed on the ledger
    R(20, 2, 1, '10.1.1', '10.1', 'NewNotePublic', 'Everyone'), R(4737, 2, 1, '10.2.1', '10.2', 'FormBuilder', 'Human Replies'), R(999, 2, 2, '10.2.2', '10.2', 'Surveys', 'Surveys')] });
  const t = (await menus.tree(l.q, l.opt)).newnotemenu;
  assert.deepStrictEqual(keys(t), ['newnotewho', 'newnotereply', 'newnoteadd']);        // the order of the followers, not of this file
  assert.deepStrictEqual(names(t), ['Readers', 'Answer', 'Add']);                       // and the names the ledger gives them today
  assert.strictEqual(t.kids[0].handle, 'WhoReads');                                     // found by the handle it was born with, whatever it is called
  const reply = t.kids[1];
  assert.deepStrictEqual(reply.kids.map(k => [k.k, k.id, k.name]), [['posttype', 4737, 'Human Replies'], ['', 999, 'Surveys']]);
  assert.strictEqual(t.kids[0].kids[0].about, 'About Everyone');
  assert.strictEqual(l.asked.filter(s => /WITH RECURSIVE/.test(s)).length, 1, 'the trees are read in one question');
  const sql = l.asked.find(s => /WITH RECURSIVE/.test(s));
  assert.ok(/l\.type = \$2 AND l\.post_in IS NULL AND l\.post_out IS NULL/.test(sql) && /ORDER BY l\.num/.test(sql), 'the entries are not the users placed under it, in the ledger\'s order');
  assert.ok(/t\.own OR \(t\.upown AND NOT \(t\.id = ANY\(\$3::bigint\[\]\)\)\)/.test(sql) && /t\.depth < 3/.test(sql) && /LIMIT 60/.test(sql), 'a long list of the ledger is walked into, or the read has no end');
  assert.deepStrictEqual(l.asked.find(x => /WITH RECURSIVE/.test(x)) && l.args[3].slice().sort(), [10, 11, 12, 13, 20], 'the users this file wrote are not told to the read');
});

test('the ledger\'s answer says each choice\'s key, whatever it is called today and wherever it stands; one placed since has none', async () => {
  const ids = { payrolltabs: 30, payrolltabsmypayroll: 31, payrolltabsteampayroll: 32, payrolltabstasks: 34 };
  const l = ledger({ ids, rows: [R(30, 0, 0, '30', '', 'PayrollTabs', 'Payroll tabs'), R(34, 1, 1, '30.1', '30', 'PayTasks', 'Work done'), R(31, 1, 2, '30.2', '30', 'PayrollTabsMyPayroll', 'Mine'), R(77, 1, 3, '30.3', '30', 'Bonuses', 'Bonuses')] });
  const t = (await menus.tree(l.q, l.opt)).payrolltabs;
  assert.deepStrictEqual(t.kids.map(e => [e.key, e.name]), [['tasks', 'Work done'], ['mine', 'Mine'], [undefined, 'Bonuses']]);
});

test('a ledger that does not hold a tree yet is answered as this file has it, its lists named as the ledger names them', async () => {
  const l = ledger({ ids: { posttype: 4737, aiapps: 3467924 }, held: [{ id: 4737, handle: 'FormBuilder', name: 'Human Replies', cover: 'far fa-user', about: 'The forms' }] });
  const t = (await menus.tree(l.q, l.opt)).newnotemenu, reply = t.kids[1];
  assert.deepStrictEqual(keys(t), ['newnoteadd', 'newnotereply', 'newnotewho']);
  assert.deepStrictEqual([reply.kids[0].k, reply.kids[0].id, reply.kids[0].handle, reply.kids[0].name], ['posttype', 4737, 'FormBuilder', 'Human Replies']);
  assert.strictEqual(reply.kids[1].name, 'AI Replies');
  assert.strictEqual(l.asked.filter(s => /WITH RECURSIVE/.test(s)).length, 0, 'a tree with no root on the ledger is still looked for');
});

test('a tree whose root is on the ledger with nothing under it is answered as this file has it', async () => {
  const l = ledger({ ids: { newnotemenu: 10 }, rows: [R(10, 0, 0, '10', '', 'NewNoteMenu', 'New Note Menu')] });
  assert.deepStrictEqual(keys((await menus.tree(l.q, l.opt)).newnotemenu), ['newnoteadd', 'newnotereply', 'newnotewho']);
});

// the page's side: the three small functions of page/start.js that read a tree, tried as they are written there
const start = fs.readFileSync(path.join(__dirname, 'page', 'start.js'), 'utf8');
const lines = ['let treeFrom = null, treeAt = new Map();', 'const menuOpen = (k, t) => {', 'const menuNode = key => {', 'const menuKids = key =>', 'const menuChoices = list =>', 'const menuHolds = (n, key) =>'].map(head => { const i = start.indexOf(head); assert.ok(i >= 0, 'not in page/start.js: ' + head);
  const end = head === 'const menuOpen = (k, t) => {' ? start.indexOf(' };\n  const menuNode', i) + 4 : head === 'const menuNode = key => {' ? start.indexOf('\n  };\n', i) + 6 : start.indexOf('\n', i) + 1; return start.slice(i, end); });
const reader = new Function('LEDGER', lines.join('') + '\nreturn { menuNode, menuKids, menuChoices, menuHolds, set: l => { LEDGER = l; } };');

test('the page reads the choices of a menu with their keys, in the ledger\'s order, and leaves out one that has none', () => {
  const t = JSON.parse(JSON.stringify(menus.plains()));
  t.payrolltabs.kids.reverse(); t.payrolltabs.kids.splice(1, 0, { k: '', id: 9, handle: 'Bonuses', name: 'Bonuses', cover: '', about: '', kids: [] });
  const r = reader({ tree: t });
  assert.deepStrictEqual(r.menuChoices('PayrollTabs').map(e => [e.key, e.name]), [['tasks', 'Tasks'], ['team', 'Team members'], ['payroll', 'Team payroll'], ['mine', 'My payroll']]);
  assert.deepStrictEqual(r.menuChoices('ReservationsOrder').map(e => e.key), ['', 'in', 'booked', 'price']);      // (a key may be the empty string: the order a list starts in)
  assert.deepStrictEqual(r.menuChoices('NoSuchMenu'), []);
});

test('the page finds an entry by the handle it was born with, and what stands under it in the ledger\'s order', () => {
  const r = reader({ tree: menus.plains() });
  assert.deepStrictEqual(r.menuKids('NewNoteMenu').map(e => e.k), ['newnoteadd', 'newnotereply', 'newnotewho']);
  assert.strictEqual(r.menuNode('NEWNOTEPUBLIC').name, 'Public');
  assert.ok(r.menuHolds(r.menuNode('NewNoteAIReplies'), 'AIApps') && !r.menuHolds(r.menuNode('NewNoteReply'), 'AIApps'));
  assert.deepStrictEqual(r.menuKids('NoSuchMenu'), []); assert.strictEqual(r.menuNode('NoSuchMenu'), null);
});

test('when the ledger is read again the page reads the trees again, and a page with no trees draws none', () => {
  const r = reader({ tree: menus.plains() }), again = JSON.parse(JSON.stringify(menus.plains()));
  again.newnotemenu.kids.reverse(); again.newnotemenu.kids[0].name = 'Readers';
  assert.strictEqual(r.menuNode('NewNoteWho').name, 'Who can read this note');
  r.set({ tree: again });
  assert.deepStrictEqual(r.menuKids('NewNoteMenu').map(e => e.k), ['newnotewho', 'newnotereply', 'newnoteadd']);
  assert.strictEqual(r.menuNode('NewNoteWho').name, 'Readers');
  r.set({ words: {} }); assert.deepStrictEqual(r.menuKids('NewNoteMenu'), []);
});

Promise.all(waiting).then(() => console.log('menus: ' + passed + ' tests passed'));
