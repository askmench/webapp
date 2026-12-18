// Context Hub with Context Costs (apps/7694814.js): the rules that need no ledger, and that it is wired where it must be.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const H = require('./7694814');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

test('everything is a user: two hidden types of view, and the app placed among the apps', () => {
  assert.deepStrictEqual(H.SPEC.users.map(u => u.handle), ['AITold', 'AIContextOff', 'AISources', 'AddToContext']);
  for (const u of H.SPEC.users.slice(0, 2)) { assert.deepStrictEqual(u.under, [['Views'], ['HiddenTransaction']], u.handle + ' is a hidden type of link from a member to a post'); assert.ok(u.name && u.bio && /^fa[rsb] fa-[a-z-]+$/.test(u.cover)); }
  assert.ok(H.SPEC.place.some(([list, who]) => list === 'apps' && who === 'ContextHub'), 'Context Hub is an app');
  assert.deepStrictEqual([H.BORN.told, H.BORN.off], ['aitold', 'aicontextoff']);
});
test('what a told link says: the characters, then the cost at the input price where there is one', () => {
  assert.strictEqual(H.tokensOf(0), 0); assert.strictEqual(H.tokensOf(1), 1); assert.strictEqual(H.tokensOf(400), 100); assert.strictEqual(H.tokensOf(401), 101);
  assert.strictEqual(H.toldValue(400, 3), '400 0.000300', '100 tokens at $3 a million');
  assert.strictEqual(H.toldValue(400, null), '400', 'a model with no price in US dollars: the characters alone');
  assert.strictEqual(H.toldValue(400, undefined), '400');
  assert.strictEqual(H.toldValue(400, 0), '400 0.000000', 'a free model costs nothing, and says so');
  assert.strictEqual(H.toldValue(-5, 3), '0 0.000000');
  assert.deepStrictEqual(H.toldRead('400 0.000300'), { chars: 400, cost: 0.0003 });
  assert.deepStrictEqual(H.toldRead('400'), { chars: 400, cost: null });
  assert.deepStrictEqual(H.toldRead(''), { chars: 0, cost: null });
  assert.deepStrictEqual(H.toldRead('abc def'), { chars: 0, cost: null }, 'a value that is no number counts for nothing');
});
test('what is worth a look: cut short, repeated, unused', () => {
  const item = { on: true, chars: 100, each: 600, told: 0, age: 40, same: false };
  assert.deepStrictEqual(H.flagsOf(item, 40), ['unused']);
  assert.deepStrictEqual(H.flagsOf(item, null), [], 'nothing was ever counted: nothing is said to be unused');
  assert.deepStrictEqual(H.flagsOf(item, 3), [], 'counting began three days ago: too soon to say');
  assert.deepStrictEqual(H.flagsOf({ ...item, age: 2 }, 40), [], 'a new item is not unused yet');
  assert.deepStrictEqual(H.flagsOf({ ...item, told: 1 }, 40), []);
  assert.deepStrictEqual(H.flagsOf({ ...item, on: false }, 40), [], 'an item switched off is not told on purpose');
  assert.deepStrictEqual(H.flagsOf({ ...item, chars: 601, told: 2 }, 40), ['cut']);
  assert.deepStrictEqual(H.flagsOf({ ...item, same: true, told: 2 }, 40), ['repeated']);
  assert.strictEqual(H.sameKey('  Reply in  British English! '), H.sameKey('reply in british english'));
  assert.notStrictEqual(H.sameKey('Reply in British English'), H.sameKey('Reply in American English'));
});
test('it is wired where it must be', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ai = read('ai.js'), brief = read('brief.js'), server = read('server.js');
  assert.ok(/await hub\.toldAt\(site, me, done, tmUsed\.length \? \{ \.\.\.told, used: \{ \.\.\.\(told\.used \|\| \{\}\), thread: tmUsed \} \} : told, usd \? textPrice\.input : null\)/.test(ai), 'an answer notes what it was told as it is written, its thread memory included');
  assert.ok(/!\(off\.has\(r\.id\) && SWITCHED\.has\(r\.from\)\)/.test(brief), 'what a member switched off is told to no answer of theirs');
  assert.ok(/const SWITCHED = new Set\(\['own', 'saved', 'pack'\]\)/.test(brief), 'and only what is theirs to switch: never what a site or a project sets');
  assert.ok(/url === '\/api\/contexthub'/.test(server) && /name === 'contexthub' \? \(!me \|\| me\.viaKey \? \{ signin: true \}/.test(server), 'read and written by a member signed in on the site, never through a key');
  assert.ok(JSON.parse(read('page/order.json')).includes('apps/7694814.page.js'));
  // Project Context: what those who run a project wrote, naming it, is told for a post that names the project, and is nobody's to switch off but theirs
  assert.ok(/p\.creator = ANY\(\$2::bigint\[\]\) AND EXISTS \(SELECT 1 FROM mench\.links w WHERE w\.post_in = p\.id AND w\.user_in = \$3/.test(brief) && /from: 'project', project: \{/.test(brief), 'a project\'s context is what its runners wrote that names it');
  assert.ok(/projects: theirs\.filter\(x => inPost\.has\(N\(x\.id\)\)\)/.test(brief), 'and it is told only for a post that names the project');
  assert.ok(!/SWITCHED = new Set\(\[[^\]]*'project'/.test(brief), 'a member does not switch off what their project sets');
  assert.ok(/projects: async me => \(pms && pms\.projectsOf \? pms\.projectsOf\(me\) : \[\]\)/.test(ai));
  assert.ok(/composer\(\{ edit: row\.post, addLine: '@' \+ to\.dataset\.cxto \}\)/.test(read('apps/7694814.page.js')), 'sharing opens the post to change: nothing is written until its writer publishes');
  assert.ok(/contexthub: 'ContextHub'/.test(read('page/start.js')));
});
// Sources on an answer (18 December)
test('Sources: an entry of a post\'s dropdown, read from the asker\'s own hidden links, and shown on an answer written for the reader', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), hub = read('apps/7694814.js'), server = read('server.js'), page = read('apps/7694814.page.js');
  assert.deepStrictEqual([H.SOURCES.handle, H.SOURCES.under, H.BORN.sources], ['AISources', [[11047, null]], 'aisources']); assert.ok(/Only you are shown them\.$/.test(H.SOURCES.bio));
  // only the member's own links at that answer are read, and never through a key or a loop
  assert.ok(/async function sources\(site, me, tag\) \{\n\s+if \(!me \|\| me\.viaKey \|\| me\.viaLoop\) throw new Refuse/.test(hub));
  assert.ok(/WHERE l\.type = \$1 AND l\.user_in = \$2 AND l\.num = \$3 AND l\.post_out IS NOT NULL/.test(hub) && /\[type, me\.id, N\(p\.id\)\]/.test(hub));
  // a source that is no longer among what their AIs are told is counted, never named
  assert.ok(/if \(!x\) \{ out\.more\+\+; continue; \}/.test(hub) && /const mine = brief\.SWITCHED\.has\(x\.from\);/.test(hub));
  // the server says which posts are answers written for the reader, and the page offers the entry only there
  assert.ok(/const forReader = asker && asker\.id && !asker\.viaKey && ids\.length \? await ai\.answeredFor\(asker, ids\.map\(Number\)\)/.test(server) && /answered: forReader\.has\(Number\(r\.id\)\) \|\| undefined,/.test(server));
  assert.ok(/arg\('sources'\) \? ai\.hub\.sources\(site, me, arg\('sources'\)\)/.test(server) && /name === 'contexthub' \? \(!me \|\| me\.viaKey \? \{ signin: true \}/.test(server));
  assert.ok(/does === 'aiSources' \? !!c\.post && !!c\.told && !ME\.viaKey/.test(read('page/managing.js')) && /aisources: 'aiSources'/.test(read('manage.js')) && /if \(does === 'aiSources'\) return aiSourcesOpen\(/.test(read('page/act.js')));
  assert.ok(/\.\.\.\(p\.answered \? \{ told: 1 \} : \{\}\)/.test(read('page/posts.js')) && /\.\.\.\(p\.answered \? \{ told: 1 \} : \{\}\)/.test(read('page/screens.js')));
  // the switch is the Hub's own, and the window is shown at once, before anything is read
  assert.ok(/await post\('\/api\/contexthub', \{ post: x\.post, on \}\)/.test(page));
  assert.ok(/async function aiSourcesOpen\(tag, entry\) \{\n[^\n]+\n\s+const d = dialog\([^\n]+\n[^\n]+\n\s+const r = await get\('\/api\/contexthub\?sources='/.test(page), 'the window stands before the server is asked');
});
// Add any post to your context (18 December)
test('Add to My Context: somebody else\'s post opens as a new post of one\'s own in which no sign references anything but the kind and the post it came from', () => {
  assert.deepStrictEqual([H.ADD.handle, H.ADD.under, H.BORN.add, H.BORN.pin], ['AddToContext', [[11047, null]], 'addtocontext', 'threadpin']);
  const t = H.copyText({ words: 'Call @Sam about #Rules\n;@Ann\n+#Above\n@AIInstructions\nthe gate code is by the door', kind: 'AIMemory', source: 'GateNote', alone: ';@Shervin' }).split('\n');
  assert.deepStrictEqual(t.slice(-3), ['@AIMemory', '#GateNote', ';@Shervin'], 'the kind, the post it came from, and its limit: the only lines that reference');
  for (const l of t.slice(0, -3)) assert.ok(!/(^|[^\u2060])[@#](?=[A-Za-z0-9])/.test(l) || /[@#]\u2060/.test(l), l);
  assert.ok(!/[@#][A-Za-z0-9]/.test(t.slice(0, -3).join('\n')), 'no sign in the copied words is followed by a name');
  assert.ok(H.copyText({ words: 'w '.repeat(900), kind: 'AIMemory', source: 'X' }).split('\n')[0].length <= H.COPY_MOST + 2, 'as long as one memory is told, and no longer');
  assert.deepStrictEqual(H.copyText({ words: 'An open note', kind: 'AIMemory', source: 'N', alone: '' }).split('\n'), ['An open note', '@AIMemory', '#N'], 'an open post is kept open');
  assert.deepStrictEqual(H.leadText({ title: 'House rules for @Guests\nline two', kind: 'AIKnowledge', source: 'Rules', alone: ';@Shervin' }).split('\n'), ['House rules for @\u2060Guests', '@AIKnowledge', '#Rules', ';@Shervin'], 'as knowledge it leads to the post: no word of it is copied but its first line as a title');
});
test('Add to My Context is wired where it must be: signed in on the site, a post the member can open, a pin through Thread Memory', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), hub = read('apps/7694814.js'), server = read('server.js'), page = read('apps/7694814.page.js');
  assert.ok(/async function add\(site, me, body\) \{\n\s+if \(!me \|\| me\.viaKey \|\| me\.viaLoop\) throw new Refuse/.test(hub) && /if \(!row \|\| words === null\) throw new Say/.test(hub), 'never through a key or a loop, never a post they cannot open');
  assert.ok(/const done = await threads\.save\(site, me, \{ post: row\.hashtag, pins: on \? \[\.\.\.had, row\.hashtag\] : had\.filter\(/.test(hub) && /if \(on && had\.length >= PINS_MOST\) throw new Say/.test(hub));
  assert.ok(/line: mine \? '@' \+ k\.handle : undefined, text: mine \? undefined : key === 'memory' \? copyText\(/.test(hub), 'their own post is changed by them; somebody else\'s never is');
  assert.ok(/body && body\.add \? await ai\.hub\.add\(site, me, \{ post: body\.post, do: body\.add, on: body\.on \}\)/.test(server) && /readAs: \(row, me\) => readAs\(row, me\)/.test(read('ai.js')));
  assert.ok(/does === 'addContext' \? !!c\.post && !!ME && !ME\.viaKey/.test(read('page/managing.js')) && /addtocontext: 'addContext'/.test(read('manage.js')) && /if \(does === 'addContext'\) return addContextOpen\(/.test(read('page/act.js')));
  assert.ok(/const said = mine \? words : wordsOf\(words\) \|\| words;/.test(hub) && /copyText\(\{ words: said,/.test(hub), 'an answer is kept by its own words, not by the lines that say what it took');
  assert.ok(/return mine \? composer\(\{ edit: tag, addLine: k\.line \}\) : composer\(\{ text: k\.text, atStart: true \}\);/.test(page), 'nothing is written until they press Publish');
  assert.ok(/if \(on\) return go\(\);\n\s+if \(await sure\(/.test(page), 'taking a pin off is asked once more');
});
if (!process.exitCode) console.log('contexthub: ' + passed + ' tests passed');
