// a2a.js: this site as an agent other agents call. The protocol's JSON-RPC binding, against a pretend ledger.
'use strict';
const assert = require('assert');
const a2a = require('./a2a');
const { card, stateOf, wordsOf, configOf, versionOf, errorOf, names, spoken, Fail, CODE, STATE, MOST } = a2a;
let passed = 0; const waits = [];
const test = (name, fn) => waits.push((async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } })());
const throws = (work, code, like) => { try { work(); } catch (e) { assert.ok(e instanceof Fail, String(e && e.stack)); assert.strictEqual(e.code, code, e.message); if (like) assert.ok(like.test(e.message), e.message); return e; } assert.fail('it should have failed'); };
const M = (text, more = {}) => ({ messageId: 'm-' + Math.random().toString(36).slice(2), role: 'ROLE_USER', parts: [{ text }], ...more });

// A pretend ledger: intents, the answers to them, the links of the three hidden types, and a clock.
function world({ apps = [{ id: 1, handle: 'Claude', name: 'Claude', about: 'Answers as Claude.' }, { id: 2, handle: 'Auto', name: 'Auto', about: 'One model answers, chosen by fixed rules.', auto: true }, { id: 3, handle: 'AIWorkflow', name: 'AI Workflow', about: 'Steps in order.', flow: true }, { id: 4, handle: 'AllModels', name: 'All Models', about: 'Every model.', every: true }], asks = text => (/@claude\b/i.test(text) ? ['Claude'] : /@auto\b/i.test(text) ? ['Claude'] : /@allmodels\b/i.test(text) ? ['Claude', 'ChatGPT'] : /@aiworkflow\b|\+#Flow/i.test(text) ? ['AIWorkflow'] : []) } = {}) {
  let clock = 1765400000000, nextId = 5000;
  const intents = new Map(), links = [], published = [], logs = [];
  const T = { task: 900, failed: 901, flowRun: 902 };
  const idsOf = async () => ({ a2atask: T.task, failedanswer: T.failed, workflowrun: T.flowRun });
  const pub = { lookup: async () => ({}), named: body => body };
  const q = async (sql, args) => {
    if (/^SELECT mench\.append/.test(sql)) { const [, by, type, entityIn, intentOut, num, value] = args; links.push({ id: ++nextId, type, creator: by, entity_in: entityIn, intent_out: intentOut, num, value, time: new Date(clock) }); return [{}]; }
    if (/FROM mench\.links l JOIN mench\.chains c ON c\.id = l\.id WHERE l\.type = \$1 AND l\.entity_in = \$2 AND l\.entity_out IS NULL AND l\.intent_in IS NULL/.test(sql)) {
      let rows = links.filter(l => l.type === args[0] && l.entity_in === args[1]);
      if (/AND l\.intent_out = \$3/.test(sql)) rows = rows.filter(l => l.intent_out === args[2]);
      if (/split_part\(l\.value/.test(sql)) rows = rows.filter(l => String(l.value).split('\n')[0] === args[2]);
      const ctx = / AND l\.num = (\d+)/.exec(sql) || (/AND l\.num = \$3/.test(sql) ? [0, args[2]] : null); if (ctx) rows = rows.filter(l => Number(l.num) === Number(ctx[1]));
      const below = / AND l\.id < (\d+)/.exec(sql); if (below) rows = rows.filter(l => l.id < Number(below[1]));
      rows = rows.slice().sort((a, b) => (/ORDER BY l\.id DESC/.test(sql) ? b.id - a.id : a.id - b.id));
      const lim = /LIMIT \$3/.test(sql) ? args[2] : /LIMIT 1/.test(sql) ? 1 : 1000;
      return rows.slice(0, lim).map(l => ({ id: l.id, intent_out: l.intent_out, num: l.num, value: l.value, time: l.time }));
    }
    if (/SELECT count\(\*\)::int AS n FROM mench\.links/.test(sql)) { const ctx = / AND l\.num = (\d+)/.exec(sql); return [{ n: links.filter(l => l.type === args[0] && l.entity_in === args[1] && (!ctx || Number(l.num) === Number(ctx[1]))).length }]; }
    if (/SELECT p\.id, p\.hashtag, p\.body FROM mench\.intents p WHERE p\.id = \$1 AND p\.creator = \$2/.test(sql)) { const p = intents.get(args[0]); return p && p.creator === args[1] && !p.gone ? [{ id: p.id, hashtag: p.hashtag, body: p.body }] : []; }
    if (/SELECT hashtag FROM mench\.intents WHERE id = \$1 AND creator = \$2/.test(sql)) { const p = intents.get(args[0]); return p && p.creator === args[1] ? [{ hashtag: p.hashtag }] : []; }
    if (/SELECT a\.id, a\.hashtag, a\.body, u\.handle, u\.name, c\.time FROM mench\.links l JOIN mench\.intents a/.test(sql)) return [...intents.values()].filter(p => p.answers === args[0] && p.askedBy === args[2]).sort((a, b) => a.id - b.id).map(p => ({ id: p.id, hashtag: p.hashtag, body: p.body, handle: p.by, name: p.byName, time: p.time }));
    if (/SELECT a\.hashtag FROM mench\.links l JOIN mench\.intents a/.test(sql)) return [...intents.values()].filter(p => p.answers === args[0] && p.askedBy === args[2]).sort((a, b) => b.id - a.id).slice(0, 1).map(p => ({ hashtag: p.hashtag }));
    if (/SELECT l\.value, c\.time FROM mench\.links l JOIN mench\.chains c ON c\.id = l\.id WHERE l\.type = \$1 AND l\.intent_out = \$2 AND l\.entity_in = \$3/.test(sql)) return links.filter(l => l.type === args[0] && l.intent_out === args[1] && l.entity_in === args[2]).map(l => ({ value: l.value, time: l.time }));
    if (/SELECT 1 FROM mench\.links l JOIN mench\.chains c ON c\.id = l\.id WHERE l\.type = \$1 AND l\.entity_in = \$2 AND c\.time >= \$3/.test(sql)) return links.filter(l => l.type === args[0] && l.entity_in === args[1] && l.time >= args[2] && (l.intent_out === args[4] || String(l.value).includes(args[3]))).slice(0, 1).map(() => ({}));
    if (/SELECT b\.body FROM mench\.links l JOIN mench\.intents b/.test(sql)) return [...intents.values()].filter(p => p.ideaOf === args[0]).sort((a, b) => a.id - b.id).map(p => ({ body: p.body }));
    throw new Error('not asked for here: ' + sql.slice(0, 120));
  };
  const intent = (creator, body, more = {}) => { const id = ++nextId; intents.set(id, { id, creator, hashtag: 'P' + id, body, time: new Date(clock), ...more }); return intents.get(id); };
  // what the site's own way of publishing answers with: the new intent and who was asked
  const publish = me => async text => { if (/REFUSED/.test(text)) return { status: 400, data: { ok: false, error: 'That is a lot of intents in one hour. Try again a little later' } }; const p = intent(me.id, text); published.push(p); return { status: 200, data: { ok: true, id: p.id, hashtag: p.hashtag, chains: 3, asks: asks(text), ...(/@batch\b/i.test(text) ? { batched: ['Claude'] } : {}), ...(/HELDBACK/.test(text) ? { stopped: { field: 'AINeverSend', word: 'heldback' } } : {}) } }; };
  const answer = (to, me, body, by = 'ClaudeFable52', byName = 'Claude Fable 5.2') => intent(77, body, { answers: to, askedBy: me.id, by, byName });
  const A = a2a({ q, pub, idsOf, log: l => logs.push(l), now: () => clock, sleep: async ms => { clock += ms; for (const fn of A.onTick || []) await fn(); } });
  const ctx = me => ({ me, site: { id: 2738, name: 'Mench' }, where: 'https://mench.com', apps, publish: publish(me), replyMark: async () => '+#' });
  const call = (me, method, params, version = '1.0', id = 1) => A.handle({ jsonrpc: '2.0', id, method, params }, version, ctx(me));
  return { A, call, intents, links, published, logs, answer, intent, T, tick: ms => { clock += ms; }, now: () => clock, apps };
}
const me = { id: 1, handle: 'Shervin', scope: 'write' }, other = { id: 2, handle: 'Cora', scope: 'write' }, reader = { id: 1, handle: 'Shervin', scope: 'read' };

test('the card is made from the ledger\'s AI apps, and says where the agent is asked, in which version, and with what', () => {
  const c = card({ name: 'Mench', where: 'https://mench.com', page: '/api', version: '2.4.0', apps: [{ handle: 'Claude', name: 'Claude', about: 'Answers  as\nClaude.' }, { handle: 'Auto', name: 'Auto', about: '', auto: true }, { handle: 'AllPhotoAgents', name: 'All Photo Agents', about: 'Pictures.', makes: 'image' }] });
  for (const k of ['name', 'description', 'supportedInterfaces', 'version', 'capabilities', 'defaultInputModes', 'defaultOutputModes', 'skills']) assert.ok(c[k] !== undefined, k + ' is required by the protocol');
  assert.deepStrictEqual(c.supportedInterfaces, [{ url: 'https://mench.com/a2a', protocolBinding: 'JSONRPC', protocolVersion: '1.0' }]);
  assert.deepStrictEqual(c.capabilities, { streaming: false, pushNotifications: false, extendedAgentCard: false });
  assert.deepStrictEqual([c.name, c.version, c.provider, c.documentationUrl, c.defaultInputModes, c.defaultOutputModes], ['Mench', '2.4.0', { organization: 'Mench', url: 'https://mench.com' }, 'https://mench.com/api', ['text/plain'], ['text/plain']]);
  assert.deepStrictEqual(Object.keys(c.securitySchemes.memberKey), ['httpAuthSecurityScheme']);
  assert.strictEqual(c.securitySchemes.memberKey.httpAuthSecurityScheme.scheme, 'Bearer');
  assert.deepStrictEqual(c.securityRequirements, [{ schemes: { memberKey: { list: [] } } }]);
  assert.deepStrictEqual(c.skills.map(s => [s.id, s.name, s.description, s.tags]), [['Claude', 'Claude', 'Answers as Claude.', ['ai', 'model']], ['Auto', 'Auto', 'Auto', ['ai', 'router']], ['AllPhotoAgents', 'All Photo Agents', 'Pictures.', ['ai', 'pictures']]]);
  for (const s of c.skills) assert.ok(s.id && s.name && s.description && s.tags.length && s.examples[0].startsWith('@' + s.id + ' '), 'a skill has what the protocol requires');
  assert.ok(/answered by @Auto/.test(c.description) && /publishes each message it is sent as an intent/.test(c.description));
});
test('an AI command on the card is a command, never a model; one that only says something beside an AI app is shown beside @Auto, and one for loops alone is no skill', () => {
  const apps = [{ handle: 'Claude', name: 'Claude', about: 'Answers as Claude.' }, { handle: 'Auto', name: 'Auto', about: 'Chooses.', auto: true },
    { handle: 'AIRanking', name: 'AI Ranking', about: 'Ranks.', rank: true, command: true }, { handle: 'Batch', name: 'Batch', about: 'Later, for less.', batch: true, command: true },
    { handle: 'DeepThinking', name: 'Deep Thinking', about: 'Heavy.', command: true, asks: 'deep', beside: true }, { handle: 'EmailAnswer', name: 'Email the Answer', about: 'Emails a loop.', command: true, emails: true, beside: true }];
  const c = card({ name: 'Mench', where: 'https://mench.com', page: '/api', version: '2.4.0', apps });
  assert.deepStrictEqual(c.skills.map(s => [s.id, s.tags[1]]), [['Claude', 'model'], ['Auto', 'router'], ['AIRanking', 'ranking'], ['Batch', 'batch'], ['DeepThinking', 'command']]);
  assert.deepStrictEqual(c.skills.map(s => s.examples[0].split(' What')[0]), ['@Claude', '@Auto', '@AIRanking', '@Batch', '@Auto @DeepThinking']);
  // on a ledger with no @Auto the command is shown by itself: there is nobody to show it beside
  assert.strictEqual(card({ name: 'M', where: 'https://m.test', page: '/api', apps: apps.filter(a => !a.auto) }).skills.find(s => s.id === 'DeepThinking').examples[0].split(' What')[0], '@DeepThinking');
});

test('a message is its text parts; a file or structured data is not taken, and what is missing is said', () => {
  assert.strictEqual(wordsOf({ messageId: 'a', role: 'ROLE_USER', parts: [{ text: ' Hello ' }, { text: 'again\r\n', mediaType: 'text/plain' }] }), 'Hello \nagain');
  throws(() => wordsOf({ messageId: 'a', role: 'ROLE_USER', parts: [{ url: 'https://x/y.png' }] }), CODE.contentType);
  throws(() => wordsOf({ messageId: 'a', role: 'ROLE_USER', parts: [{ data: { a: 1 } }] }), CODE.contentType);
  throws(() => wordsOf({ messageId: 'a', role: 'ROLE_USER', parts: [{ raw: 'AAAA', mediaType: 'image/png' }] }), CODE.contentType);
  throws(() => wordsOf({ messageId: 'a', role: 'ROLE_USER', parts: [{ text: 'x', mediaType: 'application/json' }] }), CODE.contentType);
  throws(() => wordsOf({ messageId: 'a', role: 'ROLE_USER', parts: [{ text: 'x', url: 'y' }] }), CODE.params, /exactly one/);
  throws(() => wordsOf({ messageId: 'a', role: 'ROLE_AGENT', parts: [{ text: 'x' }] }), CODE.params, /ROLE_USER/);
  throws(() => wordsOf({ role: 'ROLE_USER', parts: [{ text: 'x' }] }), CODE.params, /messageId/);
  throws(() => wordsOf({ messageId: 'a\nb', role: 'ROLE_USER', parts: [{ text: 'x' }] }), CODE.params, /messageId/);
  throws(() => wordsOf({ messageId: 'a', role: 'ROLE_USER', parts: [] }), CODE.params, /at least one part/);
  throws(() => wordsOf({ messageId: 'a', role: 'ROLE_USER', parts: [{ text: '   ' }] }), CODE.params, /says nothing/);
  throws(() => wordsOf({ messageId: 'a', role: 'ROLE_USER', parts: [{ text: 'x'.repeat(MOST.text + 1) }] }), CODE.params, /characters at most/);
  throws(() => wordsOf(null), CODE.params);
});
test('a send says whether to wait, how much history, and what it reads back: plain text or nothing', () => {
  assert.deepStrictEqual(configOf(undefined), { now: false, history: undefined });
  assert.deepStrictEqual(configOf({ returnImmediately: true, historyLength: 0, acceptedOutputModes: ['application/json', 'text/plain'] }), { now: true, history: 0 });
  assert.deepStrictEqual(configOf({ acceptedOutputModes: ['*/*'] }), { now: false, history: undefined });
  assert.deepStrictEqual(configOf({ acceptedOutputModes: [] }), { now: false, history: undefined });
  throws(() => configOf({ acceptedOutputModes: ['image/png'] }), CODE.contentType);
  throws(() => configOf({ taskPushNotificationConfig: { url: 'https://x' } }), CODE.noPush);
  throws(() => configOf({ returnImmediately: 'yes' }), CODE.params);
  throws(() => configOf({ historyLength: -1 }), CODE.params);
});
test('the version a request speaks: none is 0.3, as the protocol has it; a patch number is passed over', () => {
  assert.deepStrictEqual([versionOf('1.0'), versionOf(' 1.0.1 '), versionOf(''), versionOf(undefined), versionOf('0.3'), versionOf('2.0'), versionOf('latest')], ['1.0', '1.0', '0.3', '0.3', '0.3', '2.0', 'unknown']);
});
test('an error is said as the protocol\'s JSON-RPC binding says it: its code, and for the protocol\'s own errors a reason under its domain', () => {
  assert.deepStrictEqual(errorOf(7, new Fail(CODE.taskNotFound, 'Task not found', { taskId: 'x' })), { jsonrpc: '2.0', id: 7, error: { code: -32001, message: 'Task not found', data: [{ '@type': 'type.googleapis.com/google.rpc.ErrorInfo', reason: 'TASK_NOT_FOUND', domain: 'a2a-protocol.org', metadata: { taskId: 'x' } }] } });
  assert.deepStrictEqual(errorOf(undefined, new Fail(CODE.params, 'No')), { jsonrpc: '2.0', error: { code: -32602, message: 'No' } });
  assert.deepStrictEqual([CODE.notCancelable, CODE.noPush, CODE.unsupported, CODE.contentType, CODE.version], [-32002, -32003, -32004, -32005, -32009]);
});
test('where a task stands is read from what came of it', () => {
  const min = 60000;
  assert.strictEqual(stateOf({ asked: 1, answers: 0, failures: 0, age: 1000, quiet: 1000 }), STATE.working);
  assert.strictEqual(stateOf({ asked: 1, answers: 1 }), STATE.completed);
  assert.strictEqual(stateOf({ asked: 2, answers: 1, failures: 0, age: min, quiet: min }), STATE.working, 'one of two has answered');
  assert.strictEqual(stateOf({ asked: 2, answers: 1, failures: 1 }), STATE.completed, 'one answered, one failed');
  assert.strictEqual(stateOf({ asked: 1, answers: 0, failures: 1 }), STATE.failed);
  assert.strictEqual(stateOf({ asked: 1, answers: 1, failures: 1 }), STATE.completed, 'the one asked failed and another answered in its place');
  assert.strictEqual(stateOf({ asked: 0 }), STATE.rejected, 'nobody could be asked');
  assert.strictEqual(stateOf({ asked: 0, failures: 1 }), STATE.failed);
  assert.strictEqual(stateOf({ asked: 1, removed: true, answers: 1 }), STATE.canceled);
  assert.strictEqual(stateOf({ asked: 1, answers: 0, age: 16 * min, quiet: 16 * min }), STATE.failed, 'nothing came for a quarter of an hour');
  assert.strictEqual(stateOf({ asked: 1, answers: 0, batch: true, age: 5 * 60 * min, quiet: 5 * 60 * min }), STATE.working, 'a batch may take a day');
  assert.strictEqual(stateOf({ asked: 1, answers: 0, batch: true, age: 27 * 60 * min, quiet: 27 * 60 * min }), STATE.failed);
  assert.strictEqual(stateOf({ asked: 2, answers: 2, every: true, quiet: 500 }), STATE.working, 'more may come than were counted');
  assert.strictEqual(stateOf({ asked: 2, answers: 2, every: true, quiet: 3000 }), STATE.completed);
  assert.strictEqual(stateOf({ asked: 1, answers: 1, flow: true, ran: false, quiet: 5000, age: 9000 }), STATE.working, 'a workflow has more steps to come');
  assert.strictEqual(stateOf({ asked: 1, answers: 3, flow: true, ran: true }), STATE.completed);
  assert.strictEqual(stateOf({ asked: 1, answers: 0, flow: true, ran: true }), STATE.failed);
  assert.strictEqual(stateOf({ asked: 1, answers: 2, flow: true, ran: false, quiet: 3 * min, age: 4 * min }), STATE.completed, 'a run that was not noted is over once it has been quiet');
});
test('a text names an entity by its handle, whatever its case, and not by a longer one; an intent is read out without its reference lines', () => {
  assert.deepStrictEqual([names('ask @claude now', ['Claude']), names('@Claude2 is new', ['Claude']), names('mail me@Claude.com', ['Claude']), names('(@Auto)', ['Claude', 'Auto']), names('no one', ['Claude'])], [true, false, false, true, false]);
  assert.strictEqual(spoken('The title\nA line of words.\n+#Post\n@Shervin asked, with their own key\n@InputTokens 2000\n\n\n\nMore words @Claude said.'), 'The title\nA line of words.\n\nMore words @Claude said.');
});

test('a message that names an AI app is an intent as the key\'s member; its task ends when the answer comes, and the answer is its artifact', async () => {
  const w = world(), m = M('What should a host check?\n@Claude');
  let answered = false; w.A.onTick = [async () => { if (!answered && w.published.length) { answered = true; const a = w.answer(w.published[0].id, me, 'A checklist for hosts\nCheck the lock and the linen.\n+#' + w.published[0].hashtag + '\n@1 asked, with their own key\n@InputTokens 2000'); w.intent(77, 'First idea\nThe lock.', { ideaOf: a.id }); } }];
  const r = await w.call(me, 'SendMessage', { message: m });
  assert.strictEqual(r.status, 200);
  const t = r.body.result.task, p = w.published[0];
  assert.strictEqual(p.body, 'What should a host check?\n@Claude', 'published as it was sent');
  assert.deepStrictEqual([t.id, t.contextId, t.status.state], [String(p.id), String(p.id), 'TASK_STATE_COMPLETED']);
  assert.deepStrictEqual([t.status.message.role, t.status.message.parts, t.status.message.taskId, t.status.message.contextId], ['ROLE_AGENT', [{ text: 'Answered by Claude Fable 5.2.' }], t.id, t.contextId]);
  assert.ok(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(t.status.timestamp), t.status.timestamp);
  assert.strictEqual(t.artifacts.length, 1);
  assert.deepStrictEqual([t.artifacts[0].name, t.artifacts[0].description, t.artifacts[0].parts], ['A checklist for hosts', 'Answered by Claude Fable 5.2 (@ClaudeFable52)', [{ text: 'A checklist for hosts\nCheck the lock and the linen.\n\nFirst idea\nThe lock.', mediaType: 'text/plain' }]]);
  assert.ok(/^https:\/\/mench\.com\/P\d+$/.test(t.artifacts[0].metadata.url) && t.artifacts[0].metadata.by === '@ClaudeFable52');
  assert.deepStrictEqual(t.history, [{ messageId: m.messageId, role: 'ROLE_USER', parts: [{ text: 'What should a host check?' }], contextId: t.contextId, taskId: t.id }]);
  assert.deepStrictEqual(t.metadata, { hashtag: p.hashtag, url: 'https://mench.com/' + p.hashtag, asked: ['@Claude'] });
  // the record is one link of the hidden type, written as the member: the member at the intent, its number the context
  const rec = w.links.filter(l => l.type === w.T.task);
  assert.deepStrictEqual(rec.map(l => [l.creator, l.entity_in, l.intent_out, l.num, l.value]), [[1, 1, p.id, p.id, m.messageId + '\nClaude\n']]);
  assert.ok(w.logs.some(l => /\[a2a\] member 1 sent a message: intent \d+, context \d+, asked Claude$/.test(l)) && !w.logs.some(l => /host check/.test(l)), 'the log says who was asked, never what was said');
});
test('a message that names no AI app is answered by @Auto; one that answers an intent with a line of its own is published as it is', async () => {
  const w = world();
  let r = await w.call(me, 'SendMessage', { message: M('What is the capital of Peru?'), configuration: { returnImmediately: true } });
  assert.strictEqual(w.published[0].body, 'What is the capital of Peru?\n@Auto');
  assert.deepStrictEqual([r.body.result.task.status.state, r.body.result.task.status.message.parts[0].text, r.body.result.task.artifacts], ['TASK_STATE_WORKING', 'Asked of @Claude. No answer yet.', undefined]);
  r = await w.call(me, 'SendMessage', { message: M('Hi, can we check in at noon?\n+#FlowOfMine'), configuration: { returnImmediately: true } });
  assert.strictEqual(w.published[1].body, 'Hi, can we check in at noon?\n+#FlowOfMine', 'a reply to a workflow is not given @Auto');
  assert.strictEqual(w.links.filter(l => l.type === w.T.task)[1].value.split('\n')[2], 'w', 'and its record says it runs a workflow');
  const none = world({ apps: [{ id: 1, handle: 'Claude', name: 'Claude', about: '' }] });
  r = await none.call(me, 'SendMessage', { message: M('Just an intent.') });
  assert.strictEqual(none.published[0].body, 'Just an intent.', 'on a ledger with no @Auto nothing is added');
  assert.deepStrictEqual([r.body.result.task.status.state, /nobody could be asked/.test(r.body.result.task.status.message.parts[0].text)], ['TASK_STATE_REJECTED', true]);
});
test('a message that names only a command that says something beside an AI app names nobody: @Auto answers it; @AIRanking alone asks as it always did', async () => {
  const apps = [{ id: 1, handle: 'Claude', name: 'Claude', about: '' }, { id: 2, handle: 'Auto', name: 'Auto', about: '', auto: true }, { id: 5, handle: 'AIRanking', name: 'AI Ranking', about: '', rank: true, command: true },
    { id: 6, handle: 'DeepThinking', name: 'Deep Thinking', about: '', command: true, asks: 'deep', beside: true }];
  const w = world({ apps });
  await w.call(me, 'SendMessage', { message: M('@DeepThinking Is this lease fair?'), configuration: { returnImmediately: true } });
  assert.strictEqual(w.published[0].body, '@DeepThinking Is this lease fair?\n@Auto', 'the command asks nobody, so @Auto is given the message');
  await w.call(me, 'SendMessage', { message: M('@Claude @DeepThinking Is this lease fair?'), configuration: { returnImmediately: true } });
  assert.strictEqual(w.published[1].body, '@Claude @DeepThinking Is this lease fair?', 'beside an AI app nothing is added');
  await w.call(me, 'SendMessage', { message: M('@AIRanking which of these three?'), configuration: { returnImmediately: true } });
  assert.strictEqual(w.published[2].body, '@AIRanking which of these three?', 'a ranking referenced alone asks every connected app itself');
});

test('a send waits for its task unless it is told not to, and gives it as it stands when the wait is up', async () => {
  const w = world(), began = w.now();
  const r = await w.call(me, 'SendMessage', { message: M('Slow one\n@Claude') });
  assert.strictEqual(r.body.result.task.status.state, 'TASK_STATE_WORKING');
  assert.ok(w.now() - began >= MOST.wait && w.now() - began < MOST.wait + 2000, 'it waited ' + (w.now() - began));
  const quick = world(), t0 = quick.now();
  await quick.call(me, 'SendMessage', { message: M('Quick\n@Claude'), configuration: { returnImmediately: true } });
  assert.strictEqual(quick.now(), t0, 'told not to wait, it does not');
});
test('the same message from the same member is the same task: nothing is posted twice', async () => {
  const w = world(), m = M('Once\n@Claude');
  const a = await w.call(me, 'SendMessage', { message: m, configuration: { returnImmediately: true } }), b = await w.call(me, 'SendMessage', { message: m, configuration: { returnImmediately: true } });
  assert.strictEqual(w.published.length, 1);
  assert.strictEqual(a.body.result.task.id, b.body.result.task.id);
  await w.call(other, 'SendMessage', { message: m, configuration: { returnImmediately: true } });
  assert.strictEqual(w.published.length, 2, 'another member with the same id is another message');
});
test('a context is a thread: the next message answers the newest answer, and a task takes one message', async () => {
  const w = world();
  const first = (await w.call(me, 'SendMessage', { message: M('Plan a welcome intent\n@Claude'), configuration: { returnImmediately: true } })).body.result.task;
  const ans = w.answer(Number(first.id), me, 'A welcome intent\nWelcome!');
  const second = (await w.call(me, 'SendMessage', { message: M('Shorter please\n@Claude', { contextId: first.contextId }), configuration: { returnImmediately: true } })).body.result.task;
  assert.strictEqual(w.published[1].body, 'Shorter please\n@Claude\n+#' + ans.hashtag, 'it replies to the answer, so the AI reads what came before');
  assert.deepStrictEqual([second.contextId, second.id !== first.id], [first.contextId, true]);
  let r = await w.call(me, 'SendMessage', { message: M('And again', { taskId: first.id }) });
  assert.deepStrictEqual([r.status, r.body.error.code, r.body.error.data[0].reason], [200, -32004, 'UNSUPPORTED_OPERATION']);
  r = await w.call(me, 'SendMessage', { message: M('x', { taskId: '999999' }) });
  assert.deepStrictEqual([r.body.error.code, r.body.error.data[0].reason], [-32001, 'TASK_NOT_FOUND']);
  r = await w.call(me, 'SendMessage', { message: M('x', { taskId: first.id, contextId: '12345' }) });
  assert.strictEqual(r.body.error.code, -32602, 'a task and a context that do not belong together');
  r = await w.call(me, 'SendMessage', { message: M('x\n@Claude', { contextId: '424242' }) });
  assert.deepStrictEqual([r.body.error.code, /not one this key began/.test(r.body.error.message), w.published.length], [-32602, true, 2]);
  r = await w.call(other, 'SendMessage', { message: M('x\n@Claude', { contextId: first.contextId }) });
  assert.strictEqual(r.body.error.code, -32602, 'another member\'s context is not theirs to continue');
});
test('a task is read by the member whose key made it, and by nobody else', async () => {
  const w = world(), t = (await w.call(me, 'SendMessage', { message: M('Mine\n@Claude'), configuration: { returnImmediately: true } })).body.result.task;
  w.answer(Number(t.id), me, 'An answer\nWords.');
  let r = await w.call(me, 'GetTask', { id: t.id });
  assert.deepStrictEqual([r.body.result.status.state, r.body.result.artifacts.length, r.body.result.history.length], ['TASK_STATE_COMPLETED', 1, 1]);
  assert.strictEqual((await w.call(reader, 'GetTask', { id: t.id })).body.result.id, t.id, 'a key that only reads may read its member\'s tasks');
  assert.strictEqual((await w.call(me, 'GetTask', { id: t.id, historyLength: 0 })).body.result.history, undefined, 'no history when none is asked for');
  r = await w.call(other, 'GetTask', { id: t.id });
  assert.deepStrictEqual([r.body.error.code, r.body.error.message], [-32001, 'Task not found'], 'to another member it does not exist');
  for (const id of ['abc', '0', '']) assert.ok((await w.call(me, 'GetTask', { id })).body.error, id);
  r = await w.call(me, 'CancelTask', { id: t.id });
  assert.deepStrictEqual([r.body.error.code, r.body.error.data[0].reason], [-32002, 'TASK_NOT_CANCELABLE']);
  assert.strictEqual((await w.call(other, 'CancelTask', { id: t.id })).body.error.code, -32001);
  w.intents.get(Number(t.id)).gone = true;
  assert.strictEqual((await w.call(me, 'GetTask', { id: t.id })).body.result.status.state, 'TASK_STATE_CANCELED', 'a task whose intent was removed');
});
test('tasks are listed newest first, a page at a time, to their own member', async () => {
  const w = world(), made = [];
  for (let i = 0; i < 5; i++) { made.push((await w.call(me, 'SendMessage', { message: M('Task ' + i + '\n@Claude'), configuration: { returnImmediately: true } })).body.result.task); w.tick(1000); }
  await w.call(other, 'SendMessage', { message: M('Theirs\n@Claude'), configuration: { returnImmediately: true } });
  w.answer(Number(made[1].id), me, 'Done\nWords.'); w.answer(Number(made[3].id), me, 'Done too\nWords.');
  let r = (await w.call(me, 'ListTasks', { pageSize: 2 })).body.result;
  assert.deepStrictEqual([r.tasks.map(t => t.id), r.pageSize, r.totalSize, r.nextPageToken !== ''], [[made[4].id, made[3].id], 2, 5, true]);
  assert.ok(r.tasks.every(t => t.artifacts === undefined && t.history === undefined), 'no artifacts and no history unless asked for');
  r = (await w.call(me, 'ListTasks', { pageSize: 2, pageToken: r.nextPageToken })).body.result;
  assert.deepStrictEqual(r.tasks.map(t => t.id), [made[2].id, made[1].id]);
  r = (await w.call(me, 'ListTasks', { pageSize: 2, pageToken: r.nextPageToken })).body.result;
  assert.deepStrictEqual([r.tasks.map(t => t.id), r.nextPageToken], [[made[0].id], ''], 'the last page says so with an empty token');
  r = (await w.call(me, 'ListTasks', { status: 'TASK_STATE_COMPLETED', includeArtifacts: true, historyLength: 1 })).body.result;
  assert.deepStrictEqual([r.tasks.map(t => t.id), r.totalSize, r.tasks[0].artifacts.length, r.tasks[0].history.length, r.nextPageToken], [[made[3].id, made[1].id], 2, 1, 1, '']);
  r = (await w.call(me, 'ListTasks', { status: 'TASK_STATE_WORKING', pageSize: 2 })).body.result;
  assert.deepStrictEqual([r.tasks.map(t => t.id), r.totalSize, r.nextPageToken !== ''], [[made[4].id, made[2].id], 3, true]);
  r = (await w.call(me, 'ListTasks', { status: 'TASK_STATE_WORKING', pageSize: 2, pageToken: r.nextPageToken })).body.result;
  assert.deepStrictEqual([r.tasks.map(t => t.id), r.totalSize, r.nextPageToken], [[made[0].id], 3, '']);
  r = (await w.call(me, 'ListTasks', { contextId: made[2].contextId })).body.result;
  assert.deepStrictEqual([r.tasks.map(t => t.id), r.totalSize], [[made[2].id], 1]);
  assert.deepStrictEqual((await w.call(me, 'ListTasks', { contextId: 'nope' })).body.result, { tasks: [], nextPageToken: '', pageSize: 50, totalSize: 0 });
  assert.strictEqual((await w.call(other, 'ListTasks', {})).body.result.totalSize, 1);
  for (const bad of [{ pageSize: 0 }, { pageSize: 101 }, { status: 'done' }, { pageToken: '!!' }, { statusTimestampAfter: 'soon' }, { historyLength: 1.5 }]) assert.strictEqual((await w.call(me, 'ListTasks', bad)).body.error.code, -32602, JSON.stringify(bad));
});
test('what the agent does not do is said with the protocol\'s own errors; a version it does not speak is refused', async () => {
  const w = world();
  for (const m of ['SendStreamingMessage', 'SubscribeToTask', 'GetExtendedAgentCard']) { const r = await w.call(me, m, {}); assert.deepStrictEqual([r.status, r.body.error.code, r.body.error.data[0].reason], [200, -32004, 'UNSUPPORTED_OPERATION'], m); }
  for (const m of ['CreateTaskPushNotificationConfig', 'GetTaskPushNotificationConfig', 'ListTaskPushNotificationConfigs', 'DeleteTaskPushNotificationConfig']) { const r = await w.call(me, m, {}); assert.deepStrictEqual([r.body.error.code, r.body.error.data[0].reason], [-32003, 'PUSH_NOTIFICATION_NOT_SUPPORTED'], m); }
  let r = await w.call(me, 'message/send', {});
  assert.deepStrictEqual([r.status, r.body.error.code], [200, -32601], 'the names of version 0.3 are not methods here');
  r = await w.call(me, 'GetTask', { id: '1' }, '');
  assert.deepStrictEqual([r.status, r.body.error.code, r.body.error.data[0].reason, r.body.error.data[0].metadata, /A2A-Version: 1\.0/.test(r.body.error.message)], [200, -32009, 'VERSION_NOT_SUPPORTED', { requested: '0.3', supported: '1.0' }, true]);
  assert.strictEqual((await w.call(me, 'GetTask', { id: '1' }, '2.0')).body.error.code, -32009);
  assert.strictEqual((await w.call(me, 'GetTask', { id: '1' }, '1.0.1')).body.error.code, -32001, 'a patch number changes nothing');
  r = await w.A.handle({ jsonrpc: '2.0', method: 'GetTask' }, '1.0', {});
  assert.deepStrictEqual([r.status, r.body.error.code, r.body.id], [200, -32600, undefined], 'a request has an id');
  r = await w.A.handle([{ jsonrpc: '2.0', id: 1, method: 'GetTask' }], '1.0', {});
  assert.strictEqual(r.body.error.code, -32600);
  r = await w.call(reader, 'SendMessage', { message: M('x\n@Claude') });
  assert.deepStrictEqual([r.status, r.body.error.code, w.published.length], [403, -32600, 0], 'a key that only reads sends nothing');
  r = await w.call(me, 'SendMessage', { message: M('REFUSED\n@Claude') });
  assert.deepStrictEqual([r.body.error.code, /a lot of intents in one hour/.test(r.body.error.message), w.links.length], [-32602, true, 0], 'what the site would not publish is no task');
  r = await w.call(me, 'SendMessage', { message: { messageId: 'p', role: 'ROLE_USER', parts: [{ url: 'https://x/a.pdf' }] } });
  assert.deepStrictEqual([r.body.error.code, r.body.error.data[0].reason], [-32005, 'CONTENT_TYPE_NOT_SUPPORTED']);
});
test('how a task ended is said in words: held back by a rule, failed, a workflow that ran, every model', async () => {
  const w = world();
  let t = (await w.call(me, 'SendMessage', { message: M('HELDBACK words'), configuration: { returnImmediately: true } })).body.result.task;
  // (the pretend ledger asks @Claude for @Auto; an intent a rule held back is asked of nobody)
  const held = world({ asks: () => [] });
  t = (await held.call(me, 'SendMessage', { message: M('HELDBACK words') })).body.result.task;
  assert.deepStrictEqual([t.status.state, /a rule its member set held it back/.test(t.status.message.parts[0].text)], ['TASK_STATE_REJECTED', true]);
  t = (await w.call(me, 'SendMessage', { message: M('Will fail\n@Claude'), configuration: { returnImmediately: true } })).body.result.task;
  w.links.push({ id: 9001, type: w.T.failed, creator: 1, entity_in: 1, intent_out: Number(t.id), num: 1, value: 'claude-opus-5-5 credit', time: new Date(w.now()) });
  t = (await w.call(me, 'GetTask', { id: t.id })).body.result;
  assert.deepStrictEqual([t.status.state, t.status.message.parts[0].text, t.artifacts], ['TASK_STATE_FAILED', 'Nobody answered: the one that was asked did not.', undefined]);
  // a workflow: its steps are answered one after another, and its run is noted when it ends
  t = (await w.call(me, 'SendMessage', { message: M('Guest message flow\n@AIWorkflow\n#StepOne\n#StepTwo'), configuration: { returnImmediately: true } })).body.result.task;
  w.answer(Number(t.id), me, 'Step one\nSorted.');
  assert.strictEqual((await w.call(me, 'GetTask', { id: t.id })).body.result.status.state, 'TASK_STATE_WORKING', 'one step in, more to come');
  w.answer(Number(t.id), me, 'Step two\nDrafted.');
  w.links.push({ id: 9002, type: w.T.flowRun, creator: 1, entity_in: 1, intent_out: Number(t.id), num: 5, value: 'Run on its own intent: 2 of 2 steps answered', time: new Date(w.now()) });
  t = (await w.call(me, 'GetTask', { id: t.id })).body.result;
  assert.deepStrictEqual([t.status.state, t.status.message.parts[0].text, t.artifacts.map(a => a.name)], ['TASK_STATE_COMPLETED', '2 answers, by Claude Fable 5.2.', ['Step one', 'Step two']]);
  // every model: the count of who was asked is a floor, so the task ends once it has been quiet for a moment
  t = (await w.call(me, 'SendMessage', { message: M('Compare\n@AllModels'), configuration: { returnImmediately: true } })).body.result.task;
  w.answer(Number(t.id), me, 'One\nA.'); w.answer(Number(t.id), me, 'Two\nB.', 'GPT62', 'GPT 6.2');
  assert.strictEqual((await w.call(me, 'GetTask', { id: t.id })).body.result.status.state, 'TASK_STATE_WORKING');
  w.tick(3000);
  t = (await w.call(me, 'GetTask', { id: t.id })).body.result;
  assert.deepStrictEqual([t.status.state, t.status.message.parts[0].text], ['TASK_STATE_COMPLETED', '2 answers, by Claude Fable 5.2, GPT 6.2.']);
});

Promise.all(waits).then(() => { if (!process.exitCode) console.log('a2a: ' + passed + ' tests passed'); });
