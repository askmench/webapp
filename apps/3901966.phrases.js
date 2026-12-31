// @ts-check
// Phrases as an intent on Mench says them, made into a pattern: what a title opens with (apps/7697939.js), what another service
// calls a thing (theirwords.js). What Mench is, in full: https://mench.com/about
'use strict';
/* A line of such an intent is phrases with a comma between them. In a phrase
     a/b     is either word          [a]   is a word that may be missing
     ab*     begins a word           ...   is a few words of any kind
     *ab*    stands anywhere in one: a star is any letters, or none
   Between two words stands a space or any mark, an underscore too; capitals, accents and the seam of a joined word (notListed)
   make no difference. So whoever changes the intent thinks of words, and never of a pattern. */
const GAP = "[^\\p{L}\\p{N}'*]+", END = "[\\p{L}\\p{N}']*";
/** @param {string} t */ const plain = t => String(t ?? '').normalize('NFKD').replace(/\p{M}+/gu, '').replace(/[‘’]/g, "'");
/** a text as the patterns read it @param {string} t */
const flat = t => plain(t).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().trim() + ' ';
/** the phrases of a line @param {string} line @returns {string[]} */
const listOf = line => plain(line).toLowerCase().split(',').map(x => x.trim()).filter(Boolean);
const either = w => '(?:' + w.split('/').map(x => x.split('*').map(t => t.replace(/[\\^$.+?()[\]{}|]/g, '\\$&')).join(END)).join('|') + ')' + GAP;
const one = p => p.split(/\s+/).map(w => w === '...' ? '(?:\\S+\\s+){0,14}?' : /^\[.+\]$/.test(w) ? '(?:' + either(w.slice(1, -1)) + ')?' : either(w)).join('');
/** One pattern for all of them, or null where there is none. `at`: 'start' of a flat text, 'whole' of it, or 'any' where in it @param {string[]} list @param {'start' | 'whole' | 'any'} [at] */
const pattern = (list, at = 'start') => list.length ? new RegExp((at === 'any' ? '(?:^|' + GAP + ')' : '^') + '(?:' + list.map(one).join('|') + ')' + (at === 'whole' ? '$' : ''), 'u') : null;
module.exports = { listOf, pattern, flat, plain };
