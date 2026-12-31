// App 3901682 on mench.com: API (@API).
// A member's API keys, and the gateway that answers /api/v1 with what the site itself reads and writes.
'use strict';
const mench = require('../interactions');
const { mayAll } = require('../rights');
const crypto = require('crypto'), http = require('http');
const { REPLY, NEXT } = require('../ids');
const applayer = require('./6287.layer'), born = require('../born'), handover = require('./6172865.handover'), listOrder = require('../listorder'),
  mcp = require('./7694841.mcp'), oauth = require('./7694841.oauth'), pub = require('../publish'), siteKey = require('../sitekey'), zones = require('../zones'),
  agentsOf = require('./3467947'), apiv1 = require('./3901682');
const Sx = require('../say');

const MAY = require('../numbers')({ name: 'CharactersInAName', keys: 'KeysAMemberHolds', open: 'QuestionsAMinuteWithoutAKey', key: 'QuestionsAMinuteWithAKey' });
module.exports = ({ ADMINS, byWhom, HOME, LEGEND, LIMITS, OPEN, PLATFORM, ai, callerOf, fromHere, healthPass, keys, legend, letIn = async () => true, made, mayEdit, pathOf, connectionsPage, pool, q, quiet,
  readJson, state, tell, tickets }) => {
  const healthPassed = req => !!req.headers['x-mench-health'] && fromHere(req) && healthPass.delete(String(req.headers['x-mench-health']));
  /* ---------- the API: a member's keys, and the gateway that answers /api/v1 ---------- */
  // A key is 'mench_' and 43 random characters, shown to its member once. Mench never holds it: what is written is a
  // link that places the member under @APIKeys, as an email places them under @EmailAddress. Its number is a fingerprint
  // of the key's digest, by which the server finds the link when the key is sent; its value, a private value, holds that
  // digest, the name the member gave the key, what it may do, and its last four characters.
  // Revoking a key takes back the link. Written by the member, never logged, never sent to anyone again.
  // A connection an agent signed in for (apps/7694841.oauth.js) is such a key too, made the moment the member allowed it. Its value also
  // holds the address it was made for (this site's /mcp: it opens nothing else) and where the agent sent the member back
  // to, by which Mench tells whose it is (@AgentReturns). It is listed on All AI Agents, apart from the keys made by hand.
  const keyMemo = new Map(), apiSeen = new Map();
  const keyDigest = token => crypto.createHash('sha256').update(String(token)).digest('hex');
  const keyField = async () => (await born.idsOf(q, ['apikeys'])).apikeys || 0;
  const keyOpen = value => { try { const v = JSON.parse(value); return v && typeof v.d === 'string' ? v : null; } catch (e) { return null; } };
  // when each key was last used, to the minute: what Connectors says of an agent's connection. In memory alone, and handed to the next server (apps/6172865.handover.js)
  const keyUsed = handover.map('keys', new Map());
  // And the day of it stands on Mench, so that no server has to be asked: one link from @KeyLastUsed to the key's member, its number the link the key is, its value the day by the
  // site's clock. Written once a day for a key, as its member. The privacy policy says that this much is kept (#PrivacyWhatWeKeep)
  const daySaid = new Map();                                 // a key's link → the day this server has said of it
  const daysUsed = async id => { const at = await born.idOf(q, 'KeyLastUsed'); return new Map((at ? await mench.links(q, { entity_in: at, entity_out: id, entity_type: pub.INCLUDE, alone: true }, 'id, num, value', 'id') : []).map(r => [String(r.num), { link: Number(r.id), day: String(r.value || '') }])); };
  async function usedNow(k) {
    if (keyUsed.size > 20000) keyUsed.clear(); keyUsed.set(k.link, Date.now());
    const day = await zones.today(q), at = await born.idOf(q, 'KeyLastUsed'); if (!at || daySaid.get(k.link) === day) return; daySaid.set(k.link, day);      // (said first: a hundred questions at once write one)
    await mench.facts(q, HOME.id, k.member, [{ type: pub.INCLUDE, entity_in: at, entity_out: k.member, num: k.link, value: day }], { num: true });
  }
  const uses = k => { usedNow(k).catch(e => console.error('[api] the day a key was used was not kept: ' + quiet(e))); return k; };
  const keyOwner = async token => { const k = await ownerOf(token); return k && await letIn(k.member, { link: k.link }) ? k : null; };      // (letIn: a key of a made-up account is good for as long as the link that opens it, apps/27238.link.js)
  async function ownerOf(token) {
    if (!/^mench_[A-Za-z0-9_-]{43}$/.test(String(token))) return null;
    const d = keyDigest(token), hit = keyMemo.get(d);
    if (hit && Date.now() - hit.at < 20000) return hit.member ? uses(hit) : null;      // remembered for twenty seconds: a key revoked here stops at once (keyDrop), one whose link was taken back by hand within that time
    if (keyMemo.size > 5000) keyMemo.clear();
    const field = await keyField(), k = field ? await keys() : null;
    const rows = field ? await mench.links(q, { entity_in: field, num: siteKey.blind(k, field, d), entity_type: pub.INCLUDE, entity_out: mench.SOME, alone: true }, 'l.id, l.entity_out AS member, l.value', 'l.id', 8) : [];
    for (const r of rows) {
      const v = keyOpen(r.value);
      if (v && v.d.length === d.length && crypto.timingSafeEqual(Buffer.from(v.d), Buffer.from(d))) { const out = { member: Number(r.member), link: String(r.id), scope: ['read', 'write', 'admin'].includes(v.s) ? v.s : 'read', name: String(v.n || ''), aud: typeof v.a === 'string' ? v.a : '', at: Date.now() }; keyMemo.set(d, out); return uses(out); }
    }
    keyMemo.set(d, { at: Date.now() });
    return null;
  }
  async function keyList(me) {
    const field = await keyField(), out = [], days = await daysUsed(me.id);
    for (const r of field ? await mench.links(q, { with: { c: 'id' }, entity_in: field, entity_out: me.id, entity_type: pub.INCLUDE, alone: true }, 'l.id, l.value, c.time', 'l.id DESC', 50) : []) {
      const v = keyOpen(r.value);
      const back = v && v.a ? oauth.parseBack(v.r) : null;
      if (v) out.push({ id: String(r.id), name: String(v.n || ''), may: v.s, ends: String(v.t || ''), time: r.time, used: keyUsed.has(String(r.id)) ? new Date(keyUsed.get(String(r.id))).toISOString() : (days.get(String(r.id)) || {}).day || undefined, ...(v.a ? { via: 'agent', back: back ? (back.loop ? '' : back.host) : '', returns: back ? back.shown : '' } : {}) });
    }
    return { ok: true, keys: out, most: MAY.keys, admin: mayAll(me), ready: !!field };
  }
  // via: for a connection an agent signed in for, { aud: the address it is for, back: where the agent sent the member back to }
  async function keyMake(site, me, body, via) {
    const name = String(body.name ?? '').replace(/\s+/g, ' ').trim().slice(0, MAY.name), scope = String(body.may || 'read');
    if (!name) throw new pub.Say(Sx('SayGiveTheKeyANameSoYouCanTellYourKeysApart1ipt', "Give the key a name, so you can tell your keys apart"));
    if (!['read', 'write', 'admin'].includes(scope) || (scope === 'admin' && (!mayAll(me) || via))) throw new pub.Say(Sx('SayAKeyMayReadOrReadAndWrite3xd6', "A key may read, or read and write"));
    const field = await keyField();
    if (!field) throw new pub.Say(Sx('SayKeysAreNotSetUpOnThisMenchYet9g6u', "Keys are not set up on this {Mench} yet"));
    const held = (await keyList(me)).keys.filter(x => (x.via === 'agent') === !!via).length;
    if (via && held >= agentsOf.MOST) throw new pub.Say(Sx('SayYouHaveConnectionsTheMostAMemberHoldsEndOneF727m', "You have {} {connections}, the most {a member} holds. End one first", agentsOf.MOST));
    if (!via && held >= MAY.keys) throw new pub.Say(Sx('SayYouHaveKeysTheMostAMemberHoldsRevokeOneFirst75e2', "You have {} keys, the most {a member} holds. Revoke one first", MAY.keys));
    const k = await keys(), token = 'mench_' + crypto.randomBytes(32).toString('base64url'), d = keyDigest(token);
    const id = await mench.write(q, site.id, me.id, pub.INCLUDE, { entity_in: field, entity_out: me.id, num: siteKey.blind(k, field, d), value: JSON.stringify({ d, n: name, s: scope, t: token.slice(-4), ...(via ? { a: via.aud, r: via.back } : {}) }) });
    keyMemo.delete(d);
    console.log(via ? '[agents] member ' + me.id + ' connected an agent that may ' + scope + ' (link ' + id + ')' : '[api] member ' + me.id + ' made a key that may ' + scope + ' (link ' + id + ')');
    return { ok: true, key: token, id: String(id), name, may: scope, ends: token.slice(-4) };
  }
  // the member a key acts as, the way every endpoint is handed them
  const keyMember = (usr, k) => ({ id: Number(usr.id), handle: usr.handle, name: usr.name || '', cover: usr.cover || '', admin: ADMINS.has(Number(usr.id)) && k.scope === 'admin' && !k.aud, viaKey: true, scope: k.scope === 'admin' && k.aud ? 'write' : k.scope, keyName: k.name, keyLink: k.link });
  async function keyDrop(site, me, id) {
    const field = await keyField();
    const [l] = field && /^\d{1,18}$/.test(String(id)) ? await mench.links(q, { id: String(id), entity_in: field, entity_out: me.id, entity_type: pub.INCLUDE, alone: true }, 'id') : [];
    if (!l) throw new pub.Say(Sx('SayThatKeyIsAlreadyGone', "That key is already gone"));
    const day = (await daysUsed(me.id)).get(String(l.id)); await mench.takeBack(q, site.id, me.id, day ? [l.id, day.link] : l.id);
    for (const [d, v] of keyMemo) if (v.link === String(l.id)) keyMemo.delete(d);
    console.log('[api] member ' + me.id + ' revoked a key (link ' + l.id + ')');
    return { ok: true };
  }
  // How many requests an address or a key has made this minute.
  function apiMay(who, most) {
    const now = Date.now(), minute = Math.floor(now / 60000);
    if (apiSeen.size > 20000) for (const [k, v] of apiSeen) if (v.m !== minute) apiSeen.delete(k);
    const seen = apiSeen.get(who);
    if (!seen || seen.m !== minute) { apiSeen.set(who, { m: minute, n: 1 }); return 0; }
    return ++seen.n > most ? 60 - Math.floor((now % 60000) / 1000) : 0;       // 0, or the seconds until the next minute
  }
  // The same question without counting: has this one already made as many as it may this minute?
  const apiOver = (who, most) => { const now = Date.now(), seen = apiSeen.get(who); return seen && seen.m === Math.floor(now / 60000) && seen.n >= most ? 60 - Math.floor((now % 60000) / 1000) : 0; };
  function inner(req, me, method, path, body) {
    return new Promise((resolve, reject) => {
      const data = body === undefined ? null : Buffer.from(JSON.stringify(body)), headers = { host: req.headers.host || HOME.host, accept: 'application/json', 'x-forwarded-for': callerOf(req) };
      if (req.headers['x-forwarded-host']) headers['x-forwarded-host'] = req.headers['x-forwarded-host'];      // so the call is answered by the same site as the request (siteFor)
      if (me && path.startsWith('/api/')) { const word = crypto.randomBytes(24).toString('base64url'); tickets.set(word, { me, until: Date.now() + 20000, app: applayer.now() }); headers['x-mench-ticket'] = word; }      // only the site's own API reads a ticket
      if (tickets.size > 500) for (const [k, v] of tickets) if (v.until < Date.now()) tickets.delete(k);
      if (data) { headers['content-type'] = 'application/json'; headers['content-length'] = data.length; }
      const r = http.request({ host: '127.0.0.1', port: process.env.PORT || 3000, method, path, headers }, res => {
        const parts = []; res.on('data', d => parts.push(d));
        res.on('end', () => { let data = null; try { data = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch (e) { /* not JSON: the status says the rest */ } resolve({ status: res.statusCode, data }); });
      });
      r.setTimeout(30000, () => r.destroy(new Error('The site took too long to answer')));
      r.on('error', reject);
      if (data) r.write(data);
      r.end();
    });
  }
  // The names Mench gives everything the API shows: its endpoints, scopes, use cases and words, each found by the
  // handle it was born with.
  const apiNames = () => made('the names of the API', async () => {
    const ids = await born.idsOf(q, apiv1.NAMES), rows = Object.keys(ids).length ? await mench.entities(q, { id: Object.values(ids) }, `id, handle, name, coalesce(cover, '') AS cover, coalesce(bio, '') AS bio`) : [];
    const byId = new Map(rows.map(r => [Number(r.id), r])), map = new Map();
    // where each one stands in its list: Mench's order (the number on the link that places it), which the page, /api.md and the index follow
    const lists = ['apiendpoints', 'apiscopes', 'apiusecases'].map(h => ids[h]).filter(Boolean);
    const placed = lists.length ? await mench.links(q, { entity_in: lists, entity_type: pub.INCLUDE, entity_out: mench.SOME, alone: true }, `l.entity_out AS id, row_number() OVER (PARTITION BY l.entity_in ORDER BY ${listOrder.UNDER('l')}) AS at`) : [];
    const at = new Map(); for (const r of placed) if (!at.has(Number(r.id))) at.set(Number(r.id), Number(r.at));
    for (const h of apiv1.NAMES) { const r = byId.get(ids[h.toLowerCase()]); if (r) map.set(h, { handle: r.handle, name: r.name || r.handle, cover: r.cover, about: r.bio.trim(), on: true, at: at.get(Number(r.id)) }); }
    return k => map.get(k) || { handle: k, name: k, cover: '', about: '', on: false };
  });
  const whereOf = req => { const host = String(req.headers.host || '').toLowerCase().replace(/[^a-z0-9.:-]/g, '').slice(0, 80) || HOME.host; return (/^(localhost|127\.)/.test(host) ? 'http://' : 'https://') + host; };      // the address this site was asked at, as About works it out
  // The address a member's browser is at: where an app's maker sends them back to after a sign-in there. Behind a site of
  // its own in front of the server it is that site's host, as siteFor reads it, so the member comes back signed in.
  const cameAt = req => { const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase().split(',')[0].trim().replace(/[^a-z0-9.:-]/g, '').slice(0, 80) || HOME.host; return (/^(localhost|127\.)/.test(host) ? 'http://' : 'https://') + host; };
  // What the documentation is made from: the names, the marks Mench knows, its numbers, and the AI apps by name.
  async function apiDocs(req, site) {
    const [named, typed, counts, page] = [await apiNames(), await pub.types(q), (await inner(req, null, 'GET', '/numbers.json')).data || {}, await pathOf('API')];
    return { where: whereOf(req), page, site, named, kinds: typed.kinds, counts, limits: { open: MAY.open, key: MAY.key }, examples: await apiExamples(req, site), tools: mcp.TOOLS, agents: await connectionsPage(), aiApps: (await ai.apps().catch(() => [])).filter(a => a.service).map(a => a.handle) };
  }
  // What the documentation shows as examples (apps/3901682.js says what each is), as Mench has it now: the endpoints that need no key are
  // asked as anybody would ask them, and what an example needs besides is read here
  async function apiExamples(req, site) {
    const N = Number, named = await apiNames(), who = [N(site.id), ...(await byWhom())], where = whereOf(req), at = await born.idsOf(q, ['API', 'NextIntents']), entity = at.api || 0, open = p => OPEN.replace(/\bp\.id\b/g, p + '.id').replace('$L', '$2');
    const ask = async (key, params = {}) => apiRun(req, site, null, apiv1.ENDPOINTS.find(e => e.key === key), { method: 'GET', params, query: new URLSearchParams(), body: {} }).catch(() => undefined);
    const born$ = (await born.intentsOf(q, [apiv1.SHOWN])).get(apiv1.SHOWN.toLowerCase()) || 0, [top] = await q(`SELECT p.id, p.hashtag FROM mench.active_intents p WHERE p.id = $1 AND ${open('p')}`, [born$, LIMITS]);
    const [[to], [gone], lists, [has]] = await Promise.all([      // (31834: Public Reply; 4228: Leads To)
      top ? q(`SELECT a.hashtag, t.hashtag AS to FROM mench.active_links n JOIN mench.active_intents t ON t.id = n.intent_out JOIN mench.active_links r ON r.intent_out = t.id AND r.entity_type = $3 AND r.entity_in IS NULL AND r.entity_out IS NULL JOIN mench.active_intents a ON a.id = r.intent_in
          WHERE n.intent_in = $1 AND n.entity_type = $4 AND n.entity_in IS NULL AND n.entity_out IS NULL AND a.entity_creator = ANY($5::bigint[]) AND ${open('t')} AND ${open('a')} ORDER BY r.id LIMIT 1`, [top.id, LIMITS, REPLY, NEXT, who]) : [],
      mench.interactions(q, { with: { c2: 'replaces' }, entity_type: LEGEND.removal, 'c2.entity_in': mench.SOME, 'c2.entity_out': mench.SOME, 'c2.alone': true }, 'c.replaces AS id', 'c.id', 1),
      mench.entities(q, { id: [at.nextintents || 0, LEGEND.followers] }, 'id, handle'),
      q(`SELECT (SELECT count(*) FROM mench.active_links WHERE intent_in = $1 OR intent_out = $1) AS intent, (SELECT count(*) FROM mench.active_links WHERE (entity_in = $3 OR entity_out = $3) AND intent_in IS NULL AND intent_out IS NULL) AS entity,
          (SELECT count(DISTINCT l.intent_in) FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in WHERE l.entity_in = $3 AND l.entity_out IS NULL AND l.intent_out IS NULL AND ${open('p')}) AS named`, [top ? top.id : 0, LIMITS, entity])]);
    const list = id => (lists.find(u => N(u.id) === id) || {}).handle || '', scopes = named('APIScopes').handle, kept = new Set(apiv1.SCOPES.map(x => named(x[1]).handle));
    const [APIIndex, APINumbers, APITypes, APIReadPost, APIPostTree, APIPostList, reply, APIReadUser, APIUserList] = await Promise.all([ask('APIIndex'), ask('APINumbers'), ask('APITypes'), ...(top ? [ask('APIReadPost', { hashtag: top.hashtag }), ask('APIPostTree', { hashtag: top.hashtag }),
      ask('APIPostList', { hashtag: top.hashtag, list: list(at.nextintents) })] : [undefined, undefined, undefined]), to && ask('APIReadPost', { hashtag: to.hashtag }), ask('APIReadUser', { handle: named('API').handle }), ask('APIUserList', { handle: scopes, list: list(LEGEND.followers) })]);
    if (APIUserList) APIUserList.rows = APIUserList.rows.filter(r => r.entity && kept.has(r.entity.handle));      // (whoever follows that entity stands in its list too)
    return { where, scopes, gone: gone && String(gone.id), said: { APIIndex, APINumbers, APITypes, APIReadPost, APIPostTree, APIPostList, APIReadUser, APIUserList }, reply: reply && { ...reply, to: to.to },
      intent: APIReadPost && { ...APIReadPost, links: N(has.intent), interactions: 1 + (await pub.parse(q, apiv1.sourceOf(APIReadPost))).refs.length }, entity: APIReadUser && { ...APIReadUser, links: N(has.entity), named: N(has.named) } };
  }
  // One endpoint of the API, carried out for a member: by a request to /api/v1 (the gateway below) or as a tool an agent
  // calls at /mcp (connector). Either way it is the site's own addresses that are asked, as that member.
  const apiRun = async (req, site, me, e, x) => e.run({ site, where: whereOf(req), page: await pathOf('API'), me, method: x.method, params: x.params, query: x.query, body: x.body, named: await apiNames(), types: () => pub.types(q),
    replyMark: async () => { const mark = String((((await legend()).words.publicreply) || {}).cover || '').trim(); return /^[+\-!?:;.,|=_~^*]#$/.test(mark) ? mark : '+#'; },
    inner: (method, path, data) => inner(req, me, method, path, data) });
  async function gateway(req, res, u, site) {
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS', 'access-control-max-age': '86400' };
    const send = (code, body, more) => { const buf = Buffer.from(JSON.stringify(body, null, 2) + '\n'); res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-powered-by': PLATFORM, 'content-length': buf.length, ...cors, ...(more || {}) }); res.end(buf); };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
    if (!pool || !state.mench) { req.resume(); return send(503, { error: Sx('SayMenchIsNotReadyYetTryAgainInAMoment7frg', "{Mench} is not ready yet. Try again in a moment") }); }
    const from = callerOf(req), where = whereOf(req), sent = /^Bearer\s+(\S+)\s*$/i.exec(req.headers.authorization || '');
    let me = null;
    if (req.headers.authorization && !sent) { req.resume(); return send(401, { error: Sx('SaySendTheKeyAsAuthorizationBearer8avz', "Send the key as \"Authorization: Bearer <key>\"") }); }
    if (sent) {
      const wait = apiOver('unknown ' + from, 20);         // an address that keeps sending keys nobody made is slowed down; a key that is known is never counted here
      if (wait) { req.resume(); return send(429, { error: Sx('SayTooManyKeysThatAreNotKnownHereTryAgainInSeco64k3', "Too many keys that are not known here. Try again in {} seconds", wait) }, { 'retry-after': String(wait) }); }
      const k = await keyOwner(sent[1]), [usr] = k ? await mench.entities(q, { id: k.member }, 'id, handle, name, cover') : [];
      if (!usr) { req.resume(); apiMay('unknown ' + from, 20); return send(401, { error: Sx('SayThatKeyIsNotKnownHereItMayHaveBeenRevokedKey3a2e', "That key is not known here. It may have been revoked. Keys are made at {}", '' + where + (await pathOf('API'))) }); }
      if (k.aud) { req.resume(); return send(401, { error: Sx('SayThatKeyIsAConnectionAnAgentSignedInForItOpen4hil', "That key is {a connection} {an agent} signed in for: it opens {} and nothing else. Keys for this API are made at {}", k.aud, '' + where + (await pathOf('API'))) }); }
      me = keyMember(usr, k);
    }
    const wait = !me && healthPassed(req) ? 0 : me ? apiMay('key ' + me.keyLink, MAY.key) : apiMay('open ' + from, MAY.open);      // a question this server asks itself for Test Cases is nobody's
    if (wait) { req.resume(); return send(429, { error: me ? Sx('SayThatIsRequestsInAMinuteTheMostAKeyMakesTryAg69qk', "That is {} requests in a minute, the most a key makes. Try again in {} seconds", MAY.key, wait) : Sx('SayThatIsRequestsInAMinuteTheMostAnAddressWitho9wzf', "That is {} requests in a minute, the most an address without a key makes. Try again in {} seconds", MAY.open, wait) }, { 'retry-after': String(wait) }); }
    const found = apiv1.find(req.method, u.pathname.slice(apiv1.BASE.length));
    if (!found) { req.resume(); return send(404, { error: Sx('SayThereIsNoSuchAddressEveryEndpointIsListedAtA3jwn', "There is no such address. Every endpoint is listed at {} and explained at {}/api.md", '' + where + apiv1.BASE, where) }); }
    if (found.allow) { req.resume(); return send(405, { error: Sx('SayThisAddressTakesNot0ev0', "This address takes {}, not {}", found.allow.join(' or '), req.method) }, { allow: found.allow.join(', ') }); }
    const e = found.endpoint, page = await pathOf('API');
    if (e.needs !== 'none' && !me) { req.resume(); return send(401, { error: Sx('SayThisNeedsAKeySendItAsAuthorizationBearerKeys6f9o', "This needs a key: send it as \"Authorization: Bearer <key>\". Keys are made at {}", '' + where + page) }, { 'www-authenticate': 'Bearer' }); }
    if ((e.needs === 'write' && me.scope === 'read') || (e.needs === 'admin' && !mayAll(me))) { req.resume(); return send(403, { error: e.needs === 'admin' ? Sx('SayThisIsForAdministratorsOfWithAKeyMadeAsAdmin9s6h', "This is for {administrators} of {}, with a key made as {Administrator}", site.name) : Sx('SayThisKeyMayReadAndNothingElseMakeOneThatMayWr21zu', "This key may read and nothing else. Make one that may write at {}", '' + where + page) }); }
    let body = {};
    if (req.method === 'POST' || req.method === 'PATCH' || req.method === 'PUT') {
      try { body = await readJson(req); } catch (err) { return send(err.status || 400, { error: err.status === 413 ? Sx('SayThatIsTooLongToSend', "That is too long to send") : Sx('SayTheBodyWasNotJSON4khj', "The body was not JSON") }); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return send(400, { error: Sx('SaySendAJSONObject358b', "Send a JSON object") });
    } else req.resume();
    try {
      const out = await apiRun(req, site, me, e, { method: req.method, params: found.params, query: u.searchParams, body });
      if (req.method !== 'GET') console.log('[api] member ' + me.id + ' ' + req.method + ' ' + apiv1.BASE + e.path);
      return send(e.status && req.method !== 'DELETE' ? e.status : 200, out);
    } catch (err) {
      if (err instanceof apiv1.Fail) return send(err.status, { error: err.message, ...(err.more || {}) });
      console.error('[api] ' + req.method + ' ' + apiv1.BASE + e.path + ': ' + quiet(err));
      return send(500, { error: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") });
    }
  }
  // a member's API keys: one made, or taken back (keys/<id>/remove)
  async function keysDo(site, me, body, { rest: [id, verb, more] }) {
    if (id && (!/^\d{1,18}$/.test(id) || verb !== 'remove' || more)) return undefined;
    if (!mayEdit(me.id)) throw tell(429, Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    return id ? keyDrop(site, me, id) : keyMake(site, me, body);
  }
  // what the page of the API shows: its endpoints, scopes and uses, each an entity, in the order Mench has them
  async function apiPage(req, site) {
    const d = await apiDocs(req, site), n = d.named, entity = k => { const x = n(k); return { key: k, handle: x.handle, name: x.name, about: x.about, cover: x.cover }; };
    return { base: d.where + apiv1.BASE, md: d.where + '/api.md', openapi: d.where + '/openapi.json', limits: d.limits, words: Object.fromEntries(apiv1.WORDS.map(k => [k, n(k).name])),
      app: entity('API'), lists: { endpoints: entity('APIEndpoints'), scopes: entity('APIScopes'), cases: entity('APIUseCases'), keys: entity('APIKeys') },
      endpoints: apiv1.listing(d.where, n, d.examples), needs: Object.fromEntries(Object.entries(apiv1.NEEDS).map(([k, w]) => [k, n(w).name])),
      scopes: apiv1.ordered(apiv1.SCOPES, n, x => x[1]).map(([key, h]) => ({ ...entity(h), key })), cases: apiv1.ordered(apiv1.CASES, n, h => h).map(h => entity(h)) };
  }
  return { LIMIT: MAY, keyOwner, keyList, keyMake, keyMember, keyDrop, apiMay, inner, apiNames, whereOf, cameAt, apiDocs, apiPage, apiRun, gateway, keysDo };
};
