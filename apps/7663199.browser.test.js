// Tests for apps/7663199.browser.js: the files other AI services export, read in the page. Run: node apps/7663199.browser.test.js
// Every file here is made up for the test, in the shape each service documents or is known to write. None is a real export.
'use strict';
const assert = require('assert'), zlib = require('zlib');
const D = require('./7663199.browser.js'), { wordsOf } = require('../theirwords'); D.says({ of: wordsOf('gemini'), asked: wordsOf('asked'), other: wordsOf('other') });      // as the page hands them over

let passed = 0; const waits = [];
const test = (name, fn) => waits.push((async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } })());
const enc = s => new TextEncoder().encode(s);
// bytes as a stream that comes in pieces of `size`
const streamOf = (bytes, size) => new ReadableStream({ start(c) { for (let i = 0; i < bytes.length; i += size) c.enqueue(bytes.subarray(i, i + size)); c.close(); } });
const itemsOf = async (text, keys, size) => { const out = []; const r = await D.eachOf(streamOf(enc(text), size || 1 << 16), keys, async (x, k) => { out.push(x); }); return { out, r }; };
// a .zip with its files packed (deflate), as the services write theirs: zipStore writes one with nothing packed
function zipPacked(files) {
  const parts = [], dir = []; let at = 0;
  for (const f of files) {
    const name = Buffer.from(f.name), raw = Buffer.from(f.text), packed = zlib.deflateRawSync(raw), crc = D.crc32(raw);
    const head = Buffer.alloc(30); head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x0800, 6); head.writeUInt16LE(8, 8); head.writeUInt32LE(crc, 14); head.writeUInt32LE(packed.length, 18); head.writeUInt32LE(raw.length, 22); head.writeUInt16LE(name.length, 26);
    const line = Buffer.alloc(46); line.writeUInt32LE(0x02014b50, 0); line.writeUInt16LE(20, 4); line.writeUInt16LE(20, 6); line.writeUInt16LE(0x0800, 8); line.writeUInt16LE(8, 10); line.writeUInt32LE(crc, 16); line.writeUInt32LE(packed.length, 20); line.writeUInt32LE(raw.length, 24); line.writeUInt16LE(name.length, 28); line.writeUInt32LE(at, 42);
    parts.push(head, name, packed); dir.push(line, name); at += 30 + name.length + packed.length;
  }
  const size = dir.reduce((n, b) => n + b.length, 0), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(size, 12); end.writeUInt32LE(at, 16);
  return new Blob([...parts, ...dir, end]);
}
const named = (blob, name) => Object.assign(blob, { name });

/* ---------- a list in a JSON file ---------- */
test('a top list is read one element at a time, whatever its strings hold and wherever the pieces break', async () => {
  const list = [{ a: 'plain' }, { b: 'a "quote", a \\ and a ] } [ {', c: [1, [2, { d: '}' }]] }, { e: 'ünï ✓ 😀 \u2060', f: { g: null, h: true } }, { i: 'ends with a slash \\' }, { j: '' }];
  const text = '\ufeff \n' + JSON.stringify(list, null, 1) + '\n';
  for (const size of [1, 2, 3, 5, 7, 11, 64, 4096]) { const { out, r } = await itemsOf(text, [], size); assert.deepStrictEqual(out, list, 'in pieces of ' + size); assert.deepStrictEqual([r.items, r.bad, r.list, r.key], [5, 0, true, '']); }
});
test('a list under a key of the top object is found, and the rest of the object is passed over', async () => {
  const doc = { note: 'conversations', projects: [{ no: 1 }], deep: { conversations: [{ no: 2 }] }, n: 4, conversations: [{ id: 'a', t: 'x' }, { id: 'b', t: ['y', { z: '"' }] }], tasks: [{ no: 3 }] };
  for (const size of [1, 3, 8, 1000]) { const { out, r } = await itemsOf(JSON.stringify(doc), D.KEYS, size); assert.deepStrictEqual(out, doc.conversations, 'in pieces of ' + size); assert.strictEqual(r.key, 'conversations'); }
  const none = await itemsOf(JSON.stringify({ a: [{ x: 1 }], b: 'c' }), D.KEYS, 4); assert.deepStrictEqual([none.out, none.r.list], [[], false]);
  const scalars = await itemsOf('[1, "two", null, {"three": 3}, true]', [], 2); assert.deepStrictEqual(scalars.out, [{ three: 3 }], 'only what is itself a thing is handed over');
});
test('an element that is not JSON is counted and the next is still read; a file cut short gives what was whole', async () => {
  const { out, r } = await itemsOf('[{"a":1},{"b":tru},{"c":3}]', [], 3); assert.deepStrictEqual([out, r.bad], [[{ a: 1 }, { c: 3 }], 1]);
  const cut = await itemsOf('[{"a":1},{"b":2},{"c":"never clo', [], 5); assert.deepStrictEqual(cut.out, [{ a: 1 }, { b: 2 }]);
});

