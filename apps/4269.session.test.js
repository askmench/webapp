// Tests for apps/4269.session.js: who is signed in, on which site, and signing out of one site everywhere. Run: node apps/4269.session.test.js
'use strict';
const assert = require('assert'), crypto = require('crypto');
const Module = require('module'), load = Module._load; Module._load = function (name, ...rest) { return /^\.\.\/together$/.test(name) ? async (pool, work) => work(pool.run) : load.call(this, name, ...rest); };
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.stack); process.exitCode = 1; } };
const key = crypto.randomBytes(32), sign = async t => crypto.createHmac('sha256', key).update(t).digest('base64url'), HOME = { id: 2738 }, CAMP = { id: 555 }, DAY = 86400000;
// a Mench of links alone: what is written says when, on which site and what it takes the place of
function world({ field = 900, now = 1800000000000 } = {}) {
  const w = { now, links: [], interactions: 0 };
  const q = async (sql, args) => {
    if (/entity_in = c\.id|BORN|split_part/.test(sql)) return [['signedouteverywhere', field], ['logincookieexpirydays', 901]].filter(([h, id]) => id && args[0].includes('@' + h) ).map(([born, id]) => ({ born, id, live: true }));
    if (/SELECT value FROM/.test(sql)) return [{ value: '377' }];
    if (/mench\.append/.test(sql)) { const [domain, , , entity_in, entity_out, replaces] = args; w.links = w.links.filter(l => l.id !== replaces); w.links.push({ id: ++w.interactions, domain, entity_in, entity_out, time: new Date(w.now) }); return []; }
    if (/FROM mench\.active_links l JOIN/.test(sql)) return w.links.filter(l => l.entity_in === args[0] && l.entity_out === args[1]).sort((a, b) => b.id - a.id);
    if (/FROM mench\.active_entities/.test(sql)) return [7, 8].includes(Number(args[0])) ? [{ id: args[0], handle: 'M' + args[0], name: 'Member ' + args[0], cover: null }] : [];
    return [];
  };
  require('../born').forget && require('../born').forget();
  w.s = require('./4269.session')({ admins: new Set([8]), kept: q, q, pool: { run: q }, sign, now: () => w.now });
  w.browser = async (id, site) => { const set = await w.s.begin(id, site); return { headers: { cookie: 'other=1; ' + set.split(';')[0] + '; mench_known=' + (await w.s.known(id)).split(/[=;]/)[1] } }; };
  return w;
}

(async () => {
  await test('whoever signed in is known on that site for 377 days, and nobody is by a cookie that was changed or belongs to another site', async () => {
    const w = world(), set = await w.s.begin(7, HOME); assert.ok(/; HttpOnly; Secure; SameSite=Lax; Max-Age=32572800$/.test(set), set);
    const b = await w.browser(7, HOME); assert.deepStrictEqual(await w.s.who(b, HOME), { id: 7, handle: 'M7', name: 'Member 7', cover: '', admin: false }); assert.strictEqual((await w.s.who(await w.browser(8, HOME), HOME)).admin, true);
    assert.strictEqual(await w.s.who(b, CAMP), null, 'a session of one site is none on another'); for (const [a, c] of [['mench_session=7', 'mench_session=8'], ['.2738.', '.555.']]) assert.strictEqual(await w.s.who({ headers: { cookie: b.headers.cookie.replace(a, c) } }, a.includes('.') ? CAMP : HOME), null);
    for (const cookie of ['', 'mench_session=', 'mench_session=7.9999999999999.x', undefined]) assert.strictEqual(await w.s.who({ headers: { cookie } }, HOME), null);
    w.now += 377 * DAY - 1; assert.ok(await w.s.who(b, HOME)); w.now += 2; assert.strictEqual(await w.s.who(b, HOME), null, 'over');
  });
  await test('a session from before it said when and where it began goes on, on whichever site its browser keeps it for', async () => {
    const w = world(), body = '7.' + (w.now + 300 * DAY), old = { headers: { cookie: 'mench_session=' + body + '.' + await sign(body) } };
    assert.strictEqual((await w.s.who(old, HOME)).id, 7); assert.strictEqual((await w.s.who(old, CAMP)).id, 7); await w.s.everywhere(HOME, { id: 7 }); assert.strictEqual(await w.s.who(old, HOME), null, 'it began 77 days ago'); assert.ok(await w.s.who(old, CAMP));
  });
  await test('signing out everywhere ends every session of that member on that site, and nothing else', async () => {
    const w = world(), phone = await w.browser(7, HOME), work = await w.browser(7, HOME), camp = await w.browser(7, CAMP), ben = await w.browser(8, HOME);
    w.now += 5000; assert.strictEqual(await w.s.everywhere(HOME, { id: 7 }), true); w.now += 1000;
    assert.deepStrictEqual([await w.s.who(phone, HOME), await w.s.who(work, HOME)], [null, null]); assert.ok(await w.s.who(camp, CAMP), 'the other site goes on'); assert.ok(await w.s.who(ben, HOME), 'and so does everybody else');
    const again = await w.browser(7, HOME); assert.ok(await w.s.who(again, HOME), 'signed in again since'); assert.strictEqual(await w.s.who(phone, HOME), null);
    w.now += 5000; await w.s.everywhere(CAMP, { id: 7 }); await w.s.everywhere(HOME, { id: 7 }); w.now += 1; assert.deepStrictEqual([await w.s.who(again, HOME), await w.s.who(camp, CAMP)], [null, null]); assert.deepStrictEqual(w.links.map(l => l.domain).sort((a, b) => a - b), [555, 2738], 'one link for each site');
    assert.strictEqual(await w.s.over(7, HOME, w.now - 10000), true); assert.strictEqual(await w.s.over(7, HOME, w.now + 1), false);
  });
  await test('a browser somebody signed in from before is known for them alone, and that opens nothing', async () => {
    const w = world(), b = await w.browser(7, HOME); assert.deepStrictEqual([await w.s.knows(b, 7), await w.s.knows(b, 8), await w.s.knows(undefined, 7), await w.s.knows({ headers: {} }, 7)], [true, false, false, false]);
    const only = { headers: { cookie: b.headers.cookie.replace(/mench_session=[^;]*; /, '') } }; assert.strictEqual(await w.s.knows(only, 7), true); assert.strictEqual(await w.s.who(only, HOME), null); assert.strictEqual(await w.s.knows({ headers: { cookie: only.headers.cookie.replace('mench_known=7', 'mench_known=8') } }, 8), false);
  });
  await test('a page is told which sign-in it is for by a mark that is another for each, and that says nothing of the sign-in itself', async () => {
    const w = world(), one = await w.browser(7, HOME); w.now += 1000; const two = await w.browser(7, HOME), m = w.s.mark(one); assert.ok(/^[\w-]{16}$/.test(m), m); assert.deepStrictEqual([w.s.mark(one), w.s.mark(two) !== m, w.s.mark({ headers: {} }), w.s.mark(undefined)], [m, true, '', '']);
    assert.ok(!one.headers.cookie.includes(m)); assert.strictEqual(await w.s.who({ headers: { cookie: 'mench_session=' + m } }, HOME), null, 'it opens nothing');
  });
  await test('a Mench that does not hold the entity yet ends no session, and says so', async () => { const w = world({ field: 0 }), b = await w.browser(7, HOME); assert.strictEqual(await w.s.everywhere(HOME, { id: 7 }), false); assert.ok(await w.s.who(b, HOME)); });
  console.log('sessions: ' + passed + ' tests passed');
})();
