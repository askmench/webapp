/* A tree that is built and not published yet, kept for its writer alone (apps/44335.drafts.js). Run: MENCH_TEST_PG=<scratch database> node apps/44335.drafts.test.js. What Mench is, in full: https://mench.com/about */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), make = require('./44335.drafts'), { said, read } = make; let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

const isForm = id => id === '6684', round = (key, x) => { const r = read(said(key, x), isForm); return [r.key, r.words, r.form, r.parts]; };
for (const [words, form, parts] of [['A title', '', []], ['A title\nand more', '6684', ['*2', '77', 'NotThere']], ['Ends on a line of its own\n#77', '', ['*2']], ['Ends on\n*3', '6684', []], ['@6684', '', []], ['', '', ['*2']], ['A title\n\nand more', '', ['*9']]]) is(round('*1', { words, form, parts }), ['*1', words, form, parts], 'kept and read back: ' + JSON.stringify(words));
is(said('', { words: '', form: '6684', parts: ['*2', '77'] }), '@6684\n*2\n#77', 'of an intent that is there, only what it asks and what it leads to'); is(round('', { words: '', form: '', parts: ['77'] }), ['', '', '', ['77']]);

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, born = require('../born'), pub = require('../publish'), ID = require('../ids'), mench = require('../interactions');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const entity = async h => N((await q('SELECT mench.append(12274, 12274, 12274, p_value => $1) AS id', ['@' + h + '\n\n' + h]))[0].id), H = {}; for (const h of ['Ann', 'Bo', 'AModel', 'SingleChoice']) H[h] = await entity(h);
    const site = { id: 12274 }, ann = { id: H.Ann, handle: 'Ann' }, bo = { id: H.Bo, handle: 'Bo' }, asks = { ids: new Map([[String(H.SingleChoice), 'SingleChoice']]), handles: new Map([['singlechoice', 'SingleChoice']]) }, count = async () => N((await q('SELECT count(*) AS n FROM mench.interactions'))[0].n);
    const trip = await pub.writeOne(q, { site, me: ann, text: 'A trip' }), beach = await pub.writeOne(q, { site, me: ann, text: 'Beach' }), page = async (s, me, tag) => { const [p] = await mench.intents(q, { named: tag }, 'p.hashtag'); return p ? { ok: true, root: p.hashtag, intents: [] } : null; };
    const it = make({ pool, q, forms: async () => asks, page, begin: async () => ({ ok: true, root: '*1', intents: [] }) }), list = async me => (await it.mine(me)).map(d => [d.id, d.of, d.title, d.made, d.changed, d.by && d.by.handle]);
    const made = { '*1': { words: 'Which camera?\nThree questions.', form: 'SingleChoice', parts: ['*2', '*3', 'Beach'] }, '*2': { words: 'A small one', form: '', parts: [] }, '*3': { words: 'A big one', form: '', parts: [] } };
    is(await it.mine(ann), [], 'where Mench does not hold these lists there is none'); await assert.rejects(it.keep(site, ann, { root: '*1', made, changes: {} }), /not set up/); for (const h of ['DraftOfATree', 'DraftOfAPart']) H[h] = await entity(h); born.forget();
    const says = async me => (await q(`SELECT coalesce(i.handle, o.handle) AS list, l.num, l.value, l.intent_out AS of, c.entity_creator AS by FROM mench.active_links l JOIN mench.interactions c ON c.id = l.id LEFT JOIN mench.active_entities i ON i.id = l.entity_in AND l.entity_type = ${ID.INCLUDE} LEFT JOIN mench.active_entities o ON o.id = l.entity_out AND l.entity_type <> ${ID.INCLUDE} WHERE $1 IN (l.entity_in, l.entity_out) AND coalesce(i.handle, o.handle) LIKE 'DraftOf%' ORDER BY l.id`, [me.id])).map(r => [r.list, N(r.num), r.value, N(r.of) || 0, N(r.by)]);

    // a new one: each intent of it is a link, and what it leads to that is there is said by its number
    const a = await it.keep(site, ann, { root: '*1', made, changes: {} }, H.AModel), at = await count(); is([a, await list(ann), await list(bo), await it.count(ann), await it.count(bo)], [{ ok: true, id: 1, interactions: 3 }, [[1, '', 'Which camera?', 3, 0, 'AModel']], [], 1, 0], 'for its member alone, and by whom it was drafted');
    is(await says(ann), [['DraftOfATree', 1, '*1\nWhich camera?\nThree questions.\n@' + H.SingleChoice + '\n*2\n*3\n#' + beach.id, 0, H.AModel], ['DraftOfAPart', 1, '*2\nA small one', 0, H.AModel], ['DraftOfAPart', 1, '*3\nA big one', 0, H.AModel]], 'as it stands on Mench');
    is([(await it.builder(site, ann, { draft: 1 })).draft, (await it.builder(site, ann, { draft: 1 })).root], [{ id: 1, of: '', by: { handle: 'AModel', name: 'AModel' }, made, changes: {} }, '*1'], 'and as the builder has it again'); await assert.rejects(it.builder(site, bo, { draft: 1 }), /no more/); n++;
    is([(await it.keep(site, ann, { id: 1, root: '*1', made, changes: {} })).interactions, await count()], [0, at], 'nothing of it is another: nothing is written');
    const more = { ...made, '*1': { ...made['*1'], parts: ['*3', '*4'] }, '*4': { words: 'None', form: '', parts: [] } }; delete more['*2'];
    is([(await it.keep(site, ann, { id: 1, root: '*1', made: more, changes: {} })).interactions, (await it.builder(site, ann, { draft: 1 })).draft.made, (await says(ann)).map(x => x[4])], [3, more, [H.AModel, H.Ann, H.Ann]], 'one link for what was changed, one for what is new, and one taken back: what its member changed is theirs');

    // of a tree that is there: its first intent stands on the list for them, and what is changed of each is the value of a link of its own
    const b = await it.keep(site, ann, { root: trip.hashtag, made: { '*1': { words: 'Hills', form: '', parts: [] } }, changes: { [trip.hashtag]: { form: 'SingleChoice', parts: ['Beach', '*1'] } } }); is([b.id, b.interactions, await list(ann)], [2, 3, [[2, trip.hashtag, '#' + trip.hashtag, 1, 1, undefined], [1, '', 'Which camera?', 3, 0, 'AModel']]], 'the latest first');
    const change = { [trip.hashtag.toLowerCase()]: { hashtag: trip.hashtag, form: 'SingleChoice', parts: ['Beach', '*1'] } }; is([(await it.builder(site, ann, { intent: trip.hashtag })).draft.changes, (await it.builder(site, bo, { intent: trip.hashtag })).draft], [change, undefined], 'it comes with its tree, for whoever drafted it alone');
    await pub.writeOne(q, { site, me: ann, text: 'Sand', hashtag: 'Sand', edit: beach.id }); is((await it.builder(site, ann, { intent: trip.hashtag })).draft.changes[trip.hashtag.toLowerCase()].parts, ['Sand', '*1'], 'a hashtag that was changed is followed');
    await pub.writeOne(q, { site, me: ann, text: 'A long trip', hashtag: trip.hashtag, edit: trip.id }); is((await it.builder(site, ann, { intent: trip.hashtag })).draft.changes[trip.hashtag.toLowerCase()].stale, true, 'the intent was changed since: the builder is told');
    is([(await it.keep(site, ann, { root: trip.hashtag, made: {}, changes: {} })).interactions, (await list(ann)).length], [3, 1], 'as it was again: nothing of it is kept');

    await assert.rejects(it.keep(site, ann, { root: '*1', made: { '*2': { words: 'No first one' } }, changes: {} }), /not readable/); await assert.rejects(it.keep(site, ann, { root: 'NobodyHasThis', made: {}, changes: { NobodyHasThis: { parts: [] } } }), /is not an intent/); n += 2;
    for (const by of [null, { ...ann, viaKey: true }, { ...ann, viaLoop: true }]) { await assert.rejects(it.mine(by), /Sign in/); await assert.rejects(it.keep(site, by, { root: '*1', made, changes: {} }), /Sign in/); await assert.rejects(it.drop(site, by, 1), /Sign in/); } n++;
    is([(await it.drop(site, bo, 1)).interactions, (await it.drop(site, ann, 1)).interactions, await says(ann), await it.count(ann)], [0, 3, [], 0], 'nobody puts away what is another’s, and nothing of it is left standing'); is((await q('SELECT * FROM mench.compare()')).filter(r => N(r.held) !== N(r.same)), []);
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('a tree that is not published yet: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });
