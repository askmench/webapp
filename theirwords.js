// @ts-check
// https://mench.com/@3900164 Connectors
// What the words of other services mean here, as Mench says it. What Mench is, in full: https://mench.com/about
'use strict';
/* A booking system, an AI maker or somebody on WhatsApp says a thing in words of their own: "NOT_LISTED", "insufficient_quota",
   "STOP". What each means here, one intent says for all, the skill #KnowWhatOtherServicesMean, a line for each meaning. A service
   that begins to say it otherwise is answered by adding its word there, and with no such line nothing is taken to mean it. How a
   phrase is written is in apps/3901966.phrases.js.

   A service that says much in words of its own has a skill to itself (`of`): #KnowWhatGuestyMeans. There a line may stand for an
   entity, which it references:   booked through @Airbnb: ... airbnb* ...
   The code says which kind of line it looks in, and never which entities there are. */
const phrases = require('./apps/3901966.phrases');
const KEY = 'KnowWhatOtherServicesMean';
const MEANS = { live: 'a listing is live', off: 'a listing is off', never: 'a listing was never there', stop: 'write to me no more', small: 'a small version', credit: 'out of credit', busy: 'asked too often', centless: 'a currency has no cents' };
const MAY = { way: 'how a model is run', whole: 'an answer is sent whole or not at all', room: 'less room for an answer than was asked for', used: 'the room for an answer is used up',      // a line the intent may go without: nothing is taken to mean it then, and nothing goes wrong
  unproven: 'an address to send from is not proven', beyond: 'a sign-in does not reach that', over: 'a sign-in is over', stranger: 'an application is not known', back: 'a return address is not known', quoted: 'the mail before begins', person: 'a page asks for a person', five: 'a rating is out of 5', ten: 'a rating is out of 10',
  machine: 'a file is for a machine', others: 'a folder is no reading', gemini: 'an activity is with Gemini', asked: 'an activity is a question', other: 'an activity is no question',
  wanted: 'a booking is asked for', booked: 'a booking is made', dates: 'the dates of a booking change', guests: 'how many guests come changes', status: 'the status of a booking changes', hush: 'no reply is needed', silent: 'a message has no words', robot: 'a machine sent it', program: 'a program wrote a message', hidden: 'a caller hides their number', stands: 'a license stands',
  contested: 'a dispute waits for an answer', weighed: 'a dispute is looked at', upheld: 'a dispute is won', reversed: 'a dispute is lost',
  nobody: 'an address says nothing of whose it is', came: 'a part of an address says how somebody came',
  looks: 'an address only looks for something', deployed: 'a deploy is over', mark: 'a Google event is a mark of its own', written: 'a Google calendar can be written to', finished: 'a task is finished', dropped: 'a task is off', begun: 'a task is under way' };
const skill = require('./skills').reads({ [KEY]: { lines: Object.fromEntries(Object.values(MEANS).map(k => [k, ''])) } });
/** In a test, which has no database, the words of a skill stand in as they were on the day each was written @param {string} key @param {() => { words: string, refs?: Record<string, any[]> }} [words] where a file of its own has them */
const stand = (key, words = () => require('./theirwords.test.json')[key]) => { const t = /\.test\.js$/.test(process.argv[1] || '') ? words() : null; if (t) require('./skills').put(key, t.words, t.refs, true); };
stand(KEY);
let read = { said: '', at: new Map() };
/** Do these words mean that? `whole`: nothing else is said beside it @param {keyof typeof MEANS | keyof typeof MAY} what @param {string} text @param {boolean} [whole] */
function means(what, text, whole = false) {
  const said = skill.has(KEY) ? skill(KEY) : '', key = what + (whole ? ':whole' : '');
  if (said !== read.said) read = { said, at: new Map() };
  if (!read.at.has(key)) read.at.set(key, phrases.pattern(phrases.listOf(said && skill.line(KEY, { ...MEANS, ...MAY }[what])), whole ? 'whole' : 'any'));
  const re = read.at.get(key); return !!re && re.test(phrases.flat(text));
}
/** Waits until something is there, asking for it again and again: ten seconds at the most, and never a second time where it did not come @param {{ has: () => boolean, ask: () => Promise<any>, rest?: () => Promise<any>, most?: number }} of */
const comes = ({ has, ask, rest = () => new Promise(r => { setTimeout(r, 250); }), most = 40 }) => { let left = most; return async () => { while (!has() && left-- > 0) { await ask().catch(() => {}); if (!has()) await rest(); } }; };
/** Waits for the words, which are still on their way while a server starts: for what is made of them once and kept (made without them, every connector that asks by sending something would be refused until it is made anew) */
const come = comes({ has: () => skill.has(KEY), ask: async () => require('./skills').again() });
/** Does the skill have that line? For what is safer left alone where nothing is said of it @param {keyof typeof MEANS | keyof typeof MAY} what */
const says = what => skill.has(KEY) && !!skill.line(KEY, { ...MEANS, ...MAY }[what]);
/** The phrases of a line as they are written, for what reads them where this file is not (a browser) @param {keyof typeof MEANS | keyof typeof MAY} what @returns {string[]} */
const wordsOf = what => skill.has(KEY) ? phrases.listOf(skill.line(KEY, { ...MEANS, ...MAY }[what])) : [];
/** Which meaning the line of that name says, '' where the skill has none of that name (apps/7722704.set.js) @param {string} name @returns {any} */
const keyOf = name => (Object.entries({ ...MEANS, ...MAY }).find(([, n]) => n === name) || [''])[0];
/**
 * The words of one service, or of one thing, from the skill that has them. `means`: what the code calls a meaning, and the name of its line; `which`: what it
 * calls a kind of entity, and the words the lines of that kind begin with; `may`: a meaning the skill may go without, with nothing taken to mean it then. A phrase
 * of these lines is all that is said; three dots in it stand for more.
 * @param {string} key @param {{ means?: Record<string, string>, may?: Record<string, string>, which: Record<string, string> }} says @param {() => { words: string, refs?: Record<string, any[]> }} [test] what a test reads, where a file of its own has it
 */
