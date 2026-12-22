// Context (apps/7723776.js): what a user's context is, what an AI is told of it, and Optimize Context.
// No database and no model: the ledger and the AI are stood in for. Run: node apps/7723776.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const C = require('./7723776'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const S = require('../skills'); S.stub(); for (const id of [110, 111, 112, 113, 114]) S.put(id, 'Do this.');      // what a model is told is on the ledger: here each skill stands in as the bare list of what it holds, and one is about each option
let passed = 0; const waits = [];
const test = (name, fn) => waits.push((async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.stack); process.exitCode = 1; } })());
class Say extends Error {}
const WJ = '\u2060';

// A ledger stood in for: a few users and posts, answered by what each query asks
function ledger() {
  const users = { 1: { id: 1, handle: 'Shervin', name: 'Shervin', bio: 'Runs it', cover: '' }, 2: { id: 2, handle: 'Grumo', name: 'Grumo', bio: '', cover: '' },
    10: { id: 10, handle: 'R201', name: 'Unit 201', bio: 'A two-bedroom unit on @Elizabeth Street', cover: '' }, 11: { id: 11, handle: 'ClaudeOpus55', name: 'Claude Opus 5.5', bio: '', cover: '' },
    12: { id: 12, handle: 'Nadine', name: 'Nadine', bio: 'Cleans on Fridays', cover: '' }, 13: { id: 13, handle: 'Quiet', name: 'Quiet', bio: '', cover: '' },
    14: { id: 14, handle: 'Fourth', name: 'Fourth', bio: '', cover: '' },
    100: { id: 100, handle: 'Context', name: 'Context', bio: 'Any user\'s context', cover: '' }, 101: { id: 101, handle: 'OptimizeContext', name: 'Optimize Context', bio: '', cover: '' },
    102: { id: 102, handle: 'ContextUntold', name: 'Context Not Told', bio: '', cover: '' }, 103: { id: 103, handle: 'OffTheRecord', name: 'Off the Record', bio: '', cover: '' },
    110: { id: 110, handle: 'OptimizeSummarize', name: 'Summarize', bio: 'Short', cover: '' }, 200: { id: 200, handle: 'AIApps', name: 'AI Apps', bio: '', cover: '' } };
  const born = Object.fromEntries(Object.values(users).map(u => [u.handle.toLowerCase(), u.id]));
  const posts = {   // id: [hashtag, body, creator, refs (user ids, bare)]
    500: ['Ask', 'When is the deep clean at @10 and who does it?', 1, [10, 11, 12, 13, 14]],
    501: ['DeepClean', 'Deep clean at @10 every Friday, done by @12', 2, [10, 12]],
    502: ['Parking', 'Parking for @10 is in the lane', 2, [10]],
    503: ['MyNote', 'Deep clean takes four hours\n@10\n;@1', 1, [10]],
    504: ['AskedAI', 'Who does the deep clean at @10 on Friday? @11', 2, [10, 11]],
    505: ['Answered', 'The deep clean at @10 is done on Friday by the crew', 11, [10]],
  };
  const untold = new Set(), calls = [];
  const q = async (sql, args = []) => {
    calls.push(sql);
    if (/FROM mench\.users WHERE handle = ANY|lower\(handle\) = ANY|born/i.test(sql) && /SELECT/.test(sql) && args[0] && Array.isArray(args[0]) && typeof args[0][0] === 'string') return args[0].map(h => born[String(h).toLowerCase()] ? { id: born[String(h).toLowerCase()], handle: String(h), born: String(h).toLowerCase() } : null).filter(Boolean);
    if (/SELECT l\.user_in, min\(l\.id\)/.test(sql)) return (posts[args[0]] ? posts[args[0]][3] : []).map((u, i) => ({ user_in: u, first: i }));
    if (/SELECT DISTINCT post_in, user_in FROM mench\.links WHERE post_in = ANY/.test(sql)) return args[0].flatMap(id => (posts[id] ? posts[id][3] : []).map(u => ({ post_in: id, user_in: u })));
    if (/WITH RECURSIVE up/.test(sql)) return [...(args[0].includes(11) ? [{ id: 11, top: 200, d: 3, valued: true }] : []), ...(args[0].includes(10) ? [{ id: 10, top: 200, d: 2, valued: false }].filter(() => false) : [])];
    if (/WHERE type = \$1 AND user_in = \$2 AND user_out IS NOT NULL/.test(sql)) return [...untold].map(u => ({ user_out: u }));
    if (/FROM mench\.users WHERE id = \$1/.test(sql)) { const u = users[args[0]]; return u ? [{ ...u, name: u.name }] : []; }
    if (/FROM mench\.links l JOIN mench\.users u ON u\.id = l\.user_in\s+WHERE l\.user_out = \$1/.test(sql)) return args[0] === 10 ? [{ handle: 'SuperhostManagement', name: 'Superhost Management', cover: '' }] : [];
    if (/SELECT p\.id, p\.hashtag, p\.body, p\.creator, w\.handle AS by/.test(sql)) {
      const uid = args[0], not = args[2] || [];
      return Object.entries(posts).filter(([id, p]) => p[3].includes(uid) && !not.includes(Number(id)) && !/;@/.test(p[1])).map(([id, p]) => ({ id: Number(id), hashtag: p[0], body: p[1], creator: p[2], by: users[p[2]].handle, byname: users[p[2]].name })).sort((a, b) => b.id - a.id);
    }
    if (/SELECT id, hashtag, body, creator, version FROM mench\.posts WHERE lower\(hashtag\)/.test(sql)) { const e = Object.entries(posts).find(([, p]) => p[0].toLowerCase() === String(args[0]).toLowerCase()); return e ? [{ id: Number(e[0]), hashtag: e[1][0], body: e[1][1], creator: e[1][2], version: 9000 + Number(e[0]) }] : []; }
    if (/SELECT id FROM mench\.users WHERE lower\(handle\) = lower\(\$1\)/.test(sql)) { const id = born[String(args[0]).toLowerCase()]; return id ? [{ id }] : []; }
    return [];
  };
  return { users, posts, untold, q, calls };
}
const named = (text, map) => String(text).replace(/@(\d+)/g, (m, id) => '@' + (map[id] || id));
function app(L, over = {}) {
  const published = [], asked = [];
  const pub = { Say, lookup: async () => null, named: t => named(t, Object.fromEntries(Object.values(L.users).map(u => [u.id, u.handle]))), publish: async (pool, q, o) => { published.push(o); return { chains: 2 }; } };
  const ai = { readAs: async (row, me) => pub.named(row.body), resolveModel: async () => ({ app: { handle: 'Claude' }, model: 'claude-x', handle: 'ClaudeOpus55', name: 'Claude Opus 5.5' }), modelChoices: async () => [],
    aside: async (site, me, o) => { asked.push(o); const said = o.reshape(over.answer || 'Deep clean on Fridays at @R201 with @Someone, see #Elsewhere'); return { text: said, hashtag: 'Draft1', id: 900, by: { handle: 'ClaudeOpus55', name: 'Claude Opus 5.5' } }; } };
  const m = C({ pool: null, q: L.q, pub, ai, under: async id => id === 101 ? [{ id: 110, handle: 'OptimizeSummarize', name: 'Summarize', bio: 'Short' }] : [], LIMITS: [27984], site: () => ({ id: 1 }), log: () => {} });
  return { m, published, asked };
}
const me = { id: 1, handle: 'Shervin', name: 'Shervin' };

