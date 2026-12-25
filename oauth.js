// Signing an AI agent in to Mench (bring Mench into each agent, so a member talks to the agent where it knows them and the
// agent reads and writes Mench as that member).
//
// An agent reaches Mench at /mcp, by the Model Context Protocol (mcp.js). This file is the sign-in that protocol asks
// for, in its revision of 2026-07-28: OAuth 2.1 with a code and PKCE, the address of the server as the resource the
// access is for, and `iss` on every answer sent back to the agent. An agent says who it is in one of two ways:
//
//   a client ID metadata document   the client_id is an https address the agent keeps a small JSON document at (what the
//                                   protocol prefers today; ChatGPT, Claude and Claude Code have one)
//   registration                    the agent sends its name and its return addresses to /oauth/register and is given an
//                                   id (the earlier way, kept for the agents that still use it)
//
// Nothing here is kept between requests, so a restart loses nothing and a deploy in the middle of a sign-in breaks
// nothing: the id a registration gives, the request the member is asked about, and the code handed back are each a small
// sealed value (AES-256-GCM under a key made from the site's own) that only this site can open. A code opens once, for
// a minute.
//
// What is handed to the agent in the end is not made here: it is a Mench API key (server.js, keyMake), written as the
// member who allowed it, so every connection is a link on the ledger the member can see and end.
'use strict';
const Sx = require('./say');                                  // what the server says in its own words: each text an entity on the ledger
const crypto = require('crypto'), dns = require('dns').promises, net = require('net'), https = require('https');

class Refuse extends Error { constructor(code, say, status = 400) { super(say); this.code = code; this.say = say; this.status = status; } }

const SCOPES = ['read', 'write'];                           // what a connection may do: the first two entries of the ledger's @APIScopes
const MCP = '/mcp';
const PATHS = { authorize: '/oauth/authorize', token: '/oauth/token', register: '/oauth/register', revoke: '/oauth/revoke',
  resource: '/.well-known/oauth-protected-resource', server: '/.well-known/oauth-authorization-server' };
const LASTS = require('./numbers')({ ask: ['MinutesToLetAnAgentIn', 60], code: 'SecondsToTakeUpAYes' });
const NAME_MOST = 60, URI_MOST = 400, STATE_MOST = 2000;
const b64u = b => Buffer.from(b).toString('base64url'), sha = t => crypto.createHash('sha256').update(String(t)).digest();
const now = () => Math.floor(Date.now() / 1000);

/* ---------- what the site says about itself ---------- */
// `where` is the address the site was asked at (https://mench.com): every site on the ledger answers for itself.
const resourceOf = where => where + MCP;
const serverMeta = where => ({
  issuer: where, authorization_endpoint: where + PATHS.authorize, token_endpoint: where + PATHS.token, registration_endpoint: where + PATHS.register, revocation_endpoint: where + PATHS.revoke,
  response_types_supported: ['code'], response_modes_supported: ['query'], grant_types_supported: ['authorization_code'], code_challenge_methods_supported: ['S256'],
  token_endpoint_auth_methods_supported: ['none'], revocation_endpoint_auth_methods_supported: ['none'], scopes_supported: SCOPES,
  client_id_metadata_document_supported: true, authorization_response_iss_parameter_supported: true, service_documentation: where + '/api.md' });
const resourceMeta = (where, name) => ({ resource: resourceOf(where), authorization_servers: [where], scopes_supported: SCOPES, bearer_methods_supported: ['header'],
  resource_name: String(name || 'Mench'), resource_documentation: where + '/api.md' });
// what an agent is told when it comes without a key, or with one that does not hold here
const challenge = (where, error, say) => 'Bearer resource_metadata="' + where + PATHS.resource + MCP + '", scope="' + SCOPES.join(' ') + '"'
  + (error ? ', error="' + error + '"' + (say ? ', error_description="' + String(say).replace(/[^\x20-\x21\x23-\x5b\x5d-\x7e]/g, '') + '"' : '') : '');

