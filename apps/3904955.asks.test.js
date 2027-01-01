// Tests for apps/3904955.asks.js: a site asked for from outside, the newest code, and as whom what is closed is asked for. Run: node apps/3904955.asks.test.js
'use strict';
const assert = require('assert'), { EventEmitter } = require('events'), { fits } = require('../tools/standin'), { INCLUDE } = require('../ids');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const T0 = Date.parse('2026-12-31T20:00:00Z');
function world(answer, over = {}) {
  let t = T0; const asked = [], ask = (o, got) => { asked.push(o); const r = new EventEmitter(); r.setTimeout = () => r; r.destroy = e => r.emit('error', e); r.end = () => setImmediate(() => { const a = answer(o); if (a.error) return r.emit('error', Object.assign(new Error(a.error), { code: a.error })); const res = new EventEmitter(); Object.assign(res, { statusCode: a.status || 200, headers: a.headers || {}, socket: { getPeerCertificate: () => (a.until ? { valid_to: a.until } : {}) } }); got(res); res.emit('data', Buffer.from(a.text || '')); res.emit('end'); }); return r; };
  const PEOPLE = [{ id: 31, handle: 'Ada' }, { id: 32, handle: 'Ben' }, { id: 33, handle: 'Cy' }];
  const x = require('./3904955.asks')({ q: async (sql, a) => PEOPLE.map(u => ({ ...u, entity_in: 5, entity_out: u.id, entity_type: INCLUDE, intent_in: null, intent_out: null })).filter(fits(sql, a)).sort((p, q) => q.id - p.id), ids: async () => ({ keyforms: 70 }), members: async () => [5], ways: async id => ({ emails: id === 31 ? ['ada@example.com'] : [], phones: [] }), spaces: async me => ({ boss: me.id === 32, in: new Map(me.id === 33 ? [[1, 'member']] : []) }), as: async id => ({ id, handle: PEOPLE.find(u => u.id === id).handle, admin: id === 32 }), repo: 'them/it', now: () => t, ask, ...over });
  return { x, asked, later: ms => { t += ms; } };
}
(async () => {
  await test('an address that answers says for how long its certificate holds, and is asked once in five minutes', async () => {
    const w = world(() => ({ status: 200, text: 'ok', until: 'Mar  1 20:00:00 2027 GMT' })); assert.deepStrictEqual(await w.x.outside('mench.test'), { ok: true, status: 200, why: '', days: 60 }); await w.x.outside('mench.test'); assert.strictEqual(w.asked.length, 1); w.later(300001); await w.x.outside('mench.test'); assert.strictEqual(w.asked.length, 2); assert.deepStrictEqual([w.asked[0].host, w.asked[0].path, w.asked[0].servername], ['mench.test', '/healthz', 'mench.test']);
    assert.deepStrictEqual(await world(() => ({ error: 'ENOTFOUND' })).x.outside('gone.test'), { ok: false, status: 0, why: 'ENOTFOUND', days: null }); assert.strictEqual((await world(() => ({ status: 503 })).x.outside('a.test')).ok, false); assert.strictEqual((await world(() => ({ status: 301 })).x.outside('www.a.test')).ok, true, 'one that leads on is there');
  });
  await test('the last changes of the code are what GitHub says, and nothing where it says something else', async () => {
    const w = world(() => ({ text: JSON.stringify([{ sha: 'abc', commit: { committer: { date: '2026-12-31T19:00:00Z' } } }]) })); assert.deepStrictEqual(await w.x.newest(), [{ sha: 'abc', at: T0 - 3600000 }]); assert.strictEqual(w.asked[0].path, '/repos/them/it/commits?sha=main&per_page=40'); assert.strictEqual(await world(() => ({ status: 403, text: 'rate limit' })).x.newest(), null); assert.strictEqual(await world(() => ({ status: 403, text: '{"message":"rate limit"}' })).x.newest(), null);
  });
  await test('whoever is asked as is in no space and administers nothing, and those who can be reached are known by how', async () => {
    assert.strictEqual((await world(() => ({})).x.outsider()).handle, 'Ada', 'Cy is in a space, Ben administers the site'); assert.deepStrictEqual(await world(() => ({})).x.reachable(), [{ handle: 'Ada', ways: ['ada@example.com'] }]); assert.strictEqual(await world(() => ({}), { spaces: async () => ({ boss: true, in: new Map() }) }).x.outsider(), null);
  });
  console.log('what the cases ask of the world: ' + passed + ' tests passed');
})();
