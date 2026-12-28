// Tests for pins.js: an app in a left menu with the intent or the entity it opens on. Run: node pins.test.js
// A stand-in for the ledger answers the questions the module asks, and keeps what it is told to append. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), pins = require('./pins');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
class Say extends Error {}
const MENU = 500, PIN = 34513, INCLUDE = 4230, VOID = 44395, ME = { id: 7 }, ADMIN = { id: 1, admin: true };
const APPS = new Map([{ id: 44, handle: 'Documents', name: 'Documents', cover: 'far fa-file', on: { intent: '/documents/{intent}' } }, { id: 45, handle: 'tasks', name: 'Tasks', cover: 'far fa-check', members: true, on: { intent: '/tasks/{intent}', entity: '/tasks/@{entity}' } },
  { id: 46, handle: 'history', name: 'History', cover: '', gated: true, on: { intent: '/history/{intent}', entity: '/history/@{entity}' } }].map(a => [a.id, a]));
const INTENTS = [{ id: 900, hashtag: 'about', open: true }, { id: 901, hashtag: 'DoIt', open: false, task: true }, { id: 902, hashtag: 'AnswerAGuest', open: true }], ENTITIES = [{ id: 30, handle: 'Crew', name: 'The Crew', cover: '🧹' }, { id: 31, handle: 'Guesty', name: 'Guesty', cover: '' }];
function ledger(rows = []) {
  const wrote = []; let next = 1000;
  const run = async (sql, args) => { if (/FROM mench\.links l WHERE l\.entity_in = \$1/.test(sql)) return rows.map(r => ({ entity_out: null, intent_out: null, num: null, value: null, ...r }));
    if (/mench\.append/.test(sql)) { const [domain, by, type, ...r] = args; wrote.push(r.length === 1 ? { type, voids: r[0] } : { domain, by, type, menu: r[0], entity_out: r[1], intent_out: r[2], num: r[3], value: r[4], voids: r[5] }); return [{ id: next++ }]; } return []; };
  const may = me => INTENTS.filter(n => n.open || (me && me.id === 7));
  return { wrote, run, on: pins({ q: run, pub: { Say }, opensOn: async () => APPS, led: async ids => new Map(ids.filter(id => id === 43).map(id => [id, 44])), viewless: async (kind, ids) => new Set(ids.filter(id => id === (kind === 'entity' ? 31 : 902))),
    find: async (kind, name, me) => (kind === 'intent' ? may(me).find(n => n.hashtag.toLowerCase() === name.toLowerCase()) : ENTITIES.find(s => s.handle.toLowerCase() === name.toLowerCase())) || null,
    intents: async (ids, me) => may(me).filter(n => ids.includes(n.id)), entities: async ids => ENTITIES.filter(s => ids.includes(s.id)),
    fit: async (a, kind, id) => a.id !== 45 || kind === 'entity' || !!INTENTS.find(n => n.id === id).task }) };
}
const ROWS = [{ id: 12, type: PIN, intent_out: '901', num: 5, value: '@45' }, { id: 10, type: PIN, intent_out: '900', num: 2, value: '@44' }, { id: 11, type: INCLUDE, entity_out: '30', num: 3, value: 'pin @45' }];