test('on the ledger: Optimize Context and its options under the app in order, the app among the apps, the switch a hidden type', () => {
  const S = C.SPEC, opt = S.users.find(u => u.handle === 'OptimizeContext');
  assert.deepStrictEqual(opt.under, [['Context', 1]]);
  C.OPTIONS.forEach((o, i) => { const u = S.users.find(x => x.handle === o[0]); assert.deepStrictEqual(u.under, [['OptimizeContext', i + 1]]); assert.ok(u.name && u.bio && u.cover); });
  assert.deepStrictEqual(S.users.slice(1, 3).map(u => u.name), ['Summarize', 'Enhance']);      // the two he named, first
  assert.deepStrictEqual(S.users.find(u => u.handle === 'ContextUntold').under.map(x => x[0]).sort(), ['Follows', 'HiddenTransaction']);
  assert.ok(S.place.some(p => p[0] === 'apps' && p[1] === 'Context'));
  assert.ok(!S.users.some(u => 'tell' in u), 'what a model is told is said in the code, not on the ledger');
});

test('a post is split into what may be rewritten and the lines of the ledger, which stay as they are', () => {
  const s = C.split('Deep clean takes four hours\nand needs two people\n@AIMemory\n;@Shervin\n@Status Done\n#Parking\n\nEnd line');
  assert.strictEqual(s.prose, 'Deep clean takes four hours\nand needs two people\n\nEnd line');
  assert.deepStrictEqual(s.ledger, ['@AIMemory', ';@Shervin', '@Status Done', '#Parking']);
  assert.strictEqual(C.split('Ask @R201 today').ledger.length, 0, 'a reference inside a line of words is part of the words');
});

