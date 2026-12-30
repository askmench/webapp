// The skills of the apps (7704290.many.js): how many each app has, and some of them by their app or by what somebody types. With MENCH_TEST_PG, the name of a scratch database, on a Mench. Run: node --test apps/7704290.many.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const many = require('./7704290.many'), pub = require('../publish'), born = require('../born'), ID = require('../ids'), N = Number;

test('what somebody types is looked for by the words in it, each of them the beginning of one', () => {
  assert.deepStrictEqual(many.wordsOf('  Create an  Invoice! (été)'), ['create', 'an', 'invoice', 'été']); assert.strictEqual(many.asked(['create', 'inv']), 'create:* & inv:*'); assert.deepStrictEqual(many.wordsOf('@ & | !'), []);
  assert.strictEqual(many.wordsOf('a b c d e f g h i j').length, 8);
});
test('a word that is the name of an app narrows them to it, and the rest are what is looked for among its skills', () => {
  const apps = [{ id: 1, words: ['slack'] }, { id: 2, words: ['google', 'sheets'] }, { id: 3, words: ['google', 'docs'] }], of = text => many.namesOf(many.wordsOf(text), apps);
  assert.deepStrictEqual(of('send slack message'), { apps: [1], rest: ['send', 'message'] }); assert.deepStrictEqual(of('google sheets add row'), { apps: [2], rest: ['add', 'row'] }, 'the one that holds the most of them'); assert.deepStrictEqual(of('google'), { apps: [2, 3], rest: [] }); assert.strictEqual(of('send a message'), null);
});
test('an app whose whole name is typed comes first, and one of which a word is typed does not', () => {
  const apps = [{ id: 1, handle: 'Slack', name: 'Slack' }, { id: 2, handle: 'GoogleCalendar', name: 'Google Calendar' }, { id: 3, handle: 'calendar', name: 'Calendar' }, { id: 4, handle: 'ZohoInvoice', name: 'Zoho Invoice' }, { id: 5, handle: 'SevenRooms', name: '7rooms!' }], of = text => many.wholeOf(many.wordsOf(text), apps);
  assert.deepStrictEqual(of('slack'), { apps: [1], rest: [] }); assert.deepStrictEqual(of('send slack message'), { apps: [1], rest: ['send', 'message'] }); assert.deepStrictEqual(of('google calendar event'), { apps: [2], rest: ['event'] }, 'the longest name'); assert.deepStrictEqual(of('calendar event'), { apps: [3], rest: ['event'] });
  assert.deepStrictEqual(of('sevenrooms book'), { apps: [5], rest: ['book'] }, 'by its handle too'); assert.strictEqual(of('invoice'), null); assert.strictEqual(of(''), null);
});

