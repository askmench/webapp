// App 7703504 on mench.com: Expenses (@Expenses), as it was named on 16 December 2026.
/* Expenses (Shervin, 16 December 2026, 12:28 am): "an app that allows our team members to log their expenses. Essentially,
   it would be like a form that would collect a dollar input. It already knows who they are, and it allows them to select
   one of the properties that are Genie-activated from the dropdown ... as they type in that field, they should also be able
   to search for their property with the nickname and address ... an expense title and an expense receipt. They're both
   required, and then they submit that. That creates a new post that logs the amount and maps the property. The amount
   could be either in Canadian dollars or U.S. dollars ... the team that that user belongs to and the currency of that team,
   which is already set ... Later on, it's going to show up in the payroll for them to be reimbursed as an expense, so it
   should all be tied together."

   Who: a member signed in on the site, for a project they belong to whose currency is set (Projects, @ProjectCurrency).
   The team is the project; its currency is the expense's.
   What they choose: the project (where they belong to more than one with a currency), a listing Genie is on for among
   those its connections brought in (found by its nickname, title or address), the amount, a title, and a photo of the
   receipt, sent first as a sealed file (it opens only for those who may read the post that shows it).
   What it writes, as them, one post:
       <title>
       @PayrollExpense <amount>
       @<the project's currency>
       @<the listing>
       @<the receipt's file>
       ;@<the project>
   limited to the project, as every post of a payroll is. Payroll (apps/7687070.js) pays it back to them in the period it
   was written in, beside the expenses whoever runs the project adds there. */
const Sx = require('../say');
const { codeOf, amountOf } = require('./7687070');

