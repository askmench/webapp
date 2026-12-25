// Who may connect a booking system, or any app of Connectors' groups: everybody is shown Connectors, and
// connecting is for administrators while @ConnectorGroups (or the app, as before) sits under a superpower.
// Run: node apps/3900164.gate.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), born = require('../born'); require('../spaces').stub();      // in no space
const ID = Object.fromEntries(require('./3900164').LISTS.map((h, i) => [h.toLowerCase(), 10 + i]));      // a ledger that holds every list the app reads
const over = held => {                                        // `held`: what sits under a superpower. The rest of the ledger is empty
  born.forget();
  const q = async (sql, p = []) => /AS born, c\.id/.test(sql) ? p[0].map(h => h.replace(/^@/, '')).filter(h => ID[h]).map(h => ({ born: h, id: ID[h], live: true }))
    : /LIKE 'superpowerof%'/.test(sql) ? p[0].filter(id => held.includes(id)).map(() => ({})) : [];
  return require('./3900164')({ pool: null, q, pub: { Say: class extends Error {}, Refuse: class extends Error {} }, sitekey: {}, keys: {}, freeHandle: null, admins: new Set([1]) });
};
(async () => {
  const site = { id: 2, handle: 'genie' }, may = async (held, id) => (await over(held).state(site, id ? { id, handle: 'x' } : null)).allowed;
  assert.deepStrictEqual([await may([ID.connectorgroups], 8), await may([ID.connectorgroups], 1), await may([ID.connectorgroups], 0)], [false, true, false], 'the groups under a superpower: administrators, and nobody else');
  assert.strictEqual(await may([ID.pmsimporter], 8), false, 'the app itself under one, as until the link is moved, opened connecting to a member');
  assert.strictEqual(await may([], 8), true, 'nothing under one: every member connects, which is his to open on the ledger');
  await assert.rejects(() => over([ID.connectorgroups]).connect(site, { id: 8, handle: 'x' }, { pms: 'Guesty' }), /administrators/, 'the server let a member connect');
  // and the tray takes Connectors out from under it only by putting the groups there, in the same chain
  const move = require('../tray').links.find(l => l[0] === 'SuperpowerOfIdeation'); if (move) assert.deepStrictEqual([move[1], move[4]], ['ConnectorGroups', 'PMSImporter']);
  console.log('connectors gate: 6 checks passed');
})().catch(e => { console.error(e); process.exit(1); });
