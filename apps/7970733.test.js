// Listing Studio (apps/7970733.js): what is counted of a listing, how the rules on Mench weigh it on each channel, and what is to be changed first. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), make = require('./7970733'), MENU = require('./7970733.menus'); let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
class Say extends Error {} class Refuse extends Error {}
const ME = { id: 7 }; let next = 100; const IDS = {}, idOf = h => IDS[h.toLowerCase()] || (IDS[h.toLowerCase()] = ++next);
// a title for two channels, photos for all of them, and a rating
const RULES = [['ShortTitle', 'Keep the title short', [['StudioTitle', '>= 5'], ['StudioTitle', '<= 20'], ['StudioPoints', '30'], ['Airbnb', null], ['VRBO', null]]], ['Photos', 'Show more photos', [['StudioPhotos', '>= 3'], ['StudioPoints', '50']]], ['Rated', 'Be rated well', [['StudioRating', '>= 9'], ['StudioPoints', '20']]], ['NoPoints', 'Worth nothing', [['StudioPhotos', '>= 9']]], ['Odd', 'A line that says nothing', [['StudioPhotos', 'many'], ['StudioPoints', '10']]]].map(([h, title, lines], i) => ({ id: 900 + i, h, body: title + '\n\nBecause.', lines }));
const COLS = ['Title', 'Summary', 'Space', 'HouseRules'].map(k => ({ k, p: 'Listings', name: 'The ' + k })), LIVE = { rating: 4.9, of: 5, n: 80 };
const ROWS = [{ h: 'S1', t: 'Loft', where: 'Vancouver', channels: [{ name: 'Airbnb', state: 'live', page: 'https://a', live: LIVE }, { name: 'Booking.com', state: 'live', rating: 7.5, ratings: 4 }, { name: 'Vrbo', state: 'off' }] }, { h: 'S2', t: 'Cabin', where: 'Tofino', channels: [{ name: 'Airbnb', state: 'live' }] }, { h: 'S3', t: 'Nowhere', where: '', channels: [{ name: 'Airbnb', state: 'off' }] }, { h: 'S4', t: 'Not theirs', where: '', channels: [{ name: 'Airbnb', state: 'live' }] }];
const SAYS = { S1: ['A title that is far too long', 'Bright and\n\n quiet', '', 'No parties'], S2: ['Cabin by the sea', '', '', ''], S3: ['Nowhere', '', '', ''] };
function world({ there = { rows: ROWS }, loading, can = ['Listings'], wait = [] } = {}) {
  const lines = RULES.flatMap(r => r.lines.map(([h, value]) => ({ intent_in: r.id, entity_in: idOf(h), value }))), q = async (sql, a = []) => /FROM mench\.active_links l JOIN/.test(sql) ? RULES.map(r => ({ id: r.id, hashtag: r.h, body: r.body })) : /intent_in = ANY/.test(sql) ? lines.filter(l => a[0].includes(l.intent_in)) : /FROM mench\.active_entities/.test(sql) ? [{ handle: 'StudioRules' }] : [];
  const sheet = part => ({ ok: true, may: true, loading, cols: part === 'content' ? COLS : [{ p: 'Amenities' }, { p: 'ListingTags' }, { p: 'Amenities' }], connections: [{ own: true, may: true, can, pms: 'Guesty' }], rows: Object.entries(SAYS).map(([h, v]) => ({ h, c: 0, v: part === 'content' ? Object.fromEntries(v.map((x, i) => [i, x]).filter(x => x[1])) : [0, 1, 2], w: h === 'S2' && part === 'content' ? wait : undefined })) });
  return make({ q, pub: { Say, Refuse }, byWhom: async () => [9], born: { idsOf: async (_, hs) => Object.fromEntries(hs.map(h => [h.toLowerCase(), idOf(h)])) }, editor: { page: async (me, { part }) => sheet(part) },
    portfolio: { exposure: async () => there, shown: async () => ({ photos: new Map([['S1', ['https://p/1', 'https://p/2', 'https://p/3']], ['S2', ['https://p/4']]]), channels: new Map([[idOf('Airbnb'), { key: 'airbnb' }], [idOf('VRBO'), { key: 'vrbo' }], [idOf('Bookingcom'), { key: 'booking.com' }]]) }) } });
}
(async () => {
  await test('what is counted of a listing: the length of its words as they read, and how many parts of its description say something', () => {
    assert.deepStrictEqual(make.measured({ Title: ' Two  words ', Summary: 'One\n\ntwo', Space: '  ', Transit: 'Bus' , HouseRules: 'No' }, ['a', 'b'], 7), { title: 9, about: 10, parts: 2, photos: 2, amenities: 7, house: 2 }); assert.deepStrictEqual(Object.keys(MENU.StudioMeasures).filter(k => k !== '_').sort(), [...Object.keys(make.measured({}, [], 0)), 'rating', 'reviews'].sort(), 'each of them can be measured');
  });
  await test('a rule holds on the channels it names, or on all of them; what nobody knows is not asked for, and a rule that says nothing clear, or is worth nothing, asks nothing', async () => {
    const r = await world().page(ME), by = Object.fromEntries(r.rows.map(x => [x.t, x])); assert.deepStrictEqual(r.rules.map(x => [x.h, x.points, x.ch]), [['ShortTitle', 30, ['airbnb', 'vrbo']], ['Photos', 50, []], ['Rated', 20, []]]);
    assert.deepStrictEqual(by.Loft.channels.map(c => [c.name, c.score, c.rating, c.reviews]), [['Airbnb', 70, 9.8, 80], ['Booking.com', 71, 7.5, 4]], 'its title is too long for the one, and its rating too low on the other'); assert.deepStrictEqual([by.Loft.score, by.Cabin.score, r.score], [71, 38, 54]);
    assert.deepStrictEqual(Object.keys(by).sort(), ['Cabin', 'Loft'], 'one that is live nowhere has no score, nor has one whose settings are not theirs'); assert.deepStrictEqual(by.Cabin.channels[0].rating, null);
  });
  await test('what raises the score most is first, of a listing and of all of them', async () => {
    const r = await world().page(ME), title = i => r.rules[i].h; assert.deepStrictEqual(r.rows.find(x => x.t === 'Loft').todo.map(t => [title(t.i), t.on, t.gain]), [['ShortTitle', ['Airbnb'], 15], ['Rated', ['Booking.com'], 14.3]]); assert.deepStrictEqual(r.first.map(x => [title(x.i), x.n, x.gain, x.of.map(l => l.t)]), [['Photos', 1, 31.3, ['Cabin']], ['ShortTitle', 1, 7.5, ['Loft']], ['Rated', 1, 7.1, ['Loft']]]);
  });
  await test('one listing opens with its photos and its words under the names Mench gives them, and says whether they can be changed here', async () => {
    const x = (await world().page(ME, { listing: '@s1' })).one; assert.deepStrictEqual([x.words, x.photos.length, x.write, x.is.amenities], [[{ k: 'Title', name: 'The Title', v: 'A title that is far too long' }, { k: 'Summary', name: 'The Summary', v: 'Bright and\n\n quiet' }, { k: 'Space', name: 'The Space', v: '' }, { k: 'HouseRules', name: 'The HouseRules', v: 'No parties' }], 3, '', 2]);
    assert.strictEqual((await world({ can: [] }).page(ME, { listing: 'S1' })).one.write, 'read'); await assert.rejects(world().page(ME, { listing: 'S3' }), Say); assert.strictEqual((await world({ wait: [{ k: 0, to: 'A cabin by the wild sea', state: 'waiting' }] }).page(ME, { listing: 'S2' })).one.is.title, 23, 'what is on its way is there already');
  });
  await test('what is still being read is never taken for nothing', async () => {
    assert.deepStrictEqual([await world({ loading: true }).page(ME), await world({ there: { loading: true } }).count(ME), await world({ there: { none: true } }).page(ME), await world().count(ME), await world().count({ id: 7, viaKey: true })], [{ ok: true, ready: true, loading: true }, null, { ok: true, ready: true, none: true, may: false }, 54, null]); await assert.rejects(world().page(null), Refuse);
  });
  console.log(process.exitCode ? 'listing studio: some tests failed' : 'listing studio: ' + passed + ' tests passed');
})();
