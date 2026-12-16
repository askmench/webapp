// Supply Orders (apps/7703601.js; Shervin, 16 December 2026, 12:56 am): "a new @SupplyOrders app where it also maps to a post
// tree for Supply Orders that starts off by collecting the property from the list of Genie active properties. Then it gives
// two options for the order delivery: either today or upon the next checkout."
const assert = require('assert');
const make = require('./7703601');
const { STEPS, ITEMS, ROOT, posts, shapeOf, inert } = make;
let passed = 0; const waiting = [];
const t = (name, fn) => waiting.push(Promise.resolve().then(fn).then(() => passed++, e => { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; }));

// the tree as the ledger would hold it once written: ids by hashtag, what each leads to, asks and references
const ID = new Map(STEPS.map((s, i) => [s[0], String(1000 + i)]));
function ledgerOf() {
  const kids = new Map(), cards = new Map(), asks = new Map(), refs = new Map(), KIND = { single: 'single', number: 'number', text: 'text' };
  for (const [tag, title, words, marks, next] of STEPS) {
    const id = ID.get(tag);
    cards.set(id, { hashtag: tag, title, text: words });
    kids.set(id, next.map(n => ID.get(n)));
    asks.set(id, marks.map(m => KIND[m]).filter(Boolean));
    refs.set(id, new Set(marks.includes('GenieActivated') ? [7] : marks.includes('PMSCheckOutDate') ? [8] : []));
  }
  return { kids, cards, asks, refs };
}
const shaped = () => { const l = ledgerOf(); return shapeOf(ID.get(ROOT), l.kids, l.cards, l.asks, l.refs, { genie: 7, checkout: 8 }); };

