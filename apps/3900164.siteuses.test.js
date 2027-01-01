// Tests for apps/3900164.siteuses.js: which connection a site uses, as its follows on Mench say, and how an administrator sets it.
// Run: node apps/3900164.siteuses.test.js   (Mench here is a list of links held in memory, written through the same calls)
'use strict';
const assert = require('assert');
const born = require('../born'), siteuses = require('./3900164.siteuses'), pub = require('../publish'), { fits, writes } = require('../tools/standin');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } };
const FOLLOW = 3453406, REMOVAL = 44395, HOME = 2738, GENIE = 3585139, SHERVIN = 1, NADINE = 26696, GUEST = 555;

// A Mench of links: { id, type, entity_in, entity_out, creator, value, live }. `conns`: the connections Connectors lists, by app; `can`: which apps can do each thing for a site; `says`: the apps Mench
// places under one of them, by the handles they were born with
const CAN = { texts: ['twilio'], email: ['AWS'], files: ['AWS'], payments: ['Paypal'] };
function world({ conns = {}, admins = [SHERVIN], can = CAN, says = {} } = {}) {
  const links = [], interactions = []; let last = 1000, v = 0;
  const live = () => links.filter(l => l.live).sort((a, b) => b.id - a.id);
  const answer = (sql, args = []) => {
    if (/^(BEGIN|COMMIT|ROLLBACK)/.test(sql) || /pg_advisory_xact_lock/.test(sql)) return [];
    const wrote = writes(sql, args, ({ site: domain, by: creator, type, replaces, ...c }) => { v++;
      if (replaces) { assert.strictEqual(type, REMOVAL); const l = links.find(x => x.id === replaces); assert.ok(l && l.live, 'a link is taken back once'); l.live = false; interactions.push({ domain, creator, type, replaces }); return 0; }
      links.push({ id: ++last, type, creator, ...c, live: true }); interactions.push({ domain, creator, type, value: null, ...c }); return last; }); if (wrote) return wrote;
    if (/FROM mench\.active_entities u/.test(sql)) return [];      // (none of them goes by another handle)
    if (/AS born, c\.id/.test(sql)) return args[0].map(h => h.slice(1)).filter(h => says[h]).map(h => ({ born: h, id: 500 + Object.keys(says).indexOf(h), live: true }));
    if (/FROM mench\.active_links l/.test(sql) && Array.isArray(args[0]) && args[0][0] >= 500 && args[0][0] < 600) return says[Object.keys(says)[args[0][0] - 500]].map((born, i) => ({ list: args[0][0], id: 600 + i, handle: 'The' + born, name: 'Name of ' + born, value: null, born: born.toLowerCase() }));
    if (/FROM mench\.active_links l/.test(sql)) return live().filter(fits(sql, args)).map(l => ({ id: l.id, conn: l.entity_in, site: l.entity_out, creator: l.creator, value: l.value || '' }));
    throw new Error('a question this Mench does not know: ' + sql.slice(0, 80));
  };
  const q = async (sql, args) => answer(sql, args);
  const pool = { connect: async () => ({ query: async (sql, args) => ({ rows: answer(sql, args) }), release() {} }) };
  const pms = { ofApp: async born => conns[born] || [], does: what => can[what] || [] };
  const uses = siteuses({ q, pool, pub, pms, who: async () => admins, asks: async me => admins.includes(me.id), home: HOME, version: async () => String(v) });
  return { uses, links, interactions, follow: (conn, site, creator, value = '') => { links.push({ id: ++last, type: FOLLOW, entity_in: conn, entity_out: site, creator, value, live: true }); v++; } };
}
const TW = { id: 9001, handle: 'SuperhostTwilio', name: 'Superhost Twilio', creator: SHERVIN, company: 77 }, TW2 = { id: 9002, handle: 'OtherTwilio', name: 'Other Twilio', creator: SHERVIN, company: 77 };
const AWS = { id: 9101, handle: 'MenchAWS', name: 'Mench AWS', creator: SHERVIN, company: 77 };
const fails = async (work, kind, said) => { try { await work(); } catch (e) { assert.ok(e instanceof kind, e.message); assert.ok(said.test(e.message), e.message); return; } assert.fail('it went through'); };

