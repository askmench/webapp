// apps/31912.js, a new entity: who may make one, and Duplicate for an entity: the copy takes the original's links to other entities with
// their values, written by the administrator who duplicates; not its views, its email and phone, private values, or links to an
// entity that is gone. Mench is stood in for: every query and every interaction written is seen here.
'use strict';
const assert = require('assert'), { writes } = require('../tools/standin');
const { Say, Refuse } = require('../publish');
let n = 0;
const ANA = 10, BO = 12, CY = 13, GUESTS = 9, FOLLOW = 6, INCLUDE = 5, VIEW = 70, EMAIL = 3288, SECRETF = 30860, KEYF = 80, GONE = 404, CONN = 77;
const LINKS = [
  { id: 20, type: INCLUDE, creator: 3, entity_in: GUESTS, entity_out: ANA, num: '2', value: null },          // under @Guests, second
  { id: 21, type: FOLLOW, creator: BO, entity_in: ANA, entity_out: BO, num: null, value: null },             // @bo follows her
  { id: 22, type: FOLLOW, creator: ANA, entity_in: CY, entity_out: ANA, num: null, value: null },            // she follows @cy
  { id: 23, type: INCLUDE, creator: CONN, entity_in: 50, entity_out: ANA, num: null, value: 'Room 4' },      // a field a connection filled
  { id: 24, type: VIEW, creator: CY, entity_in: ANA, entity_out: CY, num: null, value: null },               // @cy viewed her
  { id: 25, type: INCLUDE, creator: ANA, entity_in: EMAIL, entity_out: ANA, num: null, value: 'ana@example.com' },
  { id: 26, type: INCLUDE, creator: 3, entity_in: SECRETF, entity_out: ANA, num: null, value: 'x' },
  { id: 27, type: INCLUDE, creator: ANA, entity_in: KEYF, entity_out: ANA, num: null, value: 'sk-123' },     // private: hidden() says so
  { id: 28, type: FOLLOW, creator: 999, entity_in: ANA, entity_out: 31, num: null, value: null },            // written by an entity since removed
  { id: 29, type: FOLLOW, creator: BO, entity_in: ANA, entity_out: GONE, num: null, value: null }];          // its other end is gone
const LIVE = new Set([3, ANA, BO, CY, GUESTS, FOLLOW, INCLUDE, VIEW, EMAIL, SECRETF, KEYF, CONN, 50, 31]);

