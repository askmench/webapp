// Tests for apps/43017.madeup.js: a Guesty with nobody in it. Run: node apps/43017.madeup.test.js
'use strict';
const test = require('node:test'), assert = require('node:assert'), is = assert.deepStrictEqual;
require('../theirwords').stub && require('../skills').stub(); require('../numbers').stub && require('../numbers').stub();
const { world, asked } = require('./43017.madeup'), guesty = require('./43017'), { reads } = require('./7970506.demo'), DAY = 86400000;
const HOMES = '| Home | City | State | On the map | Time zone | Bedrooms | Guests | A night | Picture |\n|---|---|---|---|---|---|---|---|---|\n| Harbor Loft | Seattle | WA | 47.6, -122.3 | America/Los_Angeles | 1 | 3 | 189 | https://example.com/a.png |\n| South Porch | Austin | TX | 30.2, -97.7 | America/Chicago | 2 | 4 | 149 | |\n\n| What is said | Of each |\n|---|---|\n| The home | Big windows. |';
const ASKS = '| When | A guest writes | The team answers |\n|---|---|---|\n| Once booked | | Thank you for booking {home}, {first}! |\n| Before they arrive | May we come early? | From noon, {first}. |\n| During the stay | The wifi is gone. | Unplug it. |\n| After they left | Thank you! | Come back. |', THINKS = '| Stars | What they say |\n|---|---|\n| 5 | Spotless. |\n| 2 | It was cold. |';
const says = reads([HOMES, ASKS, THINKS], { name: 'Demo Homes', since: Date.UTC(2026, 0, 1) }), NOW = Date.UTC(2026, 6, 1, 20), nothing = () => ({ nights: new Map(), hooks: [], asked: {}, changes: [] });

test('a home holds one stay at a time, each with what it costs, and what was written of it', () => {
  const a = world(says, NOW, nothing()), live = a.bookings.filter(b => b.status === 'confirmed'); assert.ok(a.bookings.length > 40, a.bookings.length + ' stays in half a year');
  for (const l of a.listings) { const s = a.bookings.filter(b => b.listingId === l._id).sort((x, y) => x.checkInDateLocalized.localeCompare(y.checkInDateLocalized)); for (let i = 1; i < s.length; i++) assert.ok(s[i].checkInDateLocalized >= s[i - 1].checkOutDateLocalized, l.nickname + ' ' + s[i].checkInDateLocalized); }
  for (const b of live) { assert.strictEqual(b.money.hostPayout + b.money.hostServiceFee, b.money.subTotalPrice); if (b.money.isFullyPaid) assert.ok(Date.parse(b.checkIn) <= NOW, 'nobody pays before they arrive'); assert.ok(Date.parse(b.createdAt) <= NOW && b.guestsCount <= a.listings.find(l => l._id === b.listingId).accommodates); }
  is(new Set(a.guests.map(g => g.guestEmail)).size, a.guests.length, 'nobody shares an address, or two would be one person'); is(a.guests.some(g => g.guestPhone), false);
  const first = a.posts.get(a.conversations[0]._id)[0]; assert.match(first.body, /^Thank you for booking (Harbor Loft|South Porch), [A-Z][a-z]+!$/); assert.ok(a.reviews.length > 5 && a.reviews.every(r => ['airbnb2', 'bookingCom'].includes(r.channelId) && Date.parse(r.createdAt) <= NOW));
});
test('time goes on in it: what was there is there tomorrow, what is new is found by when it changed, and what a guest asks is answered in the end', () => {
  const kept = nothing(), a = world(says, NOW, kept), b = world(says, NOW + 7 * DAY, kept), was = new Map(a.bookings.map(x => [x._id, x])), since = new Date(NOW).toISOString();
  for (const x of a.bookings) { const then = b.bookings.find(y => y._id === x._id); assert.ok(then && then.checkIn === x.checkIn && then.guestId === x.guestId && then.money.fareAccommodation === x.money.fareAccommodation); }
  const fresh = b.bookings.filter(x => !was.has(x._id)); assert.ok(fresh.length && fresh.every(x => x.lastUpdatedAt > since), 'a stay booked meanwhile is new'); assert.ok(b.conversations.some(c => c.modifiedAt > since));
  const all = [...world(says, NOW + 400 * DAY, kept).posts.values()].flat(), asks = all.filter(p => p.sentBy === 'guest').length, answers = all.filter(p => p.sentBy === 'host' && /From noon|Unplug it|Come back/.test(p.body)).length; assert.ok(asks > 50 && asks - answers < 12, asks + ' asked, ' + answers + ' answered');
  let waits = 0; for (let k = 0; k < 40; k++) waits += [...world(says, NOW + k * DAY, kept).posts.values()].filter(p => p[p.length - 1].sentBy === 'guest').length; assert.ok(waits > 20, 'some always wait: ' + waits);
});
test('the connector reads it as it reads anybody\'s, with its own keys, and everything else goes where it went', async () => {
  const went = [], keys = { id: 'demoA1b2C3d4E5f6', secret: 's'.repeat(32), token: 'demoToken' }, kept = nothing(), g = guesty({ fetch: asked(async () => keys, async () => world(says, NOW, kept), async url => { went.push(String(url)); return new Response('{}', { status: 500 }); }), perMinute: 60000 });
  const { token } = await g.issue({ clientId: keys.id, clientSecret: keys.secret }); is(token, keys.token); const c = g.open({ lane: 'a', token }); is((await g.account(c)).name, 'Demo Homes');
  const rows = []; for await (const p of c.pages('/reservations-v3/search', { sort: 'createdAt' }, { most: 50 })) rows.push(...p.rows); is(rows.length, world(says, NOW, kept).bookings.length); is(went, []);
  await assert.rejects(g.issue({ clientId: keys.id, clientSecret: 'x'.repeat(32) })); is(went, [], 'a wrong secret is refused here'); await assert.rejects(g.issue({ clientId: 'somebodyElses123', clientSecret: 'y'.repeat(32) })); assert.ok(went.length && went.every(u => u.startsWith('https://open-api.guesty.com/')));
});
