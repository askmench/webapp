// How a conversation stands for somebody, said in one way whoever it is with (apps/3541686.marks.js). Run: node apps/3541686.marks.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG it is written on a real Mench. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), M = require('./3541686.marks'), { LISTS, bare, put, stands, kept, apart, isMark, WAS } = M, ID = require('../ids');
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };
const NOW = Date.parse('2026-12-31T20:00:00Z'), iso = ms => new Date(NOW + ms).toISOString(), HOUR = 3600000, how = (says, mine, waits, now = NOW) => { const s = bare(); for (const [k, value, at, time = iso(0)] of says) put(s, k, value, at, time); const r = stands(s, mine, waits, now); return [r.left.map(x => x.id).join(), r.asleep && 'asleep', r.woke && 'woke', r.hand && 'hand', r.fresh && 'fresh'].filter(Boolean).join(' '); };

// what waits is what came after the member's last message, and after what they said they dealt with
is([how([], 0, [{ id: 5 }, { id: 9 }]), how([], 6, [{ id: 5 }, { id: 9 }]), how([['done', '9', 10]], 0, [{ id: 5 }, { id: 9 }, { id: 12 }]), how([], 12, [{ id: 9 }])], ['5,9', '9', '12', '']);
// a snooze holds until its time comes, or something new does, or it is answered; and what comes back is there to be looked at
const asleep = [['snoozed', iso(HOUR), 20]]; is([how(asleep, 3, [{ id: 9 }]), how(asleep, 3, [{ id: 9 }, { id: 21 }]), how(asleep, 3, [{ id: 9 }], NOW + 2 * HOUR), how(asleep, 22, [], NOW + 2 * HOUR), how([...asleep, ['done', '9', 23]], 3, [{ id: 9 }], NOW + 2 * HOUR)], ['9 asleep', '9,21', '9 woke hand fresh', '', '']);
// made pending by hand: a moment that was past as it was said. It waits, and is not unread; marked unread, it is both, until it is read
is([how([['done', '9', 10], ['snoozed', iso(-1000), 11]], 3, [{ id: 9 }]), how([['read', '0', 30], ['snoozed', iso(-1000), 31]], 3, []), how([['read', '0', 30], ['snoozed', iso(-1000), 31], ['read', '9', 32]], 3, [])], ['hand', 'hand fresh', 'hand']);
is(['starred', 'priority'].map(k => [put(bare(), k, '1', 5)[k], put(bare(), k, '0', 5)[k]]), [[true, false], [true, false]]);

