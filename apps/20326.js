// App 20326 on mench.com: Stripe (@Stripe), as it was named on 15 December 2026. Until then this file was stripe.js.
// Stripe, the first payment app Connectors speaks to (apps/3900164.js; Shervin, 11 December 2026, 7:02 pm: "The Stripe
// integration would be required to get Genie Billing going"). Like apps/5700030.js, this file knows how to ask one service and
// nothing about the ledger: the key is handed in, and apps/3900164.js keeps it as a private value on the connection.
//
//   What it is     the payment account a business charges its own customers through. Genie Billing (apps/5733853.js)
//                  uses the account TalkToGenie connects: each company Genie works for is a customer of it, its cards
//                  are kept at Stripe, and its monthly invoice is charged to them
//   What is read   onto the ledger: the account itself (its name, country, currency and whether it can take charges),
//                  as Guesty's account is. Customers, cards and payments stay at Stripe and are asked for when wanted
//   A card         is never seen here. It is entered on Stripe's own page (Checkout, in setup mode): Stripe keeps it and
//                  hands back an id. What this file reads of a card is its brand, its last four digits and when it runs
//                  out, which is what a list of cards shows
//   A charge       is made only by apps/5733853.js, for an invoice, once a person or the switch an administrator set
//                  asks for it, and only once: each is sent with a key Stripe remembers (Idempotency-Key), so a charge
//                  sent twice is taken once
//   The key        a secret key or a restricted key made in the Stripe Dashboard, sent with every request. There is no
//                  token to ask for and none to keep: `keyed` tells apps/3900164.js to read the kept key each time
//
// Read from Stripe's own description of its API (docs.stripe.com/api), December 2026:
//   every request  Authorization: Bearer <key>; a body is form-encoded (a[b]=c, a[]=c). An error answers
//                  { error: { type, code, decline_code, message, payment_intent } }
//   GET  /v1/account                                   { id, email, country, default_currency, charges_enabled, business_profile: { name }, settings: { dashboard: { display_name } } }
//   POST /v1/customers                                 { id }
//   GET  /v1/customers/{id}                            { id, invoice_settings: { default_payment_method }, deleted }
//   POST /v1/customers/{id}                            invoice_settings[default_payment_method]
//   GET  /v1/customers/{id}/payment_methods?type=card  { data: [{ id, card: { brand, last4, exp_month, exp_year } }] }
//   POST /v1/payment_methods/{id}/detach
//   POST /v1/checkout/sessions                         mode=setup, customer, payment_method_types[]=card, success_url, cancel_url → { id, url }
//   GET  /v1/checkout/sessions/{id}?expand[]=setup_intent  { status, customer, setup_intent: { status, payment_method } }
//   POST /v1/payment_intents                           amount, currency, customer, payment_method, off_session, confirm → { id, status }
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const crypto = require('crypto');
const { PmsError } = require('./43017');

const BASE = 'https://api.stripe.com';
const N = Number;
const waitAtMost = ms => typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;
const text = v => typeof v === 'string' ? v.trim().slice(0, 300) : '';
// a form body, as Stripe reads one: nested objects as a[b], lists as a[]
function form(obj, pre = '', out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj || {})) {
    if (v === undefined || v === null) continue;
    const key = pre ? pre + '[' + k + ']' : k;
    if (Array.isArray(v)) v.forEach(x => out.append(key + '[]', String(x)));
    else if (typeof v === 'object') form(v, key, out);
    else out.append(key, String(v));
  }
  return out;
}
// a card as a list shows it: never its number
const card = pm => pm && pm.id && pm.card ? { id: String(pm.id), brand: text(pm.card.brand), last4: text(pm.card.last4).slice(-4), month: N(pm.card.exp_month) || 0, year: N(pm.card.exp_year) || 0 } : null;

