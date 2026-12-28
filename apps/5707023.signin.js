// App 5707023 on mench.com: MCP Server (@MCPServer). Signing in at a server that asks for it. What Mench is, in full: https://mench.com/about
'use strict';
/* Read from the protocol's own pages (modelcontextprotocol.io/specification/2026-07-28/basic/authorization, and the three under it: authorization-server-discovery,
   client-registration, security-considerations), December 2026. This is the client's side of it:

     the server says no      a request without a token is answered 401, with WWW-Authenticate: Bearer resource_metadata="…", scope="…"
     where one signs in      its resource metadata names who signs people in for it (authorization_servers): at the address that answer gave, else at
                             /.well-known/oauth-protected-resource and the server's own path, else without the path. A server from before that says nothing
                             there, and signs people in itself
     what that one speaks    /.well-known/oauth-authorization-server, then /.well-known/openid-configuration, each with the path of its address where it has one.
                             Its `issuer` has to be the address it was asked at, and it has to take a code with PKCE (S256): otherwise nobody is sent there
     who is asking           a client ID, in the protocol's order: the one a member typed, made at the service by hand; the address of the small document this site
                             keeps about itself (`client`), where that one reads such documents; one it gives when it is asked for one (the earlier way)
     the member              is sent there with the server the token is for (`resource`), the scopes it asked for, a challenge and a state. They come back with a code
                             and who gave it (`iss`), which has to be the one they were sent to. The code is exchanged for a token, and for one to renew it with
                             where that one gives it

   Every address in it is one a server named, so each is asked as an address somebody typed is: https, a public host, no redirect (outbound.js).
   Nothing here knows the ledger. What has to be held until the member is back (`waits`), and what the token is renewed with afterwards (`keep`), is handed
   to apps/3900164.js, which keeps both on the connection as private values. */
const crypto = require('crypto');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger
const { PmsError } = require('./43017');
const outbound = require('../outbound');

const N = Number, RESOURCE = '/.well-known/oauth-protected-resource', SERVER = '/.well-known/oauth-authorization-server', OPENID = '/.well-known/openid-configuration';
const WORD = /^[\x21-\x7e]+$/, plainObject = v => !!v && typeof v === 'object' && !Array.isArray(v), listOf = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string' && x.trim()) : []);
const b64u = b => Buffer.from(b).toString('base64url'), spaced = v => String(v || '').split(/\s+/).filter(x => WORD.test(x));

