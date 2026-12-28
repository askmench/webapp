// App 6293 on mench.com: GIPHY (@GIPHY). The GIFs of the New window: which connection a site shows them through.
// What Mench is, in full: https://mench.com/about
//
//   What it is     a library of GIFs. An app made at developers.giphy.com has an API key, and the key asks GIPHY's search and
//                  what is popular now
//   What it is for a site that follows the connection (apps/3900164.siteuses.js) offers GIF in the plus of the New window.
//                  What a member picks becomes a line of the intent with its address, shown as any photo's address on a line
//                  is; the page's side is apps/6293.page.js
//   Who asks       the member's own browser. GIPHY has its search and its media asked for by the reader's own device and by no
//                  server in between, so this key is handed to every member who opens the picker, signed in on the site: the one
//                  key on Mench that leaves the server. It opens GIPHY's public library and nothing else. It is never handed to a
//                  visitor, an API key, an agent or a loop, and never written in a log
//   What is read   onto the ledger: that the account is there. No GIF, no search and nobody's pick
//   What GIPHY has its name said wherever it is asked ("Powered By GIPHY"), its results in its own order with nothing of
//                  others among them, its addresses as they came, and nothing kept: not an answer, not a copy
//   The limits     a new key takes 100 requests an hour, for the whole site together; more is asked for at GIPHY
//   When it is made  the key is tried at once, by the one thing GIPHY lets a server ask: a random id
//
// Read from GIPHY's own description of its API (developers.giphy.com/docs/api), December 2026:
//   GET https://api.giphy.com/v1/randomid?api_key=     { data: { random_id }, meta: { status, msg } }; 401 or 403 a key it does
//                                                      not take; 429 asked too often
//   GET https://api.giphy.com/v1/gifs/search           ?api_key=&q= (50 characters) &limit=&offset=&rating=&lang=   (the page asks it)
//   GET https://api.giphy.com/v1/gifs/trending         ?api_key=&limit=&offset=&rating=                             (the page asks it)
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger
const crypto = require('crypto');
const { PmsError } = require('./43017');

const BASE = 'https://api.giphy.com', RATING = 'pg';           // what is offered: GIPHY's own word for "for everybody"
const waitAtMost = ms => typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;

module.exports = ({ fetch: ask = globalThis.fetch, base = BASE, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now } = {}) => {
  base = String(base || BASE).replace(/\/+$/, '');
  const asks = [{ key: 'apiKey', born: 'PMSAPIKey', secret: true }];
  const looksRight = c => /^[A-Za-z0-9]{20,64}$/.test(String(c.apiKey || '').trim()) ? '' : Sx('SayThatDoesNotLookLikeAGIPHYAPIKeyItIs32Letters1gdv', "That does not look like {a GIPHY} API key: it is 32 letters and digits");
  const issue = async c => ({ token: String(c.apiKey).trim(), until: now() + 3650 * 86400000 });
  function open({ token }) {
    const key = String(token || ''), lane = { made: 0, limited: 0 };
    // whether GIPHY takes the key
    async function tried() {
      for (let attempt = 1; ; attempt++) {
        let res = null; try { lane.made++; res = await ask(base + '/v1/randomid?' + new URLSearchParams({ api_key: key }), { headers: { accept: 'application/json' }, signal: waitAtMost(15000) }); } catch (e) { res = null; }
        if (res && res.status === 200) return true;
        if (res && (res.status === 401 || res.status === 403)) throw new PmsError(Sx('SayGIPHYDidNotAcceptThisKeyCopyTheAPIKeyOfYourA9xci', "{GIPHY} did not accept this key. Copy the API key of your app at developers.giphy.com"), { kind: 'auth', path: '/v1/randomid', status: res.status });
        if (res && res.status === 429) { lane.limited++; return true; }      // asked too often is asked with a key it knows
        if (attempt >= 3) throw new PmsError(res ? Sx('SayGIPHYAnswered3ekd', "{GIPHY} answered {}", res.status) : Sx('SayGIPHYDidNotAnswer0mb1', "{GIPHY} did not answer"), { kind: res ? 'error' : 'network', path: '/v1/randomid' });
        await sleep(800 * attempt);
      }
    }
    return { tried, key: () => key, spent: () => ({ requests: lane.made, limited: lane.limited }), ring: crypto.createHash('sha256').update('giphy:' + key).digest('hex').slice(0, 32) };
  }
  async function account(client) { await client.tried(); const id = 'giphy-' + client.ring.slice(0, 12); return { id, name: 'GIPHY', raw: { id, name: 'GIPHY' } }; }
  const accountOf = a => ({ id: a.id || 'account', fields: { AccountName: a.name } });
  // the one kind an account is read for: itself
  const kinds = [{ born: 'PMSAccount', read: async (c, ctx) => ({ total: 1, exact: true, sample: [ctx.account.raw] }), pull: async function* (c, ctx) { yield [ctx.account.raw]; }, shape: accountOf }];
  return { born: 'GIPHY', who: 'GIPHY', pictures: ['giphy.com'], asks, looksRight, issue, keyed: true, open, account, kinds, pace: { PMSAccount: 1440 },      /* its key tried once a day */
    get steps() { return [Sx('SaySignInAndPressCreateAnApp148z', "Sign in, and press Create an App"), Sx('SayChooseAPIAndCopyItsKeyANewOneTakes100Searche91f0', "Choose API, and copy its key. A new one takes 100 searches an hour for the whole {site}, and more is asked for there.")]; },
    get where() { return Sx('SayAtDevelopersGiphyComSignInPressCreateAnAppCh9x6y', "At developers.giphy.com: sign in, press Create an App, choose API, and copy its API key here. Then assign the {connection} to {}, or press Use it: GIF is in the plus of the {New} window from then on. {GIPHY} has every search made by the {member}'s own browser, so this key is handed to each {member} who opens the picker. It opens {GIPHY}'s public library and nothing else. A new key takes 100 searches an hour for the whole site; more is asked for at {GIPHY}.", '@MENCH'); } };
};
/* What the picker asks with, for a member signed in on the site: { ok, key, rating }. uses: the connection each site uses; pms: Connectors */
module.exports.pickerOf = ({ uses, pms }) => async site => {
  const via = await uses.of('GIPHY', site.id).catch(() => null), key = via && via.conn ? await pms.clientFor(via.conn.id).then(c => c.key(), () => '') : '';
  return key ? { ok: true, key, rating: RATING } : { ok: false, error: Sx('SayNoGIPHYConnectionServesThisSiteYetAnAdminist44a9', "No {GIPHY} {connection} serves this {site} yet. {An administrator} makes one in {Connectors}") };
};
module.exports.RATING = RATING;
