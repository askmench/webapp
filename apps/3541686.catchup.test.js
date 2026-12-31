// By which ways guests wrote before that was written down (apps/3541686.catchup.js), and how it is noted as a message comes in (apps/3900164.pmsimport.js, cameBy). Run: node apps/3541686.catchup.test.js
// It is asked of a real Mench, a scratch PostgreSQL database named in MENCH_TEST_PG. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), catchUp = require('./3541686.catchup'), ID = require('../ids');
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

(async () => {
  const none = { ids: async () => ({ extra: {}, kind: new Map(), field: new Map() }) }; is(await catchUp({ q: async () => { throw new Error('nothing is asked'); }, pool: null, engine: none }), 0, 'before Mench holds the list there is nothing to do');
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('the ways guests wrote by: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to look through a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Two connections, and four conversations: over the booking site alone, by text later on, by email from its first message, and one where only the host sent a text
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, together = require('../together'), { ENTITY, INTENT, INCLUDE, MENTION, REPLY, LISTED_INTENT: LISTED } = ID;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    const append = async (by, type, o = {}) => N((await q('SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_intent_out => $7, p_value => $8, p_num => $9, p_id => $10) AS id', [ENTITY, by, type, o.ui ?? null, o.uo ?? null, o.pi ?? null, o.po ?? null, o.v ?? null, o.num ?? null, o.id ?? null]))[0].id);
    let at = 0; for (const [type, kind] of [[MENTION, ID.MENTIONS], [REPLY, ID.IDEAS]]) { await append(ENTITY, ENTITY, { v: '@T' + type + '\nx\nA type', id: type }); await append(ENTITY, INCLUDE, { ui: kind, uo: type, id: 900 + at++ }); } await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    const E = {}; for (const h of ['Guesty', 'Hostaway', 'Conversations', 'MessageAt', 'MessagesChannels', 'WrittenByEmail', 'WrittenByText', 'Whatsapp']) E[h] = await append(ENTITY, ENTITY, { v: '@' + h + '\nx\n' + h });
    let second = 1700000000, made = 0; const talk = async (by, ...lines) => { let head = 0; for (const line of lines) { const when = second += 60, id = await append(by, INTENT, { v: '#C' + ++made + '\nA message\n;@' + by + '\n\n[' + line + ']\nHello' }); if (!head) { head = id; await append(by, MENTION, { ui: E.Conversations, pi: id, v: 'print' }); await append(by, MENTION, { ui: E.MessageAt, pi: id, v: when + '.77' }); } else await append(by, REPLY, { pi: id, po: head, num: when }); } return head; };
    const [site, text, mail, host] = [await talk(E.Guesty, '← 2026-12-01 10:00 UTC · Guest, Ann · Airbnb', '→ 2026-12-01 10:01 UTC · Host, Tom · Airbnb'), await talk(E.Guesty, '← 2026-12-01 10:00 UTC · Guest, Bo · Airbnb', '← 2026-12-02 10:00 UTC · Guest, Bo · SMS', '← 2026-12-03 10:00 UTC · Guest, Bo · SMS'), await talk(E.Hostaway, '← 2026-12-01 10:00 UTC · Guest, Cy · Email', '← 2026-12-04 10:00 UTC · Guest, Cy · WhatsApp'), await talk(E.Guesty, '← 2026-12-01 10:00 UTC · Guest, Di · Airbnb', '→ 2026-12-01 10:01 UTC · Host, Tom · SMS')];
    const extra = { messageschannels: E.MessagesChannels, writtenbyemail: E.WrittenByEmail, writtenbytext: E.WrittenByText, whatsapp: E.Whatsapp }, engine = { ids: async () => ({ extra, kind: new Map([['Conversations', E.Conversations]]), field: new Map([['MessageAt', E.MessageAt]]) }) }, nameOf = id => Object.keys(E).find(h => E[h] === N(id));
    const ways = async () => (await q(`SELECT intent_in AS head, entity_in AS way, entity_creator AS by, num FROM mench.active_links WHERE entity_type = ${LISTED} AND entity_out = $1 ORDER BY intent_in, num`, [E.MessagesChannels])).map(r => [N(r.head), nameOf(r.way), nameOf(r.by), N(r.num) - 1700000000]);
    is([await catchUp({ q, pool, engine, many: 2, pause: 0 }), await ways()], [3, [[text, 'WrittenByText', 'Guesty', 240], [mail, 'WrittenByEmail', 'Hostaway', 360], [mail, 'Whatsapp', 'Hostaway', 420]]], 'what the other side wrote by, with the second they first did, in the name of the connection; a booking site is no other way, and what the host sent says nothing');
    is([await catchUp({ q, pool, engine, pause: 0 }), (await ways()).length, site !== host], [0, 3, true], 'and once is enough');

    // as a message comes in: once for each way, whatever comes after
    const { cameBy } = require('./3900164.pmsimport'), came = (head, ...of) => together(pool, run => cameBy(run, extra, ENTITY, E.Guesty, head, new Map(of)));
    is([await came(site, ['sms', second + 1], ['fax', second + 2]), await came(site, ['sms', second + 9]), await came(text, ['sms', second + 9]), (await ways()).filter(x => x[0] === site).map(x => x[1])], [1, 0, 0, ['WrittenByText']]); is((await q('SELECT * FROM mench.compare()')).filter(r => N(r.held) !== N(r.same)), []);
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
