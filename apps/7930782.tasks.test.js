'use strict';
// App 7930782 on mench.com: Payout Monitor. The tasks that ask for what is overdue: what one says, and, on a Mench of its own (MENCH_TEST_PG), what a loop does with them from day to day. What Mench is, in full: https://mench.com/about
const assert = require('assert'), fs = require('fs'), path = require('path'), ID = require('../ids'), asks = require('./7930782.tasks');
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };
const at = s => Date.parse(s + 'T08:00:00Z'), owed = (h, t, ch, cents, by, more = {}) => ({ h, code: 'HM' + h, t, ch, cents, cur: 'CAD', by, since: at(by) + 864e5, spaces: [], ...more });

// what a task says: how many, how much in each currency, and the longest overdue by name, as they come; nothing a PMS calls a listing is a reference
{ const many = Array.from({ length: 23 }, (_, i) => owed('S' + i, 'Loft ' + i, 1, 1000, '2026-12-01')), words = asks.wordsOf('Airbnb', many, 'https://x/y');
  is([words[0], words.filter(l => l.startsWith('- ')).length, words[4], words[words.length - 3], words[words.length - 1]], ['Collect 23 overdue payouts of Airbnb reservations: CAD 230.00', 20, '- HMS0, Loft 0: CAD 10.00, due by Dec 1, 2026 @S0', 'And 3 more.', 'All of them, with what to do about each: https://x/y']);
  is(asks.wordsOf('Vrbo', [owed('S1', 'The @Ann #1', 1, 124050, '2026-12-17'), owed('S2', 'B', 1, 90000, '2026-12-18', { cur: 'USD' })], 'u').slice(0, 1).concat(asks.wordsOf('Vrbo', [owed('S1', 'The @Ann #1', 1, 124050, '2026-12-17')], 'u').slice(4, 5)), ['Collect 2 overdue payouts of Vrbo reservations: CAD 1,240.50, USD 900.00', '- HMS1, The @\u200bAnn #\u200b1: CAD 1,240.50, due by Dec 17, 2026 @S1']); }
