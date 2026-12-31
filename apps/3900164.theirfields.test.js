// The fields of other services, by the lines of a skill (apps/3900164.theirfields.js). What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fields = require('./3900164.theirfields'), M = require('./3900164.pmsmodel');
const said = require('./3900164.theirfields.test.json');

const LINES = 'a home has @PMSTitle: title\na home has @PMSCity: place.city, town\na home has @PMSBasePrice: price\na home has @PMSCreatedAt: made\na home has @PMSTags: tags\na home has @PMSGuestsCount: stays.0.guests\na home has @PMSNothingHere: x\nsomebody has @PMSCity: city\na home takes @PMSTitle: words, never empty\na home takes @PMSBedrooms: A whole number\na home takes @PMSCity: a town';
const F = fields('ATestOfFields', { home: 'a home has', person: 'somebody has', takes: 'a home takes' }, () => LINES);

// a name inside a name, several names one after another, a place in a list, and nothing where nothing is said
assert.deepStrictEqual(F.read('home', { title: 'Sea View', place: { city: '' }, town: 'Tofino', price: 0, tags: ['a', ' b ', '', 3], stays: [{ guests: 4 }] }),
  { Title: 'Sea View', City: 'Tofino', BasePrice: 0, CreatedAt: undefined, Tags: ['a', 'b'], GuestsCount: 4 });
assert.deepStrictEqual(F.read('home', null), { Title: undefined, City: undefined, BasePrice: undefined, CreatedAt: undefined, Tags: undefined, GuestsCount: undefined });
assert.strictEqual(F.read('home', { title: { en: 'a' } }).Title, undefined);      // (an object is no value)
assert.deepStrictEqual(F.read('person', { city: 'Vancouver' }), { City: 'Vancouver' });
// a value is taken through the function of its field, else of the type of its data, else of any
assert.deepStrictEqual(F.read('home', { title: ' x ', place: { city: 'y' }, price: '180', made: 'then' }, { any: v => (typeof v === 'string' ? v.trim() : undefined), decimal: Number, time: () => 'T', City: v => String(v).toUpperCase() + '!' }),
  { Title: 'x', City: 'Y!', BasePrice: 180, CreatedAt: 'T', Tags: undefined, GuestsCount: undefined });
// what the service is asked for, and where a change is sent
assert.deepStrictEqual(F.asks('home'), ['title', 'place', 'town', 'price', 'made', 'tags', 'stays']); assert.deepStrictEqual([F.name('home', 'City'), F.name('home', 'Beds')], ['place.city', '']);
// what it takes a change of, by what a line says that has to hold; one that says nothing that can be checked is not changed from here
assert.deepStrictEqual(F.takes('takes'), [{ key: 'Title', is: 'words', must: true }, { key: 'Bedrooms', is: 'whole', must: false }]);

// the lines as they were on the day each was written: every one stands for a field there is, once in its kind
for (const [skill, text] of Object.entries(said)) {
  const seen = new Set();
  for (const line of text.split('\n').filter(Boolean)) {
    const m = /^([A-Za-z ]+ (?:has|takes)) @(\w+): (\S.*)$/.exec(line); assert.ok(m, skill + ': ' + line);
    assert.ok(M.keyBorn(m[2]), skill + ' names a field there is none of: ' + m[2]); assert.ok(!seen.has(m[1] + m[2]), skill + ' has two lines for ' + m[1] + ' @' + m[2]); seen.add(m[1] + m[2]);
  }
}
console.log('fields of other services: passed');
