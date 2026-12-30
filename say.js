// @ts-check
// https://mench.com/@3901966 Words
// What the server says in its own words, as entities on Mench (see apps/3901966.js).
//
// The rule: the site invents no names. A text the server writes itself, a refusal, a note under a report, a line of
// an email, is an entity on Mench like every text of the page: born with that text as its name, written by the
// site, listed under @Words by the part of the site that says it. Rename it there and the server says the new words,
// with no deploy.
//
//     throw new Say(Sx('SayEnterAName', "Enter a name"));
//     throw new Say(Sx('SayIsTakenChooseAnotherHandle2qkz', "@{} is taken. Choose another handle", handle));
//
// The first argument is the handle the text's entity was born with, made from the text (words.handleOf), so the same
// text is the same entity wherever it is written, in the page or here. {} is where a value goes; the values follow, in
// order. Nobody writes these calls by hand: write the refusal plainly and run `node tools/words.js --write`, or write
// Sx('', "…") and run `node tools/words.js --fix`, which gives the call its handle.
//
// What Mench calls a thing stands in braces, "Nobody else is in this {space}", and is said as its own entity is called today
// (apps/7780728.js).
//
// The server reads Mench for the texts that were renamed, and for the terms (server.js, saidNow and meantNow), and tells
// this file, whenever Mench moves. Until it has, and for every text nobody renamed, a text is said as the source has it. A call must be
// made when the text is needed, not once when a file is loaded: a text kept in a table from the start would never
// follow Mench. tools/words.js says so when it finds one.
'use strict';

const terms = require('./apps/7780728');

let SAID = Object.create(null);                               // the handle of a text's entity → what it says now, for the texts that were renamed
let MEANT = Object.create(null);                              // what stands in braces → what its entity is called now, for those called something else than the text has it

// The text as Mench has it today, its values where its {} stand. A value with no place left is left out, and a
// place with no value stays empty, as on the page.
/**
 * @param {string} handle the handle of the text's entity on Mench ('' until tools/words.js --fix has named it)
 * @param {string} text the text as the source has it, each {} a place for a value
 * @param {...any} values what stands in the places, in their order
 * @returns {string}
 */
function Sx(handle, text, ...values) {
  const now = SAID[handle], name = terms.fill(typeof now === 'string' && now ? now : String(text), MEANT);
  let i = 0;
  return name.indexOf('{}') < 0 ? name : name.replace(/\{\}/g, () => i < values.length ? String(values[i++]) : '');
}
// What Mench says today: { handle: text } for the texts whose entity says something else than the source.
Sx.told = said => { const next = Object.create(null); for (const [handle, text] of Object.entries(said || {})) if (typeof text === 'string' && text) next[handle] = text; SAID = next; };
Sx.changed = () => Object.keys(SAID).length;
// ...and what the terms are called: { space: 'project' }. Asked with nothing, it says what it was told.
Sx.meant = meant => (meant ? (MEANT = Object.assign(Object.create(null), meant)) : MEANT);
// A text that must carry something to be of any use (a sign-in code): said as Mench has it while it still does, and
// as it is written in the source once a renamed text has lost its place for it. Nobody is locked out by a rename.
Sx.carrying = (said, written, ...must) => must.every(m => String(said).includes(String(m))) ? said : written;

// A text kept in a table: said each time it is read. late(() => Sx(…)) stands wherever a string is put into another or sent
Sx.late = says => ({ toString: says, toJSON: says });

module.exports = Sx;
