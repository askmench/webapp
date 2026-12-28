// Tests for apps/4269.js: a sign-in code, what a deploy between asking for it and typing it does, and how often one may be asked for. Run: node apps/4269.test.js
'use strict';
const assert = require('assert'), crypto = require('crypto');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.stack); process.exitCode = 1; } };
const key = crypto.randomBytes(32), EMAIL = 3288, PHONE = 4783, site = { id: 1, name: 'Mench', handle: 'MENCH' }, known = id => ({ headers: { cookie: 'mench_known=' + id } });
const MEMBERS = [{ id: 7, field: EMAIL, text: 'ana@example.com' }, { id: 8, field: EMAIL, text: 'ben@example.com' }];
// one server: every one of them has the site key, and a memory of its own. mail: what it would have emailed
function server(mail = [], q = async () => []) {
  return { mail, ...require('./4269')({ ACTIVE: 1, ADMINS: new Set(), ANIMALS: 2, DEV: false, EMAIL, GUEST: 3, HOME: { id: 1 }, LEDGER: {}, PHONE, UNTIL_BACK: 4, ENTITY_CHAIN: 5, beat: {}, contactOf: async id => MEMBERS.find(m => m.id === id).text,
    findMember: async t => MEMBERS.find(m => m.text === String(t).trim().toLowerCase()) || null, freeHandle: async () => 'x', ledgerAdmins: async () => [], legend: async () => ({ codeSeconds: 600, words: {} }), memberBy: async () => null, members: async () => [1], oneLine: t => String(t).trim(),
    pool: null, q, quiet: String, sendEmail: async (to, subject, text) => { mail.push({ to, text }); }, sendText: async (to, text) => { mail.push({ to, text }); }, log: () => {},
    session: { begin: async (id, s) => 'mench_session=' + id + ' on ' + s.id, known: async id => 'mench_known=' + id, knows: async (req, id) => !!req && req.headers.cookie === 'mench_known=' + id, everywhere: async () => true },
    sign: async t => crypto.createHmac('sha256', key).update(t).digest('base64url'), social: {}, textsVia: async () => null, reach: { textFails: async () => false, never: async () => '', textHeld: async () => false } }) };
}
const code = s => /\b(\d{6})\b/.exec(s.mail[s.mail.length - 1].text)[1], other = c => String((Number(c) + 1) % 1000000).padStart(6, '0');
const ask = (s, contact, from = '1.1.1.1', req) => s.loginStart(site, { contact, by: 'email' }, from, req), enter = (s, contact, code, ticket, from = '1.1.1.1', req) => s.loginVerify(site, { contact, code, ticket }, from, req);
const IN = { ok: true, cookie: ['mench_session=7 on 1', 'mench_known=7'] };
// a clock that is moved by hand
const at = async (work, was = Date.now) => { let more = 0; Date.now = () => was() + more; try { await work(ms => { more += ms; }); } finally { Date.now = was; } };

