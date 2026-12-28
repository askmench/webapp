// Messages (@Messages): a member's own conversations (3541686.own.js) and what was done between the two sides of one (3541686.actions.js). Run: node apps/3541686.own.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG both are asked of a real ledger too. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const ownOf = require('./3541686.own'), { kept, written, stands, MARK } = ownOf, ID = require('../ids');
let n = 0; const test = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } };

test('a mark says all that was said of a conversation, and is read back as it was', () => {
  const s = { read: 12, done: 9, unread: true, pending: false, starred: true, priority: false, snoozed: Date.parse('2026-12-30T10:00:00Z') };
  assert.match(written(s), /^@\d+ 12, @\d+ 9, @\d+, @\d+, @\d+ 2026-12-30T10:00:00\.000Z$/); assert.deepStrictEqual([kept(written(s)), kept('in messages: read 12, done 9, unread, starred, snoozed 2026-12-30T10:00:00.000Z')], [s, s], 'and as the history of the ledger says it');
  for (const none of ['', null, 'read 5, starred', 'a view with a word of its own']) assert.deepStrictEqual(kept(none), { read: 0, done: 0, unread: false, pending: false, starred: false, priority: false, snoozed: 0 });
});
test('a conversation waits until it is answered or done, and is unread until it was looked at', () => {
  const T = 1e12, none = { ...kept(''), at: 0 }, is = (s, mine, waits, says, why) => { const h = stands({ ...none, ...s }, mine, waits.map(x => (typeof x === 'number' ? { id: x, seen: false } : x)), T); assert.strictEqual([h.pending && 'waits', h.unread && 'unread', h.snoozed && 'snoozed'].filter(Boolean).join(' '), says, why); };
  is({}, 5, [9], 'waits unread', 'they wrote last'); is({}, 9, [5], '', 'the member did'); is({ read: 9, at: 10 }, 5, [9], 'waits', 'read, it goes on waiting'); is({}, 5, [{ id: 9, seen: true }], 'waits', 'seen on a page of its own');
  is({ read: 9, done: 9, at: 10 }, 0, [9], '', 'done'); is({ read: 9, done: 9, at: 10 }, 0, [9, 12], 'waits unread', 'something came after it was done'); is({ read: 9, at: 10 }, 11, [9], '', 'answered, it is done by itself');
  is({ read: 9, done: 9, unread: true, at: 10 }, 0, [], 'waits unread', 'marked unread by hand'); is({ read: 9, done: 9, unread: true, at: 10 }, 11, [], '', 'and answered since'); is({ read: 9, pending: true, at: 10 }, 0, [], 'waits', 'made pending by hand');
  is({ read: 9, snoozed: T + 1000, at: 10 }, 0, [9], 'snoozed'); is({ read: 9, snoozed: T + 1000, at: 10 }, 0, [9, 12], 'waits unread', 'something new ends a snooze'); is({ read: 9, snoozed: T - 1000, at: 10 }, 0, [], 'waits unread', 'a snooze that ran out brings it back'); is({ read: 9, snoozed: T - 1000, at: 10 }, 11, [], '', 'unless it was answered since');
});

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('the conversations of a member: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a ledger)'));
})().catch(e => { console.error(e); process.exit(1); });

