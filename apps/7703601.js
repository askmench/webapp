// App 7703601 on mench.com: Supply Orders (@SupplyOrders), as it was named on 16 December 2026.
/* Supply Orders (Shervin, 16 December 2026, 12:56 am): "a new @SupplyOrders app where it also maps to a post tree for Supply
   Orders that starts off by collecting the property from the list of Genie active properties. Then it gives two options for
   the order delivery: either today or upon the next checkout." With the form he gave: its Important Notes, Property
   Nickname/Address, Target Delivery Date, the items to order a number of, and Custom Order.

   The form is a tree of posts, #SupplyOrderForm, written once as @Shervin in his words (`STEPS`), and read from the ledger
   each time the app is opened: what a step asks is said by the users it references, so editing a step's post, adding an
   item or taking one out changes the form with no change to the code.
       @start           the tree is a form (Forms opens it too)
       @GenieActivated  the step that picks the property, among the listings placed under it (Genie is on for them)
       @SingleChoice    the delivery: one of the posts it leads to. One that references @PMSCheckOutDate (a stay's
                        check-out date) is delivered on the day the property's next guest checks out; any other, today
       @InputNumber     an item: how many to order
       @InputText       written in: the custom order
       anything else    words to read on the way (the notes)
   Full Name is not asked: the order is written as the member who places it.

   An order is one post, written as the member, limited to the project it is for, that leads to the posts of the tree it
   answers, each with what was given there:
       Supply order for <the property>
       <the custom order, if any, a line each>
       @<the property>
       #<the delivery chosen> <the day it is for>
       #<an item> <how many>                    (each item asked for, in the form's order)
       #<the custom order's step>               (when one was written)
       ;@<the project>
   So each item's post holds every order that asked for it, with how many. */
'use strict';
const Sx = require('../say');

