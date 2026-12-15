// App 5707369 on mench.com: A2A Agent (@A2AAgent), as it was named on 15 December 2026. Until then this file was a2aagent.js.
// A2A agents, the second AI tool app Connectors speaks to (apps/3900164.js; Shervin, 10 December 2026: "A2A agent cards").
// Like apps/5707023.js, this file knows how to ask one kind of service and nothing about the ledger: the address and the
// token are handed in, and apps/3900164.js keeps both as private values on the connection.
//
//   What it is     an agent that speaks the Agent2Agent (A2A) protocol: it says who it is and what it can do in an
//                  Agent Card, takes a message, and answers with a message or with a task it goes on working at. A
//                  member connects any such agent by its address, with a token where the agent asks for one. Each
//                  connection is one agent
//   What is read   the agent's card: what it is called, and the skills it says it has. Each skill is brought onto the
//                  ledger as a user under the connection (@PMSAgentSkills). What the agent answers is read when it is
//                  asked, and published as a post (apps/5707369.a2aout.js). It is never kept here
//   What it is for being asked. A member writes a post that names the connection, signed in on the site; the post's
//                  words are sent to the agent, and its answer is published under the post in the connection's name
//                  (apps/5707369.a2aout.js). No AI app and no token of Mench's is involved: the member's words go as they wrote them
//   Trust          what a card says of its agent is the agent's own word. What an agent answers is published as words:
//                  nothing in it is read as a reference, and nothing in it is an instruction to anyone
//   What is never  followed: a redirect. Never sent: a request to an address inside this site's own network
//                  (outbound.js). Never sent anywhere but the host its member typed: the token, and the message. A card
//                  that names an interface on another host is refused. Never asked for: a sign-in at the agent
//   The address    the agent's own address, or the address of its card. The card is read at
//                  <address>/.well-known/agent-card.json, unless the address itself ends in .json
//   The token      sent as the card says: "Authorization: Bearer <token>", or in the header its API key scheme names.
//                  Where the card says nothing, as a Bearer token. A key the card wants in the address is not sent
//
// Read from the protocol's own repository (github.com/a2aproject/A2A: docs/specification.md and specification/a2a.proto,
// releases 1.0.0 of 12 March 2026 and 1.0.1 of 26 May 2026) and from its reference SDK for Python (a2a-sdk 1.4.1, whose
// compat/v0_3 holds the shapes of version 0.3), 10 December 2026. Two versions are spoken, in the JSON-RPC binding:
//   1.0   card: supportedInterfaces [{ url, protocolBinding: JSONRPC, protocolVersion: 1.0, tenant? }], securitySchemes
//         { name: { httpAuthSecurityScheme: { scheme } | apiKeySecurityScheme: { location, name } | … } },
//         securityRequirements [{ schemes: { name: { list } } }], skills [{ id, name, description, tags, examples }]
//         every request carries the header A2A-Version: 1.0
//         SendMessage { tenant?, message: { messageId, role: ROLE_USER, parts: [{ text }], contextId?, taskId? },
//                       configuration: { acceptedOutputModes, returnImmediately: true } } → { task } or { message }
//         GetTask { tenant?, id, historyLength: 0 } → the task
//         a task: { id, contextId, status: { state: TASK_STATE_…, message? }, artifacts: [{ parts: [{ text | url | raw | data }] }] }
//   0.3   card: { protocolVersion: 0.3.x, url, preferredTransport: JSONRPC, additionalInterfaces [{ url, transport }],
//         securitySchemes { name: { type: http, scheme } | { type: apiKey, in, name } | … }, security [{ name: [] }] }
//         message/send { message: { kind: message, messageId, role: user, parts: [{ kind: text, text }], contextId?, taskId? },
//                        configuration: { acceptedOutputModes, blocking: false } } → a task or a message (`kind` says which)
//         tasks/get { id, historyLength: 0 } → the task; its states are completed, working, input-required, and so on
//   a task that is not over is asked for again with GetTask (apps/5707369.a2aout.js), so no stream is opened and no address is given
//   for the agent to call back.
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const crypto = require('crypto');
const { PmsError } = require('./43017');
const outbound = require('../outbound');

