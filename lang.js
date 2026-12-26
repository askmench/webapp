// Which language a text is written in, worked out here, with no service asked: the two-letter code ("fr", "fa"), or
// null when it cannot be told. It is careful rather than keen: an intent is given a language other than English only when
// there is enough of it to tell and the reading is clear, since a wrong language on an intent is worse than none.
//
// A text in another script (Persian, Chinese, Russian) is told by its letters. A text in Latin letters is told by its
// small words (le, und, que), and needs a few of them, with the detector agreeing. Lines that open with a reference, addresses, code and names after @ or # are not
// read: they say what an intent is wired to, not what language it speaks.
'use strict';

let tiny = null;
try { tiny = require('tinyld'); } catch (e) { /* the detector is not installed: only scripts are told apart */ }

const SCRIPTS = [['arab', /\p{Script=Arabic}/gu], ['han', /\p{Script=Han}/gu], ['kana', /[\p{Script=Hiragana}\p{Script=Katakana}]/gu], ['hang', /\p{Script=Hangul}/gu], ['cyrl', /\p{Script=Cyrillic}/gu],
  ['hebr', /\p{Script=Hebrew}/gu], ['grek', /\p{Script=Greek}/gu], ['thai', /\p{Script=Thai}/gu], ['deva', /\p{Script=Devanagari}/gu], ['latn', /\p{Script=Latin}/gu]];
// the languages each script is used for (the detector's answer is taken only if it is one of them), and the one assumed when the detector has none
const OF = { arab: ['fa', 'ar', 'ur', 'ps', 'ku', 'sd', 'ug'], han: ['zh', 'ja'], kana: ['ja'], hang: ['ko'], cyrl: ['ru', 'uk', 'bg', 'sr', 'be', 'mk', 'kk', 'ky', 'mn', 'tg', 'tt'],
  hebr: ['he', 'yi'], grek: ['el'], thai: ['th'], deva: ['hi', 'mr', 'ne', 'sa'] };
const ELSE = { arab: 'ar', han: 'zh', kana: 'ja', hang: 'ko', cyrl: 'ru', hebr: 'he', grek: 'el', thai: 'th', deva: 'hi' };

// what of a text is read: not code, not a line that opens with a reference, not addresses or names
function prose(text) {
  let fence = false;
  return String(text || '').split('\n').filter(l => { if (/^\s*(```|~~~)/.test(l)) { fence = !fence; return false; } return !fence && !/^\s*[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9]+/.test(l); })
    .join('\n').replace(/https?:\/\/\S+/g, ' ').replace(/\S+@\S+\.\S+/g, ' ').replace(/(^|[^\p{L}\p{N}])[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9]+/gu, '$1 ').replace(/`[^`]*`/g, ' ').slice(0, 4000);
}

// The small words of each language written in Latin letters that can be told, the ones a sentence cannot do without: the skill #TellALanguageByItsSmallWords, a
// line for each, which stands for the language itself (theirwords.js). A language with no line is not told from its words, and its intents are left as they are.
const SMALL = require('./theirwords').of('TellALanguageByItsSmallWords', { which: { in: 'a text is in' } });
// the two-letter code of each language, by the name the standard has for it in English, which is what its entity was born with
const CODES = new Map(), named = new Intl.DisplayNames(['en'], { type: 'language' }), AZ = [...'abcdefghijklmnopqrstuvwxyz'];
for (const a of AZ) for (const b of AZ) { const code = a + b, name = Intl.getCanonicalLocales(code)[0] === code ? named.of(code) : code; if (name && name !== code) CODES.set(name.toLowerCase().replace(/[^a-z]/g, ''), code); }
let read = { of: null, words: [] };
// [[its code, its words]], as the ledger has them now; none while they are not read yet
function wordsNow() {
  let of = null; try { of = SMALL.all('in'); } catch (e) { return []; }
  if (of !== read.of) read = { of, words: of.map(l => [CODES.get(l.born) || '', new Set(l.words.toLowerCase().split(/[,\s]+/).filter(Boolean))]).filter(x => x[0]) };
  return read.words;
}

function detect(text) {
  const t = prose(text), count = {};
  let letters = 0;
  for (const [name, re] of SCRIPTS) { count[name] = (t.match(re) || []).length; letters += count[name]; }
  if (letters < 4) return null;
  const [top] = Object.entries(count).sort((a, b) => b[1] - a[1]);
  let guess = []; try { guess = tiny ? tiny.detectAll(t) : []; } catch (e) { /* read without it */ }
  if (top[0] !== 'latn') {
    if (top[1] < letters * 0.5 || top[1] < 4) return null;                               // a few foreign words inside another script: not told
    if (top[0] === 'han' && count.kana >= 2) return 'ja';                                 // Japanese writes with both
    if (top[0] === 'arab') { if (/[ٹڈڑںے]/.test(t)) return 'ur'; if (/[پچژگکی]/.test(t)) return 'fa'; }      // letters Urdu has and Arabic lacks; then those Persian has
    const fit = guess.find(g => OF[top[0]].includes(g.lang));
    return fit ? fit.lang : ELSE[top[0]];
  }
  if (count.latn < letters * 0.7) return null;
  const words = (t.toLowerCase().match(/\p{L}+/gu) || []);
  if (words.length < 5 || count.latn < 24) return null;                                  // too little to tell one Latin-letter language from another
  const hits = wordsNow().map(([lang, set]) => [lang, words.filter(w => set.has(w)).length]).sort((a, b) => b[1] - a[1]);
  const en = (hits.find(h => h[0] === 'en') || ['', 0])[1], [best = ['', 0], next = ['', 0]] = hits.filter(h => h[0] !== 'en');
  if (en >= best[1]) return en >= 2 ? 'en' : null;
  // clearly not English: enough of another language's small words, and at least twice English's
  if (best[1] < 3 || best[1] < words.length * 0.12 || best[1] < en * 2 + 1) return null;
  // which one: languages that share small words (Spanish and French, Danish and Norwegian) come close, and the detector
  // settles it. Without it, only a language that is alone at the top is told.
  const close = hits.filter(h => h[0] !== 'en' && h[1] >= best[1] * 0.7).map(h => h[0]), named = g => g.lang === 'nb' ? 'no' : g.lang;
  const by = guess.slice(0, 3).map(named).find(l => close.includes(l));
  return by || (!guess.length && best[1] > next[1] ? best[0] : null);
}

module.exports = { detect, prose };
