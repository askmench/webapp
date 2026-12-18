// Share Results (apps/7694844.js): the rules that need no ledger, what is and is not copied, and that it is wired where it must be.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const S = require('./7694844');
let passed = 0; const tests = [];
const test = (name, fn) => tests.push(async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } });

test('on the ledger: one hidden type of link, the app among the apps, and a description that promises what is built', () => {
  assert.deepStrictEqual(S.SPEC.users.map(u => [u.handle, u.under]), [['SharedCopy', [['Views'], ['HiddenTransaction']]]]);
  assert.ok(S.SPEC.place.some(([l, u]) => l === 'apps' && u === 'ShareResults'));
  for (const [handle, was, now] of S.REWORD) { assert.strictEqual(handle, 'ShareResults'); assert.ok(was !== now && now.startsWith(was.split(' A shared copy')[0]) && /copy of your own/.test(now) && !/link|PDF|document/i.test(now), 'what is not built is not promised'); }
  assert.deepStrictEqual(S.AUDIENCES, ['me', 'project', 'people', 'everyone']); assert.deepStrictEqual(S.SCOPES, ['post', 'chat', 'run']);
});
test('a post\'s words as they are copied: no accounting, and no line that only references', () => {
  const answer = 'A plan for the ferry\n@Sam should call the terminal.\nBook the 9 am sailing.\n+#FerryPlan\n@Shervin asked, with their own key\n@AIInput 2000\n#Idea1';
  assert.strictEqual(S.shownWords(answer), 'A plan for the ferry\n@Sam should call the terminal.\nBook the 9 am sailing.', 'a sentence that begins with a name is words; the lines at the foot are not');
  assert.strictEqual(S.shownWords('My note\n;@Shervin\n\n\n\nAsk about the cabin.\n+#FerryPlan'), 'My note\n\nAsk about the cabin.', 'whom a post is limited to and what it replies to are not its words');
  assert.strictEqual(S.shownWords(''), '');
});
test('the copy as a post: limits right under its name, the app, the open context it leads to, each part under who wrote it', () => {
  const t = S.copyText({ title: 'Ferry @plan', limits: [7, 9], app: 12, leads: [101], parts: [{ name: 'Shervin', words: 'Ask @Sam about #Rules.' }, { name: 'GPT 6.2', words: 'Book it.' }], said: 'Shared with Share Results.' }).split('\n');
  assert.deepStrictEqual(t.slice(1, 6), [';@7', ';@9', '@12', '#101', '']);
  assert.ok(!/[@#](?=[A-Za-z0-9])/.test([t[0], ...t.slice(6)].join('\n')), 'no sign in the copied words references anything');
  assert.ok(t.includes('Shervin:') && t.includes('GPT 6.2:') && t[t.length - 1] === 'Shared with Share Results.');
  assert.deepStrictEqual(S.copyText({ title: 'T', limits: [], app: 12, leads: [], parts: [{ name: 'A', words: 'w' }], said: 's' }).split('\n').slice(0, 3), ['T', '@12', ''], 'a copy for everyone carries no limit');
});
test('what fits one copy, and a share\'s value read back', () => {
  const parts = Array.from({ length: 10 }, (v, i) => ({ name: 'N' + i, words: 'x'.repeat(4000) })), fit = S.fitting(parts);
  assert.strictEqual(fit.kept.length, 4); assert.strictEqual(fit.over, 6); assert.deepStrictEqual(fit.kept.map(p => p.name), ['N0', 'N1', 'N2', 'N3'], 'the first posts, in their order');
  for (const to of S.AUDIENCES) for (const c of [true, false]) assert.deepStrictEqual(S.valueRead(S.valueOf(to, c)), { to, context: c });
  assert.strictEqual(S.valueRead('k:12:3'), null); assert.strictEqual(S.valueRead('anyone'), null);
});
test('what is copied: the member\'s own posts, the answers written for them and what is open; never what somebody else wrote for a few, and never context with a limit on it', async () => {
  class Say extends Error {}
  // 1 his open question, 2 an AI's answer for him (limited to him), 3 her open reply, 4 her message for him alone, 5 his own note for himself; 20 open context, 21 context of his with a limit
  const posts = [[1, 'Q', 'Ferry plan\nWhich sailing?', 5, 'Ann'], [2, 'A', 'Answer\nThe 9 am.\n@AIInput 9', 50, 'GPT'], [3, 'R', 'It has room', 6, 'Bea'], [4, 'M', 'Between us', 6, 'Bea'], [5, 'N', 'My note', 5, 'Ann']].map(([id, hashtag, body, creator, name]) => ({ id, hashtag, body, creator, name }));
  const limits = { 2: [5], 4: [5], 5: [5], 21: [5] }, written = [];
  const q = async (sql, args) => {
    if (/SELECT min\(u\.id\) AS id/.test(sql)) return [{ born: 'shareresults', id: 12 }, { born: 'sharedcopy', id: 13 }, { born: 'aitold', id: 14 }].filter(u => args[0].includes(u.born));
    if (/SELECT id FROM mench\.posts WHERE lower\(hashtag\)/.test(sql)) return posts.filter(p => p.hashtag.toLowerCase() === String(args[0]).toLowerCase()).map(p => ({ id: p.id }));
    if (/SELECT x FROM/.test(sql)) return args[0] === 1 ? [{ x: 2 }, { x: 3 }, { x: 4 }, { x: 5 }] : [];
    if (/FROM mench\.posts b JOIN mench\.users u/.test(sql)) return posts.filter(p => args[0].includes(p.id));
    if (/SELECT post_in, user_in FROM mench\.links/.test(sql)) return args[0].flatMap(id => (limits[id] || []).map(u => ({ post_in: id, user_in: u })));
    if (/SELECT DISTINCT l\.post_out FROM mench\.links l WHERE l\.type = \$1/.test(sql)) return args[2].includes(2) ? [{ post_out: 20 }, { post_out: 21 }] : [];
    if (/FROM mench\.users WHERE lower\(handle\) = ANY/.test(sql)) return [{ id: 6, handle: 'bea', name: 'Bea' }].filter(u => args[0].includes(u.handle));
    return [];
  };
  const ai = { chainUp: async id => [id, 1].filter((v, i, a) => a.indexOf(v) === i), readAs: async row => row.body, answeredFor: async (me, ids) => new Set(ids.filter(id => id === 2)) };
  const pub = { Say, writeOne: async (run, o) => { written.push(o.text); return { id: 99, hashtag: 'Copy', limited: /^;@/m.test(o.text), chains: 3 }; } };
  const pool = { connect: async () => ({ query: async (sql, args) => { if (/mench\.append/.test(sql)) written.push(args); return { rows: [] }; }, release() {} }) };
  const k = S({ pool, q, pub, manage: null, ai, projects: async () => [{ id: 30, handle: 'Lodge', name: 'The Lodge' }], LIMITS: [27984] }), me = { id: 5 }, site = { id: 1 };
  const seen = await k.act(site, me, { do: 'read', from: '#A', scope: 'chat', context: true, to: { kind: 'people', people: '@bea' } });
  assert.deepStrictEqual([seen.posts, seen.closed, seen.open, seen.held, seen.wider, seen.to.said], [4, 1, 1, 1, true, 'Bea']);
  assert.ok(!/Between us/.test(seen.sample) && !/AIInput/.test(seen.sample) && written.length === 0, 'looking writes nothing');
  const asked = await k.act(site, me, { do: 'share', from: '#A', scope: 'chat', context: true, to: { kind: 'people', people: '@bea' } });
  assert.ok(!asked.ok && asked.ask && written.length === 0, 'making what only he could read readable by somebody else is asked once more');
  const done = await k.act(site, me, { do: 'share', from: '#A', scope: 'chat', context: true, to: { kind: 'people', people: '@bea' }, confirmed: true });
  assert.ok(done.ok && done.post === 'Copy'); const text = written[0].split('\n');
  assert.deepStrictEqual(text.slice(0, 5), ['Ferry plan', ';@6', '@12', '#20', ''], 'limited to her, leading to the open context post and not to the one with a limit');
  assert.ok(written[0].includes('Which sailing?') && written[0].includes('The 9 am.') && written[0].includes('It has room') && written[0].includes('My note') && !written[0].includes('Between us') && !written[0].includes('#21'));
  assert.deepStrictEqual(written[1].slice(1), [5, 13, 5, 99, 1, 'people:c'], 'the member is linked to the copy, with what it was made from and whom it was shared with');
  await assert.rejects(k.act(site, me, { do: 'read', from: '#M', scope: 'post', to: { kind: 'everyone' } }), Say, 'a message written for him alone is not his to share');
  const open = await k.act(site, me, { do: 'read', from: '#R', scope: 'post', to: { kind: 'everyone' } }); assert.ok(open.ok && !open.wider, 'what is open already widens nothing');
  const own = await k.act(site, me, { do: 'read', from: '#N', scope: 'post', to: { kind: 'me' } }); assert.ok(own.ok && !own.wider, 'a copy only he reads widens nothing');
  await assert.rejects(k.act(site, me, { do: 'read', from: '#Q', to: { kind: 'project', project: 'Other' } }), Say, 'only a project of his own');
  assert.strictEqual((await k.act(site, me, { do: 'read', from: '#Q', to: { kind: 'project', project: '@lodge' } })).to.said, 'the members of The Lodge');
  await assert.rejects(k.act(site, { id: 5, viaKey: true }, { do: 'share', from: '#Q' }), Say, 'never through a key'); await assert.rejects(k.act(site, { id: 5, viaLoop: true }, { do: 'share', from: '#Q' }), Say, 'never by a loop');
});
test('it is wired where it must be', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), server = read('server.js'), own = read('apps/7694844.js');
  assert.ok(/url === '\/api\/shareresults'\) \{[^\n]*\n\s*if \(!me \|\| me\.viaKey \|\| me\.viaLoop\) return json\(res, 401/.test(server), 'only a member signed in on the site');
  assert.ok(/name === 'shareresults' \? \(!me \|\| me\.viaKey \? \{ signin: true \}/.test(server) && /\['ContextBeingBuilt', \[[^\]]*'ShareResults'[^\]]*\], 'Shervin'\]/.test(server));
  assert.ok(!/aside\(|service\.ask|UPDATE mench|DELETE FROM/.test(own) && (own.match(/pub\.writeOne\(/g) || []).length === 1, 'it asks no model, and writes one post: the copy. What it was made from is never changed');
  assert.ok(/if \(p\.wider && body\.confirmed !== true\) return \{ ok: false, ask:/.test(own) && /if \(body\.confirmed !== true\) return \{ ok: false, ask:/.test(own), 'widening, and taking back, are each a second step');
  assert.ok(/answeredFor: async \(me, ids\) =>/.test(read('ai.js')));
  assert.ok(JSON.parse(read('page/order.json')).includes('apps/7694844.page.js') && /shareresults: 'ShareResults'/.test(read('page/start.js')));
});
(async () => { for (const t of tests) await t(); if (!process.exitCode) console.log('share: ' + passed + ' tests passed'); })();
