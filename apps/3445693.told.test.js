// What happened, as an AI model is told it (apps/3445693.told.js). Run: node apps/3445693.told.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG (e.g. "postgres:///mench_scratch") the interactions themselves are asked; it is emptied.
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const told = require('./3445693.told'), spaces = require('../spaces'), zones = require('../zones');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

(async () => {
  await test('what the words of one text have that those of another have not', () => {
    assert.deepStrictEqual(told.lines('Bring towels\nTwo sets of sheets', 'Two sets of sheets\nThree pillows', 300), { out: 'Bring towels', in: 'Three pillows' });
    assert.deepStrictEqual(told.faceOf('@Crew\nfar fa-broom\nThe Crew\nCleans\nEvery day'), { handle: 'Crew', cover: 'far fa-broom', name: 'The Crew', bio: 'Cleans\nEvery day' });
  });
  await test('what was done to many at once is one line that says how many, and what was done to a few is told one by one', () => {
    const row = (i, kind = 'a') => ({ at: 1e9 - i * 1000, kind, line: { when: 'w' + i, by: 'Ann', of: i } }), got = told.gathered([row(0, 'b'), ...Array.from({ length: 9 }, (_, i) => row(i + 1)), row(10, 'b')], 3);
    assert.deepStrictEqual(got.map(x => x.of ?? x.and_as_many_like_these), [0, 1, 2, 3, 6, 10]); assert.deepStrictEqual(told.gathered([row(0), row(1), row(2), row(3)], 3).map(x => x.of), [0, 1, 2, 3], 'one more than the few is no crowd');
    assert.deepStrictEqual(told.gathered([row(0), row(1), row(2), { ...row(3), at: 0 }, { ...row(4), at: -1000 }], 1).map(x => x.of ?? x.and_as_many_like_these), [0, 2, 3, 4], 'and what was done hours apart is no crowd either');
  });
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG).catch(e => { console.error('FAILED: on a real database\n', e); process.exitCode = 1; });
  if (!process.exitCode) console.log('what happened: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})();

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, born = require('../born'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  const src = read('server.js'), ids = src.indexOf('const ID = '), cut = src.slice(ids, src.indexOf(';', ids) + 1) + '\n' + src.slice(src.indexOf('const limits = require('), src.indexOf('// Who may see a file.')), { GRANTED, LIMITS, OPEN } = new Function('require', cut + '\nreturn { GRANTED, LIMITS, OPEN };')(name => name.endsWith('/spaces') ? spaces : require('.' + name));
  const { ENTITY, INTENT, REMOVAL, INCLUDE, MENTION, NEXT, REPLY, LISTED_INTENT: LISTED, ENTITY_INCLUDE: WORK, INCLUDES_ANY: ANY, VIEWS } = require('../ids'), U = {}, P = {}; let now = Date.parse('2026-12-28T18:00:00Z');
  const tick = (min = 10) => { now += min * 60000; return new Date(now); };
  // one interaction, at the moment it is now there
  const put = async (by, type, c = {}) => N((await q('SELECT mench.append_via($1, 1, $2, $3, $4, $5, $6, $7, NULL, $8, $9, NULL, $10) AS id', [c.app || null, by, type, c.e || null, c.o || null, c.i || null, c.p || null, c.v ?? null, c.was || null, new Date(now++)]))[0].id);
  const entity = async (h, name = h, by = 0) => (U[h] = await put(by || U.Ann || 1, ENTITY, { v: '@' + h + '\n\n' + name })), crowd = async () => born.forget();
  const V = {}, intent = async (tag, words, { by = 'Ann', at = [], to = [], given = [], leads = [], of = '' } = {}) => { const was = V[tag], id = await put(U[by], INTENT, { ...(was ? { i: P[tag], was } : {}), v: '#' + tag + '\n' + words }); if (!was) P[tag] = id; V[tag] = id; if (!was) { for (const h of at) await put(U[by], MENTION, { e: U[h], i: id }); for (const h of to) await put(U[by], ANY, { e: U[h], i: id }); for (const h of given) await put(U[by], WORK, { e: U[h], i: id }); for (const t of leads) await put(U[by], NEXT, { i: id, p: P[t] }); if (of) await put(U[by], REPLY, { i: id, p: P[of] }); } return P[tag]; };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(read('db/schema.sql')); born.forget(); require('../memory').forget && require('../memory').forget();
    for (const [id, h] of [[1, 'Ann'], [2, 'MENCH']]) await q(`SELECT mench.append(1, 1, ${ENTITY}, p_id => $1, p_value => $2)`, [id, '@' + h + '\n\n' + h]); U.Ann = 1; U.MENCH = 2; await q(`SELECT setval('mench.interactions_id_seq', 100)`);
    for (const [id, h] of [[ENTITY, 'Entities'], [INTENT, 'Intents'], [REMOVAL, 'Removal'], [INCLUDE, 'Include'], [MENTION, 'Mention'], [NEXT, 'LeadsTo'], [REPLY, 'Reply'], [LISTED, 'ListIntent'], [WORK, 'EntityInclude'], [ANY, 'IncludesAny'], [VIEWS, 'Views'], [32292, 'Follows'], [13550, 'Mentions'], [4486, 'Ideas']]) await q(`INSERT INTO mench.active_entities(id, version, entity_creator, handle, name) VALUES ($1::bigint, $1::bigint, 1, $2::text, $2::text) ON CONFLICT DO NOTHING`, [id, h]);
    for (const [k, t] of [[32292, INCLUDE], [13550, MENTION], [13550, ANY], [13550, WORK], [4486, NEXT], [4486, REPLY], [VIEWS, LISTED]]) await q(`INSERT INTO mench.active_links(id, entity_type, entity_creator, entity_in, entity_out) VALUES ((SELECT coalesce(min(id), 0) - 1 FROM mench.active_links), ${INCLUDE}, 1, $1, $2)`, [k, t]);
    for (const h of ['Workspaces', 'SubTeam', 'ActiveUsers', 'ToDo', 'DueDate', 'Pending', 'Finished', 'Shelf', 'TimeZone', 'Secret', 'Tasks', 'PMSImporter']) await entity(h, h === 'DueDate' ? 'Due Date' : h === 'TimeZone' ? 'Time Zone' : h);
    for (const h of ['Bo', 'Cy', 'Dee']) await entity(h); for (const h of ['Ann', 'Bo', 'Cy', 'Dee']) await put(U[h], INCLUDE, { e: U.ActiveUsers, o: U[h] });
    for (const [h, name] of [['Ops', 'Operations'], ['Crew', 'The Crew'], ['Other', 'Another']]) { await entity(h, name); await put(U.Ann, INCLUDE, { e: U.Workspaces, o: U[h] }); }
    await put(U.Ann, INCLUDE, { e: U.Ops, o: U.Crew, v: '@' + U.SubTeam }); await put(U.Ann, INCLUDE, { e: U.Ops, o: U.Ann, v: 'admin' }); await put(U.Ann, INCLUDE, { e: U.Other, o: U.Dee, v: 'admin' });
    spaces.use({ q, idsOf: async () => ({ workspaces: U.Workspaces, subteam: U.SubTeam }), admins: new Set(), members: async () => [U.ActiveUsers], pulse: async () => String(now) }); zones.stub({ site: 'America/Phoenix' });
    // a week of it: Bo joins the crew, is made its administrator, gets a task, does it; the task is rewritten; Cy comes and goes; the crew is called something else
    tick(); const bo = await put(U.Ann, INCLUDE, { e: U.Crew, o: U.Bo, v: 'member', app: U.Tasks }); tick(); await put(U.Ann, INCLUDE, { e: U.Crew, o: U.Bo, v: 'admin', was: bo }); tick();
    await intent('Clean', 'Clean the loft\nBring towels\n@' + U.ToDo, { at: ['ToDo', 'Crew'], to: ['Crew'], given: ['Bo'] }); const due = await put(U.Ann, MENTION, { e: U.DueDate, i: P.Clean, v: '2026-12-30' }); tick(60);
    await put(U.Bo, MENTION, { e: U.DueDate, i: P.Clean, v: '2026-12-31', was: due }); tick(60); await put(U.Bo, LISTED, { e: U.Bo, o: U.Finished, i: P.Clean, p: P.Clean, app: U.Tasks }); tick(60); await intent('Clean', 'Clean the loft and the stairs\nBring sheets\n@' + U.ToDo); tick();
    const cy = await put(U.Ann, INCLUDE, { e: U.Crew, o: U.Cy, v: 'member' }); tick(60 * 24); await put(U.Ann, REMOVAL, { was: cy }); tick(); await put(U.Ann, ENTITY, { e: U.Crew, was: U.Crew, v: '@Crew\nfar fa-broom\nNight Crew\nCleans by night' }); tick();
    await put(U.Ann, INCLUDE, { e: U.TimeZone, o: U.Crew, v: 'America/Los_Angeles' }); await put(U.Ann, INCLUDE, { e: U.Secret, o: U.Crew, v: 'hunter2' }); await entity('Canada'); await put(U.Ann, INCLUDE, { e: U.Canada, o: U.Crew, v: '@' + U.TimeZone }); tick(); await intent('Done', 'All clean, the key is back', { by: 'Bo', of: 'Clean', to: ['Crew'] }); tick(); await intent('OfDee', 'Nobody else reads this', { by: 'Dee', at: ['Crew'], to: ['Other'] });
    await put(U.Ann, LISTED, { e: U.Ann, o: U.Shelf, i: P.Clean, p: P.Clean }); tick(); const near = await put(U.Ann, INCLUDE, { e: U.Other, o: U.Cy, v: 'join' }); await entity('Paris'); for (let i = 0; i < 5; i++) await put(U.Ann, INCLUDE, { e: U.TimeZone, o: U.Paris, v: 'Europe/Paris ' + i }); await put(U.Ann, MENTION, { e: U.Crew, i: P.Clean, v: 'of a guest', app: U.PMSImporter }); await crowd();

    const pub = { lookup: async (q$, texts) => { const all = [...new Set(texts.flatMap(t => [...String(t).matchAll(/@(\d+)/g)].map(m => N(m[1]))))]; return new Map((await q('SELECT id, handle FROM mench.active_entities WHERE id = ANY($1::bigint[])', [all])).map(r => [N(r.id), r.handle])); }, named: (t, names) => String(t).replace(/@(\d+)/g, (m, id) => '@' + (names.get(N(id)) || id)), types: async () => ({ refIds: [MENTION, ANY, WORK, NEXT, REPLY], byId: new Map() }) };
    const readers = require('../readers')({ q, pub, LIMITS, OPEN, GRANTED, realPeople: async ids$ => ({ human: new Set(ids$.map(N).filter(i => [U.Ann, U.Bo, U.Cy, U.Dee].includes(i))) }) }), me = h => ({ id: U[h], handle: h, name: h });
    const named = require('./5699954.named')({ q, tasks: { list: async () => ({ tasks: [{ id: P.Clean, hashtag: 'Clean', title: 'Clean the loft and the stairs' }] }) }, homes: { of: async () => ({ rows: [] }), offered: async () => [] } });
    const made = (o = {}) => told({ q, pub, readers, named, bodies: async rows => new Map(rows.map(r => [String(r.id), r.body])), about: async () => ({ about: [MENTION], kept: [ANY] }), numbers: async () => ({ todo: U.ToDo, stateIds: [U.Pending, U.Finished], stateOf: new Map([[U.Pending, 'Pending'], [U.Finished, 'Finished']]), archive: U.Shelf, yn: null }), hidden: async () => r => N(r.entity_in) === U.Secret, all: u => u.id === U.Ann, people: async ids$ => new Set(ids$.map(N).filter(id => [U.Ann, U.Bo, U.Cy, U.Dee].includes(id))), ...o }), h = made();
    const ask = (who, g) => h.happened(me(who), { id: 1 }, g), few = (got, ...keys) => got.rows.map(r => Object.fromEntries(Object.entries(r).filter(([k]) => keys.includes(k))));

    await test('of a project: who came and went, what it is called and says, and what became of the intents about it, the newest first and by name', async () => {
      const got = await ask('Ann', { of: 'Crew' }), at = k => got.rows.find(r => Object.hasOwn(r, k)); assert.strictEqual(got.time_zone, 'America/Phoenix');
      assert.deepStrictEqual(few(got, 'put_in', 'taken_out', 'role_of', 'now', 'as').filter(r => Object.keys(r).length), [{ taken_out: '@Cy' }, { put_in: '@Cy', as: 'member' }, { role_of: '@Bo', now: 'administrator' }, { put_in: '@Bo', as: 'member' }]);
      assert.deepStrictEqual(at('called_before') && got.rows.filter(r => r.called_before).map(r => [r.project || r.task, r.called_before]), [['Night Crew (@Crew)', 'The Crew'], ['Clean the loft and the stairs', 'Clean the loft']]);
      assert.deepStrictEqual([...got.rows.filter(r => r.says).map(r => [r.field, r.says]), got.rows.find(r => r.private_value_changed).field], [['Time Zone', '@Canada'], ['Time Zone', 'America/Los_Angeles'], 'Secret']); assert.ok(!JSON.stringify(got).includes('hunter2'));
      assert.deepStrictEqual(few(got, 'made', 'made_a_project', 'moved_under', 'of').filter(r => r.made || r.made_a_project || r.moved_under), [{ moved_under: 'Operations (@Ops)' }, { made: true }], 'that it is a project goes without saying where it was made one'); const wrote = got.rows.find(r => r.wrote && r.task); assert.deepStrictEqual([wrote.by, wrote.given_to, wrote.project, wrote['Due Date'], wrote.when], ['@Ann', ['@Bo'], ['Night Crew (@Crew)'], '2026-12-30', '2026-12-28 11:30']);
      assert.ok(got.rows.some(r => r['Due Date'] === '2026-12-31 (was 2026-12-30)' && r.by === '@Bo') && got.rows.some(r => r.set_to === 'Finished' && r.by === '@Bo' && r.through === 'Tasks') && got.rows.some(r => r.put_away));
      const words = got.rows.find(r => r.added_to_its_words); assert.deepStrictEqual([words.taken_out_of_its_words, words.added_to_its_words, words.address], ['Bring towels', 'Bring sheets', '/Clean']);
      assert.deepStrictEqual(got.rows.find(r => r.answers).answers, ['Clean the loft and the stairs (/Clean)']);
    });
    await test('what a connection brought in by itself is told of whoever wrote it, and of one intent, and buries nothing else', async () => {
      const says = async g => (await ask('Ann', g)).rows.filter(r => JSON.stringify(r).includes('of a guest')).length; assert.deepStrictEqual([await says({ of: 'Crew' }), await says({ from: '2026-12-28' }), await says({ of: '/Clean' }), await says({ by: 'Ann' })], [0, 0, 1, 1]);
    });
    await test('a thousand facts in an hour bury nothing, and are no news where nobody asks about them', async () => {
      const at = await ask('Ann', { from: '2026-12-28' }); assert.ok(!at.rows.some(r => r.field === 'Secret' && r.of !== 'Night Crew (@Crew)') && at.rows.some(r => r.put_away) && !at.rows.some(r => r.of === '@Canada'), JSON.stringify(at.rows.map(r => r.of))); assert.ok((await ask('Ann', { of: '@Paris' })).rows.some(r => r.of === '@Paris'));
    });
    await test('to anybody else only what they may read: the intents of their projects, and nothing of a project they do not open', async () => {
      const bo = await ask('Bo', { of: '@Crew' }), text = JSON.stringify(bo); assert.ok(bo.rows.some(r => r.set_to) && bo.rows.some(r => r.taken_out) && !/Nobody else reads|hunter2|Secret|private_value/.test(text)); const words = bo.rows.find(r => r.words_changed); assert.ok(words.title_changed && !/Bring towels|Clean the loft"/.test(text), 'what its words were is for its writer: ' + text);
      await assert.rejects(ask('Dee', { of: '@Crew' }), /not open/); const dee = await ask('Dee', { by: 'Ann' }); assert.ok(!/Crew|loft|key is back/.test(JSON.stringify(dee)), JSON.stringify(dee)); assert.ok(dee.rows.some(r => r.asked_to_join === '@Cy'));
      assert.ok(!JSON.stringify(await ask('Ann', { of: 'Crew' })).includes('Nobody else reads'), 'and whoever reads the whole history is told no intent they may not read');
    });
    await test('what somebody did, of a person, of one intent, between two days, and by its words', async () => {
      assert.deepStrictEqual(few(await ask('Ann', { by: 'Bo' }), 'set_to', 'answers', 'Due Date').filter(r => Object.keys(r).length), [{ answers: ['Clean the loft and the stairs (/Clean)'] }, { set_to: 'Finished' }, { 'Due Date': '2026-12-31 (was 2026-12-30)' }]);
      const of = await ask('Ann', { of: '@Bo' }); assert.ok(of.rows.some(r => r.put_in === '@Bo') && of.rows.some(r => (r.given_to || []).includes('@Bo')) && !of.rows.some(r => r.set_to === 'Finished' && r.by !== '@Bo'));
      for (const o of ['/Clean', '#Clean', 'https://mench.com/Clean', 'Clean the loft and the stairs']) assert.deepStrictEqual((await ask('Ann', { of: o })).rows.map(r => r.task || r.intent).filter((x, i, all) => all.indexOf(x) === i).sort(), ['All clean, the key is back', 'Clean the loft and the stairs'], o);
      const on = await ask('Ann', { of: 'Crew', from: '2026-12-29', to: '2026-12-29' }); assert.ok(on.rows.length > 3 && on.rows.every(r => r.when.startsWith('2026-12-29')), JSON.stringify(on.rows.map(r => r.when))); assert.deepStrictEqual((await ask('Ann', { of: 'Crew', words: 'night crew called' })).rows.length, 0); assert.strictEqual((await ask('Ann', { of: 'Crew', words: 'stairs finished' })).rows.length, 1);
      assert.strictEqual((await h.acts()[0].run({ me: me('Ann'), site: { id: 1 } }, { of: 'Crew', from: '2020-01-01', to: '2020-01-02' })).found, 0);
    });
    assert.ok(near);
  } finally { zones.stub(); await pool.end(); }
}
