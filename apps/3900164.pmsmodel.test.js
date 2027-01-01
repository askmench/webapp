// Which kinds of record are intents, as Mench says, and how such a record is written (apps/3900164.pmsmodel.js, apps/3900164.pmsimport.js). Run: node apps/3900164.pmsmodel.test.js   What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('assert'), fs = require('fs'), path = require('path');
const M = require('./3900164.pmsmodel'), ID = require('../ids'), mench = require('../interactions'), born = require('../born'), json = require('./3900164.pmsmodel.test.json'), N = Number;
const EITHER = Object.keys(M.KINDS).filter(k => M.KINDS[k].either), means = () => Object.keys(M.KINDS).filter(k => M.KINDS[k].as === 'intent').sort();

test('a kind this code has no ways of its own for is an intent where Mench lists it, and an entity where it does not; no other kind is moved by that list', () => {
  const own = ['Conversations', 'GuestReviews', 'PMSEmails', 'PMSEvents', 'PMSTasks', 'PMSTexts', 'PMSWhatsApp', 'SavedReplies'];
  try {
    M.take({ ...json, intents: [] }); assert.deepStrictEqual(means(), own); M.take({ ...json, intents: ['apporders', 'Listings', 'PMSTools'] }); assert.deepStrictEqual(means(), ['AppOrders', ...own, 'PMSTools'].sort()); assert.strictEqual(M.KINDS.Listings.as, 'object');
  } finally { M.take(json); }
  assert.deepStrictEqual(means(), [...own, ...json.intents].sort()); assert.deepStrictEqual(EITHER.filter(k => M.KINDS[k].as === 'object'), ['AppCompanies', 'AppBoards', 'AppProducts', 'AppDevices', 'AppPayments', 'AppPages', 'AppThings'].sort((a, b) => EITHER.indexOf(a) - EITHER.indexOf(b)));
});

