// App 3897375 on mench.com: Tasks (@tasks). When it is said that a task is free, to whom, and in which words. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { dueSince, calls, when } = require('./3897375.free'), spaces = require('../spaces'), zones = require('../zones');
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

// when: so many hours before it starts, and once more; from its start on, before it is due
{ const t = { start: '2026-12-31 11:00', due: '2026-12-31 16:00' }, at = (now, x = t, hours = [24, 3]) => { const s = dueSince(x, now, hours); return s === null ? null : new Date(s * 60000).toISOString().slice(0, 16).replace('T', ' '); };
  is([at('2026-12-30 10:59'), at('2026-12-30 11:00'), at('2026-12-31 07:59'), at('2026-12-31 08:00'), at('2026-12-31 10:59')], [null, '2026-12-30 11:00', '2026-12-30 11:00', '2026-12-31 08:00', '2026-12-31 08:00']);
  is([at('2026-12-31 11:00'), at('2026-12-31 13:00'), at('2026-12-31 16:00'), at('2027-01-05 09:00')], ['2026-12-30 16:00', '2026-12-31 13:00', null, null], 'begun with nobody on it, the hour it is due counts; past that, nobody is told any more');
  is([at('2026-12-31 08:00', { due: '2027-01-01' }), at('2026-12-31 07:59', { due: '2027-01-01' }), at('2027-01-01 08:00', { due: '2027-01-01' }), at('2027-01-01 09:00', {})], ['2026-12-31 08:00', null, null, null], 'a day with no hour begins with the hour members are told from'); is(at('2026-12-31 08:00', t, [48]), '2026-12-29 11:00'); }
// what it is called outside Mench: a guest is no part of it
is([calls('2.5h CLEAN LOFT-5 Ada Lovelace', { stay: true, home: 'LOFT-5' }), calls('2.5h CLEAN  loft-5 Ada', { stay: true, home: 'LOFT-5' }), calls('Ada checks out', { stay: true, home: 'LOFT-5' }), calls('Ada checks out', { stay: true }), calls('Mend the roof', { home: 'LOFT-5' })], ['2.5h CLEAN LOFT-5', '2.5h CLEAN loft-5', 'LOFT-5', '', 'Mend the roof']);
is([when({ start: '2026-12-31 11:00', due: '2026-12-31 16:00' }), when({ start: '2026-12-30 11:00', due: '2026-12-31 16:00' }), when({ due: '2026-12-31' }), when({ start: '2026-12-31 09:30' }), when({})], ['Thursday, December 31, 11:00 to 16:00', 'Wednesday, December 30, 11:00 to Thursday, December 31, 16:00', 'due Thursday, December 31', 'from Thursday, December 31, 09:30', '']);

