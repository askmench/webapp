// App 43758 on mench.com: PayPal Invoice (@PayPalInvoice), as it was named on 15 December 2026. Until then this file was invoices.js.
// PayPal invoices made from a walk through a tree (Shervin, 12 December 2026).
//
// "For PayPal, that's also a connection that any project that's assigned to that connection can use in order to generate
// PayPal invoices, for example, which used to be an app before that. I need that rebuilt based on a decision tree ...
// this invoice app would send them an invoice via the PayPal API, so the user receives that custom-made invoice."
// "Whenever they complete that subset of the tree that's about invoice generation, that part of it, then the invoice
// needs to be auto-generated."
//
// The old platform kept all of this on the ledger already, and it is read as it stands:
//
//   @PayPalInvoice (43758)        a post that references it starts the part of a tree an invoice is made from: that post
//                                 and everything it leads to. It may reference a currency (a user under @PaymentCurrency,
//                                 such as @CanadianDollars), @InvoiceDueDate with a day after it, @InvoiceMinPayment with
//                                 an amount after it, and @NoRefunds
//   @PaymentAmount (26562)        "Price": a post that references it with a number after it has a price. Picked as an
//                                 answer, or gone through, it is a line of the invoice. A post that asks for a number and
//                                 has a price is that many of it. A price below zero is a discount
//   @Invoice (44245)              the type of the link that says an invoice was sent: from the member, at the post that
//                                 starts the part, in the tree they started; its value is what PayPal called it
//   @Paid (26595)                 the type of the link that says it was paid, as the old platform wrote 2,590 times
//
// A member who walks the tree leaves the links apps/44328.js writes. After each step this file asks whether a part that
// makes an invoice is complete: every post of it that the member's own answers lead to is gone through. When it is, the
// invoice is made from the priced posts on that way, sent through the PayPal connection of the site (apps/3900164.js keeps its
// client ID and secret; apps/6290.js asks PayPal), and PayPal emails it to the member at the address they sign in with.
//
// Who may make one: the post that starts the part is written by an administrator, or by whoever made the PayPal
// connection the site uses, and a price counts only on a post one of them wrote. Anyone else's tree walks as any tree
// does and sends nothing: an invoice goes out under the account's own name.
//
// Nothing is sent twice: an invoice for the same lines stands. Answers changed before it is paid cancel it at PayPal and
// send the new one; once paid, or partly, it is left as it is.
'use strict';
const pub = require('../publish');                            // a title's ids, named
const Sx = require('../say');
const ledgerOrder = require('../ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const crypto = require('crypto');

const TYPE = { next: 4228, mention: 31835, start: 4235, went: 4559, skip: 31022, choose: 7712, invoice: 44245, paid: 26595 };
const INVOICE = 43758, PRICE = 26562, CURRENCIES = 26661, DUE = 44378, MIN = 44379, NO_REFUNDS = 30615, SINGLE = 6684, MULTI = 7231, NUMBER = 31794;
const INCLUDE = 4230, VOID = 44395, N = Number, MOST = 3000;
const QUIET = /^⁣[0-9a-f]{32}$/;                          // the random value a hidden link carries: not an answer
const money = v => (Math.round(N(v) * 100) / 100).toFixed(2);
const amountIn = v => { const m = /^\s*(-?\d{1,9}(?:[.,]\d{1,2})?)\s*$/.exec(String(v ?? '').replace(/[$€£]/g, '')); return m ? N(m[1].replace(',', '.')) : null; };
const dayIn = v => { const m = /^\s*(\d{4}-\d{2}-\d{2})/.exec(String(v ?? '')); return m && !isNaN(Date.parse(m[1])) ? m[1] : ''; };
// the words of a post that are its own: its first line that is not only a reference, without the marks of emphasis
const titleOf = body => { const l = String(body || '').replace(/​/g, '').split('\n').map(x => x.trim()).find(x => x && !/^[^\sA-Za-z0-9]{0,2}[@#][A-Za-z0-9_]+(\s|$)/.test(x)) || ''; return l.replace(/\s+/g, ' ').slice(0, 190); };
const PAID = new Set(['PAID', 'MARKED_AS_PAID', 'PARTIALLY_PAID', 'PAYMENT_PENDING', 'REFUNDED', 'PARTIALLY_REFUNDED', 'MARKED_AS_REFUNDED']);

module.exports = ({ q, pool, admins = new Set(), connFor = async () => null, clientFor = async () => null, emailOf = async () => '', log = () => {}, today = () => new Date().toISOString().slice(0, 10) }) => {
  const sent = new Map();                                     // six invoices an hour for one member: answers changed a few times, and no more
  const maySend = (id, now = Date.now()) => { const l = (sent.get(id) || []).filter(t => now - t < 3600000); if (l.length >= 6) return false; if (sent.size > 5000) sent.clear(); sent.set(id, [...l, now]); return true; };

  // The tree that starts at `root`, as far as invoices need it: its posts, what each leads to in its author's order, and
  // the marks each carries. Null when it holds no post that starts an invoice (the usual tree: one short question).
  async function treeOf(root) {
    const ids = (await q(`WITH RECURSIVE t(id, depth) AS (SELECT $1::bigint, 0 UNION SELECT l.post_out, t.depth + 1 FROM t JOIN mench.links l ON l.post_in = t.id AND l.type = $2 AND l.post_out IS NOT NULL AND l.user_in IS NULL AND l.user_out IS NULL WHERE t.depth < 60)
      SELECT DISTINCT id FROM t LIMIT ${MOST + 1}`, [root, TYPE.next])).map(r => String(r.id));
    if (ids.length > MOST) return null;
    const starts = (await q(`SELECT DISTINCT post_in FROM mench.links WHERE type = $1 AND user_in = $2 AND post_in = ANY($3::bigint[]) AND post_out IS NULL`, [TYPE.mention, INVOICE, ids])).map(r => String(r.post_in));
    if (!starts.length) return null;
    const rows = await q(`SELECT id, hashtag, creator, body FROM mench.posts WHERE id = ANY($1::bigint[])`, [ids]);
    const names = await pub.lookup(q, rows.map(p => titleOf(p.body)));      // a title names users and posts by id: the names they go by now (Shervin, 14 December 2026)
    const posts = new Map(rows.map(p => [String(p.id), { id: String(p.id), hashtag: p.hashtag, creator: N(p.creator), title: pub.named(titleOf(p.body), names), next: [], marks: new Map(), currency: '' }]));
    for (const e of await q(`SELECT post_in, post_out FROM mench.links WHERE type = $1 AND post_in = ANY($2::bigint[]) AND post_out IS NOT NULL AND user_in IS NULL AND user_out IS NULL ORDER BY ${ledgerOrder.LEADS('')}`, [TYPE.next, ids])) {
      const a = posts.get(String(e.post_in)), b = String(e.post_out);
      if (a && posts.has(b) && !a.next.includes(b)) a.next.push(b);
    }
    for (const m of await q(`SELECT post_in, user_in, value FROM mench.links WHERE type = $1 AND post_in = ANY($2::bigint[]) AND user_in = ANY($3::bigint[]) AND post_out IS NULL ORDER BY id`, [TYPE.mention, ids, [INVOICE, PRICE, DUE, MIN, NO_REFUNDS, SINGLE, MULTI, NUMBER]])) {
      const p = posts.get(String(m.post_in)); if (p) p.marks.set(N(m.user_in), String(m.value ?? '').trim());
    }
    // the currency a post names: a user the ledger lists under @PaymentCurrency, whose place there says its code (CAD)
    for (const c of await q(`SELECT m.post_in, upper(btrim(c.value)) AS code FROM mench.links m JOIN mench.links c ON c.user_in = $3 AND c.user_out = m.user_in AND c.type = $4 AND c.post_in IS NULL AND c.post_out IS NULL
        WHERE m.type = $1 AND m.post_in = ANY($2::bigint[]) AND m.post_out IS NULL AND c.value ~ '^\\s*[A-Za-z]{3}\\s*$' ORDER BY m.id`, [TYPE.mention, ids, CURRENCIES, INCLUDE])) {
      const p = posts.get(String(c.post_in)); if (p && !p.currency) p.currency = c.code;
    }
    return { root: String(root), posts, starts };
  }
  // What this member left in the tree from this start: the posts gone through (with what was answered), passed, and picked
  async function walkOf(me, tree) {
    const ids = [...tree.posts.keys()], went = new Map(), skipped = new Set(), picks = new Map();
    const rows = await q(`SELECT type, post_in, post_out, value FROM mench.links WHERE user_in = $1 AND type = ANY($2::bigint[]) AND post_in = ANY($3::bigint[])
      AND ((type = $4 AND post_out = ANY($3::bigint[])) OR (type <> $4 AND post_out = $5)) ORDER BY id`, [me.id, [TYPE.start, TYPE.went, TYPE.skip, TYPE.choose], ids, TYPE.choose, tree.root]);
    let started = false;
    for (const r of rows) {
      const t = N(r.type), at = String(r.post_in);
      if (t === TYPE.start) started = true;
      else if (t === TYPE.choose) { if (!picks.has(at)) picks.set(at, []); if (!picks.get(at).includes(String(r.post_out))) picks.get(at).push(String(r.post_out)); }
      else if (t === TYPE.skip) { skipped.add(at); went.delete(at); }
      else { const v = String(r.value || ''); went.set(at, QUIET.test(v) ? '' : v); skipped.delete(at); }
    }
    return { started, went, skipped, picks };
  }
  const isChoice = p => (p.marks.has(SINGLE) || p.marks.has(MULTI)) && p.next.length > 0;
  // The part of the tree an invoice is made from, as this member's answers lead through it: the posts on their way, in
  // order, and whether every one of them is gone through. A choice leads to what was picked; any other post to all it
  // leads to. An answer picked that asks nothing and leads nowhere is done by being picked.
  function wayOf(tree, walk, start) {
    const way = [], seen = new Set();
    let complete = true;
    const visit = (id, pickedOf) => {
      if (seen.has(id) || way.length > MOST) return; seen.add(id);
      const p = tree.posts.get(id); if (!p) return;
      const choice = isChoice(p), chosen = choice ? (walk.picks.get(id) || []).filter(k => p.next.includes(k)) : [];
      const plain = !choice && !p.marks.has(NUMBER) && !p.next.length;
      const done = id === tree.root ? walk.started : walk.went.has(id) || walk.skipped.has(id) || (!!pickedOf && plain);
      if (!done) complete = false;
      if (choice && !chosen.length && !walk.skipped.has(id)) complete = false;      // a question not answered yet
      way.push({ post: p, pickedOf: pickedOf || null, value: walk.went.get(id) || '', passed: walk.skipped.has(id) });
      for (const k of choice ? p.next.filter(x => chosen.includes(x)) : p.next) visit(k, choice ? p : null);
    };
    visit(start, null);
    return { way, complete };
  }
  // The invoice a way through the part comes to: its lines, its discount, its total and its terms; or why there is none
  function invoiceOf(tree, start, way, may) {
    const head = tree.posts.get(start), lines = [];
    let discount = 0, left = 0;
    for (const w of way) {
      const p = w.post; if (!p.marks.has(PRICE) || w.passed) continue;
      const unit = amountIn(p.marks.get(PRICE)); if (unit === null) continue;
      if (!may(p.creator)) { left++; continue; }                 // a price on a post somebody else wrote is not the account's price
      let qty = 1;
      if (p.marks.has(NUMBER)) { const n = amountIn(w.value); if (n === null || n <= 0) continue; qty = Math.min(Math.floor(n), 999); if (qty < 1) continue; }
      if (unit < 0) { discount += -unit * qty; continue; }
      if (unit === 0) continue;
      lines.push({ name: (p.title || '#' + p.hashtag).slice(0, 190), about: w.pickedOf ? (w.pickedOf.title || '').slice(0, 190) : '', qty, unit, post: p.hashtag });
    }
    const gross = lines.reduce((s, l) => s + l.qty * l.unit, 0), total = Math.max(0, gross - discount);
    const currency = head.currency || (way.map(w => w.post.currency).find(Boolean) || '');
    const min = amountIn(head.marks.get(MIN));
    return { lines, discount: Math.min(discount, gross), total, currency, due: dayIn(head.marks.get(DUE)), min: min !== null && min > 0 && min < total ? min : null, noRefunds: head.marks.has(NO_REFUNDS), left,
      print: crypto.createHash('sha256').update(JSON.stringify([currency, lines.map(l => [l.post, l.qty, money(l.unit)]), money(discount)])).digest('hex').slice(0, 16) };
  }
  // the invoice this member was last sent for a part, in this tree: { link, id, number, status, total, currency, url, print } or null
  async function sentFor(me, tree, start) {
    const [l] = await q(`SELECT id, value FROM mench.links WHERE type = $1 AND user_in = $2 AND post_in = $3 AND post_out = $4 ORDER BY id + 0 DESC LIMIT 1`, [TYPE.invoice, me.id, start, tree.root]);
    if (!l) return null;
    const [id, number, status, amount, print, url] = String(l.value || '').split('\n');
    return id ? { link: N(l.id), id, number: number || '', status: status || '', total: (amount || '').split(' ')[1] || '', currency: (amount || '').split(' ')[0] || '', print: print || '', url: url || '' } : null;
  }
  const valueOf = v => [v.id, v.number || '', v.status || '', (v.currency || '') + ' ' + money(v.total || 0), v.print || '', v.url || ''].join('\n');
  async function keep(site, by, me, tree, start, v, voids, paid) {
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      if (voids) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, by, VOID, voids]);
      if (v) await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_in => $5, p_post_out => $6, p_value => $7)`, [site.id, by, TYPE.invoice, me.id, start, tree.root, valueOf(v)]);
      if (paid) await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_in => $5, p_post_out => $6, p_value => $7)`, [site.id, by, TYPE.paid, me.id, start, tree.root, paid]);
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  // what a member is shown of an invoice
  const shown = (v, inv) => ({ number: v.number, status: v.status, total: money(v.total || 0), currency: v.currency, url: v.url, ...(inv ? { lines: inv.lines.map(l => ({ name: l.name, qty: l.qty, unit: money(l.unit), amount: money(l.qty * l.unit) })), discount: inv.discount ? money(inv.discount) : undefined, due: inv.due || undefined, min: inv.min ? money(inv.min) : undefined } : {}) });

  // After a step: is a part of this tree that makes an invoice complete now? Then the invoice is made and sent.
  //   → null (nothing to do with invoices), or { sent | stands | held | nothing, ... } for the page to say
  async function after(site, me, body) {
    if (!me) return null;
    const tag = s => String(s || '').replace(/^#/, '').toLowerCase();
    const [root] = await q(`SELECT id FROM mench.posts WHERE lower(hashtag) = $1`, [tag(body.root)]);
    if (!root) return null;
    const tree = await treeOf(String(root.id));
    if (!tree) return null;
    const at = [...tree.posts.values()].find(p => p.hashtag.toLowerCase() === tag(body.post));
    if (!at) return null;
    const walk = await walkOf(me, tree), out = [];
    for (const start of tree.starts) {
      const { way, complete } = wayOf(tree, walk, start);
      if (!way.some(w => w.post.id === at.id) || !complete) continue;      // the step was elsewhere, or the part is not finished
      out.push(await send(site, me, tree, start, way));
    }
    return out.filter(Boolean)[0] || null;
  }
  async function send(site, me, tree, start, way) {
    const head = tree.posts.get(start);
    const conn = await connFor(site);
    if (!conn) return { held: Sx('SayThisPartMakesAnInvoiceAndNoPayPalAccountIsCo02op', "This part makes an invoice, and no PayPal account is connected for this site yet. Your answers are kept") };
    const may = creator => admins.has(N(creator)) || N(creator) === N(conn.creator);
    if (!may(head.creator)) { log('[invoice] #' + head.hashtag + ' sends nothing: its writer is not an administrator and did not make @' + conn.handle); return null; }
    const inv = invoiceOf(tree, start, way, may), had = await sentFor(me, tree, start);
    if (!inv.lines.length || inv.total <= 0) return had ? null : { nothing: Sx('SayNothingYouChoseHereHasAPriceSoNoInvoiceWasMa97xz', "Nothing you chose here has a price, so no invoice was made") };
    if (!inv.currency) { log('[invoice] #' + head.hashtag + ' names no currency: no invoice for member ' + me.id); return { held: Sx('SayThisInvoiceNamesNoCurrencyYetSoItWasNotSentY1231', "This invoice names no currency yet, so it was not sent. Your answers are kept, and whoever wrote this was told") }; }
    if (had && had.print === inv.print && had.status !== 'CANCELLED') return { stands: shown(had, inv) };
    const client = await clientFor(conn.id);
    // answers changed: the earlier invoice is cancelled at PayPal unless something was paid on it already
    if (had && had.status !== 'CANCELLED') {
      const now = await client.invoices.get(had.id).catch(() => null);
      if (now && PAID.has(now.status)) return { stands: shown({ ...had, status: now.status, url: now.url || had.url }, null), paid: Sx('SayYourInvoiceIsAlreadyPaidSoItStaysAsItIsWrite2wsk', "Your invoice {} is already paid, so it stays as it is. Write to the organiser to change it", had.number || had.id) };
    }
    const email = String(await emailOf(me.id) || '').trim();
    if (!email) return { held: Sx('SayYourInvoiceIsReadyAndYouKeepNoEmailAddressTo1yrc', "Your invoice is ready, and you keep no email address to send it to. Add one to your profile, then go through this step again") };
    if (!maySend(me.id)) return { held: Sx('SayThatIsALotOfInvoicesInOneHourTryAgainALittle6e8u', "That is a lot of invoices in one hour. Try again a little later") };
    // whose account it goes out under, where the app may read that: PayPal asks for the merchant's own address
    const names = String(me.name || me.handle || '').trim().split(/\s+/), who = conn.email ? null : await client.me().catch(() => null), acct = conn.email || (who && who.email) || '';
    const draft = {
      detail: { currency_code: inv.currency, invoice_date: today(), reference: ('#' + head.hashtag + ' @' + me.handle).slice(0, 120), note: Sx('SayMadeFromYourAnswersOn76ym', "{}Made from your answers on {}.", head.title ? head.title + '. ' : '', site.name),
        ...(inv.noRefunds ? { term: Sx('SayFinalSaleNoRefunds0fzp', "Final sale: no refunds.") } : {}), payment_term: inv.due && inv.due >= today() ? { due_date: inv.due } : { term_type: 'DUE_ON_RECEIPT' } },
      ...(acct ? { invoicer: { email_address: acct } } : {}),
      primary_recipients: [{ billing_info: { email_address: email, ...(names[0] ? { name: { given_name: names[0].slice(0, 140), ...(names.length > 1 ? { surname: names.slice(1).join(' ').slice(0, 140) } : {}) } } : {}) } }],
      items: inv.lines.map(l => ({ name: l.name, ...(l.about ? { description: l.about } : {}), quantity: String(l.qty), unit_amount: { currency_code: inv.currency, value: money(l.unit) }, unit_of_measure: 'QUANTITY' })),
      configuration: { allow_tip: false, ...(inv.min ? { partial_payment: { allow_partial_payment: true, minimum_amount_due: { currency_code: inv.currency, value: money(inv.min) } } } : {}) },
      ...(inv.discount ? { amount: { breakdown: { discount: { invoice_discount: { amount: { currency_code: inv.currency, value: money(inv.discount) } } } } } } : {}) };
    const id = await client.invoices.create(draft);
    try { await client.invoices.send(id); }
    catch (e) { await client.invoices.remove(id).catch(() => {}); throw e; }      // a draft PayPal would not send is not left behind
    if (had && had.status !== 'CANCELLED') await client.invoices.cancel(had.id).catch(e => log('[invoice] the earlier invoice ' + had.id + ' of member ' + me.id + ' was not cancelled at PayPal: ' + String(e && e.message).slice(0, 160)));
    const now = await client.invoices.get(id).catch(() => null);
    const v = { id, number: (now && now.number) || '', status: (now && now.status) || 'SENT', total: inv.total, currency: inv.currency, print: inv.print, url: (now && now.url) || '' };
    await keep(site, N(conn.id), me, tree, start, v, had ? had.link : null, null);
    log('[invoice] member ' + me.id + ' was sent invoice ' + id + ' through @' + conn.handle + ' for #' + head.hashtag + ': ' + inv.lines.length + ' lines, ' + inv.currency + ' ' + money(inv.total) + (had ? ' (their earlier one, ' + had.id + ', was cancelled)' : ''));
    return { sent: shown(v, inv), to: email.replace(/^(.).*(@.*)$/, '$1…$2') };
  }
  // What a member's invoices in a tree are now: read again from PayPal where one is not settled, so that one paid there
  // says so here. A payment is written once, as the old platform wrote it: a Pay link from the member at the post.
  async function mine(site, me, rootTag) {
    if (!me) return [];
    const [root] = await q(`SELECT id FROM mench.posts WHERE lower(hashtag) = lower($1)`, [String(rootTag || '').replace(/^#/, '')]);
    const tree = root ? await treeOf(String(root.id)) : null;
    if (!tree) return [];
    const out = [];
    for (const start of tree.starts) {
      let had = await sentFor(me, tree, start);
      if (!had) continue;
      if (!PAID.has(had.status) && had.status !== 'CANCELLED') {
        const conn = await connFor(site).catch(() => null), client = conn ? await clientFor(conn.id).catch(() => null) : null, now = client ? await client.invoices.get(had.id).catch(() => null) : null;
        if (now && now.status && (now.status !== had.status || (now.url && now.url !== had.url))) {
          const v = { ...had, status: now.status, url: now.url || had.url, number: now.number || had.number }, settled = now.status === 'PAID' || now.status === 'MARKED_AS_PAID';
          await keep(site, N(conn.id), me, tree, start, v, had.link, settled ? had.currency + ' ' + money(had.total) + '\n' + had.id + '\n' + new Date().toISOString() : null).catch(e => log('[invoice] the state of ' + had.id + ' was not kept: ' + String(e && e.message).slice(0, 160)));
          if (settled) log('[invoice] invoice ' + had.id + ' of member ' + me.id + ' is paid: ' + had.currency + ' ' + money(had.total));
          had = v;
        }
      }
      out.push({ post: tree.posts.get(start).hashtag, ...shown(had, null) });
    }
    return out;
  }
  return { after, mine, treeOf, walkOf, wayOf, invoiceOf, TYPE, INVOICE };
};
