// App 6290 on mench.com: PayPal (@Paypal), as it was named on 15 December 2026. Until then this file was paypal.js.
// PayPal, the second payment app Connectors speaks to (apps/3900164.js; Shervin, 12 December 2026: "including the PayPal
// connector as well"). Until then its client ID and secret were settings on the server that nothing read. Like apps/20326.js,
// this file knows how to ask one service and nothing about the ledger: the pair is handed in, and apps/3900164.js keeps it as
// private values on the connection.
//
//   What it is     a REST app made in the PayPal Developer Dashboard, for the business account it belongs to: its
//                  Client ID and Secret, from the Live tab (or the Sandbox tab, for testing: which of the two a pair
//                  belongs to is found out by asking, and said in the connection's name)
//   What is read   onto the ledger: the account itself (whose it is, where PayPal says), as Stripe's is. Transactions,
//                  invoices and disputes are not brought in yet, and nothing is sent: this first version keeps the pair
//                  where every other credential is kept, tries it, and is what the next thing Mench does with PayPal
//                  will ask through
//   The pair       is exchanged for an access token that lasts some hours (PayPal says how long). apps/3900164.js keeps the token
//                  until then and asks for another; a token PayPal no longer takes is asked for again at once
//
// Read from PayPal's own description of its API (developer.paypal.com), December 2026:
//   POST /v1/oauth2/token                              Authorization: Basic <client id:secret>; grant_type=client_credentials
//                                                      → { access_token, token_type: "Bearer", app_id, expires_in }; 401 for a pair it does not know
//   GET  /v1/identity/oauth2/userinfo?schema=paypalv1.1  Authorization: Bearer <token> → { user_id, name, payer_id, emails: [{ value, primary }] }
//                                                      (answered only for an app allowed to read its own account: where it is not, the app's id stands for the account)
// Invoices (Shervin, 12 December 2026, 3:52 pm: "this invoice app would send them an invoice via the PayPal API"), read
// from PayPal's Invoicing API reference (developer.paypal.com/invoicing/reference, 12 December 2026):
//   POST /v2/invoicing/invoices                        a draft: { detail, invoicer?, primary_recipients, items, configuration?, amount? }
//                                                      → 201 with a link to it ({ rel: "self", href: ".../invoices/INV2-…" }), or the invoice itself
//   POST /v2/invoicing/invoices/{id}/send              { send_to_recipient, send_to_invoicer } → 200 (sent now) or 202 (scheduled): PayPal emails it
//   GET  /v2/invoicing/invoices/{id}                   → { id, status, detail: { invoice_number, metadata: { recipient_view_url } }, amount, due_amount }
//   POST /v2/invoicing/invoices/{id}/cancel            { send_to_recipient, send_to_invoicer } → 204: a sent invoice is cancelled, and kept
//   DELETE /v2/invoicing/invoices/{id}                 a draft that was never sent
//   live: https://api-m.paypal.com        sandbox: https://api-m.sandbox.paypal.com
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const crypto = require('crypto');
const { PmsError } = require('./43017');

const LIVE = 'https://api-m.paypal.com', SANDBOX = 'https://api-m.sandbox.paypal.com';
const N = Number;
const waitAtMost = ms => typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;
const text = v => typeof v === 'string' ? v.trim().slice(0, 300) : '';

