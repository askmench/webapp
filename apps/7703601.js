// App 7703601 on mench.com: Supply Orders (@SupplyOrders).
/* Supply Orders: "a new @SupplyOrders app where it also maps to an intent tree for Supply Orders that starts off by collecting
   the property from the list of Genie active properties. Then it gives two options for the order delivery: either today or
   upon the next checkout." With the form he gave: its Important Intents, Property Nickname/Address, Target Delivery Date, the
   items to order a number of, and Custom Order.

   The form is a tree of intents on the ledger, #SupplyOrderForm, in his words, and read
   each time the app is opened: what a step asks is said by the entities it references, so editing a step's intent, adding an
   item or taking one out changes the form with no change to the code.
       @start           the tree is a form (Forms opens it too)
       @GenieActivated  the step that picks the property, among the listings placed under it (Genie is on for them)
       @SingleChoice    the delivery: one of the intents it leads to. One that references @PMSCheckOutDate (a stay's
                        check-out date) is delivered on the day the property's next guest checks out; any other, today
       @InputNumber     an item: how many to order
       @InputText       written in: the custom order
       anything else    words to read on the way (the intents)
   Full Name is not asked: the order is written as the member who places it.

   An order is one intent, written as the member, limited to the space it is for, that leads to the intents of the tree it
   answers, each with what was given there:
       Supply order for <the property>
       <the custom order, if any, a line each>
       @<the property>
       #<the delivery chosen> <the day it is for>
       #<an item> <how many>                    (each item asked for, in the form's order)
       #<the custom order's step>               (when one was written)
       ;@<the space>, and @OnlyThisSpace: it is about one of the space's own properties, and goes no further (spaces.js)
   So each item's intent holds every order that asked for it, with how many. */
'use strict';
const Sx = require('../say');
const spaces = require('../spaces'), zones = require('../zones');

