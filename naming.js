// @ts-check
// The hashtag of a note, made from its own title by fixed rules: no AI, no tokens. What Mench is, in full: https://mench.com/about
'use strict';
/* Shervin, 10 December 2026: "use simple logic to detect the hashtag from the title text". One way of naming for every note
   (the first press of Publish, a note published with no hashtag, an AI's answer), so the same intent comes out under the same
   name: the title's own words in its own order, each with a capital, up to 40 characters of whole words.

   Which words count for nothing is no list of this file: the skill #NameANoteFromItsTitle says them, a line for each kind, and
   whoever may change that note changes every name made from then on (22 December 2026).
     leave out     the small words that only hold a sentence together
     pass over     what a title opens with before it says what it wants: "Can you give me a timeline" is Timeline…
     stop before   where a title goes on to a second thought: "…in the world, and which ones do you think" ends at World
     say little    words too common to tell what a whole note is about (wordsOf)
     any other     an opening said in one word: "find: anyone know" makes "Anyone know a reliable cleaner" FindReliableCleaner
   In a phrase a/b is either word, [a] a word that may be missing, and ... a few words of any kind. */
const KEY = 'NameANoteFromItsTitle', OWN = ['leave out', 'pass over', 'stop before', 'say little'], MOST = 40;
const skill = require('./skills').reads({ [KEY]: { lines: Object.fromEntries(OWN.map(k => [k, ''])) } });

const GAP = '[\\s,:;.!?()–—-]+', listOf = s => String(s || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
const either = w => '(?:' + w.split('/').map(x => x.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')).join('|') + ')' + GAP;
const phrase = p => p.split(/\s+/).map(w => w === '...' ? '(?:\\S+\\s+){0,14}?' : /^\[.+\]$/.test(w) ? '(?:' + either(w.slice(1, -1)) + ')?' : either(w)).join('');
const opening = list => list.length ? new RegExp('^(?:' + list.map(phrase).join('|') + ')') : null;
let read = { said: '', small: new Set(), little: new Set(), stop: /** @type {RegExp | null} */ (null), opens: /** @type {[RegExp | null, string][]} */ ([]) };
// the lists as the ledger has them now, made into patterns once for each change of the note; with no such note every word counts
function lists() {
  const said = skill.has(KEY) ? skill(KEY) : '';
  if (said === read.said) return read;
  const lines = skill.entries(KEY), of = k => listOf((lines.get(k) || {}).words);
  read = { said, small: new Set(of('leave out')), little: new Set(of('say little')), stop: opening(of('stop before')),
    opens: [...[...lines.keys()].filter(k => !OWN.includes(k)).map(k => /** @type {[RegExp | null, string]} */ ([opening(of(k)), k])), [opening(of('pass over')), '']] };
  return read;
}
// no addresses and no references, which say who is asked and not what
const bare = t => String(t || '').replace(/https?:\/\/\S+/g, ' ').replace(/(^|[^A-Za-z0-9])[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9]+/g, '$1 ');
const joined = (tag, w) => { const next = tag + w[0].toUpperCase() + w.slice(1); return next.length > MOST ? '' : next; };

/** The hashtag a title makes, '' where it holds nothing to name it by @param {string} title */
function titleTag(title) {
  const { small, stop, opens } = lists();
  let t = bare(String(title || '').normalize('NFKD').replace(/[̀-ͯ]/g, '')).replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();      // café is cafe
  for (let turn = 0; turn < 5; turn++) {                    // "Hi all, does anyone know…": the greeting, then the asking
    const low = t.toLowerCase() + ' ', hit = opens.map(([re, say]) => ({ m: re && re.exec(low), say })).find(x => x.m), rest = hit && hit.m ? t.slice(hit.m[0].length) : '';
    if (!hit || !/[A-Za-z0-9]{2}/.test(rest)) break;
    t = (hit.say ? hit.say + ' ' : '') + rest;
    if (hit.say) break;
  }
  t = t.replace(/'s\b/gi, '').replace(/'/g, '').replace(/([A-Za-z0-9])-([A-Za-z0-9])/g, (m, a, b) => a + b.toUpperCase());
  const low = t.toLowerCase() + ' ';
  let tag = '', n = 0, end = 0;
  for (const { 0: w, index } of t.matchAll(/[A-Za-z0-9]+/g)) {
    if (n > 2 && ((stop && stop.test(low.slice(index))) || /[.?!;:]\s/.test(t.slice(end, index)))) break;      // three words, and here a second thought or a second sentence begins
    end = index + w.length;
    if (small.has(w.toLowerCase())) continue;
    const next = joined(tag, w); if (!next) break;
    tag = next; n++;
  }
  return tag.length >= 3 && /[A-Za-z]/.test(tag) ? tag : '';
}
// The three words a whole note keeps coming back to, in the order it first uses them: what names a note whose title does not
// (a picture, words in another alphabet), and what finds the sources and notes an AI may refer to
function wordsOf(text, title) {
  const { little } = lists();
  const own = t => (bare(t).match(/[A-Za-z][A-Za-z0-9']{2,}/g) || []).map(w => w.replace(/'s$|'/g, '')).filter(w => w.length > 2 && !little.has(w.toLowerCase()));
  // one word in its forms (train, trained, training) is one word here; it is written as the note writes it most
  const stem = w => { let k = w.toLowerCase(); if (k.length > 5 && k.endsWith('ing')) k = k.slice(0, -3); else if (k.length > 4 && k.endsWith('ed')) k = k.slice(0, -2); else if (k.endsWith('ies')) k = k.slice(0, -3) + 'y'; else if (k.length > 3 && k.endsWith('s') && !k.endsWith('ss')) k = k.slice(0, -1); return k.replace(/e$/, ''); };
  const score = new Map(), first = new Map(), forms = new Map();
  let at = 0;
  const count = (w, weight) => { const k = stem(w); score.set(k, (score.get(k) || 0) + weight); if (!first.has(k)) { first.set(k, at++); forms.set(k, new Map()); } const f = forms.get(k), low = w.toLowerCase(); f.set(low, (f.get(low) || 0) + 1); };
  for (const w of own(title)) count(w, 3);
  for (const w of own(String(text || '').split('\n').slice(1).join('\n').slice(0, 6000))) count(w, 1);
  const top = [...score.keys()].sort((a, b) => score.get(b) - score.get(a) || first.get(a) - first.get(b)).slice(0, 3).sort((a, b) => first.get(a) - first.get(b));
  return top.map(k => [...forms.get(k).entries()].sort((a, b) => b[1] - a[1])[0][0]);
}
/** What a note is named by: { words, tag } ('' where neither its title nor its words give one) @param {string} text @param {string} title */
function nameOf(text, title) {
  const words = wordsOf(text, title);
  let tag = titleTag(title);
  if (!tag) for (const w of words) { const next = joined(tag, w); if (!next) break; tag = next; }
  return { words, tag: tag.length >= 3 ? tag : '' };
}
module.exports = { titleTag, wordsOf, nameOf, KEY };
