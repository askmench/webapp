// App 20326 on mench.com: Stripe (@Stripe), the first payment app Connectors speaks to (apps/3900164.js). What Mench is, in full: https://mench.com/about
//
// How Stripe is asked is not here. An intent on Mench says it, #ReadThePaymentsOfStripe: its address, the version of its API, how a key is sent and what one begins with, what is read of the account, the
// list of the payments made through it and how far back it goes, which of Stripe's names fills which field, how often it is read, and where its key is made (apps/3900164.said.js). This file stands on what
// that makes (`on`) and asks through it. It holds what no list says:
//
//   What it is     the payment account a business charges its own customers through. Genie Billing (apps/5733853.js)
//                  uses the account TalkToGenie connects: each company Genie works for is a customer of it, its cards
//                  are kept at Stripe, and its monthly invoice is charged to them
//   A payment      is worked out: what was taken, less what was given back, for Payout Monitor (apps/7930782.js). Of who paid it, nothing is kept but what tells one payer from another. Customers and
//                  cards stay at Stripe and are asked for when wanted
//   A card         is never seen here. It is entered on Stripe's own page (Checkout, in setup mode): Stripe keeps it and
//                  hands back an id. What this file reads of a card is its brand, its last four digits and when it runs
//                  out, which is what a list of cards shows
//   A hold         is made by apps/7970737.js, for what a guest adds to their stay: on Stripe's page too, and taken only when a person says yes
//   By the month   is what an agent costs (apps/7694826.price.js): paid on Stripe's page too, into the account of whoever made it, and charged by Stripe itself each month until whoever pays stops it
//   A charge       is made only by apps/5733853.js, for an invoice, once a person or the switch an administrator set
//                  asks for it, and only once: each is sent with a key Stripe remembers (Idempotency-Key), so a charge
//                  sent twice is taken once
//
// Read from Stripe's own description of its API (docs.stripe.com/api), December 2026:
//   every request  a body is form-encoded (a[b]=c, a[]=c). An error answers
//                  { error: { type, code, decline_code, message, payment_intent } }
//   a payment      { id, created, status, captured, amount_captured, amount_refunded, currency, description, metadata, customer, billing_details: { email } }
//   POST /v1/customers                                 { id }
//   GET  /v1/customers/{id}                            { id, invoice_settings: { default_payment_method }, deleted }
//   POST /v1/customers/{id}                            invoice_settings[default_payment_method]
//   GET  /v1/customers/{id}/payment_methods?type=card  { data: [{ id, card: { brand, last4, exp_month, exp_year } }] }
//   POST /v1/payment_methods/{id}/detach
//   POST /v1/checkout/sessions                         mode=setup, customer, payment_method_types[]=card, success_url, cancel_url → { id, url }
//   GET  /v1/checkout/sessions/{id}?expand[]=setup_intent  { status, customer, setup_intent: { status, payment_method } }
//   GET  /v1/charges/{id}
//   GET  /v1/disputes?expand[]=data.charge&created[gte]=&limit=100   { data: [{ id, amount, currency, created, livemode, reason, status, evidence_details: { due_by }, charge: a payment }], has_more }; status: needs_response, under_review, won,
//                                                      lost or prevented, warning_… while the bank only inquires, appeal_… where it is fought on
//   GET  /v1/payment_intents?customer=&created[gte]&limit=100   { data: [{ id, status, payment_method, metadata }] }, the newest first
//   POST /v1/payment_intents                           amount, currency, customer, payment_method, off_session, confirm → { id, status }
//   POST /v1/checkout/sessions                         mode=payment, line_items[0][price_data], payment_intent_data[capture_method]=manual, expires_at (30 minutes to 24 hours ahead) → { id, url }: the card is held and nothing is taken
//   GET  /v1/checkout/sessions/{id}?expand[]=payment_intent.latest_charge  { status: open, complete or expired, payment_intent: { id, status: requires_capture, succeeded or canceled, amount, latest_charge: { payment_method_details: { card: { brand, last4, capture_before } } } } }
//   POST /v1/payment_intents/{id}/capture              takes what is held; /cancel lets it go. Stripe lets a hold go by itself when capture_before is past, 7 days on for most cards
//   POST /v1/prices                                    unit_amount, currency, recurring[interval]=month, product_data[name] → { id }
//   POST /v1/checkout/sessions                         mode=subscription, line_items[0][price], subscription_data[metadata] → { id, url };  POST /v1/checkout/sessions/{id}/expire closes one that is open
//   GET  /v1/checkout/sessions/{id}?expand[]=subscription  { status: open, complete or expired, url, subscription }
//   GET  /v1/subscriptions/{id}                        { id, status: active, trialing, past_due, incomplete, canceled, unpaid, …, cancel_at_period_end, ended_at, items: { data: [{ current_period_start, current_period_end }] } }, which before 2025-03-31 stood beside status
//   POST /v1/subscriptions/{id}                        cancel_at_period_end;  DELETE ends it at once
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const crypto = require('crypto');
const { PmsError } = require('./43017'), { means } = require('../theirwords');

