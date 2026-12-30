// App 20326 on mench.com: Stripe (@Stripe).
// Stripe, the first payment app Connectors speaks to (apps/3900164.js). Like apps/5700030.js, this file knows how to ask one
// service and nothing about Mench: the key is handed in, and apps/3900164.js keeps it as a private value on the connection.
//
//   What it is     the payment account a business charges its own customers through. Genie Billing (apps/5733853.js)
//                  uses the account TalkToGenie connects: each company Genie works for is a customer of it, its cards
//                  are kept at Stripe, and its monthly invoice is charged to them
//   What is read   onto Mench: the account itself (its name, country, currency and whether it can take charges),
//                  as Guesty's account is; and, where its member lets it read them, the payments guests made through it,
//                  for Reconciliation (apps/7930782.js): each charge that was taken, less what was given back, of the last
//                  @DaysOfPaymentsRead days. Of who paid it keeps nothing but what tells one payer from another. Customers
//                  and cards stay at Stripe and are asked for when wanted
//   A card         is never seen here. It is entered on Stripe's own page (Checkout, in setup mode): Stripe keeps it and
//                  hands back an id. What this file reads of a card is its brand, its last four digits and when it runs
//                  out, which is what a list of cards shows
//   A hold         is made by apps/7970737.js, for what a guest adds to their stay: on Stripe's page too, and taken only when a person says yes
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
//   GET  /v1/charges?limit=100&created[gte]&starting_after   { data: [{ id, created, status, captured, amount_captured, amount_refunded, currency, description, metadata, customer, billing_details: { email } }], has_more }, the newest first
//   GET  /v1/charges/{id}
//   GET  /v1/payment_intents?customer=&created[gte]&limit=100   { data: [{ id, status, payment_method, metadata }] }, the newest first
//   POST /v1/payment_intents                           amount, currency, customer, payment_method, off_session, confirm → { id, status }
//   POST /v1/checkout/sessions                         mode=payment, line_items[0][price_data], payment_intent_data[capture_method]=manual, expires_at (30 minutes to 24 hours ahead) → { id, url }: the card is held and nothing is taken
//   GET  /v1/checkout/sessions/{id}?expand[]=payment_intent.latest_charge  { status: open, complete or expired, payment_intent: { id, status: requires_capture, succeeded or canceled, amount, latest_charge: { payment_method_details: { card: { brand, last4, capture_before } } } } }
//   POST /v1/payment_intents/{id}/capture              takes what is held; /cancel lets it go. Stripe lets a hold go by itself when capture_before is past, 7 days on for most cards
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const crypto = require('crypto');
const { PmsError } = require('./43017'), bank = require('./7930782.words');
const LOOKS = require('../numbers')({ back: 'DaysOfPaymentsRead' });

const BASE = 'https://api.stripe.com', VERSION = '2022-11-15';      // VERSION: of the API, the one what is asked and read here is written for. An account goes by the version of the day it was opened, and since 2026-09-30 that one refuses payment_method_types
const N = Number;
const waitAtMost = ms => typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;
const text = v => typeof v === 'string' ? v.trim().slice(0, 300) : '';
const fieldsOf = require('./3900164.theirfields'), F = fieldsOf(fieldsOf.REST, { account: 'a Stripe account has' });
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

