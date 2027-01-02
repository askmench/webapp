'use strict';
// App 3901682 on mench.com: API. What the stores say of an app, and that it goes out only as it was read: on a Mench of its own (MENCH_TEST_PG). What Mench is, in full: https://mench.com/about
const assert = require('assert'), fs = require('fs'), path = require('path'), ID = require('../ids'), make = require('./3901682.stores');
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

(async () => {
  const parts = new Map([[1, 'storepage'], [2, 'storesubtitle'], [3, 'newintheapp'], [4, 'storecategory']]);
  is(make.readStore('Show Sea Homes in the stores\n@1 @90\n@2 Every home,  every guest\n@3 1.0 The first version\n@3 1.1 Photos are sent faster\n@4\n@70 The day\n;@5\nWords of @90.\n\n- One\n@6', parts),
    { site: 90, says: { storesubtitle: 'Every home,  every guest', storecategory: '' }, news: [{ version: '1.0', words: 'The first version' }, { version: '1.1', words: 'Photos are sent faster' }],
      lines: [{ raw: '@70 The day', of: 70, bare: false }, { raw: ';@5', of: 0, bare: true }, { raw: 'Words of @90.', of: 0, bare: false }, { raw: '', of: 0, bare: false }, { raw: '- One', of: 0, bare: false }, { raw: '@6', of: 6, bare: true }] }, 'each line says what it is for');
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('what the stores say: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Ann runs the site Sea and says yes to what the stores say of its app. Bo is a member of it, and no administrator
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, born = require('../born');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); require('../memory').forget();
    const H = {}, E = async (h, id = null, mark = '') => (H[h] = N((await q('SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + h, id]))[0].id)), add = async (by, type, c) => N((await q('SELECT mench.append(12274, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_value => $7, p_replaces => $8) AS id', [by, type, c.ei || null, c.eo || null, c.pi || null, c.po || null, c.v || null, c.was || null]))[0].id);
    for (const [h, id, kind, mark] of [['Mention', ID.MENTION, ID.MENTIONS, '@'], ['ListIntent', ID.LISTED_INTENT, ID.VIEWS, '']]) { if (!(await q('SELECT 1 FROM mench.active_entities WHERE id = $1', [id])).length) await E(h, id, mark); await add(12274, ID.INCLUDE, { ei: kind, eo: id }); }
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`); for (const h of ['StorePage', 'StoreSubtitle', 'StoreKeywords', 'NewInTheApp', 'YesOrNoYes', 'YesOrNoNo', 'Ann', 'Bo', 'Sea', 'Hill', 'Photo', 'Film']) await E(h);
    const store = make({ q, born, byWhom: async () => [12274, H.Ann], files: async ids => new Map(ids.filter(id => [H.Photo, H.Film].includes(id)).map(id => [id, { url: 'https://files.test/' + id }])) }), sea = { id: H.Sea };
    const says = (sub, more = '') => `#SeaInTheStores\nShow Sea in the stores\n@${H.StorePage} @${H.Sea}\n@${H.StoreSubtitle} ${sub}\n@${H.NewInTheApp} 1.0 The first version\n@${H.Photo} Your day\n@${H.Film}\n\nFor everyone who looks after @${H.Sea}.${more}`;
    const write = async (by, v) => { const id = await add(by, ID.INTENT, { v }); await add(by, ID.MENTION, { ei: H.StorePage, pi: id, v: '@' + H.Sea }); return id; }, say = (by, id, what) => add(by, ID.LISTED_INTENT, { ei: by, eo: H[what], pi: id });
    is(await store(sea), { ok: true, page: null }, 'nothing is said yet'); await write(H.Bo, says('Mine')); is(await store(sea), { ok: true, page: null }, 'what anybody else writes says nothing of it');
    const id = await write(H.Ann, says('Every home and guest').replace('SeaInTheStores', 'SeaInStores')); is(await store(sea), { ok: true, page: null, waits: true }, 'nobody has read it yet'); await say(H.Bo, id, 'YesOrNoYes'); is((await store(sea)).waits, true, 'the yes of a member is none');
    const yes = await say(H.Ann, id, 'YesOrNoYes'), { page } = await store(sea); is([page.at, page.says, page.news, page.text, page.pictures, !!Date.parse(page.yes)], ['SeaInStores', { storesubtitle: 'Every home and guest' }, [{ version: '1.0', words: 'The first version' }], 'For everyone who looks after @Sea.', ['https://files.test/' + H.Photo, 'https://files.test/' + H.Film], true], 'with her yes it goes out as it stands'); is(await store({ id: H.Hill }), { ok: true, page: null }, 'and for that site alone');
    const change = async v => add(H.Ann, ID.INTENT, { pi: id, v, was: N((await q('SELECT version FROM mench.active_intents WHERE id = $1', [id]))[0].version) }); await change(says('Every home').replace('SeaInTheStores', 'SeaInStores')); is(await store(sea), { ok: true, page: null, waits: true }, 'one word is changed, and it waits for another yes');
    await add(H.Ann, ID.LISTED_INTENT, { ei: H.Ann, eo: H.YesOrNoYes, pi: id, v: 'Good', was: yes }); is((await store(sea)).page.says.storesubtitle, 'Every home'); const no = await q(`SELECT id FROM mench.active_links WHERE entity_type = ${ID.LISTED_INTENT} AND entity_in = ${H.Ann}`); await add(H.Ann, ID.LISTED_INTENT, { ei: H.Ann, eo: H.YesOrNoNo, pi: id, was: N(no[0].id) }); is((await store(sea)).waits, true, 'a no takes it back');
    await change(says('A subtitle that is far too long for any store').replace('SeaInTheStores', 'SeaInStores')); await say(H.Ann, id, 'YesOrNoYes'); is(await store(sea), { ok: true, page: null, long: { storesubtitle: [45, 30] } }, 'what does not fit goes nowhere, whoever said yes to it');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
