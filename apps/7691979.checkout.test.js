// Checkout cleaning sync: which checkouts need a cleaning, and when it starts and is due (apps/7691979.checkout.js)
const assert = require('assert');
const checkout = require('./7691979.checkout'), { goesOn, times, clock, addDays, namesIn, regiven, givenIn } = checkout;
const SAYS = { if: [{ key: 'goeson', op: '=', n: 0 }], by: {}, odd: [] }, plan = (bookings, home, says = SAYS) => checkout.plan(bookings, home, says);      // what every loop goes by that says nothing else: none where the same guest goes on
let passed = 0;
const t = (name, f) => { f(); passed++; console.log('ok - ' + name); };

const b = (id, o) => ({ id, listing: 1, guest: 10, in: '2026-12-10', out: '2026-12-15', taken: true, leaves: '', ...o });      // taken: its status holds its nights (apps/3900264.bookings.js)

t('the nights of one stay in two reservations are counted from where its guest first came, as long as the loop takes them for one', () => {
  const two = [b(1, { in: '2026-12-10', out: '2026-12-11' }), b(2, { in: '2026-12-11', out: '2026-12-12' })], goes = { key: 'goeson', op: '=', n: 0 }, nights = { key: 'nights', op: '>=', n: 2 }, says = (...list) => plan(two, undefined, { if: list }).map(x => [x.need, x.why, x.next ? x.next.id : 0]);
  assert.deepStrictEqual(says(goes, nights), [[false, 'extended', 2], [true, '', 0]]); assert.deepStrictEqual(says(nights), [[false, 'leftout', 0], [false, 'leftout', 0]], 'and each by itself where it wants a cleaning between them'); assert.deepStrictEqual(says(), [[true, '', 0], [true, '', 0]]);
});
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
t('the same guest under another number at the PMS is known by the first and last name', () => {
  const two = (a, c) => plan([b(1, { guestName: a }), b(2, { guest: 77, guestName: c, in: '2026-12-15', out: '2026-12-20' })])[0].why;
  assert.deepStrictEqual([two('Ada Lovelace', 'ADA  LOVELACE'), two('José Núñez-Ruiz', 'jose nunez ruiz'), two('Ada Lovelace', 'Ada Byron'), two('Ada', 'Ada'), two('', '')], ['extended', 'extended', '', '', ''], 'one name alone, or none, says nothing');
});
t('where a guest goes on whose stay was cancelled: in what they booked in its place, the nearest by its last day', () => {
  const on = (...l) => [...goesOn(l)].map(([id, x]) => [id, x.id]), off = b(1, { taken: false });
  assert.deepStrictEqual(on(off, b(2, { out: '2026-12-20' })), [[1, 2]], 'the same days, and longer'); assert.deepStrictEqual(on(off, b(2, { in: '2026-12-08', out: '2026-12-10' })), [[1, 2]], 'the stay it was to follow');
  assert.deepStrictEqual(on(off, b(2, { out: '2026-12-12' }), b(3, { in: '2026-12-14', out: '2026-12-16' })), [[1, 3]]); assert.deepStrictEqual(on(off, b(2, { in: '2026-12-16', out: '2026-12-20' })), [], 'a later stay of theirs is another one');
  assert.deepStrictEqual(on(off, b(2, { guest: 11 })), []); assert.deepStrictEqual(on(b(1), b(2, { out: '2026-12-20' })), [], 'two that are booked side by side are two');
});
t('another guest that day, another listing, or a cancelled next stay is no extension', () => {
  assert.strictEqual(plan([b(1), b(2, { guest: 11, in: '2026-12-15', out: '2026-12-20' })])[0].need, true);
  assert.strictEqual(plan([b(1), b(2, { listing: 2, in: '2026-12-15', out: '2026-12-20' })])[0].need, true);
  assert.strictEqual(plan([b(1), b(2, { in: '2026-12-15', out: '2026-12-20', taken: false })])[0].need, true);
});
t('what its loop asks of a stay decides, and no rule of the code', () => {
  const back = [b(1), b(2, { in: '2026-12-15', out: '2026-12-20' })], why = (bookings, says) => plan(bookings, undefined, says).map(x => [x.need, x.why]);
  assert.deepStrictEqual(why(back, { if: [] }), [[true, ''], [true, '']], 'a loop that does not ask cleans between two stays of one guest');
  assert.deepStrictEqual(why([b(1), b(3, { listing: 3, in: '2026-12-14' })], { if: [{ key: 'nights', op: '>=', n: 2 }] }), [[true, ''], [false, 'leftout']], 'none after a single night');
  assert.deepStrictEqual(why([b(1, { in: '' })], { if: [{ key: 'nights', op: '>=', n: 2 }] }), [[false, 'leftout']], 'what nobody knows fits no condition');
  assert.deepStrictEqual(why([b(1, { taken: false })], { if: [] }), [[false, 'cancelled']], 'a stay nobody comes to is no stay, whatever a loop says');
  const [x] = plan([b(1)], undefined, { by: { starts: 10, due: 15.5 } }); assert.deepStrictEqual([x.start, x.due], ['2026-12-15 10:00', '2026-12-15 15:30'], 'its own hours');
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

const { match, begun } = checkout;
t('which task is the cleaning of which stay, and which is the cleaning of nobody any more', () => {
  const T = (id, bookings, o = {}) => ({ id, hashtag: 't' + id, bookings, listing: 1, day: '2026-12-15', open: true, ...o }), who = (bookings, tasks, home) => { const xs = plan(bookings, home), { of, over } = match(xs, tasks, home); return [xs.map(x => x.task ? x.task.id : 0), over.map(t => t.id), [...of.values()].map(l => l.length)]; };
  assert.deepStrictEqual(who([b(1)], [T(5, [1])]), [[5], [], [1]]);
  assert.deepStrictEqual(who([b(1, { taken: false })], [T(5, [1])]), [[0], [5], []], 'cancelled');
  assert.deepStrictEqual(who([b(1, { gone: true, out: '', listing: 0 })], [T(5, [1])]), [[0], [5], []], 'deleted by its PMS');
  assert.deepStrictEqual(who([b(1, { listing: 2 })], [T(5, [1])]), [[0], [5], []], 'at another listing: a task of its own there, and the old one is over');
  assert.deepStrictEqual(who([b(1, { listing: 2 })], [T(6, [1], { listing: 2 }), T(5, [1])]), [[6], [5], [1]], 'and it is over still once the new one is made');
  const home = id => (id === 2 ? 1 : id); assert.deepStrictEqual(who([b(1, { listing: 2 })], [T(5, [1])], home), [[5], [], [1]], 'two listings of one home are one room to clean');
  assert.deepStrictEqual(plan([b(1), b(2, { listing: 2, in: '2026-12-15', out: '2026-12-20' })], home).map(x => x.why), ['extended', ''], 'and a guest who goes on through the other one stays on');
  assert.deepStrictEqual(who([b(1, { listing: 0 })], [T(5, [1])], home), [[0], [5], []], 'at no listing with a template');
  assert.deepStrictEqual(who([b(1), b(2, { guest: 11 })], [T(5, [1, 2])]), [[5, 5], [], [2]], 'one cleaning for two reservations of a room that day');
  assert.deepStrictEqual(who([b(1, { taken: false }), b(2, { guest: 11 })], [T(5, [1, 2])]), [[0, 5], [], [1]], 'and it stands while one of them needs it');
  assert.deepStrictEqual(who([b(1, { out: '2026-12-14' }), b(2, { guest: 11 })], [T(5, [1, 2])]), [[0, 5], [], [1]], 'one that moved to another day needs a task of its own: the other keeps this one');
  assert.deepStrictEqual(who([b(1)], [T(6, [1]), T(5, [1])]), [[6], [], [1]], 'a second task somebody made for the same stay stays as it is');
  assert.deepStrictEqual(who([b(1, { taken: false })], [T(5, [1, 99])]), [[0], [], []], 'nor is one ended that names a reservation nothing is known of');
  assert.deepStrictEqual(who([b(1, { taken: false })], [T(5, [1], { open: false })]), [[0], [], []]);
  // a guest who stays longer keeps the cleaning they had
  const next = o => b(2, { in: '2026-12-15', out: '2026-12-20', ...o }); assert.deepStrictEqual(who([b(1), next()], [T(5, [1])]), [[0, 5], [], [1]], 'by another reservation: the same task goes on to the day they leave');
  assert.deepStrictEqual(who([b(1), next(), b(3, { in: '2026-12-20', out: '2026-12-22' })], [T(5, [1])]), [[0, 0, 5], [], [1]], 'and by one more'); assert.deepStrictEqual(who([b(1), next()], [T(6, [2], { day: '2026-12-20' }), T(5, [1])]), [[0, 6], [5], [1]], 'one that has its own already: the first is one too many');
  assert.deepStrictEqual(who([b(1, { taken: false }), next({ in: '2026-12-10' })], [T(5, [1])]), [[0, 5], [], [1]], 'cancelled, and booked anew'); assert.deepStrictEqual(who([b(1), next({ taken: false })], [T(5, [2], { day: '2026-12-20' })]), [[5, 0], [], [1]], 'the longer stay is off: back to the day they leave');
  const off = { open: false, state: 'Cancelled' }; assert.deepStrictEqual([who([b(1, { taken: false }), next({ in: '2026-12-10' })], [T(5, [1], { ...off, ours: true })])[0], who([b(1, { taken: false }), next({ in: '2026-12-10' })], [T(5, [1], off)])[0]], [[0, 5], [0, 0]], 'one this sync cancelled meanwhile is taken up again, one a person cancelled is not');
  assert.deepStrictEqual(who([b(1, { taken: false }), b(2, { guest: 11 }), next({ id: 3, in: '2026-12-10' })], [T(5, [1])]), [[0, 0, 5], [], [1]], 'the guest it was for comes before another one who leaves that day');
});
t('a stay has begun once its guest could check in', () => {
  assert.strictEqual(begun(b(1), '2026-12-10 15:59'), false); assert.strictEqual(begun(b(1), '2026-12-10 16:00'), true); assert.strictEqual(begun(b(1, { in: '' }), '2026-12-10 16:00'), false);
});

t('the names of a Cleaning Task Group: the space, then whoever of it cleans', () => {
  assert.deepStrictEqual(['@CleanAtousa @AtousaShojaei', 'CleanAtousa', ' @a, @b.c ;@D_1 ', '', 'not a name!'].map(namesIn), [['CleanAtousa', 'AtousaShojaei'], ['CleanAtousa'], ['a', 'D_1'], [], ['not', 'a']]);
});
t('a task says whose it is: its space, and whom it is given to', () => {
  const had = 'Clean it\n\n@EstimatedMinutes 105\n;@CleanEast\n_@Ann\n_@Cora\n@Loft1';
  assert.strictEqual(regiven(had, 'CleanEast', ['CleanEast', 'CleanWest'], ['Cora', 'Ann']), had, 'said already, in whatever order');
  assert.strictEqual(regiven(had, 'CleanEast', ['CleanEast'], []), 'Clean it\n\n@EstimatedMinutes 105\n;@CleanEast\n@Loft1', 'with nobody named it is the space\'s alone');
  assert.strictEqual(regiven('Clean it\n;@CleanEast', 'CleanEast', ['CleanEast'], []), 'Clean it\n;@CleanEast', 'and stays so');
  assert.strictEqual(regiven(had, 'CleanEast', ['CleanEast'], ['Dina']), 'Clean it\n\n@EstimatedMinutes 105\n;@CleanEast\n+@Dina\n@Loft1');
  assert.strictEqual(regiven(had, 'CleanWest', ['CleanEast', 'CleanWest'], ['Dina']), 'Clean it\n\n@EstimatedMinutes 105\n;@CleanWest\n+@Dina\n@Loft1', 'another space takes the place of the one it was in');
  assert.strictEqual(regiven('Clean it\n+@Ann\n@CleanEast', 'CleanEast', ['CleanEast'], ['Dina']), 'Clean it\n+@Dina\n@CleanEast');
  assert.strictEqual(regiven('Clean it\n@Loft1', 'CleanEast', ['CleanEast'], ['Dina']), 'Clean it\n@Loft1\n;@CleanEast\n+@Dina');
  assert.deepStrictEqual([givenIn(had), givenIn('#T\nx\n_@12\n+@7\n;@3\n@4')], ['ann cora', '12 7']); assert.strictEqual(givenIn('#T\nx\n_@12\n+@7', false), '7', 'since a task names administrators, _@ gives it to nobody');
  const led = 'Clean it\n;@CleanEast\n_@Payman\n+@Ann'; assert.strictEqual(regiven(led, 'CleanEast', ['CleanEast'], ['Ann'], new Set(['payman'])), led, 'its administrator does not have it'); assert.strictEqual(regiven(led, 'CleanEast', ['CleanEast'], [], new Set(['payman'])), 'Clean it\n;@CleanEast\n_@Payman', 'and stays when who has it changes');
});

const { fillTitle, standing, hoursOf, without } = require('./7691979.checkout');
t('a title as the loop says, filled in: the hours it should take, the listing and the guest', () => {
  const x = { guest: 'Ada Lovelace', nickname: 'VASUIT R201-5658ELZ' }; assert.strictEqual(fillTitle(standing(), { ...x, hours: hoursOf(105) }), '1.75h CLEAN VASUIT R201-5658ELZ Ada Lovelace');
  assert.deepStrictEqual([45, 60, 150, 100, 0, undefined].map(hoursOf), ['0.75h', '1h', '2.5h', '1.67h', '', '']); assert.strictEqual(fillTitle(standing(), { ...x, hours: '' }), 'CLEAN VASUIT R201-5658ELZ Ada Lovelace', 'one that says no minutes begins with what is to be done');
  assert.strictEqual(fillTitle('{guest_first_name} · {checkout_date} · {nope}', { guest: 'Ada Lovelace', day: '2026-12-22' }), 'Ada · Tue, Dec 22 · {nope}');
});
t('a line that leads to a site the loop leaves out is left out, with the heading that has nothing under it any more', () => {
  const heads = ['Check-in instructions:', 'Cleaner instructions:'], old = 'Review: https://forms.example/a?i=1\nSupplies: https://FORMS.example/b', of = (text, sites = ['forms.example']) => without(text, sites, heads);
  assert.strictEqual(of('2h CLEAN Loft\n\nCheck-in instructions:\nThe key is in the box.\n\nCleaner instructions:\n' + old + '\n\n#Kitchen\n@todo'), '2h CLEAN Loft\n\nCheck-in instructions:\nThe key is in the box.\n\n#Kitchen\n@todo');
  assert.strictEqual(of('Cleaner instructions:\nMind the cat.\n' + old), 'Cleaner instructions:\nMind the cat.', 'what else it says stays'); assert.strictEqual(of(old), '');
  const kept = 'Guide: https://notforms.example/a, https://example.com/?to=forms.example\n\n\n\nMail forms.example'; assert.strictEqual(of(kept), kept, 'another site, or no link at all, and nothing about the text is changed'); assert.strictEqual(of('At https://www.forms.example/a'), ''); assert.strictEqual(of(old, []), old, 'with none named nothing is left out');
});
const { fillNames, plain } = require('./7691979.checkout');
t('the names a PMS leaves open in its instructions, filled in for this cleaning', () => {
  const x = { guest: 'Ada Lovelace', nickname: 'VASUIT R201-5658ELZ', title: 'A suite & more', day: '2026-12-22', code: 'HM123ABC' };
  assert.strictEqual(fillNames('Report: https://forms.example/a?i={confirmation_code}&p={listing_nickname}', x), 'Report: https://forms.example/a?i=HM123ABC&p=VASUIT%20R201-5658ELZ', 'as an address takes it');
  assert.strictEqual(fillNames('For {{ guest_first_name }}, at {listing_nickname}', x), 'For Ada, at VASUIT R201-5658ELZ', 'in words, and with two braces');
  assert.strictEqual(fillNames('Door {door_code}, {confirmation_code}', { ...x, code: '' }), 'Door {door_code}, {confirmation_code}', 'one it does not know, or has nothing for, stays as it was written');
  assert.strictEqual(fillNames(fillNames('p={listing_nickname}', x), x), 'p=VASUIT R201-5658ELZ', 'filled once: a second time changes nothing');
  assert.ok(!/@Ada/.test(fillNames('Hello {guest_name}', { ...x, guest: '@Ada' })), 'a name never becomes a reference');
  const link = fillNames('Broken? https://our.example/slide/ReportAnIssue/@Home5/@{reservation}#now, or ask @Ann', { ...x, stay: 'Stay7' }); assert.strictEqual(plain(link), 'Broken? https://our.example/slide/ReportAnIssue/@Home5/@Stay7#now, or ask @\u200bAnn', 'the link of a form names the stay, and a web address stays whole');
});
// The sync itself, only looking: which checkouts it would make a task for, at homes that stand in three time zones
const zones = require('../zones');
async function clocks() {
  zones.stub({ site: 'America/Vancouver' });
  const homes = [['Cancun', 'America/Cancun'], ['Vancouver', ''], ['LA', 'America/Los_Angeles']].map(([title, zone], i) => ({ id: 1 + i, handle: title, title, nickname: '', template: '#Clean', group: '', checkin: '', cleaner: '', zone }));
  const days = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'], bookings = homes.flatMap((h, i) => days.map((out, j) => b(10 * (i + 1) + j, { listing: h.id, guest: 100 + 10 * i + j, in: '2026-12-10', out })));
  const far = { ...homes[1], id: 9, title: 'Far' };      // (each home has a task for a stay that moved to another one: ended while its guest cannot be in yet, left for a look once they could)
  const held = homes.map((h, i) => ({ id: 50 + i, hashtag: 'T' + h.title, bookings: [90 + i], listing: h.id, day: '2026-12-20', state: 0, app: 0 })), off = homes.map((h, i) => b(90 + i, { listing: far.id, guest: 200 + i, in: '2026-12-15', out: '2026-12-20' }));
  const look = async at => { let asked = null; const at$ = id => homes.find(h => h.id === id) || {};
    const { sync } = checkout({ says: async () => SAYS, q: async sql => (/^WITH t AS/.test(sql) ? held : []), pub: { Say: Error }, idsOf: async (q, hs) => Object.fromEntries(hs.map((h, i) => [h.toLowerCase(), 900 + i])), tasks: { one: async (site, me, tag) => ({ hashtag: tag }) }, now: () => Date.parse(at),
      portfolio: { checkouts: async (me, a) => { asked = a; return { listings: [...homes, far], bookings: [...bookings, ...off], home: id => id, title: id => at$(id).title, zone: id => at$(id).zone }; } } });
    const r = await sync({ id: 1 }, { id: 2 }, { days: 2, dry: true });
    return { asked: asked.from + ' ' + asked.to, said: r.from + ' ' + r.to, n: r.checkouts, past: r.past, days: homes.map(h => r.skipped.filter(x => x.listing === h.title).map(x => x.day.slice(8)).join(' ')), left: r.left.map(x => x.listing).join(' '), cancelled: r.cancelled.map(x => x.listing).join(' ') }; };
  // (none of these templates can be read here, so each task it would make is named among the ones it leaves out)
  const all = { asked: '2026-12-14 2026-12-18', said: '2026-12-15 2026-12-17', n: 9 };
  assert.deepStrictEqual(await look('2026-12-15T21:05:00Z'), { ...all, past: 1, days: ['16 17', '15 16 17', '15 16 17'], left: 'Cancun', cancelled: 'Vancouver LA' }, 'five past four in Cancun: the cleaning of today is over there, its guest of today could be in, and nowhere else');
  assert.deepStrictEqual(await look('2026-12-16T06:30:00Z'), { ...all, past: 2, days: ['16 17 18', '16 17', '16 17'], left: 'Cancun Vancouver LA', cancelled: '' }, 'the 16th has begun in Cancun, and the two days after it are the 17th and the 18th');
  passed++; console.log('ok - today, and whether a cleaning is over, by the clock where each home stands');
}
clocks().then(() => process.env.MENCH_TEST_PG ? whole(process.env.MENCH_TEST_PG) : 0).then(() => console.log(passed + ' passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database, which is emptied, to follow changed reservations on a Mench)')), e => { console.error('FAILED: on a real database\n', e); process.exitCode = 1; });

// Every kind of change to a reservation, one after the other, on a real database: what became of the cleanings, and what their people were told.
// The reservations and Tasks are stood in for; what each task references, its day and its state are read from Mench
async function whole(url) {
  let memberList = [];      // (the list of members: nobody is one until the end of this test, which puts some on it)
  let away = null; const { onDuty } = require('./11662710');      // (who is off, and who could be there in their place: { day, who, beside })
  const { Pool } = require('pg'), fs = require('fs'), path = require('path'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, U = {}, born = require('../born'), engine = require('../skills'); engine.stub();
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['db/schema.sql', 'db/first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')); born.forget();
    let app = 0; const interaction = async (type, c = {}) => N((await q(`SELECT ${app ? 'mench.append_via(' + app + ', ' : 'mench.append('}1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_value => $7, p_replaces => $8, p_id => $9, p_time => $10) AS id`, [U.Ann || 12274, type, c.ui ?? null, c.uo ?? null, c.pi ?? null, c.po ?? null, c.v ?? null, c.replaces ?? null, c.id ?? null, c.at ?? null]))[0].id);
    const entity = async (h, under, id) => { U[h] = await interaction(12274, { v: '@' + h + '\n\n' + h, id }); if (under) await interaction(4230, { ui: U[under], uo: U[h] }); return U[h]; };
    await entity('Mention', '', 31835); await interaction(4230, { ui: 13550, uo: 31835 }); for (const h of ['Pending', 'Working', 'Finished', 'Cancelled']) await entity(h);
    for (const h of ['Ann', 'Cora', 'todo', 'DueDate', 'StartAfter', 'Loops', 'tasks', 'Listings', 'Reservations', 'CleanEast', 'EstimatedMinutes', 'CheckoutTaskTitle', 'CheckoutTaskLeavesOut']) await entity(h);
    for (const h of ['Loft1', 'Loft2', 'Loft3', 'Bare']) await entity(h, 'Listings'); for (const h of ['ra', 'rb', 'rc', 'rd', 're', 'rf', 'rg', 'rh', 'ri', 'rj', 'rk', 'rl', 'rm']) await entity(h, 'Reservations'); await entity('PMSReservationStatus'); for (const h of ['PMSReservationCanceled', 'PMSReservationCheckedIn']) await entity(h, 'PMSReservationStatus');
    const B = {}, stay = (h, listing, o) => { B[h] = { id: U[h], handle: h, listing: U[listing] || 0, guest: 5, guestName: h, in: '2026-12-28', out: '2026-12-30', taken: true, code: h, leaves: '', ...o }; }, L = [['Loft1'], ['Loft2'], ['Loft3']].map(([h]) => ({ id: U[h], handle: h, title: h, nickname: h, template: '#T', group: '@CleanEast', checkin: '', cleaner: '' })), told = [], made = [], rang = [], wrote = [];
    const say = async (tag, type) => { const [p] = await q('SELECT id FROM mench.active_intents WHERE hashtag = $1', [tag]), id = p.id; for (const l of await q('SELECT id FROM mench.active_links WHERE intent_in = $1 AND intent_out = $1', [id])) await interaction(44395, { replaces: l.id }); await interaction(3112531, { ui: U.Ann, uo: U[type], pi: id, po: id }); };
    const line = (text, h) => (new RegExp('^@' + h + ' (.*)$', 'm').exec(text) || [])[1] || '', T = new Map(), tasks = { one: async (site, me, tag) => ({ hashtag: tag, ...T.get(tag), ...(T.get(tag).shown && { title: T.get(tag).shown }) }), comment: async (site, me, b, ours) => { told.push(b.text); wrote.push(me.handle + (ours ? '!' : '')); },
      settle: async (by, b) => { T.get(b.task).state = b.state; await say(b.task, b.state); }, edit: async (site, me, b) => { const t = T.get(b.task), same = !!b.title && t.title === b.title; Object.assign(t, b.title ? { title: b.title } : { start: b.start, due: b.due }); const [p] = await q('SELECT id FROM mench.active_intents WHERE hashtag = $1', [b.task]); if (b.start) { for (const l of await q('SELECT id FROM mench.active_links WHERE intent_in = $1 AND entity_in = $2', [p.id, U.StartAfter])) await interaction(44395, { replaces: l.id }); await interaction(31835, { ui: U.StartAfter, pi: p.id, v: b.start }); } return { interactions: same ? 0 : 1 }; },
      create: async (site, me, b) => { const tag = 'C' + (made.length + 1), id = await interaction(12273, { v: '#' + tag + '\n' + b.text.split('\n')[0] }); made.push(tag); T.set(tag, { title: b.text.split('\n')[0], state: 'Pending', start: line(b.text, 'StartAfter'), due: line(b.text, 'DueDate'), text: b.text }); for (const l of b.text.split('\n')) { const m = /^@([A-Za-z0-9]+)(?: (.*))?$/.exec(l); if (m && U[m[1]]) await interaction(31835, { ui: U[m[1]], pi: id, v: m[2] }); } return { hashtag: tag }; } };
    const S = checkout({ duty: () => async (g, city, day, has) => (g && away ? onDuty({ named: g.named, off: id => away.day === day && away.who.includes(id), has, beside: away.beside }) : { who: g ? g.named : [], off: [], next: false }), says: async () => SAYS, q, pool, pub: { Say: Error, publish: async (p, q$, { text, edit }) => { const [i] = await q('SELECT hashtag FROM mench.active_intents WHERE id = $1', [edit]); T.get(i.hashtag).text = text;      // what it references now, and no longer
          for (const h of Object.keys(B)) { const [l] = await q('SELECT id FROM mench.active_links WHERE intent_in = $1 AND entity_in = $2', [edit, U[h]]), on = new RegExp('^@' + h + '$', 'm').test(text); if (l && !on) await interaction(44395, { replaces: l.id }); if (!l && on) await interaction(31835, { ui: U[h], pi: edit }); } } }, read: async (site, tag) => (T.get(tag) || {}).text ? { text: T.get(tag).text } : null, tasks, present: async rows => rows.map(() => ({ hashtag: 'T', title: 'Clean it', text: 'Clean it\nAll of it\n@EstimatedMinutes 105\n@todo' })), CARD: 'p.id', idsOf: born.idsOf, members: async () => memberList, speaks: async h => (h === 'CleanEast' ? { site: { id: 9 }, who: { id: U.Cora, handle: 'Genie' } } : null), after: async (what, x) => { rang.push([what, x.task.hashtag, x.head, x.stays, x.task.start.slice(0, 10)]); }, now: () => Date.parse('2026-12-26T18:00:00Z'),
      portfolio: { checkouts: async (me, o) => ({ listings: L.slice(), bookings: Object.values(B).filter(b => b.listing && !b.gone && b.listing !== U.Bare || (o.also || []).includes(b.id)).map(b => ({ ...b, listing: b.listing === U.Bare ? 0 : b.listing })), home: id => (id === U.Loft3 ? U.Loft2 : id), zone: () => '', title: id => Object.keys(U).find(h => U[h] === id) || '' }) } });
    await q("INSERT INTO mench.active_intents(id, version, entity_creator, hashtag, body) SELECT 1, 1, 1, 'T', 'Clean it' WHERE NOT EXISTS (SELECT 1 FROM mench.active_intents WHERE hashtag = 'T')").catch(() => 0);
    app = U.Loops; const go = async only => { told.length = 0; const r = await S.sync({ id: 1 }, { id: U.Ann }, { only: only && new Set(only.map(h => U[h])) }); return [['created', 'retimed', 'reopened', 'cancelled', 'left'].map(k => r[k].map(x => x.hashtag).join(' ')), told.slice(), r.adopted.map(x => x.hashtag).join(' ')]; }, state = () => [...T].map(([k, t]) => k + ' ' + t.state).join(', ');
    stay('ra', 'Loft1'); assert.deepStrictEqual((await go())[0], ['C1', '', '', '', '']); assert.deepStrictEqual((await go())[0], ['', '', '', '', '']);
    B.ra.leaves = '13:30'; assert.deepStrictEqual((await go(['ra']))[0], ['', 'C1', '', '', '']); assert.match(told[0], /Late checkout: the guest leaves at 13:30[^]*\n@CleaningWhysLateCheckout$/); B.ra.leaves = ''; await go(['ra']);
    B.ra.listing = U.Loft2; assert.deepStrictEqual((await go(['ra']))[0], ['C2', '', '', 'C1', ''], 'at another listing: a task of its own there'); assert.strictEqual(told[0], 'The guest moved to Loft2, so this checkout cleaning is cancelled. Nothing has to be cleaned at Loft1 on Wed, Dec 30.\n@CleaningWhysAnotherListing', 'and its last line names why, so that it can be counted');
    B.ra.taken = false; assert.deepStrictEqual((await go(['ra']))[0], ['', '', '', 'C2', '']); assert.strictEqual(told[0], 'The original reservation was cancelled, so this checkout cleaning is cancelled too. Nothing has to be cleaned at Loft2 on Wed, Dec 30.\n@CleaningWhysReservationCancelled'); stay('rb', 'Loft2', { guest: 6 }); assert.deepStrictEqual((await go(['rb']))[0], ['C3', '', '', '', ''], 'the days of a cancelled one taken by another: its cleaning is made, whatever stood there before');
    B.ra.taken = true; assert.deepStrictEqual((await go(['ra']))[0], ['', '', '', '', ''], 'booked again beside it: one cleaning a room a day'); B.rb.gone = true; assert.deepStrictEqual((await go(['rb']))[0], ['', '', 'C2', 'C3', '']); assert.deepStrictEqual([told.length, /was deleted/.test(told[0]), /needed after all, from 11:00/.test(told[1])], [2, true, true]);
    B.ra.taken = false; await go(['ra']); app = U.tasks; await say('C2', 'Cancelled'); app = U.Loops; B.ra.taken = true; assert.deepStrictEqual((await go(['ra']))[0], ['', '', '', '', ''], 'one a person cancelled stays so');
    stay('rc', 'Loft1', { in: '2026-12-26', out: '2026-12-29' }); assert.deepStrictEqual((await go(['rc']))[0], ['C4', '', '', '', '']); B.rc.listing = U.Bare; assert.deepStrictEqual((await go(['rc']))[0], ['', '', '', '', 'C4'], 'parked where there is no template: left to a person');
    B.rc.listing = U.Loft1; B.rc.in = '2026-12-25'; B.rc.taken = false; assert.deepStrictEqual((await go(['rc']))[0], ['', '', '', 'C4', ''], 'cancelled once its guest could be in: cancelled as well, and it says so'); assert.match(told[0], /on Tue, Dec 29\. The guest could have been in by then: if the home was used, set this back to Pending\.\n@CleaningWhysReservationCancelled$/);
    // Loft3 is Loft2 under another listing. A task that names the room of one reservation and the words of another is the cleaning of the first alone
    stay('rd', 'Loft2', { guest: 7, out: '2026-12-31' }); assert.deepStrictEqual((await go(['rd']))[0], ['C5', '', '', '', '']); B.rd.listing = U.Loft3; assert.deepStrictEqual((await go(['rd']))[0], ['', '', '', '', ''], 'one home, listed twice: one cleaning'); assert.strictEqual(T.get('C5').title, '1.75h CLEAN Loft3 rd');
    stay('re', 'Loft3', { guest: 8, out: '2026-12-31' }); assert.deepStrictEqual((await go())[0], ['', '', '', '', ''], 'and two that leave it on one day have one'); B.rd.taken = false; const on = await go(['rd']);
    assert.deepStrictEqual([on[0], on[2], T.get('C5').title], [['', '', '', '', ''], 'C5', '1.75h CLEAN Loft3 re'], 'and where the one it names does not leave, it goes on for the other'); assert.match(on[1][0], /for another guest now: re leaves Loft3 on Thu, Dec 31, and it runs from 11:00 to 16:00/); assert.match(T.get('C5').text, /^@re$/m); assert.doesNotMatch(T.get('C5').text, /@rd/);
    // parked where there is no template, and its room taken by another guest until the same day: at once, or one after the other
    const swap = { in: '2026-12-31', out: '2027-01-02' }; stay('rf', 'Loft1', { ...swap, guest: 9 }); assert.deepStrictEqual((await go(['rf']))[0], ['C6', '', '', '', '']); B.rf.listing = U.Bare; stay('rg', 'Loft1', { ...swap, guest: 10, code: 'CODE77' });
    const both = await go(['rf', 'rg']); assert.deepStrictEqual([both[0], both[2], T.get('C6').title, (await go())[2]], [['', '', '', '', ''], 'C6', '1.75h CLEAN Loft1 rg', ''], 'the cleaning goes on for whoever leaves the room that day, and once');
    B.rg.listing = U.Bare; assert.deepStrictEqual((await go(['rg']))[0], ['', '', '', '', 'C6']); stay('rh', 'Loft1', { ...swap, guest: 11 }); const then = await go(['rh']); assert.deepStrictEqual([then[0], then[2], T.get('C6').title], [['', '', '', '', ''], 'C6', '1.75h CLEAN Loft1 rh'], 'found by its room and its day, though the one it was for did not change now');
    // whoever that cleaning was for is told of as well, wherever they are now: they get their own there, though they did not change now
    stay('ri', 'Loft1', { in: '2027-01-02', out: '2027-01-05', guest: 12 }); await go(['ri']); const was = made[made.length - 1]; B.ri.listing = U.Loft2; stay('rj', 'Loft1', { in: '2027-01-02', out: '2027-01-05', guest: 13 }); const all = await go(['rj']);
    assert.deepStrictEqual([all[0].slice(0, 4), all[2], T.get(was).title, T.get(made[made.length - 1]).title], [[made[made.length - 1], '', '', ''], was, '1.75h CLEAN Loft1 rj', '1.75h CLEAN Loft2 ri']);
    // and where the other guest has a cleaning of their own already, the first is one too many
    B.rf.listing = U.Loft1; await tasks.create(0, 0, { text: '1.75h CLEAN Loft1 rf\n@EstimatedMinutes 105\n@todo\n@StartAfter 2027-01-02 11:00\n@DueDate 2027-01-02 16:00\n@Loft1\n@rf' }); const first = made[made.length - 1]; B.rf.listing = U.Bare; const two = await go(['rf']); assert.deepStrictEqual(two[0], ['', '', '', made[made.length - 1], '']); assert.strictEqual(two[1][0], 'The guest moved to another listing, so this checkout cleaning is cancelled. Another guest leaves Loft1 on Sat, Jan 2, and that checkout has a cleaning of its own.\n@CleaningWhysAnotherListing');
    // cancelled before its guest could be in, and looked at only after: Mench says when
    stay('rk', 'Loft2', { in: '2026-12-25', out: '2027-01-06', guest: 14 }); await go(['rk']); const late = made[made.length - 1]; B.rk.taken = false; const off = await interaction(4230, { ui: U.PMSReservationCanceled, uo: U.rk, at: '2026-12-26T02:00:00Z' });
    const ends = async () => { const r = await go(['rk']); return [r[0][3], /could have been in by then/.test(r[1][0])]; }; assert.deepStrictEqual(await ends(), [late, true], 'cancelled at six in the evening of its first day: whoever reads it is told that the home may have been used');
    await interaction(44395, { replaces: off }); B.rk.taken = true; assert.strictEqual((await go(['rk']))[0][2], late, 'booked again'); B.rk.taken = false; await interaction(4230, { ui: U.PMSReservationCanceled, uo: U.rk, at: '2026-12-25T20:00:00Z' }); assert.deepStrictEqual(await ends(), [late, false], 'at noon: nobody slept there');
    // one left for a look is named after the room it is for
    stay('rf', 'Loft2', { in: '2026-12-25', out: '2027-01-03', guest: 9 }); await go(['rf']); const second = made[made.length - 1]; T.get(second).title = '1.75h CLEAN Loft1 rf'; B.rf.listing = U.Loft1; const left = await go(['rf']); assert.deepStrictEqual([left[0], T.get(second).title], [['', '', first, '', second], '1.75h CLEAN Loft2 rf']);
    // moved out of it at noon, and said to be in, where they are now, at six: it is the move that counts
    await interaction(4230, { ui: U.PMSReservationCheckedIn, uo: U.rf, at: '2026-12-26T02:00:00Z' }); await interaction(4230, { ui: U.Loft1, uo: U.rf, at: '2026-12-25T20:00:00Z' }); assert.strictEqual((await go(['rf']))[0][3], second);
    // a loop says the title and which sites are left out: its next run names the open ones again and takes those lines out of them, and a new one is made without them
    const loop = await interaction(12273, { v: '#TheLoop\nClean after every checkout' }); await interaction(31835, { ui: U.CheckoutTaskTitle, pi: loop, v: '{estimated_hours} CLEAN {property_nickname} {guest_name}!' }); await interaction(31835, { ui: U.CheckoutTaskLeavesOut, pi: loop, v: 'forms.example, https://www.old.example/' });
    const run = async () => { const r = await S.sync({ id: 1 }, { id: U.Ann }, { loop: '#TheLoop' }); return [r.leaner.length, r.retitled.length, r.created.length]; }, words = tag => T.get(tag).text.split('\n').slice(0, 7).join('|');
    for (const h of Object.keys(B)) delete B[h]; L[0].checkin = 'The key is in the box.'; L[0].cleaner = 'Review: https://forms.example/a?p={listing_nickname}'; L[1].cleaner = 'Mind the cat.\nSupplies: https://old.example/b'; const open = made.length;
    stay('rl', 'Loft1', { in: '2027-01-05', out: '2027-01-08', guest: 21 }); await S.sync({ id: 1 }, { id: U.Ann }, {}); const old = made[open]; assert.match(T.get(old).text, /Cleaner instructions:\nReview: https:\/\/forms\.example\/a\?p=Loft1/, 'where no loop says so, nothing is left out'); T.get(old).title = 'rl Checkout Clean Loft1';
    stay('rm', 'Loft2', { in: '2027-01-05', out: '2027-01-08', guest: 22 }); assert.deepStrictEqual(await run(), [1, 1, 1]); assert.strictEqual(T.get(old).title, '1.75h CLEAN Loft1 rl!'); assert.match(T.get(old).text, /^[^\n]*\nAll of it\n\nCheck-in instructions:\nThe key is in the box\.\n\n@EstimatedMinutes 105\n@todo\n/); assert.doesNotMatch(T.get(old).text, /forms\.example|Cleaner instructions/);
    assert.strictEqual(words(made[open + 1]), '1.75h CLEAN Loft2 rm!|All of it||Cleaner instructions:|Mind the cat.||@EstimatedMinutes 105'); assert.deepStrictEqual(await run(), [0, 0, 0], 'and once is enough');
    T.get(made[open + 1]).shown = '1.75h CLEAN Loft2'; assert.deepStrictEqual(await run(), [0, 0, 0], 'a title that is written already, though the task shows it otherwise, is not counted as named again'); delete T.get(made[open + 1]).shown;
    T.get(old).text = T.get(old).text.replace('Minutes 105', 'Minutes 90'); await run(); assert.strictEqual(T.get(old).title, '1.5h CLEAN Loft1 rl!', 'its own minutes, where somebody changed them');
    // and so does one that is left for a look, unless somebody gave it its title
    T.get(old).title = 'rl Checkout Clean Loft1'; T.get(old).text += '\nSupplies: https://old.example/b'; Object.assign(B.rl, { in: '2026-12-25', listing: U.Bare }); assert.deepStrictEqual([await run(), T.get(old).title, /old\.example/.test(T.get(old).text)], [[1, 1, 0], '1.5h CLEAN Loft1 rl!', false]);
    app = U.tasks; await interaction(12273, { pi: (await q('SELECT id FROM mench.active_intents WHERE hashtag = $1', [old]))[0].id, v: '#' + old + '\nFirst thing in the morning' }); app = U.Loops; T.get(old).title = 'First thing in the morning'; assert.deepStrictEqual([await run(), T.get(old).title], [[0, 0, 0], 'First thing in the morning']);
    // a guest who stays longer: one task from the first day to the last, with whoever has it, and each time it says what happened and tells them
    for (const h of Object.keys(B)) delete B[h]; L[0].cleaner = L[1].cleaner = L[0].checkin = ''; for (const h of ['va', 'vb', 'vc']) await entity(h, 'Reservations'); const n0 = made.length; stay('va', 'Loft1', { in: '2026-12-27', out: '2026-12-29', guest: 41, guestName: 'Ada Lovelace' }); await go(['va']); const its = made[n0]; Object.assign(T.get(its), { people: [{ handle: 'Eli' }], space: { handle: 'CleanEast' } }); wrote.length = 0;
    const why$ = h => '\n@CleaningWhys' + h, off$ = ' If that does not suit you, leave this task, and somebody else can take it.', then$ = ' This cleaning moved with them: it starts at 11:00 and is due by 16:00 that day.', at$ = () => [T.get(its).start, T.get(its).due, T.get(its).state, /^@va$/m.test(T.get(its).text), /^@vb$/m.test(T.get(its).text)], rung = () => rang.splice(0).map(r => r.slice(1).join('|'));
    B.va.out = '2026-12-31'; let r = await go(['va']); assert.deepStrictEqual([r[0], r[1], at$().slice(0, 3), rung()], [['', its, '', '', ''], ['The guest just extended their stay: they leave on Thu, Dec 31 instead of Tue, Dec 29.' + then$ + off$ + why$('CheckoutMoved')], ['2026-12-31 11:00', '2026-12-31 16:00', 'Pending'], [its + '|A cleaning of yours moved from Tue, Dec 29 to Thu, Dec 31|true|2026-12-31']], 'the same reservation, longer');
    B.va.out = '2026-12-30'; r = await go(['va']); assert.deepStrictEqual([r[1], T.get(its).due], [['The guest leaves earlier: on Wed, Dec 30 instead of Thu, Dec 31.' + then$ + off$ + why$('CheckoutMoved')], '2026-12-30 16:00']); rung();
    stay('vb', 'Loft1', { in: '2026-12-30', out: '2027-01-20', guest: 42, guestName: 'ada lovelace' }); r = await go(['vb']); assert.deepStrictEqual([r[0], r[1], at$(), rung().length, (await go())[0]], [['', its, '', '', ''], ['The guest just extended their stay: they leave on Wed, Jan 20 instead of Wed, Dec 30.' + then$ + off$ + why$('CheckoutMoved')], ['2027-01-20 11:00', '2027-01-20 16:00', 'Pending', false, true], 1, ['', '', '', '', '']], 'another reservation of the same first and last name, however far ahead it ends: no second task');
    B.vb.taken = false; r = await go(['vb']); assert.deepStrictEqual([r[0][1], r[1][0].startsWith('The guest leaves earlier: on Wed, Dec 30 instead of Wed, Jan 20.'), at$().slice(3)], [its, true, [true, false]], 'the longer stay is off'); rung();
    B.va.taken = false; r = await go(['va']); assert.deepStrictEqual([r[0], r[1], rung()], [['', '', '', its, ''], ['The original reservation was cancelled, so this checkout cleaning is cancelled too. Nothing has to be cleaned at Loft1 on Wed, Dec 30.' + why$('ReservationCancelled')], [its + '|A cleaning of yours is cancelled|false|2026-12-30']], 'cancelled: it says why, and nobody is told how to leave it');
    stay('vc', 'Loft1', { in: '2026-12-27', out: '2027-01-02', guest: 41, guestName: 'Ada Lovelace' }); r = await go(['vc']); assert.deepStrictEqual([r[0], r[1], at$().slice(0, 3), made.length - n0], [['', '', its, '', ''], ['The guest booked again: this cleaning is needed after all, from 11:00 to 16:00 on Sat, Jan 2.' + off$ + why$('BookedAgain')], ['2027-01-02 11:00', '2027-01-02 16:00', 'Pending'], 1], 'and booked anew: the same task still'); assert.deepStrictEqual([...new Set(wrote)], ['Genie!'], 'said by the agent of its space\'s site');
    T.get(its).people = []; rung(); B.vc.out = '2027-01-03'; r = await go(['vc']); assert.deepStrictEqual([r[1][0].endsWith(then$ + why$('CheckoutMoved')), rung()], [true, []], 'nobody has it: it is said there, and nobody is told');
    // what else names a reservation is no cleaning: it is left alone, and the cleaning is made
    await entity('vd', 'Reservations'); await tasks.create(0, 0, { text: 'Assign Ada to a unit\n@todo\n@DueDate 2027-01-04\n@Loft2\n@vd' }); const about = made[made.length - 1], n1 = made.length; stay('vd', 'Loft2', { in: '2027-01-04', out: '2027-01-06', guest: 43 }); r = await go(['vd']); assert.deepStrictEqual([r[0], T.get(about).title], [[made[n1], '', '', '', ''], 'Assign Ada to a unit']);
    B.vd.taken = false; r = await go(['vd']); assert.deepStrictEqual([r[0], T.get(about).state], [['', '', '', made[n1], ''], 'Pending']);
    // two of theirs that have a task each already: the first is one too many
    await tasks.create(0, 0, { text: '1.75h CLEAN Loft1 ada\n@EstimatedMinutes 105\n@todo\n@StartAfter 2027-01-01 11:00\n@DueDate 2027-01-01 16:00\n@Loft1\n@va' }); const extra = made[made.length - 1]; Object.assign(B.va, { out: '2027-01-01' }); r = await go(['va']); assert.deepStrictEqual([r[0], r[1]], [['', '', '', extra, ''], ['The guest changed their stay: they leave on Sun, Jan 3 instead of Fri, Jan 1. That checkout has a cleaning of its own, so this one is cancelled.' + why$('StayExtended')]]);
    // the field names the space and then whoever of it cleans: they have the cleaning, and where it names nobody it is the space's alone, for whoever of it takes it
    for (const h of ['Members', 'Dina', 'Eli', 'Fay', 'OtherScreen']) await entity(h);
    for (const h of ['Dina', 'Eli']) await interaction(4230, { ui: U.CleanEast, uo: U[h] }); for (const h of ['Ann', 'Cora', 'Dina', 'Eli']) await interaction(4230, { ui: U.Members, uo: U[h] }); memberList = [U.Members];
    for (const h of Object.keys(B)) delete B[h]; for (const h of ['rn', 'ro']) await entity(h, 'Reservations'); L[0].group = '@CleanEast @Eli @Fay';
    const given = tag => T.get(tag).text.split('\n').filter(l => l.startsWith('_@') || l.startsWith('+@')).join(' '), spaced = tag => T.get(tag).text.split('\n').filter(l => /^;?@Clean/.test(l)).join(' '), open$ = () => S.sync({ id: 1 }, { id: U.Ann }, {});
    const before = made.length; stay('rn', 'Loft1', { in: '2027-01-06', out: '2027-01-07', guest: 31 }); const r1 = await open$(), mine = made[before];
    assert.deepStrictEqual([given(mine), spaced(mine), r1.created.map(x => x.to).join(), r1.notes.filter(n => /Fay/.test(n)).length], ['+@Eli', '@CleanEast', 'Eli', 1], 'who is named and is no member gets nothing, and is said');
    L[0].group = '@CleanEast @Dina'; const r2 = await open$(); assert.deepStrictEqual([given(mine), r2.regiven.filter(x => x.hashtag === mine).map(x => x.to.join() + ' ' + x.space)], ['+@Dina', ['Dina CleanEast']], 'the field changed: so has whose it is');
    assert.strictEqual((await open$()).regiven.length, 0, 'and once is enough');
    L[0].group = '@CleanEast'; const r0 = await open$(); assert.deepStrictEqual([given(mine), spaced(mine), r0.regiven.map(x => [x.to.length, x.space]), (await open$()).regiven.length], ['', '@CleanEast', [[0, 'CleanEast']], 0], 'it names nobody any more: nobody has it, though two people are in the space');
    const free = made.length; stay('ro', 'Loft1', { in: '2027-01-02', out: '2027-01-03', guest: 32 }); await open$(); assert.deepStrictEqual([given(made[free]), spaced(made[free])], ['', '@CleanEast'], 'a new one is nobody\'s either'); delete B.ro;
    // Cora takes it, or somebody gives it to her, on whatever screen: it stays hers, whatever the field names; and once she left it, nobody's
    const intent = (await q('SELECT id FROM mench.active_intents WHERE hashtag = $1', [mine]))[0].id, by = async (on, text) => { app = U[on]; await interaction(12273, { pi: intent, v: '#' + mine + '\nClean it\n' + text }); app = U.Loops; };
    await by('OtherScreen', '+@' + U.Cora); T.get(mine).text += '\n+@Cora'; const r5 = await open$(); assert.deepStrictEqual([given(mine), r5.byhand.map(x => x.hashtag), r5.regiven.length], ['+@Cora', [mine], 0], 'though the field names nobody');
    L[0].group = '@CleanEast @Dina'; const r3 = await open$(); assert.deepStrictEqual([given(mine), r3.byhand.map(x => x.hashtag).includes(mine), r3.regiven.length], ['+@Cora', true, 0]);
    await by('OtherScreen', ''); T.get(mine).text = T.get(mine).text.replace(/\n\+@Cora$/, ''); const r6 = await open$(); assert.deepStrictEqual([given(mine), r6.byhand.map(x => x.hashtag).includes(mine)], ['', true], 'the loop gives it to nobody again');
    // and where it was the loop that wrote those names, the field has the last word
    await by('Loops', '_@' + U.Eli); T.get(mine).text += '\n_@Eli'; await open$(); assert.strictEqual(given(mine), '+@Dina');
    // a due date somebody set on a screen stays while the guest leaves on that day, and one the loop wrote follows what the loop says
    T.get(mine).due = '2027-01-08 12:00'; await by('OtherScreen', '@' + U.DueDate + ' 2027-01-08 12:00\n_@' + U.Eli); const r7 = await open$(); assert.deepStrictEqual([T.get(mine).due, r7.retimed.length], ['2027-01-08 12:00', 0]);
    B.rn.out = '2027-01-09'; const r8 = await open$(); assert.deepStrictEqual([T.get(mine).start, T.get(mine).due, r8.retimed.length], ['2027-01-09 11:00', '2027-01-09 16:00', 1], 'the checkout moved: so did both');
    T.get(mine).due = '2027-01-10 12:00'; await by('Loops', '@' + U.DueDate + ' 2027-01-10 12:00\n_@' + U.Eli); await open$(); assert.strictEqual(T.get(mine).due, '2027-01-09 16:00');
    // one left for a look (its guest was moved off once they could be in) is still the cleaning of its room: it follows the field too
    B.rn.in = '2026-12-25'; B.rn.listing = U.Bare; L[0].group = '@CleanEast @Eli'; const r4 = await open$(); assert.deepStrictEqual([r4.left.some(x => x.hashtag === mine), given(mine), r4.regiven.filter(x => x.hashtag === mine).map(x => x.to.join())], [true, '+@Eli', ['Eli']]);
    // somebody is off on the day of a cleaning (apps/11662710.js): it goes to the next person, says in whose place they have it, and they are told. Once they are there after all it is theirs again, and with nobody there it is nobody's
    for (const h of Object.keys(B)) delete B[h]; await entity('InPlaceOf'); await entity('rp', 'Reservations'); L[0].group = '@CleanEast @Dina'; stay('rp', 'Loft1', { in: '2027-01-05', out: '2027-01-08', guest: 33 }); const eli = { id: U.Eli, handle: 'Eli', name: 'Eli' }, gone = () => ({ day: '2027-01-08', who: [U.Dina], beside: [[eli]] });
    away = gone(); const n2 = made.length, r9 = await open$(), its$ = made[n2], place = () => (/^@InPlaceOf .*$/m.exec(T.get(its$).text) || [''])[0], said = async () => { told.length = 0; rung(); const r = await open$(); return [given(its$), place(), r.stoodin.length, told.slice(), rung()]; };
    assert.deepStrictEqual([given(its$), place(), r9.stoodin.map(x => [x.hashtag, x.to.join(), x.for.join()])], ['+@Eli', '@InPlaceOf @Dina', [[its$, 'Eli', 'Dina']]], 'made while she is off'); Object.assign(T.get(its$), { people: [eli], space: { handle: 'CleanEast', name: 'CleanEast' } }); assert.deepStrictEqual(await said(), ['+@Eli', '@InPlaceOf @Dina', 0, [], []], 'and he keeps it');
    away = null; assert.deepStrictEqual(await said(), ['+@Dina', '', 0, ['Dina is there after all on Fri, Jan 8, so this task is theirs again.'], [its$ + '|A task is no longer yours on Fri, Jan 8|false|2027-01-08']]); T.get(its$).people = [{ handle: 'Dina' }];
    away = gone(); assert.deepStrictEqual(await said(), ['+@Eli', '@InPlaceOf @Dina', 1, ['Dina is off that day, so Eli has this task, from 11:00 to 16:00 on Fri, Jan 8.' + off$], [its$ + '|A task is yours on Fri, Jan 8|true|2027-01-08']]); T.get(its$).people = [eli];
    away.who.push(U.Eli); assert.deepStrictEqual((await said()).slice(0, 4), ['', '@InPlaceOf @Dina', 1, ['Dina is off that day, and nobody else who does this is there. Whoever wants this task can take it.']], 'he is off as well');
    passed++;
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
