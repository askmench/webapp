// Inventory (apps/7929284.js): what is a number and a name, who sees and who changes what a listing has, what is written, and a check, asked for or begun by whoever makes it, to the numbers it
// leaves. What is written is tried on a Mench of its own, where MENCH_TEST_PG names a scratch database. Run: node apps/7929284.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), app = require('./7929284'), spaces = require('../spaces'), { INCLUDE, ENTITY, INTENT, MENTION, REPLY, FOLLOWS, MENTIONS, IDEAS } = require('../ids');
class Say extends Error {} class Refuse extends Error {}
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

// A house with two rooms, a flat, and that one listed again: the two are mapped as one rental
const LISTINGS = ['House', 'RoomA', 'RoomB', 'Loft', 'LoftB'];
async function world(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number;
  await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
  await q(`SELECT mench.append(12274, 12274, 12274, p_id => 1, p_value => E'@Site\\n\\nSite')`); await q(`SELECT setval('mench.interactions_id_seq', 50000)`);
  const add = async (by, type, c = {}) => N((await q(`SELECT mench.append(1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_value => $7, p_id => $8) AS id`, [by, type, c.in ?? null, c.out ?? null, c.of ?? null, c.to ?? null, c.value ?? null, c.id ?? null]))[0].id);
  const entity = (handle, by = 1, name = handle, id) => add(by, ENTITY, { value: '@' + handle + '\n\n' + name, id }), L = {};
  for (const [handle, id, kind] of [['Mention', MENTION, MENTIONS], ['Reply', REPLY, IDEAS]]) { await entity(handle, 1, handle, id); await add(12274, INCLUDE, { in: kind, out: id }); }
  for (const h of ['InventoryItems', 'InventoryReport', 'Listings', 'todo', 'Workspaces', 'SubTeam', 'ClosedTeams', 'Active']) L[h.toLowerCase()] = await entity(h);
  const who = {}; for (const h of ['Ada', 'Bo', 'Cy', 'Di']) { who[h] = { id: await entity(h, 1), handle: h }; await add(who[h].id, INCLUDE, { in: L.active, out: who[h].id }); }
  const at = {}; for (const h of LISTINGS) { at[h] = await entity(h, 1, 'Listing'); await add(1, INCLUDE, { in: L.listings, out: at[h] }); }
  // the space the connection is shared with, and one under it: Ada runs the first, Bo is in it, Cy in the one under it, and Di in neither
  const crew = await entity('Crew', who.Ada.id), team = await entity('Cleaners', who.Ada.id); for (const s of [crew, team]) await add(1, INCLUDE, { in: L.workspaces, out: s });
  await add(who.Ada.id, INCLUDE, { in: crew, out: team, value: '@' + L.subteam }); await add(who.Ada.id, INCLUDE, { in: crew, out: who.Ada.id, value: 'admin' }); await add(who.Ada.id, INCLUDE, { in: crew, out: who.Bo.id, value: 'member' }); await add(who.Ada.id, INCLUDE, { in: team, out: who.Cy.id, value: 'member' });
  const born = { idsOf: async (_, list) => Object.fromEntries(list.map(h => [h.toLowerCase(), L[h.toLowerCase()] || 0])) }; spaces.use({ q, idsOf: born.idsOf, admins: new Set(), members: async () => [L.active], domains: 0, pulse: async () => '1' });

  // who reads the listings, and who changes them; what the PMS says of each
  const reads = { Ada: true, Bo: false }, ties = [{ a: at.Loft, b: at.LoftB }], facts = { House: { t: 'House', multi: true }, RoomA: { t: 'Room A', up: at.House }, RoomB: { t: 'Room B', up: at.House }, Loft: { t: 'Loft', street: '1 Main Street' }, LoftB: { t: 'Loft again' } };
  const stock = async me => { const name = Object.keys(who).find(h => who[h].id === me.id); return !(name in reads) ? { none: true, listings: [], ties: [] } : { listings: LISTINGS.map(h => ({ id: at[h], h, up: 0, ...facts[h], may: reads[name] || Object.values((me.at || {}).maysetstock || {}).includes('one') || undefined, in: [crew] })), ties }; };
  // Tasks as this app asks it: one that was given out and a report that was made are intents alike, each with what it names and the one it answers
  const T = [], intent = async (by, title, text) => { const id = await add(by, INTENT, { value: '#I' + Math.random().toString(36).slice(2, 10) + '\n' + text }), to = (/^\+#(\w+)$/m.exec(text) || [])[1]; if (to) await add(by, REPLY, { of: id, to: T.find(x => x.hashtag === to).id });
    for (const [, h, v] of text.matchAll(/^[_+;]?@([A-Za-z0-9_]+)(?: (.+))?$/gm)) { const [u] = await q(`SELECT id FROM mench.active_entities WHERE lower(handle) = lower($1)`, [h]); await add(by, MENTION, { of: id, in: N(u.id), value: v }); } return { id, hashtag: (await q(`SELECT hashtag FROM mench.active_intents WHERE id = $1`, [id]))[0].hashtag, text }; };
  const card = h => ({ handle: h, name: h, cover: '' }), sees = (t, me) => t.by === me.handle || t.who === me.handle || me.handle === 'Ada', heads = text => (/^[_+]@(\w+)$/m.exec(text) || [])[1] || '';
  const tasks = { create: async (site, me, b) => { const i = await intent(me.id, '', b.text), t = { ...i, by: me.handle, who: heads(b.text), due: b.due || null, state: 'Pending', space: b.space, private: b.private }; T.push(t); return { ok: true, hashtag: i.hashtag }; },
    naming: async (me, on, most, only) => T.filter(t => sees(t, me) && (!only || t.hashtag.toLowerCase() === only)).reverse().map(t => ({ id: t.id, hashtag: t.hashtag, title: t.text.split('\n')[0], people: [card(t.who)], author: card(t.by), due: t.due, state: t.state, done: t.state === 'Finished', space: t.space ? { handle: t.space } : null, time: '', forMe: t.who === me.handle, on: t.who === me.handle || t.by === me.handle })),
    settle: async (by, b) => { T.find(x => x.hashtag === b.task).state = b.state; return true; }, setState: async (site, me, b) => { T.find(x => x.hashtag === b.task).state = b.state; return { ok: true }; } };
  // the homes they may ask something for: those of the space they are in, or of one above it, though they read none of its listings (apps/3900242.homes.js)
  const homes = { of: async me => ({ rows: me.handle === 'Di' ? [] : [['RoomA'], ['RoomB'], ['Loft', 'LoftB']].map(of => ({ id: at[of[0]], h: of[0], t: facts[of[0]].t, at: [team, crew], all: of.map(h => ({ id: at[h], h, t: facts[h].t })) })) }) }, wrote = [];
  const a = app({ q, pool, pub: { Say, Refuse }, portfolio: { stock }, homes, write: async (site, me, text) => { const i = await intent(me.id, '', text); wrote.push(i); T.push({ ...i, by: me.handle, who: heads(text), due: null, state: 'Pending', space: /^;@(\w+)$/m.exec(text)[1] }); return i; }, tasks, born, freeHandle: async (_, name) => name.replace(/\W/g, ''), iconFor: () => ({ icon: '' }) });
  const act = (m, body) => a.act({ id: 1 }, who[m], body), no = (m, body, why) => assert.rejects(act(m, body), e => (e instanceof Say || e instanceof Refuse) && why.test(e.message), String(why));
  // what stands in a home, as a member reads it: "Bath towels 3/6"
  const has = async (m, h) => { const p = await a.page(who[m]), x = p.homes.find(y => y.h === h), of = i => p.items.find(u => u.h === i.i).name; return x && x.items.map(i => of(i) + ' ' + (i.now ?? '–') + '/' + (i.should ?? '–')).sort(); };
  return { a, act, no, has, who, at, T, wrote, q, reads, L, end: () => pool.end() };
}

(async () => {
  await test('a number as it is typed, and a name that is only words', () => {
    assert.deepStrictEqual(['12', ' 1,200 ', '0', '0.5', '', null, undefined].map(app.numberOf), [12, 1200, 0, 0.5, null, null, null]);
    for (const bad of ['a few', '-1', '1.234', '1e3', '100000', '12 or 13']) assert.strictEqual(app.numberOf(bad), undefined, bad);
    assert.deepStrictEqual(['  Bath \n towels ', '@Soap', '# Lamps', ''].map(app.nameOf), ['Bath towels', 'Soap', 'Lamps', '']);
  });
  const url = process.env.MENCH_TEST_PG; if (!url) return console.log('inventory: ' + passed + ' tests passed (no MENCH_TEST_PG: nothing was tried on a Mench)');
  const w = await world(url);
  try {
    await test('an item is an entity of its own, made once, and kept track of in the listings that were chosen: a home once, whichever of its listings', async () => {
      assert.deepStrictEqual(await w.act('Ada', { do: 'track', name: 'Bath towels', should: '6', listings: ['RoomA', 'Loft', 'loftb'] }), { ok: true, item: 'Bathtowels', name: 'Bath towels', cover: 'far fa-box', fresh: true, homes: 2 });
      assert.deepStrictEqual([await w.has('Ada', 'RoomA'), await w.has('Ada', 'Loft'), await w.has('Ada', 'RoomB')], [['Bath towels –/6'], ['Bath towels –/6'], []]);
      const again = await w.act('Ada', { do: 'track', name: ' bath  TOWELS', listings: ['RoomA', 'RoomB'] }); assert.deepStrictEqual([again.item, again.fresh, again.homes], ['Bathtowels', false, 1], 'by its name, whatever its capitals; and what it should be in the first stays');
      assert.deepStrictEqual([await w.has('Ada', 'RoomA'), await w.has('Ada', 'RoomB')], [['Bath towels –/6'], ['Bath towels –/–']]);
      const p = await w.a.page(w.who.Ada); assert.deepStrictEqual(p.homes.map(x => [x.h, x.t, x.up, x.with]), [['RoomA', 'Room A', 'House', undefined], ['RoomB', 'Room B', 'House', undefined], ['Loft', 'Loft', '', ['Loft again']]], 'a multi-unit has nothing itself: its units do');
      assert.deepStrictEqual([p.may, p.reads, p.people.map(u => u.handle)], [true, true, ['Ada', 'Bo', 'Cy']]); assert.deepStrictEqual([await w.a.count(w.who.Ada), await w.a.count(w.who.Di), await w.a.takes(w.who.Cy, { id: w.at.Loft }), await w.a.takes(w.who.Di, { id: w.at.Loft })], [0, null, true, false], 'no report is open, and whoever has nothing to do with it has no number');
      const kinds = await w.q(`SELECT DISTINCT entity_type AS type FROM mench.active_links WHERE entity_in = ANY($1::bigint[]) OR entity_out = ANY($1::bigint[])`, [[w.at.RoomA, w.at.RoomB, w.at.Loft]]); assert.deepStrictEqual(kinds.map(k => Number(k.type)), [INCLUDE], 'no type of link but the one there is');
    });
    await test('a number is written over the one before it, which stays on Mench; the same again writes nothing; an empty one takes it back', async () => {
      const set = (value, what = 'now') => w.act('Ada', { do: 'set', listing: 'LoftB', item: 'Bathtowels', what, value }), interactions = async () => Number((await w.q(`SELECT count(*) AS n FROM mench.interactions WHERE entity_in = $1`, [w.at.Loft]))[0].n);
      await set('3'); assert.deepStrictEqual(await w.has('Ada', 'Loft'), ['Bath towels 3/6']); const before = await interactions(); assert.strictEqual((await set('3')).interactions, 0); await set('5'); assert.deepStrictEqual([await w.has('Ada', 'Loft'), await interactions()], [['Bath towels 5/6'], before + 1]);
      await set('8', 'should'); await set(''); assert.deepStrictEqual(await w.has('Ada', 'Loft'), ['Bath towels –/8']); await set('4'); await set('', 'should'); assert.deepStrictEqual(await w.has('Ada', 'Loft'), ['Bath towels 4/–'], 'with no number it should be, it is kept track of all the same');
      const [i] = (await w.a.page(w.who.Ada)).homes.find(x => x.h === 'Loft').items; assert.ok(i.at && i.by === 'Ada', 'when, and by whom');
    });
    await test('whoever reads the listings sees the numbers, and changes nothing', async () => {
      const p = await w.a.page(w.who.Bo); assert.deepStrictEqual([p.may, p.reads, p.people, await w.has('Bo', 'Loft')], [false, true, [], ['Bath towels 4/–']]);
      for (const body of [{ do: 'set', listing: 'Loft', item: 'Bathtowels', what: 'now', value: '9' }, { do: 'track', name: 'Soap', listings: ['Loft'] }, { do: 'ask', who: 'Bo', listings: ['Loft'] }]) await w.no('Bo', body, /Only whoever made the connection or runs/); await w.no('Bo', { do: 'untrack', item: 'Bathtowels', every: true, confirmed: true }, /not an item of yours/);
      await assert.rejects(w.a.page({ ...w.who.Ada, viaKey: true }), Refuse); await assert.rejects(w.a.page(null), Refuse);
    });
    await test('whoever was given that in the space of a home says what it has, and with a yes first nothing is changed yet', async () => {
      const crew = (await w.q(`SELECT id FROM mench.active_entities WHERE handle = 'Crew'`))[0].id, set = (how, value) => { w.who.Bo.at = { maysetstock: { [crew]: how } }; return w.act('Bo', { do: 'set', listing: 'Loft', item: 'Bathtowels', what: 'now', value }); };
      await assert.rejects(set('first', '9'), /Only whoever made/); assert.deepStrictEqual(w.who.Bo.lacks, { action: 'maysetstock', space: Number(crew), waits: true }); assert.strictEqual((await set('one', '9')).ok, true); assert.deepStrictEqual(await w.has('Ada', 'Loft'), ['Bath towels 9/–']); await set('one', '4'); delete w.who.Bo.at; delete w.who.Bo.lacks;
    });
    await test('what is asked for that cannot be is refused in words', async () => {
      await w.no('Ada', { do: 'track', name: ' ', listings: ['Loft'] }, /Name the item/); await w.no('Ada', { do: 'track', name: 'x'.repeat(61), listings: ['Loft'] }, /longer than 60/); await w.no('Ada', { do: 'track', name: 'Soap', listings: [] }, /at least one/);
      await w.no('Ada', { do: 'track', name: 'Soap', should: 'some', listings: ['Loft'] }, /Write a number/); await w.no('Ada', { do: 'track', name: 'Soap', listings: ['House'] }, /settings you may change/); await w.no('Ada', { do: 'set', listing: 'Loft', item: 'Soap', what: 'now', value: '1' }, /not an item of yours/); await w.no('Ada', { do: 'nothing' }, /Unknown/);
    });
    await test('a check that is asked for: a task for whoever is asked, who reads no listing; the report they send answers it, and what they count is the numbers from then on', async () => {
      await w.act('Ada', { do: 'track', name: 'Soap', should: '10', listings: ['Loft'] }); assert.deepStrictEqual([await w.a.count(w.who.Cy), (await w.a.page(w.who.Cy)).reads], [0, false]);
      await w.no('Ada', { do: 'ask', listings: ['Loft'] }, /Choose who counts/); await w.no('Ada', { do: 'ask', who: 'Di', listings: ['Loft'] }, /Di is in no space that Loft is shared with/); await w.act('Ada', { do: 'untrack', item: 'Bathtowels', listings: ['RoomB'], confirmed: true }); await w.no('Ada', { do: 'ask', who: 'Cy', listings: ['RoomB'] }, /Nothing is kept track of in Room B/);
      assert.deepStrictEqual(await w.act('Ada', { do: 'ask', who: '@Cy', listings: ['Loft', 'RoomA'], due: '2026-12-31', note: 'Ask @Bo for the key' }), { ok: true, made: 2, had: 0, name: 'Cy' }); const again = await w.act('Ada', { do: 'ask', who: 'Cy', listings: ['LoftB'] }); assert.deepStrictEqual([again.made, again.had], [0, 1], 'one still open is not asked for twice');
      assert.deepStrictEqual([w.T[0].private, w.T[0].space, w.T[0].due, w.T[0].text.split('\n')], [true, 'Crew', '2026-12-31', ['Loft: count its inventory', '', 'Ask @\u200bBo for the key', '', '@Loft', '@InventoryReport', '+@Cy']]);
      const p = await w.a.page(w.who.Cy); assert.deepStrictEqual([p.homes, p.sets, p.reports.map(r => [r.t, r.mine, r.can, r.done, r.made]), await w.a.open(w.who.Cy), await w.a.count(w.who.Cy)], [[], 2, [['Room A', true, true, false, undefined], ['Loft', true, true, false, undefined]], 2, 2], 'they see what they are asked for, by the nickname of each home');
      const task = w.T[0].hashtag, form = await w.a.asked(w.who.Cy, '#' + task); assert.deepStrictEqual([form.t, form.street, form.items.map(i => [i.name, i.should, i.now])], ['Loft', '1 Main Street', [['Bath towels', null, 4], ['Soap', 10, null]]]);
      await w.no('Cy', { do: 'report', task, counts: {} }, /Count at least one/); await w.no('Cy', { do: 'report', task, counts: { Soap: 'lots' } }, /Write a number for Soap/); await w.no('Di', { do: 'report', task, counts: { Soap: '1' } }, /no longer there, or not open to you/);
      const sent = await w.act('Cy', { do: 'report', task, counts: { Soap: '7', Bathtowels: '', Lamp: '3' }, note: 'One is open' }); assert.deepStrictEqual([sent.counted, sent.short, sent.for], [1, 1, 1]); assert.deepStrictEqual(await w.has('Ada', 'Loft'), ['Bath towels 4/–', 'Soap 7/10'], 'one left empty stays as it was, and one that is not of the listing is nothing');
      const all = (await w.a.page(w.who.Ada)).reports, r = all.find(x => x.task === sent.hashtag); assert.deepStrictEqual([all.some(x => x.task === task), w.T[0].state, r.t, r.listing, r.title, r.done, r.made, r.author.handle, r.people.map(u => u.handle), r.counts.map(c => c.name + ' ' + c.n + '/' + c.should), r.short], [false, 'Finished', 'Loft', 'Loft', 'Loft: 1 item of its inventory is short', false, true, 'Cy', ['Ada'], ['Soap 7/10'], 1], 'the one that asked is done, and told by the report, which waits for whoever runs the project');
      assert.deepStrictEqual([await w.a.open(w.who.Cy), await w.a.open(w.who.Ada)], [2, 2], 'one still to be made, and one to be settled'); await w.no('Cy', { do: 'report', task: sent.hashtag, counts: { Soap: '9' } }, /no longer there/); w.T.find(x => x.hashtag === sent.hashtag).state = 'Finished'; assert.strictEqual(await w.a.open(w.who.Cy), 1);
      const [soap] = (await w.a.page(w.who.Ada)).homes.find(x => x.h === 'Loft').items.filter(i => i.i === 'Soap'); assert.strictEqual(soap.by, 'Cy', 'counted by whoever was asked');
    });
    await test('a check anybody begins who looks after the home, once something was set there: one intent of theirs, about the home and each item, kept to its project, and the numbers from then on', async () => {
      const Cy = w.who.Cy, body = { do: 'check', home: 'LoftB', counts: { Soap: '10', Bathtowels: '2' }, note: 'Two are @Bo' }; await w.no('Cy', { ...body, home: 'RoomB' }, /Nothing is set for that home yet/); await w.no('Di', body, /Nothing is set for that home yet/); await w.no('Cy', { ...body, counts: { Soap: '' } }, /Count at least one/);
      assert.deepStrictEqual([(await w.a.ofHome(Cy, 'loft')).items.map(i => [i.name, i.should, i.now]), (await w.a.forms(Cy)).map(x => [x.h, x.asked, x.items.length]), [...await w.a.sets(Cy)].length], [[['Bath towels', null, 4], ['Soap', 10, 7]], [['RoomA', true, 1], ['Loft', false, 2]], 2], 'by its nickname, and first the ones they were asked for');
      w.wrote.length = 0; const done = await w.act('Cy', body), state = h => w.T.find(x => x.hashtag === h).state; assert.deepStrictEqual([done.counted, done.short, done.for, state(done.hashtag), await w.has('Ada', 'Loft')], [2, 0, 0, 'Finished', ['Bath towels 2/–', 'Soap 10/10']], 'nothing is short: there is nothing left to do');
      assert.deepStrictEqual(w.wrote[0].text.split('\n'), ['Loft: 2 items of its inventory are counted', '', 'Two are @\u200bBo', '', '@InventoryReport', '@Loft', '@Bathtowels 2', '@Soap 10/10', '@todo', '+@Ada', ';@Cleaners']);
      await w.act('Ada', { do: 'set', listing: 'Loft', item: 'Bathtowels', what: 'should', value: '4' }); const says = async (counts, k = 3) => { w.wrote.length = 0; const r = await w.act('Cy', { ...body, counts, note: '' }); return [...w.wrote[0].text.split('\n').slice(0, k), state(r.hashtag)]; };
      assert.deepStrictEqual([await says({ Soap: '10', Bathtowels: '4' }, 1), await says({ Soap: '10' }, 1), await says({ Soap: '4', Bathtowels: '0' }, 4)], [['Loft: all of its inventory is there', 'Finished'], ['Loft: 1 item of its inventory is counted', 'Finished'], ['Loft: 2 items of its inventory are short', '', 'Not there: Bath towels', 'Too few: Soap 4/10', 'Pending']], 'what is not there, and what is too few, waits for somebody to see to it');
      const [r] = (await w.a.page(w.who.Ada)).reports.filter(x => x.task === done.hashtag); assert.deepStrictEqual([r.t, r.listing, r.done, r.mine, r.author.handle, r.counts.map(c => c.name + ' ' + c.n)], ['Loft', 'Loft', true, true, 'Cy', ['Bath towels 2', 'Soap 10']]);
      const mine = await w.act('Ada', { ...body, counts: { Soap: '7' } }); assert.ok(w.wrote[1].text.includes('\n+@Ada\n'), 'what whoever runs the project counts is theirs to see to'); assert.strictEqual(mine.short, 1);
    });
    await test('a check rests on the right of whoever asked for it: once they no longer look after the listing, it is not taken', async () => {
      const task = w.T[1].hashtag; delete w.reads.Ada; await assert.rejects(w.a.asked(w.who.Cy, task), /no longer looks after/); await w.no('Cy', { do: 'report', task, counts: { Bathtowels: '1' } }, /no longer looks after/); w.reads.Ada = true;
      const answers = await w.act('Cy', { do: 'check', home: 'Room A', counts: { Bathtowels: '6' } }); assert.deepStrictEqual([w.T[1].state, answers.short, w.wrote[2].text.includes('\n+#' + task + '\n'), await w.has('Ada', 'RoomA')], ['Finished', 0, true, ['Bath towels 6/6']], 'one they begin themselves for a home they were asked to check answers that');
    });
    await test('an item is taken out of a listing once that is confirmed, or out of every one; it stays an entity, and can be put back', async () => {
      await w.no('Ada', { do: 'untrack', item: 'Soap', listings: ['Loft'] }, /confirmed/); assert.strictEqual((await w.act('Ada', { do: 'untrack', item: 'Bathtowels', every: true, confirmed: true })).homes, 2); assert.deepStrictEqual([await w.has('Ada', 'RoomA'), await w.has('Ada', 'Loft')], [[], ['Soap 7/10']]);
      assert.ok((await w.a.page(w.who.Ada)).items.some(i => i.name === 'Bath towels'), 'whoever made it is offered it again'); const back = await w.act('Ada', { do: 'track', item: 'Bathtowels', listings: ['RoomA'] }); assert.deepStrictEqual([back.fresh, await w.has('Ada', 'RoomA')], [false, ['Bath towels –/–']], 'and starts there with no number');
    });
  } finally { await w.end(); }
  console.log('inventory: ' + passed + ' tests passed');
})().catch(e => { console.error(e); process.exitCode = 1; });
