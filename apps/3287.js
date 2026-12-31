// Which language a text is written in, worked out here, with no service asked: the two-letter code ("fr", "fa"), or
// null when it cannot be told. It is careful rather than keen: an intent is given a language other than English only when
// there is enough of it to tell and the reading is clear, since a wrong language on an intent is worse than none.
//
// A text in another script (Persian, Chinese, Russian) is told by its letters. A text in Latin letters is told by its
// small words (le, und, que), and needs a few of them, with the detector agreeing. Lines that open with a reference, addresses, code and names after @ or # are not
// read: they say what an intent is wired to, not what language it speaks.
//
// What each language is told by, the skill #TellALanguageByItsSmallWords says, a line for each, which stands for the language itself (theirwords.js):
//
//   a text is in @French: le, la, les                 the small words of a language written in Latin letters, the ones a sentence cannot do without
//   the letters are those of @Farsi: Arabic, پ, چ      the letters of another: what Unicode calls them, and those that it alone has of all that are written in the same ones.
//                                                     The first line of each kind of letters is the language such a text is taken to be in when nothing else tells
//
// A language with no line is not told, and its intents are left as they are. The code of each is the one Mench lists it with, under @Languages: whoever asks has that list (publish.js, tongue).
'use strict';

let tiny = null;
try { tiny = require('tinyld'); } catch (e) { /* the detector is not installed: only letters and small words are gone by */ }

const SAID = require('../theirwords').of('TellALanguageByItsSmallWords', { which: { in: 'a text is in', letters: 'the letters are those of' } });

// what of a text is read: not code, not a line that opens with a reference, not addresses or names
function prose(text) {
  let fence = false;
  return String(text || '').split('\n').filter(l => { if (/^\s*(```|~~~)/.test(l)) { fence = !fence; return false; } return !fence && !/^\s*[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9]+/.test(l); })
    .join('\n').replace(/https?:\/\/\S+/g, ' ').replace(/\S+@\S+\.\S+/g, ' ').replace(/(^|[^\p{L}\p{N}])[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9]+/gu, '$1 ').replace(/`[^`]*`/g, ' ').slice(0, 4000);
}

const said = w => w.split(',').map(x => x.trim()).filter(Boolean), many = (t, re) => (re ? t.match(re) || [] : []).length;
// a pattern of these: a letter as it is, and the name of a kind of letters for all of that kind. None that Unicode does not know
const lettersOf = list => { const known = list.filter(x => { if ([...x].length === 1) return true; try { return !!new RegExp('\\p{Script=' + x + '}', 'u'); } catch (e) { return false; } });
  return known.length ? new RegExp('[' + known.map(x => ([...x].length === 1 ? '\\u{' + x.codePointAt(0).toString(16) + '}' : '\\p{Script=' + x + '}')).join('') + ']', 'gu') : null; };
let read = { of: [], small: [], groups: [] };
// { small: [{ id, set }], groups: [{ re, of: [{ id, own, two }] }] }, as Mench has them now: languages that share their letters stand in one group. Nothing while they are not read yet
function now() {
  let of; try { of = [SAID.all('in'), SAID.all('letters')]; } catch (e) { return { small: [], groups: [] }; }
  if (of[0] === read.of[0] && of[1] === read.of[1]) return read;
  const groups = [], one = x => [...x].length === 1;
  for (const l of of[1]) { const names = said(l.words).filter(x => !one(x)), at = groups.find(g => names.some(n => g.names.has(n))) || groups[groups.push({ names: new Set(), of: [] }) - 1]; names.forEach(n => at.names.add(n)); at.of.push({ id: l.id, names, letters: said(l.words).filter(one) }); }
  for (const g of groups) { g.re = lettersOf([...g.names]); for (const l of g.of) { l.own = lettersOf(l.letters); l.two = lettersOf(l.names.filter(n => !g.of.some(x => x !== l && x.names.includes(n)))); } }
  return (read = { of, small: of[0].map(l => ({ id: l.id, set: new Set(l.words.toLowerCase().split(/[,\s]+/).filter(Boolean)) })), groups });
}

/** @param {string} text @param {Map<number, string>} codes the code of each language, by its number on Mench */
function detect(text, codes) {
  const t = prose(text), letters = many(t, /[\p{L}\p{M}]/gu), latin = many(t, /\p{Script=Latin}/gu), { small, groups } = now(), code = l => codes.get(l.id) || '';
  if (letters < 4) return null;
  let guess = []; try { guess = tiny ? tiny.detectAll(t).map(g => (g.lang === 'nb' ? 'no' : g.lang)) : []; } catch (e) { /* read without it */ }
  const [top] = groups.map(g => ({ of: g.of.filter(code), n: many(t, g.re) })).filter(g => g.of.length).sort((a, b) => b.n - a.n);
  if (top && top.n > latin) {
    if (top.n < letters * 0.5 || top.n < 4) return null;                                 // a few foreign words inside another script: not told
    const own = top.of.find(l => many(t, l.own) || many(t, l.two) > 1);                  // a letter it alone has; or two of a kind of letters that only it is written in, as Japanese writes with those of Chinese and its own
    return own ? code(own) : guess.find(g => top.of.some(l => code(l) === g)) || code(top.of[0]);
  }
  if (latin < letters * 0.7) return null;
  const words = (t.toLowerCase().match(/\p{L}+/gu) || []);
  if (words.length < 5 || latin < 24) return null;                                  // too little to tell one Latin-letter language from another
  const hits = small.filter(code).map(l => [code(l), words.filter(w => l.set.has(w)).length]).sort((a, b) => b[1] - a[1]);
  const en = (hits.find(h => h[0] === 'en') || ['', 0])[1], [best = ['', 0], next = ['', 0]] = hits.filter(h => h[0] !== 'en');
  if (en >= best[1]) return en >= 2 ? 'en' : null;
  // clearly not English: enough of another language's small words, and at least twice English's
  if (best[1] < 3 || best[1] < words.length * 0.12 || best[1] < en * 2 + 1) return null;
  // which one: languages that share small words (Spanish and French, Danish and Norwegian) come close, and the detector
  // settles it. Without it, only a language that is alone at the top is told.
  const close = hits.filter(h => h[0] !== 'en' && h[1] >= best[1] * 0.7).map(h => h[0]), by = guess.slice(0, 3).find(l => close.includes(l));
  return by || (!guess.length && best[1] > next[1] ? best[0] : null);
}

module.exports = { detect, prose };
