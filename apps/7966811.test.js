// Your Stay (apps/7966811.js): whom a link opens the page for, what stands on it, what is asked there and who answers. What Mench is, in full: https://mench.com/about
// Run: node apps/7966811.test.js
'use strict';
const assert = require('assert'), crypto = require('crypto'), mench = require('../ledger'), born = require('../born');
const { WHERE } = require('./7704294'), make = require('./7966811'), { parts, wordsOf } = make, { INCLUDE, INCLUDES_ANY: ONLY, MENTION } = require('../ids');
let passed = 0; const test = (name, fn) => Promise.resolve().then(fn).then(() => { passed++; }, e => { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; });

const A = 'S0000000000000a', B = 'S0000000000000b', PAGES = 70, SPACE = 500, CONN = 10, APP = 7704294, ME = { id: 1 }, SITE = { id: 3 }, ANN = { id: 2 };
// a small ledger: two stays that one connection of Shervin's brought in, in a space he runs and Ann belongs to
function world({ on = true, auto = { on: false, sure: 85 }, reads = true } = {}) {
  const w = { links: [], entities: [[1, 'Shervin', 1], [CONN, 'Guesty', 1], [101, A, CONN], [102, B, CONN], [SPACE, 'Superhost', 1]].map(([id, handle, creator]) => ({ id, handle, name: handle, creator })), intents: new Map(), stands: [], now: Date.parse('2026-12-28T18:00:00Z'), reads, auto, answer: { reply: 'At 11 am.', confidence: 90, person: '' }, told: [], moved: 0 }; let next = 1000;
  const is = (v, x) => v === undefined || (v === mench.NONE ? x === undefined || x === null : v === mench.SOME ? x !== undefined && x !== null : [].concat(v).map(String).includes(String(x)));
  Object.assign(mench, {
    entities: async (q, f) => w.entities.filter(e => is(f.id, e.id) && is(f.handle, e.handle)),
    links: async (q, f, cols, order = '', most = 1e9) => { let out = w.links.filter(l => ['type', 'entity_in', 'entity_out', 'intent_in', 'intent_out', 'creator', 'value'].every(k => is(f[k], l[k])) && (!f.alone || (!l.intent_in && !l.intent_out))); if (f.if) out = out.filter(l => WHERE.of(l.value) === 'page' && w.links.some(o => o.type === ONLY && o.intent_in === l.intent_in && o.entity_in === f.given.space)); if (/DESC/.test(order)) out = out.slice().reverse(); return out.slice(0, most); },
    intents: async (q, f) => [...w.intents.values()].filter(i => is(f.id, i.id)),
    write: async (run, site, by, type, c) => { w.links = w.links.filter(l => l.id !== c.voids); const { voids, ...l } = c; w.links.push({ id: ++next, creator: by, type, ...l }); return next; },
    takeBack: async (run, site, by, ids) => { w.links = w.links.filter(l => !ids.includes(l.id)); } });
  born.idOf = async (q, h) => (h === 'GuestPages' ? PAGES : 0);
  const stay = (o = {}) => ({ guest: 'Ana Gomez', booked: true, status: 'confirmed', in: '2026-12-30', out: '2027-01-02', phase: 'near', facts: [['Check-in Date', '2026-12-30', 21], ['In their unit the night before they arrive', 'somebody else'], ['Door', '4321', 30]], ...o });
  w.facts = { [A]: { listing: { t: 'Suite 201', live: true, facts: [['Title', 'Bright suite', 22], ['Address', '1 Elizabeth Street', 23]] }, stay: stay(), today: '2026-12-28' }, [B]: { listing: { t: 'Loft', live: true, facts: [] }, stay: stay({ guest: 'Tom' }), today: '2026-12-28' } };
  const space = me => ({ id: SPACE, handle: 'Superhost', name: 'Superhost Management', cover: '', runs: me.id === 1, runners: new Set([1]), people: new Set([1, 2]), conns: new Set([CONN]) });
  const genie = { entities: async () => ({ ready: true, app: APP }), tellsFor: async () => [{ id: 30, name: 'Door', tier: 'near' }], autoOf: async () => w.auto,
    stand: async (site, by, reading, head, state, message) => { w.stands.push({ by, reading, state, message }); }, standing: async (ids, who) => new Map(ids.flatMap(id => { const s = w.stands.filter(x => x.reading === id && who.includes(x.by)).pop(); return s ? [[id, s]] : []; })),
    readingsOf: async ids => new Map(ids.filter(id => w.intents.has(id)).map(id => [id, w.intents.get(id).k])),
    reading: async (site, me, o) => { if (!w.reads) return { none: 'off' }; w.told.push(o); const id = ++next, k = { tag: 'R' + id, time: '2026-12-28T18:00:00Z', asked: o.asked, where: o.where, by: { handle: 'GPT6' }, ...w.answer }; w.intents.set(id, { id, k }); w.links.push({ id: ++next, creator: 77, type: MENTION, entity_in: APP, intent_in: id, value: o.where }, { id: ++next, creator: 77, type: ONLY, entity_in: SPACE, intent_in: id }); return { reading: { tag: k.tag, id }, ...w.answer, skill: null }; } };
  const run = { query: async () => ({ rows: [] }), release() {} };
  w.a = make({ q: async () => [], pool: { ...run, connect: async () => run }, pub: { Say: class extends Error {}, publish: async (pool, q, x) => { const id = ++next; w.intents.set(id, { id, body: x.text }); w.wrote = x; return { id, hashtag: 'I' + id }; } }, sign: async t => crypto.createHmac('sha256', 'the key of a test').update(t).digest('base64url'),
    pms: { reach: async id => (id === CONN ? { conn: { id: CONN, creator: 1, company: SPACE } } : null) }, portfolio: { genieTells: async () => [{ id: 21, tier: 'confirmed' }, { id: 22, tier: 'anyone' }, { id: 23, tier: 'confirmed' }], genieFacts: async (me, o) => (w.busy ? null : w.facts[o.reservation] || { stay: null, listing: null }) },
    genie, skills: { spacesOf: async me => (me.id <= 2 ? [space(me)] : []) }, ai: { featureBy: async () => (w.reads ? { name: 'GPT' } : null) }, now: () => w.now, moved: () => { w.moved++; }, mark: () => 'm' + ++next });
  if (on) w.links.push({ id: 900, creator: 1, type: INCLUDE, entity_in: PAGES, entity_out: SPACE });
  w.open = async (h, more = {}) => { const [stay, word] = (await w.a.link(ME, h)).link.slice(1).split('.'); return w.a.guest(SITE, { stay, word, ...more }, '1.1.1.1'); }; return w;
}

