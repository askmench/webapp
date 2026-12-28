// Tests for apps/3900164.turns.js: when each kind of a connection is next read whole. Run: node apps/3900164.turns.test.js
'use strict';
const assert = require('assert'), test = require('node:test'), turns = require('./3900164.turns');
const MIN = 60000, HOUR = 60;
/** a server that starts at `t`, with what the one before it handed on */
const server = (w, ended = new Map()) => turns({ grace: () => 10 * MIN, now: () => w.t, ended });
/** the minutes of one day at which this kind is begun, looked at once a minute @param {any} s @param {any} w */
const day = (s, w, conn, pace, minutes = 24 * HOUR) => { const at = []; for (let i = 0; i < minutes; i++, w.t += MIN) if (s.due(conn, 'PMSBlocks', pace)) { s.begins(conn, 'PMSBlocks'); s.ends(conn, 'PMSBlocks', w.t); at.push(i); } return at; };
const START = Date.UTC(2026, 11, 28);

test('a kind is read once in each turn, and two connections do not come due in the same minute', () => {
  const w = { t: START }, a = day(server(w), w, 3900300, HOUR), v = { t: START }, b = day(server(v), v, 3900307, HOUR); assert.strictEqual(a.length, 24); assert.strictEqual(b.length, 24);
  assert.ok(a.every((x, i) => !i || x - a[i - 1] === HOUR)); assert.notStrictEqual(a[0], b[0]);
});
test('however often the site is updated, what was read is not read again, and nothing is left out', () => {
  let ended = new Map(), s; const w = { t: START }, read = [];
  for (let i = 0; i < 6 * HOUR; i++, w.t += MIN) { if (i % 7 === 0) s = server(w, ended = new Map(JSON.parse(JSON.stringify([...ended])))); if (s.due(3900300, 'PMSBlocks', HOUR)) { s.begins(3900300, 'PMSBlocks'); s.ends(3900300, 'PMSBlocks', w.t); read.push(i); } }
  assert.strictEqual(read.length, 6, 'once an hour, with a new server every seven minutes'); assert.ok(read.every((x, i) => !i || x - read[i - 1] === HOUR));
});
test('what was begun and cut short is read again, and so is what no server had the time for', () => {
  const w = { t: START }, ended = new Map(), a = server(w, ended); while (!a.due(7, 'Guests', HOUR)) w.t += MIN; a.begins(7, 'Guests'); assert.strictEqual(a.due(7, 'Guests', HOUR), false, 'under way');
  ended.set('7:Guests', w.t - 61 * MIN); w.t += MIN; assert.strictEqual(server(w, new Map(ended)).due(7, 'Guests', HOUR), true, 'its reading was cut short');
  w.t += 40 * MIN; assert.strictEqual(server(w, new Map(ended)).due(7, 'Guests', HOUR), true, 'and its turn came long before this server did');
  assert.strictEqual(server(w).due(7, 'Guests', HOUR), false, 'one that knows of nothing waits for the next turn, but for the ten minutes before its start');
});
test('a pace that is changed on Mench holds from then on', () => {
  const w = { t: START }, s = server(w); while (!s.due(7, 'Guests', HOUR)) w.t += MIN; s.begins(7, 'Guests'); let n = 0; for (; !s.due(7, 'Guests', 2 * HOUR); w.t += MIN) assert.ok(++n <= 2 * HOUR, 'a longer one is due within its two hours');
  s.begins(7, 'Guests'); n = 0; for (; !s.due(7, 'Guests', 30); w.t += MIN) assert.ok(++n <= 30, 'and a shorter one within its half');
});
