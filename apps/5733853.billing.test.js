// node apps/5733853.billing.test.js: the arithmetic of Genie Billing
'use strict';
const assert = require('assert'), test = require('node:test');
const B = require('./5733853.billing'), zones = require('../zones'), zone = 'America/Vancouver';
const at = s => Date.parse(s); require('../skills').stub();

test('months: begin at midnight where the company works, and are named and counted', () => {
  // whatever the offset Vancouver keeps that day: a month begins at its own first instant there, and the instant before is the month before
  for (const ym of ['2026-01', '2026-03', '2026-07', '2026-11', '2026-12']) for (const z of [zone, 'America/Los_Angeles', 'America/Cancun']) { const [a, b] = B.bounds(ym, z); assert.deepStrictEqual([a, a - 1000, b - 1000, b].map(t => zones.monthIn(z, t)), [ym, B.addMonth(ym, -1), ym, B.addMonth(ym, 1)], ym + ' ' + z); }
  assert.deepStrictEqual([B.addMonth('2026-12', 1), B.addMonth('2026-01', -1), B.addMonth('2026-11', -11)], ['2027-01', '2025-12', '2025-12']);
  assert.deepStrictEqual([B.daysIn('2026-02'), B.daysIn('2028-02'), B.daysIn('2026-11')], [28, 29, 30]);
  const [a, b] = B.bounds('2026-11', zone), off = new Date(a).getUTCHours();
  assert.ok(off >= 7 && off <= 8 && new Date(a).toISOString().startsWith('2026-11-01T0'), new Date(a).toISOString());
  assert.ok((b - a) / 3600000 >= 719 && (b - a) / 3600000 <= 721, 'thirty days, give or take the hour a clock change moves');
  assert.strictEqual(B.nameOf('2026-11'), 'November 2026');
});

test("Genie's share of a month: the part of it Genie was on", () => {
  const [a, b] = B.bounds('2026-11', zone), whole = b - a;
  assert.strictEqual(B.share([[a - 1e9, null]], '2026-11', { zone }), 1);
  assert.strictEqual(B.share([], '2026-11', { zone }), 0);
  const tenth = a + whole / 10 * 9;
  assert.ok(Math.abs(B.share([[tenth, null]], '2026-11', { zone }) - 0.1) < 1e-9, 'on for the last tenth');
  assert.ok(Math.abs(B.share([[a, a + whole / 4], [a + whole / 2, a + whole * 3 / 4]], '2026-11', { zone }) - 0.5) < 1e-9, 'on, off, on and off again');
  const mid = a + whole / 2;
  assert.ok(Math.abs(B.share([[a, null]], '2026-11', { now: mid, open: false, zone }) - 0.5) < 1e-9, 'counted up to now when not taken to stay on');
  assert.strictEqual(B.share([[b + 1, null]], '2026-11', { zone }), 0, 'turned on after the month');
});

test("a stay's income: before taxes, spread over its nights, each in its month", () => {
  assert.strictEqual(B.grossOf({ Subtotal: '$1,000.50', TotalTaxes: 120 }), 1000.5);
  assert.strictEqual(B.grossOf({ AccommodationFare: 800, CleaningFare: 100, TotalTaxes: 90 }), 900);
  assert.strictEqual(B.grossOf({ TotalPaid: 990, TotalTaxes: 90 }), 900);
  assert.strictEqual(B.grossOf({}), 0);
  assert.deepStrictEqual(B.nights('2026-11-28', '2026-12-03', '2026-11'), { inMonth: 3, all: 5 });
  assert.deepStrictEqual(B.nights('2026-11-28', '2026-12-03', '2026-12'), { inMonth: 2, all: 5 });
  assert.deepStrictEqual(B.nights('2026-11-28', '2026-11-28', '2026-11'), { inMonth: 0, all: 0 });
  assert.strictEqual(B.incomeIn({ in: '2026-11-28', out: '2026-12-03', gross: 500 }, '2026-11'), 300);
});

