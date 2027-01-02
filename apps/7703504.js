// App 7703504 on mench.com: Log Expense (@LogExpense, born @Expenses): what somebody paid for a home, which a payroll pays back to them once it was approved. A tab of Operations and of Financials.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Who: a member who is in a project that has homes, its own or those of a project above it (apps/3900242.homes.js). What they fill in: which home it was for, what they already paid themselves, what it was for, and the receipt, a photo of
   what was bought, or both, each a photo or a PDF, sent first as sealed files (each opens only for those who may read the intent that shows it).

   What it does is not asked: it always moves the next payroll of whoever it is for. What they paid is added to it, and an amount below 0 is taken off, such as an advance they were given.

   Whom it is for: whoever logs it. Whoever has the key action @MayLogForOthers (rights.js) logs one for somebody else of that payroll too, one that is for no home, which then goes on the payroll they say, and what is taken off with no photo of anything.

   Which payroll it is for is not asked: it is that of the home's company in the home's currency (7687070.js, forHome), so an expense in San Francisco goes to the payroll of the USA and one in Vancouver to that of Canada.

   What it writes, as them, is one intent, an item of that payroll (7687070.items.js): a task of whoever approves it, who is told of it in Messages and finds it here. Approved, it is on the payroll of the day it was logged,
   and approved after that one closed, on the next. It is pending until that payroll is marked as paid: then it is finished, and a reply on it says when, how much and with which payroll (7687070.sheet.js).

   What it shows, of every payroll the member sees something of: their own, each with how it stands and the payroll that has it; for whoever runs the project, and for whoever is in it and was given to make its payrolls or to approve what was spent (rights.js), everybody's. What is still pending, and what is settled only
   where that is asked for. */
const Sx = require('../say');
const mench = require('../interactions'), { IMAGE } = require('../ids'), spaces = require('../spaces');
const { may } = require('../rights'), { amountOf } = require('./7687070'), { inert } = require('./7687070.items');
const N = Number, low = v => String(v || '').replace(/^@/, '').trim().toLowerCase(), cents = v => Math.round(v * 100) / 100;
const PAYS = require('../numbers')({ most: 'LargestExpense', shown: 'ExpensesShown', words: 'CharactersInWhatAnExpenseWasFor', files: 'FilesAtAStepOfAForm' });          // the largest expense, as Payroll's own, and how many are listed
/** An amount as somebody types it, with the sign of its currency or without: below 0 where a minus stands before its first digit, in any of the ways one is written @param {any} v @returns {number | null} */
const typed = v => { const s = String(v ?? '').replace(/[\u2212\u2013\u2014]/g, '-'), n = amountOf(s.replace(/-/g, '')); return n === null ? null : /^[^\d]*-/.test(s) ? -n : n; };

