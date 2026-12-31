// The invoice a walk comes to: which intents are on the member's way, when the part is complete, and what its lines are.
// Run: node apps/43758.test.js
'use strict';
const assert = require('assert'), { fits, writes } = require('../tools/standin');
const make = require('./43758'), kept = require('./43758.kept'), born = require('../born'), { INVOICED, LISTED_INTENT: LISTED } = require('../ids');
// the lists of what is known of an invoice
const FIELD = Object.fromEntries(Object.keys(kept.LISTS).map((k, i) => [k, 8000 + i])), idsOf = born.idsOf; born.idsOf = async (q, names) => (names.includes('InvoiceStands') ? Object.fromEntries(Object.entries(kept.LISTS).map(([k, h]) => [h.toLowerCase(), FIELD[k]])) : idsOf(q, names));
let passed = 0;
const waits = [];
const test = (name, fn) => { const bad = e => { console.error('FAILED: ' + name + '\n  ' + (e && e.message)); process.exitCode = 1; }; try { const r = fn(); if (r && r.then) waits.push(r.then(() => { passed++; }, bad)); else passed++; } catch (e) { bad(e); } };
const INV = make({ q: async () => [], pool: null });
const SINGLE = 6684, MULTI = 7231, NUMBER = 31794, PRICE = 26562, INVOICE = 43758, DUE = 44378, MIN = 44379, NO_REFUNDS = 30615;
const intent = (id, title, next = [], marks = {}, creator = 1, currency = '') => [String(id), { id: String(id), hashtag: 'P' + id, creator, title, next: next.map(String), marks: new Map(Object.entries(marks).map(([k, v]) => [Number(k), String(v)])), currency }];
// root 1 → intro 2, dues 3 (the invoice part), thanks 9.  dues 3 → which ticket 4 (single: donor 5, volunteer 6), upgrades 7 (a number), early bird 8
const tree = () => ({ root: '1', starts: ['3'], intents: new Map([
  intent(1, 'Join', [2, 3, 9]), intent(2, 'About'), intent(9, 'Thanks'),
  intent(3, 'Camp dues', [4, 7, 8], { [INVOICE]: '', [DUE]: '2027-01-15', [MIN]: '50', [NO_REFUNDS]: '' }, 1, 'CAD'),
  intent(4, 'Which ticket?', [5, 6], { [SINGLE]: '' }), intent(5, 'Donor ticket', [], { [PRICE]: '155' }), intent(6, 'Volunteer ticket', [], { [PRICE]: '35' }),
  intent(7, 'How many upgrades?', [], { [NUMBER]: '', [PRICE]: '45' }), intent(8, 'Early bird', [], { [PRICE]: '-20' })]) });
const walk = (went, picks = {}, skipped = []) => ({ started: true, went: new Map(Object.entries(went)), skipped: new Set(skipped.map(String)), picks: new Map(Object.entries(picks).map(([k, v]) => [k, v.map(String)])) });
const all = () => true;

