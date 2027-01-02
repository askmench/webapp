// Tests for apps/3901966.js and say.js, and for the texts of the page and of the server. Run: node apps/3901966.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const words = require('./3901966'), terms = require('./7780728');

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const page = require('../pageparts').code();

test('a text has one handle, made from the text alone', () => {
  assert.strictEqual(words.handleOf('Send'), 'SaySend');
  assert.strictEqual(words.handleOf('Open the chat'), 'SayOpenTheChat');
  assert.strictEqual(words.handleOf('  Open   the\nchat '), 'SayOpenTheChat', 'spaces and line breaks do not make another text');
  const marked = ['send', 'Open The Chat', 'Open the chat.', 'Open the chat {}', 'Open <b>the</b> chat', 'Step 2'].map(words.handleOf);
  for (const h of marked) assert.ok(/^Say[A-Za-z0-9]*\d[0-9a-z]{3}$/.test(h), h + ' carries a mark that begins with a digit');
  assert.strictEqual(new Set(marked).size, marked.length, 'texts with the same words in them are different entities');
  assert.ok(!marked.includes('SayOpenTheChat') && !marked.includes('SaySend'));
  const long = words.handleOf('word '.repeat(80));
  assert.ok(long.length <= 55 && /^[A-Za-z0-9]+$/.test(long), 'a handle is letters and digits, 55 at most: ' + long.length);
  assert.strictEqual(words.handleOf('Saved {} items'), words.handleOf('Saved {} items'));
});

test('the calls in an entity are found, checked and put right', () => {
  const src = `a = Hx('SaySend', "Send") + Tx('', "Saved {} items", n) + \`\${Mx('SayWrong', "Press <b>Save</b>, then \\"go\\".")}\` + Hx(x, "not a call of ours")`;
  const found = words.calls(src);
  assert.deepStrictEqual(found.map(c => [c.fn, c.handle, c.text]), [['Hx', 'SaySend', 'Send'], ['Tx', '', 'Saved {} items'], ['Mx', 'SayWrong', 'Press <b>Save</b>, then "go".']]);
  assert.strictEqual(words.wrong(src).length, 2);
  const fixed = words.fix(src);
  assert.strictEqual(words.wrong(fixed).length, 0); assert.strictEqual(words.fix(fixed), fixed, 'putting right twice changes nothing');
  assert.ok(fixed.includes("Tx('" + words.handleOf('Saved {} items') + "', \"Saved {} items\", n)"));
});

test('every text of the page names the entity its text makes', () => {
  const bad = words.wrong(page);
  assert.strictEqual(bad.length, 0, bad.length + ' texts of the page were edited by hand, or written with no handle yet: run `node tools/words.js --fix`. The first: ' + (bad[0] ? JSON.stringify(bad[0].text.slice(0, 80)) : ''));
  assert.ok(words.calls(page).length > 1000, 'the page writes its texts through Tx, Hx and Mx');
});

test('what Mench is asked to hold: @Words, a list for each part of the site, each text once', () => {
  const want = words.want([{ file: 'web/app.js', src: page }]), all = [want.root, ...want.lists, ...want.words], handles = all.map(w => w.handle.toLowerCase());
  assert.strictEqual(new Set(handles).size, handles.length, 'no handle twice');
  for (const w of all) {
    assert.ok(/^[A-Za-z0-9]{1,55}$/.test(w.handle) && /[A-Za-z]/.test(w.handle), w.handle + ' is a handle Mench takes');
    assert.ok(w.name && w.name.length <= words.NAME_MAX && !/\n/.test(w.name), w.handle + ' has a name Mench takes');
    assert.ok(w.cover && !w.by, w.handle + ' has a picture, and is written by the site: nobody has read it as their own words');
  }
  assert.deepStrictEqual(want.root.under, [['Interface']]);
  for (const l of want.lists) assert.ok(l.under.length === 1 && l.under[0][0] === 'Words' && l.under[0][1] > 0 && /^Words/.test(l.handle), l.handle + ' is a list of @Words, with its place');
  const lists = new Set(want.lists.map(l => l.handle)), places = new Map();
  for (const w of want.words) {
    const [list, n] = w.under[0]; assert.ok(lists.has(list) && n > 0, w.handle + ' is under a list');
    assert.ok(!places.has(list + '.' + n), 'two texts in one place of @' + list); places.set(list + '.' + n, 1);
    assert.strictEqual(w.handle, words.handleOf(w.text));
    assert.ok(!w.bio || (words.oneLine(w.text).length > words.NAME_MAX && w.bio === words.oneLine(w.text) && w.name.endsWith('…')), 'a text too long for a name keeps its whole self in the description');
  }
  // the same texts in a second source are the same entities, not new ones
  assert.strictEqual(words.want([{ file: 'web/app.js', src: page }, { file: 'web/other.js', src: page }]).words.length, want.words.length);
});