// an amount in hundredths as Stripe counts it, and back
const unitsOf = (cents, cur) => (WHOLE.has(String(cur).toUpperCase()) ? Math.round(cents / 100) : cents), centsOf = (units, cur) => (WHOLE.has(String(cur).toUpperCase()) ? units * 100 : units);
// a payment as a transaction (apps/7930782.words.js): the charge, less what was given back; null where nothing of it is left, or it was never taken
const WHOLE = new Set('BIF CLP DJF GNF JPY KMF KRW MGA PYG RWF UGX VND VUV XAF XOF XPF'.split(' '));      // the currencies Stripe counts without cents
const paid = (c, account) => {
  const cur = text(c && c.currency).toUpperCase(), units = c && c.status === 'succeeded' && c.captured ? N(c.amount_captured ?? c.amount) - N(c.amount_refunded || 0) : 0; if (!(units > 0)) return null;
  const said = Object.entries(c.metadata || {}).filter(([, v]) => typeof v === 'string' && v && !/@|^\+?[\d\s().-]{9,}$/.test(v)).map(([k, v]) => k + ': ' + v).join(' · ').slice(0, 500), email = text(c.billing_details && c.billing_details.email).toLowerCase();
  return { id: String(c.id), tid: String(c.id), day: new Date(N(c.created) * 1000).toISOString().slice(0, 10), cents: centsOf(units, cur), cur, text: text(c.description) || text(c.calculated_statement_descriptor), details: said, acct: account, by: typeof c.customer === 'string' && c.customer ? c.customer : email ? crypto.createHash('sha256').update(email).digest('hex').slice(0, 20) : '' };
};

// a page of Checkout whose card is only held, as the code reads it
const held = r => {
  const pi = r && r.payment_intent && typeof r.payment_intent === 'object' ? r.payment_intent : null, ch = pi && pi.latest_charge && typeof pi.latest_charge === 'object' ? pi.latest_charge : null, c = ch && ch.payment_method_details && ch.payment_method_details.card, cur = text((r && r.currency) || (pi && pi.currency)).toUpperCase(), units = N((pi && pi.amount) || (r && r.amount_total)) || 0;
  return { pi: pi ? String(pi.id) : '', state: r && r.status === 'open' ? 'open' : !pi ? 'gone' : pi.status === 'requires_capture' ? 'held' : pi.status === 'succeeded' ? 'taken' : 'gone', cents: centsOf(units, cur), cur, until: c && N(c.capture_before) ? new Date(N(c.capture_before) * 1000).toISOString() : '', card: c ? { brand: text(c.brand), last4: text(c.last4).slice(-4) } : null, meta: (r && r.metadata) || {} };
};

