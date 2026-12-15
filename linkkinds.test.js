// Every link type sits under one of the four kinds of link (Shervin, 10 December, 12:27 pm: "all the link types should
// strictly fall between one of the four categories and nothing else"). A type the registry writes under
// @HiddenTransaction is a link type, so it must also be under @Follows, @Views, @Mentions or @PostLinks (born @Ideas),
// in its own entry or in the registry's placements, or Stats counts its links as "Link types with no kind".
// Run: node linkkinds.test.js
'use strict';
const assert = require('assert');
const reg = require('./registry');

const KINDS = new Set(['follows', 'views', 'mentions', 'ideas', 'postlinks', '32292', '31777', '13550', '4486']);
const nameOf = u => String(Array.isArray(u) ? u[0] : u).toLowerCase();
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

test('every hidden link type the registry writes is under one of the four kinds', () => {
  const placed = new Map();
  for (const [list, user] of reg.PLACE) { const k = String(user).toLowerCase(); if (!placed.has(k)) placed.set(k, new Set()); placed.get(k).add(String(list).toLowerCase()); }
  const loose = reg.WANT.filter(w => (w.under || []).some(u => nameOf(u) === 'hiddentransaction'))
    .filter(w => !(w.under || []).some(u => KINDS.has(nameOf(u))) && ![...(placed.get(w.handle.toLowerCase()) || [])].some(l => KINDS.has(l)))
    .map(w => '@' + w.handle);
  assert.deepStrictEqual(loose, [], 'put each under the kind its links are: ' + loose.join(', '));
});
test('the four that were not are placed now, the last-message type kept private as well', () => {
  const has = (list, user) => reg.PLACE.some(([l, u]) => l === list && u === user);
  assert.ok(has('Follows', 'Draft') && !has('Follows', 'Passkey') && has('Views', 'LoopRun') && has('Ideas', 'PMSLastMessageAt'));
  assert.ok(has('HiddenTransaction', 'PMSLastMessageAt'));
});
console.log(passed + ' link kind tests passed');
