// App 43758 on mench.com: PayPal Invoice (@PayPalInvoice). PayPal invoices made from a walk through a tree.
//
// "For PayPal, that's also a connection that any project that's assigned to that connection can use in order to generate
// PayPal invoices, for example, which used to be an app before that. I need that rebuilt based on a decision tree ...
// this invoice app would send them an invoice via the PayPal API, so the entity receives that custom-made invoice."
// "Whenever they complete that subset of the tree that's about invoice generation, that part of it, then the invoice
// needs to be auto-generated."
//
// The old platform kept all of this on Mench already, and it is read as it stands:
//
//   @PayPalInvoice (43758)        an intent that references it starts the part of a tree an invoice is made from: that intent
//                                 and everything it leads to. It may reference a currency (an entity under @PaymentCurrency,
//                                 such as @CanadianDollars), @InvoiceFullPaymentDueBy with a day after it, @InvoiceMinPaymentDueNow with
//                                 an amount after it, and @NoRefunds
//   @Price (26562)                "Price": an intent that references it with a number after it has a price. Picked as an
//                                 answer, or gone through, it is a line of the invoice. An intent that asks for a number and
//                                 has a price is that many of it. A price below zero is a discount
//   @PriceCountedBy               the entities a price is counted by (@PerNight, @PerPerson, and any a member places there): a
//                                 price that references some is that price for each. How many is what the intents of the tree
//                                 that reference the same entity are answered: a number, or the days between two dates
//   @InvoiceTax                   with "GST 5%" after it: on the intent that starts the part, the tax of every line; on a
//                                 priced intent, its own (0% is none). Worked out after the discount
//   @AfterPayment                 an intent that waits until the invoices of its tree are paid, or as much of them as it says ("25%")
//   A price below zero may be a percent ("-10%"), and so may @InvoiceMinPayment ("25%"); @InvoiceDueDate may say so many days ("14 days")
//   @Invoice (44245)              the type of the link that says an invoice was sent: from the member, at the intent that
//                                 starts the part, in the tree they started; its value is what PayPal called it
//   @Paid (26595)                 the type of the link that says it was paid, as the old platform wrote 2,590 times
//
// A member who walks the tree leaves the links apps/44328.js writes. After each step this file asks whether a part that
// makes an invoice is complete: every intent of it that the member's own answers lead to is gone through. When it is, the
// invoice is made from the priced intents on that way, sent through the PayPal connection of the site (apps/3900164.js keeps its
// client ID and secret; apps/6290.js asks PayPal), and PayPal emails it to the member at the address they sign in with.
//
// Who may make one: the intent that starts the part is written by whoever may manage the billing, or by whoever made the PayPal
// connection the site uses, and a price counts only on an intent one of them wrote. Anyone else's tree walks as any tree
// does and sends nothing: an invoice goes out under the account's own name.
//
// Nothing is sent twice: an invoice for the same lines stands, and two presses in one moment are one after the other. Answers changed before it is paid cancel it at PayPal and
// send the new one; once paid, or partly, it is left as it is. The invoice is on Mench before PayPal is asked to send it, so
// a server that stops in between finds it again and sends no second one. A price changed on Mench changes no invoice that
// was sent: whoever chose the same things keeps the price they were told. And PayPal's own sum is compared with ours before it goes.
//
// Paid: PayPal calls the moment an invoice is paid, refunded or cancelled (apps/6290.js,
// hooks), and the ones still open are asked about every half hour, should a call be missed (look, below). Either way PayPal is
// asked how that invoice stands, and what it says is kept. The app's own page lists them: what a member owes, and what
// whoever wrote the part, made the PayPal connection or administers the site is owed (list).
//
// @Ticket (26560, "PayPal Pay") took a payment on the spot on the earlier platform. An intent that references it is a priced intent
// like any other where it stands in a part that makes an invoice; anywhere else its sale is closed, until whoever wrote it
// sells it again (sellAgain), which makes the intent the start of a part of its own. @MaxperCart and @MinperCart are how many
// one member may take, and @TotalAvailable how many there are: the ones on invoices that stand are gone.
'use strict';
const mench = require('../interactions'), warns = require('./7949897'), answers = require('./6016312.answers');
const { may } = require('../rights');
const often = require('../often');
const ID = require('../ids'), { INVOICE, PRICE, CURRENCIES, DUE, LEAST_NOW: MIN, NO_REFUNDS, SINGLE, MULTI, NUMBER, DATE, TICKET, MOST_EACH: MAX, LEAST_EACH: LEAST, STOCK, INCLUDE, REMOVAL } = ID;
const together = require('../together');
const pub = require('../publish');                            // a title's ids, named
const Sx = require('../say');
const born = require('../born'), { made } = require('../memory');
const zones = require('../zones');
const listOrder = require('../listorder');      // the one order of a list on Mench, as its followers are shown
const crypto = require('crypto');

const TYPE = { next: ID.NEXT, mention: ID.MENTION, start: ID.START, went: ID.WENT, skip: ID.SKIP, choose: ID.CHOOSE, invoice: ID.INVOICED, paid: ID.PAID };
const FORM = require('../numbers')({ most: 'IntentsReadOfAForm' });
const N = Number;
const QUIET = /^⁣[0-9a-f]{32}$/;                          // the random value a hidden link carries: not an answer
const money = v => (Math.round(N(v) * 100) / 100).toFixed(2);
const amountIn = v => { const m = /^\s*(-?\d{1,9}(?:[.,]\d{1,2})?)\s*$/.exec(String(v ?? '').replace(/[$€£]/g, '')); return m ? N(m[1].replace(',', '.')) : null; };
const dayIn = v => { const m = /^\s*(\d{4}-\d{2}-\d{2})/.exec(String(v ?? '')); return m && !isNaN(Date.parse(m[1])) ? m[1] : ''; };
// "25%" → 25. "14 days" → that many days from today. "GST 5% + PST 7%" → both, as one tax of 12% that says what it is made of: PayPal takes one tax a line
const partIn = v => { const m = /^\s*(-?\d{1,3}(?:[.,]\d{1,3})?)\s*%\s*$/.exec(String(v ?? '')); return m ? N(m[1].replace(',', '.')) : null; };
const dueIn = (v, now) => { const m = /^\s*(\d{1,3})(?:\s+[a-z]+)?\s*$/i.exec(String(v ?? '')); return !m ? dayIn(v) : now ? new Date(Date.parse(now) + N(m[1]) * 86400000).toISOString().slice(0, 10) : ''; };
const taxIn = v => { const all = [...String(v ?? '').matchAll(/([^\d%+&,]*?)\s*(\d{1,2}(?:[.,]\d{1,4})?)\s*%/g)].map(m => [m[1].trim(), N(m[2].replace(',', '.'))]); if (!all.length) return null;
  return { name: (all.length === 1 ? all[0][0] : all.map(([n, p]) => (n ? n + ' ' : '') + p + '%').join(' + ')).slice(0, 100), percent: Math.round(all.reduce((t, x) => t + x[1], 0) * 1e4) / 1e4 }; };