test('a preview counts such a record as it will be written, whichever of the two it is', () => {
  const { weigh } = require('./3900164.pmsimport'), rec = { id: 'o1', fields: { Title: 'Ten towels', AppThingStatus: 'Open', About: 'To the back door.' }, options: {}, links: { AppDeals: ['d1'], AppCompanies: ['c1'] } };
  assert.deepStrictEqual(weigh('AppOrders', rec), { entities: 0, intents: 1, links: 6, held: 0 }, 'its connection, its kind and its print, its status, and the two it belongs to: what it is called and what it says are its words');
  assert.deepStrictEqual(weigh('AppPayments', rec), { entities: 1, links: 6, held: 1 });
});
if (process.env.MENCH_TEST_PG) test('on a Mench: an order is an intent that answers its deal and names its company, a payment an entity the order stands on the list of payments for, and a tool is known by what its intent says', async () => {
  const { Pool } = require('pg'), sitekey = require('../sitekey'), pub = require('../publish'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); await q(`SELECT setval('mench.interactions_id_seq', (SELECT max(id) FROM mench.interactions))`);
    const site = ID.ENTITY, at = {}, has = async id => (await mench.entities(q, { id }, 'id')).length > 0, make = async list => { const ids = await mench.writeAll(q, site, site, list.map(handle => ({ type: ID.ENTITY, value: mench.entityOf({ handle, name: handle }) }))); list.forEach((h, i) => { at[h] = N(ids[i]); }); }, put = rows => mench.writeAll(q, site, site, rows.map(([up, down, value, type = ID.INCLUDE]) => ({ type, entity_in: up, entity_out: down, value })));
    for (const [id, handle, mark] of [...Object.entries(M.TYPE).map(([k, id]) => [id, 'Data' + k]), [ID.LOCATE_ENTITY, 'LocateEntity'], [ID.FORM_SETTINGS, 'FormSettings'], [ID.MENTION, 'Mention', '@'], [ID.INCLUDES_ANY, 'IncludesAny', ';@'], [ID.REPLY, 'Reply', '+#'], [ID.LISTED_INTENT, 'ListIntent']]) if (!(await has(id))) await q('SELECT mench.append(12274, 12274, 12274, p_id => $1, p_value => $2)', [id, '@' + handle + '\n' + (mark || '') + '\n' + handle]);
    await put([[ID.MENTIONS, ID.MENTION], [ID.MENTIONS, ID.INCLUDES_ANY], [ID.IDEAS, ID.REPLY]].filter(x => x[0])); pub.limitWith({ limits: [ID.INCLUDES_ANY] });
    await make([...new Set([...M.PROFILES, ...Object.keys(json.types), ...Object.keys(M.KINDS), ...M.OWN, ...M.TIES, 'PMSConnections', ...Object.values(M.TASK).flat(), ...Object.values(M.KINDS).flatMap(k => k.names || []), 'Loops', 'Countries', 'ISOCode', 'KeptAsIntents', 'Shop', 'Ann', 'Conn'])]);
    await put(Object.entries(json.profiles).flatMap(([p, all]) => all.map(f => [at[p], at[f]]))); await put(Object.entries(json.types).map(([f, t]) => [M.TYPE[json.lists[f] ? 'text' : t], at[f]]));
    M.take(await M.ask(q)); assert.strictEqual(M.KINDS.AppOrders.as, 'object', 'until Mench lists it'); await put(['AppDeals', 'AppOrders', 'PMSTools'].map(k => [at.KeptAsIntents, at[k]])); assert.deepStrictEqual((await M.ask(q)).intents.sort(), ['AppDeals', 'AppOrders', 'PMSTools']);
    const engine = require('./3900164.pmsimport')({ pool, q, sitekey, pub, keys: async () => ({ index: 'a test' }), freeHandle: async (run, h) => h, rest: 0 }), row = () => ({ read: 0, made: 0, matched: 0, changed: 0, same: 0, failed: 0, gone: 0 });
    const run = async (kinds, few = false) => { const c = await engine.open({ site: { id: site }, me: { id: at.Ann }, conn: { id: at.Conn, handle: 'Conn' }, pmsId: at.Shop, account: 'acct', few }), out = {}; for (const [k, recs] of Object.entries(kinds)) { out[k] = row(); await engine.kind(c, k, out[k], (async function* () { yield recs; })()); } return out; };
    const firm = { id: 'c1', fields: { Title: 'Linen Ltd' } }, deal = (id, name) => ({ id, name, fields: { Title: name, AppThingAmount: 50 }, links: { AppCompanies: ['c1'] } }), order = (stands, of = 'd1') => ({ id: 'o1', fields: { AppThingNumber: '1001', AppThingStatus: stands, About: 'Two boxes.\nTo the back door.' }, links: { AppDeals: [of], AppCompanies: ['c1'] } }), paid = of => ({ id: 'p1', fields: { Title: 'By card', AppThingAmount: 20 }, links: { AppOrders: [of] } });
    const all = { AppCompanies: [firm], AppDeals: [deal('d1', 'Ten towels'), deal('d2', 'Sheets')], AppOrders: [order('Open'), { ...order('Open'), id: 'o2', fields: { AppThingNumber: '1002' } }], AppPayments: [paid('o1')], PMSTools: [{ id: 'execute_sql', fields: { Title: 'Ask the database', ToolName: 'execute_sql', ToolDoes: 'Reads', About: 'One question.' }, options: {}, links: {} }] };
    const one = await run(all); assert.deepStrictEqual(Object.entries(one).map(([k, r]) => [k, r.made, r.failed]), [['AppCompanies', 1, 0], ['AppDeals', 2, 0], ['AppOrders', 2, 0], ['AppPayments', 1, 0], ['PMSTools', 1, 0]]);
    const intent = async title => (await mench.intents(q, { body: { like: title + '\n%' } }, 'id, body, entity_creator AS creator'))[0], called = async title => N((await intent(title)).id), company = await engine.objOf(at.Conn, 'AppCompanies', 'c1'), o1 = await intent('1001'), d1 = await called('Ten towels'), d2 = await called('Sheets');
    assert.ok(o1.body.startsWith('1001\n;@' + at.Conn + '\n@' + at.AppOrders + ' ') && o1.body.includes('\n+#' + d1 + '\n') && o1.body.includes('\n@' + company) && o1.body.includes('\n@' + at.AppThingStatus + ' Open') && o1.body.endsWith('Two boxes.\nTo the back door.'), o1.body); assert.strictEqual(N(o1.creator), at.Conn);
    const ties = async (id, type) => (await mench.links(q, { intent_in: id, entity_type: type }, 'entity_in, entity_out, intent_out')).map(l => [l.entity_in, l.entity_out, l.intent_out].map(x => (x === null ? 0 : N(x)))), card = await engine.objOf(at.Conn, 'AppPayments', 'p1');
    assert.deepStrictEqual([await ties(o1.id, ID.REPLY), await ties(o1.id, ID.LISTED_INTENT), await ties(o1.id, ID.INCLUDES_ANY)], [[[0, 0, d1]], [[card, at.AppPayments, 0]], [[at.Conn, 0, 0]]]); assert.deepStrictEqual(await engine.totals(at.Conn).then(t => [t.kinds.AppOrders, t.kinds.AppDeals, t.kinds.AppPayments, t.intents]), [2, 2, 1, 5]);
    const [w] = (await engine.browse(at.Conn, [at.Conn], 'AppOrders')).rows.filter(r => r.title === '1001'); assert.ok(w.values.some(v => v.value === 'Open') && w.text.startsWith('Two boxes.'), 'looked through like anything a connection brought in');
    // read again it is the same; what changed is changed where it stands, and what it belongs to now stands in the place of what it did
    const again = await run(all); assert.deepStrictEqual(Object.values(again).map(r => [r.same, r.made + r.changed]), [[1, 0], [2, 0], [2, 0], [1, 0], [1, 0]]);
    const two = await run({ AppOrders: [order('Sent', 'd2')], AppPayments: [paid('o2')] }, true); assert.deepStrictEqual([two.AppOrders.changed, two.AppPayments.changed], [1, 1]); const now = await intent('1001'); assert.strictEqual(now.id, o1.id); assert.ok(now.body.includes('\n@' + at.AppThingStatus + ' Sent'));
    assert.deepStrictEqual([await ties(o1.id, ID.REPLY), await ties(o1.id, ID.LISTED_INTENT), await ties(await called('1002'), ID.LISTED_INTENT)], [[[0, 0, d2]], [], [[card, at.AppPayments, 0]]]);
    // what an app knows it by, and that a connection holds it
    assert.deepStrictEqual([await engine.pmsIdOf(at.Conn, 'PMSTools', await called('Ask the database')), await engine.pmsIdOf(at.Conn, 'PMSTools', o1.id), await engine.pmsIdOf(at.Conn, 'AppCompanies', company)], ['execute_sql', '', 'c1']);
    assert.deepStrictEqual((await q('SELECT * FROM mench.compare()')).filter(r => N(r.held) !== N(r.same)), []);
  } finally { M.take(json); born.forget(); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
});