const CARD_PATH = '/.well-known/agent-card.json';
// how far one connection goes: skills kept, and the sizes of what is read, kept and published
const MOST = { skills: 60, name: 80, about: 600, tags: 12, token: 2000, card: 1024 * 1024, body: 4 * 1024 * 1024, words: 16000, data: 2000, id: 200, wait: 60000 };
const N = Number;
const text = v => (typeof v === 'string' && v.trim() ? v.trim() : '');
const oneLine = (v, most) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most);
const plainObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
// An id an agent gave (a task, a context): one line of visible characters, kept as it is. '' for anything else.
const idOf = v => (typeof v === 'string' && v.length <= MOST.id && /^[\x21-\x7e]+$/.test(v) ? v : '');

/* ---------- the address and the token, as they are typed ---------- */
// The address as it is kept and asked: https, a public host (outbound.js), the path as typed. '' when it is not one this code will ask.
function addressOf(typed) {
  const s = String(typed ?? '').trim(), base = outbound.endpoint(s);
  if (!base) return '';
  let path = ''; try { path = new URL(s).pathname; } catch (e) { return ''; }
  return base + (path.length > 1 && path.endsWith('/') ? '/' : '');      // a slash at the end is kept: some agents answer only with it
}
// Where an agent's card is read, for the address its member typed.
const cardAt = address => (/\.json$/i.test(address) ? address : address.replace(/\/+$/, '') + CARD_PATH);
// The token as it is sent: what was pasted, without a "Bearer" in front. '' for none; null when it holds what no header takes.
function tokenOf(typed) {
  const s = String(typed ?? '').trim().replace(/^bearer\s+/i, '');
  return !s ? '' : s.length <= MOST.token && /^[\x21-\x7e]+$/.test(s) ? s : null;
}
const versionOf = v => { const m = /^\s*(\d+)\.(\d+)/.exec(String(v ?? '')); return m ? m[1] + '.' + m[2] : ''; };

