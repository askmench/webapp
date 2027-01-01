// The fork (apps/5705313.js): what the code names, what reads as someone's and stays out, and the file's own form
'use strict';
const assert = require('assert');
const f = require('./5705313');
let n = 0;
const list = [], t = (name, fn) => list.push([name, fn]);

t('the names and ids the code is written with are read from the code itself', () => {
  const c = f.namesInCode();
  for (const h of ['todo', 'viewperstart', 'leftmenu', 'fork', 'privatevalues', 'hiddenlinks']) assert.ok(c.words.has(h), h);
  for (const id of ['2738', '4230', '31835']) assert.ok(c.numbers.has(id), id);      // the home site, Include, Mention
  assert.ok(c.files > 20);
  const { N } = require('./7722704.set').asked; assert.ok(N.size > 10 && [...N].every(h => c.words.has(h.toLowerCase())), 'the numbers Mench for Chrome goes by go along: a new Mench reads each at its start');
});
t('a list whose members no file names goes along whole: the colors, which a sheet says as var(--blue), and the lists of the numbers', () => {
  for (const list of ['colors', 'numbersthatdecide', 'menus']) assert.ok(f.WHOLE.test(list), list); for (const one of ['colorblue', 'colorsofsomebody', 'browserlimits']) assert.ok(!f.WHOLE.test(one), one);
});
t('a value that may be someone\'s is left out', () => {
  for (const v of ['ann@example.com', '+1 604 555 0199', '(604) 555-0199', 'sk-ant-api03-abcdef', 'AKIAABCDEFGHIJKLMNOP', 'f3b2c1d0e9a8b7c6d5e4f3a2b1c0d9e8f7a6', 'https://api.example.com/v1/feed?token=abc123']) assert.ok(f.PERSONAL(v), v);
});
t('an ordinary value stays', () => {
  for (const v of ['30', '0.01', 'far fa-list-check', '2026-12-31 17:00', 'https://res.cloudinary.com/mench/image/upload/v1700000000/abcdefghijklmnopqrstuvwxyz0123456789.jpg', 'follow', null, '']) assert.ok(!f.PERSONAL(v), String(v));
});
t('values are written in COPY form: tabs, new lines and backslashes escaped, nothing as \\N', () => {
  assert.strictEqual(f.cell(null), '\\N');
  assert.strictEqual(f.cell('a\tb\nc\\d\re'), 'a\\tb\\nc\\\\d\\re');
  assert.strictEqual(f.cell(12), '12');
});
t('the file it makes starts the schema in an empty database and loads the interactions in one go', async () => {
  // a Mench of three entities and one link between them, read the way the module reads one
  require('../spaces').stub();
  const rows = {
    entities: [{ id: 2738, born: 'mench' }, { id: 4230, born: 'include' }, { id: 12274, born: 'entities' }, { id: 9001, born: 'somebody' }],
    interactions: [{ id: 2738, time: new Date('2026-01-01'), entity_domain: 2738, entity_creator: 1, entity_type: 12274, entity_in: 2738, entity_out: null, intent_in: null, intent_out: null, num: null, replaces: null, value: '@MENCH\n\nMench' },
      { id: 4230, time: new Date('2026-01-01'), entity_domain: 2738, entity_creator: 1, entity_type: 12274, entity_in: 4230, entity_out: null, intent_in: null, intent_out: null, num: null, replaces: null, value: '@Include\n\nInclude' }]
  };
  const q = async sql => /FROM mench\.active_entities u$/.test(sql.trim()) ? rows.entities : /SELECT id, entity_creator AS creator FROM mench\.interactions/.test(sql) ? [{ id: 2738, creator: 1 }, { id: 4230, creator: 1 }]
    : /SELECT id, version FROM mench\.active_entities/.test(sql) ? [{ id: 2738, version: 2738 }, { id: 4230, version: 4230 }] : /FROM mench\.interactions c WHERE c\.id = ANY/.test(sql) ? rows.interactions : [];
  const fork = f({ q, born: { BORN: () => "'x'", idOf: async () => 0 }, HOME: 2738, INCLUDE: 4230, FOLLOW: 1, ACTIVE: 2, NOTIFY: 3, CONTACTS: [4], SECRET: [5], KINDS: [], LIMITS: [], privateFields: async () => new Set(), hiddenTypes: async () => new Set() });
  const { sql, about } = await fork.get();
  assert.ok(sql.includes('CREATE SCHEMA mench;') && sql.includes('COPY mench.interactions') && /\nCOMMIT;\n$/.test(sql));
  assert.ok(sql.indexOf('CREATE SCHEMA') < sql.indexOf('COPY mench.interactions') && sql.indexOf('\\.') < sql.indexOf('INSERT INTO mench.active_entities'));
  assert.ok(sql.includes('@Include') && !sql.includes('somebody'), 'an entity the code does not name is not in it');
  assert.strictEqual(about.entities, 2);
});
t('a connection a member made stays here, though its list comes along whole', async () => {
  require('../spaces').stub();
  const row = (id, value) => ({ id, time: new Date('2026-01-01'), entity_domain: 2738, entity_creator: 1, entity_type: 12274, entity_in: id, entity_out: null, intent_in: null, intent_out: null, num: null, replaces: null, value });
  const all = { 2738: row(2738, '@MENCH\n\nMench'), 3900172: row(3900172, '@PMSConnections\n\nConnections'), 9001: row(9001, '@GuestyOfSomebody\n\nGuesty of somebody'), 9002: row(9002, '@AWord\n\nA word') }, placed = [[3900172, 9001], [3900172, 9002]];
  const q = async (sql, args = []) => { const s = sql.trim(), ids = (args.flat().map(Number));
    if (/FROM mench\.active_entities u$/.test(s)) return [{ id: 2738, born: 'mench' }, { id: 3900172, born: 'pmsconnections' }, { id: 9001, born: 'guestyofsomebody' }, { id: 9002, born: 'aword' }];
    if (/SELECT id, entity_creator AS creator FROM mench\.interactions/.test(s)) return Object.keys(all).map(id => ({ id, creator: 1 })); if (/SELECT id, version FROM mench\.active_entities/.test(s)) return ids.filter(id => all[id]).map(id => ({ id, version: id }));
    if (/FROM mench\.interactions c WHERE c\.id = ANY/.test(s)) return ids.filter(id => all[id]).map(id => all[id]);
    if (/^SELECT DISTINCT entity_out AS id/.test(s) && /entity_in = ANY/.test(s) && ids.includes(3900172)) return [{ id: 9001 }];      // what stands under the sites and the connections
    if (/l\.entity_in = ANY/.test(s)) return placed.filter(p => ids.includes(p[0])).map(([list, id]) => ({ list, id })); return []; };
  const { sql } = await f({ q, born: { BORN: () => "'x'", idOf: async (_, h) => h === 'PMSConnections' ? 3900172 : 0 }, HOME: 2738, INCLUDE: 4230, FOLLOW: 1, ACTIVE: 2, NOTIFY: 3, CONTACTS: [4], SECRET: [5], KINDS: [], LIMITS: [], privateFields: async () => new Set(), hiddenTypes: async () => new Set() }).get();
  assert.ok(sql.includes('@PMSConnections') && sql.includes('@AWord'), 'the list, and what else stands on it'); assert.ok(!sql.includes('GuestyOfSomebody'), 'and not the connection');
});
t('a fork inside this database: the schema under a postfix names nothing of this Mench', async () => {
  const fork = f({ q: async () => [], born: { BORN: () => "'x'", idOf: async () => 0 }, HOME: 2738, INCLUDE: 4230, FOLLOW: 1, ACTIVE: 2, NOTIFY: 3, CONTACTS: [4, 5], SECRET: [], KINDS: [], LIMITS: [], privateFields: async () => [], hiddenTypes: async () => [] });
  const schema = require('fs').readFileSync(require('path').join(__dirname, '..', 'db', 'schema.sql'), 'utf8'), sql = fork.under(schema, 'genie');
  assert.ok(!/CREATE SCHEMA/.test(sql), 'the schema itself is there already');
  for (const name of ['interactions', 'active_entities', 'active_intents', 'active_links']) assert.ok(sql.includes('CREATE TABLE mench.' + name + '_genie ('), name + ' is made under the postfix');
  // every object the schema makes, and every mention of one, carries the postfix: nothing is left that names this Mench's own
  const made = [...schema.matchAll(/\bCREATE\s+(?:OR\s+REPLACE\s+)?(?:TABLE|SEQUENCE|FUNCTION|VIEW)\s+mench\.([a-z_0-9]+)/gi)].map(m => m[1]);
  assert.ok(made.length >= 15, 'the tables, the sequence and the functions are found');
  for (const name of made) assert.ok(!new RegExp('\\bmench\\.' + name + '\\b').test(sql), 'mench.' + name + ' is not named without the postfix');
  // an index is named beside its table, so each takes the postfix too
  const idx = [...sql.matchAll(/CREATE\s+(?:UNIQUE\s+)?INDEX\s+([a-z_0-9]+)\s+ON/gi)].map(m => m[1]);
  assert.ok(idx.length >= 20 && idx.every(n => n.endsWith('_genie')), 'every index is named under the postfix');
  assert.ok(sql.includes("nextval('mench.interactions_id_seq_genie')") && sql.includes('mench.append_via_genie('), 'the fork appends to its own interactions from its own sequence');
  // what is asked for is checked before anything is made
  for (const bad of ['', '1x', 'has space', 'x'.repeat(17)]) { const r = await fork.inside({ postfix: bad, domain: 'a.example', handle: 'Ada', email: 'a@example.com', phone: '+16045550123' }); assert.ok(r.ok === false && /postfix/.test(r.error)); }
  const noSite = await fork.inside({ postfix: 'genie', domain: 'a.example', handle: 'Ada', email: 'a@example.com', phone: '+16045550123' });
  assert.ok(noSite.ok === false && /domain/.test(noSite.error), 'a domain this Mench does not serve is refused');
});
// (on a Mench, where MENCH_TEST_PG names a scratch database)
if (process.env.MENCH_TEST_PG) t('an intent the site works by keeps what it references, whoever changed it last; what others laid on it stays here', async () => {
  const fs = require('fs'), path = require('path'), mench = require('../interactions'), born = require('../born'), ID = require('../ids'), { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, HOME = 2738;
  try {
    require('../spaces').stub(); await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const x of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', x), 'utf8'));
    const make = async (id, handle) => q('SELECT mench.append(1, 1, $1, p_id => $2, p_value => $3)', [ID.ENTITY, id, '@' + handle + '\n\n' + handle]), write = (by, type, says) => mench.write(q, HOME, by, type, says).then(N);
    for (const [id, h] of [[1, 'Founder'], [HOME, 'MENCH'], [ID.MENTION, 'Mention']]) await make(id, h); await q(`SELECT setval('mench.interactions_id_seq', 50000)`); await write(ID.ENTITY, ID.INCLUDE, { entity_in: ID.MENTIONS, entity_out: ID.MENTION });
    const at = {}; for (const [by, h] of [[1, 'Loops'], [1, 'JobPictures'], [1, 'JobLoops'], [1, 'ActiveMembers'], [1, 'Anna'], [1, 'Boris']]) at[h] = await write(by, ID.ENTITY, { value: '@' + h + '\n\n' + h });
    await write(1, ID.INCLUDE, { entity_in: at.ActiveMembers, entity_out: at.Boris });
    const intent = await write(HOME, ID.INTENT, { value: '#LookAtPictures\nLook at the pictures\n\n@Loops 600' }), line = await write(HOME, ID.MENTION, { intent_in: intent, entity_in: at.Loops, value: '600' }); await write(HOME, ID.MENTION, { intent_in: intent, entity_in: at.JobPictures });
    await write(at.Anna, ID.INTENT, { intent_in: intent, replaces: intent, value: '#LookAtPictures\nLook at the pictures\n\n@Loops 660' }); await write(at.Anna, ID.MENTION, { intent_in: intent, entity_in: at.Loops, value: '660', replaces: line }); await write(at.Boris, ID.MENTION, { intent_in: intent, entity_in: at.JobLoops, value: 'laid by Boris' });
    for (const [id, was, is] of [[ID.INTERACTION_UP, 'AWordOfOld', 'InteractionUp'], [ID.CALLED.InteractionApp, 'AnotherOfOld', 'TheAppItCameThrough']]) { await make(id, was); await write(1, ID.ENTITY, { entity_in: id, replaces: id, value: '@' + is + '\nfar fa-x\nIts name\nWhat it is' }); }
    const { sql } = await f({ q, born, HOME, INCLUDE: ID.INCLUDE, FOLLOW: ID.FOLLOW || 1, ACTIVE: at.ActiveMembers, NOTIFY: 3, CONTACTS: [4], SECRET: [5], KINDS: [ID.MENTIONS, ID.VIEWS, ID.FOLLOWS, ID.IDEAS], LIMITS: [], skills: async () => [intent], privateFields: async () => [], hiddenTypes: async () => [] }).get();
    const births = sql.split('\n').map(l => l.split('\t')).filter(c => c.length === 12 && c[0] === c[5]), birth = id => births.find(c => c[0] === String(id))[11]; assert.ok(!/OfOld/.test(sql), 'nothing an entity was called once is in a fork');
    assert.deepStrictEqual([birth(ID.INTERACTION_UP), birth(ID.CALLED.InteractionApp), birth(at.Loops)], ['@InteractionUp\\nfar fa-x\\nIts name', '@InteractionApp\\nfar fa-x\\nIts name', '@Loops\\n\\nLoops'], 'one known by its number is born with its handle of today, one the code calls by a name with that');
    const said = sql.split('\n').map(l => l.split('\t')).filter(c => c.length === 12 && c[7] === String(intent) && c[5] !== '\\N').map(c => [N(c[5]), c[11]]);
    assert.deepStrictEqual(said.sort(), [[at.Loops, '660'], [at.JobPictures, '\\N']].sort()); assert.ok(sql.includes('@Loops 660') && !sql.includes('laid by Boris') && !sql.includes('@Boris'));
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE'); await pool.end(); }
});
if (process.env.MENCH_TEST_PG) t('the forks a database holds are found, each with its four tables', async () => {
  const schema = require('fs').readFileSync(require('path').join(__dirname, '..', 'db', 'schema.sql'), 'utf8'), { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  const fork = f({ q, born: { BORN: () => "'x'", idOf: async () => 0 }, HOME: 2738, INCLUDE: 4230, FOLLOW: 1, ACTIVE: 2, NOTIFY: 3, CONTACTS: [4, 5], SECRET: [], KINDS: [], LIMITS: [], privateFields: async () => [], hiddenTypes: async () => [] });
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(schema); assert.deepStrictEqual(await fork.forks(), []); await q(fork.under(schema, 'genie'));
    assert.deepStrictEqual((await fork.forks()).map(x => [x.postfix, x.tables, x.interactions, x.entities, x.intents, x.links]), [['genie', ['mench.interactions_genie', 'mench.active_entities_genie', 'mench.active_intents_genie', 'mench.active_links_genie'], 0, 0, 0, 0]]);
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE'); await pool.end(); }
});
(async () => {
  for (const [name, fn] of list) { try { await fn(); n++; } catch (e) { console.error('fork: ' + name + ' failed'); throw e; } }
  console.log('fork: ' + n + ' tests passed');
})().catch(e => { console.error(e); process.exit(1); });