const N = Number;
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

// an amount in hundredths as Stripe counts it, and back
const whole = cur => means('centless', cur, true);           // one it counts without cents: a line of #KnowWhatOtherServicesMean (theirwords.js)
const unitsOf = (cents, cur) => (whole(cur) ? Math.round(cents / 100) : cents), centsOf = (units, cur) => (whole(cur) ? units * 100 : units);
/** What a payment came to: { cents: what was taken, less what was given back, details: what stands beside it, by: what tells its payer from another }; null where nothing of it is left, or it was never taken */
const paid = c => {
  const units = c && c.status === 'succeeded' && c.captured ? N(c.amount_captured ?? c.amount) - N(c.amount_refunded || 0) : 0; if (!(units > 0)) return null;
  const said = Object.entries(c.metadata || {}).filter(([, v]) => typeof v === 'string' && v && !/@|^\+?[\d\s().-]{9,}$/.test(v)).map(([k, v]) => k + ': ' + v).join(' · ').slice(0, 500), email = text(c.billing_details && c.billing_details.email).toLowerCase();
  return { cents: centsOf(units, text(c.currency)), details: said, by: typeof c.customer === 'string' && c.customer ? c.customer : email ? crypto.createHash('sha256').update(email).digest('hex').slice(0, 20) : '' };
};

// a page of Checkout whose card is only held, as the code reads it
const held = r => {
  const pi = r && r.payment_intent && typeof r.payment_intent === 'object' ? r.payment_intent : null, ch = pi && pi.latest_charge && typeof pi.latest_charge === 'object' ? pi.latest_charge : null, c = ch && ch.payment_method_details && ch.payment_method_details.card, cur = text((r && r.currency) || (pi && pi.currency)).toUpperCase(), units = N((pi && pi.amount) || (r && r.amount_total)) || 0;
  return { pi: pi ? String(pi.id) : '', state: r && r.status === 'open' ? 'open' : !pi ? 'gone' : pi.status === 'requires_capture' ? 'held' : pi.status === 'succeeded' ? 'taken' : 'gone', cents: centsOf(units, cur), cur, until: c && N(c.capture_before) ? new Date(N(c.capture_before) * 1000).toISOString() : '', card: c ? { brand: text(c.brand), last4: text(c.last4).slice(-4) } : null, meta: (r && r.metadata) || {} };
};

/** A payment by the month, as Stripe tells of it: { id, state: 'paid', 'late' (the card was refused, and Stripe tries again), 'begun' (never paid yet) or 'over', from, until: the month it is in, ends: it ends with that month, over: when it did }. null where there is none. Pure
 *  @param {any} s */
const monthly = s => {
  if (!s || typeof s !== 'object' || !s.id) return null; const of = ((s.items && s.items.data) || [])[0] || {}, at = k => { const t = N(s[k] || of[k]); return t ? new Date(t * 1000).toISOString() : ''; };
  return { id: String(s.id), state: s.status === 'active' || s.status === 'trialing' ? 'paid' : s.status === 'past_due' ? 'late' : s.status === 'incomplete' ? 'begun' : 'over', from: at('current_period_start'), until: at('current_period_end'), ends: !!(s.cancel_at_period_end || s.cancel_at), over: at('ended_at') };
};

