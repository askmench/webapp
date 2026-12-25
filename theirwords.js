// @ts-check
// What the words of other services mean here, as the ledger says it. What Mench is, in full: https://mench.com/about
'use strict';
/* A booking system, an AI maker or somebody on WhatsApp says a thing in words of their own: "NOT_LISTED", "insufficient_quota",
   "STOP". What each means here, one intent says for all, the skill #KnowWhatOtherServicesMean, a line for each meaning. A service
   that begins to say it otherwise is answered by adding its word there, and with no such line nothing is taken to mean it. How a
   phrase is written is in phrases.js.

   A service that says much in words of its own has a skill to itself (`of`): #KnowWhatGuestyMeans. There a line may stand for an
   entity, which it references:   booked through @Airbnb: ... airbnb* ...
   The code says which kind of line it looks in, and never which entities there are. */
const phrases = require('./phrases');
const KEY = 'KnowWhatOtherServicesMean';
const MEANS = { live: 'a listing is live', off: 'a listing is off', never: 'a listing was never there', stop: 'write to me no more', small: 'a small version', credit: 'out of credit', busy: 'asked too often' };
const MAY = { way: 'how a model is run' };      // a line the intent may go without: nothing is taken to mean it then, and nothing goes wrong
const skill = require('./skills').reads({ [KEY]: { lines: Object.fromEntries(Object.values(MEANS).map(k => [k, ''])) } });
let read = { said: '', at: new Map() };
/** Do these words mean that? `whole`: nothing else is said beside it @param {keyof typeof MEANS | keyof typeof MAY} what @param {string} text @param {boolean} [whole] */
function means(what, text, whole = false) {
  const said = skill.has(KEY) ? skill(KEY) : '', key = what + (whole ? ':whole' : '');
  if (said !== read.said) read = { said, at: new Map() };
  if (!read.at.has(key)) read.at.set(key, phrases.pattern(phrases.listOf(said && skill.line(KEY, { ...MEANS, ...MAY }[what])), whole ? 'whole' : 'any'));
  const re = read.at.get(key); return !!re && re.test(phrases.flat(text));
}
/**
 * The words of one service, from the skill that has them. `means`: what the code calls a meaning, and the name of its line; `which`: what it calls a kind of
 * entity, and the words the lines of that kind begin with. A phrase of these lines is all that is said; three dots in it stand for more.
 * @param {string} key @param {{ means: Record<string, string>, which: Record<string, string> }} says @param {() => { words: string, refs: Record<string, any[]> }} [test] what a test reads, which has no ledger
 */
function of(key, { means: lines, which: kinds }, test) {
  const words = require('./skills').reads({ [key]: { lines: Object.fromEntries(Object.values(lines).map(n => [n, ''])), kinds: Object.values(kinds) } });
  if (test && /\.test\.js$/.test(process.argv[1] || '')) { const t = test(); require('./skills').put(key, t.words, t.refs); }
  const whole = line => phrases.pattern(phrases.listOf(line), 'whole'), flat = t => phrases.flat(t).replace(/[^\p{L}\p{N}']+/gu, ' ').trim() + ' ';
  /** @type {{ said: any, at: Map<string, any> }} */ let kept = { said: null, at: new Map() };
  const at = (what, make) => { const now = words.held(key); if (now !== kept.said) kept = { said: now, at: new Map() }; if (!kept.at.has(what)) kept.at.set(what, make()); return kept.at.get(what); };
  return {
    /** do these words mean that? @param {string} what @param {any} text */
    means: (what, text) => { const re = at('.' + what, () => whole(words.line(key, lines[what]))); return !!re && re.test(flat(String(text ?? ''))); },
    /** the entity of that kind these words stand for, { id, name, born }, by its line or by what it is called itself; null where they stand for none @param {string} kind @param {any} text */
    which(kind, text) {
      const said = flat(String(text ?? '')); if (said === ' ') return null;
      const list = at('@' + kind, () => { const all = words.entities(key).filter(l => l.kind === kinds[kind]); if (!all.length) throw new Error('what #' + key + ' says is not read yet'); return all.map(l => ({ id: l.id, name: l.name, born: l.born, re: whole(l.words), own: flat(l.name) })); });
      return list.find(l => l.re && l.re.test(said)) || list.find(l => l.own === said) || null;
    },
  };
}
module.exports = { means, of, KEY };
