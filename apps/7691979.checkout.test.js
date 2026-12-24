// Checkout cleaning sync: which checkouts need a cleaning, and when it starts and is due (apps/7691979.checkout.js)
const assert = require('assert');
const { plan, times, clock, addDays, managersOf } = require('./7691979.checkout');
let passed = 0;
const t = (name, f) => { f(); passed++; console.log('ok - ' + name); };

const b = (id, o) => ({ id, listing: 1, guest: 10, in: '2026-12-10', out: '2026-12-15', taken: true, leaves: '', ...o });      // taken: its status holds its nights (bookings.js)

t('a confirmed checkout needs a cleaning from 11:00 to 16:00', () => {
  const [x] = plan([b(1)]);
  assert.strictEqual(x.need, true); assert.strictEqual(x.start, '2026-12-15 11:00'); assert.strictEqual(x.due, '2026-12-15 16:00'); assert.strictEqual(x.late, '');
});
t('a reservation whose status holds no nights needs none', () => {
  const [x] = plan([b(1, { taken: false })]); assert.strictEqual(x.need, false); assert.strictEqual(x.why, 'cancelled');
});
t('the same guest checking in again at the same listing that day is an extension', () => {
  const xs = plan([b(1), b(2, { in: '2026-12-15', out: '2026-12-20' })]);
  assert.strictEqual(xs[0].need, false); assert.strictEqual(xs[0].why, 'extended'); assert.strictEqual(xs[1].need, true);
});
t('another guest that day, another listing, or a cancelled next stay is no extension', () => {
  assert.strictEqual(plan([b(1), b(2, { guest: 11, in: '2026-12-15', out: '2026-12-20' })])[0].need, true);
  assert.strictEqual(plan([b(1), b(2, { listing: 2, in: '2026-12-15', out: '2026-12-20' })])[0].need, true);
  assert.strictEqual(plan([b(1), b(2, { in: '2026-12-15', out: '2026-12-20', taken: false })])[0].need, true);
});
t('a late checkout moves the start; the end stays at 16:00', () => {
  const x = times(b(1, { leaves: '1:30 pm' }));
  assert.strictEqual(x.start, '2026-12-15 13:30'); assert.strictEqual(x.due, '2026-12-15 16:00'); assert.strictEqual(x.late, '13:30');
});
t('an earlier leaving time keeps 11:00', () => { assert.strictEqual(times(b(1, { leaves: '09:00' })).start, '2026-12-15 11:00'); });
t('a start at or after 16:00 is due an hour later', () => {
  const x = times(b(1, { leaves: '17:00' })); assert.strictEqual(x.start, '2026-12-15 17:00'); assert.strictEqual(x.due, '2026-12-15 18:00');
});
t('times of day as a PMS writes them', () => {
  assert.strictEqual(clock('13:00'), '13:00'); assert.strictEqual(clock('1 PM'), '13:00'); assert.strictEqual(clock('12:15 a.m.'), '00:15');
  assert.strictEqual(clock('noon'), ''); assert.strictEqual(clock('25:00'), '');
});
t('days are added across a month', () => { assert.strictEqual(addDays('2026-12-25', 14), '2027-01-08'); });
t('managers: under every group of more than one person; a group of one does not count against them', () => {
  const g = (...ids) => ({ people: ids.map(id => ({ id })) });
  // Amir (1) and Jack (2) under every shared group, but not under Nadine's (9), which holds her alone
  assert.deepStrictEqual([...managersOf([g(1, 2, 3), g(1, 2, 4, 5), g(1, 2, 6), g(9)])].sort(), [1, 2]);
  // a cleaner under every shared group is one too: only someone under all of them
  assert.deepStrictEqual([...managersOf([g(1, 2, 3), g(1, 3)])].sort(), [1, 3]);
  // one shared group alone tells nobody apart
  assert.deepStrictEqual([...managersOf([g(1, 2, 3), g(9)])], []);
  assert.deepStrictEqual([...managersOf([])], []);
});

const { titleIn, fillTitle, standing } = require('./7691979.checkout');
t('a title as the loop says, filled in', () => {
  assert.strictEqual(titleIn('Keep them in step.\nTask title: "{guest_name} Checkout Clean {property_nickname}"\n@Loops 28 */6 * * *'), '{guest_name} Checkout Clean {property_nickname}');
  assert.strictEqual(titleIn('no line for it'), standing());
  assert.strictEqual(fillTitle(standing(), { guest: 'Ada Lovelace', nickname: 'VASUIT R201-5658ELZ' }), 'Ada Lovelace Checkout Clean VASUIT R201-5658ELZ');
  assert.strictEqual(fillTitle('{guest_first_name} · {checkout_date} · {nope}', { guest: 'Ada Lovelace', day: '2026-12-22' }), 'Ada · Tue, Dec 22 · {nope}');
});
const { fillNames } = require('./7691979.checkout');
t('the names a PMS leaves open in its instructions, filled in for this cleaning', () => {
  const x = { guest: 'Ada Lovelace', nickname: 'VASUIT R201-5658ELZ', title: 'A suite & more', day: '2026-12-22', code: 'HM123ABC' };
  assert.strictEqual(fillNames('Report: https://forms.example/a?i={confirmation_code}&p={listing_nickname}', x), 'Report: https://forms.example/a?i=HM123ABC&p=VASUIT%20R201-5658ELZ', 'as an address takes it');
  assert.strictEqual(fillNames('For {{ guest_first_name }}, at {listing_nickname}', x), 'For Ada, at VASUIT R201-5658ELZ', 'in words, and with two braces');
  assert.strictEqual(fillNames('Door {door_code}, {confirmation_code}', { ...x, code: '' }), 'Door {door_code}, {confirmation_code}', 'one it does not know, or has nothing for, stays as it was written');
  assert.strictEqual(fillNames(fillNames('p={listing_nickname}', x), x), 'p=VASUIT R201-5658ELZ', 'filled once: a second time changes nothing');
  assert.ok(!/@Ada/.test(fillNames('Hello {guest_name}', { ...x, guest: '@Ada' })), 'a name never becomes a reference');
});
console.log(passed + ' passed');
