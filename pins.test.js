// Tests for pins.js: an app in a left menu with the note or the source it opens on. Run: node pins.test.js
// A stand-in for the ledger answers the questions the module asks, and keeps what it is told to append. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), pins = require('./pins');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
class Say extends Error {}
const MENU = 500, PIN = 34513, INCLUDE = 4230, VOID = 44395, ME = { id: 7 }, ADMIN = { id: 1, admin: true };
const APPS = new Map([{ id: 44, handle: 'Documents', name: 'Documents', cover: 'far fa-file', on: { post: '/documents/{post}' } }, { id: 45, handle: 'tasks', name: 'Tasks', cover: 'far fa-check', members: true, on: { post: '/tasks?task={post}', user: '/tasks?ws={user}' } },
  { id: 46, handle: 'history', name: 'History', cover: '', gated: true, on: { post: '/history?post={post}', user: '/history?user={user}' } }].map(a => [a.id, a]));
const NOTES = [{ id: 900, hashtag: 'about', open: true }, { id: 901, hashtag: 'DoIt', open: false, task: true }], SOURCES = [{ id: 30, handle: 'Crew', name: 'The Crew', cover: '🧹' }];
function ledger(rows = []) {
  const wrote = []; let next = 1000;
  const run = async (sql, args) => { if (/FROM mench\.links l WHERE l\.user_in = \$1/.test(sql)) return rows.map(r => ({ user_out: null, post_out: null, num: null, value: null, ...r }));
    if (/mench\.append/.test(sql)) { const [domain, by, type, ...r] = args; wrote.push(r.length === 1 ? { type, voids: r[0] } : { domain, by, type, menu: r[0], user_out: r[1], post_out: r[2], num: r[3], value: r[4], voids: r[5] }); return [{ id: next++ }]; } return []; };
  const may = me => NOTES.filter(n => n.open || (me && me.id === 7));
  return { wrote, run, on: pins({ q: run, pub: { Say }, opensOn: async () => APPS, led: async ids => new Map(ids.filter(id => id === 43).map(id => [id, 44])),
    find: async (kind, name, me) => (kind === 'post' ? may(me).find(n => n.hashtag.toLowerCase() === name.toLowerCase()) : SOURCES.find(s => s.handle.toLowerCase() === name.toLowerCase())) || null,
    notes: async (ids, me) => may(me).filter(n => ids.includes(n.id)), sources: async ids => SOURCES.filter(s => ids.includes(s.id)),
    fit: async (a, kind, id) => a.id !== 45 || kind === 'user' || !!NOTES.find(n => n.id === id).task }) };
}
const ROWS = [{ id: 12, type: PIN, post_out: '901', num: 5, value: '@45' }, { id: 10, type: PIN, post_out: '900', num: 2, value: '@44' }, { id: 11, type: INCLUDE, user_out: '30', num: 3, value: 'pin @45' }];

