// Send to a List: who may, who is left out and why, and how a long list goes out (tolist.js). Run: node --test tolist.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { test } = require('node:test');
const make = require('./tolist'), mail = require('./mail');
const T = { senttolist: 1, senttomember: 2, pmsaddress: 3, emailbounced: 4, emailreported: 5 }, EMAIL = 3288, PHONE = 4783, OFF = 26583;

// A small ledger of links, and the few questions tolist.js asks of it
function world({ people = 5, keeps = true, way = '', email = async () => '', ...more } = {}) {
  const W = { links: [], n: 100, time: 0, mails: [], texts: [], gone: new Set(), held: new Map(), silent: new Set() };
  const add = o => { const l = { id: ++W.n, time: new Date(W.time), site: 9, ...o }; W.links.push(l); return l.id; };
  for (let i = 1; i <= people; i++) { add({ type: 4230, entity_in: EMAIL, entity_out: i, value: 'p' + i + '@x.org' }); if (i % 2) add({ type: 4230, entity_in: PHONE, entity_out: i, value: '+1604555' + (1000 + i) }); }
  const run = (sql, a = []) => {
    const L = W.links, count = (id, by) => ({ sent: L.filter(l => l.type === 2 && l.num === id && l.value === by).length, n: L.filter(l => l.type === 2 && l.num === id && l.value !== by).length });
    if (/FROM mench\.intents WHERE lower/.test(sql)) return [{ id: 50, hashtag: 'News', creator: 1 }];
    if (/FROM mench\.entities WHERE id = \$1/.test(sql)) return [{ id: a[0], handle: 'Friends', name: 'Friends' }];
    if (/l\.type = 1 AND/.test(sql)) return L.filter(l => l.type === 1 && (/intent_in = \$1/.test(sql) ? l.intent_in === a[0] : /creator = \$1/.test(sql) ? l.creator === a[0] : !/\n[a-z]/.test(l.value))).sort((x, y) => y.id - x.id);
    if (/count\(\*\) FILTER/.test(sql)) return [count(a[0], a[1])];
    if (/OFFSET 99/.test(sql)) return L.filter(l => l.type === 2 && l.num === a[0] && l.value === 'email').slice(99, 100);
    if (/count\(DISTINCT b\.entity_out\)/.test(sql)) return [{ n: W.bounced || 0 }];
    if (/SELECT 1 FROM mench\.links WHERE type = 2/.test(sql)) return L.filter(l => l.type === 2 && l.num === a[0] && l.entity_out === a[1]);
    if (/SELECT entity_out, value FROM mench\.links WHERE type = 2/.test(sql)) return L.filter(l => l.type === 2 && l.num === a[0]);
    if (/SELECT entity_out FROM mench\.links WHERE type = 2 AND intent_in/.test(sql)) return L.filter(l => l.type === 2 && l.intent_in === a[0] && l.value === a[1]);
    if (/l\.entity_in = \$1 AND l\.entity_out = ANY/.test(sql)) return L.filter(l => l.entity_in === a[0] && a[1].includes(l.entity_out)).reverse();
    if (/l\.entity_in = ANY\(\$2/.test(sql)) return L.filter(l => a[0].includes(l.entity_out) && a[1].map(Number).includes(l.entity_in));
    if (/l\.entity_in = 4783/.test(sql)) return L.filter(l => l.entity_in === PHONE && l.entity_out === a[0]);
    return [];
  };
  const client = { query: async (sql, a) => { if (!/mench\.append/.test(sql)) return { rows: [] }; const [site, creator, type, entity_in, entity_out, intent_in, num, value, voids] = a;
    if (voids) W.links.splice(W.links.findIndex(l => l.id === voids), 1); return { rows: [{ id: type === 44395 ? 0 : add({ site, creator, type, entity_in, entity_out, intent_in, num, value }) }] }; }, release() {} };
  W.list = make({ q: async (sql, a) => run(sql, a), pool: { connect: async () => client }, born: { idsOf: async () => T }, spaces: { now: async () => ({ byId: new Map() }), of: async () => ({ runs: new Set() }) }, Say: class extends Error {}, home: 9,
    reach: { WHY: { off: 'off', all: 'all', kind: 'kind', one: 'one', nomail: 'nomail', noaddress: 'noaddress' }, heldOf: async () => W.held, gone: async () => W.gone, silent: async () => W.silent },
    audience: async (me, id) => id === 7 ? Array.from({ length: people }, (x, i) => i + 1) : null, intentOf: async () => ({ hashtag: 'News', title: 'The camp opens', words: 'Bring water.', photos: [], on: [] }), quiet: () => ({ [OFF]: 0 }),
    email: async (id, m) => { const no = await email(id, W); if (!no) W.mails.push(id); return no; }, text: async (to, words) => { W.texts.push([to, words]); }, way: async () => ({ text: way, conn: 3, keeps: W.keeps === undefined ? keeps : W.keeps }), letter: mail.letter,
    tidy: (f, v) => v, me: async id => ({ id, handle: 'maya' }), site: async () => ({ id: 9, name: 'Camp', host: 'camp.org' }), now: () => W.time, rest: async () => {}, stopping: () => !!W.stop, ...more });
  const me = { id: 1, handle: 'maya' }, site = { id: 9, name: 'Camp', host: 'camp.org' };
  W.do = body => W.list.act(site, me, { intent: 'News', list: 7, by: 'email', address: '1 Test Street', ...body }); W.last = async () => (await W.do({ do: 'open' })).before[0]; W.me = me; W.site = site; W.add = add;
  return W;
}
const settle = async () => { for (let i = 0; i < 50; i++) await new Promise(r => setImmediate(r)); };

test('an intent is sent by whoever wrote it, to a list of theirs, once to each', async () => {
  const w = world(); await assert.rejects(w.list.act(w.site, { id: 2, handle: 'ben' }, { do: 'open', intent: 'News' }), /Only whoever wrote/); await assert.rejects(w.do({ do: 'look', list: 8 }), /a space you run, or to a list you made/);
  const l = await w.do({ do: 'look' }); assert.deepStrictEqual([l.people, l.get, l.not], [5, 5, {}]); assert.match(l.words, /@maya sent you this because you are on “Friends”, on Camp\.\n1 Test Street$/);
  assert.strictEqual((await w.do({ do: 'send', get: 4 })).again, true, 'the list changed since it was looked at'); await assert.rejects(w.do({ do: 'send', get: 5, address: '' }), /postal address/);
  await w.do({ do: 'send', get: 5 }); await w.list.go(); assert.deepStrictEqual(w.mails, [1, 2, 3, 4, 5]); assert.deepStrictEqual([(await w.last()).state, (await w.last()).sent], ['done', 5]);
  assert.deepStrictEqual((await w.do({ do: 'look' })).not, { had: 5 }); await assert.rejects(w.do({ do: 'send', get: 0 }), /Nobody on that list/);
});
test('who is left out, and why', async () => {
  const w = world({ people: 6 }); w.gone.add('p1@x.org'); w.held.set(2, 'one'); w.add({ type: 4230, entity_in: OFF, entity_out: 3 }); w.links = w.links.filter(l => !(l.entity_in === EMAIL && l.entity_out === 4)); w.links.find(l => l.entity_in === EMAIL && l.entity_out === 6).value = 'p5@x.org';
  assert.deepStrictEqual((await w.do({ do: 'look' })).not, { nomail: 1, stopped: 1, off: 1, noaddress: 1, had: 1 }, 'two members with one address get it once');
  w.silent.add('+16045551005'); const t = await w.do({ do: 'look', by: 'text' }); assert.deepStrictEqual([t.get, t.not], [1, { nophone: 2, off: 1, silent: 1, stopped: 1 }], 'whoever stopped this list gets no text of it either');
  await assert.rejects(world({ way: 'no Twilio' }).do({ do: 'look', by: 'text' }), /no Twilio/);
});
test('a long list goes in steps: a hundred, then the rest once Amazon had its time', async () => {
  const w = world({ people: 250 }); await w.do({ do: 'send', get: 250 }); await settle(); await w.list.go(); assert.strictEqual(w.mails.length, 100); await w.list.go(); assert.strictEqual(w.mails.length, 100, 'not before ten minutes');
  await assert.rejects(w.do({ do: 'send', get: 150 }), /still on its way/); w.time += 600001; w.bounced = 4; await w.list.go(); assert.strictEqual(w.mails.length, 250); assert.strictEqual(new Set(w.mails).size, 250); assert.strictEqual((await w.last()).state, 'done');
  const s = world({ people: 250 }); await s.do({ do: 'send', get: 250 }); await s.list.go(); s.time += 600001; s.bounced = 5; await s.list.go(); assert.deepStrictEqual([(await s.last()).state, s.mails.length], ['bounced', 100], 'more than four in a hundred took none');
  const u = world({ people: 150, keeps: null }); await u.do({ do: 'send', get: 150 }); await u.list.go(); u.time += 600001; await u.list.go(); assert.strictEqual((await u.last()).state, 'going', 'the server started a moment ago: it waits to know'); u.keeps = false; await u.list.go(); assert.strictEqual((await u.last()).state, 'unsaid');
});
test('stopped in the middle, by its writer or by the server, it goes on where it was', async () => {
  const w = world({ people: 9, email: async (id, W) => { if (id === 4 && !W.went) { W.went = true; W.stop = true; } return ''; } }); await w.do({ do: 'send', get: 9 }); await w.list.go(); assert.strictEqual(w.mails.length, 4); w.stop = false; await w.list.go(); assert.deepStrictEqual(w.mails, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const x = world({ people: 120 }); await x.do({ do: 'send', get: 120 }); await x.list.go(); const o = await x.last(); assert.strictEqual((await x.do({ do: 'stop', id: o.id })).before[0].state, 'stopped'); x.time += 600001; await x.list.go(); assert.strictEqual(x.mails.length, 100);
  await x.do({ do: 'on', id: o.id }); await x.list.go(); assert.deepStrictEqual([x.mails.length, (await x.last()).state, (await x.last()).sent], [120, 'done', 120]);
});
test('too fast for Amazon waits a minute; eight refused in a row stops it', async () => {
  const w = world({ people: 3, email: async (id, W) => { if (id === 2 && !W.slow) { W.slow = true; throw new Error('Maximum sending rate exceeded'); } return ''; } }); await w.do({ do: 'send', get: 3 }); await w.list.go(); assert.deepStrictEqual(w.mails, [1]); await w.list.go(); assert.deepStrictEqual(w.mails, [1, 2, 3]);
  const b = world({ people: 30, email: async () => { throw new Error('MessageRejected'); } }); await b.do({ do: 'send', get: 30 }); await b.list.go(); assert.deepStrictEqual([(await b.last()).state, (await b.last()).not], ['failing', 8]);
});
test('a text says who it is from, where to read it and how to stop, and how many it counts as', async () => {
  const w = world(), l = await w.do({ do: 'look', by: 'text' }); assert.strictEqual(l.words, 'Camp: The camp opens\nBring water.\nhttps://camp.org/News\nReply STOP to stop.'); assert.strictEqual(l.parts, 1);
  await w.do({ do: 'send', by: 'text', get: 3, address: '' }); await w.list.go(); assert.strictEqual(w.texts.length, 3);
  const p = w.list.partsOf; assert.deepStrictEqual([p('a'.repeat(160)), p('a'.repeat(161)), p('é'.repeat(160)), p('你'.repeat(70)), p('你'.repeat(71)), p('€'.repeat(80)), p('€'.repeat(81))], [1, 2, 1, 1, 2, 1, 2]);
});
test('an email shows the photos, the intents it leads on to, and an address in it as a link; nothing in it is code', () => {
  const m = mail.letter({ site: 'Camp', title: 'Hello <b>', words: 'See https://camp.org/map?a=1&b=2.\n\n<script>', photos: ['https://x.org/1.jpg'], on: [{ title: 'The map', link: 'https://camp.org/Map' }], link: 'https://camp.org/News', why: 'because', address: '1 Test Street' });
  assert.ok(m.html.includes('<a href="https://camp.org/map?a=1&amp;b=2"') && m.html.includes('src="https://x.org/1.jpg"') && m.html.includes('>The map</a>') && !/<script|<b>/.test(m.html)); assert.match(m.text, /The map: https:\/\/camp\.org\/Map\n\nOpen it on Camp: /); assert.strictEqual(m.subject, 'Hello <b>');
});
