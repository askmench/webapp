// @ts-check
// What the server says in its own words, as users on the ledger (see words.js).
//
// The rule (Shervin, 3 and 8 December): the site invents no names. A text the server writes itself, a refusal, a note
// under a report, a line of an email, is a user on the ledger like every text of the page: born with that text as its
// name, written as @Shervin, listed under @Words by the part of the site that says it. Rename it there and the server
// says the new words, with no deploy.
//
//     throw new Say(Sx('SayEnterAName', "Enter a name"));
//     throw new Say(Sx('SayIsTakenChooseAnotherHandle2qkz', "@{} is taken. Choose another handle", handle));
//
// The first argument is the handle the text's user was born with, made from the text (words.handleOf), so the same
// text is the same user wherever it is written, in the page or here. {} is where a value goes; the values follow, in
// order. Nobody writes these calls by hand: write the refusal plainly and run `node tools/words.js --write`, or write
// Sx('', "…") and run `node tools/words.js --fix`, which gives the call its handle.
//
// The server reads the ledger for the texts that were renamed (server.js, saidNow) and tells this file, whenever the
// ledger moves. Until it has, and for every text nobody renamed, a text is said as the source has it. A call must be
// made when the text is needed, not once when a file is loaded: a text kept in a table from the start would never
// follow the ledger. tools/words.js says so when it finds one.
'use strict';

let SAID = Object.create(null);                               // the handle of a text's user → what it says now, for the texts that were renamed

// The text as the ledger has it today, its values where its {} stand. A value with no place left is left out, and a
// place with no value stays empty, as on the page.
/**
 * @param {string} handle the handle of the text's user on the ledger ('' until tools/words.js --fix has named it)
 * @param {string} text the text as the source has it, each {} a place for a value
 * @param {...any} values what stands in the places, in their order
 * @returns {string}
 */
function Sx(handle, text, ...values) {
  const now = SAID[handle], name = typeof now === 'string' && now ? now : String(text);
  let i = 0;
  return name.indexOf('{}') < 0 ? name : name.replace(/\{\}/g, () => i < values.length ? String(values[i++]) : '');
}
// What the ledger says today: { handle: text } for the texts whose user says something else than the source.
Sx.told = said => { const next = Object.create(null); for (const [handle, text] of Object.entries(said || {})) if (typeof text === 'string' && text) next[handle] = text; SAID = next; };
Sx.changed = () => Object.keys(SAID).length;
// A text that must carry something to be of any use (a sign-in code): said as the ledger has it while it still does, and
// as it is written in the source once a renamed text has lost its place for it. Nobody is locked out by a rename.
Sx.carrying = (said, written, ...must) => must.every(m => String(said).includes(String(m))) ? said : written;

module.exports = Sx;
