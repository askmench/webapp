// manage.js, a new user: who may make one (every member, 18 December 2026), and Duplicate for a user (Shervin, 16 December 2026, 4:04 am): the copy takes the original's links to other users
// with their values, written by the administrator who duplicates (Shervin's choice, 16 December 2026); not its views, its email and phone, private values, or links to a
// user that is gone. The ledger is stood in for: every query and every chain written is seen here.
'use strict';
const assert = require('assert');
const { Say, Refuse } = require('./publish');
let n = 0;
const ANA = 10, BO = 12, CY = 13, GUESTS = 9, FOLLOW = 6, INCLUDE = 5, VIEW = 70, EMAIL = 3288, SECRETF = 30860, KEYF = 80, GONE = 404, CONN = 77;
const LINKS = [
  { id: 20, type: INCLUDE, creator: 3, user_in: GUESTS, user_out: ANA, num: '2', value: null },          // under @Guests, second
  { id: 21, type: FOLLOW, creator: BO, user_in: ANA, user_out: BO, num: null, value: null },             // @bo follows her
  { id: 22, type: FOLLOW, creator: ANA, user_in: CY, user_out: ANA, num: null, value: null },            // she follows @cy
  { id: 23, type: INCLUDE, creator: CONN, user_in: 50, user_out: ANA, num: null, value: 'Room 4' },      // a field a connection filled
  { id: 24, type: VIEW, creator: CY, user_in: ANA, user_out: CY, num: null, value: null },               // @cy viewed her
  { id: 25, type: INCLUDE, creator: ANA, user_in: EMAIL, user_out: ANA, num: null, value: 'ana@example.com' },
  { id: 26, type: INCLUDE, creator: 3, user_in: SECRETF, user_out: ANA, num: null, value: 'x' },
  { id: 27, type: INCLUDE, creator: ANA, user_in: KEYF, user_out: ANA, num: null, value: 'sk-123' },     // private: hidden() says so
  { id: 28, type: FOLLOW, creator: 999, user_in: ANA, user_out: 31, num: null, value: null },            // written by a user since removed
  { id: 29, type: FOLLOW, creator: BO, user_in: ANA, user_out: GONE, num: null, value: null }];          // its other end is gone
const LIVE = new Set([3, ANA, BO, CY, GUESTS, FOLLOW, INCLUDE, VIEW, EMAIL, SECRETF, KEYF, CONN, 50, 31]);

