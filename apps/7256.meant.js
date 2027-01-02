// @ts-check
// App 7256 on mench.com: Search (@Search). Words that mean the same. What Mench is, in full: https://mench.com/about
'use strict';
/* Who asks about the furnace means the heating, and what was written of it says heater, boiler or radiator. Which words mean the same is no list of this file: the skill #KnowWhichWordsMeanTheSame says it on Mench, a line for each thing, by what it
   is called and then whatever else people call it:

     heating: heater, furnace, radiator, boiler
     hot tub: jacuzzi, spa tub

   So whoever may change that intent changes what is found from then on, and no AI model is asked and no token spent on it. It is gone by where words are compared:

     keys     what a question and an intent are compared by (keysOf, apps/7697939.js): words that mean the same are one word there. By it the context of an answer is chosen (apps/7723776.context.js), and what Genie tells of a home
     fits     whether a text holds what somebody asks for, for what an AI model looks up (apps/5699954.pages.js, apps/5699954.lookin.js)
     query    the same for the database, which Search asks (apps/7256.js)
     also     what else each of these words is said by, for the search of Messages (apps/3541686.find.js); `one` says such a way to the database
     among    what two texts are compared by, asked of the database: which were written of the same (apps/3467924.before.js)

   A word counts in all its forms: clean is cleaned and cleaning too, and booking is not book. Several words may be one ("air conditioning"), and the longest that is there counts. A word stands in one line alone: where two have it, the first does. What
   means something else as often (range, sheet) is left out on Mench. */
const { plain } = require('./3901966.phrases'), skills = require('../skills'), KEY = 'KnowWhichWordsMeanTheSame', skill = skills.reads({ [KEY]: {} });
/** @typedef {{ name: string, said: string[], ways: string[][], forms: string[][][] }} One  what is called so, each way to say it as it is written there, the same word by word, and that with every word in all its forms */
const tokens = (/** @type {any} */ t) => /** @type {string[]} */ (plain(t).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []), one = (/** @type {string[][]} */ way) => '(' + way.map(w => (w.length > 1 && way.length > 1 ? '(' + w.join(' | ') + ')' : w.join(' | '))).join(' <-> ') + ')';
/** An English word in its forms: lamp, lamps, lamped, lamping (one that is no word finds nothing). A short one beside others stands as it is: "not working" is no "noted, working on it". Pure @param {string} w @param {boolean} [beside] @returns {string[]} */
function formsOf(w, beside) {
  if (w.length < (beside ? 4 : 3) || !/^[a-z]+$/.test(w)) return [w]; const base = /[^s]s$/.test(w) ? w.slice(0, -1) : w, root = base.replace(/e$/, '');
  return [...new Set([w, base, /[^aeiou]y$/.test(base) ? base.slice(0, -1) + 'ies' : base + 's', ...(/(ing|ed)$/.test(base) ? [] : [root + 'ed', root + 'ing'])])];
}
// whether these words stand in those, one after the other, each in any of its forms; from the one at `i` on, where that is said
const stand = (/** @type {string[]} */ words, /** @type {string[][]} */ way, i = -1) => (i < 0 ? words.some((w, k) => stand(words, way, k)) : way.every((forms, k) => forms.includes(words[i + k])));

