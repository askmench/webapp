// apps/5707369.a2aout.js: an intent that names an agent its writer connected is sent to that agent, and the answer is an intent.
// Against a pretend Mench and a pretend agent: no database, no network.
'use strict';
const assert = require('assert'), { fits, writes } = require('../tools/standin');
const make = require('./5707369.a2aout');
const { outgoing, shapeOf, STATE, RECORD, MOST } = make, ASKED = make.asked();
const { PmsError } = require('./43017');
const guardRules = require('./5706500');
let passed = 0; const waits = [];
const test = (name, fn) => waits.push((async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } })());
const until = async (cond, ms = 400) => { for (let t = 0; t < ms; t += 2) { if (await cond()) return true; await new Promise(r => setTimeout(r, 2)); } return false; };

test('what is sent is the intent as a reader reads it, without the agent\'s own mention and without a line that only references something', () => {
  assert.strictEqual(outgoing('Which flights go to Lisbon?\n@TripDesk', 'TripDesk'), 'Which flights go to Lisbon?');
  assert.strictEqual(outgoing('@TripDesk, find me a flight\nto Lisbon', 'TripDesk'), 'find me a flight\nto Lisbon');
  assert.strictEqual(outgoing('@tripdesk: find me a flight', 'TripDesk'), 'find me a flight', 'whatever its case');
  assert.strictEqual(outgoing('Could @TripDesk find me a flight?', 'TripDesk'), 'Could find me a flight?');
  assert.strictEqual(outgoing('Ask @TripDeskTwo and @Maria\n@TripDesk', 'TripDesk'), 'Ask @TripDeskTwo and @Maria', 'another entity is left as written, and so is a longer handle');
  assert.strictEqual(outgoing('And in April?\n+#FlightsToLisbon\n@Claude\n#Notes', 'TripDesk'), 'And in April?', 'the reply to the answer it answers, and whatever else is only named, are not words');
  assert.strictEqual(outgoing('@Maria please check the boiler\n@TripDesk', 'TripDesk'), '@Maria please check the boiler', 'a line that says something is kept, whoever it begins with');
  assert.strictEqual(outgoing('One\r\n\r\n\r\n\r\nTwo  \n@TripDesk', 'TripDesk'), 'One\n\nTwo');
  assert.strictEqual(outgoing('@TripDesk', 'TripDesk'), '');
});
test('an agent\'s words become an intent: a short first line is its title, without the marks of a heading; otherwise it is titled by who answered', () => {
  assert.deepStrictEqual(shapeOf('## Flights to Lisbon\n\nThree leave in March.\n\n\n\n### Prices\nFrom 320 EUR.', 'Trip Desk'), { title: 'Flights to Lisbon', body: 'Three leave in March.\n\nPrices\nFrom 320 EUR.' });
  assert.deepStrictEqual(shapeOf('**Flights**\nThree.', 'Trip Desk'), { title: 'Flights', body: 'Three.' });
  assert.deepStrictEqual(shapeOf('Lisbon.', 'Trip Desk'), { title: 'Trip Desk answered', body: 'Lisbon.' }, 'one line is the words, not a title');
  const long = 'This first line goes on and on, far past what a title holds, because the agent wrote a whole paragraph and never a heading at all.';
  assert.deepStrictEqual(shapeOf(long + '\nMore.', '@Trip #Desk'), { title: 'Trip Desk answered', body: long + '\nMore.' });
  assert.ok(MOST.title < long.length);
});

