// An order at a shop: which page is of which shop and which product, the address that fills a cart, and where a project says a thing is bought (apps/7703601.js, apps/7703601.page.js). Run: node apps/7703601.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG the pages are said on a real Mench, and read back by whom they are for. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), S = require('./7703601'), ID = require('../ids'), { addressOf, shopOf, productOf, shortOf, manyOf, withPage } = S;
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };
const CART = '/gp/aws/cart/add.html?ASIN.{{n}}={{page}}&Quantity.{{n}}={{many}}', CA = { h: 'AmazonCanada', name: 'Amazon.ca', site: 'https://www.amazon.ca', ways: ['dp/', 'gp/product/'], cart: CART, search: '/s?k={{words}}' }, US = { ...CA, h: 'AmazonUSA', name: 'Amazon.com', site: 'https://www.amazon.com' }, IN = { h: 'Instacart', name: 'Instacart.ca', site: 'https://www.instacart.ca', ways: [], cart: '', search: '/store/s?k={{words}}' }, SHOPS = [CA, US, IN];

// whose page it is, and which product: whatever else stands in the address says where somebody came from
is(['https://www.amazon.ca/Bounty-Towels/dp/B07MHJFRBJ/ref=sr_1_5?keywords=towels', 'https://amazon.com/gp/product/B00ABC1234?th=1', 'https://smile.amazon.ca/dp/B07MHJFRBJ', 'https://www.instacart.ca/products/123-towels', 'https://www.amazon.ca.evil.test/dp/B07MHJFRBJ', 'https://notamazon.ca/dp/B07MHJFRBJ', 'http://www.amazon.ca/dp/B07MHJFRBJ', 'https://a@www.amazon.ca/dp/B07MHJFRBJ', 'towels', ''].map(u => (shopOf(SHOPS, addressOf(u)) || {}).h),
  ['AmazonCanada', 'AmazonUSA', 'AmazonCanada', 'Instacart', undefined, undefined, undefined, undefined, undefined, undefined], 'a page of another site is of no shop');
is(['https://www.amazon.ca/Bounty-Towels/dp/B07MHJFRBJ/ref=sr_1_5', 'https://www.amazon.ca/gp/product/B00ABC1234?th=1', 'https://www.amazon.ca/s?k=towels', 'https://www.amazon.ca/dp/', 'https://www.amazon.ca/dp/%22%3E'].map(u => productOf(CA, addressOf(u))), ['B07MHJFRBJ', 'B00ABC1234', '', '', '']);
is([shortOf(CA, addressOf('https://www.amazon.ca/gp/product/B00ABC1234/ref=x?th=1')), shortOf(IN, addressOf('https://www.instacart.ca/products/123-towels?retailer=save'))], ['https://www.amazon.ca/dp/B00ABC1234', 'https://www.instacart.ca/products/123-towels?retailer=save'], 'one address for one product, where the shop says how it names them');
is(['3', ' 2 ', '1.5', '', null, 'a few', '-1', '0'].map(manyOf), [3, 2, 2, 1, 1, 1, 1, 1]);
// one page for one thing at one shop: the one before it goes, those at other shops and of other things stay
{ const had = [[7, 'https://www.amazon.ca/dp/A1'], [7, 'https://www.amazon.com/dp/A2'], [8, 'https://www.amazon.ca/dp/B1']];
  is([withPage(had, 7, CA, 'https://www.amazon.ca/dp/A9', SHOPS), withPage(had, 7, CA, '', SHOPS)], [[had[1], had[2], [7, 'https://www.amazon.ca/dp/A9']], [had[1], had[2]]]); }

