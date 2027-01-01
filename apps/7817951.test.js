// Send to a List: who may, who is left out and why, and how a long list goes out (apps/7817951.js). Run: node --test apps/7817951.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { fits, writes } = require('../tools/standin'), { test } = require('node:test');
const make = require('./7817951'), mail = require('./7817864'); require('../skills').stub();
const T = { senttolist: 1, senttomember: 2, pmsaddress: 3, emailbounced: 4, emailreported: 5, textarrived: 6, twilioreason: 7, twilio: 8 }, EMAIL = 3288, PHONE = 4783, OFF = 26583;

const WAY = require('../named')(require('./7748583').births('SendToListWays')), STAND = require('../named')(require('./7748583').births('SendToListStates'));
// A small Mench of links, and the few questions apps/7817951.js asks of it
function world({ people = 5, keeps = true, way = '', email = async () => '', ...more } = {}) {
  const W = { links: [], n: 100, time: 0, mails: [], texts: [], gone: new Set(), held: new Map(), silent: new Set() };
  const add = o => { const l = { id: ++W.n, time: new Date(W.time), site: 9, ...o }; W.links.push(l); return l.id; };
  for (let i = 1; i <= people; i++) { add({ type: 4230, entity_in: EMAIL, entity_out: i, value: 'p' + i + '@x.org' }); if (i % 2) add({ type: 4230, entity_in: PHONE, entity_out: i, value: '+1604555' + (1000 + i) }); }
  const run = (sql, a = []) => {
    const L = W.links, one = l => l.type === 3112531 && l.entity_out === 2, count = (id, by) => ({ sent: L.filter(l => one(l) && l.num === id && l.value === by).length, n: L.filter(l => one(l) && l.num === id && l.value !== by).length });      // (one: an intent on the list @SentToMember)
    if (/FROM mench\.active_intents p WHERE lower/.test(sql)) return [{ id: 50, hashtag: 'News', creator: 1 }];
    if (/FROM mench\.active_entities u WHERE u\.id = \$1/.test(sql)) return [{ id: a[0], handle: 'Friends', name: 'Friends' }]; if (/FROM mench\.active_entities u WHERE u\.id = ANY/.test(sql)) return a[0].map(id => ({ id, handle: 'p' + id, name: 'Person ' + id }));
    if (/count\(\*\) FILTER/.test(sql)) return [count(a[1], a[2])];
    if (/OFFSET 99/.test(sql)) return L.filter(l => one(l) && a.includes(l.num) && l.value === WAY.email).slice(99, 100);
    if (/count\(DISTINCT l\.entity_out\)/.test(sql)) return [{ n: W.bounced || 0 }];
    if (/FROM mench\.active_links l/.test(sql)) return L.filter(fits(sql, a)).reverse();
    return [];
  };
  const client = { query: async (sql, a) => ({ rows: writes(sql, a, ({ by: creator, replaces, ...c }) => { if (replaces) { W.links.splice(W.links.findIndex(l => l.id === replaces), 1); if (c.type === 44395) return 0; } return add({ creator, ...c }); }) || [] }), release() {} };
  W.list = make({ q: async (sql, a) => run(sql, a), pool: { connect: async () => client }, born: { idsOf: async () => T }, spaces: { now: async () => ({ byId: new Map() }), of: async () => ({ runs: new Set() }) }, Say: class extends Error {}, home: 9,
    reach: { WHY: { off: 'off', all: 'all', kind: 'kind', one: 'one', nomail: 'nomail', noaddress: 'noaddress' }, heldOf: async () => W.held, gone: async () => W.gone, silent: async () => W.silent },
    audience: async (me, id) => id === 7 ? Array.from({ length: people }, (x, i) => i + 1) : null, intentOf: async () => ({ hashtag: 'News', title: 'The camp opens', words: 'Bring water.', photos: [], on: [] }), quiet: () => ({ [OFF]: 0 }),
    email: async (id, m) => { const no = await email(id, W, m); if (!no) W.mails.push(id); return no; }, text: async (to, words, site, of) => { W.texts.push([to, words, of]); }, way: async at => ({ text: way, conn: 3, of: W.way = at.name, keeps: W.keeps === undefined ? keeps : W.keeps }), letter: mail.letter,
    tidy: (f, v) => v, me: async id => ({ id, handle: 'maya' }), site: async () => ({ id: 9, name: 'Camp', host: 'camp.org' }), now: () => W.time, rest: async () => {}, stopping: () => !!W.stop, ...more });
  const me = { id: 1, handle: 'maya', powers: ['maysendtolists'] }, site = { id: 9, name: 'Camp', host: 'camp.org' };
  W.do = body => W.list.act(site, me, { intent: 'News', list: 7, by: 'email', address: '1 Test Street', ...body }); W.last = async () => (await W.do({ do: 'open' })).before[0]; W.me = me; W.site = site; W.add = add;
  return W;
}
const settle = async () => { for (let i = 0; i < 50; i++) await new Promise(r => setImmediate(r)); };

