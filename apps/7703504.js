// App 7703504 on mench.com: Expenses (@Expenses): what somebody paid for a home, which a payroll pays back to them. A tab of Operations.
// What Mench is, in full: https://mench.com/about
/* Who: a member signed in on the site, for a space they are placed in whose currency is set (Spaces, @SpaceCurrency): the
   spaces whose payroll pays them.
   The space's currency is the expense's.
   What they choose: the space (where they belong to more than one with a currency), a listing Genie is on for among
   those its connections brought in (found by its nickname, title or address), the amount, a title, and a photo of the
   receipt, sent first as a sealed file (it opens only for those who may read the intent that shows it).
   What it writes, as them, one intent:
       <title>
       @Reimbursement <amount>
       @<the space's currency>
       @<the listing>
       @<the receipt's file>
       ;@<the space>
   limited to the space, as every intent of a payroll is, and read by who runs it and by whoever wrote it. Payroll (apps/7687070.js) pays it back to them in the period it
   was written in.
   What it shows: their expenses in one space, the newest first, each with the payroll it is paid back in; whoever runs the space sees everybody's, each with whose it is. Among them
   stand the ones whoever ran the space added to a payroll for somebody: a reply to that payroll which references @Reimbursement and them. */
const Sx = require('../say');
const { IMAGE, REPLY } = require('../ids');
const spaces = require('../spaces');                    // who ran a space when something was written for it
const { codeOf, amountOf } = require('./7687070');

