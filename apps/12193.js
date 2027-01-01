'use strict';
/* What the connectors to Google share (apps/3904529.js Gmail, apps/5711512.js Google Calendar): signing in, and asking. Each connects
   through an application its member makes in their own Google Cloud, by its client ID and secret, or through the one the site they are on lends everybody (`does`; apps/3900164.siteuses.js, signin), then a sign-in at Google, which
   answers with a code; that is exchanged here for a token to ask with, and one to renew it with. Mench never sees a password.

   Google says of the tokens (developers.google.com/identity/protocols/oauth2, December 2026): one that renews stands until it is
   taken back or unused for six months, except where the application is for people outside its organisation and still says Testing:
   there it ends after seven days, so such an application has to be published ("In production").

   What Mench is, in full: https://mench.com/about */
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { PmsError } = require('./43017');
const lanes = require('./3900164.lanes'), { means } = require('../theirwords');
const N = Number, TOKEN_URL = 'https://oauth2.googleapis.com/token', AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
// a file as it comes, or null once it is more than may be held
async function bytesOf(res, most) { const parts = []; let size = 0; for await (const x of res.body) { size += x.length; if (size > most) return null; parts.push(x); } return Buffer.concat(parts); }
const waitAtMost = ms => (typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);

/* scope: what Google is asked to let Mench do, or what says it of what a member typed (c => scope). who, api: what the service and its API are called, for the words of an error */
module.exports = ({ fetch: ask = globalThis.fetch, base, scope, who, api, tokenUrl = TOKEN_URL, authUrl = AUTH_URL, gap = 60, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now }) => {
  const laneFor = lanes({ gap, sleep, now });                // one for each account (apps/3900164.lanes.js)
  // What a member is asked for, by the handle the field was born with on Mench.
  const asks = [{ key: 'clientId', born: 'ClientID' }, { key: 'clientSecret', born: 'ClientSecret', secret: true }];
  const looksRight = c => !/^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/i.test(String(c.clientId || '').trim()) ? Sx('SayThatDoesNotLookLikeAGoogleClientIDItEndsInAp29hd', "That does not look like {a Google} client ID: it ends in .apps.googleusercontent.com")
    : !/^[\x21-\x7e]{10,200}$/.test(String(c.clientSecret || '').trim()) ? Sx('SayThatDoesNotLookLikeAGoogleClientSecret1ozi', "That does not look like {a Google} client secret") : '';
  const signInAgain = () => Sx('SayGoogleNoLongerTakesThisSignInSignInWithGoogl8a09', "{Google} no longer takes this sign-in. Sign in with {Google} again");
  const credentials = c => ({ client_id: String(c.clientId).trim(), client_secret: String(c.clientSecret).trim() });
  // Google's answer to a request for a token, or why it gave none: in its own short word, never the secret or the code.
  async function token(form) {
    let res, got = null;
    try { res = await ask(tokenUrl, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' }, body: new URLSearchParams(form).toString(), signal: waitAtMost(30000) }); got = await res.json().catch(() => null); }
    catch (e) { throw new PmsError(Sx('SayGoogleDidNotAnswer', "{Google} did not answer"), { kind: 'network' }); }
    if (!res.ok || !got || !got.access_token) {
      const why = got && typeof got.error === 'string' ? got.error.replace(/[^a-z_]/gi, '').slice(0, 40) : '';
      throw new PmsError(why === 'invalid_grant' ? signInAgain() : why === 'invalid_client' ? Sx('SayGoogleDidNotAcceptThisClientIDAndSecret3npj', "{Google} did not accept this client ID and secret") : Sx('SayGoogleGaveNoToken48xl', "{Google} gave no token ({})", why || res.status), { kind: why === 'invalid_grant' || why === 'invalid_client' ? 'pair' : 'error', status: res.status });
    }
    return { token: String(got.access_token), until: now() + Math.max(60, (N(got.expires_in) || 3600) - 120) * 1000, refresh: got.refresh_token ? String(got.refresh_token) : '' };
  }
  // Signing in at Google: where the member is sent, and the code Google sends them back with exchanged for tokens.
  const signin = {
    url: (c, redirect, state, hint = '') => authUrl + '?' + new URLSearchParams({ client_id: String(c.clientId).trim(), redirect_uri: redirect, response_type: 'code', scope: typeof scope === 'function' ? scope(c) : scope, access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', state, ...(hint ? { login_hint: hint } : {}) }).toString(),
    exchange: (c, code, redirect) => token({ grant_type: 'authorization_code', code: String(code), ...credentials(c), redirect_uri: redirect })
  };
  // A new token to ask with, for the one kept to renew it with (`had.r`). Without that one the member signs in again.
  const issue = async (c, had) => {
    if (!had || !had.r) throw new PmsError(Sx('SayThisConnectionIsNotSignedInYetSignInWithGoog5xks', "This connection is not signed in yet. Sign in with {Google} to finish connecting it"), { kind: 'pair' });
    return token({ grant_type: 'refresh_token', refresh_token: String(had.r), ...credentials(c) });
  };
  // A way to ask one account. `lane` names it; `token` reads it; `renew` gives a new token when Google stops taking this one.
  //   ask(path, query, body, method)   what Google answers. One that changes something (`body`, or a method) is made once: one that got no
  //                                    answer may have been taken, and is not made again
  //   bytes(path, query, most)         a file, as it is: a Buffer. One of more than `most` bytes is refused ('large'), whatever Google said of its size
  function line({ lane: laneKey, token: first, renew = null }) {
    const lane = laneFor(String(laneKey));
    let tok = String(first || '');
    async function get(path, query = {}, body, method = '', most = 0) {
      const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString(), sending = body !== undefined || !!method;
      for (let attempt = 1, renewed = false; ; attempt++) {
        let res, got = '';
        try { await lane.enter(); res = await ask(base + path + (qs ? '?' + qs : ''), { method: method || (sending ? 'POST' : 'GET'), headers: { authorization: 'Bearer ' + tok, accept: 'application/json', ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}), signal: waitAtMost(60000) }); if (most && res.ok) { const file = await bytesOf(res, most); if (file) return file; throw new PmsError(Sx('SayThatFileIsTooLargeToBeRead', "That file is too large to be read"), { kind: 'large', path }); } got = await res.text(); }
        catch (e) { if (e instanceof PmsError) throw e; res = null; }
        if (!res) { if (attempt >= 3 || sending) throw new PmsError(Sx('SayDidNotAnswer50me', "{} did not answer", who), { kind: 'network', path }); await sleep(800 * attempt); continue; }
        if (res.status === 403 && means('beyond', got)) throw new PmsError(Sx('SayGoogleHasNotLetMenchDoThatInYetInConnectorsO9l4x', "{Google} has not let {Mench} do that in {} yet. In {Connectors}, open the connection and sign in with {Google} again: {Google} asks once whether {Mench} may", who), { kind: 'refused', path, status: 403 });
        if (res.status >= 200 && res.status < 300) { try { return got ? JSON.parse(got) : null; } catch (e) { throw new PmsError(Sx('SayAnsweredWithSomethingThatIsNotJSON2k01', "{} answered with something that is not JSON", who), { kind: 'error', path, status: res.status }); } }
        if (res.status === 401 && renew && !renewed) { renewed = true; tok = String(await renew()); continue; }
        if (res.status === 429 || (res.status === 403 && means('busy', got))) {
          lane.limited++; lane.until = Math.max(lane.until, now() + Math.min(60, 2 * attempt) * 1000);
          if (attempt >= 6) throw new PmsError(Sx('SayKeptRefusingForBeingAskedTooOften8n0g', "{} kept refusing for being asked too often", who), { kind: 'busy', path, status: res.status });
          continue;
        }
        if (res.status >= 500 && attempt < 3 && !sending) { await sleep(900 * attempt); continue; }
        if (res.status === 401 || res.status === 403) throw new PmsError(res.status === 401 ? signInAgain() : Sx('SayGoogleDoesNotLetThisApplicationAskTheHasToBe57wt', "{Google} does not let this application ask {}: the {} has to be switched on for it", who, api), { kind: res.status === 401 ? 'pair' : 'refused', path, status: res.status });
        throw new PmsError(Sx('SayAnswered2639', "{} answered {}", who, res.status), { kind: res.status === 404 || res.status === 410 ? 'missing' : 'error', path, status: res.status });
      }
    }
    return { ask: (path, query, body, method) => get(path, query, body, method), bytes: (path, query, most) => get(path, query, undefined, '', most), spent: () => ({ requests: lane.made, limited: lane.limited }) };
  }
  return { asks, looksRight, signin, issue, line, does: ['signin'] };
};
