// Many apps at once, and many skills of them (3900164.catalogue.js). With MENCH_TEST_PG, the name of a scratch database, a list is brought onto a Mench. Run: node --test apps/3900164.catalogue.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const Catalogue = require('./3900164.catalogue'), Mench = require('../engine/mench.js'), pub = require('../publish'), born = require('../born');

test('no word of a list is a reference, whatever stands before it, and an address stays as it is', () => {
  const said = Catalogue.told('Mentions @ann and #plan (see #42), "@bo", :@all\r\n@Skills\n-@x\n\n\n\nor ann@example.com, C# and 5 @ 3   ');
  assert.deepStrictEqual(Mench.tokenize(said).flatMap(l => l.segs.filter(s => s.ref)), []); assert.match(said, /ann@example\.com, C# and 5 @ 3$/); assert.ok(!/\n\n\n|\r/.test(said));
});
test('a hashtag is cut where a word of it begins, and one that is taken is tried with a number', () => {
  const long = 'GithubActionsCreateOrUpdateEnvironmentSecretForRepositoryInOrganization', cut = Catalogue.short(long); assert.strictEqual(cut, 'GithubActionsCreateOrUpdateEnvironmentSecretFor'); assert.strictEqual(Catalogue.short('GmailSend'), 'GmailSend');
  assert.strictEqual(Catalogue.short('a'.repeat(80)).length, 55, 'one with no word in it is cut at the last letter there may be'); assert.deepStrictEqual(Catalogue.tries('GmailSend').slice(0, 3), ['GmailSend', 'GmailSend2', 'GmailSend3']); assert.ok(Catalogue.tries('A'.repeat(55)).every(t => t.length <= 55) && new Set(Catalogue.tries('A'.repeat(55))).size === 9);
});
test('a skill says what it is called, what it does after an empty line, and what it is a skill of', () => {
  assert.strictEqual(Catalogue.wordsOf({ name: 'Send', does: 'Sends it.' }, 5, 6), 'Send\n\nSends it.\n\n@5\n@6'); assert.strictEqual(Catalogue.wordsOf({ name: 'Send', does: '' }, 5, 6), 'Send\n\n@5\n@6');
});
test('nobody brings a list through a key, nor without the rights to place an app and to write what holds for everybody', async () => {
  const c = Catalogue({ q: async () => { throw new Error('nothing is asked'); }, pool: null, home: () => 1, asks: async (me, a) => a === 'MayApproveConnectors' });
  for (const me of [null, { id: 5, viaKey: true }, { id: 5, viaLoop: true }, { id: 5 }]) { await assert.rejects(c.apps({ id: 1 }, me, { apps: [] }), pub.Refuse); await assert.rejects(c.skills({ id: 1 }, me, { skills: [] }), pub.Refuse); }
});

if (process.env.MENCH_TEST_PG) test('on a Mench: each app and each skill once, what is there is left, and what is taken gets another hashtag', async () => {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (sql, args) => (await pool.query(sql, args)).rows, mench = require('../interactions'), ID = require('../ids'), N = Number;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    await q(`SELECT mench.append(12274, 12274, 12274, p_id => $1, p_value => E'@Mention\\n@\\nMention')`, [ID.MENTION]); await mench.write(q, 12274, 12274, ID.INCLUDE, { entity_in: ID.MENTIONS, entity_out: ID.MENTION });      // (the type a reference is of)
    const site = ID.ENTITY, me = { id: ID.INTENT }, entity = async (handle, under, more = {}) => { const id = await mench.write(q, site, me.id, ID.ENTITY, { value: mench.entityOf({ handle, name: more.name || handle, cover: more.cover, bio: more.bio }) }); if (under) await mench.write(q, site, me.id, ID.INCLUDE, { entity_in: under, entity_out: id }); return id; };
    const have = async h => { const id = N(await born.idOf(q, h)); return id || entity(h); }, groups = await have('ConnectorGroups'), email = await entity('EmailApps', groups, { name: 'Email' }), skill = await have('Skill'), maker = await have('SiteOfItsMaker');
    const gmail = await entity('Gmail', email), notion = await entity('Notion', 0, { bio: 'A place for notes' }), taken = await mench.write(q, site, me.id, ID.INTENT, { value: '#GmailSend\nSomething else' });
    const asked = [], media = { on: true, LIMIT: { photo: 9 }, read: async url => { asked.push(url); return /gone/.test(url) ? null : { bytes: Buffer.from('x'), type: 'image/png' }; }, takeBytes: async (b, base) => ({ url: base + '/' + b.toString() + '.png' }), namesIn: t => (/^https:\/\/here\//.test(t) ? [t] : []) };
    const c = Catalogue({ q, pool, home: () => site, asks: async () => true, media, base: async () => 'https://here', freeHandle: async (run, h) => ((await mench.entities(run, { named: h }, 'id')).length ? h + '1' : h) });
    const list = [{ name: 'Gmail', group: 'EmailApps' }, { name: 'Notion', group: '@EmailApps', is: '@notion', cover: 'https://logo/n' }, { name: 'Notion Mail', handle: 'Notion', about: 'Mail of @Notion', group: 'EmailApps', cover: 'https://logo/m', site: 'https://www.notion.com/mail' }, { name: 'Lost', group: 'Nowhere' }, { name: '8x8', group: 'EmailApps', cover: 'https://logo/gone' }];
    const seen = await c.apps({ id: site }, me, { look: true, apps: list }); assert.deepStrictEqual(seen.apps.map(a => a.found.map(u => u.handle)), [['Gmail'], ['Notion'], ['Notion'], [], []]); assert.deepStrictEqual(seen.apps[0].found[0].under, ['EmailApps']); assert.deepStrictEqual(asked, [], 'and nothing is fetched or written');
    const r = await c.apps({ id: site }, me, { apps: list }); assert.deepStrictEqual(r.apps.map(a => [a.handle, a.how, a.why]), [['Gmail', 'there', undefined], ['Notion', 'placed', undefined], ['Notion1', 'made', undefined], [undefined, 'left', 'group'], ['8x8', 'made', undefined]]);
    const [n, m, x] = await Promise.all(['Notion', 'Notion1', '8x8'].map(async h => (await mench.entities(q, { named: h }, 'id, name, cover, bio, creator'))[0])); assert.deepStrictEqual([n.cover, n.bio, m.cover, m.name, x.cover, N(m.creator)], ['https://here/x.png', 'A place for notes', 'https://here/x.png', 'Notion Mail', '', me.id]);
    assert.strictEqual(Mench.tokenize(m.bio)[0].segs.length, 1, 'its words name nobody'); assert.deepStrictEqual((await mench.links(q, { entity_in: maker, type: ID.INCLUDE, alone: true }, 'entity_out, value')).map(l => [N(l.entity_out), l.value]), [[N(m.id), 'notion.com']]);
    const again = await c.apps({ id: site }, me, { apps: list }); assert.deepStrictEqual([again.made, again.placed, again.there], [0, 0, 4], 'a second time nothing is written'); assert.strictEqual(asked.length, 4, 'but the picture nobody could read is asked for again');
    // what is there already is given what it lacks: a picture kept here for an icon, and its name as the list writes it. A picture kept here, another name and its own words stay
    const discord = await entity('Discord', email, { name: 'dis cord', cover: 'fab fa-discord', bio: 'Chat' }), dress = [{ name: 'Discord', group: 'EmailApps', cover: 'data:image/png;base64,' + Buffer.from('logo').toString('base64'), about: 'Other words' }], as = async id => (await mench.entities(q, { id }, 'name, cover, bio'))[0];
    const d = await c.apps({ id: site }, me, { apps: dress }); assert.deepStrictEqual([d.apps[0].how, d.apps[0].dressed, d.there], ['there', true, 1]); assert.deepStrictEqual({ ...(await as(discord)) }, { name: 'Discord', cover: 'https://here/logo.png', bio: 'Chat' });
    const e = await c.apps({ id: site }, me, { apps: [{ ...dress[0], cover: 'data:image/png;base64,' + Buffer.from('new').toString('base64') }] }); assert.deepStrictEqual([e.apps[0].how, e.apps[0].dressed], ['there', undefined]); assert.strictEqual((await as(discord)).cover, 'https://here/logo.png');
    const skills = [{ app: '@Gmail', tag: '#GmailSend', name: 'Send an email', about: 'Sends to #everyone.' }, { app: 'gmail', tag: 'GmailRead', name: 'Read an email', about: '' }, { app: 'Gmail', tag: 'GmailRead', name: 'Read two', about: 'Another by the same hashtag' }, { app: 'Nobody', tag: 'NobodyDoes', name: 'Nothing' }];
    const s = await c.skills({ id: site }, me, { skills }); assert.deepStrictEqual([s.made, s.there, s.other, s.left], [3, 0, [['GmailSend', 'GmailSend2'], ['GmailRead', 'GmailRead2']], [{ app: 'nobody', tag: 'NobodyDoes', why: 'app' }]]);
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: gmail, type: ID.MENTION }, 'p.hashtag, p.body, p.creator, l.num', 'l.id'); assert.deepStrictEqual(rows.map(p => [p.hashtag, N(p.creator), N(p.num)]), [['GmailSend2', site, 2], ['GmailRead', site, 2], ['GmailRead2', site, 2]]);
    assert.strictEqual(rows[0].body, 'Send an email\n\nSends to #\u200beveryone.\n\n@' + skill + '\n@' + gmail); assert.strictEqual((await mench.links(q, { entity_in: skill, type: ID.MENTION }, 'id')).length, 3); assert.strictEqual((await mench.intents(q, { id: taken }, 'body'))[0].body, 'Something else');
    const t = await c.skills({ id: site }, me, { skills }); assert.deepStrictEqual([t.made, t.there], [0, 3], 'nor is a skill written twice, the one that got another hashtag neither');
    await assert.rejects(c.skills({ id: site }, me, { skills: Array(601).fill(skills[0]) }), pub.Say);
  } finally { await pool.end(); }
});
