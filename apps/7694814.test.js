// Context Hub with Context Costs (apps/7694814.js): the rules that need no ledger, and that it is wired where it must be.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const H = require('./7694814');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

test('everything is a user: two hidden types of view, and the app placed among the apps', () => {
  assert.deepStrictEqual(H.SPEC.users.map(u => u.handle), ['AITold', 'AIContextOff', 'AISources', 'AddToContext', 'AIContextUntil']);
  assert.deepStrictEqual(H.UNTIL.under, [['Views'], ['HiddenTransaction']], 'a date is a hidden link from the member at the post');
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
// Expiry and review dates (18 December)
test('a date on an item: kept as what happens and the instant, read back, and past only once its instant has come', () => {
  const now = new Date('2026-12-18T11:00:00.000Z'), end = '2026-12-19T07:59:59.999Z';      // the end of 18 December in Vancouver
  assert.strictEqual(H.untilValue('expires', end, now), 'e:' + end); assert.strictEqual(H.untilValue('review', end, now), 'r:' + end);
  for (const [kind, at] of [['expires', '2026-12-18T10:59:59.000Z'], ['expires', '2026-12-18T11:00:00.000Z'], ['expires', 'soon'], ['expires', ''], ['expires', null], ['expires', '2026-12-19'], ['forever', end], ['', end], ['expires', '2037-01-01T00:00:00.000Z']])
    assert.strictEqual(H.untilValue(kind, at, now), '', kind + ' ' + at + ' is not a date to keep');
  const u = H.untilRead('e:' + end); assert.deepStrictEqual([u.kind, u.at.toISOString()], ['expires', end]); assert.strictEqual(H.untilRead('r:' + end).kind, 'review');
  for (const bad of ['', null, undefined, 'e:tomorrow', 'x:' + end, 'e:2026-13-45T99:99:99.999Z', end]) assert.strictEqual(H.untilRead(bad), null, String(bad));
  // around midnight where the member is: one second before the day ends it stands, at its end it has come
  assert.strictEqual(H.untilPast(u, new Date('2026-12-19T07:59:58.999Z')), false); assert.strictEqual(H.untilPast(u, new Date('2026-12-19T07:59:59.999Z')), true); assert.strictEqual(H.untilPast(u, new Date('2026-12-19T08:00:00.000Z')), true);
  assert.strictEqual(H.untilPast(null), false);
  // what the list says of it
  assert.deepStrictEqual(H.flagsOf({ on: false, until: { kind: 'expires', past: true } }, null), ['lapsed']); assert.deepStrictEqual(H.flagsOf({ on: true, until: { kind: 'review', past: true } }, null), ['review']);
  assert.deepStrictEqual(H.flagsOf({ on: true, until: { kind: 'expires', past: false } }, null), []); assert.deepStrictEqual(H.flagsOf({ on: true }, null), []);
});
test('a lapsed item is off wherever a switched-off one is, a review date leaves it told, and only one\'s own items take a date', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), hub = read('apps/7694814.js'), brief = read('brief.js'), page = read('apps/7694814.page.js');
  assert.ok(/for \(const \[id, u\] of await untilFor\(me\)\.catch\(\(\) => new Map\(\)\)\) if \(u\.kind === 'expires' && hubRules\.untilPast\(u\)\) out\.add\(id\);/.test(brief), 'read from its date each time: nothing is written when the day comes');
  assert.ok(/if \(u\) out\.set\(N\(r\.post_out\), u\); else out\.delete\(N\(r\.post_out\)\);/.test(brief), 'the newest link at a post is the one that stands');
  assert.ok(/async function until\(site, me, body\) \{\n\s+if \(!me \|\| me\.viaKey \|\| me\.viaLoop\) throw new Refuse/.test(hub) && /if \(!brief\.SWITCHED\.has\(item\.from\)\) throw new Say\(Sx\('[A-Za-z0-9]+', "What this site or a team sets is not yours to put a date on"\)\);/.test(hub));
  assert.ok(/for \(const l of gone\) await run\(`SELECT mench\.append\(\$1, \$2, \$3, p_voids => \$4\)`/.test(hub), 'switched on again after it lapsed, it is kept and its date taken off');
  assert.ok(/body && body\.until \? await ai\.hub\.until\(site, me, body\)/.test(read('server.js')));
  assert.ok(/new Date\(Number\(m\[1\]\), Number\(m\[2\]\) - 1, Number\(m\[3\]\), 23, 59, 59, 999\)/.test(page), 'the day ends where the member is');
  assert.ok(/return row && row\.mine \? cxUntilWin\(row\) : undefined;/.test(page));
});
test('a page or a selection saved from the browser becomes a post to read: a memory, or a document when it is long, limited to its writer', () => {
  const WJ = '\u2060', K = { me: 'Shervin', memory: 'AIMemory', knowledge: 'AIKnowledge' };
  const short = H.keepText({ ...K, url: 'https://user:pw@example.com/a b?x=@1#frag', title: 'About #herons', text: 'Call @sam about #tide\r\n  second   line  ', description: 'unused' });
  assert.deepStrictEqual(short, { text: 'Call @' + WJ + 'sam about #' + WJ + 'tide\nsecond line\nhttps://example.com/a%20b?x=%401\n@AIMemory\n;@Shervin', kind: 'memory', cut: false });
  assert.ok(!/pw|frag|user:/.test(short.text), 'a name, a password and what follows the # are no part of where it is from');
  const none = H.keepText({ ...K, url: 'https://example.com/p', title: '  A page   title ', description: 'What it says of itself' });
  assert.strictEqual(none.text, 'A page title\nWhat it says of itself\nhttps://example.com/p\n@AIMemory\n;@Shervin'); assert.strictEqual(none.kind, 'memory');
  const long = H.keepText({ ...K, url: 'https://example.com/p', title: 'A report', text: 'word '.repeat(300) });
  assert.strictEqual(long.kind, 'knowledge'); assert.ok(long.text.startsWith('A report\n\nword word') && long.text.endsWith('\nhttps://example.com/p\n@AIKnowledge\n;@Shervin') && long.cut === false);
  const huge = H.keepText({ ...K, url: 'https://example.com/p', title: 'A report', text: 'word '.repeat(4000) });
  assert.ok(huge.cut === true && huge.text.length < H.KEEP_MOST.knowledge + 200 && / …\nhttps:/.test(huge.text), 'a selection longer than is kept is cut, and says so');
  const noDocs = H.keepText({ me: 'S', memory: 'AIMemory', knowledge: '', url: 'https://example.com/p', title: 't', text: 'word '.repeat(300) });
  assert.ok(noDocs.kind === 'memory' && noDocs.cut === true, 'on a ledger without documents a long selection is a memory, cut');
  for (const bad of ['javascript:alert(1)', 'file:///etc/passwd', 'chrome://settings', '', 'not an address', 'https://example.com/' + 'a'.repeat(700)]) assert.strictEqual(H.keepText({ ...K, url: bad, title: 't', text: 'x' }), null, bad);
  assert.strictEqual(H.keepText({ ...K, url: 'https://example.com/p' }), null, 'with neither a title nor a selection there is nothing to keep');
  assert.strictEqual(H.addressOf('http://example.com/x y#z'), 'http://example.com/x%20y');
  // every line that could reference is inert, and the only lines of the ledger's are the three the draft ends with
  const lines = short.text.split('\n'); assert.ok(lines.slice(0, -3).every(l => !/(^|[^\u2060])[@#][A-Za-z0-9]/.test(l.replace(/[@#]\u2060/g, ''))));
  const src = fs.readFileSync(path.join(__dirname, '7694814.js'), 'utf8'), keep = src.slice(src.indexOf('  async function keep(site, me, body)'), src.indexOf('  return { toldAt, page'));
  assert.ok(/me\.viaKey \|\| me\.viaLoop\) throw new Refuse/.test(keep) && !/append|outbound|fetch\(/.test(keep), 'the draft is made for a member signed in, and nothing is written or asked');
  assert.ok(/body && body\.keep \? await ai\.hub\.keep\(site, me, body\.keep\)/.test(fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8')));
});
if (!process.exitCode) console.log('contexthub: ' + passed + ' tests passed');