const PACKS = { packages: [{ h: 'Small', name: 'Small Operators', rate: 5, from: 0, pms: false }, { h: 'Large', name: 'Large Operators', rate: 2, from: 20, pms: true }] };
test('the package of a company: the one that begins at the most listings of those it reaches, for a PMS of its own only where it has one, counted as the month ends', () => {
  const [a, b] = B.bounds('2026-11', zone), home = (id, kind = 'pms', intervals = [[a - 1, null]]) => ({ id, title: 'Home ' + id, kind, intervals }), many = (n, kind) => Array.from({ length: n }, (_, i) => home(i + 1, kind));
  const of = (props, more = {}) => { const k = B.packageOf(props, '2026-11', { rates: PACKS, zone, ...more }); return [k.h, k.rate, k.listings, k.pms]; };
  assert.deepStrictEqual([of(many(20)), of(many(19)), of(many(25, 'direct')), of([...many(19), home(99, 'direct')]), of([])], [['Large', 2, 20, true], ['Small', 5, 19, true], ['Small', 5, 25, false], ['Large', 2, 20, true], ['Small', 5, 0, false]], 'twenty with a PMS of its own, and nothing less');
  const late = [...many(19), home(20, 'pms', [[b - 1000, null]]), home(21, 'pms', [[a, a + 1000]])];
  assert.deepStrictEqual([of(late), of(late, { now: b - 5000 }), of(late, { now: b + 1e9 })], [['Large', 2, 20, true], ['Small', 5, 19, true], ['Large', 2, 20, true]], 'counted as the month ends, or as it stands now while it is not over: one that was switched off again counts no more');
  assert.deepStrictEqual([B.packageOf(many(3), '2026-11', { rates: { one: 2.5 }, zone }).rate, B.packageOf(many(3), '2026-11', { rates: { packages: [], one: null }, zone }).rate, B.packageOf(many(3), '2026-11', { zone }).rate], [2.5, 0, 0], 'before there were packages one rate held for everybody, and where Mench says none nothing is charged');
  const three = { packages: [{ h: 'A', name: 'A', rate: 5, from: 0 }, { h: 'B', name: 'B', rate: 3, from: 10 }, { h: 'C', name: 'C', rate: 2, from: 10, pms: true }, { h: 'D', name: 'D', rate: 1, from: 50, pms: true }] }, at = (n, kind) => B.packageOf(many(n, kind), '2026-11', { rates: three, zone }).h;
  assert.deepStrictEqual([at(12), at(9), at(60), at(60, 'direct')], ['B', 'A', 'D', 'B'], 'of two that begin at the same the first, however many Mench lists');
  assert.deepStrictEqual(['2.5%', '2.5 %', '2,5%', ' 3 ', 'none', '', null, '150%'].map(B.percentOf), [2.5, 2.5, 2.5, 3, null, null, null, null]);
});

test('a month added up: each property, each currency, its share and its rate', () => {
  const [a, b] = B.bounds('2026-11', zone), half = a + (b - a) / 2;
  const props = [{ id: 1, title: 'Loft', kind: 'pms', intervals: [[a - 1, null]] }, { id: 2, title: 'Studio', kind: 'direct', intervals: [[half, null]] }, { id: 3, title: 'Never on', kind: 'pms', intervals: [] }];
  const stays = [{ prop: 1, in: '2026-11-01', out: '2026-11-11', gross: 1000, currency: 'cad' }, { prop: 1, in: '2026-11-28', out: '2026-12-03', gross: 500, currency: 'CAD' },
    { prop: 2, in: '2026-11-20', out: '2026-11-25', gross: 400, currency: 'USD' }, { prop: 3, in: '2026-11-05', out: '2026-11-08', gross: 300, currency: 'CAD' }, { prop: 9, in: '2026-11-05', out: '2026-11-08', gross: 300, currency: 'CAD' }];
  const rates = { one: 2.5 }, m = B.month(props, stays, '2026-11', { rates, zone });
  assert.deepStrictEqual(m.props.map(p => [p.id, p.rate, Math.round(p.share * 100) / 100, p.income, p.fee]), [[1, 2.5, 1, { CAD: 1300 }, { CAD: 32.5 }], [2, 2.5, 0.5, { USD: 400 }, { USD: 5 }]]);
  assert.deepStrictEqual(m.totals, { CAD: { income: 1300, fee: 32.5, props: 1 }, USD: { income: 400, fee: 5, props: 1 } });
  assert.deepStrictEqual(B.month(props, stays, '2026-11', { zone }).totals.CAD, { income: 1300, fee: 0, props: 1 }, 'with no rate on Mench the income is known, and nothing is owed');
  const packed = B.month(props, stays, '2026-11', { rates: PACKS, zone });
  assert.deepStrictEqual([packed.package, packed.props.map(p => [p.rate, p.fee])], [{ h: 'Small', name: 'Small Operators', rate: 5, from: 0, needs: false, listings: 2, pms: true }, [[5, { CAD: 65 }], [5, { USD: 10 }]]], 'every listing of a company at the rate of its package that month');
  const dec = B.month(props, stays, '2026-12', { rates, zone });
  assert.deepStrictEqual(dec.totals, { CAD: { income: 200, fee: 5, props: 1 } }, 'the two December nights of the stay over the month end');
});

