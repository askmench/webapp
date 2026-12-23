// Tests for leftmenu.carry.js, which goes with it once every ledger is carried. Run: node leftmenu.carry.test.js
// (Carrying whole sites was compared in a browser, 48 menus before and after.)
'use strict';
const assert = require('assert'), carry = require('./leftmenu.carry');
const LISTS = { teamleftmenus: 0, siteleftmenus: 102, leftmenu: 100, leftmenuwidgets: 101, personalleftmenus: 104, aiusage: 70, aispend: 71, defaultleftmenu: 105 };
const HOME = 2738, FOLLOW = 3453406, BLOCK = 3484679, VOID = 44395;
const stand = answer => { const wrote = [], q = async (sql, p = []) => { if (/^(BEGIN|COMMIT|ROLLBACK)|pg_advisory/.test(sql) || /^SELECT min\(u\.id\)/.test(sql)) return []; if (/AS born, c\.id, u\.id IS NOT NULL AS live/.test(sql)) return p[0].map(h => h.slice(1)).filter(h => LISTS[h]).map(h => ({ id: LISTS[h], born: h, live: true })); if (/mench\.append/.test(sql)) { wrote.push(p); return [{ id: 9000 + wrote.length }]; } return answer(sql, p); };
  return { q, wrote, pool: { connect: async () => ({ query: async (sql, args) => ({ rows: await q(sql, args) }), release() {} }) } }; };
(async () => {
  // a site that followed Listings (6) and blocked Tasks (2), in an order of its own that has Listings first; and followed Who to Follow (72)
  const entry = (id, name, value) => ({ id, handle: name, name, cover: '', about: '', value, born: name.toLowerCase(), members: false, gated: false, app: true });
  const L = stand((sql, p) => /AS members,/.test(sql) ? [entry(1, 'Search', ''), entry(2, 'Tasks', ''), entry(6, 'Listings', 'follow'), entry(72, 'WhoToFollow', 'foot, site')]
    : /AS about, l\.value\s+FROM/.test(sql) ? [{ id: 73, born: 'aichats', handle: 'AIChats', name: 'AI Chats', cover: '', about: '', value: 'on' }, { id: 72, born: 'whotofollow', handle: 'WhoToFollow', name: 'Who to Follow', cover: '', about: '', value: 'on' }]
    : /l\.type = ANY\(\$2::bigint\[\]\) AND l\.user_in = ANY/.test(sql) ? (p[0] === 50 ? [{ user_in: 6, type: FOLLOW }, { user_in: 2, type: BLOCK }, { user_in: 72, type: FOLLOW }] : [])
    : /k\.user_in AS kind/.test(sql) ? (p[0] === 50 ? [{ id: 600, handle: 'GenieMenu', name: 'Genie Default Left Menu', kind: 102, teams: [] }] : [])
    : /l\.user_in, l\.user_out, l\.num, l\.value FROM/.test(sql) ? [{ id: 201, user_in: 600, user_out: 6, num: 1, value: null }, { id: 202, user_in: 600, user_out: 1, num: 2, value: null }]
    : /SELECT l\.id, l\.user_in FROM mench\.links l WHERE l\.user_out/.test(sql) ? [{ id: 90, user_in: 50 }] : /l\.post_out, l\.num/.test(sql) ? [] : (() => { throw new Error('not expected: ' + sql.slice(0, 90)); })());
  const offer = async () => [1, 2, 6].map(id => ({ id })), sites = [{ id: 50, name: 'Genie', handle: 'Genie', host: 'genie.ai' }, { id: 51, name: 'Plain', handle: 'Plain', host: 'plain.ca' }];
  await carry.sites({ q: L.q, pool: L.pool, by: HOME, sites, offer, freeHandle: async (r, n) => n });
  assert.deepStrictEqual(L.wrote.map(p => [p[1], p[3], p[4], p[6], p[7]]), [[HOME, 600, 72, 1001, 'on']], 'its menu says already what was drawn, Listings and Search: only that Who to Follow is on is new; and a site with nothing of its own is left alone');
  LISTS.teamleftmenus = 103; require('./born').forget(); assert.strictEqual(await carry.sites({ q: async (s, p) => (/AS born, c\.id/.test(s) ? p[0].map(h => ({ id: LISTS[h.slice(1)], born: h.slice(1), live: true })) : []), pool: null, sites, offer }), 0, 'a ledger that holds the new lists was carried already');

  // the widget with a name of its own: turned on or off wherever AI Settings was
  const W = stand(sql => /SELECT l\.user_out AS id/.test(sql) ? [{ id: 600 }, { id: 610 }] : /l\.user_out = \$2/.test(sql) ? [{ id: 301, user_in: 600, num: 1002, value: 'on', domain: 50 }, { id: 302, user_in: 610, num: 1000, value: 'off', domain: 51 }] : []);
  assert.strictEqual(await carry.widget({ q: W.q, pool: W.pool, by: HOME }), 2); assert.deepStrictEqual(W.wrote.map(p => p.slice(3)), [[600, 71, 1002, 'on', 301], [610, 71, 1000, 'off', 302]]);
  console.log('leftmenu.carry: what is carried once is written right');
})().catch(e => { console.error('FAILED: ' + e.message); process.exitCode = 1; });
