// @ts-check
// Which field of another service fills which field of Mench, as Mench says it. What Mench is, in full: https://mench.com/about
'use strict';
/* Guesty calls the city of a listing `address.city`. Which name of theirs fills which field here is a line of a skill on Mench, one for each:

     a listing has @City: address.city

   A service that calls a field otherwise from one day to the next is answered by changing its line there. Several names with a comma between them are tried one after another, and the
   first that says anything is taken. A dot goes into what a field holds, and a number there is a place in a list (stay.0.guestsCount). What no name alone can say (a name put together
   from two, a rating brought to another scale) is worked out by the connector itself, beside its lines.

     const F = require('./3900164.theirfields')('KnowWhichFieldOfGuestyIsWhich', { listing: 'a listing has' });
     F.read('listing', raw)                what the record says for each line, by the key of the field (Title, as apps/3900164.pmsmodel.js has it): undefined where it says nothing
     F.read('listing', raw, { … })         …each value taken through a function of its own first: by the key of its field, by the type of its data (date, decimal, url), or `any`
     F.name('listing', 'Title')            the first name the service has for it: where a change of it is sent
     F.asks('listing')                     the outermost of all their names: what the service is asked for
     F.takes('takes')                      which fields a service takes a change of, [{ key, is, must }], each by what its line says it has to hold: a listing takes @CheckInTime: a time, never empty

   How the lines are read and kept is theirwords.js's. The services with a few fields each share one skill, REST. */
const words = require('../theirwords'), M = require('./3900164.pmsmodel');
const REST = 'KnowWhichFieldOfAServiceIsWhich';

const inside = (/** @type {any} */ v, /** @type {string[]} */ path) => path.reduce((at, k) => (at === null || at === undefined ? undefined : at[k]), v);
// what a field holds, as a value: words, a number, yes or no, or a list of words. Anything else is none
const plain = (/** @type {any} */ v) => (Array.isArray(v) ? v.flat().filter(x => typeof x === 'string' && x.trim()).map(x => x.trim()) : v && typeof v === 'object' ? undefined : v);
const says = (/** @type {any} */ v) => v !== undefined && v !== null && !Number.isNaN(v) && (typeof v === 'string' ? v.trim() !== '' : !Array.isArray(v) || v.length > 0);

// what a line of `takes` says a field has to hold, and what whoever checks a change calls that (3900164.js)
/** @type {Record<string, string>} */ const HOLDS = { words: 'words', 'a time': 'time', 'a whole number': 'whole', 'a number': 'number', 'a price': 'price', 'yes or no': 'flag' }, FULL = 'never empty';

/** @type {Record<string, Record<string, string>>} */ const known = {};      // by skill: every kind of line some file reads in it, which it has to keep
/** @param {string} skill the hashtag it was born with @param {Record<string, string>} kinds what the code calls a kind of record, and the words its lines begin with
    @param {() => string} [test] the lines, for a test, where a connector has a file of its own for them */
const fields = (skill, kinds, test = () => require('./3900164.theirfields.test.json')[skill]) => {
  for (const k of Object.values(kinds)) known[skill] = { ...known[skill], [k]: k.toLowerCase() };
  const said = words.of(skill, { which: known[skill] }, () => { const t = test(); return { words: t, refs: Object.fromEntries([...t.matchAll(/@(\w+):/g)].map(([, h], i) => [h, [i + 1, h]])) }; });
  /** @param {string} kind @returns {{ key: string, names: string[][] }[]} */
  const lines = kind => { if (!M.fieldOf.size) throw new Error('which fields there are is not read yet');      // (a record read by no line would look like one that holds nothing)
    return said.all(kinds[kind]).map(l => ({ key: M.keyBorn(l.born), names: (l.names = l.names || l.words.split(',').map((/** @type {string} */ n) => n.trim().split('.')).filter((/** @type {string[]} */ n) => n[0])) })).filter(l => l.key); };
  /** @param {string} kind @param {any} record @param {Record<string, (v: any) => any>} [as] @returns {Record<string, any>} */
  function read(kind, record, as = {}) {
    const out = /** @type {Record<string, any>} */ ({});
    for (const { key, names } of lines(kind)) {
      const to = as[key] || as[(M.fieldOf.get(key) || {}).type] || as.any || plain; out[key] = undefined;
      for (const name of names) { const v = to(inside(record, name)); if (says(v)) { out[key] = v; break; } }
    }
    return out;
  }
  /** @param {string} kind @returns {{ key: string, is: string, must: boolean }[]} */
  const takes = kind => lines(kind).map(({ key, names }) => { const said = names.map(n => n.join('.').toLowerCase()); return { key, is: said.map(w => HOLDS[w]).find(Boolean) || '', must: said.includes(FULL) }; }).filter(f => f.is);
  return { read, takes, name: (/** @type {string} */ kind, /** @type {string} */ key) => ((lines(kind).find(l => l.key === key) || { names: [[]] }).names[0]).join('.'), asks: (/** @type {string} */ kind) => [...new Set(lines(kind).flatMap(l => l.names.map(n => n[0])))] };
};
module.exports = Object.assign(fields, { REST });
