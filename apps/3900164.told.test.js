// How much an agent outside Mench is told of what an intent names (apps/3900164.js: tell, toldOf): the words alone until its member chooses a level,
// one level at a time, for a connection to an agent only. Against a pretend Mench: no database. Run: node apps/3900164.told.test.js
'use strict';
const assert = require('assert'), { writes } = require('../tools/standin');
const spaces = require('../spaces');
class Say extends Error {} class Refuse extends Error {}

const links = [], born = new Map(); let next = 9100;
const connection = (id, handle, pms) => ({ id, handle, name: handle, cover: '', creator: 51, pms, site: 90, company: 51, companies: [51] });
const run = async (sql, args = []) => {
  const wrote = writes(sql, args, c => { if (c.replaces) { const i = links.findIndex(l => l.id === c.replaces); if (i >= 0) links.splice(i, 1); } else if (c.entity_in) links.push({ id: ++next, choice: c.entity_in, conn: c.entity_out, by: c.by }); return next; });
  if (wrote) return wrote;
  if (Array.isArray(args[0]) && String(args[0][0]).startsWith('@')) return args[0].map(h => ({ born: h.slice(1), id: born.get(h) || (born.set(h, 1000 + born.size), born.get(h)), live: true }));
  if (/ARRAY\(SELECT k\.num/.test(sql)) return args[2] === 51 ? [connection(800, 'Trip', 700), connection(801, 'Books', 701)] : [];
  if (/^SELECT l\.entity_in AS list/.test(sql)) return [{ list: args[0][0], id: 700, handle: 'A2AAgent', born: 'a2aagent', name: 'A2A Agent', cover: '' }, { list: args[0][0], id: 701, handle: 'Guesty', born: 'guesty', name: 'Guesty', cover: '' }];
  if (/FROM mench\.active_entities u WHERE u\.id = \$1/.test(sql)) return [{ id: args[0], handle: 'PMSApps', born: 'pmsapps', name: 'PMS' }];
  if (/^SELECT l\.id, l\.entity_in AS choice/.test(sql)) return links.filter(l => args.flat().includes(l.conn));
  if (/^SELECT l\.entity_in AS pms, l\.value AS says/.test(sql)) return [700, 701].flatMap(pms => ['pmsdomain', 'pmspersonaltoken', 'clientid', 'clientsecret', 'pmsapikey', 'pmsaccountid'].map((born, i) => ({ pms, says: '', id: 600 + i, handle: born, born, name: born, cover: '', about: '' })));
  return [];
};

(async () => {
  spaces.stub([], { admins: [] });
  const pool = { connect: async () => ({ query: async (sql, args) => ({ rows: await run(sql, args) }), release() {} }) };
  const a = require('./3900164')({ pool, q: run, pub: { Say, Refuse, INCLUDE: 4230, REMOVAL: 44395 }, asks: async () => false, home: 1, log: () => {}, adapters: [require('./5707369')({}), require('./43017')({})] });
  const me = { id: 51, handle: 'fay' }, set = (told, connection = 'Trip', who = me) => a.permit({ id: 90 }, who, { connection, told });
  const told = async () => a.toldOf({ id: 800, creator: 51 }), choice = () => links.map(l => [...born].find(([, id]) => id === l.choice)[0]);

  assert.strictEqual(await told(), 0, 'nothing is chosen: the words alone');
  assert.deepStrictEqual(await set(2), { ok: true, connection: 'Trip', told: 2 });
  assert.deepStrictEqual([await told(), choice(), links.map(l => [l.conn, l.by])], [2, ['@contextnotes'], [[800, 51]]], 'kept as the connection placed under that choice, by its member');
  await set(3);
  assert.deepStrictEqual([await told(), choice()], [3, ['@contextall']], 'one choice at a time: the one before is taken back');
  await set(0);
  assert.deepStrictEqual([await told(), links.length], [0, 0]);
  await assert.rejects(set(4), e => e instanceof Say && /Say how much it is told/.test(e.message));
  await assert.rejects(set(1.5), Say);
  await assert.rejects(set(1, 'Books'), e => e instanceof Say && /Only an agent is told/.test(e.message), 'a booking system is not asked anything, so there is nothing to tell it');
  await assert.rejects(set(1, 'Trip', { ...me, viaKey: true }), Refuse);
  assert.strictEqual(links.length, 0);
  console.log('how much an agent is told: all passed');
})().catch(e => { console.error(e); process.exitCode = 1; });
