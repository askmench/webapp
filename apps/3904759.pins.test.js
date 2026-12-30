// Tests for apps/3904759.pins.js: what an intent or an entity in a left menu opens on, its own page or an app. Run: node apps/3904759.pins.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), pins = require('./3904759.pins');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const ME = { id: 7 }, ADMIN = { id: 1, admin: true };
const APPS = new Map([{ id: 44, handle: 'Documents', name: 'Documents', cover: 'far fa-file', asks: true, on: { intent: '/documents/{intent}' } },
  { id: 45, handle: 'tasks', name: 'Tasks', cover: 'far fa-check', members: true, on: { intent: '/tasks/{intent}', entity: '/tasks/@{entity}' } },
  { id: 46, handle: 'history', name: 'History', cover: '', gated: 'history', on: { intent: '/history/{intent}', entity: '/history/@{entity}' } }].map(a => [a.id, a]));
const ENTITIES = new Map([[30, { id: 30, handle: 'Crew', name: 'The Crew', cover: '🧹' }], [31, { id: 31, handle: 'Guesty', name: 'Guesty', cover: '' }]]), looked = [];
const on = pins({ opensOn: async () => APPS, entities: async ids => { looked.push(ids); return new Map(ids.filter(id => ENTITIES.has(id)).map(id => [id, ENTITIES.get(id)])); }, led: async ids => new Map(ids.filter(id => id === 43).map(id => [id, 44])),
  bare: async (what, ids) => new Set(ids.filter(id => id === (what === 'entity' ? 31 : 902))), fit: async (a, what, id) => a.id !== 45 || what === 'entity' || id === 901 });
const intent = (of, hashtag, by, cover = '') => ({ what: 'intent', of, by, hashtag, cover }), about = by => intent(900, 'about', by), doIt = by => intent(901, 'DoIt', by, 'far fa-robot'), entity = (of, by) => ({ what: 'entity', of, by }), crew = by => entity(30, by);
const drawn = async (rows, me) => { const m = await on.drawn(rows, me); return rows.map(r => m.get(r)); }, of = l => l.map(x => x && [x.pin, x.app, x.name, x.href, x.cover]);

(async () => {
  await test('by itself: an entity is its picture and its name, an intent its hashtag, and each leads to its own page', async () => {
    assert.deepStrictEqual(await drawn([about(0), doIt(0), crew(0)], ME), [
      { key: '#about', pin: 'intent', handle: undefined, hashtag: 'about', name: '#about', cover: '', href: '/about' }, { key: '#DoIt', pin: 'intent', handle: undefined, hashtag: 'DoIt', name: '#DoIt', cover: 'far fa-robot', href: '/DoIt' },
      { key: '@Crew', pin: 'entity', handle: 'Crew', hashtag: undefined, name: 'The Crew', cover: '🧹', href: '/@Crew' }]);
    const [kept] = await drawn([{ ...intent(903, 'S761f30ab2976b6', 0), title: 'Pay the plumber' }], ME); assert.deepStrictEqual([kept.key, kept.name, kept.href], ['#S761f30ab2976b6', 'Pay the plumber', '/S761f30ab2976b6'], 'one kept to some, whose hashtag says nothing, by its title');
  });
  await test('opened by an app: the picture of the app, the name of what it opens, and the address of both', async () => {
    const rows = [about(44), crew(45), doIt(45)];
    assert.deepStrictEqual(of(await drawn(rows, ME)), [['intent', 'Documents', '#about', '/documents/about', 'far fa-file'], ['entity', 'tasks', 'The Crew', '/tasks/@Crew', 'far fa-check'], ['intent', 'tasks', '#DoIt', '/tasks/DoIt', 'far fa-check']]);
    assert.deepStrictEqual((await drawn(rows, ME)).map(x => [x.key, x.by]), [['#about @Documents', 'Documents'], ['@Crew @tasks', 'Tasks'], ['#DoIt @tasks', 'Tasks']]);
    assert.deepStrictEqual(of(await drawn(rows, null)).slice(1), [['entity', undefined, 'The Crew', '/@Crew', '🧹'], ['intent', undefined, '#DoIt', '/DoIt', 'far fa-robot']], 'a visitor is led to no app that asks for a sign-in');
    assert.deepStrictEqual((await drawn([crew(46), ...rows], 'all')).map(x => [x.app, x.members, x.gated]), [['history', undefined, 'history'], ['Documents', undefined, undefined], ['tasks', true, undefined], ['tasks', true, undefined]], 'a menu everyone is sent says what asks for a sign-in, and what is an administrator\'s');
  });
  await test('an app that was merged into another is that one; one that is gone leaves the page itself; and an entity that is no more is left out', async () => {
    assert.deepStrictEqual((await drawn([about(43), about(99)], ME)).map(x => [x.app, x.href, x.key]), [['Documents', '/documents/about', '#about @Documents'], [undefined, '/about', '#about']]);
    assert.strictEqual((await on.drawn([entity(39, 0)], ME)).size, 0); looked.length = 0; await on.drawn([about(0)], ME); assert.strictEqual(looked.length, 0, 'a menu of intents alone asks for no entity');
  });
  await test('a connector or a skill, an app with no view, stands there as what another app opens, and not by itself, nor once that app is gone', async () => {
    const at = async (one, two) => (await drawn([entity(31, one), crew(one), intent(902, 'AnswerAGuest', two), about(two)], ME)).map(x => x && x.href);
    assert.deepStrictEqual(await at(45, 44), ['/tasks/@Guesty', '/tasks/@Crew', '/documents/AnswerAGuest', '/documents/about']); for (const gone of [99, 0]) assert.deepStrictEqual(await at(gone, gone), [undefined, '/@Crew', undefined, '/about']);
  });
  await test('which apps open one: those that have something to show of it, and are open to who asks', async () => {
    const fits = async (...a) => (await on.fits(...a)).map(x => x.name);
    assert.deepStrictEqual([await fits('intent', 900, ME), await fits('intent', 901, ME), await fits('entity', 30, ADMIN), await fits('entity', 30, null)], [['Documents'], ['Documents', 'Tasks'], ['Tasks', 'History'], []]);
    assert.deepStrictEqual((await on.openers(ME)).map(a => [a.handle, a.intent, a.entity, a.asks]), [['Documents', true, undefined, true], ['tasks', true, true, undefined]]);
    assert.deepStrictEqual([(await on.named('TASKS', ME)).id, await on.named('history', ME), await on.named('Nowhere', ADMIN)], [45, null, null]);
  });
  console.log(process.exitCode ? 'pins: some tests FAILED' : 'pins: all ' + passed + ' tests passed');
})();