test('an intent is sent by whoever wrote it, to a list of theirs, once to each', async () => {
  const w = world(); await assert.rejects(w.list.act(w.site, { id: 2, handle: 'ben', powers: ['maysendtolists'] }, { do: 'open', intent: 'News' }), /Only whoever wrote/); for (const what of ['open', 'look', 'first', 'send', 'on']) await assert.rejects(w.list.act(w.site, { ...w.me, powers: [] }, { do: what, intent: 'News', list: 7, by: 'email' }), /Only members who were given that may do it/); assert.ok((await w.list.act(w.site, { ...w.me, powers: [] }, { do: 'stop', intent: 'News', id: 1 })).ok, 'one on its way is stopped by whoever sent it, given that or not'); await assert.rejects(w.do({ do: 'look', list: 8 }), /a space you run, or to a list you made/);
  const l = await w.do({ do: 'look' }); assert.deepStrictEqual([l.people, l.get, l.not], [5, 5, {}]); assert.match(l.words, /@maya sent you this because you are on “Friends”, on Camp\.\n1 Test Street$/);
  assert.strictEqual((await w.do({ do: 'send', get: 4 })).again, true, 'the list changed since it was looked at'); await assert.rejects(w.do({ do: 'send', get: 5, address: '' }), /postal address/);
  await w.do({ do: 'send', get: 5 }); await w.list.go(); assert.deepStrictEqual(w.mails, [1, 2, 3, 4, 5]); assert.deepStrictEqual([(await w.last()).state, (await w.last()).sent], ['done', 5]);
  // what is sent, how it stands and who got it are links of their own, and each says one thing
  const listed = w.links.filter(l => l.type === 3112531), [sending] = listed.filter(l => l.entity_out === T.senttolist), stands = listed.filter(l => STAND.keys().some(k => STAND.id(k) === l.entity_out)); assert.deepStrictEqual([sending.value, sending.num], [WAY.email, 5]); assert.deepStrictEqual(stands.map(l => [l.entity_out, l.num, l.value || '']), [[STAND.id('done'), sending.id, '']]); assert.ok(listed.filter(l => l.entity_out === T.senttomember).every(l => l.num === sending.id && l.value === WAY.email));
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
test('what goes to a space goes out from its own site, or from that of the nearest space above it that has one, wherever its writer is', async () => {
  const places = up => new Map([[7, { id: 7, up }], [20, { id: 20, up: 30, site: true }], [30, { id: 30, up: 0, site: true }], [40, { id: 40, up: 30, site: true }]]), sites = { 20: { id: 20, name: 'Homes', host: 'homes.org' }, 30: { id: 30, name: 'Genie', host: 'genie.org' } };
  const w = up => world({ people: 3, spaces: { now: async () => ({ byId: places(up) }), of: async () => ({ runs: new Set([7]) }) }, site: async id => sites[id] || null });
  const x = w(20), l = await x.do({ do: 'look' }); assert.strictEqual(l.from, 'Homes'); assert.match(l.words, /Open it on Homes: https:\/\/homes\.org\/News/); assert.match(l.words, /on “Friends”, on Homes\.\n1 Test Street$/); assert.strictEqual(x.way, 'Homes', 'by the connections of that site');
  await x.do({ do: 'send', get: 3 }); await x.list.go(); assert.strictEqual(x.links.find(k => k.entity_out === 1 && k.type === 3112531).site, 20, 'its sending is of that site, so what goes on later does too'); assert.deepStrictEqual([x.mails.length, (await x.last()).state], [3, 'done']);
  assert.strictEqual((await w(40).do({ do: 'look' })).from, 'Genie', 'a site with no address any more is passed over'); assert.strictEqual((await w(0).do({ do: 'look' })).from, 'Camp', 'with none above it, the one its writer is on'); assert.strictEqual((await world().do({ do: 'look' })).from, 'Camp', 'and so for a list');
});
test('words that give the address of the site itself send there and nowhere else, unless something is left out of them', async () => {
  const w = (words, more = {}) => world({ intentOf: async () => ({ hashtag: 'News', title: 'The camp opens', words, photos: [], on: [], ...more }) }), text = async (...a) => (await w(...a).do({ do: 'look', by: 'text' })).words, email = async (...a) => (await w(...a).do({ do: 'look' })).words;
  for (const at of ['https://camp.org', 'https://camp.org/', 'HTTPS://Camp.org.']) {
    assert.strictEqual(await text('Go to ' + at), 'Camp: The camp opens\nGo to ' + at + '\nReply STOP to stop.'); assert.ok((await email('Go to ' + at)).startsWith('Go to ' + at + '\n\n@maya sent you this'), at); }
  for (const at of ['https://camp.org/Map', 'https://camp.org.uk', 'https://my.camp.org', 'camp.org']) { assert.match(await text('Go to ' + at), /\nhttps:\/\/camp\.org\/News\n/, at); assert.match(await email('Go to ' + at), /\nOpen it on Camp: https:\/\/camp\.org\/News\n/, at); }
  const long = 'https://camp.org ' + 'water '.repeat(400); assert.match(await text(long), /…\nhttps:\/\/camp\.org\/News\n/, 'the rest of it is read there'); assert.doesNotMatch(await email(long), /Open it on/, 'an email holds all of it');
  for (const more of [{ photos: ['https://x.org/a.jpg'] }, { on: [{ title: 'The map', hashtag: 'Map' }] }]) { assert.match(await text('https://camp.org', more), /\/News\n/, 'a text cannot show these'); assert.doesNotMatch(await email('https://camp.org', more), /Open it on/); }
  const m = o => mail.letter({ site: 'Camp', title: 'T', words: 'W', why: 'Y', ...o }).html; assert.match(m({ link: 'https://camp.org/News' }), /<a href="https:\/\/camp\.org\/News"/); assert.doesNotMatch(m({ link: '' }), /<a |Open it on/);
});
test('what each logs in with is said to them alone, where it leads to them, and a line for one they have not is left out', async () => {
  const words = 'Go to https://camp.org\nLog in with this phone number.\nOr with your email: {their_email}\nOr with your phone number: {their_phone}', w = world({ people: 6, intentOf: async () => ({ hashtag: 'News', title: 'The camp opens', words, photos: [], on: [] }), email: async (id, W, m) => { (W.read = W.read || {})[id] = m.text; return ''; },
    whose: async (field, v) => ((w.links.filter(l => l.entity_in === field && l.value === v).sort((a, b) => a.id - b.id)[0]) || {}).entity_out || 0 });
  // 3 has a newer email; 5 has the number of 1, who had it first; 2, 4 and 6 have no number
  w.add({ type: 4230, entity_in: EMAIL, entity_out: 3, value: 'new3@x.org' }); w.links.find(l => l.entity_in === PHONE && l.entity_out === 5).value = '+16045551001';
  const l = await w.do({ do: 'look', by: 'text' }); assert.deepStrictEqual([l.each, l.words.split('\n').slice(2, 5)], [true, ['Log in with this phone number.', 'Or with your email: p1@x.org', 'Or with your phone number: +1 604 555 1001']], 'its writer sees their own');
  await w.do({ do: 'send', get: 6 }); await w.list.go(); const says = id => w.read[id].split('\n').filter(x => /^Or with/.test(x)).map(x => x.split(': ')[1]);
  assert.deepStrictEqual([1, 2, 3, 4, 5, 6].map(says), [['p1@x.org', '+1 604 555 1001'], ['p2@x.org'], ['new3@x.org', '+1 604 555 1003'], ['p4@x.org'], ['p5@x.org'], ['p6@x.org']], 'one that two hold is said to whoever it logs in, and to nobody else');
  assert.strictEqual((await world().do({ do: 'look' })).each, undefined, 'words that say nothing to each alone are the same for all');
});
test('too fast for Amazon waits a minute; eight refused in a row stops it', async () => {
  const w = world({ people: 3, email: async (id, W) => { if (id === 2 && !W.slow) { W.slow = true; throw new Error('Maximum sending rate exceeded'); } return ''; } }); await w.do({ do: 'send', get: 3 }); await w.list.go(); assert.deepStrictEqual(w.mails, [1]); await w.list.go(); assert.deepStrictEqual(w.mails, [1, 2, 3]);
  const b = world({ people: 30, email: async () => { throw new Error('MessageRejected'); } }); await b.do({ do: 'send', get: 30 }); await b.list.go(); assert.deepStrictEqual([(await b.last()).state, (await b.last()).not.map(r => [r.why, r.n, r.names.length])], ['failing', [['failed', 8, 8]]]);
});
test('a text says who it is from, where to read it and how to stop, and how many it counts as', async () => {
  const w = world(), l = await w.do({ do: 'look', by: 'text' }); assert.strictEqual(l.words, 'Camp: The camp opens\nBring water.\nhttps://camp.org/News\nReply STOP to stop.'); assert.strictEqual(l.parts, 1);
  await w.do({ do: 'send', by: 'text', get: 3, address: '' }); await w.list.go(); assert.strictEqual(w.texts.length, 3);
  const p = w.list.partsOf; assert.deepStrictEqual([p('a'.repeat(160)), p('a'.repeat(161)), p('é'.repeat(160)), p('你'.repeat(70)), p('你'.repeat(71)), p('€'.repeat(80)), p('€'.repeat(81))], [1, 2, 1, 1, 2, 1, 2]);
});
test('a text is followed until it arrives, and whoever did not get it is named, with what Twilio said of it', async () => {
  const w = world({ people: 8 }); w.silent.add('+16045551005'); await w.do({ do: 'send', by: 'text', get: 3, address: '' }); await w.list.go(); const of = list => w.links.filter(l => l.type === 3112531 && l.entity_out === list).map(l => [l.creator, l.site, l.entity_in, l.intent_in, l.num, l.value || '']), not = async why => (await w.last()).not.find(r => r.why === why);
  const list = Number((await w.last()).id); assert.deepStrictEqual(w.texts.map(t => t[2]), [1, 3, 7].map(to => ({ list, to })), 'each says which sending it is of, and to whom'); assert.deepStrictEqual([(await w.last()).sent, (await w.last()).arrived], [3, 0], 'nobody says yet that they arrived');
  for (const x of [{ to: 1, how: 'arrived' }, { to: 1, how: 'arrived' }, { to: 1, how: 'lost', code: '30003' }, { to: 3, how: 'lost', code: '30005' }, { to: 3, how: 'lost', code: '30005' }, { to: 2, how: 'lost', code: '30005' }]) await w.list.became({ list, ...x });
  assert.deepStrictEqual(of(T.textarrived), [[T.twilio, 9, 1, 50, list, '']], 'said once'); assert.deepStrictEqual(of(T.twilioreason), [[T.twilio, 9, 3, 50, list, '30005']]); assert.deepStrictEqual(of(T.senttomember).filter(l => l[5] === WAY.text).map(l => l[2]), [1, 7]);
  const o = await w.last(); assert.deepStrictEqual([o.sent, o.arrived], [2, 1]); assert.deepStrictEqual(await not('lost'), { why: 'lost', n: 1, names: [{ handle: 'p3', name: 'Person 3', said: 'Nobody has that number' }] }); assert.deepStrictEqual(o.not.map(r => [r.why, r.n]).sort(), [['lost', 1], ['nophone', 4], ['silent', 1]]);
  const again = await w.do({ do: 'look', by: 'text' }); assert.deepStrictEqual([again.get, again.not], [1, { had: 2, nophone: 4, silent: 1 }], 'whom it did not reach can be sent it again');
  await w.list.became({ list, to: 7, how: 'lost', code: '99999' }); assert.match((await not('lost')).names.find(u => u.handle === 'p7').said, /error 99999/, 'a reason nobody has put in words is said by its number');
});
test('an email shows the photos, the intents it leads on to, and an address in it as a link; nothing in it is code', () => {
  const m = mail.letter({ site: 'Camp', title: 'Hello <b>', words: 'See https://camp.org/map?a=1&b=2.\n\n<script>', photos: ['https://x.org/1.jpg'], on: [{ title: 'The map', link: 'https://camp.org/Map' }], link: 'https://camp.org/News', why: 'because', address: '1 Test Street' });
  assert.ok(m.html.includes('<a href="https://camp.org/map?a=1&amp;b=2"') && m.html.includes('src="https://x.org/1.jpg"') && m.html.includes('>The map</a>') && !/<script|<b>/.test(m.html)); assert.match(m.text, /The map: https:\/\/camp\.org\/Map\n\nOpen it on Camp: /); assert.strictEqual(m.subject, 'Hello <b>');
});
