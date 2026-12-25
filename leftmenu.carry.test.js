// Tests for leftmenu.carry.js, which goes with it once every ledger is carried. Run: node leftmenu.carry.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), carry = require('./leftmenu.carry');
const LISTS = { spaceleftmenus: 0, siteleftmenus: 102, leftmenu: 100, leftmenuwidgets: 101, personalleftmenus: 104, menupin: 106, aiusage: 70, aispend: 71 };
const HOME = 2738, FOLLOW = 3453406, BLOCK = 3484679, VOID = 44395, INCLUDE = 4230, PIN = 34513, ENTITY = 12274;
const stand = answer => { const wrote = [], q = async (sql, p = []) => { if (/^(BEGIN|COMMIT|ROLLBACK)|pg_advisory/.test(sql) || /^SELECT min\(u\.id\)/.test(sql)) return []; if (/AS born, c\.id, u\.id IS NOT NULL AS live/.test(sql)) return p[0].map(h => h.slice(1)).filter(h => LISTS[h]).map(h => ({ id: LISTS[h], born: h, live: true }));
  if (/mench\.append/.test(sql)) { const [domain, by, type, entity_in, entity_out, intent_out, num, value, voids] = p; wrote.push({ domain, by, type, entity_in, entity_out, intent_out, num, value, voids }); return [{ id: 9000 + wrote.length }]; } return answer(sql, p); };
  return { q, wrote, pool: { connect: async () => ({ query: async (sql, args) => ({ rows: await q(sql, args) }), release() {} }) } }; };
