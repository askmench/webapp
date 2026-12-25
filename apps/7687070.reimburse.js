// Payroll's reimbursements (app 7687070 on mench.com, @Payroll). @Expenses is a hidden app now, and /expenses opens Payroll.
/* Expenses, as it was asked for: "an app that allows our team members to log their expenses. Essentially, it would be like a form
   that would collect a dollar input. It already knows who they are, and it allows them to select one of the properties that are
   Genie-activated from the dropdown ... as they type in that field, they should also be able to search for their property with
   the nickname and address ... an expense title and an expense receipt. They're both required, and then they submit that. That
   creates a new intent that logs the amount and maps the property. The amount could be either in Canadian dollars or U.S. dollars
   ... the team that that entity belongs to and the currency of that team, which is already set ... Later on, it's going to show up
   in the payroll for them to be reimbursed as an expense, so it should all be tied together."

   Who: a member signed in on the site, for a space they are placed in whose currency is set (Spaces, @SpaceCurrency): the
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
   was written in, beside the reimbursements whoever runs the space adds there. */
const Sx = require('../say');
const { IMAGE, REPLY } = require('../ids');
const spaces = require('../spaces');                    // who ran a space when something was written for it

const N = Number;
const PAYS = require('../numbers')({ most: 'LargestExpense' });          // the largest expense, as Payroll's own
// a member's words in an intent's first line, made inert: a sign before a name keeps a zero-width space after it, so no word
// of theirs becomes a reference (7691979.checkout.js does the same with a PMS's words)
const inert = v => String(v || '').replace(/\s+/g, ' ').trim().replace(/([@#])(?=[A-Za-z0-9_])/g, '$1​');

// `codeOf`, `amountOf`: Payroll's own (apps/7687070.js), handed in, since that file requires this one
module.exports = ({ q, pool, pub, spacesApp, portfolio, idsOf, present, codeOf, amountOf, photoKind = IMAGE, log = () => {} }) => {
  const Say = pub.Say;
  const handleOf = async id => { const [r] = id ? await q(`SELECT handle FROM mench.entities WHERE id = $1`, [id]) : []; return r ? r.handle : ''; };
  async function ids() { const k = await idsOf(q, ['PayrollExpense']); return { expense: N(k.payrollexpense) || 0 }; }

  // the spaces a member is placed in whose currency is set: the ones an expense can be for
  async function spacesOf(me) {
    const out = (await spacesApp.mine(me)).filter(t => t.role && t.currency).map(t => ({ id: t.id, handle: t.handle, name: t.name, cover: t.cover,
      currency: { handle: t.currency.handle, name: t.currency.name, code: codeOf(t.currency) }, conns: [...new Set(t.connections.flatMap(c => [c.id, ...(c.kin || [])]).map(N))] }));
    out.currencies = new Set((await spacesApp.choices()).currencies.map(c => String(c.handle).toLowerCase()));      // the currencies the ledger lists (Spaces' choices), by handle
    return out;
  }

  // The member's reimbursements in a space, newest first: every intent of theirs that references @Reimbursement and the
  // space (those they added), and every one whoever ran it then added for them to one of its payrolls (`periods`, the
  // ids of their intents): a reply to it that references @Reimbursement and them
  async function mine(me, k, currencies = new Set(), { space = 0, periods = [] } = {}) {
    if (!k.expense) return [];
    const by = space ? await spaces.ran(space) : () => false;
    const rows = (await q(`SELECT p.id, p.version, p.hashtag, p.creator, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time,
        (SELECT json_agg(json_build_object('u', l.entity_in, 'v', l.value, 't', l.type)) FROM mench.links l WHERE l.intent_in = p.id AND l.entity_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL) AS refs
      FROM mench.intents p WHERE p.body IS NOT NULL
        AND EXISTS (SELECT 1 FROM mench.links e WHERE e.intent_in = p.id AND e.entity_in = $2 AND e.entity_out IS NULL AND e.intent_out IS NULL)
        AND ((p.creator = $1 AND ($3::bigint = 0 OR EXISTS (SELECT 1 FROM mench.links j WHERE j.intent_in = p.id AND j.entity_in = $3 AND j.entity_out IS NULL AND j.intent_out IS NULL)))
          OR (p.creator <> $1 AND EXISTS (SELECT 1 FROM mench.links w WHERE w.intent_in = p.id AND w.entity_in = $1 AND w.entity_out IS NULL AND w.intent_out IS NULL)
            AND EXISTS (SELECT 1 FROM mench.links r WHERE r.intent_in = p.id AND r.intent_out = ANY($4::bigint[]) AND r.type = ${REPLY})))
      ORDER BY p.id DESC LIMIT 80`, [me.id, k.expense, space, periods.map(N)])).filter(r => N(r.creator) === me.id || by(r.creator, r.version));
    if (!rows.length) return [];
    const cards = new Map((await present(rows)).map(c => [N(c.id), c]));
    const named = new Map((await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name FROM mench.entities WHERE id = ANY($1::bigint[])`,
      [[...new Set(rows.flatMap(r => (r.refs || []).map(x => N(x.u))))]])).map(u => [N(u.id), u]));
    // the receipts among what they reference: photos (entities placed under @Image); what is left beside the currency and the
    // person is the property it was for
    const files = new Set((await q(`SELECT entity_out FROM mench.links WHERE entity_in = $1 AND type = $2 AND entity_out = ANY($3::bigint[]) AND intent_in IS NULL AND intent_out IS NULL`,
      [photoKind, pub.INCLUDE, [...named.keys()]])).map(x => N(x.entity_out)));
    return rows.map(r => {
      const refs = r.refs || [], amount = amountOf((refs.find(x => N(x.u) === k.expense) || {}).v), others = refs.filter(x => N(x.u) !== k.expense).map(x => named.get(N(x.u))).filter(Boolean);
      const cur = others.find(u => currencies.has(String(u.handle).toLowerCase())), card = cards.get(N(r.id)) || {};
      const place = others.find(u => u !== cur && !files.has(N(u.id)) && N(u.id) !== me.id && N(u.id) !== space);
      return { hashtag: r.hashtag, title: card.title || '', amount, currency: cur ? codeOf(cur) : '', time: r.time, refs: others.map(u => ({ handle: u.handle, name: u.name })),
        place: place ? place.name : '', by: N(r.creator) === me.id ? null : { handle: card.author ? card.author.handle : '', name: card.author ? card.author.name || card.author.handle : '' } };
    });
  }

  // GET /api/payroll?view=form&space=: what the form that adds a reimbursement needs, for one space of the member's
  // whose currency is set: its currency, and the listings Genie is on for among those its connections brought in
  async function form(me, query = {}) {
    if (!me) return { signin: true };
    const k = await ids(), spaces = await spacesOf(me), want = String(query.space || '').replace(/^@/, '').toLowerCase();
    const pick = spaces.find(p => p.handle.toLowerCase() === want);
    if (!pick) return { ok: true, ready: !!k.expense, none: true };
    const list = await portfolio.genieChoices(me, pick.conns);
    return { ok: true, ready: !!k.expense, space: pick.handle, currency: pick.currency, loading: list === null || undefined, listings: list && list.rows ? list.rows : [], most: PAYS.most };
  }

  // POST /api/payroll { do: 'reimburse', space, amount, listing, title, receipt }: one reimbursement, written as the member
  async function add(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const k = await ids();
    if (!k.expense) throw new Say(Sx('SayReimbursementsAreNotReadyOnThisSiteYet', "{Reimbursements} are not ready on this {site} yet"));
    const spaces = await spacesOf(me), want = String(body.space || '').replace(/^@/, '').toLowerCase();
    const p = spaces.find(x => x.handle.toLowerCase() === want);
    if (!p) throw new Say(Sx('SayChooseASpaceOfYoursWhoseCurrencyIsSet', "Choose {a space} of yours whose currency is set"));
    const amount = amountOf(body.amount);
    if (amount === null || amount <= 0 || amount > PAYS.most) throw new Say(Sx('SayAnAmountIsANumberAbove0SuchAs24503dib', "An amount is a number above 0, such as 24.50"));
    const title = inert(body.title).slice(0, 120);
    if (!title) throw new Say(Sx('SayGiveTheReimbursementATitle', "Give the {reimbursement} a title"));
    const list = await portfolio.genieChoices(me, p.conns);
    if (list === null) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const lh = String(body.listing || '').replace(/^@/, '').toLowerCase(), l = (list.rows || []).find(x => x.h.toLowerCase() === lh);
    if (!l) throw new Say(Sx('SayChooseAListingFromTheList', "Choose {a listing} from the list"));
    // the receipt: a photo the member sent from this site, an entity of theirs placed under @Image. Only their own: a sealed
    // file opens for whoever reads an intent that shows it, so an expense never shows somebody else's
    const rh = String(body.receipt || '').replace(/^@/, '');
    const [file] = rh ? await q(`SELECT u.id, u.handle FROM mench.entities u WHERE lower(u.handle) = lower($1) AND u.creator = $4
        AND EXISTS (SELECT 1 FROM mench.links k WHERE k.entity_in = $2 AND k.entity_out = u.id AND k.type = $3 AND k.intent_in IS NULL AND k.intent_out IS NULL)`, [rh, photoKind, pub.INCLUDE, me.id]) : [];
    if (!file) throw new Say(Sx('SayAddAPhotoOfTheReceipt', "Add a photo of the receipt"));
    const text = [title, '@' + await handleOf(k.expense) + ' ' + amount.toFixed(2), '@' + p.currency.handle, '@' + l.h, '@' + file.handle, ';@' + p.handle].join('\n');
    const done = await pub.publish(pool, q, { site, me: { id: me.id, admin: !!me.admin }, text, language: 'en' });
    log('[payroll] member ' + me.id + ' added a reimbursement for space ' + p.id + ': #' + done.hashtag);
    return { ok: true, hashtag: done.hashtag, amount, currency: p.currency.code };
  }

  // how many reimbursements the member added
  async function count(me) {
    if (!me) return 0;
    const k = await ids(); if (!k.expense) return 0;
    const [r] = await q(`SELECT count(*) AS n FROM mench.intents p WHERE p.body IS NOT NULL AND p.creator = $1 AND EXISTS (SELECT 1 FROM mench.links e WHERE e.intent_in = p.id AND e.entity_in = $2 AND e.entity_out IS NULL AND e.intent_out IS NULL)`, [me.id, k.expense]);
    return N(r.n);
  }

  return { form, add, count, mine, spacesOf, ids };
};
require('../numbers').live(module.exports, { inert, get MOST() { return PAYS.most; } });