/* ---------- sealed values: only this site opens them ---------- */
// root: 32 bytes of the site's own (server.js hands the session key of its keyring). Each kind of value has its own key,
// so a registration cannot be passed off as a code.
function boxer(root) {
  const key = kind => crypto.createHmac('sha256', root).update('mench:oauth:' + kind).digest();
  const sealBytes = (kind, plain) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key(kind), iv), body = Buffer.concat([c.update(plain), c.final()]); return b64u(Buffer.concat([iv, c.getAuthTag(), body])); };
  const openBytes = (kind, word) => {
    try {
      if (!/^[A-Za-z0-9_-]{40,6000}$/.test(String(word))) return null;
      const raw = Buffer.from(String(word), 'base64url'), d = crypto.createDecipheriv('aes-256-gcm', key(kind), raw.subarray(0, 12));
      d.setAuthTag(raw.subarray(12, 28));
      return Buffer.concat([d.update(raw.subarray(28)), d.final()]);
    } catch (e) { return null; }
  };
  return { sealBytes, openBytes, seal: (kind, obj) => sealBytes(kind, Buffer.from(JSON.stringify(obj), 'utf8')),
    open: (kind, word) => { const b = openBytes(kind, word); if (!b) return null; try { const o = JSON.parse(b.toString('utf8')); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } } };
}

/* ---------- return addresses ---------- */
// Where a member is sent back to: https anywhere, or http on the device itself (an app that runs there listens on a
// port of its own choosing, so for those the port is not part of the address: RFC 8252).
const LOOP = new Set(['localhost', '127.0.0.1', '[::1]']);
function parseBack(uri) {
  const s = String(uri || '');
  if (!s || s.length > URI_MOST || /[\s<>"\\^`{|}]/.test(s) || s.includes('#')) return null;
  let u; try { u = new URL(s); } catch (e) { return null; }
  if (u.username || u.password) return null;
  const loop = u.protocol === 'http:' && LOOP.has(u.hostname);
  if (u.protocol !== 'https:' && !loop) return null;
  return { loop, host: u.hostname, norm: loop ? 'http://' + u.hostname + u.pathname + u.search : s, shown: u.origin + u.pathname };
}
const sameBack = (a, b) => { const x = parseBack(a), y = parseBack(b); return !!x && !!y && x.norm === y.norm; };
const digest8 = t => sha(t).subarray(0, 8);

/* ---------- an agent that registers ---------- */
const cleanName = v => { let s = String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim(); while (Buffer.byteLength(s) > NAME_MOST) s = s.slice(0, -1); return s; };
// The id it is given holds what it registered: when, its name, and a fingerprint of each return address. Small enough
// for any client to keep (about 60 characters for one address), and it opens only here.
function register(box, body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Refuse('invalid_client_metadata', Sx('SaySendTheRegistrationAsAJSONObject5zss', "Send the registration as a JSON object"));
  const uris = Array.isArray(body.redirect_uris) ? body.redirect_uris : null;
  if (!uris || !uris.length || uris.length > 12) throw new Refuse('invalid_redirect_uri', Sx('SayRedirectUrisListsTheAddressesAMemberIsSentBa789k', "redirect_uris lists the addresses {a member} is sent back to: one at least, twelve at most"));
  const backs = uris.map(parseBack);
  if (backs.some(b => !b)) throw new Refuse('invalid_redirect_uri', Sx('SayEachRedirectAddressIsAnHttpsAddressOrAnHttpA8ikc', "Each redirect address is an https address, or an http address on the device itself (localhost or 127.0.0.1), with no fragment"));
  const grants = Array.isArray(body.grant_types) ? body.grant_types.map(String) : ['authorization_code'];
  if (!grants.includes('authorization_code')) throw new Refuse('invalid_client_metadata', Sx('SayThisSiteSignsAgentsInWithAuthorizationCodeAn9wto', "This {site} signs agents in with authorization_code and nothing else"));
  if (Array.isArray(body.response_types) && !body.response_types.map(String).includes('code')) throw new Refuse('invalid_client_metadata', Sx('SayThisSiteAnswersWithACodeAndNothingElse', "This {site} answers with a code and nothing else"));
  const name = cleanName(body.client_name) || Sx('SayAnApp', "An app"), at = now();
  const head = Buffer.alloc(6); head[0] = 1; head.writeUInt32BE(at, 1); head[5] = backs.length;
  const id = 'mc_' + box.sealBytes('client', Buffer.concat([head, ...backs.map(b => digest8(b.norm)), Buffer.from(name, 'utf8')]));
  return { client_id: id, client_id_issued_at: at, client_name: name, redirect_uris: uris.map(String), grant_types: ['authorization_code'], response_types: ['code'], token_endpoint_auth_method: 'none',
    ...(typeof body.application_type === 'string' ? { application_type: body.application_type } : {}), scope: SCOPES.join(' ') };
}
function registered(box, id) {
  const raw = /^mc_/.test(String(id)) ? box.openBytes('client', String(id).slice(3)) : null;
  if (!raw || raw.length < 14 || raw[0] !== 1 || raw.length < 6 + raw[5] * 8) return null;
  const n = raw[5], marks = []; for (let i = 0; i < n; i++) marks.push(raw.subarray(6 + i * 8, 14 + i * 8).toString('hex'));
  return { id: String(id), name: raw.subarray(6 + n * 8).toString('utf8') || Sx('SayAnApp', "An app"), kind: 'registered', may: back => { const b = parseBack(back); return !!b && marks.includes(digest8(b.norm).toString('hex')); } };
}

/* ---------- an agent known by a document at its own address ---------- */
// An address of this site's network must never be fetched because a stranger named it. So the name is looked up first,
// every address it has must be a public one, and the request then goes to exactly the address that was checked.
const V4_PRIVATE = [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16],
  ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3]];