test('what a text says today: null until its entity is renamed', () => {
  const w = { text: 'Open the  chat' };
  assert.strictEqual(words.saidNow(w, { name: 'Open the chat', bio: '' }), null);
  assert.strictEqual(words.saidNow(w, { name: 'Open this chat', bio: 'an intent' }), 'Open this chat');
  assert.strictEqual(words.saidNow(w, { name: '', bio: '' }), null, 'an entity with no name says what the entity says');
  const long = { text: 'x '.repeat(200) + 'end' }, born = words.oneLine(long.text);
  assert.strictEqual(words.saidNow(long, { name: born.slice(0, 232) + '…', bio: born }), null);
  assert.strictEqual(words.saidNow(long, { name: 'renamed', bio: born }), null, 'a long text lives in the description: its name is only its beginning');
  assert.strictEqual(words.saidNow(long, { name: born.slice(0, 232) + '…', bio: 'Shorter now' }), 'Shorter now');
});

test('the part of the page a text is written in', () => {
  const src = '  /* ---------- tasks: the app @tasks ----------\n     more */\nA\n  /* ---------- views ---------- */\n  const views = {\n    async home() {\nB\n    },\n    intent(tag) {\nC\n  };\nD\n';
  const partOf = words.parts(src);
  assert.deepStrictEqual(['A', 'B', 'C', 'D'].map(x => partOf(src.indexOf('\n' + x + '\n') + 1)), ['tasks', 'the page home', 'the page intent', 'views']);
});

// the three functions the page shows its texts through, taken from the page itself
const from = page.indexOf('  const SAID = new Map();'), to = page.indexOf('  const H = handle');
const make = new Function('LEGEND', 'window', page.slice(from, to) + '\nreturn { Tx, Hx, Mx, SAID };');
test('the page shows a text as the code has it, until Mench renames it', () => {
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
  assert.strictEqual(f.Hx('SayB', 'Hello {}', 'you'), '&#60;img src=x onerror=alert(1)&#62; you', 'a name from Mench is never read as HTML');
  // before Mench's words are read, a text is still shown
  f = new Function('window', page.slice(from, to) + '\nreturn Tx("SayA", "Early {}", 1);')({ MENCH_WORDS: { said: { SayA: 'Sooner {}' } } });
  assert.strictEqual(f, 'Sooner 1');
});

// With a parser at hand, read the page for texts still written bare. Without one this is skipped: the texts are then
// wrapped by whoever next runs the tool where the parser is.
test('no text of the page is written bare', () => {
  const tool = require('../tools/words.js'), acorn = tool.findAcorn();
  if (!acorn) return console.log('words: the page was not read for bare texts (no parser here)');
  const { edits } = tool.wrap(page, acorn);
  assert.strictEqual(edits.length, 0, edits.length + ' texts of the page are written bare: run `node tools/words.js --write`. The first: ' + (edits[0] ? JSON.stringify(edits[0].text.slice(0, 80)) + ' on line ' + page.slice(0, edits[0].at).split('\n').length + ' of the joined code (node pageparts.js <line> says which part that is)' : ''));
});

