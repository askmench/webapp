// A cell of a sheet that is changed by hand (apps/13790.edit.js), on the sheet itself (apps/13790.js) and a scratch PostgreSQL database named in MENCH_TEST_PG. Run: node apps/13790.edit.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const ID = require('../ids'), pub = require('../publish'), born = require('../born'), mench = require('../interactions'), { said } = require('./13790.edit'), N = Number;

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const site = { id: ID.ENTITY }, add = async (by, type, c = {}) => N(await mench.write(q, site.id, by, type, c)), named = async h => N(await add(ID.ENTITY, ID.ENTITY, { value: mench.entityOf({ handle: h, name: h }) }));
    const made = async (id, h, kind) => { if (!(await mench.entities(q, { id }, 'id')).length) await q('SELECT mench.append($1, $1, $1, p_id => $2, p_value => $3)', [ID.ENTITY, id, mench.entityOf({ handle: h, name: h, cover: 'x' + id })]); if (kind) await add(ID.ENTITY, ID.INCLUDE, { entity_in: kind, entity_out: id }); };
    for (const [id, h] of [[ID.WENT, 'Went'], [ID.CHOOSE, 'Chose'], [ID.SKIP, 'Skipped']]) await made(id, h, ID.VIEWS); await made(ID.MENTION, 'Mention', ID.MENTIONS); await made(ID.NEXT, 'LeadsTo', ID.IDEAS);
    for (const [id, h] of [[ID.INTENT_FORMS, 'IntentForms'], [ID.SHEET_INTENTS, 'SheetIntents'], [ID.SHEET_ENTITIES, 'SheetEntities'], [ID.TEXT, 'Text'], [ID.SINGLE, 'Single'], [ID.MULTI, 'Multi'], [ID.DATA_DECIMAL, 'DataDecimal']]) await made(id, h);
    for (const [list, id] of [[ID.INTENT_FORMS, ID.WENT], [ID.INTENT_FORMS, ID.CHOOSE], [ID.INTENT_FORMS, ID.SKIP], [ID.SHEET_INTENTS, ID.NEXT], [ID.SHEET_ENTITIES, ID.MENTION]]) await add(ID.ENTITY, ID.INCLUDE, { entity_in: list, entity_out: id });
    const [boss, ann, bob, crew, shoe, secret] = [await named('Boss'), await named('Ann'), await named('Bob'), await named('Crew'), await named('ShoeSize'), await named('Secret')]; await add(ID.ENTITY, ID.INCLUDE, { entity_in: ID.DATA_DECIMAL, entity_out: shoe });
    const intent = async (tag, title, refs = []) => { const id = await add(boss, ID.INTENT, { value: '#' + tag + '\n' + title }); for (const [type, c] of refs) await add(boss, type, { intent_in: id, ...c }); return id; }, lead = id => [ID.NEXT, { intent_out: id }], says = id => [ID.MENTION, { entity_in: id }];
    const early = await intent('Early', 'Early'), late = await intent('Late', 'Late'), name = await intent('YourName', 'Your name', [says(ID.TEXT)]), when = await intent('When', 'When', [says(ID.SINGLE), lead(early), lead(late)]), both = await intent('Both', 'Which of them', [says(ID.MULTI), lead(early), lead(late)]);
    const top = await intent('Join', 'Join us', [lead(name), lead(when), lead(both), says(crew), says(shoe), says(secret)]);
    for (const m of [ann, bob]) await add(m, ID.WENT, { entity_in: m, intent_in: top, intent_out: top }); await add(ann, ID.WENT, { entity_in: ann, intent_in: name, intent_out: top, value: 'An' }); await add(ann, ID.WENT, { entity_in: ann, intent_in: when, intent_out: top }); await add(ann, ID.CHOOSE, { entity_in: ann, intent_in: when, intent_out: early });
    await add(ann, ID.INCLUDE, { entity_in: secret, entity_out: ann, value: 'hush' });

    const asks = async ids => new Map(Object.entries({ [name]: ['text'], [when]: ['single'], [both]: ['multi'] }).filter(([id]) => ids.map(N).includes(N(id))).map(([id, inputs]) => [id, { inputs }]));
    const manage = require('./31912')({ pool, q, pub, limits: [ID.INCLUDES_ANY], under: async () => [], legend: async () => ({}), freeHandle: async () => 'x' });
    const T = { interactions: ID.INTENT_FORMS, adds: ID.ADD_UP, domains: ID.DOMAINS, apps: ID.APPS, sheetIntents: ID.SHEET_INTENTS, sheetEntities: ID.SHEET_ENTITIES, pin: ID.PIN, next: ID.NEXT, choose: ID.CHOOSE, single: ID.SINGLE, multi: ID.MULTI, text: ID.TEXT, required: ID.REQUIRED, startEntity: ID.START };
    const on = (q, more) => require('./13790')({ LIMITS: [ID.INCLUDES_ANY], T, TITLE: () => "split_part(p.body, E'\\n', 1)", agreements: { parse: () => null }, asks, edits: { pool, manage, asks }, hiddenValue: l => N(l.entity_in) === secret, limitedOf: async () => new Set(), lookup: async () => ({ un: new Map() }), named: s => s,
      privateFields: async () => {}, q, ...more, tasks: { adminOf: async () => false }, typesNow: async () => ({ kinds: [{ key: 'mentions', types: [{ id: ID.MENTION }] }] }) }); const { sheet, sheetEdit } = on(q);
    const me = { id: boss, handle: 'Boss', admin: true }, K = { name: 'p' + name, when: 'p' + when, both: 'p' + both, crew: 'u' + crew, shoe: 'u' + shoe, secret: 'u' + secret }, cell = (r, m, k) => r.rows.find(x => N(x.id) === m).c[K[k]];
    const change = async (list, who = me) => sheetEdit(site, 'Join', who, { changes: list.map(([m, k, to, was]) => ({ m, k: K[k], to, was })) }), last = async w => (await mench.links(q, w, 'entity_creator AS by, entity_type AS type, value', 'id DESC'))[0];

    /* ---- what may be changed, and how it is typed ---- */
    const s = await sheet(site, 'Join', me), col = k => s.columns.find(c => c.key === K[k]); assert.deepStrictEqual(['name', 'when', 'both', 'crew', 'shoe', 'secret'].map(k => [col(k).is, !!col(k).may, !!col(k).many, (col(k).options || []).map(o => o[1])]),
      [['words', true, false, []], ['words', true, false, ['Early', 'Late']], ['words', true, true, ['Early', 'Late']], ['marks', true, false, []], ['number', true, false, []], ['words', false, false, []]]);
    assert.deepStrictEqual([said(cell(s, ann, 'name')), said(cell(s, ann, 'when')), cell(s, ann, 'secret'), cell(s, bob, 'name')], ['An', 'Early', { s: 1 }, undefined]);

    /* ---- an answer in writing: corrected by whoever does it, in the place of theirs, and one they never gave ---- */
    let r = await change([[ann, 'name', 'Ann', 'An'], [bob, 'name', 'Bob', '']]); assert.deepStrictEqual([r.nos, cell(r, ann, 'name'), cell(r, bob, 'name'), r.columns.find(c => c.key === K.name).count], [undefined, { t: 'Ann' }, { t: 'Bob' }, 2]);
    const stands = await mench.links(q, { intent_in: name, entity_in: ann }, 'entity_creator AS by, entity_type AS type, value'); assert.deepStrictEqual(stands.map(l => [N(l.by), N(l.type), l.value]), [[boss, ID.WENT, 'Ann']], 'one answer stands, and says who corrected it');
    assert.strictEqual((await q('SELECT count(*)::int AS n FROM mench.interactions WHERE intent_in = $1 AND entity_in = $2 AND entity_type = $3', [name, ann, ID.WENT]))[0].n, 2, 'what they answered themselves is in its history');
    r = await change([[ann, 'name', 'Anna', 'An']]); assert.deepStrictEqual([r.nos.length, cell(r, ann, 'name')], [1, { t: 'Ann' }], 'where it says something else by now, nothing is written');
    const wrote = async f => { const n = async () => (await q('SELECT count(*)::int AS n FROM mench.interactions'))[0].n, had = await n(); await f(); return (await n()) - had; }; assert.strictEqual(await wrote(() => change([[ann, 'name', ' Ann ']])), 0, 'the same again is no change');
    r = await change([[ann, 'name', '']]); assert.strictEqual(cell(r, ann, 'name'), 1, 'an answer that is emptied leaves that they were here');

    /* ---- a choice: one of its own, several where the question takes several, and by its name in any letters ---- */
    r = await change([[ann, 'when', 'late', 'Early'], [ann, 'both', 'Early · Late'], [bob, 'both', 'LATE'], [bob, 'when', 'Early · Late'], [ann, 'when', 'Never']]); assert.deepStrictEqual([cell(r, ann, 'when'), cell(r, ann, 'both').c.sort(), cell(r, bob, 'both'), cell(r, bob, 'when'), r.nos.map(n => [N(n.m), n.k])], [{ c: ['Late'] }, ['Early', 'Late'], { c: ['Late'] }, undefined, [[bob, K.when], [ann, K.when]]]);
    r = await change([[ann, 'both', 'Late', 'Early · Late']]); assert.deepStrictEqual(cell(r, ann, 'both'), { c: ['Late'] }); r = await change([[ann, 'when', '']]); assert.strictEqual(cell(r, ann, 'when'), 1);

    /* ---- under an entity: placed, given a value, taken out ---- */
    r = await change([[ann, 'crew', 1, 0], [bob, 'crew', 1], [ann, 'shoe', '38'], [bob, 'shoe', '✓']]); assert.deepStrictEqual([cell(r, ann, 'crew'), cell(r, bob, 'crew'), cell(r, ann, 'shoe'), cell(r, bob, 'shoe')], [1, 1, { t: '38' }, 1]);
    r = await change([[ann, 'shoe', '39', '38'], [bob, 'crew', 0, 1], [ann, 'crew', 0, 0]]); assert.deepStrictEqual([cell(r, ann, 'shoe'), cell(r, bob, 'crew'), cell(r, ann, 'crew'), r.nos.length], [{ t: '39' }, undefined, 1, 1]); assert.strictEqual(N((await last({ entity_in: shoe, entity_out: ann, entity_type: ID.INCLUDE })).by), boss);
    r = await change([[ann, 'secret', 'told']]); assert.deepStrictEqual([r.nos.length, cell(r, ann, 'secret')], [1, { s: 1 }], 'what is private is not changed here');

    /* ---- an open sheet is told what is new, by a server that keeps what it read until something of it is written ---- */
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);      // (what is written from now on is newer than all there is, as on Mench)
    const beat = require('./4341.pulse')({ q, changed: c => kept.changed(c), touched: (...a) => kept.touched(...a), now: () => 1e6 * tick++ }), kept = require('../memory')({ q, told: () => beat.told() }), open = on(kept.asks, { live: require('./13790.live')({ beat: 30, keep: kept.made }) }).sheetOpen; let tick = 1;
    const a = await open(site, 'Join', me), readings = () => kept.counts().made; assert.deepStrictEqual([a.rows.length, a.title, a.columns.length], [2, 'Join us', 6]); const n0 = readings(), waits = open(site, 'Join', me, { since: a.at, wait: 9 }); await add(boss, ID.INTENT, { value: '#Aside\nNothing of this sheet' }); await named('Nobody'); await new Promise(done => setTimeout(done, 200)); assert.strictEqual(readings(), n0, 'what has no part in it drops nothing');
    await change([[bob, 'shoe', '44']]); const b = await waits; assert.deepStrictEqual([b.since, b.rows.map(x => [N(x.id), x.c[K.shoe]]), b.gone, b.order], [a.at, [[bob, { t: '44' }]], undefined, undefined]); const eve = await named('Eve'); await add(eve, ID.WENT, { entity_in: eve, intent_in: top, intent_out: top }); const d = await open(site, 'Join', me, { since: b.at, wait: 9 }); assert.deepStrictEqual([d.rows.map(x => N(x.id)), d.order.length, d.head.count], [[eve], 3, 3], 'whoever goes through it comes in');
    assert.deepStrictEqual([(await open(site, 'Join', null)), (await open(site, 'Join', { id: ann })), await open(site, 'NoSuch', me)].map(x => x && !!x.locked), [true, true, null], 'and nobody is told of a sheet that is not theirs to open'); await mench.takeBack(q, site.id, eve, (await mench.links(q, { intent_in: top, entity_in: eve }, 'id')).map(l => N(l.id))); assert.deepStrictEqual((await open(site, 'Join', me, { since: d.at, wait: 9 })).gone, [eve]);

    /* ---- who may: whoever reads the sheet as its author changes nobody's answer, and nobody else has a sheet to change ---- */
    const reads = { id: ann, handle: 'Ann', powers: ['mayreadprivatevalues'] }; assert.deepStrictEqual((await sheet(site, 'Join', reads)).columns.map(c => !!c.may), Array(6).fill(false)); r = await change([[bob, 'name', 'Rob'], [bob, 'crew', 1]], reads); assert.strictEqual(r.nos.length, 2);
    for (const who of [null, { id: ann }, { ...me, viaKey: true }, { ...me, viaLoop: true }]) await assert.rejects(change([[bob, 'name', 'Rob']], who), pub.Refuse); await assert.rejects(change([]), pub.Say); await assert.rejects(change(Array(501).fill([ann, 'name', 'x'])), pub.Say);
    assert.deepStrictEqual((await q('SELECT * FROM mench.compare()')).filter(x => N(x.held) !== N(x.same)), [], 'the caches are what the interactions say');
    console.log('A cell of a sheet, changed by hand: every test passed');
  } finally { await pool.end(); }
}
if (process.env.MENCH_TEST_PG) whole(process.env.MENCH_TEST_PG).catch(e => { console.error('FAILED: ' + (e.stack || e)); process.exitCode = 1; });
else { assert.deepStrictEqual([undefined, 1, { s: 1 }, { u: 'https://a.b' }, { t: 'x', c: ['y', 'z'] }].map(said), ['', '✓', '', 'https://a.b', 'x · y · z']); console.log('A cell of a sheet: 1 test passed (set MENCH_TEST_PG to a scratch database to change some)'); }