test('what comes back can make no new link: references the post made stand, any other is inert, a line that begins with one is inert', () => {
  const had = C.refsOf('Clean @R201 and see #Plan');
  const v = C.versionOf('```\nClean @R201 with @Someone, see #Plan and #Other\n@Grumo will do it\n```', had);
  assert.ok(v.includes('@R201') && v.includes('#Plan'), v);
  assert.ok(v.includes('@' + WJ + 'Someone') && v.includes('#' + WJ + 'Other'), v);
  assert.ok(!/^@Grumo/m.test(v) && v.includes('@' + WJ + 'Grumo'), v);
  assert.ok(!v.includes('```'));
  assert.ok(/^\(RewriteContextAsAsked, shown\)\nto do = Summarize it\.\nown words = in French\nwords = words\nabout = R201$/.test(C.askFor('words', 'Summarize it.', 'in French', 'R201').text));
});

test('an AI is told the card and the matching open posts of each user a post names, never the site\'s own parts, a switched-off user, or a limited post', async () => {
  const L = ledger(), { m } = app(L);
  const got = await m.told({ me, p: { id: 500, hashtag: 'Ask' }, text: 'When is the deep clean at R201 and who does it?' });
  assert.ok(got && got.kind.handle === 'Context');
  assert.deepStrictEqual(got.users, ['R201', 'Nadine', 'Quiet'], 'the AI app is the site\'s own, and three users a post at most');
  assert.ok(got.text.includes('@R201 (Unit 201): A two-bedroom unit on @' + WJ + 'Elizabeth Street Placed under @SuperhostManagement.'), got.text);
  assert.ok(got.text.includes('#DeepClean: Deep clean at @R201 every Friday, done by @' + WJ + 'Nadine') || got.text.includes('#DeepClean: Deep clean at @' + WJ + 'R201'), got.text);
  assert.ok(!got.text.includes('#Parking'), 'a post that shares too few words with the question is not told');
  assert.ok(!got.text.includes('#MyNote'), 'a limited post is never told');
  assert.ok(!got.text.includes('#AskedAI') && !got.text.includes('#Answered'), 'a question put to an AI, and an AI\'s answer, are not told');
  assert.deepStrictEqual(got.list.map(x => x.hashtag), ['DeepClean']);
  assert.ok(got.list.every(x => x.sent > 0 && x.id));
  L.untold.add(10);
  const off = await m.told({ me, p: { id: 500, hashtag: 'Ask' }, text: 'deep clean' });
  assert.ok(!off.users.includes('R201'), 'a user the member switched off is not told');
  assert.strictEqual(await m.told({ me, p: { id: 500 }, text: 'x', bare: true }), null, 'off the record, nothing');
  L.posts[500][3].push(103);
  assert.strictEqual(await m.told({ me, p: { id: 500 }, text: 'x' }), null, 'a post that names Off the Record is told nothing of its users');
  assert.strictEqual(await m.told({ me, p: { id: 0 }, text: 'x' }), null, 'a draft not yet written names no one');
});

test('Optimize Context: only the member\'s own post, its words alone sent, the draft by their model and limited to them', async () => {
  const L = ledger(), { m, asked } = app(L);
  await assert.rejects(m.act({ id: 1 }, { ...me, viaKey: true }, { do: 'make', post: 'MyNote', option: 110 }), Say);
  await assert.rejects(m.act({ id: 1 }, me, { do: 'make', post: 'DeepClean', option: 110 }), /only the posts you wrote/i);
  await assert.rejects(m.act({ id: 1 }, me, { do: 'make', post: 'MyNote', option: 999 }), Say);
  const r = await m.act({ id: 1 }, me, { do: 'make', post: 'MyNote', option: 110, user: 'R201' });
  assert.strictEqual(asked.length, 1);
  assert.ok(/^words = Deep clean takes four hours\nabout = R201$/m.test(asked[0].text) && /^to do = /m.test(asked[0].text), 'the ledger\'s lines are never sent');
  assert.deepStrictEqual(asked[0].limits, [';@1']); assert.deepStrictEqual(asked[0].refs, ['OptimizeContext']); assert.deepStrictEqual(asked[0].more, ['#MyNote']);
  assert.strictEqual(r.before, 'Deep clean takes four hours');
  assert.deepStrictEqual(r.kept, ['@R201', ';@Shervin']);
  assert.ok(r.after.includes('@' + WJ + 'R201') && r.after.includes('#' + WJ + 'Elsewhere'), 'a reference its words did not make is inert');
  assert.strictEqual(r.version, 9503);
});