// What a server's WWW-Authenticate says, by its names in small letters: { resource_metadata, scope, error, … }
function challengeOf(header) {
  const out = {};
  for (const m of String(Array.isArray(header) ? header.join(', ') : header || '').matchAll(/([A-Za-z_]+)\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^\s",]+))/g)) if (out[m[1].toLowerCase()] === undefined) out[m[1].toLowerCase()] = m[2] === undefined ? m[3] : m[2].replace(/\\(.)/g, '$1');
  return out;
}
// An address a server named, or null where it is not one this site would ask, or send anybody to
const place = v => { let u; try { u = new URL(String(v || '')); } catch (e) { return null; } return !u.hash && !u.username && !u.password && outbound.endpoint(u.origin + u.pathname) ? u : null; };
const pathOf = u => u.pathname.replace(/\/+$/, '');
const resourceDocs = address => { const u = new URL(address), p = pathOf(u); return [...(p ? [u.origin + RESOURCE + p] : []), u.origin + RESOURCE]; };
const serverDocs = issuer => { const u = new URL(issuer), p = pathOf(u); return p ? [u.origin + SERVER + p, u.origin + OPENID + p, u.origin + p + OPENID] : [u.origin + SERVER, u.origin + OPENID]; };
// Whether a document about a resource is about this server: the server itself, or what it stands under
const covers = (resource, address) => { const r = place(resource), a = new URL(address); return !!r && r.origin === a.origin && (a.pathname.replace(/\/*$/, '/')).startsWith(r.pathname.replace(/\/*$/, '/')); };
const same = (a, b) => String(a).replace(/\/$/, '') === String(b).replace(/\/$/, '');

/* `ask(address, { method, headers, body, form })` → { status, data, headers }, as outbound.js gives it */
module.exports = ({ ask, now = Date.now }) => {
  const read = async address => { const r = await ask(address, { headers: { accept: 'application/json' }, ms: 15000, most: 200000, raw: true }); return r && r.status === 200 && plainObject(r.data) ? r.data : null; };
  const closed = () => new PmsError(Sx('SayTheMCPServerAsksForASignInAndDoesNotSayWhere94zf', "The {MCP server} asks for a sign-in and does not say where. Connect it with an access token or an API key its {service} gives you"), { kind: 'pair' });

  // What the server says of itself, and who signs people in for it: { about, issuer, meta }
  async function doorOf(address, said) {
    let about = null; const named = said.resource_metadata ? place(said.resource_metadata) : null;
    for (const doc of said.resource_metadata ? (named ? [named.href] : []) : resourceDocs(address)) { about = await read(doc); if (about) break; }
    if (about && !covers(about.resource, address)) throw new PmsError(Sx('SayTheMCPServerSaysThatItsSignInIsForAnotherSer4uch', "The {MCP server} says that its sign-in is for another server, so it was not begun"), { kind: 'error' });
    const issuers = about ? listOf(about.authorization_servers).filter(place) : [new URL(address).origin];
    for (const issuer of issuers) for (const doc of serverDocs(issuer)) {
      const meta = await read(doc); if (!meta) continue;
      if (!same(meta.issuer, issuer) || !place(meta.authorization_endpoint) || !place(meta.token_endpoint)) continue;      // not who it was asked as: never used
      if (!listOf(meta.code_challenge_methods_supported).includes('S256')) throw new PmsError(Sx('SayWhereTheMCPServerSignsPeopleInDoesNotProtect01ts', "Where the {MCP server} signs people in does not protect the sign-in as the protocol asks (PKCE), so it was not begun"), { kind: 'error' });
      return { about, issuer, meta };
    }
    throw closed();
  }
  // A client ID that server gives when it is asked for one: { id, secret, how, given: true }
  async function register(meta, client, scope) {
    const r = await ask(meta.registration_endpoint, { method: 'POST', headers: { accept: 'application/json' }, body: { ...client.about, ...(scope ? { scope } : {}) }, ms: 20000, most: 200000, raw: true }), d = r && r.data;
    if (!r || ![200, 201].includes(r.status) || !plainObject(d) || typeof d.client_id !== 'string' || !d.client_id) throw new PmsError(Sx('SayWhereTheMCPServerSignsPeopleInDidNotTakeMenc9rgb', "Where the {MCP server} signs people in did not take {Mench} as an application. Connect it with a token or an API key its {service} gives you"), { kind: 'pair', stranger: true, said: plainObject(d) && WORD.test(String(d.error || '')) ? String(d.error).slice(0, 60) : '' });
    return { id: d.client_id, secret: typeof d.client_secret === 'string' ? d.client_secret : '', how: typeof d.token_endpoint_auth_method === 'string' ? d.token_endpoint_auth_method : '', given: true };
  }
  /* The sign-in begun: { url(state): where the member is sent, waits: what has to be held until they are back }.
       door      the server's own WWW-Authenticate
       typed     { id, secret }: an application its member made at the service, where that asks for one
       had       what the sign-in before this one kept: its application is used again where the same server gave it, and what it was given is asked for again
       client    { id: the address of this site's document about itself, about: what that document says } */
  async function begin(address, { door = '', typed = null, had = null, redirect, client }) {
    const said = challengeOf(door), { about, meta } = await doorOf(address, said), kept = had && same(had.issuer, meta.issuer) ? had : null;
    const scope = [...new Set([...(spaced(said.scope).length ? spaced(said.scope) : listOf(about && about.scopes_supported)), ...(kept ? spaced(kept.scope) : []), ...(listOf(meta.scopes_supported).includes('offline_access') ? ['offline_access'] : [])])].join(' ');
    const as = typed && typed.id ? { id: typed.id, secret: typed.secret || '' } : meta.client_id_metadata_document_supported === true && /^https:/.test(client.id) ? { id: client.id, secret: '' }
      : kept && kept.given ? { id: kept.client, secret: kept.secret, how: kept.how, given: true } : place(meta.registration_endpoint) ? await register(meta, client, scope) : null;
    if (!as) throw new PmsError(Sx('SayTheMCPServerSignsInOnlyApplicationsItsServic003g', "The {MCP server} signs in only applications its {service} knows. Make one there with the return address {}, and type its client ID here", redirect), { kind: 'pair', stranger: true });
    const verifier = b64u(crypto.randomBytes(32)), resource = about ? String(about.resource) : address, takes = listOf(meta.token_endpoint_auth_methods_supported);
    // how it is told who asks when a code or a token is handed in: with nothing but its name, where the application has no secret
    const how = !as.secret ? 'none' : as.how && as.how !== 'none' ? as.how : !takes.length || takes.includes('client_secret_basic') ? 'client_secret_basic' : 'client_secret_post';
    const waits = { issuer: String(meta.issuer), says: meta.authorization_response_iss_parameter_supported === true, token: String(meta.token_endpoint), client: as.id, secret: as.secret || '', how, given: !!as.given, resource, scope, verifier, of: (had && had.of) || crypto.randomBytes(9).toString('base64url') };
    const url = state => { const u = new URL(meta.authorization_endpoint); for (const [k, v] of Object.entries({ response_type: 'code', client_id: as.id, redirect_uri: redirect, code_challenge: b64u(crypto.createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256', resource, scope, state, ...(scope.split(' ').includes('offline_access') ? { prompt: 'consent' } : {}) })) if (v) u.searchParams.set(k, v); return u.toString(); };
    return { url, waits };
  }
  // A token for a code, or for the token that renews: { token, until, refresh, keep }. What went wrong is said in its own short word, never with a code or a secret in it
  async function tokenFor(at, form) {
    const secret = at.how === 'client_secret_basic' ? { authorization: 'Basic ' + Buffer.from(encodeURIComponent(at.client) + ':' + encodeURIComponent(at.secret)).toString('base64') } : {};
    const r = await ask(at.token, { method: 'POST', headers: { accept: 'application/json', ...secret }, form: { ...form, resource: at.resource, client_id: at.client, ...(at.how === 'client_secret_post' ? { client_secret: at.secret } : {}) }, ms: 30000, most: 200000, raw: true }), d = r && r.data;
    if (!r || !r.status) throw new PmsError(Sx('SayWhereTheMCPServerSignsPeopleInDidNotAnswer4ie4', "Where the {MCP server} signs people in did not answer"), { kind: 'network' });
    if (r.status !== 200 || !plainObject(d) || typeof d.access_token !== 'string' || !WORD.test(d.access_token)) {
      const why = plainObject(d) && typeof d.error === 'string' ? d.error.replace(/[^a-z_]/gi, '').slice(0, 40) : '';
      throw new PmsError(why === 'invalid_grant' || why === 'invalid_client' ? Sx('SayTheMCPServerNoLongerTakesThisSignInInConnect119l', "The {MCP server} no longer takes this sign-in. In {Connectors}, sign in again") : Sx('SayWhereTheMCPServerSignsPeopleInGaveNoToken7zg9', "Where the {MCP server} signs people in gave no token: {}", why || r.status), { kind: 'pair' });
    }
    const { verifier, says, ...keep } = at;                    // (what only the way there needed)
    return { token: d.access_token, until: now() + (N(d.expires_in) > 0 ? Math.max(60, N(d.expires_in) - 120) * 1000 : 3650 * 86400000), refresh: typeof d.refresh_token === 'string' ? d.refresh_token : '', keep: { ...keep, ...(typeof d.scope === 'string' && spaced(d.scope).length ? { scope: spaced(d.scope).join(' ') } : {}) } };
  }
  // The member is back with a code. `iss`: who gave it, as the answer says it: another than the one they were sent to, or none from one that always says it, is refused
  async function exchange(waits, { code, iss = '', redirect }) {
    if (!waits || !waits.token) throw new PmsError(Sx('SayThatSignInWasBegunAgainSinceOrFinishedAlread8kw3', "That sign-in was begun again since, or finished already. Start it once more from the {connection}"), { kind: 'pair' });
    if (iss ? iss !== waits.issuer : waits.says) throw new PmsError(Sx('SayThatAnswerDidNotComeFromWhereYouWereSentToSi8z3v', "That answer did not come from where you were sent to sign in, so it was not used. Start the sign-in again"), { kind: 'pair' });
    return tokenFor(waits, { grant_type: 'authorization_code', code: String(code), redirect_uri: redirect, code_verifier: waits.verifier });
  }
  async function renew(keep, refresh) {
    if (!keep || !keep.token || !refresh) throw new PmsError(Sx('SayTheMCPServerNoLongerTakesThisSignInInConnect119l', "The {MCP server} no longer takes this sign-in. In {Connectors}, sign in again"), { kind: 'pair' });
    return tokenFor(keep, { grant_type: 'refresh_token', refresh_token: String(refresh) });
  }
  // Does whoever signs people in for this server let in an application it was never told of, as this site is? By the document about itself, or by registering
  const lets = async (address, door) => { const { meta } = await doorOf(address, challengeOf(door)); return meta.client_id_metadata_document_supported === true || !!place(meta.registration_endpoint); };
  return { begin, exchange, renew, closed, lets };
};
Object.assign(module.exports, { challengeOf, resourceDocs, serverDocs, covers });
