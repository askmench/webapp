// App 7703504 on mench.com: Expenses (@Expenses): what somebody paid for a home, which a payroll pays back to them once it was approved. A tab of Operations and of Financials.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Who: a member who is in a project that has homes, its own or those of a project above it (homes.js). What they fill in: which home it was for, the amount, what it was for, and a receipt, sent first as a sealed file (it opens
   only for those who may read the intent that shows it). It can be taken off what they are paid as well, such as something of their own that was bought with the company's money; that needs no receipt.

   Which payroll it is for is not asked: it is that of the home's company in the home's currency (7687070.js, forHome), so an expense in San Francisco goes to the payroll of the USA and one in Vancouver to that of Canada.

   What it writes, as them, is one intent, an item of that payroll (7687070.items.js): a task of whoever approves it, who is told of it in Messages and finds it here. Approved, it is paid with the payroll of the day it was
   logged; approved after that one closed, with the next.

   What it shows, a payroll at a time: a member's own, each with how it stands and the payroll that pays it; for whoever runs the project everybody's, and first what waits for them. Whoever runs it logs one for
   somebody else too. */
const Sx = require('../say');
const mench = require('../ledger'), { IMAGE } = require('../ids'), spaces = require('../spaces');
const { amountOf } = require('./7687070'), { inert } = require('./7687070.items');
const N = Number, low = v => String(v || '').replace(/^@/, '').trim().toLowerCase(), cents = v => Math.round(v * 100) / 100;
const PAYS = require('../numbers')({ most: 'LargestExpense', shown: 'ExpensesShown', words: 'CharactersInWhatAnExpenseWasFor' });          // the largest expense, as Payroll's own, and how many are listed