module.exports = ({ fetch: ask = globalThis.fetch, base = BASE, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now } = {}) => {
  base = String(base || BASE).replace(/\/+$/, '');
  const asks = [{ key: 'apiKey', born: 'PMSAPIKey', secret: true }];
  const looksRight = c => /^(sk|rk)_(live|test)_[A-Za-z0-9]{16,250}$/.test(String(c.apiKey || '').trim()) ? '' : Sx('SayThatDoesNotLookLikeAStripeSecretKeyItStartsW8mbc', "That does not look like a Stripe secret key: it starts with sk_live_, sk_test_, rk_live_ or rk_test_");
  const issue = async c => ({ token: String(c.apiKey).trim(), until: now() + 3650 * 86400000 });
  const saidBy = body => { let b = null; try { b = JSON.parse(body); } catch (e) { return {}; } const e = b && b.error && typeof b.error === 'object' ? b.error : {}; return { message: text(e.message), code: text(e.code), decline: text(e.decline_code), type: text(e.type), intent: e.payment_intent && typeof e.payment_intent === 'object' ? { id: text(e.payment_intent.id), status: text(e.payment_intent.status) } : null }; };

  // A way to ask one account. `token` is its key.
  function open({ token }) {
    const key = String(token || ''), lane = { made: 0, limited: 0 };
    async function call(method, path, body, idem) {
      for (let attempt = 1; ; attempt++) {
        let res, got = '';
        try { lane.made++; res = await ask(base + path, { method, headers: { authorization: 'Bearer ' + key, accept: 'application/json', ...(body ? { 'content-type': 'application/x-www-form-urlencoded' } : {}), ...(idem ? { 'idempotency-key': idem } : {}) }, body: body ? form(body).toString() : undefined, signal: waitAtMost(60000) }); got = await res.text(); }
        catch (e) { res = null; }
        // a change that got no answer is sent again only with its own key, which Stripe takes once
        if (!res) { if ((method !== 'GET' && !idem) || attempt >= 3) throw new PmsError(Sx('SayStripeDidNotAnswer', "Stripe did not answer"), { kind: 'network', path }); await sleep(800 * attempt); continue; }
        if (res.status >= 200 && res.status < 300) { try { return JSON.parse(got || '{}'); } catch (e) { throw new PmsError(Sx('SayStripeAnsweredWithSomethingThatIsNotJSON1ryl', "Stripe answered with something that is not JSON"), { kind: 'error', path }); } }
        if (res.status === 429 && attempt < 4) { lane.limited++; await sleep(1500 * attempt); continue; }
        if (res.status >= 500 && (method === 'GET' || idem) && attempt < 3) { await sleep(900 * attempt); continue; }
        const said = saidBy(got);
        if (res.status === 401) throw new PmsError(Sx('SayStripeDidNotAcceptThisKeyMakeANewOneInTheStr877z', "Stripe did not accept this key. Make a new one in the Stripe Dashboard, under Developers, API keys"), { kind: 'auth', path, status: 401 });
        if (res.status === 403) throw new PmsError(Sx('SayThisStripeKeyMayNotDoThatARestrictedKeyNeeds1xjm', "This Stripe key may not do that. A restricted key needs Customers, Checkout Sessions, Payment Intents and Payment Methods set to Write"), { kind: 'auth', path, status: 403 });
        const err = new PmsError(said.message ? Sx('SayStripeSaid7fto', "Stripe said: {}", said.message.split(key).join('…')) : Sx('SayStripeAnswered5ljk', "Stripe answered {}", res.status), { kind: res.status === 404 ? 'missing' : res.status === 402 ? 'card' : 'error', path, status: res.status });
        err.stripe = said;
        throw err;
      }
    }
    return {
      account: () => call('GET', '/v1/account'),
      newCustomer: ({ name, email, company }) => call('POST', '/v1/customers', { name: text(name) || undefined, email: text(email) || undefined, metadata: { mench_company: String(company || '') } }, 'cus-' + company),
      customer: id => call('GET', '/v1/customers/' + encodeURIComponent(id)),
      cards: async id => ((await call('GET', '/v1/customers/' + encodeURIComponent(id) + '/payment_methods?type=card&limit=50')).data || []).map(card).filter(Boolean),
      setDefault: (id, pm) => call('POST', '/v1/customers/' + encodeURIComponent(id), { invoice_settings: { default_payment_method: pm } }),
      detach: pm => call('POST', '/v1/payment_methods/' + encodeURIComponent(pm) + '/detach', {}),
      setup: ({ customer, back, away }) => call('POST', '/v1/checkout/sessions', { mode: 'setup', customer, payment_method_types: ['card'], success_url: back, cancel_url: away }),
      setupDone: id => call('GET', '/v1/checkout/sessions/' + encodeURIComponent(id) + '?expand[]=setup_intent'),
      // one charge, off the session, of a card kept at Stripe. `once`: the key Stripe takes it once by
      charge: ({ amount, currency, customer, pm, description, invoice, once }) => call('POST', '/v1/payment_intents', { amount, currency: String(currency).toLowerCase(), customer, payment_method: pm, off_session: 'true', confirm: 'true', description, metadata: { mench_invoice: String(invoice || '') } }, once),
      mode: /^(sk|rk)_test_/.test(key) ? 'test' : 'live',      // what the key is: test keys move no money
      spent: () => ({ requests: lane.made, limited: lane.limited }), ring: crypto.createHash('sha256').update('stripe:' + key).digest('hex').slice(0, 32) };
  }

  // Which account the key opens, and what it is called
  async function account(client) {
    const a = await client.account();
    if (!a || !a.id) throw new PmsError(Sx('SayStripeDidNotSayWhichAccountThisKeyOpens', "Stripe did not say which account this key opens"), { kind: 'error' });
    const name = text(a.settings && a.settings.dashboard && a.settings.dashboard.display_name) || text(a.business_profile && a.business_profile.name) || String(a.id);
    return { id: String(a.id), name, email: text(a.email), raw: { id: String(a.id), name, email: text(a.email), currency: text(a.default_currency).toUpperCase(), country: text(a.country), charges: a.charges_enabled === true } };
  }
  const accountOf = a => ({ id: a.id || 'account', fields: { AccountName: a.name, AccountEmail: a.email || undefined, AccountCurrency: a.currency || undefined, AccountCountry: a.country || undefined } });
  // the one kind an account is read for: itself
  const kinds = [{ born: 'PMSAccount', read: async (c, ctx) => ({ total: 1, exact: true, sample: [ctx.account.raw] }), pull: async function* (c, ctx) { yield [ctx.account.raw]; }, shape: accountOf }];
  return { born: 'Stripe', who: 'Stripe', asks, looksRight, issue, keyed: true, open, account, kinds, pace: { PMSAccount: 1440 } };      /* its account read once a day */
};
module.exports.form = form;
module.exports.card = card;