// the words of an intent that are its own: its first line that is not only a reference, without the marks of emphasis
const titleOf = body => { const l = String(body || '').replace(/​/g, '').split('\n').map(x => x.trim()).find(x => x && !/^[^\sA-Za-z0-9]{0,2}[@#][A-Za-z0-9_]+(\s|$)/.test(x)) || ''; return l.replace(/\s+/g, ' ').slice(0, 190); };
// What an invoice says at PayPal is words alone: the emoji of a title stay on Mench
const plain = (t, other = '') => String(t || '').replace(/[\u{1F000}-\u{1FAFF}\u{2300}-\u{23FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{E0020}-\u{E007F}\uFE0F\u200D\u20E3]/gu, '').replace(/\s+/g, ' ').trim() || other;
// How an invoice stands, by PayPal's own word for it: a line for each in the skill #KnowWhatPayPalMeans, which stands for one of @InvoiceStates (43758.menus.js has what the code calls
// each). A word on no line: it was sent, and is not paid yet. `whole`: it is paid in full, part of it given back or not. `over`: nothing more is owed on it
const P = require('../theirwords').of('KnowWhatPayPalMeans', { which: { state: 'an invoice is' } }), STATES = new Map(Object.entries(require('./43758.menus').InvoiceStates).map(([key, handle]) => [handle.toLowerCase(), key]));
const stateOf = word => { const e = P.which('state', word); return (e && STATES.get(e.born)) || 'sent'; }, whole = word => ['paid', 'partback'].includes(stateOf(word)), over = word => ['refunded', 'cancelled'].includes(stateOf(word));
// how many of a priced intent one member may take: more than one is asked for as a number
const upTo = marks => { const n = marks.has(TICKET) ? amountIn(marks.get(MAX)) : null; return n !== null && n > 1 ? Math.min(Math.floor(n), 999) : 1; };

const alone = (held = new Set()) => ({ take: async n => !held.has(n) && !!held.add(n), free: async n => held.delete(n) });      // where one server is all there is

const HOUR = require('../numbers')({ invoices: 'InvoicesAnHour' });
module.exports = ({ q, pool, bills, connFor = async () => null, clientFor = async () => null, emailOf = async () => '', claim = alone(), log = () => {}, today = site => zones.today(q, site ? N(site.id) : 0) }) => {      // today: the day it is where the invoice is made (zones.js)
  const maySend = often(() => HOUR.invoices);                                   // invoices an hour for one member: answers changed a few times, and no more

  // The entities of the rules that came after the earlier platform's: what a price may be counted by, a tax, and what waits for a payment
  const rules = () => made('what an invoice is priced by', async () => { const id = await born.idsOf(q, ['PriceCountedBy', 'InvoiceTax', 'AfterPayment']), list = id.pricecountedby;
    const by = list ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: list, entity_type: INCLUDE, alone: true }, 'u.id, u.name') : [];
    return { tax: id.invoicetax || 0, after: id.afterpayment || 0, by: new Map(by.map(u => [N(u.id), u.name])) }; });
  // The tree that starts at `root`, as far as invoices need it: its intents, what each leads to in its author's order, and
  // the marks each carries. Null when it holds no intent that starts an invoice (the usual tree: one short question).
  async function treeOf(root) {
    const ids = (await q(`WITH RECURSIVE t(id, depth) AS (SELECT $1::bigint, 0 UNION SELECT l.intent_out, t.depth + 1 FROM t JOIN mench.active_links l ON l.intent_in = t.id AND l.entity_type = $2 AND l.intent_out IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL WHERE t.depth < 60)
      SELECT DISTINCT id FROM t LIMIT ${FORM.most + 1}`, [root, TYPE.next])).map(r => String(r.id));
    if (ids.length > FORM.most) return null;
    const starts = (await mench.links(q, { entity_type: TYPE.mention, entity_in: INVOICE, intent_in: ids, intent_out: mench.NONE }, 'DISTINCT intent_in')).map(r => String(r.intent_in));
    if (!starts.length) return null;
    const rule = await rules();
    const rows = await mench.intents(q, { id: ids }, 'id, hashtag, entity_creator AS creator, body');
    const names = await pub.lookup(q, rows.map(p => titleOf(p.body)));      // a title names entities and intents by id: the names they go by now
    const intents = new Map(rows.map(p => [String(p.id), { id: String(p.id), hashtag: p.hashtag, creator: N(p.creator), title: pub.named(titleOf(p.body), names), next: [], marks: new Map(), currency: '' }]));
    for (const e of await mench.links(q, { entity_type: TYPE.next, intent_in: ids, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'intent_in, intent_out', listOrder.LEADS(''))) {
      const a = intents.get(String(e.intent_in)), b = String(e.intent_out);
      if (a && intents.has(b) && !a.next.includes(b)) a.next.push(b);
    }
    for (const m of await mench.links(q, { entity_type: TYPE.mention, intent_in: ids, entity_in: [INVOICE, PRICE, DUE, MIN, NO_REFUNDS, SINGLE, MULTI, NUMBER, DATE, TICKET, MAX, LEAST, STOCK, ...[rule.tax, rule.after, ...rule.by.keys()].filter(Boolean)], intent_out: mench.NONE }, 'intent_in, entity_in, value', 'id')) {
      const p = intents.get(String(m.intent_in)); if (p) p.marks.set(N(m.entity_in), String(m.value ?? '').trim());
    }
    // the currency an intent names: an entity Mench lists under @PaymentCurrency, whose place there says its code (CAD)
    for (const c of await q(`SELECT m.intent_in, upper(btrim(c.value)) AS code FROM mench.active_links m JOIN mench.active_links c ON c.entity_in = $3 AND c.entity_out = m.entity_in AND c.entity_type = $4 AND c.intent_in IS NULL AND c.intent_out IS NULL
        WHERE m.entity_type = $1 AND m.intent_in = ANY($2::bigint[]) AND m.intent_out IS NULL AND c.value ~ '^\\s*[A-Za-z]{3}\\s*$' ORDER BY m.id`, [TYPE.mention, ids, CURRENCIES, INCLUDE])) {
      const p = intents.get(String(c.intent_in)); if (p && !p.currency) p.currency = c.code;
    }
    return { root: String(root), intents, starts, rule };
  }
  // What this member left in the tree from this start: the intents gone through (with what was answered), passed, and picked
  async function walkOf(me, tree) {
    const ids = [...tree.intents.keys()], went = new Map(), skipped = new Set(), picks = new Map();
    const rows = await mench.links(q, { entity_in: me.id, entity_type: [TYPE.start, TYPE.went, TYPE.skip, TYPE.choose], intent_in: ids, if: '((entity_type = :choose AND intent_out = ANY(:ids::bigint[])) OR (entity_type <> :choose AND intent_out = :root))', given: { choose: TYPE.choose, ids, root: tree.root } }, `entity_type AS type, intent_in, intent_out, ${answers.SAID('l')} AS value`, 'id');
    let started = false;
    for (const r of rows) {
      const t = N(r.type), at = String(r.intent_in);
      if (t === TYPE.start) started = true;
      else if (t === TYPE.choose) { if (!picks.has(at)) picks.set(at, []); if (!picks.get(at).includes(String(r.intent_out))) picks.get(at).push(String(r.intent_out)); }
      else if (t === TYPE.skip) { skipped.add(at); went.delete(at); }
      else { const v = String(r.value || ''); went.set(at, QUIET.test(v) ? '' : v); skipped.delete(at); }
    }
    return { started, went, skipped, picks };
  }
  const isChoice = p => (p.marks.has(SINGLE) || p.marks.has(MULTI)) && p.next.length > 0;
  // The part of the tree an invoice is made from, as this member's answers lead through it: the intents on their way, in
  // order, and whether every one of them is gone through. A choice leads to what was picked; any other intent to all it
  // leads to. An answer picked that asks nothing and leads nowhere is done by being picked.
  function wayOf(tree, walk, start) {
    const way = [], seen = new Set();
    let complete = true;
    const visit = (id, pickedOf) => {
      if (seen.has(id) || way.length > FORM.most) return; seen.add(id);
      const p = tree.intents.get(id); if (!p || (id !== start && tree.rule && p.marks.has(tree.rule.after))) return;      // what waits for the payment comes after the part
      const choice = isChoice(p), chosen = choice ? (walk.picks.get(id) || []).filter(k => p.next.includes(k)) : [];
      const plain = !choice && !p.marks.has(NUMBER) && upTo(p.marks) === 1 && !p.next.length;
      const done = id === tree.root ? walk.started : walk.went.has(id) || walk.skipped.has(id) || (!!pickedOf && plain);
      if (!done) complete = false;
      if (choice && !chosen.length && !walk.skipped.has(id)) complete = false;      // a question not answered yet
      way.push({ intent: p, pickedOf: pickedOf || null, value: answers.partOf(walk.went.get(id), 'number'), passed: walk.skipped.has(id) });
      for (const k of choice ? p.next.filter(x => chosen.includes(x)) : p.next) visit(k, choice ? p : null);
    };
    visit(start, null);
    return { way, complete };
  }
  // An invoice's print has two halves: what is on it at which price, and what was chosen. One that has either half of another
  // stands for it: other answers that come to the same lines, and the same answers at a price changed since
  const printOf = what => crypto.createHash('sha256').update(JSON.stringify(what)).digest('hex').slice(0, 16);
  const samePrint = (a, b) => { const [x, y] = [a, b].map(v => String(v || '').split('.')); return !!x[0] && (x[0] === y[0] || (!!x[1] && x[1] === y[1])); };
  // How many of what a price is counted by: what this member answered in the tree, on the intents that reference the same entity and
  // ask for a number (added up) or for dates (the days between the first and the last). Null where nothing in the tree asks
  function countOf(tree, went, by) {
    const asks = [...tree.intents.values()].filter(p => p.marks.has(by) && !p.marks.has(PRICE)), days = asks.filter(p => p.marks.has(DATE)), numbers = asks.filter(p => p.marks.has(NUMBER));
    if (days.length > 1) { const at = days.map(p => dayIn(answers.partOf(went.get(p.id), 'date'))).filter(Boolean).sort(); return at.length > 1 ? Math.round((Date.parse(at[at.length - 1]) - Date.parse(at[0])) / 86400000) : 0; }
    return numbers.length ? numbers.reduce((t, p) => t + Math.max(0, Math.floor(amountIn(answers.partOf(went.get(p.id), 'number')) || 0)), 0) : null;
  }
  // The invoice a way through the part comes to: its lines, its discount, its tax, its total and its terms; or why there is none.
  // went: what the member answered in the whole tree. day: today, by which "14 days" is a date. bad: the priced intents whose price cannot be worked out, and nothing is sent
  function invoiceOf(tree, start, way, may, went = new Map(), day = '') {
    const head = tree.intents.get(start), rule = tree.rule || { tax: 0, after: 0, by: new Map() }, all = taxIn(head.marks.get(rule.tax)), lines = [], offs = [], bad = [], chose = [];
    let discount = 0, share = 0, left = 0;
    for (const w of way) {
      const p = w.intent; if (w.pickedOf) chose.push(p.id); if (w.value && (p.marks.has(NUMBER) || upTo(p.marks) > 1)) chose.push(p.id + 'x' + w.value);
      if (!p.marks.has(PRICE) || w.passed) continue;
      if (!may(p.creator)) { left++; continue; }                 // a price on an intent somebody else wrote is not the account's price
      const said = p.marks.get(PRICE), unit = amountIn(said), part = unit === null ? partIn(said) : null, name = (p.title || '#' + p.hashtag).slice(0, 190), own = p.marks.has(rule.tax) ? taxIn(p.marks.get(rule.tax)) : all;
      if ((unit === null && !(part < 0)) || (p.marks.has(rule.tax) && !own)) { bad.push(name); continue; }
      let qty = 1; const counted = [], each = [...rule.by.keys()].filter(k => p.marks.has(k));
      if (p.marks.has(NUMBER) || upTo(p.marks) > 1) { const n = amountIn(w.value); if (n === null || n <= 0) continue; qty = Math.min(Math.floor(n), 999); if (qty < 1) continue; }
      for (const k of each) { const n = countOf(tree, went, k); if (n === null) { bad.push(name); qty = 0; break; } qty *= n; counted.push(rule.by.get(k) + ' × ' + n); }
      if (qty < 1) continue;
      if (qty > 9999) { bad.push(name); continue; }
      if (each.length) chose.push(p.id + 'x' + qty);
      const it = { name, about: [w.pickedOf ? w.pickedOf.title || '' : '', ...counted].filter(Boolean).join(' · ').slice(0, 190), qty, unit, intent: p.hashtag, id: p.id, stock: amountIn(p.marks.get(STOCK)), tax: own && own.percent > 0 ? own : null };
      if (part !== null) { share += -part; offs.push(it); } else if (unit < 0) { discount += -unit * qty; offs.push(it); } else if (unit > 0) lines.push(it);
    }
    const cents = v => Math.round(v * 100 + 1e-7) / 100, gross = cents(lines.reduce((t, l) => t + l.qty * l.unit, 0)); discount = Math.min(gross, cents(discount + gross * Math.min(share, 100) / 100));
    const rest = gross ? (gross - discount) / gross : 0, taxes = new Map(); for (const l of lines) if (l.tax) { const k = l.tax.name + '\n' + l.tax.percent, t = taxes.get(k) || { ...l.tax, on: 0 }; t.on += l.qty * l.unit * rest; taxes.set(k, t); }
    const tax = [...taxes.values()].map(t => ({ name: t.name, percent: t.percent, amount: cents(t.on * t.percent / 100) })), total = cents(gross - discount + tax.reduce((n, t) => n + t.amount, 0));
    const currency = head.currency || (way.map(w => w.intent.currency).find(Boolean) || ''), now = head.marks.get(MIN), min = amountIn(now) ?? (partIn(now) > 0 ? cents(total * partIn(now) / 100) : null);
    return { lines, offs, bad, discount, tax, total, currency, due: dueIn(head.marks.get(DUE), day), min: min !== null && min > 0 && min < total ? min : null, noRefunds: head.marks.has(NO_REFUNDS), left,
      print: printOf([currency, lines.map(l => [l.intent, l.qty, money(l.unit)]), money(discount), tax]) + '.' + printOf([start, chose]) };
  }
  // The link that says an invoice was sent keeps it line by line: PayPal's id, the number it wears, how it stands, "CAD 105.00",
  // the fingerprint of its lines, where it is paid, what is still owed, the day it is due, what is on it ("123x2 456x1":
  // intents and how many of each) and when it was sent. The earlier platform kept that it was sent and no more: there is nothing to ask PayPal by.
  const read = l => { const [id, number, status, amount, print, url, left, due, lines, at] = String(l.value || '').split('\n').map(x => x.trim());
    return id ? { link: N(l.id), id, number: number || '', status: (status || '').toUpperCase(), total: (amount || '').split(' ')[1] || '', currency: (amount || '').split(' ')[0] || '', print: print || '', url: /^https:\/\//.test(url || '') ? url : '', left: left || '', due: due || '', lines: lines || '', at: at || (l.time ? new Date(l.time).toISOString() : '') } : null; };
  const valueOf = v => [v.id, v.number || '', v.status || '', (v.currency || '') + ' ' + money(v.total || 0), v.print || '', v.url || '', v.left || '', v.due || '', v.lines || '', v.at || ''].join('\n');
  // the invoice this member was last sent for a part, in this tree, or null
  async function sentFor(me, tree, start) {
    const [l] = await mench.links(q, { entity_type: TYPE.invoice, entity_in: me.id, intent_in: start, intent_out: tree.root }, 'id, value, entity_creator AS creator', 'id + 0 DESC', 1), v = l ? read(l) : null;
    return v ? { ...v, conn: N(l.creator) } : null;                     // conn: the PayPal connection it went out through
  }
  // Every invoice Mench holds, or the one PayPal calls by this id: { id, creator, entity_in: who owes it, intent_in: the part, intent_out: the tree, value, site }
  const all = (id = '') => mench.interactions(q, { with: { l: 'id' }, entity_type: TYPE.invoice, 'l.entity_type': TYPE.invoice, if: `(:x = '' OR l.value LIKE :x || '%')`, given: { x: /^[A-Z0-9-]{0,80}$/.test(id) ? id : '?' } }, 'l.id, l.entity_creator AS creator, l.entity_in, l.intent_in, l.intent_out, l.value, c.entity_domain AS site, c.time', 'l.id DESC', 5000);
  // at: { site, by, who, start, root }. What is written of an invoice: how it stands now, over what stood before, and a payment, once
  async function keep(at, v, replaces, paid) {
    return together(pool, async run => {
      if (replaces && !(await mench.links(run, { id: replaces }, '1')).length) return false;      // another server kept it a moment ago
      if (replaces) await mench.takeBack(run, at.site, at.by, replaces);
      const now = v ? await mench.write(run, at.site, at.by, TYPE.invoice, { entity_in: at.who, intent_in: at.start, intent_out: at.root, value: valueOf(v) }) : 0;
      if (paid) await mench.write(run, at.site, at.by, TYPE.paid, { entity_in: at.who, intent_in: at.start, intent_out: at.root, value: paid });
      return now || true;
    });
  }
  // An invoice as PayPal says it stands now, kept where that is news. A payment is written once, as the earlier platform wrote
  // it: a Pay link from the member at the intent. row: one of all(), whose creator is the PayPal connection it went out through
  async function settle(row) {
    const had = read(row), conn = N(row.creator), now = await (await clientFor(conn)).invoices.get(had.id); if (!now || !now.status) return had;
    const v = { ...had, status: now.status, url: now.url || had.url, number: now.number || had.number, total: had.total || now.total, currency: had.currency || now.currency, left: now.due || had.left, due: now.by || had.due };
    if (valueOf(v) === valueOf(had)) return had;
    const news = whole(v.status) && !whole(had.status), at = { site: N(row.site), by: conn, who: N(row.entity_in), start: row.intent_in, root: row.intent_out };
    if (!(await keep(at, v, had.link, news ? v.currency + ' ' + money(v.total) + '\n' + had.id + '\n' + new Date().toISOString() : null))) return had;
    if (v.status !== had.status) log('[invoice] invoice ' + had.id + ' of member ' + row.entity_in + ' is ' + v.status + ': ' + v.currency + ' ' + money(v.total) + (N(v.left) ? ', ' + money(v.left) + ' still owed' : ''));
    return v;
  }
  // PayPal called: this invoice changed
  async function changed(conn, id) { let n = 0; for (const row of await all(id)) if (N(row.creator) === N(conn.id) && read(row).id === id) { await settle(row); n++; } return n; }
  // The ones still open, asked about in turn, should a call have been missed: sixty at a time, the one asked longest ago first
  const asked = new Map();
  async function look(now = Date.now()) {
    const open = (await all()).filter(r => { const v = read(r); return v && v.status && !whole(v.status) && !over(v.status) && now - Date.parse(v.at) < 400 * 86400000; });
    open.sort((a, b) => (asked.get(read(a).id) || 0) - (asked.get(read(b).id) || 0)); let moved = 0;
    for (const row of open.slice(0, 60)) {
      const had = read(row), first = !asked.has(had.id); asked.set(had.id, now);
      if (had.status === 'DRAFT') { if (now - Date.parse(had.at) < 600000) continue; await turn('invoice:' + row.entity_in + ':' + row.intent_in, async () => { const conn = await clientFor(N(row.creator)), it = await conn.invoices.get(had.id); if (it && it.status === 'DRAFT') { await conn.invoices.send(had.id); log('[invoice] ' + had.id + ' was on its way out when a server stopped, and is sent now'); } }).catch(e => { if (first) log('[invoice] ' + had.id + ' could not be sent: ' + String(e && e.message).slice(0, 160)); }); }
      const v = await settle(row).catch(e => { if (first) log('[invoice] ' + had.id + ' could not be asked about: ' + String(e && e.message).slice(0, 160)); return had; });
      if (v.status !== had.status) moved++;
    }
    return moved ? moved + (moved === 1 ? ' invoice' : ' invoices') + ' stood otherwise than PayPal had told' : '';
  }
  // what a member is shown of an invoice
  const shown = (v, inv) => ({ number: v.number, state: stateOf(v.status), total: money(v.total || 0), currency: v.currency, url: v.url, ...(inv ? { lines: inv.lines.map(l => ({ name: l.name, about: l.about || undefined, qty: l.qty, unit: money(l.unit), amount: money(l.qty * l.unit) })), discount: inv.discount ? money(inv.discount) : undefined, tax: inv.tax.length ? inv.tax.map(t => ({ name: t.name || '', percent: t.percent, amount: money(t.amount) })) : undefined, due: inv.due || undefined, min: inv.min ? money(inv.min) : undefined } : {}) });

  // One member's invoice for one part is made by one hand at a time, on whichever server (apps/6172865.claims.js): two presses in the same
  // moment would be two invoices. Whoever comes second finds the first one's and sends nothing; what cannot be claimed is not sent.
  async function turn(name, work) {
    let got = false; for (let i = 0; i < 120 && !(got = await claim.take(name)); i++) await new Promise(r => setTimeout(r, 250));
    if (!got) throw new Error('the invoice before it was not done within 30 seconds');
    try { return await work(); } finally { await claim.free(name).catch(() => {}); }
  }
  const inTurn = (last => work => (last = last.then(work, work)))(Promise.resolve());      // where only so many are left, one buyer after the other: two never take the last one
  // After a step: is a part of this tree that makes an invoice complete now? Then the invoice is made and sent.
  //   → null (nothing to do with invoices), or { sent | stands | held | nothing, ... } for the page to say
  async function after(site, me, body) {
    if (!me) return null;
    const tag = s => String(s || '').replace(/^#/, '').toLowerCase();
    const [root] = await mench.intents(q, { named: tag(body.root) }, 'id');
    if (!root) return null;
    const tree = await treeOf(String(root.id));
    if (!tree) return null;
    const at = [...tree.intents.values()].find(p => p.hashtag.toLowerCase() === tag(body.intent));
    if (!at) return null;
    const walk = await walkOf(me, tree), out = [];
    for (const start of tree.starts) {
      const { way, complete } = wayOf(tree, walk, start);
      if (!way.some(w => w.intent.id === at.id) || !complete) continue;      // the step was elsewhere, or the part is not finished
      const go = () => turn('invoice:' + me.id + ':' + start, () => send(site, me, tree, start, way, walk.went));
      out.push(await (way.some(w => w.intent.marks.has(STOCK)) ? inTurn(go) : go()));
    }
    return out.filter(Boolean)[0] || null;
  }
  const mayOf = async conn => { const who = new Set((await bills()).map(N)); return creator => who.has(N(creator)) || N(creator) === N(conn.creator); };      // whose part of a form makes an invoice: whoever may manage the billing (`bills`: rights.js), or made the PayPal connection
  async function send(site, me, tree, start, way, went) {
    const head = tree.intents.get(start), conn = await connFor(site);
    if (!conn) return { held: Sx('SayThisPartMakesAnInvoiceAndNoPayPalAccountIsCo02op', "This part makes {an invoice}, and no {PayPal} account is connected for this {site} yet. Your answers are kept") };
    const may = await mayOf(conn);
    if (!may(head.creator)) { log('[invoice] #' + head.hashtag + ' sends nothing: its writer may not manage the billing and did not make @' + conn.handle); return null; }
    const day = await today(site), inv = invoiceOf(tree, start, way, may, went, day), at = { site: site.id, by: N(conn.id), who: me.id, start, root: tree.root }, client = await clientFor(conn.id);
    if (inv.bad.length) { log('[invoice] #' + head.hashtag + ': the price of "' + inv.bad[0] + '" cannot be worked out: no invoice for member ' + me.id); return { held: Sx('SayThePriceOfCannotBeWorkedOutSoNothingWasSentY007w', "The price of “{}” cannot be worked out, so nothing was sent. Your answers are kept, and whoever wrote it can put it right", inv.bad[0]) }; }
    let had = await sentFor(me, tree, start);
    const old = had && had.conn !== N(conn.id) ? await clientFor(had.conn) : client;
    // one that a server was about to send when it stopped: PayPal says whether it went out. One that did not is made again
    if (had && had.status === 'DRAFT') {
      const now = await old.invoices.get(had.id);
      if (now && now.status && now.status !== 'DRAFT') { const v = { ...had, status: now.status, url: now.url || had.url, number: now.number || had.number, left: now.due || had.left }; had = { ...v, link: await keep({ ...at, by: had.conn }, v, had.link, null) }; }
      else { if (now) await old.invoices.remove(had.id); had = { ...had, status: 'CANCELLED' }; }
    }
    // The earlier one is called off before anything else goes out, so nobody holds two. Paid meanwhile, it stands, and this says so; one PayPal will not call off throws, and nothing is sent
    const callOff = async () => {
      if (!had || over(had.status)) return null;
      const now = await old.invoices.get(had.id); if (!now || over(now.status)) return null;
      if (stateOf(now.status) !== 'sent') return { stands: shown({ ...had, status: now.status, url: now.url || had.url }, null), paid: Sx('SayYourInvoiceIsAlreadyPaidSoItStaysAsItIsWrite2wsk', "Your {invoice} {} is already paid, so it stays as it is. Write to the organiser to change it", had.number || had.id) };
      await old.invoices.cancel(had.id); return null;
    };
    if (!inv.lines.length || inv.total <= 0) {
      if (!had || over(had.status)) return had ? null : { nothing: Sx('SayNothingYouChoseHereHasAPriceSoNoInvoiceWasMa97xz', "Nothing you chose here has a price, so no {invoice} was made") };
      const stays = await callOff(); if (stays) return stays;
      await keep({ ...at, by: had.conn }, { ...had, status: 'CANCELLED', left: '' }, had.link, null);
      return { nothing: Sx('SayWhatYouChoseNowCostsNothingSoYourInvoiceWasC3h12', "What you chose now costs nothing, so your {invoice} {} was cancelled", had.number || had.id) };
    }
    if (!inv.currency) { log('[invoice] #' + head.hashtag + ' names no currency: no invoice for member ' + me.id); return { held: Sx('SayThisInvoiceNamesNoCurrencyYetSoItWasNotSentY1231', "This {invoice} names no currency yet, so it was not sent. Your answers are kept, and whoever wrote this was told") }; }
    if (had && samePrint(had.print, inv.print) && !over(had.status)) return { stands: shown(had, money(had.total) === money(inv.total) ? inv : null) };
    const all = [...inv.lines, ...inv.offs], gone = all.some(l => l.stock !== null) ? await takenOf(had) : new Map(), short = all.find(l => l.stock !== null && (gone.get(l.id) || 0) + l.qty > l.stock);
    if (short) { const left = Math.max(0, short.stock - (gone.get(short.id) || 0)); return { held: left ? Sx('SayOnlyLeftOfChooseFewerAndGoOn8zkn', "Only {} left of “{}”. Choose fewer and go on", left, short.name) : Sx('SayIsSoldOut4uzg', "“{}” is sold out", short.name) }; }
    const email = String(await emailOf(me.id) || '').trim();
    if (!email) return { held: Sx('SayYourInvoiceIsReadyAndYouKeepNoEmailAddressTo1yrc', "Your {invoice} is ready, and you keep no email address to send it to. Add one to your {profile}, then go through this step again") };
    if (!maySend(me.id)) return { held: Sx('SayThatIsALotOfInvoicesInOneHourTryAgainALittle6e8u', "That is a lot of {invoices} in one hour. Try again a little later") };
    const stays = await callOff(); if (stays) return stays;
    // whose account it goes out under, where the app may read that: PayPal asks for the merchant's own address
    const names = String(me.name || me.handle || '').trim().split(/\s+/), who = conn.email ? null : await client.me().catch(() => null), acct = conn.email || (who && who.email) || '', worth = value => ({ currency_code: inv.currency, value: money(value) });
    const draft = {
      detail: { currency_code: inv.currency, invoice_date: day, reference: ('#' + head.hashtag + ' @' + me.handle).slice(0, 120), note: Sx('SayMadeFromYourAnswersOn76ym', "{}Made from your answers on {}.", plain(head.title) ? plain(head.title) + '. ' : '', site.name),
        ...(inv.noRefunds ? { term: Sx('SayFinalSaleNoRefunds0fzp', "Final sale: no refunds.") } : {}), payment_term: inv.due && inv.due >= day ? { due_date: inv.due } : { term_type: 'DUE_ON_RECEIPT' } },
      ...(acct ? { invoicer: { email_address: acct } } : {}),
      primary_recipients: [{ billing_info: { email_address: email, ...(names[0] ? { name: { given_name: names[0].slice(0, 140), ...(names.length > 1 ? { surname: names.slice(1).join(' ').slice(0, 140) } : {}) } } : {}) } }],
      items: inv.lines.map(l => ({ name: plain(l.name, '#' + l.intent), ...(plain(l.about) ? { description: plain(l.about) } : {}), quantity: String(l.qty), unit_amount: worth(l.unit), ...(l.tax ? { tax: { name: l.tax.name || Sx('SayTax', "Tax"), percent: String(l.tax.percent) } } : {}), unit_of_measure: 'QUANTITY' })),
      configuration: { allow_tip: false, tax_calculated_after_discount: true, tax_inclusive: false, ...(inv.min ? { partial_payment: { allow_partial_payment: true, minimum_amount_due: worth(inv.min) } } : {}) },
      ...(inv.discount ? { amount: { breakdown: { discount: { invoice_discount: { amount: worth(inv.discount) } } } } } : {}) };
    // It is made, added up by PayPal, kept here, and only then sent. Where PayPal comes to another sum than the one worked out here (but for the
    // cent a tax may be rounded by), nothing goes out. Whatever stops in between leaves a draft nobody was sent, which the next look finds
    const id = await client.invoices.create(draft), drop = () => client.invoices.remove(id).catch(() => {}), sum = await client.invoices.get(id).catch(() => null), total = sum && sum.total !== '' ? N(sum.total) : NaN;
    if (!(Math.abs(total - inv.total) < 0.011 * (inv.tax.length ? inv.lines.length : 0) + 0.001)) { await drop(); log('[invoice] #' + head.hashtag + ' comes to ' + money(inv.total) + ' here and to ' + (sum ? sum.total : 'nothing') + ' at PayPal: nothing was sent to member ' + me.id);
      return { held: Sx('SayPayPalAddsThisUpToAnotherAmountThanThisSiteD02b0', "{PayPal} adds this up to another amount than this site does, so nothing was sent. Your answers are kept") }; }
    let v = { id, number: sum.number || '', status: 'DRAFT', total, currency: inv.currency, print: inv.print, url: sum.url || '', left: money(total), due: inv.due || '', lines: all.map(l => l.id + 'x' + l.qty).join(' '), at: new Date().toISOString() };
    const link = await keep(at, v, had ? had.link : null, null).catch(async e => { await drop(); throw e; });
    if (!link) { await drop(); throw new Error('the invoice before it changed meanwhile'); }
    try { await client.invoices.send(id); }
    catch (e) { const now = await client.invoices.get(id).catch(() => null); if (!now || now.status === 'DRAFT') { if (now) { await drop(); await keep(at, null, link, null); } throw e; } }      // (one that went out all the same is kept as sent)
    const now = await client.invoices.get(id).catch(() => null);
    v = { ...v, number: (now && now.number) || v.number, status: (now && now.status) || 'SENT', url: (now && now.url) || v.url, left: (now && now.due) || v.left }; if (v.status === 'DRAFT') v.status = 'SENT';
    await keep(at, v, link, null);
    log('[invoice] member ' + me.id + ' was sent invoice ' + id + ' through @' + conn.handle + ' for #' + head.hashtag + ': ' + inv.lines.length + ' lines, ' + inv.currency + ' ' + money(total) + (had ? ' (their earlier one, ' + had.id + ', was cancelled)' : ''));
    return { sent: shown(v, inv), to: email.replace(/^(.).*(@.*)$/, '$1…$2') };
  }
  // The intents of a tree that wait for this member's payment (@AfterPayment): id → how much of it, in percent. What only they lead to waits with them.
  // Paid is what stands paid on every invoice their way led through; a part that came to nothing asks for nothing, and one paid back closes them again
  const shareOf = v => whole(v.status) ? 1 : over(v.status) || !N(v.total) || v.left === '' ? 0 : Math.max(0, 1 - N(v.left) / N(v.total));
  async function waiting(site, me, root) {
    const { after } = await rules(), out = new Map(); if (!after || !(await mench.links(q, { entity_in: after, entity_type: TYPE.mention, intent_out: mench.NONE }, '1', '', 1)).length) return out;
    const tree = await treeOf(String(root)); if (!tree) return out;
    const least = new Map(), down = (id, n) => { const p = tree.intents.get(id); if (!p) return; const m = p.marks.has(after) ? Math.max(n, partIn(p.marks.get(after)) > 0 ? Math.min(100, partIn(p.marks.get(after))) : 100) : n; if (least.has(id) && least.get(id) <= m) return; least.set(id, m); for (const k of p.next) down(k, m); };
    down(tree.root, 0); if (![...least.values()].some(n => n > 0)) return out;
    const walk = me ? await walkOf(me, tree) : { started: false, went: new Map(), skipped: new Set(), picks: new Map() }, conn = await connFor(site), may = conn ? await mayOf(conn) : () => true, on = new Set(wayOf(tree, walk, tree.root).way.map(w => w.intent.id));
    let paid = me ? 1 : 0;
    for (const start of tree.starts.filter(x => on.has(x) && may(tree.intents.get(x).creator))) {
      const { way, complete } = wayOf(tree, walk, start), had = complete && me ? await sentFor(me, tree, start) : null, inv = complete && !had ? invoiceOf(tree, start, way, may, walk.went) : null;
      paid = Math.min(paid, !complete ? 0 : had ? shareOf(had) : inv.total > 0 || inv.bad.length ? 0 : 1);
    }
    for (const [id, n] of least) if (n > 0 && paid * 100 + 0.01 < n) out.set(id, n);
    return out;
  }
  // What a member is told of each priced intent of a tree before they choose it: id → { price or off (in percent), currency, per: what it is counted by, tax }, and
  // of the intent that starts the part its terms. Its own words then say it no second time: the lines that reference these entities are left out (words)
  const RULES = rule => [PRICE, DUE, MIN, NO_REFUNDS, INVOICE, TICKET, MAX, LEAST, STOCK, rule.tax, rule.after, ...rule.by.keys()].filter(Boolean);
  async function told(root, site) {
    const out = new Map(), tree = await treeOf(String(root)); if (!tree) return { on: out, words: t => t };
    const { rule } = tree, day = await today(site);
    for (const start of tree.starts) {
      const head = tree.intents.get(start), m = head.marks, seen = new Set(), tax = taxIn(m.get(rule.tax)), ids = []; let currency = head.currency;
      const down = id => { const p = tree.intents.get(id); if (!p || seen.has(id) || (id !== start && p.marks.has(rule.after))) return; seen.add(id); ids.push(p); currency = currency || p.currency; p.next.forEach(down); }; down(start);
      for (const p of ids) { const own = p.marks.has(rule.tax) && p !== head ? taxIn(p.marks.get(rule.tax)) : null, said = p.marks.get(PRICE), unit = amountIn(said), off = partIn(said);
        if (p.marks.has(PRICE) && (unit !== null || off < 0)) out.set(p.id, { ...(unit === null ? { off: -off } : unit < 0 ? { less: money(-unit) } : { price: money(unit) }), currency, per: [...rule.by].filter(([k]) => p.marks.has(k)).map(([, name]) => name), tax: own ? (own.name ? own.name + ' ' : '') + own.percent + '%' : undefined }); }
      out.set(start, { ...(out.get(start) || {}), currency, terms: { tax: tax && tax.percent ? (/%/.test(tax.name) ? tax.name : (tax.name ? tax.name + ' ' : '') + tax.percent + '%') : '', due: dueIn(m.get(DUE), day), now: partIn(m.get(MIN)) > 0 ? partIn(m.get(MIN)) + '%' : amountIn(m.get(MIN)) > 0 ? currency + ' ' + money(amountIn(m.get(MIN))) : '', final: m.has(NO_REFUNDS) } });
    }
    const list = RULES(rule), names = (await mench.entities(q, { if: '(id = ANY(:list::bigint[]) OR id IN (SELECT entity_out FROM mench.active_links WHERE entity_in = :currencies AND entity_type = :include AND intent_in IS NULL AND intent_out IS NULL))', given: { list, currencies: CURRENCIES, include: INCLUDE } }, 'lower(handle) AS h')).map(r => r.h);
    const mine = new Set(names); return { on: out, words: t => String(t || '').split('\n').filter(l => { const at = /^\s*@([A-Za-z0-9_.]+)/.exec(l); return !at || !mine.has(at[1].toLowerCase()); }).join('\n').trim() };
  }
  // Why a step cannot be taken yet, or ''
  async function holds(site, me, body) {
    const tag = v => String(v || '').replace(/^#/, '').toLowerCase(), found = await mench.intents(q, { named: [tag(body.root), tag(body.intent)] }, 'id, lower(hashtag) AS h'), idIn = h => (found.find(p => p.h === tag(h)) || {}).id;
    const n = idIn(body.root) && idIn(body.intent) ? (await waiting(site, me, idIn(body.root))).get(String(idIn(body.intent))) : 0;
    return !n ? '' : n < 100 ? Sx('SayThisOpensOnceOfYourInvoiceIsPaid5egb', "This opens once {}% of your {invoice} is paid", n) : Sx('SayThisOpensOnceYourInvoiceIsPaid', "This opens once your {invoice} is paid");
  }
  // What a member's invoices in a tree are now: read again from PayPal where one is not settled, so that one paid there
  // says so here. A payment is written once, as the old platform wrote it: a Pay link from the member at the intent.
  async function mine(site, me, rootTag) {
    if (!me) return [];
    const [root] = await mench.intents(q, { named: String(rootTag || '').replace(/^#/, '') }, 'id');
    const tree = root ? await treeOf(String(root.id)) : null;
    if (!tree) return [];
    const out = [];
    for (const start of tree.starts) {
      const [row] = await mench.links(q, { with: { c: 'id' }, entity_type: TYPE.invoice, entity_in: me.id, intent_in: start, intent_out: tree.root }, 'l.id, l.entity_creator AS creator, l.entity_in, l.intent_in, l.intent_out, l.value, c.entity_domain AS site, c.time', 'l.id + 0 DESC', 1);
      let had = row ? read(row) : null; if (!had) continue;
      if (!whole(had.status) && !over(had.status)) had = await settle(row).catch(e => { log('[invoice] the state of ' + had.id + ' was not kept: ' + String(e && e.message).slice(0, 160)); return had; });
      if (had.status !== 'DRAFT') out.push({ intent: tree.intents.get(start).hashtag, ...shown(had, null) });
    }
    return out;
  }
  // How many of each intent are on invoices that stand (one cancelled or refunded gives them back). but: an invoice about to be replaced
  async function takenOf(but = null) {
    const out = new Map();
    for (const row of await all()) { const v = read(row); if (!v || over(v.status) || (but && v.link === but.link)) continue; for (const m of v.lines.matchAll(/(\d+)x(\d+)/g)) out.set(m[1], (out.get(m[1]) || 0) + N(m[2])); }
    return out;
  }

  /* ---------- the app's own page ---------- */
  // How an invoice stands, in the four lists of the page: owed, late (as the rules on Mench call one, by how many days its day has passed by the site's clock), paid, and over (cancelled or refunded)
  const listOf = (v, day) => whole(v.status) || stateOf(v.status) === 'pending' ? 'paid' : over(v.status) ? 'over' : warns.of('InvoiceDueDate').says({ past: warns.past(v.due, day) }).includes('late') ? 'late' : 'owed';
  const add = (sum, currency, amount) => { if (currency) sum[currency] = Math.round(((sum[currency] || 0) + N(amount || 0)) * 100) / 100; };
  // The invoices this reader may see: their own, the ones of a part they wrote, the ones sent through a PayPal connection of
  // theirs, and every one for whoever may manage the billing (rights.js); and, for whoever has them, the sales that are closed.
  const bossOf = me => may(me, 'MayManageBilling') && !me.viaKey;
  async function theirs(me) {
    const [every, day] = await Promise.all([all(), today()]), asked = every.map(r => ({ r, v: read(r) })).filter(x => x.v), rows = asked.filter(x => x.v.status !== 'DRAFT'), boss = bossOf(me);      // (one on its way out is nobody's yet)
    const intents = new Map((rows.length ? await mench.intents(q, { id: [...new Set(rows.map(x => String(x.r.intent_in)))] }, 'id, hashtag, entity_creator AS creator, body') : []).map(p => [String(p.id), p]));
    const made = new Set((await mench.entities(q, { id: [...new Set(rows.map(x => N(x.r.creator)))], entity_creator: me.id }, 'id')).map(r => N(r.id)));
    const seen = rows.filter(x => { x.mine = N(x.r.entity_in) === N(me.id); x.p = intents.get(String(x.r.intent_in)); x.runs = boss || made.has(N(x.r.creator)) || (x.p && N(x.p.creator) === N(me.id)); x.tab = listOf(x.v, day); return x.mine || x.runs; });
    return { boss, seen, older: boss ? every.length - asked.length : 0 };
  }
  const unpaid = async me => (await theirs(me)).seen.filter(x => x.tab === 'owed' || x.tab === 'late').length;
  async function list(me, { tab = '', before = '', per = 40 } = {}) {
    const { boss, seen, older } = await theirs(me);
    const tabs = ['owed', 'late', 'paid', 'over'].map(key => { const of = seen.filter(x => x.tab === key), sum = {}; for (const x of of) add(sum, x.v.currency, key === 'owed' || key === 'late' ? x.v.left || x.v.total : x.v.total); return { key, n: of.length, sum }; });
    const shut = await closedCount(me, boss); if (shut) tabs.push({ key: 'closed', n: shut, sum: {} });
    if (tab === 'closed' && shut) return { tabs, tab, ...(await closed(me, { before, per })) };
    const now = tabs.some(t => t.key === tab) ? tab : (tabs.find(t => t.key === 'late' && t.n) || tabs.find(t => t.key !== 'closed' && t.n) || tabs[0]).key, of = seen.filter(x => x.tab === now && (!/^\d+$/.test(before) || N(x.r.id) < N(before))), page = of.slice(0, per);
    const people = new Map((page.length ? await mench.entities(q, { id: [...new Set(page.map(x => N(x.r.entity_in)))] }, 'id, handle, name, cover') : []).map(u => [N(u.id), { handle: u.handle, name: u.name || u.handle, cover: u.cover || '' }]));
    const names = await pub.lookup(q, page.map(x => titleOf(x.p && x.p.body)));
    return { tabs, tab: now, more: of.length > per ? String(page[page.length - 1].r.id) : '', older,
      rows: page.map(x => ({ id: String(x.r.id), number: x.v.number, state: stateOf(x.v.status), currency: x.v.currency, total: money(x.v.total || 0), left: x.v.left ? money(x.v.left) : '', due: x.v.due, at: x.v.at, who: people.get(N(x.r.entity_in)) || null,
        intent: x.p ? { hashtag: x.p.hashtag, title: pub.named(titleOf(x.p.body), names) || '#' + x.p.hashtag } : null, url: x.mine && !whole(x.v.status) && !over(x.v.status) ? x.v.url : '', paypal: x.runs && /^INV2-/.test(x.v.id) ? 'https://www.' + (x.v.url.includes('.sandbox.') ? 'sandbox.' : '') + 'paypal.com/invoice/details/' + x.v.id : '' })) };
  }

  /* ---------- the payment steps of the earlier platform ---------- */
  // Is this intent on sale in the tree that starts at `root`: does it start a part that makes an invoice there, or an intent that leads to it?
  const onSale = async (run, root, id) => (await run(`WITH RECURSIVE down(id) AS (SELECT $5::bigint UNION SELECT l.intent_out FROM down JOIN mench.active_links l ON l.intent_in = down.id AND l.entity_type = $2 AND l.intent_out IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL),
      up(id) AS (SELECT $1::bigint UNION SELECT l.intent_in FROM up JOIN mench.active_links l ON l.intent_out = up.id AND l.entity_type = $2 AND l.intent_in IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL)
    SELECT 1 FROM up JOIN down USING (id) JOIN mench.active_links m ON m.intent_in = up.id AND m.entity_in = $3 AND m.entity_type = $4 AND m.intent_out IS NULL LIMIT 1`, [id, TYPE.next, INVOICE, TYPE.mention, root])).length > 0;
  // The sales that are closed: every ticket that no part that makes an invoice leads to, each with its price; the ones that have one first, the newest first. Or only how many
  const SHUT = what => `WITH RECURSIVE sold(id) AS (SELECT intent_in FROM mench.active_links WHERE entity_in = ${INVOICE} AND entity_type = ${TYPE.mention} AND intent_out IS NULL UNION SELECT l.intent_out FROM sold JOIN mench.active_links l ON l.intent_in = sold.id AND l.entity_type = ${TYPE.next} AND l.intent_out IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL)
    SELECT ${what} FROM mench.active_intents p WHERE p.body IS NOT NULL AND ($1::bigint = 0 OR p.entity_creator = $1::bigint) AND p.id IN (SELECT intent_in FROM mench.active_links WHERE entity_in = ${TICKET} AND entity_type = ${TYPE.mention} AND intent_out IS NULL) AND p.id NOT IN (SELECT id FROM sold)`;
  const closedCount = async (me, boss) => N((await q(SHUT('count(*) AS n'), [boss ? 0 : me.id]))[0].n);
  async function closed(me, { before = '', per = 40 } = {}) {
    const from = /^\d{1,6}$/.test(before) ? N(before) : 0, rows = await q('SELECT * FROM (' + SHUT(`p.id, p.hashtag, p.body, (SELECT m.value FROM mench.active_links m WHERE m.intent_in = p.id AND m.entity_in = ${PRICE} AND m.entity_out IS NULL AND m.intent_out IS NULL ORDER BY m.id LIMIT 1) AS price,
      (SELECT upper(btrim(c.value)) FROM mench.active_links m JOIN mench.active_links c ON c.entity_in = ${CURRENCIES} AND c.entity_out = m.entity_in AND c.entity_type = ${INCLUDE} AND c.intent_in IS NULL AND c.intent_out IS NULL AND c.value ~ '^\\s*[A-Za-z]{3}\\s*$' WHERE m.intent_in = p.id AND m.intent_out IS NULL ORDER BY m.id LIMIT 1) AS currency`)
      + ') x ORDER BY x.price IS NULL, x.id DESC OFFSET $2 LIMIT $3', [bossOf(me) ? 0 : me.id, from, per + 1]);
    const names = await pub.lookup(q, rows.map(r => titleOf(r.body))), page = rows.slice(0, per);
    return { rows: page.map(r => ({ sale: true, hashtag: r.hashtag, title: pub.named(titleOf(r.body), names) || '#' + r.hashtag, price: amountIn(r.price), currency: r.currency || '' })), more: rows.length > per ? String(from + per) : '' };
  }
  // Sold again, by whoever wrote it or may manage the billing: the intent starts a part that makes an invoice, as a new version of it
  async function sellAgain(site, me, tag) {
    const [p] = await mench.intents(q, { named: String(tag || '').replace(/^#/, ''), body: mench.SOME }, 'id, hashtag, entity_creator AS creator, body');
    if (!p || (N(p.creator) !== N(me.id) && !bossOf(me))) throw new pub.Say(Sx('SayOnlyWhoeverWroteItOrMayManageTheBillingSells8pnk', "Only whoever wrote it, or may manage the billing, sells it again"));
    const marks = new Map((await mench.links(q, { intent_in: p.id, entity_type: TYPE.mention, entity_in: [TICKET, PRICE, INVOICE], intent_out: mench.NONE }, 'entity_in, value')).map(r => [N(r.entity_in), String(r.value ?? '')]));
    if (!marks.has(TICKET) || marks.has(INVOICE)) throw new pub.Say(Sx('SayItIsOnSaleAlready', "It is on sale already"));
    if (amountIn(marks.get(PRICE)) === null) throw new pub.Say(Sx('SayItHasNoPriceAddOneToTheIntentFirstWithTheAmo336o', "It has no price. Add one to the {intent} first: @{} with the amount after it", (await mench.entities(q, { id: PRICE }, 'handle'))[0].handle));
    await pub.publish(pool, q, { site, me: { ...me, admin: bossOf(me) }, text: String(p.body).replace(/\s+$/, '') + '\n@' + INVOICE, hashtag: p.hashtag, edit: N(p.id), language: 'en' });
    log('[invoice] member ' + me.id + ' sells #' + p.hashtag + ' again');
    return { ok: true, hashtag: p.hashtag };
  }
  return { after, turn, samePrint, mine, waiting, told, holds, treeOf, walkOf, wayOf, invoiceOf, changed, look, list, unpaid, sellAgain, onSale, takenOf, plain, INVOICE };
};