const waits = [(async () => {
  const wrote = [];
  let committed = 0;
  const client = { query: async (sql, args) => {
    if (sql === 'BEGIN' || sql === 'ROLLBACK' || /pg_advisory_xact_lock/.test(sql)) return { rows: [] };
    if (sql === 'COMMIT') { committed++; return { rows: [] }; }
    if (/SELECT 1 FROM mench\.active_entities u WHERE lower\(u\.handle\)/.test(sql)) return { rows: [] };
    if (/SELECT id, handle FROM mench\.active_entities u WHERE lower\(u\.handle\)/.test(sql)) return { rows: String(args[0]).toLowerCase() === 'ana' ? [{ id: ANA, handle: 'ana' }] : [] };
    const interaction = writes(sql, args, c => { wrote.push(c.type === 12274 ? { entity: c.value, by: c.by } : { by: c.by, type: c.type, in: c.entity_in, out: c.entity_out, num: c.num ?? null, value: c.value ?? null }); return 500; }); if (interaction) return { rows: interaction };
    if (/FROM mench\.active_links l WHERE .*\(l\.entity_in = \$1 OR l\.entity_out = \$1\)/.test(sql)) return { rows: args[0] === ANA ? LINKS : [] };
    if (/SELECT id FROM mench\.active_entities u WHERE u\.id = ANY/.test(sql)) return { rows: args[0].filter(id => LIVE.has(id)).map(id => ({ id })) };
    throw new Error('not stood in for: ' + sql.slice(0, 90));
  }, release: () => {} };
  const pool = { connect: async () => client };
  const q = async sql => { throw new Error('not stood in for: ' + sql.slice(0, 90)); };
  const pub = { Say, Refuse, types: async () => ({ kinds: [{ key: 'views', types: [{ id: VIEW }] }, { key: 'follows', types: [{ id: FOLLOW }, { id: INCLUDE }] }] }) };
  const manage = require('./31912')({ pool, q, pub, hidden: async l => Number(l.entity_in) === KEYF, legend: async () => ({}), freeHandle: async (run, name) => 'anacopy' });
  const admin = { id: 1, admin: true, makes: true };

  const r = await manage.createEntity({ id: 3 }, admin, { name: 'Ana copy', bio: 'Stayed in May', cover: '🌷', copyOf: '@ana' });
  assert.deepStrictEqual([r.ok, r.handle, r.copied], [true, 'anacopy', 5]);
  assert.deepStrictEqual(r.notCopied, { views: 1, contact: 1, private: 2, gone: 1 });
  assert.strictEqual(r.interactions, 6, 'the entity and its five links');
  assert.strictEqual(committed, 1, 'one transaction');
  const links = wrote.filter(w => w.type);
  assert.deepStrictEqual(links.map(w => [w.by, w.type, w.in, w.out, w.num, w.value]), [
    [1, INCLUDE, GUESTS, 500, '2', null],                 // under @Guests, at the same place in the list
    [1, FOLLOW, 500, BO, null, null],                     // @bo follows the copy
    [1, FOLLOW, CY, 500, null, null],                     // the copy follows @cy
    [1, INCLUDE, 50, 500, null, 'Room 4'],                // the value a connection wrote, with its value
    [1, FOLLOW, 500, 31, null, null]], 'in the order written, each with its value, all written by the administrator who duplicates');
  assert.ok(!links.some(w => w.in === EMAIL || w.in === SECRETF || w.in === KEYF), 'no email, no secret, no private value');
  assert.ok(!links.some(w => w.out === GONE), 'nothing at an entity that is gone');
  n++;

  // the entity that keeps a site's left menu is never the copy's too: the copy is given one of its own, or
  // saving a copied site's menu would change the original's
  wrote.length = 0;
  const asked = [], withMenus = require('./31912')({ pool, q, pub, hidden: async l => Number(l.entity_in) === KEYF, legend: async () => ({}), freeHandle: async () => 'anacopy', leftMenus: { entities: async () => new Set([BO]), copy: async (run, o) => { asked.push(o); return 7; } } });
  const own = await withMenus.createEntity({ id: 3 }, admin, { name: 'Ana copy', copyOf: '@ana' });
  assert.deepStrictEqual([own.copied, own.interactions], [4, 1 + 4 + 7]); assert.ok(!wrote.some(w => w.type && w.out === BO), 'the copy was placed over the original\'s menu');
  assert.deepStrictEqual(asked, [{ domain: 3, by: 1, from: ANA, to: { id: 500, name: 'Ana copy' } }]);
  n++;

  // who may: whoever may place any entity (rights.js). What stands where they may put nothing, in a key action or a space, is left out of theirs
  { require('../spaces').stub([]); wrote.length = 0; const few = require('./31912')({ pool, q, pub, powered: async (run, id) => id === GUESTS, hidden: async l => Number(l.entity_in) === KEYF, legend: async () => ({}), freeHandle: async () => 'anacopy' });
    const c = await few.createEntity({ id: 3 }, { id: 2, makes: true, powers: ['mayplaceentities'] }, { name: 'Ana copy', copyOf: 'ana' });
    assert.deepStrictEqual([c.copied, c.notCopied.kept, wrote.some(w => w.in === GUESTS)], [r.copied - 1, 1, false]); }
  await assert.rejects(manage.createEntity({ id: 3 }, { id: 2, makes: true }, { name: 'Ana copy', copyOf: 'ana' }), e => e instanceof Say);
  await assert.rejects(manage.createEntity({ id: 3 }, admin, { name: 'Ana copy', copyOf: 'nobody' }), e => e instanceof Say && /no longer exists/.test(e.message));
  // a plain new entity copies nothing
  wrote.length = 0;
  const plain = await manage.createEntity({ id: 3 }, { id: 2, makes: true }, { name: 'New one' });
  assert.deepStrictEqual([plain.copied, wrote.filter(w => w.type).length], [undefined, 0]);
  n++;

  // a name of one letter, as X has, is refused where it is new, and stays when something else of the entity is changed
  { const interactions = [], one = { id: 50, version: 51, handle: 'Xapp', name: 'X', cover: 'x', bio: '', creator: 1 };
    const c = { release: () => {}, query: async (sql, args) => (/^SELECT id, version, handle, name/.test(sql) ? { rows: [one] } : { rows: writes(sql, args, c => interactions.push(c.value)) || [] }) };
    const m = require('./31912')({ pool: { connect: async () => c }, q: async sql => (/^SELECT name FROM/.test(sql) ? [{ name: 'X' }] : []), pub, hidden: async () => false, legend: async () => ({}), freeHandle: async () => 'x' });
    assert.strictEqual((await m.saveEntity({ id: 3 }, admin, 50, { handle: 'Xcom', name: 'X', cover: 'x', bio: 'Once Twitter' })).handle, 'Xcom');
    assert.deepStrictEqual(interactions, ['@Xcom\nx\nX\nOnce Twitter']);
    await assert.rejects(m.saveEntity({ id: 3 }, admin, 50, { handle: 'Xcom', name: 'Y', cover: 'x', bio: '' }), e => e instanceof Say && /name/.test(e.message)); n++; }

  // who makes an entity: any member while Mench keeps New Entity under no superpower (the server says so as
  // `makes`), written as that member; otherwise only who New Entity is open to
  wrote.length = 0;
  // a member's entity that asks for a place in a list is refused before anything is written (it was made, and its place refused)
  const before = wrote.length;
  await assert.rejects(manage.createEntity({ id: 3 }, { id: 4, makes: true }, { name: 'Placed', under: { of: 9 } }), e => e instanceof Say);
  // and a handle the code reads as a permission is an administrator's to give
  await assert.rejects(manage.createEntity({ id: 3 }, { id: 4, makes: true }, { name: 'X y', handle: 'SuperpowerOfBilling' }), e => e instanceof Say && /taken/.test(e.message));
  assert.strictEqual(wrote.length, before, 'nothing was written');
  const member = await manage.createEntity({ id: 3 }, { id: 4, makes: true }, { name: 'Made by a member' });
  assert.deepStrictEqual([member.ok, wrote.filter(w => w.entity).map(w => w.by)], [true, [4]]);
  await assert.rejects(manage.createEntity({ id: 3 }, { id: 4 }, { name: 'Not while it is kept' }), e => e instanceof Say);
  await assert.rejects(manage.createEntity({ id: 3 }, { id: 4, makes: true }, { name: 'Ana copy', copyOf: 'ana' }), e => e instanceof Say, 'and nobody else may');
  n++;
})().catch(e => { console.error(e); process.exitCode = 1; })];
Promise.all(waits).then(() => { if (!process.exitCode) console.log('manage, duplicate an entity: ' + n + ' tests passed'); });