/* `payroll`: 7687070.js; `homes`: apps/3900242.homes.js; `asks`: what its form asks, in the words of the tree of intents it is (apps/6016312.trees.js, 7703504.forms.js); `kinds`: the entities a receipt stands under (a photo, a PDF); `files`: which of some entities are files, and where each opens (server.js) */
module.exports = ({ q, pub, payroll, homes, from = { task: async () => null, cleaning: async () => null }, kinds = async () => [IMAGE], files = async () => new Map(), asks = async () => undefined, log = () => {} }) => {
  const Say = pub.Say, known = async () => { const k = await payroll.ids(); return payroll.ready(k) && k.PayrollExpense && k.PayrollAdjustment ? k : null; };
  const notYet = () => new Say(Sx('SayReimbursementsAreNotReadyOnThisSiteYet', "{Reimbursements} are not ready on this {site} yet"));

  // What the form needs: whether this member has anything to fill it in for, whether they may log for others, the payrolls something that is for no home can go on then (`own`), the currency they are paid in where that is one and
  // the same (`cur`: said before a home is picked), and what it asks
  async function form(me, k, all) { const got = await homes.of(me), any = may(me, 'MayLogForOthers') || undefined, can = !got || got.rows.length > 0 || (!!any && all.some(x => x.runs)), own = any ? all.filter(x => x.runs).map(({ handle, name }) => ({ handle, name })) : undefined, codes = new Set(all.map(x => x.code).filter(Boolean)), cur = codes.size === 1 ? [...codes][0] : undefined; return { can, any, own, cur, files: PAYS.files, asks: can ? await asks(me) : undefined, got }; }
  // Settled is what was paid, and what was declined
  const settled = r => (r.state === 'approved' ? !!(r.on && r.on.paid) : r.state !== 'waiting');

  /** GET /api/expenses: what is pending, of every payroll at once; ?done=1: what is settled; ?view=form: what the form alone needs, for its window over another page */
  async function page(me, query = {}) {
    if (!me) return { signin: true };
    const k = await known(); if (!k) return { ok: true, ready: false };
    const all = await payroll.theirs(me, k), { got, ...asked } = await form(me, k, all); if (query.view === 'form') return { ok: true, ready: true, ...asked };
    const every = (await Promise.all(all.map(async x => (await payroll.logged(me, k, x)).filter(r => !r.every).map(r => ({ ...r, space: { handle: x.handle, name: x.name } }))))).flat().sort((a, z) => z.at - a.at), done = every.filter(settled), open = every.filter(r => !settled(r)), some = query.done ? done : open, rows = some.slice(0, PAYS.shown);
    const named = new Map(((got && got.rows) || []).flatMap(h => h.all.map(x => [x.id, h.t]))), shows = rows.length ? await files([...new Set(rows.flatMap(r => r.refs))]) : new Map();
    return { ok: true, ready: true, ...asked, runs: all.some(x => x.makes || x.approves) || undefined, pending: open.length, settled: done.length, more: some.length > rows.length || undefined,
      rows: rows.map(({ refs, ...r }) => ({ ...r, place: refs.map(id => named.get(id)).find(Boolean), files: refs.map(id => shows.get(id)).filter(Boolean).map(f => ({ url: f.url, kind: f.kind, handle: f.handle, says: '' })) })) };
  }

  // The payroll one goes on: that of its home; for no home, the one that is said, where the member may log for others and runs it
  const goes = async (me, k, home, space) => home ? payroll.forHome(me, k, home) : space && may(me, 'MayLogForOthers') ? (await payroll.theirs(me, k)).find(x => x.runs && low(x.handle) === low(space)) || null : null;

  /** GET /api/expenses?view=for&listing=&space=: where an expense for that home goes, or one for no home: its payroll and currency, who approves it, and the payroll that has it; for whoever may log for others, whom it can be for */
  async function where(me, query = {}) {
    if (!me) return { signin: true };
    const k = await known(), home = k && query.listing ? await homes.one(me, query.listing) : null, x = k && (home || !query.listing) ? await goes(me, k, home, query.space) : null; if (!x) return { ok: true, home: home ? homes.shown(home) : undefined, none: true };
    const p = await spaces.now(), runs = spaces.runners(p, x.id).has(me.id), any = may(me, 'MayLogForOthers'), h = await payroll.items.hands(x.id), b = await payroll.bookOf(k, x), { start, end, pay } = b.on(b.today), sure = runs && h.alone(me.id), heads = sure ? [] : spaces.heads(p, x.id, me.id);
    const who = new Map((await mench.entities(q, { id: [...heads, ...(any ? x.people : [])] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), { handle: u.handle, name: u.name }]));
    return { ok: true, home: home ? homes.shown(home) : undefined, space: { handle: x.handle, name: x.name }, currency: { handle: x.currency.handle, name: x.currency.name, code: x.code }, period: { start, end, pay }, sure, heads: heads.map(id => (who.get(id) || {}).name).filter(Boolean),
      people: any ? [...x.people].filter(id => id !== me.id).map(id => who.get(id)).filter(Boolean).sort((a, z) => a.name.localeCompare(z.name)) : undefined };
  }

  /** POST /api/expenses { listing, stay, from, space, amount, words, files, person }: one is logged, below 0 what is taken off. { do: 'decide', space, item, to }: one is approved or declined */
  async function act(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const k = await known(); if (!k) throw notYet();
    if (body.do === 'decide') return payroll.act(site, me, { do: 'decide', space: body.space, item: body.item, to: body.to });
    const any = may(me, 'MayLogForOthers'), got = await homes.of(me); if (!got) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const home = low(body.listing) || !any ? await homes.one(me, body.listing) : null; if (!home && (low(body.listing) || !any || !low(body.space))) throw new Say(Sx('SayChooseAListingFromTheList', "Choose {a listing} from the list"));
    const x = await goes(me, k, home, body.space); if (!x) throw new Say(Sx('SayNoPayrollPaysForThatListingYetWhoeverRunsIts1ytq', "No {payroll} pays for that {listing} yet. Whoever runs its {space} starts one in {Payroll}"));
    if (home && low(body.space) && low(body.space) !== low(x.handle)) throw new Say(Sx('SayIsPaidForInByThePayrollOfUseTheFormOfThatSpa5j9y', "{} is paid for in {}, by the {payroll} of {}: use the {form} of that {space}", home.t, x.code, x.name));      // (walked as the form of one country)
    const amount = typed(body.amount), off = amount !== null && amount < 0, words = inert(body.words).slice(0, PAYS.words); if (!amount || Math.abs(amount) > PAYS.most) throw new Say(Sx('SayWriteTheAmountAsANumberSuchAs24509o4v', "Write the amount as a number, such as 24.50"));
    if (!words) throw new Say(Sx('SaySayWhatItWasFor', "Say what it was for"));
    // the receipt, a photo of the item, or both, sent by the member from this site. Only their own: a sealed file opens for whoever reads an intent that shows it, so an expense never shows somebody else's
    const sent = [...new Set([].concat(body.files || []).map(low).filter(Boolean))].slice(0, PAYS.files), own = new Map((sent.length ? await mench.entities(q, { named: sent, entity_creator: me.id, if: 'EXISTS (SELECT 1 FROM mench.active_links k WHERE k.entity_in = ANY(:kinds::bigint[]) AND k.entity_out = u.id AND k.entity_type = :include AND k.intent_in IS NULL AND k.intent_out IS NULL)', given: { kinds: await kinds(), include: pub.INCLUDE } }, 'u.id, u.handle') : []).map(u => [low(u.handle), u.handle]));
    if (sent.some(h => !own.has(h))) throw new Say(Sx('SayThatFileIsNotOnMenchSendItAgain0fjs', "That file is not on {Mench}. Send it again")); if (!sent.length && !(off && any)) throw new Say(Sx('SayAddTheReceiptAPhotoOfWhatYouBoughtOrBoth3qq3', "Add the receipt, a photo of what you bought, or both"));
    let who = { id: me.id, handle: me.handle, name: me.name || me.handle };
    if (low(body.person) && low(body.person) !== low(me.handle)) { if (!any) throw new Say(Sx('SayAnExpenseIsLoggedForYourself', "{An expense} is logged for yourself")); const [u] = x.people.size ? await mench.entities(q, { named: low(body.person), id: [...x.people] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []; if (!u) throw new Say(Sx('SayThatPersonIsNotInThisSpace', "That person is not in this {space}")); who = { id: N(u.id), handle: u.handle, name: u.name }; }
    const b = await payroll.bookOf(k, x), { start, end, pay } = b.on(b.today), says = off ? Sx('SayItIsTakenOffTheNextPayrollOf4lm5', "It is taken off the next {payroll} of {}.", inert(who.name)) : Sx('SayItIsAddedToTheNextPayrollOf3ez2', "It is added to the next {payroll} of {}.", inert(who.name));
    const stay = home && low(body.stay) ? await homes.here(me, home, { is: low(body.stay), only: true }) : null;      // (the stay it was for, where the link of the form names one of this home)
    // what it was spent for: the task it is logged from, such as a repair or a cleaning of this home, or the work that follows the stay its link names (apps/7938657.from.js). It answers that task, and names its stay
    const at = home && body.from ? await from.task(me, body.from) : null, its = at && (home.all || [home]).some(x => at.about.includes(N(x.id))) ? at : null, work = its || (stay ? await from.cleaning(stay.id) : null);
    const done = await payroll.items.add(site, me, k, { project: x, who, amount, back: !off, words, says, about: home ? home.t : '', refs: [...new Set([...(home ? [home.h] : []), ...(stay ? [stay.h] : []), ...(its && its.stay ? [its.stay] : [])]), ...sent.map(h => own.get(h))], ...(work ? { answers: work.tag } : {}), due: pay });
    if (!done.waits) payroll.soon(site, me, k, x, await payroll.company(k, x.id));      // (approved as it was written: it is on the payroll already)
    log('[expenses] member ' + me.id + ' logged one for project ' + x.id + ': #' + done.hashtag); return { ...done, says, amount, currency: x.code, space: { handle: x.handle, name: x.name }, period: { start, end, pay } };
  }

  // Does a payroll pay for what this member spends for this home (apps/3900242.homes.js)?
  const takes = async (me, home) => { const k = me ? await known() : null; return !!k && !!(await payroll.forHome(me, k, home)); };
  // The number beside the tab: how many are pending, of those the member sees
  /** What was spent on one day, by the clock of the project that pays it back, as far as this member sees it and nobody declined it, for Today (apps/7970729.js): { rows: [{ hashtag, title, amount, cur, place, who, waits: nobody approved it yet }], sums: { CAD: 24.5 } } @param {any} me @param {string} day */
  async function spent(me, day) {
    const k = me ? await known() : null, rows = /** @type {any[]} */ ([]), sums = /** @type {Record<string, number>} */ ({}); if (!k) return { rows, sums }; const all = await payroll.theirs(me, k), got = all.length ? await homes.of(me) : null, named = new Map(((got && got.rows) || []).flatMap(h => h.all.map(x => [x.id, h.t])));
    for (const x of all) { const b = await payroll.bookOf(k, x); for (const r of await payroll.logged(me, k, x)) if (r.back && !r.every && r.state !== 'declined' && b.dayOf(r.at) === day) { rows.push({ hashtag: r.hashtag, title: r.title, amount: r.amount, cur: r.cur, place: r.refs.map(id => named.get(id)).find(Boolean), who: r.who ? r.who.name : me.name || me.handle, waits: r.state === 'waiting' || undefined }); sums[r.cur] = cents((sums[r.cur] || 0) + r.amount); } }
    return { rows, sums };
  }
  async function open(me) { const k = me ? await known() : null; let n = 0; for (const x of k ? await payroll.theirs(me, k) : []) n += await payroll.waiting(me, k, x); return n; }

  return { page, where, act, open, spent, takes };
};
require('../numbers').live(module.exports, { inert, typed, get MOST() { return PAYS.most; } });
