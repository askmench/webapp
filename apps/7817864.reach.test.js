// Tests for apps/7817864.reach.js: who may still be written to, and what became of what was sent. Run: node apps/7817864.reach.test.js
'use strict';
const assert = require('assert'), { fits, writes } = require('../tools/standin'), crypto = require('crypto');
const sitekey = require('../sitekey'), mail = require('./7817864');
require('../skills').stub();
const T = { EmailStopped: 11, EmailBounced: 12, EmailReported: 13, TextStopped: 14, SignInText: 15, LoginCode: 16, TwilioReason: 17, TextArrived: 18, SentToMember: 19, EmailsYouGet: 20, AWS: 30, twilio: 31 }, HOME = 2, REMOVAL = 44395, { INCLUDE, LISTED_INTENT: LISTED } = require('../ids');
const KINDS = [{ key: 'messages', id: 21, name: 'Messages', about: 'Someone <wrote> to you' }, { key: 'loops', id: 22, name: 'Loops', about: '' }, { key: 'alerts', id: 23, name: 'Alerts', about: '' }];
// a Mench of links alone, as this file asks it: an interaction with `replaces` takes the link it names away
function make({ members = {} } = {}) {
  const L = { links: [], n: 100, log: [] };
  const run = async (sql, a = []) => {
    const wrote = writes(sql, a, c => { if (c.type === REMOVAL) L.links = L.links.filter(l => l.id !== c.replaces); else L.links.push({ id: ++L.n, creator: c.by, entity_in: null, entity_out: null, intent_in: null, num: null, value: null, ...c }); return L.n; }); if (wrote) return wrote;
    if (/GROUP BY 1/.test(sql)) { const m = new Map(); for (const l of L.links.filter(fits(sql, a))) m.set(l.value, (m.get(l.value) || 0) + 1); return [...m].map(([value, n]) => ({ value, n })); }
    if (/interval '1 day'/.test(sql)) return [{ n: L.links.filter(fits(sql.replace(/ AND \(?c\.time > .*$/, ''), a)).length }];
    const sent = /^SELECT count\(\*\)::int AS n FROM mench\.interactions c WHERE c\.entity_type = (\d+) AND c\.time/.exec(sql); if (sent) return [{ n: L.links.filter(l => l.type === Number(sent[1])).length }];      // (how many of a kind went out)
    if (/count\(\*\)/.test(sql)) { const n = L.links.filter(l => l.entity_in === a[0]).length; return [{ n, late: n }]; }
    if (/^(BEGIN|COMMIT|ROLLBACK|SELECT pg_advisory)/.test(sql) || /FROM mench\.active_(entities|intents)/.test(sql)) return [];
    if (/ AS what, /.test(sql)) { const stopped = Number(/ AND l\.entity_in = (\d+)/.exec(sql)[1]); return L.links.filter(l => (l.type === INCLUDE ? l.entity_in === stopped && a[0].includes(l.entity_out) : l.type === LISTED && l.entity_out === stopped && a[1].includes(l.entity_in))).map(l => ({ id: l.id, who: l.type === INCLUDE ? l.entity_out : l.entity_in, what: l.type === INCLUDE ? l.num : null, intent: l.intent_in })); }
    const rows = L.links.filter(fits(sql, a)); return / DESC/.test(sql) ? rows.reverse() : rows;
  };
  const pool = { connect: async () => ({ query: async (s, a) => ({ rows: await run(s, a) }), release() {} }) }, key = Buffer.alloc(32, 7);
  const reach = require('./7817864.reach')({ q: run, pool, keys: async () => ({ index: key }), sitekey, sign: async t => crypto.createHmac('sha256', key).update(t).digest('base64url'), home: HOME, menu: async () => KINDS,
    born: { idsOf: async (q, hs) => Object.fromEntries(hs.map(h => [h.toLowerCase(), T[h]])), idOf: async (q, h) => T[h] }, memberBy: async (field, text) => members[text] || null, log: l => L.log.push(l) });
  return { L, reach };
}
let n = 0; const test = async (name, fn) => { try { await fn(); n++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.message)); process.exitCode = 1; } };
const on = async (r, id) => (await r.chosen(id)).kinds.filter(k => k.on).map(k => k.key).join(' ');

