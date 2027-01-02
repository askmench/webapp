// How a loop says how the emails and texts of the site arrived (apps/3904406.sending.js): what it counts, what it says to do, whom it is for and over how many days. What Mench is, in full: https://mench.com/about
// Run: node apps/3904406.sending.test.js
'use strict';
const assert = require('assert'), make = require('./3904406.sending'), { compose } = make, is = assert.deepStrictEqual;
let passed = 0; const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n', e); } };
const none = { went: { emails: 0, texts: 0 }, back: { bounced: { n: 9, late: 0 }, reported: { n: 2, late: 0 } }, texts: { arrived: 0, lost: 0, why: '', stopped: 3, stoppedLately: 0 } };
const week = { went: { emails: 200, texts: 40 }, back: { bounced: { n: 12, late: 3 }, reported: { n: 2, late: 1 } }, texts: { arrived: 35, lost: 4, why: 'Nobody has that number', stopped: 3, stoppedLately: 2 } };
const to = { EmailBounced: 'https://x.test/@EmailBounced', EmailReported: 'https://x.test/@EmailReported', TextStopped: 'https://x.test/@TextStopped' };

(async () => {
  await test('where nothing went out and nothing came back there is nothing to say, whatever came back before', () => { is(compose({ ...none, days: 7 }), null); });

  await test('it says how many went out, what came back of them for the first time, and under what went wrong what to do: no address and no phone is named', () => {
    const m = compose({ ...week, days: 7, to });
    is(m.title, 'How emails and texts arrived in the last 7 days'); is(m.said, 'emails 200, took no mail 3, reported as spam 1; texts 40, did not arrive 4');
    is(m.words.split('\n'), ['## Emails', '- Went out: 200', '- [Took no mail for the first time](https://x.test/@EmailBounced): 3', '- [Reported an email as spam](https://x.test/@EmailReported): 1', '- Nothing more is sent to those addresses. Ask each of them for another one.', '',
      '## Texts', '- Went out: 40', '- Arrived: 35', '- Did not arrive: 4', '- What was said most of those: Nobody has that number', '- [Phones that answered STOP](https://x.test/@TextStopped): 2', '- No text goes to them until they send START.']);
    assert.ok(!/@[a-z0-9.]+\.[a-z]{2,}|\+\d{7,}/i.test(m.words.replace(/https:\/\/x\.test\/@\w+/g, '')));
    is(compose({ ...none, went: { emails: 1, texts: 0 }, days: 1 }).title, 'How emails and texts arrived in the last day');
  });

  await test('more addresses that take no mail than a sending to a list stops at is said, by the number Mench holds for it; fewer is not', () => {
    const over = compose({ ...week, back: { bounced: { late: 9 }, reported: { late: 0 } }, days: 7 }).words, under = compose({ ...week, back: { bounced: { late: 8 }, reported: { late: 0 } }, days: 7 }).words;      // 4 in a hundred may (numbers.test.json)
    assert.ok(/That is more than 4 in a hundred that took no mail/.test(over) && !/in a hundred/.test(under));
    assert.ok(!/Nothing more is sent/.test(compose({ ...week, back: { bounced: { late: 0 }, reported: { late: 0 } }, days: 7 }).words));      // (nothing came back: nothing is to be done)
  });

  const world = ({ may = true, counts = week, why = '' } = {}) => { const asked = [], sent = [];
    const s = make({ reach: { went: async d => { asked.push(['went', d]); return counts.went; }, tally: async d => { asked.push(['tally', d]); return counts.back; }, texts: async d => { asked.push(['texts', d]); return counts.texts; } }, can: async (id, action) => may && id === 7 && action === 'MayRunTestCases',
      at: async site => (app, on = '') => 'https://' + site.host + (app ? '/' + app : '') + (on ? '/' + on : ''), handles: async borns => Object.fromEntries(borns.map(b => [b, b + 'Now'])), writeTo: async (id, m) => { sent.push([id, m.kind, m.one, m.subject, m.text]); return why; }, now: () => 1e12 });
    return { s, asked, sent }; };
  const site = { id: 1, name: 'Mench', host: 'x.test' }, loop = { intent: 55, hashtag: 'MyReport' };

  await test('a run emails its writer, and nobody else, what came of the days since the run before it; the view says it in one line', async () => {
    const w = world(), r = await w.s.loopRun(site, { id: 7 }, loop, 1e12 - 7 * 86400000);
    is(r, { found: ['emails 200, took no mail 3, reported as spam 1; texts 40, did not arrive 4'], trouble: [] }); is(w.asked, [['went', 7], ['tally', 7], ['texts', 7]]);
    is(w.sent.map(x => x.slice(0, 4)), [[7, 'loops', 'i55', 'How emails and texts arrived in the last 7 days']]);
    assert.ok(/Took no mail for the first time: https:\/\/x\.test\/@EmailBouncedNow: 3/.test(w.sent[0][4]) && /your loop #MyReport on Mench sends it/.test(w.sent[0][4]), w.sent[0][4]);      // each list by the handle it goes by today, and how the email is stopped
  });

  await test('over how many days: since the run before, a day at the least, and as many as Mench counts sending over at the most and where no run came before', async () => {
    const days = async before => { const w = world(); await w.s.loopRun(site, { id: 7 }, loop, before); return w.asked[0][1]; };
    is([await days(1e12 - 3600000), await days(1e12 - 2 * 86400000), await days(1e12 - 90 * 86400000), await days(0)], [1, 2, 30, 30]);
  });

  await test('whoever may not run the test cases is told so and sent nothing; where nothing happened no email goes out; one that cannot be written to is said', async () => {
    const no = world({ may: false }), r = await no.s.loopRun(site, { id: 7 }, loop, 0); is([r.found, r.trouble.length, no.sent, no.asked], [[], 1, [], []]);
    const quiet = world({ counts: none }); is([await quiet.s.loopRun(site, { id: 7 }, loop, 0), quiet.sent], [{ found: [], trouble: [] }, []]);
    const lost = world({ why: 'noaddress' }), r2 = await lost.s.loopRun(site, { id: 7 }, loop, 0); is([r2.found.length, r2.trouble], [1, ['no email was sent: you keep no address that takes mail']]);
  });

  if (!process.exitCode) console.log('how sending went: ' + passed + ' tests passed');
})();