const N = Number;
const ROOT = 'SupplyOrderForm';
const MOST = require('../numbers')({ qty: 'MostOfOneSupply', custom: 'CharactersInACustomOrder' });
// entities known by the handle they were born with
const BORN = ['GenieActivated', 'PMSCheckOutDate', 'SupplyOrders'];
const { MENTION, NEXT } = require('../ids');        // a reference to an entity; an intent leading to another (a #hashtag on a line of its own)
// a member's words in an order, made inert: a sign before a name keeps a zero-width space after it, so no word of theirs
// becomes a reference (Expenses does the same)
const inert = v => String(v || '').replace(/[ \t]+/g, ' ').trim().replace(/([@#])(?=[A-Za-z0-9_])/g, '$1​');



// An intent's words without the lines that only reference (what it asks, where it leads): those the ledger says it references
const wordsOf = c => { const refs = new Set((c.known || []).map(k => String(k).split(' ')[0].toLowerCase()));
  return String(c.text || '').split('\n').filter(l => !refs.has(l.trim().split(/\s+/)[0].toLowerCase())).join('\n').trim(); };

// The tree as the app shows it, from what the ledger holds: the steps in the order a member meets them, each intent once.
// `kids`: id → [ids it leads to, in order]; `cards`: id → { hashtag, title, text }; `asks`: id → [what it asks];
// `refs`: id → Set of the entities it references among `marks` ({ genie, checkout }).
function shapeOf(root, kids, cards, asks, refs, marks) {
  const steps = [], seen = new Set();
  const has = (id, u) => !!u && (refs.get(id) || new Set()).has(N(u));
  const card = id => { const c = cards.get(id) || {}; return { hashtag: c.hashtag || '', title: c.title || '', text: c.text || '' }; };
  const walk = (id, depth) => {
    if (seen.has(id) || !cards.has(id)) return;
    seen.add(id);
    const a = asks.get(id) || [], next = (kids.get(id) || []).filter(k => cards.has(k));
    if (depth === 0) steps.push({ kind: 'intro', ...card(id) });
    else if (has(id, marks.genie)) steps.push({ kind: 'property', ...card(id) });
    else if (a.includes('single')) {
      steps.push({ kind: 'choice', ...card(id), options: next.filter(k => !seen.has(k)).map(k => ({ ...card(k), checkout: has(k, marks.checkout) })) });
      for (const k of next) { if (seen.has(k)) continue; seen.add(k); for (const g of (kids.get(k) || [])) walk(g, depth + 2); }
      return;
    } else if (a.includes('number')) steps.push({ kind: 'number', ...card(id) });
    else if (a.includes('text')) steps.push({ kind: 'text', ...card(id) });
    else steps.push({ kind: 'intent', ...card(id) });
    for (const k of next) walk(k, depth + 1);
  };
  walk(String(root), 0);
  return steps;
}

module.exports = ({ q, pool, pub, spacesApp, portfolio, born, present, marksOf, CARD, log = () => {}, readForm = null }) => {
  const Say = pub.Say;
  // the tree's first intent: the intent #SupplyOrderForm was born as, whatever it is named today
  async function rootId() {
    const id = (await born.intentsOf(q, [ROOT])).get(ROOT.toLowerCase());
    if (!id) return 0;
    const [p] = await q(`SELECT id FROM mench.intents WHERE id = $1 AND body IS NOT NULL`, [id]);
    return p ? N(p.id) : 0;
  }
  // the form, read from the ledger (kept for half a minute)
  let kept = null;
  const form = async () => readForm ? readForm() : ledgerForm();
  async function ledgerForm() {
    if (kept && Date.now() - kept.at < 30000) return kept.form;
    const root = await rootId();
    if (!root) return null;
    const kids = new Map(), met = new Set([String(root)]);
    let front = [String(root)];
    for (let level = 0; front.length && level < 20 && met.size < 400; level++) {
      const rows = await q(`SELECT l.intent_in AS parent, l.intent_out AS id FROM mench.links l WHERE l.type = $2 AND l.intent_in = ANY($1) AND l.intent_out IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL ORDER BY l.num NULLS LAST, l.id`, [front, NEXT]);
      front = [];
      for (const r of rows) {
        const k = String(r.parent), id = String(r.id);
        if (!kids.has(k)) kids.set(k, []);
        if (!kids.get(k).includes(id)) kids.get(k).push(id);
        if (!met.has(id) && met.size < 400) { met.add(id); front.push(id); }
      }
    }
    const ids = [...met], rows = await q(`SELECT ${CARD} FROM mench.intents p WHERE p.id = ANY($1) AND p.body IS NOT NULL`, [ids]);
    const cards = new Map((await present(rows)).map(c => [String(c.id), { hashtag: c.hashtag, title: c.title || '', text: wordsOf(c) }]));
    const marks = await marksOf(ids), asks = new Map([...marks].map(([id, m]) => [String(id), m.inputs || []]));
    const k = await born.idsOf(q, BORN), want = { genie: N(k.genieactivated) || 0, checkout: N(k.pmscheckoutdate) || 0 }, refs = new Map();
    const entities = Object.values(want).filter(Boolean);
    if (entities.length) for (const r of await q(`SELECT intent_in, entity_in FROM mench.links WHERE type = $1 AND intent_in = ANY($2) AND entity_in = ANY($3) AND intent_out IS NULL AND entity_out IS NULL`, [MENTION, ids, entities])) {
      const id = String(r.intent_in); if (!refs.has(id)) refs.set(id, new Set()); refs.get(id).add(N(r.entity_in));
    }
    const steps = shapeOf(root, kids, cards, asks, refs, want), byTag = new Map();
    for (const s of steps) { if (s.hashtag) byTag.set(s.hashtag.toLowerCase(), s); for (const o of s.options || []) if (o.hashtag) byTag.set(o.hashtag.toLowerCase(), { kind: 'option', ...o }); }
    const out = { root, steps, byTag, ids: ids.map(N) };
    kept = { at: Date.now(), form: out };
    return out;
  }

  // the spaces a member belongs to whose connections bring listings in: the ones an order can be for
  async function spacesOf(me) {
    const out = [];
    for (const p of (await spacesApp.mine(me)).filter(t => t.connections.length)) {
      const conns = [...new Set(p.connections.flatMap(c => [c.id, ...(c.kin || [])]).map(N))];
      const has = await portfolio.genieChoices(me, conns);       // null while the listings are read: offered meanwhile
      if (has && !(has.rows || []).length) continue;            // a space whose connections bring no Genie property in (MENCH's: AWS, PayPal)
      out.push({ id: p.id, handle: p.handle, name: p.name, cover: p.cover, runs: !!p.runs, conns });
    }
    return out;
  }

  // orders: intents that lead to one of the delivery's answers. `who`: the member's own; `space`: every one limited to it
  async function orders(f, { who = 0, space = 0, listings = [] } = {}) {
    const choice = f.steps.find(s => s.kind === 'choice');
    const opts = new Map(), stepOf = new Map();
    for (const s of f.steps) if (s.hashtag) stepOf.set(s.hashtag.toLowerCase(), s);
    if (choice) for (const o of choice.options) opts.set(o.hashtag.toLowerCase(), o);
    const optIds = (await q(`SELECT id, hashtag FROM mench.intents WHERE lower(hashtag) = ANY($1)`, [[...opts.keys()]])).map(r => N(r.id));
    if (!optIds.length) return [];
    const rows = await q(`SELECT ${CARD},
        (SELECT json_agg(json_build_object('u', l.entity_in, 'p', l.intent_out, 'v', l.value) ORDER BY l.num NULLS LAST, l.id) FROM mench.links l WHERE l.intent_in = p.id AND l.type = ANY($5::bigint[]) AND l.entity_out IS NULL) AS refs
      FROM mench.intents p WHERE p.body IS NOT NULL AND ($1::bigint = 0 OR p.creator = $1) AND p.id <> ALL($6::bigint[])
        AND EXISTS (SELECT 1 FROM mench.links o WHERE o.intent_in = p.id AND o.type = $3 AND o.intent_out = ANY($2) AND o.entity_in IS NULL AND o.entity_out IS NULL)
        AND ($4::bigint = 0 OR EXISTS (SELECT 1 FROM mench.links j WHERE j.intent_in = p.id AND j.entity_in = $4 AND j.entity_out IS NULL AND j.intent_out IS NULL))
      ORDER BY p.id DESC LIMIT 80`, [who, optIds, NEXT, space, [MENTION, NEXT], f.ids || []]);
    if (!rows.length) return [];
    const cards = new Map((await present(rows)).map(c => [N(c.id), c]));
    const intents = new Map((await q(`SELECT id, hashtag FROM mench.intents WHERE id = ANY($1::bigint[])`, [[...new Set(rows.flatMap(r => (r.refs || []).map(x => N(x.p))).filter(Boolean))]])).map(r => [N(r.id), r.hashtag]));
    const entities = new Map((await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name FROM mench.entities WHERE id = ANY($1::bigint[])`, [[...new Set(rows.flatMap(r => (r.refs || []).map(x => N(x.u))).filter(Boolean))]])).map(r => [N(r.id), r]));
    const named = new Map(listings.map(l => [l.h.toLowerCase(), l.t]));
    return rows.filter(r => cards.has(N(r.id))).map(r => {
      const c = cards.get(N(r.id)), refs = r.refs || [];
      let delivery = null, items = 0, lines = 0, place = '';
      for (const x of refs) {
        if (x.p) { const tag = String(intents.get(N(x.p)) || '').toLowerCase(), o = opts.get(tag), s = stepOf.get(tag);
          if (o) delivery = { title: o.title, checkout: o.checkout, day: String(x.v || '') };
          else if (s && s.kind === 'number') { const v = N(x.v); if (v > 0) { items += v; lines++; } } }
        else if (x.u && !place) { const u = entities.get(N(x.u)); if (u && named.has(u.handle.toLowerCase())) place = named.get(u.handle.toLowerCase()); }
      }
      return { hashtag: c.hashtag, title: c.title || '', time: c.time, author: c.author ? { handle: c.author.handle, name: c.author.name } : null, place, delivery, items, lines };
    });
  }

  // GET /api/supplyorders: the form, the spaces an order can be for, the properties of the one chosen, the member's orders
  async function page(me, query = {}) {
    if (!me) return { signin: true };
    const f = await form();
    if (!f) return { ok: true, ready: false, spaces: [], steps: [] };
    const spaces = await spacesOf(me), want = String(query.space || '').replace(/^@/, '').toLowerCase();
    const pick = spaces.find(p => p.handle.toLowerCase() === want) || spaces[0] || null;
    const list = pick ? await portfolio.genieChoices(me, pick.conns, { next: true }) : { rows: [] };
    const listings = list && list.rows ? list.rows : [];
    return { ok: true, ready: true, form: f.steps, spaces: spaces.map(({ id, conns, ...p }) => p), space: pick ? pick.handle : '',
      loading: list === null || undefined, checkouts: list && list.checkouts, listings,
      mine: await orders(f, { who: me.id, listings }), all: pick && pick.runs ? await orders(f, { space: pick.id, listings }) : undefined,
      today: zones.dayIn((await zones.now(q)).of(pick ? pick.id : 0)) };      // the day where the space works, until a listing is chosen: from then on, the day at that home
  }

  // POST /api/supplyorders { space, listing, delivery, items: { hashtag: count }, custom }: one order, written as the member
  async function add(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const f = await form();
    if (!f) throw new Say(Sx('SaySuppliesIsNotReadyOnThisSiteYet', "{Supplies} is not ready on this {site} yet"));
    const mine = await spacesOf(me), want = String(body.space || '').replace(/^@/, '').toLowerCase();
    const p = mine.find(x => x.handle.toLowerCase() === want);
    if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    const list = await portfolio.genieChoices(me, p.conns, { next: true });
    if (list === null) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const lh = String(body.listing || '').replace(/^@/, '').toLowerCase(), l = (list.rows || []).find(x => x.h.toLowerCase() === lh);
    if (!l) throw new Say(Sx('SayChooseAListingFromTheList', "Choose {a listing} from the list"));
    const choice = f.steps.find(s => s.kind === 'choice'), o = choice && choice.options.find(x => x.hashtag.toLowerCase() === String(body.delivery || '').replace(/^#/, '').toLowerCase());
    if (!o) throw new Say(Sx('SayChooseWhenItShouldBeDelivered', "Choose when it should be delivered"));
    let when = l.day;
    if (o.checkout) {
      if (!list.checkouts) throw new Say(Sx('SayTheReservationsAreStillBeingReadTryAgainInAM14nv', "The {reservations} are still being read. Try again in a moment"));
      if (!l.next) throw new Say(Sx('SayNoUpcomingCheckoutIsBookedForThisListingChoo12h1', "No upcoming checkout is booked for this {listing}: choose another delivery"));
      when = l.next;
    }
    const given = body.items && typeof body.items === 'object' ? body.items : {}, items = [];
    for (const s of f.steps) {
      if (s.kind !== 'number') continue;
      const raw = given[s.hashtag] ?? given[s.hashtag.toLowerCase()];
      if (raw === undefined || raw === null || String(raw).trim() === '' || N(raw) === 0) continue;
      const v = N(raw);
      if (!Number.isInteger(v) || v < 1 || v > MOST.qty) throw new Say(Sx('SayHowManyOfAWholeNumberFrom1To8bum', "How many of {}: a whole number from 1 to {}", s.title, MOST.qty));
      items.push([s, v]);
    }
    const customStep = f.steps.find(s => s.kind === 'text');
    const custom = String(body.custom || '').replace(/\r\n?/g, '\n').split('\n').map(inert).filter(Boolean);
    if (custom.join('\n').length > MOST.custom) throw new Say(Sx('SayTheCustomOrderIsTooLongCharactersAtMost5le7', "The custom order is too long: {} characters at most", MOST.custom));
    if (custom.length && !customStep) throw new Say(Sx('SayThisFormTakesNoCustomOrder', "This {form} takes no custom order"));
    if (!items.length && !custom.length) throw new Say(Sx('SayEnterHowManyOfAtLeastOneItemOrWriteACustomOr62n9', "Enter how many of at least one item, or write a custom order"));
    const text = [inert(Sx('SaySupplyOrderFor9brh', "Supply order for {}", l.t)), ...custom, '', '@' + l.h, '#' + o.hashtag + ' ' + when,
      ...items.map(([s, v]) => '#' + s.hashtag + ' ' + v), ...(custom.length ? ['#' + customStep.hashtag] : []), ...[spaces.held().marks.kept].filter(Boolean), ';@' + p.handle].join('\n');
    const done = await pub.publish(pool, q, { site, me: { id: me.id, admin: !!me.admin }, text, language: 'en' });
    log('[supply orders] member ' + me.id + ' ordered ' + items.length + ' items' + (custom.length ? ' and a custom order' : '') + ' for space ' + p.id + ': #' + done.hashtag);
    return { ok: true, hashtag: done.hashtag, day: when, checkout: !!o.checkout, items: items.length, custom: !!custom.length };
  }

  // the number beside it in a menu: the orders the member placed
  async function count(me) {
    if (!me) return 0;
    const f = await form().catch(() => null);
    if (!f) return 0;
    const choice = f.steps.find(s => s.kind === 'choice');
    if (!choice) return 0;
    const [r] = await q(`SELECT count(*) AS n FROM mench.intents p WHERE p.body IS NOT NULL AND p.creator = $1 AND p.id <> ALL($4::bigint[]) AND EXISTS (SELECT 1 FROM mench.links o JOIN mench.intents t ON t.id = o.intent_out
        WHERE o.intent_in = p.id AND o.type = $3 AND lower(t.hashtag) = ANY($2) AND o.entity_in IS NULL AND o.entity_out IS NULL)`, [me.id, choice.options.map(x => x.hashtag.toLowerCase()), NEXT, f.ids || []]);
    return N(r.n);
  }


  return { page, add, count, form, spacesOf };
};
Object.assign(module.exports, { ROOT, BORN, MOST, shapeOf, inert, wordsOf });