const N = Number;
const ROOT = 'SupplyOrderForm';
const MOST = { qty: 999, custom: 2000 };
// users known by id: the forms a step references (as domainform.js has them; @InputNumber as apps/44328.js lists it)
const IDS = { start: 4235, single: 6684, text: 6683, number: 31794, required: 28239 };
// users known by the handle they were born with
const BORN = ['GenieActivated', 'PMSCheckOutDate', 'SupplyOrders'];
const MENTION = 31835, NEXT = 4228;        // a reference to a user; a post leading to another (a #hashtag on a line of its own)
// a member's words in an order, made inert: a sign before a name keeps a zero-width space after it, so no word of theirs
// becomes a reference (Expenses does the same)
const inert = v => String(v || '').replace(/[ \t]+/g, ' ').trim().replace(/([@#])(?=[A-Za-z0-9_])/g, '$1​');

// The form, in Shervin's words (16 December 2026, 12:56 am). Each: [hashtag, title, words, references, next].
const ITEMS = [
  ['SupplyPaperTowels', 'Paper Towels 12-Pack'], ['SupplyToiletPaper', 'Toilet Papers 30-Pack'], ['SupplyFacialTissue', 'Facial Tissue Boxes 12-Pack'],
  ['SupplyShampoo', 'Shampoo Bottles'], ['SupplyConditioner', 'Conditioner Bottles'], ['SupplyBodyWash', 'Body Wash Bottles'],
  ['SupplyWindowCleaner', 'Window Cleaner Spray'], ['SupplyLaundryDetergent', 'Laundry Detergent 120-Pods'], ['SupplyFabricSoftener', 'Fabric Softener'],
  ['SupplyMultiPurposeSpray', 'Multi-Purpose Spray'], ['SupplyToiletBowlCleaner', 'Toilet Bowl Cleaner 4-Pack'], ['SupplyHandSoap', 'Hand Soap Refill'],
  ['SupplyDishwasherTablets', 'Dishwasher Tablets 120-Tablets'], ['SupplyDishSoap', 'Dish Soap Refill'], ['SupplyCleaningCloths', 'Cleaning Cloths'],
  ['SupplyKitchenSponges', 'Kitchen Sponges'], ['SupplyLargeTrashBags', 'Large Trash Bags'], ['SupplySmallTrashBags', 'Small Trash Bags'],
  ['SupplyKCupPods', 'K-Cup Coffee Pods'], ['SupplyNespressoOriginal', 'Nespresso Original Capsules'], ['SupplyNespressoVertuo', 'Nespresso Vertuo Capsules'],
  ['SupplyGroundCoffee', 'Grinded Coffee Bin'], ['SupplyCoffeeFilters', 'Coffee Filters Traditional'], ['SupplyTeaBags', 'Variety Tea Bags'],
  ['SupplySugarPacks', 'Sweetener/Sugar Packs'], ['SupplySaltPepper', 'Salt & Pepper'], ['SupplyCanolaOil', 'Canola Cooking Oil'],
  ['SupplyBathTowels', 'Large Bath Towels'], ['SupplyHandTowels', 'Small Hand Towels'],
  ['SupplyKingSheetSet', 'King Sheet Set', '4-piece sheet set including 1 fitted sheet, 1 flat sheet & 2 pillowcases'],
  ['SupplyQueenSheetSet', 'Queen Sheet Set', '4-piece sheet set including 1 fitted sheet, 1 flat sheet & 2 pillowcases'],
  ['SupplySingleSheetSet', 'Single Sheet Set', '3-piece sheet set including 1 fitted sheet, 1 flat sheet & 1 pillowcase'],
  ['SupplyPillows', 'Pillows'], ['SupplyPillowCovers', 'Pillow Covers']];
const STEPS = [
  [ROOT, 'Supply Orders', 'Important Notes:\n\n1. This form allows our team members to quickly and easily place a new supply order.\n2. Share the quantity for each item that you would like us to order. For each item that we need to order you should enter a number 1 or higher based on the total unit count needed.\n3. Make sure to check the unit for each item to submit an accurate report based on the number of items currently available in the unit, if any.',
    ['start', 'SupplyOrders'], ['SupplyOrderProperty']],
  ['SupplyOrderProperty', 'Property Nickname/Address', 'Make sure to enter full address like "201 - 1168 Pendrell St" or "2508 - 688 Abbott St" or "4288 Willow St"', ['text', 'required', 'GenieActivated'], ['SupplyOrderDelivery']],
  ['SupplyOrderDelivery', 'Target Delivery Date', 'When would you like this order to be delivered to the unit? It can be within 1-2 hours from now or when the next guest checks-out.', ['single', 'required'], ['SupplyOrderToday', 'SupplyOrderNextCheckout']],
  ['SupplyOrderToday', 'Today', '', [], ['SupplyOrderItems']],
  ['SupplyOrderNextCheckout', 'Upon the next checkout', '', ['PMSCheckOutDate'], ['SupplyOrderItems']],
  ['SupplyOrderItems', 'Share the quantity for each item that you would like us to order.', 'For each item that we need to order you should enter a number 1 or higher based on the total unit count needed.', [], [...ITEMS.map(i => i[0]), 'SupplyOrderCustom']],
  ...ITEMS.map(([tag, title, words]) => [tag, title, words || '', ['number'], []]),
  ['SupplyOrderCustom', 'Custom Order', 'Order anything that is not listed above by simply writing in a list', ['text'], []]];

// The posts to write, each after every post it leads to: { hashtag, text }. `h` gives a user's handle today by its key.
function posts(h = k => k) {
  const by = new Map(STEPS.map(s => [s[0], s])), out = [], seen = new Set();
  const visit = tag => {
    if (seen.has(tag)) return;
    seen.add(tag);
    const [, title, words, refs, next] = by.get(tag);
    for (const n of next) visit(n);
    const marks = refs.map(h).filter(Boolean).map(x => '@' + x);
    out.push({ hashtag: tag, text: [title, ...(words ? [words] : []), ...(marks.length || next.length ? [''] : []), ...marks, ...next.map(n => '#' + n)].join('\n') });
  };
  visit(ROOT);
  return out;
}

// A post's words without the lines that only reference (what it asks, where it leads): those the ledger says it references
const wordsOf = c => { const refs = new Set((c.known || []).map(k => String(k).toLowerCase()));
  return String(c.text || '').split('\n').filter(l => !refs.has(l.trim().split(/\s+/)[0].toLowerCase())).join('\n').trim(); };

// The tree as the app shows it, from what the ledger holds: the steps in the order a member meets them, each post once.
// `kids`: id → [ids it leads to, in order]; `cards`: id → { hashtag, title, text }; `asks`: id → [what it asks];
// `refs`: id → Set of the users it references among `marks` ({ genie, checkout }).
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
    else steps.push({ kind: 'note', ...card(id) });
    for (const k of next) walk(k, depth + 1);
  };
  walk(String(root), 0);
  return steps;
}

module.exports = ({ q, pool, pub, pms, portfolio, born, present, marksOf, CARD, log = () => {}, readForm = null }) => {
  const Say = pub.Say;
  // the tree's first post: the post #SupplyOrderForm was born as, whatever it is named today
  async function rootId() {
    const [r] = await q(`SELECT c.post_in AS id FROM mench.chains c WHERE c.type = $2 AND c.post_in IS NOT NULL AND c.user_in IS NULL AND c.user_out IS NULL AND c.post_out IS NULL
        AND c.value IS NOT NULL AND lower(substr(split_part(c.value, E'\\n', 1), 2)) = $1 ORDER BY c.id LIMIT 1`, [ROOT.toLowerCase(), pub.POST]);
    if (!r) return 0;
    const [p] = await q(`SELECT id FROM mench.posts WHERE id = $1 AND body IS NOT NULL`, [r.id]);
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
      const rows = await q(`SELECT l.post_in AS parent, l.post_out AS id FROM mench.links l WHERE l.type = $2 AND l.post_in = ANY($1) AND l.post_out IS NOT NULL AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY l.num NULLS LAST, l.id`, [front, NEXT]);
      front = [];
      for (const r of rows) {
        const k = String(r.parent), id = String(r.id);
        if (!kids.has(k)) kids.set(k, []);
        if (!kids.get(k).includes(id)) kids.get(k).push(id);
        if (!met.has(id) && met.size < 400) { met.add(id); front.push(id); }
      }
    }
    const ids = [...met], rows = await q(`SELECT ${CARD} FROM mench.posts p WHERE p.id = ANY($1) AND p.body IS NOT NULL`, [ids]);
    const cards = new Map((await present(rows)).map(c => [String(c.id), { hashtag: c.hashtag, title: c.title || '', text: wordsOf(c) }]));
    const marks = await marksOf(ids), asks = new Map([...marks].map(([id, m]) => [String(id), m.inputs || []]));
    const k = await born.idsOf(q, BORN), want = { genie: N(k.genieactivated) || 0, checkout: N(k.pmscheckoutdate) || 0 }, refs = new Map();
    const users = Object.values(want).filter(Boolean);
    if (users.length) for (const r of await q(`SELECT post_in, user_in FROM mench.links WHERE type = $1 AND post_in = ANY($2) AND user_in = ANY($3) AND post_out IS NULL AND user_out IS NULL`, [MENTION, ids, users])) {
      const id = String(r.post_in); if (!refs.has(id)) refs.set(id, new Set()); refs.get(id).add(N(r.user_in));
    }
    const steps = shapeOf(root, kids, cards, asks, refs, want), byTag = new Map();
    for (const s of steps) { if (s.hashtag) byTag.set(s.hashtag.toLowerCase(), s); for (const o of s.options || []) if (o.hashtag) byTag.set(o.hashtag.toLowerCase(), { kind: 'option', ...o }); }
    const out = { root, steps, byTag, ids: ids.map(N) };
    kept = { at: Date.now(), form: out };
    return out;
  }

  // the projects a member belongs to whose connections bring listings in: the ones an order can be for
  async function projectsOf(me) {
    const all = await pms.workspaces(me), out = [];
    const read = await Promise.all(all.list.filter(x => !x.personal).map(w => pms.project(me, w.handle).catch(() => null)));      // side by side: one after another took seconds
    for (const p of read) {
      if (!p || !p.ok || !(p.connections || []).length) continue;
      const conns = [...new Set(p.connections.flatMap(c => [c.id, ...(c.kin || [])]).map(N))];
      const has = await portfolio.genieChoices(me, conns);       // null while the listings are read: offered meanwhile
      if (has && !(has.rows || []).length) continue;            // a project whose connections bring no Genie property in (MENCH's: AWS, PayPal)
      out.push({ id: N(p.project.id), handle: p.project.handle, name: p.project.name, cover: p.project.cover, runs: !!p.runs, conns });
    }
    return out;
  }

  // orders: posts that lead to one of the delivery's answers. `who`: the member's own; `project`: every one limited to it
  async function orders(f, { who = 0, project = 0, listings = [] } = {}) {
    const choice = f.steps.find(s => s.kind === 'choice');
    const opts = new Map(), stepOf = new Map();
    for (const s of f.steps) if (s.hashtag) stepOf.set(s.hashtag.toLowerCase(), s);
    if (choice) for (const o of choice.options) opts.set(o.hashtag.toLowerCase(), o);
    const optIds = (await q(`SELECT id, hashtag FROM mench.posts WHERE lower(hashtag) = ANY($1)`, [[...opts.keys()]])).map(r => N(r.id));
    if (!optIds.length) return [];
    const rows = await q(`SELECT ${CARD},
        (SELECT json_agg(json_build_object('u', l.user_in, 'p', l.post_out, 'v', l.value) ORDER BY l.num NULLS LAST, l.id) FROM mench.links l WHERE l.post_in = p.id AND l.type = ANY($5::bigint[]) AND l.user_out IS NULL) AS refs
      FROM mench.posts p WHERE p.body IS NOT NULL AND ($1::bigint = 0 OR p.creator = $1) AND p.id <> ALL($6::bigint[])
        AND EXISTS (SELECT 1 FROM mench.links o WHERE o.post_in = p.id AND o.type = $3 AND o.post_out = ANY($2) AND o.user_in IS NULL AND o.user_out IS NULL)
        AND ($4::bigint = 0 OR EXISTS (SELECT 1 FROM mench.links j WHERE j.post_in = p.id AND j.user_in = $4 AND j.user_out IS NULL AND j.post_out IS NULL))
      ORDER BY p.id DESC LIMIT 80`, [who, optIds, NEXT, project, [MENTION, NEXT], f.ids || []]);
    if (!rows.length) return [];
    const cards = new Map((await present(rows)).map(c => [N(c.id), c]));
    const posts = new Map((await q(`SELECT id, hashtag FROM mench.posts WHERE id = ANY($1::bigint[])`, [[...new Set(rows.flatMap(r => (r.refs || []).map(x => N(x.p))).filter(Boolean))]])).map(r => [N(r.id), r.hashtag]));
    const users = new Map((await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = ANY($1::bigint[])`, [[...new Set(rows.flatMap(r => (r.refs || []).map(x => N(x.u))).filter(Boolean))]])).map(r => [N(r.id), r]));
    const named = new Map(listings.map(l => [l.h.toLowerCase(), l.t]));
    return rows.filter(r => cards.has(N(r.id))).map(r => {
      const c = cards.get(N(r.id)), refs = r.refs || [];
      let delivery = null, items = 0, lines = 0, place = '';
      for (const x of refs) {
        if (x.p) { const tag = String(posts.get(N(x.p)) || '').toLowerCase(), o = opts.get(tag), s = stepOf.get(tag);
          if (o) delivery = { title: o.title, checkout: o.checkout, day: String(x.v || '') };
          else if (s && s.kind === 'number') { const v = N(x.v); if (v > 0) { items += v; lines++; } } }
        else if (x.u && !place) { const u = users.get(N(x.u)); if (u && named.has(u.handle.toLowerCase())) place = named.get(u.handle.toLowerCase()); }
      }
      return { hashtag: c.hashtag, title: c.title || '', time: c.time, author: c.author ? { handle: c.author.handle, name: c.author.name } : null, place, delivery, items, lines };
    });
  }

  // GET /api/supplyorders: the form, the projects an order can be for, the properties of the one chosen, the member's orders
  async function page(me, query = {}) {
    if (!me) return { signin: true };
    const f = await form();
    if (!f) return { ok: true, ready: false, projects: [], steps: [] };
    const projects = await projectsOf(me), want = String(query.project || '').replace(/^@/, '').toLowerCase();
    const pick = projects.find(p => p.handle.toLowerCase() === want) || projects[0] || null;
    const list = pick ? await portfolio.genieChoices(me, pick.conns, { next: true }) : { rows: [] };
    const listings = list && list.rows ? list.rows : [];
    return { ok: true, ready: true, form: f.steps, projects: projects.map(({ id, conns, ...p }) => p), project: pick ? pick.handle : '',
      loading: list === null || undefined, checkouts: list && list.checkouts, listings,
      mine: await orders(f, { who: me.id, listings }), all: pick && pick.runs ? await orders(f, { project: pick.id, listings }) : undefined,
      today: new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Vancouver' }).format(new Date()) };
  }

  // POST /api/supplyorders { project, listing, delivery, items: { hashtag: count }, custom }: one order, written as the member
  async function add(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const f = await form();
    if (!f) throw new Say(Sx('SaySupplyOrdersIsNotReadyOnThisSiteYet19jc', "Supply Orders is not ready on this site yet"));
    const projects = await projectsOf(me), want = String(body.project || '').replace(/^@/, '').toLowerCase();
    const p = projects.find(x => x.handle.toLowerCase() === want);
    if (!p) throw new Say(Sx('SayChooseAProjectOfYours', "Choose a project of yours"));
    const list = await portfolio.genieChoices(me, p.conns, { next: true });
    if (list === null) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your listings are still being read. Try again in a moment"));
    const lh = String(body.listing || '').replace(/^@/, '').toLowerCase(), l = (list.rows || []).find(x => x.h.toLowerCase() === lh);
    if (!l) throw new Say(Sx('SayChooseAPropertyFromTheList', "Choose a property from the list"));
    const choice = f.steps.find(s => s.kind === 'choice'), o = choice && choice.options.find(x => x.hashtag.toLowerCase() === String(body.delivery || '').replace(/^#/, '').toLowerCase());
    if (!o) throw new Say(Sx('SayChooseWhenItShouldBeDelivered', "Choose when it should be delivered"));
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Vancouver' }).format(new Date());
    let when = today;
    if (o.checkout) {
      if (!list.checkouts) throw new Say(Sx('SayTheReservationsAreStillBeingReadTryAgainInAM14nv', "The reservations are still being read. Try again in a moment"));
      if (!l.next) throw new Say(Sx('SayNoUpcomingCheckoutIsBookedForThisPropertyCho46h1', "No upcoming checkout is booked for this property: choose another delivery"));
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
    if (custom.length && !customStep) throw new Say(Sx('SayThisFormTakesNoCustomOrder', "This form takes no custom order"));
    if (!items.length && !custom.length) throw new Say(Sx('SayEnterHowManyOfAtLeastOneItemOrWriteACustomOr62n9', "Enter how many of at least one item, or write a custom order"));
    const text = [inert(Sx('SaySupplyOrderFor9brh', "Supply order for {}", l.t)), ...custom, '', '@' + l.h, '#' + o.hashtag + ' ' + when,
      ...items.map(([s, v]) => '#' + s.hashtag + ' ' + v), ...(custom.length ? ['#' + customStep.hashtag] : []), ';@' + p.handle].join('\n');
    const done = await pub.publish(pool, q, { site, me: { id: me.id, admin: !!me.admin }, text, language: 'en' });
    log('[supply orders] member ' + me.id + ' ordered ' + items.length + ' items' + (custom.length ? ' and a custom order' : '') + ' for project ' + p.id + ': #' + done.hashtag);
    return { ok: true, hashtag: done.hashtag, day: when, checkout: !!o.checkout, items: items.length, custom: !!custom.length };
  }

  // the number beside it in a menu: the orders the member placed
  async function count(me) {
    if (!me) return 0;
    const f = await form().catch(() => null);
    if (!f) return 0;
    const choice = f.steps.find(s => s.kind === 'choice');
    if (!choice) return 0;
    const [r] = await q(`SELECT count(*) AS n FROM mench.posts p WHERE p.body IS NOT NULL AND p.creator = $1 AND p.id <> ALL($4::bigint[]) AND EXISTS (SELECT 1 FROM mench.links o JOIN mench.posts t ON t.id = o.post_out
        WHERE o.post_in = p.id AND o.type = $3 AND lower(t.hashtag) = ANY($2) AND o.user_in IS NULL AND o.user_out IS NULL)`, [me.id, choice.options.map(x => x.hashtag.toLowerCase()), NEXT, f.ids || []]);
    return N(r.n);
  }

  // Written once: once the tree's first post was ever written, nothing is written again, so a step edited or removed on the
  // ledger stays as it is. As @Shervin, who gave the form's words.
  async function write(site) {
    if (await rootId()) return 0;
    const [ever] = await q(`SELECT 1 FROM mench.chains c WHERE c.type = $2 AND c.post_in IS NOT NULL AND c.value IS NOT NULL AND lower(substr(split_part(c.value, E'\\n', 1), 2)) = $1 LIMIT 1`, [ROOT.toLowerCase(), pub.POST]);
    if (ever) return 0;
    const [named] = await q(`SELECT min(id) AS id FROM mench.users WHERE lower(handle) = 'shervin'`);
    const by = N(await born.idOf(q, 'Shervin').catch(() => 0)) || N(named && named.id);
    if (!by) return 0;
    const me = { id: by, admin: true };
    const ids = { ...IDS }, found = await born.idsOf(q, BORN);
    for (const k of BORN) if (found[k.toLowerCase()]) ids[k] = found[k.toLowerCase()];
    const today = new Map((await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [Object.values(ids).map(N)])).map(r => [N(r.id), r.handle]));
    const h = k => today.get(N(ids[k])) || '';
    const lack = [...Object.keys(IDS), ...BORN].filter(k => !h(k));
    if (lack.length) { log('not on the ledger (' + lack.join(', ') + '): nothing written'); return 0; }
    const want = posts(h), now = new Map((await q(`SELECT lower(hashtag) AS tag, creator FROM mench.posts WHERE lower(hashtag) = ANY($1)`, [want.map(x => x.hashtag.toLowerCase())])).map(r => [r.tag, N(r.creator)]));
    const theirs = want.filter(x => now.has(x.hashtag.toLowerCase()) && now.get(x.hashtag.toLowerCase()) !== me.id);
    if (theirs.length) { log('#' + theirs.map(x => x.hashtag).join(', #') + ' belong to someone else: nothing written'); return 0; }
    for (const x of want) if (await pub.appNamed(q, x.hashtag)) { log('#' + x.hashtag + ' is the address of an app: nothing written'); return 0; }
    let made = 0;
    for (const x of want) {
      if (now.has(x.hashtag.toLowerCase())) continue;            // written by an earlier start that stopped half way
      await pub.publish(pool, q, { site, me, text: x.text, hashtag: x.hashtag, language: 'en' }); made++;
    }
    kept = null;
    return { root: ROOT, posts: made };
  }

  return { page, add, count, form, write, projectsOf };
};
Object.assign(module.exports, { ROOT, IDS, BORN, ITEMS, STEPS, MOST, posts, shapeOf, inert, wordsOf });
