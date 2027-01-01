// A guest's conversation that comes back once the task made of their message is done (apps/3541686.fixed.js). Run: node apps/3541686.fixed.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG it is tried on a real Mench. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), fixedOf = require('./3541686.fixed'), ID = require('../ids');
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

// what still asks: nothing that was finished before somebody wrote since, or said that the conversation is done
{ const done = [{ id: 1, no: 11, at: 100 }, { id: 2, no: 12, at: 200 }], ids = list => list.map(t => t.id); is([ids(fixedOf.asks(done, 50, 0)), ids(fixedOf.asks(done, 150, 0)), ids(fixedOf.asks(done, 50, 100)), ids(fixedOf.asks(done, 200, 0)), ids(fixedOf.asks(done, 50, 200)), ids(fixedOf.asks([], 0, 0))], [[1, 2], [2], [2], [2], [], []]);
  is([ids(fixedOf.near(done, 90, 30)), ids(fixedOf.near([{ id: 3, no: 13, at: 86400 * 31 }], 86400, 30)), ids(fixedOf.near([{ id: 3, no: 13, at: 86400 * 31 - 1 }], 86400, 30))], [[1, 2], [], [3]], 'nor what was finished a month after the last word'); }

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('tasks done for guests: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to try them on a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Ann answers the guests a connection brings in. Bo repairs things
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, { ENTITY, INTENT, INCLUDE, MENTION, REPLY, REMOVAL, INCLUDES_ANY, LISTED_INTENT: LISTED } = ID;
  const mench = require('../interactions'), spaces = require('../spaces'), born = require('../born'), pub = require('../publish'), inboxOf = require('./3541686');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const append = async (by, type, o = {}) => N((await q(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_intent_out => $7, p_value => $8, p_id => $9, p_num => $10, p_replaces => $11) AS id`, [ENTITY, by, type, o.ui ?? null, o.uo ?? null, o.pi ?? null, o.po ?? null, o.v ?? null, o.id ?? null, o.num ?? null, o.replaces ?? null]))[0].id);
    let at = 0, made = 0; for (const [type, kind] of [[MENTION, ID.MENTIONS], [INCLUDES_ANY, ID.MENTIONS], [REPLY, ID.IDEAS]]) { await append(ENTITY, ENTITY, { v: '@T' + type + '\nx\nA type', id: type }); await append(ENTITY, INCLUDE, { ui: kind, uo: type, id: 9000000 + ++at }); }
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    const S = ['Workspaces', 'Workspace', 'PMSCompanyOf', 'PMSConnections', 'SubTeam', 'ClosedTeams', 'OnlyThisTeam', 'OnlyWhoRunsTheTeam', 'OnlyItsPeople', 'WhoRunsReadsMessages'], LISTS = ['ConversationRead', 'PMSConversationDone', 'ConversationStarred', 'ConversationPriority', 'ConversationSnoozed', 'ConversationAssigned', 'ConversationAnswered'], E = {};
    for (const h of [...S, ...LISTS, 'Domains', 'ActiveUsers', 'Guesty', 'Conversations', 'GuestReviews', 'MessageAt', 'Finished', 'Cancelled', 'Ann', 'Bo']) E[h] = await append(ENTITY, ENTITY, { v: '@' + h + '\nx\n' + (h === 'Bo' ? 'Bo Lind' : h) });
    let beat = 0; spaces.use({ q, idsOf: async () => Object.fromEntries(S.map(h => [h.toLowerCase(), E[h]])), admins: new Set(), members: async () => [E.ActiveUsers], domains: E.Domains, pulse: async () => String(++beat) }); await spaces.now();
    const sec = Math.floor(Date.now() / 1000), intent = async (by, title, words) => { const tag = 'P' + ++made; return { tag, id: await append(by, INTENT, { v: '#' + tag + '\n' + title + '\n\n' + words }) }; };
    // a conversation begins with what the guest wrote, so many seconds ago; `says` adds a message to one
    const starts = async (who, words, ago, kind = 'Conversations') => { const c = await intent(E.Guesty, 'Conversation with ' + who, '[← 2026-12-30 10:00 · ' + who + ' · Airbnb]\n' + words); await append(E.Guesty, MENTION, { ui: E[kind], pi: c.id, v: 'x' + made }); await append(E.Guesty, INCLUDES_ANY, { ui: E.Guesty, pi: c.id }); await append(E.Guesty, MENTION, { ui: E.MessageAt, pi: c.id, v: (sec - ago) + '.5' }); return c; };
    const says = async (c, way, words, ago) => { const m = await intent(E.Guesty, 'Message', '[' + way + ' 2026-12-30 10:00 · Somebody · Airbnb]\n' + words); await append(E.Guesty, REPLY, { pi: m.id, po: c.id, num: sec - ago }); return m; };
    const task = async (by, title, m) => { const t = await intent(E[by], title, 'To be done'); await append(E[by], REPLY, { pi: t.id, po: m.id }); return t; }, state = (by, t, on, replaces) => append(E[by], LISTED, { ui: E[by], uo: E[on], pi: t.id, po: t.id, replaces });
    const maya = await starts('Maya', 'The heating is off', 7200), warm = await says(maya, '←', 'And the lamp is broken', 7100), kenji = await starts('Kenji', 'Two towels are missing', 7000), old = await starts('Omar', 'The door sticks', 86400 * 40), stars = await starts('Lea', 'Lovely, but the tap drips', 6900, 'GuestReviews'), sven = await starts('Sven', 'The gate does not close', 6800);
    for (const c of [maya, kenji, sven, old]) await says(c, '→', 'We will have a look', c === old ? 86400 * 39 : 6500);
    const before = await task('Ann', 'Bring Kenji towels', kenji); await state('Bo', before, 'Finished');
    let counts = ['fixed', 'review'], shows = [], hidden = [0]; const engine = { ids: async () => ({ ready: true, done: E.PMSConversationDone, extra: {}, kind: new Map([['Conversations', E.Conversations], ['GuestReviews', E.GuestReviews]]), field: new Map([['MessageAt', E.MessageAt]]) }),
      threadRows: async (run, conns, head) => [{ id: head, at: sec - 7200, blind: true }, ...(await q(`SELECT intent_in AS id, num AS at FROM mench.active_links WHERE intent_out = $1 AND entity_type = ${REPLY} AND num > 1000000000 ORDER BY num, id`, [head])).map(r => ({ id: N(r.id), at: N(r.at), blind: true }))],
      retag: async (run, on$, by, id, on) => { const had = await mench.links(run, { intent_in: id, entity_in: E.PMSConversationDone, entity_type: MENTION }, 'id'); if (on && !had.length) await mench.write(run, on$, by, MENTION, { entity_in: E.PMSConversationDone, intent_in: id }); if (!on) await mench.takeBack(run, on$, by, had.map(l => N(l.id))); return 1; } };
    const ann = { id: E.Ann, handle: 'Ann' }, site = { id: ENTITY }, inbox = inboxOf({ q, pool, pub, engine, idsOf: born.idsOf, pms: { readable: async () => [{ id: E.Guesty, kin: [], handle: 'Guesty', name: 'Guesty', creator: E.Ann }] }, reads: () => 'p.id <> ALL(\'{' + hidden.join() + '}\'::bigint[])',
      actions: () => ({ levels: async () => ({ counts: new Set(counts), shows: new Set(shows), asks: new Set() }), known: async () => ({ sinceAt: 1 }) }) });
    const rows = async (state = 'pending') => (await inbox.list(site, ann, { state })).threads, waits = async () => (await rows()).map(t => t.title.replace('Conversation with ', '')).sort(), lines = async c => (await inbox.thread(site, ann, c.tag)).items.filter(x => x.type === 'act' && x.kind === 'fixed').map(x => [x.by && x.by.name, x.intent.title, x.mine]);

    is(await waits(), ['Lea'], 'all but the review was answered, and Mench does not know the action yet'); E.ActionGuestTaskDone = await append(ENTITY, ENTITY, { v: '@ActionGuestTaskDone\nx\nDone for a Guest' }); await new Promise(r => setTimeout(r, 1100));
    is(await waits(), ['Lea'], 'what was finished before it has the action asks for nobody'); is(await lines(kenji), []);
    const heat = await task('Ann', 'Repair the heating', warm), gate = await task('Ann', 'Call the gate company', sven), tap = await task('Ann', 'Repair the tap', stars), door = await task('Ann', 'Plane the door', old); await state('Bo', heat, 'Working').catch(() => 0); is(await waits(), ['Lea'], 'a task that is not finished asks for nobody');
    // finished: the conversation is pending again, unread, at the top, and says what was done and by whom. One that was called off is not, nor is one of a guest who left a month ago
    const closed = await state('Bo', heat, 'Finished'); for (const t of [tap, door]) await state('Bo', t, 'Finished'); await state('Bo', gate, 'Cancelled'); is(await waits(), ['Lea', 'Maya']); const row = (await rows()).find(t => t.title.includes('Maya'));
    is([row.done, row.read, row.last, (await rows())[0].title], [false, false, { act: { kind: 'fixed', intent: { hashtag: heat.tag, title: 'Repair the heating' }, by: { handle: 'Bo', name: 'Bo Lind' }, said: 'The task is done: Repair the heating' } }, 'Conversation with Maya']);
    is([await lines(maya), (await inbox.thread(site, ann, maya.tag)).done, await lines(old)], [[['Bo Lind', 'Repair the heating', undefined]], false, []]);
    hidden = [heat.id]; is([await waits(), await lines(maya)], [['Lea'], []], 'whoever may not open the task is told nothing of it'); hidden = [0];
    counts = ['review']; is([await waits(), await lines(maya)], [['Lea'], []], 'an action that stands on neither list is not shown'); shows = ['fixed']; is([await waits(), (await lines(maya)).length], [['Lea'], 1], 'and one that is only shown asks for nobody'); counts = ['fixed', 'review']; shows = [];
    // somebody says it is done, in a conversation that was done before. Finished once more, it asks once more
    await inbox.act(site, ann, { thread: maya.tag, do: 'read' }); is([(await rows()).find(t => t.title.includes('Maya')).read, await waits()], [true, ['Lea', 'Maya']], 'read, it still waits'); await engine.retag(q, ENTITY, E.Ann, maya.id, true); is(await waits(), ['Lea', 'Maya'], 'that it was done says nothing of what came after');
    await inbox.mark(site, ann, { thread: maya.tag }); is([await waits(), (await lines(maya)).length, (await rows('done')).find(t => t.title.includes('Maya')).read], [['Lea'], 1, true]); await new Promise(r => setTimeout(r, 1100)); const again = await state('Bo', heat, 'Finished', closed); is(await waits(), ['Lea', 'Maya']);
    // snoozed, it comes back as the task is done. Answered, it is over
    await inbox.act(site, ann, { thread: maya.tag, do: 'snooze', hours: 5 }); is([await waits(), (await rows('snoozed')).length], [['Lea'], 1]); await new Promise(r => setTimeout(r, 1100)); const last = await state('Ann', heat, 'Finished', again); is([await waits(), (await rows('snoozed')).length, await lines(maya)], [['Lea', 'Maya'], 0, [['Ann', 'Repair the heating', true]]]);
    await says(maya, '→', 'The heating works again', sec - Math.floor(Date.now() / 1000) - 5); is(await waits(), ['Lea']); await append(E.Bo, REMOVAL, { replaces: last }); is([await waits(), await lines(maya)], [['Lea'], []], 'and a task that was opened again is not done');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