module.exports = ({ fetch: ask = globalThis.fetch, base = BASE, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now } = {}) => {
  base = String(base || BASE).replace(/\/+$/, '');
  const asks = [{ key: 'apiKey', born: 'PMSAPIKey', secret: true }];
  const looksRight = c => /^(sk|rk)_(live|test)_[A-Za-z0-9]{16,250}$/.test(String(c.apiKey || '').trim()) ? '' : Sx('SayThatDoesNotLookLikeAStripeSecretKeyItStartsW8mbc', "That does not look like {a Stripe} secret key: it starts with sk_live_, sk_test_, rk_live_ or rk_test_");
  const issue = async c => ({ token: String(c.apiKey).trim(), until: now() + 3650 * 86400000 });
  const saidBy = body => { let b = null; try { b = JSON.parse(body); } catch (e) { return {}; } const e = b && b.error && typeof b.error === 'object' ? b.error : {}; return { message: text(e.message), code: text(e.code), decline: text(e.decline_code), type: text(e.type), intent: e.payment_intent && typeof e.payment_intent === 'object' ? { id: text(e.payment_intent.id), status: text(e.payment_intent.status) } : null }; };

  // A way to ask one account. `token` is its key.
  function open({ token }) {
    const key = String(token || ''), lane = { made: 0, limited: 0 };
    async function call(method, path, body, idem) {
      for (let attempt = 1; ; attempt++) {
        let res, got = '';
        try { lane.made++; res = await ask(base + path, { method, headers: { authorization: 'Bearer ' + key, accept: 'application/json', 'stripe-version': VERSION, ...(body ? { 'content-type': 'application/x-www-form-urlencoded' } : {}), ...(idem ? { 'idempotency-key': idem } : {}) }, body: body ? form(body).toString() : undefined, signal: waitAtMost(60000) }); got = await res.text(); }
        catch (e) { res = null; }
        // a change that got no answer is sent again only with its own key, which Stripe takes once
        if (!res) { if ((method !== 'GET' && !idem) || attempt >= 3) throw new PmsError(Sx('SayStripeDidNotAnswer', "{Stripe} did not answer"), { kind: 'network', path }); await sleep(800 * attempt); continue; }
        if (res.status >= 200 && res.status < 300) { try { return JSON.parse(got || '{}'); } catch (e) { throw new PmsError(Sx('SayStripeAnsweredWithSomethingThatIsNotJSON1ryl', "{Stripe} answered with something that is not JSON"), { kind: 'error', path }); } }
        if (res.status === 429 && attempt < 4) { lane.limited++; await sleep(1500 * attempt); continue; }
        if (res.status >= 500 && (method === 'GET' || idem) && attempt < 3) { await sleep(900 * attempt); continue; }
        const said = saidBy(got);
        if (res.status === 401) throw new PmsError(Sx('SayStripeDidNotAcceptThisKeyMakeANewOneInTheStr877z', "{Stripe} did not accept this key. Make a new one in the {Stripe} Dashboard, under Developers, API keys"), { kind: 'auth', path, status: 401 });
        if (res.status === 403 && path.startsWith('/v1/charges')) throw new PmsError(Sx('SayThisStripeKeyMayNotReadPaymentsARestrictedKe8ou3', "This {Stripe} key may not read payments. A restricted key needs Charges and Refunds set to Read"), { kind: 'refused', path, status: 403 });
        if (res.status === 403) throw new PmsError(Sx('SayThisStripeKeyMayNotDoThatARestrictedKeyNeeds1xjm', "This {Stripe} key may not do that. A restricted key needs Customers, Checkout Sessions, Payment Intents and Payment Methods set to Write"), { kind: 'auth', path, status: 403 });
        const err = new PmsError(said.message ? Sx('SayStripeSaid7fto', "{Stripe} said: {}", said.message.split(key).join('…')) : Sx('SayStripeAnswered5ljk', "{Stripe} answered {}", res.status), { kind: res.status === 404 ? 'missing' : res.status === 402 ? 'card' : 'error', path, status: res.status });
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
      setup: ({ customer, back, away, says = '' }) => call('POST', '/v1/checkout/sessions', { mode: 'setup', customer, payment_method_types: ['card'], success_url: back, cancel_url: away, custom_text: says ? { submit: { message: says } } : undefined }),      // (`says`: what stands beside the button there)
      setupDone: id => call('GET', '/v1/checkout/sessions/' + encodeURIComponent(id) + '?expand[]=setup_intent'),
      // one charge, off the session, of a card kept at Stripe. `once`: the key Stripe takes it once by
      charge: ({ amount, currency, customer, pm, description, invoice, once }) => call('POST', '/v1/payment_intents', { amount, currency: String(currency).toLowerCase(), customer, payment_method: pm, off_session: 'true', confirm: 'true', description, metadata: { mench_invoice: String(invoice || '') } }, once),
      // the payment a customer made for one invoice, where one was taken: asked before it is charged, since the answer to an earlier try may have been lost on its way
      paymentOf: async (customer, invoice, from) => ((await call('GET', '/v1/payment_intents?limit=100&customer=' + encodeURIComponent(customer) + '&created%5Bgte%5D=' + from)).data || []).find(p => p && p.status === 'succeeded' && p.metadata && p.metadata.mench_invoice === invoice) || null,
      /* what somebody pays for on Stripe's own page, with their card only held there: nothing is taken before `take`. `cents`: in hundredths; `what`: what it is, for them and for the statement; `minutes`: how long that page stands; `meta`: kept with it. { id, url } */
      hold: ({ cents, currency, what, minutes, back, away, meta }) => { const name = text(what); return call('POST', '/v1/checkout/sessions', { mode: 'payment', payment_method_types: ['card'], submit_type: 'book', line_items: { 0: { quantity: 1, price_data: { currency: String(currency).toLowerCase(), unit_amount: unitsOf(cents, currency), product_data: { name } } } },
        payment_intent_data: { capture_method: 'manual', description: name, metadata: meta }, metadata: meta, expires_at: Math.floor(now() / 1000) + Math.max(30, Math.min(1439, N(minutes) || 30)) * 60, success_url: back, cancel_url: away }); },
      // how that page stands: { pi: the payment, state: 'open', 'held', 'taken' or 'gone', cents, cur, until: the moment the hold ends, card: { brand, last4 }, meta }
      held: async id => held(await call('GET', '/v1/checkout/sessions/' + encodeURIComponent(id) + '?expand[]=payment_intent.latest_charge')),
      take: (pi, once) => call('POST', '/v1/payment_intents/' + encodeURIComponent(pi) + '/capture', {}, once),
      letGo: (pi, once) => call('POST', '/v1/payment_intents/' + encodeURIComponent(pi) + '/cancel', {}, once),
      charges: async function* (from) { for (let after = '', more = true; more;) { const r = await call('GET', '/v1/charges?limit=100&created%5Bgte%5D=' + from + (after ? '&starting_after=' + encodeURIComponent(after) : '')), list = (r && r.data) || []; yield list; after = list.length ? String(list[list.length - 1].id) : ''; more = !!(r && r.has_more && after); } },
      chargeOf: id => call('GET', '/v1/charges/' + encodeURIComponent(id)),
      mode: /^(sk|rk)_test_/.test(key) ? 'test' : 'live',      // what the key is: test keys move no money
      spent: () => ({ requests: lane.made, limited: lane.limited }), ring: crypto.createHash('sha256').update('stripe:' + key).digest('hex').slice(0, 32) };
  }

  // Which account the key opens, and what it is called. Which name of Stripe's fills which field: the skill #KnowWhichFieldOfAServiceIsWhich (apps/3900164.theirfields.js)
  async function account(client) {
    const a = await client.account();
    if (!a || !a.id) throw new PmsError(Sx('SayStripeDidNotSayWhichAccountThisKeyOpens', "{Stripe} did not say which account this key opens"), { kind: 'error' });
    const said = F.read('account', a, { any: text, AccountCurrency: v => text(v).toUpperCase() }), id = String(a.id), name = said.AccountName || id;
    return { id, name, email: said.AccountEmail || '', raw: { id, fields: { ...said, AccountName: name }, charges: a.charges_enabled === true } };
  }
  const accountOf = a => ({ id: a.id || 'account', fields: a.fields });
  // what an account is read for: itself, and the payments made through it
  const since = () => Math.floor(now() / 1000) - LOOKS.back * 86400, took = async function* (c, ctx) { for await (const list of c.charges(since())) yield list.map(x => paid(x, ctx.account.name)).filter(Boolean); };
  const kinds = [{ born: 'PMSTransactions', read: async (c, ctx) => { let total = 0, sample = []; for await (const rows of took(c, ctx)) { total += rows.length; if (!sample.length) sample = rows.slice(0, 5); if (total >= 1000) return { total, exact: false, sample }; } return { total, exact: true, sample }; }, pull: took, shape: bank.shape }, { born: 'PMSAccount', read: async (c, ctx) => ({ total: 1, exact: true, sample: [ctx.account.raw] }), pull: async function* (c, ctx) { yield [ctx.account.raw]; }, shape: accountOf }];
  return { born: 'Stripe', get who() { return Sx('SayStripe', "{Stripe}"); }, get steps() { return [Sx('SayStayInLiveModeUnderAPIKeys8g0i', "Stay in live mode, under API keys"), Sx('SayPressCreateRestrictedKeyWithWriteOnCustomers11od', "Press Create restricted key, with write on Customers, Checkout Sessions, Payment Intents and Payment Methods, and copy it: it is shown once. The secret key works too, and opens everything.")]; }, asks, looksRight, issue, keyed: true, open, account, kinds, there: { PMSTransactions: async (c, id) => { try { return !!paid(await c.chargeOf(id), ''); } catch (e) { if (e instanceof PmsError && e.kind === 'missing') return false; throw e; } } }, pace: { PMSAccount: 1440, PMSTransactions: 240 } };      /* its account read once a day, and its payments every four hours */
};
module.exports.form = form;
module.exports.card = card;
module.exports.paid = paid;
module.exports.held = held;
module.exports.unitsOf = unitsOf;
module.exports.centsOf = centsOf;
