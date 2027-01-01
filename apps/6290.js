// App 6290 on mench.com: PayPal (@Paypal).
// PayPal, the second payment app Connectors speaks to (apps/3900164.js). Like apps/20326.js, this file knows how to ask one service and nothing about Mench: the pair is
// handed in, and apps/3900164.js keeps it as private values on the connection.
//
//   What it is     a REST app made in the PayPal Developer Dashboard, for the business account it belongs to: its
//                  Client ID and Secret, from the Live tab (or the Sandbox tab, for testing: which of the two a pair
//                  belongs to is found out by asking, and said in the connection's name)
//   What is read   onto Mench: the account itself (whose it is, where PayPal says), as Stripe's is, and how the
//                  invoices Mench sent through it stand (apps/43758.js). Other transactions and disputes are not brought in
//   The pair       is exchanged for an access token that lasts some hours (PayPal says how long). apps/3900164.js keeps the token
//                  until then and asks for another; a token PayPal no longer takes is asked for again at once
//
// Read from PayPal's own description of its API (developer.paypal.com), December 2026:
//   POST /v1/oauth2/token                              Authorization: Basic <client id:secret>; grant_type=client_credentials
//                                                      → { access_token, token_type: "Bearer", app_id, expires_in }; 401 for a pair it does not know
//   GET  /v1/identity/oauth2/userinfo?schema=paypalv1.1  Authorization: Bearer <token> → { user_id, name, payer_id, emails: [{ value, primary }] }
//                                                      (answered only for an app allowed to read its own account: where it is not, the app's id stands for the account)
// Invoices, read from PayPal's Invoicing API reference (developer.paypal.com/invoicing/reference):
//   POST /v2/invoicing/invoices                        a draft: { detail, invoicer?, primary_recipients, items, configuration?, amount? }
//                                                      → 201 with a link to it ({ rel: "self", href: ".../invoices/INV2-…" }), or the invoice itself
//   POST /v2/invoicing/invoices/{id}/send              { send_to_recipient, send_to_invoicer } → 200 (sent now) or 202 (scheduled): PayPal emails it
//   GET  /v2/invoicing/invoices/{id}                   → { id, status, detail: { invoice_number, metadata: { recipient_view_url } }, amount, due_amount }
//   POST /v2/invoicing/invoices/{id}/cancel            { send_to_recipient, send_to_invoicer } → 204: a sent invoice is cancelled, and kept
//   DELETE /v2/invoicing/invoices/{id}                 a draft that was never sent
// PayPal says when something changes, read
// from its webhooks guide and reference (developer.paypal.com/api/rest/webhooks, 22 December 2026):
//   POST /v1/notifications/webhooks                    { url, event_types: [{ name }] } → 201 { id }; DELETE …/{id} → 204
//   a call to that address                             { id, event_type: "INVOICING.INVOICE.PAID", resource: { id: "INV2-…" } }, signed: the header
//                                                      paypal-transmission-sig is SHA256withRSA, by the key of the certificate at paypal-cert-url, over
//                                                      <transmission id>|<transmission time>|<the webhook's id>|<CRC32 of the body, in decimal>
//                                                      It is sent again for three days until it is answered with a 200
//   live: https://api-m.paypal.com        sandbox: https://api-m.sandbox.paypal.com
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const crypto = require('crypto'), zlib = require('zlib');
const { PmsError } = require('./43017');

// What PayPal means by its own words: the skill #KnowWhatPayPalMeans, a line for each (theirwords.js): how an invoice stands (apps/43758.js), and which calls it is asked to make when one changes, by their
// names as PayPal writes them
const P = require('../theirwords').of('KnowWhatPayPalMeans', { which: { state: 'an invoice is', call: 'a call is about' } });
const events = () => P.all('call').flatMap(l => l.words.split(',').map(w => w.trim()).filter(Boolean));
const LIVE = 'https://api-m.paypal.com', SANDBOX = 'https://api-m.sandbox.paypal.com';
const N = Number;
const waitAtMost = ms => typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;
const text = v => typeof v === 'string' ? v.trim().slice(0, 300) : '';

