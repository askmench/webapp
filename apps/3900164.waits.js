// @ts-check
// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). A call of a connected app that still waits to be read as a server stops, as Mench holds it for the server that follows.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Each is a link of its own, from @PMSCallsWaiting to its connection, a private value. It says what the call is about, by its kind here and its number there, and on a line for each what else is known of it (facts.js):

     @Reservations 66f0a1
     event: reservation.updated
     hint.code: HM2QX

   It stands for as long as one server takes to follow another, which takes it back as it takes it up.

   In the code a call is { born: its kind, id: its number there, hint: what the call itself said, event: what its app calls it, tries: how often it was asked for, gone: it is about something that is no more, beside }. */
const { facts, given } = require('../facts');
const N = Number, some = (/** @type {any} */ hint) => (hint && typeof hint === 'object' && Object.values(hint).some(v => v !== undefined) ? hint : undefined);
/** What the link of a call says. `kind`: the number of its kind @param {number} kind @param {any} w */
const said = (kind, w) => [('@' + kind + ' ' + (w.id || '')).trim(), ...facts({ event: w.event || undefined, tries: w.tries || undefined, gone: w.gone === true || undefined, beside: w.beside === true || undefined, hint: some(w.hint) }, { lines: true })].join('\n');
/** ...and the call it says, or null. `kinds`: what the code calls a kind, by its number @param {Map<number, string>} kinds @param {any} value */
function heard(kinds, value) {
  const [first, ...lines] = String(value || '').split('\n'), m = /^@(\d+)(?: (.*))?$/.exec(first), born = m && kinds.get(N(m[1])); if (!m || !born) return null; const w = given(lines);
  return { born, id: m[2] || '', hint: some(w.hint) || {}, event: String(w.event || '').slice(0, 60), tries: N(w.tries) || 0, ...(w.gone === true ? { gone: true } : {}), ...(w.beside === true ? { beside: true } : {}) };
}
module.exports = { said, heard };
