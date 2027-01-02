// Tests for apps/7970506.demo.js: every app of Genie in homes that are made up. Run: node apps/7970506.demo.test.js
// MENCH_TEST_PG: a PostgreSQL database the test may drop, for the whole of it on a real database
'use strict';
const test = require('node:test'), assert = require('node:assert'), crypto = require('crypto'), fs = require('fs'), path = require('path'), is = assert.deepStrictEqual;
const make = require('./7970506.demo'), { reads, rows } = make, url = process.env.MENCH_TEST_PG;
const HOMES = 'The homes\nWords | that are no table.\n\n| Home | City | State | On the map | Time zone | Bedrooms | Guests | A night | Picture |\n|---|---|---|---|---|---|---|---|---|\n| Harbor Loft | Seattle | WA | 47.6, -122.3 | America/Los_Angeles | 1 | 3 | 189 | https://x.example/a.png |\n| No Price | Seattle | WA | 1, 2 | UTC | 1 | 3 | | |\n\n| What is said | Of each |\n|:--|--:|\n| The home | Big windows. |\n| Wifi | On the card. |';
const ASKS = '| When | A guest writes | The team answers |\n|---|---|---|\n| Once booked | | Thank you, {first}! |\n| Before they arrive | May we come early? | From noon. |\n| Some day | Hm? | No. |', THINKS = '| Stars | What they say |\n|---|---|\n| 5 | Spotless. |\n| nine | No. |';

test('what the demo is made of is read out of the tables of three intents, and a line that is not one is passed over', () => {
  is(rows(HOMES).length, 4); const says = reads([HOMES, ASKS, THINKS], { name: 'Demo', since: 5 });
  is(says.homes, [{ name: 'Harbor Loft', city: 'Seattle', state: 'WA', at: [47.6, -122.3], zone: 'America/Los_Angeles', bedrooms: 1, guests: 3, night: 189, picture: 'https://x.example/a.png' }]); is([says.name, says.since, says.lines.home, says.lines.wifi, says.lines.booked, says.lines.rules], ['Demo', 5, 'Big windows.', 'On the card.', 'Thank you, {first}!', '']);
  is(says.asks, [{ when: 'before', says: 'May we come early?', answer: 'From noon.' }]); is(says.thinks, [{ stars: 5, says: 'Spotless.' }]); is(reads([undefined, '', null], {}).homes, []);
});

