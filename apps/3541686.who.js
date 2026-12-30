// @ts-check
// App 3541686 on mench.com: Messages (@Messages). Who writes or calls at a number answered on Mench, and how much of their stay they may be told.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A number is a way to reach a person, never the person. What somebody may be told goes by what is known of them, in three steps:

     unknown    nobody knows the number, or it is on the bookings of several people and they did not say which of them they are: what anybody may know
     number     the number is a guest's, by what the booking system of the space has of them: which home and which days, and nothing that lets anybody in
     proved     they gave the confirmation code of that booking; from a number nobody knows, the code and the last name on it: all that a guest may be told

   All of it is worked out anew each time, from the conversation itself and from the bookings the connections of the space brought in. Nothing of it is kept, so a booking
   that is called off, or a number that is another guest's by now, counts from the next message on. Whoever stayed is known for @DaysAGuestIsKnownAfterTheirStay days.

   On a call nobody is proved: who calls can be made up, and what is said is heard by whoever holds the phone. What only a guest may know goes to the number by text. */
const N = Number;
const plain = (/** @type {any} */ v) => String(v ?? '').normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase();
/** the words of a name or a message @param {any} v @returns {string[]} */ const wordsOf = v => plain(v).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** what in a message may be the code of a booking: a word with a digit in it, five signs or more, with its marks or without @param {string} text @returns {string[]} */
const codesIn = text => [...new Set((String(text || '').match(/[A-Za-z0-9][A-Za-z0-9-]{3,38}[A-Za-z0-9]/g) || []).filter(w => /\d/.test(w)))].slice(0, 60);
/** do these words hold the last name of a guest? Of one who goes by a single name, or by an initial after it, the first @param {string} guest @param {Set<string>} said */
const lastNameIn = (guest, said) => { const all = wordsOf(guest), last = all.slice(1).filter(w => w.length > 1); return (last.length ? last : all.slice(0, 1)).some(w => said.has(w)); };
/** ...or any part of the name @param {string} guest @param {Set<string>} said */
const nameIn = (guest, said) => wordsOf(guest).some(w => w.length > 1 && said.has(w));
const first = (/** @type {string} */ guest) => String(guest || '').trim().split(/\s+/)[0] || '';

/** @typedef {{ h: string, guest: string, code: string, said: boolean, by: string, in: string, out: string, booked: boolean, phase: string, listing: { h: string, t: string, live: boolean } | null }} Stay */
/**
 * Who it is, from the stays their number and the codes they gave are on (apps/3900176.js, staysBy) and from what they wrote. `called`: the name their service gives them
 * @param {{ stays?: Stay[], said?: string, called?: string }} at
 * @returns {{ step: 'unknown' | 'number' | 'proved', name: string, stays: Stay[], stay: Stay | null, several: string[], other: string, away: boolean }}
 */
function tell({ stays = [], said = '', called = '' }) {
  const words = new Set(wordsOf(said)), live = stays.filter(s => s.listing && s.listing.live), out = { step: /** @type {'unknown'} */ ('unknown'), name: '', stays: [], stay: null, several: [], other: '', away: stays.length > 0 && !live.length };
  // by the code they gave: a booking under their own number, or one whose last name they gave too
  const proved = live.find(s => s.said && (s.by === 'phone' || lastNameIn(s.guest, words)));
  if (proved) return { ...out, step: 'proved', name: proved.guest, stays: live.filter(s => s.by === 'phone' && plain(s.guest) === plain(proved.guest) || s === proved), stay: proved };
  const theirs = live.filter(s => s.by === 'phone'), names = [...new Map(theirs.map(s => [plain(s.guest), s.guest])).values()]; if (!theirs.length) return out;
  const is = names.length === 1 ? names[0] : (one => (one.length === 1 ? one[0] : ''))(names.filter(n => nameIn(n, words)));
  if (!is) return { ...out, several: names.map(first).filter(Boolean) };
  // (the name WhatsApp shows is another one: the number may be somebody else's by now)
  if (called && wordsOf(called).some(w => /\p{L}/u.test(w)) && !nameIn(is, new Set(wordsOf(called))) && !nameIn(is, words)) return { ...out, other: called };
  const own = theirs.filter(s => s.guest === is || plain(s.guest) === plain(is));
  return { ...out, step: 'number', name: is, stays: own, stay: own[0] };
}

/** @param {{ staysBy: (me: { id: number }, at: { phone: string, codes: string[], conns: Set<number> }, wait?: number) => Promise<Stay[] | null>, realPhone: (p: string) => boolean }} has */
module.exports = ({ staysBy, realPhone }) => {
  /* `conns`: the connections of the space the number belongs to: nobody is known by the guests of another. `said`: what they themselves wrote in this conversation. `call`: they are on the phone.
     null while the bookings are still being read: waited for so many milliseconds (`wait`) */
  async function look(/** @type {{ me: { id: number }, conns: Set<number> | null, phone: string, said: string, called?: string, call?: boolean, wait?: number }} */ { me, conns, phone, said, called = '', call = false, wait }) {
    if (!conns || !conns.size) return tell({});
    const stays = await staysBy(me, { phone: realPhone(phone) ? phone : '', codes: call ? [] : codesIn(said), conns }, wait); if (stays === null) return null;
    return tell({ stays, said, called });
  }
  return { look };
};
Object.assign(module.exports, { tell, codesIn, lastNameIn, wordsOf, N });