test('the way follows what was picked: the answer not picked is not on it', () => {
  const { way } = INV.wayOf(tree(), walk({ 3: '', 4: '' }, { 4: [5] }), '3');
  assert.deepStrictEqual(way.map(w => w.intent.id), ['3', '4', '5', '7', '8']);
});
test('the part is not complete while an intent on the way is not gone through, or a question is not answered', () => {
  const t = tree();
  assert.strictEqual(INV.wayOf(t, walk({ 3: '' }), '3').complete, false, 'the question is not answered');
  assert.strictEqual(INV.wayOf(t, walk({ 3: '', 4: '', 7: '2' }, { 4: [5] }), '3').complete, false, 'the last intent is not gone through');
  assert.strictEqual(INV.wayOf(t, walk({ 4: '', 7: '2', 8: '' }, { 4: [5] }), '3').complete, false, 'the intent that starts the part is not gone through');
  assert.strictEqual(INV.wayOf(t, walk({ 3: '', 4: '', 7: '2', 8: '' }, { 4: [5] }), '3').complete, true);
  assert.strictEqual(INV.wayOf(t, walk({ 3: '', 4: '', 8: '' }, { 4: [6] }, [7]), '3').complete, true, 'a question passed is gone through');
});
test('a picked answer that asks nothing and leads nowhere is done by being picked; one that leads on is not', () => {
  const t = tree(); t.intents.get('5').next = ['10']; t.intents.set(...intent(10, 'Donor wall name', [], {}));
  assert.strictEqual(INV.wayOf(t, walk({ 3: '', 4: '', 7: '1', 8: '' }, { 4: [5] }), '3').complete, false, 'the donor ticket leads on, and was not gone through');
  assert.strictEqual(INV.wayOf(t, walk({ 3: '', 4: '', 5: '', 10: '', 7: '1', 8: '' }, { 4: [5] }), '3').complete, true);
});
test('the lines: a picked price once, a number times its price, a price below zero as a discount', () => {
  const t = tree(), { way } = INV.wayOf(t, walk({ 3: '', 4: '', 7: '2', 8: '' }, { 4: [5] }), '3'), inv = INV.invoiceOf(t, '3', way, all);
  assert.deepStrictEqual(inv.lines.map(l => [l.name, l.qty, l.unit, l.about]), [['Donor ticket', 1, 155, 'Which ticket?'], ['How many upgrades?', 2, 45, '']]);
  assert.strictEqual(inv.discount, 20); assert.strictEqual(inv.total, 225); assert.strictEqual(inv.currency, 'CAD');
  assert.strictEqual(inv.due, '2027-01-15'); assert.strictEqual(inv.min, 50); assert.strictEqual(inv.noRefunds, true);
});
test('a number left empty, passed, or not above zero adds no line; a count is whole', () => {
  const t = tree();
  for (const [v, skipped] of [['', false], ['0', false], ['-3', false], ['', true]]) {
    const { way } = INV.wayOf(t, walk(skipped ? { 3: '', 4: '', 8: '' } : { 3: '', 4: '', 7: v, 8: '' }, { 4: [6] }, skipped ? [7] : []), '3');
    assert.deepStrictEqual(INV.invoiceOf(t, '3', way, all).lines.map(l => l.name), ['Volunteer ticket'], JSON.stringify(v));
  }
  const { way } = INV.wayOf(t, walk({ 3: '', 4: '', 7: '2.9', 8: '' }, { 4: [6] }), '3');
  assert.strictEqual(INV.invoiceOf(t, '3', way, all).lines[1].qty, 2);
});
test('a price counts only on an intent written by someone who may bill for the account', () => {
  const t = tree(); t.intents.get('5').creator = 77;
  const { way } = INV.wayOf(t, walk({ 3: '', 4: '', 7: '1', 8: '' }, { 4: [5] }), '3'), inv = INV.invoiceOf(t, '3', way, c => c === 1);
  assert.deepStrictEqual(inv.lines.map(l => l.name), ['How many upgrades?']); assert.strictEqual(inv.left, 1);
});
test('a discount never takes the total below zero, and a minimum is kept only below the total', () => {
  const t = tree(); t.intents.get('8').marks.set(PRICE, '-500');
  const { way } = INV.wayOf(t, walk({ 3: '', 4: '', 8: '' }, { 4: [6] }, [7]), '3'), inv = INV.invoiceOf(t, '3', way, all);
  assert.strictEqual(inv.total, 0); assert.strictEqual(inv.discount, 35); assert.strictEqual(inv.min, null);
});
test('the same answers make the same print, and other answers another', () => {
  const t = tree(), of = (w) => INV.invoiceOf(t, '3', INV.wayOf(t, w, '3').way, all).print;
  assert.strictEqual(of(walk({ 3: '', 4: '', 7: '2', 8: '' }, { 4: [5] })), of(walk({ 3: '', 4: '', 7: '2', 8: '' }, { 4: [5] })));
  assert.notStrictEqual(of(walk({ 3: '', 4: '', 7: '2', 8: '' }, { 4: [5] })), of(walk({ 3: '', 4: '', 7: '3', 8: '' }, { 4: [5] })));
});
// the rules a note's price may say beside its amount: 900 nights, 901 people, 902 tax, 903 after the payment
const RULE = { tax: 902, after: 903, by: new Map([[900, 'Per Night'], [901, 'Per Person']]) }, DATE = 30350;
const ruled = (...intents) => ({ root: '1', starts: ['3'], rule: RULE, intents: new Map(intents) });
const bill = (t, w) => INV.invoiceOf(t, '3', INV.wayOf(t, w, '3').way, all, w.went, '2026-12-27');
test('a price for each night and each person is that many of it, asked anywhere in the tree', () => {
  const t = ruled(intent(1, 'Join', [10, 11, 12, 3]), intent(10, 'Nights?', [], { [NUMBER]: '', 900: '' }), intent(11, 'Adults?', [], { [NUMBER]: '', 901: '' }), intent(12, 'Children?', [], { [NUMBER]: '', 901: '' }),
    intent(3, 'Dues', [4], { [INVOICE]: '' }, 1, 'CAD'), intent(4, 'Dinner', [], { [PRICE]: '12', 900: '', 901: '' }));
  const inv = bill(t, walk({ 10: '4', 11: '2', 12: '1', 3: '', 4: '' }));
  assert.deepStrictEqual(inv.lines.map(l => [l.qty, l.unit, l.about]), [[12, 12, 'Per Night × 4 · Per Person × 3']]); assert.strictEqual(inv.total, 144);
  assert.strictEqual(bill(t, walk({ 3: '', 4: '' })).lines.length, 0, 'not answered: none of it');
});
test('nights are also the days between two dates, over a month and a change of the clock', () => {
  const t = ruled(intent(1, 'Book', [10, 11, 3]), intent(10, 'Arrive', [], { [DATE]: '', 900: '' }), intent(11, 'Leave', [], { [DATE]: '', 900: '' }), intent(3, 'A room', [], { [INVOICE]: '', [PRICE]: '90', 900: '' }, 1, 'CAD'));
  assert.strictEqual(bill(t, walk({ 10: '2027-02-26', 11: '2027-03-01', 3: '' })).lines[0].qty, 3); assert.strictEqual(bill(t, walk({ 10: '2027-03-13', 11: '2027-03-15', 3: '' })).lines[0].qty, 2);
  assert.strictEqual(bill(t, walk({ 10: '2027-02-26', 3: '' })).lines.length, 0, 'one date is no stay');
});
test('a discount in percent, then the tax on what is left, then a part due now in percent, and so many days to pay', () => {
  const t = ruled(intent(1, 'Join', [3]), intent(3, 'Dues', [4, 5, 6], { [INVOICE]: '', [MIN]: '25%', [DUE]: '14 days', 902: 'GST 5%' }, 1, 'CAD'), intent(4, 'Ticket', [], { [PRICE]: '155' }), intent(5, 'Dinners', [], { [PRICE]: '96' }), intent(6, 'Early bird', [], { [PRICE]: '-10%' }));
  const w = walk({ 3: '', 4: '', 5: '', 6: '' }), inv = bill(t, w);
  assert.strictEqual(inv.discount, 25.1); assert.deepStrictEqual(inv.tax, [{ name: 'GST', percent: 5, amount: 11.3 }]); assert.strictEqual(inv.total, 237.2); assert.strictEqual(inv.min, 59.3);
  assert.strictEqual(inv.due, '2027-01-10', 'fourteen days from the day it is made'); assert.strictEqual(INV.invoiceOf(t, '3', INV.wayOf(t, w, '3').way, all, w.went).due, '', 'no day is made up where none is told');
});
test('a line has its own tax where it says one: none, or two in one', () => {
  const t = ruled(intent(1, 'Join', [3]), intent(3, 'Dues', [4, 5, 6], { [INVOICE]: '', 902: 'GST 5%' }, 1, 'CAD'), intent(4, 'Ticket', [], { [PRICE]: '100' }), intent(5, 'Gift', [], { [PRICE]: '40', 902: '0%' }), intent(6, 'Room', [], { [PRICE]: '100', 902: 'GST 5% + PST 8%' }));
  const inv = bill(t, walk({ 3: '', 4: '', 5: '', 6: '' }));
  assert.deepStrictEqual(inv.tax, [{ name: 'GST', percent: 5, amount: 5 }, { name: 'GST 5% + PST 8%', percent: 13, amount: 13 }]); assert.strictEqual(inv.total, 258); assert.strictEqual(inv.lines[1].tax, null);
});
test('a price, a tax or a count nobody can work out is named, and nothing is added up without it', () => {
  const t = ruled(intent(1, 'Rent', [3]), intent(3, 'Rent', [4, 5, 6, 7], { [INVOICE]: '' }, 1, 'CAD'), intent(4, 'A bike', [], { [PRICE]: 'ten dollars' }), intent(5, 'A tent', [], { [PRICE]: '20', 900: '' }), intent(6, 'A map', [], { [PRICE]: '5', 902: 'some' }), intent(7, 'A fee', [], { [PRICE]: '10%' }));
  assert.deepStrictEqual(bill(t, walk({ 3: '', 4: '', 5: '', 6: '', 7: '' })).bad, ['A bike', 'A tent', 'A map', 'A fee']);
});
test('a price changed since leaves the invoice standing; other choices do not; other answers that come to the same lines do', () => {
  const same = INV.samePrint, t = tree(), w = walk({ 3: '', 4: '', 7: '2', 8: '' }, { 4: [5] }), before = bill(t, w).print; t.intents.get('5').marks.set(PRICE, '175');
  assert.ok(same(before, bill(t, w).print), 'the same choices at another price'); assert.ok(!same(before, bill(t, walk({ 3: '', 4: '', 7: '3', 8: '' }, { 4: [5] })).print)); assert.ok(!same('', '')); assert.ok(!same(before, bill(t, walk({ 3: '', 4: '', 7: '2', 8: '' }, { 4: [6] })).print));
  // an answer without a price of its own that leads to one: it is a choice all the same
  const f = () => ruled(intent(1, 'Go', [3]), intent(3, 'Which way?', [4, 5], { [INVOICE]: '', [SINGLE]: '' }, 1, 'CAD'), intent(4, 'By bus', [6]), intent(5, 'By boat', [7]), intent(6, 'The bus', [], { [PRICE]: '20' }), intent(7, 'The boat', [], { [PRICE]: '50' }));
  assert.ok(!same(bill(f(), walk({ 3: '', 4: '', 6: '' }, { 3: [4] })).print, bill(f(), walk({ 3: '', 5: '', 7: '' }, { 3: [5] })).print));
});
test('what waits for the payment is no part of the invoice, which is complete without it', () => {
  const t = ruled(intent(1, 'Join', [3]), intent(3, 'Dues', [4, 5], { [INVOICE]: '' }, 1, 'CAD'), intent(4, 'Ticket', [], { [PRICE]: '100' }), intent(5, 'You are in', [6], { 903: '' }), intent(6, 'A shirt', [], { [PRICE]: '30' }));
  const { way, complete } = INV.wayOf(t, walk({ 3: '', 4: '' }), '3'); assert.strictEqual(complete, true); assert.deepStrictEqual(way.map(w => w.intent.id), ['3', '4']);
});
test('PayPal is told in words alone: the emoji of a title stay behind, and one of nothing else goes by its hashtag', () => {
  for (const [said, told] of [['🎖️ I Lead', 'I Lead'], ['👨‍🍳 Kitchen', 'Kitchen'], ['⛺ Tent Power, 10 Amps', 'Tent Power, 10 Amps'], ['🇨🇦 Café, 50% off', 'Café, 50% off'], ['🔥', '#P5'], ['', '#P5']]) assert.strictEqual(INV.plain(said, '#P5'), told);
});
test('two presses in one moment are one after the other, and another member waits for neither', async () => {
  const did = [], slow = (name, ms) => async () => { did.push(name + ' begins'); await new Promise(r => setTimeout(r, ms)); did.push(name + ' ends'); return name; };
  const got = await Promise.all([INV.turn('invoice:1:3', slow('first', 60)), INV.turn('invoice:1:3', slow('second', 5)), INV.turn('invoice:2:3', slow('other', 5))]);
  assert.deepStrictEqual(got, ['first', 'second', 'other']);
  assert.ok(did.indexOf('first ends') < did.indexOf('second begins'), did.join(', ')); assert.ok(did.indexOf('other ends') < did.indexOf('first ends'), did.join(', '));
  await assert.rejects(INV.turn('invoice:1:3', async () => { throw new Error('PayPal said no'); }), /PayPal said no/);
  assert.strictEqual(await INV.turn('invoice:1:3', async () => 'again'), 'again', 'one that failed gives its turn back');
});
test('a ticket that says how many one member may take is that many of it, as the member answers', () => {
  const t = tree(), T = 26560, MAX = 29651; t.intents.get('7').marks = new Map([[T, ''], [MAX, '4'], [PRICE, '45']]);
  const w = v => INV.wayOf(t, walk({ 3: '', 4: '', 7: v, 8: '' }, { 4: [6] }), '3').way;
  assert.strictEqual(INV.invoiceOf(t, '3', w('3'), all).lines[1].qty, 3); assert.strictEqual(INV.invoiceOf(t, '3', w(''), all).lines.length, 1);
  t.intents.get('7').marks.set(MAX, '1'); assert.strictEqual(INV.invoiceOf(t, '3', w(''), all).lines[1].qty, 1, 'one each: nothing is asked');
  t.intents.get('7').marks = new Map([[MAX, '4'], [PRICE, '45']]); assert.strictEqual(INV.invoiceOf(t, '3', w(''), all).lines[1].qty, 1, 'the word stands alone on an intent that is no ticket');
});