(async () => {
  await test('a code is taken by the server that made it and by the next, which never heard of it, with the slip that came with it and only then', async () => {
    for (const next of [false, true]) {
      const a = server(), b = next ? server() : a, r = await ask(a, 'Ana@example.com'); assert.ok(r.ok && /^\d{13}\.[A-Za-z0-9_-]{43}$/.test(r.ticket)); assert.ok(!r.ticket.includes(code(a)));
      assert.ok(!(await enter(b, 'ana@example.com', code(a))).ok, 'not without its slip');
      assert.ok(!(await enter(b, 'ana@example.com', other(code(a)), r.ticket)).ok, 'not another code'); assert.ok(!(await enter(b, 'ben@example.com', code(a), r.ticket)).ok, 'not for another address');
      assert.deepStrictEqual(await enter(b, 'ana@example.com', code(a), r.ticket), IN); assert.ok(!(await enter(b, 'ana@example.com', code(a), r.ticket)).ok, 'a code is good once');
    }
  });
  await test('five wrong ones use a slip up; the fifth try may still be the right one; and two that come at the same moment are one', async () => {
    const a = server(), r = await ask(a, 'new@example.com'), c = code(a); for (let i = 0; i < 5; i++) assert.ok(!(await enter(a, 'new@example.com', other(c), r.ticket)).ok); assert.ok(!(await enter(a, 'new@example.com', c, r.ticket)).ok);
    const b = server(), q = await ask(b, 'ana@example.com'); for (let i = 0; i < 4; i++) await enter(b, 'ana@example.com', other(code(b)), q.ticket); assert.ok((await enter(b, 'ana@example.com', code(b), q.ticket)).ok);
    const d = server(), t = await ask(d, 'ana@example.com'), both = await Promise.all([0, 0].map(() => enter(d, 'ana@example.com', code(d), t.ticket))); assert.strictEqual(both.filter(x => x.ok).length, 1);
  });
  await test('somebody new is taken on by the next server too, and a slip that is over, or made up, is worth nothing', async () => {
    const a = server(), b = server(), r = await ask(a, 'new@example.com'), got = await enter(b, 'new@example.com', code(a), r.ticket); assert.ok(got.ok && got.fresh && got.ticket.startsWith(EMAIL + '.'));
    await at(async later => { const q = await ask(a, 'ana@example.com'); later(601000); assert.ok(!(await enter(server(), 'ana@example.com', code(a), q.ticket)).ok); });
    for (const t of ['', 'x', (Date.now() + 5000) + '.' + 'A'.repeat(43), null]) assert.ok(!(await enter(server(), 'ana@example.com', '123456', t)).ok);
  });
  await test('the answer looks the same for a member, for somebody new and for no address at all', async () => {
    const a = server(), all = []; for (const contact of ['ana@example.com', 'new@example.com', 'no address']) all.push(await ask(a, contact, '9.9.9.9'));
    for (const r of all) assert.deepStrictEqual([Object.keys(r), r.ok, r.ticket.length], [['ok', 'ticket'], true, 57]); assert.strictEqual(a.mail.length, 2);
  });
  await test('a text goes to somebody new in any country, a few an hour; and where the ledger says so, to the countries it lists alone, and never to a number that begins as it says', async () => {
    const byText = async (s, contact) => { const n = s.mail.length; assert.ok((await s.loginStart(site, { contact, by: 'text' }, '1.2.3.' + s.mail.length)).ok, 'whoever asks is told nothing of it'); return s.mail.length > n; };
    // the two lists, each with the values of what stands in it
    const lists = said => async (sql, p = []) => (/AS live/.test(sql) ? Object.keys(said).map((h, i) => ({ id: String(50 + i), born: h.toLowerCase(), live: true })).filter(r => p[0].includes('@' + r.born)) : /^SELECT l\.value/.test(sql.trim()) ? (Object.values(said)[p.map(Number).find(x => x >= 50 && x < 60) - 50] || []).map(value => ({ value })) : []);
    const tried = async (said, numbers) => { const s = server([], lists(said)), got = []; for (const x of numbers) got.push(await byText(s, x)); return got; }, some = ['+16045550123', '+447700900123', '+37190123456', '+37120123456'];
    assert.deepStrictEqual(await tried({}, some), [true, true, true, true]);
    assert.deepStrictEqual(await tried({ CountriesThatGetTexts: ['1', '371, 61'] }, some), [true, false, true, true]);
    assert.deepStrictEqual(await tried({ CountriesThatGetTexts: ['1', '371'], NumbersThatGetNoTexts: ['371 90'] }, some), [true, false, false, true]);
    assert.deepStrictEqual(await tried({ CountriesThatGetTexts: [null] }, some), [false, false, false, false], 'a country without its calling code is no number\'s');
    assert.deepStrictEqual(await tried({}, ['+447700900121', '+447700900122', '+447700900123', '+447700900124', '+447911123456']), [true, true, true, false, true], 'three an hour to one range');
  });
  await test('a limit is a person\'s own: whatever is asked for others, from however many places, everybody else gets a code', async () => {
    const a = server(); let went = 0; for (let i = 0; i < 1000; i++) if ((await ask(a, 'nonsense' + i, '10.0.' + (i >> 5) + '.1')).ok) went++;
    assert.ok(went > 900, went + ' of 1000 were answered');
    assert.ok((await ask(a, 'ana@example.com', '7.7.7.7')).ok); assert.strictEqual(a.mail[a.mail.length - 1].to, 'ana@example.com');
  });
  await test('a person: five an hour, 45 seconds apart; one address: 30 an hour that nobody signed in with', async () => {
    await at(async later => {
      const a = server(); assert.ok((await ask(a, 'ana@example.com')).ok); assert.ok(!(await ask(a, 'ana@example.com')).ok, 'at once again'); for (let i = 0; i < 4; i++) { later(46000); assert.ok((await ask(a, 'ana@example.com', '2.2.2.' + i)).ok); }
      later(46000); assert.ok(!(await ask(a, 'ana@example.com', '3.3.3.3')).ok, 'the sixth, from wherever'); assert.ok((await ask(a, 'ben@example.com', '3.3.3.3')).ok, 'and it is nobody else\'s'); later(3600000); assert.ok((await ask(a, 'ana@example.com')).ok);
    });
    const a = server(); for (let i = 0; i < 30; i++) assert.ok((await ask(a, 'x' + i, '4.4.4.4')).ok); assert.ok(!(await ask(a, 'ben@example.com', '4.4.4.4')).ok);
  });
  await test('a code that was used is no longer counted: whoever signs in on ten devices, or a full house from one address, is not held up', async () => {
    const a = server(); for (let i = 0; i < 40; i++) { const r = await ask(a, 'ana@example.com', '5.5.5.5'); assert.ok(r.ok, 'the code for device ' + i); assert.ok((await enter(a, 'ana@example.com', code(a), r.ticket, '5.5.5.5')).ok); }
  });
  await test('strangers do not keep a member out of a browser they signed in from before, nor take the code away they were sent', async () => {
    await at(async later => {
      const a = server(), mine = await ask(a, 'ana@example.com', '6.6.6.6', known(7)), c = code(a);
      for (let i = 0; i < 5; i++) { const r = await ask(a, 'ana@example.com', '8.8.8.' + i); assert.ok(r.ok); for (let k = 0; k < 6; k++) await enter(a, 'ana@example.com', other(code(a)), r.ticket, '8.8.8.' + i); later(46000); }
      assert.ok(!(await ask(a, 'ana@example.com', '8.8.8.9')).ok, 'strangers have used up what strangers may'); assert.ok((await ask(a, 'ana@example.com', '6.6.6.6', known(7))).ok, 'she has not');
      assert.ok(!(await ask(a, 'ana@example.com', '6.6.6.6', known(8))).ok, 'and nobody else\'s browser counts as hers'); assert.deepStrictEqual(await enter(a, 'ana@example.com', c, mine.ticket, '6.6.6.6', known(7)), IN);
    });
  });
  await test('signing out everywhere is asked for twice', async () => { const a = server(); await assert.rejects(() => a.leaveEverywhere(site, { id: 7 }, {})); assert.deepStrictEqual(await a.leaveEverywhere(site, { id: 7 }, { confirmed: true }), { ok: true }); });
  console.log('sign-in: ' + passed + ' tests passed');
})();