/** @param {(word: string) => string} stem one word in its forms is one word */
module.exports = stem => {
  /** @type {{ said: string, at: Map<string, { ones: string[], forms: string[][], of: One }[]>, by: Map<string, One> }} */ let held = { said: '', at: new Map(), by: new Map() };
  // every way to say something, by the first word of it in its one form, the longest first. Made once for each change of the intent
  function ways() {
    const said = skill.has(KEY) ? skill(KEY) : ''; if (said === held.said) return held.at;
    /** @type {typeof held.at} */ const at = new Map(), by = new Map(), had = new Set();
    for (const [name, line] of skill.entries(KEY)) {
      /** @type {One} */ const of = { name, said: [], ways: [], forms: [] }; by.set(name, of);
      for (const written of [name, ...line.words.split(',')]) {
        const way = tokens(written), ones = way.map(stem), forms = way.map(w => formsOf(w, way.length > 1)), key = way.join(' '); if (!way.length) continue; of.said.push(written.trim()); of.ways.push(way); of.forms.push(forms);
        if (!had.has(key)) { had.add(key); at.set(ones[0], [...(at.get(ones[0]) || []), { ones, forms, of }]); }
      }
    }
    for (const l of at.values()) l.sort((a, b) => b.ones.length - a.ones.length); held = { said, at, by }; return at;
  }
  /** These words taken apart: [{ words: those it is made of, of: the thing they mean, where a line of Mench has it }]. `near`: what a line says with -ing is there by its stem too, as it is where two texts are compared by any other word (to book is a booking)
      @param {string[]} words @param {boolean} [near] @returns {{ words: string[], of?: One }[]} */
  function parts(words, near) {
    const at = ways(), ones = words.map(stem), out = []; if (!at.size) return words.map(w => ({ words: [w] }));
    for (let i = 0; i < words.length;) { const hit = (at.get(ones[i]) || []).find(x => stand(words, x.forms, i) || (near && x.ones.length === 1 && x.forms[0][0].endsWith('ing'))), n = hit ? hit.ones.length : 1; out.push({ words: words.slice(i, i + n), ...(hit ? { of: hit.of } : {}) }); i += n; }
    return out;
  }
  /** What a text is compared by: each word in its one form, and of words that mean the same what Mench calls that thing. `counts`: whether a word by itself says anything @param {string[]} words @param {(word: string) => boolean} counts @returns {string[]} */
  const keys = (words, counts) => parts(words, true).flatMap(p => (p.of ? ['=' + p.of.name] : counts(p.words[0]) ? [stem(p.words[0])] : []));
  /** Whether what was said holds all that is asked for, each word of it as it is typed or by another that means the same @param {any} asked @param {any} said */
  function fits(asked, said) {
    const has = tokens(said), hay = has.join(' '); return parts(tokens(asked)).every(p => p.words.every(w => hay.includes(w)) || (!!p.of && p.of.forms.some(way => stand(has, way))));
  }
  /** For each of these words, every way to say what it is a part of, each word of it in its forms; [] where it stands for itself alone. Where "air conditioning" was typed, AC stands in for either word of it @param {string[]} words @returns {string[][][][]} */
  const also = words => parts(words.map(w => w.toLowerCase())).flatMap(p => p.words.map(() => (p.of ? p.of.forms : [])));
  /** The same as a question to PostgreSQL's text indexes, where one of these words means something Mench has other words for: each as it was typed, which may be the start of a longer one, or any of those. { query, names, also: [{ typed, words }] }, or null where
      none does. `names`: the same for what things are called, where two letters (AC) are as well a part of a handle @param {string[]} typed */
  function query(typed) {
    const all = parts(typed.map(w => w.toLowerCase())), is = (/** @type {string[]} */ way) => way.map(stem).join(' '); if (!all.some(p => p.of)) return null;
    const asked = (/** @type {number} */ least) => all.map(p => { const self = p.words.map(w => w + ':*').join(' & '); return p.of ? '(' + [p.words.length > 1 ? '(' + self + ')' : self, ...p.of.forms.filter(way => way.some(w => w[0].length >= least)).map(one)].join(' | ') + ')' : self; }).join(' & ');
    return { query: asked(1), names: asked(3),
      also: all.flatMap(p => (p.of ? [{ typed: p.words.join(' '), words: p.of.said.filter((w, i) => is(/** @type {One} */ (p.of).ways[i]) !== is(p.words)) }] : [])) };
  }
  /** What a text is compared by (keys), as a question to the same indexes: each of them in any of its forms, or by any word that means it @param {string[]} keys */
  const among = keys => keys.map(k => { const of = k[0] === '=' && held.by.get(k.slice(1)); return of ? '(' + of.forms.map(one).join(' | ') + ')' : k.endsWith('y') ? '(' + k + ':* | ' + k.slice(0, -1) + 'ies)' : k + ':*'; }).join(' & ');
  /** the intent that says so, by the hashtag it wears today */ const at = () => skills.at(KEY);
  return { keys, fits, query, also, one, among, at };
};
