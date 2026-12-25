// The fork (apps/5705313.js): what the code names, what reads as someone's and stays out, and the file's own form
'use strict';
const assert = require('assert');
const f = require('./5705313');
let n = 0;
const list = [], t = (name, fn) => list.push([name, fn]);

t('the names and ids the code is written with are read from the code itself', () => {
  const c = f.namesInCode();
  for (const h of ['todo', 'viewperstart', 'leftmenu', 'fork', 'privatevalues', 'hiddentransaction']) assert.ok(c.words.has(h), h);
  for (const id of ['2738', '4230', '31835']) assert.ok(c.numbers.has(id), id);      // the home site, Include, Mention
  assert.ok(c.files > 20);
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
t('the file it makes starts the schema in an empty database and loads the chains in one go', async () => {
  // a ledger of three entities and one link between them, read the way the module reads one
  require('../spaces').stub();
  const rows = {
    entities: [{ id: 2738, born: 'mench' }, { id: 4230, born: 'include' }, { id: 12274, born: 'entities' }, { id: 9001, born: 'somebody' }],
    chains: [{ id: 2738, time: new Date('2026-01-01'), domain: 2738, creator: 1, type: 12274, entity_in: 2738, entity_out: null, intent_in: null, intent_out: null, num: null, voids: null, value: '@MENCH\n\nMench' },
      { id: 4230, time: new Date('2026-01-01'), domain: 2738, creator: 1, type: 12274, entity_in: 4230, entity_out: null, intent_in: null, intent_out: null, num: null, voids: null, value: '@Include\n\nInclude' }]
  };
  const q = async sql => /FROM mench\.entities u$/.test(sql.trim()) ? rows.entities : /SELECT id, creator FROM mench\.chains/.test(sql) ? [{ id: 2738, creator: 1 }, { id: 4230, creator: 1 }]
    : /SELECT id, version FROM mench\.entities/.test(sql) ? [{ id: 2738, version: 2738 }, { id: 4230, version: 4230 }] : /FROM mench\.chains WHERE id = ANY/.test(sql) ? rows.chains : [];
  const fork = f({ q, born: { BORN: () => "'x'", idOf: async () => 0 }, HOME: 2738, INCLUDE: 4230, FOLLOW: 1, ACTIVE: 2, NOTIFY: 3, CONTACTS: [4], SECRET: [5], KINDS: [], LIMITS: [], privateFields: async () => new Set(), hiddenTypes: async () => new Set() });
  const { sql, about } = await fork.get();
  assert.ok(sql.includes('CREATE SCHEMA mench;') && sql.includes('COPY mench.chains') && /\nCOMMIT;\n$/.test(sql));
  assert.ok(sql.indexOf('CREATE SCHEMA') < sql.indexOf('COPY mench.chains') && sql.indexOf('\\.') < sql.indexOf('INSERT INTO mench.entities'));
  assert.ok(!sql.includes('somebody'), 'an entity the code does not name is not in it');
  assert.strictEqual(about.entities, 2);
});
t('a fork inside this database: the schema under a postfix names nothing of this ledger', async () => {
  const fork = f({ q: async () => [], born: { BORN: () => "'x'", idOf: async () => 0 }, HOME: 2738, INCLUDE: 4230, FOLLOW: 1, ACTIVE: 2, NOTIFY: 3, CONTACTS: [4, 5], SECRET: [], KINDS: [], LIMITS: [], privateFields: async () => [], hiddenTypes: async () => [] });
  const schema = require('fs').readFileSync(require('path').join(__dirname, '..', 'db', 'schema.sql'), 'utf8'), sql = fork.under(schema, 'genie');
  assert.ok(!/CREATE SCHEMA/.test(sql), 'the schema itself is there already');
  for (const name of ['chains', 'entities', 'intents', 'links']) assert.ok(sql.includes('CREATE TABLE mench.' + name + '_genie ('), name + ' is made under the postfix');
  // every object the schema makes, and every mention of one, carries the postfix: nothing is left that names this ledger's own
  const made = [...schema.matchAll(/\bCREATE\s+(?:OR\s+REPLACE\s+)?(?:TABLE|SEQUENCE|FUNCTION|VIEW)\s+mench\.([a-z_0-9]+)/gi)].map(m => m[1]);
  assert.ok(made.length >= 15, 'the tables, the sequence, the view and the functions are found');
  for (const name of made) assert.ok(!new RegExp('\\bmench\\.' + name + '\\b').test(sql), 'mench.' + name + ' is not named without the postfix');
  // an index is named beside its table, so each takes the postfix too
  const idx = [...sql.matchAll(/CREATE\s+(?:UNIQUE\s+)?INDEX\s+([a-z_0-9]+)\s+ON/gi)].map(m => m[1]);
  assert.ok(idx.length >= 20 && idx.every(n => n.endsWith('_genie')), 'every index is named under the postfix');
  assert.ok(sql.includes("nextval('mench.chains_id_seq_genie')") && sql.includes('mench.append_via_genie('), 'the fork appends to its own chains from its own sequence');
  // what is asked for is checked before anything is made
  for (const bad of ['', '1x', 'has space', 'x'.repeat(17)]) { const r = await fork.inside({ postfix: bad, domain: 'a.example', handle: 'Ada', email: 'a@example.com', phone: '+16045550123' }); assert.ok(r.ok === false && /postfix/.test(r.error)); }
  const noSite = await fork.inside({ postfix: 'genie', domain: 'a.example', handle: 'Ada', email: 'a@example.com', phone: '+16045550123' });
  assert.ok(noSite.ok === false && /domain/.test(noSite.error), 'a domain this Mench does not serve is refused');
});
(async () => {
  for (const [name, fn] of list) { try { await fn(); n++; } catch (e) { console.error('fork: ' + name + ' failed'); throw e; } }
  console.log('fork: ' + n + ' tests passed');
})().catch(e => { console.error(e); process.exit(1); });
