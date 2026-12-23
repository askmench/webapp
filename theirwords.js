// @ts-check
// What the words of other services mean here, as the ledger says it. What Mench is, in full: https://mench.com/about
'use strict';
/* A booking system, an AI maker or somebody on WhatsApp says a thing in words of their own: "NOT_LISTED", "insufficient_quota",
   "STOP". What each means here was a list typed beside the code that met it, until 22 December 2026 (Shervin, that day, 1:27 pm:
   "Leave what an outside service sends as it is, matched once to our own sources"). Now one note has them all, the skill
   #KnowWhatOtherServicesMean, a line for each meaning. A service that begins to say it otherwise is answered by adding its
   word there, and with no such line nothing is taken to mean it. How a phrase is written is in phrases.js. */
const phrases = require('./phrases');
const KEY = 'KnowWhatOtherServicesMean';
const MEANS = { live: 'a listing is live', off: 'a listing is off', never: 'a listing was never there', stop: 'write to me no more', small: 'a small version', credit: 'out of credit', busy: 'asked too often' };
const skill = require('./skills').reads({ [KEY]: { lines: Object.fromEntries(Object.values(MEANS).map(k => [k, ''])) } });
let read = { said: '', at: new Map() };
/** Do these words mean that? `whole`: nothing else is said beside it @param {keyof typeof MEANS} what @param {string} text @param {boolean} [whole] */
function means(what, text, whole = false) {
  const said = skill.has(KEY) ? skill(KEY) : '', key = what + (whole ? ':whole' : '');
  if (said !== read.said) read = { said, at: new Map() };
  if (!read.at.has(key)) read.at.set(key, phrases.pattern(phrases.listOf(said && skill.line(KEY, MEANS[what])), whole ? 'whole' : 'any'));
  const re = read.at.get(key); return !!re && re.test(phrases.flat(text));
}
module.exports = { means, KEY };
