// The email of somebody's day (apps/3904406.day.js). Run: node apps/3904406.day.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), make = require('./3904406.day'), { compose, since } = make; let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };
const H = 3600000, now = Date.parse('2026-12-31T15:00:00Z'), at = (app, on = '') => 'https://site.test' + (app ? '/' + app : '') + (on ? (on[0] === '?' ? '' : '/') + on : '');
const parts = ['waits', 'messages', 'tasks', 'homes', 'news'].map(key => ({ key, name: 'Part ' + key })), needs = [{ key: 'cleans', name: 'Cleanings to look at' }, { key: 'owed', name: 'Not paid yet' }], x = { at, now, today: '2026-12-31', last: now - 24 * H, needs };
is([since(1000), since(H), since(5 * H), since(30 * H), since(80 * H)], ['less than an hour', 'an hour', '5 hours', 'a day', '3 days']);

const got = {
  waits: { waits: [{}, { kind: 'yesno', its: [{ hashtag: 'Red', title: 'Shall it be red?' }] }] },
  messages: { matching: 7, threads: [{ tag: 'S1', title: 'Conversation with a guest', called: 'Mia [VIP]', listing: { name: 'R201' }, time: new Date(now - 50 * H).toISOString() }, { tag: '@Ana', title: 'Ana', time: new Date(now - H).toISOString() }, ...Array.from({ length: 5 }, (_, i) => ({ tag: 'S' + (i + 2), title: 'Guest ' + i, time: new Date(now).toISOString() }))] },
  tasks: [{ hashtag: 'Clean', title: 'Clean R201', forMe: true, due: '2026-12-31T16:00' }, { hashtag: 'Bill', title: 'Pay the bill', forMe: true, due: '2026-12-29' }, { hashtag: 'Later', title: 'Later', forMe: true, due: '2027-01-02' }, { hashtag: 'Done', title: 'Done', forMe: true, done: true, due: '2026-12-01' }, { hashtag: 'Theirs', title: 'Theirs', due: '2026-12-01' }],
  homes: { arrivals: [{}, {}], departures: [{}], needs: { cleans: 1, owed: 0 } },
  news: { intents: [{ hashtag: 'New', title: 'Something new', author: { name: 'Bo' }, time: new Date(now - 3 * H).toISOString() }, { hashtag: 'Old', title: 'Something old', author: { name: 'Bo' }, time: new Date(now - 90 * H).toISOString() }] }
};
const m = compose({ parts, got, day: 'Thursday, December 31', x });
is(m.title, 'Thursday, December 31: 2 for your yes, 7 conversations to answer, 2 tasks to do');
is(m.words.split('\n'), ['## Part waits', '- [2 things wait for your yes](https://site.test/atwork)', '- [Shall it be red?](https://site.test/Red)', '', '## Part messages', '- [Mia (VIP)](https://site.test/messages/S1), R201: waits for 2 days', '- [Ana](https://site.test/messages/@Ana): waits for an hour',
  ...[0, 1, 2].map(i => '- [Guest ' + i + '](https://site.test/messages/S' + (i + 2) + '): waits for less than an hour'), '- [All 7](https://site.test/messages)', '', '## Part tasks', '- [Pay the bill](https://site.test/Bill): 2 days late', '- [Clean R201](https://site.test/Clean): due today', '',
  '## Part homes', '- [2 guests arrive, 1 leaves](https://site.test/today)', '- Cleanings to look at: 1', '', '## Part news', '- [Something new](https://site.test/New), Bo'], 'each part under its name, late work first, and what is older than the run before left out');
const talks = { matching: 4, sources: [{ handle: '~people', own: true, pending: 1 }, { handle: '~ai', own: true, pending: 2 }, { handle: '~apps', own: true, pending: 1 }], threads: [{ tag: '@Loops', kind: 'apps', title: 'Loops', time: x.now }, { tag: '@Ana', kind: 'people', title: 'Ana' }, { tag: '@Claude', kind: 'ai', title: 'Claude' }] };
is(compose({ parts, got: { messages: talks }, day: 'D', x }).words, '## Part messages\n- [Ana](https://site.test/messages/@Ana)', 'what an AI model or an app said waits for no answer'); is(compose({ parts, got: { messages: { ...talks, matching: 3 } }, day: 'D', x }), null);
is(compose({ parts: [parts[4], parts[0]], got, day: 'D', x }).words.startsWith('## Part news'), true, 'in the order Mench has them'); is(compose({ parts, got: { waits: { waits: [] }, tasks: [], news: { intents: [] } }, day: 'D', x }), null, 'nothing to say is no email');

(async () => {
  const sent = [], menus = { YourDaySays: parts, TodayNeeds: needs }, base = { reads: Object.fromEntries(Object.keys(got).map(k => [k, async () => got[k]])), menu: async h => menus[h], at: async () => at, today: async () => '2026-12-31', writeTo: async (id, o) => { sent.push([id, o]); return ''; }, now: () => now }, loop = { hashtag: 'MyDay', intent: 9 };
  const day = make(base), r = await day.loopRun({ name: 'Site' }, { id: 5 }, loop); is([r.found.length, r.trouble, sent.length, sent[0][0], sent[0][1].kind, sent[0][1].one], [1, [], 1, 5, 'loops', 'i9'], 'its writer alone is written to, and can stop it'); assert.match(sent[0][1].text, /Pay the bill: https:\/\/site\.test\/Bill: 2 days late/); assert.match(sent[0][1].html, /<a href="https:\/\/site\.test\/Bill"/); assert.match(sent[0][1].text, /Yesterday on one page: https:\/\/site\.test\/daybyday\?on=2026-12-30/);
  const some = make({ ...base, reads: { ...base.reads, tasks: async () => { throw new Error('no'); } } }), s = await some.loopRun({ name: 'Site' }, { id: 5 }, loop); is([s.found.length, /Part tasks/.test(s.trouble[0]), /Part tasks/.test(sent[1][1].text)], [1, true, false], 'a part that cannot be read is left out, and that is said');
  const none = make({ ...base, reads: {} }); is([await none.loopRun({ name: 'Site' }, { id: 5 }, loop), sent.length], [{ found: [], trouble: [] }, 2], 'nothing to say, and nothing is sent');
  const stopped = make({ ...base, writeTo: async () => 'one' }), lost = make({ ...base, writeTo: async () => 'noaddress' }); is([(await stopped.loopRun({ name: 'Site' }, { id: 5 }, loop)).trouble, (await lost.loopRun({ name: 'Site' }, { id: 5 }, loop)).trouble.length], [[], 1], 'one they stopped is no trouble, one that could not be sent is');
  console.log('the email of a day: ' + n + ' tests passed');
})().catch(e => { console.error(e); process.exit(1); });