const N = Number;
const MOST = 100000;          // the largest expense, as Payroll's own
// a member's words in a post's first line, made inert: a sign before a name keeps a zero-width space after it, so no word
// of theirs becomes a reference (checkout.js does the same with a PMS's words)
const inert = v => String(v || '').replace(/\s+/g, ' ').trim().replace(/([@#])(?=[A-Za-z0-9_])/g, '$1​');

module.exports = ({ q, pool, pub, pms, portfolio, idsOf, present, photoKind = 4260, log = () => {} }) => {
  const Say = pub.Say;
  const handleOf = async id => { const [r] = id ? await q(`SELECT handle FROM mench.users WHERE id = $1`, [id]) : []; return r ? r.handle : ''; };
  async function ids() { const k = await idsOf(q, ['PayrollExpense']); return { expense: N(k.payrollexpense) || 0 }; }

  // the projects a member belongs to whose currency is set: the ones an expense can be for
  async function projectsOf(me) {
    const all = await pms.workspaces(me), out = [];
    out.currencies = new Set();      // the currencies the ledger lists (Projects' choices), by handle
    const read = await Promise.all(all.list.filter(x => !x.personal).map(w => pms.project(me, w.handle).catch(() => null)));      // side by side: one after another took seconds
    for (const p of read) {
      if (p && p.ok) for (const c of p.currencies || []) out.currencies.add(String(c.handle).toLowerCase());
      if (!p || !p.ok || !p.currency) continue;
      out.push({ id: N(p.project.id), handle: p.project.handle, name: p.project.name, cover: p.project.cover,
        currency: { handle: p.currency.handle, name: p.currency.name, code: codeOf(p.currency) },
        conns: [...new Set(p.connections.flatMap(c => [c.id, ...(c.kin || [])]).map(N))] });
    }
    return out;
  }

  // the member's own expenses, newest first: every post they wrote that references @PayrollExpense
  async function mine(me, k, currencies = new Set()) {
    if (!k.expense) return [];
    const rows = await q(`SELECT p.id, p.hashtag, p.creator, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time,
        (SELECT json_agg(json_build_object('u', l.user_in, 'v', l.value, 't', l.type)) FROM mench.links l WHERE l.post_in = p.id AND l.user_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL) AS refs
      FROM mench.posts p WHERE p.body IS NOT NULL AND p.creator = $1
        AND EXISTS (SELECT 1 FROM mench.links e WHERE e.post_in = p.id AND e.user_in = $2 AND e.user_out IS NULL AND e.post_out IS NULL)
      ORDER BY p.id DESC LIMIT 60`, [me.id, k.expense]);
    if (!rows.length) return [];
    const cards = new Map((await present(rows)).map(c => [N(c.id), c]));
    const named = new Map((await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = ANY($1::bigint[])`,
      [[...new Set(rows.flatMap(r => (r.refs || []).map(x => N(x.u))))]])).map(u => [N(u.id), u]));
    return rows.map(r => {
      const refs = r.refs || [], amount = amountOf((refs.find(x => N(x.u) === k.expense) || {}).v), others = refs.filter(x => N(x.u) !== k.expense).map(x => named.get(N(x.u))).filter(Boolean);
      const cur = others.find(u => currencies.has(String(u.handle).toLowerCase())), card = cards.get(N(r.id)) || {};
      return { hashtag: r.hashtag, title: card.title || '', amount, currency: cur ? codeOf(cur) : '', time: r.time, refs: others.map(u => ({ handle: u.handle, name: u.name })) };
    });
  }

  // GET /api/expenses: the projects an expense can be for, the listings of the one chosen, and the member's own expenses
  async function page(me, query = {}) {
    if (!me) return { signin: true };
    const k = await ids(), projects = await projectsOf(me), want = String(query.project || '').replace(/^@/, '').toLowerCase();
    const pick = projects.find(p => p.handle.toLowerCase() === want) || projects[0] || null;
    const list = pick ? await portfolio.genieChoices(me, pick.conns) : { rows: [] };
    return { ok: true, ready: !!k.expense, projects: projects.map(({ id, conns, ...p }) => p), project: pick ? pick.handle : '', loading: list === null || undefined,
      listings: list && list.rows ? list.rows : [], mine: await mine(me, k, projects.currencies), most: MOST };
  }

  // POST /api/expenses { project, amount, listing, title, receipt }: one expense, written as the member
  async function add(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const k = await ids();
    if (!k.expense) throw new Say(Sx('SayExpensesAreNotReadyOnThisSiteYet', "Expenses are not ready on this site yet"));
    const projects = await projectsOf(me), want = String(body.project || '').replace(/^@/, '').toLowerCase();
    const p = projects.find(x => x.handle.toLowerCase() === want);
    if (!p) throw new Say(Sx('SayChooseAProjectOfYoursWhoseCurrencyIsSet', "Choose a project of yours whose currency is set"));
    const amount = amountOf(body.amount);
    if (amount === null || amount <= 0 || amount > MOST) throw new Say(Sx('SayAnAmountIsANumberAbove0SuchAs24503dib', "An amount is a number above 0, such as 24.50"));
    const title = inert(body.title).slice(0, 120);
    if (!title) throw new Say(Sx('SayGiveTheExpenseATitle', "Give the expense a title"));
    const list = await portfolio.genieChoices(me, p.conns);
    if (list === null) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your listings are still being read. Try again in a moment"));
    const lh = String(body.listing || '').replace(/^@/, '').toLowerCase(), l = (list.rows || []).find(x => x.h.toLowerCase() === lh);
    if (!l) throw new Say(Sx('SayChooseAPropertyFromTheList', "Choose a property from the list"));
    // the receipt: a photo the member sent from this site, a user of theirs placed under @Image. Only their own: a sealed
    // file opens for whoever reads a post that shows it, so an expense never shows somebody else's
    const rh = String(body.receipt || '').replace(/^@/, '');
    const [file] = rh ? await q(`SELECT u.id, u.handle FROM mench.users u WHERE lower(u.handle) = lower($1) AND u.creator = $4
        AND EXISTS (SELECT 1 FROM mench.links k WHERE k.user_in = $2 AND k.user_out = u.id AND k.type = $3 AND k.post_in IS NULL AND k.post_out IS NULL)`, [rh, photoKind, pub.INCLUDE, me.id]) : [];
    if (!file) throw new Say(Sx('SayAddAPhotoOfTheReceipt', "Add a photo of the receipt"));
    const text = [title, '@' + await handleOf(k.expense) + ' ' + amount.toFixed(2), '@' + p.currency.handle, '@' + l.h, '@' + file.handle, ';@' + p.handle].join('\n');
    const done = await pub.publish(pool, q, { site, me: { id: me.id, admin: !!me.admin }, text, language: 'en' });
    log('[expenses] member ' + me.id + ' logged an expense for project ' + p.id + ': #' + done.hashtag);
    return { ok: true, hashtag: done.hashtag, amount, currency: p.currency.code };
  }

  // the number beside it in a menu: the expenses the member logged
  async function count(me) {
    if (!me) return 0;
    const k = await ids(); if (!k.expense) return 0;
    const [r] = await q(`SELECT count(*) AS n FROM mench.posts p WHERE p.body IS NOT NULL AND p.creator = $1 AND EXISTS (SELECT 1 FROM mench.links e WHERE e.post_in = p.id AND e.user_in = $2 AND e.user_out IS NULL AND e.post_out IS NULL)`, [me.id, k.expense]);
    return N(r.n);
  }

  return { page, add, count, projectsOf };
};
Object.assign(module.exports, { inert, MOST });
