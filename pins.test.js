// Tests for pins.js: what an intent or an entity in a left menu opens on, its own page or an app. Run: node pins.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), pins = require('./pins');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const ME = { id: 7 }, ADMIN = { id: 1, admin: true };
const APPS = new Map([{ id: 44, handle: 'Documents', name: 'Documents', cover: 'far fa-file', asks: true, on: { intent: '/documents/{intent}' } },
  { id: 45, handle: 'tasks', name: 'Tasks', cover: 'far fa-check', members: true, on: { intent: '/tasks?task={intent}', entity: '/tasks?ws={entity}' } },
  { id: 46, handle: 'history', name: 'History', cover: '', gated: true, on: { intent: '/history?intent={intent}', entity: '/history?entity={entity}' } }].map(a => [a.id, a]));
const ENTITIES = new Map([[30, { id: 30, handle: 'Crew', name: 'The Crew', cover: '🧹' }]]), looked = [];
const on = pins({ opensOn: async () => APPS, entities: async ids => { looked.push(ids); return new Map(ids.filter(id => ENTITIES.has(id)).map(id => [id, ENTITIES.get(id)])); }, led: async ids => new Map(ids.filter(id => id === 43).map(id => [id, 44])),
  fit: async (a, what, id) => a.id !== 45 || what === 'entity' || id === 901 });
const about = by => ({ what: 'intent', of: 900, by, hashtag: 'about', cover: '' }), doIt = by => ({ what: 'intent', of: 901, by, hashtag: 'DoIt', cover: 'far fa-robot' }), crew = by => ({ what: 'entity', of: 30, by });
const drawn = async (rows, me) => { const m = await on.drawn(rows, me); return rows.map(r => m.get(r)); }, of = l => l.map(x => x && [x.pin, x.app, x.name, x.href, x.cover]);

(async () => {
  await test('by itself: an entity is its picture and its name, an intent its hashtag, and each leads to its own page', async () => {
    assert.deepStrictEqual(await drawn([about(0), doIt(0), crew(0)], ME), [
      { key: '#about', pin: 'intent', handle: undefined, hashtag: 'about', name: '#about', cover: '', href: '/about' }, { key: '#DoIt', pin: 'intent', handle: undefined, hashtag: 'DoIt', name: '#DoIt', cover: 'far fa-robot', href: '/DoIt' },
      { key: '@Crew', pin: 'entity', handle: 'Crew', hashtag: undefined, name: 'The Crew', cover: '🧹', href: '/@Crew' }]);
  });
  await test('opened by an app: the picture of the app, the name of what it opens, and the address of both', async () => {
    const rows = [about(44), crew(45), doIt(45)];
    assert.deepStrictEqual(of(await drawn(rows, ME)), [['intent', 'Documents', '#about', '/documents/about', 'far fa-file'], ['entity', 'tasks', 'The Crew', '/tasks?ws=Crew', 'far fa-check'], ['intent', 'tasks', '#DoIt', '/tasks?task=DoIt', 'far fa-check']]);
    assert.deepStrictEqual((await drawn(rows, ME)).map(x => [x.key, x.by]), [['#about @Documents', 'Documents'], ['@Crew @tasks', 'Tasks'], ['#DoIt @tasks', 'Tasks']]);
    assert.deepStrictEqual(of(await drawn(rows, null)).slice(1), [['entity', undefined, 'The Crew', '/@Crew', '🧹'], ['intent', undefined, '#DoIt', '/DoIt', 'far fa-robot']], 'a visitor is led to no app that asks for a sign-in');
    assert.deepStrictEqual((await drawn([crew(46), ...rows], 'all')).map(x => [x.app, x.members, x.gated]), [['history', undefined, true], ['Documents', undefined, undefined], ['tasks', true, undefined], ['tasks', true, undefined]], 'a menu everyone is sent says what asks for a sign-in, and what is an administrator\'s');
  });
  await test('an app that was merged into another is that one; one that is gone leaves the page itself; and an entity that is no more is left out', async () => {
    assert.deepStrictEqual((await drawn([about(43), about(99)], ME)).map(x => [x.app, x.href, x.key]), [['Documents', '/documents/about', '#about @Documents'], [undefined, '/about', '#about']]);
    assert.strictEqual((await on.drawn([{ what: 'entity', of: 31, by: 0 }], ME)).size, 0); looked.length = 0; await on.drawn([about(0)], ME); assert.strictEqual(looked.length, 0, 'a menu of intents alone asks for no entity');
  });
  await test('which apps open one: those that have something to show of it, and are open to who asks', async () => {
    const fits = async (...a) => (await on.fits(...a)).map(x => x.name);
    assert.deepStrictEqual([await fits('intent', 900, ME), await fits('intent', 901, ME), await fits('entity', 30, ADMIN), await fits('entity', 30, null)], [['Documents'], ['Documents', 'Tasks'], ['Tasks', 'History'], []]);
    assert.deepStrictEqual((await on.openers(ME)).map(a => [a.handle, a.intent, a.entity, a.asks]), [['Documents', true, undefined, true], ['tasks', true, true, undefined]]);
    assert.deepStrictEqual([(await on.named('TASKS', ME)).id, await on.named('history', ME), await on.named('Nowhere', ADMIN)], [45, null, null]);
  });
  console.log(process.exitCode ? 'pins: some tests FAILED' : 'pins: all ' + passed + ' tests passed');
})();
