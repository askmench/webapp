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
const whole = (/** @type {any} */ w) => ({ born: String(w.born), id: String(w.id || ''), hint: some(w.hint) || {}, event: String(w.event || '').slice(0, 60), tries: N(w.tries) || 0, ...(w.gone === true ? { gone: true } : {}), ...(w.beside === true ? { beside: true } : {}) });
/** ...and the calls it says: one, or, of a server from before each was a link of its own, all of a connection in one text. `kinds`: what the code calls a kind, by its number @param {Map<number, string>} kinds @param {any} value */
function heard(kinds, value) {
  const [first, ...lines] = String(value || '').split('\n'), m = /^@(\d+)(?: (.*))?$/.exec(first); let all = m ? [{ ...given(lines), born: kinds.get(N(m[1])), id: m[2] }] : [];
  if (!m) try { const old = JSON.parse(value); if (Array.isArray(old)) all = old; } catch (e) { /* no call */ }
  return all.filter(w => w && w.born).map(whole);
}
module.exports = { said, heard };
