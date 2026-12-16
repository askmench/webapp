// Payroll's reimbursements (app 7687070 on mench.com, @Payroll). Until 16 December 2026, 4:29 am, this was Expenses, an app of
// its own (@Expenses, 7703504, apps/7703504.js); Shervin then: "Merge the expenses app into the payroll app ... Reimbursement,
// which should be the new name we give to expenses because, essentially, we're trying to reimburse in the payroll.
// Reimbursements has a plus sign where you can add reimbursements." @Expenses is a hidden app now, and /expenses opens Payroll.
/* Expenses, as it was asked for (Shervin, 16 December 2026, 12:28 am): "an app that allows our team members to log their expenses. Essentially,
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
   was written in, beside the reimbursements whoever runs the project adds there. */
const Sx = require('../say');

const N = Number;
const MOST = 100000;          // the largest expense, as Payroll's own
// a member's words in a post's first line, made inert: a sign before a name keeps a zero-width space after it, so no word
// of theirs becomes a reference (checkout.js does the same with a PMS's words)
const inert = v => String(v || '').replace(/\s+/g, ' ').trim().replace(/([@#])(?=[A-Za-z0-9_])/g, '$1​');

// `codeOf`, `amountOf`: Payroll's own (apps/7687070.js), handed in, since that file requires this one
module.exports = ({ q, pool, pub, pms, portfolio, idsOf, present, codeOf, amountOf, photoKind = 4260, log = () => {} }) => {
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

  // The member's reimbursements in a project, newest first: every post of theirs that references @PayrollExpense and the
  // project (those they added), and every one whoever runs it (`by`) added for them to one of its payrolls (`periods`, the
  // ids of their posts): a reply to it that references @PayrollExpense and them
  async function mine(me, k, currencies = new Set(), { project = 0, by = [], periods = [] } = {}) {
    if (!k.expense) return [];
    const rows = await q(`SELECT p.id, p.hashtag, p.creator, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time,
        (SELECT json_agg(json_build_object('u', l.user_in, 'v', l.value, 't', l.type)) FROM mench.links l WHERE l.post_in = p.id AND l.user_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL) AS refs
      FROM mench.posts p WHERE p.body IS NOT NULL
        AND EXISTS (SELECT 1 FROM mench.links e WHERE e.post_in = p.id AND e.user_in = $2 AND e.user_out IS NULL AND e.post_out IS NULL)
        AND ((p.creator = $1 AND ($3::bigint = 0 OR EXISTS (SELECT 1 FROM mench.links j WHERE j.post_in = p.id AND j.user_in = $3 AND j.user_out IS NULL AND j.post_out IS NULL)))
          OR (p.creator = ANY($4::bigint[]) AND EXISTS (SELECT 1 FROM mench.links w WHERE w.post_in = p.id AND w.user_in = $1 AND w.user_out IS NULL AND w.post_out IS NULL)
            AND EXISTS (SELECT 1 FROM mench.links r WHERE r.post_in = p.id AND r.post_out = ANY($5::bigint[]) AND r.type = 31834)))
      ORDER BY p.id DESC LIMIT 80`, [me.id, k.expense, project, by.map(N), periods.map(N)]);
    if (!rows.length) return [];
    const cards = new Map((await present(rows)).map(c => [N(c.id), c]));
    const named = new Map((await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = ANY($1::bigint[])`,
      [[...new Set(rows.flatMap(r => (r.refs || []).map(x => N(x.u))))]])).map(u => [N(u.id), u]));
    // the receipts among what they reference: photos (users placed under @Image); what is left beside the currency and the
    // person is the property it was for
    const files = new Set((await q(`SELECT user_out FROM mench.links WHERE user_in = $1 AND type = $2 AND user_out = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL`,
      [photoKind, pub.INCLUDE, [...named.keys()]])).map(x => N(x.user_out)));
    return rows.map(r => {
      const refs = r.refs || [], amount = amountOf((refs.find(x => N(x.u) === k.expense) || {}).v), others = refs.filter(x => N(x.u) !== k.expense).map(x => named.get(N(x.u))).filter(Boolean);
      const cur = others.find(u => currencies.has(String(u.handle).toLowerCase())), card = cards.get(N(r.id)) || {};
      const place = others.find(u => u !== cur && !files.has(N(u.id)) && N(u.id) !== me.id && N(u.id) !== project);
      return { hashtag: r.hashtag, title: card.title || '', amount, currency: cur ? codeOf(cur) : '', time: r.time, refs: others.map(u => ({ handle: u.handle, name: u.name })),
        place: place ? place.name : '', by: N(r.creator) === me.id ? null : { handle: card.author ? card.author.handle : '', name: card.author ? card.author.name || card.author.handle : '' } };
    });
  }

  // GET /api/payroll?view=form&project=: what the form that adds a reimbursement needs, for one project of the member's
  // whose currency is set: its currency, and the listings Genie is on for among those its connections brought in
  async function form(me, query = {}) {
    if (!me) return { signin: true };
    const k = await ids(), projects = await projectsOf(me), want = String(query.project || '').replace(/^@/, '').toLowerCase();
    const pick = projects.find(p => p.handle.toLowerCase() === want);
    if (!pick) return { ok: true, ready: !!k.expense, none: true };
    const list = await portfolio.genieChoices(me, pick.conns);
    return { ok: true, ready: !!k.expense, project: pick.handle, currency: pick.currency, loading: list === null || undefined, listings: list && list.rows ? list.rows : [], most: MOST };
  }

  // POST /api/payroll { do: 'reimburse', project, amount, listing, title, receipt }: one reimbursement, written as the member
  async function add(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const k = await ids();
    if (!k.expense) throw new Say(Sx('SayReimbursementsAreNotReadyOnThisSiteYet', "Reimbursements are not ready on this site yet"));
    const projects = await projectsOf(me), want = String(body.project || '').replace(/^@/, '').toLowerCase();
    const p = projects.find(x => x.handle.toLowerCase() === want);
    if (!p) throw new Say(Sx('SayChooseAProjectOfYoursWhoseCurrencyIsSet', "Choose a project of yours whose currency is set"));
    const amount = amountOf(body.amount);
    if (amount === null || amount <= 0 || amount > MOST) throw new Say(Sx('SayAnAmountIsANumberAbove0SuchAs24503dib', "An amount is a number above 0, such as 24.50"));
    const title = inert(body.title).slice(0, 120);
    if (!title) throw new Say(Sx('SayGiveTheReimbursementATitle', "Give the reimbursement a title"));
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
    log('[payroll] member ' + me.id + ' added a reimbursement for project ' + p.id + ': #' + done.hashtag);
    return { ok: true, hashtag: done.hashtag, amount, currency: p.currency.code };
  }

  // how many reimbursements the member added
  async function count(me) {
    if (!me) return 0;
    const k = await ids(); if (!k.expense) return 0;
    const [r] = await q(`SELECT count(*) AS n FROM mench.posts p WHERE p.body IS NOT NULL AND p.creator = $1 AND EXISTS (SELECT 1 FROM mench.links e WHERE e.post_in = p.id AND e.user_in = $2 AND e.user_out IS NULL AND e.post_out IS NULL)`, [me.id, k.expense]);
    return N(r.n);
  }

  return { form, add, count, mine, projectsOf, ids };
};
Object.assign(module.exports, { inert, MOST });
