// Tests for apps/4269.js: a sign-in code, what a deploy between asking for it and typing it does, and how often one may be asked for. Run: node apps/4269.test.js
'use strict';
const assert = require('assert'), crypto = require('crypto'), fs = require('fs'), path = require('path'), { fits, writes } = require('../tools/standin'), { INCLUDE, PIN_ENTITY } = require('../ids');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.stack); process.exitCode = 1; } };
const key = crypto.randomBytes(32), EMAIL = 3288, PHONE = 4783, site = { id: 1, name: 'Mench', handle: 'MENCH' }, known = id => ({ headers: { cookie: 'mench_known=' + id } });
const MEMBERS = [{ id: 7, field: EMAIL, text: 'ana@example.com' }, { id: 8, field: EMAIL, text: 'ben@example.com' }];
// one server: every one of them has the site key, and a memory of its own. mail: what it would have emailed
function server(mail = [], q = async () => [], more = {}) {
  return { mail, ...require('./4269')({ ACTIVE: 1, ADMINS: new Set(), ANIMALS: 2, DEV: false, EMAIL, GUEST: 3, HOME: { id: 1 }, LEGEND: {}, PHONE, UNTIL_BACK: 4, ENTITY_KIND: 5, beat: {}, contactOf: async id => MEMBERS.find(m => m.id === id).text,
    findMember: async t => MEMBERS.find(m => m.text === String(t).trim().toLowerCase()) || null, freeHandle: async () => 'x', adminsOnMench: async () => [], legend: async () => ({ codeSeconds: 600, words: {} }), memberBy: async () => null, members: async () => [1], oneLine: (t, most) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, most),
    pool: null, q, quiet: String, sendEmail: async (to, subject, text) => { mail.push({ to, text }); }, sendText: async (to, text) => { mail.push({ to, text }); }, log: () => {},
    session: { begin: async (id, s) => 'mench_session=' + id + ' on ' + s.id, known: async id => 'mench_known=' + id, knows: async (req, id) => !!req && req.headers.cookie === 'mench_known=' + id, everywhere: async () => true },
    sign: async t => crypto.createHmac('sha256', key).update(t).digest('base64url'), social: {}, textsVia: async () => null, first: { nobody: async () => false, joins: async () => {} }, reach: { textFails: async () => false, never: async () => '', textHeld: async () => false, wentOut: async () => {} }, ...more }) };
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
  await test('a new Mench nobody has joined has nothing to send a code with: the code is said in the log of its server, and the page is told so', async () => {
    const said = [], a = server([], undefined, { first: { nobody: async () => true }, log: l => said.push(l) }), r = await ask(a, 'new@example.com'), c = /join it with: (\d{6})$/.exec(said.join('\n'))[1];
    assert.deepStrictEqual([r.ok, r.log, a.mail.length], [true, true, 0]); assert.ok(!JSON.stringify(r).includes(c), 'the page is not told the code itself'); const got = await enter(a, 'new@example.com', c, r.ticket); assert.ok(got.ok && got.fresh);
    const b = server([], undefined, { log: l => said.push(l) }), n = said.length, x = await ask(b, 'new@example.com'); assert.deepStrictEqual([x.log, b.mail.length, said.slice(n).some(l => /\d{6}/.test(l))], [undefined, 1, false], 'and once somebody has joined, every code goes to whoever asked for it');
  });
  await test('somebody is given an account by whoever runs their space: what is typed is read as a sign-in reads it, and nobody is given a second one', async () => {
    const at = (has = {}) => { const wrote = [], run = async (sql, args = []) => { const c = writes(sql, args, x => { wrote.push([Number(x.by), Number(x.type), Number(x.entity_in) || 0, Number(x.entity_out) || 0, x.value ?? null]); return 500 + wrote.length; }); return c || (/ORDER BY random/.test(sql) ? [{ cover: 'far fa-deer' }] : []); };
      return { wrote, run, s: server([], run, { memberBy: async (q, field, text) => has[text] || null, freeHandle: async () => 'MariaLopez' }) }; }, on = at({ 'ben@example.com': 8, '+16045550199': 9 });
    assert.deepStrictEqual(await on.s.newcomer({ name: ' Maria  Lopez ', email: ' Maria@Example.com', phone: '(604) 555-0123' }), { name: 'Maria Lopez', contacts: [[EMAIL, 'maria@example.com'], [PHONE, '+16045550123']], has: [] });
    assert.deepStrictEqual((await on.s.newcomer({ name: 'Ben', email: 'BEN@example.com' })).has, [{ id: 8, field: EMAIL, text: 'ben@example.com' }]); assert.deepStrictEqual((await on.s.newcomer({ name: 'Ben', email: 'ben@example.com', phone: '604 555 0199' })).has.map(x => x.id), [8, 9]);
    for (const [typed, no] of [[{ name: 'M', email: 'm@example.com' }, /Enter their name/], [{ name: 'Maria' }, /Enter an email address or a phone number/], [{ name: 'Maria', email: 'maria' }, /maria is not an email address/], [{ name: 'Maria', email: 'maria@example.com', phone: '555 0123' }, /555 0123 is not a phone number/]]) await assert.rejects(on.s.newcomer(typed), no);
    const made = await on.s.account(on.run, { id: 1 }, { name: 'Maria Lopez', contacts: [[EMAIL, 'maria@example.com'], [PHONE, '+16045550123']], by: 7 }); assert.strictEqual(made.handle, 'MariaLopez');
    assert.deepStrictEqual(on.wrote.map(w => w[0]), [7, 7, 7, 7], 'written by whoever made it'); assert.match(on.wrote[0][4], /^@MariaLopez\nfar fa-deer\nMaria Lopez$/); assert.deepStrictEqual(on.wrote.slice(1).map(w => [w[2], w[3], w[4]]), [[EMAIL, made.id, 'maria@example.com'], [PHONE, made.id, '+16045550123'], [1, made.id, null]]);
    { const one = at(), run = async (sql, args) => (/^SELECT version FROM mench\.active_entities/.test(sql) ? [{ version: 99 }] : one.run(sql, args)), was = await one.s.account(run, { id: 1 }, { name: 'Maria Lopez', contacts: [[EMAIL, 'maria@example.com']], by: 7, is: 77 }); assert.deepStrictEqual([was, [one.wrote[0][0], one.wrote[0][2]], one.wrote.slice(1).map(w => w[3])], [{ id: 77, handle: 'MariaLopez' }, [7, 77], [77, 77]], 'on the entity they are already, where they are somebody\'s lead'); }
    const two = at({ 'ben@example.com': 8 }); await assert.rejects(two.s.account(two.run, { id: 1 }, { name: 'Ben', contacts: [[EMAIL, 'ben@example.com']], by: 7 }), /already registered/); assert.deepStrictEqual(two.wrote, []);
  });
  await test('the answer looks the same for a member, for somebody new and for no address at all', async () => {
    const a = server(), all = []; for (const contact of ['ana@example.com', 'new@example.com', 'no address']) all.push(await ask(a, contact, '9.9.9.9'));
    for (const r of all) assert.deepStrictEqual([Object.keys(r), r.ok, r.ticket.length], [['ok', 'ticket'], true, 57]); assert.strictEqual(a.mail.length, 2);
  });
  await test('a text goes to somebody new in any country, a few an hour; and where Mench says so, to the countries it lists alone, and never to a number that begins as it says', async () => {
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
  await test('a site chooses which app opens as somebody signs in, of those that stand under that field; one that chose none, or something else, opens none', async () => {
    const TASKS = 61, MESSAGES = 62, links = (shown, chose) => [...shown.map(u => ({ type: INCLUDE, entity_in: 60, entity_out: u })), ...chose.map(([s, app, type = INCLUDE]) => ({ type, entity_in: app, entity_out: s }))];
    const on = (site, all, field = true) => server([], async (sql, args = []) => (/AS live/.test(sql) ? (field && args[0].includes('@opensaftersignin') ? [{ id: '60', born: 'opensaftersignin', live: true }] : []) : all.filter(fits(sql, args, 'l')).map(l => (/AS born/.test(sql) ? { id: String(l.entity_out), born: { [TASKS]: 'Tasks', [MESSAGES]: 'Messages' }[l.entity_out] } : { id: String(l.entity_in) })))).opensOn({ id: site });
    assert.strictEqual(await on(70, links([TASKS], [[70, TASKS]]), false), '', 'before the field is there, none does');
    const all = links([TASKS, MESSAGES], [[71, TASKS], [72, MESSAGES, PIN_ENTITY], [73, 63]]); assert.deepStrictEqual(await Promise.all([71, 72, 73, 74].map(s => on(s, all))), ['tasks', 'messages', '', ''], 'by the name it was born with');
    assert.strictEqual(await on(75, links([MESSAGES], [[75, TASKS]])), '', 'an app taken out of the choices opens no more');
  });
  await test('once signed in, the page they were on their way to opens; then the app of the site; then what its agent said; and else their own page. So for somebody new, who begins at First Steps where there is none of these', () => {
    const page = fs.readFileSync(path.join(__dirname, '4269.page.js'), 'utf8'), part = (from, to) => page.slice(page.indexOf(from), page.indexOf(to, page.indexOf(from))), came = (next, opens, welcomed) => { let to = '';
      new Function('onward', 'go', 'ME', 'SITE', 'viewOf', 'APP_VIEWS', 'urlOf', 'sessionStorage', 'late', part('  const opensNow = ', '\n') + part('  const arrived = ', '\n') + ' arrived();')(() => next, x => { to = x; }, { handle: 'Ann', welcomed }, { opens }, b => ({ tasks: 'tasks' })[b] || '', { tasks: 1 }, v => '/' + v, { getItem: () => null }, () => {}); return to; };
    assert.deepStrictEqual([came('/listings', 'tasks', '/messages/@Genie'), came('', 'tasks', '/messages/@Genie'), came('', '', '/messages/@Genie'), came('', 'gone', ''), came('', undefined, '')], ['/listings', '/tasks', '/messages/@Genie', '/@Ann', '/@Ann']);
    assert.ok(page.includes("if (onward() || opensNow() || (ME && ME.welcomed)) arrived(); else go(urlOf('firststeps'));"));
  });
  console.log('sign-in: ' + passed + ' tests passed');
})();
