// App 5733853 on mench.com: Genie Billing (@GenieBilling). Genie Billing: what each company Genie works for owes, the cards it is
// charged to, its invoices and what was paid. The arithmetic is apps/5733853.billing.js; the properties and their stays are
// portfolio.js (billingOf); Stripe is apps/20326.js, reached through the Stripe connection an administrator made in Connectors.
//
//   who is billed      a company: the entity a connection imports for (apps/3900164.js), which becomes a space. Its members (those
//                      who read its connections) see its billing and may add, order and remove its cards and pay it
//   Stripe             the account every company is a customer of is the Stripe connection whoever manages the billing chose
//                      for it, one an administrator made (@BillingAccount). No other is ever charged through: an account
//                      may be connected to read what guests paid (Reconciliation), and that money is another business's.
//                      Without one, Genie Billing shows what is owed and asks for Stripe to be connected; cards wait
//   a card             is entered on Stripe's own page and kept there. The ledger holds the order the cards are tried in
//                      (@BillingCards: the default first, then the backups) and the id of the company's customer
//                      (@StripeCustomer), both hidden private values
//   an invoice         an intent written by Genie Billing at the start of a month for the month before, one a currency,
//                      limited to its company: what it owes and why, property by property. A month begins and ends by the
//                      clock of the company (zones.js). It references @GenieInvoice
//                      with "2026-11 CAD 19.50". A fee below the least Stripe charges is not invoiced
//   a charge           tries the default card, then each backup, until one is taken; each try is sent once (Stripe keeps
//                      the key) and written as a hidden @BillingPayment link at the invoice: paid or failed, how much, on
//                      which card. It is made when a member of the company presses Pay, when an administrator presses
//                      Charge, or at once when the invoice is made if an administrator turned @GenieAutoCharge on. It is off
//                      until then
'use strict';
const mench = require('../ledger');
const together = require('../together');
const { INCLUDE, VOID, INCLUDES_ANY } = require('../ids');
const ledgerOrder = require('../ledgerorder');
const Sx = require('../say');
const B = require('./5733853.billing');
const born = require('../born'), { may, refused } = require('../rights');
const zones = require('../zones');