/* ---------- a .zip ---------- */
test('a zip is listed from its end and each file read as it is unpacked: packed, or stored', async () => {
  const long = JSON.stringify(Array.from({ length: 400 }, (v, i) => ({ id: 'c' + i, words: 'the same words again and again '.repeat(20) })));
  const z = zipPacked([{ name: 'conversations.json', text: long }, { name: 'folder/user.json', text: '{"id":"u"}' }, { name: 'folder/', text: '' }]);
  const list = await D.zipList(z);
  assert.deepStrictEqual(list.map(e => [e.name, e.method]), [['conversations.json', 8], ['folder/user.json', 8], ['folder/', 8]]);
  assert.ok(list[0].packed < list[0].size / 5, 'it was packed');
  const got = []; await D.eachOf(await D.zipStream(z, list[0]), [], async x => { got.push(x.id); }); assert.strictEqual(got.length, 400); assert.strictEqual(got[399], 'c399');
  const stored = new Blob(D.zipStore([{ name: 'a/één.json', bytes: enc('[{"x":"é"}]'), at: Date.UTC(2026, 11, 13) }, { name: 'b.md', bytes: enc('# b') }]));
  const sl = await D.zipList(stored); assert.deepStrictEqual(sl.map(e => [e.name, e.method, e.size]), [['a/één.json', 0, 12], ['b.md', 0, 3]]);
  assert.strictEqual(await new Response(await D.zipStream(stored, sl[1])).text(), '# b');
  assert.strictEqual(zlib.crc32 ? zlib.crc32(Buffer.from('hello')) : 0x3610a686, D.crc32(enc('hello')));
  await assert.rejects(D.zipList(new Blob([enc('this is no zip at all, only words')])), e => e.code === 'zip');
});

/* ---------- each service's shape ---------- */
const gptNode = (id, parent, children, role, content, more) => [id, { id, parent, children, message: role ? { id, author: { role }, create_time: more && more.at, content, metadata: (more && more.meta) || {}, recipient: (more && more.to) || 'all' } : null }];
const gpt = { title: 'Trip to  Lisbon\n', create_time: 1750000000.5, update_time: 1750000600, conversation_id: 'conv-1', current_node: 'n7', default_model_slug: 'gpt-5',
  mapping: Object.fromEntries([
    gptNode('root', null, ['sys'], null),
    gptNode('sys', 'root', ['ctx'], 'system', { content_type: 'text', parts: [''] }, { meta: { is_visually_hidden_from_conversation: true } }),
    gptNode('ctx', 'sys', ['mem'], 'user', { content_type: 'user_editable_context', user_profile: 'I run rentals in Vancouver', user_instructions: 'Be brief' }),
    gptNode('mem', 'ctx', ['n1'], 'system', { content_type: 'model_editable_context', model_set_context: '1. [2025-05-01]. Prefers metric units\n2. [2025-05-02]. Has a ragdoll cat' }),
    gptNode('n1', 'mem', ['n2', 'n2b'], 'user', { content_type: 'text', parts: ['Plan three days in Lisbon'] }, { at: 1750000001 }),
    gptNode('n2b', 'n1', [], 'assistant', { content_type: 'text', parts: ['An answer that was regenerated away'] }, { at: 1750000002 }),
    gptNode('n2', 'n1', ['n3'], 'assistant', { content_type: 'code', language: 'unknown', text: 'search("lisbon")' }, { at: 1750000003, to: 'browser' }),
    gptNode('n3', 'n2', ['n4'], 'tool', { content_type: 'tether_browsing_display', result: 'x' }, { at: 1750000004 }),
    gptNode('n4', 'n3', ['n5'], 'assistant', { content_type: 'text', parts: ['Day one: Alfama \ue200cite\ue202turn0search1\ue201 and the tram【4†source】.'] }, { at: 1750000005, meta: { model_slug: 'gpt-5' } }),
    gptNode('n5', 'n4', ['n6'], 'assistant', { content_type: 'text', parts: ['Day two: Belém.'] }, { at: 1750000006, meta: { model_slug: 'gpt-5' } }),
    gptNode('n6', 'n5', ['n7'], 'user', { content_type: 'multimodal_text', parts: [{ content_type: 'image_asset_pointer', asset_pointer: 'file-service://file-1' }, 'What is this @place? #lisbon'] }, { at: 1750000007 }),
    gptNode('n7', 'n6', [], 'assistant', { content_type: 'text', parts: ['The Santa Justa lift.'] }, { at: 1750000008, meta: { model_slug: 'gpt-5-thinking' } })]) };
