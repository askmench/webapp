// Tests for interactions.js, the one way to read what Mench holds and to write on it: what the database is asked, what is written, and that no
// other file asks or writes in words of its own where these can say it. Run: node interactions.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), mench = require('./interactions'), { fits, writes } = require('./tools/standin'), said = require('./tools/interactions');
let passed = 0; const waiting = [], test = (name, fn) => waiting.push([name, fn]);
// what a question comes to: the statement, and what it is sent with
const asked = async work => { let got; await work(async (sql, args) => { got = [sql, args]; return []; }); return got; };

test('a question names a table by its letter, says each value beside it, and a type in the statement itself', async () => {
  assert.deepStrictEqual(await asked(q => mench.entities(q, { id: 5 }, 'handle')), ['SELECT handle FROM mench.active_entities u WHERE u.id = $1', [5]]);
  assert.deepStrictEqual(await asked(q => mench.links(q, { entity_in: 5, entity_type: 4230, alone: true }, 'l.entity_out AS id', 'l.num', 3)), ['SELECT l.entity_out AS id FROM mench.active_links l WHERE l.entity_in = $1 AND l.entity_type = 4230 AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.num LIMIT 3', [5]], 'an index that holds one type alone is found by it');
  assert.deepStrictEqual(await asked(q => mench.links(q, { entity_type: [1, 2], intent_out: [7, 8] })), ["SELECT * FROM mench.active_links l WHERE l.entity_type = ANY('{1,2}'::bigint[]) AND l.intent_out = ANY($1::bigint[])", [[7, 8]]]);
  assert.deepStrictEqual(await asked(q => mench.intents(q)), ['SELECT * FROM mench.active_intents p', []]);
});
test('something, nothing, not, more than, a form of text, and a name whatever its capitals', async () => {
  assert.strictEqual((await asked(q => mench.interactions(q, { value: mench.SOME, replaces: mench.NONE, entity_creator: { not: 1 }, id: { not: [2, 3] }, num: { over: 4, upto: 9 }, entity_app: { like: 'a%' } }, '1')))[0],
    'SELECT 1 FROM mench.interactions c WHERE c.value IS NOT NULL AND c.replaces IS NULL AND c.entity_creator <> $1 AND c.id <> ALL($2::bigint[]) AND c.num > $3 AND c.num <= $4 AND c.entity_app LIKE $5');
  assert.deepStrictEqual(await asked(q => mench.entities(q, { named: 'Shervin' }, 'id')), ['SELECT id FROM mench.active_entities u WHERE lower(u.handle) = $1', ['shervin']]);
  assert.deepStrictEqual(await asked(q => mench.intents(q, { named: ['About', 'Plan'] }, 'id')), ['SELECT id FROM mench.active_intents p WHERE lower(p.hashtag) = ANY($1::text[])', [['about', 'plan']]]);
  assert.deepStrictEqual((await asked(q => mench.entities(q, { named: undefined, entity_creator: undefined })))[1], [null, undefined], 'what is not said finds nothing');
});
test('who or what a link ties is read beside it, and a rule names its values by name, each once', async () => {
  assert.deepStrictEqual(await asked(q => mench.links(q, { with: { u: 'entity_out', 'c?': 'id' }, entity_type: 5, 'u.entity_creator': 9, 'c.time': { from: 'T' } }, 'u.handle')),
    ['SELECT u.handle FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_out LEFT JOIN mench.interactions c ON c.id = l.id WHERE l.entity_type = 5 AND u.entity_creator = $1 AND c.time >= $2', [9, 'T']]);
  assert.deepStrictEqual(await asked(q => mench.links(q, { intent_in: 3, if: '(l.entity_creator = :me OR l.entity_in = :me)', given: { me: 7 }, by: 'l.entity_type' }, 'l.entity_type AS type, count(*) FILTER (WHERE l.num = :n)::int AS n')),
    ['SELECT l.entity_type AS type, count(*) FILTER (WHERE l.num = :n)::int AS n FROM mench.active_links l WHERE l.intent_in = $1 AND (l.entity_creator = $2 OR l.entity_in = $2) GROUP BY l.entity_type', [3, 7]], 'a cast is no name, and a name nobody gave stays as it is');
  await assert.rejects(asked(q => mench.links(q, { entity_in: 5, if: 'l.num > $2', given: { n: 3 } })), /names a value by its number/, 'and none by its number, which would be another value here');
  assert.deepStrictEqual(await asked(q => mench.intents(q, { named: 'a', if: 'EXISTS (SELECT 1 WHERE 1 = 1 OR 2 = 2) OR p.entity_creator = 7' }, 'p.id')), ["SELECT p.id FROM mench.active_intents p WHERE lower(p.hashtag) = $1 AND (EXISTS (SELECT 1 WHERE 1 = 1 OR 2 = 2) OR p.entity_creator = 7)", ['a']], 'a rule with an OR of its own is asked beside the rest, and not instead of it');
});
test('a table is read beside another by what a column of each says, with rules of its own, and only the groups a rule holds of are given', async () => {
  assert.deepStrictEqual(await asked(q => mench.links(q, { with: { p: 'intent_in', l2: { on: { intent_in: 'intent_in' }, entity_type: 12, entity_in: 7, entity_out: mench.NONE }, 'u?': { on: { id: 'l2.num' }, bio: { like: 'a%' } } }, entity_type: 5, alone: false, 'p.entity_creator': { not: 9 } }, 'p.id, l2.value', 'p.id')),
    ['SELECT p.id, l2.value FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in JOIN mench.active_links l2 ON l2.intent_in = l.intent_in AND l2.entity_type = 12 AND l2.entity_in = $1 AND l2.entity_out IS NULL LEFT JOIN mench.active_entities u ON u.id = l2.num AND u.bio LIKE $2 WHERE l.entity_type = 5 AND p.entity_creator <> $3 ORDER BY p.id', [7, 'a%', 9]]);
  assert.deepStrictEqual(await asked(q => mench.links(q, { with: { l2: { on: { entity_out: 'entity_out' }, alone: true, if: 'l2.id > l.id OR l2.num = :n' } }, entity_in: 3, given: { n: 4 }, by: 'l.entity_out', having: 'count(*) > 1' }, 'l.entity_out AS id, count(*)::int AS n')),
    ['SELECT l.entity_out AS id, count(*)::int AS n FROM mench.active_links l JOIN mench.active_links l2 ON l2.entity_out = l.entity_out AND l2.intent_in IS NULL AND l2.intent_out IS NULL AND (l2.id > l.id OR l2.num = $2) WHERE l.entity_in = $1 GROUP BY l.entity_out HAVING count(*) > 1', [3, 4]]);
});
test('the newest alone, so many of each, what comes after the first, several questions at once, and how many of several things', async () => {
  assert.deepStrictEqual(await asked(q => mench.links(q, { with: { p: 'intent_in' }, entity_in: 7, entity_type: [1, 2], newest: 2000, 'p.entity_creator': { not: 9 }, by: 'p.entity_creator' }, 'p.entity_creator AS id, count(*) AS n', '2 DESC', 400)),
    ["SELECT p.entity_creator AS id, count(*) AS n FROM (SELECT l.* FROM mench.active_links l WHERE l.entity_in = $1 AND l.entity_type = ANY('{1,2}'::bigint[]) ORDER BY l.id DESC LIMIT 2000) l JOIN mench.active_intents p ON p.id = l.intent_in WHERE p.entity_creator <> $2 GROUP BY p.entity_creator ORDER BY 2 DESC LIMIT 400", [7, 9]], 'what its own lines say holds before the newest are taken, and the rest after');
  assert.deepStrictEqual(await asked(q => mench.links(q, { intent_out: ['5', 6, 5], entity_type: 3, newest: { most: 4, each: 'intent_out', order: 'l.num DESC', if: 'l.num > 1 OR l.num IS NULL' }, if: 'l.value = :v', given: { v: 'x' } }, 'l.id', 'l.num', [50, 100])),
    ['SELECT l.id FROM unnest($1::bigint[]) AS every(id) CROSS JOIN LATERAL (SELECT l.* FROM mench.active_links l WHERE l.intent_out = every.id AND l.entity_type = 3 AND (l.num > 1 OR l.num IS NULL) ORDER BY l.num DESC LIMIT 4) l WHERE l.value = $2 ORDER BY l.num LIMIT 50 OFFSET 100', [[5, 6], 'x']]);
  assert.deepStrictEqual(await asked(q => mench.several(q, [['links', { intent_in: 5, entity_type: 4 }, 'l.id, l.intent_out AS of'], ['intents', { id: 5, if: 'p.entity_creator = :me', given: { me: 7 } }, 'p.id, NULL']], 'id', 9)),
    ['SELECT l.id, l.intent_out AS of FROM mench.active_links l WHERE l.intent_in = $1 AND l.entity_type = 4 UNION ALL SELECT p.id, NULL FROM mench.active_intents p WHERE p.id = $2 AND p.entity_creator = $3 ORDER BY id LIMIT 9', [5, 5, 7]]);
  assert.deepStrictEqual((await asked(q => mench.intents(q, { entity_creator: 7, newest: 0 }, 'p.id')))[0], 'SELECT p.id FROM (SELECT p.* FROM mench.active_intents p WHERE p.entity_creator = $1 ORDER BY p.id DESC LIMIT 0) p', 'the newest none are none, and not all');
  let sent; assert.deepStrictEqual(await mench.counts(async (...all) => { sent = all; return [{ mine: '3', last: null }]; }, { mine: ['intents', { entity_creator: 7 }], last: ['interactions', { entity_type: 5, newest: { most: 10, order: '' } }, 'max(c.num)'] }), { mine: 3, last: 0 });
  assert.deepStrictEqual(sent, ['SELECT (SELECT count(*) FROM mench.active_intents p WHERE p.entity_creator = $1) AS "mine", (SELECT max(c.num) FROM (SELECT c.* FROM mench.interactions c WHERE c.entity_type = 5 LIMIT 10) c) AS "last"', [7]]);
});
test('an interaction says what it is told and nothing else, a list goes at once in its order, and what is taken back is taken once', async () => {
  const got = [], run = async (sql, args) => writes(sql, args, c => 100 + got.push(c));
  assert.strictEqual(await mench.write(run, 1, 2, 3, { entity_in: 4, value: 'x', num: null, replaces: undefined }), 101); assert.deepStrictEqual(await mench.writeAll(run, 1, 2, [{ type: 3, entity_in: 4 }, { type: 5, intent_out: 6, value: 'b' }]), [102, 103]);
  assert.strictEqual(await mench.takeBack(run, 1, 2, [9, '8', 9]), 2); assert.strictEqual(await mench.takeBack(run, 1, 2, 7), 1); assert.strictEqual(await mench.takeBack(run, 1, 2, []), 0); assert.deepStrictEqual(await mench.writeAll(run, 1, 2, []), []);
  await assert.rejects(mench.write(run, 1, 2, require('./ids').REPLY, { entity_in: 4, entity_out: 5 }), /a link of type REPLY does not join/, 'a test refuses what the database does');
  const by = { site: 1, by: 2 }, gone = require('./ids').REMOVAL; assert.deepStrictEqual(got, [{ ...by, type: 3, entity_in: 4, value: 'x' }, { ...by, type: 3, entity_in: 4 }, { ...by, type: 5, intent_out: 6, value: 'b' }, { ...by, type: gone, replaces: 8 }, { ...by, type: gone, replaces: 9 }, { ...by, type: gone, replaces: 7 }]);
  assert.strictEqual(mench.entityOf({ handle: '@Ann', cover: '🌷', name: 'Ann\nLee', bio: ' Grows roses\r\nand tulips ' }), '@Ann\n🌷\nAnn Lee\nGrows roses\nand tulips'); assert.strictEqual(mench.entityOf({ handle: 'Bo' }), '@Bo\n\n');
});
test('facts are links of their own: what stands is left alone, what differs is replaced, what is said no more is taken back', async () => {
  const links = [{ id: 1, type: 3, entity_in: 10, entity_out: 7, num: 301, value: '5' }, { id: 2, type: 3, entity_in: 10, entity_out: 7, num: 302, value: '6' }, { id: 3, type: 3, entity_in: 11, entity_out: 7, num: 301, value: 'x' }, { id: 4, type: 3, entity_in: 11, entity_out: 7, num: 301, value: 'y' }, { id: 5, type: 3, entity_in: 12, entity_out: 7 }], got = [];
  const run = async (sql, args) => writes(sql, args, c => 100 + got.push(c)) || links.filter(fits(sql, args)), fact = (entity_in, num, value, off) => ({ type: 3, entity_in, entity_out: 7, num, value, off }), by = { site: 1, by: 2, type: 3 }, gone = { site: 1, by: 2, type: require('./ids').REMOVAL }, say = async (list, known) => { got.length = 0; return [await mench.facts(run, 1, 2, list, known), got.map(c => ({ ...c }))]; };
  assert.deepStrictEqual(await say([fact(10, 301, 5), fact(10, 302, 8), fact(11, 301, 'y'), fact(12, 0, '', true), fact(13, 301, 'new'), fact(14, 301, '', true)], { num: true }), [4, [{ ...gone, replaces: 3 }, { ...gone, replaces: 5 }, { ...by, entity_in: 10, entity_out: 7, num: 302, value: 8, replaces: 2 }, { ...by, entity_in: 13, entity_out: 7, num: 301, value: 'new' }]]);
  assert.deepStrictEqual(await say([fact(12, 4)]), [1, [{ ...by, entity_in: 12, entity_out: 7, num: 4, replaces: 5 }]], 'where the number is part of what is said, another number takes its place');
  assert.deepStrictEqual(await say([{ ...fact(12, 0), anew: true }]), [1, [{ ...by, entity_in: 12, entity_out: 7, num: 0, replaces: 5 }]], 'and what is said anew is written, though it says the same'); assert.deepStrictEqual(await say([]), [0, []]);
});
test('a test stands in for the database by the same words: which rows a question is about', async () => {
  const rows = [{ id: 1, type: 5, entity_in: 7, value: 'k:1' }, { id: 2, type: 5, entity_in: 8, value: null }, { id: 3, type: 6, entity_in: 7, value: 'K' }], of = async where => { const [sql, args] = await asked(q => mench.links(q, where)); return rows.filter(fits(sql, args)).map(r => r.id); };
  assert.deepStrictEqual([await of({ entity_type: 5 }), await of({ entity_type: [5, 6], entity_in: '7' }), await of({ value: mench.NONE }), await of({ value: { like: 'k:%' } }), await of({ id: { over: 1 }, entity_in: { not: 8 } }), await of({ entity_in: undefined }), await of({ alone: true, id: [2, 3] })], [[1, 2], [1, 3], [2], [1], [3], [], [2, 3]]);
  assert.throws(() => fits('SELECT id FROM mench.active_links WHERE id = $1', [1]), /not a question of interactions\.js/);
});
test('no file asks or writes in words of its own what these can say', () => {
  const still = [], own = []; for (const f of said.files()) { const src = fs.readFileSync(path.join(__dirname, f), 'utf8'); for (const x of said.questions(src)) if (x.to) still.push(f + ':' + x.line); if (/\bmench\.append\(\$/.test(src)) own.push(f); }
  assert.deepStrictEqual(still, [], 'say it with interactions.js: node tools/interactions.js --write does it');
  assert.deepStrictEqual(own, [], 'mench.write, mench.writeAll or mench.takeBack writes an interaction (interactions.js)');
});
// A column that says an entity is called so in all four tables. A result may be called `type` or `creator` all the same (`l.entity_type AS type`): so a word is looked at only where a table of Mench is said beside it
const SHORT = 'type|creator|domain|app', shortly = src => {
  const out = [], bare = new RegExp(`(?<![\\w.$:])(?<!\\bAS )(?:${SHORT})\\b(?! *[(])`, 'i'), named = new RegExp(`(?<![\\w.$])[a-z]\\w*\\.(?:${SHORT})\\b`), key = new RegExp(`^(?:\\w+\\.)?(?:${SHORT})$`), prop = p => String(p.key && (p.key.name ?? p.key.value)), say = (n, w) => out.push(n.loc.start.line + ' ' + w);
  const text = n => (n.type === 'Literal' && typeof n.value === 'string' ? n.value : n.type === 'TemplateLiteral' ? n.quasis.map(x => x.value.cooked).join(' ? ') : null);
  const walk = n => { if (!n || typeof n.type !== 'string') return; const sql = text(n);
    if (sql && /\bmench\.(?:interactions|active_\w+)\b/.test(sql)) { for (const [, by] of sql.matchAll(/\bmench\.(?:interactions|active_\w+)\s+(?:AS\s+)?([a-z]\w*)/g)) { const m = new RegExp(`\\b${by}\\.(?:${SHORT})\\b`).exec(sql); if (m && !new RegExp(`\\)\\s+(?:AS\\s+)?${by}\\b`).test(sql)) say(n, m[0]); }      // (a name a question inside this one goes by as well says nothing)
      if (/^SELECT (?:(?!\bFROM\b).)*\bFROM mench\.(?:interactions|active_\w+)\b(?! +[a-z])(?!.*\bFROM\b)/s.test(sql)) { const m = bare.exec(sql.replace(/'[^']*'/g, '')); if (m) say(n, m[0]); } }
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.name === 'mench' && /^(entities|intents|links|interactions)$/.test(n.callee.property.name)) {
      const [, where, ...rest] = n.arguments; if (where && where.type === 'ObjectExpression') for (const p of where.properties) { if (key.test(prop(p))) say(n, prop(p)); const rule = p.value && text(p.value), m = prop(p) === 'if' && rule && named.exec(rule); if (m) say(n, m[0]);
        if (prop(p) === 'with' && p.value.type === 'ObjectExpression') for (const x of p.value.properties) if (key.test(String(x.value.value))) say(n, String(x.value.value)); }
      for (const x of rest) { const w = text(x); if (w && (bare.test(w) || named.test(w))) say(n, w.slice(0, 40)); } }
    for (const k of Object.keys(n)) if (k !== 'loc') { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); } };
  walk(require('acorn').parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, allowHashBang: true, locations: true })); return out;
};
test('a column that says an entity is called so: entity_type, entity_creator, entity_domain, entity_app', () => {
  assert.deepStrictEqual(['q(`SELECT c.type FROM mench.interactions c WHERE c.id = $1`)', 'q(`SELECT type FROM mench.active_links WHERE id = 1`)', 'mench.interactions(q, { type: 1 })', "mench.links(q, { id: 1 }, 'l.creator')", "mench.links(q, { with: { c: 'id' }, 'c.creator': me })", "mench.intents(q, { with: { u: 'creator' } }, 'u.handle')", "mench.links(q, { if: 'l.type > 3' }, 'l.id')", 'q(`SELECT 1 FROM mench.active_entities u WHERE u.creator = $1`)'].map(x => shortly(x).length), [1, 1, 1, 1, 1, 1, 1, 1]);
  assert.deepStrictEqual(shortly("q(`SELECT l.entity_type AS type, c.entity_type AS type FROM mench.interactions c JOIN mench.active_links l ON l.id = c.id WHERE l.entity_creator = $1`); mench.links(q, { entity_type: 1, entity_creator: 2 }, 'entity_type AS type'); mench.interactions(q, { entity_type: 1 }, 'c.id, c.entity_creator AS creator')"), []);
  const old = []; for (const f of said.files()) for (const x of shortly(fs.readFileSync(path.join(__dirname, f), 'utf8'))) old.push(f + ':' + x); assert.deepStrictEqual(old, [], 'no table of Mench has a column of that name');
});
test('a question is read as it was meant, or left as it is', () => {
  const one = src => { const [x] = said.questions(src); return x.to || x.why; };
  assert.strictEqual(one('q(`SELECT id FROM mench.active_links WHERE entity_in = $2 AND entity_type = $1 AND intent_in IS NULL AND intent_out IS NULL`, [T, me.id])'), "mench.links(q, { entity_in: me.id, entity_type: T, alone: true }, 'id')");
  assert.strictEqual(one('q(`SELECT b.body FROM mench.active_links l JOIN mench.active_intents b ON b.id = l.intent_out WHERE lower(b.hashtag) = lower($1)`, [tag])'), "mench.links(q, { with: { p: 'intent_out' }, 'p.named': tag }, 'p.body')");
  assert.strictEqual(one('q(`SELECT a.id, count(*) AS n FROM mench.active_links a JOIN mench.active_links b ON b.intent_in = a.intent_in AND b.entity_in = $2 AND b.num > a.num WHERE a.entity_in = $1 GROUP BY a.id HAVING count(*) > 2`, [x, y])'), "mench.links(q, { with: { l2: { on: { intent_in: 'intent_in' }, entity_in: y, if: 'l2.num > l.num' } }, entity_in: x, by: 'l.id', having: 'count(*) > 2' }, 'l.id, count(*) AS n')");
  assert.strictEqual(one('const F = `b.id, b.body`; q(`SELECT ${F} FROM mench.active_intents b WHERE b.id = $1`, [id])'), 'another name for a table, beside a rule that may say it');
  assert.strictEqual(one('const MINE = `entity_creator = $1`; q(`SELECT 1 FROM mench.active_intents WHERE ${MINE}`, [me])'), 'a rule that names its values by number'); assert.strictEqual(one('q(`SELECT 1 FROM mench.active_intents WHERE ${rule}`, values)'), 'its values are not beside it');
  assert.strictEqual(one("const on = l => `${onList(l, '$1')} AND ${l}.num > 3`; q(`SELECT p.id FROM mench.active_intents p WHERE p.id > $2 AND EXISTS (SELECT 1 FROM mench.active_links w WHERE ${on('w')} AND w.num = $1)`, [list, after])"), 'a rule that names its values by number', 'nor is one that only hands the number on');
});
// on a real database: what is written stands, is asked for, and is taken back
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (text, args) => (await pool.query(text, args)).rows, ID = require('./ids'), sql = f => fs.readFileSync(path.join(__dirname, 'db', f), 'utf8');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(sql('schema.sql')); await q(sql('first.sql')); const site = ID.ENTITY, by = ID.ENTITY, entity = u => mench.write(q, site, by, ID.ENTITY, { value: mench.entityOf(u) });
    const list = await entity({ handle: 'Fruit', cover: 'far fa-apple-whole', name: 'Fruit', bio: 'What grows\non a tree' }), pear = await entity({ handle: 'Pear', cover: '🍐', name: 'Pear' }), plum = await entity({ handle: 'Plum', cover: '🟣' });
    const [a, b] = await mench.writeAll(q, site, by, [{ type: ID.INCLUDE, entity_in: list, entity_out: pear, num: 2, value: 'ripe' }, { type: ID.INCLUDE, entity_in: list, entity_out: plum, num: 1 }]); assert.ok(b > a, 'one after the other, in the order they were given');
    const under = () => mench.links(q, { with: { u: 'entity_out' }, entity_in: list, entity_type: ID.INCLUDE, alone: true }, 'u.handle, l.num, l.value', 'l.num').then(rows => rows.map(r => [r.handle, Number(r.num), r.value]));
    assert.deepStrictEqual(await under(), [['Plum', 1, null], ['Pear', 2, 'ripe']]); assert.deepStrictEqual((await mench.entities(q, { named: ['PEAR', 'fruit'] }, 'handle, bio', 'handle')).map(u => [u.handle, u.bio || '']), [['Fruit', 'What grows\non a tree'], ['Pear', '']]);
    const c = await mench.write(q, site, by, ID.INCLUDE, { entity_in: list, entity_out: pear, num: 3, replaces: a }); assert.deepStrictEqual(await under(), [['Plum', 1, null], ['Pear', 3, null]], 'a change is a new interaction that takes the place of the one before');
    assert.deepStrictEqual((await mench.links(q, { entity_in: list, if: 'l.num > :least AND l.entity_out <> :plum', given: { least: 0, plum } }, 'l.id')).map(r => Number(r.id)), [c]); assert.deepStrictEqual((await mench.links(q, { entity_type: [ID.INCLUDE, ID.REMOVAL], entity_in: [list], value: mench.NONE, num: { from: 1, under: 3 } }, 'l.id')).map(r => Number(r.id)), [b]);
    assert.deepStrictEqual((await mench.links(q, { entity_in: [list, pear], entity_type: ID.INCLUDE, newest: { most: 1, each: 'entity_in' }, with: { u: 'entity_out' } }, 'u.handle')).map(u => u.handle), ['Pear'], 'the newest of each'); assert.deepStrictEqual(await mench.counts(q, { under: ['links', { entity_in: list, entity_type: ID.INCLUDE }], most: ['links', { entity_in: list, newest: 5 }, 'max(l.num)'], none: ['intents'] }), { under: 2, most: 3, none: 0 });
    assert.deepStrictEqual((await mench.several(q, [['entities', { named: 'plum' }, 'u.id, u.handle AS of'], ['links', { entity_in: list, num: 3 }, 'l.id, NULL']], 'id')).map(r => [Number(r.id), r.of]), [[plum, 'Plum'], [c, null]]);
    assert.strictEqual(await mench.takeBack(q, site, by, [c, b, c]), 2); assert.deepStrictEqual(await under(), []); assert.strictEqual((await mench.interactions(q, { id: [a, b, c] }, 'id')).length, 3, 'the interactions stay'); passed++;
  } finally { await pool.end(); }
}

(async () => {
  for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } }
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG).catch(e => { console.error('FAILED: on a real database\n', e); process.exitCode = 1; });
  if (!process.exitCode) console.log('interactions: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to write on a Mench)'));
})();