module.exports = ({ pool, q, pub, pms, portfolio, admins = new Set(), log = () => {}, moved = () => {}, now = Date.now }) => {
  const { Say } = pub, N = Number;
  const HANDLES = ['GenieBilling', 'BillingAccount', 'GenieAutoCharge', 'GenieInvoice', 'StripeCustomer', 'BillingCards', 'BillingPayment', 'GenieCommissionRate'];
  const ids = async () => { const got = await born.idsOf(q, HANDLES); const K = {}; for (const h of HANDLES) K[h] = N(got[h.toLowerCase()]) || 0; return K; };
  const add = async (run, site, by, type, slots) => await mench.write(run, site, by, type, { entity_in: slots.entity_in || null, entity_out: slots.entity_out || null, intent_in: slots.intent_in || null, num: slots.num, value: slots.value, voids: slots.voids || null });
  const write = async work => { const out = await together(pool, work);
  moved(); return out; };

  // the settings on the ledger: the commission, the value of @GenieCommissionRate's newest link under @TalkToGenieAI, the same for every property (null where it says none, and then nothing is owed); and the switch, by the number of its link under @GenieBilling
  async function settings(K) {
    const rows = K.GenieBilling ? await mench.links(q, { entity_in: K.GenieBilling, type: INCLUDE, entity_out: [K.GenieAutoCharge], alone: true }, 'entity_out, num', 'id') : [];
    const num = id => { const r = rows.filter(x => N(x.entity_out) === id).pop(); return r && r.num !== null ? N(r.num) : null; };
    // (the newest link that places it with a value: under Talk To Genie, as the registry wrote it; the site's entity is not
    // looked for by name, since a site's handle is its own to change)
    const [c] = K.GenieCommissionRate ? await mench.links(q, { entity_out: K.GenieCommissionRate, type: INCLUDE, alone: true, if: `coalesce(value, '') <> ''` }, 'value', 'id + 0 DESC', 1) : [];
    const commission = c ? B.percentOf(c.value) : null;
    return { rates: { commission }, auto: num(K.GenieAutoCharge) === 1 };
  }
  // the Stripe accounts that could be charged through, and the one that is, with a way to ask it: null while none is chosen
  const accounts = async () => (await pms.ofApp('Stripe').catch(() => [])).filter(c => admins.has(c.creator) && c.company);
  async function stripe(K) {
    const [l] = K.BillingAccount ? await mench.links(q, { entity_in: K.BillingAccount, type: INCLUDE, entity_out: mench.SOME, alone: true }, 'entity_out', 'id + 0 DESC', 1) : [], conn = l ? (await accounts()).find(c => N(c.id) === N(l.entity_out)) : null; if (!conn) return null;
    try { const client = await pms.clientFor(conn.id); return { conn, client }; } catch (e) { return { conn, client: null, why: e instanceof Say ? e.message : Sx('SayItCouldNotBeOpened', "It could not be opened") }; }
  }
  const lastOf = async (sql, args) => (await q(sql, args)).pop() || null;
  const customerOf = async (K, company, sc) => { const r = await mench.links(lastOf, { type: K.StripeCustomer, entity_in: company, entity_out: sc }, 'id, value', 'id'); return r ? { link: N(r.id), id: String(r.value || '') } : null; };
  const orderOf = async (K, company, sc) => { const r = await mench.links(lastOf, { type: K.BillingCards, entity_in: company, entity_out: sc }, 'id, value', 'id'); return r ? { link: N(r.id), list: String(r.value || '').split('\n').filter(Boolean) } : { link: 0, list: [] }; };
  const setOrder = (site, me, K, company, sc, had, list) => write(async run => { await add(run, site, me.id, K.BillingCards, { entity_in: company, entity_out: sc, value: list.join('\n'), voids: had.link || null }); });

  // The companies a member reads, each by its entity: those of the connections they read
  async function companiesOf(me, data) {
    const list = data.companies.length ? await mench.entities(q, { id: data.companies }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`, 'id') : [];
    return list.map(u => ({ id: N(u.id), handle: u.handle, name: u.name, cover: u.cover }));
  }
  const mayRead = (companies, handle) => companies.find(c => c.handle.toLowerCase() === String(handle || '').replace(/^@/, '').toLowerCase()) || null;

  // The invoices of a company, newest first, each with what was paid: [{ intent, tag, month, currency, amount, state, paid, card, at, tries }]
  async function invoicesOf(K, company) {
    if (!K.GenieInvoice) return [];
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: K.GenieInvoice, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: 'EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = l.intent_in AND k.entity_in = :company AND k.entity_out IS NULL AND k.intent_out IS NULL)', given: { company } }, 'l.intent_in AS intent, l.value, p.hashtag, (SELECT c.time FROM mench.chains c WHERE c.id = l.intent_in) AS made', 'l.intent_in DESC');
    const pays = rows.length ? await mench.links(q, { with: { c: 'id' }, type: K.BillingPayment, intent_in: rows.map(r => r.intent) }, 'l.intent_in, l.value, c.time', 'l.id') : [];
    return rows.map(r => {
      const [month, currency, amount] = String(r.value || '').trim().split(/\s+/), mine = pays.filter(p => N(p.intent_in) === N(r.intent)).map(p => { let v = {}; try { v = JSON.parse(p.value || '{}'); } catch (e) { v = {}; } return { ...v, at: p.time }; });
      const paid = mine.find(x => x.state === 'paid'), last = mine[mine.length - 1];
      return { intent: N(r.intent), tag: r.hashtag, month: month || '', currency: currency || '', amount: N(amount) || 0, made: r.made, state: paid ? 'paid' : last ? 'failed' : 'unpaid', paid: paid ? paid.at : null, card: paid ? paid.card : last ? last.card : '', said: !paid && last ? last.said || '' : '', tries: mine.length };
    });
  }

  // What a member sees: their companies, one chosen, and for it the three months, its properties, its cards and its invoices
  async function overview(site, me, query = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const data = await portfolio.billingOf(me);
    if (!data) return { ok: true, loading: true };
    const K = await ids(), set = await settings(K), companies = await companiesOf(me, data), admin = may(me, 'MayManageBilling');
    const co = mayRead(companies, query.company) || companies[0] || null;
    const st = await stripe(K), sc = st && st.conn ? st.conn.id : 0;
    const out = { ok: true, companies, company: co, rates: set.rates, admin: admin || undefined,
      stripe: st ? { ready: !!st.client, mode: st.client ? st.client.mode : '', why: st.why || undefined, name: st.conn.name } : null, auto: set.auto,
      accounts: admin ? (await accounts()).map(c => ({ h: c.handle, name: c.name, on: c.id === sc || undefined })) : undefined };
    if (!co) return { ...out, months: [], props: [], cards: [], invoices: [] };
    const props = data.props.filter(p => p.company === co.id), stays = data.stays.filter(s => props.some(p => p.id === s.prop));
    const zone = (await zones.now(q)).of(co.id), ym = zones.monthIn(zone, now()), months = [B.addMonth(ym, -1), ym, B.addMonth(ym, 1)].map((m, i) => ({ ...B.month(props, stays, m, { now: now(), open: i > 0, rates: set.rates, zone }), when: ['last', 'this', 'next'][i], name: B.nameOf(m) }));
    // each property: how it is reached, its rate, since when Genie is on, and this month
    const thisMonth = months[1], row = id => thisMonth.props.find(p => p.id === id);
    out.months = months.map(m => ({ month: m.month, name: m.name, when: m.when, totals: m.totals, props: m.props.length }));
    const feeOf = f => typeof f === 'number' ? f : Object.values(f || {}).reduce((a, v) => a + (+v || 0), 0);
    const owing = new Set(months.flatMap(m => m.props.filter(x => feeOf(x.fee) >= 0.005).map(x => x.id)));
    const owes = new Set(props.filter(p => owing.has(p.id)).map(p => p.h));
    out.props = props.map(p => { const r = row(p.id); return { h: p.h, title: p.title, kind: p.kind, rate: B.rateOf(set.rates), via: p.via, multi: p.multi || undefined, on: p.on, since: p.intervals.length ? new Date(p.intervals[p.intervals.length - 1][0]).toISOString() : '', share: r ? Math.round(r.share * 1000) / 1000 : 0, income: r ? r.income : {}, fee: r ? r.fee : {} }; })
      .filter(p => p.on || owes.has(p.h))      // one on for a few minutes and off again, owing nothing in any of the three months, is not listed
      .sort((a, b) => (b.on ? 1 : 0) - (a.on ? 1 : 0) || ledgerOrder.titles(a.title, b.title));
    out.invoices = (await invoicesOf(K, co.id)).map(({ intent, ...x }) => x);
    // its cards, as Stripe holds them, in the order they are tried
    out.cards = [];
    if (st && st.client) {
      const cus = await customerOf(K, co.id, sc);
      if (cus && cus.id) {
        try {
          const [cards, c] = await Promise.all([st.client.cards(cus.id), st.client.customer(cus.id)]), order = await orderOf(K, co.id, sc), def = c && c.invoice_settings ? String(c.invoice_settings.default_payment_method || '') : '';
          const rank = id => { const i = order.list.indexOf(id); return id === def ? -1 : i < 0 ? 999 : i; };
          out.cards = cards.sort((a, b) => rank(a.id) - rank(b.id)).map((k, i) => ({ ...k, default: i === 0 }));
        } catch (e) { out.cardsWhy = e && e.message ? String(e.message).slice(0, 200) : Sx('SayStripeCouldNotBeAskedForTheCards', "{Stripe} could not be asked for the cards"); }
      }
    }
    if (admin) out.everyone = await everyone(K, set, data);
    return out;
  }
  // for an administrator: every company whose invoices are on the ledger, with what is unpaid
  async function everyone(K) {
    if (!K.GenieInvoice) return [];
    const rows = await q(`SELECT DISTINCT k.entity_in AS company FROM mench.links m JOIN mench.links k ON k.intent_in = m.intent_in AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.type = ${INCLUDES_ANY} WHERE m.entity_in = $1 AND m.intent_in IS NOT NULL`, [K.GenieInvoice]);
    const out = [];
    for (const r of rows.slice(0, 200)) {
      const [u] = await mench.entities(q, { id: r.company }, `handle, coalesce(nullif(name, ''), handle) AS name`); if (!u) continue;
      const inv = await invoicesOf(K, N(r.company)), open = inv.filter(i => i.state !== 'paid');
      out.push({ handle: u.handle, name: u.name, invoices: inv.length, unpaid: open.reduce((m, i) => { m[i.currency] = Math.round(((m[i.currency] || 0) + i.amount) * 100) / 100; return m; }, {}), failed: open.filter(i => i.state === 'failed').length });
    }
    return out;
  }

  // A card added: a page of Stripe's own where the member enters it. body: { company } → { url }. `page`: gives the whole address of this app's page for a company, which Stripe leads back to
  async function cardStart(site, me, body, page) {
    const { co, st, K } = await asMember(me, body.company);
    const sc = st.conn.id;
    let cus = await customerOf(K, co.id, sc);
    if (!cus) {
      const made = await st.client.newCustomer({ name: co.name, company: co.id });
      if (!made || !made.id) throw new Say(Sx('SayStripeDidNotMakeTheCustomer', "{Stripe} did not make the customer"));
      await write(run => add(run, site.id, me.id, K.StripeCustomer, { entity_in: co.id, entity_out: sc, value: String(made.id) }));
      cus = { id: String(made.id) };
      log('[billing] company ' + co.id + ' is a customer at Stripe now');
    }
    const away = await page(co.handle), back = away + (away.includes('?') ? '&' : '?') + 'card={CHECKOUT_SESSION_ID}';
    const s = await st.client.setup({ customer: cus.id, back, away });
    if (!s || !s.url) throw new Say(Sx('SayStripeDidNotGiveAPageToAddTheCardOn', "{Stripe} did not give a page to add the card on"));
    return { ok: true, url: String(s.url) };
  }
  // Back from Stripe's page: the card it kept is added to the company's cards, the default when it is the first. body: { company, session }
  async function cardDone(site, me, body) {
    const { co, st, K } = await asMember(me, body.company), sc = st.conn.id, cus = await customerOf(K, co.id, sc);
    if (!cus || !/^cs_[A-Za-z0-9_]{6,250}$/.test(String(body.session || ''))) throw new Say(Sx('SayThatIsNotACardBeingAddedForThisSpace', "That is not a card being added for this {space}"));
    const s = await st.client.setupDone(String(body.session)), si = s && s.setup_intent && typeof s.setup_intent === 'object' ? s.setup_intent : null;
    if (!s || String(s.customer || '') !== cus.id) throw new Say(Sx('SayThatIsNotACardBeingAddedForThisSpace', "That is not a card being added for this {space}"));
    if (!si || si.status !== 'succeeded' || !si.payment_method) throw new Say(Sx('SayTheCardWasNotAddedTryAgain9o2d', "The card was not added. Try again"));
    const pm = String(typeof si.payment_method === 'object' ? si.payment_method.id : si.payment_method), order = await orderOf(K, co.id, sc);
    if (!order.list.includes(pm)) {
      const c = await st.client.customer(cus.id), def = c && c.invoice_settings ? c.invoice_settings.default_payment_method : null;
      if (!def) await st.client.setDefault(cus.id, pm);
      await setOrder(site.id, me, K, co.id, sc, order, def ? [...order.list, pm] : [pm, ...order.list]);
      log('[billing] member ' + me.id + ' added a card for company ' + co.id);
    }
    return { ok: true };
  }
  // A card made the default, moved among the backups, or removed (removing is asked once more). body: { company, card, do: 'default' | 'up' | 'down' | 'remove', confirmed }
  async function card(site, me, body) {
    const { co, st, K } = await asMember(me, body.company), sc = st.conn.id, cus = await customerOf(K, co.id, sc);
    if (!cus) throw new Say(Sx('SayThisSpaceHasNoCardYet', "This {space} has no card yet"));
    const cards = await st.client.cards(cus.id), pm = String(body.card || ''), c = await st.client.customer(cus.id), def = c && c.invoice_settings ? String(c.invoice_settings.default_payment_method || '') : '';
    if (!cards.some(k => k.id === pm)) throw new Say(Sx('SayThatCardIsNotOneOfThisSpaces8g1w', "That card is not one of this {space}'s"));
    const order = await orderOf(K, co.id, sc), list = [def, ...order.list, ...cards.map(k => k.id)].filter((x, i, a) => x && a.indexOf(x) === i && cards.some(k => k.id === x));
    const what = String(body.do || '');
    if (what === 'default') { await st.client.setDefault(cus.id, pm); await setOrder(site.id, me, K, co.id, sc, order, [pm, ...list.filter(x => x !== pm)]); }
    else if (what === 'up' || what === 'down') {
      const i = list.indexOf(pm), j = what === 'up' ? i - 1 : i + 1;
      if (i <= 0 || j <= 0 || j >= list.length) return { ok: true };      // the default stays first: it is changed with Make default
      [list[i], list[j]] = [list[j], list[i]]; await setOrder(site.id, me, K, co.id, sc, order, list);
    } else if (what === 'remove') {
      if (body.confirmed !== true) throw new Say(Sx('SayRemovingACardHasToBeConfirmed', "Removing a card has to be confirmed"));
      await st.client.detach(pm);
      const left = list.filter(x => x !== pm);
      if (pm === def && left[0]) await st.client.setDefault(cus.id, left[0]);
      await setOrder(site.id, me, K, co.id, sc, order, left);
      log('[billing] member ' + me.id + ' removed a card of company ' + co.id);
    } else throw new Say(Sx('SaySayWhatToDoWithTheCard', "Say what to do with the card"));
    return { ok: true };
  }
  async function asMember(me, handle) {
    if (!me || me.viaKey) throw new Say(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    const data = await portfolio.billingOf(me, 15000); if (!data) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMinu71t2', "Your {listings} are still being read. Try again in a minute"));
    const co = mayRead(await companiesOf(me, data), handle); if (!co) throw new Say(Sx('SayThatIsNotASpaceOfYours', "That is not {a space} of yours"));
    const K = await ids(), st = await stripe(K); if (!st || !st.client) throw new Say(Sx('SayGenieBillingIsNotConnectedToStripeYet6zu0', "{Genie Billing} is not connected to {Stripe} yet"));
    return { co, st, K, data };
  }

  // A month's invoices, for every company whose properties earned: one a currency, written once. by: the member whose view is read
  async function makeFor(site, by, ym) {
    const data = await portfolio.billingOf(by, 180000, true); if (!data) return { made: 0, waiting: true };
    const K = await ids(), set = await settings(K), writer = N(await born.idOf(q, 'GenieBilling')); if (!K.GenieInvoice || !writer) return { made: 0 };
    let made = 0, waiting = false; const fresh = [], z = await zones.now(q);
    for (const company of data.companies) {
      const props = data.props.filter(p => p.company === company), zone = z.of(company); if (!props.length) continue;
      if (zones.monthIn(zone, now()) <= ym) { waiting = true; continue; }      // that month is not over yet where the company works: asked again in an hour
      const m = B.month(props, data.stays.filter(s => props.some(p => p.id === s.prop)), ym, { now: now(), open: false, rates: set.rates, zone }), had = await invoicesOf(K, company);
      const [u] = await mench.entities(q, { id: company }, `handle, coalesce(nullif(name, ''), handle) AS name`); if (!u) continue;
      for (const [currency, total] of Object.entries(m.totals)) {
        if (total.fee < B.LEAST || had.some(i => i.month === ym && i.currency === currency)) continue;
        const text = B.invoiceText({ company: u.name, ym, currency, total }, m.props) + '\n\n@' + K.GenieInvoice + ' ' + ym + ' ' + currency + ' ' + total.fee.toFixed(2) + '\n;@' + company;
        if (!pub.isLimited(await pub.parse(q, text))) throw new Error('an invoice would not have been limited to its company');      // never written in the open
        const done = await pub.publish(pool, q, { site, me: { id: writer, admin: false }, text, trusted: true });
        made++; fresh.push({ intent: N(done.id), company, currency, amount: total.fee, month: ym });
        log('[billing] the ' + ym + ' invoice in ' + currency + ' was made for company ' + company);
      }
    }
    return { made, fresh, waiting };
  }
  // An invoice charged: the default card, then each backup, until one is taken. by: whoever charges it
  async function charge(site, by, K, company, inv) {
    const st = await stripe(K); if (!st || !st.client) throw new Say(Sx('SayGenieBillingIsNotConnectedToStripeYet6zu0', "{Genie Billing} is not connected to {Stripe} yet"));
    const sc = st.conn.id, cus = await customerOf(K, company, sc); if (!cus) throw new Say(Sx('SayThisSpaceHasNoCardYet', "This {space} has no card yet"));
    const cards = await st.client.cards(cus.id), c = await st.client.customer(cus.id), def = c && c.invoice_settings ? String(c.invoice_settings.default_payment_method || '') : '', order = await orderOf(K, company, sc);
    const list = [def, ...order.list, ...cards.map(k => k.id)].filter((x, i, a) => x && a.indexOf(x) === i && cards.some(k => k.id === x));
    if (!list.length) throw new Say(Sx('SayThisSpaceHasNoCardYet', "This {space} has no card yet"));
    const tries = (await mench.links(q, { type: K.BillingPayment, intent_in: inv.intent }, 'count(*)::int AS n'))[0].n;
    const note = (state, k, extra) => write(run => add(run, site.id, by, K.BillingPayment, { entity_in: company, intent_in: inv.intent, value: JSON.stringify({ state, amount: inv.amount, currency: inv.currency, card: k ? (k.brand + ' ' + k.last4).trim() : '', ...extra }) }));
    let lastSaid = '';
    for (const pm of list) {
      const k = cards.find(x => x.id === pm);
      try {
        const pi = await st.client.charge({ amount: B.cents(inv.amount, inv.currency), currency: inv.currency, customer: cus.id, pm, description: Sx('SayGenieInvoice20o3', "{Genie} {invoice} {}", inv.month), invoice: inv.tag, once: 'inv-' + inv.intent + '-' + pm + '-' + tries });
        if (pi && pi.status === 'succeeded') { await note('paid', k, { pi: String(pi.id || '') }); log('[billing] invoice ' + inv.intent + ' was paid'); return { ok: true, paid: true, card: k }; }
        lastSaid = Sx('SayTheCardNeedsItsHolderToConfirmThePayment', "The card needs its holder to confirm the payment");
      } catch (e) { lastSaid = e && e.stripe && e.stripe.message ? e.stripe.message : e && e.message ? String(e.message) : ''; if (!(e && e.status === 402)) { await note('failed', k, { said: lastSaid.slice(0, 200) }); throw new Say(lastSaid || Sx('SayStripeCouldNotBeAsked', "{Stripe} could not be asked")); } }
    }
    await note('failed', cards.find(x => x.id === list[list.length - 1]), { said: String(lastSaid).slice(0, 200) });
    log('[billing] invoice ' + inv.intent + ' was not paid: every card was refused');
    return { ok: true, paid: false, said: lastSaid };
  }
  // An invoice paid now, by a member of its company or an administrator. body: { company, invoice: its hashtag, confirmed }
  async function pay(site, me, body) {
    if (!me || me.viaKey) throw new Say(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    if (body.confirmed !== true) throw new Say(Sx('SayAPaymentHasToBeConfirmed', "A payment has to be confirmed"));
    const data = await portfolio.billingOf(me, 15000); if (!data) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMinu71t2', "Your {listings} are still being read. Try again in a minute"));
    const co = mayRead(await companiesOf(me, data), body.company); if (!co) throw new Say(Sx('SayThatIsNotASpaceOfYours', "That is not {a space} of yours"));
    const K = await ids(), inv = (await invoicesOf(K, co.id)).find(i => i.tag.toLowerCase() === String(body.invoice || '').replace(/^#/, '').toLowerCase());
    if (!inv) throw new Say(Sx('SayThatInvoiceWasNotFound', "That {invoice} was not found"));
    if (inv.state === 'paid') return { ok: true, paid: true };
    return charge(site, me.id, K, co.id, inv);
  }
  // Whoever may manage the billing (@MayManageBilling, rights.js): the charging switch, and last month's invoices made now (they are made by themselves at the start of a month). body: { auto: true | false }, { account: the handle of the Stripe connection every company pays into, confirmed } or { make: true }
  async function admin(site, me, body) {
    if (!may(me, 'MayManageBilling') || me.viaKey) throw new pub.Say(refused());
    const K = await ids();
    if (body.auto !== undefined) {
      if (body.auto === true && body.confirmed !== true) throw new Say(Sx('SayTurningAutomaticChargingOnHasToBeConfirmed', "Turning automatic charging on has to be confirmed"));
      await write(async run => {
        for (const l of await mench.links(run, { entity_in: K.GenieBilling, entity_out: K.GenieAutoCharge, type: INCLUDE, alone: true }, 'id')) await add(run, site.id, me.id, VOID, { voids: N(l.id) });
        await add(run, site.id, me.id, INCLUDE, { entity_in: K.GenieBilling, entity_out: K.GenieAutoCharge, num: body.auto === true ? 1 : 0 });
      });
      log('[billing] automatic charging was turned ' + (body.auto === true ? 'on' : 'off') + ' by member ' + me.id);
      return { ok: true, auto: body.auto === true };
    }
    if (body.account !== undefined) {
      const c = (await accounts()).find(x => x.handle.toLowerCase() === String(body.account || '').replace(/^@/, '').toLowerCase()); if (!c || !K.BillingAccount) throw new Say(Sx('SayThatIsNotAStripeAccountYouCanChoose0nlt', "That is not {a Stripe} account you can choose"));
      if (body.confirmed !== true) throw new Say(Sx('SayChoosingTheAccountHasToBeConfirmed', "Choosing the account has to be confirmed"));
      await write(async run => { await mench.takeBack(run, site.id, me.id, (await mench.links(run, { entity_in: K.BillingAccount, type: INCLUDE, entity_out: mench.SOME, alone: true }, 'id')).map(l => l.id)); await add(run, site.id, me.id, INCLUDE, { entity_in: K.BillingAccount, entity_out: c.id }); });
      log('[billing] connection ' + c.id + ' was chosen as the account every company pays into, by member ' + me.id); return { ok: true, account: c.handle };
    }
    if (body.make === true) { const r = await makeFor(site, me, await lastMonth()); return { ok: true, made: r.made }; }
    throw new Say(Sx('SaySayWhatToDo', "Say what to do"));
  }

  // Once an hour: from the first of a month, the month before is invoiced for every company, read as each member who
  // turned Genie on sees it; and where an administrator turned automatic charging on, each new invoice is charged
  let ticking = false, doneFor = '';
  const lastMonth = async () => B.addMonth(zones.monthIn((await zones.now(q)).site, now()), -1);      // the month before this one, by the site's clock
  async function tick(site) {
    const last = await lastMonth(); if (ticking || doneFor === last) return; ticking = true;
    try {
      const K = await ids(), gid = N(await born.idOf(q, 'GenieActivated').catch(() => 0)); if (!K.GenieInvoice || !gid) return;
      const who = (await mench.chains(q, { entity_in: gid, type: INCLUDE, entity_out: mench.SOME }, 'DISTINCT creator')).map(r => N(r.creator));
      const set = await settings(K); let waiting = false;
      for (const id of who) {
        const r = await makeFor(site, { id, admin: admins.has(id) }, last).catch(e => { log('[billing] invoices were not made as member ' + id + ': ' + String(e && e.message).slice(0, 160)); return { made: 0, waiting: true }; });
        if (r.waiting) waiting = true;
        if (set.auto) for (const f of r.fresh || []) { const inv = (await invoicesOf(K, f.company)).find(i => i.intent === f.intent); if (inv) await charge(site, N(await born.idOf(q, 'GenieBilling')), K, f.company, inv).catch(e => log('[billing] invoice ' + f.intent + ' was not charged: ' + String(e && e.message).slice(0, 160))); }
      }
      if (!waiting) doneFor = last;
    } finally { ticking = false; }
  }
  // the menu's number: the invoices of the companies this member reads that are still to be paid, read from the ledger alone
  async function unpaid(me) {
    if (!me) return 0;
    const K = await ids(), cos = [...new Set((await pms.readable(me).catch(() => [])).map(c => N(c.company)).filter(Boolean))];
    let n = 0; for (const co of cos) n += (await invoicesOf(K, co)).filter(i => i.state !== 'paid').length;
    return n;
  }
  // What Genie would have cost over past months, had it been on all along for each property it is on for now. Each
  // property's top-line revenue month by month, the commission on it, and the average a month; every company the member
  // reads; each currency on its own. Nothing is written or charged. query: { from, to } as YYYY-MM (by default the ten
  // months before this one)
  async function would(site, me, query = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const ok = ym => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(ym || ''));
    const to = ok(query.to) ? query.to : await lastMonth(), from = ok(query.from) && query.from <= to ? query.from : B.addMonth(to, -9), months = [];
    for (let m = from; m <= to && months.length < 36; m = B.addMonth(m, 1)) months.push(m);
    const data = await portfolio.billingOf(me, 60000); if (!data) return { ok: true, loading: true };
    const set = await settings(await ids()), rate = B.rateOf(set.rates);
    const props = data.props.filter(p => p.on).map(p => ({ ...p, intervals: [[0, null]] })), of = new Set(props.map(p => p.id)), stays = data.stays.filter(x => of.has(x.prop));
    const rows = new Map(props.map(p => [p.id, { h: p.h, title: p.title, via: p.via, months: {}, income: {}, fee: {} }])), totals = {}, add = (o, c, v) => { o[c] = Math.round(((o[c] || 0) + v) * 100) / 100; };
    for (const ym of months) {
      const m = B.month(props, stays, ym, { now: now(), open: true, rates: set.rates });
      for (const p of m.props) { const r = rows.get(p.id); for (const [c, v] of Object.entries(p.income)) { r.months[ym] = { ...(r.months[ym] || {}), [c]: v }; add(r.income, c, v); add(r.fee, c, p.fee[c] || 0); } }
    }
    const n = months.length, out = [...rows.values()].map(r => ({ ...r, perMonth: Object.fromEntries(Object.entries(r.fee).map(([c, v]) => [c, Math.round(v / n * 100) / 100])) }))
      .sort((a, b) => Object.values(b.income).reduce((x, y) => x + y, 0) - Object.values(a.income).reduce((x, y) => x + y, 0));
    for (const r of out) for (const c of Object.keys(r.income)) { const t = totals[c] || (totals[c] = { income: 0, fee: 0, props: 0 }); add(t, 'income', r.income[c]); add(t, 'fee', r.fee[c]); t.props++; }
    for (const t of Object.values(totals)) t.perMonth = Math.round(t.fee / n * 100) / 100;
    return { ok: true, from, to, months, rate, props: out, totals, listings: props.length };
  }
  return { overview, would, cardStart, cardDone, card, pay, admin, tick, makeFor, charge, unpaid };
};