// what stands under its words stays as it is, and a comment of mine above it does not
is(asks.rewritten('Old title\n\nOld words\n- @S1, Loft: 1\n\n@PayoutTasks\n@Airbnb\n+@Cy\n@DueDate 2026-12-31\n;@Homes\n', ['New title', '', 'New words']), 'New title\n\nNew words\n\n@PayoutTasks\n@Airbnb\n+@Cy\n@DueDate 2026-12-31\n;@Homes');

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('payout tasks: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Ann runs the space Homes, with Bo and Cy in it; Di is in none, and has reservations of her own
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, spaces = require('../spaces'), born = require('../born'), pub = require('../publish'), mench = require('../interactions');
  const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), cut = src.slice(src.indexOf('const limits = require('), src.indexOf('// Who may see a file.'));      // the reading rule as server.js has it
  const { GRANTED, LIMITS, OPEN } = new Function('require', 'ID', 'NAMED', 'ALL_OF', cut + '\nreturn { GRANTED, LIMITS, OPEN };')(name => name.endsWith('/spaces') ? spaces : require('.' + name), ID, ID.INCLUDES_ANY, ID.INCLUDES_ALL);
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const H = {}, E = async (h, id = null, mark = '') => (H[h] = N((await q('SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + h, id]))[0].id)), under = (up, one, value = null) => q('SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2, p_value => $3)', [H[up] || up, H[one] || one, value]);
    for (const [h, id, kind, mark] of [['Mention', ID.MENTION, ID.MENTIONS, '@'], ['AdminEntity', ID.GRANT, ID.MENTIONS, '_@'], ['EntityInclude', ID.ENTITY_INCLUDE, ID.MENTIONS, '+@'], ['IncludesAny', ID.INCLUDES_ANY, ID.MENTIONS, ';@'], ['IncludesAll', ID.INCLUDES_ALL, ID.MENTIONS, ':@'], ['LeadsTo', ID.NEXT, ID.IDEAS, '#'], ['Reply', ID.REPLY, ID.IDEAS, '+#']]) { await E(h, id, mark); await under(kind, id); }
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    const STATES = require('./3900164.pmsmodel').TASK.states, SHAPE = ['Workspaces', 'Workspace', 'PMSCompanyOf', 'PMSConnections', 'SubTeam', 'ClosedTeams', 'OnlyThisTeam', 'OnlyWhoRunsTheTeam', 'OnlyItsPeople', 'WhoRunsReadsMessages'];
    for (const h of ['TaskAdministrators', 'todo', 'DueDate', 'StartAfter', ...STATES, 'CompletedTasks', 'ArchivedTasks', 'TimeTracking', 'TimeTracked', 'TimeStarted', 'TimeEnded', 'TaskTerms', 'EstimatedMinutes', 'Listings', ...SHAPE, 'Domains', 'ActiveUsers', 'Loops', 'PayoutTasks', 'Airbnb', 'Vrbo', 'Homes', 'Ann', 'Bo', 'Cy', 'Di', 'S1', 'S2', 'S3', 'S4', 'S5']) await E(h);
    for (const s of STATES.slice(2)) await under('CompletedTasks', s); await under('OnlyWhoRunsTheTeam', 'PayoutTasks'); await under('Workspaces', 'Homes'); await under('Homes', 'Ann', 'admin'); for (const h of ['Bo', 'Cy']) await under('Homes', h, 'member'); for (const h of ['Ann', 'Bo', 'Cy', 'Di']) await under('ActiveUsers', h);
    let beat = 0; spaces.use({ q, idsOf: async () => Object.fromEntries(SHAPE.map(h => [h.toLowerCase(), H[h]])), admins: new Set(), members: async () => [H.ActiveUsers], domains: H.Domains, pulse: async () => String(++beat) });

    // the app Tasks as the server makes it, and what is overdue as a test says it
    const CARD = 'p.id, p.hashtag, p.entity_creator AS creator, p.body, (SELECT c.time FROM mench.interactions c WHERE c.id = p.id) AS time', called = () => new Map(Object.entries(H).map(([h, id]) => [String(id), h])), named = async body => { const by = called(), tags = new Map((await q('SELECT id, hashtag FROM mench.active_intents')).map(p => [String(p.id), p.hashtag])); return String(body).replace(/([@#])(\d+)/g, (all, s, id) => s + ((s === '@' ? by : tags).get(id) || id)); };
    const present = async rows => Promise.all(rows.map(async r => { const [title, ...rest] = (await named(r.body)).split('\n'), by = called().get(String(r.creator)); return { id: N(r.id), hashtag: r.hashtag, title, text: rest.join('\n'), known: [], files: [], author: { handle: by, name: by }, time: r.time }; }));
    const read = async (site, tag) => { const [p] = await q('SELECT id, hashtag, body, entity_creator AS creator FROM mench.active_intents WHERE lower(hashtag) = lower($1)', [tag]); return p ? { id: N(p.id), hashtag: p.hashtag, text: await named(p.body) } : null; };
    const tasks = require('./3897375')({ called: async () => new Map(), pool, q, pub, LIMITS, OPEN, GRANTED, CARD, present, read, source: read, freeHandle: async (run, name) => name + (await run('SELECT count(*)::int AS n FROM mench.interactions'))[0].n, idsOf: born.idsOf, social: { guard: async () => {} }, after: async () => {}, ACTIVE: H.ActiveUsers, members: async () => [H.ActiveUsers], readers: { of: async () => [] } });
    const site = { id: 12274 }, me = h => ({ id: H[h], handle: h, name: h }), CH = [[H.Airbnb, 'Airbnb'], [H.Vrbo, 'Vrbo']]; let late = [], today = '2026-12-20';
    const app = asks({ q, pool, pub, tasks, born, spaces, read, OPEN, LIMITS, GRANTED, lates: async () => late && { today, channels: CH.map(c => c[0]), each: late }, accounts: async list => new Set(list.filter(id => ['Ann', 'Bo', 'Cy', 'Di'].some(h => H[h] === id))), all: async (s, ch) => 'https://mench.example/financials?owed=late&by=' + ch });
    const loopOf = async (who, text) => { const r = await pub.writeOne(q, { site, me: me(who), text }), [p] = await q('SELECT id FROM mench.active_intents WHERE hashtag = $1', [r.hashtag]); return { intent: N(p.id), hashtag: r.hashtag }; }, refs = async l => (await mench.links(q, { intent_in: l.intent, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT entity_in')).map(r => N(r.entity_in));
    const run = async (who, l) => { const r = await app.loopRun(site, me(who), l, await refs(l)); return [r.found.map(x => x.replace(/#\w+/, '#')), r.trouble]; }, open = async h => { const r = await app.open(me(h), new Map(CH)); return [r.tasks.map(t => t.name).sort(), !!r.loop]; }, tagOf = async name => (await app.open(me('Ann'), new Map(CH))).tasks.find(t => t.name === name).h, stands = async tag => (await tasks.one(site, me('Ann'), tag)).state || 'Pending';
    const mine = (...a) => owed(...a, { spaces: [H.Homes] }), text = async tag => (await read(site, tag)).text.split('\n'), says = async tag => (await q('SELECT r.body FROM mench.active_links l JOIN mench.active_intents r ON r.id = l.intent_in JOIN mench.active_intents p ON p.id = l.intent_out WHERE l.entity_type = $1 AND p.hashtag = $2 ORDER BY l.id', [ID.REPLY, tag])).map(r => r.body.split('\n')[0]);

    // a loop that is kept to a space: one task for each channel, of the listings of that space alone, for whom the loop gives them to
    const loop = await loopOf('Ann', 'Ask for what is overdue\n@Loops 0 15 * * *\n@PayoutTasks\n+@Bo\n;@Homes'); is(await open('Ann'), [[], true]);
    late = [mine('S1', 'LOFT-1', H.Airbnb, 100000, '2026-12-10'), mine('S2', 'LOFT-2', H.Airbnb, 25050, '2026-12-15'), mine('S3', 'LOFT-3', H.Vrbo, 40000, '2026-12-12'), owed('S4', 'Elsewhere', H.Airbnb, 70000, '2026-12-01'), mine('S5', 'LOFT-5', 0, 5000, '2026-12-01')];
    is(await run('Ann', loop), [['made #: Collect 2 overdue payouts of Airbnb reservations: CAD 1,250.50', 'made #: Collect 1 overdue payout of Vrbo reservations: CAD 400.00'], []], 'one that no list of Mench calls a channel is in none');
    const air = await tagOf('Airbnb'), vrbo = await tagOf('Vrbo'), whole$ = await text(air);
    is([whole$[0], ...whole$.slice(4)], ['Collect 2 overdue payouts of Airbnb reservations: CAD 1,250.50', '- HMS1, LOFT-1: CAD 1,000.00, due by Dec 10, 2026 @S1', '- HMS2, LOFT-2: CAD 250.50, due by Dec 15, 2026 @S2', '', 'All of them, with what to do about each: https://mench.example/financials?owed=late&by=' + H.Airbnb, '', '@PayoutTasks', '@Airbnb', '@todo', '+@Bo', '@DueDate 2026-12-20', '+#' + loop.hashtag, ';@Homes']);
    // it says what a host is paid: whoever runs the space reads it, and whoever has it, and nobody else of the space
    is([await open('Ann'), await open('Bo'), await open('Cy'), await open('Di')], [[['Airbnb', 'Vrbo'], true], [['Airbnb', 'Vrbo'], true], [[], false], [[], false]]);

    // the next day nothing is written where nothing changed. What did is written anew over the lines of its people and its day, which stay as anybody changed them; and what is all there is finished
    today = '2026-12-21'; is(await run('Ann', loop), [[], []]);
    await pub.publish(pool, q, { site, me: me('Ann'), text: (await text(air)).join('\n').replace('+@Bo', '+@Bo\n+@Cy').replace('2026-12-20', '2026-12-28'), edit: (await read(site, air)).id, trusted: true });
    late = [mine('S2', 'LOFT-2', H.Airbnb, 25050, '2026-12-15')]; is(await run('Ann', loop), [['brought # up to date: Collect 1 overdue payout of Airbnb reservations: CAD 250.50', 'finished #: nothing of Vrbo is overdue any more'], []]);
    is([(await text(air)).slice(4), await stands(air), await stands(vrbo), await says(vrbo)], [['- HMS2, LOFT-2: CAD 250.50, due by Dec 15, 2026 @S2', '', 'All of them, with what to do about each: https://mench.example/financials?owed=late&by=' + H.Airbnb, '', '@PayoutTasks', '@Airbnb', '@todo', '+@Bo', '+@Cy', '@DueDate 2026-12-28', '+#' + loop.hashtag, ';@Homes'], 'Pending', 'Finished', ['Nothing of Vrbo is overdue any more.']]);

    // somebody finished it while one was still to come: it is left alone until another becomes overdue, and then it is the same task again, due that day
    await tasks.setState(site, me('Bo'), { task: air, state: 'Finished' }); is([await run('Ann', loop), await stands(air)], [[[], []], 'Finished']);
    const soon = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10); today = soon; late.push(mine('S1', 'LOFT-1', H.Airbnb, 99900, soon)); is(await run('Ann', loop), [['opened # again: Collect 2 overdue payouts of Airbnb reservations: CAD 1,249.50'], []]);
    is([await stands(air), (await text(air)).filter(l => /DueDate/.test(l)), (await says(air)).pop()], ['Pending', ['@DueDate ' + soon], '1 more payout became overdue since: CAD 999.00.']);
    // one that somebody cancelled is not asked for any more, whatever becomes of it
    await tasks.setState(site, me('Ann'), { task: air, state: 'Cancelled' }); late.push(mine('S4', 'LOFT-4', H.Airbnb, 100, new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10))); is([await run('Ann', loop), await stands(air), await open('Ann')], [[[], []], 'Cancelled', [[], true]]);

    // a loop that names no space asks for all its writer looks after, in tasks only they read; one that names a space they do not run asks for nothing, and so does one whose reservations are still being read
    late = [owed('S4', 'Elsewhere', H.Airbnb, 70000, '2026-12-01')]; const own = await loopOf('Di', 'Ask me\n@Loops 0 15 * * *\n@PayoutTasks\n;@Di'), wrong = await loopOf('Bo', 'Ask us\n@Loops 0 15 * * *\n@PayoutTasks\n;@Homes');
    is([await run('Di', own), await open('Di'), (await open('Ann'))[0]], [[['made #: Collect 1 overdue payout of Airbnb reservations: CAD 700.00'], []], [['Airbnb'], true], []]); is(await run('Bo', wrong), [[], ['@Homes is not a space you run']]);
    late = null; is(await run('Di', own), [[], ['the reservations were still being read: the next run looks again']]);
  } finally { await pool.end(); }
}
