// Mench as an agent other agents call, by the Agent2Agent (A2A) protocol.
//
// Another agent finds this site's Agent Card at /.well-known/agent-card.json, sends a message to /a2a with an API key of a
// member, and gets a task back. Nothing of that is kept anywhere but on Mench:
//
//   the card       is made from Mench each time it is asked for: the site's own name, and a skill for each AI app
//                  Mench lists under @AIApps, called what its entity is called and described by what its entity says
//   a message      is an intent, written as the member the key belongs to, through the site's own way of publishing
//                  (the same door as the API). The AI apps the intent names answer it with that member's own keys, as
//                  they answer any intent. A message that names no AI app is answered by @Auto: an agent that is sent
//                  a message is asked a question, and @Auto is the one model the member's own rules choose
//   a task         is that intent. Its id is the intent's id. Its record is the intent on the list @A2ATask (listed.js), put there for
//                  the member: its number the context, its value the id the sender gave its message. Who was asked stands
//                  beside it on the list @A2AAskedOf, each by their entity, and so does how it was asked, for the member (HOW).
//                  A message with the same id from the same member is the same task: nothing is posted twice
//   a context      is a thread. Its id is the id of the intent that began it. A message sent with a contextId is a
//                  reply to the newest answer of that thread, so the AI that answers reads what came before
//   its state      is read from Mench when it is asked for: the answers to the intent that this member asked for
//                  (each an artifact, in the words of the answer and of the ideas it leads to), the answers that
//                  failed (@FailedAnswer), and for a workflow how its run ended (@AtWorkStatesDone). Nothing is remembered in between
//   who reads it   the member whose key made it, and nobody else: another member's task is not found
//
// Not offered, and said so in the card and by the protocol's own errors: streaming, push notifications, an extended
// card, cancelling (an intent that was asked cannot be unasked), files and structured data in a message, and a further
// message to a task (a task takes one message; the next one starts a new task in the same context).
//
// Read from the protocol's own repository (github.com/a2aproject/A2A: docs/specification.md and specification/a2a.proto,
// releases 1.0.0 of 12 March 2026 and 1.0.1 of 26 May 2026), December 2026. The JSON-RPC binding of version 1.0:
//   every request   POST, application/json, with the header A2A-Version: 1.0 (or ?A2A-Version=1.0). A request without one
//                   is version 0.3, which is not spoken here: VersionNotSupportedError
//   SendMessage     { message: { messageId, role: ROLE_USER, parts: [{ text }], contextId?, taskId? },
//                     configuration?: { returnImmediately?, historyLength?, acceptedOutputModes? } } → { task }
//                   it waits for the task to end unless returnImmediately is true
//   GetTask         { id, historyLength? } → the task        CancelTask { id } → TaskNotCancelableError
//   ListTasks       { contextId?, status?, pageSize?, pageToken?, historyLength?, statusTimestampAfter?, includeArtifacts? }
//                   → { tasks, nextPageToken, pageSize, totalSize }
//   a task          { id, contextId, status: { state, message?, timestamp }, artifacts?, history?, metadata? }
//   its states      TASK_STATE_WORKING, _COMPLETED, _FAILED, _REJECTED, _CANCELED (its intent was removed)
//   errors          -32001 TaskNotFound, -32002 TaskNotCancelable, -32003 PushNotificationNotSupported, -32004
//                   UnsupportedOperation, -32005 ContentTypeNotSupported, -32009 VersionNotSupported; each with
//                   data: [{ "@type": "type.googleapis.com/google.rpc.ErrorInfo", reason, domain: "a2a-protocol.org" }]
'use strict';
const mench = require('../interactions');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { onList } = require('../listed');
// how a message was asked, by which the state of its task is read later: as a workflow, of every model there is, so that more may answer than were counted, in a batch, or of nobody, held back by a rule of its member
const HOW = require('../named')({ flow: 'AIWorkflow', more: 'MoreMayAnswer', batch: 'Batch', held: 'AIGuardrails' });

