// Tests for apps/3900164.turns.js: when each kind of a connection is next read whole. Run: node apps/3900164.turns.test.js
'use strict';
const assert = require('assert'), test = require('node:test'), turns = require('./3900164.turns');
const MIN = 60000, HOUR = 60;
/** a server that starts at `t`, on a Mench that says when each kind was last read whole */
const server = (w, read = new Map()) => { const s = turns({ grace: () => 10 * MIN, now: () => w.t }); return { begins: s.begins, ends: (conn, kind, from) => read.set(conn + ':' + kind, from), due: (conn, kind, pace) => s.due(conn, kind, pace, read.get(conn + ':' + kind)) }; };
/** the minutes of one day at which this kind is begun, looked at once a minute @param {any} s @param {any} w */
const day = (s, w, conn, pace, minutes = 24 * HOUR) => { const at = []; for (let i = 0; i < minutes; i++, w.t += MIN) if (s.due(conn, 'PMSBlocks', pace)) { s.begins(conn, 'PMSBlocks'); s.ends(conn, 'PMSBlocks', w.t); at.push(i); } return at; };
const START = Date.UTC(2026, 11, 28);

test('a kind is read once in each turn, and two connections do not come due in the same minute', () => {
  const w = { t: START }, a = day(server(w), w, 3900300, HOUR), v = { t: START }, b = day(server(v), v, 3900307, HOUR); assert.strictEqual(a.length, 24); assert.strictEqual(b.length, 24);
  assert.ok(a.every((x, i) => !i || x - a[i - 1] === HOUR)); assert.notStrictEqual(a[0], b[0]);
});
test('however often the site is updated, what was read is not read again, and nothing is left out', () => {
  const mench = new Map(), w = { t: START }, read = []; let s;
  for (let i = 0; i < 6 * HOUR; i++, w.t += MIN) { if (i % 7 === 0) s = server(w, mench); if (s.due(3900300, 'PMSBlocks', HOUR)) { s.begins(3900300, 'PMSBlocks'); s.ends(3900300, 'PMSBlocks', w.t); read.push(i); } }
  assert.strictEqual(read.length, 6, 'once an hour, with a new server every seven minutes'); assert.ok(read.every((x, i) => !i || x - read[i - 1] === HOUR));
});
test('two servers side by side, as at every update of the site: what the one has read since the other last looked, the other leaves alone', () => {
  const w = { t: START }, mench = new Map(), a = server(w, mench), b = server(w, mench); for (; !a.due(7, 'Guests', HOUR); w.t += MIN) b.due(7, 'Guests', HOUR);      // both look once a minute, until its turn comes
  a.begins(7, 'Guests'); a.ends(7, 'Guests', w.t); w.t += MIN / 2; assert.strictEqual(b.due(7, 'Guests', HOUR), false); w.t += HOUR * MIN; assert.strictEqual(b.due(7, 'Guests', HOUR), true, 'and its next turn is anybody\'s');
});
test('what was begun and cut short is read again, and so is what no server had the time for', () => {
  const w = { t: START }, mench = new Map(), a = server(w, mench); while (!a.due(7, 'Guests', HOUR)) w.t += MIN; a.begins(7, 'Guests'); assert.strictEqual(a.due(7, 'Guests', HOUR), false, 'under way');
  mench.set('7:Guests', w.t - 61 * MIN); w.t += MIN; assert.strictEqual(server(w, mench).due(7, 'Guests', HOUR), true, 'its reading was cut short');
  w.t += 40 * MIN; assert.strictEqual(server(w, mench).due(7, 'Guests', HOUR), true, 'and its turn came long before this server did');
  assert.strictEqual(server(w).due(7, 'Guests', HOUR), false, 'one that knows of nothing waits for the next turn, but for the ten minutes before its start');
});
test('a reading that came to nothing is due again once it is said so, whether or not its kind was ever read whole', () => {
  const w = { t: START }, s = turns({ grace: () => 10 * MIN, now: () => w.t }); while (!s.due(7, 'PMSEmails', 6 * HOUR)) w.t += MIN; s.begins(7, 'PhoneBook');
  s.begins(7, 'PMSEmails'); w.t += 5 * MIN; assert.strictEqual(s.due(7, 'PMSEmails', 6 * HOUR), false, 'begun, and not read again before its next turn'); s.again(7, 'PMSEmails'); assert.strictEqual(s.due(7, 'PMSEmails', 6 * HOUR), true, 'never read whole: due');
  assert.strictEqual(s.due(7, 'PMSEmails', 6 * HOUR), true, 'and it stays due until a reading begins'); s.begins(7, 'PMSEmails'); assert.strictEqual(s.due(7, 'PMSEmails', 6 * HOUR), false);
  s.again(7, 'PMSEmails'); assert.strictEqual(s.due(7, 'PMSEmails', 6 * HOUR, w.t - 7 * HOUR * MIN), true, 'read whole a turn ago: due'); assert.strictEqual(s.due(7, 'PhoneBook', 6 * HOUR), false, 'and no other kind is');
});
test('a pace that is changed on Mench holds from then on', () => {
  const w = { t: START }, s = server(w); while (!s.due(7, 'Guests', HOUR)) w.t += MIN; s.begins(7, 'Guests'); let n = 0; for (; !s.due(7, 'Guests', 2 * HOUR); w.t += MIN) assert.ok(++n <= 2 * HOUR, 'a longer one is due within its two hours');
  s.begins(7, 'Guests'); n = 0; for (; !s.due(7, 'Guests', 30); w.t += MIN) assert.ok(++n <= 30, 'and a shorter one within its half');
});