const v4 = a => a.split('.').reduce((n, p) => n * 256 + Number(p), 0);
function publicAddress(a) {
  if (net.isIPv4(a)) return !V4_PRIVATE.some(([base, bits]) => Math.floor(v4(a) / 2 ** (32 - bits)) === Math.floor(v4(base) / 2 ** (32 - bits)));
  if (!net.isIPv6(a)) return false;
  const s = a.toLowerCase(), mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(s);
  if (mapped) return publicAddress(mapped[1]);
  return /^[23]/.test(s) && !/^2001:(0?db8|0{0,4}):/.test(s) && !/^2002:/.test(s);       // global unicast only, without the ranges kept for documents, Teredo and 6to4
}
function documentAddress(id) {
  const s = String(id || '');
  if (s.length > 300 || !/^https:\/\//.test(s) || /[\s<>"\\^`{|}#]/.test(s)) return null;
  let u; try { u = new URL(s); } catch (e) { return null; }
  if (u.username || u.password || u.port || u.pathname === '/' || u.pathname.split('/').some(p => p === '.' || p === '..') || u.href !== s) return null;
  if (net.isIP(u.hostname.replace(/^\[|\]$/g, '')) || !u.hostname.includes('.') || /\.(local|internal|localhost|lan|home|corp)$/i.test(u.hostname)) return null;
  return u;
}
// GET one small JSON document, from an address already checked. No redirect is followed, nothing is sent with it.
const fetchPinned = (u, address, family, ms = 5000, most = 20000) => new Promise((resolve, reject) => {
  const req = https.request({ host: address, family, port: 443, method: 'GET', path: u.pathname + u.search, servername: u.hostname, headers: { host: u.hostname, accept: 'application/json', 'user-agent': 'Mench (client metadata; https://mench.com/api.md)' }, timeout: ms }, res => {
    if (res.statusCode !== 200) { res.resume(); return reject(new Error('status ' + res.statusCode)); }
    const parts = []; let size = 0;
    res.on('data', d => { size += d.length; if (size > most) { req.destroy(new Error('too long')); return; } parts.push(d); });
    res.on('end', () => resolve({ text: Buffer.concat(parts).toString('utf8'), cache: String(res.headers['cache-control'] || '') }));
    res.on('error', reject);
  });
  req.on('timeout', () => req.destroy(new Error('too slow')));
  req.on('error', reject);
  req.end();
});
const docs = new Map();                                      // the documents read lately: an address → what it said, or that it could not be read
async function documented(id, deps = {}) {
  const u = documentAddress(id);
  if (!u) return null;
  const had = docs.get(u.href);
  if (had && had.until > Date.now()) return had.client;
  let client = null, keep = 60000;
  try {
    const found = await (deps.lookup || (h => dns.lookup(h, { all: true, verbatim: true })))(u.hostname);
    if (!found.length || found.some(a => !publicAddress(a.address))) throw new Error('not a public address');
    // the addresses it has, the older kind first (a server without a route for the newer kind still reads the document), three tries at the most
    const order = [...found].sort((x, y) => (x.family === 6) - (y.family === 6)).slice(0, 3);
    let got = null, last = null;
    for (const a of order) { try { got = await (deps.fetch || fetchPinned)(u, a.address, a.family); break; } catch (e) { last = e; } }
    if (!got) throw last || new Error('no answer');
    const doc = JSON.parse(got.text);
    if (!doc || typeof doc !== 'object' || Array.isArray(doc) || doc.client_id !== u.href) throw new Error('the document does not name itself');
    const uris = Array.isArray(doc.redirect_uris) ? doc.redirect_uris.filter(x => typeof x === 'string') : [];
    if (!cleanName(doc.client_name) || !uris.length || uris.length > 40 || uris.some(x => !parseBack(x))) throw new Error('the document lacks a name or its return addresses');
    client = { id: u.href, name: cleanName(doc.client_name), kind: 'document', host: u.hostname, may: back => uris.some(x => sameBack(x, back)) };
    const age = /max-age=(\d+)/.exec(got.cache); keep = Math.min(3600, Math.max(300, age ? Number(age[1]) : 900)) * 1000;
  } catch (e) { client = null; if (deps.log) deps.log('the document an app names itself by could not be used (' + u.hostname + '): ' + String(e && e.message || e).slice(0, 120)); }
  if (docs.size > 300) docs.clear();
  docs.set(u.href, { until: Date.now() + keep, client });
  return client;
}
// who is asking: an id this site gave, or an address with a document behind it
const clientOf = async (box, id, deps) => registered(box, id) || await documented(id, deps);

/* ---------- the request to sign in ---------- */
const canon = r => { try { const u = new URL(String(r)); return u.hash || u.username || u.password ? '' : (u.origin + u.pathname).replace(/\/+$/, '') + u.search; } catch (e) { return ''; } };
const scopesOf = (asked, most = SCOPES) => { const want = String(asked || '').split(/\s+/).filter(s => most.includes(s)); return want.length ? SCOPES.filter(s => want.includes(s)) : [...most]; };
const backWith = (back, where, fields) => { const u = new URL(back); for (const [k, v] of Object.entries(fields)) if (v !== undefined && v !== null && v !== '') u.searchParams.set(k, v); u.searchParams.set('iss', where); return u.href; };
// Reads what an agent sent to /oauth/authorize. An agent that cannot be told apart, or a return address it did not
// register, is said to the person in front of the screen and goes nowhere (Refuse). Anything else that is wrong is
// sent back to the agent at its return address ({ back }). Otherwise: the request, sealed, for the member to answer.
async function ask(box, params, where, deps) {
  const get = k => { const v = params.get(k); return typeof v === 'string' ? v : ''; };
  const id = get('client_id'), back = get('redirect_uri');
  if (!id) throw new Refuse('invalid_request', Sx('SayThisSignInNamesNoAppClientIdIsMissing96i5', "This sign-in names no app: client_id is missing"));
  const client = await clientOf(box, id, deps);
  if (!client) throw new Refuse('invalid_client', Sx('SayMenchDoesNotKnowTheAppThatSentYouHereItMayNe9thb', "{Mench} does not know the app that sent you here. It may need to be added again where you came from"));
  if (!back || !client.may(back)) throw new Refuse('invalid_request', Sx('SayTheAppThatSentYouHereAskedToBeAnsweredAtAnAd6nd3', "The app that sent you here asked to be answered at an address it did not register"));
  const state = get('state');
  const wrong = (error, error_description) => ({ back: backWith(back, where, { error, error_description, state: state.slice(0, STATE_MOST) }) });
  if (state.length > STATE_MOST) return wrong('invalid_request', Sx('SayStateIsTooLong4d2t', "state is too long"));
  if (get('response_type') !== 'code') return wrong('unsupported_response_type', Sx('SayThisSiteAnswersWithACodeAndNothingElse', "This {site} answers with a code and nothing else"));
  if (!/^[A-Za-z0-9_-]{43}$/.test(get('code_challenge')) || get('code_challenge_method') !== 'S256') return wrong('invalid_request', Sx('SayACodeChallengeMadeWithS256IsNeededPKCE16ug', "A code_challenge made with S256 is needed (PKCE)"));
  const asked = get('resource');
  if (asked && canon(asked).toLowerCase() !== resourceOf(where).toLowerCase()) return wrong('invalid_target', Sx('SayTheResourceThisSiteSignsInForIs3u3a', "The resource this {site} signs in for is {}", resourceOf(where)));
  const p = parseBack(back);
  return { ask: box.seal('ask', { c: sha(client.id).subarray(0, 16).toString('base64url'), n: client.name, d: client.kind === 'document' ? client.host : '', r: back, s: state, k: get('code_challenge'), a: where, p: scopesOf(get('scope')).join(' '), x: now() + LASTS.ask }),
    client: { name: client.name, kind: client.kind, host: client.host || '' }, returns: { host: p.host, loop: p.loop, shown: p.shown } };
}
// The same request, read again when the member looks at it and when they answer it.
function asked(box, word, where) {
  const a = box.open('ask', word);
  if (!a || a.x < now() || a.a !== where || !parseBack(a.r)) return null;
  const p = parseBack(a.r);
  const want = scopesOf(a.p);                                // reading is always on offer; writing only to an app that asked for it
  return { client: { name: String(a.n || Sx('SayAnApp', "An app")), document: String(a.d || '') }, back: { host: p.host, loop: p.loop, shown: p.shown, uri: a.r }, scopes: want.includes('write') ? ['read', 'write'] : ['read'], left: a.x - now(), raw: a };
}
// The member's answer: no, or what the agent may do. Where to send them is the agent's return address, with a code
// that opens once, or with the refusal.
function answer(box, word, where, member, may) {
  const a = asked(box, word, where);
  if (!a) throw new Refuse('invalid_request', Sx('SayThisRequestToConnectHasRunOutStartAgainFromT0i0s', "This request to connect has run out. Start again from the app that sent you here"));
  const r = a.raw;
  if (!may) return backWith(r.r, where, { error: 'access_denied', error_description: Sx('SayTheMemberDidNotAllowIt', "The {member} did not allow it"), state: r.s });
  if (!(Number(member) > 0)) throw new Refuse('invalid_request', Sx('SaySignInFirst', "Sign in first"));
  const scope = may === 'write' && a.scopes.includes('write') ? 'read write' : 'read';      // to write is to read as well; an app that did not ask to write is not given it
  const code = box.seal('code', { m: Number(member), c: r.c, n: r.n, r: r.r, k: r.k, a: where, p: scope, x: now() + LASTS.code, j: crypto.randomBytes(9).toString('base64url') });
  return backWith(r.r, where, { code, state: r.s });
}

/* ---------- the code, exchanged for access ---------- */
const spent = new Map();                                     // codes opened in the last minutes → what was made for each, so a code sent twice undoes it
// form: what the agent posted to /oauth/token. Returns who allowed what; `mark` must be called with what was made, and
// `again` (when set) is what a second use of the same code has to undo.
function redeem(box, form, where) {
  const get = k => { const v = form.get(k); return typeof v === 'string' ? v : ''; };
  if (get('grant_type') !== 'authorization_code') throw new Refuse('unsupported_grant_type', Sx('SayThisSiteExchangesACodeAndNothingElseGrantTyp6x0w', "This {site} exchanges a code and nothing else: grant_type=authorization_code"));
  const c = box.open('code', get('code'));
  if (!c || c.x < now() || c.a !== where) throw new Refuse('invalid_grant', Sx('SayThatCodeIsNotKnownHereOrItsMinuteHasPassed64g0', "That code is not known here, or its minute has passed"));
  for (const [k, v] of spent) if (v.until < Date.now()) spent.delete(k);
  if (spent.has(c.j)) { const made = spent.get(c.j).made; throw Object.assign(new Refuse('invalid_grant', Sx('SayThatCodeWasUsedAlready', "That code was used already")), { undo: made || null }); }
  // an agent may name itself in a signed assertion and send no client_id beside it. The name is read from there; what
  // keeps the code safe is the verifier, which only the agent that began the sign-in holds
  let id = get('client_id');
  if (!id && get('client_assertion')) { try { const j = JSON.parse(Buffer.from(get('client_assertion').split('.')[1] || '', 'base64url').toString('utf8')); id = typeof j.sub === 'string' ? j.sub : typeof j.iss === 'string' ? j.iss : ''; } catch (e) { id = ''; } }
  if (!id || sha(id).subarray(0, 16).toString('base64url') !== c.c) throw new Refuse('invalid_client', Sx('SayTheCodeWasGivenToAnotherApp', "The code was given to another app"), 401);
  if (get('redirect_uri') && get('redirect_uri') !== c.r) throw new Refuse('invalid_grant', Sx('SayRedirectUriIsNotTheOneTheCodeWasSentTo6fw7', "redirect_uri is not the one the code was sent to"));
  const verifier = get('code_verifier');
  if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier) || String(c.k).length !== 43 || !crypto.timingSafeEqual(Buffer.from(b64u(sha(verifier))), Buffer.from(String(c.k)))) throw new Refuse('invalid_grant', Sx('SayCodeVerifierDoesNotMatchTheChallengeTheSignI718f', "code_verifier does not match the challenge the sign-in began with"));
  if (get('resource') && canon(get('resource')).toLowerCase() !== resourceOf(where).toLowerCase()) throw new Refuse('invalid_target', Sx('SayTheResourceThisSiteSignsInForIs3u3a', "The resource this {site} signs in for is {}", resourceOf(where)));
  const entry = { until: Date.now() + (LASTS.code + 30) * 1000, made: null };
  spent.set(c.j, entry);
  return { member: Number(c.m), scope: c.p, may: c.p === 'read write' ? 'write' : 'read', name: String(c.n || Sx('SayAnApp', "An app")), back: c.r, resource: resourceOf(where), mark: made => { entry.made = made; } };
}

module.exports = { Refuse, SCOPES, MCP, PATHS, get ASK_SECONDS() { return LASTS.ask; }, serverMeta, resourceMeta, resourceOf, challenge, boxer, parseBack, sameBack, register, registered, documented, documentAddress, publicAddress, clientOf, ask, asked, answer, redeem, canon, scopesOf, cleanName };
