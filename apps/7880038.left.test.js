'use strict';
// App 7880038 on mench.com: the kinds of intent. What an answer leaves to whoever asked, on a Mench of its own (MENCH_TEST_PG).  What Mench is, in full: https://mench.com/about
const assert = require('assert'), fs = require('fs'), path = require('path'), ID = require('../ids'), make = require('./7880038.left');
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('what an answer leaves: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Ann asked, and a model answered her: two steps, one of them three levels down, and a question. Bo asked something of his own
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, born = require('../born');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); require('../memory').forget();
    const H = {}, E = async (h, id = null, mark = '') => (H[h] = N((await q('SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + h, id]))[0].id)), add = async (by, type, c) => N((await q('SELECT mench.append(12274, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_num => $7, p_value => $8) AS id', [by, type, c.ei || null, c.eo || null, c.pi || null, c.po || null, null, c.v || null]))[0].id);
    for (const [h, id, kind, mark] of [['Mention', ID.MENTION, ID.MENTIONS, '@'], ['Reply', ID.REPLY, ID.IDEAS, '+#'], ['LeadsTo', ID.NEXT, ID.IDEAS, '#'], ['ListIntent', ID.LISTED_INTENT, ID.VIEWS, '']]) { if (!(await q('SELECT 1 FROM mench.active_entities WHERE id = $1', [id])).length) await E(h, id, mark); await add(12274, ID.INCLUDE, { ei: kind, eo: id }); }
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`); for (const h of ['StepToTake', 'OpenQuestion', 'NotNeeded', 'DoneByATask', 'AIJob', 'Decision', 'Ann', 'Bo', 'Model']) await E(h);
    const P = {}, intent = async (by, tag, body, { is: kind = '', up = '', answers = '' } = {}) => { const id = P[tag] = await add(H[by], ID.INTENT, { v: '#' + tag + '\n' + body }); if (kind) await add(H[by], ID.MENTION, { ei: H[kind], pi: id }); if (up) await add(H[by], ID.NEXT, { pi: P[up], po: id }); if (answers) await add(H[by], ID.REPLY, { pi: id, po: P[answers] }); return id; };
    const asked = { [H.Ann]: new Set(), [H.Bo]: new Set() }, theirs = (who, tag) => asked[H[who]].add(P[tag]), tasks = {}, ann = { id: H.Ann, handle: 'Ann' }, bo = { id: H.Bo, handle: 'Bo' }, site = { id: 12274 }, tags = m => Object.fromEntries([...m].map(([id, x]) => [Object.keys(P).find(t => P[t] === id), x.task ? 'task ' + x.task : x.said ? 'said ' + x.said : x.no ? 'no' : x.kind]));
    const left = make({ q, born, Say: Error, Refuse: Error, answeredFor: async (me, ids) => new Set(ids.filter(id => (asked[me.id] || new Set()).has(id))), tasksOf: async (me, list) => Object.fromEntries(list.filter(t => tasks[t]).map(t => [t.toLowerCase(), tasks[t]])), readable: () => 'TRUE', titled: async r => r, TITLE: `split_part(p.body, E'\\n', 1)` });
    await intent('Model', 'Answer', 'Renew the licence\nIt ends soon'); theirs('Ann', 'Answer'); await intent('Model', 'Idea', 'Two things', { up: 'Answer' }); await intent('Model', 'Deep', 'Send the form\nToday', { is: 'StepToTake', up: 'Idea' }); await intent('Model', 'Step', 'Pay the fee', { is: 'StepToTake', up: 'Answer' }); await intent('Model', 'Ask', 'Which home?', { is: 'OpenQuestion', up: 'Answer' });
    await intent('Model', 'Other', 'For Bo', { is: 'StepToTake' }); theirs('Bo', 'Other'); await intent('Ann', 'Own', 'Ann thinks so', { is: 'StepToTake' }); await intent('Model', 'Plan', 'A job\nOf two steps', { is: 'AIJob' }); theirs('Ann', 'Plan'); await intent('Model', 'Planned', 'Read the page', { is: 'StepToTake', up: 'Plan' }); theirs('Ann', 'Planned');
    const all = Object.values(P), line = async me => (await left.waits(me)).map(x => [Object.keys(P).find(t => P[t] === x.answer), x.name, x.its.map(i => i.left.kind + ': ' + i.title)]);

    is(tags(await left.of(ann, all)), { Deep: 'step', Step: 'step', Ask: 'question' }, 'what was left to her: not what was answered to somebody else, what a person wrote, or the steps of a job'); is(tags(await left.of(bo, all)), { Other: 'step' }); is([(await left.of(null, all)).size, (await left.of({ ...ann, viaKey: 1 }, all)).size, (await left.of(ann, [])).size], [0, 0, 0]);
    is(await line(ann), [['Answer', 'Model', ['step: Send the form', 'step: Pay the fee', 'question: Which home?']]], 'one line for an answer, and under it what it left, in its order'); is(await line(bo), [['Other', 'Model', ['step: For Bo']]]);

    // what a project decided about it answers it, and an intent of hers that only leads on to it does not
    await intent('Model', 'Asks', 'Who pays?', { is: 'OpenQuestion', up: 'Answer' }); await add(H.Ann, ID.NEXT, { pi: await intent('Ann', 'Notes', 'For later'), po: P.Asks }); is(tags(await left.of(ann, [P.Asks])), { Asks: 'question' }); await add(H.Ann, ID.NEXT, { pi: await intent('Ann', 'Decided', 'The owner pays', { is: 'Decision' }), po: P.Asks }); is(tags(await left.of(ann, [P.Asks])), { Asks: 'said Decided' });

    // a task of it, an answer to it, and what is not needed
    tasks.Deep = 'TaskOfIt'; await intent('Ann', 'Mine', 'The loft', { answers: 'Ask' }); is(tags(await left.of(ann, all)), { Deep: 'task TaskOfIt', Step: 'step', Ask: 'said Mine' }); is((await line(ann))[0][2], ['step: Pay the fee']);
    is(await left.act(site, ann, { intents: ['#step', 'Other'], do: 'no' }), { ok: true, n: 1 }, 'of what was left to her alone'); is([tags(await left.of(ann, all)).Step, await line(ann)], ['no', []]); is(await left.act(site, ann, { intents: ['Step'], do: 'no' }), { ok: true, n: 0 }, 'said twice, it stands there once');
    is(await q(`SELECT l.entity_in, l.entity_creator FROM mench.active_links l WHERE l.entity_out = $1`, [H.NotNeeded]).then(l => l.map(x => [N(x.entity_in), N(x.entity_creator)])), [[H.Ann, H.Ann]]); is(await left.act(site, ann, { intents: ['Step'], do: 'back' }), { ok: true, n: 1 }); is((await line(ann))[0][2], ['step: Pay the fee']);
    await intent('Ann', 'Paid', 'Pay it'); await add(H.Model, ID.LISTED_INTENT, { eo: H.DoneByATask, pi: P.Step, po: P.Paid }); is([tags(await left.of(ann, all)).Step, await line(ann)], ['task Paid', []], 'one that a task does already waits for nobody');
    for (const [me, body] of [[null, { intents: ['Step'], do: 'no' }], [{ ...ann, viaLoop: 1 }, { intents: ['Step'], do: 'no' }], [ann, { intents: ['Own'], do: 'no' }], [ann, { intents: ['Step'], do: 'sell' }], [ann, {}]]) { await assert.rejects(() => left.act(site, me, body)); n++; }
    is((await q('SELECT * FROM mench.compare()')).filter(x => N(x.held) !== N(x.same)), [], 'and the caches say what the interactions say');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
