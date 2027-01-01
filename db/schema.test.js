// Mench's own rules (db/schema.sql). Run: node db/schema.test.js
// Without a database: the ids the schema names are the ones the code writes with. With a scratch PostgreSQL database named
// in MENCH_TEST_PG: what is written, what is refused, and that the caches come back from the interactions alone. What Mench is:
// https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), pub = require('../publish');
const sql = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), N = Number, S = 12274, INTENT = pub.INTENT, REMOVAL = pub.REMOVAL, IN = pub.INCLUDE;

const code = sql('schema.sql').replace(/--[^\n]*/g, ''), KINDS = Object.values(pub.KIND).sort();
const lists = [...code.matchAll(/entity_in IN \((\d[\d, ]*)\)/g)].map(m => m[1].split(',').map(N).sort()).filter(l => l.length === KINDS.length);
assert.ok(lists.length >= 2 && lists.every(l => String(l) === String(KINDS)), 'the four kinds of link are the code\'s own');
for (const [id, what] of [[S, 'an entity'], [INTENT, 'an intent'], [REMOVAL, 'a removal'], [IN, 'a placement']]) assert.ok(new RegExp('\\b' + id + '\\b').test(code), what + ' has the type the code gives it');

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (text, args) => (await pool.query(text, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(sql(f));
    const add = async (by, type, o = {}, app = null) => N((await q(`SELECT mench.append_via($1, 12274, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_intent_out => $7, p_num => $8, p_value => $9, p_replaces => $10) AS id`,
      [app, by, type, o.ui ?? null, o.uo ?? null, o.pi ?? null, o.po ?? null, o.num ?? null, o.v ?? null, o.replaces ?? null]))[0].id);
    const one = async (text, ...args) => (await q(text, args))[0], interactions = async () => N((await one('SELECT count(*) AS n FROM mench.interactions')).n), whys = [];
    const no = async (why, by, type, o) => { const n = await interactions(); await assert.rejects(add(by, type, o), e => why instanceof RegExp ? why.test(e.message) : e.code === why, String(why)); assert.strictEqual(await interactions(), n, 'nothing was written'); whys.push(why); };
    const entity = (v, by = S) => add(by, S, { v: '@' + v }), place = (kind, id, replaces) => add(S, IN, { ui: kind, uo: id, replaces });
    const typed = async (v, kind) => { const id = await entity(v); return [id, await place(kind, id)]; };

    // a small conversation by @ada, which @ben reads: root -> a, b; a -> c
    const K = pub.KIND, [next] = await typed('Next\n#\nNext', K.ideas), [mention, itsPlace] = await typed('Mention\n@\nMention', K.mentions), [start] = await typed('start\n>\nStart', K.views), [choose, chosePlace] = await typed('Choose\n?\nChoose', K.views);
    const field = await entity('Field\nf\nField'), ada = await entity('ada\nA\nAda\nWrites'), ben = await entity('ben\nB\nBen'), scoped = await entity('Instagram.dusty_lantern.camp\nDL\nDusty Lantern\n');
    const intent = v => add(ada, INTENT, { v }), root = await intent('#JoinCamp\nJoining our camp\nPick what fits you.'), a = await intent('#Builder\nI want to build'), b = await intent('#Guest\nI want to visit'), c = await intent('#BuildWeek\nBuild week starts on the 20th');
    await add(ada, mention, { pi: root, ui: field, num: 0 }); await add(ada, next, { pi: root, po: a, num: 1 }); const toB = await add(ada, next, { pi: root, po: b, num: 2 }); await add(ada, next, { pi: a, po: c, num: 0 });
    await add(ben, start, { ui: ben, pi: root }); const chose = await add(ben, choose, { ui: ben, pi: root, po: a });
    assert.deepStrictEqual((await one('SELECT stats FROM mench.active_intents WHERE id = $1', root)).stats, { [mention]: 1, [start]: 1, [choose]: 1 });
    assert.strictEqual((await one('SELECT name FROM mench.active_entities WHERE id = $1', scoped)).name, 'Dusty Lantern', 'an entity of another platform');

    // a change keeps the id; a removal takes a link away, or a whole intent
    const edited = await add(ada, INTENT, { pi: a, replaces: a, v: '#Builder\nI want to build things' }); await add(ada, REMOVAL, { replaces: toB }); await add(ada, REMOVAL, { replaces: b });
    assert.deepStrictEqual(await q('SELECT id::int, version::int, body FROM mench.active_intents WHERE id = ANY($1)', [[a, b]]), [{ id: a, version: edited, body: 'I want to build things' }]);
    assert.deepStrictEqual((await q('SELECT p.hashtag, t.depth FROM mench.tree($1, $2) t JOIN mench.active_intents p ON p.id = t.id ORDER BY t.depth', [root, [next]])).map(r => r.hashtag + r.depth), ['JoinCamp0', 'Builder1', 'BuildWeek2']);
    const receipt = (await one(`SELECT mench.takedown($1, $2, $3, 'asked for by its writer') AS id`, c, S, REMOVAL)).id;      // the words go, the name stays, and a receipt says why
    assert.deepStrictEqual([(await one('SELECT body FROM mench.active_intents WHERE id = $1', c)).body, (await one('SELECT value FROM mench.interactions WHERE id = $1', c)).value, (await one('SELECT value FROM mench.interactions WHERE id = $1', receipt)).value], [null, null, 'asked for by its writer']);
    const over = await intent('#Over\nWords that are taken back'), by = await entity('Keeper\nK\nKeeper'), told = (await one('SELECT mench.takedown_via($1, $2, $3, $4) AS id', by, over, S, REMOVAL)).id;      // each of the two it writes says through which app it was done
    assert.deepStrictEqual([(await one('SELECT entity_app::int AS app FROM mench.interactions WHERE id = $1', receipt)).app, (await q('SELECT entity_app::int AS app FROM mench.interactions WHERE replaces = $1 ORDER BY id', [over])).map(r => r.app), (await one('SELECT entity_app::int AS app FROM mench.interactions WHERE id = $1', told)).app], [0, [by, by], by]);

    // the app an interaction was written through: one that is no entity is written as none, and so is a writer that says nothing of it
    const app = await entity('Reader\nR\nReader'), via = [await add(ben, start, { ui: ben, pi: a }, app), await add(ben, start, { ui: ben, pi: root }, 999999), await add(ben, IN, { ui: field, uo: ben })];
    assert.deepStrictEqual((await q('SELECT entity_app::int AS app FROM mench.interactions WHERE id = ANY($1) ORDER BY id', [via])).map(r => r.app), [app, 0, 0]);
    const late = (await one(`SELECT mench.append_at('2026-12-01T10:00:00Z', $1, 12274, $2, $3, p_entity_in => $2, p_intent_in => $4) AS id`, app, ben, start, a)).id; assert.deepStrictEqual(await one('SELECT time, entity_app::int AS app, id > $2 AS later FROM mench.interactions WHERE id = $1', late, via[2]), { time: new Date('2026-12-01T10:00:00Z'), app, later: true }, 'what was done before it could be written says when it was done, and stands where it was written');
    await q('BEGIN; INSERT INTO mench.interactions (id, time, entity_domain, entity_creator, entity_type, entity_in, entity_out, entity_app) VALUES (1000000, now(), 12274, 12274, 4230, 12274, 4230, NULL); ROLLBACK');

    // an interaction is an entity, an intent, a removal, or a link of a type under one of the four kinds
    await no('MT001', ben, field, { ui: field, uo: ben });                 // an entity that is no type
    await no('MT001', ben, S, { ui: field, uo: ben }); await no('MT001', ben, REMOVAL, { ui: field, uo: ben }); await no('MT001', ben, INTENT, { pi: root, po: a });
    await no('MT001', ada, S, { v: '#Mistyped\nA intent' }); await no('MT001', ada, INTENT, { v: '@Mistyped\n\nA entity' }); await no('MT001', ada, IN, { replaces: toB });
    // and it joins what its kind joins: Ideas two intents, Follows two entities, Mentions an intent and an entity, Views an entity and an intent, with whatever else it says of the two
    for (const o of [{ ui: ada, uo: ben }, { pi: root, ui: ben }, { pi: root, po: a, ui: ben }]) await no('MT004', ben, next, o); for (const o of [{ ui: field, po: root }, { pi: root, po: a }, { ui: field, uo: ben, pi: root }]) await no('MT004', ada, IN, o);
    for (const o of [{ ui: field, uo: ben }, { pi: root, po: a }, { ui: field, pi: root, po: a }]) await no('MT004', ada, mention, o); for (const o of [{ ui: ben, uo: ada }, { pi: root, po: a }]) await no('MT004', ben, start, o);
    for (const o of [{ uo: ben, pi: root, po: a }, { ui: ben, uo: field, pi: root, po: a }]) await add(ben, REMOVAL, { replaces: await add(ben, start, o) });
    // but an email or a text that went out says whom it went to and which one it was: two entities, in the interactions alone. The same of an intent goes on as every view does
    for (const id of [29399, 27676]) {
      await q('SELECT mench.append($1, $1, $1, p_id => $2, p_value => $3)', [S, id, '@Sent' + String.fromCharCode(id % 26 + 65) + '\n\nSent']); await place(K.views, id); const went = await add(S, id, { ui: ada, uo: field });
      assert.deepStrictEqual([(await one('SELECT entity_in::int AS whom, entity_out::int AS which FROM mench.interactions WHERE id = $1', went)), await q('SELECT 1 FROM mench.active_links WHERE entity_type = $1', [id])], [{ whom: ada, which: field }, []], 'what went out is kept'); await no('MT004', S, id, { pi: root, po: a }); await add(S, id, { ui: ada, pi: root });
    }
    // a new type goes under its kind by the hand of whoever made the kind, and of nobody else; any entity goes under any other
    await no('MT003', ada, IN, { ui: K.views, uo: field }); await add(ada, IN, { ui: field, uo: ben });
    // a type stays where it is for as long as a link of it stands, and goes under no kind that does not join what its links do
    await no('MT002', S, REMOVAL, { replaces: itsPlace }); await no('MT002', S, REMOVAL, { replaces: mention }); await no('MT002', S, IN, { ui: field, uo: mention, replaces: itsPlace }); await no('MT002', S, REMOVAL, { replaces: S });
    await no('MT002', S, IN, { ui: K.follows, uo: choose, replaces: chosePlace }); await add(ben, REMOVAL, { replaces: chose }); await place(K.follows, choose, chosePlace); await add(S, S, { ui: mention, replaces: mention, v: '@Mention\n@\nRenamed' });
    const [unused, there] = await typed('Unused\nx\nUnused', K.views); await add(S, REMOVAL, { replaces: there }); await add(S, REMOVAL, { replaces: unused });
    // it goes with the links of it: every one is removed, then the type (apps/31912.js), and none is left without a type
    const [wave, waves] = await typed('Wave\nw\nWave', K.follows), hi = [await add(ada, wave, { ui: ben, uo: ada }), await add(ben, wave, { ui: ada, uo: ben }), await add(ben, wave, { ui: field, uo: ben })];
    await no('MT002', S, REMOVAL, { replaces: wave }); await add(ben, REMOVAL, { replaces: hi[2] }); await no('MT002', S, REMOVAL, { replaces: waves });
    const people = require('../apps/31912')({ pool, q, pub }), site = { id: S }, me = { id: ada, admin: true, handle: 'ada' };
    await assert.rejects(people.unlink(site, me, waves), e => e instanceof pub.Say && /stays under one of the four kinds of link/.test(e.message));
    assert.deepStrictEqual((({ may, links, ofType }) => ({ may, links, ofType }))(await people.removalOf(me, 'entity', 'Wave')), { may: true, links: 3, ofType: 2 }, 'its place, and the two links of it that stand');
    const went = await people.removeEntity(site, me, wave, { confirm: 'asked' });
    assert.strictEqual(went.interactions, 4); assert.deepStrictEqual(await q('SELECT 1 FROM mench.active_entities WHERE id = $1 UNION ALL SELECT 1 FROM mench.active_links WHERE entity_type = $1', [wave]), []);
    assert.deepStrictEqual((await q('SELECT type::int, ok FROM mench.types_carried() ORDER BY 1')).filter(t => !t.ok), []);

    await no('23514', ada, REMOVAL); await no(/entity 999 does not exist/, ada, start, { ui: 999, pi: root }); await no(new RegExp('intent ' + b + ' does not exist'), ada, next, { pi: root, po: b }); await no(/type 999 is not an entity/, ada, 999, { pi: root, po: a });
    await no('23505', S, S, { v: '@ADA\nA\nImpostor' }); await no('23514', ada, INTENT, { v: '#12345\nAll digits' }); await no('23514', S, S, { v: '@Instagram.\nx\nx' }); await no('23514', S, S, { v: '@bad_name\nx\nx' });
    for (const change of ['UPDATE mench.interactions SET entity_creator = 99', `UPDATE mench.interactions SET value = E'#Edited\\nIn place'`, 'UPDATE mench.interactions SET entity_app = 12', 'DELETE FROM mench.interactions']) await assert.rejects(q(change + ' WHERE id = ' + root), /append-only/, change);

    // the caches, made again from the interactions alone, hold what they held
    const snap = async () => JSON.stringify(await q(`SELECT (SELECT json_agg(u ORDER BY id) FROM mench.active_entities u) AS u, (SELECT json_agg(p ORDER BY id) FROM mench.active_intents p) AS p, (SELECT json_agg(l ORDER BY id) FROM mench.active_links l) AS l`)), before = await snap();
    assert.deepStrictEqual((await q('SELECT cache, held = same AND lacks + extra + differ = 0 AS right FROM mench.compare()')).map(r => r.cache + ' ' + r.right), ['entities', 'intents', 'links', 'counts of entities', 'counts of intents', 'types of links', 'ends of links'].map(x => x + ' true'));
    await q('SELECT mench.rebuild()'); assert.strictEqual(await snap(), before);
    return whys.length;
  } finally { await pool.end(); }
}
(async () => {
  const refused = process.env.MENCH_TEST_PG ? await whole(process.env.MENCH_TEST_PG) : 0;
  console.log('Mench\'s own rules: ' + (refused ? '2 tests passed, ' + refused + ' interactions refused' : '1 test passed (set MENCH_TEST_PG to a scratch database to write a Mench)'));
})().catch(e => { console.error(e); process.exitCode = 1; });