t('the tree is written each post after what it leads to, the form\'s first post last, in his words', () => {
  const all = posts();
  assert.strictEqual(all.length, STEPS.length);
  assert.strictEqual(all[all.length - 1].hashtag, ROOT);
  assert.strictEqual(new Set(all.map(p => p.hashtag.toLowerCase())).size, all.length, 'every hashtag once');
  const at = new Map(all.map((p, i) => [p.hashtag, i]));
  for (const [tag, , , , next] of STEPS) for (const n of next) assert.ok(at.get(n) < at.get(tag), '#' + n + ' before #' + tag);
  assert.match(all.find(p => p.hashtag === ROOT).text, /^Supply Orders\nImportant Notes:/);
  assert.match(all.find(p => p.hashtag === 'SupplyOrderProperty').text, /\n@GenieActivated\n#SupplyOrderDelivery$/);
  assert.match(all.find(p => p.hashtag === 'SupplyOrderNextCheckout').text, /\n@PMSCheckOutDate\n#SupplyOrderItems$/);
  assert.strictEqual(ITEMS.length, 34);
});
t('read back, the tree is the form: notes, the property, two deliveries, a number for each item, then the custom order', () => {
  const steps = shaped(), kinds = steps.map(s => s.kind);
  assert.deepStrictEqual(kinds.slice(0, 4), ['intro', 'property', 'choice', 'note']);
  assert.deepStrictEqual(steps[2].options.map(o => [o.title, o.checkout]), [['Today', false], ['Upon the next checkout', true]]);
  assert.strictEqual(kinds.filter(k => k === 'number').length, 34);
  assert.strictEqual(steps[4].title, 'Paper Towels 12-Pack');
  assert.strictEqual(steps[steps.length - 1].kind, 'text');
  assert.strictEqual(steps[steps.length - 1].title, 'Custom Order');
  assert.ok(!kinds.includes('option'), 'the answers are drawn with their question, not as steps');
});
t('an item taken off the tree is no longer asked, and one added is', () => {
  const l = ledgerOf(), items = ID.get('SupplyOrderItems');
  l.kids.set(items, l.kids.get(items).filter(id => id !== ID.get('SupplyPillows')).concat(['9999']));
  l.cards.set('9999', { hashtag: 'SupplyBleach', title: 'Bleach', text: '' }); l.asks.set('9999', ['number']);
  const names = shapeOf(ID.get(ROOT), l.kids, l.cards, l.asks, l.refs, { genie: 7, checkout: 8 }).filter(s => s.kind === 'number').map(s => s.title);
  assert.ok(!names.includes('Pillows') && names.includes('Bleach'));
});

t('a step\'s words are shown without the lines that only reference', () => {
  const { wordsOf } = make;
  assert.strictEqual(wordsOf({ text: 'When would you like it?\n\n@SingleChoice\n@Required\n#SupplyOrderToday\n#SupplyOrderNextCheckout', known: ['@SingleChoice', '@Required', '#SupplyOrderToday', '#SupplyOrderNextCheckout'] }), 'When would you like it?');
  assert.strictEqual(wordsOf({ text: '@PMSCheckOutDate\n#SupplyOrderItems', known: ['@PMSCheckOutDate', '#SupplyOrderItems'] }), '');
  assert.strictEqual(wordsOf({ text: 'Ask @Nadine first\n@Required', known: ['@Nadine', '@Required'] }), 'Ask @Nadine first', 'a reference inside a sentence stays');
});

class Say extends Error {}
const ME = { id: 77 };
const LIST = [{ h: 'Room201', t: 'VASUIT R201-5658ELZ', address: '5658 Elizabeth Street', next: '2026-12-18' }, { h: 'Studio', t: 'Cambie #3 Studio', address: '4100 Cambie St', next: '' }];
function app({ list = { rows: LIST, checkouts: true }, steps = shaped() } = {}) {
  const wrote = [];
  const pub = { Say, POST: 12273, publish: async (pool, q, o) => { wrote.push(o); return { hashtag: 'Order1' }; } };
  const pms = { workspaces: async () => ({ list: [{ handle: 'Me', personal: true }, { handle: 'MENCH' }, { handle: 'SuperhostManagement' }, { handle: 'Empty' }] }),
    project: async (me, h) => h === 'SuperhostManagement' ? { ok: true, project: { id: 500, handle: h, name: 'Superhost Management' }, runs: true, connections: [{ id: 10, kin: [11] }] }
      : h === 'MENCH' ? { ok: true, project: { id: 502, handle: h, name: h }, connections: [{ id: 20 }] } : { ok: true, project: { id: 501, handle: h, name: h }, connections: [] } };
  const a = make({ q: async () => [], pool: {}, pub, pms, portfolio: { genieChoices: async (me, conns) => conns.includes(10) ? list : { rows: [] } }, born: {}, present: async r => r, marksOf: async () => new Map(), CARD: '', readForm: async () => ({ steps }) });
  return { a, wrote };
}
const good = { project: 'SuperhostManagement', listing: 'Room201', delivery: 'SupplyOrderToday', items: { SupplyPaperTowels: 2, SupplyPillows: '1', SupplyShampoo: 0 }, custom: '' };
const refused = async (p, re) => { try { await p; } catch (e) { assert.ok(e instanceof Say, 'a Say, not ' + e.message); assert.match(e.message, re); return; } assert.fail('it went through'); };
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Vancouver' }).format(new Date());

t('an order is one post, as the member: the property, the delivery with its day, each item with how many, limited to the project', async () => {
  const { a, wrote } = app(), r = await a.add('site', ME, good);
  assert.deepStrictEqual(r, { ok: true, hashtag: 'Order1', day: today, checkout: false, items: 2, custom: false });
  assert.strictEqual(wrote[0].me.id, 77);
  assert.strictEqual(wrote[0].text, 'Supply order for VASUIT R201-5658ELZ\n\n@Room201\n#SupplyOrderToday ' + today + '\n#SupplyPaperTowels 2\n#SupplyPillows 1\n;@SuperhostManagement');
});
t('upon the next checkout: the day its next guest checks out', async () => {
  const { a, wrote } = app(), r = await a.add('site', ME, { ...good, delivery: 'supplyordernextcheckout' });
  assert.strictEqual(r.day, '2026-12-18'); assert.strictEqual(r.checkout, true);
  assert.match(wrote[0].text, /\n#SupplyOrderNextCheckout 2026-12-18\n/);
  await refused(app().a.add('site', ME, { ...good, listing: 'Studio', delivery: 'SupplyOrderNextCheckout' }), /No upcoming checkout/);
  await refused(app({ list: { rows: LIST, checkouts: false } }).a.add('site', ME, { ...good, delivery: 'SupplyOrderNextCheckout' }), /still being read/);
});
t('the custom order, written in, names nobody and leads to its step', async () => {
  const { a, wrote } = app();
  await a.add('site', ME, { ...good, items: {}, custom: '2 x bleach\n\n1 mop for @Nadine #now', listing: 'Studio' });
  assert.strictEqual(wrote[0].text, 'Supply order for Cambie #​3 Studio\n2 x bleach\n1 mop for @​Nadine #​now\n\n@Studio\n#SupplyOrderToday ' + today + '\n#SupplyOrderCustom\n;@SuperhostManagement');
  assert.strictEqual(inert('#3'), '#​3');
});
t('what is needed: a project of theirs, a Genie property, a delivery the form offers, and something to order', async () => {
  await refused(app().a.add('site', ME, { ...good, project: 'Empty' }), /project/);
  await refused(app().a.add('site', ME, { ...good, project: 'MENCH' }), /project/);
  assert.deepStrictEqual((await app().a.projectsOf(ME)).map(p => p.handle), ['SuperhostManagement'], 'a project with no Genie property is not offered');
  await refused(app().a.add('site', ME, { ...good, listing: 'NotGenie' }), /property/);
  await refused(app().a.add('site', ME, { ...good, delivery: 'SupplyPillows' }), /delivered/);
  await refused(app().a.add('site', ME, { ...good, items: {} }), /at least one item/);
  await refused(app().a.add('site', ME, { ...good, items: { SupplyPillows: 1.5 } }), /whole number/);
  await refused(app().a.add('site', ME, { ...good, items: { SupplyPillows: 1000 } }), /whole number/);
  await refused(app({ list: null }).a.add('site', ME, good), /being read/);
  await refused(app().a.add('site', null, good), /Sign in/);
});
t('a number for a post that is no item of the form is not ordered', async () => {
  const { a, wrote } = app();
  await a.add('site', ME, { ...good, items: { SupplyPaperTowels: 1, SupplyOrderForm: 5, Elsewhere: 3 } });
  assert.ok(!/SupplyOrderForm 5|Elsewhere/.test(wrote[0].text));
});

Promise.all(waiting).then(() => console.log('supply orders: ' + passed + ' passed'));