test('ChatGPT: the branch its member last saw, without what the service told itself, its tools and its citation marks', () => {
  assert.strictEqual(D.kindOf(gpt), 'chatgpt');
  const c = D.fromChatGPT(gpt);
  assert.deepStrictEqual([c.id, c.title, c.at, c.updated, c.model], ['conv-1', 'Trip to Lisbon', 1750000000500, 1750000600000, 'gpt-5']);
  assert.deepStrictEqual(c.messages.map(m => [m.r, m.t]), [['u', 'Plan three days in Lisbon'], ['a', 'Day one: Alfama and the tram.\n\nDay two: Belém.'], ['u', '[image]\nWhat is this @place? #lisbon'], ['a', 'The Santa Justa lift.']]);
  assert.deepStrictEqual(c.extra, { about: 'I run rentals in Vancouver', instructions: 'Be brief', memory: '1. [2025-05-01]. Prefers metric units\n2. [2025-05-02]. Has a ragdoll cat' });
  const bare = D.fromChatGPT({ ...gpt, current_node: null, conversation_id: undefined, id: 'x9' }); assert.strictEqual(bare.id, 'x9'); assert.strictEqual(bare.messages.length, 4, 'with no branch named, the newest end is followed');
});
const claude = { uuid: 'cl-1', name: 'Tax question', summary: 'About GST.', created_at: '2026-03-01T10:00:00.000000Z', updated_at: '2026-03-01T10:05:00Z', account: { uuid: 'acc' }, chat_messages: [
  { uuid: 'm1', sender: 'human', text: 'Do I charge GST?', content: [{ type: 'text', text: 'Do I charge GST?' }], created_at: '2026-03-01T10:00:01Z', attachments: [{ file_name: 'rules.pdf', extracted_content: 'long' }], files: [{ file_name: 'photo.png' }] },
  { uuid: 'm2', sender: 'assistant', text: 'ignored when the parts are there', content: [{ type: 'thinking', thinking: 'hm' }, { type: 'text', text: 'Yes, above the threshold.' }, { type: 'tool_use', name: 'artifacts', input: {} }, { type: 'text', text: '```\nThis block is not supported on your current device yet.\n```' }, { type: 'text', text: 'See the table.' }], created_at: '2026-03-01T10:00:09Z' },
  { uuid: 'm3', sender: 'human', text: '   ', content: [], created_at: '2026-03-01T10:01:00Z' },
  { uuid: 'm4', sender: 'assistant', text: 'Only the text field here.', created_at: '2026-03-01T10:02:00Z' }] };
