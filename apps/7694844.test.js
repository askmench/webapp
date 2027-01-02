// Share Results (apps/7694844.js): the rules that need no database, what is and is not copied, and that it is wired where it must be.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const S = require('./7694844'), O = require('./7694844.outside');
let passed = 0; const tests = [];
const test = (name, fn) => tests.push(async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } });

test('an intent\'s words as they are copied: no accounting, and no line that only references', () => {
  const answer = 'A plan for the ferry\n@Sam should call the terminal.\nBook the 9 am sailing.\n+#FerryPlan\n@Shervin @AskedWithOwnKey\n@AIInput 2000\n#Idea1';
  assert.strictEqual(S.shownWords(answer), 'A plan for the ferry\n@Sam should call the terminal.\nBook the 9 am sailing.', 'a sentence that begins with a name is words; the lines at the foot are not');
  assert.strictEqual(S.shownWords('My intent\n;@Shervin\n\n\n\nAsk about the cabin.\n+#FerryPlan'), 'My intent\n\nAsk about the cabin.', 'whom an intent is limited to and what it replies to are not its words');
  assert.strictEqual(S.shownWords(''), '');
});
test('the copy as an intent: limits right under its name, the app, the open context it leads to, each part under who wrote it', () => {
  const t = S.copyText({ title: 'Ferry @plan', limits: [7, 9], app: 12, leads: [101], parts: [{ name: 'Shervin', words: 'Ask @Sam about #Rules.' }, { name: 'GPT 6.2', words: 'Book it.' }], said: 'Shared with Share Results.' }).split('\n');
  assert.deepStrictEqual(t.slice(1, 6), [';@7', ';@9', '@12', '#101', '']);
  assert.ok(!/[@#](?=[A-Za-z0-9])/.test([t[0], ...t.slice(6)].join('\n')), 'no sign in the copied words references anything');
  assert.ok(t.includes('Shervin:') && t.includes('GPT 6.2:') && t[t.length - 1] === 'Shared with Share Results.');
  assert.deepStrictEqual(S.copyText({ title: 'T', limits: [], app: 12, leads: [], parts: [{ name: 'A', words: 'w' }], said: 's' }).split('\n').slice(0, 3), ['T', '@12', ''], 'a copy for everyone carries no limit');
});
test('what fits one copy, and a share\'s value read back', () => {
  const parts = Array.from({ length: 10 }, (v, i) => ({ name: 'N' + i, words: 'x'.repeat(4000) })), fit = S.fitting(parts);
  assert.strictEqual(fit.kept.length, 4); assert.strictEqual(fit.over, 6); assert.deepStrictEqual(fit.kept.map(p => p.name), ['N0', 'N1', 'N2', 'N3'], 'the first intents, in their order');
  for (const to of S.AUDIENCES) for (const c of [true, false]) assert.deepStrictEqual(S.valueRead(S.valueOf(to, c)), { to, context: c });
  assert.strictEqual(S.valueRead('k:12:3'), null); assert.strictEqual(S.valueRead('anyone'), null);
});
test('the photos an intent shows go with its words: one alone on its line, one with words beside it, one named in a sentence', () => {
  const files = new Map([['dock1', { id: 41 }], ['lot2', { id: 42 }], ['sign3', { id: 43 }]]);
  const w = S.shownWith('The dock\n@Dock1\nPark here.\n@Lot2 The lot at the back\nSee @Sign3 there.\n+#FerryPlan\n@AIInput 2000', files).split('\n');
  assert.deepStrictEqual(w.map(l => (O.MARK.exec(l) || [])[1] || l), ['The dock', '41', 'Park here.', '42', 'See @Sign3 there.', '43'], 'the lines at the foot are gone, the photos stay');
  assert.strictEqual(S.shownWith('A picture\n@Dock1\n+#Q\n@Shervin @AskedWithOwnKey\n@AICostUSD 0.04', files).split('\n').length, 4, 'an answer that is a picture keeps it');
  assert.strictEqual(O.unmarked(w.join('\n')), 'The dock\nPark here.\nSee @Sign3 there.', 'and its words alone hold no mark');
  const t = S.copyText({ title: 'The dock', limits: [7], app: 12, leads: [], parts: [{ name: 'Ann', words: w.join('\n') }], said: 'Shared.' }).split('\n');
  assert.deepStrictEqual(t.slice(5, 11).map(l => l.replace(/\u2060/g, '')), ['The dock', '@41', 'Park here.', '@42 The lot at the back', 'See @Sign3 there.', '@43'], 'the copy references each again, by its number, and nothing else');
  assert.ok(!/@(?=[A-Za-z])/.test(t.slice(4).join('\n')));
});
test('a text laid out: who wrote what, headings, lists in lists, a table, code, and the marks of a line', () => {
  const b = O.blocksOf('Ann:\n# Plan\nTake the *early* one,\nsee https://a.example/x.\n\n1. Book\n2. Pay\n   - card\n   - cash\n\n| A | B |\n|---|---|\n| 1 | **2** |\n\n```\na < b\n```\nIntent:\nnot a name', new Set(['Ann:']));
  assert.deepStrictEqual(b.map(x => x.kind), ['who', 'heading', 'text', 'list', 'table', 'code', 'text']);
  assert.deepStrictEqual(b[3].items.map(x => [x.deep, x.by, x.lines[0]]), [[0, true, 'Book'], [0, true, 'Pay'], [1, false, 'card'], [1, false, 'cash']]);
  assert.deepStrictEqual(O.runsOf('see https://a.example/x. or [this](https://b.example/?a=1&b=2), **now**'), [{ text: 'see ' }, { text: 'https://a.example/x', href: 'https://a.example/x' }, { text: '. or ' }, { text: 'this', href: 'https://b.example/?a=1&b=2' }, { text: ', ' }, { text: 'now', bold: true }]);
  assert.deepStrictEqual(O.runsOf('[x](javascript:alert(1))'), [{ text: '[x](javascript:alert(1))' }], 'only an address of the web is a link');
});
test('as a page: nothing in the words is read as HTML, no search engine lists it, only its own script runs', () => {
  const d = { title: 'A <b>plan</b>', by: 'Ann "A"', at: new Date('2026-12-22T20:00:00Z'), site: 'MENCH', said: 'A copy.', blocks: O.blocksOf('<img src=x onerror=alert(1)> & more\n\n- one\n  1. two'), more: [{ title: 'Rules', href: 'https://mench.com/Rules' }] };
  const h = O.page(d, { home: 'https://mench.com/about', file: 'https://mench.com/shared/x.docx', nonce: 'n1' });
  assert.ok(h.includes('&lt;img src=x onerror=alert(1)&gt; &amp; more') && !/<img/.test(h) && !/<b>plan/.test(h)); assert.ok(h.includes('<ul dir="auto"><li dir="auto">one<ol dir="auto"><li dir="auto">two</li></ol></li></ul>'));
  assert.ok(/<meta name="robots" content="noindex, nofollow">/.test(h) && (h.match(/<script/g) || []).length === 1 && h.includes('<script nonce="n1">') && h.includes('22 December 2026') && h.includes('A copy.<br>'));
  assert.strictEqual(O.day('2026-12-23T02:00:00Z', 420), '22 December 2026', 'the day on the reader\'s own clock'); assert.strictEqual(O.day('2026-12-23T02:00:00Z', 'x'), '23 December 2026');
  assert.strictEqual(O.fileName('Ferry plan: "9 am" / day & night?'), 'Ferry plan 9 am day night.docx'); assert.strictEqual(O.fileName('سفر به ویکتوریا'), 'سفر به ویکتوریا.docx');
});
test('as a Word file: a whole .zip of whole XML, a photo in its place and a video as a link', () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  assert.deepStrictEqual(O.sizeOf(png), { wide: 1, high: 1 }); assert.strictEqual(O.sizeOf(Buffer.from('not a photo at all, only words')), null);
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 1, 0xff, 0xc0, 0, 17, 8, 1, 0, 2, 0, 3, 1, 0x22, 0, 2, 0x11, 1, 3]); assert.deepStrictEqual(O.sizeOf(jpg), { wide: 512, high: 256 });
  const files = new Map([[41, { id: 41, kind: 'photo', href: 'https://m.example/a.png', photo: { bytes: png, ext: 'png', wide: 1, high: 1 } }], [42, { id: 42, kind: 'video', href: 'https://m.example/b.mp4' }]]);
  const z = O.word({ title: 'Plan & \u0001costs', by: 'Ann', at: new Date('2026-12-22T20:00:00Z'), site: 'MENCH', blocks: O.blocksOf('One\n' + O.mark({ id: 41 }) + 'The dock\n' + O.mark({ id: 42 }) + '\n1. a\n2. b', undefined, files), more: [], said: 'A copy.' }), text = z.toString('utf8');
  assert.strictEqual(z.subarray(0, 4).toString('latin1'), 'PK\u0003\u0004'); for (const name of ['[Content_Types].xml', '_rels/.rels', 'word/document.xml', 'word/styles.xml', 'word/numbering.xml', 'word/_rels/document.xml.rels', 'word/media/photo1.png']) assert.ok(text.includes(name), name);
  assert.ok(text.includes('Plan &amp; costs') && text.includes('r:embed="photo1"') && text.includes('Extension="png" ContentType="image/png"') && text.includes('Target="https://m.example/b.mp4" TargetMode="External"') && z.includes(png));
});
test('a link: its address cannot be guessed, opens one copy while it stands, and is written nowhere', async () => {
  const sign = async t => require('crypto').createHmac('sha256', 'k').update(t).digest('base64url'), links = new Map([[7001, { id: 99, hashtag: 'Copy', body: 'b', creator: 5, version: 99, name: 'Ann', time: new Date() }]]), asked = [];
  const o = O({ sign, list: async () => 15, q: async (sql, a) => { asked.push(a); return /WHERE l\.id = \$1/.test(sql) ? (links.has(a[0]) && /l\.entity_out = \$2 /.test(sql) && a[1] === 15 ? [links.get(a[0])] : []) : [...links.keys()].map(id => ({ id, intent_out: 99 })); } });
  const t = await o.tokenOf(7001); assert.ok(O.TOKEN.test(t) && t.startsWith((7001).toString(36) + '-')); assert.strictEqual((await o.open(t)).intent.hashtag, 'Copy'); assert.strictEqual((await o.standing({ id: 5 }, [99])).get(99).token, t);
  asked.length = 0; for (const bad of [t.slice(0, -1) + (t.endsWith('A') ? 'B' : 'A'), (7002).toString(36) + t.slice(t.indexOf('-')), '0' + t, t.slice(0, -2), '', null, '7001']) assert.strictEqual(await o.open(bad), null, String(bad));
  assert.strictEqual(asked.length, 0, 'a wrong address never reaches Mench'); links.clear(); assert.strictEqual(await o.open(t), null, 'taken back, it opens nothing');
});
test('what is copied: the member\'s own intents, the answers written for them and what is open; never what somebody else wrote for a few, and never context with a limit on it', async () => {
  class Say extends Error {}
  // 1 his open question, 2 an AI's answer for him (limited to him), 3 her open reply, 4 her message for him alone, 5 his own intent for himself; 20 open context, 21 context of his with a limit
  const intents = [[1, 'Q', 'Ferry plan\nWhich sailing?', 5, 'Ann'], [2, 'A', 'Answer\nThe 9 am.\n@AIInput 9', 50, 'GPT'], [3, 'R', 'It has room', 6, 'Bea'], [4, 'M', 'Between us', 6, 'Bea'], [5, 'N', 'My intent', 5, 'Ann']].map(([id, hashtag, body, creator, name]) => ({ id, hashtag, body, creator, name }));
  const limits = { 2: [5], 4: [5], 5: [5], 21: [5] }, written = [];
  const q = async (sql, args) => {
    if (/SELECT min\(u\.id\) AS id/.test(sql)) return [{ born: 'shareresults', id: 12 }, { born: 'sharedcopy', id: 13 }, { born: 'aitold', id: 14 }].filter(u => args[0].includes(u.born));
    if (/SELECT id FROM mench\.active_intents p WHERE lower\(p\.hashtag\)/.test(sql)) return intents.filter(p => p.hashtag.toLowerCase() === String(args[0]).toLowerCase()).map(p => ({ id: p.id }));
    if (/SELECT l\.intent_in AS x/.test(sql)) return args[0] === 1 ? [{ x: 2 }, { x: 3 }, { x: 4 }, { x: 5 }] : [];
    if (/FROM mench\.active_intents p JOIN mench\.active_entities u/.test(sql)) return intents.filter(p => args[0].includes(p.id));
    if (/SELECT intent_in, entity_in FROM mench\.active_links/.test(sql)) return args[0].flatMap(id => (limits[id] || []).map(u => ({ intent_in: id, entity_in: u })));
    if (/SELECT DISTINCT l\.intent_out FROM mench\.active_links l WHERE l\.entity_type = \d+/.test(sql)) return args[2].includes(2) ? [{ intent_out: 20 }, { intent_out: 21 }] : [];
    if (/FROM mench\.active_entities u WHERE lower\(u\.handle\) = ANY/.test(sql)) return [{ id: 6, handle: 'bea', name: 'Bea' }].filter(u => args[0].includes(u.handle));
    return [];
  };
  const ai = { pathUp: async id => [id, 1].filter((v, i, a) => a.indexOf(v) === i), readAs: async row => row.body, answeredFor: async (me, ids) => new Set(ids.filter(id => id === 2)) };
  const pub = { Say, writeOne: async (run, o) => { written.push(o.text); return { id: 99, hashtag: 'Copy', limited: /^;@/m.test(o.text), interactions: 3 }; } };
  const pool = { connect: async () => ({ query: async (sql, args) => { if (/mench\.append/.test(sql)) written.push(args); return { rows: [] }; }, release() {} }) };
  const k = S({ pool, q, pub, manage: null, ai, spaces: async () => [{ id: 30, handle: 'Lodge', name: 'The Lodge' }], LIMITS: [27984] }), me = { id: 5 }, site = { id: 1 };
  const seen = await k.act(site, me, { do: 'read', from: '#A', scope: 'chat', context: true, to: { kind: 'people', people: '@bea' } });
  assert.deepStrictEqual([seen.intents, seen.closed, seen.open, seen.held, seen.wider, seen.to.said], [4, 1, 1, 1, true, 'Bea']);
  assert.ok(!/Between us/.test(seen.sample) && !/AIInput/.test(seen.sample) && written.length === 0, 'looking writes nothing');
  const asked = await k.act(site, me, { do: 'share', from: '#A', scope: 'chat', context: true, to: { kind: 'people', people: '@bea' } });
  assert.ok(!asked.ok && asked.ask && written.length === 0, 'making what only he could read readable by somebody else is asked once more');
  const done = await k.act(site, me, { do: 'share', from: '#A', scope: 'chat', context: true, to: { kind: 'people', people: '@bea' }, confirmed: true });
  assert.ok(done.ok && done.intent === 'Copy'); const text = written[0].split('\n');
  assert.deepStrictEqual(text.slice(0, 5), ['Ferry plan', ';@6', '@12', '#20', ''], 'limited to her, leading to the open context intent and not to the one with a limit');
  assert.ok(written[0].includes('Which sailing?') && written[0].includes('The 9 am.') && written[0].includes('It has room') && written[0].includes('My intent') && !written[0].includes('Between us') && !written[0].includes('#21'));
  assert.deepStrictEqual(written[1].slice(1), [5, 3112531, 5, 13, 99, 1, 'people:c'], 'the member is linked to the copy, with what it was made from and whom it was shared with');
  await assert.rejects(k.act(site, me, { do: 'read', from: '#M', scope: 'intent', to: { kind: 'everyone' } }), Say, 'a message written for him alone is not his to share');
  const open = await k.act(site, me, { do: 'read', from: '#R', scope: 'intent', to: { kind: 'everyone' } }); assert.ok(open.ok && !open.wider, 'what is open already widens nothing');
  const own = await k.act(site, me, { do: 'read', from: '#N', scope: 'intent', to: { kind: 'me' } }); assert.ok(own.ok && !own.wider, 'a copy only he reads widens nothing');
  const byLink = await k.act(site, me, { do: 'read', from: '#N', scope: 'intent', to: { kind: 'link' } }); assert.ok(byLink.ok && byLink.wider, 'a link opens what only he could read: asked once more');
  await assert.rejects(k.act(site, me, { do: 'link', intent: '#Q', on: true }), Say, 'a link is made to a copy he shared, and to nothing else'); await assert.rejects(k.act(site, { id: 5, viaKey: true }, { do: 'link', intent: '#Q', on: true }), Say, 'never through a key');
  await assert.rejects(k.act(site, me, { do: 'read', from: '#Q', to: { kind: 'space', space: 'Other' } }), Say, 'only a space of his own');
  assert.strictEqual((await k.act(site, me, { do: 'read', from: '#Q', to: { kind: 'space', space: '@lodge' } })).to.said, 'the members of The Lodge');
  await assert.rejects(k.act(site, { id: 5, viaKey: true }, { do: 'share', from: '#Q' }), Say, 'never through a key'); await assert.rejects(k.act(site, { id: 5, viaLoop: true }, { do: 'share', from: '#Q' }), Say, 'never by a loop');
});
(async () => { for (const t of tests) await t(); if (!process.exitCode) console.log('share: ' + passed + ' tests passed'); })();
