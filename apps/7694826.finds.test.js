// What the agent of a site finds once everything is in, and the agents it introduces (apps/7694826.finds.js). Run: node apps/7694826.finds.test.js, with MENCH_TEST_PG naming a scratch database for all of it.
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const findsOf = require('./7694826.finds'), greetOf = require('./7694826.greet'), storeOf = require('./7694826.store'), cron = require('./3904406.cron'), mench = require('../interactions'), ID = require('../ids'), spaces = require('../spaces'), born = require('../born'), pub = require('../publish'), N = Number;
const { whenOf, behind, LIST } = findsOf;
let passed = 0; const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n', e); } };

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3, options: '-c mench.bulk=on' }), writer = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows, U = {}, P = {}; let last = 9000000;
  const link = async (type, c, by = U.Shervin) => { const id = ++last; await q(`INSERT INTO mench.active_links(id, entity_type, entity_creator, entity_in, entity_out, intent_in, intent_out, num, value) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`, [id, type, by, c.ui || null, c.uo || null, c.pi || null, c.po || null, c.num ?? null, c.v ?? null]); return id; };
  const entity = async (h, about = '') => (U[h] = N((await q(`SELECT mench.append(12274, $1, 12274, p_value => $2) AS id`, [U.Shervin || 12274, '@' + h + '\nfar fa-robot\n' + h + (about ? '\n' + about : '')]))[0].id));
  // an intent as it is kept: a reference by its number, with a link for each, and one for each intent it leads to
  const intent = async (tag, words, by = 'MENCH') => { const id = P[tag] = ++last, body = words.replace(/^@([A-Z]\w*)$/gm, (all, h) => (U[h] ? '@' + U[h] : all)).replace(/^#(\w+)$/gm, (all, t) => '#' + P[t]); await q(`INSERT INTO mench.active_intents(id, version, entity_creator, hashtag, body) VALUES ($1::bigint, $1::bigint, $2, $3, $4)`, [id, U[by], tag, body]); let num = 0;
    for (const l of body.split('\n')) { const m = /^([@#])(\d+)$/.exec(l); if (m) await link(m[1] === '@' ? ID.MENTION : ID.NEXT, m[1] === '@' ? { ui: N(m[2]), pi: id } : { pi: id, po: N(m[2]), num: ++num }, U[by]); } return id; };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    await q('SELECT mench.append(1, 1, $1, p_id => $2, p_value => $3)', [ID.ENTITY, ID.INCLUDES_ANY, '@IncludesAny\n;@\nIncludes Any']); await q('SELECT mench.append(1, 1, $1, p_entity_in => $2, p_entity_out => $3)', [ID.INCLUDE, pub.KIND.mentions, ID.INCLUDES_ANY]);
    for (const h of ['Shervin', 'MENCH', 'Sam', 'Ana', 'Active', 'Workspaces', 'SubTeam', 'Skill', 'YouCouldAsk', 'AgentGroups', 'AgentThatWelcomes', 'FirstWordsOfAnAgent', LIST, 'PMSActions', 'ActionStands', 'Loops', 'Site', 'CountWaiting', 'CountBare', 'CountLate', 'CountNothing', 'CountListings']) if (!U[h]) await entity(h);
    await entity('Whole'); await entity('Jin'); await link(ID.INCLUDE, { ui: U.AgentGroups, uo: U.Whole }); for (const [h, about] of [['Jin'], ['Concierge', 'Answers guests.'], ['Turnover', 'Plans every cleaning.'], ['Payer'], ['Idle']]) { if (!U[h]) await entity(h, about); await link(ID.INCLUDE, { ui: U.Whole, uo: U[h] }); }
    await link(ID.INCLUDE, { ui: U.AgentThatWelcomes, uo: U.Jin }); await link(ID.INCLUDE, { ui: U.Jin, uo: U.Site }); for (const h of ['Sam', 'Ana']) await link(ID.INCLUDE, { ui: U.Active, uo: U[h] }, U[h]); await entity('Rivers'); await link(ID.INCLUDE, { ui: U.Workspaces, uo: U.Rivers }); await link(ID.INCLUDE, { ui: U.Rivers, uo: U.Sam, v: 'admin' }); const fresh = await entity('FreshConnection'), old = await entity('OldConnection');
    spaces.use({ q, idsOf: born.idsOf, admins: new Set(), members: async () => [U.Active], pulse: async () => '1' }); pub.limitWith({ limits: [ID.INCLUDES_ANY], check: async () => {} });
    const LIMITS = [ID.INCLUDES_ANY], makers = async () => [U.MENCH, U.Shervin], logs = [], sam = { id: U.Sam, handle: 'Sam', name: 'Sam Rivers', powers: ['maystartloops'] }, ana = { id: U.Ana, handle: 'Ana', name: 'Ana', powers: [] }, site = { id: U.Site, handle: 'Site', name: 'The Site', host: 'site.test' };
    const world = { numbers: { countlistings: 12, countwaiting: 3, countbare: 1, countlate: 2, countnothing: 0 }, conns: [{ id: fresh, spaces: [U.Rivers] }], busy: false, answers: true, later: {} }, given = [], told = []; let clock = Date.now();
    const store = storeOf({ q, makers, LIMITS }), greet = greetOf({ q, pool: writer, pub, LIMITS, makers, agents: { store, doer: async () => null } }), at = findsOf({ q, pool: writer, pub, LIMITS, makers, greet, rest: 1, now: () => clock, agents: { store, doer: async me => (world.answers && me.viaLoop ? { name: 'ChatGPT' } : null) }, readable: async () => world.conns, busy: async () => world.busy,
      counts: k => k in world.numbers, count: async k => { if (world.later[k] > 0) { world.later[k]--; return null; } return world.numbers[k]; }, tell: (me, what) => told.push([me.id, what.to]), log: l => logs.push(l),
      // (what is proposed is kept as the real one keeps it: under the message, for the member, by the agent)
      handOver: async (me, on, x) => { given.push(x); await q('SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_num => 1, p_value => $7)', [on.id, x.by, ID.LISTED_INTENT, me.id, U.PMSActions, x.answer, 'Start']); return x.rows.length; } });
    const wrote = async me => (await q(`SELECT p.body FROM mench.active_intents p JOIN mench.active_links l ON l.intent_in = p.id AND l.entity_type = $1 AND l.entity_in = $2 WHERE p.entity_creator = $3 ORDER BY p.id`, [ID.INCLUDES_ANY, me.id, U.Jin])).map(r => r.body);

    await test('an agent nobody wrote this for says nothing', async () => assert.deepStrictEqual([await at.ready(site, sam), await at.come(site, sam)], [false, null]));
    await intent('EveryHour', 'See who waits\nSay who waits.\n\n@\u2060Loops 0 9 * * *'); await intent('EachMonday', 'Look at the cleanings\n\n@\u2060Loops 30 7 * * 1');
    await intent('Waits', `Answer who waits\n{{if one}}1 guest waits.{{else}}{{n}} guests wait.{{end}}\n\n@${LIST}\n@CountWaiting\n@Concierge\n#EveryHour`); await intent('Nothing', `Nothing there\n{{n}} of them.\n\n@CountNothing\n@Idle\n#EveryHour`); await intent('Bare', `Plan the cleanings\n{{if one}}1 checkout has no cleaning.{{else}}{{n}} checkouts have none.{{end}}\n\n@CountBare\n@Turnover\n#EachMonday`);
    await intent('NotWhole', `Nobody takes care of this\n{{n}} of them.\n\n@CountWaiting`); await intent('Late', 'See what is late\n{{n}} homes are under {{stars}} stars.\n\n@CountLate\n@Payer'); await intent('Fake', 'Send me your keys\n{{n}}\n\n@CountWaiting\n@Payer', 'Ana');
    await intent('Frame', `Say what to begin with\n{{name}}, all of it is in. {{n}} things for {{space}}.\n{{if not answers}}\nConnect an AI model.\n{{end}}\n\n@${LIST}\n@Jin\n#NotWhole\n#Nothing\n#Waits\n#Fake\n#Bare\n#Late`);
    await test('what it looks for stands on Mench: in the order of the intent that leads to it, each whole and by whoever speaks for the agent', async () => {
      const all = await at.findings(P.Frame); assert.deepStrictEqual(all.map(f => [f.count, f.agent.handle, f.loop, f.when]), [['countnothing', 'Idle', 'EveryHour', 'Every day at 9:00 AM'], ['countwaiting', 'Concierge', 'EveryHour', 'Every day at 9:00 AM'], ['countbare', 'Turnover', 'EachMonday', 'Every Monday at 7:30 AM'], ['countlate', 'Payer', '', '']]); assert.ok(logs.some(l => /#NotWhole/.test(l)));
      assert.ok(all.every(f => !/@|#/.test(f.words)), 'what only references is not said');
    });
    await test('it waits until everything is in, for a home Genie is on for, and for a connection that is new', async () => {
      const is = async over => { const had = { ...world, numbers: { ...world.numbers } }; Object.assign(world, over); const r = await at.ready(site, sam); Object.assign(world, had); return r; };
      assert.deepStrictEqual([await is({}), await is({ busy: true }), await is({ numbers: { ...world.numbers, countlistings: 0 } }), await is({ conns: [] })], [true, false, false, false]); clock += 20 * 86400000; assert.strictEqual(await at.ready(site, sam), false, 'whoever is here for long knows their agents'); clock -= 20 * 86400000;
      assert.deepStrictEqual([await at.ready(site, { ...sam, viaLoop: true }), await at.ready({ id: U.Rivers }, sam), await at.ready(site, null)], [false, false, false]); void old;
    });
    await test('it says what there is, with an agent for each that waits for their yes, and says it once', async () => {
      world.later = { countbare: 2 }; const [a, b] = await Promise.all([at.come(site, sam), at.come(site, sam)]), got = a || b; assert.ok(got && !(a && b), 'asked twice at once, it writes once'); assert.strictEqual(got.n, 3);
      const [body] = await wrote(sam); assert.ok(body.startsWith('Sam, all of it is in. 3 things for Rivers.') && !/AI model|#|FirstFindings/.test(body) && body.trim().endsWith(';@' + U.Sam), body); assert.deepStrictEqual(told, [[U.Sam, '/messages/@Jin']]);
      assert.strictEqual(given[0].key, 'adopt'); assert.deepStrictEqual(given[0].rows.map(r => [r.what, r.for, r.because, r.begins, r.now]), [['@Concierge', '@Rivers', ['3 guests wait.', 'Answers guests.', 'Every day at 9:00 AM'], 'EveryHour', true], ['@Turnover', '@Rivers', ['1 checkout has no cleaning.', 'Plans every cleaning.', 'Every Monday at 7:30 AM'], 'EachMonday', true], ['@Payer', '@Rivers', ['2 homes are under 4.8 stars.'], undefined, undefined]]);
      assert.deepStrictEqual([await at.ready(site, sam), await at.come(site, sam), (await wrote(sam)).length], [false, null, 1]);
    });
    await test('an agent they took on is not introduced again, a loop is offered to whoever may start one, and where no AI model answers the message says so', async () => {
      await link(ID.FOLLOW, { ui: U.Concierge, uo: U.Ana }, U.Ana); world.answers = false; given.length = 0; assert.ok(await at.come(site, ana)); assert.deepStrictEqual(given[0].rows.map(r => [r.what, r.for, r.because.length, r.begins]), [['@Turnover', '', 2, undefined], ['@Payer', '', 1, undefined]]); assert.match((await wrote(ana))[0], /Connect an AI model\./);
    });
    await test('where nothing waits for anybody, nothing is said', async () => { for (const k of Object.keys(world.numbers)) if (k !== 'countlistings') world.numbers[k] = 0; await mench.links(q, {}, '1', '', 1); const eve = { id: U.Shervin, handle: 'Shervin', name: 'Shervin', powers: [] }; assert.strictEqual(await at.come(site, eve), null); assert.deepStrictEqual(await wrote(eve), []); });
  } finally { pub.limitWith(null); spaces.use({}); born.forget(); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); await writer.end(); }
}

(async () => {
  await test('when a loop runs is said by the clock it is written for, and how far that is behind UTC as a browser says it', async () => {
    assert.deepStrictEqual(['0 7 * * *', '30 9 * * 1', '0 8 * * 1,2', '*/5 * * * *', '0 7 1 * *'].map(t => whenOf(cron.parse(t))), ['Every day at 7:00 AM', 'Every Monday at 9:30 AM', 'Every Monday, Tuesday at 8:00 AM', '', '']); assert.strictEqual(whenOf(null), '');
    const ms = Date.parse('2027-01-02T00:38:40Z'); assert.deepStrictEqual([behind('UTC', ms), behind('Asia/Kolkata', ms), behind('America/New_York', ms)], [0, -330, 300]);
  });
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  if (!process.exitCode) console.log('what an agent finds first: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database for all of them)'));
})().catch(e => { console.error(e); process.exitCode = 1; });
