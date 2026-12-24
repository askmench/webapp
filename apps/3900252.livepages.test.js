'use strict';
const assert = require('assert');
const L = require('./3900252.livepages');
let n = 0; const t = (name, f) => Promise.resolve().then(f).then(() => { n++; }, e => { console.error('livepages: ' + name + ' failed'); throw e; });
const page = (status, body, url) => async () => ({ status, url, text: async () => body });

(async () => {
  await t('Airbnb, as schema.org', () => {
    const html = '<script type="application/ld+json">{"@context":"https://schema.org","@type":"VacationRental","aggregateRating":{"@type":"AggregateRating","ratingCount":"61","ratingValue":4.66}}</script>';
    assert.deepStrictEqual(L.parse(html, 'https://www.airbnb.ca/rooms/1'), { rating: 4.66, of: 5, n: 61 });
  });
  await t('Booking.com with reviews and with none', () => {
    assert.deepStrictEqual(L.parse('"totalScore":{"__typename":"ReviewScoreSummary","score":9.1,"reviewsCount":37,"scoreOutOf10":9.1}', 'https://www.booking.com/hotel/ca/x.html'), { rating: 9.1, of: 10, n: 37 });
    assert.deepStrictEqual(L.parse('"totalScore":{"__typename":"ReviewScoreSummary","score":0,"reviewsCount":0,"scoreOutOf10":0}', 'https://www.booking.com/hotel/ca/x.html'), { rating: null, of: 10, n: 0 });
  });
  await t('Vrbo, escaped twice', () => {
    assert.deepStrictEqual(L.parse('x \\\\\\"guest_rating\\\\\\":4.6,\\\\\\"guest_rating_count\\\\\\":4,\\\\\\"lodging', 'https://www.vrbo.com/5181583'), { rating: 4.6, of: 10, n: 4 });
  });
  await t('a new Airbnb listing', () => assert.deepStrictEqual(L.parse('{"isNewListing":true}', 'https://www.airbnb.com/rooms/2'), { rating: null, of: 5, n: 0 }));
  await t('nothing to read', () => assert.strictEqual(L.parse('<html>hello</html>', 'https://example.com/'), null));
  await t('a page taken down, closed, refused or asking for a person', async () => {
    assert.deepStrictEqual(await L.read('https://www.airbnb.com/rooms/1', { fetcher: page(410, '', 'https://www.airbnb.ca/rooms/1') }), { lost: '410' });
    assert.deepStrictEqual(await L.read('https://booking.com/hotel/ca/a.html', { fetcher: page(200, '<html></html>', 'https://www.booking.com/searchresults.en-gb.html?closed_msg=17543042&dest_id=-575268') }), { lost: 'closed' });
    assert.deepStrictEqual(await L.read('https://www.vrbo.com/1', { fetcher: page(429, '', 'https://www.vrbo.com/1') }), { refused: '429' });
    assert.deepStrictEqual(await L.read('https://www.vrbo.com/1', { fetcher: page(200, '<title>Bot or Not?</title> please complete the captcha', 'https://www.vrbo.com/1') }), { refused: 'it asks for a person' });
    assert.deepStrictEqual(await L.read('https://x.com/1', { fetcher: async () => { throw new Error('ENOTFOUND'); } }), { refused: 'could not be reached' });
  });
  await t('a page read, and who it says it is', async () => {
    let asked = null;
    const got = await L.read('https://www.booking.com/hotel/ca/x.html', { fetcher: async (u, o) => { asked = o; return { status: 200, url: u, text: async () => '"totalScore":{"score":8.8,"reviewsCount":12}' }; } });
    assert.deepStrictEqual(got, { read: { rating: 8.8, of: 10, n: 12 } });
    assert.ok(/Mench/.test(asked.headers['user-agent']));
  });
  await t('a license number on the page, as Airbnb writes it', async () => {
    const html = '"Registration details\\u003c/b>\\u003cbr />Vancouver – STR business licence number\\u003cbr />25-194311\\u003cbr />\\u003cbr />British Columbia registration number\\u003cbr />H087820831"';
    assert.deepStrictEqual(L.shows(html, ['25-194311', 'h087820831', '25-194312', '', '123']), [true, true, false, false, false]);
    const got = await L.read('https://www.airbnb.com/rooms/1', { find: ['25-194311', 'H0000000'], fetcher: page(200, '<script type="application/ld+json">{"aggregateRating":{"ratingValue":4.5,"ratingCount":"2"}}</script>' + html, 'https://www.airbnb.ca/rooms/1') });
    assert.deepStrictEqual(got, { read: { rating: 4.5, of: 5, n: 2 }, found: [true, false] });
  });
  console.log('livepages: ' + n + ' tests passed');
})().catch(() => process.exit(1));