// A pretend Mench and a pretend agent. `agent.next` is what the agent answers a send with; `agent.later` what each look at a task finds.
function world({ perm = 'write', never = [], mask = false, neverAnswer = [], keep = [], body = 'Which flights go to Lisbon?\n@TripDesk', replies = [], level = 0, named = '' } = {}) {
  let nextId = 9000, clock = 1765400000000;
  const TYPE = 700, CONTEXT = 701, MASKED = 702, CONN = { id: 52, handle: 'TripDesk', name: 'Trip Desk', creator: 1 };
  const intents = new Map([[100, { id: 100, hashtag: 'WhichFlights', body, creator: 1 }]]), links = [], published = [], failed = [], logs = [], sent = [], looked = [];
  for (const r of replies) intents.set(r.id, { id: r.id, hashtag: 'A' + r.id, body: 'An answer', creator: r.creator });
  const agent = { next: null, later: [], fail: null };
  const client = { send: async (words, at) => { sent.push({ words, at }); if (agent.fail) throw agent.fail; return agent.next; }, task: async id => { looked.push(id); const t = agent.later.shift(); if (t instanceof Error) throw t; return t || { kind: 'task', id, context: 'ctx-1', state: 'working', text: '', says: '', over: false }; } };
  const adapter = { born: 'A2AAgent', asked: 'PMSAgentSkills' };
  const toldFor = [], told = async (who, p, how) => { toldFor.push(how); if (named instanceof Error) throw named; return named; };
  const pms = { reach: async id => (id === CONN.id ? { conn: CONN, own: { id: 2738 } } : null), adapterOf: () => adapter, permOf: async () => perm, toldOf: async () => level, clientFor: async () => client };
  const idsOf = async (q, borns) => Object.fromEntries(borns.map(b => [b, b === 'a2aasked' ? TYPE : b === 'a2acontext' ? CONTEXT : b === 'a2amasked' ? MASKED : b === 'a2aagent' ? 60 : 0]));
  const pub = { Say: class Say extends Error {}, types: async () => ({ kinds: [{ key: 'mentions', types: [{ id: 31835 }] }] }), lookup: async () => ({}), named: b => b, intentTag: head => ({ base: String(head).split('\n')[0].replace(/[^A-Za-z0-9]/g, '') }), freeTag: async (q, base) => base,
    publish: async (pool, q, { me, text, hashtag }) => { const id = ++nextId; intents.set(id, { id, hashtag: hashtag || 'R' + id, body: text, creator: me.id }); published.push({ id, hashtag: hashtag || 'R' + id, by: me.id, text }); links.push({ id: ++nextId, kind: 'reply', intent_in: id, intent_out: 100, time: new Date(clock) }); return { id, hashtag: hashtag || 'R' + id }; } };
  const q = async (sql, args) => {
    if (/SELECT DISTINCT entity_in FROM mench\.active_links l WHERE l\.intent_in = \$1/.test(sql)) return /@TripDesk/i.test(intents.get(args[0]).body) ? [{ entity_in: CONN.id }] : [];
    if (/SELECT DISTINCT p\.id, p\.entity_creator AS creator FROM mench\.active_links l JOIN mench\.active_intents p/.test(sql)) return replies.filter(r => r.from === args[0]).map(r => ({ id: r.id, creator: r.creator }));
    if (/SELECT DISTINCT l\.entity_out AS id FROM mench\.active_links l JOIN mench\.active_entities u/.test(sql)) return args[2].includes(CONN.id) && args[0] === CONN.creator ? [{ id: CONN.id }] : [];
    if (/SELECT p\.id, p\.hashtag, p\.body, p\.entity_creator AS creator FROM mench\.active_intents p WHERE p\.id = \$1/.test(sql)) { const p = intents.get(args[0]); return p ? [{ ...p }] : []; }
    const wrote = writes(sql, args, c => { if (c.replaces) { const l = links.find(x => x.id === Number(c.replaces)); if (l) l.gone = true; return ++nextId; } links.push({ id: ++nextId, creator: c.by, time: new Date(clock), ...c }); return nextId; }), standing = () => links.filter(l => !l.gone && fits(sql, args)(l)); if (wrote) return wrote;
    if (/^SELECT id FROM mench\.active_links l WHERE /.test(sql)) return standing();
    if (/^SELECT l\.id, l\.entity_in AS conn/.test(sql)) { const got = links.filter(l => !l.gone && fits(sql, args, 'l')(l)).map(l => ({ id: l.id, conn: l.entity_in, intent: l.intent_out, member: l.creator, num: l.num, value: l.value, ...Object.fromEntries([['context', CONTEXT], ['masked', MASKED]].map(([k, at]) => [k, (links.find(b => !b.gone && b.entity_out === at && b.entity_in === l.entity_in && b.intent_out === l.intent_out && b.creator === l.creator) || {}).value])), domain: 2738, time: l.time })); return / LIMIT 1$/.test(sql) ? got.sort((a, b) => b.id - a.id).slice(0, 1) : got; }
    if (/SELECT p\.id, p\.hashtag FROM mench\.active_links l JOIN mench\.active_intents p ON p\.id = l\.intent_in/.test(sql)) return published.filter(a => a.by === args[1]).slice(0, 1).map(a => ({ id: a.id, hashtag: a.hashtag }));
    throw new Error('not asked for here: ' + sql.slice(0, 110));
  };
  const write = async work => work(q), add = async (run, site, by, type, c) => { const l = links.find(x => x.id === c.replaces); if (l) l.gone = true; return ++nextId; };
  const masker = () => guardRules.masker({ kinds: new Set(mask ? ['emails'] : []), words: [] });
  let allowed = 60;
  // (protocol: as apps/3467924.js makes an answer's words safe, a reference that may not be one is kept as words)
  const out = make({ q, pool: {}, pub, pms, idsOf, log: l => logs.push(l), now: () => clock, sleep: async ms => { clock += ms; }, write, add,
    protocol: async text => String(text).replace(/(^|[^A-Za-z0-9_])([-+!?:;.,|=_~^*]?[@#])(?=[A-Za-z0-9])/gm, '$1$2​'), keepOf: async () => keep, standsNow: async p => (intents.has(p.id) ? { hashtag: intents.get(p.id).hashtag, keep } : { hashtag: '', keep: [';@Shervin'] }), marks: async () => ({ mark: id => ({ 31834: '+#', 31835: '@', 3453361: '_@' })[id] || '' }),
    guardOf: async () => ({ set: { never, neverAnswer }, mask: masker(), field: k => ({ never: 'Never Send', neverAnswer: 'Never In An Answer' })[k], born: k => ({ never: 'aineversend' })[k] }), spacesFor: async () => [],
    failedAt: async (site, me, intentId, appId, model, kind) => { failed.push([intentId, appId, model, kind]); }, mayAsk: () => allowed-- > 0, openBody: async p => p.body, told });
  // a record of a task, as its links say it: put there, and read back
  const put = (id, intent, num, task, context, time = new Date()) => [[TYPE, task, num], [CONTEXT, context]].forEach(([entity_out, value, num], i) => links.push({ id: id + i / 10, type: 3112531, entity_out, creator: 1, entity_in: 52, intent_out: intent, num, value, time })), record = (intent, gone = false) => links.filter(l => (gone || !l.gone) && l.intent_out === intent && [TYPE, CONTEXT, MASKED].includes(l.entity_out)).map(l => l.value);
  return { put, record, out, agent, CONN, TYPE, intents, links, published, failed, logs, sent, looked, toldFor, tick: ms => { clock += ms; }, limit: k => { allowed = k; } };
}
const site = { id: 2738 }, me = { id: 1, handle: 'Shervin' }, intent = { id: 100, hashtag: 'WhichFlights' };
const done = (text, more = {}) => ({ kind: 'task', id: 'task-1', context: 'ctx-1', state: 'completed', text, says: '', over: true, ...more });
const working = { kind: 'task', id: 'task-1', context: 'ctx-1', state: 'working', text: '', says: '', over: false };

test('an intent that names an agent its writer connected is sent to it, and the answer is an intent of the connection\'s own', async () => {
  const w = world(); w.agent.next = done('Flights to Lisbon\nThree leave in March. Ask @Maria or see #Notes.');
  const asked = await w.out.wake(site, me, intent);
  assert.deepStrictEqual([[...asked], asked.held, asked.stopped], [['TripDesk'], [], undefined]);
  assert.ok(await until(() => w.published.length === 1));
  assert.deepStrictEqual(w.sent, [{ words: 'Which flights go to Lisbon?', at: { messageId: 'mench-100-52', contextId: '', taskId: '' } }], 'the words alone, under an id of this intent and this connection');
  const a = w.published[0];
  assert.deepStrictEqual([a.by, a.hashtag], [52, 'FlightstoLisbon'], 'written by the connection\'s entity, named from its title');
  assert.strictEqual(a.text, 'Flights to Lisbon\nThree leave in March. Ask @​Maria or see #​Notes.\n+#WhichFlights\n@Shervin ' + ASKED, 'the agent\'s words made words; the reply and the asker written by this code');
  const rec = w.links.filter(l => l.entity_out === w.TYPE);
  assert.deepStrictEqual(rec.map(l => [l.creator, l.entity_in, l.intent_out, l.num, l.value]), [[1, 52, a.id, STATE.answered, 'task-1']], 'one record, at the answer, written as the member'); assert.deepStrictEqual(w.record(a.id), ['task-1', 'ctx-1'], 'and beside it, by a link of its own, the context the agent gave');
  assert.ok(w.logs.some(l => /^\[a2a\] @TripDesk answered #WhichFlights for member 1 \(completed\), as #FlightstoLisbon$/.test(l)) && !w.logs.some(l => /Lisbon\?|Three leave/.test(l)), 'the log says who answered what, never the words');
  assert.deepStrictEqual(w.failed, []);
});
test('only a person signed in on the site asks an agent: never an API key, a loop, another member, or an intent that names none', async () => {
  for (const who of [{ ...me, viaKey: true }, { ...me, viaLoop: true }, { id: 2, handle: 'Cora' }, null]) { const w = world(); w.agent.next = done('x\ny'); const r = await w.out.wake(site, who, intent); assert.deepStrictEqual([[...r], r.held, w.sent.length], [[], [], 0], JSON.stringify(who)); }
  const w = world({ body: 'An intent that names nobody' }); assert.deepStrictEqual([...await w.out.wake(site, me, intent)], []);
  const theirs = world(); theirs.intents.get(100).creator = 2;
  assert.deepStrictEqual([[...await theirs.out.wake(site, me, intent)], theirs.sent.length], [[], 0], 'an intent is its writer\'s to send');
});
test('an edit asks the agents it added, and only those: a reference already there before the edit is not asked again', async () => {
  let w = world(); w.agent.next = done('Flights\nThree.');
  let r = await w.out.wake(site, me, { ...intent, added: { entities: [52], intents: [] } });
  assert.deepStrictEqual([[...r], r.held], [['TripDesk'], []], 'added by the edit: asked, as a new intent asks it');
  assert.ok(await until(() => w.published.length === 1));
  w = world(); w.agent.next = done('x\ny');
  r = await w.out.wake(site, me, { ...intent, added: { entities: [], intents: [] } });
  assert.deepStrictEqual([[...r], w.sent.length], [[], 0], 'there before the edit: not asked again');
  w = world(); w.agent.next = done('x\ny');
  r = await w.out.wake(site, me, { ...intent, added: { entities: [7], intents: [] } });
  assert.deepStrictEqual([[...r], w.sent.length], [[], 0], 'the edit added someone else');
});
test('an agent that may only be read, an intent with nothing to say, and a member who asked a lot are not sent, and the page is told why', async () => {
  let w = world({ perm: 'read' }), r = await w.out.wake(site, me, intent);
  assert.deepStrictEqual([[...r], r.held.map(h => [h.handle, /may only be read/.test(h.why)]), w.sent.length], [[], [['TripDesk', true]], 0]);
  w = world({ perm: 'none' }); assert.strictEqual((await w.out.wake(site, me, intent)).held.length, 1);
  w = world({ body: '@TripDesk' }); r = await w.out.wake(site, me, intent);
  assert.deepStrictEqual([[...r], /says nothing beside its name/.test(r.held[0].why)], [[], true]);
  w = world(); w.limit(0); r = await w.out.wake(site, me, intent);
  assert.deepStrictEqual([[...r], /a lot of questions in one hour/.test(r.held[0].why), w.sent.length], [[], true, 0]);
  w = world({ keep: null }); r = await w.out.wake(site, me, intent);
  assert.deepStrictEqual([[...r], /a limit an answer could not keep/.test(r.held[0].why)], [[], true]);
});
test('an agent is told what an intent names only as far as its member chose for it, and never a word they never send', async () => {
  let w = world({ named: 'Not to be told' }); w.agent.next = working; await w.out.wake(site, me, intent);
  assert.ok(await until(() => w.sent.length === 1));
  assert.deepStrictEqual([w.sent[0].words, w.toldFor.length], ['Which flights go to Lisbon?', 0], 'nothing chosen: the words alone');
  w = world({ level: 2, named: '@Home (the flat): write to ana@example.com', mask: true }); w.agent.next = working; await w.out.wake(site, me, intent);
  assert.ok(await until(() => w.sent.length === 1));
  assert.strictEqual(w.sent[0].words, 'Which flights go to Lisbon?\n\nWhat it names, on Mench:\n\n@Home (the flat): write to [email 1]', 'what is named goes under the words, masked as they are');
  assert.deepStrictEqual(w.toldFor.map(h => [h.level, h.agents, h.never]), [[2, [52], null]]);
  w = world({ level: 1, named: 'Passport 123', never: ['passport'] });
  let r = await w.out.wake(site, me, intent);
  assert.deepStrictEqual([[...r], w.sent.length, r.held.map(h => /a word you never send/.test(h.why)), w.failed], [[], 0, [true], [[100, 52, 'TripDesk', 'aineversend']]]);
  w = world({ level: 3, named: new Error('the database is away') });
  r = await w.out.wake(site, me, intent);
  assert.deepStrictEqual([[...r], w.sent.length, /could not be read/.test(r.held[0].why)], [[], 0, true], 'it is not sent with less than was chosen');
});
test('the member\'s guardrails hold: a word never sent stops the intent, and what is masked is masked on the way out and put back', async () => {
  let w = world({ never: ['passport'], body: 'My passport is needed\n@TripDesk' }), r = await w.out.wake(site, me, intent);
  assert.deepStrictEqual([[...r], r.stopped, w.sent.length, w.failed], [[], { field: 'Never Send', word: 'passport' }, 0, [[100, 52, 'TripDesk', 'aineversend']]]);
  w = world({ mask: true, body: 'Write to ana@example.com about it\n@TripDesk' }); w.agent.next = done('Sent\nI wrote to [email 1] as asked.');
  await w.out.wake(site, me, intent);
  assert.ok(await until(() => w.published.length === 1));
  assert.strictEqual(w.sent[0].words, 'Write to [email 1] about it');
  assert.ok(/I wrote to ana@example\.com as asked\./.test(w.published[0].text), w.published[0].text);
  w = world({ neverAnswer: ['guaranteed'] }); w.agent.next = done('Flights\nA seat is guaranteed.');
  await w.out.wake(site, me, intent);
  assert.ok(await until(() => w.published.length === 1));
  assert.ok(/^An answer by Trip Desk was held back\n/.test(w.published[0].text) && !/A seat is/.test(w.published[0].text), w.published[0].text);
});
test('an answer keeps every limit of the intent that asked, and then names its asker as the one who may read it', async () => {
  const w = world({ keep: ['_@Maria', '~@Shervin'] }); w.agent.next = done('Flights\nThree.');
  await w.out.wake(site, me, intent);
  assert.ok(await until(() => w.published.length === 1));
  assert.strictEqual(w.published[0].text, 'Flights\nThree.\n+#WhichFlights\n_@Shervin ' + ASKED + '\n_@Maria\n~@Shervin');
  assert.strictEqual(w.published[0].hashtag.startsWith('R'), true, 'a limited answer is named at random');
});
test('an answer goes to the intent as it stands when it is written: by the name it has then, and to its asker alone once it is gone (22 December 2026)', async () => {
  let w = world(); w.agent.next = working; w.agent.later = [working, done('Flights\nThree.')];
  await w.out.wake(site, me, intent); w.intents.get(100).hashtag = 'FlightsToLisbon';
  assert.ok(await until(() => w.published.length === 1)); assert.ok(w.published[0].text.includes('\n+#FlightsToLisbon\n'), w.published[0].text);
  w = world(); w.agent.next = working; w.agent.later = [working, done('Flights\nThree.')];
  await w.out.wake(site, me, intent); w.intents.delete(100);
  assert.ok(await until(() => w.published.length === 1)); assert.strictEqual(w.published[0].text, 'Flights\nThree.\n_@Shervin ' + ASKED + '\n;@Shervin', 'a reply to a name nobody has would make a new, empty intent of it');
});
test('a task that is not over is noted before anything is waited for, asked about, and answered when it ends', async () => {
  const w = world(); w.agent.next = working; w.agent.later = [working, done('Flights\nThree.')];
  await w.out.wake(site, me, intent);
  assert.ok(await until(() => w.links.some(l => l.entity_out === w.TYPE && l.num === STATE.waiting)), 'the waiting record is written first');
  const waiting = w.links.find(l => l.entity_out === w.TYPE && l.num === STATE.waiting);
  assert.deepStrictEqual([waiting.creator, waiting.entity_in, waiting.intent_out, w.record(100, true)], [1, 52, 100, ['task-1', 'ctx-1']], 'at the intent that asked');
  assert.ok(await until(() => w.published.length === 1));
  assert.deepStrictEqual(w.looked, ['task-1', 'task-1']);
  assert.ok(await until(() => w.links.some(l => l.entity_out === w.TYPE && l.num === STATE.answered)));
  assert.deepStrictEqual([waiting.gone, w.links.filter(l => l.entity_out === w.TYPE && !l.gone).map(l => [l.intent_out, l.num])], [true, [[w.published[0].id, STATE.answered]]], 'the record moved from the intent that asked to the answer'); assert.deepStrictEqual([w.record(100), w.record(w.published[0].id)], [[], ['task-1', 'ctx-1']], 'with all that stands beside it');
  assert.deepStrictEqual(await w.out.waiting(), []);
});
test('a reply to an agent\'s answer goes on in the context that answer was given, and to the same task when that task waits', async () => {
  const w = world({ body: 'And in April?\n+#A300', replies: [{ id: 300, creator: 52, from: 100 }] });
  w.put(1, 300, STATE.answered, 'task-0', 'ctx-0', new Date());
  w.agent.next = done('April\nTwo flights.');
  const r = await w.out.wake(site, me, intent);
  assert.deepStrictEqual([...r], ['TripDesk'], 'the agent is not named again: the answer it replies to is its own');
  assert.ok(await until(() => w.published.length === 1));
  assert.deepStrictEqual(w.sent[0], { words: 'And in April?', at: { messageId: 'mench-100-52', contextId: 'ctx-0', taskId: '' } });
  const asks = world({ body: 'March\n+#A300', replies: [{ id: 300, creator: 52, from: 100 }] });
  asks.put(1, 300, STATE.asks, 'task-0', 'ctx-0', new Date());
  asks.agent.next = done('Booked\nFor March.');
  await asks.out.wake(site, me, intent);
  assert.ok(await until(() => asks.published.length === 1));
  assert.deepStrictEqual(asks.sent[0].at, { messageId: 'mench-100-52', contextId: 'ctx-0', taskId: 'task-0' });
  const other = world({ body: 'A reply to somebody else\n+#A300', replies: [{ id: 300, creator: 77, from: 100 }] });
  assert.deepStrictEqual([[...await other.out.wake(site, me, intent)], other.sent.length], [[], 0], 'a reply to anybody else\'s intent asks no agent');
});
test('an agent that asks for more is published with its question; one that says it could not, with what it said', async () => {
  let w = world(); w.agent.next = { kind: 'task', id: 'task-1', context: 'ctx-1', state: 'input', text: '', says: 'Which month do you want to fly?', over: true };
  await w.out.wake(site, me, intent);
  assert.ok(await until(() => w.published.length === 1));
  assert.strictEqual(w.published[0].text, 'Trip Desk answered\nWhich month do you want to fly?\nThe agent asks for more before it goes on. Reply to this intent to answer it.\n+#WhichFlights\n@Shervin ' + ASKED);
  assert.ok(await until(() => w.links.some(l => l.entity_out === w.TYPE)));
  assert.strictEqual(w.links.find(l => l.entity_out === w.TYPE).num, STATE.asks);
  w = world(); w.agent.next = { kind: 'task', id: 'task-1', context: 'ctx-1', state: 'failed', text: '', says: 'No airline answered\nI tried three.', over: true };
  await w.out.wake(site, me, intent);
  assert.ok(await until(() => w.published.length === 1));
  assert.ok(/^No airline answered\nI tried three\.\nThe agent says it did not finish this\.\n\+#WhichFlights/.test(w.published[0].text), w.published[0].text);
  w = world(); w.agent.next = { kind: 'message', id: '', context: '', state: 'completed', text: 'Hello\nA direct word.', says: '', over: true };
  await w.out.wake(site, me, intent);
  assert.ok(await until(() => w.published.length === 1));
  await new Promise(r => setTimeout(r, 10));
  assert.strictEqual(w.links.filter(l => l.entity_out === w.TYPE).length, 0, 'an answer with no task and no context leaves nothing to go on from, so no record');
});
test('an agent that did not answer is noted like an AI app that did not, with why, and no intent is written', async () => {
  const cases = [[new PmsError('The agent did not accept this access token', { kind: 'pair' }), 'key'], [new PmsError('It does not let this connection do that', { kind: 'refused' }), 'key'], [new PmsError('The agent refused for being asked too often', { kind: 'busy' }), 'busy'], [new PmsError('The agent did not answer', { kind: 'network' }), 'error']];
  for (const [e, kind] of cases) { const w = world(); w.agent.fail = e; await w.out.wake(site, me, intent); assert.ok(await until(() => w.failed.length === 1)); assert.deepStrictEqual([w.failed[0], w.published.length], [[100, 52, 'TripDesk', kind], 0], kind); }
  let w = world(); w.agent.next = done('');
  await w.out.wake(site, me, intent); assert.ok(await until(() => w.failed.length === 1));
  assert.deepStrictEqual([w.failed[0][3], w.published.length], ['empty', 0], 'ended, and said nothing');
  w = world(); w.agent.next = { kind: 'task', id: 'task-1', context: 'ctx-1', state: 'auth', text: '', says: 'Sign in first.', over: true };
  await w.out.wake(site, me, intent); assert.ok(await until(() => w.failed.length === 1));
  assert.deepStrictEqual([w.failed[0][3], w.published.length], ['key', 0], 'a sign-in at the agent cannot be given from here');
  w = world(); w.agent.next = { ...working, id: '' };
  await w.out.wake(site, me, intent); assert.ok(await until(() => w.failed.length === 1));
  assert.strictEqual(w.failed[0][3], 'error', 'a task with no id cannot be asked about again');
  assert.ok(w.logs.some(l => /^\[a2a\] @TripDesk did not answer #WhichFlights for member 1 \(error: a task with no id\)$/.test(l)), w.logs.join('|'));
});
test('a task left waiting is looked at again from Mench alone: answered when it has ended, let go after a day', async () => {
  const w = world();
  w.put(5, 100, STATE.waiting, 'task-9', 'ctx-9', new Date(1765400000000));
  let [run] = await w.out.waiting();
  assert.deepStrictEqual([run.link, run.conn, run.intent, run.member, run.task, run.context, run.site], [5, 52, 100, 1, 'task-9', 'ctx-9', 2738]);
  assert.strictEqual(await w.out.lookAt(site, me, run), '', 'still working: left where it is');
  assert.deepStrictEqual([w.looked, w.published.length], [['task-9'], 0]);
  w.agent.later = [done('Flights\nThree.', { id: 'task-9', context: 'ctx-9' })];
  assert.strictEqual(await w.out.lookAt(site, me, run), 'answered');
  assert.deepStrictEqual([w.published.length, w.links.find(l => l.id === 5).gone, w.links.filter(l => l.entity_out === w.TYPE && !l.gone).map(l => [l.intent_out, l.num, l.value]), w.record(w.published[0].id)], [1, true, [[w.published[0].id, STATE.answered, 'task-9']], ['task-9', 'ctx-9']]);
  // an answer that was written a moment before its record was (a restart in between): the record follows it, and nothing is written twice
  const twice = world();
  twice.put(5, 100, STATE.waiting, 'task-9', 'ctx-9', new Date(1765400000000));
  twice.published.push({ id: 8000, hashtag: 'AlreadyThere', by: 52, text: 'Flights\nThree.' });
  [run] = await twice.out.waiting(); twice.agent.later = [done('Flights\nThree.', { id: 'task-9', context: 'ctx-9' })];
  assert.strictEqual(await twice.out.lookAt(site, me, run), 'answered');
  assert.deepStrictEqual([twice.published.length, twice.links.filter(l => l.entity_out === twice.TYPE && !l.gone).map(l => [l.intent_out, l.num])], [1, [[8000, STATE.answered]]]);
  const late = world();
  late.put(5, 100, STATE.waiting, 'task-9', 'ctx-9', new Date(1765400000000));
  [run] = await late.out.waiting(); late.tick(MOST.day + 1000);
  assert.strictEqual(await late.out.lookAt(site, me, run), 'dropped');
  assert.deepStrictEqual([late.failed, late.links.find(l => l.id === 5).gone, late.published.length], [[[100, 52, 'TripDesk', 'error']], true, 0]);
  const gone = world();
  gone.put(5, 100, STATE.waiting, 'task-9', 'ctx-9', new Date(1765400000000));
  [run] = await gone.out.waiting(); gone.agent.later = [new PmsError('The agent no longer knows that task', { kind: 'missing' })];
  assert.strictEqual(await gone.out.lookAt(site, me, run), 'dropped', 'a task its agent no longer knows is let go at once');
  assert.strictEqual(await gone.out.lookAt(site, { id: 2, handle: 'Cora' }, { ...run, link: 6 }), 'dropped', 'and one whose intent is not this member\'s');
});

Promise.all(waits).then(() => { if (!process.exitCode) console.log('a2aout: ' + passed + ' tests passed'); });