test('a new version is saved only as the member read it, with the post\'s own lines put back, and not over a newer change', async () => {
  const L = ledger(), { m, published } = app(L);
  await assert.rejects(m.act({ id: 1 }, me, { do: 'save', post: 'MyNote', text: 'Four hours', version: 1 }), /changed since/i);
  await assert.rejects(m.act({ id: 1 }, me, { do: 'save', post: 'MyNote', text: 'Four hours\n@Grumo too', version: 9503 }), /begins with a reference/i);
  await assert.rejects(m.act({ id: 1 }, me, { do: 'save', post: 'DeepClean', text: 'x y', version: 9501 }), /only the posts you wrote/i);
  const same = await m.act({ id: 1 }, me, { do: 'save', post: 'MyNote', text: 'Deep clean takes four hours', version: 9503 });
  assert.ok(same.same && !published.length, 'nothing changed, nothing written');
  const r = await m.act({ id: 1 }, me, { do: 'save', post: 'MyNote', text: 'A deep clean takes four hours.', version: 9503 });
  assert.strictEqual(published.length, 1); assert.strictEqual(published[0].edit, 503);
  assert.strictEqual(published[0].text, 'A deep clean takes four hours.\n@R201\n;@Shervin');
  assert.strictEqual(r.chains, 2);
});

test('wired as the rules ask: no key or loop, the post\'s readers kept, brief.js leaves it out off the record, the app is a page of its own', () => {
  const own = read('apps/7723776.js'), srv = read('server.js'), br = read('brief.js');
  assert.strictEqual((own.match(/ai\.aside\(/g) || []).length, 1, 'one place asks a model');
  assert.ok(!/UPDATE |DELETE /.test(own));
  assert.ok(/if \(url === '\/api\/context'\) \{[^\n]*\n\s*if \(!me \|\| me\.viaKey \|\| me\.viaLoop\)/.test(srv), 'the route is open to a key or a loop');
  assert.ok(srv.includes("usersContext: o => contextApp.told(o)") && read('ai.js').includes('named: o => usersContext(o)'));
  assert.ok(/const got = await named\(\{ me, p, text, skip, bare, already[,}]/.test(br), 'brief.js does not pass off the record on');      // (then, for a draft, the users its words name: Send Preview)
  assert.ok(srv.includes("context: ['live', 'self',") && read('page/start.js').includes("context: 'Context'") && JSON.parse(read('page/order.json')).includes('apps/7723776.page.js'));
  assert.ok(/OPEN\('l\.post_in'\)/.test(own) && /x\.type = ANY\(\$LIMITS/.test(own), 'the open posts are those with no limit');
});

test('a fact about a user is a memory that names it: told first to an answer its readers may read, never by a muted member, never as a new kind', () => {
  const own = read('apps/7723776.js'), br = read('brief.js'), page = read('apps/7723776.page.js'), srv = read('server.js');
  // nothing new on the ledger: the kind is @AIMemory, found among the four kinds
  assert.ok(/memory = \(k\.kinds\.find\(x => x\[0\] === 'memory'\) \|\| \[\]\)\[1\]/.test(own) && !/handle: '[A-Za-z]*Fact'/.test(own), 'a fact has a kind of its own');
  // who is told: open to everyone, or the asking post is its writer's alone, or the same limits; and never a hidden member's
  assert.ok(/\(N\(r\.creator\) === N\(me\.id\) \|\| !away\.has\(N\(r\.creator\)\)\) && \(!r\.limits \|\| alone \|\| r\.limits === String\(limits \|\| ''\)\)/.test(own), 'the readers of a fact are no longer held to the readers of the answer');
  assert.ok(/limits: ask\.limits, alone: ask\.alone \}\)/.test(br) && /hidden: me => social\.hidden\(me\)/.test(srv), 'brief.js or the server no longer hands over who reads the answer and who is muted');
  // read as its asker reads it (kindPosts → ai.readAs), so one they may not open is never told
  assert.ok(/const rows = \(await kindPosts\(u, me\)\)\.filter\(r => N\(r\.kind\) === memory/.test(own));
  // told before the open posts, each with who wrote it, capped, and said as information
  const told = own.slice(own.indexOf('  async function told('), own.indexOf('  // ---------- the page ----------'));
  assert.ok(told.indexOf('factsFor(u, me') > 0 && told.indexOf('factsFor(u, me') < told.indexOf('openPosts(id'), 'facts are no longer told first');
  assert.ok(/'fact', \{ by: f\.by \}\)/.test(told) && /factLines\.length >= MOST\.told\.facts/.test(told));
  assert.strictEqual(C.MOST.told.facts, 5); assert.strictEqual(C.MOST.told.fact, 400);
  // the page: a fact is added by writing a post, which its writer reads and publishes; the press writes nothing
  assert.ok(/data-ctxfact\]'\) && ctx\.data\.fact\) return composer\(\{ text: '\\n' \+ ctx\.data\.fact\.names \+ '\\n' \+ ctx\.data\.fact\.kind, atStart: true \}\)/.test(page), 'Add a fact no longer opens the writing window');
  assert.ok(/out\.fact = member && memoryUser && !machineSelf\.has\(u\.id\)/.test(own), 'a visitor, or a part of the site, is offered a fact to add');
});

Promise.all(waits).then(() => console.log('context: ' + passed + ' tests passed'));
