// What a member began to write, kept for them alone (apps/44403.drafts.js). Run: MENCH_TEST_PG=<scratch database> node apps/44403.drafts.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), make = require('./44403.drafts'), { LISTS } = make; let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, born = require('../born'), pub = require('../publish'), ID = require('../ids');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const H = {}; for (const h of ['Ann', 'Bo']) H[h] = N((await q('SELECT mench.append(12274, 12274, 12274, p_value => $1) AS id', ['@' + h + '\n\n' + h]))[0].id);
    const site = { id: 12274 }, ann = { id: H.Ann, handle: 'Ann' }, bo = { id: H.Bo, handle: 'Bo' }, it = make({ pool, q }), list = async me => (await it.drafts(me)).drafts.map(d => [d.for, d.of, d.text, d.options.length]), count = async () => N((await q('SELECT count(*) AS n FROM mench.interactions'))[0].n);
    is(await it.drafts(ann), { ok: true, drafts: [] }, 'where Mench has no @Draft there are none'); await assert.rejects(it.draftSave(site, ann, { text: 'A' }), /not set up/); for (const h of Object.values(LISTS)) await q('SELECT mench.append(12274, 12274, 12274, p_value => $1)', ['@' + h + '\n\n' + h]); born.forget();
    const says = async me => (await q(`SELECT u.handle AS list, l.num, l.value, l.intent_out IS NOT NULL AS about FROM mench.active_links l JOIN mench.active_entities u ON u.id = CASE WHEN l.entity_type = ${ID.INCLUDE} THEN l.entity_in ELSE l.entity_out END WHERE $1 IN (l.entity_in, l.entity_out) AND u.handle LIKE 'Draft%' ORDER BY l.id`, [me.id])).map(r => [r.list, N(r.num), r.value, r.about]);
    const roof = await pub.writeOne(q, { site, me: ann, text: 'Mend the roof' });

    const a = await it.draftSave(site, ann, { text: 'A title\r\nand more' }), at = await count(); is([a.ok, a.interactions, await list(ann), await list(bo)], [true, 1, [['new', '', 'A title\nand more', 0]], []], 'for its writer alone');
    is([(await it.draftSave(site, ann, { id: a.id, text: 'A title\nand more' })).interactions, await count()], [0, at], 'the same words are not written again');
    const b = await it.draftSave(site, ann, { id: a.id, text: 'A title\nand more of it', options: ['Red', '  Blue\n', ''] }); is([b.id, b.interactions, await list(ann), (await it.drafts(ann)).drafts[0].options, await says(ann)], [a.id, 3, [['new', '', 'A title\nand more of it', 2]], ['Red', 'Blue'], [['Draft', 1, 'A title\nand more of it', false], ['DraftAnswer', 1, 'Red', false], ['DraftAnswer', 1, 'Blue', false]]], 'its words in place of the ones before, and a link for each answer');
    is([(await it.draftSave(site, ann, { id: a.id, text: 'A title\nand more of it', options: ['Red', 'Green', 'Blue'] })).interactions, (await it.drafts(ann)).drafts[0].options], [3, ['Red', 'Green', 'Blue']], 'what stands in its place stays, and the rest is written in its order'); is([(await it.draftSave(site, ann, { id: a.id, text: 'A title\nand more of it', options: ['Red', 'Green'] })).interactions, (await it.drafts(ann)).drafts[0].options], [1, ['Red', 'Green']]);
    await it.draftSave(site, ann, { for: 'reply', of: '#' + roof.hashtag, text: 'With what?' }); await it.draftSave(site, ann, { for: 'edit', of: roof.hashtag, text: 'Mend the roof today' }); await it.draftSave(site, ann, { for: 'reply', of: 'NobodyHasThis', text: 'To nobody' }); is((await says(ann)).filter(x => x[3]), [['DraftOfAReply', 2, 'With what?', true], ['DraftOfAChange', 3, 'Mend the roof today', true]], 'the intent itself stands on the list that says what for');
    is(await list(ann), [['new', '', 'To nobody', 0], ['edit', roof.hashtag, 'Mend the roof today', 0], ['reply', roof.hashtag, 'With what?', 0], ['new', '', 'A title\nand more of it', 2]], 'the latest first, each with what it is about');
    is([(await it.draftSave(site, bo, { id: b.id, remove: true })).interactions, (await list(ann)).length], [0, 4], 'nobody puts away what another began'); is([(await it.draftSave(site, ann, { id: b.id, remove: true })).interactions, (await list(ann)).length, (await says(ann)).some(x => x[0] === 'DraftAnswer')], [3, 3, false], 'put away with its answers');
    const c = (await it.drafts(ann)).drafts.find(d => d.for === 'reply'); await it.draftSave(site, ann, { id: c.id, for: 'right', of: roof.hashtag, text: c.text }); is((await it.drafts(ann)).drafts[0], { ...(await it.drafts(ann)).drafts[0], id: c.id, for: 'right', of: roof.hashtag, text: 'With what?' }, 'an answer that says it is not right after all goes onto the other list');
    for (const by of [null, { ...ann, viaKey: true }, { ...ann, viaLoop: true }]) { await assert.rejects(it.drafts(by), /Sign in/); await assert.rejects(it.draftSave(site, by, { text: 'A' }), /Sign in/); } await assert.rejects(it.draftSave(site, ann, { text: ' \n ' }), /Write something/); n++;
    is(N((await q('SELECT count(*) AS n FROM mench.active_intents'))[0].n) - N((await q("SELECT count(*) AS n FROM mench.active_intents WHERE id <= $1", [roof.id]))[0].n), 0, 'none of it is an intent');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('what was begun: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });
