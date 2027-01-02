// App 5733853 on mench.com: Billing (@GenieBilling): what each company Genie works for owes, the cards it is charged to, its
// invoices, as PDF files too, and what was paid. The arithmetic is apps/5733853.billing.js; an invoice drawn as a PDF,
// apps/5733853.pdf.js; the properties and their stays are apps/3900176.js (billingOf); Stripe is apps/20326.js, reached through
// the Stripe connection an administrator made in Connectors.
//
//   who is billed      a company: the entity a connection imports for (apps/3900164.js), which becomes a space. Its members (those
//                      who read its connections) see its billing and may add, order and remove its cards and pay it
//   Stripe             the account every company is a customer of is the Stripe connection whoever manages the billing chose
//                      for it, one an administrator made (@BillingAccount). No other is ever charged through: an account
//                      may be connected to read what guests paid (Payout Monitor), and that money is another business's.
//                      Without one, Billing shows what is owed and asks for Stripe to be connected; cards wait
//   a card             is entered on Stripe's own page and kept there. Mench holds the order the cards are tried in
//                      (@BillingCards: the default first, then the backups) and the id of the company's customer
//                      (@StripeCustomer): each says so of the company (listed.js), its number the Stripe connection, and both are
//                      private values
//   an invoice         an intent written by Billing at the start of a month for the month before, one a currency,
//                      limited to its company: what it owes and why, property by property. A month begins and ends by the
//                      clock of the company (zones.js). It references @GenieInvoice
//                      with "CAD 19.50" and @GenieInvoiceMonth with "2026-11". A fee below the least Stripe charges is not invoiced. Its PDF (file) is
//                      that intent drawn as a page, with what the company and Genie wrote to stand beside their names
//                      (@BillingDetails), and what was paid
//   a charge           tries the default card, then each backup, until one is taken; each try is sent once (Stripe keeps
//                      the key) and puts the invoice on the list @BillingPayment, whose value says what came of it (@BillingPaymentPaid
//                      or @BillingPaymentRefused), and right after it on a list for each thing there is to say of that try: the card
//                      (@BillingPaymentCard), its number at Stripe (@BillingPaymentAtStripe), or why it was refused (@BillingPaymentSaid). How
//                      much it was is what the invoice says. Before one is made Stripe is asked whether that invoice was paid already, should an answer
//                      have been lost on its way
//   when               a member of the company presses Pay now; or by itself, as soon as the invoice is made (due), for a
//                      company that turned automatic billing on (@AutomaticBilling), once whoever manages the billing
//                      turned charging by itself on for all of them (@GenieAutoCharge). Both are off until somebody does, and only
//                      what was invoiced since is charged by itself. One whose cards were all refused is tried again some days
//                      later (@DaysUntilChargedAgain), a few times
'use strict';
const mench = require('../interactions');
const together = require('../together');
const { INCLUDE, REMOVAL, INCLUDES_ANY, LISTED_INTENT: LISTED } = require('../ids');
const listOrder = require('../listorder');
const Sx = require('../say');
const B = require('./5733853.billing'), skills = require('../skills'), drawn = require('./5733853.pdf');
const MAY = require('../numbers')({ details: 'CharactersOfBillingDetails', again: 'DaysUntilChargedAgain' });
const born = require('../born'), { may, refused } = require('../rights');
const zones = require('../zones'), spaces = require('../spaces'), CAME = require('../named')({ paid: 'BillingPaymentPaid', failed: 'BillingPaymentRefused' });      // CAME: what came of a try to charge