function of(key, { means: must = {}, may = {}, which: kinds }, test) {
  const lines = { ...must, ...may };
  const words = require('./skills').reads({ [key]: { lines: Object.fromEntries(Object.values(must).map(n => [n, ''])), kinds: Object.values(kinds) } });
  stand(key, test);
  const whole = line => phrases.pattern(phrases.listOf(line), 'whole'), flat = t => phrases.flat(t).replace(/[^\p{L}\p{N}']+/gu, ' ').trim() + ' ', textOf = v => flat(String(v ?? ''));
  /** @type {{ said: any, at: Map<string, any> }} */ let kept = { said: null, at: new Map() };
  const at = (what, make) => { const now = words.held(key); if (now !== kept.said) kept = { said: now, at: new Map() }; if (!kept.at.has(what)) kept.at.set(what, make()); return kept.at.get(what); };
  /** the lines of one kind, in their order: [{ id, name, born, words }], each with the entity it stands for @param {string} kind @returns {any[]} */
  const all = kind => at('@' + kind, () => { const list = words.entities(key).filter(l => l.kind === kinds[kind]); if (!list.length) throw new Error('what #' + key + ' says is not read yet'); return list.map(l => ({ id: l.id, name: l.name, born: l.born, words: l.words, re: whole(l.words), own: flat(l.name) })); });
  const its = who => l => l.id === Number(who) || l.born === String(who).toLowerCase();      // an entity by its id, or by the handle it was born with
  return {
    all,
    /** do these words mean that? @param {string} what @param {any} text */
    means: (what, text) => { const re = at('.' + what, () => whole(words.line(key, lines[what]))); return !!re && re.test(textOf(text)); },
    /** a text without the words of that line @param {string} what @param {any} text */
    without: (what, text) => { const re = at('-' + what, () => phrases.pattern(phrases.listOf(words.line(key, lines[what])), 'any')); return re ? textOf(text).replace(new RegExp(re.source, 'gu'), ' ') : textOf(text); },
    /** the entity of that kind these words stand for, { id, name, born }, by its line or by what it is called itself; null where they stand for none @param {string} kind @param {any} text */
    which(kind, text) {
      const said = textOf(text); if (said === ' ') return null;
      const list = all(kind); return list.find(l => l.re && l.re.test(said)) || list.find(l => l.own === said) || null;
    },
    /** does the line of that kind for this entity have these words? @param {string} kind @param {string | number} who @param {any} text */
    is: (kind, who, text) => { const said = textOf(text); return all(kind).some(l => its(who)(l) && !!l.re && l.re.test(said)); },
    /** which phrase of the line of that kind for this entity these words are, counted from its first; -1 where they are none of them @param {string} kind @param {string | number} who @param {any} text @returns {number} */
    place: (kind, who, text) => { const l = all(kind).find(its(who)), said = textOf(text); return l ? phrases.listOf(l.words).findIndex(p => { const re = whole(p); return !!re && re.test(said); }) : -1; },
    /** what the line of that kind says for this entity, as it is written: '' where there is none @param {string} kind @param {string | number} who */
    said: (kind, who) => (all(kind).find(its(who)) || { words: '' }).words
  };
}
module.exports = { means, come, comes, says, wordsOf, keyOf, of, stand, KEY };