module.exports = ({ fetch: ask = globalThis.fetch, base = LIVE, sandbox = SANDBOX, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now } = {}) => {
  const bases = { live: String(base || LIVE).replace(/\/+$/, ''), sandbox: String(sandbox || SANDBOX).replace(/\/+$/, '') };
  const asks = [{ key: 'id', born: 'ClientID' }, { key: 'secret', born: 'ClientSecret', secret: true }];
  const looksRight = c => !/^[A-Za-z0-9_-]{30,160}$/.test(String(c.id || '').trim()) ? Sx('SayThatDoesNotLookLikeAPayPalClientIDItIsAbout88dn0', "That does not look like a PayPal Client ID: it is about 80 letters, digits, hyphens and underscores")
    : !/^[A-Za-z0-9_-]{30,160}$/.test(String(c.secret || '').trim()) ? Sx('SayThatDoesNotLookLikeAPayPalSecretItIsAbout80L8dgs', "That does not look like a PayPal Secret: it is about 80 letters, digits, hyphens and underscores, shown under the Client ID") : '';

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
      if (!r) throw new PmsError(Sx('SayPayPalDidNotAnswer806s', "PayPal did not answer"), { kind: 'network', path: '/v1/oauth2/token' });
      if (r.status === 401 || r.status === 400) { refused++; continue; }                 // not a pair of this side: the other is asked
      if (r.status !== 200) throw new PmsError(Sx('SayPayPalAnswered1c39', "PayPal answered {}", r.status), { kind: 'error', path: '/v1/oauth2/token', status: r.status });
      let j = null; try { j = JSON.parse(r.body); } catch (e) { j = null; }
      if (!j || !text(j.access_token)) throw new PmsError(Sx('SayPayPalAnsweredWithSomethingThatIsNotAToken9gsr', "PayPal answered with something that is not a token"), { kind: 'error', path: '/v1/oauth2/token' });
      const lasts = Math.max(300, N(j.expires_in) || 0);
      return { token: JSON.stringify({ m: mode, t: String(j.access_token), a: text(j.app_id) }), until: now() + (lasts - Math.min(600, lasts / 4)) * 1000 };
    }
    throw new PmsError(Sx('SayPayPalDidNotAcceptThisClientIDAndSecretCopyB3ns0', "PayPal did not accept this Client ID and Secret. Copy both again from the PayPal Developer Dashboard, under Apps & Credentials"), { kind: 'auth', path: '/v1/oauth2/token', status: 401, refused });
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
        if (!r) { if (attempt >= 3) throw new PmsError(Sx('SayPayPalDidNotAnswer806s', "PayPal did not answer"), { kind: 'network', path }); await sleep(800 * attempt); continue; }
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
    const said = r => { const j = r.json || {}, d = Array.isArray(j.details) && j.details[0] ? (text(j.details[0].description) || text(j.details[0].issue)) : ''; return [text(j.message), d].filter(Boolean).join(': ') || 'PayPal answered ' + r.status; };
    const refuse = (r, path) => { throw new PmsError(Sx('SayPayPalDidNotTakeTheInvoice5kiz', "PayPal did not take the invoice: {}", said(r)), { kind: r.status === 401 || r.status === 403 ? 'auth' : 'error', path, status: r.status }); };
    const idIn = j => { if (!j) return ''; if (text(j.id)) return text(j.id); const href = text(j.href) || text(((j.links || []).find(l => l && l.rel === 'self') || {}).href); return href ? href.split('?')[0].split('/').filter(Boolean).pop() : ''; };
    const shown = j => ({ id: text(j.id), status: text(j.status).toUpperCase(), number: text(j.detail && j.detail.invoice_number), url: text(j.detail && j.detail.metadata && j.detail.metadata.recipient_view_url),
      total: j.amount && j.amount.value !== undefined ? String(j.amount.value) : '', due: j.due_amount && j.due_amount.value !== undefined ? String(j.due_amount.value) : '', currency: text((j.amount && j.amount.currency_code) || (j.detail && j.detail.currency_code)) });
    const invoices = {
      async create(body) { const r = await call('POST', '/v2/invoicing/invoices', body); if (r.status !== 201 && r.status !== 200) refuse(r, '/v2/invoicing/invoices'); const id = idIn(r.json); if (!id) throw new PmsError(Sx('SayPayPalMadeTheInvoiceAndDidNotSayWhichItIs3hda', "PayPal made the invoice and did not say which it is"), { kind: 'error', path: '/v2/invoicing/invoices' }); return id; },
      async send(id) { const path = '/v2/invoicing/invoices/' + encodeURIComponent(id) + '/send', r = await call('POST', path, { send_to_recipient: true, send_to_invoicer: false }); if (r.status !== 200 && r.status !== 202) refuse(r, path); return { scheduled: r.status === 202 }; },
      async get(id) { const path = '/v2/invoicing/invoices/' + encodeURIComponent(id), r = await call('GET', path); if (r.status === 404) return null; if (r.status !== 200 || !r.json) refuse(r, path); return shown(r.json); },
      async cancel(id) { const path = '/v2/invoicing/invoices/' + encodeURIComponent(id) + '/cancel', r = await call('POST', path, { send_to_recipient: true, send_to_invoicer: false }); if (r.status !== 204 && r.status !== 200 && r.status !== 404) refuse(r, path); return true; },
      async remove(id) { const path = '/v2/invoicing/invoices/' + encodeURIComponent(id), r = await call('DELETE', path); return r.status === 204 || r.status === 200 || r.status === 404; } };
    return { me, invoices, mode: () => k.m === 'sandbox' ? 'sandbox' : 'live', app: () => text(k.a),
      spent: () => ({ requests: lane.made, limited: lane.limited }), ring: crypto.createHash('sha256').update('paypal:' + String(k.a || '') + ':' + String(k.m || '')).digest('hex').slice(0, 32) };
  }

  // Which account the pair opens, and what it is called. An app that may not read its own account is known by its id.
  async function account(client) {
    const who = await client.me().catch(() => null), mode = client.mode(), app = client.app();
    const id = (who && who.id) || app;
    if (!id) throw new PmsError(Sx('SayPayPalDidNotSayWhichAccountThisPairOpens6vls', "PayPal did not say which account this pair opens"), { kind: 'error' });
    const name = ((who && (who.name || who.email)) || 'PayPal app ' + app) + (mode === 'sandbox' ? ' (sandbox: no real money)' : '');
    return { id: mode + ':' + id, name, email: who ? who.email : '', raw: { id: mode + ':' + id, name, email: who ? who.email : '', mode } };
  }
  const accountOf = a => ({ id: a.id || 'account', fields: { AccountName: a.name, AccountEmail: a.email || undefined } });
  // the one kind an account is read for: itself
  const kinds = [{ born: 'PMSAccount', read: async (c, ctx) => ({ total: 1, exact: true, sample: [ctx.account.raw] }), pull: async function* (c, ctx) { yield [ctx.account.raw]; }, shape: accountOf }];
  return { born: 'Paypal', who: 'PayPal', asks, looksRight, issue, open, account, kinds, pace: { PMSAccount: 1440 } };      /* its account read once a day */
};
