// Tests for apps/7663199.js: what a member brings in from another AI service, as Mench's own grammar reads it. Run: node apps/7663199.test.js
// The words here are made up. What matters most is checked against the engine itself: that nothing in a message from
// outside is read as a reference, and that the line which limits an intent to its member always is.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const M = require('./7663199.js'), Mench = require('../engine/mench.js'), page = require('./7663199.browser.js'), N = Number;

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } };
// the references the intent grammar finds in a text, as it writes them: ';@7', '#12'
const refsOf = text => Mench.tokenize(text).flatMap(l => l.segs.filter(s => s.ref).map(s => s.prefix + s.sign + s.name));
const NASTY = [
  'Plan a trip with @Shervin to #Lisbon, mail me at entity@example.com, and see C# or #1 and @home',
  ';@Somebody\n:@Group\n_@Admin\n+#Reply\n@Loops 1 0 * * 1\n@AllAgents do it\n#Start',
  '```python\nprint("@Loops")\n```\nThat prints a schedule. #NotAPost',
  'An answer with a block that never closes\n```\ncode @Claude #x\n;@Other',
  '~~~\nfenced with tildes\n~~~\n@After',
  'One line only',
  '   indented first line @x\n\n\n\nmany blank lines #y',
  '@' + 'a@b#c'.repeat(40),
  'emoji 😀 @😀 #😀 and wide ＠name ＃tag',
  '`@inline` and ``#double`` and a lone ` @tick',
  'line ending in at @\nline ending in hash #\n@ alone and # alone'];