// How invoices stand: a small Mench of invoices and of what is known of them, and a PayPal that says how each stands
const STATE = { SENT: 'sent', PARTIALLY_PAID: 'partly', PAID: 'paid', REFUNDED: 'refunded', PARTIALLY_REFUNDED: 'partback', CANCELLED: 'cancelled', DRAFT: 'sent' };
function stand(says, invoices) {
  const asked = [], day = '2026-12-22', links = invoices.flat(); let next = 1000;
  const taken = c => { if (c.replaces) links.splice(links.findIndex(r => r.id === Number(c.replaces)), 1); if (c.type === 44395) return 0; links.push({ ...c, id: next, creator: c.by, time: day }); return next++; };
  const q = async (sql, args = []) => { const made = writes(sql, args, taken); if (made) return made; if (/^(BEGIN|COMMIT|ROLLBACK|SELECT pg_advisory)/.test(sql)) return [];
    if (/FROM mench\.interactions c JOIN mench\.active_links l/.test(sql)) return links.filter(l => l.type === INVOICED && fits(sql, args, 'l')(l)).sort((a, b) => b.id - a.id); if (/FROM mench\.active_links l/.test(sql) && !/m\.intent_in/.test(sql)) return links.filter(fits(sql, args)).sort((a, b) => a.id - b.id);
    return /FROM mench\.active_intents p WHERE p\.id = ANY/.test(sql) ? [{ id: 3, hashtag: 'Dues', creator: 5, body: 'Camp dues' }] : /SELECT id FROM mench\.active_entities u WHERE u\.id = ANY/.test(sql) ? (args[1] === 6 ? [{ id: 900 }] : [])
      : /handle, name, cover/.test(sql) ? args[0].map(id => ({ id, handle: 'm' + id, name: 'Member ' + id, cover: '' })) : /count\(\*\)/.test(sql) ? [{ n: 0 }] : []; };
  const inv = make({ q, pool: { connect: async () => ({ query: async (sql, args) => ({ rows: await q(sql, args) }), release() {} }) }, bills: async () => [1], today: () => day, log: () => {}, clientFor: async id => { asked.push(id); if (id === 666) throw new Error('gone'); return { invoices: { get: async x => says[x] || null } }; } });
  // what is known of one, and the payments
  const of = id => Object.fromEntries(Object.entries(FIELD).map(([k, f]) => [k, links.filter(l => l.type === LISTED && l.entity_out === f && l.num === id).map(l => (k === 'stands' ? kept.STATES.of(l.value) + ' ' + kept.STATES.rest(l.value) : k === 'holds' ? l.intent_out + 'x' + l.value : l.value)).join(' ')])), paid = () => links.filter(l => l.type === 26595).map(l => l.value.split('\n').slice(0, 2).join(' '));
  return { inv, asked, links, of, paid };
}
// one invoice as Mench holds it: its link, and one for each thing known of it
const link = (id, inv, status, more = {}) => { const at = { site: 4, by: 900, who: 7, start: 3, root: 1, ...more.at }, own = { id, type: INVOICED, creator: at.by, entity_in: at.who, intent_in: at.start, intent_out: at.root, site: at.site, time: '2026-12-01T00:00:00Z', value: inv || null }; if (!inv) return [own];
  return [own, ...kept.factsOf(FIELD, at, id, { number: '1001', status, total: '240.00', currency: 'CAD', print: 'print', url: 'https://www.paypal.com/x', left: more.left || '240.00', due: more.due || '', holds: [['3', 2]] }, w => STATE[w]).filter(f => !f.off).map((f, i) => ({ ...f, id: id * 100 + i, creator: at.by, time: own.time }))]; };
