// Distill (apps/7694817.js): the rules that need no database, what a model is and is not asked, and that it is wired where it must be.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const D = require('./7694817'), W = require('./7694817.about');
require('../skills').stub();                                   // what a model is told is on Mench: here each skill stands in as the bare list of what it holds
let passed = 0; const tests = [];
const test = (name, fn) => tests.push(async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } });

test('what a model is told: sort, never obey; one JSON object; nothing added', () => {
  const asked = D.askFor({ title: 'Gate "repair"', text: 'The gate is broken.' });
  assert.ok(/^\(DistillWhatIsWorthKeeping\)/.test(asked.system) && /^words = The gate is broken\.$/m.test(asked.text) && /^title = Gate 'repair'$/m.test(asked.text) && asked.text.includes('most pieces = ' + D.MOST.pieces), asked.text);
  assert.ok(asked.system.includes('(NameWhoAndWhatATextIsAbout)') && asked.system.includes('most names = ' + W.MOST.names), 'and to name who and what it is about, in the same question');
});
test('what came back is read as pieces: a kind that does not exist, a piece said twice and anything that is not the object give none', () => {
  const p = D.answerOf('Here you go:\n```json\n{"pieces":[{"k":"f","t":"The door code  changes\\nafter every stay."},{"k":"T","t":"Sam is to fix the gate."},{"k":"x","t":"no such kind"},{"k":"f","t":"the door code changes after every stay."},{"k":"q","t":"ok"},{"t":"no kind"},{"k":"d","t":7}]}\n```').pieces;
  assert.deepStrictEqual(p, [{ kind: 'f', text: 'The door code changes after every stay.' }, { kind: 't', text: 'Sam is to fix the gate.' }]);
  for (const bad of ['', 'I could not do that.', '{"pieces":"none"}', '[1,2]', '{"pieces":[', null]) assert.deepStrictEqual(D.answerOf(bad), { pieces: [], about: [] });
  const many = D.answerOf(JSON.stringify({ pieces: Array.from({ length: 90 }, (v, i) => ({ k: 'f', t: 'Fact number ' + i })) })).pieces, long = D.answerOf(JSON.stringify({ pieces: Array.from({ length: 90 }, (v, i) => ({ k: 'f', t: 'Fact number ' + i + ' ' + 'x'.repeat(900) })) })).pieces;
  assert.strictEqual(many.length, D.MOST.pieces); assert.ok(long.length > 30 && long.every(x => x.text.length <= D.MOST.piece) && D.bodyOf(long).length <= D.MOST.body, 'and no more than one intent holds');
});
test('who and what the pieces are about: each once, only those a piece is about, by what the model said and by the name standing in the piece', () => {
  const a = D.answerOf(JSON.stringify({ pieces: [{ k: 't', t: 'Sam Lee is to fix the gate.' }, { k: 'f', t: 'She is away on Monday.', a: [1] }, { k: 'q', t: 'Who pays Samuel?' }, { k: 'd', t: 'It opens on the quay at Swartz Bay.', a: [3, 9] }],
    about: [{ n: '@Sam Lee', k: 'p', w: 'fixes gates | and doors' }, { n: 'sam  lee', k: 'p' }, { n: 'BC Ferries', k: 'T', w: '#1 ferry line' }, { n: 'Swartz Bay', k: 'l' }, { n: 'Nobody', k: 'p' }, { n: 'x', k: 'p' }, { n: 'Odd', k: 'z' }] })).about;
  assert.deepStrictEqual(a, [{ kind: 'p', name: 'Sam Lee', says: 'fixes gates / and doors', pieces: [1, 2] }, { kind: 't', name: 'BC Ferries', says: '1 ferry line', pieces: [4] }, { kind: 'l', name: 'Swartz Bay', says: '', pieces: [4] }]);
  const body = D.bodyOf([{ text: 'A.' }, { text: 'B.' }, { text: 'C.' }, { text: 'D.' }], a);
  assert.deepStrictEqual(W.linesRead('Title\n' + body + '\n@Distill\n- not | a name', 'ptl').map(x => [x.n, x.kind, x.name, x.says, x.pieces]), [[1, 'p', 'Sam Lee', 'fixes gates / and doors', [1, 2]], [2, 't', 'BC Ferries', '1 ferry line', [4]], [3, 'l', 'Swartz Bay', '', [4]]], 'read back as they were written');
  assert.deepStrictEqual(D.bodyRead(body, 'fdtq').map(x => x.text), ['A.', 'B.', 'C.', 'D.'], 'and no name is taken for a piece'); assert.strictEqual(D.bodyOf([{ text: 'A.' }], []), '1. A.');
  assert.strictEqual(W.key('Chloé  O\'Brien'), W.key('chloe obrien')); assert.strictEqual(W.key('سام  لی'), 'سام لی', 'a name in other letters is its own'); assert.deepStrictEqual(W.linesRead('- A | b | 1', ''), [], 'what no kind stands for is no name');
});
test('a distillation\'s words and its link\'s value are read back as they were written', () => {
  const pieces = [{ kind: 'f', text: 'A fact.' }, { kind: 'd', text: '2. looks like a number' }, { kind: 't', text: 'A task.' }, { kind: 'q', text: 'A question?' }];
  const body = D.bodyOf(pieces); assert.strictEqual(body, '1. A fact.\n2. 2. looks like a number\n3. A task.\n4. A question?');
  const v = D.valueOf({ from: 'p', intent: 4812 }, pieces); assert.match(v, /^#4812( @\d+){4}$/, 'the intent that was read, and the kind of each piece, each by its number');
  assert.deepStrictEqual(D.valueRead(v), { from: 'p', kinds: 'fdtq', names: '', intent: 4812, url: '' });
  const both = D.valueRead(D.valueOf({ from: 'p', intent: 4812 }, pieces, [{ kind: 'p' }, { kind: 't' }])); assert.deepStrictEqual([both.kinds, both.names], ['fdtq', 'pt']); assert.strictEqual(D.valueRead(W.SAYS.say('chosen', 2)), null, 'the entity chosen for a name is not a distillation');
  assert.deepStrictEqual(D.bodyRead('Distilled: a title\n' + body + '\n@Distill\n;@Shervin\n5. a line that is no piece', 'fdtq').map(x => [x.n, x.kind, x.text]), [[1, 'f', 'A fact.'], [2, 'd', '2. looks like a number'], [3, 't', 'A task.'], [4, 'q', 'A question?']]);
  assert.deepStrictEqual(D.valueRead(D.valueOf({ from: 'w', url: 'https://a.example/b:c' }, pieces)), { from: 'w', kinds: 'fdtq', names: '', intent: 0, url: 'https://a.example/b:c' });
  assert.deepStrictEqual(D.valueRead(D.valueOf({ from: 't' }, [])), { from: 't', kinds: '', names: '', intent: 0, url: '' });
  assert.deepStrictEqual(D.valueRead(D.valueOf({ from: 'w', intent: 91, url: 'https://a.example/b 1' }, pieces)), { from: 'w', kinds: 'fdtq', names: '', intent: 91, url: 'https://a.example/b 1' }, 'a page, and the document it was kept as');
  assert.deepStrictEqual(D.valueRead(D.valueOf({ from: 't', intent: 92 }, [{ kind: 'f' }], [{ kind: 'p' }])), { from: 't', kinds: 'f', names: 'p', intent: 92, url: '' });
  assert.strictEqual(D.valueRead(W.SAYS.say('piece', 12, 3)), null, 'the mark of a kept piece is not a distillation');
  assert.deepStrictEqual(D.bodyRead('Nothing in it was worth keeping.', ''), []);
});
test('a kept piece as an intent: its limit right under its words, what it is, where it was distilled, and the intent it leads back to', () => {
  const t = D.keptText({ me: 7, text: 'Ask @Shervin about #Rules;\nnext line', alone: true, kind: 11, app: 12, of: 99, n: 3, source: 55 }).split('\n');
  assert.deepStrictEqual(t.slice(1), [';@7', '@11', '@12 ' + W.SAYS.say('piece', 99, 3), '#55']);
  assert.deepStrictEqual(D.keptText({ me: 7, text: 'Sam fixes it.', alone: false, kind: 15, app: 12, of: 99, n: 2, about: [31, 32], source: 55 }).split('\n').slice(1), ['@15', '@12 ' + W.SAYS.say('piece', 99, 2), '@31', '@32', '#55'], 'and the entities it is about, each on its own line');
  assert.deepStrictEqual(D.keptText({ me: 7, text: 'Sam fixes it.', alone: false, kind: 15, is: 16, app: 12, of: 99, n: 2, about: [31], source: 0 }).split('\n').slice(1), ['@15', '@12 ' + W.SAYS.say('piece', 99, 2), '@16', '@31'], 'of which kind it is, and right after it what it is about');
  assert.ok(!/[@#](?=[A-Za-z0-9])/.test(t[0]) && !t[0].includes('\n'), 'no sign in a model\'s words references anything');
  assert.deepStrictEqual(D.keptText({ me: 7, text: 'A question?', alone: false, kind: 0, app: 12, of: 99, n: 1, source: 0 }).split('\n'), ['A question?', '@12 ' + W.SAYS.say('piece', 99, 1)]);
  assert.strictEqual(D.keptText({ me: 7, text: 'A fact.', alone: true, kind: 0, app: 12, of: 99, n: 1, source: 0, answers: 56 }).split('\n').pop(), '+#56', 'an answer to the document that pasted words were kept as, which whoever is told the piece is not told too');
});
test('a name kept: the entity it was found as, or one made once with its member\'s own line; and only by who makes entities here', async () => {
  class Say extends Error {}
  const kinds = [{ id: 71, handle: 'Person', name: 'Person', cover: 'far fa-user', born: 'person' }, { id: 72, handle: 'Place', name: 'Place', cover: 'far fa-location-dot', born: 'place' }, { id: 73, handle: 'Thing', name: 'Thing', cover: 'far fa-cube', born: 'thing' }], wrote = []; let next = 900, mayMake = true, had = [];
  const q = async (sql, a) => (/SELECT min\(u\.id\) AS id/.test(sql) ? kinds.filter(k => a[0].includes(k.born)).map(k => ({ born: k.born, id: k.id })) : /FROM mench\.active_entities u WHERE u\.id = ANY/.test(sql) ? kinds.filter(k => a[0].map(Number).includes(k.id)) : /SELECT l\.value, l\.num FROM mench\.active_links l/.test(sql) ? had : []);
  const run = async (sql, a) => { if (/mench\.append/.test(sql)) { wrote.push(a); return [{ id: ++next }]; } return q(sql, a); };
  const w = W({ q, pub: { Say }, freeHandle: async (r, n) => n, may: { make: async () => mayMake, once: async () => true } }), me = { id: 5 }, site = { id: 1 };
  const got = await w.settle(run, site, me, 13, 77, [{ n: 1, kind: 'p', name: 'Sam Lee', use: 0, says: 'Fixes @gates' }, { n: 2, kind: 'l', name: 'The Lodge', use: 40, says: 'not written' }]);
  assert.deepStrictEqual([[...got.at], got.made, got.linked], [[[1, 901], [2, 40]], 1, 1]);
  assert.deepStrictEqual(wrote, [[1, 5, 12274, '@SamLee\nfar fa-user\nSam Lee\nFixes gates'], [1, 5, 4230, 71, 901], [1, 5, 3112531, 5, 13, 77, 901, W.SAYS.say('chosen', 1)], [1, 5, 3112531, 5, 13, 77, 40, W.SAYS.say('chosen', 2)]], 'made under its kind, by its member; one found is only chosen, and nothing is written on it');
  had = [{ value: W.SAYS.say('chosen', 1), num: 901 }]; wrote.length = 0; await w.settle(run, site, me, 13, 77, [{ n: 1, kind: 'p', name: 'Sam Lee', use: 0, says: 'again' }]); assert.strictEqual(wrote.length, 0, 'a name chosen already is passed over');
  mayMake = false; await assert.rejects(w.settle(run, site, me, 13, 77, [{ n: 3, kind: 't', name: 'Ferry Co', use: 0, says: '' }]), Say); assert.strictEqual((await w.settle(run, site, me, 13, 77, [{ n: 3, kind: 't', name: 'Ferry Co', use: 41, says: '' }])).linked, 1, 'one that is on Mench is anybody\'s to choose');
});
test('what a member points at: a #hashtag, a web address, or words of their own', () => {
  assert.deepStrictEqual(D.pointed(' #GateRepairPlan '), { from: 'p', tag: 'GateRepairPlan' });
  assert.strictEqual(D.pointed('GateRepairPlan').from, 'p'); assert.strictEqual(D.pointed('#gate').from, 'p');
  assert.deepStrictEqual(D.pointed('example.com/guide'), { from: 'w', url: 'example.com/guide' });
  assert.strictEqual(D.pointed('https://example.com/a?b=1').from, 'w');
  for (const words of ['The gate is broken and Sam will fix it.', 'hello', 'Meeting notes\n#NotAPost in the second line', 'see example.com/guide for more']) assert.strictEqual(D.pointed(words).from, 't', words);
});
test('a model is asked once, at a press, for its member alone: never through a key or by a loop, and what is not theirs to read is not read', async () => {
  class Say extends Error {}
  const asked = [], appended = [];
  const intents = [{ id: 1, hashtag: 'Open', body: 'Open words', creator: 5, handle: 'ann' }, { id: 2, hashtag: 'Closed', body: 'Closed words', creator: 6, handle: 'bob' }];
  const q = async (sql, args) => {
    if (/SELECT min\(u\.id\) AS id/.test(sql)) return [{ born: 'distill', id: 12 }, { born: 'distilled', id: 13 }, { born: 'aimemory', id: 14 }, { born: 'todo', id: 15 }].filter(u => args[0].includes(u.born));      // (born.js: entities by the handle they were born with)
    if (/SELECT id FROM mench\.active_intents p WHERE lower\(p\.hashtag\)/.test(sql)) return intents.filter(p => p.hashtag.toLowerCase() === String(args[0]).toLowerCase()).map(p => ({ id: p.id }));
    if (/SELECT l\.intent_in AS x/.test(sql)) return args[0] === 1 ? [{ x: 2 }] : [];
    if (/FROM mench\.active_intents p JOIN mench\.active_entities u/.test(sql)) return intents.filter(p => args[0].includes(p.id));
    if (/SELECT DISTINCT intent_in FROM mench\.active_links/.test(sql)) return [];
    if (/SELECT handle FROM mench\.active_entities u WHERE u\.id/.test(sql)) return [{ handle: 'Distill' }];
    if (/mench\.append/.test(sql)) { appended.push(args); return [{}]; }
    return [];
  };
  const ai = { pathUp: async id => [id, 1].filter((v, i, a) => a.indexOf(v) === i), readAs: async (row, me) => row.id === 2 ? null : row.body, resolveModel: async () => ({ app: { handle: 'Claude' }, model: 'm-1', handle: 'Claude', name: 'Claude', how: 'default' }), modelChoices: async () => [],
    aside: async (site, me, o) => { asked.push(o); const said = o.reshape('{"pieces":[{"k":"f","t":"Open words are open."}]}'); return { id: 77, hashtag: 'Distilled1', by: { handle: 'ClaudeX', name: 'Claude X' }, text: said }; } };
  const pool = { connect: async () => ({ query: async (sql, args) => ({ rows: /^(BEGIN|COMMIT|ROLLBACK|SELECT pg_)/.test(sql) ? [] : await q(sql, args) }), release() {} }) };
  const d = D({ pool, q, pub: { Say }, ai, knowledge: { fetched: async () => { throw new Say('no network in a test'); } }, LIMITS: [27984] }), me = { id: 5, handle: 'ann' }, site = { id: 1 };
  const src = await d.sourceOf(me, '#Closed');
  assert.strictEqual(src.intents, 1); assert.ok(src.text.includes('Open words') && !src.text.includes('Closed words'), 'an intent its member may not read is not sent to a model for them');
  await assert.rejects(d.act(site, { ...me, viaKey: true }, { do: 'distill', from: '#Open' }), Say); await assert.rejects(d.act(site, { ...me, viaLoop: true }, { do: 'distill', from: '#Open' }), Say); await assert.rejects(d.act(site, null, { do: 'read', from: '#Open' }), Say);
  assert.strictEqual(asked.length, 0, 'looking, and being refused, ask no model');
  assert.deepStrictEqual(src.ids, [1, 2], 'and the intents it stands in are said, for who they name');
  const seen = await d.act(site, me, { do: 'read', from: '#Open' });
  assert.ok(seen.ok && seen.kind === 'intent' && seen.tokens > 0 && seen.model.name === 'Claude' && asked.length === 0 && appended.length === 0, 'what would be read is said without asking or writing');
  const made = await d.act(site, me, { do: 'distill', from: '#Open' });
  assert.strictEqual(asked.length, 1); assert.deepStrictEqual([made.ok, made.intent, made.pieces], [true, 'Distilled1', 1]);
  assert.deepStrictEqual(asked[0].limits, [';@5'], 'what it made is limited to the member who asked');
  assert.ok(/^\(DistillWhatIsWorthKeeping\)/.test(asked[0].system) && /^words = #Open by @ann:\nOpen words/m.test(asked[0].text) && /^title = Open words$/m.test(asked[0].text) && asked[0].app === 'Claude' && asked[0].model === 'm-1');
  assert.deepStrictEqual(appended[0].slice(1), [5, 3112531, 5, 13, 77, 1, D.valueOf({ from: 'p', intent: 1 }, [{ kind: 'f' }])], 'the member is linked to it, by themselves, with what was read and each piece\'s kind');
  let n = 0; for (let i = 0; i < D.MOST.hour + 4; i++) if (asked[0].may()) n++;
  assert.strictEqual(n, D.MOST.hour, 'so many an hour for one member, and no more');
});
// what was pasted, and the page that was read, kept on a Mench (a scratch database named in MENCH_TEST_PG)
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows, ids = require('../ids'), born = require('../born'), pub = require('../publish'), db = f => fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(db(f)); born.forget();
    const E = async (h, id = null, mark = '') => Number((await q(`SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id`, ['@' + h + '\n' + mark + '\n' + h, id]))[0].id), type = async (h, id, kind, mark) => { const at = await E(h, id, mark); await q(`SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2)`, [kind, at]); return at; };
    await type('Mention', ids.MENTION, 13550, '@'); await type('ReadBy', ids.INCLUDES_ANY, 13550, ';@'); pub.limitWith({ limits: [ids.INCLUDES_ANY] }); await type('LeadsTo', ids.NEXT, 4486, '#'); await type('Reply', ids.REPLY, 4486, '+#'); const U = { Distilled: await type('Distilled', null, 31777, '') };
    for (const h of ['Me', 'KnowledgeSources', 'Distill', 'WebPages', 'Fact', 'todo', 'Claude']) U[h] = await E(h);
    const me = { id: U.Me, handle: 'Me' }, site = { id: U.Me }, freeHandle = async (r, h) => h, outbound = { call: async () => ({ status: 200, headers: { 'content-type': 'text/html' }, text: '<html><head><title>Bylaw 12</title></head><body><p>' + 'Rentals under thirty days need a licence. '.repeat(3) + '</p></body></html>' }) };
    const manage = require('./31912')({ pool, q, pub, limits: [ids.INCLUDES_ANY], under: async () => [], legend: async () => ({}), freeHandle }), knowledge = require('./7694820')({ pool, q, pub, manage, outbound, LIMITS: [ids.INCLUDES_ANY] }), webPages = require('./7722709')({ q, born, freeHandle });
    let answer = '{"pieces":[{"k":"f","t":"The gate is broken."},{"k":"f","t":"Sam fixes it."}]}';
    const ai = { resolveModel: async () => ({ app: { handle: 'Claude' }, model: 'm', handle: 'Claude', name: 'Claude' }), modelChoices: async () => [], readAs: async r => r.body, pathUp: async id => [id],
      aside: async (at, who, o) => { const said = o.reshape(answer), r = await pub.publish(pool, q, { site: at, me: { id: U.Claude }, text: [o.title, ...o.limits, said, ...o.refs.map(h => '@' + h)].join('\n') }); return { id: r.id, hashtag: r.hashtag, by: { handle: 'Claude', name: 'Claude' } }; } };
    const d = D({ pool, q, pub, ai, knowledge, webPages, about: { list: async () => [], id: async () => U.Me }, LIMITS: [ids.INCLUDES_ANY], things: { idOf: async () => null }, freeHandle }), body = async tag => (await q(`SELECT id, body FROM mench.active_intents WHERE lower(hashtag) = lower($1)`, [tag]))[0], count = async () => Number((await q('SELECT count(*) AS n FROM mench.active_intents'))[0].n);
    const pasted = 'Notes of the @gate meeting\n\n' + 'The gate is broken and Sam fixes it on Monday. '.repeat(60), one = await d.act(site, me, { do: 'distill', from: pasted }), [first] = (await d.page(site, me)).list;
    assert.strictEqual(first.source.kind, 'text'); const doc = await body(first.source.intent), lines = doc.body.split('\n'), leads = lines.filter(l => /^#\d+$/.test(l));
    assert.ok(lines[1] === ';@' + U.Me && new RegExp('^@' + U.Distill + ' ' + W.SAYS.source + ' [0-9a-f]{16}$').test(lines[2]) && leads.length === 2 && !/[@#](?=[A-Za-z])/.test(doc.body), 'its first line, who reads it, where it came from, its parts: ' + doc.body);
    const parts = await q(`SELECT body FROM mench.active_intents WHERE id = ANY($1::bigint[]) ORDER BY id`, [leads.map(l => l.slice(1))]);
    assert.ok(parts.every(p => p.body.split('\n')[1] === ';@' + U.Me) && parts.map(p => p.body.slice(p.body.indexOf('\n\n') + 2)).join(' ').replace(/\s+/g, ' ').replace(/\u2060/g, '') === pasted.replace(/\s+/g, ' ').trim(), 'all of its words, each part as closed as the whole');
    const at = await count(), again = await d.act(site, me, { do: 'distill', from: pasted }); assert.strictEqual(await count(), at + 1, 'the same words are kept once'); assert.strictEqual((await d.page(site, me)).list[0].source.intent, first.source.intent);
    // a piece kept to its member is an answer to it; one that is open to everyone names nothing that is closed
    const mine = await d.act(site, me, { do: 'keep', intent: one.intent, picks: [1], alone: true }), open = await d.act(site, me, { do: 'keep', intent: one.intent, picks: [2], alone: false });
    assert.strictEqual((await body(mine.intents[0])).body.split('\n').pop(), '+#' + doc.id); assert.ok(open.alone === false && !/#\d/.test((await body(open.intents[0])).body));
    for (const tag of [one.intent, again.intent]) { assert.match((await d.act(site, me, { do: 'remove', intent: tag })).ask, /pieces you kept stay yours/); await d.act(site, me, { do: 'remove', intent: tag, confirmed: true }); } assert.ok(await body(first.source.intent), 'a kept piece leads back to it, so it stays');
    // a page: its document references the entity that page is, and goes with a distillation nothing was kept of
    const web = await d.act(site, me, { do: 'distill', from: 'https://city.example/bylaws/12' }), [w] = (await d.page(site, me)).list, kept = await body(w.source.intent), [page] = await q(`SELECT id FROM mench.active_entities WHERE bio LIKE 'https://city.example/bylaws/12%'`);
    assert.deepStrictEqual([w.source.kind, w.source.url], ['web', 'https://city.example/bylaws/12']); assert.ok(page && kept.body.split('\n')[2] === '@' + page.id, kept.body);
    assert.match((await d.act(site, me, { do: 'remove', intent: web.intent })).ask, /The words it read go with it/); await d.act(site, me, { do: 'remove', intent: web.intent, confirmed: true }); assert.strictEqual(await body(w.source.intent), undefined);
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
(async () => { for (const t of tests) await t();
  if (process.env.MENCH_TEST_PG) try { await whole(process.env.MENCH_TEST_PG); passed++; } catch (e) { console.error('FAILED: on a real database\n  ' + (e && e.stack || e)); process.exitCode = 1; }
  if (!process.exitCode) console.log('distill: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to keep what was read)')); })();