(async () => {
  // a site with an agent (1), its team (2), and the crew under it (3): Ann runs the crew, Bo and Cy are in it, Di is in the team above. 9 is a space of no site
  spaces.stub([{ id: 1, handle: 'Site', site: true, people: { 10: 'admin' } }, { id: 2, handle: 'Team', up: 1, people: { 14: 'member' } }, { id: 3, handle: 'Crew', name: 'Crew', up: 2, people: { 11: 'admin', 12: 'member', 13: 'member' } }, { id: 9, handle: 'Far', people: { 11: 'admin', 12: 'member' } }]);
  zones.stub({ site: 'UTC', own: { 3: 'America/Los_Angeles' }, up: { 3: 2, 2: 1 } });
  const mail = [], rang = [], said = [], wrote = [], as = [], told = new Map(); let clock = 0, list = [], homes = [];
  const set = t => { clock = Date.parse(t); }, task = (id, space, more) => ({ id, hashtag: 'T' + id, title: 'Task ' + id, space: { handle: space }, start: '2026-12-31 11:00', due: '2026-12-31 16:00', ...more });
  const q = async (sql, args) => /max\(/.test(sql) ? [...told].filter(([id]) => list.some(t => t.id === id)).map(([id, time]) => ({ id, time: new Date(time) })) : /AS home/.test(sql) ? homes : /jsonb_to_recordset/.test(sql) ? (JSON.parse(args[2]).forEach(c => { wrote.push([args[1], c.entity_out, c.intent_in, c.value]); told.set(c.intent_in, clock); }), [{ ids: [1] }]) : [];
  const free = require('./3897375.free')({ q, pool: { connect: async () => ({ query: async (sql, args) => ({ rows: await q(sql, args) }), release: () => {} }) }, idsOf: async () => ({ toldnobodyhasit: 70, whensomebodystepsoffatask: 71, listings: 72, reservations: 73 }),
    tasks: { free: async (places, { only }) => list.filter(t => (only ? t.id === only : true) && places.map(id => spaces.held().byId.get(id).handle).includes(t.space.handle)), comment: async (site, me, body, ours) => { said.push([site.id, me.handle, body.task, body.text, ours]); } },
    agentOn: async ({ id }) => (id === 1 ? { id: 50, handle: 'Genie', name: 'Genie' } : null), siteOf: async id => ({ id, host: 'crew.example' }), email: async (id, m) => { if (id === 13) return 'kind'; mail.push([id, m.subject, m.text, m.site.host]); return ''; }, tell: async (id, m) => { rang.push([id, m.title, m.body, m.to]); },
    called: async (me, rows) => new Map(rows.map(r => [r.id, me.id === 11 ? 'LOFT-5' : ''])), as: (id, work) => { as.push(id); return work(); }, at: async tag => '/tasks' + (tag ? '/' + tag : ''), now: () => clock });
  const empty = () => { for (const l of [mail, rang, said, wrote, as]) l.length = 0; };

  // somebody stepped off: at once, whatever the hour, everybody in the space but them, and the task itself
  set('2026-12-31T06:00:00Z'); list = [task(1, 'Crew', { title: '2h CLEAN LOFT-5 Ada Lovelace' })]; homes = [{ task: 1, id: 80, handle: 'L80', name: 'L80', home: true }, { task: 1, id: 81, handle: 'R81', name: 'R81', home: false }];
  is(await free.stepped({ id: 12, handle: 'Bo', name: 'Bo Reed' }, 1), 'Crew'); is([mail.map(m => [m[0], m[1], m[3]]), rang.map(r => r[0]), wrote], [[[11, 'Bo Reed stepped off 2h CLEAN LOFT-5', 'crew.example']], [11, 13], [[50, 70, 1, '@71']]], 'who stopped such emails gets none, and their phone rings still');
  is(mail[0][2], 'Bo Reed stepped off this task, and nobody in Crew has it now:\n\n2h CLEAN LOFT-5\nThursday, December 31, 11:00 to 16:00\nhttps://crew.example/tasks/T1\n\nIf you can do it, open it and press Take it. Whoever is first has it.\n\nGenie'); is(rang[0].slice(1), ['Bo Reed stepped off a task', '2h CLEAN LOFT-5\nThursday, December 31, 11:00 to 16:00', '/tasks/T1']);
  is(said, [[1, 'Genie', 'T1', 'Bo Reed stepped off, so nobody has this now. Whoever in Crew takes it first has it.', true]]); is(as, [11], 'read as somebody of the space: whoever stepped off may not be in it'); empty();
  is([await free.stepped({ id: 12, handle: 'Bo' }, 2), (list = [task(3, 'Far')], await free.stepped({ id: 12, handle: 'Bo' }, 3)), mail.length + said.length], ['', '', 0], 'nothing is said where somebody has it still, nor in a space of no site with an agent');

  // what starts soon: not at night, all of a space in one go, once for each of the hours, and again only when the next one comes
  told.clear(); homes = []; list = [task(1, 'Crew'), task(2, 'Crew', { start: '2026-12-31 10:00' }), task(3, 'Far'), task(4, 'Crew', { start: '2027-01-04 11:00', due: '2027-01-04 16:00' })];
  set('2026-12-31T06:00:00Z'); is([await free.look(), mail.length], ['', 0], 'ten in the evening there'); set('2026-12-31T16:00:00Z'); is(await free.look(), 'told Crew of 2 tasks that nobody has taken');
  is([mail.map(m => [m[0], m[1]]), rang.map(r => r.slice(0, 2)), wrote.map(w => w.slice(2))], [[[11, '2 tasks in Crew that nobody has taken yet'], [12, '2 tasks in Crew that nobody has taken yet']], [11, 12, 13].map(id => [id, '2 tasks nobody has taken yet']), [[2, null], [1, null]]], 'eight in the morning: the first to start stands first');
  is(mail[0][2].split('\n').filter(l => /^(Nobody|Task|https|If)/.test(l)), ['Nobody in Crew has taken these tasks yet:', 'Task 2', 'https://crew.example/tasks/T2', 'Task 1', 'https://crew.example/tasks/T1', 'If you can do one, open it and press Take it. Whoever is first has it.']); is(said.length, 0); empty();
  is(await free.look(), '', 'once is enough'); set('2026-12-31T20:30:00Z'); list = [list[0]]; is([await free.look(), mail.length], ['', 0]); set('2026-12-31T21:00:00Z'); await free.look(); is(mail.map(m => m[1]), Array(2).fill('Nobody has taken Task 1 yet'), 'begun with nobody on it, and due in three hours');
  empty(); set('2027-01-01T00:00:00Z'); is([await free.look(), mail.length], ['', 0], 'past the hour it was due nobody is told any more');
  spaces.stub([]); zones.stub(); console.log('a task nobody has: ' + n + ' tests passed');
})().catch(e => { console.error('FAILED: a task nobody has\n', e); process.exit(1); });
