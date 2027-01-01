'use strict';
// App 7756197 on mench.com: Yes or No. What is asked of somebody, and what they say to it, on a Mench of its own (MENCH_TEST_PG). What Mench is, in full: https://mench.com/about
const assert = require('assert'), fs = require('fs'), path = require('path'), ID = require('../ids'), make = require('./7756197');
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

(async () => {
  is(make.below('Shall we paint it?\nIt is **old**.\n\n- Red\n@YesOrNo\n;@Ann\n+#Loop'), 'It is **old**.\n\n- Red', 'what a question says, without the lines that only reference'); is(make.below('Only a title\n@12'), '');
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('yes or no: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Ann has a loop. A model read a part for it and asks her something, Loops asks her something itself, and so do an agent of hers, Bo, who is in a project with her, and Cy, whom she does not know
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, born = require('../born'), pub = require('../publish');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); require('../memory').forget();
    const H = {}, E = async (h, id = null, mark = '') => (H[h] = N((await q('SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + h, id]))[0].id)), add = async (by, type, c) => N((await q('SELECT mench.append(12274, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_num => $7, p_value => $8) AS id', [by, type, c.ei || null, c.eo || null, c.pi || null, c.po || null, null, c.v || null]))[0].id);
    for (const [h, id, kind, mark] of [['Mention', ID.MENTION, ID.MENTIONS, '@'], ['IncludesAny', ID.INCLUDES_ANY, ID.MENTIONS, ';@'], ['Reply', ID.REPLY, ID.IDEAS, '+#'], ['LeadsTo', ID.NEXT, ID.IDEAS, '#'], ['ListIntent', ID.LISTED_INTENT, ID.VIEWS, '']]) { if (!(await q('SELECT 1 FROM mench.active_entities WHERE id = $1', [id])).length) await E(h, id, mark); await add(12274, ID.INCLUDE, { ei: kind, eo: id }); }
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`); for (const h of ['YesOrNo', 'YesOrNoYes', 'YesOrNoNo', 'todo', 'Loops', 'Model', 'Ann', 'Bo', 'Cy', 'Crew']) await E(h);
    require('../spaces').stub([{ id: H.Crew, handle: 'Crew', people: { [H.Ann]: 'admin', [H.Bo]: 'member' } }]); pub.limitWith({ limits: [ID.INCLUDES_ANY], reads: () => 'TRUE' });
    const P = {}, intent = async (by, tag, body, { to = 'Ann', up = '', asks = true, task = false } = {}) => { const id = P[tag] = await add(H[by], ID.INTENT, { v: '#' + tag + '\n' + body + (asks ? '\n@' + H.YesOrNo : '') }); if (asks) await add(H[by], ID.MENTION, { ei: H.YesOrNo, pi: id }); if (task) await add(H[by], ID.MENTION, { ei: H.todo, pi: id }); if (to) await add(H[by], ID.INCLUDES_ANY, { ei: H[to], pi: id }); if (up) await add(H[by], ID.REPLY, { pi: id, po: P[up] }); return id; };
    const ann = { id: H.Ann, handle: 'Ann' }, bo = { id: H.Bo, handle: 'Bo' }, site = { id: 12274, host: 'mench.com' }, it = make({ q, pool, born, Say: pub.Say, Refuse: pub.Refuse }), name = id => Object.keys(P).find(t => P[t] === id) || '';
    await intent('Ann', 'Loop', 'Check the code', { asks: false }); await intent('Model', 'Part', 'Read a part', { asks: false, up: 'Loop' }); await intent('Model', 'Red', 'Shall the door be red?\nWith a yes it is painted.', { up: 'Part' }); await intent('Loops', 'Fine', 'Is that fine?', { up: 'Loop' });
    await intent('Ann', 'Agent', 'Shall I send it?'); await intent('Bo', 'Lunch', 'Do we eat at one?'); await intent('Cy', 'Ad', 'Do you want to buy it?'); await intent('Bo', 'Work', 'Which of these?', { task: true }); await intent('Ann', 'Open', 'Is this a poll?', { to: '' }); await intent('Ann', 'ForBo', 'Do you come?', { to: 'Bo' });

    const lines = async me => (await it.waits(me)).map(x => [name(x.intent) || null, Object.keys(H).find(h => H[h] === x.who), x.its.map(i => i.title)]), list = tags => tags.map(t => ({ id: P[t], text: 'x\n@' + H.YesOrNo }));
    is(await lines(ann), [['Loop', 'Loops', ['Shall the door be red?', 'Is that fine?']], [null, 'Ann', ['Shall I send it?']], [null, 'Bo', ['Do we eat at one?']]], 'what stands under her loop together, what an agent of hers asks and what Bo does; nothing of somebody she does not know, of a task, or for everybody');
    is((await it.waits(ann))[0].its[0].text, 'With a yes it is painted.'); is(await lines(bo), [[null, 'Ann', ['Do you come?']]]); is([await it.waits(null), await it.waits({ ...ann, viaKey: 1 })], [[], []]);
    is([...(await it.of(ann, [...list(['Red', 'Ad', 'Work']), { id: P.Fine, text: 'its words name nothing' }])).entries()].map(([id, x]) => [name(id), x]), [['Red', { kind: 'yesno', say: undefined, words: undefined }]], 'on its own page too, for whoever is asked'); is((await it.of(bo, list(['Red']))).size, 0);

    // a yes with words, the other one in its place, and neither
    const said = async () => (await q(`SELECT entity_out, intent_in, intent_out, value, entity_creator FROM mench.active_links WHERE entity_type = ${ID.LISTED_INTENT} ORDER BY id`)).map(l => [Object.keys(H).find(h => H[h] === N(l.entity_out)), name(N(l.intent_in)), name(N(l.intent_out)), l.value, N(l.entity_creator) === H.Ann]);
    is(await it.say(site, ann, { intent: '#red', say: 'yes', words: ' Dark red,\nplease ' }), { ok: true, say: 'yes', interactions: 1 }); is(await said(), [['YesOrNoYes', 'Red', 'Loop', 'Dark red, please', true]], 'it stands at the question, within her loop, by her'); is((await lines(ann))[0][2], ['Is that fine?']);
    is((await it.say(site, ann, { intent: 'Red', say: 'yes', words: 'Dark red, please' })).interactions, 0, 'said twice, it stands there once'); await it.say(site, ann, { intent: 'Red', say: 'no' }); is(await said(), [['YesOrNoNo', 'Red', 'Loop', null, true]]);
    is((await it.under(ann, P.Loop)).map(x => [name(x.id), x.say, name(x.up)]), [['Fine', '', 'Loop'], ['Red', 'no', 'Part']]); is((await it.asked(ann, { by: H.Model, say: 'no' })).map(x => x.title), ['Shall the door be red?']); is(await it.shown(ann, P.Loop).then(x => [x.open.map(i => i.hashtag), x.said.map(i => [i.hashtag, i.left.say])]), [['Fine'], [['Red', 'no']]]); is(await it.shown(ann, P.Agent), undefined);
    is([...(await it.told([P.Red, P.Fine, P.Work])).entries()].map(([id, x]) => [name(id), x.line.replace(/\d{4}-\d\d-\d\d/, 'today')]), [['Red', '@Ann said no to it on today'], ['Fine', 'It waits for the yes or no of @Ann']], 'and an AI model that is shown a question is told how it stands');
    await it.say(site, ann, { intent: 'Red', say: '' }); is(await said(), []); is((await lines(ann))[0][2], ['Shall the door be red?', 'Is that fine?']);
    for (const [me, body] of [[null, { intent: 'Red', say: 'yes' }], [{ ...ann, viaKey: 1 }, { intent: 'Red', say: 'yes' }], [{ ...ann, viaLoop: 1 }, { intent: 'Red', say: 'yes' }], [bo, { intent: 'Red', say: 'yes' }], [ann, { intent: 'Ad', say: 'yes' }], [ann, { intent: 'Nothing', say: 'yes' }], [ann, {}]]) { await assert.rejects(() => it.say(site, me, body)); n++; }

    // what a loop asks is written by whoever cannot decide, kept to her, and asked once
    const o = { by: H.Model, of: P.Loop, under: 'Part', title: 'Shall @Bo be told of 3 things?', text: 'Yes: he is told. No: he is not.' }, tag = await it.put(site, ann, o); assert.ok(tag); n++; const [p] = await q('SELECT id, body, entity_creator AS by FROM mench.active_intents WHERE lower(hashtag) = lower($1)', [tag]); P.New = N(p.id);
    is([N(p.by), (await q('SELECT entity_in FROM mench.active_links WHERE intent_in = $1 AND entity_in IS NOT NULL ORDER BY entity_type, entity_in', [p.id])).map(l => Object.keys(H).find(h => H[h] === N(l.entity_in))).sort()], [H.Model, ['Ann', 'YesOrNo']], 'by the model, for her alone, and it names nobody by what the model wrote'); is((await it.under(ann, P.Loop)).map(x => name(x.id)), ['New', 'Fine', 'Red']);
    is([await it.put(site, ann, { ...o, title: 'shall Bo be told of 5 things' }), await it.put(site, ann, { ...o, title: '  ' }), await it.put(site, ann, { ...o, title: 'Something else', like: x => x.text.startsWith('Yes: he') })], ['', '', ''], 'the same again, in numbers alone another or known by its words, is not asked'); await it.say(site, ann, { intent: tag, say: 'yes' }); is(await it.put(site, ann, o), '', 'nor once it was answered');
    is((await q('SELECT * FROM mench.compare()')).filter(x => N(x.held) !== N(x.same)), [], 'and the caches say what the interactions say');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
