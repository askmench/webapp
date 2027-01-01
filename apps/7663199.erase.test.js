// Somebody who asks for it is erased (apps/7663199.erase.js): what goes, what stays, what has to be settled first, and a day that was cut off half way. On a
// scratch PostgreSQL database named in MENCH_TEST_PG. Run: node apps/7663199.erase.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const ID = require('../ids'), pub = require('../publish'), spaces = require('../spaces'), zones = require('../zones'), born = require('../born'), make = require('./7663199.erase');
const N = Number, { ENTITY, INTENT, REMOVAL, INCLUDE } = ID, LIMITS = [ID.INCLUDES_ANY, ID.INCLUDES_ALL, ID.VIEWED_ANY];
const HEX = c => c.repeat(64), names = text => [...String(text).matchAll(/(s?[0-9a-f]{64}\.(?:jpg|zip))/g)].map(m => m[1]);

// Whatever holds the word GOES is Ada's and has to be gone; STAYS is hers and is kept; BENS is somebody else's
async function written(q) {
  await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget && born.forget();
  const add = async (by, type, o = {}) => N((await q(`SELECT mench.append(12274, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_value => $7, p_replaces => $8, p_num => $9, p_id => $10) AS id`, [by, type, o.ui ?? null, o.uo ?? null, o.pi ?? null, o.po ?? null, o.v ?? null, o.replaces ?? null, o.num ?? null, o.id ?? null]))[0].id);
  const entity = (v, by = ENTITY, id) => add(by, ENTITY, { v: '@' + v, id }), intent = (by, v) => add(by, INTENT, { v }), under = (list, id, by = ENTITY, v) => add(by, INCLUDE, { ui: list, uo: id, v });
  const typed = async (h, kind, id) => { const t = await entity(h + '\n\n' + h, ENTITY, id); await under(kind, t); return t; };
  await q(`SELECT setval('mench.interactions_id_seq', 5000000)`);
  const [said, only, answers, leads, like, chose, paid] = [await typed('Mention', ID.MENTIONS, ID.MENTION), await typed('IncludesAny', ID.MENTIONS, ID.INCLUDES_ANY), await typed('Reply', ID.IDEAS, ID.REPLY), await typed('Next', ID.IDEAS, ID.NEXT), await typed('Like', ID.VIEWS, ID.LIKE), await typed('Choose', ID.VIEWS, ID.CHOOSE), await typed('Paid', ID.VIEWS, ID.PAID)];
  const saw = await typed('ViewedAny', ID.IDEAS, ID.VIEWED_ANY), follow = await typed('Follow', ID.FOLLOWS, ID.FOLLOW), merged = await typed('MergedInto', ID.FOLLOWS);
  for (const [h, id] of [['EmailAddress', ID.EMAIL], ['Phone', ID.PHONE], ['Image', ID.IMAGE], ['Video', ID.VIDEO], ['Audio', ID.AUDIO]]) await entity(h + '\n\n' + h, ENTITY, id);
  const L = {}; for (const h of ['AsksToBeErased', 'ErasingRemindedOn', 'ToBeErased', 'LostByErasing', 'StaysWhenErased', 'PMSConnections', 'PMSCompanyOf', 'SignedOutEverywhere', 'AgreementSign', 'DataFiles', 'Diet', 'VaultEntry', 'MessageAccepted', 'SaysOfTwo', 'WhatItShows']) L[h] = await entity(h + '\n\n' + h);
  await under(L.SaysOfTwo, L.VaultEntry); await under(L.SaysOfTwo, L.MessageAccepted); await under(L.StaysWhenErased, L.AgreementSign); await under(L.StaysWhenErased, paid);
  const boss = await entity('boss\n\nBoss'), ben = await entity('ben\n\nBen'), claude = await entity('claude\n\nClaude'), team = await entity('Superhost\n\nSuperhost', ben), other = await entity('Elsewhere\n\nElsewhere'), crew = await entity('Crew\n\nCrew', ben), cy = await entity('cy\n\nCy');

  // herself: her name twice over, somebody merged into her, how she is reached, what was noted of her, a password
  let ada = await entity('ada\nGOES\nGOES Ada\nGOES of herself'); await add(ada, ENTITY, { ui: ada, replaces: ada, v: '@ada\nGOES\nGOES Ada Lovelace\nGOES again' });
  const old = await entity('adaold\n\nGOES Ada'), was = await intent(old, '#GOESOld\nGOES of long ago'); await add(boss, merged, { ui: old, uo: ada, replaces: old, v: '@adaold merged GOES' });
  await under(ID.EMAIL, ada, ada, 'GOES@example.com'); await under(ID.PHONE, ada, ada, '+1604GOES'); await under(ID.EMAIL, ben, ben, 'ben@example.com'); await under(ID.EMAIL, boss, boss, 'boss@example.com'); await under(L.Diet, ada, ben, 'GOES vegan'); await add(ben, INCLUDE, { ui: L.MessageAccepted, uo: ben, num: ada }); await under(team, ada, ben, 'member'); await under(L.VaultEntry, ada, ada, 'GOES locked'); await add(ben, follow, { ui: ada, uo: ben });
  // the passwords a space shares: who is in, her key and ben's, one password of each; and a space whose key nobody else holds
  const V = w => 'v2.' + w + 'A'.repeat(60), of = (space, who, v) => add(who, ID.INCLUDE, { ui: L.VaultEntry, uo: who, num: space, v: typeof v === 'string' ? V(v) : JSON.stringify(v) });
  await of(team, ada, { k: 'book', n: 7, v: V('STAYSbook') }); await of(team, ada, { k: 'key', n: 7, own: V('GOESkey') }); await of(team, ben, { k: 'key', n: 7, own: V('BENSkey') }); await of(team, ada, 'GOESrow'); await of(team, ben, 'BENSrow');
  await of(other, ada, { k: 'book', n: 3, v: V('GOESbook') }); await of(other, ada, { k: 'key', n: 3, own: V('GOESkey') }); await of(other, ada, 'GOESrow');

  // what she wrote: open, changed since, taken off, to one person, to an AI model
  const file = async (by, c, word, ext = 'jpg') => { const id = await entity(word + c + '\nhttps://bucket.test/m/' + HEX(c) + '.' + ext + '\n' + word + ' picture', by); await under(ID.IMAGE, id, by); return id; };
  const hers = await file(ada, 'a', 'GOES'), atWork = await file(ada, 'b', 'GOES'), withBen = await file(ada, 'c', 'STAYS');
  await under(L.WhatItShows, hers, claude, 'GOES: a cat on a sofa');      // what an AI model of somebody says a photo of hers shows: it holds nothing back
  const open = await intent(ada, '#GOESOpen\nGOES for everyone'); await add(ada, said, { pi: open, ui: ben, v: 'GOES to ben' }); await add(ada, said, { pi: open, ui: hers }); await add(boss, INTENT, { pi: open, replaces: open, v: '#GOESOpen\nGOES as somebody put it right' });
  const off = await intent(ada, '#GOESOff\nGOES though she took it off'); await add(ada, REMOVAL, { replaces: off });
  const toBen = await intent(ada, '#GOESToBen\nGOES for ben alone'); await add(ada, only, { pi: toBen, ui: ben });
  const asked = await intent(ada, '#GOESAsked\nGOES a question'); await add(ada, only, { pi: asked, ui: ada });
  const answer = await intent(claude, '#GOESAnswer\nGOES an answer'), idea = await intent(claude, '#GOESIdea\nGOES an idea'), shared = await intent(claude, '#STAYSIdea\nSTAYS an idea ben has too'), drawn = await file(claude, 'd', 'GOES');
  await add(claude, answers, { pi: answer, po: asked }); await add(claude, only, { pi: answer, ui: ada }); await add(claude, leads, { pi: answer, po: idea }); await add(claude, leads, { pi: answer, po: shared }); await add(claude, said, { pi: answer, ui: drawn });
  await add(claude, ID.LISTED_INTENT, { uo: L.DataFiles, ui: ada, pi: answer, num: 1, v: 'GOES what it proposed to her' }); await add(ada, ID.LISTED_INTENT, { uo: L.DataFiles, ui: ada, pi: answer, num: 1, v: 'GOES her yes' }); await add(ben, ID.LISTED_INTENT, { uo: L.DataFiles, ui: ben, pi: open, v: 'BENS of hers' });

  // for the space she is in, and what was signed and paid
  const work = await intent(ada, '#GOESWork\nGOES for the space'); await add(ada, only, { pi: work, ui: team }); await add(ada, said, { pi: work, ui: atWork, v: 'GOES' });
  const inCrew = await intent(ada, '#GOESCrew\nGOES for a space under it'); await add(ada, only, { pi: inCrew, ui: crew });
  const deal = await intent(ada, '#STAYSDeal\nSTAYS an agreement'); await add(ada, said, { pi: deal, ui: L.AgreementSign }); await add(ben, chose, { ui: ben, pi: deal, v: 'BENS signature' });
  const lease = await intent(ben, '#BENSLease\nBENS lease'); await add(ben, said, { pi: lease, ui: L.AgreementSign }); await add(ada, chose, { ui: ada, pi: lease, v: 'STAYS her signature' });

  // what others wrote, and what she did there
  const form = await intent(ben, '#BENSForm\nBENS form for @' + ada); await add(ben, said, { pi: form, ui: ada, v: 'BENS of her' }); await add(ben, said, { pi: form, ui: withBen }); await add(ben, leads, { pi: form, po: shared });
  await add(ada, chose, { ui: ada, pi: form, v: 'GOES no nuts' }); await add(ada, like, { ui: ada, pi: form }); await add(ada, paid, { ui: ada, pi: form, v: 'STAYS receipt' });
  const reply = await intent(ben, '#BENSReply\nBENS answer'); await add(ben, answers, { pi: reply, po: open }); await add(ben, chose, { ui: ben, pi: open, v: 'BENS at hers' });
  const secret = await intent(ben, '#BENSSecret\nBENS for her alone'); await add(ben, only, { pi: secret, ui: ada });
  const after = await intent(ben, '#BENSAfter\nBENS for whoever saw hers'); await add(ben, saw, { pi: after, po: open });

  // what she made: one nobody else linked to, one ben follows, an import with its file
  const group = await entity('GOESMade\n\nGOES made', ada), kept = await intent(ada, '#GOESKept\nGOES for a group she made'); await add(ada, only, { pi: kept, ui: group }); const club = await entity('STAYSClub\n\nSTAYS club', ada); await add(ben, follow, { ui: club, uo: ben });
  const brought = await entity('GOESImport\n\nGOES import', ada); await under(L.DataFiles, brought, ada, 'https://site.test/media/s' + HEX('e') + '.zip GOES');

  // a mailbox of hers alone, and one she connected for the space and took off since
  const mail = await entity('GOESMailbox\n\nGOES mailbox', ada); await under(L.PMSConnections, mail, ada); await add(ada, INCLUDE, { ui: L.PMSCompanyOf, uo: mail, num: ada });
  const aunt = await entity('GOESAunt\n\nGOES aunt', mail), letter = await intent(aunt, '#GOESLetter\nGOES a letter'); await add(mail, only, { pi: letter, ui: mail });
  const desk = await entity('STAYSDesk\n\nSTAYS desk', ada), place = await under(L.PMSConnections, desk, ada); await add(ada, INCLUDE, { ui: L.PMSCompanyOf, uo: desk, num: team }); await add(ada, REMOVAL, { replaces: place });
  const hotel = await entity('Hotel\n\nHotel', boss), lodger = await entity('Lodger\n\nLodger', hotel); await under(L.PMSConnections, hotel, boss); await add(boss, INCLUDE, { ui: L.PMSCompanyOf, uo: hotel, num: team }); await under(ID.EMAIL, lodger, hotel, 'lodger@example.com');
  const wrote = await intent(ada, '#GOESWrote\nGOES what she told a guest'); await add(ada, only, { pi: wrote, ui: hotel });      // (through a connection the space works with)
  // what connections wrote by themselves: hers, for the space; that of somebody else, for her alone, and for her and ben
  const doc = await intent(mail, '#GOESDoc\nGOES a document kept in step'); await add(mail, only, { pi: doc, ui: team }); const read = await intent(hotel, '#GOESRead\nGOES what an AI model read for her'); await add(hotel, only, { pi: read, ui: ada }); const both = await intent(hotel, '#STAYSBoth\nSTAYS read for two'); await add(hotel, only, { pi: both, ui: ada }); await add(hotel, only, { pi: both, ui: ben });
  const guest = await entity('STAYSGuest\n\nSTAYS guest', desk), booked = await intent(guest, '#STAYSBooked\nSTAYS a guest of the space'); await add(desk, only, { pi: booked, ui: desk });

  spaces.stub([{ id: team, handle: 'Superhost', creator: ben, people: { [ben]: 'admin', [ada]: 'member' } }, { id: crew, handle: 'Crew', up: team, creator: ben, people: { [ada]: 'member', [cy]: 'member' } }, { id: other, handle: 'Elsewhere', creator: ben, people: { [ben]: 'admin' } }], { admins: [boss] });
  return { add, L, ada, old, ben, boss, claude, team, crew, mail, form, secret, after, club, work, open, reply, was, vault: L.VaultEntry };
}

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, holds = async word => (await q(`SELECT id, value FROM mench.interactions WHERE value LIKE '%' || $1 || '%' ORDER BY id`, [word])).map(r => r.id + ' ' + r.value.split('\n').join('|'));
  zones.stub({ site: 'America/Vancouver' }); let at = Date.parse('2026-12-26T20:00:00Z'); const site = { id: ENTITY, host: 'site.test', name: 'Site' };
  const addresses = async id => (await q(`SELECT value FROM mench.active_links WHERE entity_in = $1 AND entity_out = $2 AND value > ''`, [ID.EMAIL, id])).map(r => r.value);
  const set = (l, db = pool) => { const did = { dropped: [], mails: [], out: [], ended: [], said: [], fail: '' };
    return { did, e: did.e = make({ pool: db, q, home: ENTITY, sites: async () => [site], session: { everywhere: async (s, me) => { did.out.push([s.id, me.id]); await l.add(me.id, INCLUDE, { ui: l.L.SignedOutEverywhere, uo: me.id }); return true; } }, admins: new Set([l.boss]), mayErase: async () => [l.boss], powered: async id => id === l.boss, holds: id => id < 100000,
      realPeople: async list => ({ human: new Set(list.filter(x => [l.ada, l.ben, l.boss].includes(x))) }), limits: LIMITS, models: async () => [l.claude], now: () => at, wait: async ms => { did.waited = ms; },
      connections: { remove: async (me, handle) => { did.ended.push(handle); const [x] = await q(`SELECT l.id FROM mench.active_links l WHERE l.entity_in = $1 AND l.entity_out = $2`, [l.L.PMSConnections, l.mail]); await l.add(me.id, REMOVAL, { replaces: x.id }); } },
      files: { namesIn: names, undeletable: async () => did.shut || '', drop: async name => { if (did.fail === name[0]) throw new Error('the bucket says no'); did.dropped.push(name); } },
      after: async (what, x) => { did.said.push(what); await (x.waits ? did.e.emailWhoMay(x.waits) : did.e.emailRunners(x.erasing)); }, reached: async id => (await addresses(id)).length > 0, tell: async (id, { subject, text }) => { const [to] = await addresses(id); if (!to) return 'no address'; did.mails.push([to, subject, text]); return ''; } }) }; };
  // the intents that say who reads them, and whether any of these stands with nothing left that says so
  const closed = async () => (await q(`SELECT DISTINCT intent_in AS id FROM mench.active_links WHERE entity_type = ANY($1)`, [LIMITS])).map(r => Number(r.id)), opened = async list => (await q(`SELECT p.hashtag FROM mench.active_intents p WHERE p.id = ANY($1::bigint[]) AND NOT EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_type = ANY($2))`, [list, LIMITS])).map(r => r.hashtag);
  const same = async () => { const r = await require('../db/measure').compare(q); assert.deepStrictEqual(r.rows.filter(x => x.same !== x.held || x.lacks), [], 'the caches are what the interactions say'); };
  try {
    let l = await written(q), { did, e } = set(l); const me = { id: l.ada }, ben = { id: l.ben }, bens = await holds('BENS'), stays = await holds('STAYS');

    /* ---- who may ask, and what they are told ---- */
    await assert.rejects(e.preview(ben, 'ada'), pub.Refuse, 'nobody asks it for somebody else'); await assert.rejects(e.ask(site, ben, { entity: 'ada', confirm: 'ada' }), pub.Refuse); await assert.rejects(e.preview({ ...me, viaKey: 1 }, ''), pub.Refuse, 'nor a program for its member'); await assert.rejects(e.preview({ ...me, viaLoop: true }, ''), pub.Refuse);
    const p = await e.preview(me, ''); assert.deepStrictEqual([p.own, p.why, p.day, p.asked, p.told], [true, [], '2027-01-09', null, true]);
    assert.deepStrictEqual(p.goes, { intents: 11, work: 4, shared: 1, answers: 2, files: 3, made: 3, connections: 1 }); assert.deepStrictEqual(p.tells, ['@Superhost', '@Crew'], 'and which spaces lose something, whose runner is told'); assert.deepStrictEqual(p.stays, { kept: 1, made: 3 });
    assert.deepStrictEqual((await e.preview({ id: 1, admin: true }, 'ada')).why, []); assert.match((await e.preview({ id: 1, admin: true }, 'Superhost')).why[0], /not a person/); assert.match((await e.preview({ id: 1, admin: true }, 'boss')).why[0], /administrator/);
    const guest = await e.preview({ id: 1, admin: true }, 'Lodger'); assert.deepStrictEqual([guest.why, guest.from, p.from], [[], '@Hotel', ''], 'whoever a booking system brought in comes back with its next update, and the window says so');
    await assert.rejects(e.preview({ id: 9, powers: ['mayeraseentities'] }, 'boss'), pub.Refuse, 'who was given the action erases nobody who was given one too'); assert.ok((await e.preview({ id: 9, powers: ['mayeraseentities'] }, 'ada')).ok);
    assert.match((await e.preview(ben, '')).why[0], /Nobody else runs @Superhost/, 'a space is not left without anybody who runs it'); assert.strictEqual((await e.preview(ben, '')).why.length, 1, 'one with nobody else in it is no matter');
    await assert.rejects(e.ask(site, me, { confirm: 'ben' }), /Type @ada to confirm/); await assert.rejects(e.ask(site, ben, { confirm: 'ben' }), /Nobody else runs/);

    /* ---- asked for: it waits for the yes of whoever may give it, who is told, and told again each week. Until then nobody else is, and it can be taken back ---- */
    const boss = { id: l.boss, admin: true }, to = m => m.map(x => x[0]), over = () => did.mails.splice(0); assert.deepStrictEqual([p.needsYes, p.waits, (await e.preview(boss, 'ada')).needsYes], [true, null, false]);
    assert.deepStrictEqual(await e.ask(site, me, { confirm: '@Ada' }), { ok: true, waits: true }); await assert.rejects(e.ask(site, me, { confirm: 'ada' }), /asked for already/); { const x = await e.preview(me, ''); assert.deepStrictEqual([x.waits, x.asked], [{ day: '2026-12-26' }, null]); }
    { const [hers, his] = did.mails; assert.deepStrictEqual(to(over()), ['GOES@example.com', 'boss@example.com'], 'nobody who runs a space is told yet'); assert.ok(/An administrator confirms it first, and cannot refuse it\. If nobody does, it goes ahead by itself/.test(hers[2]) && /30 days after you asked/.test(hers[2]) && /If it was not you/.test(hers[2]) && /site\.test\/@ada/.test(hers[2])); assert.ok(/@ada asks to be erased/.test(his[1]) && /asked on 2026-12-26/.test(his[2]) && /2027-01-25 at the latest/.test(his[2]) && !/GOES/.test(his[2]), his[2]); }
    assert.deepStrictEqual((await q(`SELECT value FROM mench.active_links WHERE entity_in = $1`, [l.L.AsksToBeErased])).map(r => r.value), ['2026-12-26']);
    assert.strictEqual(e.no, undefined, 'nobody can say no to it'); await assert.rejects(e.back(site, boss, { entity: 'ada' }), /only they can take it back/, 'nor by taking it back for them');
    for (const days of [6, 1, 0, 1, 6]) { at += days * 86400000; assert.strictEqual(await e.due(), '', 'without a yes nothing is erased'); } assert.deepStrictEqual(to(over()), ['boss@example.com', 'boss@example.com'], 'after a week and after two, once each'); const spoken = async () => (await q(`SELECT value FROM mench.active_links WHERE entity_in = $1 AND entity_out = $2`, [l.L.ErasingRemindedOn, l.ada])).map(r => r.value); assert.deepStrictEqual(await spoken(), ['2027-01-09'], 'the day stands on Mench, whichever server it was'); assert.strictEqual((await holds('GOES')).length > 25, true); at -= 14 * 86400000;
    await e.back(site, me, {}); assert.deepStrictEqual(await spoken(), [], 'and is said no more once nobody waits'); assert.strictEqual((await e.preview(me, '')).waits, null);
    await e.ask(site, me, { confirm: 'ada' }); await assert.rejects(e.back(site, ben, { entity: 'ada' }), pub.Refuse); await e.back(site, me, {}); assert.deepStrictEqual(to(over()), ['GOES@example.com', 'boss@example.com'], 'taken back before a yes, there is nobody to tell'); assert.deepStrictEqual(did.said.splice(0), ['WhenErasingWaitsForAYes', 'WhenErasingWaitsForAYes', 'WhenErasingWaitsForAYes', 'WhenErasingWaitsForAYes'], 'as a change sets it off (apps/7931624.js)');
    await e.ask(site, me, { confirm: 'ada' }); over(); did.said.length = 0;

    /* ---- where nobody confirms it, it is given its day by itself, so late that it is done 30 days after the asking: everybody is told as if it had been confirmed, and she can still take it back ---- */
    { at += 15 * 86400000; assert.strictEqual(await e.due(), ''); assert.ok((await e.preview(me, '')).waits, 'not yet'); over(); did.said.length = 0; at += 86400000; assert.strictEqual(await e.due(), ''); const x = await e.preview(me, ''); assert.deepStrictEqual([x.waits, x.asked], [null, { day: '2027-01-25', own: true }]);
      assert.deepStrictEqual(to(over()), ['GOES@example.com', 'ben@example.com']); assert.deepStrictEqual(did.said.splice(0), ['WhenSomebodyAsksToBeErased']); assert.strictEqual(await e.due(), ''); assert.strictEqual(did.mails.length, 0, 'once'); await e.back(site, me, {}); over(); did.said.length = 0; at -= 16 * 86400000;
      await require('../interactions').write(q, site.id, l.ada, 4230, { entity_in: l.L.AsksToBeErased, entity_out: l.ada, value: '2026-12-26' }); }      // (asked for again, by hand: three times in a day is the most)

    /* ---- the yes takes the place of what was asked for, and sets the day. Then whoever runs a space that loses something is told ---- */
    { at += 20 * 86400000; assert.strictEqual((await e.preview(boss, 'ada')).day, '2027-01-25', 'a yes that came late is done as it was promised'); at += 15 * 86400000; assert.strictEqual((await e.preview(boss, 'ada')).day, '2027-01-31', 'and after that the next day'); at -= 35 * 86400000; }
    assert.deepStrictEqual(await e.ask(site, boss, { entity: 'ada', confirm: 'ada' }), { ok: true, day: '2027-01-09' }); await assert.rejects(e.ask(site, me, { confirm: 'ada' }), /asked for already/); { const x = await e.preview(me, ''); assert.deepStrictEqual([x.asked, x.waits], [{ day: '2027-01-09', own: true }, null]); } await assert.rejects(e.back(site, boss, { entity: 'ada' }), /only they can take it back/, 'whoever confirmed it does not end it either');
    assert.strictEqual(did.mails.length, 2); assert.ok(did.mails[0][0] === 'GOES@example.com' && /2027-01-09/.test(did.mails[0][2]) && /site\.test\/@ada/.test(did.mails[0][2]) && /If it was not you/.test(did.mails[0][2]));
    // whoever runs a space that loses something is told, once, of all they run: the one under it has nobody of its own
    const [who, subject, text] = did.mails[1]; assert.deepStrictEqual([who, subject], ['ben@example.com', '@ada asked to be erased from Site']); assert.ok(text.includes('- @Superhost: 3 intents, 1 shared credential\n- @Crew: 1 intent') && /2027-01-09/.test(text) && /site\.test\/@ada/.test(text), text); assert.ok(!/GOES/.test(text), 'and not what it says');
    const asked = async () => (await q(`SELECT l.entity_in, l.entity_out, l.value FROM mench.active_links l WHERE l.entity_in = ANY($1::bigint[]) ORDER BY l.id`, [[l.L.ToBeErased, l.L.AsksToBeErased, l.L.LostByErasing]])).map(r => [Object.keys(l.L).find(h => l.L[h] === N(r.entity_in)), N(r.entity_out) === l.ada, r.value]);
    assert.deepStrictEqual(await asked(), [['ToBeErased', true, '2027-01-09'], ['LostByErasing', true, '@' + l.team], ['LostByErasing', true, '@' + l.crew]], 'the day, and a link for each of them, for Messages');
    await assert.rejects(e.back(site, ben, { entity: 'ada' }), pub.Refuse); assert.strictEqual(await e.due(), ''); await e.back(site, me, {}); assert.deepStrictEqual(await asked(), []); await assert.rejects(e.back(site, me, {}), /Nobody asked/); assert.deepStrictEqual([did.mails.length, ...did.mails[2]], [3, 'ben@example.com', '@ada is not erased after all', 'They took it back. What they wrote for the spaces you run stays: @Superhost, @Crew.']); assert.deepStrictEqual(did.said, ['WhenSomebodyAsksToBeErased', 'WhenErasingIsTakenBack']); at += 20 * 86400000; assert.strictEqual(await e.due(), '', 'taken back is taken back'); at -= 20 * 86400000;
    await e.ask(site, boss, { entity: 'ada', confirm: 'ada' }); at += 13 * 86400000; assert.strictEqual(await e.due(), '', 'the day before'); assert.ok((await holds('GOES')).length > 25);

    /* ---- the day, cut off half way, and gone on with ---- */
    at += 86400000; const before = (await holds('GOES')).length; did.shut = 'no bucket'; await assert.rejects(e.due(), /cannot be erased yet\. no bucket/); assert.strictEqual((await holds('GOES')).length, before, 'where no file can be deleted nothing is blanked either'); assert.strictEqual(did.out.length, 0); did.shut = '';
    did.fail = HEX('d')[0]; await assert.rejects(e.due(), /the bucket says no/); assert.ok((await holds('GOES')).length > 0, 'it stopped where a file could not be taken away'); did.fail = '';
    const done = await e.due(); assert.ok(done.keep && /1 person was erased/.test(done.said), JSON.stringify(done));
    assert.deepStrictEqual(await holds('GOES'), [], 'nothing of hers is left'); assert.deepStrictEqual(await holds('BENS'), bens, 'what others said is theirs'); assert.deepStrictEqual(await holds('STAYS'), stays, 'what stays, stays');
    assert.deepStrictEqual([...new Set(did.dropped)].sort(), [HEX('a') + '.jpg', HEX('b') + '.jpg', HEX('d') + '.jpg', 's' + HEX('e') + '.zip'], 'and four files are out of the bucket: not the one ben shows');
    assert.deepStrictEqual(await q(`SELECT handle, name, bio FROM mench.active_entities WHERE id = $1`, [l.ada]), [{ handle: 'Erased' + l.ada, name: 'Erased', bio: null }]);
    assert.deepStrictEqual((await q(`SELECT l.entity_in::int AS f FROM mench.active_links l WHERE l.entity_out = $1 AND l.intent_in IS NULL AND l.entity_in <> $2`, [l.ada, l.vault])).map(r => r.f), [l.L.SignedOutEverywhere, l.L.SignedOutEverywhere], 'she is in no space and on no list; what signed her out stands (it was said at both tries)'); assert.strictEqual((await q(`SELECT count(*)::int AS n FROM mench.active_links l WHERE l.entity_in = $1`, [l.L.MessageAccepted]))[0].n, 0, 'nor is she named beside somebody else');
    const shared = async () => [...require('./5840354.share').sorted(await q(`SELECT l.id, l.num AS space, l.entity_out AS who, l.value FROM mench.active_links l WHERE l.entity_type = 4230 AND l.entity_in = $1 AND l.num IS NOT NULL ORDER BY l.id`, [l.vault]))].map(([space, s]) => [space, !!s.book, [...s.keys].map(([who, k]) => [who, k.n, !!k.own]), s.rows.map(r => r.by)]);
    assert.deepStrictEqual(await shared(), [[l.team, true, [[l.ben, 7, true], [l.ada, 7, false]], [l.ben]]], 'the space keeps the passwords of the others, and an empty key where hers was, by which they see that she left');
    assert.strictEqual(pub.named('BENS form for @' + l.ada, await pub.lookup(q, ['@' + l.ada])), 'BENS form for @Erased' + l.ada, 'who named her names a number now');
    assert.deepStrictEqual(await q(`SELECT 1 FROM mench.active_links WHERE intent_in = $1 AND entity_in = $2 AND entity_type = $3`, [l.secret, l.ada, ID.INCLUDES_ANY]), [{ '?column?': 1 }], 'what was closed to everybody but her is still closed');
    assert.deepStrictEqual(await q(`SELECT 1 FROM mench.active_intents WHERE id = ANY($1::bigint[])`, [[l.open, l.was, l.work]]), []); assert.deepStrictEqual((await q(`SELECT id::int FROM mench.active_intents WHERE id = $1`, [l.reply])).length, 1);
    assert.deepStrictEqual(did.ended, ['GOESMailbox']); assert.ok(did.out.every(x => x[1] === l.ada)); assert.strictEqual(did.mails.length, 6); assert.ok(did.mails[5][0] === 'GOES@example.com' && /blanked today/.test(did.mails[5][2]) && /90 days/.test(did.mails[5][2]));
    assert.strictEqual(await e.due(), '', 'and there is nothing left to do'); await assert.rejects(e.preview({ id: 1, admin: true }, 'Erased' + l.ada), /erased already/); await same(); await q('SELECT mench.rebuild()'); await same();
    assert.deepStrictEqual((await q(`SELECT count(*)::int AS n FROM mench.interactions WHERE value LIKE '%ada%' AND value NOT LIKE '%BENS%'`))[0].n, 0, 'her handle is nowhere either');

    /* ---- asked for by an administrator ---- */
    l = await written(q); ({ did, e } = set(l)); const kept = await holds('STAYS'); await e.ask(site, { id: l.boss, admin: true }, { entity: 'ada', confirm: 'ada' }); at += 14 * 86400000; await e.due();
    assert.deepStrictEqual([await holds('GOES'), await holds('STAYS')], [[], kept]);
    assert.deepStrictEqual(await q(`SELECT DISTINCT entity_creator::int AS by FROM mench.interactions WHERE entity_type = ${REMOVAL} AND replaces = ANY(ARRAY(SELECT id FROM mench.interactions WHERE entity_in = $1 AND entity_out IS NULL AND intent_in IS NULL AND intent_out IS NULL AND value IS NULL))`, [l.ada]), [{ by: l.boss }], 'and Mench says who said it'); await same();

    /* ---- cut off after any of its changes, it is whole after the next turn ---- */
    for (let n = 1, cut = true; cut; n += process.env.EVERY_STEP ? 1 : 5) {
      l = await written(q); let left = n; cut = false; const theirs = await holds('BENS'), stay = await holds('STAYS'), shut = await closed(), real = pool.connect.bind(pool), shaky = Object.create(pool, { connect: { value: async () => { if (--left < 0) { cut = true; throw new Error('the server stopped'); } return real(); } } });
      ({ did, e } = set(l)); await e.ask(site, { id: l.boss, admin: true }, { entity: 'ada', confirm: 'ada' }); at += 14 * 86400000; const weak = set(l, shaky); await weak.e.due().catch(x => assert.match(x.message, /the server stopped/));
      assert.deepStrictEqual(await opened(shut), [], 'nothing that was closed is open meanwhile, cut off after ' + n + ' changes'); if (cut) await e.due(); assert.deepStrictEqual(await opened(shut), []); assert.deepStrictEqual([await holds('GOES'), await holds('BENS'), await holds('STAYS')], [[], theirs, stay], 'cut off after ' + n + ' changes'); await same();
    }

    /* ---- a connection a space works with ---- */
    l = await written(q); ({ did, e } = set(l)); await e.ask(site, { id: l.ben, powers: ['mayeraseentities'] }, { entity: 'ada', confirm: 'ada' }); assert.deepStrictEqual(did.mails.map(m => m[0]), ['GOES@example.com'], 'whoever asks it for them knows'); await e.back(site, { id: l.ada }, {});
    for (let n = 0; n < 3; n++) { await e.ask(site, { id: l.ada }, { confirm: 'ada' }); await e.back(site, { id: l.ada }, {}); } await assert.rejects(e.ask(site, { id: l.ada }, { confirm: 'ada' }), /3 times in a day/, 'nobody is written to over and over');
    const hers = await l.add(l.ada, ENTITY, { v: '@Desk2\n\nDesk' }); await l.add(l.ada, INCLUDE, { ui: l.L.PMSConnections, uo: hers }); await l.add(l.ada, INCLUDE, { ui: l.L.PMSCompanyOf, uo: hers, num: l.team });
    assert.match((await e.preview({ id: l.ada }, '')).why[0], /@Superhost works with @Desk2/);
    console.log('erase: all passed');
  } finally { spaces.stub([]); zones.stub(null); await pool.end(); }
}

if (process.env.MENCH_TEST_PG) whole(process.env.MENCH_TEST_PG).catch(e => { console.error(e); process.exitCode = 1; });
else console.log('erase: set MENCH_TEST_PG to a scratch database for it');
