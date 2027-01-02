// The saved replies offered where somebody answers a guest (apps/3541686.replies.js): which are offered, how they read for a home, and that an answer says which one it was sent from. Run: node apps/3541686.replies.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { writes } = require('../tools/standin'), born = require('../born'), make = require('./3541686.replies'), { blanks } = make, { LISTED_INTENT: LISTED, REPLY } = require('../ids');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
class Say extends Error {}
const KIND = 70, FOLDER = 71, LANGUAGE = 72, GONE = 73, PART = 74, LIST = 90, CONN = 10, SAM = { id: 1, handle: 'Sam' }, SITE = { id: 7 };
born.idOf = async (q, h) => (h === 'SentFromTemplate' ? LIST : 0);

/* One connection with three saved replies: one long one in two parts, one kept in a folder, and one its service has no more. `mine`: the messages Sam wrote in the conversation 500 */
function world({ place = true, mine = [601] } = {}) {
  const made = [], asked = [], body = (title, words) => title + '\n;@' + CONN + '\n@' + KIND + ' x\n\n' + words;
  const held = [{ id: 101, hashtag: 'Wifi', body: body('Wifi', 'Hello {{guest_first_name}}, the network is {{wifi name}}.'), part: null, head: null }, { id: 102, hashtag: 'Long', body: body('House rules', 'No parties.'), part: null, head: null },
    { id: 103, hashtag: 'Long2', body: body('House rules, part 2', 'No smoking.'), part: '2', head: 102 }];
  const q = async (sql, a = []) => { const wrote = writes(sql, a, c => { made.push(c); return 900 + made.length; }); if (wrote) return wrote; asked.push(sql);
    if (/AS part/.test(sql)) return held;
    if (/l\.intent_in, l\.entity_in, l\.value/.test(sql)) return [{ intent_in: 101, entity_in: FOLDER, value: 'Vancouver Rentals' }, { intent_in: 101, entity_in: LANGUAGE, value: 'en' }];
    if (sql.includes('entity_type = ' + REPLY)) return mine.map(id => ({ id }));
    if (sql.includes('entity_type = ' + LISTED)) return made.filter(c => c.type === LISTED).map(() => ({ 1: 1 }));
    throw new Error('a question the stand-in does not know: ' + sql.slice(0, 160)); };
  const facts = { listing: { id: 5, facts: [['Title', 'Harbour Loft', 41]] }, stay: { facts: [['Guest Name', 'Liam Lopez', 42]] } }, p = { id: 300, handle: 'Harbour', conns: new Set([CONN]), runners: new Set([1]) };
  const found = { source: { id: CONN, kin: [] }, intent: { id: 500, hashtag: 'Talk' }, row: {} };
  const app = make({ q, pub: { Say, lookup: async () => ({}), named: t => t }, born,
    pms: { engine: { ids: async () => ({ kind: new Map([['SavedReplies', KIND]]), field: new Map([['ReplyFolder', FOLDER], ['Language', LANGUAGE], ['DeletedAt', GONE], ['PartNumber', PART]]) }) }, reach: async id => ({ conn: { id, company: 300 } }) },
    inbox: { found: async (me, tag) => (tag === 'Talk' && me.id === 1 ? found : null), thread: async () => ({ about: [{ kind: 'Listing', handle: 'Home5', name: 'DT1B 100 MAIN' }, { kind: 'Reservation', handle: 'Stay9', name: 'CAX1' }] }) },
    skills: { spacesOf: async () => (place ? [p] : []) }, portfolio: { genieFacts: async (me, how) => { asked.push(how); return facts; } },
    genie: { tellsFor: async () => [{ id: 60 }], wants: { inWords: async (space, list, f) => list.map(s => ({ ...s, how: s.how.replace('{{guest_first_name}}', f.stay.facts[0][1].split(' ')[0]) })) } } });
  return { app, made, asked, found };
}

(async () => {
  await test('the blanks of a text are named once each, as they were written', () => {
    assert.deepStrictEqual(blanks('Hello {{ guest_first_name }}, {{door code}} and {{door code}}. {not one} {{\n}}'), ['guest_first_name', 'door code']);
    assert.deepStrictEqual(blanks('Nothing to fill in, 50% {off}'), []);
  });
  await test('the saved replies of a conversation read for its home and its stay: a long one with its parts, a folder where it has one, and what no fact fills named', async () => {
    const w = world(), got = await w.app.offered(SITE, SAM, '#Talk');
    assert.strictEqual(got.ok, true); assert.strictEqual(got.home, 'DT1B 100 MAIN');
    assert.deepStrictEqual(got.replies.map(r => [r.tag, r.name, r.folder, r.text, r.blanks]), [['Long', 'House rules', undefined, 'No parties.\nNo smoking.', []], ['Wifi', 'Wifi', 'Vancouver Rentals', 'Hello Liam, the network is {{wifi name}}.', ['wifi name']]]);
    assert.deepStrictEqual(w.asked.find(x => x && x.reservation), { listing: '', reservation: 'Stay9', tells: [{ id: 60 }] }, 'the facts are those of the stay, with what its project has told besides');
    assert.ok(/NOT NULL|IS NULL/.test(w.asked.find(x => /AS part/.test(x))) && w.asked.find(x => /AS part/.test(x)).includes(String(GONE)), 'one its service has no more is not asked for');
  });
  await test('where the project is not one Genie is on for, they are offered as they were written', async () => {
    const got = await world({ place: false }).app.offered(SITE, SAM, 'Talk');
    assert.deepStrictEqual(got.replies.find(r => r.tag === 'Wifi').blanks, ['guest_first_name', 'wifi name']);
  });
  await test('a conversation somebody does not read offers nothing, and says so', async () => {
    const w = world(); await assert.rejects(w.app.offered(SITE, { id: 2 }, 'Talk'), Say); await assert.rejects(w.app.offered(SITE, SAM, 'Other'), Say);
    assert.deepStrictEqual(await w.app.offered(SITE, null, 'Talk'), { signin: true });
  });
  await test('an answer that was sent from a saved reply says so once, in the name of whoever sent it, and only of a saved reply of that connection', async () => {
    const w = world(), t = { f: w.found };
    assert.strictEqual(await w.app.tie(SITE, SAM, t, '#wifi'), 1);
    assert.deepStrictEqual(w.made.map(c => [c.site, c.by, c.type, c.entity_out, c.intent_in, c.intent_out]), [[7, 1, LISTED, LIST, 601, 101]]);
    assert.strictEqual(await w.app.tie(SITE, SAM, t, 'Wifi'), 0, 'it says so already'); assert.strictEqual(w.made.length, 1);
    const other = world(); assert.strictEqual(await other.app.tie(SITE, SAM, { f: other.found }, 'Long2'), 0, 'a later part of a long one is no saved reply of its own');
    assert.strictEqual(await other.app.tie(SITE, SAM, { f: other.found }, 'Nothing'), 0); assert.strictEqual(await other.app.tie(SITE, SAM, { f: other.found }, ''), 0);
    const none = world({ mine: [] }); assert.strictEqual(await none.app.tie(SITE, SAM, { f: none.found }, 'Wifi'), 0, 'no message of theirs is there to say it of'); assert.strictEqual(none.made.length, 0);
  });
  if (!process.exitCode) console.log('saved replies in Messages: ' + passed + ' tests passed');
})();
