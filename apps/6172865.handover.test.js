// What a server knows that Mench does not hold, handed to the next one (apps/6172865.handover.js). Run: node --test apps/6172865.handover.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), crypto = require('node:crypto'), http = require('node:http');
const key = crypto.randomBytes(32), sign = async t => crypto.createHmac('sha256', key).update(t).digest('base64url');
// a server of its own: the module and the counters as a process that has just begun has them
const server = () => { for (const f of ['./6172865.handover', '../often']) delete require.cache[require.resolve(f)]; return { handover: require('./6172865.handover'), often: require('../often') }; };
const HOUR = 3600000, ONE = ['keys'];

test('what somebody did in the last hour counts on the next server too, and no longer than the hour', () => {
  let t = 10 * HOUR; const a = server(), now = () => t, mk = s => ({ intents: s.often(() => 3, { now }), codes: s.often(Infinity, { now }), other: s.often(Infinity, { now }) }), one = mk(a);
  one.intents(7); t += HOUR / 2; one.intents(7); one.codes('from here'); one.other('from here');
  const said = JSON.parse(JSON.stringify(a.handover.give())), b = server(), two = mk(b); two.intents(7);
  assert.deepStrictEqual(b.handover.take(said), ['this hour']);
  assert.strictEqual(two.intents.did(7).length, 3); assert.strictEqual(two.intents(7), false, 'the limit is the same one'); assert.strictEqual(two.intents(8), true);
  assert.deepStrictEqual([two.codes.did('from here').length, two.other.did('from here').length], [1, 1], 'two that are written alike are told apart');
  t += HOUR / 2; assert.strictEqual(two.intents.did(7).length, 2, 'the first is an hour ago'); assert.strictEqual(two.intents(7), true);
});
test('a map goes over, and what the new server knows itself stands', () => {
  const a = server(), was = a.handover.map('keys', new Map([['11', 5], ['12', 6]])); assert.ok(was instanceof Map);
  const said = JSON.parse(JSON.stringify(a.handover.give())), b = server(), is = b.handover.map('keys', new Map([['12', 9]])); b.handover.map('nobody gave this', new Map());
  assert.deepStrictEqual(b.handover.take(said), ONE, 'what held nothing is not said to be taken over'); assert.deepStrictEqual([...is], [['12', 9], ['11', 5]]);
  b.handover.keeps('one that stumbles', { give: () => 1, take: () => { throw new Error('no'); } }); const err = console.error; console.error = () => {}; assert.deepStrictEqual(b.handover.take({ 'one that stumbles': 1 }), []); console.error = err;
  assert.deepStrictEqual([b.handover.take(null), b.handover.take({}), b.handover.take({ 'something else': [1] })], [[], [], []]);
});
test('only who holds the site key is given anything, and only for a minute', async () => {
  const { handover } = server(), t = Date.now(), w = await handover.word(sign, t);
  assert.deepStrictEqual([await handover.holds(w, sign, t), await handover.holds(w, sign, t + 59000), await handover.holds(w, sign, t + 61000), await handover.holds(w, async x => (await sign(x)).split('').reverse().join(''), t)], [true, true, false, false]);
  assert.deepStrictEqual(await Promise.all([undefined, '', t + '.' + 'x'.repeat(43), String(t), w + 'x'].map(x => handover.holds(x, sign, t))), [false, false, false, false, false]);
});
test('asked over the wire, as a server that starts does', async t => {
  const a = server(), old = a.handover; old.map('keys', new Map([['11', 5]]));
  const web = http.createServer(async (req, res) => { const ok = await old.holds(req.headers[old.HEADER], sign); res.writeHead(ok ? 200 : 404).end(ok ? JSON.stringify(old.give()) : '{}'); });
  t.after(() => web.close());
  await new Promise(done => web.listen(0, '127.0.0.1', () => done(null))); const at = 'http://127.0.0.1:' + /** @type {any} */ (web.address()).port + '/api/handover';
  const b = server(), is = b.handover.map('keys', new Map());
  assert.deepStrictEqual(await b.handover.ask(at, async () => 'x'.repeat(43)), [], 'a word signed with another key opens nothing'); assert.strictEqual(is.size, 0);
  assert.deepStrictEqual(await b.handover.ask(at, sign), ONE); assert.strictEqual(is.get('11'), 5);
  await new Promise(done => { web.close(done); web.closeAllConnections(); }); await assert.rejects(b.handover.ask(at, sign), 'the server before is gone: whoever asks says so, and goes on');
});
