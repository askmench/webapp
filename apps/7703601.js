// https://mench.com/@7703601 Order Supply
// App 7703601 on mench.com: Order Supply (@OrderSupply): where the things of an order are bought, and the cart of a shop with all of them in it. What Mench is, in full: https://mench.com/about
'use strict';
/* The page of this app is said by an intent (apps/7938657.js). What is here comes after an order was written: whoever has it opens a shop with everything in the cart, looks at the prices there, and buys. Nothing is bought from
   Mench, no shop is told anything before that press, and no password of one is ever asked for.

     a shop        an entity under @SupplyShops. The link that places it there names the money it sells in, so an order goes to those of the country its home is in. What its addresses look like is a link from each field to it:
                     @ShopAddress   where it is: https://www.amazon.ca
                     @ShopProduct   what stands in the address of a product right before what the shop calls it by, a link for each way: dp/
                     @ShopCart      what fills a cart there. What stands after its ? is said once for each thing: /gp/aws/cart/add.html?ASIN.{{n}}={{page}}&Quantity.{{n}}={{many}}
                     @ShopSearch    what finds a thing there by its name: /s?k={{words}}
                   One with no @ShopCart takes no cart by an address. Its pages are opened one by one, and the list can be copied
     where a thing is bought    a line of an intent that references @WhereWeBuy, with the thing and the address of its page: @PaperTowels https://www.amazon.ca/dp/B0... It is kept to the project that buys, so everybody there goes by
                   the same pages, and nobody else sees them. Of two pages of one thing at one shop the one that was written last counts. Somebody writes such an intent by hand as well, or changes it
     an order      a task that references what can be ordered (@SupplyItems) or is kept in stock (@InventoryItems), each with how many

   Who: whoever may read the task is shown its cart. Whoever has the task, or runs the project it is in, says where a thing is bought. */