test('Claude: its list of messages, the words of each and the names of what was attached', () => {
  assert.strictEqual(D.kindOf(claude), 'claude');
  const c = D.fromClaude(claude);
  assert.deepStrictEqual([c.id, c.title, c.summary, c.at], ['cl-1', 'Tax question', 'About GST.', Date.parse('2026-03-01T10:00:00Z')]);
  assert.deepStrictEqual(c.messages.map(m => [m.r, m.t]), [['u', 'Do I charge GST?\n\n[rules.pdf] [photo.png]'], ['a', 'Yes, above the threshold.\n\nSee the table.'], ['a', 'Only the text field here.']]);
});
test('Grok: both ways its file is written, its times as MongoDB writes them', () => {
  const a = { conversation: { id: 'g1', title: 'Rockets', create_time: '2025-02-20T08:00:00.000Z', modify_time: '2025-02-20T09:00:00Z' }, responses: [
    { response: { _id: 'r2', message: 'They burn methane.', sender: 'ASSISTANT', create_time: { $date: { $numberLong: '1740038460000' } }, model: 'grok-3' } },
    { response: { _id: 'r1', message: 'What do Raptors burn?', sender: 'human', create_time: { $date: { $numberLong: '1740038400000' } } } }, { response: { message: 42 } }] };
  assert.strictEqual(D.kindOf(a), 'grok');
  const c = D.fromGrok(a); assert.deepStrictEqual([c.id, c.title, c.model, c.at], ['g1', 'Rockets', 'grok-3', Date.parse('2025-02-20T08:00:00Z')]);
  assert.deepStrictEqual(c.messages.map(m => [m.r, m.t, m.at]), [['u', 'What do Raptors burn?', 1740038400000], ['a', 'They burn methane.', 1740038460000]], 'put in the order they were said');
  const flat = D.fromGrok({ conversation: { title: 'Flat', create_time: { $date: { $numberLong: '1712000000000' } } }, responses: [{ message: 'Why twice?', sender: 'human', create_time: { $date: { $numberLong: '1712000001000' } } }, { message: 'Strict mode.', sender: 'assistant', create_time: { $date: { $numberLong: '1712000002000' } } }] });
  assert.deepStrictEqual([flat.messages.length, flat.at], [2, 1712000000000]);
});
test('Gemini: a prompt and its answer a record, a day of them one conversation; a line about a setting is no prompt', () => {
  const rec = (title, time, html) => ({ header: 'Gemini Apps', title, time, products: ['Gemini Apps'], ...(html ? { safeHtmlItem: [{ html }] } : {}) });
  const list = [rec('Prompted What is a ledger?', '2026-01-05T18:00:00.000Z', '<p>A <b>ledger</b> is a record.</p><ul><li>append-only</li><li>ordered &amp; signed</li></ul><pre><code>a &lt; b</code></pre>'),
    rec('Prompted Late at night', '2026-01-06T07:30:00.000Z', '<p>Still the fifth in Vancouver.</p>'), rec('Prompted and the next morning', '2026-01-06T17:00:00.000Z', '<p>The sixth.</p>'), rec('Used an Assistant feature', '2026-01-06T17:01:00.000Z'), { header: 'Search', title: 'Searched for x', time: '2026-01-06T17:02:00Z' }];
  assert.strictEqual(D.kindOf(list[0]), 'gemini');
  const recs = list.map(D.geminiRecord); assert.deepStrictEqual(recs.map(r => !!r), [true, true, true, false, false]);
  assert.strictEqual(recs[0].answer, 'A ledger is a record.\n\n- append-only\n- ordered & signed\n\n```\na < b\n```');
  const days = D.geminiDays(recs.filter(Boolean), -480);
  assert.deepStrictEqual(days.map(d => [d.id, d.messages.length]), [['day:2026-01-05', 4], ['day:2026-01-06', 2]], 'a day is the member\'s own day');
  assert.deepStrictEqual(days[0].messages.map(m => m.r).join(''), 'uaua');
  assert.deepStrictEqual(D.geminiDays(recs.filter(Boolean), 0).map(d => d.messages.length), [2, 4]);
});
test('any other tool: a list of messages with a role and words', () => {
  const x = { title: 'From a tool', messages: [{ role: 'system', content: 'You are…' }, { role: 'user', content: 'Hi' }, { role: 'assistant', content: [{ type: 'text', text: 'Hello.' }, { type: 'image_url', image_url: {} }] }] };
  assert.strictEqual(D.kindOf(x), 'other');
  const c = D.fromAny(x); assert.deepStrictEqual(c.messages.map(m => [m.r, m.t]), [['u', 'Hi'], ['a', 'Hello.']]);
  assert.ok(/^[0-9a-f-]{36}$/.test(c.id) && c.id === D.fromAny(x).id, 'a conversation with no name of its own is named by its words, the same every time');
  assert.strictEqual(D.kindOf({ nothing: 1 }), ''); assert.strictEqual(D.kindOf(null), '');
});