const waits = [(async () => {
  const wrote = [];
  let committed = 0;
  const client = { query: async (sql, args) => {
    if (sql === 'BEGIN' || sql === 'ROLLBACK' || /pg_advisory_xact_lock/.test(sql)) return { rows: [] };
    if (sql === 'COMMIT') { committed++; return { rows: [] }; }
    if (/SELECT 1 FROM mench\.users WHERE lower\(handle\)/.test(sql)) return { rows: [] };
    if (/SELECT id, handle FROM mench\.users WHERE lower\(handle\)/.test(sql)) return { rows: String(args[0]).toLowerCase() === 'ana' ? [{ id: ANA, handle: 'ana' }] : [] };
    if (/p_value => \$4\) AS id/.test(sql)) { wrote.push({ user: args[3], by: args[1] }); return { rows: [{ id: 500 }] }; }
    if (/FROM mench\.links WHERE user_in = \$1 AND post_in IS NULL/.test(sql)) return { rows: args[0] === ANA ? LINKS : [] };
    if (/SELECT id FROM mench\.users WHERE id = ANY/.test(sql)) return { rows: args[0].filter(id => LIVE.has(id)).map(id => ({ id })) };
    if (/p_user_in => \$4, p_user_out => \$5, p_num => \$6, p_value => \$7/.test(sql)) { wrote.push({ by: args[1], type: args[2], in: args[3], out: args[4], num: args[5], value: args[6] }); return { rows: [{}] }; }
    throw new Error('not stood in for: ' + sql.slice(0, 90));
  }, release: () => {} };
  const pool = { connect: async () => client };
  const q = async sql => { throw new Error('not stood in for: ' + sql.slice(0, 90)); };
  const pub = { Say, Refuse, types: async () => ({ kinds: [{ key: 'views', types: [{ id: VIEW }] }, { key: 'follows', types: [{ id: FOLLOW }, { id: INCLUDE }] }] }) };
  const manage = require('./manage')({ pool, q, pub, hidden: async l => Number(l.user_in) === KEYF, legend: async () => ({}), freeHandle: async (run, name) => 'anacopy' });
  const admin = { id: 1, admin: true };

  const r = await manage.createUser({ id: 3 }, admin, { name: 'Ana copy', bio: 'Stayed in May', cover: '🌷', copyOf: '@ana' });
  assert.deepStrictEqual([r.ok, r.handle, r.copied], [true, 'anacopy', 5]);
  assert.deepStrictEqual(r.notCopied, { views: 1, contact: 1, private: 2, gone: 1 });
  assert.strictEqual(r.chains, 6, 'the user and its five links');
  assert.strictEqual(committed, 1, 'one transaction');
  const links = wrote.filter(w => w.type);
  assert.deepStrictEqual(links.map(w => [w.by, w.type, w.in, w.out, w.num, w.value]), [
    [1, INCLUDE, GUESTS, 500, '2', null],                 // under @Guests, at the same place in the list
    [1, FOLLOW, 500, BO, null, null],                     // @bo follows the copy
    [1, FOLLOW, CY, 500, null, null],                     // the copy follows @cy
    [1, INCLUDE, 50, 500, null, 'Room 4'],                // the value a connection wrote, with its value
    [1, FOLLOW, 500, 31, null, null]], 'in the order written, each with its value, all written by the administrator who duplicates');
  assert.ok(!links.some(w => w.in === EMAIL || w.in === SECRETF || w.in === KEYF), 'no email, no secret, no private value');
  assert.ok(!links.some(w => w.out === GONE), 'nothing at a user that is gone');
  n++;

  // who may: an administrator; a member who makes users but is not one may not copy another's links
  await assert.rejects(manage.createUser({ id: 3 }, { id: 2, ideation: true }, { name: 'Ana copy', copyOf: 'ana' }), e => e instanceof Say);
  await assert.rejects(manage.createUser({ id: 3 }, admin, { name: 'Ana copy', copyOf: 'nobody' }), e => e instanceof Say && /no longer exists/.test(e.message));
  // a plain new user copies nothing
  wrote.length = 0;
  const plain = await manage.createUser({ id: 3 }, { id: 2, ideation: true }, { name: 'New one' });
  assert.deepStrictEqual([plain.copied, wrote.filter(w => w.type).length], [undefined, 0]);
  n++;

  // who makes a user (Shervin, 18 December 2026, 2:29 am): any member while the ledger keeps New User under no superpower
  // (the server says so as `makesUsers`), written as that member; otherwise only the holders of Ideation, as before
  wrote.length = 0;
  // a member's source that asks for a place in a list is refused before anything is written (it was made, and its place refused)
  const before = wrote.length;
  await assert.rejects(manage.createUser({ id: 3 }, { id: 4, makesUsers: true }, { name: 'Placed', under: { of: 9 } }), e => e instanceof Say);
  // and a handle the code reads as a permission is an administrator's to give
  await assert.rejects(manage.createUser({ id: 3 }, { id: 4, makesUsers: true }, { name: 'X y', handle: 'SuperpowerOfBilling' }), e => e instanceof Say && /taken/.test(e.message));
  assert.strictEqual(wrote.length, before, 'nothing was written');
  const member = await manage.createUser({ id: 3 }, { id: 4, makesUsers: true }, { name: 'Made by a member' });
  assert.deepStrictEqual([member.ok, wrote.filter(w => w.user).map(w => w.by)], [true, [4]]);
  await assert.rejects(manage.createUser({ id: 3 }, { id: 4 }, { name: 'Not while it is kept' }), e => e instanceof Say);
  await assert.rejects(manage.createUser({ id: 3 }, { id: 4, makesUsers: true }, { name: 'Ana copy', copyOf: 'ana' }), e => e instanceof Say, 'Duplicate stays with administrators');
  n++;
})().catch(e => { console.error(e); process.exitCode = 1; })];
Promise.all(waits).then(() => { if (!process.exitCode) console.log('manage, duplicate a user: ' + n + ' tests passed'); });