module.exports = ({ fetch: ask = globalThis.fetch, base = LIVE, sandbox = SANDBOX, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now } = {}) => {
  const bases = { live: String(base || LIVE).replace(/\/+$/, ''), sandbox: String(sandbox || SANDBOX).replace(/\/+$/, '') };
  const asks = [{ key: 'id', born: 'ClientID' }, { key: 'secret', born: 'ClientSecret', secret: true }];
  const looksRight = c => !/^[A-Za-z0-9_-]{30,160}$/.test(String(c.id || '').trim()) ? Sx('SayThatDoesNotLookLikeAPayPalClientIDItIsAbout88dn0', "That does not look like {a PayPal} Client ID: it is about 80 letters, digits, hyphens and underscores")
    : !/^[A-Za-z0-9_-]{30,160}$/.test(String(c.secret || '').trim()) ? Sx('SayThatDoesNotLookLikeAPayPalSecretItIsAbout80L8dgs', "That does not look like {a PayPal} Secret: it is about 80 letters, digits, hyphens and underscores, shown under the Client ID") : '';

  // one request, read whole: { status, body } or null when nothing answered
  async function send(url, opts) {
    try { const res = await ask(url, { ...opts, signal: waitAtMost(15000) }); return { status: res.status, body: await res.text() }; } catch (e) { return null; }
  }
  // The pair exchanged for a token. Live is asked first; a pair live does not know is tried in the sandbox, so a test
  // pair connects too and says what it is. `had`: the token kept before, which says where this pair belongs.
  async function issue(c, had) {
    const id = String(c.id).trim(), secret = String(c.secret).trim(), auth = 'Basic ' + Buffer.from(id + ':' + secret).toString('base64');
    let was = ''; try { was = had && had.t ? String(JSON.parse(had.t).m || '') : ''; } catch (e) { was = ''; }
    const order = was === 'sandbox' ? ['sandbox', 'live'] : ['live', 'sandbox'];
    let refused = 0;
    for (const mode of order) {
      let r = null;
      for (let attempt = 1; attempt <= 2 && !r; attempt++) { r = await send(bases[mode] + '/v1/oauth2/token', { method: 'POST', headers: { authorization: auth, accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials' }); if (!r) await sleep(700); }
      if (!r) throw new PmsError(Sx('SayPayPalDidNotAnswer806s', "{PayPal} did not answer"), { kind: 'network', path: '/v1/oauth2/token' });
      if (r.status === 401 || r.status === 400) { refused++; continue; }                 // not a pair of this side: the other is asked
      if (r.status !== 200) throw new PmsError(Sx('SayPayPalAnswered1c39', "{PayPal} answered {}", r.status), { kind: 'error', path: '/v1/oauth2/token', status: r.status });
      let j = null; try { j = JSON.parse(r.body); } catch (e) { j = null; }
      if (!j || !text(j.access_token)) throw new PmsError(Sx('SayPayPalAnsweredWithSomethingThatIsNotAToken9gsr', "{PayPal} answered with something that is not a token"), { kind: 'error', path: '/v1/oauth2/token' });
      const lasts = Math.max(300, N(j.expires_in) || 0);
      return { token: JSON.stringify({ m: mode, t: String(j.access_token), a: text(j.app_id) }), until: now() + (lasts - Math.min(600, lasts / 4)) * 1000 };
    }
    throw new PmsError(Sx('SayPayPalDidNotAcceptThisClientIDAndSecretCopyB3ns0', "{PayPal} did not accept this Client ID and Secret. Copy both again from the {PayPal} Developer Dashboard, under Apps & Credentials"), { kind: 'auth', path: '/v1/oauth2/token', status: 401, refused });
  }

  // A way to ask one account. `token` is what issue() made; `renew` is asked for another when PayPal no longer takes it.
  function open({ token, renew = null }) {
    let k = {}; const read = t => { try { k = JSON.parse(String(t || '{}')) || {}; } catch (e) { k = {}; } };
    read(token);
    const lane = { made: 0, limited: 0 };
    let renewed = false;
    async function call(method, path, body) {
      for (let attempt = 1; ; attempt++) {
        lane.made++;
        const r = await send((bases[k.m] || bases.live) + path, { method, headers: { authorization: 'Bearer ' + String(k.t || ''), accept: 'application/json', ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
        if (!r) { if (attempt >= 3) throw new PmsError(Sx('SayPayPalDidNotAnswer806s', "{PayPal} did not answer"), { kind: 'network', path }); await sleep(800 * attempt); continue; }
        if (r.status === 401 && renew && !renewed) { renewed = true; read(await renew()); continue; }
        if (r.status === 429 && attempt < 4) { lane.limited++; await sleep(1500 * attempt); continue; }
        if (r.status >= 500 && attempt < 3) { await sleep(900 * attempt); continue; }
        let j = null; try { j = JSON.parse(r.body || '{}'); } catch (e) { j = null; }
        return { status: r.status, json: j };
      }
    }
    // Whose account it is, where the app may read that: { id, name, email } or null
    async function me() {
      const r = await call('GET', '/v1/identity/oauth2/userinfo?schema=paypalv1.1');
      if (r.status !== 200 || !r.json) return null;
      const mails = Array.isArray(r.json.emails) ? r.json.emails : [], mail = mails.find(e => e && e.primary) || mails[0] || {};
      const id = text(r.json.payer_id) || text(r.json.user_id).split('/').pop();
      return id ? { id, name: text(r.json.name), email: text(mail.value) } : null;
    }
    // Invoices. Each answers what PayPal said, or throws in PayPal's own words when it refused.
    const said = r => { const j = r.json || {}, d = Array.isArray(j.details) && j.details[0] ? (text(j.details[0].description) || text(j.details[0].issue)) : ''; return [text(j.message), d].filter(Boolean).join(': ') || Sx('SayPayPalAnswered1c39', "{PayPal} answered {}", r.status); };
    const refuse = (r, path) => { throw new PmsError(Sx('SayPayPalDidNotTakeTheInvoice5kiz', "{PayPal} did not take the {invoice}: {}", said(r)), { kind: r.status === 401 || r.status === 403 ? 'auth' : 'error', path, status: r.status }); };
    const mute = (r, path) => { throw new PmsError(Sx('SayPayPalDidNotAgreeToSayWhenAnInvoiceChanges5343', "{PayPal} did not agree to say when {an invoice} changes: {}", said(r)), { kind: 'error', path, status: r.status }); };
    const idIn = j => { if (!j) return ''; if (text(j.id)) return text(j.id); const href = text(j.href) || text(((j.links || []).find(l => l && l.rel === 'self') || {}).href); return href ? href.split('?')[0].split('/').filter(Boolean).pop() : ''; };
    const shown = j => ({ id: text(j.id), status: text(j.status).toUpperCase(), number: text(j.detail && j.detail.invoice_number), url: text(j.detail && j.detail.metadata && j.detail.metadata.recipient_view_url),
      total: j.amount && j.amount.value !== undefined ? String(j.amount.value) : '', due: j.due_amount && j.due_amount.value !== undefined ? String(j.due_amount.value) : '', by: (t => t.term_type === 'DUE_ON_RECEIPT' ? '' : text(t.due_date))((j.detail && j.detail.payment_term) || {}), currency: text((j.amount && j.amount.currency_code) || (j.detail && j.detail.currency_code)) });
    const invoices = {
      async create(body) { const r = await call('POST', '/v2/invoicing/invoices', body); if (r.status !== 201 && r.status !== 200) refuse(r, '/v2/invoicing/invoices'); const id = idIn(r.json); if (!id) throw new PmsError(Sx('SayPayPalMadeTheInvoiceAndDidNotSayWhichItIs3hda', "{PayPal} made the {invoice} and did not say which it is"), { kind: 'error', path: '/v2/invoicing/invoices' }); return id; },
      async send(id) { const path = '/v2/invoicing/invoices/' + encodeURIComponent(id) + '/send', r = await call('POST', path, { send_to_recipient: true, send_to_invoicer: false }); if (r.status !== 200 && r.status !== 202) refuse(r, path); return { scheduled: r.status === 202 }; },
      async get(id) { const path = '/v2/invoicing/invoices/' + encodeURIComponent(id), r = await call('GET', path); if (r.status === 404) return null; if (r.status !== 200 || !r.json) refuse(r, path); return shown(r.json); },
      async cancel(id) { const path = '/v2/invoicing/invoices/' + encodeURIComponent(id) + '/cancel', r = await call('POST', path, { send_to_recipient: true, send_to_invoicer: false }); if (r.status !== 204 && r.status !== 200 && r.status !== 404) refuse(r, path); return true; },
      async remove(id) { const path = '/v2/invoicing/invoices/' + encodeURIComponent(id), r = await call('DELETE', path); return r.status === 204 || r.status === 200 || r.status === 404; } };
    // Where PayPal calls when an invoice changes
    const webhooks = {
      async on(url) { const r = await call('POST', '/v1/notifications/webhooks', { url, event_types: events().map(name => ({ name })) }); const id = r.status === 201 || r.status === 200 ? idIn(r.json) : ''; if (!id) mute(r, '/v1/notifications/webhooks'); return id; },
      async off(id) { const path = '/v1/notifications/webhooks/' + encodeURIComponent(id), r = await call('DELETE', path); if (![200, 204, 404].includes(r.status)) mute(r, path); return true; } };
    return { me, invoices, webhooks, mode: () => k.m === 'sandbox' ? 'sandbox' : 'live', app: () => text(k.a),
      spent: () => ({ requests: lane.made, limited: lane.limited }), ring: crypto.createHash('sha256').update('paypal:' + String(k.a || '') + ':' + String(k.m || '')).digest('hex').slice(0, 32) };
  }

  // Which account the pair opens, and what it is called. An app that may not read its own account is known by its id.
  async function account(client) {
    const who = await client.me().catch(() => null), mode = client.mode(), app = client.app();
    const id = (who && who.id) || app;
    if (!id) throw new PmsError(Sx('SayPayPalDidNotSayWhichAccountThisPairOpens6vls', "{PayPal} did not say which account this pair opens"), { kind: 'error' });
    const called = (who && (who.name || who.email)) || Sx('SayPayPalApp7wyc', "{PayPal} {app} {}", app), name = mode === 'sandbox' ? Sx('SaySandboxNoRealMoney0v7j', "{} (sandbox: no real money)", called) : called;
    return { id: mode + ':' + id, name, email: who ? who.email : '', raw: { id: mode + ':' + id, name, email: who ? who.email : '', mode } };
  }
  // A call from PayPal: signed with a certificate it serves itself, and only from its own address. Gives the call's id, or ''
  const certs = new Map(), home = [LIVE, SANDBOX, 'https://api.paypal.com', 'https://api.sandbox.paypal.com', ...Object.values(bases)];
  async function certOf(url) {
    let u; try { u = new URL(url); } catch (e) { return ''; } if (!home.some(b => new URL(b).origin === u.origin)) return '';
    if (!certs.has(url)) { const r = await send(url, {}); if (!r || r.status !== 200 || !/-----BEGIN (CERTIFICATE|PUBLIC KEY)-----/.test(r.body)) return ''; if (certs.size > 50) certs.clear(); certs.set(url, r.body); }
    return certs.get(url);
  }
  const hooks = { get events() { return events(); }, always: true,                // `always`: switched on by itself for every connection
    on: async (client, url) => ({ id: await client.webhooks.on(url), secret: '' }), off: (client, id) => client.webhooks.off(id),
    async signed(secret, headers, raw, { id = '' } = {}) {
      const h = k => String(headers['paypal-' + k] || '').slice(0, 2000), sent = h('transmission-id'), at = h('transmission-time'), sig = h('transmission-sig'), cert = sent && at && sig ? await certOf(h('cert-url')) : ''; if (!cert) return '';
      try { return crypto.verify('sha256', Buffer.from([sent, at, id, zlib.crc32(raw)].join('|')), cert, Buffer.from(sig, 'base64')) ? sent : ''; } catch (e) { return ''; }
    },
    // what it is about: which invoice. How that one stands is asked of PayPal, never taken from a call
    tells: body => { const r = (body && body.resource) || {}, id = text(r.id) || text(r.invoice && r.invoice.id); return /^INV2?-[A-Z0-9-]{8,60}$/.test(id) ? { invoice: id } : null; } };
  const accountOf = a => ({ id: a.id || 'account', fields: { AccountName: a.name, AccountEmail: a.email || undefined } });
  // the one kind an account is read for: itself
  const kinds = [{ born: 'PMSAccount', read: async (c, ctx) => ({ total: 1, exact: true, sample: [ctx.account.raw] }), pull: async function* (c, ctx) { yield [ctx.account.raw]; }, shape: accountOf }];
  return { born: 'Paypal', does: ['payments'], get who() { return Sx('SayPayPal02lz', "{PayPal}"); }, get steps() { return [Sx('SayChooseLiveThenPressCreateApp3s3p', "Choose Live, then press Create App"), Sx('SayOpenThatAppWithInvoicingOnAndCopyItsClientID55fp', "Open that app, with Invoicing on, and copy its client ID and its secret.")]; }, asks, looksRight, issue, open, account, kinds, hooks, pace: { PMSAccount: 1440 } };      /* its account read once a day */
};
module.exports.P = P;