test('money: cents, the least charged, and an invoice in words', () => {
  assert.deepStrictEqual([B.cents(19.5, 'CAD'), B.cents(19.505, 'usd'), B.cents(1200, 'JPY')], [1950, 1951, 1200]);
  assert.strictEqual(B.money(1234.5, 'CAD'), 'CA$1,234.50');
  const text = B.invoiceText({ company: 'Superhost Management', ym: '2026-11', currency: 'CAD', total: { income: 1300, fee: 19.5, props: 1 } }, [{ title: 'Loft @1 #2', rate: 1.5, share: 1, income: { CAD: 1300 }, fee: { CAD: 19.5 } }, { title: 'Studio', rate: 4.5, share: 0.5, income: { USD: 400 }, fee: { USD: 9 } }]);
  assert.strictEqual(text, 'Genie invoice for November 2026, CAD\nFor Superhost Management: CA$19.50, on CA$1,300.00 earned by 1 Genie listing.\n\nFor each listing: IncomeOfAMonth × PartOfTheMonthWithGenie × GenieCommissionRate.\n- Loft @ 1 # 2: CA$1,300.00 × 1.5% = CA$19.50');
  const said = pack => B.invoiceText({ company: 'Homes', ym: '2026-11', currency: 'CAD', total: { income: 1300, fee: 26, props: 1 }, pack }, [{ title: 'Loft', rate: 2, share: 1, income: { CAD: 1300 }, fee: { CAD: 26 } }]).split('\n');
  assert.deepStrictEqual([said({ name: 'Large @Operators', rate: 2, listings: 42, needs: true })[2], said({ name: 'Small Operators', rate: 5, listings: 3, needs: false })[2], said({ name: '', rate: 2.5, listings: 3 })[2]],
    ['Its package is Large @ Operators, at 2%: it connected a PMS of its own, and Genie was on for 42 of its listings as the month ended.', 'Its package is Small Operators, at 5%: Genie was on for 3 of its listings as the month ended.', ''], 'an invoice says the package its month was billed by, and none for a month before there were packages');
  assert.deepStrictEqual(B.linesOf(said({ name: 'Large Operators', rate: 2, listings: 42, needs: true }).join('\n')), [{ name: 'Loft', income: 'CA$1,300.00', share: '100%', rate: '2%', fee: 'CA$26.00' }], 'and its lines are read back as before');
});