// Four members, a space two of them are in, and an AI model
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number;
  const spaces = require('../spaces'), born = require('../born'), given = require('../given'), pub = require('../publish'), { ENTITY, INTENT, INCLUDE, MENTION, REPLY, FOLLOW, LIKE, VOID, INCLUDES_ANY, SEEN_ENTITY, SEEN_INTENT, LISTED_INTENT, PAID, WARNING } = ID;
  // the reading rule as server.js has it
  const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), cut = src.slice(src.indexOf('const LIMITS = ['), src.indexOf('// Who may see a file.'));
  const { GRANTED, LIMITS, OPEN } = new Function('require', 'ID', 'NAMED', 'ALL_OF', cut + '\nreturn { GRANTED, LIMITS, OPEN };')(name => name.endsWith('/spaces') ? spaces : require('.' + name), ID, ID.INCLUDES_ANY, ID.INCLUDES_ALL);
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const append = async (by, type, o = {}) => N((await q(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_intent_out => $7, p_value => $8, p_voids => $9, p_id => $10) AS id`, [ENTITY, by, type, o.ui ?? null, o.uo ?? null, o.pi ?? null, o.po ?? null, o.v ?? null, o.voids ?? null, o.id ?? null]))[0].id);
    let at = 0; for (const [type, kind] of [[MENTION, ID.MENTIONS], [ID.GRANT, ID.MENTIONS], [INCLUDES_ANY, ID.MENTIONS], [ID.INCLUDES_ALL, ID.MENTIONS], [LIKE, ID.MENTIONS], [FOLLOW, ID.FOLLOWS], [REPLY, ID.IDEAS], [WARNING, ID.IDEAS], [PAID, ID.MENTIONS], [SEEN_INTENT, ID.VIEWS]]) { await append(ENTITY, ENTITY, { v: '@T' + type + '\nx\nA type', id: type }); await append(ENTITY, INCLUDE, { ui: kind, uo: type, id: 900 + at++ }); }
    await q(`SELECT setval(pg_get_serial_sequence('mench.chains', 'id'), (SELECT max(id) FROM mench.chains))`);
    const E = {}, entity = async (h, by = ENTITY) => (E[h] = await append(by, ENTITY, { v: '@' + h + '\nx\n' + h })), STATES = require('./3900164.pmsmodel').TASK.states;
    for (const h of ['Site', 'todo', 'DueDate', ...STATES, 'CompletedTasks', 'AgreementSign', 'AIFeatures', 'Loops', 'ToBeErased', 'PMSChanges', 'Hotels', 'Workspaces', 'Workspace', 'PMSCompanyOf', 'PMSConnections', 'SubTeam', 'ClosedTeams', 'Domains', 'ActiveUsers', 'Ann', 'Bo', 'Cy', 'Di', 'Robo']) await entity(h); await entity('Crew', E.Ann);
    for (const s of STATES.slice(2)) await append(ENTITY, INCLUDE, { ui: E.CompletedTasks, uo: E[s] });
    await append(ENTITY, INCLUDE, { ui: E.Workspaces, uo: E.Crew }); await append(E.Ann, INCLUDE, { ui: E.Crew, uo: E.Ann, v: 'admin' }); await append(E.Ann, INCLUDE, { ui: E.Crew, uo: E.Bo, v: 'member' });
    for (const h of ['Ann', 'Bo', 'Cy', 'Di']) await append(ENTITY, INCLUDE, { ui: E.ActiveUsers, uo: E[h] });
    let beat = 0; spaces.use({ q, idsOf: async () => ({ workspaces: E.Workspaces, workspace: E.Workspace, pmscompanyof: E.PMSCompanyOf, pmsconnections: E.PMSConnections, subteam: E.SubTeam, closedteams: E.ClosedTeams }), admins: new Set(), members: async () => [E.ActiveUsers], domains: E.Domains, pulse: async () => String(++beat) });

    // what the server hands the two: a card of an intent, the chats, the lists of what counts and what only shows
    const lists = { ActionsThatCount: ['task', 'mention', 'reply', 'closed', 'handed', 'moved', 'free', 'asks', 'placed', 'erase', 'sides'], ActionsOnlyShown: ['state', 'like', 'follow'] }, muted = new Map(), names = async ids => new Map((await q(`SELECT id, handle, name, '' AS cover FROM mench.entities WHERE id = ANY($1::bigint[])`, [ids])).map(u => [N(u.id), { ...u, id: N(u.id) }]));
    const CARD = 'p.id, p.hashtag, p.creator, p.body', present = async rows => { const who = await names(rows.map(r => N(r.creator))); return rows.map(r => ({ id: N(r.id), hashtag: r.hashtag, author: who.get(N(r.creator)), title: String(r.body).split('\n')[0], text: String(r.body).split('\n').slice(1).join('\n'), files: [], known: [] })); };
    const api = { welcomeFrom: async me => new Set((await q(`SELECT entity_in FROM mench.links WHERE type = ${FOLLOW} AND entity_out = $1`, [me.id])).map(r => N(r.entity_in))), reactionsOf: async () => new Map() }, social = { TYPE: {}, hidden: async me => muted.get(me.id) || new Set() }, made = (key, make) => make();
    const lists$ = require('../ai')({ pool, q, pub, LIMITS, OPEN }).everListed, ai = { apps: async () => [...(E.Route ? [{ id: E.Route, handle: 'Route', name: 'Route', service: { open: true } }] : []), { id: E.Robo, handle: 'Robo', name: 'Robo', service: {} }], everListed: lists$, mine: async () => [{ id: E.Robo }], quietOfAnswers: async () => new Set([E.DueDate]) };
    Object.assign(api, require('./3541686.chats')({ CARD, GRANTED, LIMITS, NAMED: INCLUDES_ANY, OPEN, T: { reply: REPLY }, ai, api, made, pathOf: async () => '', pool, present, q, quiet: String, reach: {}, social, writeTo: async () => '' }));
    const did = require('./3541686.actions')({ q, LIMITS, OPEN, GRANTED, CARD, present, people: names, social, menu: async h => ({ kids: (lists[h] || []).map(key => ({ key })) }), aiSets: () => api.aiSets() });
    let clock = Date.now(); const talks = ownOf({ q, pool, pub, api, actions: did, social, present, CARD, LIMITS, T: {}, now: () => clock }), site = { id: E.Site }, me = h => ({ id: E[h], handle: h, name: h });
    await entity('UnassignedTasks'); await entity('ActionsThatCount');      // from here on a task may stand with nobody, and what is done is told

    // what a member writes: { to: limited to them, in: named in it, task, gives, answers }
    let made$ = 0; const say = async (by, words, { to = [], names: named = [], task = false, gives = [], answers = 0, body = '' } = {}) => { const id = await append(E[by], INTENT, { v: '#P' + ++made$ + '\n' + words + (body ? '\n' + body : '') });
      for (const h of to.length ? [by, ...to] : []) await append(E[by], INCLUDES_ANY, { ui: E[h], pi: id }); for (const h of named) await append(E[by], MENTION, { ui: E[h], pi: id }); if (task) await append(E[by], MENTION, { ui: E.todo, pi: id }); for (const h of gives) await append(E[by], given.TYPES()[0], { ui: E[h], pi: id }); if (answers) await append(E[by], REPLY, { pi: id, po: answers }); return id; };
    const row = async (who, tag) => { talks.forget(); const ix = await talks.index(me(who)), key = tag.map(h => E[h]).sort((a, b) => a - b).join('+'); return ix.byKey.get(key); };
    const how = async (who, ...tag) => { const c = await row(who, tag); return !c ? 'none' : [c.kind, c.request && 'asks', c.waits ? 'waits' : c.snoozed ? 'snoozed' : 'done', !c.read && 'unread'].filter(Boolean).join(' '); };
    const act = async (who, tag, what, more) => { talks.forget(); return talks.act(site, me(who), tag, what, more); };
    const open = async (who, tag, more) => { talks.forget(); return talks.open(site, me(who), tag, more); }, told = async (who, tag, more) => (await open(who, tag, more)).items.map(x => (x.type === 'msg' ? (x.mine ? '> ' : '< ') + (x.title || x.text) : (x.mine ? 'did ' : '') + x.kind + (x.gone ? ' (gone)' : '') + (x.open ? ' (open)' : ''))).join(' | ');
    const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

    // messages
    const hello = await say('Ann', 'Hello Bo', { to: ['Bo'] });
    is([await how('Bo', 'Ann'), await how('Ann', 'Bo'), await how('Cy', 'Ann')], ['people waits unread', 'people done', 'none'], 'what is written waits for whoever it is for, and for nobody else');
    is(await act('Bo', '@Ann', 'read'), true); is(await how('Bo', 'Ann'), 'people waits', 'read, it waits for an answer'); is(await act('Bo', '@Ann', 'read'), false, 'read twice is said once');
    is(await act('Bo', '@Ann', 'unread'), true); is(await how('Bo', 'Ann'), 'people waits unread'); await act('Bo', '@Ann', 'read'); is(await how('Bo', 'Ann'), 'people waits', 'marked unread and read again');
    await act('Bo', '@Ann', 'done'); is(await how('Bo', 'Ann'), 'people done'); await act('Bo', '@Ann', 'unread'); is(await how('Bo', 'Ann'), 'people waits unread', 'a done one marked unread waits again'); await act('Bo', '@Ann', 'done');
    await say('Ann', 'And one more', { to: ['Bo'] }); is(await how('Bo', 'Ann'), 'people waits unread', 'something new after it was done'); await say('Bo', 'Yes', { to: ['Ann'] }); is([await how('Bo', 'Ann'), await how('Ann', 'Bo')], ['people done', 'people waits unread'], 'an answer is done by itself, and waits for the other');
    await act('Ann', '@Bo', 'snooze', { until: clock + 3600000 }); is(await how('Ann', 'Bo'), 'people snoozed'); clock += 7200000; is(await how('Ann', 'Bo'), 'people waits unread', 'a snooze that ran out'); await act('Ann', '@Bo', 'done'); is(await how('Ann', 'Bo'), 'people done');
    await act('Ann', '@Bo', 'star'); await act('Ann', '@Bo', 'priority'); { const c = await row('Ann', ['Bo']), b = await row('Bo', ['Ann']); is([c.starred, c.priority, b.starred, b.priority], [true, true, false, false], 'a mark is the member\'s own'); }
    { const got = await open('Ann', '@Bo'), first = got.items.find(x => x.type === 'msg'); is([got.title, first.lock, first.seen.map(v => v.handle)], ['Bo', { who: ['Bo'], in: [] }, ['Bo']], 'who can read a message, and who looked at it'); assert.ok(first.seen[0].at); }
    is((await q(`SELECT count(*)::int AS n FROM mench.links WHERE type = ${SEEN_ENTITY} AND entity_out = $1 AND ${MARK('value')}`, [E.Bo]))[0].n, 1, 'one mark stands, whatever was marked before');
    is(await act('Cy', '@Ann', 'done'), null, 'there is nothing between them'); await assert.rejects(() => talks.act(site, { ...me('Bo'), viaKey: true }, '@Ann', 'done'), pub.Say);

    // somebody unknown, and a chat of three
    await say('Di', 'You do not know me', { to: ['Cy'] }); is([await how('Cy', 'Di'), await how('Di', 'Cy')], ['people asks done', 'people done'], 'who the member does not follow asks first'); await append(E.Cy, FOLLOW, { ui: E.Di, uo: E.Cy }); is(await how('Cy', 'Di'), 'people waits unread', 'followed, they are no stranger');
    await say('Ann', 'The three of us', { to: ['Bo', 'Cy'] }); is([await how('Bo', 'Ann', 'Cy'), await how('Cy', 'Ann', 'Bo')], ['groups waits unread', 'groups asks done']); await act('Bo', '@Ann+@Cy', 'done'); is([await how('Bo', 'Ann', 'Cy'), await how('Ann', 'Bo', 'Cy')], ['groups done', 'groups done']);
    is((await open('Bo', '@Cy+@Ann')).tag, '@Ann+@Cy', 'one address, in whatever order they are named');

    // what was done: a task waits until it is done, a like and a follow only show
    const gate = await say('Ann', 'Fix the gate', { task: true, gives: ['Bo'] }); is([await how('Bo', 'Ann'), await told('Bo', '@Ann', { only: 'acts' }), await told('Ann', '@Bo', { only: 'acts' })], ['people waits unread', 'placed | task', 'did placed | did task'], 'the same task from either side, after what was done before it');
    await append(E.Bo, LISTED_INTENT, { uo: E[STATES[0]], pi: gate, po: gate }); is(await how('Bo', 'Ann'), 'people done', 'begun, it asks for them no more'); await append(E.Bo, LISTED_INTENT, { uo: E[STATES[2]], pi: gate, po: gate }); is([await how('Ann', 'Bo'), (await told('Ann', '@Bo', { only: 'acts' })).split(' | ').pop()], ['people waits unread', 'closed'], 'whoever wrote it is told that it is done'); await act('Ann', '@Bo', 'done');
    const open$ = await say('Bo', 'A thought for everyone', { body: 'It is a long one.' }); const like = await append(E.Ann, LIKE, { ui: E.Ann, po: open$ }); await append(E.Ann, FOLLOW, { ui: E.Bo, uo: E.Ann });
    is([await how('Bo', 'Ann'), (await told('Bo', '@Ann', { only: 'acts' })).split(' | ').slice(-2)], ['people done', ['like', 'follow']], 'what only shows makes nothing new'); await append(E.Ann, VOID, { voids: like }); is((await told('Bo', '@Ann', { only: 'acts' })).split(' | ').slice(-2), ['like (gone)', 'follow'], 'what was taken back stays, and says so');
    lists.ActionsOnlyShown = ['state', 'follow']; is((await told('Bo', '@Ann', { only: 'acts' })).includes('like'), false, 'what stands in neither list is not shown'); lists.ActionsOnlyShown = ['state', 'like', 'follow'];
    await say('Ann', 'Green would be lovely', { answers: open$ }); { const got = await open('Bo', '@Ann', { only: 'acts' }), x = got.items[got.items.length - 1]; is([x.kind, x.yours.title, x.intent.title, x.lock, got.done], ['reply', 'A thought for everyone', 'Green would be lovely', { open: true }, false], 'an answer anyone can read'); }
    await say('Ann', 'Between me and Di, about Bo', { to: ['Di'], names: ['Bo'] }); is((await told('Bo', '@Ann', { only: 'acts' })).includes('mention'), false, 'what the member may not read is not told of'); await say('Ann', 'Ask Bo', { names: ['Bo'] }); is((await told('Bo', '@Ann', { only: 'acts' })).split(' | ').pop(), 'mention');
    const door = await say('Ann', 'Paint the door', { task: true, gives: ['Bo'] }), due = await append(E.Ann, MENTION, { ui: E.DueDate, pi: door, v: '2026-12-30' }), [his] = await q(`SELECT id FROM mench.links WHERE intent_in = $1 AND entity_in = $2`, [door, E.Bo]); await act('Ann', '@Bo', 'done');
    await append(E.Bo, MENTION, { ui: E.DueDate, pi: door, v: '2026-12-31', voids: due }); await append(E.Bo, given.TYPES()[0], { ui: E.Cy, pi: door, voids: N(his.id) }); { const got = await open('Ann', '@Bo', { only: 'acts' }), [moved, handed] = got.items.slice(-2); is([moved.kind, moved.day, handed.kind, handed.whom.handle, got.done], ['moved', '2026-12-31', 'handed', 'Cy', false], 'another date, and another who does it'); }
    is((await told('Bo', '@Ann', { only: 'acts' })).split(' | ').slice(-3), ['task (gone)', 'did moved', 'did handed'], 'a task that is theirs no more says so');
    await entity('Bobby'); const named = await say('Ann', 'Bobby knows', { names: ['Bobby'] }), [was] = await q(`SELECT id FROM mench.links WHERE intent_in = $1 AND entity_in = $2`, [named, E.Bobby]); await append(E.Ann, MENTION, { ui: E.Bo, pi: named, voids: N(was.id) }); await append(E.Ann, VOID, { voids: E.Bobby });
    is((await open('Bo', '@Ann', { only: 'acts' })).items.filter(x => x.intent && x.intent.title === 'Bobby knows').map(x => [x.kind, x.id]), [['mention', N(was.id)]], 'what a merge carried over is told where it was first told');
    muted.set(E.Bo, new Set([E.Ann])); is((await row('Bo', ['Ann'])).acts.length, 0, 'whoever they muted tells them of nothing'); muted.clear();

    // a space: what is written to it, a task nobody has, who comes in
    await say('Ann', 'Good morning, crew', { to: ['Crew'] }); is([await how('Bo', 'Crew'), await how('Di', 'Crew'), (await open('Bo', '@Crew')).items.map(x => x.title || x.kind)], ['spaces waits unread', 'none', ['placed', 'Good morning, crew']], 'read by whoever is in the space, after how they came to be in it');
    await say('Di', 'Hello from outside', { to: ['Crew'] }); is((await open('Bo', '@Crew')).items.length, 2, 'nobody writes to a space from outside'); await act('Bo', '@Crew', 'done');
    const sweep = await say('Ann', 'Sweep the yard', { task: true, names: ['Crew'] }); is([await how('Bo', 'Crew'), (await told('Bo', '@Crew')).split(' | ').pop(), await how('Bo', 'Ann')], ['spaces waits unread', 'free (open)', 'people waits unread'], 'a task nobody has waits in its space'); await append(E.Bo, given.TYPES()[0], { ui: E.Bo, pi: sweep }); is([await how('Bo', 'Crew'), (await told('Bo', '@Crew')).split(' | ').pop()], ['spaces done', 'free'], 'until somebody takes it');
    await append(E.Cy, INCLUDE, { ui: E.Crew, uo: E.Cy, v: 'join' }); is([await how('Ann', 'Cy'), await told('Ann', '@Cy', { only: 'acts' }), (await told('Ann', '@Crew', { only: 'acts' })).split(' | ').pop(), (await row('Ann', ['Crew'])).waits], ['people waits unread', 'asks (open)', 'asks (open)', false], 'who asks to join shows with them and with the space, and counts once');
    await append(E.Ann, INCLUDE, { ui: E.Crew, uo: E.Cy, v: 'member' }); await q(`DELETE FROM mench.links WHERE entity_out = $1 AND value = 'join'`, [E.Cy]); is([await how('Ann', 'Cy'), await told('Cy', '@Ann', { only: 'acts' }), await told('Cy', '@Crew', { only: 'acts' })], ['people done', 'placed', 'free | did asks | placed'], 'let in, it waits no more');

    // somebody who wrote for a space asks to be erased: whoever runs it is told, until they mark it done or it is taken back
    const gone = await append(E.Bo, INCLUDE, { ui: E.ToBeErased, uo: E.Bo, v: '2027-01-09 @' + E.Crew + ' @' + E.Site }); { const x = (await open('Ann', '@Bo', { only: 'acts' })).items.pop(); is([x.kind, x.day, x.spaces, x.by.handle, await how('Ann', 'Bo')], ['erase', '2027-01-09', ['@Crew'], 'Bo', 'people waits unread'], 'and of the spaces they run alone'); }
    is((await told('Cy', '@Bo')).includes('erase'), false, 'nobody else is'); await act('Ann', '@Bo', 'done'); is(await how('Ann', 'Bo'), 'people done'); await append(E.Bo, VOID, { voids: gone }); is((await told('Ann', '@Bo', { only: 'acts' })).split(' | ').pop(), 'erase (gone)');
    const again = await append(E.Bo, INCLUDE, { ui: E.ToBeErased, uo: E.Bo, v: '2027-01-10 @' + E.Crew }); is(await how('Ann', 'Bo'), 'people waits unread'); await append(E.Bo, VOID, { voids: again }); is(await how('Ann', 'Bo'), 'people done', 'taken back, it asks for nobody');

    // a value they changed was changed at the app too: the connection it goes through asks which stands, in a task of theirs, until they said it
    const which = await say('Ann', 'Which one stands?', { to: ['Ann'], task: true, gives: ['Ann'] }), [w$] = await q('SELECT hashtag FROM mench.intents WHERE id = $1', [which]), both = await require('../ledger').write(q, ENTITY, E.Ann, INCLUDE, { entity_in: E.PMSChanges, entity_out: E.Site, num: 4, value: JSON.stringify({ c: E.Hotels, set: { Title: 'Mine' }, both: { Title: 'Theirs' }, t: w$.hashtag }) });
    { const x = (await open('Ann', '@Hotels', { only: 'acts' })).items.pop(); is([x.kind, x.by.handle, x.intent.title, x.open, await how('Ann', 'Hotels')], ['sides', 'Hotels', 'Which one stands?', true, 'apps waits unread']); }
    is((await told('Bo', '@Hotels').catch(() => 'nothing')) || 'nothing', 'nothing', 'nobody else is told'); await append(E.Ann, VOID, { voids: both }); is([await how('Ann', 'Hotels'), (await open('Ann', '@Hotels', { only: 'acts' })).items.pop().open], ['apps done', undefined], 'answered, it waits no more');

    // an AI model: its answer waits until it was seen, and what it says of itself stands apart from its words
    const ask = await say('Di', 'What is a ledger?', { to: ['Robo'], names: ['Robo'] }); is(await how('Di', 'Robo'), 'ai done'); const answer = await append(E.Robo, INTENT, { v: '#A1\nA list nothing is taken off\nIt only grows.\n@DueDate 12' }); for (const h of ['Di', 'Robo']) await append(E.Robo, INCLUDES_ANY, { ui: E[h], pi: answer }); await append(E.Robo, REPLY, { pi: answer, po: ask });
    is(await how('Di', 'Robo'), 'ai waits unread'); { const x = (await open('Di', '@Robo')).items.pop(); is([x.title, x.text, x.how], ['A list nothing is taken off', 'It only grows.', [['DueDate', 'DueDate', '12']]]); } await append(E.Di, SEEN_INTENT, { ui: E.Di, pi: answer }); is(await how('Di', 'Robo'), 'ai done', 'seen on its own page, it is dealt with');
    // what its lists hold or ever held is the same AI model: what draws for it, and a version that was taken off since. What was asked through a route to it stays with the route
    for (const h of ['RoboVersions', 'RoboImageModels', 'Robo0', 'Robo1', 'RoboDraws', 'Route']) await entity(h); for (const h of ['RoboVersions', 'RoboImageModels']) await append(ENTITY, INCLUDE, { ui: E.Robo, uo: E[h] });
    const off = await append(ENTITY, INCLUDE, { ui: E.RoboVersions, uo: E.Robo0 }); await append(ENTITY, INCLUDE, { ui: E.RoboVersions, uo: E.Robo1, v: 'robo-1' }); await append(ENTITY, INCLUDE, { ui: E.RoboImageModels, uo: E.RoboDraws }); await append(ENTITY, VOID, { voids: off }); await append(E.Route, FOLLOW, { ui: E.Robo1, uo: E.Route, v: 'robo/robo-1' });
    const answers = async (by, words, to) => { const id = await append(E[by], INTENT, { v: '#P' + ++made$ + '\n' + words }); await append(E[by], REPLY, { pi: id, po: to }); return id; };
    const draw = await say('Cy', 'Draw the gate', { names: ['Robo'] }); await answers('RoboDraws', 'A gate, drawn', draw); await answers('Robo0', 'A gate, in words', draw); is([await how('Cy', 'Robo'), await how('Cy', 'RoboDraws'), await how('Cy', 'Robo0'), await told('Cy', '@Robo')], ['ai waits unread', 'none', 'none', '> Draw the gate | < A gate, drawn | < A gate, in words']);
    const via = await say('Bo', 'Which wood?', { names: ['Route'] }), oak = await answers('Robo1', 'Oak', via), why = await say('Bo', 'Why oak?', { answers: oak }); await answers('Robo1', 'It lasts', why); is([await told('Bo', '@Route'), await how('Bo', 'Robo')], ['> Which wood? | < Oak | > Why oak? | < It lasts', 'none']);
    await answers('Robo1', 'Pine', await say('Bo', 'And if I ask both?', { names: ['Route', 'Robo'] })); is([(await told('Bo', '@Robo')), (await told('Bo', '@Route')).split(' | ').pop()], ['> And if I ask both? | < Pine', '> And if I ask both?'], 'where its maker was asked too, the answer is its maker\'s');
    assert.ok(hello);
  } finally { await pool.end(); }
}
