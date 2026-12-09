// Tests for words.js and for the texts of the page. Run: node words.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const words = require('./words');

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const page = fs.readFileSync(path.join(__dirname, 'web', 'app.js'), 'utf8');

test('a text has one handle, made from the text alone', () => {
  assert.strictEqual(words.handleOf('Send'), 'SaySend');
  assert.strictEqual(words.handleOf('Open the chat'), 'SayOpenTheChat');
  assert.strictEqual(words.handleOf('  Open   the\nchat '), 'SayOpenTheChat', 'spaces and line breaks do not make another text');
  const marked = ['send', 'Open The Chat', 'Open the chat.', 'Open the chat {}', 'Open <b>the</b> chat', 'Step 2'].map(words.handleOf);
  for (const h of marked) assert.ok(/^Say[A-Za-z0-9]*\d[0-9a-z]{3}$/.test(h), h + ' carries a mark that begins with a digit');
  assert.strictEqual(new Set(marked).size, marked.length, 'texts with the same words in them are different users');
  assert.ok(!marked.includes('SayOpenTheChat') && !marked.includes('SaySend'));
  const long = words.handleOf('word '.repeat(80));
  assert.ok(long.length <= 55 && /^[A-Za-z0-9]+$/.test(long), 'a handle is letters and digits, 55 at most: ' + long.length);
  assert.strictEqual(words.handleOf('Saved {} items'), words.handleOf('Saved {} items'));
});

test('the calls in a source are found, checked and put right', () => {
  const src = `a = Hx('SaySend', "Send") + Tx('', "Saved {} items", n) + \`\${Mx('SayWrong', "Press <b>Save</b>, then \\"go\\".")}\` + Hx(x, "not a call of ours")`;
  const found = words.calls(src);
  assert.deepStrictEqual(found.map(c => [c.fn, c.handle, c.text]), [['Hx', 'SaySend', 'Send'], ['Tx', '', 'Saved {} items'], ['Mx', 'SayWrong', 'Press <b>Save</b>, then "go".']]);
  assert.strictEqual(words.wrong(src).length, 2);
  const fixed = words.fix(src);
  assert.strictEqual(words.wrong(fixed).length, 0); assert.strictEqual(words.fix(fixed), fixed, 'putting right twice changes nothing');
  assert.ok(fixed.includes("Tx('" + words.handleOf('Saved {} items') + "', \"Saved {} items\", n)"));
});

test('every text of the page names the user its text makes', () => {
  const bad = words.wrong(page);
  assert.strictEqual(bad.length, 0, bad.length + ' texts in web/app.js were edited by hand, or written with no handle yet: run `node tools/words.js --fix`. The first: ' + (bad[0] ? JSON.stringify(bad[0].text.slice(0, 80)) : ''));
  assert.ok(words.calls(page).length > 1000, 'the page writes its texts through Tx, Hx and Mx');
});

test('what the ledger is asked to hold: @Words, a list for each part of the site, each text once', () => {
  const want = words.want([{ file: 'web/app.js', src: page }]), all = [want.root, ...want.lists, ...want.words], handles = all.map(w => w.handle.toLowerCase());
  assert.strictEqual(new Set(handles).size, handles.length, 'no handle twice');
  for (const w of all) {
    assert.ok(/^[A-Za-z0-9]{1,55}$/.test(w.handle) && /[A-Za-z]/.test(w.handle), w.handle + ' is a handle the ledger takes');
    assert.ok(w.name && w.name.length <= words.NAME_MAX && !/\n/.test(w.name), w.handle + ' has a name the ledger takes');
    assert.ok(w.cover && w.by === 'Shervin', w.handle + ' has a picture and is written as @Shervin');
  }
  assert.deepStrictEqual(want.root.under, ['Interface']);
  for (const l of want.lists) assert.ok(l.under.length === 1 && l.under[0][0] === 'Words' && l.under[0][1] > 0 && /^Words/.test(l.handle), l.handle + ' is a list of @Words, with its place');
  const lists = new Set(want.lists.map(l => l.handle)), places = new Map();
  for (const w of want.words) {
    const [list, n] = w.under[0]; assert.ok(lists.has(list) && n > 0, w.handle + ' is under a list');
    assert.ok(!places.has(list + '.' + n), 'two texts in one place of @' + list); places.set(list + '.' + n, 1);
    assert.strictEqual(w.handle, words.handleOf(w.text));
    assert.ok(!w.bio || (words.oneLine(w.text).length > words.NAME_MAX && w.bio === words.oneLine(w.text) && w.name.endsWith('…')), 'a text too long for a name keeps its whole self in the description');
  }
  // the same texts in a second source are the same users, not new ones
  assert.strictEqual(words.want([{ file: 'web/app.js', src: page }, { file: 'web/other.js', src: page }]).words.length, want.words.length);
});

