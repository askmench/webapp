// What is sent is done once, however often it arrives (once.js). Run: node once.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG, what a server that is gone had written is looked for on a real Mench too. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), once = require('./once');
let n = 0; const test = async (name, fn) => { try { await fn(); n++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n' + (e && e.stack || e)); } }, is = (a, b, why) => assert.deepStrictEqual(a, b, why);

(async () => {
  let did = 0; const work = (gives = {}) => async () => { did++; await new Promise(r => setTimeout(r, 5)); return { ok: true, n: did, before: once.before(), ...gives }; };
  await test('the same thing sent again is done once, and whoever sent it has the answer of the first', async () => {
    const [a, b] = await Promise.all([once(1, 'abcdefgh1.1', work()), once(1, 'abcdefgh1.2', work())]); is([did, a, b], [1, { ok: true, n: 1, before: false }, a]); is((await once(1, 'abcdefgh1.3', work())).n, 1, 'and so later on');
  });
  await test('another name is another thing, so is the same name of somebody else, and what has no name is done each time', async () => {
    did = 0; await once(1, 'abcdefgh2.1', work()); await once(2, 'abcdefgh2.1', work()); await once(1, 'abcdefgh3.1', work()); for (const no of [undefined, '', 'short.1', 'abcdefgh4', 'abcdefgh4.0', 'abc defgh.1']) await once(1, no, work()); is(did, 9);
  });
  await test('one that was refused is done again, and one this server never heard of says that it was sent before', async () => {
    did = 0; await assert.rejects(once(1, 'abcdefgh5.1', async () => { throw new Error('no'); }), /no/); is((await once(1, 'abcdefgh5.2', work())).before, true); is(once.before(), false, 'outside of it nothing was');
  });
  await test('an answer that is for one alone is given to nobody else: whoever waited for it, or comes after, does it themselves', async () => {
    did = 0; const alone = () => false, [a, b] = await Promise.all([once(1, 'abcdefgh6.1', work(), alone), once(1, 'abcdefgh6.2', work(), alone)]); is([did, a.n, b.n], [2, 1, 2]); is((await once(1, 'abcdefgh6.3', work(), alone)).n, 3);
    assert.ok(/once\(me \? me\.id : callerOf\(req\), req\.headers\['x-mench-once'\], does, \(\) => !res\.hasHeader\('set-cookie'\)\)/.test(fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8')), 'one with a cookie is for whoever signs in');
  });
  await test('the page names what it sends, goes by the same name until it hears an answer, and by another after that', async () => {
    const src = fs.readFileSync(path.join(__dirname, 'page', 'start.js'), 'utf8'), i = src.indexOf('  const unheard = new Map();'), sent = []; let down = true;
    const post = new Function('crypto', 'asked', 'fetch', 'menuNums', 'yesFirst', 'saw', 'refusal', 'wroteLast', 'codeSaid', src.slice(i, src.indexOf('\n  };\n', i) + 6) + 'return post;')(require('crypto').webcrypto, h => h, async (p, o) => { sent.push(o.headers['x-mench-once']); if (down) throw new Error('gone'); return { headers: { get: () => null }, json: async () => ({ ok: true }) }; }, () => {}, () => false, { says: '' }, {}, {}, () => {});
    await assert.rejects(post('/api/intents', { text: 'Hi' })); await assert.rejects(post('/api/intents', { text: 'Ho' })); down = false; await post('/api/intents', { text: 'Hi' }); await post('/api/intents', { text: 'Hi' });
    const [a, b, c, d] = sent; assert.ok(/^[a-z0-9]{8,}\.1$/.test(a) && c === a.replace(/1$/, '2') && b !== a && d.endsWith('.1') && d !== a, sent.join(' '));
  });
  if (process.env.MENCH_TEST_PG) await test('what a server that is gone had written is found on Mench, and nothing is written again', async () => {
    const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, { ENTITY, INTENT, MENTION, NEXT, REPLY, MENTIONS, IDEAS, INCLUDE } = require('./ids'), pub = require('./publish'), born = require('./born');
    try {
      await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, 'db', f), 'utf8')); born.forget();
      const append = async (by, type, o = {}) => N((await q('SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_value => $6, p_id => $7) AS id', [ENTITY, by, type, o.from ?? null, o.to ?? null, o.value ?? null, o.id ?? null]))[0].id); let at = 9000;
      for (const [type, kind, mark] of [[MENTION, MENTIONS, '@'], [NEXT, IDEAS, '#'], [REPLY, IDEAS, '+#']]) { await append(ENTITY, ENTITY, { value: '@T' + type + '\n' + mark + '\nA type\n', id: type }); await append(ENTITY, INCLUDE, { from: kind, to: type, id: ++at }); }
      await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
      const ann = await append(ENTITY, ENTITY, { value: '@Ann\nx\nAnn' }), bo = await append(ENTITY, ENTITY, { value: '@Bo\nx\nBo' }), site = { id: ENTITY }, say = (by, text, name) => once(by, name, () => pub.publish(pool, q, { site, me: { id: by }, text, language: 'en' })), many = async () => N((await q('SELECT count(*) AS n FROM mench.active_intents'))[0].n);
      const a = await say(ann, 'Tea for two\nAsk @Bo about it', 'firstone1.1'), had = await many(); is([a.again, a.interactions], [undefined, 2], 'the intent, and whom it names');
      const b = await say(ann, 'Tea for two\nAsk @Bo about it', 'another01.2'); is([b.id, b.hashtag, b.interactions, b.again, await many()], [a.id, a.hashtag, 0, true, had], 'sent a second time to a server that never heard of the first');
      is([(await say(ann, 'Tea for two\nAsk @Bo about it', 'another02.1')).again, (await say(bo, 'Tea for two\nAsk @Bo about it', 'another03.2')).again, (await say(ann, 'Tea for three', 'another04.2')).again, await many()], [undefined, undefined, undefined, had + 3], 'said on purpose, by somebody else, or in other words');
    } finally { await pool.end(); }
  });
  console.log(process.exitCode ? 'once: some tests failed' : 'once: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})();