// ---- what the server says in its own words (say.js)
const Sx = require('../say'), sources = words.sources(require('path').join(__dirname, '..')), server = sources.filter(s => s.server);
test('the server says a text as the code has it, until Mench renames it', () => {
  Sx.told({});
  assert.strictEqual(Sx('SayA', 'Saved {} of {}', 3, 0), 'Saved 3 of 0');
  assert.strictEqual(Sx('SayA', 'No value here'), 'No value here');
  assert.strictEqual(Sx('SayA', 'One {} two {} three', 1), 'One 1 two  three', 'a value that is missing leaves its place empty');
  Sx.told({ SayA: 'Kept: {} / {}', SayB: '', SayC: 7 });
  assert.strictEqual(Sx('SayA', 'Saved {} of {}', 3, 0), 'Kept: 3 / 0', 'a renamed text is said, its values where its new name puts them');
  assert.strictEqual(Sx('SayB', 'Still this'), 'Still this', 'an entity with no name says what the entity says');
  assert.strictEqual(Sx('SayC', 'And this'), 'And this', 'only words are taken from Mench');
  assert.strictEqual(Sx.changed(), 1);
  Sx.told({ SayA: 'Fewer places' });
  assert.strictEqual(Sx('SayA', 'Saved {} of {}', 3, 0), 'Fewer places', 'a value with no place left is left out');
  Sx.told(null); assert.strictEqual(Sx('SayA', 'Saved {} of {}', 3, 0), 'Saved 3 of 0'); assert.strictEqual(Sx.changed(), 0);
});

test('a text that must carry a code is never said without it', () => {
  Sx.told({ SayCode: 'Your code: {}', SayLost: 'Use the code we sent you' });
  const written = '482913 is your sign-in code for Mench';
  assert.strictEqual(Sx.carrying(Sx('SayCode', '{} is your {} for {}', '482913', 'sign-in code', 'Mench'), written, '482913'), 'Your code: 482913', 'renamed with a place for the code: said as renamed');
  assert.strictEqual(Sx.carrying(Sx('SayLost', '{} is your {} for {}', '482913', 'sign-in code', 'Mench'), written, '482913'), written, 'renamed with no place for it: said as it is written');
  Sx.told({});
});

test('every text of the server names the entity its text makes, and is read when it is said', () => {
  let calls = 0;
  for (const { file, src } of server) {
    const found = words.calls(src), bad = words.wrong(src);
    calls += found.length;
    assert.strictEqual(bad.length, 0, bad.length + ' texts in ' + file + ' were edited by hand, or written with no handle yet: run `node tools/words.js --fix`. The first: ' + (bad[0] ? JSON.stringify(bad[0].text.slice(0, 80)) : ''));
    assert.ok(found.every(c => c.fn === 'Sx'), file + ' writes its texts through Sx alone');
    assert.ok(!found.length || /^const Sx = require\('\.\.?\/say'\);/m.test(src), file + ' calls Sx and does not require say.js');
    for (const c of found) assert.ok(!/[\r\n]/.test(c.text), 'a text of ' + file + ' runs over several lines, and would lose them once renamed: ' + JSON.stringify(c.text.slice(0, 60)));
  }
  assert.ok(calls > 800, 'the server writes its texts through Sx: ' + calls);
  for (const { file, src } of sources) for (const c of words.calls(src)) assert.ok(!/[\r\n]/.test(c.text), 'a text of ' + file + ' runs over several lines: ' + JSON.stringify(c.text.slice(0, 60)));
});

test('the texts of the server are listed under what the server answers, by subject', () => {
  const want = words.want(sources), lists = new Map(want.lists.map(l => [l.handle, l])), handles = [want.root, ...want.lists, ...want.words].map(w => w.handle.toLowerCase());
  assert.strictEqual(new Set(handles).size, handles.length, 'no handle twice, across the page and the server');
  for (const l of want.lists) assert.ok(/^[A-Za-z0-9]{1,55}$/.test(l.handle), l.handle + ' is a handle Mench takes');
  assert.ok(lists.has('WordsWhatTheServerAnswers') && lists.has('WordsWhatTheServerAnswersAboutTasks') && lists.has('WordsWhatTheServerAnswersAboutConnectors') && lists.has('WordsWhatTheServerAnswersAboutTestCases'));
  assert.strictEqual(words.serverPart('apps/3904545.js'), words.serverPart('apps/43017.js'), 'the entities of one app are one list');
  // a text the page and the server both write is one entity, listed where it is written first
  const both = words.want([{ file: 'web/app.js', src: `Tx('SaySignInFirst', "Sign in first")` }, { file: 'apps/3897375.js', src: `Sx('SaySignInFirst', "Sign in first")` }]);
  assert.strictEqual(both.words.length, 1); assert.ok(!/Server/.test(both.words[0].under[0][0]));
});

