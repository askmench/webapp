// Dynamic profiles: whether a value fits its data type. (What the ledger lists is read live, so it is checked against a database, not here.)
'use strict';
const assert = require('assert');
class Say extends Error {}
const { fits, TYPE } = require('./profiles.js')({ q: async () => [], pub: { Say }, seal: { isSealed: () => false }, under: async () => [] });
const good = [[TYPE.url, 'https://mench.com/about'], [TYPE.decimal, '12'], [TYPE.decimal, '-3.5'], [TYPE.percent, '0.25'], [TYPE.percent, '1'], [TYPE.phone, '+1 (604) 555-0100'], [TYPE.date, '2026-12-08'],
  [TYPE.time, '2026-12-08 17:00'], [TYPE.email, 'a@b.co'], [TYPE.text, 'anything at all']];
const bad = [[TYPE.url, 'mench.com'], [TYPE.url, 'javascript:alert(1)'], [TYPE.decimal, 'twelve'], [TYPE.decimal, '1e5x'], [TYPE.percent, '25'], [TYPE.percent, '-0.1'], [TYPE.phone, '555-0100'], [TYPE.phone, '1234567890123456'],
  [TYPE.date, 'next week sometime'], [TYPE.email, 'not an email']];
for (const [t, v] of good) assert.strictEqual(fits(t, v, 'It'), '', v + ' should fit');
for (const [t, v] of bad) assert.ok(/^It is /.test(fits(t, v, 'It')), v + ' should not fit');
console.log((good.length + bad.length) + ' profile checks passed');