/* ---------- a card, read ---------- */
// How the card wants a caller to prove who it is → { how: 'bearer' | 'header' | 'none' | 'cannot', name, needed }.
// `needed`: the card says a caller must. `cannot`: every way it names is one a pasted token cannot be sent by.
const NOT_A_KEY_HEADER = new Set(['host', 'content-length', 'content-type', 'transfer-encoding', 'connection', 'cookie', 'accept', 'user-agent', 'a2a-version', 'a2a-extensions']);
function keyOf(j) {
  const schemes = plainObject(j.securitySchemes) ? j.securitySchemes : {};
  // the names a caller must satisfy, in the card's order: 1.0 { schemes: { name: … } }, 0.3 { name: [] }
  const reqs = (Array.isArray(j.securityRequirements) ? j.securityRequirements.map(r => (plainObject(r) && plainObject(r.schemes) ? Object.keys(r.schemes) : [])) : Array.isArray(j.security) ? j.security.map(r => (plainObject(r) ? Object.keys(r) : [])) : []).filter(r => r.length);
  const needed = reqs.length > 0, names = needed ? [...new Set(reqs.filter(r => r.length === 1).flat())] : Object.keys(schemes);      // a requirement of two schemes at once is not one a single token meets
  let cannot = false;
  for (const name of names.slice(0, 12)) {
    const s = plainObject(schemes[name]) ? schemes[name] : null; if (!s) continue;
    const http = plainObject(s.httpAuthSecurityScheme) ? s.httpAuthSecurityScheme : s.type === 'http' ? s : null;
    const api = plainObject(s.apiKeySecurityScheme) ? s.apiKeySecurityScheme : s.type === 'apiKey' ? s : null;
    if (http) { if (String(http.scheme || '').toLowerCase() === 'bearer') return { how: 'bearer', name: '', needed }; cannot = true; continue; }
    if (api) {
      const where = String(api.location || api.in || '').toLowerCase(), header = String(api.name || '');
      if (where === 'header' && /^[A-Za-z0-9-]{1,64}$/.test(header) && !NOT_A_KEY_HEADER.has(header.toLowerCase())) return header.toLowerCase() === 'authorization' ? { how: 'bearer', name: '', needed } : { how: 'header', name: header, needed };
      cannot = true; continue;                               // a key in the address or in a cookie: never sent
    }
    if (plainObject(s.oauth2SecurityScheme) || plainObject(s.openIdConnectSecurityScheme) || s.type === 'oauth2' || s.type === 'openIdConnect') return { how: 'bearer', name: '', needed };      // a token of such a sign-in, pasted, goes as a Bearer token
    cannot = true;                                           // mutual TLS, or a way this code does not know
  }
  return needed && cannot ? { how: 'cannot', name: '', needed } : { how: needed ? 'bearer' : 'none', name: '', needed };
}
// One skill as a card lists it → { id, name, about, tags }, or null.
function skillOf(s) {
  if (!plainObject(s)) return null;
  const id = oneLine(s.id, 120), name = oneLine(s.name || s.id, MOST.name);
  if (!id || !name) return null;
  return { id, name, about: oneLine(s.description, MOST.about), tags: (Array.isArray(s.tags) ? s.tags : []).map(t => oneLine(t, 40)).filter(Boolean).slice(0, MOST.tags) };
}
// A card as its agent gives it, read at `cardUrl` → { ok: true, name, about, version, by, face: { url, speaks, tenant },
// key, skills } or { ok: false, why, … }. `why`: card (it is not one), text (it takes no plain text), speaks (no
// interface this code speaks; `offers` lists what it has), host (its interface is on another host: `host`).
function cardOf(j, cardUrl) {
  if (!plainObject(j) || !text(j.name) || !(Array.isArray(j.supportedInterfaces) || text(j.url))) return { ok: false, why: 'card' };
  let host = ''; try { host = new URL(cardUrl).host; } catch (e) { return { ok: false, why: 'card' }; }
  const faces = [];
  for (const i of Array.isArray(j.supportedInterfaces) ? j.supportedInterfaces.slice(0, 20) : []) if (plainObject(i) && text(i.url)) faces.push({ url: text(i.url), binding: String(i.protocolBinding || '').toUpperCase(), version: versionOf(i.protocolVersion), tenant: oneLine(i.tenant, 200) });
  // the card of version 0.3: one address, the binding it prefers there, and perhaps others
  const old = versionOf(j.protocolVersion) || '0.3';
  if (text(j.url)) faces.push({ url: text(j.url), binding: String(j.preferredTransport || 'JSONRPC').toUpperCase(), version: old, tenant: '' });
  for (const i of Array.isArray(j.additionalInterfaces) ? j.additionalInterfaces.slice(0, 20) : []) if (plainObject(i) && text(i.url)) faces.push({ url: text(i.url), binding: String(i.transport || '').toUpperCase(), version: old, tenant: '' });
  const rpc = faces.filter(f => f.binding === 'JSONRPC'), pick = rpc.find(f => f.version === '1.0') || rpc.find(f => /^1\./.test(f.version)) || rpc.find(f => f.version === '0.3') || rpc.find(f => /^0\.[23]/.test(f.version));
  if (!pick) return { ok: false, why: 'speaks', offers: [...new Set(faces.map(f => (f.binding || '?') + ' ' + (f.version || '?')))].slice(0, 8) };
  const url = addressOf(pick.url); let at = ''; try { at = url ? new URL(url).host : ''; } catch (e) { at = ''; }
  if (!url || at !== host) return { ok: false, why: 'host', host: oneLine(at || pick.url, 120) };
  const takes = Array.isArray(j.defaultInputModes) ? j.defaultInputModes.map(String) : [];
  if (takes.length && !takes.some(m => /^(text$|text\/|\*\/\*)/i.test(m.trim()))) return { ok: false, why: 'text' };
  const seen = new Set(), skills = [];
  for (const raw of Array.isArray(j.skills) ? j.skills : []) { const s = skillOf(raw); if (s && !seen.has(s.id.toLowerCase()) && skills.length < MOST.skills) { seen.add(s.id.toLowerCase()); skills.push(s); } }
  return { ok: true, name: oneLine(j.name, MOST.name), about: oneLine(j.description, MOST.about), version: oneLine(j.version, 40), by: oneLine(plainObject(j.provider) ? j.provider.organization : '', MOST.name),
    face: { url, speaks: /^1\./.test(pick.version) ? '1.0' : '0.3', tenant: pick.tenant }, key: keyOf(j), skills };
}
// One skill as the ledger keeps it (apps/3900164.pmsmodel.js): what it is called, what its agent says of it, and its tags.
const skill = s => ({ id: s.id, at: { id: s.id }, name: s.name, fields: { Title: s.name, About: s.about || undefined, Tags: s.tags.join(', ') || undefined }, options: {}, links: {} });