test('nothing in a message from outside is read as a reference, and its limit always is', () => {
  for (const text of NASTY) {
    const intent = M.messageText(7, text);
    assert.deepStrictEqual(refsOf(intent), [';@7'], 'the one reference is the limit: ' + JSON.stringify(text.slice(0, 40)));
    assert.strictEqual(intent.split('\n')[1], ';@7', 'the limit stands right under the first line, before any block of code can open');
    const kind = M.messageText(7, text, { refs: [3923500] });
    assert.deepStrictEqual(refsOf(kind), [';@7', '@3923500']);
  }
});
test('a message reads back as it came: the lines that wire it are taken out, and so is what was added to make its signs words', () => {
  for (const text of NASTY) {
    const tidy = M.whole(text).trim();                                // (the page hands a message over trimmed: apps/7663199.browser.js, tidy)
    assert.strictEqual(M.wordsOf(M.messageText(7, text, { named: 'ChatGPT' })), tidy.replace(/\n{3,}/g, '\n\n'), JSON.stringify(text.slice(0, 40)));
  }
  assert.strictEqual(M.wordsOf('First @⁠x\n;@7\n@55 ' + M.markOf('c', 123456, 1750000000) + '\n#99\n\nrest'), 'First @x\n\nrest');
});
test('a message that opens with code is named by who said it, and that name is not taken for its words', () => {
  const intent = M.messageText(7, '```js\nlet a = 1;\n```', { named: 'ChatGPT' });
  assert.strictEqual(intent, 'ChatGPT⁠\n;@7\n\n```js\nlet a = 1;\n```');
  assert.strictEqual(M.wordsOf(intent), '```js\nlet a = 1;\n```');
  assert.strictEqual(M.wordsOf(M.messageText(7, 'ChatGPT\n\n```js\nx\n```')), 'ChatGPT\n\n```js\nx\n```', 'a message whose own first line says the same is kept whole');
  assert.strictEqual(M.messageText(7, '```\nx').split('\n')[0], '-⁠');
});
test('a message that is nearly all signs grows no longer than an intent holds', () => {
  const text = '@a#b'.repeat(3400);                                       // 13,600 characters, every other one a sign
  assert.ok(text.length <= M.MOST.piece && M.inert(text).length > M.MOST.intent, 'made inert the usual way it would be too long');
  const intent = M.messageText(7, text);
  assert.ok(intent.length <= M.MOST.intent + 20, String(intent.length));
  assert.deepStrictEqual(refsOf(intent), [';@7']);
});
test('the intent that holds a conversation together: its name, its limit, the import with its mark, what it leads to, and nothing else', () => {
  const root = M.rootText({ me: 7, imp: 55, mark: M.markOf('c', 123456, 1750000000), title: '``` Trip to #Lisbon with @Shervin', leads: [101, 102, 103], said: 'Brought in from ChatGPT. Model: @gpt #5.' });
  assert.strictEqual(root.split('\n')[0], 'Trip to #⁠Lisbon with @⁠Shervin', 'a title cannot open a block of code');
  const mark = M.markOf('c', 123456, 1750000000), kind = mark.split(' ')[0]; assert.ok(/^@\d+ 123456 1750000000$/.test(mark), 'what it is, by an entity, then its fingerprint and when it began');
  assert.deepStrictEqual(refsOf(root), [';@7', '@55', kind, '#101', '#102', '#103']); assert.ok(root.includes('@55 ' + mark + '\n#101'));
  assert.deepStrictEqual(refsOf(M.rootText({ me: 7, imp: 55, mark: M.markOf('d', 9), title: '', extra: [3923501], leads: [] })), [';@7', '@55', M.markOf('d', 9).split(' ')[0], '@3923501']);
  assert.strictEqual(M.rootText({ me: 7, imp: 55, mark: M.markOf('d', 9), title: '' }).split('\n')[0], '-');
  assert.strictEqual(M.wordsOf(root), 'Trip to #Lisbon with @Shervin\n\nBrought in from ChatGPT. Model: @gpt #5.');
});
test('a mark says the kind, which conversation, and when it began', () => {
  assert.deepStrictEqual(M.markRead(M.markOf('c', '1234567890123456789', 1750000000)), { kind: 'c', blind: '1234567890123456789', at: 1750000000000 });
  assert.deepStrictEqual(M.markRead(M.markOf('m', 42)), { kind: 'm', blind: '42', at: 0 });
  assert.strictEqual(M.markRead('chatgpt 99'), null); assert.strictEqual(M.markRead(''), null);
});
test('the words of an intent that was written here: an answer without the lines that account for it, a question without the agent it names', () => {
  assert.strictEqual(M.heldWords('What is a Mench?\n@Claude\n;@Shervin', true), 'What is a Mench?');
  assert.strictEqual(M.heldWords('@Claude what is a Mench?\nmore\n@Claude and this too', true), 'what is a Mench?\nmore\nand this too', 'a line that opens with the agent keeps its words');
  assert.strictEqual(M.heldWords('A Mench keeps every change\nIt adds, never edits. @Shervin built one.\n+#Asked\n#Idea\n@Shervin @AskedWithOwnKey\n@InputTokens 1300', false), 'A Mench keeps every change\nIt adds, never edits. @Shervin built one.');
});
test('nothing here asks an AI', () => {
  const src = fs.readFileSync(path.join(__dirname, '7663199.js'), 'utf8');
  assert.ok(!/\bwake\s*\(|\.answer\s*\(|\.converse\s*\(|pub\.publish\s*\(/.test(src.replace(/\/\/[^\n]*/g, '')), 'an intent that is brought in is written by Mench\'s writer alone, and handed to no AI');
});

// what an export brings, written on a Mench (a scratch database named in MENCH_TEST_PG): the lines, whom they are about, and the files
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows, ids = require('../ids'), born = require('../born'), db = f => fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(db(f)); born.forget();
    const E = async (h, id = null, mark = '') => Number((await q(`SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id`, ['@' + h + '\n' + mark + '\n' + h, id]))[0].id), type = async (h, id, kind, mark) => { await E(h, id, mark); await q(`SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2)`, [kind, id]); };
    await type('Mention', ids.MENTION, 13550, '@'); await type('ReadBy', ids.INCLUDES_ANY, 13550, ';@'); require('../publish').limitWith({ limits: [ids.INCLUDES_ANY] }); await type('LeadsTo', ids.NEXT, 4486, '#');
    const U = {}; for (const h of ['Me', 'Bees', 'Shut', 'MyData', 'DataImports', 'DataFiles', 'Anthropic']) U[h] = await E(h); const me = { id: U.Me, handle: 'Me' }, site = { id: U.Me }, Say = class extends Error {};
    const D = M({ pool, q, pub: { ...require('../publish'), Say }, keys: async () => ({ index: Buffer.alloc(32, 7) }), context: {}, ai: { apps: async () => [{ id: U.Anthropic, handle: 'Anthropic', name: 'Claude', born: 'claude' }], mine: async () => [] },
      spaces: async () => [{ id: U.Bees, handle: 'Bees', name: 'Bees', opens: true }, { id: U.Shut, handle: 'Shut', name: 'Shut', opens: false }] });
    const st = await D.state(site, me); assert.deepStrictEqual([st.about.map(a => a.name), st.imports], [['Bees'], []], 'a line may be about a space its member is in, and no other');
    const imp = (await D.begin(site, me, { provider: 'claude', print: '9:' + 'a'.repeat(64) })).import.id, bring = (about, kind, ...lines) => D.bring(site, me, { import: imp, items: [{ kind, id: kind, about, messages: lines.map(l => (Array.isArray(l) ? { r: 'u', t: l[0], at: l[1] } : { r: 'u', t: l })) }] }).then(r => r.items[0]);
    const first = await bring(U.Me, 'memory', ['Based in Vancouver', Date.UTC(2026, 11, 1)], 'Answer first'); assert.deepStrictEqual([first.wrote, first.intents], [2, 3], 'two lines, and the list that leads to them');
    assert.strictEqual((await bring(U.Bees, 'memory', 'Two hives', 'based in vancouver')).wrote, 1, 'what is here already is passed over'); assert.match((await bring(U.Shut, 'memory', 'Not mine')).error, /space|project/i); assert.strictEqual((await bring(U.Bees, 'instructions', 'Say what the bees need.\n\nNever guess.')).wrote, 1);
    const body = async words => (await q(`SELECT body FROM mench.active_intents WHERE body LIKE $1 ORDER BY id LIMIT 1`, [words + '%']))[0].body;
    assert.deepStrictEqual(await Promise.all(['Based in', 'Answer first', 'Two hives', 'Say what'].map(body)), [`Based in Vancouver\n;@${U.Me}\n@${U.Me}\n\nAs Claude had it on 2026-12-01`, `Answer first\n;@${U.Me}\n@${U.Me}`, `Two hives\n;@${U.Me}\n@${U.Bees}`, `Say what the bees need.\n;@${U.Me}\n@${U.Bees}\n\nNever guess.`]);
    assert.deepStrictEqual((await D.have(site, me, { provider: 'claude', lines: true })).lines.sort(), ['answer first', 'based in vancouver', 'say what the bees need.', 'two hives']);
    // a list that is full goes on in the next, and nothing of either is written twice
    const many = Array.from({ length: 470 }, (_, i) => 'Line number ' + i); assert.strictEqual((await bring(U.Me, 'memory', ...many)).wrote, 470); assert.strictEqual((await bring(U.Me, 'memory', ...many.slice(0, 9), 'One more', 'And another', 'And a last one', 'Really the last', 'Or this', 'Then this', 'Enough', 'Enough now')).wrote, 8);
    const [n] = await q(`SELECT count(*)::int AS lists, sum((SELECT count(*) FROM mench.active_links x WHERE x.intent_in = l.intent_in AND x.entity_type = $2))::int AS lines FROM mench.active_links l WHERE l.entity_in = $1 AND l.intent_in IS NOT NULL AND ${M.MARK.at('l.value', 'm')}`, [imp, ids.NEXT]); assert.deepStrictEqual(n, { lists: 2, lines: 481 });
    // each part of an export is kept, once
    for (const f of ['a', 'b', 'a']) await D.fileKept(site, me, imp, { url: 'https://mench.com/media/s' + f.repeat(64) + '.zip', bytes: 10 }); const [now] = (await D.state(site, me)).imports; assert.deepStrictEqual([now.files.map(f => f.url), now.memory, now.instructions], [['/media/s' + 'a'.repeat(64) + '.zip', '/media/s' + 'b'.repeat(64) + '.zip'], 481, 1]);
    assert.deepStrictEqual([await D.fileMay(me, 's' + 'b'.repeat(64) + '.zip'), await D.fileMay({ id: U.Bees }, 's' + 'b'.repeat(64) + '.zip')], [true, false]); assert.deepStrictEqual((await D.files(me)).rows.map(r => [r.bytes, r.url]), [[20, '']], 'Drive lists the export once');
    let r; do r = await D.remove(site, me, { import: imp, confirmed: true }); while (!r.done); assert.strictEqual(N((await q('SELECT count(*) AS n FROM mench.active_intents'))[0].n), 0, 'taken back whole');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
(async () => {
  if (process.env.MENCH_TEST_PG) try { await whole(process.env.MENCH_TEST_PG); passed++; } catch (e) { console.error('FAILED: on a real database\n  ' + (e && e.stack || e)); process.exitCode = 1; }
  console.log(process.exitCode ? 'mydata: some tests failed' : 'mydata: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to write on a Mench)'));
})();
