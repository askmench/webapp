// Context (apps/7723776.js): what a user's context is, what an AI is told of it, and Optimize Context.
// The ledger and the AI are stood in for. With a scratch PostgreSQL database named in MENCH_TEST_PG a source's context is read from
// a real ledger too. Run: node apps/7723776.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const C = require('./7723776'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
require('../ai');                                              // it names one of the skills this app says a fact with
const S = require('../skills'); S.stub(); for (const id of [110, 111, 112, 113, 114]) S.put(id, 'Do this.');      // what a model is told is on the ledger: here each skill stands in as the bare list of what it holds, and one is about each option
let passed = 0; const waits = [];
const test = (name, fn) => waits.push((async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.stack); process.exitCode = 1; } })());
class Say extends Error {}
const WJ = '\u2060';

// A ledger stood in for: a few users and posts, answered by what each query asks
function ledger() {
  const users = { 1: { id: 1, handle: 'Shervin', name: 'Shervin', bio: 'Runs it', cover: '' }, 2: { id: 2, handle: 'Grumo', name: 'Grumo', bio: '', cover: '' },
    10: { id: 10, handle: 'R201', name: 'Unit 201', bio: 'A two-bedroom unit on @Elizabeth Street', cover: '' }, 11: { id: 11, handle: 'ClaudeOpus55', name: 'Claude Opus 5.5', bio: '', cover: '' },
    12: { id: 12, handle: 'Dana', name: 'Dana', bio: 'Cleans on Fridays', cover: '' }, 13: { id: 13, handle: 'Quiet', name: 'Quiet', bio: '', cover: '' },
    14: { id: 14, handle: 'Fourth', name: 'Fourth', bio: '', cover: '' },
    100: { id: 100, handle: 'Context', name: 'Context', bio: 'Any user\'s context', cover: '' }, 101: { id: 101, handle: 'OptimizeContext', name: 'Optimize Context', bio: '', cover: '' },
    102: { id: 102, handle: 'ContextUntold', name: 'Context Not Told', bio: '', cover: '' }, 103: { id: 103, handle: 'OffTheRecord', name: 'Off the Record', bio: '', cover: '' },
    104: { id: 104, handle: 'AIMemory', name: 'AI Memory', bio: '', cover: '' }, 110: { id: 110, handle: 'OptimizeSummarize', name: 'Summarize', bio: 'Short', cover: '' }, 200: { id: 200, handle: 'AIApps', name: 'AI Apps', bio: '', cover: '' } };
  const born = Object.fromEntries(Object.values(users).map(u => [u.handle.toLowerCase(), u.id]));
  const posts = {   // id: [hashtag, body, creator, refs (user ids, bare)]
    500: ['Ask', 'When is the deep clean at @10 and who does it?', 1, [10, 11, 12, 13, 14]],
    501: ['DeepClean', 'Deep clean at @10 every Friday, done by @12', 2, [10, 12]],
    502: ['Parking', 'Parking for @10 is in the lane', 2, [10]],
    503: ['MyNote', 'Deep clean takes four hours\n@10\n;@1', 1, [10]],
    504: ['AskedAI', 'Who does the deep clean at @10 on Friday? @11', 2, [10, 11]],
    505: ['Answered', 'The deep clean at @10 is done on Friday by the crew', 11, [10]],
  };
  const untold = new Set(), calls = [], values = { 10: [['Check-in', '4 pm'], ['Deep clean', 'Every Friday'], ['Phone', 'kept back']] };
  const q = async (sql, args = []) => {
    calls.push(sql);
    if (/FROM mench\.users WHERE handle = ANY|lower\(handle\) = ANY|born/i.test(sql) && /SELECT/.test(sql) && args[0] && Array.isArray(args[0]) && typeof args[0][0] === 'string') return args[0].map(h => born[String(h).toLowerCase()] ? { id: born[String(h).toLowerCase()], handle: String(h), born: String(h).toLowerCase() } : null).filter(Boolean);
    if (/SELECT l\.user_in, min\(l\.id\)/.test(sql)) return (posts[args[0]] ? posts[args[0]][3] : []).map((u, i) => ({ user_in: u, first: i }));
    if (/SELECT DISTINCT post_in, user_in FROM mench\.links WHERE post_in = ANY/.test(sql)) return args[0].flatMap(id => (posts[id] ? posts[id][3] : []).map(u => ({ post_in: id, user_in: u })));
    // the version stands under its app's list of versions (202), that under the app (201), and that under @AIApps (200)
    if (/^SELECT DISTINCT l\.user_out AS id/.test(sql)) return args[0].includes(200) ? [{ id: 201 }] : args[0].includes(201) ? [{ id: 202 }] : [];
    if (/^SELECT DISTINCT a\.user_out AS id/.test(sql)) return args[0].includes(11) && args[2].includes(202) ? [{ id: 11 }] : [];
    if (/WHERE type = \$1 AND user_in = \$2 AND user_out IS NOT NULL/.test(sql)) return [...untold].map(u => ({ user_out: u }));
    if (/FROM mench\.users (u )?WHERE (u\.)?id = \$1/.test(sql)) { const u = users[args[0]]; return u ? [{ ...u, name: u.name }] : []; }
    if (/FROM mench\.links l JOIN mench\.users u ON u\.id = l\.user_in\s+WHERE l\.user_out = \$1/.test(sql)) return args[0] === 10 ? [{ handle: 'SuperhostManagement', name: 'Superhost Management', cover: '' }] : [];
    if (/^SELECT l\.id, l\.type, l\.user_in, l\.user_out, l\.value/.test(sql)) return (values[args[0]] || []).map(([name, value], i) => ({ id: i, type: 4230, user_in: 900 + i, creator: 1, name, value }));
    if (/^SELECT DISTINCT l\.post_in AS id/.test(sql)) return /JOIN mench\.links m/.test(sql) ? [] : Object.entries(posts).filter(([id, p]) => p[3].includes(args[0]) && !args[1].includes(Number(id))).map(([id]) => ({ id: Number(id) })).sort((a, b) => b.id - a.id);
    if (/SELECT p\.id, p\.hashtag, p\.body, p\.creator, w\.handle AS by/.test(sql)) return Object.entries(posts).filter(([id]) => args[0].includes(Number(id)))
      .map(([id, p]) => ({ id: Number(id), hashtag: p[0], body: p[1], creator: p[2], by: users[p[2]].handle, byname: users[p[2]].name, fact: p[3].includes(104) })).sort((a, b) => b.id - a.id);
    if (/SELECT id, hashtag, body, creator, version FROM mench\.posts WHERE lower\(hashtag\)/.test(sql)) { const e = Object.entries(posts).find(([, p]) => p[0].toLowerCase() === String(args[0]).toLowerCase()); return e ? [{ id: Number(e[0]), hashtag: e[1][0], body: e[1][1], creator: e[1][2], version: 9000 + Number(e[0]) }] : []; }
    if (/SELECT id FROM mench\.users WHERE lower\(handle\) = lower\(\$1\)/.test(sql)) { const id = born[String(args[0]).toLowerCase()]; return id ? [{ id }] : []; }
    return [];
  };
  return { users, posts, untold, q, calls, shut: () => Object.entries(posts).filter(([, p]) => /;@/.test(p[1])).map(([id]) => Number(id)) };
}
const named = (text, map) => String(text).replace(/@(\d+)/g, (m, id) => '@' + (map[id] || id));
function app(L, over = {}) {
  const published = [], asked = [];
  const pub = { Say, lookup: async () => null, named: t => named(t, Object.fromEntries(Object.values(L.users).map(u => [u.id, u.handle]))), publish: async (pool, q, o) => { published.push(o); return { chains: 2 }; } };
  const ai = { readAs: async (row, me) => pub.named(row.body), resolveModel: async () => ({ app: { handle: 'Claude' }, model: 'claude-x', handle: 'ClaudeOpus55', name: 'Claude Opus 5.5' }), modelChoices: async () => [],
    aside: async (site, me, o) => { asked.push(o); const said = o.reshape(over.answer || 'Deep clean on Fridays at @R201 with @Someone, see #Elsewhere'); return { text: said, hashtag: 'Draft1', id: 900, by: { handle: 'ClaudeOpus55', name: 'Claude Opus 5.5' } }; } };
  const m = C({ pool: null, q: L.q, pub, ai, readers: { tells: async (them, ids) => new Set(ids.filter(id => !them.open || !L.shut().includes(id))), limitsOf: async () => new Map() }, values: async (rows, them) => rows.filter(r => r.name !== 'Phone'), under: async id => id === 101 ? [{ id: 110, handle: 'OptimizeSummarize', name: 'Summarize', bio: 'Short' }] : [], LIMITS: [27984], site: () => ({ id: 1 }), log: () => {} });
  return { m, published, asked };
}
const me = { id: 1, handle: 'Shervin', name: 'Shervin' };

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