test('what a text says today: null until its user is renamed', () => {
  const w = { text: 'Open the  chat' };
  assert.strictEqual(words.saidNow(w, { name: 'Open the chat', bio: '' }), null);
  assert.strictEqual(words.saidNow(w, { name: 'Open this chat', bio: 'a note' }), 'Open this chat');
  assert.strictEqual(words.saidNow(w, { name: '', bio: '' }), null, 'a user with no name says what the source says');
  const long = { text: 'x '.repeat(200) + 'end' }, born = words.oneLine(long.text);
  assert.strictEqual(words.saidNow(long, { name: born.slice(0, 232) + '…', bio: born }), null);
  assert.strictEqual(words.saidNow(long, { name: 'renamed', bio: born }), null, 'a long text lives in the description: its name is only its beginning');
  assert.strictEqual(words.saidNow(long, { name: born.slice(0, 232) + '…', bio: 'Shorter now' }), 'Shorter now');
});

test('the part of the page a text is written in', () => {
  const src = '  /* ---------- tasks: the app @tasks ----------\n     more */\nA\n  /* ---------- views ---------- */\n  const views = {\n    async home() {\nB\n    },\n    post(tag) {\nC\n  };\nD\n';
  const partOf = words.parts(src);
  assert.deepStrictEqual(['A', 'B', 'C', 'D'].map(x => partOf(src.indexOf('\n' + x + '\n') + 1)), ['tasks', 'the page home', 'the page post', 'views']);
});

// the three functions the page shows its texts through, taken from the page itself
const from = page.indexOf('  const SAID = new Map();'), to = page.indexOf('  const H = handle');
const make = new Function('LEDGER', 'window', page.slice(from, to) + '\nreturn { Tx, Hx, Mx, SAID };');
test('the page shows a text as the source has it, until the ledger renames it', () => {
  assert.ok(from > 0 && to > from, 'the page defines Tx, Hx and Mx');
  let f = make({ said: {} }, {});
  assert.strictEqual(f.Tx('SayA', 'Saved {} of {}', 3, 0), 'Saved 3 of 0');
  assert.strictEqual(f.Tx('SayA', 'Line one\nLine two'), 'Line one\nLine two', 'plain text is given as it is');
  assert.strictEqual(f.Hx('SayB', 'Tom & "Jerry" <b>{}</b>', '<i>x</i>'), 'Tom &#38; &#34;Jerry&#34; &#60;b&#62;<i>x</i>&#60;/b&#62;', 'in HTML the words are made safe and a value is put in as it is');
  assert.strictEqual(f.Mx('SayC', 'Press <b>Save</b> & <script>go</script> {}', 'now'), 'Press <b>Save</b> &#38; &#60;script&#62;go&#60;/script&#62; now', 'only plain <b>, <i>, <code>… are drawn');
  assert.strictEqual(f.Mx('SayC', '<b onclick="x">no</b>'), '&#60;b onclick=&#34;x&#34;&#62;no</b>', 'a tag with anything in it is not');
  assert.strictEqual(f.Hx('SayD', 'One {} two {} three', 1), 'One 1 two  three', 'a value that is missing leaves its place empty');
  assert.strictEqual(f.SAID.get('SayA'), 'Line one\nLine two');
  f = make({ said: { SayA: 'Kept {1}: {} / {}', SayB: '<img src=x onerror=alert(1)> {}' } }, {});
  assert.strictEqual(f.Tx('SayA', 'Saved {} of {}', 3, 0), 'Kept {1}: 3 / 0', 'a renamed text is shown, its values where its new name puts them');
  assert.strictEqual(f.Hx('SayB', 'Hello {}', 'you'), '&#60;img src=x onerror=alert(1)&#62; you', 'a name from the ledger is never read as HTML');
  // before the ledger's words are read, a text is still shown
  f = new Function('window', page.slice(from, to) + '\nreturn Tx("SayA", "Early {}", 1);')({ MENCH_WORDS: { said: { SayA: 'Sooner {}' } } });
  assert.strictEqual(f, 'Sooner 1');
});

// With a parser at hand, read the page for texts still written bare. Without one this is skipped: the texts are then
// wrapped by whoever next runs the tool where the parser is.
test('no text of the page is written bare', () => {
  const tool = require('./tools/words.js'), acorn = tool.findAcorn();
  if (!acorn) return console.log('words: the page was not read for bare texts (no parser here)');
  const { edits } = tool.wrap(page, acorn);
  assert.strictEqual(edits.length, 0, edits.length + ' texts in web/app.js are written bare: run `node tools/words.js --write`. The first: ' + (edits[0] ? JSON.stringify(edits[0].text.slice(0, 80)) + ' on line ' + page.slice(0, edits[0].at).split('\n').length : ''));
});

console.log(process.exitCode ? 'words: some tests failed' : 'words: ' + passed + ' tests passed');
