// The bar of the writing window (Shervin, 17 December 2026, 1:51 pm): a plus that holds what is added to a post, then Reply,
// then Project. What he asked for is read from the page's own code here, so a later change that puts a button back in the
// row, changes the order of the plus menu's lines, or lists the AI commands in a menu again is caught at the next push.
// The window itself is tried in a browser (the notes of that day say how); this needs none. Run: node page/writing.bar.test.js
// Since 21 December 2026 (11:06 am: "This entire menu should be mapped ... there's only code that reads the chain") the bar
// and its menus are a tree of users on the ledger (menus.js): what stands in them, in which order and under which name is
// the ledger's, so the order he asked for is checked where it is written once (the tree as menus.js starts it), and the
// page is checked to draw what the tree holds and to type no title of its own.
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const menus = require('../menus');
const TREE = menus.plains().newnotemenu, under = key => { let hit = null; const walk = n => { if (n.k === key) hit = n; n.kids.forEach(walk); }; walk(TREE); return hit.kids.map(k => k.k); };
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const writing = read('page/writing.js'), composer = read('page/composer.js'), typing = read('page/typing.js'), emoji = read('page/emoji.js'), server = read('server.js'), css = read('web/styles.css');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
// one statement of the page that begins with these words, up to the line that ends it
const piece = (src, head, end = ';\n') => { const i = src.indexOf(head); assert.ok(i >= 0, 'not found in the page: ' + head); return src.slice(i, src.indexOf(end, i) + end.length); };
const order = (src, marks) => marks.map(m => { const i = src.indexOf(m); assert.ok(i >= 0, 'not there: ' + m); return i; });
const rising = list => list.every((x, i) => i === 0 || x > list[i - 1]);

test('the row holds the bar and Publish, and nothing else to press', () => {
  const row = piece(composer, "+ '<div class=\"row\">'", "</button></div>'");
  assert.ok(row.includes('+ barBtns()'), 'the row no longer draws the bar');
  assert.strictEqual((row.match(/<button/g) || []).length, 1, 'a button was put back into the row beside the bar: only Publish stands there');
  assert.ok(/<input type="file" id="upfile"[^>]* hidden>/.test(row), 'the file chooser an upload opens is gone, or is shown');
  for (const gone of ['data-upload', 'data-emoji', 'data-private', 'privBtn(', 'refBtns(', 'data-who']) assert.ok(!row.includes(gone), gone + ' is in the row again: it is a line of the plus menu');
});