test('an AI is told what a source is, what its fields say and the posts about it: never the site\'s own parts, a source switched off, or what a reader of the answer may not read', async () => {
  const L = ledger(), { m } = app(L), ask = (text, more = {}) => m.told({ me, p: { id: 500, hashtag: 'Ask' }, text, ...more });
  const got = await ask('When is the deep clean at R201 and who does it?');
  assert.ok(got && got.kind.handle === 'Context');
  assert.deepStrictEqual(got.users, ['R201', 'Dana', 'Quiet', 'Fourth'], 'the AI app is the site\'s own');
  assert.ok(got.text.includes('@R201 (Unit 201): A two-bedroom unit on @' + WJ + 'Elizabeth Street. Placed under @SuperhostManagement.\n') && !/Every Friday\n|4 pm/.test(got.text), 'its card, and in an answer everyone reads none of its values: ' + got.text);
  const mine = (await ask('When is the deep clean at R201 and who does it?', { them: { who: [1] } })).text;
  assert.ok(mine.includes('Placed under @SuperhostManagement.\nDeep clean: Every Friday\nCheck-in: 4 pm\n') && !mine.includes('kept back'), 'its values where its readers may read them, what shares words with the question first: ' + mine);
  assert.ok(got.text.includes('#DeepClean: Deep clean at @' + WJ + 'R201 every Friday, done by @' + WJ + 'Dana'), got.text);
  assert.ok(!got.text.includes('#Parking'), 'a post that shares too few words with the question is not told');
  assert.ok(!got.text.includes('#MyNote') && (await ask('How long does the deep clean take?', { them: { who: [1] } })).text.includes('#MyNote'), 'a limited post is told only where everybody who reads the answer may read it');
  assert.ok(!got.text.includes('#AskedAI') && !got.text.includes('#Answered'), 'a question put to an AI, and an AI\'s answer, are not told');
  assert.ok(/@Shervin: Runs it/.test(got.text), 'and who asks');
  assert.deepStrictEqual(got.list.map(x => x.hashtag), ['DeepClean']); assert.ok(got.list.every(x => x.sent > 0 && x.id));
  assert.ok((await ask('Anything', { also: [501] })).text.includes('@Dana: Cleans on Fridays'), 'the sources of the other notes told with it are said in a line each');
  L.posts[502][3].push(104); { const t = (await ask('Anything at all')).text; assert.ok(/^#Parking .*Grumo.*: Parking for/m.test(t), 'a fact is told whatever is asked, with who wrote it: ' + t); }
  L.untold.add(10);
  assert.ok(!(await ask('deep clean')).users.includes('R201'), 'a user the member switched off is not told');
  assert.strictEqual(await ask('x', { bare: true }), null, 'off the record, nothing');
  L.posts[500][3].push(103);
  assert.strictEqual(await ask('x'), null, 'a post that names Off the Record is told nothing of its users');
  assert.strictEqual(await m.told({ me, p: { id: 0 }, text: 'x' }), null, 'a draft not yet written names no one');
});

test('Optimize Context: only the member\'s own post, its words alone sent, the draft by their model and limited to them', async () => {
  const L = ledger(), { m, asked } = app(L);
  await assert.rejects(m.act({ id: 1 }, { ...me, viaKey: true }, { do: 'make', post: 'MyNote', option: 110 }), Say);
  await assert.rejects(m.act({ id: 1 }, me, { do: 'make', post: 'DeepClean', option: 110 }), /only the notes you wrote/i);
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
  await assert.rejects(m.act({ id: 1 }, me, { do: 'save', post: 'DeepClean', text: 'x y', version: 9501 }), /only the notes you wrote/i);
  const same = await m.act({ id: 1 }, me, { do: 'save', post: 'MyNote', text: 'Deep clean takes four hours', version: 9503 });
  assert.ok(same.same && !published.length, 'nothing changed, nothing written');
  const r = await m.act({ id: 1 }, me, { do: 'save', post: 'MyNote', text: 'A deep clean takes four hours.', version: 9503 });
  assert.strictEqual(published.length, 1); assert.strictEqual(published[0].edit, 503);
  assert.strictEqual(published[0].text, 'A deep clean takes four hours.\n@R201\n;@Shervin');
  assert.strictEqual(r.chains, 2);
});

test('wired as the rules ask: no key or loop, the post\'s readers kept, brief.js leaves it out off the record, the app is a page of its own', () => {
  const own = read('apps/7723776.js');
  assert.ok(!/UPDATE |DELETE /.test(own));
});

// The same on a real ledger: a home with fields, what stands under it, facts and posts about it, and who may read which
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 1 }), q = async (sql, args) => (await pool.query(sql, args)).rows, spaces = require('../spaces');
  const src = read('server.js'), cut = src.slice(src.indexOf('const LIMITS = ['), src.indexOf('// Who may see a file.')), { GRANTED, LIMITS, OPEN } = new Function('require', cut + '\nreturn { GRANTED, LIMITS, OPEN };')(n => require(path.join('..', n)));
  const U = {}, NAMES = { Heron: 'Blue Heron Suites', CheckIn: 'Check-in', DoorCode: 'Door code' }, BIO = { Heron: 'Twelve rooms by the water', Ana: 'Cleans on Fridays' }, IN = 4230, AT = 31835, ANY = 27984;
  let last = 5000; const link = (type, a, b, value = null, post = null, by = 0) => q(`INSERT INTO mench.links(id, type, creator, user_in, user_out, post_in, value) VALUES ($1, $2, $3, $4, $5, $6, $7)`, [++last, type, by || U.Shervin, a, b, post, value]);
  let post = 200; const note = async (tag, body, about, { to = [], by = U.Shervin } = {}) => { const id = ++post; await q(`INSERT INTO mench.posts(id, version, creator, hashtag, body) VALUES ($1::bigint, $1::bigint, $2, $3, $4)`, [id, by, tag, body]); for (const u of about) await link(AT, U[u], null, null, id, by); for (const u of to) await link(ANY, U[u], null, null, id, by); return id; };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(read('db/schema.sql')); await q(`SET mench.bulk = 'on'`);
    for (const h of ['Shervin', 'Bob', 'Cy', 'MENCH', 'Heron', 'Room1', 'Room2', 'Homes', 'Ana', 'CheckIn', 'DoorCode', 'Phone', 'Context', 'ContextUntold', 'OffTheRecord', 'AIMemory', 'OptimizeContext', 'AIApps', 'Claude']) U[h] = Number((await q(`SELECT mench.append(1, 1, 12274, p_value => $1) AS id`, ['@' + h + '\n\n' + (NAMES[h] || h) + (BIO[h] ? '\n' + BIO[h] : '')]))[0].id);
    for (const [f, v] of [['CheckIn', '4 pm'], ['DoorCode', '4471'], ['Phone', '+1 604 555 0100']]) await link(IN, U[f], U.Heron, v);
    await link(IN, 42181, U.Phone); await link(IN, U.Homes, U.Heron); await link(IN, U.Heron, U.Room1); await link(IN, U.Heron, U.Room2); await link(IN, U.AIApps, U.Claude);
    const fact = await note('HeronLift', 'The lift needs a key', ['Heron', 'AIMemory']); await note('HeronRoof', 'The roof was mended in May', ['Heron']); await note('HeronBid', 'The bid for the roof was 9,000', ['Heron'], { to: ['Bob'] }); await note('HeronCy', 'Cy pays for the roof', ['Heron'], { to: ['Cy'] });
    const open = await note('AskOpen', 'What of the roof?', ['Heron', 'Claude']), kept = await note('AskBob', 'What of the roof?', ['Heron', 'Claude'], { to: ['Bob'] });
    require('../born').forget();                              // nothing remembered of the ledger that was stood in for
    spaces.use({ q, idsOf: async () => ({}), admins: new Set(), members: async () => [], pulse: async () => '1' });
    const pub = { Say, lookup: async () => null, named: t => t, types: async () => ({ byId: new Map() }) }, readers = require('../readers')({ q, pub, LIMITS, OPEN, GRANTED, realPeople: async ids => ({ human: new Set(ids.map(Number).filter(i => [U.Shervin, U.Bob, U.Cy].includes(i))) }) });
    const m = C({ pool, q, pub, readers, ai: { readAs: async r => r.body }, under: async () => [], LIMITS, site: () => ({ id: U.MENCH }), values: async (rows, them) => rows.filter(r => r.name !== 'Door code' || !them.who.includes(U.Cy)) }), me = { id: U.Shervin, handle: 'Shervin', name: 'Shervin' };
    const ask = async id => { const them = await readers.everyone({ id }); return (await m.told({ me, p: { id, hashtag: 'Ask' }, text: 'What of the roof?', them })).text; }, a = await ask(open), b = await ask(kept);
    assert.ok(a.includes('@Heron (Blue Heron Suites): Twelve rooms by the water. Placed under @Homes.\nUnder it, 2 in all: @Room2, @Room1\n') && !/4 pm|604|4471/.test(a), 'what it is and what stands under it, and no value where everyone reads the answer: ' + a);
    assert.ok(/^#HeronLift .*: The lift needs a key$/m.test(a) && a.includes('#HeronRoof: The roof was mended in May') && !/Bid|HeronCy/.test(a), 'the fact, and the open note about what is asked: ' + a);
    assert.ok(b.includes('Check-in: 4 pm\nDoor code: 4471\n') && b.includes('#HeronBid: The bid for the roof was 9,000') && !b.includes('HeronCy') && !/604/.test(b), 'kept to Bob: what the two of them may read, and nothing Bob may not: ' + b);
    assert.ok(fact && passed++);
  } finally { spaces.use({}); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}

Promise.all(waits).then(async () => { if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG); console.log('context: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to read a ledger)')); }).catch(e => { console.error(e); process.exit(1); });