test('PayPal says one is paid: it is kept, with one payment, however often it is told', async () => {
  const s = stand({ 'INV2-A': { status: 'PAID', due: '0.00' } }, [link(10, 'INV2-A', 'SENT'), link(11, 'INV2-B', 'SENT')]);
  const was = s.of(10); assert.deepStrictEqual(was, { number: '1001', stands: 'sent SENT', total: 'CAD 240.00', left: 'CAD 240.00', due: '', url: 'https://www.paypal.com/x', print: 'print', holds: '3x2' });
  assert.strictEqual(await s.inv.changed({ id: 900 }, 'INV2-A'), 1); const n = s.links.length; await s.inv.changed({ id: 900 }, 'INV2-A'); assert.strictEqual(s.links.length, n);
  assert.deepStrictEqual(s.of(10), { ...was, stands: 'paid PAID', left: 'CAD 0.00' }, 'what changed is written, and nothing else'); assert.deepStrictEqual(s.paid(), ['CAD 240.00 INV2-A']); assert.ok(s.links.some(l => l.id === 10), 'the invoice itself is written once');
  assert.strictEqual(await s.inv.changed({ id: 901 }, 'INV2-B'), 0, 'told by another account: not its invoice');
});
test('the look asks about the ones still open, each through the account it went out from, and one that cannot be asked stops nothing', async () => {
  const s = stand({ 'INV2-A': { status: 'PARTIALLY_PAID', due: '100.00' }, 'INV2-C': { status: 'CANCELLED' } }, [link(10, 'INV2-A', 'SENT'), link(11, 'INV2-B', 'SENT', { at: { by: 666 } }), link(12, 'INV2-C', 'SENT', { at: { by: 901 } }), link(13, 'INV2-D', 'PAID'), link(14, 'INV2-E', 'REFUNDED')]);
  assert.strictEqual(await s.inv.look(Date.parse('2026-12-22')), '2 invoices stood otherwise than PayPal had told'); assert.deepStrictEqual([...s.asked].sort(), [666, 900, 901]);
  assert.deepStrictEqual(s.paid(), [], 'nothing paid in full'); assert.deepStrictEqual([s.of(10).stands, s.of(10).left, s.of(12).stands], ['partly PARTIALLY_PAID', 'CAD 100.00', 'cancelled CANCELLED']); assert.strictEqual(await s.inv.look(Date.parse('2026-12-22')), '');
});
test('who sees an invoice: who owes it, who wrote its part, who made the connection, whoever may manage the billing; and nobody else', async () => {
  const rows = () => [link(10, 'INV2-A', 'SENT', { due: '2026-12-20' }), link(11, 'INV2-B', 'PARTIALLY_PAID', { left: '100.00', due: '2026-12-22' }), link(12, 'INV2-C', 'PARTIALLY_REFUNDED'), link(13, '', '')];
  const s = stand({}, rows()), of = async (id, tab) => { const r = await s.inv.list({ id, admin: id === 1 }, { tab }); return [r.tabs.map(t => t.n).join(), r.tab, r.older, r.rows.map(x => x.state + (x.url ? ' pay' : '') + (x.paypal ? ' paypal' : ''))]; };
  assert.deepStrictEqual(await of(7), ['1,1,1,0', 'late', 0, ['sent pay']], 'late once its day has passed where the site is, not on the day itself, and that is what opens');
  assert.deepStrictEqual(await of(5, 'owed'), ['1,1,1,0', 'owed', 0, ['partly paypal']]); assert.deepStrictEqual(await of(6, 'paid'), ['1,1,1,0', 'paid', 0, ['partback paypal']]);
  assert.deepStrictEqual(await of(1, 'owed'), ['1,1,1,0', 'owed', 1, ['partly paypal']], 'and how many the earlier platform kept without a number'); assert.strictEqual((await s.inv.list({ id: 9, powers: ['maymanagebilling'] }, { tab: 'owed' })).older, 1, 'given that alone'); assert.deepStrictEqual(await of(8), ['0,0,0,0', 'owed', 0, []]);
  assert.deepStrictEqual((await s.inv.list({ id: 7 }, { tab: 'owed' })).tabs[0].sum, { CAD: 100 }, 'what is still owed'); assert.strictEqual(await s.inv.unpaid({ id: 7 }), 2);
  assert.deepStrictEqual([...(await s.inv.takenOf())], [['3', 6]], 'two each on the three that stand');
});
Promise.all(waits).then(() => console.log(process.exitCode ? 'invoices: some tests failed' : 'invoices: ' + passed + ' tests passed'));