// what one mark said while all of it was one value, and the same said on each list
const SAYS = require('../named')({ read: 'ConversationRead', done: 'MessagesDone', unread: 'MessagesShowUnread', pending: 'MessagesPending', starred: 'MessagesShowStarred', priority: 'MessagesShowPriority', snoozed: 'MessagesSnoozed' }), oldOf = until => [SAYS.say('read', 40), SAYS.say('done', 30), SAYS.starred, SAYS.say('snoozed', until)].join(', '), old = oldOf(iso(HOUR));
is([kept(old), kept(WAS + 'read 7, pending'), kept('Hello'), kept(null)], [{ read: 40, done: 30, unread: false, pending: false, starred: true, priority: false, snoozed: NOW + HOUR }, { read: 7, done: 0, unread: false, pending: true, starred: false, priority: false, snoozed: 0 }, ...Array(2).fill({ read: 0, done: 0, unread: false, pending: false, starred: false, priority: false, snoozed: 0 })]);
is([apart(kept(old), NOW), apart(kept(WAS + 'read 7, unread'), NOW), apart(kept(WAS + 'read 0'), NOW)], [{ read: '40', done: '30', starred: '1', snoozed: iso(HOUR) }, { read: '0', snoozed: iso(0) }, {}]); is([isMark(old), isMark(WAS + 'read 7'), isMark('40'), isMark(null)], [true, true, false, false]);

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('what is said of a conversation: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to write it on a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Ann, with Bo, with Bo and Cy together, and what she said of both before each thing had a list of its own
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, together = require('../together'), { ENTITY, INTENT, INCLUDE, SEEN_ENTITY, SEEN_INTENT, LISTED_INTENT } = ID;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    const append = async (by, type, o = {}) => N((await q('SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_value => $7, p_id => $8) AS id', [ENTITY, by, type, o.ui ?? null, o.uo ?? null, o.pi ?? null, o.v ?? null, o.id ?? null]))[0].id);
    await append(ENTITY, ENTITY, { v: '@Seen\nx\nSeen', id: SEEN_INTENT }); await append(ENTITY, INCLUDE, { ui: ID.VIEWS, uo: SEEN_INTENT, id: 900 }); await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    const E = {}; for (const h of ['Ann', 'Bo', 'Cy', ...Object.values(LISTS)]) E[h] = await append(ENTITY, ENTITY, { v: '@' + h + '\nx\n' + h }); const first = await append(E.Bo, INTENT, { v: '#First\nThe three of us' });
    const idsOf = async (q$, hs) => Object.fromEntries(hs.map(h => [h.toLowerCase(), E[h] || 0])), marks = M({ q, pool, idsOf }), site = { id: ENTITY }, ann = { id: E.Ann }, bo = { id: E.Bo }, one = { key: String(E.Bo), kind: 'people', who: [E.Bo] }, few = { key: E.Bo + '+' + E.Cy, kind: 'groups', who: [E.Bo, E.Cy], first }, rows = [one, few, { key: String(E.Cy), kind: 'people', who: [E.Cy] }];
    const say = (me, c, says, shared) => together(pool, run => marks.say(run, site, me, marks.placeOf(c), says, shared)), of = async (me = ann) => Object.fromEntries([...await marks.of(me, rows)].map(([k, s]) => [k === one.key ? 'one' : k === few.key ? 'few' : k, Object.fromEntries(Object.entries(s).filter(([k, v]) => v && !['over', 'slept', 'wrote', 'unread'].includes(k)))])), links = async () => N((await q('SELECT count(*) AS n FROM mench.active_links'))[0].n);
    is([marks.placeOf(one), marks.placeOf(few), await of()], [{ entity: E.Bo }, { intent: first }, {}], 'nothing said yet');

    // said anew, once: every part on its list, in her name, in the place of what said all of it
    const until = Date.now() + HOUR, soon = new Date(until).toISOString(); await append(E.Ann, SEEN_ENTITY, { ui: E.Bo, uo: E.Ann, v: oldOf(soon) }); await append(E.Ann, SEEN_INTENT, { ui: E.Ann, pi: first, v: WAS + 'read 7, priority' }); await append(E.Ann, SEEN_INTENT, { ui: E.Ann, pi: first });
    is([await marks.anew(ann, rows), await of()], [2, { one: { read: 40, done: 30, starred: true, snoozed: until, ahead: true }, few: { read: 7, priority: true } }]); is([await marks.anew(ann, rows), await M({ q, pool, idsOf }).anew(ann, rows), N((await q(`SELECT count(*) AS n FROM mench.active_links WHERE entity_type = ${SEEN_INTENT}`))[0].n)], [0, 0, 1], 'and that she looked at it stays as it was');
    is([...new Set((await q('SELECT entity_creator FROM mench.interactions WHERE replaces IS NOT NULL')).map(r => N(r.entity_creator)))], [E.Ann]);

    // said from now on: what is said already is not written again, what differs takes its place, and what is said of nothing any more is taken back
    const had = await links(); is([await say(ann, one, { read: '55', starred: '1' }), await say(ann, one, { read: '55' }), await say(ann, few, { snoozed: soon, begun: 'Shall we' }), await links() - had], [1, 0, 2, 2]); is((await of()).few, { read: 7, priority: true, snoozed: until, ahead: true, begun: 'Shall we' });
    is([[...await marks.begun(ann)].map(([k, v]) => [k, v.text]), [...await marks.begun(bo)], [...(await marks.begun(ann, first)).keys()]], [[[first, 'Shall we']], [], [first]], 'what she began to write is hers');
    const writes = async (me, who) => [...await marks.writing(me, who)].map(([k, all]) => [k, all.map(w => [w.who, Math.abs(Date.now() - w.at) < 60000, Object.keys(w).join()])]); is([await writes(bo, [E.Ann, E.Bo]), await writes(ann, [E.Ann, E.Bo]), await writes(bo, [E.Cy])], [[[first, [[E.Ann, true, 'who,at']]]], [], []], 'of whoever else may answer, that she writes, and not what'); is([await say(ann, few, { begun: null }), await say(ann, few, { begun: null }), [...await marks.begun(ann)]], [1, 0, []]);
    // a conversation others say it of too: the newest of all stands, so it is said again, and so is that it says nothing
    is([await say(ann, few, { priority: '1' }, true), await say(ann, few, { priority: '' }, true)], [1, 1]); is((await of()).few.priority, undefined); is(await of(bo), {}, 'and what one says of theirs is no word of another\'s');

    // who read it, when, and how far: of the two of them, of the three, and as it was said before
    await say(bo, { ...one, who: [E.Ann] }, { read: '60' }); await say(bo, few, { read: '8' }); const who = async (c, others) => (await marks.reads(ann, c, others)).map(r => (r.who === E.Ann ? 'Ann ' : 'Bo ') + r.upto).join(', ');
    is([await who(one, [E.Bo]), await who(few, [E.Bo, E.Cy]), await who({ kind: 'groups', who: [E.Bo], first: 0 }, [E.Bo])], ['Ann 40, Ann 40, Ann 55, Bo 60', 'Ann 7, Ann 7, Bo 8', '']);
    const none = M({ q, pool, idsOf: async () => ({}) }); is([await none.of(ann, rows), await together(pool, run => none.say(run, site, ann, { entity: E.Bo }, { read: '1' })), await none.anew(ann, rows)], [new Map(), 0, 0], 'before Mench holds the lists nothing is said'); is((await q('SELECT * FROM mench.compare()')).filter(r => N(r.held) !== N(r.same)), []);
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