// With a parser at hand, read the server's sources for refusals still written bare, and for a text kept in a table from
// the start, which would never follow Mench.
test('no refusal of the server is written bare, and none is read before it is said', () => {
  const tool = require('../tools/words.js'), acorn = tool.findAcorn();
  if (!acorn) return console.log('words: the server was not read for bare texts (no parser here)');
  for (const { file, src } of server) {
    const { edits, report } = tool.wrap(src, acorn, { server: true });
    assert.strictEqual(edits.length, 0, edits.length + ' texts in ' + file + ' are written bare: run `node tools/words.js --write`. The first: ' + (edits[0] ? JSON.stringify(String(edits[0].text).slice(0, 80)) : ''));
    assert.strictEqual(report.early.length, 0, file + ' reads a text once, when it is loaded: ' + (report.early[0] ? JSON.stringify(String(report.early[0][1]).slice(0, 80)) : ''));
  }
});

// What a text says of something else, it says by that thing's own entity: a company, an app, and a button, which is a text of the site
test('a button a text speaks of is there by those words, and the tool puts in braces what a text calls a thing or a company', () => {
  const all = words.want(sources).words, has = new Set(all.map(w => w.handle));
  for (const w of all) for (const k of terms.keysIn(w.text)) if (k[0] === '[') assert.ok(has.has(terms.bornOf(k)), '"' + w.text.slice(0, 80) + '" speaks of a button no text of the site is on: ' + k);
  const tool = require('../tools/words.js'), put = t => tool.mark(t, true);
  assert.strictEqual(put('Stripe did not answer. An invoice of your listing is kept on Mench, and GitHub\'s own'), '{Stripe} did not answer. {An invoice} of your {listing} is kept on {Mench}, and {GitHub}\'s own');
  assert.strictEqual(put('Press {[Publish]} at https://github.com or in `Mench`'), 'Press {[Publish]} at https://github.com or in `Mench`');
  const acorn = tool.findAcorn(); if (!acorn) return;
  const { edits, report } = tool.wrap("const f = n => ({ said: 'sent ' + n + ' changes', state: 'sent all', title: 'A report' }), g = a => a.push('kept ' + 1 + ' things', 'x');", acorn, { server: true });
  assert.deepStrictEqual([edits.map(x => x.text), report.skipped], [['sent {} changes', 'A report', 'kept {} things'], []]);
});