/* ---------- what an agent answers, in the shape this code uses ---------- */
// The words of the parts of a message or an artifact, as a reader reads them: text as it is, structured data as it is
// written, and a file named in a line (with where it is, when that is an https address). Both versions' parts are read.
function wordsOf(parts) {
  const out = [];
  for (const p of Array.isArray(parts) ? parts.slice(0, 60) : []) {
    if (!plainObject(p)) continue;
    if (typeof p.text === 'string' && (p.kind === undefined || p.kind === 'text')) { if (p.text.trim()) out.push(p.text); continue; }
    const f = plainObject(p.file) ? p.file : null, url = text(p.url) || (f ? text(f.uri) : ''), name = oneLine(p.filename || (f && f.name) || '', 120), type = oneLine(p.mediaType || (f && f.mimeType) || '', 60);
    if (url || p.raw !== undefined || (f && f.bytes !== undefined)) {
      const what = [name, type].filter(Boolean).join(', ');
      out.push(/^https:\/\/[^\s<>"'`\\]{4,300}$/.test(url) ? (what ? Sx('SayAFile8twr', "[A file, {}: {}]", what, url) : Sx('SayAFile6lcq', "[A file: {}]", url)) : (what ? Sx('SayAFileWhichIsNotPassedOn5gg0', "[A file, {}, which is not passed on]", what) : Sx('SayAFileWhichIsNotPassedOn58fu', "[A file, which is not passed on]")));
      continue;
    }
    if (p.data !== undefined) { let s = ''; try { s = JSON.stringify(p.data); } catch (e) { s = ''; } if (s && s !== '{}' && s !== 'null') out.push(s.length > MOST.data ? s.slice(0, MOST.data) + '…' : s); }
  }
  return out.join('\n').trim();
}
const cut = s => (s.length > MOST.words ? s.slice(0, MOST.words).replace(/\s+\S*$/, '') + '\n' + Sx('SayCutShortThisIsTheBeginningOfWhatTheAgentAnsw9lwd', "[Cut short: this is the beginning of what the agent answered]") : s);
const STATE_1 = { TASK_STATE_SUBMITTED: 'submitted', TASK_STATE_WORKING: 'working', TASK_STATE_COMPLETED: 'completed', TASK_STATE_FAILED: 'failed', TASK_STATE_CANCELED: 'canceled', TASK_STATE_INPUT_REQUIRED: 'input', TASK_STATE_REJECTED: 'rejected', TASK_STATE_AUTH_REQUIRED: 'auth' };
const STATE_03 = { submitted: 'submitted', working: 'working', completed: 'completed', failed: 'failed', canceled: 'canceled', 'input-required': 'input', rejected: 'rejected', 'auth-required': 'auth' };
const OVER = new Set(['completed', 'failed', 'canceled', 'rejected', 'input', 'auth']);      // ended, or waiting for something only its asker can give
// How each version of the protocol says the same two requests, and reads what comes back.
const SPEAKS = {
  '1.0': { headers: { 'a2a-version': '1.0' }, send: 'SendMessage', get: 'GetTask',
    message: (words, at) => ({ messageId: at.messageId, role: 'ROLE_USER', parts: [{ text: words, mediaType: 'text/plain' }], ...(at.contextId ? { contextId: at.contextId } : {}), ...(at.taskId ? { taskId: at.taskId } : {}) }),
    sending: (message, tenant) => ({ ...(tenant ? { tenant } : {}), message, configuration: { acceptedOutputModes: ['text/plain', 'text/markdown'], returnImmediately: true } }),
    getting: (id, tenant) => ({ ...(tenant ? { tenant } : {}), id, historyLength: 0 }),
    got: r => (plainObject(r) && plainObject(r.task) ? { task: r.task } : plainObject(r) && plainObject(r.message) ? { message: r.message } : null),
    state: s => STATE_1[s] || 'unknown' },
  '0.3': { headers: {}, send: 'message/send', get: 'tasks/get',
    message: (words, at) => ({ kind: 'message', messageId: at.messageId, role: 'user', parts: [{ kind: 'text', text: words }], ...(at.contextId ? { contextId: at.contextId } : {}), ...(at.taskId ? { taskId: at.taskId } : {}) }),
    sending: message => ({ message, configuration: { acceptedOutputModes: ['text/plain', 'text/markdown'], blocking: false } }),
    getting: id => ({ id, historyLength: 0 }),
    got: r => (!plainObject(r) ? null : r.kind === 'task' || (r.kind === undefined && plainObject(r.status)) ? { task: r } : r.kind === 'message' || (r.kind === undefined && Array.isArray(r.parts)) ? { message: r } : null),
    state: s => STATE_03[s] || 'unknown' } };
// A task as its agent gives it → { kind: 'task', id, context, state, text, says, over }. `text`: the words of its
// artifacts; `says`: the words of the message its status carries (a question, when it waits for an answer).
function taskOf(speaks, t) {
  const d = SPEAKS[speaks], st = plainObject(t.status) ? t.status : {}, state = d.state(String(st.state || ''));
  const made = (Array.isArray(t.artifacts) ? t.artifacts : []).filter(plainObject).slice(0, 20).map(a => wordsOf(a.parts)).filter(Boolean);
  return { kind: 'task', id: idOf(t.id), context: idOf(t.contextId), state, text: cut(made.join('\n\n')), says: cut(plainObject(st.message) ? wordsOf(st.message.parts) : ''), over: OVER.has(state) };
}
// A message an agent answered with in place of a task: an answer that is over as it arrives.
const messageOf = m => ({ kind: 'message', id: '', context: idOf(m.contextId), state: 'completed', text: cut(wordsOf(m.parts)), says: '', over: true });

module.exports = ({ call: ask = outbound.call, standIn = '', fetch: plain = globalThis.fetch, gap = 120, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now, log = () => {} } = {}) => {
  const lanes = new Map(), opened = new Map();               // a lane for each connection, its requests `gap` apart; and the card each agent gave when it was last read
  const laneFor = key => {
    if (!lanes.has(key)) { const lane = { next: 0, made: 0, limited: 0 }; let door = Promise.resolve();
      lane.enter = () => { const mine = door.then(async () => { for (let at; (at = lane.next) > now();) await sleep(at - now()); lane.next = now() + gap; lane.made++; }); door = mine.catch(() => {}); return mine; };
      if (lanes.size > 2000) lanes.clear();
      lanes.set(key, lane); }
    return lanes.get(key);
  };
  // What is known of one agent with one token, for every way of asking it that is open at once: its card, kept ten minutes.
  const knownOf = ring => { let k = opened.get(ring); if (!k) { if (opened.size > 2000) opened.clear(); k = { card: null, at: 0, reading: null }; opened.set(ring, k); } return k; };

  // What a member is asked for, by the handle the field was born with on the ledger: the address, and a token where the agent asks for one.
  const asks = [{ key: 'address', born: 'PMSDomain' }, { key: 'token', born: 'PMSPersonalToken', secret: true, optional: true, most: MOST.token }];
  const looksRight = c => !addressOf(c.address) ? Sx('SayThatDoesNotLookLikeTheAddressOfAnAgentItStar4r66', "That does not look like the address of an agent: it starts with https:// and names a public host, with no sign-in and no question mark inside it")
    : tokenOf(c.token) === null ? Sx('SayThatAccessTokenHoldsSomethingATokenCannotPas7bue', "That access token holds something a token cannot: paste it again, without spaces") : '';
  // Nothing is exchanged for the two: they are what every request carries. `keyed` tells apps/3900164.js to read them from where they are kept each time.
  const issue = async c => ({ token: JSON.stringify({ a: addressOf(c.address), t: tokenOf(c.token) || '' }), until: now() + 3650 * 86400000 });

  // A way to ask one agent. `lane` names the connection; `token` is its address and its token (issue).
  function open({ lane: laneKey, token }) {
    let at = {}; try { at = JSON.parse(String(token || '')) || {}; } catch (e) { at = {}; }
    const address = addressOf(at.a), secret = tokenOf(at.t) || '', lane = laneFor(String(laneKey)), ring = sha('a2a:' + address + ':' + secret).slice(0, 32);
    const K = () => knownOf(ring);
    let n = 0;
    const next = () => ring.slice(0, 6) + '-' + (++n) + '-' + crypto.randomBytes(3).toString('hex');      // an id no other request to this agent carries
    const saidOf = m => { const s = oneLine(m, 200); return secret ? s.split(secret).join('…') : s; };      // the agent's own few words, and never the token, should it ever repeat it

    // A stand-in for the network, for a check on a developer's machine (never on Render): every address is asked at one local server, told which host was meant.
    async function viaStandIn(url, method, headers, body) {
      const u = new URL(url), res = await plain(String(standIn).replace(/\/+$/, '') + u.pathname, { method, redirect: 'manual', headers: { accept: 'application/json', ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }), 'x-a2a-host': u.host }, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(MOST.wait) : undefined });
      const said = await res.text(); let data = null; try { data = said.length <= MOST.body ? JSON.parse(said) : null; } catch (e) { data = null; }
      return { status: res.status, data };
    }
    // One request to the agent's host: { status, data, refused }.
    async function reach(url, { method = 'GET', headers = {}, body } = {}) {
      await lane.enter();
      let r; try { r = standIn ? await viaStandIn(url, method, headers, body) : await ask(url, { method, headers, body, ms: MOST.wait, most: method === 'GET' ? MOST.card : MOST.body }); } catch (e) { r = { status: 0, data: null }; }
      return { status: N(r && r.status) || 0, data: r ? r.data : null, refused: (r && r.refused) || '' };
    }
    // What went wrong, said for the member: about the request, never about the token.
    function refusal(r) {
      if (!r.status) return r.refused ? new PmsError(Sx('SayThisAddressIsNotOneMenchWillAskItHasToBeAPub0lss', "This address is not one Mench will ask: it has to be a public https address"), { kind: 'error' }) : new PmsError(Sx('SayTheAgentDidNotAnswer', "The agent did not answer"), { kind: 'network' });
      if (r.status === 401) return new PmsError(secret ? Sx('SayTheAgentDidNotAcceptThisAccessToken', "The agent did not accept this access token") : Sx('SayTheAgentAsksForASignInConnectItWithAnAccessT3u2m', "The agent asks for a sign-in. Connect it with an access token or an API key its maker gives you: signing in at an agent from here is not built yet"), { kind: 'pair', status: 401 });
      if (r.status === 403) return new PmsError(Sx('SayTheAgentDoesNotLetThisConnectionDoThat', "The agent does not let this connection do that"), { kind: 'refused', status: 403 });
      if (r.status === 429) { lane.limited++; return new PmsError(Sx('SayTheAgentRefusedForBeingAskedTooOften', "The agent refused for being asked too often"), { kind: 'busy', status: 429 }); }
      if (r.status >= 300 && r.status < 400) return new PmsError(Sx('SayTheAgentSendsThisAddressOnToAnotherOneConnec4wpm', "The agent sends this address on to another one. Connect the address it ends at"), { kind: 'error', status: r.status });
      return new PmsError(Sx('SayTheAgentAnswered2z0x', "The agent answered {}", r.status), { kind: r.status === 404 ? 'missing' : 'error', status: r.status, said: plainObject(r.data) && plainObject(r.data.error) ? saidOf(r.data.error.message) : '' });
    }
    const stops = r => !r.status || r.status === 401 || r.status === 403 || r.status === 429 || (r.status >= 300 && r.status < 400);

    // The agent's card, read where it is kept: at the address typed, and for an address with a path at its host's own
    // well-known address too. No token goes with it unless the agent refuses to show it without one.
    async function readCard() {
      if (!address) throw new PmsError(Sx('SayThisAddressIsNotOneMenchWillAskItHasToBeAPub0lss', "This address is not one Mench will ask: it has to be a public https address"), { kind: 'error' });
      const first = cardAt(address), tries = [first]; let u; try { u = new URL(address); } catch (e) { u = null; }
      if (u && !/\.json$/i.test(address) && u.pathname.length > 1 && u.origin + CARD_PATH !== first) tries.push(u.origin + CARD_PATH);
      for (const at of tries) {
        let r = await reach(at);
        if ((r.status === 401 || r.status === 403) && secret) r = await reach(at, { headers: { authorization: 'Bearer ' + secret } });
        if (r.status === 404 || (r.status === 200 && !plainObject(r.data))) continue;
        if (r.status !== 200) { if (stops(r)) throw refusal(r); continue; }
        const c = cardOf(r.data, at);
        if (c.ok) return { ...c, at };
        if (c.why === 'card') continue;
        throw new PmsError(c.why === 'host' ? Sx('SayThisAgentsCardSaysItIsAskedAtAnotherHostMenc6qvs', "This agent's card says it is asked at another host ({}). Mench sends a message, and a token, only to the host you typed: connect the agent at that host's own address", c.host)
          : c.why === 'text' ? Sx('SayThisAgentsCardSaysItTakesNoPlainTextAndPlain5i87', "This agent's card says it takes no plain text, and plain text is what a post sends")
          : Sx('SayThisAgentOffersNoInterfaceMenchSpeaksMenchSp19nx', "This agent offers no interface Mench speaks. Mench speaks the A2A protocol's JSON-RPC binding, versions 1.0 and 0.3; its card offers: {}", c.offers.join(', ') || '?'), { kind: 'error' });
      }
      throw new PmsError(Sx('SayNoAgentCardWasFoundForThisAddressItIsReadAtT8lfu', "No Agent Card was found for this address. It is read at {}: type the agent's own address, or the address of its card", first), { kind: 'missing' });
    }
    async function card(fresh = false) {
      const k = K();
      if (k.card && !fresh && now() - k.at < 600000) return k.card;
      if (!k.reading) k.reading = readCard().then(c => { const held = K(); held.card = c; held.at = now(); return c; }).finally(() => { K().reading = null; });
      return k.reading;
    }
    // What every request to the agent carries to prove who asks: as its card says.
    function proof(c) {
      if (c.key.how === 'cannot') throw new PmsError(Sx('SayThisAgentWantsACallerToProveWhoItIsInAWayATo569y', "This agent wants a caller to prove who it is in a way a token cannot: Mench sends a Bearer token or an API key in a header, and nothing else"), { kind: 'pair' });
      if (!secret) { if (c.key.needed) throw new PmsError(Sx('SayThisAgentAsksForAKeyConnectItAgainWithAnAcce4ca9', "This agent asks for a key. Connect it again with an access token or an API key its maker gives you"), { kind: 'pair' }); return {}; }
      return c.key.how === 'header' ? { [c.key.name]: secret } : { authorization: 'Bearer ' + secret };
    }
    // One request and its result. Nothing that may have been taken is sent twice: only a reading that got no answer is asked once more.
    async function rpc(method, params, reads) {
      const c = await card(), d = SPEAKS[c.face.speaks], headers = { ...d.headers, ...proof(c) };
      for (let turn = 0; ; turn++) {
        const id = next(), r = await reach(c.face.url, { method: 'POST', headers, body: { jsonrpc: '2.0', id, method, params } });
        const m = plainObject(r.data) ? r.data : null, err = m && plainObject(m.error) ? m.error : null;
        if (m && !err && m.result !== undefined && m.result !== null) return m.result;
        if (err && !stops(r)) {
          const code = N(err.code);
          throw new PmsError(code === -32001 ? Sx('SayTheAgentNoLongerKnowsThatTask', "The agent no longer knows that task") : code === -32009 ? Sx('SayTheAgentDoesNotSpeakThisVersionOfTheProtocol', "The agent does not speak this version of the protocol") : code === -32005 ? Sx('SayTheAgentDoesNotTakePlainText', "The agent does not take plain text")
            : code === -32601 ? Sx('SayTheAgentDoesNotKnowThatRequest', "The agent does not know that request") : Sx('SayTheAgentDidNotTakeThat', "The agent did not take that"), { kind: code === -32001 ? 'missing' : 'error', code, status: r.status, said: saidOf(err.message) });
        }
        if (reads && turn === 0 && !r.status && !r.refused) { await sleep(600); continue; }
        if (r.status === 200) throw new PmsError(Sx('SayTheAgentAnsweredInAWayThisSiteDoesNotRead', "The agent answered in a way this site does not read"), { kind: 'error', status: 200 });
        throw refusal(r);
      }
    }
    // Send the agent a message: the words, and where it belongs (a context it gave before, and a task of its own that waits for these words).
    // → what it answered, as taskOf or messageOf give it.
    async function send(words, { messageId, contextId = '', taskId = '' } = {}) {
      const c = await card(), d = SPEAKS[c.face.speaks];
      const got = d.got(await rpc(d.send, d.sending(d.message(String(words), { messageId: idOf(messageId) || next(), contextId: idOf(contextId), taskId: idOf(taskId) }), c.face.tenant), false));
      if (!got) throw new PmsError(Sx('SayTheAgentAnsweredInAWayThisSiteDoesNotRead', "The agent answered in a way this site does not read"), { kind: 'error' });
      return got.task ? taskOf(c.face.speaks, got.task) : messageOf(got.message);
    }
    // Where a task of the agent's stands now.
    async function task(id) {
      const c = await card(), d = SPEAKS[c.face.speaks], t = await rpc(d.get, d.getting(String(id), c.face.tenant), true);
      if (!plainObject(t) || !plainObject(t.status)) throw new PmsError(Sx('SayTheAgentAnsweredInAWayThisSiteDoesNotRead', "The agent answered in a way this site does not read"), { kind: 'error' });
      return taskOf(c.face.speaks, t);
    }
    // Whether the agent takes this connection's token, asked without sending it a word: a task that does not exist is
    // asked for. An agent that knows who asks says it knows no such task; one that does not, refuses. Where neither a
    // token was given nor the card wants one, nothing is asked.
    async function proven() {
      const c = await card();
      if (!secret && !c.key.needed) return true;
      try { await task('mench-' + ring.slice(0, 12)); }
      catch (e) { if (!(e instanceof PmsError) || e.kind === 'pair' || e.kind === 'refused' || e.kind === 'network' || e.kind === 'busy') throw e; }      // any other answer came from past its door
      return true;
    }
    return { card, send, task, proven, address: () => address, spent: () => ({ requests: lane.made, limited: lane.limited }), ring };
  }

  // Which agent the address opens: known by where its card is (and by a print of its token, so that two accounts at one
  // agent are two connections), and called what it calls itself.
  async function account(client) {
    const c = await client.card(true);
    let host = ''; try { host = new URL(client.address()).host; } catch (e) { host = ''; }
    if (c.key.how === 'cannot') throw new PmsError(Sx('SayThisAgentWantsACallerToProveWhoItIsInAWayATo569y', "This agent wants a caller to prove who it is in a way a token cannot: Mench sends a Bearer token or an API key in a header, and nothing else"), { kind: 'pair' });
    await client.proven();                                   // a token the agent does not take is said now, not when it is first asked
    return { id: c.at + '#' + client.ring.slice(0, 12), name: c.name || host || 'A2A agent', email: '', raw: { skills: c.skills.length, version: c.version, speaks: c.face.speaks } };
  }

  // The one kind an agent is read for: the skills its card lists.
  const kinds = [{ born: 'PMSAgentSkills', read: async c => { const all = (await c.card(true)).skills; return { total: all.length, exact: true, sample: all.slice(0, 20), weigh: all.slice(0, 20) }; }, pull: async function* (c) { yield (await c.card(true)).skills; }, shape: skill }];
  const one = { PMSAgentSkills: async (c, ctx, id) => (await c.card()).skills.find(s => s.id === String(id)) || null };
  const sends = { PMSAgentSkills: true };                    // read and write is offered for an agent: what lets it be asked at all (apps/5707369.a2aout.js)

  return { born: 'A2AAgent', who: 'The agent', whoIn: 'an A2A agent', asks, looksRight, issue, keyed: true, open, account, kinds, one, sends, asked: 'PMSAgentSkills', pace: { PMSAgentSkills: 360 },      /* its card read every six hours: one request (apps/3900164.js, in step by itself) */
    get example() { return Sx('SayTravelAgent', "Travel agent"); },      // a name a connection to one might be given: each connection is another agent, so the app's own name says little
    get where() { return Sx('SayTypeTheAddressOfTheAgentAsItsMakerGivesItItS4jt0', "Type the address of the agent, as its maker gives it: it starts with https://. Its Agent Card is read there, at /.well-known/agent-card.json, or type the address of the card itself. Paste a token or an API key too if the agent asks for one. To ask the agent, give its skills Read and write, then name the connection in a post: the words of that post are sent to it, and its answer is published under the post. What an agent does with a message is its own business: connect only an agent you trust."); } };      // read when it is said, never at load
};
module.exports.addressOf = addressOf;
module.exports.cardAt = cardAt;
module.exports.tokenOf = tokenOf;
module.exports.keyOf = keyOf;
module.exports.cardOf = cardOf;
module.exports.skill = skill;
module.exports.wordsOf = wordsOf;
module.exports.taskOf = taskOf;
module.exports.messageOf = messageOf;
module.exports.idOf = idOf;
module.exports.SPEAKS = SPEAKS;
module.exports.MOST = MOST;
