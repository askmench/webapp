// What a project decided, and what is still open in it (apps/7880042.js). Run: node apps/7880042.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG (e.g. "postgres:///mench_scratch") it is said and read on a Mench; the database is emptied.
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const spaces = require('../spaces'), decided = require('./7880042');
class Say extends Error {} class Refuse extends Error {}
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

(async () => {
  await test('a decision closes the question it answers and takes the place of the decision it answers, and nothing written before it does', () => {
    const rows = [{ id: 5, what: 'decided' }, { id: 4, what: 'open' }, { id: 3, what: 'decided' }, { id: 2, what: 'open' }, { id: 1, what: 'open' }], { stands, gone } = decided.standing(rows, [[5, 3], [5, 2], [4, 1], [3, 5]]);
    assert.deepStrictEqual([stands, [...gone].sort()], [[{ id: 5, what: 'decided', asks: 2 }, { id: 4, what: 'open' }, { id: 1, what: 'open' }], [2, 3]]);      // (a question that answers a question closes none)
  });
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG).catch(e => { console.error('FAILED: on a real database\n', e); process.exitCode = 1; });
  if (!process.exitCode) console.log('what a project decided: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to say it on a Mench)'));
})();

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, born = require('../born'), { ENTITY, INTENT, INCLUDE, MENTION, INCLUDES_ANY: ANY, REPLY, NEXT, BLOCK } = require('../ids');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    await q(`SELECT mench.append(12274, 12274, 12274, p_id => 1, p_value => E'@Site\\n\\nSite')`); await q(`SELECT setval('mench.interactions_id_seq', 50000)`);
    const put = async (by, type, c = {}) => N((await q('SELECT mench.append(1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_value => $7, p_replaces => $8) AS id', [by, type, c.e || null, c.o || null, c.i || null, c.p || null, c.v ?? null, c.was || null]))[0].id), U = {}, P = {};
    const entity = async (h, name = h, by = 1) => (U[h] = await put(by, ENTITY, { v: '@' + h + '\n\n' + name })); for (const h of ['Workspaces', 'SubTeam', 'ActiveUsers', 'Decision', 'OpenQuestion']) await entity(h, h === 'OpenQuestion' ? 'Open Question' : h); for (const [h, name] of [['Ann', 'Ann Lee'], ['Bo', 'Bo Chen'], ['Cy', 'Cy Diaz'], ['GPT', 'GPT 5']]) await entity(h, name); for (const h of ['Ann', 'Bo', 'Cy']) await put(U[h], INCLUDE, { e: U.ActiveUsers, o: U[h] });
    for (const [h, name] of [['Ops', 'Operations'], ['Crew', 'The Crew']]) { await entity(h, name, U.Ann); await put(U.Ann, INCLUDE, { e: U.Workspaces, o: U[h] }); } await put(U.Ann, INCLUDE, { e: U.Ops, o: U.Crew, v: '@' + U.SubTeam }); await put(U.Ann, INCLUDE, { e: U.Ops, o: U.Ann, v: spaces.ROLE.admin }); await put(U.Ann, INCLUDE, { e: U.Crew, o: U.Bo, v: spaces.ROLE.member });
    spaces.use({ q, idsOf: async () => ({ workspaces: U.Workspaces, subteam: U.SubTeam }), admins: new Set(), members: async () => [U.ActiveUsers], pulse: async () => String(Date.now()) }); await new Promise(r => setTimeout(r, 5));
    // an intent as somebody writes it, with the links its words make (a stand-in for publish.js)
    const TYPE = { '@': MENTION, ';@': ANY, '+#': REPLY, '#': NEXT }, say = async (who, tag, text) => { const id = P[tag] = await put(U[who], INTENT, { v: '#' + tag + '\n' + text }); for (const m of text.matchAll(/^(;@|@|\+#|#)([A-Za-z0-9]+)$/gm)) await put(U[who], TYPE[m[1]], m[1].endsWith('@') ? { e: U[m[2]], i: id } : { i: id, p: P[m[2]] }); return id; };
    const words = new Map(), over = new Map(), me = h => ({ id: U[h], handle: h, name: h }); let n = 0; const asks = [];
    const D = decided({ past: async () => over, until: async (field, day, at) => '@' + field + ' ' + day, q, born, Say, Refuse, pub: { lookup: async () => new Map(), named: t => t }, brings: async () => ({ about: [MENTION], kept: [ANY] }), readers: { everyone: async ({ by, limits }) => ({ who: [...new Set([by, ...(await spaces.readers([N(limits.split(':')[1])])).keys()])] }), tells: async (them, list) => new Set(list.filter(id => !words.get(id) || them.who.every(w => words.get(id).includes(w)))) }, isMember: async id => [U.Ann, U.Bo, U.Cy].includes(N(id)),
      bodies: async rows => new Map(rows.map(r => [String(r.id), r.body])), message: async (site, who, b) => { const [p] = await q('SELECT hashtag, body FROM mench.active_intents WHERE lower(hashtag) = lower($1)', [b.message]); if (!p) throw new Say('gone'); const at = [...p.body.matchAll(/^;?@([A-Za-z0-9]+)$/gm)].map(m => m[1]); return { tag: p.hashtag, words: p.body.split('\n').filter(l => !/^[;+]?[@#]\w+$/.test(l)).join('\n').trim(), about: at, kept: [...p.body.matchAll(/^;@([A-Za-z0-9]+)$/gm)].map(m => U[m[1]]) }; },
      write: async (site, who, text) => { const tag = 'Kept' + (++n); asks.push(text); await say(who.handle, tag, text); return { hashtag: tag }; } });
    const press = (h, b) => D.keep({ id: 1 }, me(h), b), all = async (h, space) => { const r = await D.shown(me(h), U[space]); return { decided: r.decided.map(x => x.title + (x.asks ? ' <- ' + x.asks : '')), open: r.open.map(x => x.title) }; };

    await test('one press on a message of a project keeps it there, and a second press writes no second one', async () => {
      await say('Bo', 'Linen', 'We buy the linen ourselves\n;@Crew'); const r = await press('Ann', { what: 'decided', message: 'Linen' }); assert.deepStrictEqual(r, { ok: true, what: 'decided', hashtag: 'Kept1', title: 'We buy the linen ourselves', space: { handle: 'Crew', name: 'The Crew' } });
      assert.strictEqual(asks[0], 'We buy the linen ourselves\n\n@Decision\n;@Crew\n+#Linen'); assert.deepStrictEqual(await all('Bo', 'Crew'), { decided: ['We buy the linen ourselves'], open: [] }); assert.deepStrictEqual(await press('Ann', { what: 'decided', message: 'Linen' }), { ok: true, had: true, what: 'decided', hashtag: 'Kept1', space: { handle: 'Crew', name: 'The Crew' } });
    });
    await test('what was decided is for whoever runs the project to say, and what is open for whoever is in it', async () => {
      await assert.rejects(press('Bo', { what: 'decided', message: 'Linen' }), e => e instanceof Refuse && /whoever runs it/.test(e.message)); await assert.rejects(press('Cy', { what: 'open', message: 'Linen' }), e => e instanceof Refuse && /You are in no/.test(e.message)); await assert.rejects(press('Bo', { what: 'open', message: 'Linen', space: 'Ops' }), e => e instanceof Refuse);
      await say('Bo', 'Who', 'Who pays for the linen?\n;@Crew'); assert.strictEqual((await press('Bo', { what: 'open', message: 'Who' })).title, 'Who pays for the linen?'); assert.deepStrictEqual((await all('Ann', 'Crew')).open, ['Who pays for the linen?']);
      await say('Bo', 'ByHand', 'We close on Sundays\n@Decision\n;@Crew'); assert.deepStrictEqual((await all('Ann', 'Crew')).decided, ['We buy the linen ourselves'], 'a member who does not run it decides nothing, by hand either');
    });
    await test('a question is closed by the decision that answers it, which is asked for in words, and a decision by a later one', async () => {
      const q1 = (await D.shown(me('Ann'), U.Crew)).open[0].hashtag, r = await press('Ann', { what: 'decided', message: q1 }); assert.deepStrictEqual([r.ok, r.ask, r.words, r.of, r.space], [false, true, '', 'Who pays for the linen?', 'Crew']); await press('Ann', { what: 'decided', message: q1, words: 'The owner pays for it' });
      assert.deepStrictEqual(await all('Bo', 'Crew'), { decided: ['The owner pays for it <- Who pays for the linen?', 'We buy the linen ourselves'], open: [] }); const old = (await D.shown(me('Ann'), U.Crew)).decided[1].hashtag; await press('Ann', { what: 'decided', message: old, words: 'The cleaners bring the linen' }); assert.deepStrictEqual((await all('Bo', 'Crew')).decided, ['The cleaners bring the linen', 'The owner pays for it <- Who pays for the linen?']);
      // decided anew with the same press, which asks what holds instead: it takes the place of the one before, and answers the question that one answered
      const held = (await D.shown(me('Ann'), U.Crew)).decided[1].hashtag, again = await press('Ann', { what: 'decided', message: held }); assert.deepStrictEqual([again.ok, again.ask, again.anew, again.words, again.of], [false, true, true, '', 'The owner pays for it']); await press('Ann', { what: 'decided', message: held, words: 'We pay for it after all' });
      assert.deepStrictEqual(await all('Bo', 'Crew'), { decided: ['We pay for it after all <- Who pays for the linen?', 'The cleaners bring the linen'], open: [] });
    });
    await test('what fewer people read than are in the project is not opened to them by a press: what they are to read of it is asked for', async () => {
      await say('Ann', 'Between', 'Bo is paid by the hour\n;@Crew'); words.set(P.Between, [U.Ann]); const r = await press('Ann', { what: 'decided', message: 'Between' }); assert.deepStrictEqual([r.ok, r.ask, r.wider, r.words, r.space], [false, true, true, 'Bo is paid by the hour', 'Crew']);
      assert.ok((await press('Ann', { what: 'decided', message: 'Between', words: 'Everybody is paid by the hour', space: 'Crew' })).ok); assert.strictEqual((await all('Bo', 'Crew')).decided[0], 'Everybody is paid by the hour'); words.clear();
    });
    await test('where no one project is meant, or what was pressed is long, the line and the project are asked for, and an answer of an AI model is led on to and asks nobody anything', async () => {
      await say('GPT', 'Answer', 'Keep the two sets\n\nHere is why, at length: ' + 'one more reason. '.repeat(40)); const r = await press('Ann', { what: 'decided', message: 'Answer' }); assert.deepStrictEqual([r.ok, r.ask, r.space, r.spaces.map(s => s.handle).sort()], [false, true, '', ['Crew', 'Ops']]); assert.ok(r.words.startsWith('Keep the two sets') && r.words.length < 260, r.words);
      await press('Ann', { what: 'decided', message: 'Answer', words: 'Two sets for each bed', space: '@Ops' }); assert.strictEqual(asks[asks.length - 1], 'Two sets for each bed\n\n@Decision\n;@Ops\n#Answer'); assert.deepStrictEqual((await all('Ann', 'Ops')).decided, ['Two sets for each bed']);
      await say('Ann', 'Asks', 'Do we rent the linen?\n@Crew'); await say('GPT', 'Says', 'Rent it for a year\n+#Asks'); assert.strictEqual((await press('Ann', { what: 'open', message: 'Says' })).space.handle, 'Crew', 'an answer names no project, and the question it answers does'); assert.strictEqual(asks[asks.length - 1], 'Rent it for a year\n\n@OpenQuestion\n;@Crew\n#Says');
      await say('GPT', 'Idea', 'Buy a dryer\n@Decision\n@Ops'); assert.deepStrictEqual((await all('Ann', 'Ops')).decided, ['Two sets for each bed'], 'what an AI model recommends nobody has decided');
    });
    await test('one whose day is over was decided, and is no more; one that is to be checked stands, says so, and is told to no AI model', async () => {
      await say('Ann', 'Rent', 'We rent a van\n@Decision\n;@Crew'); await say('Ann', 'Park', 'Where do we park it?\n@OpenQuestion\n;@Crew'); const had = (await D.shown(me('Ann'), U.Crew)).decided.length; over.set(P.Rent, { day: '2026-12-31', asked: false }); over.set(P.Park, { day: '2026-12-31', asked: true });
      const r = await D.shown(me('Ann'), U.Crew); assert.deepStrictEqual([r.decided.length, r.decided.some(x => x.hashtag === 'Rent'), r.open.find(x => x.hashtag === 'Park').check], [had - 1, false, '2026-12-31']); const { gone } = await D.of([U.Crew], { who: [U.Ann] }); assert.ok(gone.has(P.Rent) && gone.has(P.Park));
      const told = async () => (await D.acts({ projectOf: async () => ({ id: U.Crew }) })[0].run({ me: me('Ann') }, { space: 'Crew' })).rows.map(x => x.address); assert.ok(!(await told()).some(a => ['/Rent', '/Park'].includes(a))); over.clear(); assert.ok(['/Rent', '/Park'].every((a, i, all) => true) && (await told()).includes('/Rent'));
      await press('Ann', { what: 'decided', message: 'Linen', words: 'We try another linen', holds: 'HoldsUntil', day: '2027-06-01' }); assert.strictEqual(asks[asks.length - 1].split('\n').slice(2, 4).join(' '), '@Decision @HoldsUntil 2027-06-01');
    });
    await test('it is read as far as its reader may, and what somebody decided while they ran the project stands after they left', async () => {
      words.set(P.Kept1, []); const { rows } = await D.of([U.Crew, U.Ops], { who: [U.Ann] }); assert.ok(rows.every(r => r.id !== P.Kept1) && rows.some(r => r.space === U.Ops)); words.clear();
      await put(U.Ann, INCLUDE, { e: U.Ops, o: U.Bo, v: spaces.ROLE.admin }); await put(U.Bo, BLOCK, { e: U.Ops, o: U.Ann, was: (await q('SELECT id FROM mench.active_links WHERE entity_in = $1 AND entity_out = $2', [U.Ops, U.Ann]))[0].id });      // (as somebody who made a project is taken out of it)
      await new Promise(r => setTimeout(r, 5)); assert.ok((await all('Bo', 'Ops')).decided.includes('Two sets for each bed')); await say('Ann', 'After', 'Ann decides no more\n@Decision\n@Ops'); assert.ok(!(await all('Bo', 'Ops')).decided.includes('Ann decides no more'));
    });
  } finally { await pool.end(); }
}