// The words Mench uses: an entity, an intent, a space, an AI model. What is let through is another company's own word (Amazon's IAM
// user, the User Data Policy of Google's store, a project in Google Cloud, the documents of a project in Claude), how a request is made (POST, PUT), a login's user name, a name of the API, in `quotes` like these,
// a team that is one: who works for a host, and the AI models that share an intent out (AI Team), and a note that is none of ours: a voice note,
// the notes a listing, a payroll or a cleaning keeps, and the open source everybody means by it. In an intent that describes how an app is asked, each line that begins with a reference says a name of that app's own.
test('no text of the site, and nothing laid for the ledger, says user, post, note, source, project, workspace, team, task group, AI app, ledger, chain or void, nor in braces what is no term', () => {
  const OLD = /(?<!`)\b(users?|posts?|posted|posting|notes?|sources?|projects?|workspaces?|(?:sub)?teams?|task groups?|AI apps?|ledgers?|(?:on-|block)?chains?|void(?:s|ed|ing)?)\b/i, tray = require('../tray');
  const THEIRS = /source of truth|user name|fa-user|(?:Web Store|API Services) User Data Policy|\bIAM\b|s3:|system user|takes POST|\bPOST(?:, PUT| and (?:a|the) path)|(?:Cleaning|Inspection) Task Group|Google Cloud|your team's own|your team, vendors|^The guests, team, owners|^(?:Reading your team|Your team is still being read)|of the team's work on|(?:the|of the) team's \{\} parts|join our team|which team this key opens|every team you belong to\. Connecting|Enterprise team cannot|your projects' documents|the Claude project|^project documents$|named memories and projects|people and projects I mention|voice note|^Social Post Writer|^Team Translator|a short-term rental team\.|the home's own note on where|the team will act on it|open[- ]source|\bsource code\b|\bNote the answer on this/i;
  const SERVICES = ['KnowWhatGuestyMeans', ...[require('../theirwords.test.json'), require('./3900164.theirfields.test.json')].flatMap(Object.keys)];      // (the lines by which another service's words are read begin with words the code looks for)
  const says = [...sources.flatMap(({ file, src }) => words.calls(src).map(c => [file, terms.plain(c.text)])), ...[...tray.entities.map(s => s.name + '. ' + (s.bio || '')), ...tray.changes.filter(c => c.now).map(c => (SERVICES.includes(c.intent) ? c.now.replace(/^([a-z][^:\n]*): .*$/gm, '$1') : c.now)), ...[...tray.skills, ...tray.intents].map(n => n.title + '. ' + (n.when || '') + ' ' + (/^KnowWhat\w+Means$|^KnowWhichField\w+IsWhich$/.test(n.key) || Object.hasOwn(require('../theirwords.test.json'), n.key) ? n.words.replace(/^([a-z][^:\n]*): .*$/gm, (line, name) => name.includes(' ') ? name : '') : /^@@ConnectorAddress /m.test(n.words) ? n.words.replace(/^@@\w+ .*$/gm, '') : n.words))].map(t => ['tray.js', terms.plain(t.replace(/^[A-Z]\w+, \d+ [A-Z][a-z]+ \d{4}: ".*"$/gm, '').replace(/`[^`\n]*`/g, '``').replace(/^@@Connector\w+ .*$/gm, '').replace(/@@\w+/g, '@'))])];      // (an entity named by the handle it was born with is written with the one it has today; a person quoted, with the day they said it, is quoted as they said it; code between two ` is code; and what stands after the colon in #KnowWhatGuestyMeans is Guesty's word)
  for (const t of [...tray.entities.map(s => s.bio || ''), ...tray.changes.filter(c => c.now && terms.bornOf(c.now) !== c.handle && !SERVICES.includes(c.intent) && !/^@GenieHomeHears |^@Connector\w+ /m.test(c.now)).map(c => c.now)]) assert.strictEqual(require('../tools/words.js').mark(t, true), t, 'tray.js: a term stands in braces in what is laid for Mench');      // (but in how guests ask, in their own words, and in the lines that say how an app is asked, in its own)
  const said = [...new Set(says.filter(([, text]) => OLD.test(text) && !THEIRS.test(text)).map(([file, text]) => file + ' says "' + OLD.exec(text)[0] + '": ' + text.slice(0, 140)))];
  assert.deepStrictEqual(said, [], 'a user and a source are an entity (a member, where it is a person who signs in), a post and a note an intent, a project, a workspace and a team a space, an AI app an AI model, the ledger is Mench, a chain an interaction, and to void to take back');
  const lost = [...sources.flatMap(({ file, src }) => words.calls(src).map(c => [file, c.text])), ...[...tray.entities.map(e => e.name + ' ' + (e.bio || '')), ...tray.changes.map(c => c.now || ''), ...[...tray.skills, ...tray.intents].map(n => n.title + ' ' + n.words)].map(t => ['tray.js', t])].flatMap(([file, t]) => terms.keysIn(t).filter(k => !terms.bornOf(k)).map(k => file + ' says {' + k + '}: ' + t.slice(0, 100)));
  assert.deepStrictEqual(lost, [], 'what stands in braces is what Mench calls something: what happened is an {interaction}, and not a record');
});

console.log(process.exitCode ? 'words: some tests failed' : 'words: ' + passed + ' tests passed');
