// App 7722704 on mench.com: Mench for Chrome. What the extension goes by, as Mench has it. What Mench is, in full: https://mench.com/about
'use strict';
/* The extension types no number it decides by, no list of words and no color. It names each (extension/words.js), and what Mench holds for that goes out with the download (set.json) and with
   the version, which a browser asks for every few hours. What it names is read from its own files, so that nothing is listed here:

     Nx('MinutesUntilTheVaultLocks')         a number: an entity on a list under @NumbersThatDecide (numbers.js)
     Lx('an address leads to a file')        the words of a line of the skill #KnowWhatAWebPageMeans, or of #KnowWhatOtherServicesMean (theirwords.js), one after the other
     Wx('a button sends a sign-in', text)    does a text say one of them anywhere; and Ix, is it one of them and nothing more
     var(--blue)                             a color: an entity under @Colors, as the site a browser belongs to wears it (7888518.js)

   All that is sent are words, numbers and colors. What is done with them stands in the extension whole, the pattern that some words make too (extension/words.js): nothing a browser is sent runs there, and
   the Chrome Web Store takes no other. What guards a password has the extension's own beside it: the most or the least a number may be, and words that are always in a list. So Mench makes it stricter, and never looser.

     of(q, site)    all of it, for a browser of that site: { numbers, lists, any, whole, colors }: the phrases of a line by how the extension asks for it (Lx, Wx, Ix) */
const fs = require('fs'), path = require('path'), phrases = require('./3901966.phrases'), colors = require('./7888518'), theirs = require('../theirwords');
const FOLDER = path.join(__dirname, '..', 'extension'), KEY = 'KnowWhatAWebPageMeans';
const asked = { N: new Set(), L: new Set(), W: new Set(), I: new Set() };
for (const f of fs.readdirSync(FOLDER)) if (/\.js$/.test(f) && f !== 'suffixes.js') for (const l of fs.readFileSync(path.join(FOLDER, f), 'utf8').split('\n')) if (!/^\s*\/\//.test(l)) for (const [, as, name] of l.matchAll(/\b([NLWI])x\('([^']+)'/g)) asked[as].add(name);
const NUMBERS = require('../numbers')(Object.fromEntries([...asked.N].map(h => [h, h]))), LINES = [...new Set([...asked.L, ...asked.W, ...asked.I])].filter(n => !theirs.keyOf(n));
const skill = require('../skills').reads({ [KEY]: { lines: Object.fromEntries(LINES.map(n => [n, ''])) } }); theirs.stand(KEY, () => require('./7722704.set.test.json'));

const kept = { of: null, at: new Map() };                    // the words of each line, until the skill is read anew
function list(line) {
  const other = theirs.keyOf(line); if (other) return theirs.wordsOf(other); if (!skill.has(KEY)) return []; const now = skill.held(KEY); if (kept.of !== now) Object.assign(kept, { of: now, at: new Map() });
  if (!kept.at.has(line)) kept.at.set(line, phrases.listOf(skill.line(KEY, line))); return kept.at.get(line);
}
const each = names => Object.fromEntries([...names].map(n => [n, list(n)]));
const of = async (q, site) => ({ numbers: { ...NUMBERS }, lists: each(asked.L), any: each(asked.W), whole: each(asked.I), colors: await colors.on(q, site) });
module.exports = { of, asked, KEY };