const mench = require('../interactions'), born = require('../born'), spaces = require('../spaces'), { made } = require('../memory'), { LEADS, UNDER } = require('../listorder'), ID = require('../ids'), { INCLUDE, MENTION, INCLUDES_ANY } = ID;
const Sx = require('../say');
const N = Number, low = v => String(v || '').replace(/^[@#]/, '').toLowerCase(), FIELDS = { site: 'ShopAddress', ways: 'ShopProduct', cart: 'ShopCart', search: 'ShopSearch' }, LISTS = ['SupplyItems', 'InventoryItems'], BARE = { entity_out: mench.NONE, intent_out: mench.NONE };

/* ---------- pure ---------- */
/** An address somebody gave, or null where it is none of a page on the web @param {any} text */
const addressOf = text => { try { const u = new URL(String(text || '').trim()); return u.protocol === 'https:' && !u.username && !u.port ? u : null; } catch (e) { return null; } };
const hostOf = u => (u ? u.hostname.toLowerCase().replace(/^www\./, '') : '');
/** The shop a page is of: the one whose site it is on, or is a part of @param {any[]} shops @param {URL | null} u */
const shopOf = (shops, u) => { const host = hostOf(u); return (host && shops.find(s => { const own = hostOf(addressOf(s.site)); return own && (host === own || host.endsWith('.' + own)); })) || null; };
/** Which product a page of a shop is of, as the shop itself calls it: what follows one of its ways in the address. '' where none of them stands there @param {{ ways: string[] }} shop @param {URL | null} u */
const productOf = (shop, u) => (u ? shop.ways : []).map(way => { const at = u.pathname.indexOf('/' + way), says = at < 0 ? '' : u.pathname.slice(at + 1 + way.length).split('/')[0]; return /^[\w-]{2,40}$/.test(says) ? says : ''; }).find(Boolean) || '';
/** The address of a page with nothing in it but which product it is of, where the shop says how it names one: what follows it says where somebody came from @param {any} shop @param {URL} u */
const shortOf = (shop, u) => { const id = productOf(shop, u); return id ? shop.site.replace(/\/$/, '') + '/' + shop.ways[0] + id : u.origin + u.pathname + u.search; };
/** How many of a thing a line asks for: one, where it says no number @param {any} v */
const manyOf = v => { const n = Math.ceil(N(String(v ?? '').trim().replace(',', '.'))); return n > 0 && n < 10000 ? n : 1; };
/** The lines of an intent that say where a thing is bought, with one put in, changed or taken out: [[its number, what follows it]] @param {[number, string][]} lines @param {number} item @param {any} shop @param {string} page @param {any[]} shops */
const withPage = (lines, item, shop, page, shops) => [...lines.filter(([id, says]) => id !== item || shopOf(shops, addressOf(says)) !== shop), ...(page ? [[item, page]] : [])];

/** `tasks`: what Tasks tells of one (naming, apps/3897375.js); `homes`: the home an order is for (apps/3900242.homes.js); `moneyOf`: the number of a money by its letters (apps/7970176.js); `reads`: the words of a query for the intents a member may open */
module.exports = ({ q, pool, pub, tasks, homes, reads, moneyOf = async () => 0, log = () => {} }) => {
  const signedIn = me => { if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };
  /** What this app goes by: { shops: [{ id, h, name, cover, money, site, ways, cart, search }], things: what can be ordered, by its number, where: @WhereWeBuy, only: born OnlyThisTeam, which keeps an intent to its project }, or null before Mench holds it */
  const held = () => made('the shops of Order Supply', async () => {
    const at = await born.idsOf(q, ['SupplyShops', 'WhereWeBuy', 'OnlyThisTeam', ...LISTS, ...Object.values(FIELDS)]), of = h => N(at[low(h)]) || 0; if (!of('SupplyShops') || !of('WhereWeBuy')) return null;
    const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: of('SupplyShops'), entity_type: INCLUDE, alone: true }, `u.id, u.handle AS h, coalesce(nullif(u.name, ''), u.handle) AS name, u.cover, l.value`, UNDER()), ids = rows.map(r => N(r.id)), says = new Map(ids.map(id => [id, { site: '', ways: [], cart: '', search: '' }]));
    for (const [k, h] of Object.entries(FIELDS)) for (const l of of(h) && ids.length ? await mench.links(q, { entity_in: of(h), entity_out: ids, entity_type: INCLUDE, alone: true, value: mench.SOME }, 'l.entity_out, l.value', 'l.id') : []) { const s = says.get(N(l.entity_out)); if (k === 'ways') s.ways.push(l.value); else s[k] = l.value; }
    const things = await mench.links(q, { with: { u: 'entity_out' }, entity_in: LISTS.map(of).filter(Boolean), entity_type: INCLUDE, alone: true }, `DISTINCT u.id, u.handle AS h, coalesce(nullif(u.name, ''), u.handle) AS name, u.cover`);
    return { shops: rows.map(({ value, ...r }) => ({ ...r, id: N(r.id), money: N(String(value || '').replace('@', '')) || 0, ...says.get(N(r.id)) })).filter(s => hostOf(addressOf(s.site))), things: new Map(things.map(r => [N(r.id), { id: N(r.id), h: r.h, name: r.name, cover: r.cover || '' }])), where: of('WhereWeBuy'), only: of('OnlyThisTeam') };
  });
  /** Whether something that these entities are said in is an order @param {number[]} refs */
  const buys = async refs => { const h = await held(); return !!h && refs.some(id => h.things.has(N(id))); };
  // The order of this hashtag as its reader may see it, and each thing of it with how many
  async function orderOf(me, h, wanted) {
    signedIn(me); const [t] = h && low(wanted) ? await tasks.naming(me, [...h.things.keys()], 1, low(wanted)) : []; if (!t) throw new pub.Say(Sx('SayThatOrderIsNotThereAnyMoreOrNotOpenToYou40t2', "That order is not there any more, or not open to you"));
    const refs = await mench.links(q, { intent_in: N(t.id), entity_type: MENTION, entity_in: mench.SOME, ...BARE }, 'l.entity_in, l.value', LEADS()), many = new Map(); for (const r of refs) if (h.things.has(N(r.entity_in))) many.set(N(r.entity_in), (many.get(N(r.entity_in)) || 0) + manyOf(r.value));
    return { t, refs: refs.map(r => N(r.entity_in)), many };
  }
  const placeOf = async t => { const p = await spaces.now(), at = t.space ? spaces.find(p, t.space.handle) : null; return { p, at }; };
  /* Where its things are bought: what stands in the intents that say so, of the project the order is in and of those above it, and of its reader's own where it is in none. [{ id, mine, at: the project it is kept to, title, words, lines }], the
     ones written first before the later ones */
  async function books(me, h, t) {
    const { p, at } = await placeOf(t), places = at ? [N(at.id), ...spaces.above(p, at.id).map(N)] : [N(me.id)];
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: h.where, entity_type: MENTION, ...BARE, given: { places }, if: `EXISTS (SELECT 1 FROM mench.active_links o WHERE o.intent_in = p.id AND o.entity_type = ${INCLUDES_ANY} AND o.entity_in = ANY(:places::bigint[])) AND ${reads(me)}` },
      `DISTINCT p.id, p.entity_creator AS creator, ARRAY(SELECT o.entity_in FROM mench.active_links o WHERE o.intent_in = p.id AND o.entity_type = ${INCLUDES_ANY}) AS "to"`, 'p.id'), ids = rows.map(r => N(r.id));
    const lines = ids.length ? await mench.links(q, { intent_in: ids, entity_in: [...h.things.keys()], entity_type: MENTION, ...BARE, value: mench.SOME }, 'l.intent_in, l.entity_in, l.value', 'l.id') : [];
    return { at, all: rows.map(r => ({ id: N(r.id), mine: N(r.creator) === N(me.id), to: r.to.map(N), lines: lines.filter(l => N(l.intent_in) === N(r.id)).map(l => [N(l.entity_in), String(l.value)]) })) };
  }
  const maySay = async (me, t, at) => !!t.on || (!!at && (await spaces.of(me)).runs.has(N(at.id)));
  /** The shops an order for this home can go to: those that sell in the money of its country, and all of them where nobody knows that @param {any} h @param {any} home */
  async function shopsFor(h, home) { const money = home && home.cur ? await moneyOf(home.cur) : 0, near = h.shops.filter(s => money && s.money === money); return near.length ? near : h.shops; }

  const shown = s => ({ h: s.h, name: s.name, cover: s.cover, site: s.site, cart: s.cart || undefined, search: s.search || undefined });
  /** GET /api/supplyorders?order=<hashtag>, or without one the shops alone: { ok, order, title, home, done, may: whether its reader says where a thing is bought, and sets it to Finished, shops: [{ h, name, cover, site, cart, search }],
      things: [{ h, name, cover, many, pages: { a shop's handle: { url, id } } }] } @param {any} me @param {string} wanted */
  async function page(me, wanted) {
    const h = await held(); if (!low(wanted)) { signedIn(me); return { ok: true, shops: h ? h.shops.map(shown) : [], things: [] }; } const { t, refs, many } = await orderOf(me, h, wanted), home = await homes.among(me, refs), { at, all } = await books(me, h, t), shops = await shopsFor(h, home), pages = new Map([...many.keys()].map(id => [id, {}]));
    for (const b of all) for (const [id, says] of b.lines) { const u = addressOf(says), s = shopOf(h.shops, u), its = pages.get(id); if (s && its) { delete its[s.h]; its[s.h] = { url: u.toString(), id: productOf(s, u) }; } }
    return { ok: true, order: t.hashtag, title: t.title, home: home ? { h: home.h, t: home.t } : undefined, done: !!t.done, may: { say: await maySay(me, t, at), end: !!t.on },
      shops: shops.map(shown), things: [...many].map(([id, n]) => { const { id: no, ...x } = h.things.get(id); return { ...x, many: n, pages: pages.get(id) }; }) };
  }
  /** POST /api/supplyorders { order, thing, page, shop }: the address of its page at a shop. An empty one is taken out, of the shop that is named. Gives the page again, and `shop`: whose page it was @param {any} site @param {any} me @param {any} body */
  async function act(site, me, body = {}) {
    const h = await held(), { t, refs, many } = await orderOf(me, h, body.order), { at, all } = await books(me, h, t), shops = await shopsFor(h, await homes.among(me, refs)), [item] = [...many.keys()].filter(id => low(h.things.get(id).h) === low(body.thing)), typed = String(body.page || '').trim();
    if (!item) throw new pub.Say(Sx('SayThatIsNotInThisOrder', "That is not in this order")); if (!(await maySay(me, t, at))) throw new pub.Refuse(Sx('SayWhoeverHasTheOrderOrRunsItsSpaceSaysWhereATh0vj5', "Whoever has the order, or runs its {space}, says where a thing is bought"));
    const u = typed ? addressOf(typed) : null, shop = typed ? shopOf(shops, u) : shops.find(s => low(s.h) === low(body.shop));
    if (typed && !u) throw new pub.Say(Sx('SayPasteTheWholeAddressOfThePageItBeginsWithHtt51b9', "Paste the whole address of the page. It begins with https://")); if (!shop) throw new pub.Say(Sx('SayThatPageIsAtNoneOfTheseShops1yj0', "That page is at none of these shops: {}", shops.map(s => s.name).join(', ')));
    if (typed && shop.ways.length && !productOf(shop, u)) throw new pub.Say(Sx('SayThatIsNoPageOfOneProductOpenTheProductAtAndC6ulm', "That is no page of one product. Open the product at {}, and copy the address from there", shop.name));
    const to = at ? N(at.id) : N(me.id), own = all.filter(b => b.mine && b.to.includes(to)).pop(), its = typed ? shortOf(shop, u) : '', others = all.filter(b => b !== own).some(b => b.lines.some(([id, says]) => id === item && shopOf(h.shops, addressOf(says)) === shop));
    if (!typed && (!own || others)) throw new pub.Say(Sx('SaySomebodyElseSaidWhereThisIsBoughtPasteAnothe17gp', "Somebody else said where this is bought. Paste another address in its place"));
    const [had] = own ? await mench.intents(q, { id: own.id }, 'body') : [], lines = withPage(own ? own.lines : [], item, shop, its, h.shops), mine = new Set((own ? own.lines : []).map(([id, says]) => '@' + id + ' ' + says));
    // (every other line of an intent that is there stays as its writer wrote it)
    const stays = had ? String(had.body).split('\n').filter(l => !mine.has(l.trim())) : [Sx('SayWhereWeBuyWhatAHomeNeeds', "Where we buy what a home needs"), '', Sx('SayEachLineIsOneThingAndThePageItIsBoughtAtOrde8b7l', "Each line is one thing and the page it is bought at. Order Supply fills a cart with them."), '', '@' + h.where, ';@' + to, ...(at && h.only ? ['@' + h.only] : [])], cut = stays.findIndex(l => l.trim() === '@' + h.where) + 1;
    await pub.publish(pool, q, { site, me, text: [...stays.slice(0, cut), ...lines.map(([id, says]) => '@' + id + ' ' + says), ...stays.slice(cut)].join('\n'), edit: own ? own.id : undefined, language: 'en' });
    log('[supplies] member ' + me.id + (its ? ' said' : ' took back') + ' where a thing is bought, at ' + hostOf(addressOf(shop.site))); return { ...(await page(me, body.order)), shop: shop.h };
  }
  return { buys, page, act, held };
};
Object.assign(module.exports, { addressOf, shopOf, productOf, shortOf, manyOf, withPage });