test('the bar is the plus, then Reply, then who reads the note (the Team button was merged into it on 18 December, 5:20 am)', () => {
  const bar = piece(writing, 'const barBtns = () =>');
  assert.deepStrictEqual(under('newnotemenu'), ['newnoteadd', 'newnotereply', 'newnotewho'], 'the three no longer start in that order');
  assert.ok(bar.includes("menuKids('NewNoteMenu').map(barBtn)") && !bar.includes('projBtn') && !bar.includes('wprojslot'), 'the bar is no longer the entries the ledger places under @NewNoteMenu, in their order, or the Team button is back');
  const btn = piece(writing, 'const barBtn = e =>');
  assert.ok(btn.includes("e.k === 'newnoteadd' ? barAdd(e)") && btn.includes("e.k === 'newnotereply' ? replyBtn(e)") && btn.includes("e.k === 'newnotewho' ? whoBtn()") && btn.includes(': barMore(e)'), 'an entry of the bar is no longer drawn by the handle it was born with, or one placed on the ledger since is left out');
  const plus = piece(writing, 'const barAdd = e =>');
  assert.ok(plus.includes('data-wdrop="add"') && plus.includes("coverIcon(e.cover, 'plus')") && plus.includes('title="\' + esc(e.name) + \'"'), 'the plus no longer wears its entry\'s icon (a plus) and says its name');
  const pick = piece(writing, 'const wpick = (kind, id, word, tip) =>');
  assert.ok(pick.includes("icon('chevron-down')") && !/coverIcon|wic\(|pic\(/.test(pick), 'Reply and Project say a word beside a downwards arrow, with no picture');
  assert.ok(!/projBtn|projPick|projMenu|data-kind="project"/.test(writing + typing), 'a button of its own references a team again: a team is chosen where who reads the note is said');
});

test('the plus menu is four lines in his order: an upload, to a user, to a post, an emoji (the lock left it on 18 December)', () => {
  assert.deepStrictEqual(under('newnoteadd'), ['newnoteupload', 'newnotetosource', 'newnotetonote', 'newnoteemoji'], 'the lines of the plus menu no longer start in his order');
  assert.ok(piece(writing, 'const addMenu = () =>').includes("menuKids('NewNoteAdd').map(addLine)"), 'the plus menu is no longer the entries the ledger places under @NewNoteAdd, in their order');
  const menu = piece(writing, 'const addLine = e =>');
  assert.ok(rising(order(menu, ["e.k === 'newnoteupload'", "e.k === 'newnoteemoji'", 'subKind(e) ? wsubOf(subKind(e), e)', 'data-insline'])), 'a line of the plus menu no longer does what its entry was born to do');
  assert.ok(/e\.k === 'newnoteupload' \? \(SITE\.uploads \? wline\('data-upload/.test(menu), 'Upload is offered where the site keeps no files');
  assert.ok(!menu.includes('menuitemcheckbox') && !menu.includes('"Locked to you"'), 'the lock is a line of the plus menu again: who can read a post is its own button');
  const kind = piece(writing, 'const subKind = e =>');
  assert.ok(kind.includes("e.k === 'newnotetosource' || menuHolds(e, 'Mentions') ? 'user'") && kind.includes("e.k === 'newnotetonote' || menuHolds(e, 'Ideas') ? 'post'"), 'To a user and To a post no longer open the ledger\'s kinds of link');
  const sub = piece(writing, 'const wsubOf = (kind, e) =>');
  assert.ok(sub.includes('aria-haspopup="true"') && sub.includes('aria-expanded="false"') && sub.includes('class="wsub"'), 'a link no longer opens a second level');
});

test('a second level opens on the pointer resting on its line, and on a press; one at a time', () => {
  assert.ok(/addEventListener\('mouseover', e => \{\s+if \(!e\.target\.closest \|\| !window\.matchMedia\('\(hover: hover\)'\)\.matches\) return;/.test(writing), 'resting on a line opens nothing any more');
  assert.ok(writing.includes("return subOpen(par.getAttribute('aria-expanded') === 'true' ? '' : par.dataset.wsub, e.detail === 0);"), 'a press no longer opens and closes a second level');
  const open = piece(writing, 'async function subOpen(kind, focus) {', '\n  }\n');
  assert.ok(/if \(list && !on\) list\.hidden = true;/.test(open), 'two second levels can be open at once');
  assert.ok(open.includes("k.key === (kind === 'user' ? 'mentions' : 'ideas')"), 'the kinds of link are no longer the ledger\'s own');
});

test('who can read a post is a third button: Public by default, Just me, or a project; Public asks before removing other limits', () => {
  // Shervin, 18 December 2026, 4:32 am
  assert.ok(composer.includes("const privLine = () => ';@' + (ME ? ME.handle : '');"));
  assert.ok(!writing.includes('data-private') && !composer.includes('data-private'), 'the lock is a line of the plus menu again');
  assert.strictEqual(under('newnotemenu')[2], 'newnotewho', 'who can read the note is no longer the third button');
  assert.ok(/const whoBtn = \(\) => ME \? wpick\('who', 'wwhol', W\('NewNotePublic'\)/.test(writing), 'the button no longer says Public (as the ledger names it) until the post is limited');
  assert.ok(composer.includes("w.mine ? W('NewNoteJustMe')\n    : W('NewNotePublic') + (w.pub.length"), 'the button no longer says who reads the note by the names the ledger gives Just me and Public');
  const menu = piece(writing, 'function whoMenu(mine) {', '\n  }\n');
  assert.deepStrictEqual(under('newnotewho'), ['newnoteasanswered', 'newnotepublic', 'newnoteforteam', 'newnotejustme', 'workspaces'], 'the menu no longer starts as the readers of the note a reply answers, Public, Public for a team, Just me, then the teams');
  assert.ok(menu.includes("menuKids('NewNoteWho').map(e => e.k === 'newnoteasanswered' ? (draft.keep ? whoRow('keep'") && rising(order(menu, ["whoRow('keep'", "whoRow('public'", 'forTeam(e)', "whoRow('me'", "e.k === 'workspaces' ? list.filter(x => !x.under"])), 'the menu is no longer the entries the ledger places under @NewNoteWho');
  // Shervin, 18 December 2026, 5:41 am: a team shows that it has teams under it, and opens them level by level
  assert.ok(menu.includes("list.filter(x => !x.under || !list.some(y => y.id === x.under)).map(team)") && menu.includes('data-gopen="\' + id + \'"') && menu.includes("kids.map(team).join('')"), 'a team no longer opens the teams under it');
  assert.ok(writing.includes("if (o !== b && !($(o.getAttribute('aria-controls')) || o).contains(b)) gOpen(o, false);"), 'opening a team under a team closes the team above it');
  const pick = piece(composer, 'async function whoPick(to) {', '\n  }\n');
  assert.ok(/else if \(open && w\.others\.length\) \{[\s\S]*await sure\(/.test(pick) && pick.includes("if (!ok || !$('ta')) return;"), 'Public removes limits the writer typed without asking first');
  assert.ok(pick.includes("...(open || to === 'keep' || draft.keep ? w.others.map(x => x.mark) : [])"), 'Just me or a team takes out a limit the writer typed in a note of their own');
  assert.ok(composer.includes("ps = list.filter(w => limitIn(t, ';@' + w.handle))"), 'a team no longer limits a note with ;@');
  assert.ok(composer.includes("if (fresh) whoKeep(to);") && composer.includes("const whoFresh = () => !draft.edit && !draft.reply;") && composer.includes("draft.who = whoFresh() &&"), 'what was chosen is no longer remembered for the next new note, or is applied to a reply or a change');
  const due = piece(composer, 'function whoDue() {', '\n  }\n');
  assert.ok(due.includes("if (!proj.list.some(x => x.handle.toLowerCase() === h)) { draft.who = ''; return whoKeep(''); }"), 'a team its member left is applied to a new note');
  // Shervin, 22 December 2026, 1:27 pm: remembered on the ledger, so on every device (apps/44403.js)
  assert.ok(composer.includes("post('/api/newnote', { who: v })") && !composer.includes('localStorage.setItem'), 'what was chosen is kept by one browser again');
});

test('a reply starts with the readers of the note it answers, and Public asks first', () => {
  // Shervin, 22 December 2026, 1:27 pm
  assert.ok(composer.includes("draft.reply ? (draft.keep && !draft.pub && !draft.kept ? draft.keep.lines : [])"), 'a reply no longer carries the limits of the note it answers under its first words');
  assert.ok(composer.includes("get('/api/readers/' + encodeURIComponent(to))"), 'the window of a reply no longer asks who may read the note it answers');
  const pick = piece(composer, 'async function whoPick(to) {', '\n  }\n'), typing = read('page/typing.js');
  assert.ok(pick.includes('if (open && draft.reply && draft.keep) { if (!(await replyOpen()) || !$(\'ta\')) return; }'), 'a reply to a limited note is made public without a question');
  assert.ok(typing.includes('if (draft.reply && draft.keep && !draft.pub && !lockSync(f.text.value) && !(await replyOpen()))'), 'a reply whose limits were taken out by hand is published without a question');
  assert.ok(typing.includes("...(draft.reply && draft.pub ? { public: true } : {})") && server.includes("const kept = edit || body.public === true ? [] : await readers.due(body.text, me);"), 'the server no longer keeps a reply to the readers of the note it answers');
  const menu = piece(writing, 'function whoMenu(mine) {', '\n  }\n');
  assert.ok(menu.includes("draft.keep ? whoRow('keep'"), 'the readers of the note are no choice of the menu');
  assert.ok(read('page/manyatonce.js').includes('p.readers && p.readers.length'), 'the box under a limited note no longer says who reads a reply');
});

test('the emoji list opens from its line, and closes by a button of its own', () => {
  assert.ok(emoji.includes("if (open) { e.preventDefault(); refShut(); return emojiOpen(open); }"));
  assert.ok(emoji.includes('data-emojix') && emoji.includes("if (e.target.closest('[data-emojix]'))"), 'the emoji list has no way to close since its button left the row');
});

test('Reply is two lists side by side: the forms on the left, the AI apps with their versions on the right', () => {
  const menu = piece(writing, 'function replyMenu() {', '\n  }\n');
  assert.deepStrictEqual(under('newnotereply'), ['posttype', 'newnoteaireplies'], 'the two lists no longer start side by side, people first');
  assert.deepStrictEqual(under('newnoteaireplies'), ['aiapps'], 'AI Replies no longer holds the ledger\'s list of AI');
  assert.ok(menu.includes('<div class="wcols">\' + menuKids(\'NewNoteReply\').map(col).join(\'\') + \'</div>'), 'the lists are no longer the entries the ledger places under @NewNoteReply, side by side');
  assert.ok(/const forms = e => L\.forms && L\.forms\.items\.length \? wcol\(\{ \.\.\.L\.forms, handle: e\.handle \|\| L\.forms\.handle, name: e\.name \|\| L\.forms\.name, /.test(menu), 'the left is no longer headed by the name the ledger gives the list of forms');
  assert.ok(/const ai = e => L\.ai && L\.ai\.items\.length \? wcol\(\{ \.\.\.L\.ai, handle: e\.handle, name: e\.name, /.test(menu) && menu.includes('data-gopen') && menu.includes('class="gsub"'), 'the right is no longer headed by its entry\'s name, with the AI apps each opening its versions');
  assert.ok(menu.includes("e.k === 'posttype' ? forms(e) : e.k === 'newnoteaireplies' || e.k === 'aiapps' || menuHolds(e, 'AIApps') ? ai(e) : e.k ? '' : any(e)"), 'a list of Reply is no longer told by the handle its entry was born with, or one placed on the ledger since is left out');
  assert.ok(!/commands/i.test(menu) && !writing.includes('const wcmds'), 'the AI commands are a list of the menu again: they are the options of an AI reply');
  assert.ok(/\.wdrop \.wcols \{ grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\); \}/.test(css), 'the stylesheet no longer sets two lists side by side');
});

test('the list of forms is named Human Replies on the ledger, as him', () => {
  assert.ok(server.includes("['FormBuilder', 'Form Builder', 'Human Replies', 'Shervin']"), 'the list of forms is no longer renamed at a start');
});

test('what is chosen is said on the buttons: replies with commas between, a project by its name', () => {
  const sync = piece(writing, 'function pickSync(on) {', '\n  }\n');
  assert.ok(sync.includes("names.join(', ')") && sync.includes("[...pickedOf(formsOf(), on), ...pickedOf(aiEntries(), on)]"), 'Reply no longer says the forms and the AI the post references');
  assert.ok(!sync.includes('wprojl'), 'a Team button is spoken for again');
  // the one rule that needs nothing of the page: the names of what the words reference, in the list's own order, whatever the case
  const pickedOf = new Function('return ' + /const pickedOf = ([^\n]+);\n/.exec(writing)[1])();
  const list = [{ handle: 'SingleChoice', name: 'Single Choice' }, { handle: 'ChatGPT', name: 'ChatGPT' }, { handle: 'Claude', name: '' }];
  assert.deepStrictEqual(pickedOf(list, new Set(['claude', 'singlechoice'])), ['Single Choice', 'Claude']);
  assert.deepStrictEqual(pickedOf(list, new Set()), []);
  assert.ok(writing.includes('setsSync(on, ta.value); choiceSync(on); pickSync(on); };'), 'the buttons no longer follow the words as they change');
});

test('a reply pressed in the menu is a form or an AI; a project is one of them only', () => {
  assert.ok(typing.includes("if (whole.closest('#wdrop[data-kind=\"reply\"]') && whole.dataset.wany === undefined) { if (whole.dataset.wform) formPick(whole); else aiPick(whole); } else insLine(whole.dataset.insline);"));
  assert.ok(!typing.includes('projPick'));

});

test('how an AI answers stands in the line of that AI in the list of references, in groups, with no X', () => {
  // Shervin, 22 December 2026, 1:27 pm: "Move the AI commands into the reference box"
  assert.ok(!/id="wsai"|aiSets\(\)|data-wsetsx/.test(writing + composer), 'the panel above the bar, or its X, is back');
  const sync = piece(writing, 'function setsSync(on, text) {', '\n  }\n');
  assert.ok(sync.includes("formSets.get('ai')") && sync.includes('lineAt(asked.at)') && sync.includes("...(asked ? ['ai'] : [])"), 'the panel no longer stands in the line of the AI, or stays when the note asks no AI any more');
  const asked = piece(writing, 'function aiAsked(on) {', '\n  }\n');
  assert.ok(asked.includes('cmds.find(x => hasRef(on, x.handle))'), 'a command with no AI beside it no longer shows the panel: the Default AI answers it');
  assert.ok(writing.includes("menuKids('AICommandGroups')") && writing.includes('all[all.length - 1].items.push(...rest)'), 'the groups are no longer the ledger\'s, or a command in none of them is not shown');
  const row = /const aiRow = x => ([^\n]+)\n/.exec(writing); assert.ok(row && row[1].includes('esc(x.about)'), 'a command no longer says what it does');
  assert.ok(writing.includes("s.of === x.of && on.has(s.handle.toLowerCase())"), 'two commands that cannot both hold can both be chosen');
  assert.ok(writing.includes("const setsIn = box => !box ? [] : box.dataset.form === 'ai' ? aiSetsOf() : setsOf(box.dataset.form);"), 'a press on a command no longer finds it');
  const served = piece(server, 'async function formSettings() {', '\n}\n');
  assert.ok(served.includes('ai.commandsId()') && served.includes('settingsMemo.data = { forms, ai: asked };') && /dl\.user_out = s\.id[\s\S]*AS hint\s+FROM mench\.links fl/.test(served), 'the server no longer reads the AI commands with the data type each is placed under');
  assert.ok(rising(order(composer, ['id="wsets"', "'<div class=\"row\">'", 'id="wdrop"'])), 'the list no longer stands above the bar, with the open menu under the bar');
});

test('the bar keeps its place while a menu is open', () => {
  const keep = piece(writing, 'function wkeep(how, show) {', '\n  }\n');
  for (const part of ["how === 'open'", "how === 'grow'", 'd.scrollTop += slip', "d.style.marginTop", "d.style.height"]) assert.ok(keep.includes(part), 'the place of the bar is no longer kept: ' + part);
  assert.ok(writing.includes("if (!b.hidden) wkeep(); else if (wbar.near) wbarSeen();"), 'what is added above the bar is no longer watched for');
  assert.ok(composer.includes('wwatch();') && /d\.addEventListener\('close', \(\) => \{ wfree\(\);/.test(composer), 'the window is not watched as it opens, or is left held as it closes');
});

test('Reply is two lists side by side at every width; Project has no headline, and more than 13 projects are searched', () => {
  // Shervin, 18 December 2026, 2:15 am
  const last = css.lastIndexOf('.wdrop .wcols {'), rule = css.slice(last, css.indexOf('}', last));
  assert.ok(rule.includes('grid-template-columns: minmax(0, 1fr) minmax(0, 1fr)') && !/@(container|media)[^{]*\{\s*\.wdrop \.wcols \{ grid-template-columns: minmax\(0, 1fr\); \}/.test(css.slice(last)), 'the two lists of Reply stand one under the other again somewhere');
  const menu = piece(writing, 'function whoMenu(mine) {', '\n  }\n');
  assert.ok(!menu.includes('wcol(') && !menu.includes('whead'), 'the projects have a headline again');
  assert.ok(writing.includes('const PROJMANY = 13;') && menu.includes('many = list.length > PROJMANY') && menu.includes('id="wprojq"'), 'more than 13 projects are no longer searched');
  assert.ok(writing.includes("if (e.target.id === 'wprojq') projFind();"), 'what is typed in the search no longer filters the projects');
});

test('a form\'s settings stand inside its reference, with no X; a previewed photo has no X either', () => {
  // Shervin, 18 December 2026, 2:17 am
  const sync = piece(writing, 'function setsSync(on, text) {', '\n  }\n');
  assert.ok(sync.includes("'#plan .refl li[data-ref=\"'") && sync.includes('home.appendChild(el)'), 'a form\'s settings are no longer put into its line of the list of references');
  assert.ok(!sync.includes('wshead'), 'a form\'s settings have a headline again');
  assert.ok(sync.includes('formSets.delete(id)') && sync.includes('!keep.has(id)'), 'the settings no longer leave with their form\'s reference');
  assert.ok(writing.includes('setsHold();') && /function setsHold\(\)/.test(writing), 'the settings are not set aside while the list is written again');
  const media = read('page/media.js'), pre = piece(media, 'function upPreview(refs) {', '\n  }\n');
  assert.ok(!pre.includes('<button') && !media.includes('data-unup'), 'a previewed photo has a button to take it out again');
});

test('no title of the bar or of its menus is typed in the page: each is the name of its entry on the ledger', () => {
  // Shervin, 21 December 2026, 11:06 am: "a platform that has very little code or any titles written inside of it"
  for (const said of ['Ask', 'Public', 'Just me', 'Upload', 'To a source', 'To a note', 'Emoji', 'AI Replies', 'Add to your note', 'Who can read this note', 'Everyone can read it', 'Only you can read it'])
    assert.ok(!(writing + composer).includes(', "' + said + '")'), '"' + said + '" is typed in the page again: it is the name of a user under @NewNoteMenu');
  const all = []; (function walk(n) { all.push(n.name); n.kids.forEach(walk); })(TREE);
  for (const said of ['Ask', 'Public', 'Just me', 'Upload', 'To a source', 'To a note', 'Emoji', 'AI Replies', 'Add to your note', 'Who can read this note']) assert.ok(all.includes(said), '"' + said + '" is no entry of the tree menus.js writes');
  assert.ok(server.includes("tree: menuTrees.wire(trees = await menuTrees.tree(q, { idsOf: born.idsOf, include: pub.INCLUDE, order: ledgerOrder.UNDER })"), 'the trees are no longer part of what the server remembers of the ledger and sends with every page');
});

console.log('writing.bar: ' + passed + ' tests passed');
