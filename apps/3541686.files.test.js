// The photos and files that come with a message (apps/3541686.files.js): where they are fetched, whose they become, and what a reader of the conversation is shown. What Mench is, in full: https://mench.com/about
// Run: node apps/3541686.files.test.js
'use strict';
const assert = require('assert'), mench = require('../interactions'), make = require('./3541686.files'), { counted, bare } = make, is = assert.deepStrictEqual;
let passed = 0; const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n', e); } };

(async () => {
  await test('the line that counts what came with a message is known, and nothing a guest writes like it', () => {
    is(['Look\n(1 attachment)', 'Look\n(3 attachments)', '(no words)\n(2 pictures or files)', 'We are (2 adults)', 'Look\n(4 guests)', ''].map(counted), [1, 3, 2, 0, 0, 0]);
    is([bare('Look at this\n\n(1 attachment)'), bare('(no words)\n(1 attachment)')], ['Look at this', '']);
  });
  const was = mench.links, page = { 'https://a.test/door.jpg': { status: 200, bytes: Buffer.from('door') }, 'https://api.test/Media/ME1': { status: 307, headers: { location: 'https://cdn.test/x?sig=1' } }, 'https://cdn.test/x?sig=1': { status: 200, bytes: Buffer.from('leak') }, 'https://a.test/gone.jpg': { status: 403 } };
  const asked = [], kept = [], said = [], tied = new Map(), held = new Map(); let clock = 1e12, again = 0; mench.links = async (q, w) => (tied.get(w.intent_in) || []).map(id => ({ entity_in: id }));
  const pms = { reach: async id => ({ conn: { id, pms: { adapter: 1 } } }), clientFor: async id => ({ of: id }), readSoon: (...a) => { again++; said.push(a.slice(0, 3)); }, engine: { ids: async () => ({ field: new Map([['ConversationID', 77]]) }), attach: async (site, by, intent, ids) => { tied.set(intent, [...(tied.get(intent) || []), ...ids]); said.push([site, by, intent, ids]); return 3; } },
    adapterOf: c => (c.id === 9 ? {} : { files: async (client, all, may) => all.map(f => (f.at === 'none' ? null : f.at === 'bytes' ? { bytes: Buffer.from(f.of + ':' + (may.most > 0)) } : f.at === 'heavy' ? { bytes: Buffer.alloc(may.most + 1) } : f.at === 'mms' ? { url: 'https://api.test/Media/ME1', headers: { authorization: 'Basic x' } } : { url: f.at })) }) };
  const files = make({ q: null, pms, now: () => clock, siteOf: async id => ({ id, host: 'test.com' }), call: async (url, o) => { asked.push([url, o.headers.authorization || '']); return page[url] || { status: 404 }; },
    kept: f => f.type === 'image/png' || f.ext === 'pdf',
    keep: async (site, by, bytes) => { if (String(bytes) === 'bad') throw new Error('of a kind that is not kept'); kept.push([site.host, by.id, String(bytes)]); const id = 500 + kept.length; held.set(id, { handle: 'Photo' + id, url: '/Media/s' + id + '.jpg', kind: 'photo', sealed: true }); return { id, handle: 'Photo' + id }; },
    among: async ids => new Map(ids.filter(i => tied.has(i)).map(i => [i, tied.get(i).map(x => held.get(x))])) });

  await test('each file is fetched where its app says, kept locked as the connection\'s, and shown by its message; where the app sends on, its key is not sent along', async () => {
    is(await files.brought({ conn: 5, site: 1, msgs: [{ intent: 21, at: 999999990, files: [{ at: 'https://a.test/door.jpg' }, { at: 'none' }, { at: 'https://a.test/gone.jpg' }] }, { intent: 22, at: 999999999, files: [{ at: 'mms' }] }] }), 2);
    is(kept, [['test.com', 5, 'door'], ['test.com', 5, 'leak']]); is(said, [[1, 5, 21, [501]], [1, 5, 22, [502]]]); is(asked, [['https://a.test/door.jpg', ''], ['https://a.test/gone.jpg', ''], ['https://api.test/Media/ME1', 'Basic x'], ['https://cdn.test/x?sig=1', '']]);
  });
  await test('what is there is not fetched again, what could not be had only after a while, and an app that says of no file where it lies is left alone', async () => {
    asked.length = 0; is(await files.brought({ conn: 5, site: 1, msgs: [{ intent: 22, at: 999999999, files: [{ at: 'mms' }] }] }), 0); is(asked, []); is(await files.brought({ conn: 9, site: 1, msgs: [{ intent: 23, at: 999999999, files: [{ at: 'mms' }] }] }), 0);
    const lost = { conn: 5, site: 1, msgs: [{ intent: 24, at: 999999999, files: [{ at: 'https://a.test/gone.jpg' }] }] }; await files.brought(lost); await files.brought(lost); is(asked.length, 1); clock += 61 * 60000; await files.brought(lost); is(asked.length, 2);
  });
  await test('a mailbox hands its files over as bytes: they are kept and shown the same way, nothing is fetched anywhere, and one larger than may be kept is left out', async () => {
    const n = kept.length; asked.length = 0; said.length = 0; is(await files.brought({ conn: 5, site: 1, msgs: [{ intent: 26, at: 999999999, files: [{ of: 'm4', at: 'bytes' }, { at: 'heavy' }] }] }), 1);
    is([kept.slice(n), said, asked], [[['test.com', 5, 'm4:true']], [[1, 5, 26, [501 + n]]], []]);
    // a mailbox says what each file is: one of a kind that is never kept is not asked for, and a message whose other files all show is left alone
    const n2 = kept.length; said.length = 0; is(await files.brought({ conn: 5, site: 1, msgs: [{ intent: 27, at: 999999999, files: [{ of: 'p', at: 'bytes', type: 'image/png', ext: 'png' }, { of: 'w', at: 'bytes', type: 'application/msword', ext: 'doc' }, { of: 'i', at: 'bytes', type: 'application/octet-stream', ext: 'pdf' }] }, { intent: 28, at: 999999999, files: [{ of: 'w', at: 'bytes', type: 'text/calendar', ext: 'ics' }] }] }), 2);
    is([kept.slice(n2).map(k => k[2]), said.map(x => x[2])], [['p:true', 'i:true'], [27]]); clock += 61 * 60000; is(await files.brought({ conn: 5, site: 1, msgs: [{ intent: 27, at: 999999999, files: [{ of: 'p', at: 'bytes', type: 'image/png', ext: 'png' }, { of: 'w', at: 'bytes', type: 'application/msword', ext: 'doc' }, { of: 'i', at: 'bytes', type: 'application/octet-stream', ext: 'pdf' }] }] }), 0); is(kept.length, n2 + 2);
  });
  await test('of a whole account only the newest are fetched, and the older ones of a conversation once somebody opened it', async () => {
    const e = { conn: 5, site: 1, head: 40, msgs: [{ intent: 41, at: clock / 1000 - 40 * 86400, files: [{ at: 'https://a.test/door.jpg' }] }] }, intents = mench.intents, links = mench.links; asked.length = 0; is(await files.brought(e), 0); is(asked, []);
    mench.intents = async () => [{ id: 40 }]; mench.links = async (q, w) => (w.entity_in === 77 ? [{ conn: 5, value: 'c4' }] : links(q, w)); await files.shown({ ok: true, tag: 'Older', items: [{ type: 'msg', no: 41, text: 'Look\n(1 attachment)' }] }); await new Promise(r => setTimeout(r, 5)); mench.intents = intents; mench.links = links; is(await files.brought(e), 1); again = 0; said.length = 0;
  });
  await test('a reader is shown each message with its files, without the line that counted them and without the file among whom it is for; one that lacks them has its conversation asked for again, once', async () => {
    const t = { ok: true, tag: 'Talk', items: [{ type: 'msg', no: 21, text: 'The door\n(1 attachment)', to: [{ handle: 'Ana' }, { handle: 'Photo501' }] }, { type: 'act', tag: 'x' }, { type: 'msg', no: 30, text: 'Hi', to: [] }] }, out = await files.shown(t);
    is(out.items[0], { type: 'msg', no: 21, text: 'The door', to: [{ handle: 'Ana' }], files: [{ handle: 'Photo501', url: '/Media/s501.jpg', kind: 'photo' }] }); is(out.items.slice(1), t.items.slice(1)); is(again, 0);
    // where only some of its files could be kept, the line says how many more there are, and the conversation is not asked for again
    const some = async text => (await files.shown({ ok: true, tag: 'Talk', items: [{ type: 'msg', no: 21, text }] })).items[0].text; is([await some('The door\n(3 attachments)'), await some('(no words)\n(2 pictures or files)'), await some('The door')], ['The door\n(2 more that are not shown here)', '(1 more that is not shown here)', 'The door']); is(again, 0);
    const old = { ok: true, tag: 'Old', items: [{ type: 'msg', no: 31, text: '(no words)\n(1 attachment)' }] }, intents = mench.intents, links = mench.links; mench.intents = async () => [{ id: 31 }]; mench.links = async (q, w) => (w.entity_in === 77 ? [{ conn: 5, value: 'c1' }] : links(q, w)); said.length = 0;
    is((await files.shown(old)).items[0].text, '(no words)\n(1 attachment)'); await files.shown(old); await new Promise(r => setTimeout(r, 5)); is(said, [[5, 'Conversations', 'c1']]); mench.intents = intents; is(await files.shown(null), null);
  });
  mench.links = was; if (!process.exitCode) console.log('the files of messages: ' + passed + ' tests passed');
})();
