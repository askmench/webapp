// Tests for apps/7663199.js: what a member brings in from another AI service, as the ledger's own grammar reads it. Run: node apps/7663199.test.js
// The words here are made up. What matters most is checked against the engine itself: that nothing in a message from
// outside is read as a reference, and that the line which limits a post to its member always is.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const M = require('./7663199.js'), Mench = require('../engine/mench.js'), page = require('./7663199.browser.js');

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } };
// the references the post grammar finds in a text, as it writes them: ';@7', '#12'
const refsOf = text => Mench.tokenize(text).flatMap(l => l.segs.filter(s => s.ref).map(s => s.prefix + s.sign + s.name));
const NASTY = [
  'Plan a trip with @Shervin to #Lisbon, mail me at user@example.com, and see C# or #1 and @home',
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
    const post = M.messageText(7, text);
    assert.deepStrictEqual(refsOf(post), [';@7'], 'the one reference is the limit: ' + JSON.stringify(text.slice(0, 40)));
    assert.strictEqual(post.split('\n')[1], ';@7', 'the limit stands right under the first line, before any block of code can open');
    const kind = M.messageText(7, text, { refs: [3923500] });
    assert.deepStrictEqual(refsOf(kind), [';@7', '@3923500']);
  }
});
test('a message reads back as it came: the lines that wire it are taken out, and so is what was added to make its signs words', () => {
  for (const text of NASTY) {
    const tidy = M.whole(text).trim();                                // (the page hands a message over trimmed: apps/7663199.browser.js, tidy)
    assert.strictEqual(M.wordsOf(M.messageText(7, text, { named: 'ChatGPT' })), tidy.replace(/\n{3,}/g, '\n\n'), JSON.stringify(text.slice(0, 40)));
  }
  assert.strictEqual(M.wordsOf('First @⁠x\n;@7\n@55 c:123456:1750000000\n#99\n\nrest'), 'First @x\n\nrest');
});
test('a message that opens with code is named by who said it, and that name is not taken for its words', () => {
  const post = M.messageText(7, '```js\nlet a = 1;\n```', { named: 'ChatGPT' });
  assert.strictEqual(post, 'ChatGPT⁠\n;@7\n\n```js\nlet a = 1;\n```');
  assert.strictEqual(M.wordsOf(post), '```js\nlet a = 1;\n```');
  assert.strictEqual(M.wordsOf(M.messageText(7, 'ChatGPT\n\n```js\nx\n```')), 'ChatGPT\n\n```js\nx\n```', 'a message whose own first line says the same is kept whole');
  assert.strictEqual(M.messageText(7, '```\nx').split('\n')[0], '-⁠');
});
test('a message that is nearly all signs grows no longer than a post holds', () => {
  const text = '@a#b'.repeat(3400);                                       // 13,600 characters, every other one a sign
  assert.ok(text.length <= M.MOST.piece && M.inert(text).length > M.MOST.post, 'made inert the usual way it would be too long');
  const post = M.messageText(7, text);
  assert.ok(post.length <= M.MOST.post + 20, String(post.length));
  assert.deepStrictEqual(refsOf(post), [';@7']);
});
test('the post that holds a conversation together: its name, its limit, the import with its mark, what it leads to, and nothing else', () => {
  const root = M.rootText({ me: 7, imp: 55, mark: 'c:123456:1750000000', title: '``` Trip to #Lisbon with @Shervin', leads: [101, 102, 103], said: 'Brought in from ChatGPT. Model: @gpt #5.' });
  assert.strictEqual(root.split('\n')[0], 'Trip to #⁠Lisbon with @⁠Shervin', 'a title cannot open a block of code');
  assert.deepStrictEqual(refsOf(root), [';@7', '@55', '#101', '#102', '#103']);
  assert.ok(root.includes('@55 c:123456:1750000000\n#101'));
  assert.deepStrictEqual(refsOf(M.rootText({ me: 7, imp: 55, mark: 'd:9', title: '', extra: [3923501], leads: [] })), [';@7', '@55', '@3923501']);
  assert.strictEqual(M.rootText({ me: 7, imp: 55, mark: 'd:9', title: '' }).split('\n')[0], '-');
  assert.strictEqual(M.wordsOf(root), 'Trip to #Lisbon with @Shervin\n\nBrought in from ChatGPT. Model: @gpt #5.');
});
test('a mark says the kind, which conversation, and when it began', () => {
  assert.deepStrictEqual(M.markRead('c:1234567890123456789:1750000000'), { kind: 'c', blind: '1234567890123456789', at: 1750000000000 });
  assert.deepStrictEqual(M.markRead('m:42'), { kind: 'm', blind: '42', at: 0 });
  assert.strictEqual(M.markRead('chatgpt 99'), null); assert.strictEqual(M.markRead(''), null);
});
test('the words of a post that was written here: an answer without the lines that account for it, a question without the agent it names', () => {
  assert.strictEqual(M.heldWords('What is a ledger?\n@Claude\n;@Shervin', true), 'What is a ledger?');
  assert.strictEqual(M.heldWords('@Claude what is a ledger?\nmore\n@Claude and this too', true), 'what is a ledger?\nmore\nand this too', 'a line that opens with the agent keeps its words');
  assert.strictEqual(M.heldWords('A ledger keeps every change\nIt adds, never edits. @Shervin built one.\n+#Asked\n#Idea\n@Shervin asked, with their own key\n@InputTokens 1300', false), 'A ledger keeps every change\nIt adds, never edits. @Shervin built one.');
});
test('the page cuts to what the server takes, and the services are each named once', () => {
  assert.ok(page.MAX_PIECE <= M.MOST.piece && M.MOST.piece < M.MOST.post && M.MOST.post < 20000, 'a piece the page cuts fits a post, with room for its limit');
  assert.ok(page.MAX_TURNS <= M.MOST.turns && M.MOST.turns < 500, 'a post references 500 things at the most (publish.js)');
  assert.strictEqual(new Set(M.PROVIDERS.map(p => p.key)).size, M.PROVIDERS.length);
  assert.deepStrictEqual(M.SPEC.users.map(u => u.handle), ['MyData', 'DataImports', 'DataFiles']);
  assert.ok(M.SPEC.users[0].under.some(u => u[0] === 'RequireMemberApps') && !JSON.stringify(M.SPEC.users[0].under).includes('Superpower'), 'for any member who is signed in');
});
test('nothing here asks an AI, and nothing is brought in through a key, a loop or without a member', () => {
  const src = fs.readFileSync(path.join(__dirname, '7663199.js'), 'utf8'), server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  assert.ok(!/\bwake\s*\(|\.answer\s*\(|\.converse\s*\(|pub\.publish\s*\(/.test(src.replace(/\/\/[^\n]*/g, '')), 'a post that is brought in is written by the ledger\'s writer alone, and handed to no AI');
  assert.ok(/pub\.writeOne\(run, \{ site: \{ id: N\(site\.id\) \}, me: \{ id: me\.id, admin: false \}, as: m\.r === 'a' \? c\.app\.id : undefined/.test(src), 'an answer is written in the name of the service\'s own AI app, which the server looks up itself');
  assert.strictEqual((src.match(/if \(!res\.limited\) throw new Error/g) || []).length, 2, 'a post that was not limited takes the whole change back, for a message and for the post that holds them');
  for (const fn of ['state', 'begin', 'have', 'bring', 'remove', 'chats', 'memory', 'conversation']) assert.ok(new RegExp('async function ' + fn + '\\([^)]*\\) \\{\\s*\\n\\s*mayUse\\(me\\);').test(src), fn + ' asks who is there first');
  assert.ok(/const mayUse = me => \{ if \(!me \|\| me\.viaKey \|\| me\.viaLoop\) throw/.test(src));
  for (const at of ['/api/mydata/file', '/api/mydata/bring']) { const i = server.indexOf("url === '" + at + "'"); assert.ok(i > 0 && /if \(!me \|\| me\.viaKey \|\| me\.viaLoop\)/.test(server.slice(i, i + 1200)), at + ' is for a member signed in on the site'); }
  assert.ok(/const kept = !may && \/\\\.\(zip\|json\)\$\/\.test\(name\) && await myData\.fileMay\(me, name\);/.test(server), 'the file of an import opens for its member alone');
  assert.ok(/media\.takeData\(req, /.test(server) && /if \(!sealing\) throw new Refuse/.test(fs.readFileSync(path.join(__dirname, '..', 'media.js'), 'utf8')), 'and is kept sealed or not at all');
});

console.log(process.exitCode ? 'mydata: some tests failed' : 'mydata: ' + passed + ' tests passed');