(async () => {
  await test('what stands under a menu, in the order of its numbers, each with the app that opens it', async () => {
    const L = ledger(ROWS), rows = await L.on.under(L.run, MENU);
    assert.deepStrictEqual(rows, [{ link: 10, kind: 'intent', of: 900, app: 44, num: 2 }, { link: 11, kind: 'entity', of: 30, app: 45, num: 3 }, { link: 12, kind: 'intent', of: 901, app: 45, num: 5 }]);
  });
  await test('as a menu draws it: the picture of the app, the name of what it opens, and the address of both', async () => {
    const L = ledger(ROWS), rows = await L.on.under(L.run, MENU), of = l => l.map(x => [x.pin, x.app, x.name, x.href, x.cover]);
    assert.deepStrictEqual(of(await L.on.drawn(rows, ME)), [['intent', 'Documents', '#about', '/documents/about', 'far fa-file'], ['entity', 'tasks', 'The Crew', '/tasks/@Crew', 'far fa-check'], ['intent', 'tasks', '#DoIt', '/tasks/DoIt', 'far fa-check']]);
    assert.deepStrictEqual(of(await L.on.drawn(rows, null)), [['intent', 'Documents', '#about', '/documents/about', 'far fa-file'], ['entity', undefined, 'The Crew', '/@Crew', '🧹']], 'a visitor is led to no app that asks for a sign-in, and to no intent they may not read');
    const all = await L.on.drawn(rows, 'all'); assert.deepStrictEqual(all.map(x => [x.name, x.app, x.members]), [['#about', 'Documents', undefined], ['The Crew', 'tasks', true]], 'a menu everyone is sent says what asks for a sign-in, and holds open intents alone');
  });
  await test('an app that was merged into another is that one, and one that is gone leaves the page of the intent itself', async () => {
    const L = ledger();
    assert.deepStrictEqual((await L.on.drawn([{ link: 1, kind: 'intent', of: 900, app: 43 }, { link: 2, kind: 'intent', of: 900, app: 99 }], ME)).map(x => [x.app, x.href]), [['Documents', '/documents/about'], [undefined, '/about']]);
  });
  await test('a connector or a skill, an app with no view, stands there as what another app opens, and not by itself once that app is gone', async () => {
    const L = ledger(), of = async (one, two) => (await L.on.drawn([{ link: 1, kind: 'entity', of: 31, app: one }, { link: 2, kind: 'entity', of: 30, app: one }, { link: 3, kind: 'intent', of: 902, app: two }, { link: 4, kind: 'intent', of: 900, app: two }], ME)).map(x => [x.name, x.href]);
    assert.deepStrictEqual(await of(45, 44), [['Guesty', '/tasks/@Guesty'], ['The Crew', '/tasks/@Crew'], ['#AnswerAGuest', '/documents/AnswerAGuest'], ['#about', '/documents/about']]);
    assert.deepStrictEqual(await of(99, 99), [['The Crew', '/@Crew'], ['#about', '/about']]);
  });
  await test('which apps open one: those that have something to show of it, and are open to who asks', async () => {
    const L = ledger();
    assert.deepStrictEqual(await L.on.fitsOf('#about', ME), ['Documents']); assert.deepStrictEqual(await L.on.fitsOf('#DoIt', ME), ['Documents', 'tasks']);
    assert.deepStrictEqual(await L.on.fitsOf('@crew', ADMIN), ['tasks', 'history']); assert.deepStrictEqual(await L.on.fitsOf('@crew', null), []);
    assert.deepStrictEqual([await L.on.fitsOf('#nothing', ME), await L.on.fitsOf('about', ME), await L.on.fitsOf('#DoIt', null)], [[], [], []]);
  });
  await test('one asked for in words is read, and what cannot be is refused by name', async () => {
    const L = ledger(), x = await L.on.read('#About @documents', ME); assert.deepStrictEqual([x.kind, x.of, x.app], ['intent', 900, 44]);
    for (const [text, says] of [['#about', /and the app|then the app/i], ['#nosuch @Documents', /nosuch/], ['@nobody @tasks', /nobody/], ['@Crew @Documents', /Documents does not open @Crew/], ['#about @Nowhere', /@Nowhere does not open #about/], ['#about @history', /History does not open/]])
      await assert.rejects(() => L.on.read(text, ME), e => e instanceof Say && says.test(e.message), text);
  });
  await test('written once: what stands as it is wanted is left, what moves or changes its app is written over its link, what is gone is voided', async () => {
    const L = ledger(ROWS), at = { domain: 50, by: 7, menu: MENU, me: ME };
    assert.strictEqual(await L.on.place(L.run, { ...at, wanted: [{ kind: 'intent', of: 900, app: 44, num: 2 }, { kind: 'entity', of: 30, app: 45, num: 3 }, { kind: 'intent', of: 901, app: 45, num: 5 }] }), 0); assert.strictEqual(L.wrote.length, 0);
    assert.strictEqual(await L.on.place(L.run, { ...at, wanted: [{ kind: 'entity', of: 30, app: 45, num: 1 }, { kind: 'intent', of: 901, app: 44, num: 5 }] }), 3);
    assert.deepStrictEqual(L.wrote, [{ domain: 50, by: 7, type: INCLUDE, menu: MENU, entity_out: 30, intent_out: null, num: 1, value: 'pin @45', voids: 11 }, { domain: 50, by: 7, type: PIN, menu: MENU, entity_out: null, intent_out: 901, num: 5, value: '@44', voids: 12 }, { type: VOID, voids: 10 }]);
  });
  await test('the same twice is there once; an app that cannot open it is refused; and a menu holds so many', async () => {
    const L = ledger(), at = { domain: 50, by: 7, menu: MENU, me: ME }, one = { kind: 'intent', of: 900, app: 44, num: 1 };
    assert.strictEqual(await L.on.place(L.run, { ...at, wanted: [one, { ...one, num: 4 }] }), 1);
    await assert.rejects(async () => L.on.place(L.run, { ...at, wanted: [await L.on.read('#about @tasks', ME)] }), /Tasks does not open #about/);
    await assert.rejects(() => L.on.place(L.run, { ...at, wanted: Array.from({ length: pins.MOST + 1 }, (_, i) => ({ ...one, of: i + 1 })) }), Say);
  });
  console.log('pins: ' + passed + ' tests passed');
})();
