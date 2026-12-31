// @ts-check
// App 7780728 on mench.com: Terms. The words English makes one, many, "a" or "an" of by no rule. What Mench is, in full: https://mench.com/about
'use strict';
/* Which words those are is no list of this file: the skill #KnowOneAndManyOfAnOddWord has them, a line for each way a word is odd, its words with a comma between. So a name nobody thought of
   ("Our Atlases") is put right on Mench. The rules themselves are in 7780728.js, which asks here for each word it makes one or many of. A Mench that does not hold the skill goes by the rules alone.
   A test and a tool of this repository, which have no database, read the words as they were on the day this was written (theirwords.test.json). */
const KEY = 'KnowOneAndManyOfAnOddWord';
const skill = require('../skills').reads({ [KEY]: { spared: true, lines: { 'one and many': '', 'one and many are the same': '', 'one ends in s': '', 'many end in ies and one in ie': '', 'many end in ches and one in che': '', 'an before': '', 'a before': '' } } });
{ const t = /(?:\.test\.js|[\\/]tools[\\/]\w+\.js)$/.test(process.argv[1] || '') ? require('../theirwords.test.json')[KEY] : null; if (t) require('../skills').put(KEY, t.words, undefined, true); }

/** @typedef {{ one: Map<string, string>, many: Map<string, string>, same: Set<string>, ends: string[], ie: Set<string>, che: Set<string>, an: string[], a: string[] }} Odd */
const list = (/** @type {string} */ line) => line.toLowerCase().split(',').map(w => w.trim()).filter(Boolean);
/** @param {(line: string) => string} says @returns {Odd} */
function read(says) {
  const at = (/** @type {string} */ line) => list(says(line)), pairs = at('one and many').map(p => p.split(/\s+/)).filter(p => p.length === 2);
  return { one: new Map(pairs.map(([one, many]) => [many, one])), many: new Map(pairs.map(([one, many]) => [one, many])), same: new Set(at('one and many are the same')), ends: at('one ends in s'),
    ie: new Set(at('many end in ies and one in ie')), che: new Set(at('many end in ches and one in che')), an: at('an before'), a: at('a before') };
}
let kept = { said: /** @type {string | null} */ (null), odd: read(() => '') };
/** The odd words as Mench has them now, made ready once for each change of the skill @returns {Odd} */
function odd() {
  const said = skill.has(KEY) ? skill(KEY) : ''; if (said !== kept.said) kept = { said, odd: read(line => (said ? skill.line(KEY, line) : '')) };
  return kept.odd;
}
module.exports = { odd, KEY };