const VERSION = '1.0', DOMAIN = 'a2a-protocol.org', PATH = '/a2a', CARD = '/.well-known/agent-card.json';
const BORN = { task: 'a2atask', of: 'a2aaskedof', failed: 'failedanswer', done: 'atworkstatesdone', ended: 'cancelled' };
const CODE = { parse: -32700, request: -32600, method: -32601, params: -32602, internal: -32603, taskNotFound: -32001, notCancelable: -32002, noPush: -32003, unsupported: -32004, contentType: -32005, version: -32009 };
const REASON = { [-32001]: 'TASK_NOT_FOUND', [-32002]: 'TASK_NOT_CANCELABLE', [-32003]: 'PUSH_NOTIFICATION_NOT_SUPPORTED', [-32004]: 'UNSUPPORTED_OPERATION', [-32005]: 'CONTENT_TYPE_NOT_SUPPORTED', [-32009]: 'VERSION_NOT_SUPPORTED' };
const STATE = { working: 'TASK_STATE_WORKING', completed: 'TASK_STATE_COMPLETED', failed: 'TASK_STATE_FAILED', canceled: 'TASK_STATE_CANCELED', rejected: 'TASK_STATE_REJECTED' };
const STATES = new Set(['TASK_STATE_UNSPECIFIED', 'TASK_STATE_SUBMITTED', 'TASK_STATE_WORKING', 'TASK_STATE_COMPLETED', 'TASK_STATE_FAILED', 'TASK_STATE_CANCELED', 'TASK_STATE_INPUT_REQUIRED', 'TASK_STATE_REJECTED', 'TASK_STATE_AUTH_REQUIRED']);
const ENDED = new Set([STATE.completed, STATE.failed, STATE.canceled, STATE.rejected]);
const STREAMS = new Set(['SendStreamingMessage', 'SubscribeToTask']), PUSHES = new Set(['CreateTaskPushNotificationConfig', 'GetTaskPushNotificationConfig', 'ListTaskPushNotificationConfigs', 'DeleteTaskPushNotificationConfig']);
// how long a send waits for its task, how long a task may be quiet before it is taken to be over, and the sizes of things
const MOST = Object.assign(require('../numbers')({ wait: ['SecondsAnAgentWaitsForUs', 1000], look: 'MillisecondsBetweenLooksAtATask', quiet: ['QuietMinutesBeforeATaskEnds', 60000],
  give: ['MinutesATaskIsGiven', 60000], batch: ['HoursABatchIsWaitedFor', 3600000], settle: 'MillisecondsATaskSettles',
  flowQuiet: ['QuietSecondsBetweenAgents', 1000], text: 'CharactersInTheMessageOfAnAgent', words: 'CharactersGivenToAnAgent',
  ideas: 'IdeasGivenToAnAgent', list: 'TasksListedForAnAgent' }), { id: 200 });
const { REPLY, NEXT, LISTED_INTENT: LISTED } = require('../ids'), { ASKS } = require('./3895805.tally');
const N = Number;
const plainObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
const iso = t => new Date(t).toISOString();

// An error as the protocol's JSON-RPC binding says it: a code, a message, and for the protocol's own errors what kind it is.
class Fail extends Error { constructor(code, message, meta) { super(message); this.code = code; this.meta = meta; } }
const errorOf = (id, e) => ({ jsonrpc: '2.0', ...(id === undefined ? {} : { id }), error: { code: e.code, message: e.message,
  ...(REASON[e.code] ? { data: [{ '@type': 'type.googleapis.com/google.rpc.ErrorInfo', reason: REASON[e.code], domain: DOMAIN, ...(e.meta ? { metadata: e.meta } : {}) }] } : {}) } });

// The version a request says it speaks: Major.Minor. A request that says none is 0.3, as the protocol has it.
const versionOf = said => { const m = /^\s*(\d+)\.(\d+)(?:\.\d+)?\s*$/.exec(String(said ?? '')); return m ? m[1] + '.' + m[2] : String(said ?? '').trim() ? 'unknown' : '0.3'; };

