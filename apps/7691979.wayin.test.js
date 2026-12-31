// The way into a home, for whoever cleans it today (apps/7691979.wayin.js). Run: MENCH_TEST_PG=<scratch database> node apps/7691979.wayin.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), make = require('./7691979.wayin'), look = require('./5699954.lookin'), { PmsError } = require('./43017');
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

// Ann runs the homes and gives the cleanings; Bo and Cy clean
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, born = require('../born'), pub = require('../publish'), ID = require('../ids');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const H = {}, E = async (h, id = null, mark = '', name = h) => (H[h] = N((await q('SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + name, id]))[0].id)), under = (up, one, num = null) => q('SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2, p_num => $3)', [H[up] || up, H[one] || one, num]);
    for (const [h, id, mark] of [['Mention', ID.MENTION, '@'], ['EntityInclude', ID.ENTITY_INCLUDE, '+@'], ['IncludesAny', ID.INCLUDES_ANY, ';@']]) { await E(h, id, mark); await under(ID.MENTIONS, id); }
    for (const h of ['todo', 'StartAfter', 'DueDate', 'WayInForACleaner', 'CleanTeam', 'Repairs', 'Loft', 'Flat', 'Ann', 'Bo', 'Cy']) await E(h); await E('Key', null, '', 'Where the key is'); await E('Code', null, '', 'Door code'); await under('WayInForACleaner', 'Code', 1); await under('WayInForACleaner', 'Key', 2);

    const site = { id: 12274 }, me = h => ({ id: H[h], handle: h }), all = [], give = async (who, home, start, due, { team = 'CleanTeam', done } = {}) => { const r = await pub.writeOne(q, { site, me: me('Ann'), text: 'See to ' + home + ' ' + all.length + '\n@todo\n;@' + team + '\n@' + home + (who ? '\n+@' + who : '') }); all.push({ id: r.id, hashtag: r.hashtag, who, start, due, done }); return r.hashtag; };
    let clock = Date.parse('2026-12-31T20:00:00Z'), reading = false; const asked = [], says = { [H.Loft]: { Code: '4471', Key: 'in the box' }, [H.Flat]: { Code: '' } }, zone = { [H.Loft]: 'America/Los_Angeles', [H.Flat]: 'Europe/Paris' };
    const portfolio = { stays: async who => { asked.push(who.id); return reading ? null : { home: id => (says[id] ? id : 0), zone: id => zone[id] || '', teams: ['@CleanTeam @Bo'], stays: [] }; },
      fieldsSay: async (who, id, fields) => ({ title: id === H.Loft ? 'The Loft' : 'The Flat', says: fields.map(f => ({ name: f.name, says: says[id][f.id === H.Code ? 'Code' : 'Key'] })).filter(x => x.says) }) };
    const tasks = { list: async (s, who) => ({ tasks: all.map(t => ({ ...t, forMe: H[t.who] === who.id || undefined })) }) }, way = make({ q, born, portfolio, tasks, memberAs: async id => ({ id }), now: () => clock }), homes = async h => { const r = await way.today(site, me(h)); return r.loading ? 'loading' : r.homes.map(x => [x.home, x.from + '-' + x.until, x.way.map(w => w.name + ': ' + w.says).join(', ')]); };

    const loft = await give('Bo', 'Loft', '2026-12-31 11:00', '2026-12-31 16:00'), LOFT = ['The Loft', '11:00-16:00', 'Door code: 4471, Where the key is: in the box'];
    is([await homes('Bo'), await homes('Cy'), await homes('Ann')], [[LOFT], [], []], 'to whoever has it, and to nobody else'); is([...new Set(asked)], [H.Ann], 'read as whoever gave it'); for (const by of ['viaKey', 'viaLoop']) is((await way.today(site, { ...me('Bo'), [by]: true })).homes, [], by);
    for (const [at, what, why] of [['2026-12-31T07:30:00Z', [], 'the evening before'], ['2026-12-31T08:30:00Z', [LOFT], 'from midnight there'], ['2027-01-01T07:30:00Z', [LOFT], 'until midnight there, though it is tomorrow elsewhere'], ['2027-01-01T08:30:00Z', [], 'the day after, though it was never done']]) { clock = Date.parse(at); is(await homes('Bo'), what, why); }
    clock = Date.parse('2026-12-31T20:00:00Z'); all[0].done = true; is(await homes('Bo'), [], 'not once it is done: the next guest may be in'); all[0].done = false;
    await give('Cy', 'Loft', '2026-12-31', '2026-12-31', { team: 'Repairs' }); is(await homes('Cy'), [], 'a repair is no cleaning'); await give('', 'Loft', '2026-12-31', '2026-12-31'); is(await homes('Cy'), [], 'nor is one that nobody has taken yet theirs');
    await give('Bo', 'Flat', '2026-12-30 11:00', '2026-12-31 16:00'); is(await homes('Bo'), [LOFT, ['The Flat', '-16:00', '']], 'one over two days is told on both'); reading = true; is(await homes('Bo'), 'loading'); reading = false;

    // as an agent looks it up, for whoever asks it
    const acts = look({ portfolio: {}, tasks: {}, calendar: {}, cleans: way, today: async () => '2026-12-31', sleep: async () => {} }).acts, act = acts.find(a => a.key === 'way_in'), ask = (h, home) => act.run({ me: me(h), site }, { home }).then(r => r.rows.map(x => [x.home, x.way_in || x.nothing_written_of_it, x.task]), e => (e instanceof PmsError ? e.message : Promise.reject(e)));
    is(await ask('Bo', 'loft'), [['The Loft', ['Door code: 4471', 'Where the key is: in the box'], '/' + loft]]); is((await ask('Bo', 'the flat'))[0][1], true); is((await ask('Bo')).length, 2);
    assert.match(await ask('Bo', 'Castle'), /no home they clean today.*The Loft, The Flat/); assert.match(await ask('Cy', 'Loft'), /clean no home today/); assert.ok(!/4471/.test(await ask('Cy', 'Loft'))); n += 3;
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('the way into a home: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });
