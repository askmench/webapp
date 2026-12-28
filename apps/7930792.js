// App 7930792 on mench.com: Plaid (@Plaid), a connector of Connectors.
// A member's own bank accounts, through the service most banks of North America sign in with, read for Reconciliation (apps/7930782.js). What Mench is: https://mench.com/about
//
//   how it connects   with a client ID and a secret of the member's own Plaid account, then Plaid's own page (Hosted Link), where they choose their bank and sign in to it. Mench never sees that page's
//                     answers: it asks Plaid what came of it by the token it made the page with (link/token/get), and gets a token to read with that does not run out
//   what is read      what came into the accounts they chose, once it is posted, from as far back as they said and the bank gives (two years at the most). Never a balance, never a full account number
//   in step           Plaid asks a bank for news a few times a day, so everything is read again every six hours, from the first transaction on: a page for 500. One Plaid holds no more is marked as deleted
//   signed in again   where the bank asks for it, on the same page and for the same accounts (update mode), so what was matched stays matched
//
// Read from Plaid's reference (plaid.com/docs, 27 December 2026). Every request is a POST with { client_id, secret, ... }; an error answers { error_type, error_code, error_message }:
//   /link/token/create           { client_name, language, country_codes, user: { client_user_id }, products, transactions: { days_requested }, hosted_link: { completion_redirect_uri } } → { link_token, hosted_link_url }
//   /link/token/get              { link_token } → { link_sessions: [{ results: { item_add_results: [{ public_token }] } }] }
//   /item/public_token/exchange  { public_token } → { access_token, item_id }
//   /accounts/get                { access_token } → { accounts: [{ account_id, name, official_name, mask, balances: { iso_currency_code } }], item: { item_id, institution_name } }
//   /transactions/sync           { access_token, cursor, count, options: { include_original_description } } → { added, modified, removed, next_cursor, has_more, accounts }: an amount below zero is money that came in
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger
const { PmsError } = require('./43017'), bank = require('./7930782.words');
const HOSTS = { production: 'https://production.plaid.com', sandbox: 'https://sandbox.plaid.com' }, COUNTRIES = [['US', 'CA'], ['CA'], ['US']], FOREVER = 3650 * 86400000;
const N = Number, line = s => String(s ?? '').replace(/\s+/g, ' ').trim(), waitAtMost = ms => typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;
const envOf = token => (/^(?:access|link|public)-([a-z]+)-/.exec(String(token || '')) || [])[1] || 'production';      // which of Plaid's two worlds a token is of: a sandbox one opens banks that do not exist

