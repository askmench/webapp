// What an edit of an intent means for the answers AI models wrote to it (3467924.edits.js). Run: node apps/3467924.edits.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG, on a real Mench. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), ID = require('../ids'), { SAID } = require('./3895805.tally');
const N = Number, is = (a, b, why) => assert.deepStrictEqual(a, b, why), { ENTITY, INTENT, INCLUDE, MENTION, REPLY, NEXT, INCLUDES_ANY, GRANT, MENTIONS, IDEAS } = ID; let n = 0;

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, pub = require('../publish'), born = require('../born'), spaces = require('../spaces');
  const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), cut = src.slice(src.indexOf('const limits = require('), src.indexOf('// Who may see a file.'));      // the reading rule as server.js has it
  const { GRANTED, LIMITS, OPEN } = new Function('require', 'ID', 'NAMED', 'ALL_OF', cut + '\nreturn { GRANTED, LIMITS, OPEN };')(name => name.endsWith('/spaces') ? spaces : require('.' + name), ID, ID.INCLUDES_ANY, ID.INCLUDES_ALL);
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const append = async (by, type, o = {}) => N((await q('SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_value => $6, p_id => $7) AS id', [ENTITY, by, type, o.from ?? null, o.to ?? null, o.value ?? null, o.id ?? null]))[0].id); let at = 9000;
    for (const [type, kind, mark] of [[MENTION, MENTIONS, '@'], [GRANT, MENTIONS, '_@'], [INCLUDES_ANY, MENTIONS, ';@'], [NEXT, IDEAS, '#'], [REPLY, IDEAS, '+#']]) { await append(ENTITY, ENTITY, { value: '@T' + type + '\n' + mark + '\nA type\n', id: type }); await append(ENTITY, INCLUDE, { from: kind, to: type, id: ++at }); }
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    const E = {}; for (const h of ['Ann', 'Bo', 'Cy', 'Robo', 'Robo5', 'Other', 'Other2', 'Deep', 'Half']) E[h] = await append(ENTITY, ENTITY, { value: '@' + h + '\nx\n' + h + '\n' });
    const site = { id: ENTITY }, all = [{ id: E.Robo, handle: 'Robo', service: {} }, { id: E.Other, handle: 'Other', service: {} }, { id: E.Deep, handle: 'Deep', command: true }], models = { [E.Robo5]: E.Robo, [E.Other2]: E.Other };
    const writersOf = async ids => ids.filter(id => models[id]).map(id => ({ id, app: models[id], model: 'm' + id, kind: 'chat' })), marks = async () => { const t = await pub.types(q); return { mark: id => { const x = t.byId.get(id); return x && x.sign ? (x.prefix || '') + x.sign : ''; } }; };
    const readers = require('../readers')({ q, pub, LIMITS, OPEN, GRANTED, realPeople: async ids => ({ human: new Set(ids) }), openers: async () => [] }), keepOf = async id => (await q('SELECT u.handle FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_in WHERE l.intent_in = $1 AND l.entity_type = $2 ORDER BY l.id', [id, INCLUDES_ANY])).map(r => ';@' + r.handle);
    const edits = require('./3467924.edits')({ q, pub, LIMITS, readers, apps: async () => all, writersOf, marks, keepOf, half: async () => E.Half, write: work => require('../together')(pool, work) });
    const say = (by, text, edit) => pub.publish(pool, q, { site, me: { id: by }, text, edit: edit && String(edit), language: 'en', trusted: true }), now = async id => (await q('SELECT id, hashtag, body, entity_creator AS creator FROM mench.active_intents WHERE id = $1', [id]))[0], shown = async id => pub.named((await now(id)).body, await pub.lookup(q, [(await now(id)).body], []));
    const said = async id => (await edits.answered(await now(id), all)).map(x => [x.app, x.whole]), test = async (name, fn) => { try { await fn(); n++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n' + (e && e.stack || e)); } };

    await test('a model that answered these very words is known again once its name is put back, and not where the words are others', async () => {
      const a = await say(E.Ann, 'Why is the sky blue?\n@Robo'), tag = (await now(a.id)).hashtag; is(await said(a.id), [], 'nobody answered yet'); await say(E.Robo5, 'Light is scattered\n+#' + tag);
      is(await said(a.id), [[E.Robo, true]]); await say(E.Ann, 'Why is the sky blue?', a.id); is(await said(a.id), [[E.Robo, false]], 'its name was taken out');
      await say(E.Ann, 'Why is the sky blue?\n@Other\n@Robo', a.id); is(await said(a.id), [[E.Robo, false]], 'whom else it asks is no part of the words'); await say(E.Other2, 'Short waves\n+#' + tag); is((await said(a.id)).map(x => x[0]), [E.Robo, E.Other]);
      await say(E.Ann, 'Why is the sea blue?\n@Robo', a.id); is(await said(a.id), [], 'another question'); await say(E.Ann, 'Why is the sky blue?\n@Robo\n@Deep', a.id); is(await said(a.id), [], 'asked another way');
    });
    await test('one that broke off, and what a person wrote, is no answer', async () => { const a = await say(E.Ann, 'How do planes fly?\n@Robo'), tag = (await now(a.id)).hashtag; await say(E.Robo5, 'They have\n+#' + tag + '\n@Half'); await say(E.Bo, 'With wings\n+#' + tag); is(await said(a.id), []); });
    await test('an intent that is kept to some keeps what AI models answered to them, with their ideas, and leaves what people wrote', async () => {
      const a = await say(E.Ann, 'What do we pay Cy?\n@Robo'), tag = (await now(a.id)).hashtag, idea = await say(E.Robo5, 'Look at the hours\n@Ann ' + SAID.asked), lead = await say(E.Robo5, 'By the hour\n+#' + tag + '\n#' + idea.hashtag + '\n@Ann ' + SAID.asked), own = await say(E.Robo5, 'For Ann alone\n+#' + tag + '\n_@Ann ' + SAID.asked + '\n;@Ann'), bo = await say(E.Bo, 'I think so too\n+#' + tag);
      is(await edits.follow(site, { id: E.Ann }, a.id), 0, 'open, as its answers are'); await say(E.Ann, 'What do we pay Cy?\n@Robo\n;@Bo', a.id); is(await edits.follow(site, { id: E.Ann }, a.id), 2);
      const lim = await readers.limitsOf([a.id, idea.id, lead.id, own.id, bo.id]), want = INCLUDES_ANY + ':' + E.Bo + ':'; is([a.id, idea.id, lead.id, own.id, bo.id].map(id => lim.get(id)), [want, want, want, INCLUDES_ANY + ':' + E.Ann + ':', '']);
      is(await shown(lead.id), 'By the hour\n+#' + tag + '\n#' + idea.hashtag + '\n_@Ann ' + SAID.asked + '\n;@Bo', 'whoever asked reads it still'); is(N((await now(lead.id)).creator), E.Robo5, 'it is the answer it was'); is(await edits.follow(site, { id: E.Ann }, a.id), 0, 'and once is enough');
      await say(E.Ann, 'What do we pay Cy?\n@Robo\n;@Cy', a.id); is(await edits.follow(site, { id: E.Ann }, a.id), 2, 'kept to somebody else'); is((await readers.limitsOf([lead.id])).get(lead.id), INCLUDES_ANY + ':' + E.Cy + ':');
    });
  } finally { await pool.end(); }
}
(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log(process.exitCode ? 'what an edit means for answers: some tests failed' : 'what an edit means for answers: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})();