test('it is made once, opens for whoever comes, changes nothing, and gives everybody back who they were', { skip: !url }, async () => {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows, born = require('../born'), memory = require('../memory'), spaces = require('../spaces'); spaces.stub([]);
  try {
    await pool.query('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await pool.query(fs.readFileSync(path.join(__dirname, '../db', f), 'utf8')); born.forget(); memory.forget();
    const add = async (by, type, c) => Number((await q('SELECT mench.append(2738, $1, $2, p_entity_in => $3, p_entity_out => $4, p_value => $5, p_id => $6) AS id', [by, type, c.ui || null, c.uo || null, c.v || null, c.id || null]))[0].id), entity = (h, id) => add(12274, 12274, { v: '@' + h + '\n\n' + h, id });
    for (const [h, id] of [['MENCH', 2738], ['Shervin', 1], ['Ana', 7], ['GenieSite', 555], ['ActiveMembers', 4430]]) if (!(await q('SELECT 1 FROM mench.active_entities WHERE id = $1', [id])).length) await entity(h, id);
    await pool.query(`SELECT setval('mench.interactions_id_seq', 50000)`); const at = {}; for (const h of ['GenieDemo', 'KeyActions', 'MayLogInAs', 'SignedOutEverywhere']) at[h] = await entity(h); await add(1, 4230, { ui: at.KeyActions, uo: at.MayLogInAs }); born.forget(); memory.forget();
    for (const [tag, v] of [['HomesThatAreMadeUp', HOMES], ['WhatMadeUpGuestsWrite', ASKS], ['WhatMadeUpGuestsThink', THINKS]]) await add(1, require('../ids').INTENT, { v: '#' + tag + '\n' + v });
    const key = crypto.randomBytes(32), sign = async t => crypto.createHmac('sha256', key).update(t).digest('base64url'), admins = new Set([1]), session = require('./4269.session')({ admins, kept: q, pool, q, sign }), GENIE = { id: 555, host: 'genie.example', homeKind: 'genie' }, HOME = { id: 2738, host: 'mench.com', homeKind: '' }, done = [];
    const list = [{ h: 'HarborLoft', genie: null }], demo = make({ pool, q, pub: { Say: Error, Refuse: Error }, session, sign, freeHandle: async (run, name) => name.replace(/\W/g, ''), site: async id => (id === 555 ? GENIE : HOME), member: async id => ({ id, handle: 'GenieVisitor' }), log: () => {}, homes: async () => list, genie: async (s, me, b) => done.push(['genie', me.id, b]),
      act: async (s, me, b) => { done.push(['space', s.id, b.do]); return { ok: true, handle: 'DemoHomes', id: 9 }; }, connect: async (s, me, b) => { const r = await demo.fetch('https://open-api.guesty.com/oauth2/token', { method: 'POST', body: new URLSearchParams({ client_id: b.values.ClientID, client_secret: b.values.ClientSecret }) }); done.push(['connect', s.id, b.spaces, r.status]); return { ok: true, connection: 'Guesty1' }; } });
    const boss = { id: 1, admin: true, handle: 'Shervin' }, find = async h => (h === '@GenieSite' ? GENIE : HOME), none = { headers: {} }, cookies = list => Object.fromEntries(list.map(c => [c.split('=')[0], c.split(';')[0].slice(c.indexOf('=') + 1)])), as = c => ({ headers: { cookie: Object.entries(c).filter(([, v]) => v).map(([k, v]) => k + '=' + v).join('; ') } }), who = async r => ((await session.who(r, GENIE)) || {}).id || 0;

    is(await demo.opens(none, GENIE), null, 'before it is made, the address opens nothing'); await assert.rejects(demo.begin({ id: 7, handle: 'Ana' }, { site: '@GenieSite' }, find)); await assert.rejects(demo.begin(boss, { site: '@Mench' }, find), 'nor on a site that shows something else');
    const r = await demo.begin(boss, { site: '@GenieSite' }, find); is([r.ok, r.space, r.connection], [true, 'DemoHomes', 'Guesty1']); is(done.map(x => x.slice(0, 2).concat(x.slice(3))), [['space', 555], ['connect', 555, 200]]); is([await demo.is(r.account), await demo.lets(r.account), await demo.lets(1)], [true, true, true]); is([await demo.is(1), await demo.is(0)], [false, false]);
    is(await demo.begin(boss, {}, find), { ok: true, on: 1 }, 'asked again, Genie looks after its homes'); is(done.pop(), ['genie', r.account, { on: true, listings: ['HarborLoft'] }]);

    is(await demo.opens(none, HOME), null); const first = cookies(await demo.opens(none, GENIE)); is([await who(as(first)), first.mench_own], [r.account, '']); assert.match((await demo.opens(none, GENIE))[0], /HttpOnly; Secure; SameSite=Lax; Max-Age=2592000$/);
    const ana = { mench_session: (await session.begin(7, GENIE)).split(';')[0].slice(14) }, seen = cookies(await demo.opens(as(ana), GENIE)); is([await who(as(seen)), seen.mench_own === ana.mench_session], [r.account, true], 'whoever was signed in looks at it too, and their own session waits');
    const again = cookies(await demo.opens(as(seen), GENIE)); is(again.mench_own, ana.mench_session, 'opened twice, it waits still'); is(await who(as(cookies(await demo.leaves(as(again))))), 7); is(await who(as(cookies(await demo.leaves(as(first))))), 0);
    is([await demo.leaves(as(ana)), await demo.leaves(none)], [null, null], 'somebody who is not in it is signed out by nothing here'); is(await demo.leaves(as({ ...ana, mench_own: seen.mench_own })), null, 'nor is an old session of theirs brought back');
    is(await demo.shut({ id: r.account }, '/api/logout', true), '');

    const it = { id: r.account }; is(await demo.shut(it, '/api/today', false), ''); assert.ok(await demo.shut(it, '/api/intents', true)); assert.ok(await demo.shut(it, '/api/export.json', false)); is([await demo.shut({ id: 7 }, '/api/intents', true), await demo.shut(null, '/api/intents', true)], ['', '']);
    const [link] = await q('SELECT id FROM mench.active_links WHERE entity_in = $1', [at.GenieDemo]); await require('../interactions').takeBack((sql, args) => q(sql, args), 2738, 1, [link.id]).catch(() => q('SELECT mench.append(2738, 1, $1, p_replaces => $2)', [require('../ids').REMOVAL, link.id])); memory.forget(); is([await demo.is(r.account), await demo.lets(r.account), await demo.lets(7), await demo.opens(none, GENIE)], [true, false, true, null], 'taken out of its list, it opens for nobody, and is let in no more');
  } finally { await pool.end(); }
});
