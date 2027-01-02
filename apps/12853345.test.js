// A film whose words were changed is a task (apps/12853345.js). Mench and Tasks are stood in for. Run: node apps/12853345.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const { test } = require('node:test'), assert = require('assert');
const LIST = { id: 50, handle: 'DrawnFilms' }, SITE = { id: 1 }, ME = { id: 1, handle: 'MENCH' }, ANA = 5, HOUR = 3600000;

/** a Mench of films under the list, intents that show them, and Tasks as a list of what was asked of it. Every writing takes the next number, as an interaction does */
function world() {
  const w = { ids: 100, t: 1e12, films: /** @type {any[]} */ ([]), placed: /** @type {any[]} */ ([]), intents: /** @type {any[]} */ ([]), tasks: /** @type {any[]} */ ([]), did: /** @type {any[]} */ ([]), state: new Map() };
  w.film = (/** @type {string} */ drawing, by = ANA) => { const id = ++w.ids; w.films.push({ id, handle: 'Film' + id, name: 'Film ' + id, version: id, by }); w.placed.push({ id: ++w.ids, film: id, value: drawing }); return w.films[w.films.length - 1]; };
  w.intent = (/** @type {string} */ hashtag, /** @type {any[]} */ shows, by = ANA) => { const id = ++w.ids, p = { id, hashtag, by, shows: shows.map(f => f.id), version: id, title: 'Title of @' + hashtag, time: w.t }; w.intents.push(p); return p; };
  w.change = (/** @type {any} */ p) => { p.version = ++w.ids; p.time = w.t; };
  w.set = (/** @type {number} */ id, /** @type {string} */ state) => w.state.set(id, { state, by: 1, at: new Date(w.t).toISOString() });
  const q = async (/** @type {string} */ sql, /** @type {any[]} */ args) => {
    if (/JOIN mench\.active_entities u ON u\.id = l\.entity_out/.test(sql)) { assert.ok(args.includes(LIST.id)); return w.placed.map(l => ({ ...w.films.find(f => f.id === l.film), id: l.id, value: l.value, film: l.film })); }
    if (/JOIN mench\.interactions c ON c\.id = p\.version/.test(sql)) { const ids = args.find(Array.isArray).map(Number); assert.ok(/NOT EXISTS \(SELECT 1 FROM mench\.active_links k WHERE k\.intent_in = p\.id AND k\.entity_in = \$\d/.test(sql) && args.includes(LIST.id), 'an intent that references the list is a task about a film, and shows none'); assert.ok(/p\.version <> p\.id/.test(sql), 'and one that was never changed is no change');
      return w.intents.filter(p => p.version !== p.id).sort((a, b) => a.version - b.version).flatMap(p => (p.shows || []).filter((/** @type {number} */ f) => ids.includes(f)).map((/** @type {number} */ f) => ({ film: f, hashtag: p.hashtag, version: p.version, title: p.title, time: new Date(p.time) }))); }
    if (/JOIN mench\.active_intents p ON p\.id = l\.intent_in/.test(sql)) return w.tasks.filter(x => x.by === ME.id).map(x => ({ value: x.value, id: x.id, hashtag: x.tag }));
    if (/ FROM mench\.active_entities u/.test(sql)) return [{ id: ANA, handle: 'Ana' }, { id: 6, handle: 'Ben' }].filter(u => args.find(Array.isArray).map(Number).includes(u.id));
    throw new Error('asked of Mench, and the test has no answer: ' + sql);
  };
  const tasks = { states: async (/** @type {number[]} */ ids) => new Map(ids.map(id => [id, w.state.get(id) || { state: 'Pending', by: 0, at: 0 }])),
    create: async (/** @type {any} */ site, /** @type {any} */ me, /** @type {any} */ body) => { const id = ++w.ids, line = /^@DrawnFilms (\d+)$/m.exec(body.text) || []; assert.ok(body.private && site === SITE); w.did.push(['create', body.text]); w.tasks.push({ id, tag: 'T' + id, by: me.id, value: line[1], version: id, shows: [Number(line[1])] }); return { hashtag: 'T' + id }; },
    settle: async (/** @type {any} */ by, /** @type {any} */ x) => { assert.ok(by.id === ME.id && by.site === SITE.id && x.text); w.did.push([x.task, x.state]); w.set(Number(x.task.slice(1)), x.state); } };
  const f = require('./12853345')({ q, list: async () => LIST, tasks });
  w.look = async () => { w.did = []; const did = await f.look(SITE, ME); return [w.did, did]; };
  return w;
}

test('a film becomes a task where an intent that shows it was changed after it was drawn: one, for whoever sent it, which says its drawing', async () => {
  const w = world(), film = w.film('rounds'), shows = w.intent('CampFiveYears', [film]);
  assert.deepStrictEqual((await w.look())[0], [], 'an intent that was written after the film and never changed chose the film as it is');
  w.change(shows); const [[[what, text], ...rest], did] = await w.look(); assert.strictEqual(what, 'create'); assert.deepStrictEqual(rest, []); assert.deepStrictEqual(did, { films: 1, made: 1, again: 0, done: 0 });
  const lines = text.split('\n'); assert.ok(lines[0].endsWith('Film ' + film.id)); assert.deepStrictEqual(lines.slice(-4), ['@DrawnFilms ' + film.id, '@Film' + film.id, '+@Ana', ';@Ana']);
  assert.ok(text.includes('rounds') && text.includes('Title of @\u200bCampFiveYears (#\u200bCampFiveYears)'), 'its drawing, and the intent by its title'); assert.ok(!/#CampFiveYears|@CampFiveYears/.test(text), 'the intent is named in words: a line that referenced it would make it a step of the task');
  w.change(shows); assert.deepStrictEqual((await w.look())[0], [], 'and it is made once, however often the intent changes');
});

test('the task is finished by itself once the film is drawn anew, and set going when its intent changes after that', async () => {
  const w = world(), film = w.film('drive'), shows = w.intent('FromNowToTheBurn', [film]); w.change(shows); await w.look(); const tag = w.tasks[0].tag;
  film.version = ++w.ids; assert.deepStrictEqual(await w.look(), [[[tag, 'Finished']], { films: 1, made: 0, again: 0, done: 1 }]);
  assert.deepStrictEqual((await w.look())[0], []);
  w.t += HOUR; w.change(shows); assert.deepStrictEqual(await w.look(), [[[tag, 'Pending']], { films: 1, made: 0, again: 1, done: 0 }], 'the same task, and no second one');
  w.placed.push({ id: ++w.ids, film: film.id, value: 'drive' }); assert.deepStrictEqual((await w.look())[0], [[tag, 'Finished']], 'a film placed under the list anew is as new as that');
});

test('one that somebody finished while the film is older still stays finished until the intent changes again, and one they cancelled is left alone', async () => {
  const w = world(), a = w.film('plan'), b = w.film('crews'), pa = w.intent('EverythingIsOpen', [a]), pb = w.intent('FindYourCrew', [b]); w.change(pa); w.change(pb); await w.look();
  w.t += 60000; w.set(w.tasks[0].id, 'Finished'); w.set(w.tasks[1].id, 'Cancelled'); assert.deepStrictEqual((await w.look())[0], []);
  w.t += HOUR; w.change(pa); w.change(pb); assert.deepStrictEqual((await w.look())[0], [[w.tasks[0].tag, 'Pending']]);
});

test('a film two intents show has one task that names both, whoever wrote them, and a task is no intent that shows a film', async () => {
  const w = world(), film = w.film('tree', 6), one = w.intent('about', [film], ME.id), two = w.intent('WriteDownWhatMatters', [film]); w.change(one); w.change(two);
  const [[[, text], ...rest]] = await w.look(); assert.deepStrictEqual(rest, []); assert.ok(text.includes('#\u200babout') && text.includes('#\u200bWriteDownWhatMatters')); assert.deepStrictEqual(text.split('\n').slice(-2), ['+@Ben', ';@Ben'], 'for whoever sent this film');
  assert.deepStrictEqual((await w.look())[0], [], 'the task names the film too, and is newer than it: it references the list, and counts for nothing');
  const alone = world(), f = alone.film('signs'), ours = alone.intent('LearnTwoSigns', [f], ME.id); alone.change(ours); assert.strictEqual((await alone.look())[1].made, 1, 'an intent the site itself wrote, as many of About are, counts like any other');
});

test('an intent that was changed before the film was placed under the list is older than it: a new film is placed last', async () => {
  const w = world(), shows = w.intent('LookAround', []); w.change(shows); const film = w.film('raise'); shows.shows = [film.id];
  assert.deepStrictEqual(await w.look(), [[], { films: 1, made: 0, again: 0, done: 0 }]);
  w.change(shows); assert.strictEqual((await w.look())[1].made, 1);
});

test('a film that stands under the list no more has its task finished, and where there is no list nothing is asked', async () => {
  const w = world(), film = w.film('spark'), shows = w.intent('IdeasAtEveryLevel', [film]); w.change(shows); await w.look();
  w.placed.length = 0; assert.deepStrictEqual(await w.look(), [[[w.tasks[0].tag, 'Finished']], { films: 0, made: 0, again: 0, done: 1 }]);
  const none = require('./12853345')({ q: async () => { throw new Error('asked'); }, list: async () => null, tasks: {} }); assert.deepStrictEqual(await none.look(SITE, ME), { films: 0, made: 0, again: 0, done: 0 });
});