// the address that fills a cart, and the one that finds a thing: what somebody named it cannot end an address or begin another part of it
{ const page = fs.readFileSync(path.join(__dirname, '7703601.page.js'), 'utf8'), fn = name => new Function(page.slice(page.indexOf('  const ' + name + ' = '), page.indexOf('\n', page.indexOf('  const ' + name + ' = '))) + '\nreturn ' + name + ';')();
  is(fn('suCart')(CA, [{ id: 'B07MHJFRBJ', many: 2 }, { id: 'B00ABC1234', many: 1 }]), 'https://www.amazon.ca/gp/aws/cart/add.html?ASIN.1=B07MHJFRBJ&Quantity.1=2&ASIN.2=B00ABC1234&Quantity.2=1');
  is([fn('suFind')(CA, 'Paper Towels, 12-Pack'), fn('suFind')(IN, 'Salt & Pepper #1')], ['https://www.amazon.ca/s?k=Paper%20Towels%2012-Pack', 'https://www.instacart.ca/store/s?k=Salt%20%26%20Pepper%20%231']); }

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('order supply: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to say the pages on a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Ann runs Homes, Bo and Cy are in it, and Bo has the order. Di is in neither
async function whole(url) {
  const { Pool } = require('pg'), app = require('./6287.layer'), pool = app.track(new Pool({ connectionString: url, max: 4 })), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, spaces = require('../spaces'), born = require('../born'), pub = require('../publish'), mench = require('../interactions'), { forget } = require('../memory');
  const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), cut = src.slice(src.indexOf('const limits = require('), src.indexOf('// Who may see a file.'));      // the reading rule as server.js has it
  const { READABLE } = new Function('require', 'ID', 'NAMED', 'ALL_OF', cut + '\nreturn { READABLE };')(name => name.endsWith('/spaces') ? spaces : require('.' + name), ID, ID.INCLUDES_ANY, ID.INCLUDES_ALL);
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); if (forget) forget();
    const H = {}, E = async (h, id = null, mark = '', by = 12274) => (H[h] = N((await q('SELECT mench.append(12274, $3, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + h, id, by]))[0].id)), under = (up, one, value = null, by = 12274, num = null) => q('SELECT mench.append(12274, $4, 4230, p_entity_in => $1, p_entity_out => $2, p_value => $3, p_num => $5)', [H[up] || up, H[one] || one, value, by, num]);
    for (const [h, id, kind, mark] of [['Mention', ID.MENTION, ID.MENTIONS, '@'], ['IncludesAny', ID.INCLUDES_ANY, ID.MENTIONS, ';@'], ['IncludesAll', ID.INCLUDES_ALL, ID.MENTIONS, ':@'], ['LeadsTo', ID.NEXT, ID.IDEAS, '#']]) { await E(h, id, mark); await under(kind, id); }
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`); const A = ['Workspaces', 'Workspace', 'PMSCompanyOf', 'PMSConnections', 'SubTeam', 'ClosedTeams', 'OnlyThisTeam', 'OnlyWhoRunsTheTeam', 'OnlyItsPeople', 'WhoRunsReadsMessages'];
    for (const h of [...A, 'Domains', 'ActiveUsers', 'SupplyItems', 'InventoryItems', 'PaperTowels', 'DishSoap', 'Dollars', 'Loonies', 'Ann', 'Bo', 'Cy', 'Di']) await E(h); await under('SupplyItems', 'PaperTowels'); await under('SupplyItems', 'DishSoap'); await under('InventoryItems', 'DishSoap');
    await E('Homes', null, '', H.Ann); await under('Workspaces', 'Homes'); await under('Homes', 'Ann', 'admin', H.Ann); for (const h of ['Bo', 'Cy']) await under('Homes', h, 'member', H.Ann); for (const h of ['Ann', 'Bo', 'Cy', 'Di']) await under('ActiveUsers', h);
    let beat = 0; spaces.use({ q, idsOf: async () => Object.fromEntries(A.map(h => [h.toLowerCase(), H[h]])), admins: new Set(), members: async () => [H.ActiveUsers], domains: H.Domains, pulse: async () => String(++beat) });
    const site = { id: 12274 }, me = h => ({ id: H[h], handle: h, name: h }), no = p => p.then(() => 'done', e => (e instanceof pub.Refuse ? 'not theirs' : e instanceof pub.Say ? 'refused' : e.message));
    const order = await pub.publish(pool, q, { site, me: me('Ann'), text: 'Supply Orders: Home 1\n\n@PaperTowels 2\n@DishSoap\n@Dollars 9\n;@Homes', language: 'en' }), task = { id: order.id, hashtag: order.hashtag, title: 'Supply Orders: Home 1', space: { handle: 'Homes' } };
    const tasks = { naming: async (m, refs, most, only) => (only === order.hashtag.toLowerCase() && refs.includes(H.PaperTowels) && m.handle !== 'Di' ? [{ ...task, on: m.handle === 'Bo' }] : []) }, homes = { cur: 'CAD', among: async () => ({ h: 'S01', t: 'Home 1', cur: homes.cur }) };
    const make = () => S({ q, pool, pub, tasks, homes, reads: m => READABLE(m), moneyOf: async code => (code === 'CAD' ? H.Loonies : 0) }), say = (s, h, body) => s.act(site, me(h), { order: order.hashtag, ...body }), at = async (s, h) => { const r = await s.page(me(h), order.hashtag); return r.things.map(x => [x.h, x.many, Object.fromEntries(Object.entries(x.pages).map(([k, v]) => [k, v.id]))]); };

    // before Mench holds the shops there is nothing to open, and nothing is an order
    is([await make().buys([H.PaperTowels]), await no(make().page(me('Bo'), order.hashtag))], [false, 'refused']);
    for (const h of ['SupplyShops', 'WhereWeBuy', 'ShopAddress', 'ShopProduct', 'ShopCart', 'ShopSearch', 'AmazonUSA', 'AmazonCanada', 'Instacart']) await E(h); born.forget(); if (forget) forget();
    await under('SupplyShops', 'AmazonUSA', '@' + H.Dollars, 12274, 1); await under('SupplyShops', 'AmazonCanada', '@' + H.Loonies, 12274, 2); await under('SupplyShops', 'Instacart', '@' + H.Loonies, 12274, 3);
    for (const s of [US, CA, IN]) { await under('ShopAddress', s.h, s.site); for (const w of s.ways) await under('ShopProduct', s.h, w); if (s.cart) await under('ShopCart', s.h, s.cart); await under('ShopSearch', s.h, s.search); }
    const s = make(); is([await s.buys([H.Dollars]), await s.buys([H.DishSoap, H.Dollars])], [false, true]);
    { const r = await s.page(me('Bo'), order.hashtag); is([r.home, r.may, r.shops.map(x => [x.h, !!x.cart]), await at(s, 'Bo')], [{ h: 'S01', t: 'Home 1' }, { say: true, end: true }, [['AmazonCanada', true], ['Instacart', false]], [['PaperTowels', 2, {}], ['DishSoap', 1, {}]]], 'the shops that sell in the money of the home');
      homes.cur = 'EUR'; is((await s.page(me('Bo'), order.hashtag)).shops.map(x => x.h), ['AmazonUSA', 'AmazonCanada', 'Instacart'], 'all of them, where none sells in it'); homes.cur = 'CAD'; is([(await s.page(me('Bo'), '')).shops.length, await no(s.page(null, ''))], [3, 'not theirs'], 'no order named: the shops there are'); }

    // whoever has the order says where a thing is bought, once, and everybody in the project goes by it
    const said = await say(s, 'Bo', { thing: 'PaperTowels', page: ' https://www.amazon.ca/Bounty/dp/B07MHJFRBJ/ref=sr_1?x=1 ' }); is([said.shop, said.things[0].pages], ['AmazonCanada', { AmazonCanada: { url: 'https://www.amazon.ca/dp/B07MHJFRBJ', id: 'B07MHJFRBJ' } }]);
    is([await at(s, 'Ann'), await at(s, 'Cy'), await no(s.page(me('Di'), order.hashtag)), await no(s.page(null, order.hashtag)), await no(s.page({ ...me('Bo'), viaKey: true }, order.hashtag))], [[['PaperTowels', 2, { AmazonCanada: 'B07MHJFRBJ' }], ['DishSoap', 1, {}]], [['PaperTowels', 2, { AmazonCanada: 'B07MHJFRBJ' }], ['DishSoap', 1, {}]], 'refused', 'not theirs', 'not theirs']);
    const books = () => q(`SELECT p.id, p.body, p.entity_creator AS by FROM mench.active_intents p WHERE EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_in = $1 AND l.entity_out IS NULL) ORDER BY p.id`, [H.WhereWeBuy]);
    { const [b, ...more] = await books(); is([more.length, N(b.by), b.body], [0, H.Bo, "Where we buy what a home needs\n\nEach line is one thing and the page it is bought at. Order Supply fills a cart with them.\n\n@" + H.WhereWeBuy + '\n@' + H.PaperTowels + ' https://www.amazon.ca/dp/B07MHJFRBJ\n;@' + H.Homes + '\n@' + H.OnlyThisTeam]); }
    // a second thing, and another page of the first, are lines of the same intent, and a line its writer added stays
    const [own] = await books(); await pub.publish(pool, q, { site, me: me('Bo'), text: own.body.replace('@' + H.PaperTowels, 'Ask for the big rolls.\n@' + H.PaperTowels), edit: N(own.id), language: 'en' });
    await say(s, 'Bo', { thing: 'DishSoap', page: 'https://www.instacart.ca/products/77-soap' }); await say(s, 'Bo', { thing: 'PaperTowels', page: 'https://www.amazon.ca/gp/product/B00ABC1234' });
    { const all = await books(); is([all.length, all[0].body.split('\n').filter(l => /rolls|https/.test(l)), await at(s, 'Ann')], [1, ['@' + H.DishSoap + ' https://www.instacart.ca/products/77-soap', '@' + H.PaperTowels + ' https://www.amazon.ca/dp/B00ABC1234', 'Ask for the big rolls.'], [['PaperTowels', 2, { AmazonCanada: 'B00ABC1234' }], ['DishSoap', 1, { Instacart: '' }]]]); }
    // whoever runs the project says so as well, in an intent of their own: the one that was written last counts. What somebody else said is not theirs to take back
    await say(s, 'Ann', { thing: 'PaperTowels', page: 'https://www.amazon.ca/dp/B0ANN00001' }); is([(await books()).length, (await at(s, 'Bo'))[0][2], await no(say(s, 'Ann', { thing: 'DishSoap', page: '', shop: 'Instacart' })), await no(say(s, 'Bo', { thing: 'DishSoap', page: '', shop: 'Instacart' })), (await at(s, 'Ann'))[1][2]], [2, { AmazonCanada: 'B0ANN00001' }, 'refused', 'done', {}]);
    is(await Promise.all([say(s, 'Cy', { thing: 'DishSoap', page: 'https://www.amazon.ca/dp/B0CY000001' }), say(s, 'Bo', { thing: 'Dollars', page: 'https://www.amazon.ca/dp/B0CY000001' }), say(s, 'Bo', { thing: 'DishSoap', page: 'https://www.walmart.ca/dp/B0CY000001' }), say(s, 'Bo', { thing: 'DishSoap', page: 'https://www.amazon.com/dp/B0CY000001' }), say(s, 'Bo', { thing: 'DishSoap', page: 'https://www.amazon.ca/s?k=soap' }), say(s, 'Bo', { thing: 'DishSoap', page: 'soap' }), say(s, 'Di', { thing: 'DishSoap', page: 'https://www.amazon.ca/dp/B0CY000001' })].map(no)), ['not theirs', 'refused', 'refused', 'refused', 'refused', 'refused', 'refused']);
    is((await q('SELECT * FROM mench.compare()')).filter(r => N(r.held) !== N(r.same)), []);
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