(async () => {
  await test('what stands under a menu, in the order of its numbers, each with the app that opens it', async () => {
    const L = ledger(ROWS), rows = await L.on.under(L.run, MENU);
    assert.deepStrictEqual(rows, [{ link: 10, kind: 'post', of: 900, app: 44, num: 2 }, { link: 11, kind: 'user', of: 30, app: 45, num: 3 }, { link: 12, kind: 'post', of: 901, app: 45, num: 5 }]);
  });
  await test('as a menu draws it: the picture of the app, the name of what it opens, and the address of both', async () => {
    const L = ledger(ROWS), rows = await L.on.under(L.run, MENU), of = l => l.map(x => [x.pin, x.app, x.name, x.href, x.cover]);
    assert.deepStrictEqual(of(await L.on.drawn(rows, ME)), [['post', 'Documents', '#about', '/documents/about', 'far fa-file'], ['user', 'tasks', 'The Crew', '/tasks?ws=Crew', 'far fa-check'], ['post', 'tasks', '#DoIt', '/tasks?task=DoIt', 'far fa-check']]);
    assert.deepStrictEqual(of(await L.on.drawn(rows, null)), [['post', 'Documents', '#about', '/documents/about', 'far fa-file'], ['user', undefined, 'The Crew', '/@Crew', '🧹']], 'a visitor is led to no app that asks for a sign-in, and to no note they may not read');
    const all = await L.on.drawn(rows, 'all'); assert.deepStrictEqual(all.map(x => [x.name, x.app, x.members]), [['#about', 'Documents', undefined], ['The Crew', 'tasks', true]], 'a menu everyone is sent says what asks for a sign-in, and holds open notes alone');
  });
  await test('an app that was merged into another is that one, and one that is gone leaves the page of the note itself', async () => {
    const L = ledger();
    assert.deepStrictEqual((await L.on.drawn([{ link: 1, kind: 'post', of: 900, app: 43 }, { link: 2, kind: 'post', of: 900, app: 99 }], ME)).map(x => [x.app, x.href]), [['Documents', '/documents/about'], [undefined, '/about']]);
  });
  await test('which apps open one: those that have something to show of it, and are open to who asks', async () => {
    const L = ledger();
    assert.deepStrictEqual(await L.on.fitsOf('#about', ME), ['Documents']); assert.deepStrictEqual(await L.on.fitsOf('#DoIt', ME), ['Documents', 'tasks']);
    assert.deepStrictEqual(await L.on.fitsOf('@crew', ADMIN), ['tasks', 'history']); assert.deepStrictEqual(await L.on.fitsOf('@crew', null), []);
    assert.deepStrictEqual([await L.on.fitsOf('#nothing', ME), await L.on.fitsOf('about', ME), await L.on.fitsOf('#DoIt', null)], [[], [], []]);
  });
  await test('one asked for in words is read, and what cannot be is refused by name', async () => {
    const L = ledger(), x = await L.on.read('#About @documents', ME); assert.deepStrictEqual([x.kind, x.of, x.app], ['post', 900, 44]);
    for (const [text, says] of [['#about', /and the app|then the app/i], ['#nosuch @Documents', /nosuch/], ['@nobody @tasks', /nobody/], ['@Crew @Documents', /Documents does not open @Crew/], ['#about @Nowhere', /@Nowhere does not open #about/], ['#about @history', /History does not open/]])
      await assert.rejects(() => L.on.read(text, ME), e => e instanceof Say && says.test(e.message), text);
  });
  await test('written once: what stands as it is wanted is left, what moves or changes its app is written over its link, what is gone is voided', async () => {
    const L = ledger(ROWS), at = { domain: 50, by: 7, menu: MENU, me: ME };
    assert.strictEqual(await L.on.place(L.run, { ...at, wanted: [{ kind: 'post', of: 900, app: 44, num: 2 }, { kind: 'user', of: 30, app: 45, num: 3 }, { kind: 'post', of: 901, app: 45, num: 5 }] }), 0); assert.strictEqual(L.wrote.length, 0);
    assert.strictEqual(await L.on.place(L.run, { ...at, wanted: [{ kind: 'user', of: 30, app: 45, num: 1 }, { kind: 'post', of: 901, app: 44, num: 5 }] }), 3);
    assert.deepStrictEqual(L.wrote, [{ domain: 50, by: 7, type: INCLUDE, menu: MENU, user_out: 30, post_out: null, num: 1, value: 'pin @45', voids: 11 }, { domain: 50, by: 7, type: PIN, menu: MENU, user_out: null, post_out: 901, num: 5, value: '@44', voids: 12 }, { type: VOID, voids: 10 }]);
  });
  await test('the same twice is there once; an app that cannot open it is refused; and a menu holds so many', async () => {
    const L = ledger(), at = { domain: 50, by: 7, menu: MENU, me: ME }, one = { kind: 'post', of: 900, app: 44, num: 1 };
    assert.strictEqual(await L.on.place(L.run, { ...at, wanted: [one, { ...one, num: 4 }] }), 1);
    await assert.rejects(async () => L.on.place(L.run, { ...at, wanted: [await L.on.read('#about @tasks', ME)] }), /Tasks does not open #about/);
    await assert.rejects(() => L.on.place(L.run, { ...at, wanted: Array.from({ length: pins.MOST + 1 }, (_, i) => ({ ...one, of: i + 1 })) }), Say);
  });
  console.log('pins: ' + passed + ' tests passed');
})();