if (process.env.MENCH_TEST_PG) test('on a Mench: each app has the skills that are in place, whatever is written counts at once, and they are given some at a time', async () => {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (sql, args) => (await pool.query(sql, args)).rows, mench = require('../interactions');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); await q(`SELECT setval('mench.interactions_id_seq', (SELECT max(id) FROM mench.interactions))`);
    await q(`SELECT mench.append(12274, 12274, 12274, p_id => $1, p_value => E'@Mention\\n@\\nMention')`, [ID.MENTION]); await mench.write(q, 12274, 12274, ID.INCLUDE, { entity_in: ID.MENTIONS, entity_out: ID.MENTION });      // (the type a reference is of)
    const site = ID.ENTITY, entity = async (handle, under, by = site) => { const id = await mench.write(q, site, by, ID.ENTITY, { value: mench.entityOf({ handle, name: handle }) }); if (under) await mench.write(q, site, site, ID.INCLUDE, { entity_in: under, entity_out: id }); return id; };
    const have = async h => N(await born.idOf(q, h)) || entity(h), groups = await have('ConnectorGroups'), kind = await have('Skill'), limit = await entity('OnlyThese'), team = await entity('Team'), ann = await entity('Ann'), group = await entity('ChatApps', groups), slack = await entity('Slack', group), gmail = await entity('Gmail', group, ann), tab = await entity('SlackCalls', group);      // (a tab of Slack)
    const skill = async (tag, title, by, refs, limited) => { const id = await mench.write(q, site, by, ID.INTENT, { value: '#' + tag + '\n' + title + '\n\nDoes it.\n' + refs.map(r => '@' + r).join('\n') }); for (const r of refs) await mench.write(q, site, by, ID.MENTION, { entity_in: r, intent_in: id }); if (limited) await mench.write(q, site, by, ID.INCLUDE, { entity_in: limit, intent_in: id }).catch(() => {}); return id; };
    let clock = 1e6; const m = many({ q, pub, kinds: async () => [kind], spaces: async () => [team], makers: async () => [site], over: async () => new Map([[tab, slack]]), LIMITS: [], now: () => clock });
    const post = await skill('SlackPost', 'Post a message', site, [kind, slack]), find = await skill('SlackFind', 'Find a channel', site, [kind, slack]), both = await skill('MailToSlack', 'Post an email', site, [kind, slack, gmail]);
    const hers = await skill('GmailSend', 'Send an email', ann, [kind, gmail]), offered = await skill('AnnIdea', 'Post for me', ann, [kind, slack]), ours = await skill('TeamRule', 'Post politely', site, [kind, slack, team]), plain = await skill('Answer', 'Answer by it', site, [kind]);
    const r = await m.look(); assert.deepStrictEqual([...r.counts].sort((a, b) => a[0] - b[0]), [[slack, 3], [gmail, 2]].sort((a, b) => a[0] - b[0]), 'what whoever runs Mench wrote, and what the maker of an app wrote for it'); assert.strictEqual(r.n, 4, 'one of two apps counts once in all');
    assert.deepStrictEqual([...r.own].sort((a, b) => a - b), [offered, ours, plain].sort((a, b) => a - b), 'the others: what waits for a yes, what names a space, and what is of no app');
    const more = await skill('SlackReact', 'React to a message', site, [kind, slack]); assert.strictEqual((await m.look()).counts.get(slack), 3); clock += 1500; const now = await m.look(); assert.deepStrictEqual([now.counts.get(slack), now.n, now.own.size], [4, 5, 3], 'what is new counts within a second or so, and nothing else is read again');
    const named = async x => (await m.part(x)).rows.map(p => p.hashtag); assert.deepStrictEqual(await named({ of: [slack] }), ['SlackFind', 'SlackPost', 'MailToSlack', 'SlackReact'], 'those of one app, by their names');
    const two = await m.part({ of: [slack], most: 2 }), rest = await m.part({ of: [slack], most: 2, from: 2 }); assert.deepStrictEqual([two.rows.length, two.more, two.n, rest.rows.length, rest.more], [2, true, 4, 2, false]); assert.deepStrictEqual((await m.part({ of: [gmail] })).rows.find(p => p.id === both).apps.sort((a, b) => a - b), [slack, gmail].sort((a, b) => a - b), 'each with every app it is of');
    assert.deepStrictEqual((await named({ words: 'post' })).sort(), ['MailToSlack', 'SlackPost']); assert.deepStrictEqual((await named({ words: 'gmail send' })), ['GmailSend']); assert.deepStrictEqual((await named({ words: 'slack mess' })).sort(), ['SlackPost', 'SlackReact'], 'of the app that is named, those that hold the rest'); assert.deepStrictEqual([await named({ words: 'politely' }), await named({ words: '' }), await named({ words: 'nothing' })], [[], [], []], 'what is of a space is not among them');
    const list = await skill('InvoiceAppList', 'List all', site, [kind, gmail]), make = await skill('SlackMakeOne', 'Make an invoice for them', site, [kind, slack]); assert.deepStrictEqual(await named({ words: 'invoice' }), ['SlackMakeOne', 'InvoiceAppList'], 'the ones whose title says it, before those whose hashtag does');
    const pass = await skill('GmailPass', 'Pass a slack message on', site, [kind, gmail]); assert.deepStrictEqual((await named({ words: 'slack' })).slice(-1), ['GmailPass'], 'every skill of Slack, once its name is typed, before one of another app that says it');
    assert.deepStrictEqual(await named({ words: 'slack message' }), ['SlackPost', 'SlackReact', 'GmailPass']); assert.ok(pass);
    const call = await skill('CallSomebody', 'Call somebody', site, [kind, tab, slack]); clock += 1500; const then = await m.look(); assert.deepStrictEqual([then.counts.get(slack), then.counts.get(tab)], [6, undefined], 'the skills of a tab are those of the app it is a tab of, each once');
    assert.deepStrictEqual((await m.part({ of: [slack], words: 'call' })).rows.map(p => p.id), [call]); assert.strictEqual((await m.apps()).find(a => a.id === tab).at, slack);
    // what using one comes to is said with it, and one that says nothing of it says nothing. It is counted as before: what it references besides makes it no other app's
    const reads = await have('Reads'), look = await skill('SlackHistory', 'Read a channel', site, [kind, slack, reads]); clock += 1500; born.forget(); const last = many({ q, pub, kinds: async () => [kind], spaces: async () => [team], makers: async () => [site], over: async () => new Map([[tab, slack]]), LIMITS: [], now: () => clock }), seen = (await last.part({ of: [slack] })).rows;
    assert.deepStrictEqual([seen.find(p => p.id === look).effect, seen.find(p => p.id === post).effect, seen.find(p => p.id === look).apps], ['reads', undefined, [slack]]); assert.strictEqual((await last.look()).counts.get(slack), 7);
    assert.ok(post && find && hers && more && list && make);
  } finally { await pool.end(); }
});