module.exports = ({ pool, q, pub, pms, portfolio, can = async () => false, unbilled = async () => false, log = () => {}, moved = () => {}, now = Date.now }) => {
  const { Say } = pub, N = Number;
  const HANDLES = ['GenieBilling', 'BillingAccount', 'GenieAutoCharge', 'AutomaticBilling', 'BillingDetails', 'GenieInvoice', 'GenieInvoiceMonth', 'StripeCustomer', 'BillingCards', 'BillingPayment', 'BillingPaymentCard', 'BillingPaymentAtStripe', 'BillingPaymentSaid', 'GenieCommissionRate', 'GeniePackages', 'ListingsAPackageBeginsAt', 'PackagesForAPMSOfOnesOwn'], FACTS = { BillingPaymentCard: 'card', BillingPaymentAtStripe: 'pi', BillingPaymentSaid: 'said' };
  const ids = async () => { const got = await born.idsOf(q, HANDLES); const K = {}; for (const h of HANDLES) K[h] = N(got[h.toLowerCase()]) || 0; return K; };
  const add = async (run, site, by, type, slots) => await mench.write(run, site, by, type, { entity_in: slots.entity_in || null, entity_out: slots.entity_out || null, intent_in: slots.intent_in || null, num: slots.num, value: slots.value, replaces: slots.replaces || null });
  const write = async work => { const out = await together(pool, work);
  moved(); return out; };

  // The settings on Mench. What Genie costs, as Mench said it at a moment (`rates`, asked with when): each package (@GeniePackages, in its order) with what @GenieCommissionRate said of it then, how many listings
  // it begins at (@ListingsAPackageBeginsAt says so of it) and whether it is for a PMS of one's own (it stands under @PackagesForAPMSOfOnesOwn); and, from before there were packages, the one rate that placed
  // @GenieCommissionRate with a value. It is read from all that ever happened, so a month that is over is worked out as Mench said when it ended, and a rate somebody changes holds from the month that is going on.
  // And the switch, by the number of its link under @GenieBilling
  const ENDED = '(SELECT v.time FROM mench.interactions v WHERE v.replaces = c.id ORDER BY v.id LIMIT 1) AS ended', SAID = 'c.id, c.entity_in, c.entity_out, c.value, c.time, ' + ENDED, ms = t => new Date(t).getTime();
  async function settings(K) {
    const [on] = K.GenieBilling ? await mench.links(q, { with: { c: 'id' }, entity_in: K.GenieBilling, entity_type: INCLUDE, entity_out: K.GenieAutoCharge, alone: true }, 'l.num, c.time', 'l.id DESC', 1) : [];
    const packs = K.GeniePackages ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: K.GeniePackages, entity_type: INCLUDE, alone: true }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`, listOrder.UNDER('l')) : [], its = packs.map(p => N(p.id));
    const fields = [K.GenieCommissionRate, K.ListingsAPackageBeginsAt].filter(Boolean), [told, one, needs] = await Promise.all([
      its.length && fields.length ? mench.interactions(q, { entity_in: fields, entity_out: its, entity_type: INCLUDE, alone: true }, SAID, 'c.id') : [],
      K.GenieCommissionRate ? mench.interactions(q, { entity_out: K.GenieCommissionRate, entity_type: INCLUDE, alone: true }, SAID, 'c.id') : [],      // (the newest link that placed it with a value: under Talk To Genie, whatever that site is called)
      its.length && K.PackagesForAPMSOfOnesOwn ? mench.links(q, { entity_in: K.PackagesForAPMSOfOnesOwn, entity_out: its, entity_type: INCLUDE, alone: true }, 'entity_out') : []]);
    const own = new Set(needs.map(l => N(l.entity_out))), stood = at => r => String(r.value || '').trim() && ms(r.time) <= at && (!r.ended || ms(r.ended) > at), last = (rows, at) => rows.filter(stood(at)).pop();
    const rates = (at = now()) => { const said = (field, id) => last(told.filter(r => N(r.entity_in) === field && N(r.entity_out) === id), at), flat = last(one, at);
      return { one: flat ? B.percentOf(flat.value) : null, packages: packs.map(p => { const r = said(K.GenieCommissionRate, N(p.id)), rate = r ? B.percentOf(r.value) : null, from = said(K.ListingsAPackageBeginsAt, N(p.id));
        return rate === null ? null : { h: p.handle, name: p.name, rate, from: from ? Math.max(0, Math.floor(parseFloat(String(from.value).replace(/[^0-9.]/g, '')) || 0)) : 0, pms: own.has(N(p.id)) }; }).filter(Boolean) }; };
    return { rates, auto: !!on && N(on.num) === 1, since: on ? Date.parse(on.time) : 0 };
  }
  // ...as it stood when that month ended where the company works, or stands now while it is not over
  const ratesIn = (set, ym, zone) => set.rates(Math.min(B.bounds(ym, zone)[1] - 1, now()));
  /** The packages of today, for whoever shows what Genie costs (apps/7970506.js): [{ h, name, rate, from, pms }] */
  const packages = async () => (await settings(await ids())).rates().packages;
  // what a company chose or wrote for itself: the newest Include from that field to it (@AutomaticBilling, @BillingDetails), and since when it stands
  const said = async (field, of) => (field && of ? (await mench.links(q, { with: { c: 'id' }, entity_in: field, entity_out: of, entity_type: INCLUDE, alone: true }, 'l.id, l.value, c.time', 'l.id DESC', 1))[0] : null) || null;
  // the Stripe accounts that could be charged through, and the one that is, with a way to ask it: null while none is chosen
  const accounts = async () => { const out = []; for (const c of (await pms.ofApp('Stripe').catch(() => [])).filter(c => c.company)) if (await can(N(c.creator))) out.push(c); return out; };      // (made by whoever may manage the billing: rights.js)
  async function stripe(K) {
    const [l] = K.BillingAccount ? await mench.links(q, { entity_in: K.BillingAccount, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'entity_out', 'id + 0 DESC', 1) : [], conn = l ? (await accounts()).find(c => N(c.id) === N(l.entity_out)) : null; if (!conn) return null;
    try { const client = await pms.clientFor(conn.id); return { conn, client }; } catch (e) { return { conn, client: null, why: e instanceof Say ? e.message : Sx('SayItCouldNotBeOpened', "It could not be opened") }; }
  }
  const lastOf = async (sql, args) => (await q(sql, args)).pop() || null;
  const saidOf = (what, company, sc) => mench.links(lastOf, { entity_type: INCLUDE, entity_in: what, alone: true, entity_out: company, num: sc }, 'l.id, l.value', 'l.id');
  const customerOf = async (K, company, sc) => { const r = await saidOf(K.StripeCustomer, company, sc); return r ? { link: N(r.id), id: String(r.value || '') } : null; };
  // the cards in the order they are charged: a link for each, the first written first, its value the id Stripe gave the card
  const orderOf = async (K, company, sc) => { const rows = await mench.links(q, { entity_type: INCLUDE, entity_in: K.BillingCards, alone: true, entity_out: company, num: sc }, 'l.id, l.value', 'l.id'); return { links: rows.map(r => N(r.id)), list: rows.map(r => String(r.value || '')).filter(Boolean) }; };
  const setOrder = (site, me, K, company, sc, had, list) => write(async run => { await mench.takeBack(run, site, me.id, had.links); await mench.writeAll(run, site, me.id, list.map(value => ({ type: INCLUDE, entity_in: K.BillingCards, entity_out: company, num: sc, value }))); });

  const COMPANY = `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`, cleanOf = h => String(h || '').replace(/^[@#]/, '');
  // The companies whose bill a member sees, by their numbers: those they run, those they are in, where they were given the key action @MayPayGenieBill (rights.js), and those a connection of theirs imports for (apps/3900176.js, billed; billingOf goes by the same)
  const billed = async me => require('./3900176').billed(await pms.readable(me).catch(() => []), await spaces.of(me), me);
  // ...each by its entity, of what was read for them
  async function companiesOf(me, data) {
    const list = data.companies.length ? await mench.entities(q, { id: data.companies }, COMPANY, 'id') : [];
    return list.map(u => ({ id: N(u.id), handle: u.handle, name: u.name, cover: u.cover }));
  }
  const mayRead = (companies, handle) => companies.find(c => c.handle.toLowerCase() === cleanOf(handle).toLowerCase()) || null;

  // The invoices of a company, newest first, each with what was paid: [{ intent, tag, month, currency, amount, state, paid, card, said, tries, last }]
  async function invoicesOf(K, company) {
    if (!K.GenieInvoice) return [];
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: K.GenieInvoice, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: 'EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = l.intent_in AND k.entity_in = :company AND k.entity_out IS NULL AND k.intent_out IS NULL)', given: { company, month: K.GenieInvoiceMonth } }, 'l.intent_in AS intent, l.value, p.hashtag, (SELECT c.time FROM mench.interactions c WHERE c.id = l.intent_in) AS made, (SELECT m.value FROM mench.active_links m WHERE m.intent_in = l.intent_in AND m.entity_in = :month AND m.entity_out IS NULL AND m.intent_out IS NULL ORDER BY m.id LIMIT 1) AS month', 'l.intent_in DESC');
    // every try, in its order, with what stands right after it
    const tries = new Map(), of = new Map([[K.BillingPayment, 'state'], ...Object.entries(FACTS).map(([h, k]) => [K[h], k])]);
    for (const l of rows.length ? await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: [...of.keys()].filter(Boolean), intent_in: rows.map(r => r.intent) }, 'l.intent_in, l.entity_out, l.value, c.time', 'l.id') : []) {
      const list = tries.get(N(l.intent_in)) || [], what = of.get(N(l.entity_out)); if (what === 'state') { list.push({ state: CAME.of(l.value), at: l.time }); tries.set(N(l.intent_in), list); } else if (list.length) list[list.length - 1][what] = String(l.value || ''); }
    return rows.map(r => {
      const [currency, amount] = String(r.value || '').trim().split(/\s+/), mine = tries.get(N(r.intent)) || [];
      const paid = mine.find(x => x.state === 'paid'), last = mine[mine.length - 1];
      return { intent: N(r.intent), tag: r.hashtag, month: r.month || '', currency: currency || '', amount: N(amount) || 0, made: r.made, state: paid ? 'paid' : last ? 'failed' : 'unpaid', paid: paid ? paid.at : null, card: (paid || last || {}).card || '', said: !paid && last ? last.said || '' : '', tries: mine.length, last: last ? last.at : null };
    });
  }

  // What a member sees: their companies, the one that owes the most first, and for the one chosen its cards, its invoices, the three months and its properties. A company with
  // nothing to bill is left out where another has something. Whoever manages the billing opens any company that was invoiced: its invoices alone, not what its listings earn
  const sumOf = o => Object.values(o).reduce((sum, v) => sum + v, 0);
  async function overview(site, me, query = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const data = await portfolio.billingOf(me);
    if (!data) return { ok: true, loading: true };
    const K = await ids(), set = await settings(K), all = await companiesOf(me, data), admin = may(me, 'MayManageBilling'), Z = await zones.now(q), books = [];
    for (const c of all) {
      const props = data.props.filter(p => p.company === c.id), own = new Set(props.map(p => p.id)), stays = data.stays.filter(x => own.has(x.prop)), zone = Z.of(c.id), ym = zones.monthIn(zone, now()), invoices = await invoicesOf(K, c.id);
      const months = [B.addMonth(ym, -1), ym, B.addMonth(ym, 1)].map((m, i) => ({ ...B.month(props, stays, m, { now: now(), open: i > 0, rates: ratesIn(set, m, zone), zone }), when: ['last', 'this', 'next'][i], name: B.nameOf(m) }));
      books.push({ c, props, months, invoices, next: B.addMonth(ym, 1) + '-01', owes: sumOf(Object.fromEntries(Object.entries(months[1].totals).map(([k, t]) => [k, t.fee]))) + invoices.reduce((sum, i) => sum + (i.state === 'paid' ? 0 : i.amount), 0) });
    }
    const asked = mayRead(all, query.company), some = books.filter(b => b.props.length || b.invoices.length || b.c === asked), shown = (some.length ? some : books).sort((a, b) => b.owes - a.owes);
    const [other] = admin && query.company && !asked ? await mench.entities(q, { named: cleanOf(query.company) }, COMPANY) : [], theirs = other ? await invoicesOf(K, N(other.id)) : [];
    const book = theirs.length ? { c: { ...other, id: N(other.id) }, invoices: theirs, away: true } : shown.find(b => b.c === asked) || shown[0], co = book && book.c;
    const st = await stripe(K), sc = st && st.conn ? st.conn.id : 0, words = async of => ((await said(K.BillingDetails, of)) || {}).value || '';
    const out = { ok: true, companies: shown.map(b => b.c), closed: (!shown.length && data.closed > 0) || undefined, company: co || null, rates: { commission: book && book.months ? book.months[1].package.rate || null : null }, packages: set.rates().packages, how: { says: B.formula(), at: skills.at(B.HOW) }, admin: admin || undefined, auto: set.auto, months: [], props: [], cards: [], invoices: [],
      stripe: st ? { ready: !!st.client, mode: st.client ? st.client.mode : '', why: st.why || undefined, name: st.conn.name } : null,
      accounts: admin ? (await accounts()).map(c => ({ h: c.handle, name: c.name, on: c.id === sc || undefined })) : undefined, ours: admin ? await words(K.GenieBilling) : undefined, everyone: admin ? await everyone(K) : undefined };
    if (!co) return out;
    out.invoices = book.invoices.map(({ intent, last, ...x }) => ({ ...x, no: intent }));
    if (book.away) return { ...out, away: true };
    out.next = book.next; out.details = await words(co.id); out.automatic = ((await said(K.AutomaticBilling, co.id)) || {}).time || '';
    // each property: how it is reached, its rate, since when Genie is on, and this month
    const thisMonth = book.months[1], row = id => thisMonth.props.find(p => p.id === id);
    out.months = book.months.map(m => ({ month: m.month, name: m.name, when: m.when, totals: m.totals, props: m.props.length, rate: m.package.rate, pack: m.package.h })); out.package = thisMonth.package;
    const owing = new Set(book.months.flatMap(m => m.props.filter(x => sumOf(x.fee) >= 0.005).map(x => x.id)));
    out.props = book.props.filter(p => p.on || owing.has(p.id))      // one on for a few minutes and off again, owing nothing in any of the three months, is not listed
      .map(p => { const r = row(p.id); return { h: p.h, title: p.title, kind: p.kind, rate: thisMonth.package.rate, via: p.via, multi: p.multi || undefined, on: p.on, since: p.intervals.length ? new Date(p.intervals[p.intervals.length - 1][0]).toISOString() : '', share: r ? Math.round(r.share * 1000) / 1000 : 0, income: r ? r.income : {}, fee: r ? r.fee : {} }; })
      .sort((a, b) => (b.on ? 1 : 0) - (a.on ? 1 : 0) || listOrder.titles(a.title, b.title));
    // its cards, as Stripe holds them, in the order they are tried
    const cus = st && st.client ? await customerOf(K, co.id, sc) : null;
    if (cus && cus.id) try {
      const [cards, c] = await Promise.all([st.client.cards(cus.id), st.client.customer(cus.id)]), order = await orderOf(K, co.id, sc), def = c && c.invoice_settings ? String(c.invoice_settings.default_payment_method || '') : '';
      const rank = id => { const i = order.list.indexOf(id); return id === def ? -1 : i < 0 ? 999 : i; };
      out.cards = cards.sort((a, b) => rank(a.id) - rank(b.id)).map((k, i) => ({ ...k, default: i === 0 }));
    } catch (e) { out.cardsWhy = e && e.message ? String(e.message).slice(0, 200) : Sx('SayStripeCouldNotBeAskedForTheCards', "{Stripe} could not be asked for the cards"); }
    return out;
  }
  /** For Monthly Report (apps/7966592.js): what Genie costs of what a home brings in that month: (the numbers of its listing and of the multi-unit it is in, an income of it) → the fee. null while the listings are being read, and where it costs nothing yet: a month counts from the first that began
      with Genie on for a listing of the same company @param {any} me @param {string} ym */
  async function feesIn(me, ym) {
    const data = await portfolio.billingOf(me, 4000, true); if (!data || !data.props.length) return null; const set = await settings(await ids()), Z = await zones.now(q), at = now(), parts = new Map();
    for (const c of new Set(data.props.map(p => p.company))) {
      const zone = Z.of(c), its = data.props.filter(p => p.company === c), [began] = B.bounds(ym, zone); if (!its.some(p => p.intervals.some(([a, b]) => a <= began && (b === null || b > began)))) continue;
      const rate = B.packageOf(its, ym, { now: at, zone, rates: ratesIn(set, ym, zone) }).rate; if (!rate) continue;
      for (const p of its) parts.set(p.id, [B.share(p.intervals, ym, { now: at, open: ym >= zones.monthIn(zone, at), zone }), rate]);
    }
    return parts.size ? (of, income) => { const part = of.map(id => parts.get(id)).find(v => v !== undefined); return part ? B.feeOn(income, part[0], part[1]) : 0; } : null;
  }
  // for whoever may manage the billing: every company whose invoices are on Mench, with what is unpaid
  async function everyone(K) {
    if (!K.GenieInvoice) return [];
    const rows = await mench.links(q, { with: { l2: { on: { intent_in: 'intent_in' }, entity_out: mench.NONE, intent_out: mench.NONE, entity_type: INCLUDES_ANY } }, entity_in: K.GenieInvoice, intent_in: mench.SOME, entity_out: mench.NONE }, 'DISTINCT l2.entity_in AS company');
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
      await write(run => add(run, site.id, me.id, INCLUDE, { entity_in: K.StripeCustomer, entity_out: co.id, num: sc, value: String(made.id) }));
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
    return { ok: true, automatic: !!(await said(K.AutomaticBilling, co.id)) };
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
  // Automatic billing, which a company turns on and off for itself (on is asked once more). body: { company, on, confirmed }
  async function automatic(site, me, body) {
    const on = body.on === true, { co, st, K } = await asMember(me, body.company, on), had = await said(K.AutomaticBilling, co.id);
    if (on) {
      if (body.confirmed !== true) throw new Say(Sx('SayTurningAutomaticBillingOnHasToBeConfirmed', "Turning automatic billing on has to be confirmed"));
      const cus = await customerOf(K, co.id, st.conn.id); if (!cus || !(await st.client.cards(cus.id)).length) throw new Say(Sx('SayAddACardFirst', "Add a card first"));
    }
    if (on !== !!had) { await write(run => on ? add(run, site.id, me.id, INCLUDE, { entity_in: K.AutomaticBilling, entity_out: co.id }) : mench.takeBack(run, site.id, me.id, [N(had.id)])); log('[billing] automatic billing of company ' + co.id + ' was turned ' + (on ? 'on' : 'off') + ' by member ' + me.id); }
    return { ok: true, on };
  }
  // What stands beside a name on the invoices, an address or a tax number: a company's own, and Genie's for whoever manages the billing. body: { company, or none for Genie, text }
  async function details(site, me, body) {
    if (!body.company && (!may(me, 'MayManageBilling') || me.viaKey)) throw new pub.Say(refused());
    const K = await ids(), of = body.company ? (await asMember(me, body.company, false)).co.id : K.GenieBilling, had = await said(K.BillingDetails, of);
    const text = String(body.text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).join('\n'); if (text.length > MAY.details) throw new Say(Sx('SayThatIsTooLongCharactersAtMost2jtm', "That is too long: {} characters at most", MAY.details));
    if (text !== (had ? had.value : '')) await write(run => text ? add(run, site.id, me.id, INCLUDE, { entity_in: K.BillingDetails, entity_out: of, value: text, replaces: had && N(had.id) }) : mench.takeBack(run, site.id, me.id, [N(had.id)]));
    return { ok: true };
  }
  async function asMember(me, handle, charges = true) {      // `charges`: what is asked for needs Stripe
    if (!me || me.viaKey) throw new Say(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    const data = await portfolio.billingOf(me, 15000); if (!data) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMinu71t2', "Your {listings} are still being read. Try again in a minute"));
    const co = mayRead(await companiesOf(me, data), handle); if (!co) throw new Say(Sx('SayThatIsNotASpaceOfYours', "That is not {a space} of yours"));
    const K = await ids(), st = charges ? await stripe(K) : null; if (charges && (!st || !st.client)) throw new Say(Sx('SayGenieBillingIsNotConnectedToStripeYet6zu0', "{Genie Billing} is not connected to {Stripe} yet"));
    return { co, st, K, data };
  }

  // A month's invoices, for every company whose properties earned: one a currency, written once. by: the member whose view is read. None for an account whose homes are made up (unbilled): what Genie would cost is shown there, and nobody owes it
  async function makeFor(site, by, ym) {
    if (await unbilled(by.id)) return { made: 0 };
    const data = await portfolio.billingOf(by, 180000, true); if (!data) return { made: 0, waiting: true };
    const K = await ids(), set = await settings(K), writer = N(await born.idOf(q, 'GenieBilling')); if (!K.GenieInvoice || !K.GenieInvoiceMonth || !writer) return { made: 0 };
    let made = 0, waiting = false; const z = await zones.now(q);
    for (const company of data.companies) {
      const props = data.props.filter(p => p.company === company), zone = z.of(company); if (!props.length) continue;
      if (zones.monthIn(zone, now()) <= ym) { waiting = true; continue; }      // that month is not over yet where the company works: asked again in an hour
      const m = B.month(props, data.stays.filter(s => props.some(p => p.id === s.prop)), ym, { now: now(), open: false, rates: ratesIn(set, ym, zone), zone }), had = await invoicesOf(K, company);
      const [u] = await mench.entities(q, { id: company }, `handle, coalesce(nullif(name, ''), handle) AS name`); if (!u) continue;
      for (const [currency, total] of Object.entries(m.totals)) {
        if (total.fee < B.LEAST || had.some(i => i.month === ym && i.currency === currency)) continue;
        const text = B.invoiceText({ company: u.name, ym, currency, total, zone, pack: m.package }, m.props) + '\n\n@' + K.GenieInvoice + ' ' + currency + ' ' + total.fee.toFixed(2) + '\n@' + K.GenieInvoiceMonth + ' ' + ym + '\n;@' + company;
        if (!pub.isLimited(await pub.parse(q, text))) throw new Error('an invoice would not have been limited to its company');      // never written in the open
        await pub.publish(pool, q, { site, me: { id: writer, admin: false }, text, trusted: true }); made++;
        log('[billing] the ' + ym + ' invoice in ' + currency + ' was made for company ' + company);
      }
    }
    return { made, waiting };
  }
  // An invoice charged: the default card, then each backup, until one is taken. by: whoever charges it
  async function charge(site, by, K, company, inv) {
    const st = await stripe(K); if (!st || !st.client) throw new Say(Sx('SayGenieBillingIsNotConnectedToStripeYet6zu0', "{Genie Billing} is not connected to {Stripe} yet"));
    const sc = st.conn.id, cus = await customerOf(K, company, sc); if (!cus) throw new Say(Sx('SayThisSpaceHasNoCardYet', "This {space} has no card yet"));
    const cards = await st.client.cards(cus.id), c = await st.client.customer(cus.id), def = c && c.invoice_settings ? String(c.invoice_settings.default_payment_method || '') : '', order = await orderOf(K, company, sc);
    const list = [def, ...order.list, ...cards.map(k => k.id)].filter((x, i, a) => x && a.indexOf(x) === i && cards.some(k => k.id === x));
    if (!list.length) throw new Say(Sx('SayThisSpaceHasNoCardYet', "This {space} has no card yet"));
    const tries = (await mench.links(q, { entity_type: LISTED, entity_out: K.BillingPayment, intent_in: inv.intent }, 'count(*)::int AS n'))[0].n;
    const note = (state, k, more = {}) => write(async run => { const say = (list, value) => add(run, site.id, by, LISTED, { entity_in: company, entity_out: list, intent_in: inv.intent, value }), facts = { card: k ? (k.brand + ' ' + k.last4).trim() : '', ...more };
      await say(K.BillingPayment, CAME[state]); for (const [h, what] of Object.entries(FACTS)) if (K[h] && facts[what]) await say(K[h], facts[what]); });
    // paid already, and the answer was lost on its way: Stripe knows it, and nothing is charged a second time
    const before = await st.client.paymentOf(cus.id, String(inv.intent), Math.floor(Date.parse(inv.made) / 1000) - 86400);
    if (before) { const k = cards.find(x => x.id === String(before.payment_method || '')); await note('paid', k, { pi: String(before.id) }); log('[billing] invoice ' + inv.intent + ' had been paid already'); return { ok: true, paid: true, card: k }; }
    let lastSaid = '';
    for (const pm of list) {
      const k = cards.find(x => x.id === pm);
      try {
        const pi = await st.client.charge({ amount: B.cents(inv.amount, inv.currency), currency: inv.currency, customer: cus.id, pm, description: Sx('SayGenieInvoice20o3', "{Genie} {invoice} {}", inv.month), invoice: inv.intent, once: 'inv-' + inv.intent + '-' + pm + '-' + tries });
        if (pi && pi.status === 'succeeded') { await note('paid', k, { pi: String(pi.id || '') }); log('[billing] invoice ' + inv.intent + ' was paid'); return { ok: true, paid: true, card: k }; }
        lastSaid = Sx('SayTheCardNeedsItsHolderToConfirmThePayment', "The card needs its holder to confirm the payment");
      } catch (e) { lastSaid = e && e.stripe && e.stripe.message ? e.stripe.message : e && e.message ? String(e.message) : ''; if (!(e && e.status === 402)) { await note('failed', k, { said: lastSaid.slice(0, 200) }); throw new Say(lastSaid || Sx('SayStripeCouldNotBeAsked', "{Stripe} could not be asked")); } }
    }
    await note('failed', cards.find(x => x.id === list[list.length - 1]), { said: String(lastSaid).slice(0, 200) });
    log('[billing] invoice ' + inv.intent + ' was not paid: every card was refused');
    return { ok: true, paid: false, said: lastSaid };
  }
  // An invoice paid now, by a member of its company or whoever may manage the billing. body: { company, invoice: its hashtag, confirmed }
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
  // An invoice as a PDF, for whoever sees the bill of its company and whoever manages the billing: what its intent says, drawn as a page, and what was paid. query: { company, invoice: its hashtag }
  async function file(site, me, query = {}) {
    const [co] = await mench.entities(q, { named: cleanOf(query.company) }, COMPANY), reads = co && (may(me, 'MayManageBilling') || (await billed(me)).has(N(co.id)));
    const K = await ids(), inv = reads ? (await invoicesOf(K, N(co.id))).find(i => i.tag.toLowerCase() === cleanOf(query.invoice).toLowerCase()) : null; if (!inv) return null;
    const [p] = await mench.intents(q, { id: inv.intent }, 'body'), lines = B.linesOf(p.body), zone = (await zones.now(q)).of(N(co.id)), much = v => B.money(v, inv.currency), paid = inv.state === 'paid', seller = Sx('SayTalkToGenie6pqx', "{Talk To Genie}"), month = B.nameOf(inv.month);
    const day = t => new Intl.DateTimeFormat('en-US', { timeZone: zone, dateStyle: 'long' }).format(new Date(t)), words = async of => String(((await said(K.BillingDetails, of)) || {}).value || '').split('\n').filter(Boolean);
    const period = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', dateStyle: 'long' }).formatRange(new Date(inv.month + '-01'), new Date(inv.month + '-' + B.daysIn(inv.month)));
    return { type: 'application/pdf', name: [seller, inv.month, inv.currency].join('-').replace(/[^A-Za-z0-9-]+/g, '-') + '.pdf', file: drawn.invoice({
      title: Sx('SayInvoice', "{Invoice}"), seller, facts: [[Sx('SayInvoiceNumber', "{Invoice} number"), String(inv.intent)], [Sx('SayDateOfIssue', "Date of issue"), day(inv.made)], [Sx('SayPeriod', "Period"), period]],
      from: { head: Sx('SayFrom', "From"), name: seller, lines: await words(K.GenieBilling) }, to: { head: Sx('SayBillTo', "Bill to"), name: co.name, lines: await words(N(co.id)) },
      headline: paid ? Sx('SayPaidOn4qbv', "{} paid on {}", much(inv.amount), day(inv.paid)) : Sx('SayDue5vfz', "{} due", much(inv.amount)), about: String(p.body || '').split('\n')[1] || month,
      columns: [Sx('SayListing', "{Listing}"), Sx('SayIncomeBeforeTaxes', "Income before taxes"), Sx('SayGenieOn', "{Genie} on"), Sx('SayRate', "Rate"), Sx('SayAmount', "Amount")], rows: lines.length ? lines.map(l => [l.name, l.income, l.share, l.rate, l.fee]) : [[month, '', '', '', much(inv.amount)]],
      sums: [[Sx('SayTotal', "Total"), much(inv.amount)], ...(paid ? [[Sx('SayPaid', "Paid"), '-' + much(inv.amount)]] : []), [Sx('SayAmountDue', "Amount due"), much(paid ? 0 : inv.amount)]],
      paid: paid ? [inv.card ? Sx('SayPaidWithOn0kqz', "Paid with {} on {}.", cardOf(inv.card), day(inv.paid)) : Sx('SayPaidOn0b03', "Paid on {}.", day(inv.paid))] : [], foot: site.host + '/' + inv.intent, page: (i, of) => Sx('SayPageOf3lh9', "Page {} of {}", i, of) }) };
  }
  const cardOf = card => { const [, brand, last4] = /^(.*?)\s*(\d{4})?$/.exec(String(card)); return (brand.charAt(0).toUpperCase() + brand.slice(1) + (last4 ? ' •••• ' + last4 : '')).trim(); };
  // Whoever may manage the billing (@MayManageBilling, rights.js): the charging switch, and last month's invoices made now (they are made by themselves at the start of a month). body: { auto: true | false }, { account: the handle of the Stripe connection every company pays into, confirmed } or { make: true }
  async function admin(site, me, body) {
    if (!may(me, 'MayManageBilling') || me.viaKey) throw new pub.Say(refused());
    const K = await ids();
    if (body.auto !== undefined) {
      if (body.auto === true && body.confirmed !== true) throw new Say(Sx('SayTurningAutomaticChargingOnHasToBeConfirmed', "Turning automatic charging on has to be confirmed"));
      await write(async run => {
        for (const l of await mench.links(run, { entity_in: K.GenieBilling, entity_out: K.GenieAutoCharge, entity_type: INCLUDE, alone: true }, 'id')) await add(run, site.id, me.id, REMOVAL, { replaces: N(l.id) });
        await add(run, site.id, me.id, INCLUDE, { entity_in: K.GenieBilling, entity_out: K.GenieAutoCharge, num: body.auto === true ? 1 : 0 });
      });
      log('[billing] automatic charging was turned ' + (body.auto === true ? 'on' : 'off') + ' by member ' + me.id);
      return { ok: true, auto: body.auto === true };
    }
    if (body.account !== undefined) {
      const c = (await accounts()).find(x => x.handle.toLowerCase() === String(body.account || '').replace(/^@/, '').toLowerCase()); if (!c || !K.BillingAccount) throw new Say(Sx('SayThatIsNotAStripeAccountYouCanChoose0nlt', "That is not {a Stripe} account you can choose"));
      if (body.confirmed !== true) throw new Say(Sx('SayChoosingTheAccountHasToBeConfirmed', "Choosing the account has to be confirmed"));
      await write(async run => { await mench.takeBack(run, site.id, me.id, (await mench.links(run, { entity_in: K.BillingAccount, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'id')).map(l => l.id)); await add(run, site.id, me.id, INCLUDE, { entity_in: K.BillingAccount, entity_out: c.id }); });
      log('[billing] connection ' + c.id + ' was chosen as the account every company pays into, by member ' + me.id); return { ok: true, account: c.handle };
    }
    if (body.make === true) { const r = await makeFor(site, me, await lastMonth()); return { ok: true, made: r.made }; }
    throw new Say(Sx('SaySayWhatToDo', "Say what to do"));
  }

  // Once an hour: from the first of a month, the month before is invoiced for every company, read as each member who
  // turned Genie on sees it; and what is to be charged by itself is charged
  let ticking = false, doneFor = '';
  const lastMonth = async () => B.addMonth(zones.monthIn((await zones.now(q)).site, now()), -1);      // the month before this one, by the site's clock
  async function tick(site) {
    if (ticking) return; ticking = true;
    try {
      const last = await lastMonth(), K = await ids(), gid = doneFor === last || !K.GenieInvoice ? 0 : N(await born.idOf(q, 'GenieActivated').catch(() => 0));
      if (gid) {
        const who = (await mench.interactions(q, { entity_in: gid, entity_type: INCLUDE, entity_out: mench.SOME }, 'DISTINCT entity_creator AS creator')).map(r => N(r.creator)); let waiting = false;
        for (const id of who) if ((await makeFor(site, { id }, last).catch(e => { log('[billing] invoices were not made as member ' + id + ': ' + String(e && e.message).slice(0, 160)); return { waiting: true }; })).waiting) waiting = true;
        if (!waiting) doneFor = last;
      }
      await due(site, K, await settings(K));
    } finally { ticking = false; }
  }
  // What is still to be paid, charged by itself: of each company that turned automatic billing on, once that is on for all of them, and only what was invoiced since both were. One that
  // every card refused is tried again so many days after, as often as @DaysUntilChargedAgain says ("3, 5, 7": three times more)
  async function due(site, K, set) {
    if (!set.auto || !K.AutomaticBilling || !K.GenieInvoice) return;
    const waits = [].concat(MAY.again), writer = N(await born.idOf(q, 'GenieBilling'));
    for (const l of await mench.links(q, { with: { c: 'id' }, entity_in: K.AutomaticBilling, entity_out: mench.SOME, entity_type: INCLUDE, alone: true }, 'l.entity_out, c.time', 'l.id')) {
      const from = Math.max(set.since, Date.parse(l.time));
      for (const inv of await invoicesOf(K, N(l.entity_out))) {
        if (inv.state === 'paid' || Date.parse(inv.made) < from || (inv.tries && !(now() - Date.parse(inv.last) >= waits[inv.tries - 1] * 86400000))) continue;
        await charge(site, writer, K, N(l.entity_out), inv).catch(e => { if (!(e instanceof Say)) log('[billing] invoice ' + inv.intent + ' was not charged: ' + String(e && e.message).slice(0, 160)); });
      }
    }
  }
  // the menu's number: the invoices of the companies this member reads that are still to be paid, read from Mench alone
  async function unpaid(me) {
    if (!me) return 0;
    const K = await ids(), cos = [...await billed(me)];
    let n = 0; for (const co of cos) n += (await invoicesOf(K, co)).filter(i => i.state !== 'paid').length;
    return n;
  }
  // What Genie would have cost over past months, had it been on all along for each property it is on for now. Each
  // property's top-line revenue month by month, the commission on it at the rate of the package its company has today, and the average a month; every company the member
  // reads; each currency on its own. Nothing is written or charged. query: { from, to } as YYYY-MM (by default the ten
  // months before this one)
  async function would(site, me, query = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const ok = ym => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(ym || ''));
    const to = ok(query.to) ? query.to : await lastMonth(), from = ok(query.from) && query.from <= to ? query.from : B.addMonth(to, -9), months = [];
    for (let m = from; m <= to && months.length < 36; m = B.addMonth(m, 1)) months.push(m);
    const data = await portfolio.billingOf(me, 60000); if (!data) return { ok: true, loading: true };
    const set = await settings(await ids()), rates = set.rates();
    const props = data.props.filter(p => p.on).map(p => ({ ...p, intervals: [[0, null]] })), of = new Set(props.map(p => p.id)), stays = data.stays.filter(x => of.has(x.prop)), cos = [...new Set(props.map(p => p.company))], its = c => props.filter(p => p.company === c);
    const pays = new Map(cos.map(c => [c, B.packageOf(its(c), zones.monthIn('UTC', now()), { now: now(), rates }).rate])), said = [...new Set(pays.values())];      // (what each company's package takes, as its listings stand today)
    const rows = new Map(props.map(p => [p.id, { h: p.h, title: p.title, via: p.via, rate: pays.get(p.company), months: {}, income: {}, fee: {} }])), totals = {}, add = (o, c, v) => { o[c] = Math.round(((o[c] || 0) + v) * 100) / 100; };
    for (const ym of months) for (const co of cos) {
      const own = new Set(its(co).map(p => p.id)), m = B.month(its(co), stays.filter(x => own.has(x.prop)), ym, { now: now(), open: true, rates });
      for (const p of m.props) { const r = rows.get(p.id); for (const [c, v] of Object.entries(p.income)) { r.months[ym] = { ...(r.months[ym] || {}), [c]: v }; add(r.income, c, v); add(r.fee, c, p.fee[c] || 0); } }
    }
    const n = months.length, out = [...rows.values()].map(r => ({ ...r, perMonth: Object.fromEntries(Object.entries(r.fee).map(([c, v]) => [c, Math.round(v / n * 100) / 100])) }))
      .sort((a, b) => Object.values(b.income).reduce((x, y) => x + y, 0) - Object.values(a.income).reduce((x, y) => x + y, 0));
    for (const r of out) for (const c of Object.keys(r.income)) { const t = totals[c] || (totals[c] = { income: 0, fee: 0, props: 0 }); add(t, 'income', r.income[c]); add(t, 'fee', r.fee[c]); t.props++; }
    for (const t of Object.values(totals)) t.perMonth = Math.round(t.fee / n * 100) / 100;
    return { ok: true, from, to, months, rate: said.length === 1 ? said[0] : said.length ? null : B.packageOf([], zones.monthIn('UTC', now()), { now: now(), rates }).rate, props: out, totals, listings: props.length };
  }
  return { overview, feesIn, would, packages, cardStart, cardDone, card, automatic, details, pay, file, admin, tick, makeFor, charge, unpaid };
};