(async () => {
  await test('one kind of email stopped and wanted again, written by the member', async () => {
    const { L, reach } = make();
    assert.strictEqual(await reach.held(5, 'loops'), '');
    await reach.choose(5, 'loops', false); await reach.choose(5, 'loops', false);
    assert.deepStrictEqual(L.links.map(l => [l.creator, l.type, l.entity_in, l.entity_out, l.num]), [[5, INCLUDE, T.EmailStopped, 5, 22]], 'it is written once');
    assert.strictEqual(await reach.held(5, 'loops'), 'kind'); assert.strictEqual(await reach.held(5, 'messages'), ''); assert.strictEqual(await reach.held(6, 'loops'), '');
    await reach.choose(5, 'loops', true); assert.strictEqual(await reach.held(5, 'loops'), ''); assert.strictEqual(L.links.length, 0);
  });
  await test('what went out is kept: to whom, which it was, and nothing of what it said', async () => {
    const { L, reach } = make(), { SENT_EMAIL, SENT_SMS } = require('../ids');
    await reach.wentOut(5, 'email', 'loops'); await reach.wentOut(5, 'text', 'LoginCode'); await reach.wentOut(0, 'email', 'LoginCode'); await reach.wentOut(5, 'email', 'NothingOfTheKind');
    assert.deepStrictEqual(L.links.map(l => [l.creator, l.type, l.entity_in, l.entity_out, l.intent_in, l.num, l.value]), [[HOME, SENT_EMAIL, 5, 22, null, null, null], [HOME, SENT_SMS, 5, T.LoginCode, null, null, null], [HOME, SENT_EMAIL, HOME, T.LoginCode, null, null, null]], 'and one to nobody yet is at the site');
    assert.deepStrictEqual([await reach.wentToday(5, 'text', 'LoginCode'), await reach.wentToday(5, 'email', 'LoginCode'), await reach.wentToday(6, 'text', 'LoginCode')], [1, 0, 0], 'how many of a kind somebody got within a day');
    const quiet = make(); quiet.L.links.push = () => { throw new Error('Mench is full'); }; await quiet.reach.wentOut(5, 'email', 'loops'); assert.match(quiet.L.log[0], /not kept: Mench is full/, 'nothing that was sent fails with it');
  });
  await test('one loop, or one list, stopped by itself', async () => {
    const { L, reach } = make(); await reach.choose(5, 'i77', false); await reach.choose(5, 'e88', false);
    assert.deepStrictEqual(L.links.map(l => [l.type, l.entity_in, l.entity_out, l.intent_in || l.num]), [[LISTED, 5, T.EmailStopped, 77], [INCLUDE, T.EmailStopped, 5, 88]]);
    assert.strictEqual(await reach.held(5, 'loops', 'i77'), 'one'); assert.strictEqual(await reach.held(5, 'loops', 'i78'), ''); assert.strictEqual(await reach.held(5, 'loops', 'e88'), 'one');
    assert.strictEqual(await on(reach, 5), 'messages loops alerts');
  });
  await test('every email stopped; one of them wanted again leaves the others stopped; every email again', async () => {
    const { reach } = make(); await reach.choose(5, 'all', false);
    assert.strictEqual(await reach.held(5, 'alerts'), 'all'); assert.strictEqual(await on(reach, 5), '');
    await reach.choose(5, 'loops', true); assert.strictEqual(await on(reach, 5), 'loops'); assert.strictEqual(await reach.held(5, 'messages'), 'kind');
    await reach.choose(5, 'all', true); assert.strictEqual(await on(reach, 5), 'messages loops alerts');
  });
  await test('what is not a choice changes nothing, and a link cannot fill Mench', async () => {
    const { L, reach } = make(); for (const w of ['', 'signin', '../x', 'n', 'nx1', 'EmailsYouGet']) await reach.choose(5, w, false); assert.strictEqual(L.links.length, 0);
    for (let i = 0; i < 90; i++) await reach.choose(5, 'loops', i % 2 === 1); assert.ok(L.n - 100 <= 40, 'it can be turned as often as somebody likes');
  });
  await test('the address in an email is signed: only as it was sent does it open anything', async () => {
    const { reach } = make(), t = await reach.token(5, 'loops', 'i77');
    assert.deepStrictEqual(await reach.read(t), { id: 5, kind: 'loops', one: 'i77' }); assert.deepStrictEqual(await reach.read(await reach.token(5, 'messages')), { id: 5, kind: 'messages', one: '' });
    for (const bad of [t.replace(/^5/, '6'), t.replace('loops', 'alerts'), t.replace('i77', 'i78'), t.slice(0, -1), t + 'x', '', null]) assert.strictEqual(await reach.read(bad), null, String(bad));
  });
  await test('the page stops the email when a person opens it, never when it is asked for', async () => {
    const { L, reach } = make(), link = { id: 5, kind: 'messages', one: '' }, site = { name: 'Mench <b>' };
    const first = await reach.page(site, link, { fresh: true }); assert.ok(first.includes('<script>') && first.includes('Stop them') && !first.includes('Done.')); assert.strictEqual(L.links.length, 0);
    assert.ok(!first.includes('Mench <b>') && first.includes('Someone &lt;wrote&gt; to you'), 'a name is written as text');
    await reach.choose(5, 'messages', false); const then = await reach.page(site, link, { fresh: true }); assert.ok(then.includes('Done.') && then.includes('Get them again') && !then.includes('<script>'));
    assert.ok(!(await reach.page(site, { id: 5, kind: 'every', one: '' })).includes('class="say"'), 'from Notifications no one email is asked about');
  });
  await test('an address that bounced or reported us is written once, for whoever holds it, and is written to no more', async () => {
    const { L, reach } = make({ members: { 'a@example.com': 5 } });
    assert.deepStrictEqual(await reach.returned([{ address: 'A@Example.com', why: 'bounced' }, { address: 'a@example.com', why: 'bounced' }, { address: 'b@example.com', why: 'reported' }, { address: 'nonsense', why: 'bounced' }]), { bounced: 1, reported: 1 });
    assert.deepStrictEqual(L.links.map(l => [l.creator, l.type, l.entity_in, l.entity_out, l.value]), [[T.AWS, INCLUDE, T.EmailBounced, 5, 'a@example.com'], [T.AWS, INCLUDE, T.EmailReported, HOME, 'b@example.com']]);
    assert.deepStrictEqual(await reach.returned([{ address: 'a@example.com', why: 'bounced' }]), { bounced: 0, reported: 0 });
    assert.deepStrictEqual([await reach.never('a@example.com'), await reach.never('b@example.com'), await reach.never('c@example.com')], ['bounced', 'reported', '']);
  });
  await test('STOP and START, in any capitals, and nothing that only holds the word', async () => {
    const { L, reach } = make(), tel = '+16475550111';
    for (const w of ['stop by at noon', 'please stop texting', 'START the dishwasher', 'yes']) await reach.textSaid(9, tel, w); assert.strictEqual(L.links.length, 0);
    await reach.textSaid(9, tel, ' Stop. '); await reach.textSaid(9, tel, 'STOP'); assert.deepStrictEqual(L.links.map(l => [l.creator, l.entity_in, l.entity_out, l.value]), [[T.twilio, T.TextStopped, 9, tel]]);
    assert.strictEqual(await reach.textHeld(9, tel), true); assert.strictEqual(await reach.textHeld(10, tel), false, 'another account of ours was not told to stop');
    await reach.textSaid(9, tel, 'unstop'); assert.strictEqual(await reach.textHeld(9, tel), false);
  });
  await test('what became of a text: once, when it is settled, whether it arrived and why not each by itself, with no number in its words', async () => {
    const { L, reach } = make({ members: { '+16475550111': 5 } }), BECAME = require('../named')({ arrived: 'TextArrived', lost: 'TextDidNotArrive' }), of = list => L.links.filter(l => l.entity_in === list), fate = (sid, to, status, code, signin = true) => reach.textFate(9, { sid, to: '+164755501' + to, status, code, signin });
    assert.strictEqual(await fate('SM1', 11, 'sent'), ''); assert.strictEqual(L.links.length, 0);
    assert.deepStrictEqual([await fate('SM1', 11, 'delivered'), await fate('SM1', 11, 'delivered'), await fate('SM2', 22, 'undelivered', '30005'), await fate('SM3', 33, 'failed', 21610)], ['arrived', '', 'lost', 'lost']);
    assert.deepStrictEqual(of(T.SignInText).map(l => [l.creator, l.entity_out, l.value]), [[T.twilio, 5, BECAME.arrived], [T.twilio, HOME, BECAME.lost], [T.twilio, HOME, BECAME.lost]]); assert.deepStrictEqual(of(T.TwilioReason).map(l => [l.entity_out, l.value, l.num]), [[HOME, '30005', of(T.SignInText)[1].num], [HOME, '21610', of(T.SignInText)[2].num]]);
    assert.strictEqual(await reach.textHeld(9, '+16475550133'), true, 'Twilio says it answered STOP');
    assert.deepStrictEqual([await reach.textFails('+16475550111'), await reach.textFails('+16475550122'), await reach.textFails('+16475550199')], [false, true, false]);
    // one that held no code is kept with what it was sent for, and heard for STOP all the same. What was said before in Twilio's own word is still read
    const before = L.links.length; assert.strictEqual(await fate('SM4', 44, 'undelivered', '30006', false), 'lost'); assert.strictEqual(L.links.length, before); assert.strictEqual(await fate('SM5', 55, 'failed', '21610', false), 'lost'); assert.strictEqual(await reach.textHeld(9, '+16475550155'), true);
    L.links.push({ id: ++L.n, type: INCLUDE, creator: T.twilio, entity_in: T.SignInText, entity_out: 5, num: 1, value: 'delivered' }, { id: ++L.n, type: LISTED, creator: T.twilio, entity_in: 5, entity_out: T.TextArrived, intent_in: 70, num: 60 }, { id: ++L.n, type: LISTED, creator: T.twilio, entity_in: 6, entity_out: T.TwilioReason, intent_in: 70, num: 60, value: '30005' });
    assert.deepStrictEqual(await reach.texts(), { arrived: 3, lost: 3, why: 'Nobody has that number, Twilio error 30005', stopped: 2, stoppedLately: 2 });
    assert.ok(!L.log.some(l => /\+1647/.test(l)), 'the log holds a phone number');
  });
  await test('what went out in so many days is counted: what went to one person by each way, and what went to the people of a list, a text that did not arrive among them', async () => {
    const { L, reach } = make(), named = require('../named'), { births } = require('./7748583'), WAY = named(births('SendToListWays')), NOT = named(births('NotReached')), was = L.links.push.bind(L.links);
    await reach.wentOut(5, 'email', 'loops'); await reach.wentOut(5, 'email', 'LoginCode'); await reach.wentOut(0, 'text', 'LoginCode');
    for (const value of [WAY.email, WAY.email, WAY.text, NOT.lost, NOT.stopped, NOT.nomail]) was({ id: ++L.n, type: LISTED, creator: 7, entity_in: 5, entity_out: T.SentToMember, intent_in: 70, num: 60, value });
    assert.deepStrictEqual(await reach.went(7), { emails: 4, texts: 3 });      // (whoever was left out, for having stopped them or for an address that takes no mail, was sent nothing)
    // over how many days is said to the database, and where nothing is said it is as many as Mench says
    const days = async fn => { const seen = []; const mench = require('../interactions'), links = mench.links, inter = mench.interactions; mench.links = (q, w, ...x) => { seen.push(w.if || x[0]); return links(q, w, ...x); }; mench.interactions = (q, w, ...x) => { seen.push(w.if); return inter(q, w, ...x); }; try { await fn(); } finally { mench.links = links; mench.interactions = inter; } return [...new Set(seen.filter(Boolean).map(t => (/interval '24 hours' \* (\d+)/.exec(t) || [])[1]).filter(Boolean))]; };
    assert.deepStrictEqual([await days(() => reach.went(7)), await days(() => reach.tally(7)), await days(() => reach.texts(7)), await days(() => reach.tally())], [['7'], ['7'], ['7'], ['30']]);
  });
  await test('an email says how it is stopped, at its foot and to the mail service', () => {
    const m = mail.stoppable({ text: 'Hello', html: '<div>Hello</div>', link: 'https://mench.com/api/stop/5.loops.0.x' });
    assert.ok(m.text.endsWith('https://mench.com/api/stop/5.loops.0.x') && m.html.includes('href="https://mench.com/api/stop/5.loops.0.x"') && m.html.startsWith('<div>Hello</div>'));
    assert.deepStrictEqual(m.headers, [{ Name: 'List-Unsubscribe', Value: '<https://mench.com/api/stop/5.loops.0.x>' }, { Name: 'List-Unsubscribe-Post', Value: 'List-Unsubscribe=One-Click' }]);
    assert.strictEqual(mail.stoppable({ text: 'a', html: '', link: 'x' }).html, '');
  });
  await test('every email but a sign-in code goes out through the one place that asks first', () => {
    const fs = require('fs'), path = require('path'), at = [];
    for (const dir of ['', 'apps/']) for (const f of fs.readdirSync(path.join(__dirname, '..', dir || '.'))) if (/\.js$/.test(f) && !/\.test\.js$/.test(f)) for (const l of fs.readFileSync(path.join(__dirname, '..', dir, f), 'utf8').split('\n')) if (/\b(sendEmail|emailFor)\(/.test(l) && !/^\s*(async function|\/\/)/.test(l)) at.push([dir + f, l.trim()]);
    // the one place (writeTo), a sign-in code, and Mench Tests telling who runs the site that something fails, which may have to go out when nothing can be read any more
    assert.deepStrictEqual(at.map(([f, l]) => f + ' ' + (/m\.headers/.test(l) ? 'can be stopped' : /withCode/.test(l) ? 'a code' : /await emailFor\(HOME\) : null/.test(l) ? 'read ahead' : l.slice(0, 90))).sort(), ['apps/4269.js a code', 'server.js can be stopped', 'server.js read ahead'], 'an email that cannot be stopped');
    const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'); assert.ok(/for \(const x of to\) \{ const m = mail\.stoppable\(\{ text, link: x\.stop \}\); await email\(x\.address, subject, m\.text, m\.html, m\.headers\)/.test(src), 'what Mench Tests tells can be stopped too');
  });
  console.log('reach: ' + n + ' tests passed');
})();