test('the lines of an invoice: by name, read back as they were written, and the smallest in one where they are too many', () => {
  const row = (title, income, share, fee) => ({ title, rate: 2.5, share, income: { CAD: income }, fee: { CAD: fee } }), say = rows => B.invoiceText({ company: 'Homes @Sea', ym: '2026-12', currency: 'CAD', total: { income: 1, fee: rows.reduce((s, r) => s + r.fee.CAD, 0), props: rows.length } }, rows);
  const text = say([row('Unit 10', 1000, 0.714, 17.85), row('Unit 2: sea = view', 10688.09, 1, 267.2), row('Nothing booked', 0, 1, 0)]);
  assert.match(text, /For Homes @ Sea: CA\$285\.05/, 'a name in it is words, and no reference');
  assert.deepStrictEqual(B.linesOf(text), [{ name: 'Unit 2: sea = view', income: 'CA$10,688.09', share: '100%', rate: '2.5%', fee: 'CA$267.20' }, { name: 'Unit 10', income: 'CA$1,000.00', share: '71.4%', rate: '2.5%', fee: 'CA$17.85' }]);
  const many = Array.from({ length: 600 }, (_, i) => row('A listing with a rather long name, number ' + i, 1000 + i, 1, Math.round((1000 + i) * 2.5) / 100)), long = say(many), lines = B.linesOf(long), rest = lines[lines.length - 1];
  assert.ok(long.length < 20000 && lines.length > 100); assert.match(rest.name, /^\d+ more listings$/); assert.strictEqual(Number(rest.name.split(' ')[0]) + lines.length - 1, 600); assert.ok(!lines.some(l => l.name.endsWith(' number 0')), 'the smallest');
  const cents = t => Math.round(Number(t.replace(/[^\d.]/g, '')) * 100); assert.strictEqual(lines.reduce((s, l) => s + cents(l.fee), 0), many.reduce((s, r) => s + Math.round(r.fee.CAD * 100), 0), 'and nothing is lost');
  assert.deepStrictEqual(B.linesOf('Some words\n- one = two × three\n-nothing'), [], 'what is no line of an invoice is passed over');
});

test('whoever changes the line that says how a fee is worked out changes the fee, its invoice and its PDF, and a month that was over by then stays as it was', () => {
  const S = require('../skills'), was = require('../sums.test.json')[B.HOW], now = was.replace('@GenieFeeOfAMonth = @IncomeOfAMonth × @PartOfTheMonthWithGenie × @GenieCommissionRate', '@GenieFeeOfAMonth = (@IncomeOfAMonth − 200) × @GenieCommissionRate + 5').replace('@PMSSubtotal, or ', ''), zone = 'UTC', changed = Date.parse('2026-12-10T00:00:00Z');
  try {
    S.put(B.HOW, now); S.say.held(B.HOW).were = [{ at: changed, words: now }, { at: 0, words: was }]; const props = [{ id: 1, title: 'Loft', kind: 'pms', intervals: [[0, null]] }], stays = [{ prop: 1, in: '2026-11-01', out: '2026-11-11', gross: 1000, currency: 'CAD' }, { prop: 1, in: '2026-12-01', out: '2026-12-11', gross: 1000, currency: 'CAD' }], of = (ym, at) => B.month(props, stays, ym, { rates: { one: 2.5 }, zone, now: Date.parse(at) });
    assert.strictEqual(B.grossOf({ Subtotal: 1000, AccommodationFare: 800, CleaningFare: 100 }), 900); assert.deepStrictEqual([of('2026-11', '2026-12-20').totals.CAD.fee, of('2026-12', '2026-12-20').totals.CAD.fee, of('2026-12', '2027-01-20').totals.CAD.fee], [25, 25, 25]);
    const m = B.month(props, [{ ...stays[1], gross: 5000 }], '2026-12', { rates: { one: 2.5 }, zone, now: Date.parse('2027-01-02') }), text = B.invoiceText({ company: 'X', ym: '2026-12', currency: 'CAD', total: m.totals.CAD, zone }, m.props); assert.strictEqual(m.totals.CAD.fee, 125); assert.match(text, /For each listing: \(IncomeOfAMonth − 200\) × GenieCommissionRate \+ 5\.\n- Loft: \(CA\$5,000\.00 − 200\) × 2\.5% \+ 5 = CA\$125\.00$/);
    assert.deepStrictEqual(B.linesOf(text), [{ name: 'Loft', income: '(CA$5,000.00 − 200) × 2.5% + 5', share: '', rate: '', fee: 'CA$125.00' }]);
  } finally { S.put(B.HOW, was); }
});