/* `payroll`: 7687070.js; `homes`: homes.js; `kinds`: the entities a receipt stands under (a photo, a document); `files`: which of some entities are files, and where each opens (server.js) */
module.exports = ({ q, pub, payroll, homes, kinds = async () => [IMAGE], files = async () => new Map(), log = () => {} }) => {
  const Say = pub.Say, known = async () => { const k = await payroll.ids(); return payroll.ready(k) && k.PayrollExpense && k.PayrollAdjustment ? k : null; };
  const notYet = () => new Say(Sx('SayReimbursementsAreNotReadyOnThisSiteYet', "{Reimbursements} are not ready on this {site} yet"));

  // The payroll the tab opens on: the one that is asked for, else the first that waits for this member or pays them
  async function opening(me, k, want = '') { const all = await payroll.theirs(me, k); return { all, x: all.find(x => low(x.handle) === low(want)) || all.find(x => x.runs) || all.find(x => x.paid) || null }; }

  /** GET /api/expenses?space= */
  async function page(me, query = {}) {
    if (!me) return { signin: true };
    const k = await known(); if (!k) return { ok: true, ready: false };
    const { all, x } = await opening(me, k, query.space), got = await homes.of(me), can = !got || got.rows.length > 0; if (!x) return { ok: true, ready: true, none: true, can };
    const every = (await payroll.logged(me, k, x)).filter(r => !r.every), rows = every.slice(0, PAYS.shown), named = new Map(((got && got.rows) || []).map(h => [h.id, h.t])), shows = rows.length ? await files([...new Set(rows.flatMap(r => r.refs))]) : new Map(), owed = {};
    for (const r of every) if (r.state === 'approved' && !(r.on && r.on.shut) && r.who === null) owed[r.cur] = cents((owed[r.cur] || 0) + r.amount);
    return { ok: true, ready: true, can, spaces: all.map(({ handle, name, cover, runs }) => ({ handle, name, cover, runs })), space: { handle: x.handle, name: x.name, cover: x.cover }, runs: x.runs, owed, waits: every.filter(r => r.can).length, more: every.length > rows.length || undefined,
      rows: rows.map(({ refs, ...r }) => ({ ...r, place: refs.map(id => named.get(id)).find(Boolean), receipt: refs.map(id => shows.get(id)).filter(Boolean).map(f => ({ url: f.url, kind: f.kind, handle: f.handle }))[0] })) };
  }

  /** GET /api/expenses?view=for&listing=: where an expense for that home goes: its payroll and currency, who approves it, and the payroll that pays it; for whoever runs it, whom it can be for */
  async function where(me, query = {}) {
    if (!me) return { signin: true };
    const k = await known(), home = k && await homes.one(me, query.listing), x = home && await payroll.forHome(me, k, home); if (!x) return { ok: true, home: home ? homes.shown(home) : undefined, none: true };
    const p = await spaces.now(), runs = spaces.runners(p, x.id).has(me.id), h = await payroll.items.hands(x.id), b = await payroll.bookOf(k, x), { start, end, pay } = b.on(b.today), sure = runs && h.alone(me.id), heads = sure ? [] : spaces.heads(p, x.id, me.id);
    const who = new Map((await mench.entities(q, { id: [...heads, ...(runs ? x.people : [])] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), { handle: u.handle, name: u.name }]));
    return { ok: true, home: homes.shown(home), space: { handle: x.handle, name: x.name }, currency: { handle: x.currency.handle, name: x.currency.name, code: x.code }, period: { start, end, pay }, sure, heads: heads.map(id => (who.get(id) || {}).name).filter(Boolean),
      people: runs ? [...x.people].filter(id => id !== me.id).map(id => who.get(id)).filter(Boolean).sort((a, z) => a.name.localeCompare(z.name)) : undefined };
  }

  /** POST /api/expenses { listing, amount, words, receipt, off, person }: one is logged. { do: 'decide', space, item, to }: one is approved or declined */
  async function act(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const k = await known(); if (!k) throw notYet();
    if (body.do === 'decide') return payroll.act(site, me, { do: 'decide', space: body.space, item: body.item, to: body.to });
    const got = await homes.of(me); if (!got) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const home = await homes.one(me, body.listing); if (!home) throw new Say(Sx('SayChooseAListingFromTheList', "Choose {a listing} from the list"));
    const x = await payroll.forHome(me, k, home); if (!x) throw new Say(Sx('SayNoPayrollPaysForThatListingYetWhoeverRunsIts1ytq', "No {payroll} pays for that {listing} yet. Whoever runs its {space} starts one in {Payroll}"));
    const amount = amountOf(body.amount), off = body.off === true, words = inert(body.words).slice(0, PAYS.words); if (amount === null || amount <= 0 || amount > PAYS.most) throw new Say(Sx('SayAnAmountIsANumberAbove0SuchAs24503dib', "An amount is a number above 0, such as 24.50"));
    if (!words) throw new Say(Sx('SaySayWhatItWasFor', "Say what it was for"));
    // the receipt: a photo or a document the member sent from this site. Only their own: a sealed file opens for whoever reads an intent that shows it, so an expense never shows somebody else's
    const [file] = low(body.receipt) ? await mench.entities(q, { named: low(body.receipt), creator: me.id, if: 'EXISTS (SELECT 1 FROM mench.links k WHERE k.entity_in = ANY(:kinds::bigint[]) AND k.entity_out = u.id AND k.type = :include AND k.intent_in IS NULL AND k.intent_out IS NULL)', given: { kinds: await kinds(), include: pub.INCLUDE } }, 'u.id, u.handle') : [];
    if (!file && (!off || low(body.receipt))) throw new Say(Sx('SayAddTheReceiptAPhotoOrAPDF6eil', "Add the receipt: a photo or a PDF"));
    let who = { id: me.id, handle: me.handle, name: me.name || me.handle };
    if (low(body.person) && low(body.person) !== low(me.handle)) { const [u] = spaces.runners(await spaces.now(), x.id).has(me.id) ? await mench.entities(q, { named: low(body.person), id: [...x.people] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []; if (!u) throw new Say(Sx('SayThatPersonIsNotInThisSpace', "That person is not in this {space}")); who = { id: N(u.id), handle: u.handle, name: u.name }; }
    const b = await payroll.bookOf(k, x), { start, end, pay } = b.on(b.today), done = await payroll.items.add(site, me, k, { project: x, who, amount: off ? -amount : amount, back: !off, words, about: home.t, refs: [home.h, ...(file ? [file.handle] : [])], due: pay });
    log('[expenses] member ' + me.id + ' logged one for project ' + x.id + ': #' + done.hashtag); return { ...done, amount, currency: x.code, off, space: { handle: x.handle, name: x.name }, period: { start, end, pay } };
  }

  // The number beside the tab: the expenses of the payroll it opens on
  async function count(me) { const k = me ? await known() : null, { x } = k ? await opening(me, k) : {}; return x ? Math.min((await payroll.items.read(k, x.id, { of: x.runs ? 0 : me.id })).length, PAYS.shown) : 0; }

  return { page, where, act, count };
};
require('../numbers').live(module.exports, { inert, get MOST() { return PAYS.most; } });
