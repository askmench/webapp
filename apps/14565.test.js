// Home, on the server (apps/14565.js): the two links under the left menu of Mench's own home page. No database. Run: node apps/14565.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), born = require('../born'), home = require('./14565'), { remembers } = require('../tools/standin');
let passed = 0; const waiting = [], test = (name, fn) => waiting.push([name, fn]), esc = s => String(s).replace(/</g, '&lt;');

// a Mench that holds the two, or fewer, as `held` says: { id: [the hashtag of today, the title] }
function world(held) {
  const w = { asked: 0 }; born.intentsOf = async () => new Map(Object.entries({ privacypolicy: 7, termsofservice: 8 }).filter(([, id]) => held[id]));
  const { q, wrote } = remembers(async (sql, args) => { w.asked++; w.sql = sql; return Object.keys(held).map(Number).filter(id => JSON.stringify(args).includes(String(id))).reverse().map(id => ({ id, hashtag: held[id][0], title: held[id][1] })); });
  w.home = home({ q, title: 'p.title', open: 'p.open', limits: [5], esc }); w.wrote = wrote;
  return w;
}
const BOTH = { 7: ['PrivacyPolicy', 'Privacy Policy'], 8: ['TermsofService', 'Terms of Service'] };

test('Mench\'s own home page leads to the policy and to the terms, by the title and the address each has today', async () => {
  assert.strictEqual(await world(BOTH).home.law({ home: true }), '<p class="law"><a href="/PrivacyPolicy">Privacy Policy</a><a href="/TermsofService">Terms of Service</a></p>');
  const w = world({ 7: ['WhatWeKeep', 'What <we> keep'], 8: BOTH[8] }); assert.ok((await w.home.law({ home: true })).startsWith('<p class="law"><a href="/WhatWeKeep">What &lt;we> keep</a>')); assert.ok(w.sql.includes('p.open'), 'only what everyone may read');
});
test('no other site has them, and one that is not there is left out', async () => {
  const w = world(BOTH); assert.strictEqual(await w.home.law({ home: false }), ''); assert.strictEqual(w.asked, 0);
  assert.strictEqual(await world({ 8: BOTH[8] }).home.law({ home: true }), '<p class="law"><a href="/TermsofService">Terms of Service</a></p>'); assert.strictEqual(await world({}).home.law({ home: true }), '');
});
test('they are read again once one of them was written, and by nothing else; where one is not there yet, by any intent', async () => {
  const w = world(BOTH), read = async () => { await w.home.law({ home: true }); return w.asked; }; assert.deepStrictEqual([await read(), await read()], [1, 1]); w.wrote(99); assert.strictEqual(await read(), 1); w.wrote(8); assert.strictEqual(await read(), 2);
  const one = world({ 8: BOTH[8] }); await one.home.law({ home: true }); one.wrote(99); await one.home.law({ home: true }); assert.strictEqual(one.asked, 2);
});
test('they are in the page as it is sent, under the menu\'s own buttons, and shown on the home page alone', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), css = read('web/styles.css'); assert.ok(/id="intentbtn"[^>]*><\/a>\{\{law\}\}<\/div>/.test(read('web/index.html'))); assert.ok(/\n\.law \{ display: none; \} body\.at-home \.railkeep \.law \{ display: flex;/.test(css));
});
(async () => { for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } } console.log('home: ' + passed + ' tests passed'); })();