(async () => {
  await test('a site that follows no connection uses none: the server falls back on what it was set up with', async () => {
    const w = world({ conns: { twilio: [TW] } });
    assert.strictEqual(await w.uses.of('twilio', HOME), null);
    assert.strictEqual(await w.uses.of('AWS', HOME), null, 'and an app nobody connected serves nobody');
  });

  await test('an administrator sets the site they are on to use a connection: one Follow from the site to the connection, written as them', async () => {
    const w = world({ conns: { twilio: [TW] } });
    const done = await w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: '@SuperhostTwilio', from: '+1 (778) 652-3521' });
    assert.deepStrictEqual(done, { ok: true, connection: 'SuperhostTwilio', app: 'twilio', on: true });
    assert.deepStrictEqual(w.interactions, [{ domain: HOME, creator: SHERVIN, type: FOLLOW, entity_in: TW.id, entity_out: HOME, value: '+17786523521' }], 'the followed is the connection, the follower the site, and the number is the link\'s value');
    const via = await w.uses.of('twilio', HOME);
    assert.ok(via.conn === TW && via.value === '+17786523521' && via.own === true);
    // said again as it stands, nothing more is written
    await w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: 'superhosttwilio', from: '+17786523521' });
    assert.strictEqual(w.interactions.length, 1);
  });

  await test('a site that follows none of its own uses the one the home site follows; its own follow comes first', async () => {
    const w = world({ conns: { twilio: [TW, TW2] } });
    await w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: 'SuperhostTwilio' });
    let via = await w.uses.of('twilio', GENIE);
    assert.ok(via.conn === TW && via.own === false, 'one press on the home site serves every site');
    await w.uses.set({ id: GENIE }, { id: SHERVIN }, { connection: 'OtherTwilio', from: '+15416553883' });
    via = await w.uses.of('twilio', GENIE);
    assert.ok(via.conn === TW2 && via.own === true && via.value === '+15416553883');
    assert.ok((await w.uses.of('twilio', HOME)).conn === TW, 'and the home site is as it was');
    const said = await w.uses.said('twilio', [HOME, GENIE]);
    assert.deepStrictEqual([...said].map(([c, s]) => [c, s.map(x => x.site)]).sort(), [[TW.id, [HOME]], [TW2.id, [GENIE]]]);
  });

  await test('a site uses one connection of an app at a time: setting another takes the first back', async () => {
    const w = world({ conns: { twilio: [TW, TW2], AWS: [AWS] } });
    await w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: 'SuperhostTwilio' });
    await w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: 'MenchAWS' });
    await w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: 'OtherTwilio' });
    assert.deepStrictEqual(w.links.filter(l => l.live).map(l => l.entity_in).sort(), [TW2.id, AWS.id], 'the first Twilio follow is removed; the AWS one, of another app, stands');
    assert.ok((await w.uses.of('twilio', HOME)).conn === TW2 && (await w.uses.of('AWS', HOME)).conn === AWS);
    assert.deepStrictEqual(w.interactions.filter(c => c.type === REMOVAL).length, 1);
    // a changed number is one follow taken back and one written
    await w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: 'OtherTwilio', from: '+15416553883' });
    assert.strictEqual((await w.uses.of('twilio', HOME)).value, '+15416553883');
    assert.strictEqual(w.links.filter(l => l.live && l.entity_in === TW2.id).length, 1);
  });

  await test('signing in at Google is lent by one connection, whichever of Google\'s apps it is to, and the one chosen last takes the other\'s place', async () => {
    const MAIL = { id: 9201, handle: 'HisGmail', name: 'His Gmail', creator: SHERVIN, company: 77 }, DATES = { id: 9202, handle: 'HisCalendar', name: 'His Calendar', creator: SHERVIN, company: 77 };
    const w = world({ conns: { GoogleWorkspace: [MAIL], GoogleCalendar: [DATES], twilio: [TW] }, can: { ...CAN, signin: ['GoogleWorkspace', 'GoogleCalendar', 'GoogleDrive'] } }), home = { id: HOME }, me = { id: SHERVIN };
    assert.strictEqual(await w.uses.lends(GENIE), null, 'nobody lends one yet'); await w.uses.set(home, me, { connection: 'SuperhostTwilio' });
    await w.uses.set(home, me, { connection: 'HisGmail' }); assert.ok((await w.uses.lends(GENIE)) === MAIL && (await w.uses.lends(HOME)) === MAIL, 'the home site\'s serves every site');
    await w.uses.set(home, me, { connection: 'HisCalendar' }); assert.ok((await w.uses.lends(GENIE)) === DATES); assert.strictEqual(await w.uses.of('GoogleWorkspace', HOME), null, 'one at a time'); assert.ok((await w.uses.of('twilio', HOME)).conn === TW, 'and nothing else is touched');
    assert.deepStrictEqual([...(await w.uses.byApp())].filter(([, what]) => what.includes('signin')).map(([h]) => h), ['GoogleWorkspace', 'GoogleCalendar', 'GoogleDrive']);
    await w.uses.set(home, me, { connection: 'HisCalendar', on: false }); assert.strictEqual(await w.uses.lends(HOME), null);
  });

  await test('taking it back takes back the follow, and the site uses the home site\'s again, or none', async () => {
    const w = world({ conns: { twilio: [TW, TW2] } });
    await w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: 'SuperhostTwilio' });
    await w.uses.set({ id: GENIE }, { id: SHERVIN }, { connection: 'OtherTwilio' });
    assert.deepStrictEqual(await w.uses.set({ id: GENIE }, { id: SHERVIN }, { connection: 'OtherTwilio', on: false }), { ok: true, connection: 'OtherTwilio', app: 'twilio', on: false });
    assert.ok((await w.uses.of('twilio', GENIE)).conn === TW);
    await w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: 'SuperhostTwilio', on: false });
    assert.strictEqual(await w.uses.of('twilio', GENIE), null);
    assert.strictEqual(await w.uses.of('twilio', HOME), null);
    const n = w.interactions.length;
    await w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: 'SuperhostTwilio', on: false });
    assert.strictEqual(w.interactions.length, n, 'taken back once: a second time writes nothing');
  });

  await test('only an administrator says which connection a site uses, and only a follow an administrator wrote counts', async () => {
    const w = world({ conns: { twilio: [TW] } });
    await fails(() => w.uses.set({ id: HOME }, null, { connection: 'SuperhostTwilio' }), pub.Refuse, /Sign in first/);
    await fails(() => w.uses.set({ id: HOME }, { id: GUEST }, { connection: 'SuperhostTwilio' }), pub.Refuse, /given that/);
    assert.strictEqual(w.interactions.length, 0);
    // a link written some other way, by a member who is no administrator, with the site as the follower: not read
    w.follow(TW.id, HOME, GUEST, '+19995550100');
    assert.strictEqual(await w.uses.of('twilio', HOME), null);
    // a member who follows the connection themself is not a site
    w.follow(TW.id, SHERVIN, SHERVIN);
    assert.strictEqual(await w.uses.of('twilio', HOME), null);
    assert.deepStrictEqual([...(await w.uses.said('twilio', [HOME, GENIE]))], []);
  });

  await test('only a connection made by whoever may choose what a site uses, that imports for a space, serves a site', async () => {
    const theirs = { id: 9003, handle: 'GuestTwilio', name: 'Guest Twilio', creator: GUEST, company: 77 }, loose = { id: 9004, handle: 'LooseTwilio', name: 'Loose Twilio', creator: SHERVIN, company: 0 };
    const w = world({ conns: { twilio: [theirs, loose], AWS: [AWS] } });
    for (const h of ['GuestTwilio', 'LooseTwilio', 'NoSuchConnection']) await fails(() => w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: h }), pub.Say, /made by whoever may choose/);
    assert.deepStrictEqual(await w.uses.offered('twilio'), []);
    assert.deepStrictEqual((await w.uses.offered('AWS')).map(c => c.handle), ['MenchAWS']);
    // a connection that was removed from Connectors serves nobody, though the follow still stands on Mench
    const gone = world({ conns: { twilio: [TW] } });
    await gone.uses.set({ id: HOME }, { id: SHERVIN }, { connection: 'SuperhostTwilio' });
    const after = siteuses({ q: async () => [], pool: null, pub, pms: { ofApp: async () => [], does: what => CAN[what] }, who: async () => [SHERVIN], home: HOME });
    assert.strictEqual(await after.of('twilio', HOME), null);
  });

  await test('the number texts go out from is written in full, and only a Twilio connection takes one', async () => {
    const w = world({ conns: { twilio: [TW], AWS: [AWS] } });
    for (const from of ['7786523521', '+1778', 'the main line', '+0123456789']) await fails(() => w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: 'SuperhostTwilio', from }), pub.Say, /country code/);
    assert.strictEqual(w.interactions.length, 0);
    await w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: 'MenchAWS', from: '+17786523521' });
    assert.strictEqual((await w.uses.of('AWS', HOME)).value, '', 'a number means nothing to another app, and is not kept');
    await w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: 'SuperhostTwilio' });
    assert.strictEqual((await w.uses.of('twilio', HOME)).value, '', 'with none, the account\'s first number that can text is used (server.js)');
  });

  await test('somebody else who may choose it sets it too, and each change is written as whoever made it', async () => {
    const w = world({ conns: { twilio: [TW, TW2] }, admins: [SHERVIN, NADINE] });
    await w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: 'SuperhostTwilio' });
    await w.uses.set({ id: HOME }, { id: NADINE }, { connection: 'OtherTwilio' });
    assert.deepStrictEqual(w.interactions.map(c => [c.type, c.creator]), [[FOLLOW, SHERVIN], [REMOVAL, NADINE], [FOLLOW, NADINE]]);
    assert.ok((await w.uses.of('twilio', HOME)).conn === TW2);
  });

  await test('which app a site does each thing through is said on Mench: the first one there that can do it, and with none of these the one the code can do it with', async () => {
    born.forget();
    const conns = { twilio: [TW], Vonage: [TW2], AWS: [AWS] }, can = { ...CAN, texts: ['twilio', 'Vonage'] };
    let w = world({ conns, can }); await w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: 'SuperhostTwilio' }); await w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: 'MenchAWS' });
    assert.deepStrictEqual([await w.uses.appOf('texts'), (await w.uses.through('texts', GENIE)).conn, (await w.uses.through('files', GENIE)).conn, await w.uses.through('payments', HOME)], ['twilio', TW, AWS, null]);
    assert.deepStrictEqual([...(await w.uses.byApp())], [['twilio', ['texts']], ['AWS', ['email', 'files']], ['Paypal', ['payments']]]);
    born.forget(); w = world({ conns, can, says: { sitetexts: ['Pigeon', 'Vonage', 'twilio'], siteemail: ['Pigeon'] } });
    await w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: 'OtherTwilio', from: '+15416553883' });
    assert.strictEqual(await w.uses.appOf('texts'), 'Vonage', 'an app that cannot send texts is passed over'); assert.ok((await w.uses.through('texts', HOME)).conn === TW2 && (await w.uses.through('texts', HOME)).value === '+15416553883', 'and the number goes with whichever texts');
    assert.strictEqual(await w.uses.appOf('email'), 'AWS', 'a slip of the hand on Mench stops no email');
    await fails(() => w.uses.set({ id: HOME }, { id: SHERVIN }, { connection: 'Nothing' }), pub.Say, /: Name of Vonage, AWS, Paypal$/);
    born.forget();
  });

  console.log('siteuses: ' + passed + ' tests passed' + (process.exitCode ? ', some failed' : ''));
})();
