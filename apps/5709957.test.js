// How a home gets on a channel (apps/5709957.how.js). Run: node apps/5709957.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG it is written on a real Mench, and read back. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), ID = require('../ids');
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };
// the window of what is missing leads to it: once where it is about one channel, and beside each where it is about one home
const page = fs.readFileSync(path.join(__dirname, '5709957.page.js'), 'utf8'), line = /    const how = [^\n]*/.exec(page)[0], how = new Function('r', 'chOf', 'esc', 'Hx', 'chName', line + '\nreturn how;')({ how: { 30373: 'PublishAHomeOnVrbo' } }, c => ({ id: c === 'Vrbo' ? 30373 : 7 }), x => x, (h, t, x) => t.replace('{}', x), c => c);
is([how('Vrbo'), how('Airbnb')], ['<a class="at" href="/PublishAHomeOnVrbo">How a home gets on Vrbo</a>', '']); assert.ok(/name && how\(name\)/.test(page) && /!name && it\.kind !== 'attention' && how\(it\.name\)/.test(page));

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('channels: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to say it on a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

async function whole(url) {
  const { Pool } = require('pg'), app = require('./6287.layer'), pool = app.track(new Pool({ connectionString: url, max: 2 })), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, born = require('../born'), pub = require('../publish'), { forget } = require('../memory'), again = () => { born.forget(); if (forget) forget(); };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); again();
    const H = {}, E = async (h, id = null, mark = '') => (H[h] = N((await q('SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + h, id]))[0].id));
    for (const [h, id, mark] of [['Mention', ID.MENTION, '@'], ['IncludesAny', ID.INCLUDES_ANY, ';@']]) { await E(h, id, mark); await q('SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2)', [ID.MENTIONS, id]); }
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`); for (const h of ['Ann', 'Vrbo', 'Airbnb', 'Guesty']) await E(h);
    const now = require('./5709957.how')({ q, LIMITS: [ID.INCLUDES_ANY] }), say = text => pub.publish(pool, q, { site: { id: 12274 }, me: { id: H.Ann, handle: 'Ann', name: 'Ann' }, text, language: 'en' });
    is(await now(), {}, 'before Mench holds what they reference'); await E('HowAHomeGetsThere'); again();
    const old = await say('Get on Vrbo, as it was\n\n@HowAHomeGetsThere\n@Vrbo'), vrbo = await say('Get on Vrbo\n\n@HowAHomeGetsThere\n@Vrbo\n@Guesty'); await say('For my people\n\n@HowAHomeGetsThere\n@Airbnb\n;@Ann'); await say('Something else\n\n@Airbnb'); again();
    is([await now(), old.hashtag === vrbo.hashtag], [{ [H.Vrbo]: vrbo.hashtag, [H.Guesty]: vrbo.hashtag }, false], 'the newer of two, and none that is kept from somebody');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