const N = Number, low = v => String(v || '').replace(/^@/, '').toLowerCase();
const PAYS = require('../numbers')({ most: 'LargestExpense', shown: 'ExpensesShown' });          // the largest expense, as Payroll's own, and how many are listed
// a member's words in an intent's first line, made inert: a sign before a name keeps a zero-width space after it, so no word
// of theirs becomes a reference (7691979.checkout.js does the same with a PMS's words)
const inert = v => String(v || '').replace(/\s+/g, ' ').trim().replace(/([@#])(?=[A-Za-z0-9_])/g, '$1​');
const cents = v => Math.round(v * 100) / 100;

/* `paidIn`: which payroll of a space pays back what was written at a moment, and the intents of its payrolls: Payroll's own (apps/7687070.js) */
module.exports = ({ q, pool, pub, spacesApp, portfolio, paidIn = async () => null, idsOf, present, photoKind = IMAGE, log = () => {} }) => {
  const Say = pub.Say;
  const handleOf = async id => { const [r] = id ? await q(`SELECT handle FROM mench.entities WHERE id = $1`, [id]) : []; return r ? r.handle : ''; };
  async function ids() { const k = await idsOf(q, ['PayrollExpense']); return { expense: N(k.payrollexpense) || 0 }; }

  // the spaces a member is placed in (`adds`: an expense can be for one) or runs, whose currency is set
  async function spacesOf(me) {
    const out = (await spacesApp.mine(me)).filter(t => (t.role || t.runs) && t.currency).map(t => ({ id: t.id, handle: t.handle, name: t.name, cover: t.cover, adds: !!t.role, runs: !!t.runs, people: (t.members || []).map(m => N(m.id)),
      currency: { handle: t.currency.handle, name: t.currency.name, code: codeOf(t.currency) }, conns: [...new Set(t.connections.flatMap(c => [c.id, ...(c.kin || [])]).map(N))] }));
    out.currencies = new Set((await spacesApp.choices()).currencies.map(c => String(c.handle).toLowerCase()));      // the currencies the ledger lists (Spaces' choices), by handle
    return out;
  }

  // The space the tab opens on: the one that is asked for (`want`), else the first whose payroll pays them; and that payroll (`at`)
  async function opening(me, want = '') {
    const all = await spacesOf(me), pays = new Map(), paysOf = async p => { if (!pays.has(p.id)) pays.set(p.id, await paidIn(me, p.handle)); return pays.get(p.id); };
    let p = all.find(x => low(x.handle) === want); if (!p) for (const x of all) if (!p && x.adds && (await paysOf(x))) p = x; p = p || all[0];
    return { all, p, at: p ? await paysOf(p) : null };
  }
  // Which expenses there are in a space `p`, newest first: the member's alone, or everybody's where they run it. `at`: its payrolls
  async function found(me, k, p, at) {
    const who = p.runs ? [...new Set([...p.people, me.id])] : [me.id], ran = await spaces.ran(p.id), periods = at ? at.periods.map(x => N(x.id)) : [];
    return (await q(`SELECT p.id, p.version, p.hashtag, p.body, p.creator, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time,
        (SELECT max(r.intent_out) FROM mench.links r WHERE r.intent_in = p.id AND r.type = ${REPLY} AND r.intent_out IS NOT NULL) AS added,
        (SELECT json_agg(json_build_object('u', l.entity_in, 'v', l.value, 't', l.type)) FROM mench.links l WHERE l.intent_in = p.id AND l.entity_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL) AS refs
      FROM mench.intents p WHERE p.body IS NOT NULL
        AND EXISTS (SELECT 1 FROM mench.links e WHERE e.intent_in = p.id AND e.entity_in = $2 AND e.entity_out IS NULL AND e.intent_out IS NULL)
        AND ((p.creator = ANY($1::bigint[]) AND EXISTS (SELECT 1 FROM mench.links j WHERE j.intent_in = p.id AND j.entity_in = $3 AND j.entity_out IS NULL AND j.intent_out IS NULL)
            AND NOT EXISTS (SELECT 1 FROM mench.links r WHERE r.intent_in = p.id AND r.type = ${REPLY} AND r.intent_out IS NOT NULL))
          OR ((${p.runs === true} OR EXISTS (SELECT 1 FROM mench.links w WHERE w.intent_in = p.id AND w.entity_in = ANY($1::bigint[]) AND w.entity_out IS NULL AND w.intent_out IS NULL))
            AND EXISTS (SELECT 1 FROM mench.links r WHERE r.intent_in = p.id AND r.intent_out = ANY($4::bigint[]) AND r.type = ${REPLY})))
      ORDER BY p.id DESC LIMIT ${N(PAYS.shown) + 1}`, [who, k.expense, p.id, periods])).filter(r => !r.added || ran(r.creator, r.version));
  }
  // Those, as they are shown
  async function listed(me, k, p, currencies, rows) {
    if (!rows.length) return [];
    const who = p.runs ? [...p.people, me.id] : [me.id];
    const cards = new Map((await present(rows)).map(c => [N(c.id), c]));
    const named = new Map((await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover FROM mench.entities WHERE id = ANY($1::bigint[])`,
      [[...new Set(rows.flatMap(r => [N(r.creator), ...(r.refs || []).map(x => N(x.u))]))]])).map(u => [N(u.id), u]));
    // the receipts among what they reference: photos (entities placed under @Image); what is left beside the currency and the
    // person is the listing it was for
    const files = new Set((await q(`SELECT entity_out FROM mench.links WHERE entity_in = $1 AND type = $2 AND entity_out = ANY($3::bigint[]) AND intent_in IS NULL AND intent_out IS NULL`,
      [photoKind, pub.INCLUDE, [...named.keys()]])).map(x => N(x.entity_out)));
    // a listing's entity says nothing of it: its nickname is told to whoever reads the listing
    const stock = await portfolio.stock(me, { wait: 3000 }).catch(() => null), nick = new Map(((stock && stock.listings) || []).map(l => [l.id, l.t]));
    const face = id => { const u = named.get(id); return u ? { handle: u.handle, name: u.name, cover: u.cover } : null; };
    return rows.map(r => {
      const refs = r.refs || [], amount = amountOf((refs.find(x => N(x.u) === k.expense) || {}).v), others = refs.filter(x => N(x.u) !== k.expense && N(x.u) !== p.id).map(x => named.get(N(x.u))).filter(Boolean);
      const cur = others.find(u => currencies.has(String(u.handle).toLowerCase())), whose = r.added ? N((others.find(u => who.includes(N(u.id))) || others.find(u => u !== cur && !files.has(N(u.id))) || {}).id) || 0 : N(r.creator);
      const place = others.find(u => u !== cur && !files.has(N(u.id)) && N(u.id) !== whose);
      return { hashtag: r.hashtag, in: r.added ? N(r.added) : 0, title: (cards.get(N(r.id)) || {}).title || '', amount, currency: cur ? codeOf(cur) : p.currency.code, time: r.time, place: place ? nick.get(N(place.id)) || '' : '',
        whose: whose === me.id ? null : face(whose), by: r.added && N(r.creator) !== me.id ? face(N(r.creator)) : null };
    });
  }

  // GET /api/expenses?space=: a member's expenses in one of their spaces (everybody's, for whoever runs it), and whether they may add one there
  async function page(me, query = {}) {
    if (!me) return { signin: true };
    const k = await ids(); if (!k.expense) return { ok: true, ready: false };
    const { all, p, at } = await opening(me, low(query.space)); if (!p) return { ok: true, ready: true, none: true };
    const have = await found(me, k, p, at), more = have.length > PAYS.shown, rows = (await listed(me, k, p, all.currencies, have.slice(0, PAYS.shown))).map(({ in: payroll, ...x }) => ({ ...x, paid: at ? at.periods.find(y => y.id === payroll) || at.of(x.time) : null })), sum = {};
    for (const x of rows) if (x.amount && !(x.paid && x.paid.done)) sum[x.currency] = cents((sum[x.currency] || 0) + x.amount);
    return { ok: true, ready: true, spaces: all.map(({ handle, name, cover }) => ({ handle, name, cover })), space: { handle: p.handle, name: p.name, cover: p.cover }, currency: p.currency, runs: p.runs, can: p.adds, rows, more: more || undefined, owed: more ? {} : sum };      // (what is still owed is only said where every expense was added up)
  }

  // GET /api/expenses?view=form&space=: what the form that adds one needs, for one space of the member's
  // whose currency is set: its currency, and the listings Genie is on for among those its connections brought in
  async function form(me, query = {}) {
    if (!me) return { signin: true };
    const k = await ids(), pick = (await spacesOf(me)).find(p => p.adds && low(p.handle) === low(query.space));
    if (!pick) return { ok: true, ready: !!k.expense, none: true };
    const list = await portfolio.genieChoices(me, pick.conns);
    return { ok: true, ready: !!k.expense, space: pick.handle, currency: pick.currency, loading: list === null || undefined, listings: list && list.rows ? list.rows : [], most: PAYS.most };
  }

  // POST /api/expenses { space, amount, listing, title, receipt }: one expense, written as the member
  async function add(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const k = await ids();
    if (!k.expense) throw new Say(Sx('SayReimbursementsAreNotReadyOnThisSiteYet', "{Reimbursements} are not ready on this {site} yet"));
    const p = (await spacesOf(me)).find(x => x.adds && low(x.handle) === low(body.space));
    if (!p) throw new Say(Sx('SayChooseASpaceOfYoursWhoseCurrencyIsSet', "Choose {a space} of yours whose currency is set"));
    const amount = amountOf(body.amount);
    if (amount === null || amount <= 0 || amount > PAYS.most) throw new Say(Sx('SayAnAmountIsANumberAbove0SuchAs24503dib', "An amount is a number above 0, such as 24.50"));
    const title = inert(body.title).slice(0, 120);
    if (!title) throw new Say(Sx('SayGiveTheExpenseATitle', "Give the {expense} a title"));
    const list = await portfolio.genieChoices(me, p.conns);
    if (list === null) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const l = (list.rows || []).find(x => low(x.h) === low(body.listing));
    if (!l) throw new Say(Sx('SayChooseAListingFromTheList', "Choose {a listing} from the list"));
    // the receipt: a photo the member sent from this site, an entity of theirs placed under @Image. Only their own: a sealed
    // file opens for whoever reads an intent that shows it, so an expense never shows somebody else's
    const rh = low(body.receipt);
    const [file] = rh ? await q(`SELECT u.id, u.handle FROM mench.entities u WHERE lower(u.handle) = lower($1) AND u.creator = $4
        AND EXISTS (SELECT 1 FROM mench.links k WHERE k.entity_in = $2 AND k.entity_out = u.id AND k.type = $3 AND k.intent_in IS NULL AND k.intent_out IS NULL)`, [rh, photoKind, pub.INCLUDE, me.id]) : [];
    if (!file) throw new Say(Sx('SayAddAPhotoOfTheReceipt', "Add a photo of the receipt"));
    const text = [title, '@' + await handleOf(k.expense) + ' ' + amount.toFixed(2), '@' + p.currency.handle, '@' + l.h, '@' + file.handle, ';@' + p.handle].join('\n');
    const done = await pub.publish(pool, q, { site, me: { id: me.id, admin: !!me.admin }, text, language: 'en' });
    log('[expenses] member ' + me.id + ' added one for space ' + p.id + ': #' + done.hashtag);
    return { ok: true, hashtag: done.hashtag, amount, currency: p.currency.code };
  }

  // The number beside the tab: the expenses it opens on
  async function count(me) {
    const k = me ? await ids() : {}; if (!k.expense) return 0;
    const { p, at } = await opening(me); return p ? Math.min((await found(me, k, p, at)).length, PAYS.shown) : 0;
  }

  return { page, form, add, count };
};
require('../numbers').live(module.exports, { inert, get MOST() { return PAYS.most; } });