module.exports = ({ fetch: ask = globalThis.fetch, base = '', now = Date.now, sleep = ms => new Promise(r => setTimeout(r, ms)) } = {}) => {
  const who = Sx('SayPlaid', "{Plaid}"), asks = [{ key: 'clientId', born: 'ClientID' }, { key: 'secret', born: 'ClientSecret', secret: true }];
  const looksRight = c => /^[0-9a-f]{20,32}$/i.test(String(c.clientId || '').trim()) && /^[0-9a-f]{24,64}$/i.test(String(c.secret || '').trim()) ? '' : Sx('SayThatDoesNotLookLikeTheClientIDAndTheSecretOf1992', "That does not look like the client ID and the secret of {a Plaid} account: both are letters from a to f and digits");
  const says = { INVALID_API_KEYS: () => Sx('SayPlaidDidNotAcceptThisClientIDAndSecret4yq4', "{Plaid} did not accept this client ID and secret"), ITEM_LOGIN_REQUIRED: () => Sx('SayYourBankAsksYouToSignInAgainPressSignInAtPla0fl8', "Your bank asks you to sign in again. Press Sign in at {Plaid} on the {connection}"), INVALID_ACCESS_TOKEN: () => Sx('SayPlaidNoLongerTakesThisSignInSignInAtPlaidAga9ozc', "{Plaid} no longer takes this sign-in. Sign in at {Plaid} again"), ITEM_NOT_FOUND: () => Sx('SayPlaidNoLongerTakesThisSignInSignInAtPlaidAga9ozc', "{Plaid} no longer takes this sign-in. Sign in at {Plaid} again") };
  async function call(creds, path, body, env, lane = { made: 0, limited: 0 }) {
    for (let attempt = 1; ; attempt++) {
      let res, got = null; try { lane.made++; res = await ask((base || HOSTS[env] || HOSTS.production) + path, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ client_id: String(creds.clientId).trim(), secret: String(creds.secret).trim(), ...body }), signal: waitAtMost(60000) }); got = await res.json().catch(() => null); } catch (e) { res = null; }
      if (res && res.ok && got) return got; if ((!res || res.status >= 500) && attempt < 3) { await sleep(900 * attempt); continue; }
      if (!res) throw new PmsError(Sx('SayPlaidDidNotAnswer', "{Plaid} did not answer"), { kind: 'network', path });
      if (res.status === 429 && attempt < 6) { lane.limited++; await sleep(Math.min(60000, 4000 * 2 ** attempt)); continue; }
      const code = String((got && got.error_code) || ''), own = says[code]; throw Object.assign(new PmsError(own ? own() : Sx('SayPlaidAnswered8hiu', "{Plaid} answered {}", code.replace(/[^A-Z_0-9]/g, '').slice(0, 60) || res.status), { kind: own ? 'pair' : res.status === 429 ? 'busy' : 'error', path, status: res.status }), { code });
    }
  }
  /* A sign-in begun: Plaid makes a page for each, which sends the member back with `state`, so it is made once that is known (`url`); what is asked before says whether Plaid takes the pair. `waits`: the token
     that says what came of the page, and the one of a sign-in made before (`had`), which is renewed on the page and keeps its accounts */
  async function begin(creds, { days = 730, member = '', had = null, redirect } = {}) {
    const old = String((had && had.t) || ''), page = async state => {
      let last = null;
      for (const env of old ? [envOf(old)] : Object.keys(HOSTS)) for (const country_codes of COUNTRIES) {
        try { const got = await call(creds, '/link/token/create', { client_name: 'Mench', language: 'en', country_codes, user: { client_user_id: String(member || 'member') }, ...(old ? { access_token: old } : { products: ['transactions'], transactions: { days_requested: Math.min(730, Math.max(1, days)) } }), hosted_link: { completion_redirect_uri: redirect + '?' + new URLSearchParams({ code: 'plaid', state }) } }, env); if (got.hosted_link_url) return { url: got.hosted_link_url, waits: { link: got.link_token, had: old } }; }
        catch (e) { if (!(e instanceof PmsError) || !e.code) throw e; last = e; if (e.code === 'INVALID_API_KEYS') break; }      // (a pair of the other world, or an account that may not open banks of one of the two countries)
      }
      throw last || new PmsError(Sx('SayPlaidDidNotOpenItsPage', "{Plaid} did not open its page"), { kind: 'error' });
    };
    await page('asked'); return { url: page };
  }
  async function exchange(creds, code, back, { waits } = {}) {
    const { link = '', had = '' } = waits || {}, got = await call(creds, '/link/token/get', { link_token: link }, envOf(link)), sessions = (got && got.link_sessions) || [], made = sessions.flatMap(s => ((s.results || {}).item_add_results) || []).pop(); if (!made && had && sessions.some(s => s.finished_at)) return { token: had, until: now() + FOREVER, refresh: '' };
    if (!made || !made.public_token) throw new PmsError(Sx('SayNoBankWasConnectedOnThePageOfPlaidStartTheSi0rl4', "No bank was connected on the page of {Plaid}. Start the sign-in again"), { kind: 'pair' });
    const x = await call(creds, '/item/public_token/exchange', { public_token: made.public_token }, envOf(link)); return { token: x.access_token, until: now() + FOREVER, refresh: '' };
  }
  const issue = async () => { throw new PmsError(Sx('SayPlaidNoLongerTakesThisSignInSignInAtPlaidAga9ozc', "{Plaid} no longer takes this sign-in. Sign in at {Plaid} again"), { kind: 'pair' }); };
  function open({ token, creds }) {
    const lane = { made: 0, limited: 0 }, env = envOf(token), get = (path, body = {}) => call(creds, path, { access_token: String(token), ...body }, env, lane), called = a => line((a.name || a.official_name || '') + (a.mask ? ' ' + a.mask : ''));
    async function came(since) {
      const from = since ? new Date(since).toISOString().slice(0, 10) : '', accts = new Map(), all = new Map(); let waited = 0;
      for (let cursor = '', more = true, n = 0; more && n < 200; n++) {
        const r = await get('/transactions/sync', { cursor, count: 500, options: { include_original_description: true } });
        if (!cursor && /^(NOT_READY|INITIAL_UPDATE_COMPLETE)$/.test(r.transactions_update_status || '') && waited < 24) { waited++; await sleep(10000); continue; }      // (just connected: Plaid is still asking the bank for the older ones, which takes some minutes)
        for (const a of r.accounts || []) accts.set(a.account_id, called(a));
        for (const t of [...(r.added || []), ...(r.modified || [])]) all.set(t.transaction_id, t); for (const t of r.removed || []) all.delete(t.transaction_id); cursor = r.next_cursor; more = !!r.has_more;
      }
      return bank.ofTheHomes([...all.values()].filter(t => !t.pending && N(t.amount) < 0 && (!from || t.date >= from)).map(t => ({ id: t.transaction_id, tid: t.transaction_id, day: t.date, cents: Math.round(-N(t.amount) * 100), cur: String(t.iso_currency_code || ''), text: line(t.merchant_name || t.name).slice(0, 500), details: line(t.original_description || t.name).slice(0, 500), acct: accts.get(t.account_id) || '' })));
    }
    return { get, came, called, spent: () => ({ requests: lane.made, limited: lane.limited }) };
  }
  async function account(client) { const r = await client.get('/accounts/get'), item = r.item || {}; return { id: String(item.item_id || ''), name: line([item.institution_name || Sx('SayBank', "Bank"), (r.accounts || []).map(client.called).filter(Boolean).join(', ')].filter(Boolean).join(': ')).slice(0, 120), raw: { accounts: (r.accounts || []).length } }; }
  const kinds = [{ born: 'PMSTransactions', read: async (c, ctx) => { const all = await c.came(N(ctx && ctx.since) || 0); return { total: all.length, exact: true, sample: all.slice(-5) }; }, pull: async function* (c, ctx) { const all = await c.came(N(ctx && ctx.since) || 0); for (let i = 0; i < all.length; i += 200) yield all.slice(i, i + 200); }, shape: bank.shape }];
  return { born: 'Plaid', who, asks, looksRight, issue, signin: { begin, exchange, lasts: true }, creds: true, back: [90, 365, 730], open, account, kinds, there: { PMSTransactions: async () => false }, pace: { PMSTransactions: 360 },
    get steps() { return [Sx('SayAskForAccessToProductionWithTheProductTransa4bkp', "Ask for access to Production, with the product Transactions"), Sx('SayUnderDevelopersKeysCopyTheClientIDAndTheProd8s6r', "Under Developers, Keys, copy the client ID and the Production secret. You then choose your bank, and sign in to it on {Plaid}'s own page.")]; },
    get where() { return Sx('SayInThePlaidDashboardAskForAccessToProductionW6xln', "In the {Plaid} Dashboard: ask for access to Production with the product Transactions, then copy the client ID and the Production secret under Developers, Keys. You then choose your bank and sign in to it on {Plaid}'s own page. {Mench} reads what came into the accounts you choose, and nothing else."); } };
};
module.exports.envOf = envOf;