/* ---------- what an intent holds ---------- */
test('a long message is cut where a paragraph ends, and a block of code stays whole on both sides of a cut', () => {
  const para = 'One paragraph of words that goes on for a while. '.repeat(8).trim(), text = Array.from({ length: 60 }, () => para).join('\n\n');
  const cut = D.pieces(text, 3000);
  assert.ok(cut.length > 6 && cut.every(p => p.length <= 3000), 'none longer than a post holds'); assert.strictEqual(cut.join('\n\n'), text, 'nothing lost, cut between paragraphs');
  const code = 'Here:\n```js\n' + 'const x = 1;\n'.repeat(400) + '```\nDone.', parts = D.pieces(code, 2000);
  assert.ok(parts.length > 2 && parts.every(p => ((p.match(/^```/gm) || []).length % 2) === 0), 'each piece opens and closes its own code');
  assert.deepStrictEqual(D.pieces('short'), ['short']); assert.deepStrictEqual(D.pieces('x'.repeat(25), 10).map(p => p.length), [10, 10, 5]);
});
test('a conversation of more posts than one leads to goes on as numbered parts, the same every time', () => {
  const conv = { id: 'big', title: 'Big', messages: Array.from({ length: D.MAX_TURNS * 2 + 5 }, (v, i) => ({ r: i % 2 ? 'a' : 'u', t: 'm' + i, at: i })) };
  const p = D.parts(conv); assert.deepStrictEqual(p.map(x => [x.id, x.part, x.messages.length]), [['big', 1, D.MAX_TURNS], ['big~2', 2, D.MAX_TURNS], ['big~3', 3, 5]]);
  assert.strictEqual(p[1].messages[0].t, 'm' + D.MAX_TURNS);
  const one = D.parts({ id: 'one', messages: [{ r: 'u', t: 'x'.repeat(D.MAX_PIECE + 10), at: 1 }] }); assert.deepStrictEqual(one[0].messages.map(m => m.t.length), [D.MAX_PIECE, 10]);
});
test('what a service remembers, a thing to a line, under the headings it keeps it by', () => {
  assert.deepStrictEqual(D.sections('## About you\n1. [2025-05-01]. Prefers metric units\n- Has a ragdoll cat\n* has a ragdoll cat\n\n**Work**\n• Runs short-term rentals in Vancouver\nok\n```'),
    [{ title: 'About you', lines: [{ t: 'Prefers metric units', guess: false }, { t: 'Has a ragdoll cat', guess: false }] }, { title: 'Work', lines: [{ t: 'Runs short-term rentals in Vancouver', guess: false }] }]);
  // the marks of Claude's own files are taken off, and what it worked out itself is said to be so
  assert.deepStrictEqual(D.sections('- [stated] Works with [[amir-omidvar]] on the seed round [s:9f2c]\n- [inferred] Prefers short answers\n- [stated] Use tabs (for=code)\n- [the index](index.md)').flatMap(s => s.lines),
    [{ t: 'Works with amir omidvar on the seed round', guess: false }, { t: 'Prefers short answers', guess: true }, { t: 'Use tabs (for code)', guess: false }]);
  // a point under a line that ends in a colon is said with it, and one that goes on in the next line is one line
  assert.deepStrictEqual(D.sections('- Decisions:\n  - Render, not Heroku\n  - no Kubernetes\n- Hosts guests\n  in the suite downstairs').flatMap(s => s.lines.map(l => l.t)), ['Decisions: Render, not Heroku', 'Decisions: no Kubernetes', 'Hosts guests in the suite downstairs']);
  const long = D.sections('word '.repeat(900)); assert.ok(long[0].lines.length === 3 && long[0].lines.every(l => l.t.length <= 2000), 'nothing of a long one is dropped');
});

/* ---------- a whole file ---------- */
test('a ChatGPT export in several files is read as one, with what its member told it and what it remembered', async () => {
  const second = { ...gpt, conversation_id: 'conv-2', title: 'Second', update_time: 1760000000, mapping: Object.fromEntries([gptNode('root', null, ['a'], null), gptNode('a', 'root', ['b'], 'user', { content_type: 'text', parts: ['Hi'] }, { at: 1759999999 }), gptNode('b', 'a', [], 'assistant', { content_type: 'text', parts: ['Hello'] }, { at: 1760000000 })]), current_node: 'b' };
  const empty = { ...second, conversation_id: 'conv-3', mapping: Object.fromEntries([gptNode('root', null, [], null)]), current_node: 'root' };
  const file = named(zipPacked([{ name: 'export/conversations-001.json', text: JSON.stringify([second, empty, { neither: true }]) }, { name: 'export/conversations-000.json', text: JSON.stringify([gpt]) }, { name: 'export/user.json', text: '{"email":"x"}' }, { name: 'export/chat.html', text: '<html>' }]), 'export.zip');
  const o = await D.open(file); assert.deepStrictEqual(o.sources.map(s => [s.name, s.role]), [['export/conversations-000.json', 'chats'], ['export/conversations-001.json', 'chats']]);
  const got = []; const r = await D.scan(o, { conv: async (p, n) => { got.push([p.id, p.messages.length, n]); } });
  assert.deepStrictEqual(got, [['conv-1', 4, 1], ['conv-2', 2, 1]]);
  assert.deepStrictEqual([r.provider, r.conversations, r.messages, r.unread, r.first, r.last], ['chatgpt', 2, 6, 1, 1750000000500, 1760000000000]);
  assert.strictEqual(r.notes.memory.text.split('\n').length, 2); assert.strictEqual(r.notes.instructions.text, 'Be brief');
  assert.ok(/^\d+:[0-9a-f]{64}$/.test(await D.print(file)) && await D.print(file) === await D.print(file));
});
test('a Claude export: its conversations, its projects with their documents, and what it remembered', async () => {
  const projects = [{ uuid: 'p1', name: 'Genie', description: 'Hospitality', prompt_template: 'Answer as a host.', docs: [{ uuid: 'd1', filename: 'house-rules.md', content: 'No parties.\n\nQuiet after ten.' }, { filename: 'empty.txt', content: '  ' }] }, { uuid: 'p2', name: 'No docs', docs: [] }];
  const file = named(zipPacked([{ name: 'conversations.json', text: JSON.stringify([claude]) }, { name: 'projects.json', text: JSON.stringify(projects) }, { name: 'memories.json', text: JSON.stringify([{ conversations_memory: 'Works in hospitality.', project_memories: { p1: 'Genie is an AI host.' } }]) }, { name: 'users.json', text: '[{"uuid":"acc"}]' }]), 'data.zip');
  const o = await D.open(file), convs = [], projs = [], mems = [];
  const r = await D.scan(o, { conv: async p => { convs.push(p.id); }, project: async p => { projs.push([p.name, p.instructions, p.docs.map(d => d.name)]); }, memory: async m => { mems.push([m.project, m.sections.flatMap(s => s.lines.map(l => l.t))]); } });
  assert.deepStrictEqual([r.provider, convs, projs, mems], ['claude', ['cl-1'], [['Genie', 'Answer as a host.', ['house-rules.md']], ['No docs', '', []]], [['', ['Works in hospitality.']], ['p1', ['Genie is an AI host.']]]]);
  assert.deepStrictEqual([r.projects, r.memories, o.left], [2, 2, [{ kind: 'account', n: 1, names: ['users.json'] }]]);
});
test('a Claude export as it comes since autumn 2026: a zip for each part, chosen together, and what is left out is said', async () => {
  const id = 'aaaaaaaa-1111-4222-8333-bbbbbbbbbbbb', note = '---\nname: food\ndescription: What the household eats, and where it shops\nsources: [chat]\n---\n\n- [stated] Buys most things at Costco\n- [inferred] Watches the price';
  const files = [named(zipPacked([{ name: 'conversations.json', text: JSON.stringify([claude]) }]), 'conversations-000.zip'),
    named(zipPacked([{ name: 'projects/' + id + '.json', text: JSON.stringify({ uuid: id, name: 'Mench', description: '', prompt_template: 'Keep the ledger the source of truth.', docs: [{ uuid: 'd', filename: 'plan.md', content: 'One.' }] }) }]), 'projects-000.zip'),
    named(zipPacked([{ name: 'memories/acc.json', text: JSON.stringify({ account_uuid: 'acc', conversations_memory: '**Work**\n\nRuns short-term rentals.', project_memories: { [id]: '- Deploys to Render' },
      memory_files: [{ path: '/topics/food.md', content: note, updated_at: '2026-11-02T10:00:00Z' }, { path: '/projects/' + id + '/areas/mench-teams.md', content: '- [stated] Five levels at the most', updated_at: '2026-12-22T10:00:00Z' }] }) }]), 'memories-000.zip'),
    named(zipPacked([{ name: 'artifacts/one/artifact.json', text: '{}' }, { name: 'artifacts/one/page.md', text: 'x' }, { name: 'artifacts/two/artifact.json', text: '{}' }]), 'frames-000.zip'),
    named(zipPacked([{ name: 'users.json', text: '[]' }, { name: 'login_history.json', text: '[]' }]), 'light_metadata-000.zip'), named(zipPacked([{ name: 'reflections/2026-10.json', text: '{}' }]), 'feedback-000.zip'),
    named(zipPacked([{ name: 'claude_code_cloud/routines.json', text: '{}' }]), 'claude_code_cloud-000.zip'), named(zipPacked([{ name: 'duet/chats.json', text: '{}' }]), 'duet-000.zip')];
  const o = await D.open(files); assert.deepStrictEqual(o.sources.map(s => s.role), ['projects', 'memories', 'chats'], 'the names of the projects are known before what is kept for them is read');
  assert.deepStrictEqual(o.left.map(l => [l.kind, l.n]).sort(), [['account', 2], ['artifacts', 2], ['other', 1], ['recaps', 1], ['routines', 1]]); assert.deepStrictEqual(o.left.find(l => l.kind === 'other').names, ['chats.json']);
  const projs = [], mems = []; const r = await D.scan(o, { project: async p => { projs.push([p.id, p.name, p.instructions, p.docs.length]); }, memory: async m => { mems.push([m.project, m.path, m.name, m.about, m.at ? new Date(m.at).toISOString().slice(0, 10) : '', m.sections.map(s => [s.title, s.lines.map(l => l.t + (l.guess ? ' (guess)' : ''))])]); } });
  assert.deepStrictEqual([r.provider, r.conversations, projs], ['claude', 1, [[id, 'Mench', 'Keep the ledger the source of truth.', 1]]]);
  assert.deepStrictEqual(mems, [['', '', '', '', '', [['Work', ['Runs short-term rentals.']]]], [id, '', '', '', '', [['', ['Deploys to Render']]]], ['', 'topics/food.md', 'food', 'What the household eats, and where it shops', '2026-11-02', [['', ['Buys most things at Costco', 'Watches the price (guess)']]]],
    [id, 'areas/mench-teams.md', 'mench teams', '', '2026-12-22', [['', ['Five levels at the most']]]]]);
  assert.strictEqual(await D.print(files), await D.print([...files].reverse()), 'the same files are the same, in whatever order they were chosen'); assert.ok(/^\d+:[0-9a-f]{64}$/.test(await D.print(files)) && await D.print(files) !== await D.print(files.slice(1)));
  const alone = await D.open(named(new Blob([JSON.stringify({ account_uuid: 'acc', conversations_memory: 'Runs short-term rentals.', memory_files: [] })]), 'acc.json')); assert.deepStrictEqual(alone.sources.map(s => s.role), ['memories'], 'unpacked, it is read by its shape');
});
test('the list of downloads that Claude hands out first is no export: it leads to the files, and only to Claude\'s own', async () => {
  const o = await D.open(named(new Blob([JSON.stringify({ version: 1, created_at: 'x', total_files: 2, data_files: [{ category: 'memories', filename: 'memories-000.zip', export_url: 'https://claude.ai/export/a?sig=1' }, { category: 'projects', filename: 'projects-000.zip', export_url: 'https://claude.ai.example.com/b' }] })]), 'manifest.json'));
  assert.deepStrictEqual([o.sources.length, o.links], [0, [{ name: 'memories-000.zip', url: 'https://claude.ai/export/a?sig=1' }, { name: 'projects-000.zip', url: '' }]]);
});
test('Claude: a message that was edited or asked again is read once, along the newest', () => {
  const m = (uuid, up, sender, text, min) => ({ uuid, parent_message_uuid: up, sender, text, content: [{ type: 'text', text }], created_at: '2026-11-02T08:0' + min + ':00Z' }), top = '00000000-0000-4000-8000-000000000000';
  const said = list => D.fromClaude({ uuid: 'c', name: 'c', chat_messages: list }).messages.map(x => x.t);
  assert.deepStrictEqual(said([m('a', top, 'human', 'First', 0), m('b', 'a', 'assistant', 'Answer', 1), m('c', top, 'human', 'First, said better', 2), m('d', 'c', 'assistant', 'Better answer', 3)]), ['First, said better', 'Better answer']);
  assert.deepStrictEqual(said([m('a', top, 'human', 'First', 0), m('b', 'a', 'assistant', 'Answer', 1), m('c', 'gone', 'human', 'Second', 2)]), ['First', 'Answer', 'Second'], 'where one cannot be found, the list as it stands');
});
test('a ChatGPT export from the Privacy Portal: a zip inside the zip, its messages naming only what stands above them', async () => {
  const flat = { conversation_id: 'conv-9', id: 'conv-9', title: 'Portal', create_time: 1760000000, update_time: 1760000100, current_node: 'gone', mapping: { r: { id: 'r', message: null, parent: null }, a: { id: 'a', parent: 'r', message: { id: 'a', author: { role: 'user', name: null }, content: { content_type: 'text', parts: ['Hello there'] }, create_time: 1760000001, metadata: {} } },
    b: { id: 'b', parent: 'a', message: { id: 'b', author: { role: 'assistant', name: null }, content: { content_type: 'text', parts: ['Hi'] }, create_time: 1760000002, metadata: { model_slug: 'gpt-5' } } } } };
  const inner = zipPacked([{ name: 'conversations-000.json', text: JSON.stringify([flat]) }, { name: 'conversation_asset_file_names.json', text: '{}' }, { name: 'chat.html', text: '<html>' }, { name: 'ads.json', text: '{}' }, { name: 'file_00001.dat', text: 'x' }, { name: 'file_00002.dat', text: 'y' }]), bytes = Buffer.from(await inner.arrayBuffer());
  for (const outer of [new Blob(D.zipStore([{ name: 'User Online Activity/Conversations__1-chatgpt-0001.zip', bytes }, { name: 'User Profile/user.json', bytes: enc('{}') }])), zipPacked([{ name: 'User Online Activity/Conversations__1-chatgpt-0001.zip', text: bytes }, { name: 'User Profile/user.json', text: '{}' }])]) {
    const o = await D.open(named(outer, 'export.zip')), got = []; const r = await D.scan(o, { conv: async p => { got.push([p.id, p.messages.map(m => m.t)]); } });
    assert.deepStrictEqual([r.provider, got], ['chatgpt', [['conv-9', ['Hello there', 'Hi']]]]); assert.deepStrictEqual(o.left.map(l => [l.kind, l.n]).sort(), [['account', 1], ['files', 2], ['other', 1], ['page', 1]]);
  }
});
test('Grok\'s one file and Takeout\'s activity, in a zip or bare; a file that is neither is said to be so', async () => {
  const grok = { conversations: [{ conversation: { id: 'g1', title: 'One', create_time: '2025-02-20T08:00:00Z' }, responses: [{ response: { message: 'Q', sender: 'human', create_time: { $date: { $numberLong: '1740038400000' } } } }, { response: { message: 'A', sender: 'assistant', create_time: { $date: { $numberLong: '1740038460000' } } } }] }], projects: [], tasks: [] };
  const inZip = await D.scan(await D.open(named(zipPacked([{ name: 'ttl/30d/export_data/abc/prod-grok-backend.json', text: JSON.stringify(grok) }, { name: 'ttl/30d/export_data/abc/prod-mc-auth-mgmt-api.json', text: '{"user":{}}' }]), 'x.zip')), {});
  assert.deepStrictEqual([inZip.provider, inZip.conversations, inZip.messages], ['grok', 1, 2]);
  const bare = await D.scan(await D.open(named(new Blob([JSON.stringify(grok)]), 'prod-grok-backend.json')), {}); assert.deepStrictEqual([bare.provider, bare.conversations], ['grok', 1]);
  const act = [{ header: 'Gemini Apps', title: 'Prompted One', time: '2026-01-05T18:00:00Z', products: ['Gemini Apps'], safeHtmlItem: [{ html: '<p>1</p>' }] }, { header: 'Gemini Apps', title: 'Prompted Two', time: '2026-01-07T18:00:00Z', products: ['Gemini Apps'] }];
  const ids = []; const tk = await D.scan(await D.open(named(zipPacked([{ name: 'Takeout/My Activity/Gemini Apps/MyActivity.json', text: JSON.stringify(act) }]), 'takeout.zip')), { conv: async p => { ids.push(p.id); } }, { zone: 0 });
  assert.deepStrictEqual([tk.provider, ids, tk.messages], ['gemini', ['day:2026-01-05', 'day:2026-01-07'], 3]);
  const html = await D.open(named(zipPacked([{ name: 'Takeout/My Activity/Gemini Apps/MyActivity.html', text: '<html></html>' }]), 't.zip')); assert.deepStrictEqual([html.sources.length, html.html], [0, true]);
  const words = await D.open(named(new Blob(['just some words']), 'notes.txt')); assert.deepStrictEqual([words.sources.length, words.html], [0, false]);
  const single = await D.scan(await D.open(named(new Blob([JSON.stringify({ title: 'One thing', messages: [{ role: 'user', content: 'Hi' }] })]), 'chat.json')), {}); assert.strictEqual(single.conversations, 0, 'a file that is one conversation and no list is not read as a list');
});

/* ---------- the other way ---------- */
test('what Mench writes for another service reads back as what it was, in ChatGPT\'s shape and in Claude\'s', async () => {
  const conv = { id: 'S1a2b', title: 'Lisbon', at: 1750000000000, updated: 1750000600000, by: 'ChatGPT', messages: [{ r: 'u', t: 'Plan three days', at: 1750000001000 }, { r: 'a', t: 'Day one: Alfama.', at: 1750000005000, by: 'gpt-5' }, { r: 'u', t: 'And two?', at: 1750000007000 }] };
  const g = D.toChatGPT(conv); assert.strictEqual(D.kindOf(g), 'chatgpt');
  const back = D.fromChatGPT(JSON.parse(JSON.stringify(g)));
  assert.deepStrictEqual([back.title, back.at, back.messages.map(m => [m.r, m.t, m.at])], ['Lisbon', conv.at, conv.messages.map(m => [m.r, m.t, m.at])]);
  assert.ok(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/.test(g.conversation_id) && g.conversation_id === D.toChatGPT(conv).conversation_id, 'the same conversation is named the same every time it is written');
  const c = D.toClaude(conv, 'acc'); assert.strictEqual(D.kindOf(c), 'claude');
  assert.deepStrictEqual(D.fromClaude(JSON.parse(JSON.stringify(c))).messages.map(m => [m.r, m.t, m.at]), conv.messages.map(m => [m.r, m.t, m.at]));
  const zip = new Blob(D.zipStore([{ name: 'conversations.json', bytes: enc(JSON.stringify([g])) }]));
  const r = await D.scan(await D.open(named(zip, 'mench.zip')), {}); assert.deepStrictEqual([r.provider, r.conversations, r.messages], ['chatgpt', 1, 3], 'and the zip it is put in opens as an export does');
  const md = D.toMarkdown([conv], { you: 'You' }); assert.ok(md.startsWith('# Lisbon\n\nChatGPT, 2025-06-15\n\n**You**\n\nPlan three days\n\n**gpt-5**\n\nDay one: Alfama.'));
});

Promise.all(waits).then(() => console.log(process.exitCode ? 'mydata (page): some tests failed' : 'mydata (page): ' + passed + ' tests passed'));
