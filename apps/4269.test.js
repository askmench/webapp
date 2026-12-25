// Tests for apps/4269.js: a sign-in code, and what a deploy between asking for it and typing it does. Run: node apps/4269.test.js
'use strict';
const assert = require('assert'), crypto = require('crypto');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.stack); process.exitCode = 1; } };
const key = crypto.randomBytes(32), EMAIL = 3288, PHONE = 4783, site = { id: 1, name: 'Mench', handle: 'MENCH' };
// one server: every one of them has the site key, and a memory of its own. mail: what it would have emailed
function server(mail = []) {
  return { mail, ...require('./4269')({ ACTIVE: 1, ADMINS: new Set(), ANIMALS: 2, DEV: false, EMAIL, GUEST: 3, HOME: { id: 1 }, LEDGER: {}, PHONE, UNTIL_BACK: 4, ENTITY_CHAIN: 5, beat: {}, contactOf: async () => 'ana@example.com',
    findMember: async t => (String(t).trim().toLowerCase() === 'ana@example.com' ? { id: 7, field: EMAIL, text: 'ana@example.com' } : null), freeHandle: async () => 'x', ledgerAdmins: async () => [], legend: async () => ({ codeSeconds: 600, words: {} }), memberBy: async () => null, members: async () => [1], oneLine: s => s,
    pool: null, q: async () => [], quiet: String, sendEmail: async (to, subject, text) => { mail.push({ to, text }); }, sendText: async (to, text) => { mail.push({ to, text }); }, sessionCookie: async id => 'mench_session=' + id, sign: async t => crypto.createHmac('sha256', key).update(t).digest('base64url'), social: {}, log: () => {} }) };
}
const code = s => /\b(\d{6})\b/.exec(s.mail[s.mail.length - 1].text)[1], other = c => String((Number(c) + 1) % 1000000).padStart(6, '0');

(async () => {
  await test('a code asked of one server is taken by the next, which never heard of it, with the slip that came with it', async () => {
    const a = server(), b = server(), r = await a.loginStart(site, { contact: 'Ana@example.com', by: 'email' }, '1.1.1.1'); assert.ok(r.ok && /^\d{13}\.[A-Za-z0-9_-]{43}$/.test(r.ticket)); assert.ok(!r.ticket.includes(code(a)));
    assert.ok(!(await b.loginVerify({ contact: 'ana@example.com', code: code(a) })).ok, 'not without its slip');
    assert.ok(!(await b.loginVerify({ contact: 'ana@example.com', code: other(code(a)), ticket: r.ticket })).ok, 'not another code'); assert.ok(!(await b.loginVerify({ contact: 'bob@example.com', code: code(a), ticket: r.ticket })).ok, 'not for another address');
    assert.deepStrictEqual(await b.loginVerify({ contact: 'ana@example.com', code: code(a), ticket: r.ticket }), { ok: true, cookie: 'mench_session=7' }); assert.ok(!(await b.loginVerify({ contact: 'ana@example.com', code: code(a), ticket: r.ticket })).ok, 'a code is good once');
  });
  await test('on the server that made it a code is taken as ever, once, and five wrong ones use it up, slip or no slip', async () => {
    const a = server(), r = await a.loginStart(site, { contact: 'ana@example.com', by: 'email' }, '1.1.1.1'), c = code(a);
    assert.ok((await a.loginVerify({ contact: 'ana@example.com', code: c })).ok); assert.ok(!(await a.loginVerify({ contact: 'ana@example.com', code: c, ticket: r.ticket })).ok);
    for (const s of [server(), server()]) { const q = await s.loginStart(site, { contact: 'new@example.com' }, '2.2.2.2'), d = code(s); for (let i = 0; i < 5; i++) assert.ok(!(await s.loginVerify({ contact: 'new@example.com', code: other(d), ticket: q.ticket })).ok); assert.ok(!(await s.loginVerify({ contact: 'new@example.com', code: d, ticket: q.ticket })).ok); }
    const b = server(), q = await a.loginStart(site, { contact: 'zoe@example.com' }, '3.3.3.3'), d = code(a); for (let i = 0; i < 5; i++) await b.loginVerify({ contact: 'zoe@example.com', code: other(d), ticket: q.ticket }); assert.ok(!(await b.loginVerify({ contact: 'zoe@example.com', code: d, ticket: q.ticket })).ok, 'five tries on the next server too');
  });
  await test('somebody new is taken on by the next server too, and a slip that is over, or made up, is worth nothing', async () => {
    const a = server(), b = server(), r = await a.loginStart(site, { contact: 'new@example.com' }, '1.1.1.1'), got = await b.loginVerify({ contact: 'new@example.com', code: code(a), ticket: r.ticket }); assert.ok(got.ok && got.fresh && got.ticket.startsWith(EMAIL + '.'));
    const was = Date.now; try { const q = await a.loginStart(site, { contact: 'ana@example.com', by: 'email' }, '1.1.1.1'); Date.now = () => was() + 601000; assert.ok(!(await server().loginVerify({ contact: 'ana@example.com', code: code(a), ticket: q.ticket })).ok); } finally { Date.now = was; }
    for (const t of ['', 'x', (Date.now() + 5000) + '.' + 'A'.repeat(43), null]) assert.ok(!(await server().loginVerify({ contact: 'ana@example.com', code: '123456', ticket: t })).ok);
  });
  await test('the answer looks the same for a member, for somebody new and for no address at all', async () => {
    const a = server(), all = []; for (const contact of ['ana@example.com', 'new@example.com', 'no address']) all.push(await a.loginStart(site, { contact }, '9.9.9.9'));
    for (const r of all) assert.deepStrictEqual([Object.keys(r), r.ok, r.ticket.length], [['ok', 'ticket'], true, 57]); assert.strictEqual(a.mail.length, 2);
  });
  console.log('sign-in: ' + passed + ' tests passed');
})();