/** What Stripe's description makes, with what no description says @param {any} a the adapter it made (apps/3900164.said.js) @param {{ now?: () => number }} [more] */
function on(a, { now = Date.now } = {}) {
  // what Stripe said went wrong, for whoever charges a card: `stripe`, in its own words, and `card`, where it is the card that was refused
  const told = e => {
    const x = e.data && e.data.error && typeof e.data.error === 'object' ? e.data.error : {}, pi = x.payment_intent && typeof x.payment_intent === 'object' ? x.payment_intent : null;
    if (e.status === 403) return new PmsError(Sx('SayThisStripeKeyMayNotDoThatARestrictedKeyNeeds1xjm', "This {Stripe} key may not do that. A restricted key needs Customers, Checkout Sessions, Payment Intents and Payment Methods set to Write"), { kind: 'refused', path: e.path, status: 403 });
    if (e.said && ![0, 401, 404, 429].includes(N(e.status))) e.message = Sx('SayStripeSaid7fto', "{Stripe} said: {}", e.said);
    if (e.status === 402) e.kind = 'card';
    return Object.assign(e, { stripe: { message: e.said || '', code: text(x.code), decline: text(x.decline_code), type: text(x.type), intent: pi ? { id: text(pi.id), status: text(pi.status) } : null } });
  };

  // A way to ask one account
  function open(at) {
    const client = a.open(at), key = String((at.creds || {}).pmsapikey || '').trim();
    // a change that got no answer is sent again only with its own key (`once`), which Stripe takes once
    async function call(method, path, body, once) {
      try { return (await client.ask(method, client.root + path, {}, undefined, method === 'GET' || !!once, { ...(body ? { form: form(body) } : {}), ...(once ? { headers: { 'idempotency-key': once } } : {}) })).data; }
      catch (e) { throw e instanceof PmsError ? told(e) : e; }
    }
    // all of a list, a hundred at a time, until it ends or one of them is what is looked for
    const every = async (path, found = () => false) => { const out = []; for (let next = ''; ;) { const r = await call('GET', path + '&limit=100' + (next ? '&starting_after=' + encodeURIComponent(next) : '')), rows = (r && r.data) || []; out.push(...rows); if (!r || !r.has_more || !rows.length || rows.some(found) || out.length >= 2000) return out; next = rows[rows.length - 1].id; } };
    // ...and one about what is paid by the month, where a key that may not do that is told what it needs
    const byMonth = (...a) => call(...a).catch(e => { throw e instanceof PmsError && e.status === 403 ? new PmsError(Sx('SayThisStripeKeyMayNotTakePaymentsByTheMonthARe1f9k', "This {Stripe} key may not take payments by the month. A restricted key needs Prices, Products, Checkout Sessions and Subscriptions set to Write"), { kind: 'refused', path: e.path, status: 403 }) : e; });
    return { ...client,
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
      paymentOf: async (customer, invoice, from) => { const paid = p => !!p && p.status === 'succeeded' && !!p.metadata && p.metadata.mench_invoice === invoice; return (await every('/v1/payment_intents?customer=' + encodeURIComponent(customer) + '&created%5Bgte%5D=' + from, paid)).find(paid) || null; },
      /* what somebody pays for on Stripe's own page, with their card only held there: nothing is taken before `take`. `cents`: in hundredths; `what`: what it is, for them and for the statement; `minutes`: how long that page stands; `meta`: kept with it. { id, url } */
      hold: ({ cents, currency, what, minutes, back, away, meta }) => { const name = text(what); return call('POST', '/v1/checkout/sessions', { mode: 'payment', payment_method_types: ['card'], submit_type: 'book', line_items: { 0: { quantity: 1, price_data: { currency: String(currency).toLowerCase(), unit_amount: unitsOf(cents, currency), product_data: { name } } } },
        payment_intent_data: { capture_method: 'manual', description: name, metadata: meta }, metadata: meta, expires_at: Math.floor(now() / 1000) + Math.max(30, Math.min(1439, N(minutes) || 30)) * 60, success_url: back, cancel_url: away }); },
      // how that page stands: { pi: the payment, state: 'open', 'held', 'taken' or 'gone', cents, cur, until: the moment the hold ends, card: { brand, last4 }, meta }
      held: async id => held(await call('GET', '/v1/checkout/sessions/' + encodeURIComponent(id) + '?expand[]=payment_intent.latest_charge')),
      take: (pi, once) => call('POST', '/v1/payment_intents/' + encodeURIComponent(pi) + '/capture', {}, once),
      letGo: (pi, once) => call('POST', '/v1/payment_intents/' + encodeURIComponent(pi) + '/cancel', {}, once),
      /* what somebody pays for by the month. Its price is made once (`priced`: { id }). Whoever pays has a page of their own at Stripe (`monthlyPage`: { id, url }), which `monthlyBegun` tells of: { state: 'open', 'done' or 'gone', url, pays }; and from then on a
         payment by the month, which `monthly` tells of. `monthlyEnds`: it ends with the month that is paid, or goes on after all; `monthlyStops`: at once */
      priced: ({ cents, currency, what, meta }) => byMonth('POST', '/v1/prices', { currency: String(currency).toLowerCase(), unit_amount: unitsOf(cents, currency), recurring: { interval: 'month' }, product_data: { name: text(what) }, metadata: meta }),
      monthlyPage: ({ price, back, away, meta, says = '' }) => byMonth('POST', '/v1/checkout/sessions', { mode: 'subscription', line_items: { 0: { price, quantity: 1 } }, metadata: meta, subscription_data: { metadata: meta }, success_url: back, cancel_url: away, custom_text: says ? { submit: { message: says } } : undefined }),
      closePage: id => byMonth('POST', '/v1/checkout/sessions/' + encodeURIComponent(id) + '/expire', {}),
      monthlyBegun: async id => { const s = await byMonth('GET', '/v1/checkout/sessions/' + encodeURIComponent(id) + '?expand[]=subscription'); return { state: s.status === 'open' ? 'open' : s.status === 'complete' ? 'done' : 'gone', url: text(s.url) && String(s.url), pays: monthly(s.subscription) }; },
      monthly: async id => monthly(await byMonth('GET', '/v1/subscriptions/' + encodeURIComponent(id))),
      monthlyEnds: async (id, yes) => monthly(await byMonth('POST', '/v1/subscriptions/' + encodeURIComponent(id), { cancel_at_period_end: yes ? 'true' : 'false' })),
      monthlyStops: async id => monthly(await byMonth('DELETE', '/v1/subscriptions/' + encodeURIComponent(id))),
      chargeOf: id => call('GET', '/v1/charges/' + encodeURIComponent(id)),
      // the payments somebody disputed at their bank since a moment, in seconds, each with the payment in it (apps/20326.disputes.js). It asks for more of the key than the payments do
      disputes: async since => {
        try { return await every('/v1/disputes?expand%5B%5D=data.charge&created%5Bgte%5D=' + since); }
        catch (e) { throw e instanceof PmsError && e.status === 403 ? new PmsError(Sx('SayThisStripeKeyMayNotReadDisputesARestrictedKe8jrx', "This {Stripe} key may not read disputes. A restricted key needs Disputes and Charges set to Read"), { kind: 'refused', path: e.path, status: 403 }) : e; }
      },
      mode: /^(sk|rk)_test_/.test(key) ? 'test' : 'live' };      // what the key is: test keys move no money
  }

  // The payments made through it, each as its description reads it, with what has to be worked out
  const its = a.kinds.find(k => k.born === 'PMSTransactions');
  const payment = (c, ctx) => { const p = paid(c), r = p && its.shape(c); if (!r) return null; const f = r.fields; return { ...r, fields: { ...f, TransactionAmount: (p.cents / 100).toFixed(2), TransactionDetails: p.details && p.details !== f.TransactionText ? p.details : undefined, TransactionAccount: (ctx && ctx.account && ctx.account.name) || undefined, TransactionPayer: p.by || undefined } }; };
  async function* pull(c, ctx) {
    try { for await (const rows of its.pull(c, ctx)) yield rows.filter(x => paid(x)); }
    catch (e) { throw e instanceof PmsError && e.status === 403 ? new PmsError(Sx('SayThisStripeKeyMayNotReadPaymentsARestrictedKe8ou3', "This {Stripe} key may not read payments. A restricted key needs Charges and Refunds set to Read"), { kind: 'refused', path: e.path, status: 403 }) : e; }
  }
  const read = async (c, ctx) => { let total = 0, sample = []; for await (const rows of pull(c, ctx)) { total += rows.length; if (!sample.length) sample = rows.slice(0, 5); if (total >= 1000) return { total, exact: false, sample }; } return { total, exact: true, sample }; };
  return { ...a, born: 'Stripe', before: module.exports.before, open, kinds: a.kinds.map(k => (k === its ? { ...k, read, pull, shape: payment } : k)), there: { PMSTransactions: async (c, id) => { try { return !!paid(await c.chargeOf(id)); } catch (e) { if (e instanceof PmsError && e.kind === 'missing') return false; throw e; } } } };
}
// `before`: where the key of a connection went that was made before Mench held that
module.exports = { born: 'Stripe', kinds: [{ born: 'PMSTransactions' }, { born: 'PMSAccount' }], before: ['api.stripe.com'], on, form, card, paid, held, monthly, unitsOf, centsOf };