// The words of a message: its text parts, in order. A part that is a file or structured data is not taken.
function wordsOf(message) {
  if (!plainObject(message)) throw new Fail(CODE.params, Sx('SayAMessageIsNeededMessageIdRoleParts0e4m', "A message is needed: { messageId, role, parts }"));
  if (typeof message.messageId !== 'string' || !message.messageId.trim() || message.messageId.length > MOST.id || /[\n\r]/.test(message.messageId)) throw new Fail(CODE.params, Sx('SayAMessageHasAMessageIdOneLineOfTextCharacters01dd', "A message has a messageId: one line of text, {} characters at most", MOST.id));
  if (message.role !== 'ROLE_USER') throw new Fail(CODE.params, Sx('SayAMessageSentToAnAgentHasTheRoleROLEUSER1x38', "A message sent to an agent has the role ROLE_USER"));
  if (!Array.isArray(message.parts) || !message.parts.length) throw new Fail(CODE.params, Sx('SayAMessageHasAtLeastOnePart', "A message has at least one part"));
  const words = [];
  for (const p of message.parts) {
    if (!plainObject(p)) throw new Fail(CODE.params, Sx('SayEachPartOfAMessageIsAnObject', "Each part of a message is an object"));
    const kinds = ['text', 'raw', 'url', 'data'].filter(k => p[k] !== undefined);
    if (kinds.length !== 1) throw new Fail(CODE.params, Sx('SayEachPartHoldsExactlyOneOfTextRawUrlOrData7022', "Each part holds exactly one of text, raw, url or data"));
    if (kinds[0] !== 'text' || typeof p.text !== 'string' || (p.mediaType !== undefined && !/^text\/(plain|markdown)\b/i.test(String(p.mediaType)))) throw new Fail(CODE.contentType, Sx('SayThisAgentReadsPlainTextAPartThatIsAFileOrStr0mxp', "This agent reads plain text: a part that is a file or structured data is not taken"), { mediaType: String(p.mediaType || (kinds[0] === 'text' ? 'text' : kinds[0])).slice(0, 80) });
    words.push(p.text);
  }
  const text = words.join('\n').replace(/\r\n?/g, '\n').trim();
  if (!text) throw new Fail(CODE.params, Sx('SayTheMessageSaysNothing', "The message says nothing"));
  if (text.length > MOST.text) throw new Fail(CODE.params, Sx('SayAMessageIsCharactersAtMost94g8', "{A message} is {} characters at most", MOST.text));
  return text;
}
// What a send asks for beside its message: whether to wait, how much history, and what it can read back.
function configOf(c) {
  if (c === undefined || c === null) return { now: false, history: undefined };
  if (!plainObject(c)) throw new Fail(CODE.params, Sx('SayConfigurationIsAnObject5b1q', "configuration is an object"));
  if (c.returnImmediately !== undefined && typeof c.returnImmediately !== 'boolean') throw new Fail(CODE.params, Sx('SayReturnImmediatelyIsTrueOrFalse900l', "returnImmediately is true or false"));
  if (c.acceptedOutputModes !== undefined && (!Array.isArray(c.acceptedOutputModes) || (c.acceptedOutputModes.length && !c.acceptedOutputModes.some(m => /^\s*(text\/plain\b|text\/\*|\*\/\*)/i.test(String(m)))))) throw new Fail(CODE.contentType, Sx('SayThisAgentAnswersInPlainTextWhichTheSenderDoe8qq7', "This agent answers in plain text, which the sender does not accept"), { mediaType: 'text/plain' });
  if (c.taskPushNotificationConfig !== undefined && c.taskPushNotificationConfig !== null) throw new Fail(CODE.noPush, Sx('SayThisAgentSendsNoPushNotificationsAskForTheTa33es', "This agent sends no push {notifications}: ask for the task with GetTask"));
  return { now: c.returnImmediately === true, history: historyOf(c.historyLength) };
}
const historyOf = h => { if (h === undefined || h === null) return undefined; if (!Number.isInteger(h) || h < 0) throw new Fail(CODE.params, Sx('SayHistoryLengthIsAWholeNumber0OrMore8djc', "historyLength is a whole number, 0 or more")); return h; };
// Whether a text names one of these entities by its handle.
const names = (text, handles) => handles.some(h => new RegExp('(^|[^A-Za-z0-9_])@' + String(h).replace(/[^A-Za-z0-9_]/g, '') + '(?![A-Za-z0-9_])', 'i').test(text));
// The words of an intent, without the lines that only reference something: what a reader would read out.
const spoken = text => String(text || '').split('\n').filter(l => !/^[ \t]*[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]+(?:[ \t]|$)/.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();

// Where a task stands, from what Mench holds of it. `asked`: how many were asked; `answers` and `failures`: how
// many answered and how many failed; `flow`: it runs a workflow, and `ran` says its run was noted; `every`: more
// answers may come than were counted when it was asked; `batch`: its answers come when their batch does;
// `age` and `quiet`: how long ago it was sent, and how long ago anything last came of it (milliseconds).
function stateOf({ asked = 0, answers = 0, failures = 0, flow = false, ran = false, every = false, batch = false, removed = false, age = 0, quiet = 0 }) {
  if (removed) return STATE.canceled;
  if (!asked) return failures ? STATE.failed : STATE.rejected;
  const over = answers ? STATE.completed : STATE.failed;
  if (flow) return ran ? over : answers && quiet > MOST.flowQuiet ? STATE.completed : age > MOST.give && quiet > MOST.quiet ? over : STATE.working;
  if (answers + failures >= asked && (!every || quiet > MOST.settle)) return over;
  if (batch) return age > MOST.batch ? over : STATE.working;
  return age > MOST.give && quiet > MOST.quiet ? over : STATE.working;
}

// The Agent Card: who this agent is, where it is asked, how a sender proves who it sends for, and what it can be asked.
// `apps`: the AI apps of Mench, as ai.apps() lists them. Every word in it is Mench's or a text of the site.
function card({ name, where, page, version, apps = [] }) {
  const tagsOf = a => ['ai', a.auto ? 'router' : a.all || a.every ? 'every-model' : a.makes === 'image' ? 'pictures' : a.makes === 'video' ? 'video' : a.batch ? 'batch' : a.team ? 'team' : a.flow ? 'workflow' : a.sandbox ? 'code' : a.rank ? 'ranking' : a.command || a.beside ? 'command' : 'model'];
  // a command that only says something beside an AI app (@DeepThinking) is shown beside the one that chooses a model;
  // one that is for loops alone (@EmailAnswer) does nothing for a message, and is no skill
  const auto = apps.find(a => a.auto), askOf = a => a.beside && auto ? auto.handle + ' @' + a.handle : a.handle;
  return {
    name: String(name), description: Sx('SayIsAnOpenSocialNetworkOfEntitiesAndIntentsAsA79qr', "{} is an open social network of {entities} and {intents}. As {an agent}, it keeps each {message} it is sent as {an intent} written by the {member} whose API key came with it, read by that {member} alone unless the {message} names who reads it, and the {AI models} that {intent} names answer it with that {member}'s own AI keys. Name one with @ and its {handle}, as each {skill} says. {A message} that names none is answered by {@Auto}, the one {model} that {member}'s own rules choose. The answers are the {task}'s artifacts.", String(name)),
    supportedInterfaces: [{ url: where + PATH, protocolBinding: 'JSONRPC', protocolVersion: VERSION }],
    provider: { organization: String(name), url: where },
    version: String(version || '1.0.0'), documentationUrl: where + page,
    capabilities: { streaming: false, pushNotifications: false, extendedAgentCard: false },
    securitySchemes: { memberKey: { httpAuthSecurityScheme: { scheme: 'Bearer', description: Sx('SayAnAPIKeyOfAMemberMadeByThatMemberAtAKeyThatM7e2c', "An API key of {a member}, made by that {member} at {}. A key that may write sends messages; any key reads the tasks it made.", where + page) } } },
    securityRequirements: [{ schemes: { memberKey: { list: [] } } }],
    defaultInputModes: ['text/plain'], defaultOutputModes: ['text/plain'],
    skills: apps.filter(a => !a.emails).map(a => ({ id: a.handle, name: a.name || a.handle, description: (String(a.about || '').replace(/\s+/g, ' ').trim() || (a.name || a.handle)).slice(0, 700), tags: tagsOf(a),
      examples: [Sx('SayWhatShouldAHostCheckBeforeAGuestArrives4j6o', "@{} What should a host check before {a guest} arrives?", askOf(a))] }))
  };
}

module.exports = ({ q, pub, idsOf, log = () => {}, now = Date.now, sleep = ms => new Promise(r => setTimeout(r, ms)) }) => {
  const lists = async () => { const at = await idsOf(q, Object.values(BORN)); return { task: at[BORN.of] ? at[BORN.task] || 0 : 0, of: at[BORN.of] || 0, failed: at[BORN.failed] || 0, over: [at[BORN.done], at[BORN.ended]].filter(Boolean) }; };
  // The record of one task, as its link keeps it: { link, intent, context, at, messageId }; and whom it was asked of, and how: { asked: [handles], how: a Set }.
  const recordOf = r => ({ link: N(r.id), intent: N(r.intent_out), context: N(r.num) || N(r.intent_out), at: new Date(r.time).getTime(), messageId: String(r.value || '') });
  const askedOf = async (me, rec, t) => { const rows = await mench.links(q, { with: { u: 'entity_in' }, entity_type: LISTED, entity_out: t.of, intent_out: rec.intent, entity_creator: me.id }, 'l.entity_in, l.value, u.handle', 'l.id'); return { asked: rows.filter(r => !r.value).map(r => r.handle), how: new Set(rows.map(r => HOW.of(r.value)).filter(Boolean)) }; };
  const ROWS = `SELECT l.id, l.intent_out, l.num, l.value, c.time FROM mench.active_links l JOIN mench.interactions c ON c.id = l.id WHERE ${onList('l', '$1')} AND l.entity_in = $2 AND l.intent_in IS NULL`;
  async function recordBy(me, intentId) { const t = await lists(); if (!t.task || !/^\d{1,18}$/.test(String(intentId))) return null; const [r] = await q(ROWS + ` AND l.intent_out = $3 ORDER BY l.id LIMIT 1`, [t.task, me.id, N(intentId)]); return r ? recordOf(r) : null; }
  async function recordSent(me, messageId) { const t = await lists(); if (!t.task) return null; const [r] = await q(ROWS + ` AND l.value = $3 ORDER BY l.id LIMIT 1`, [t.task, me.id, messageId]); return r ? recordOf(r) : null; }
  // An intent's words as a reader reads them: the entities and intents it names by what they are called now.
  const said = async body => pub.named(String(body || ''), await pub.lookup(q, [body], []));

  // One task, read whole from Mench. `history`: how many of its messages to give (a task has one); `artifacts`: whether to give its answers.
  async function taskOf(me, rec, where, { history, artifacts = true } = {}) {
    const t = await lists(), { asked, how } = await askedOf(me, rec, t), [intent] = await mench.intents(q, { id: rec.intent, entity_creator: me.id }, 'p.id, p.hashtag, p.body');
    // the answers this member asked for, oldest first; and the answers that failed
    const answers = intent ? await mench.links(q, { with: { p: 'intent_in', u: 'p.entity_creator', c: 'p.id' }, intent_out: rec.intent, entity_type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, if: `EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = p.id AND k.entity_in = :me AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY(:asks))`, given: { me: me.id, asks: ASKS() } }, 'p.id, p.hashtag, p.body, u.handle, u.name, c.time', 'p.id', 40) : [];
    const failures = intent && t.failed ? await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: t.failed, intent_out: rec.intent, entity_in: me.id }, 'l.value, c.time', 'l.id', 40) : [];
    const flow = how.has('flow');
    // the run this intent set off, where it is done or ended (apps/5706747.js)
    const ran = flow && intent ? (await mench.links(q, { entity_type: LISTED, entity_out: t.over, entity_in: me.id, intent_in: rec.intent }, '1', '', 1)).length > 0 : false;
    const last = Math.max(rec.at, ...answers.map(a => new Date(a.time).getTime()), ...failures.map(f => new Date(f.time).getTime()));
    const state = stateOf({ asked: asked.length, answers: answers.length, failures: failures.length, flow, ran, every: how.has('more'), batch: how.has('batch'), removed: !intent, age: now() - rec.at, quiet: now() - last });
    const by = [...new Set(answers.map(a => a.name || a.handle))].slice(0, 6).join(', ');
    const says = state === STATE.canceled ? Sx('SayTheIntentThisTaskWasIsNoLongerThere6svu', "The {intent} this task was is no longer there.")
      : state === STATE.rejected ? (how.has('held') ? Sx('SayTheMessageWasPublishedAndSentToNoAIModelARul2ent', "The message was published, and sent to no {AI model}: a rule its {member} set held it back.") : Sx('SayTheMessageWasPublishedAndNobodyCouldBeAskedI4r0k', "The message was published, and nobody could be asked: its {member} has no {AI model} connected with a key that could answer it."))
      : state === STATE.failed ? (failures.length ? Sx('SayNobodyAnsweredDidNot1wpf', "Nobody answered: {} did not.", failures.length === 1 ? Sx('SayTheOneThatWasAsked6yrf', "the one that was asked") : Sx('SayTheThatWereAsked4kjj', "the {} that were asked", failures.length)) : Sx('SayNoAnswerCame0ags', "No answer came."))
      : state === STATE.completed ? (answers.length === 1 ? Sx('SayAnsweredBy1ex2', "Answered by {}.", by) : Sx('SayAnswersBy70sr', "{} answers, by {}.", answers.length, by))
      : answers.length ? Sx('SaySoFarByMoreAreOnTheirWay6xdm', "{} so far, by {}. More are on their way.", answers.length === 1 ? Sx('Say1Answer4hl9', "1 answer") : Sx('SayAnswers0bff', "{} answers", answers.length), by) : Sx('SayAskedOfNoAnswerYet7l32', "Asked of {}. No answer yet.", asked.map(h => '@' + h).join(', '));
    const id = String(rec.intent), contextId = String(rec.context);
    const out = { id, contextId, status: { state, message: { messageId: 'status-' + id + '-' + answers.length + '-' + failures.length, role: 'ROLE_AGENT', parts: [{ text: says }], contextId, taskId: id }, timestamp: iso(last) } };
    if (artifacts && answers.length) {
      out.artifacts = [];
      for (const a of answers) {
        // an answer is its lead and the ideas the lead leads to, each an intent of the same writer
        const ideas = await mench.links(q, { with: { p: 'intent_out', p2: 'intent_in' }, intent_in: a.id, entity_type: NEXT, if: 'p.entity_creator = p2.entity_creator' }, 'p.body', 'l.id', MOST.ideas);
        const lead = spoken(await said(a.body)), rest = []; for (const i of ideas) rest.push(spoken(await said(i.body)));
        const words = [lead, ...rest].filter(Boolean).join('\n\n').slice(0, MOST.words);
        out.artifacts.push({ artifactId: String(a.id), name: (lead.split('\n')[0] || '#' + a.hashtag).slice(0, 200), description: Sx('SayAnsweredBy4uj7', "Answered by {} (@{})", a.name || a.handle, a.handle), parts: [{ text: words || '#' + a.hashtag, mediaType: 'text/plain' }],
          metadata: { hashtag: a.hashtag, url: where + '/' + a.hashtag, by: '@' + a.handle, at: iso(a.time) } });
      }
    }
    if (history !== 0 && intent) out.history = [{ messageId: rec.messageId, role: 'ROLE_USER', parts: [{ text: spoken(await said(intent.body)) || '#' + intent.hashtag }], contextId, taskId: id }];
    if (intent) out.metadata = { hashtag: intent.hashtag, url: where + '/' + intent.hashtag, asked: asked.map(h => '@' + h) };
    return out;
  }

  // The intent a new message in a context answers: the newest answer of the context's newest task, or that task's own intent.
  async function tipOf(me, context) {
    const t = await lists(), [r] = t.task ? await q(ROWS + ` AND l.num = $3 ORDER BY l.id DESC LIMIT 1`, [t.task, me.id, N(context)]) : [];
    if (!r) return null;
    const [a] = await mench.links(q, { with: { p: 'intent_in' }, intent_out: N(r.intent_out), entity_type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, if: `EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = p.id AND k.entity_in = :me AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY(:asks))`, given: { me: me.id, asks: ASKS() } }, 'p.hashtag', 'p.id + 0 DESC', 1);
    if (a) return a.hashtag;
    const [p] = await mench.intents(q, { id: N(r.intent_out), entity_creator: me.id }, 'hashtag');
    return p ? p.hashtag : null;
  }

  /* ---------- the operations ---------- */
  // ctx: { me, site: { id, name }, where, apps, publish(text) → { status, data }, replyMark() }
  async function send(params, ctx) {
    const { me } = ctx;
    if (me.scope === 'read') throw Object.assign(new Fail(CODE.request, Sx('SayThisKeyMayReadAndNothingElseAMessageIsSentWi1cwu', "This key may read and nothing else: a message is sent with a key that may write")), { status: 403 });
    if (!plainObject(params)) throw new Fail(CODE.params, Sx('SayAMessageIsNeededMessageIdRoleParts0e4m', "A message is needed: { messageId, role, parts }"));
    const text = wordsOf(params.message), conf = configOf(params.configuration), m = params.message, t = await lists();
    if (!t.task) throw new Fail(CODE.internal, Sx('SayMenchIsNotReadyForTasksYet', "{Mench} is not ready for tasks yet"));
    for (const k of ['taskId', 'contextId']) if (m[k] !== undefined && (typeof m[k] !== 'string' || !m[k].trim() || m[k].length > MOST.id)) throw new Fail(CODE.params, Sx('SayIsText8u2t', "{} is text", k));
    // the same message from the same member is the same task: it is not posted a second time
    const had = await recordSent(me, m.messageId);
    if (had) return { task: await settled(me, had, ctx.where, conf) };
    if (m.taskId !== undefined) {
      const on = await recordBy(me, m.taskId);
      if (!on) throw new Fail(CODE.taskNotFound, Sx('SayTaskNotFound', "Task not found"), { taskId: m.taskId.slice(0, 80) });
      if (m.contextId !== undefined && String(on.context) !== m.contextId) throw new Fail(CODE.params, Sx('SayThatTaskBelongsToAnotherContextThanTheOneNam9z4z', "That task belongs to another context than the one named"));
      throw new Fail(CODE.unsupported, Sx('SayATaskHereTakesOneMessageSendTheNextOneWithou3e6h', "A task here takes one message. Send the next one without a taskId and with its contextId: it starts a new task in the same {conversation}"), { taskId: m.taskId.slice(0, 80) });
    }
    let reply = '';
    if (m.contextId !== undefined) { reply = /^\d{1,18}$/.test(m.contextId) ? await tipOf(me, m.contextId) : null; if (!reply) throw new Fail(CODE.params, Sx('SayThatContextIsNotOneThisKeyBeganLeaveContextI4zgx', "That context is not one this key began: leave contextId out to begin a new one")); }
    // an agent that is sent a message is asked a question: one that names no AI app is answered by @Auto
    // (one that answers an intent with a line of its own, as a reply to a workflow of its member does, is published as it is)
    // (an AI command that only says something beside an AI app, as @DeepThinking does, names nobody to answer)
    const apps = ctx.apps || [], auto = apps.find(a => a.auto), asksSomeone = names(text, apps.filter(a => !a.beside).map(a => a.handle)) || /^[ \t]*\+#[A-Za-z0-9_]/m.test(text);
    const body = text + (asksSomeone || !auto ? '' : '\n@' + auto.handle) + (reply ? '\n' + (await ctx.replyMark()) + reply : '');
    const r = await ctx.publish(body), d = (r && r.data) || {};
    if (!r || r.status >= 400 || d.ok === false || !d.id) throw Object.assign(new Fail(r && r.status >= 500 ? CODE.internal : CODE.params, String(d.error || Sx('SayTheMessageCouldNotBePublished', "The message could not be published")).slice(0, 300)), r && r.status === 429 ? { status: 429 } : {});
    const asked = (Array.isArray(d.asks) ? d.asks : []).map(String).filter(h => /^[A-Za-z0-9_]{1,60}$/.test(h)), of = h => apps.find(a => String(a.handle).toLowerCase() === h.toLowerCase()) || {};
    const flow = apps.find(a => a.flow), ranFlow = (flow && names(body, [flow.handle])) || asked.some(h => of(h).flow);
    const how = [ranFlow && 'flow', apps.some(a => (a.all || a.every) && names(body, [a.handle])) && 'more', Array.isArray(d.batched) && d.batched.length && 'batch', d.stopped && 'held'].filter(Boolean);
    const context = m.contextId !== undefined ? N(m.contextId) : N(d.id);
    const whom = new Map((asked.length ? await mench.entities(q, { named: asked }, 'id, handle') : []).map(u => [String(u.handle).toLowerCase(), N(u.id)])), at = { type: LISTED, intent_out: N(d.id) };
    await mench.writeAll(q, ctx.site.id, me.id, [{ ...at, entity_in: me.id, entity_out: t.task, num: context, value: m.messageId }, ...asked.map(h => whom.get(h.toLowerCase())).filter(Boolean).map(id => ({ ...at, entity_in: id, entity_out: t.of })), ...how.map(k => ({ ...at, entity_in: me.id, entity_out: t.of, value: HOW[k] }))]);
    log('[a2a] member ' + me.id + ' sent a message: intent ' + N(d.id) + ', context ' + context + ', asked ' + (asked.join(', ') || 'nobody'));      // who was asked, never what was said
    return { task: await settled(me, await recordBy(me, d.id), ctx.where, conf) };
  }
  // A task as a send answers with it: at once when asked to, otherwise once it has ended, or as it stands when the wait is up.
  async function settled(me, rec, where, conf) {
    let task = await taskOf(me, rec, where, { history: conf.history });
    for (const until = now() + MOST.wait; !conf.now && !ENDED.has(task.status.state) && now() < until;) { await sleep(MOST.look); task = await taskOf(me, rec, where, { history: conf.history }); }
    return task;
  }
  async function get(params, ctx) {
    if (!plainObject(params) || typeof params.id !== 'string' || !params.id.trim()) throw new Fail(CODE.params, Sx('SayGetTaskTakesTheIdOfATask3l9h', "GetTask takes the id of a task"));
    const rec = await recordBy(ctx.me, params.id);
    if (!rec) throw new Fail(CODE.taskNotFound, Sx('SayTaskNotFound', "Task not found"), { taskId: params.id.slice(0, 80) });      // another member's task is not found either: nothing says it exists
    return taskOf(ctx.me, rec, ctx.where, { history: historyOf(params.historyLength) });
  }
  async function cancel(params, ctx) {
    if (!plainObject(params) || typeof params.id !== 'string' || !params.id.trim()) throw new Fail(CODE.params, Sx('SayCancelTaskTakesTheIdOfATask5hvm', "CancelTask takes the id of a task"));
    const rec = await recordBy(ctx.me, params.id);
    if (!rec) throw new Fail(CODE.taskNotFound, Sx('SayTaskNotFound', "Task not found"), { taskId: params.id.slice(0, 80) });
    throw new Fail(CODE.notCancelable, Sx('SayATaskHereIsAnIntentThatWasPublishedAndAskedI4ot3', "A task here is {an intent} that was published and asked: it cannot be cancelled. Its {member} removes the {intent} on the {site}"), { taskId: params.id.slice(0, 80) });
  }
  async function list(params, ctx) {
    const p = plainObject(params) ? params : {}, t = await lists(), me = ctx.me;
    if (p.pageSize !== undefined && (!Number.isInteger(p.pageSize) || p.pageSize < 1 || p.pageSize > 100)) throw new Fail(CODE.params, Sx('SayPageSizeIsAWholeNumberFrom1To1005y6m', "pageSize is a whole number from 1 to 100"));
    if (p.status !== undefined && !STATES.has(p.status)) throw new Fail(CODE.params, Sx('SayStatusIsOneOfTheTaskStatesSuchAsTASKSTATECOM4391', "status is one of the task states, such as TASK_STATE_COMPLETED"));
    if (p.contextId !== undefined && (typeof p.contextId !== 'string' || !/^\d{1,18}$/.test(p.contextId))) return { tasks: [], nextPageToken: '', pageSize: p.pageSize || 50, totalSize: 0 };
    const after = p.statusTimestampAfter === undefined ? 0 : Date.parse(String(p.statusTimestampAfter));
    if (Number.isNaN(after)) throw new Fail(CODE.params, Sx('SayStatusTimestampAfterIsATimeSuchAs20261210T103h8g', "statusTimestampAfter is a time, such as 2026-12-10T10:00:00Z"));
    let from = 0; if (p.pageToken !== undefined && p.pageToken !== '') { from = N(Buffer.from(String(p.pageToken), 'base64url').toString('utf8')); if (!Number.isInteger(from) || from < 1) throw new Fail(CODE.params, Sx('SayThatPageTokenIsNotOneThisAgentGave9ufp', "That pageToken is not one this agent gave")); }
    const size = p.pageSize || 50, history = historyOf(p.historyLength), filtered = p.status !== undefined || after > 0;
    if (!t.task) return { tasks: [], nextPageToken: '', pageSize: size, totalSize: 0 };
    const where = (p.contextId !== undefined ? ` AND l.num = ${N(p.contextId)}` : '');
    const [{ n: total }] = await q(`SELECT count(*)::int AS n FROM mench.active_links l WHERE ${onList('l', '$1')} AND l.entity_in = $2 AND l.intent_in IS NULL` + where, [t.task, me.id]);
    // newest first. Filtered by state or by time, the newest MOST.list are all read: what fits is counted, and a page of it is given
    const rows = await q(ROWS + where + (from && !filtered ? ` AND l.id < ${from}` : '') + ` ORDER BY l.id DESC LIMIT $3`, [t.task, me.id, filtered ? MOST.list : size + 1]);
    const tasks = []; let next = '', fits = 0, lastId = 0;
    for (const r of rows) {
      if (!filtered && tasks.length >= size) { next = Buffer.from(String(lastId)).toString('base64url'); break; }
      const task = await taskOf(me, recordOf(r), ctx.where, { history: history === undefined ? 0 : history, artifacts: p.includeArtifacts === true });
      if ((p.status !== undefined && task.status.state !== p.status) || (after && Date.parse(task.status.timestamp) < after)) continue;
      fits++;
      if (from && filtered && N(r.id) >= from) continue;                 // given on an earlier page
      if (tasks.length >= size) { if (!next) next = Buffer.from(String(lastId)).toString('base64url'); continue; }
      tasks.push(task); lastId = N(r.id);
    }
    return { tasks, nextPageToken: next, pageSize: size, totalSize: filtered ? fits : N(total) };
  }

  // One request. `said`: the version it says it speaks (its A2A-Version header, or the same in its address).
  // Answers { status, body }.
  async function handle(msg, said, ctx) {
    // An error of the protocol is an answer like any other: HTTP 200 with the error in it, as the protocol's reference
    // server gives it and its clients expect it. Only who may ask is said by the HTTP status (a key that only reads: 403).
    const bad = (status, id, e) => ({ status, body: errorOf(id, e) });
    if (!plainObject(msg) || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return bad(200, undefined, new Fail(CODE.request, Sx('SayThisAddressSpeaksJSONRPC20Jsonrpc20Id1Method06tf', "This address speaks JSON-RPC 2.0: {\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"GetTask\",\"params\":{\"id\":\"…\"}}")));
    const id = msg.id;
    if (id === undefined || id === null || (typeof id !== 'string' && !Number.isInteger(id))) return bad(200, undefined, new Fail(CODE.request, Sx('SayTheIdOfARequestIsTextOrAWholeNumber', "The id of a request is text or a whole number")));
    const version = versionOf(said);
    if (version !== VERSION) return bad(200, id, new Fail(CODE.version, version === '0.3' ? Sx('SayThisAgentSpeaksVersionOfTheProtocolSaySoWith651d', "This agent speaks version {} of the protocol. Say so with the header A2A-Version: {}; a request that names no version is taken as 0.3", VERSION, VERSION) : Sx('SayThisAgentSpeaksVersionOfTheProtocol50iz', "This agent speaks version {} of the protocol", VERSION), { requested: version, supported: VERSION }));
    try {
      const m = msg.method, params = msg.params;
      if (STREAMS.has(m)) throw new Fail(CODE.unsupported, Sx('SayThisAgentDoesNotStreamSendWithSendMessageAnd5gs1', "This agent does not stream: send with SendMessage and ask for the task with GetTask"));
      if (PUSHES.has(m)) throw new Fail(CODE.noPush, Sx('SayThisAgentSendsNoPushNotificationsAskForTheTa33es', "This agent sends no push {notifications}: ask for the task with GetTask"));
      if (m === 'GetExtendedAgentCard') throw new Fail(CODE.unsupported, Sx('SayThisAgentHasOneCardThePublicOne2oou', "This agent has one card, the public one"));
      const result = m === 'SendMessage' ? await send(params, ctx) : m === 'GetTask' ? await get(params, ctx) : m === 'ListTasks' ? await list(params, ctx) : m === 'CancelTask' ? await cancel(params, ctx) : null;
      if (result === null) return bad(200, id, new Fail(CODE.method, Sx('SayMethodNotFound30p0', "Method not found: {}", m.slice(0, 60))));
      return { status: 200, body: { jsonrpc: '2.0', id, result } };
    } catch (e) {
      if (e instanceof Fail) return bad(e.status || 200, id, e);
      throw e;
    }
  }
  return { handle, taskOf, recordBy };
};
module.exports.card = card;
module.exports.stateOf = stateOf;
module.exports.wordsOf = wordsOf;
module.exports.configOf = configOf;
module.exports.versionOf = versionOf;
module.exports.errorOf = errorOf;
module.exports.names = names;
module.exports.spoken = spoken;
module.exports.Fail = Fail;
module.exports.BORN = BORN;
module.exports.CODE = CODE;
module.exports.STATE = STATE;
module.exports.VERSION = VERSION;
module.exports.PATH = PATH;
module.exports.CARD = CARD;
module.exports.MOST = MOST;