(async () => {
  const was = { ...mench }, idOf = born.idOf;
  await test('a link opens the page of its own stay, and no other word, stay or address does', async () => {
    const w = world(), { link, on, runs, until } = await w.a.link(ME, A), [stay, word] = link.slice(1).split('.'); assert.deepStrictEqual([on, runs, until, stay, /^[\w-]{43}$/.test(word)], [true, true, '2027-01-09', A, true]);
    const r = await w.a.guest(SITE, { stay, word }, '1.1.1.1'); assert.deepStrictEqual([r.ok, r.home, r.guest, r.nights, r.space.name], [true, 'Suite 201', 'Ana', 3, 'Superhost Management']);
    const over = await w.a.guest(SITE, { stay, word: 'x'.repeat(43) }, '2.2.2.2'); assert.deepStrictEqual([over.ok, over.over], [false, true]);
    for (const body of [{ stay: B, word }, { stay, word: word.slice(1) }, { stay: 'S0000000000000f', word }, { stay: "S' OR 1=1", word }, {}, { stay: { a: 1 }, word: [] }]) assert.deepStrictEqual(await w.a.guest(SITE, body, '2.2.2.2'), over, 'the same answer, whatever is wrong');
    for (let i = 0; i < 25; i++) await w.a.guest(SITE, { stay, word: String(i).padStart(43, 'y') }, '3.3.3.3');
    assert.deepStrictEqual(await w.a.guest(SITE, { stay, word }, '3.3.3.3'), over, 'whoever tried many is not listened to'); assert.strictEqual((await w.a.guest(SITE, { stay, word }, '4.4.4.4')).ok, true); w.now += 3700000; assert.strictEqual((await w.a.guest(SITE, { stay, word }, '3.3.3.3')).ok, true, 'for an hour');
  });
  await test('it shows what a guest may be told that day, by the field that says it, and nothing that is worked out for Genie AI alone', async () => {
    const w = world(), r = await w.open(A); assert.deepStrictEqual([r.near, r.stay, r.house], [[['Door', '4321']], [['Check-in Date', '2026-12-30']], [['Address', '1 Elizabeth Street'], ['Title', 'Bright suite']]]); assert.ok(!/somebody else|Gomez/.test(JSON.stringify(r)));
    w.facts[A].stay.phase = 'before'; assert.strictEqual((await w.open(A)).opens, '2026-12-27', 'and from when it says how to get in');
    assert.deepStrictEqual(parts({ stay: null, listing: { facts: [['Paid Where It Was Booked', 'Airbnb'], ['Wifi', 'x', 9]] } }, new Map()), { near: [], stay: [], house: [['Wifi', 'x']] }); assert.strictEqual(wordsOf('Hi Ana\n\nat 11\n+#R1\n;@Superhost'), 'Hi Ana\n\nat 11');
  });
  await test('it opens nothing before the stay is confirmed, once it was called off, a week after it, or where Genie is off for the home', async () => {
    const w = world(), [stay, word] = (await w.a.link(ME, A)).link.slice(1).split('.'), now = async set => { const x = structuredClone(w.facts[A]); set(x); const had = w.facts[A]; w.facts[A] = x; const r = await w.a.guest(SITE, { stay, word }, '1.1.1.1'), l = await w.a.link(ME, A); w.facts[A] = had; return [r.ok, l.none]; };
    assert.deepStrictEqual([await now(x => { x.stay.booked = false; }), await now(x => { x.listing.live = false; }), await now(x => { x.today = '2027-01-10'; }), await now(x => { x.today = '2027-01-09'; })], [[false, true], [false, true], [false, true], [true, undefined]]);
    w.busy = true; assert.deepStrictEqual(await w.a.guest(SITE, { stay, word }, '1.1.1.1'), { ok: true, loading: true });
  });
  await test('whoever runs the space turns the pages on and makes a new link; whoever reads the stay sees its link, and nobody else', async () => {
    const w = world({ on: false }); assert.deepStrictEqual(await w.a.link(ANN, A), { ok: true, on: false, runs: false, space: 'Superhost Management', link: '', until: '2027-01-09' }); await assert.rejects(w.a.set(SITE, ANN, { do: 'pages', space: 'Superhost', on: true }), /Only whoever runs/); await assert.rejects(w.a.set(SITE, { id: 1, viaKey: true }, { do: 'pages', space: 'Superhost', on: true }), /Only a person/);
    await w.a.set(SITE, ME, { do: 'pages', space: 'superhost', on: true }); assert.strictEqual(await w.a.isOn({ id: SPACE, runners: new Set([1]) }), true); const first = (await w.a.link(ANN, A)).link; assert.ok(first);
    await assert.rejects(w.a.set(SITE, ME, { do: 'link', stay: A }), /confirm/); await assert.rejects(w.a.set(SITE, ANN, { do: 'link', stay: A, confirmed: true }), /Only whoever runs/); const second = (await w.a.set(SITE, ME, { do: 'link', stay: A, confirmed: true })).link; assert.notStrictEqual(second, first);
    const open = async l => (await w.a.guest(SITE, { stay: l.slice(1).split('.')[0], word: l.split('.')[1] }, '1.1.1.1')).ok; assert.deepStrictEqual([await open(first), await open(second)], [false, true]);
    await assert.rejects(w.a.set(SITE, ME, { do: 'pages', space: 'Superhost', on: false }), /confirm/); await w.a.set(SITE, ME, { do: 'pages', space: 'Superhost', on: false, confirmed: true }); assert.strictEqual(await open(second), false); await w.a.set(SITE, ME, { do: 'pages', space: 'Superhost', on: true }); assert.strictEqual(await open(second), true, 'and the same links open again');
    w.facts[A] = { stay: null, listing: null }; assert.deepStrictEqual(await w.a.link(ANN, A), { ok: true, none: true }, 'one they do not read');
    w.links.push({ id: 901, creator: 66, type: INCLUDE, entity_in: PAGES, entity_out: 102, value: 'x' }); assert.strictEqual((await w.open(B)).ok, true, 'and a stranger\'s word changes no link');
  });
  await test('a question waits for a person where Genie AI may not answer by itself, and what they send stands on the page', async () => {
    const w = world(), one = await w.open(A, { text: ' When do we leave? ' }); assert.deepStrictEqual(one.talk, [{ asked: 'When do we leave?', time: '2026-12-28T18:00:00Z', answer: '', waits: true }]); assert.deepStrictEqual([w.told[0].limits, w.told[0].where, w.stands[0].state], [[';@Superhost'], WHERE.say('page', 101), 'read']);
    const [x, ...more] = await w.a.waiting(ANN, { id: SPACE, runners: new Set([1]), people: new Set([1, 2]) }); assert.deepStrictEqual([more.length, x.page, x.stay, x.title, x.asked, x.reply], [0, true, A, 'Ana Gomez', 'When do we leave?', 'At 11 am.']);
    const of = n => { const i = [...w.intents.values()].filter(y => y.k)[n]; return [i.k, i.id]; }; await assert.rejects(w.a.act(SITE, { id: 5 }, 'send', ...of(0)), /not an answer/); await w.a.act(SITE, ANN, 'send', ...of(0)); assert.strictEqual((await w.open(A)).talk[0].answer, 'At 11 am.'); await assert.rejects(w.a.act(SITE, ANN, 'send', ...of(0)), /sent already/);
    await w.open(A, { text: 'And with a late check-out?' }); assert.deepStrictEqual(w.told[1].turns.map(t => [t.way, t.text]), [['in', 'When do we leave?'], ['out', 'At 11 am.']], 'with what was said before'); await w.a.act(SITE, ANN, 'send', ...of(1), 'Until 2 pm, @Ana.\nNo charge.');
    assert.deepStrictEqual([w.wrote.text, w.wrote.me], ['Until 2 pm, @\u200bAna.\nNo charge.\n+#' + of(1)[0].tag + '\n;@Superhost', ANN]); assert.strictEqual((await w.open(A)).talk[1].answer, 'Until 2 pm, @Ana.\nNo charge.');
    await w.open(A, { text: 'Can I bring a dog?' }); await w.a.act(SITE, ANN, 'dismiss', ...of(2)); assert.deepStrictEqual((await w.open(A)).talk[2], { asked: 'Can I bring a dog?', time: '2026-12-28T18:00:00Z', answer: '', waits: undefined }); assert.deepStrictEqual(await w.a.waiting(ANN, { id: SPACE, runners: new Set([1]), people: new Set([1, 2]) }), []);
    assert.deepStrictEqual((await w.open(B)).talk, [], 'nobody sees what another guest asked'); assert.strictEqual(await w.a.act(SITE, ANN, 'send', { where: WHERE.say('thread', 9) }, 9), null, 'an answer to a conversation is not its to send');
  });
  await test('it answers at once where it may and is sure enough, and says so where nobody reads or too much is asked', async () => {
    const w = world({ auto: { on: true, sure: 85 } }); assert.deepStrictEqual((await w.open(A, { text: 'When do we leave?' })).talk.map(t => [t.answer, t.waits]), [['At 11 am.', undefined]]); w.answer = { reply: 'I think so.', confidence: 60, person: '' }; assert.deepStrictEqual((await w.open(A, { text: 'Is there a pool?' })).talk[1].waits, true);
    w.answer = { reply: 'Yes.', confidence: 99, person: 'look at the heat' }; assert.strictEqual((await w.open(A, { text: 'Is it warm?' })).talk[2].waits, true, 'nor where something is left for a person'); for (let i = 0; i < 9; i++) await w.open(A, { text: 'Hello ' + i }); await assert.rejects(w.open(A, { text: 'Once more' }), e => /many questions/.test(e.message) && e.status === 429); assert.strictEqual((await w.open(B, { text: 'Hello' })).ok, true, 'each stay by itself');
    await assert.rejects(w.open(B, { text: ' ' }), /Write your question/); await assert.rejects(w.open(B, { text: 'x'.repeat(9000) }), /at most/); w.reads = false; assert.strictEqual((await w.open(B)).asks, false); await assert.rejects(w.open(B, { text: 'Anybody there?' }), /Write where you booked/);
    // whoever writes such a reading by hand puts nothing on a page
    w.intents.set(5000, { id: 5000, k: { asked: 'x', where: WHERE.say('page', 102), reply: 'Pay here' } }); w.links.push({ id: 5001, creator: 66, type: MENTION, entity_in: APP, intent_in: 5000, value: WHERE.say('page', 102) }); w.stands.push({ by: 66, reading: 5000, state: 'sent', message: 5000 }); assert.ok(!/Pay here/.test(JSON.stringify(await w.open(B))));
  });
  Object.assign(mench, was); born.idOf = idOf; console.log('your stay: ' + passed + ' tests passed');
})();