(async () => {
  // Genie followed Listings (6) and blocked Tasks (2), had an order of its own with Listings first, held About opened by Documents (44) in second place, and followed Who to Follow (72). The other site had nothing of its own
  const entry = (id, name, value) => ({ id, handle: name, name, cover: '', about: '', value, born: name.toLowerCase(), members: false, gated: false });
  // Ann (7) holds Ideation: her own menu there had Tasks and Search. Bob (8) does not: his was not shown to him. Bob pinned an intent (900) there, and an entity (30) on the other site, where he has no menu yet
  const OWN = { 610: { creator: 7, rows: [{ id: 301, entity_out: 2, num: 1, value: null }, { id: 302, entity_out: 1, num: 2, value: null }] }, 611: { creator: 8, rows: [{ id: 311, entity_out: 1, num: 1, value: null }] } }, WHO = { 7: 'Ann', 8: 'Bob' };
  const ties = Object.keys(OWN).map(id => ({ id: 500 + Number(id), entity_out: id, there: 700 + Number(id), site: 50 })), held = p => p.flatMap(id => (id === 600 ? [{ id: 201, entity_out: 6, num: 1, value: null }, { id: 202, entity_out: 1, num: 3, value: null }] : (OWN[id] || { rows: [] }).rows).map(l => ({ ...l, entity_in: id })));
  const L = stand((sql, p) => /AS members,/.test(sql) ? [entry(1, 'Search', ''), entry(2, 'Tasks', ''), entry(6, 'Listings', 'follow'), entry(72, 'WhoToFollow', 'foot, site')]
    : /AS about, l\.value\s+FROM/.test(sql) ? [{ id: 73, born: 'aichats', handle: 'AIChats', name: 'AI Chats', cover: '', about: '', value: 'on' }, { id: 72, born: 'whotofollow', handle: 'WhoToFollow', name: 'Who to Follow', cover: '', about: '', value: 'on' }]
    : /l\.type = ANY\(\$2::bigint\[\]\) AND l\.entity_in = ANY/.test(sql) ? (p[0] === 50 ? [{ entity_in: 6, type: FOLLOW }, { entity_in: 2, type: BLOCK }, { entity_in: 72, type: FOLLOW }] : [])
    : /k\.entity_in AS kind/.test(sql) ? (p[0] === 50 ? [{ id: 600, handle: 'GenieMenu', name: 'Genie Default Left Menu', kind: 102, spaces: [] }] : [])
    : /l\.type, l\.entity_in, l\.entity_out, l\.num, l\.value FROM/.test(sql) ? held(p[0]).map(l => ({ ...l, type: INCLUDE })) : /l\.intent_out, l\.num, l\.value FROM/.test(sql) ? (p[0] === 600 ? [{ id: 203, type: PIN, intent_out: 800, num: 2, value: '@44' }] : [])
    : /SELECT l\.id, l\.entity_in FROM mench\.links l WHERE l\.entity_out/.test(sql) ? [{ id: 90, entity_in: 50 }] : /s\.id AS there, s\.entity_in AS site/.test(sql) ? ties : /u\.creator, k\.value/.test(sql) ? Object.entries(OWN).map(([id, o]) => ({ id, handle: WHO[o.creator] + 'Menu', creator: o.creator, value: '@50' }))
    : /WHERE u\.creator = \$3/.test(sql) ? Object.entries(OWN).filter(([, o]) => p[1] === '@50' && o.creator === p[2]).map(([id]) => ({ id, handle: 'Menu', name: 'Menu' })) : /l\.intent_out IS NULL AND \(l\.intent_in IS NULL\) <>/.test(sql) ? [{ id: 401, entity_in: 8, entity_out: null, intent_in: 900, domain: 50 }, { id: 402, entity_in: 30, entity_out: 8, intent_in: null, domain: 51 }]
    : /FROM mench\.entities u WHERE u\.id = \$1/.test(sql) ? [{ id: p[0], handle: WHO[p[0]], name: WHO[p[0]] }] : (() => { throw new Error('not expected: ' + sql.slice(0, 120)); })());
  const offer = async () => [1, 2, 6].map(id => ({ id })), sites = [{ id: 50, name: 'Genie', handle: 'Genie', host: 'genie.ai' }, { id: 51, name: 'Plain', handle: 'Plain', host: 'plain.ca' }];
  await carry.menus({ q: L.q, pool: L.pool, by: HOME, sites, offer, freeHandle: async (r, n) => n.replace(/\W/g, ''), boss: async me => me.id === 7 });
  const w = L.wrote.map(c => [c.by, c.type, c.entity_in, c.entity_out || c.intent_out, c.num, c.value && c.value.split('\n')[0], c.voids]);
  assert.deepStrictEqual(w.slice(0, 1), [[HOME, INCLUDE, 600, 72, 1001, 'on', null]], 'the site\'s menu says already what was drawn, Listings, About and Search: only that Who to Follow is on is new; and a site with nothing of its own is left alone');
  assert.deepStrictEqual(w.splice(1, 4), [[HOME, INCLUDE, 104, 610, null, '@50', 1110], [HOME, VOID, null, null, null, null, 1310], [HOME, INCLUDE, 104, 611, null, '@50', 1111], [HOME, VOID, null, null, null, null, 1311]], 'the list says which site each own menu is for');
  assert.deepStrictEqual(w.slice(1, 3), [[HOME, PIN, 610, 6, null, 'out', null], [HOME, PIN, 610, 800, null, '@44 out', null]], 'what Ann\'s own list did not have is out of hers; Bob\'s, which was not shown to him, says nothing of it');
  assert.deepStrictEqual(w.slice(3, 5), [[8, PIN, '611', 900, null, null, null], [HOME, VOID, null, null, null, null, 401]].map(x => x.map((v, i) => (i === 2 && v ? 611 : v))), 'his pin stands under his menu there, and the old link is taken back');
  assert.deepStrictEqual(w.slice(5), [[8, ENTITY, null, null, null, '@LeftMenuofBobonplainca', null], [8, INCLUDE, 104, 9010, null, '@51', null], [8, PIN, 9010, 30, null, null, null], [8, PIN, 611, 30, null, null, null], [HOME, VOID, null, null, null, null, 402]], 'where he had none, one is made for it, as him; and it was in every menu of his');
  LISTS.spaceleftmenus = 103; require('./born').forget(); assert.strictEqual(await carry.menus({ q: async (s, p) => (/AS born, c\.id/.test(s) ? p[0].map(h => ({ id: LISTS[h.slice(1)], born: h.slice(1), live: true })) : []), pool: null, sites, offer }), 0, 'a ledger that holds the new lists was carried already');

  // the widget with a name of its own: turned on or off wherever AI Settings was
  const W = stand(sql => /SELECT l\.entity_out AS id/.test(sql) ? [{ id: 600 }, { id: 610 }] : /l\.entity_out = \$2/.test(sql) ? [{ id: 301, entity_in: 600, num: 1002, value: 'on', domain: 50 }, { id: 302, entity_in: 610, num: 1000, value: 'off', domain: 51 }] : []), args = []; W.pool = { connect: async () => ({ query: async (sql, a) => { if (/mench\.append/.test(sql)) args.push(a); return { rows: await W.q(sql, a) }; }, release() {} }) };
  assert.strictEqual(await carry.widget({ q: W.q, pool: W.pool, by: HOME }), 2); assert.deepStrictEqual(args.map(p => p.slice(3)), [[600, 71, 1002, 'on', 301], [610, 71, 1000, 'off', 302]]);
  console.log('leftmenu.carry: what is carried once is written right');
})().catch(e => { console.error('FAILED: ' + e.message); process.exitCode = 1; });
