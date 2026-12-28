// Connectors, the window that connects an app (apps/3900164.page.window.js): what a connection may do there as one choice, and which choice a connection stands at. Run: node apps/3900164.page.window.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), src = require('fs').readFileSync(require('path').join(__dirname, '3900164.page.window.js'), 'utf8');
const i = src.indexOf('  const PMSLEVEL = '), j = src.indexOf('  const pmsLevelSay = '); assert.ok(i >= 0 && j > i);
const { PMSLEVEL, pmsLevels, pmsLevelOf } = new Function(src.slice(i, j) + ' return { PMSLEVEL, pmsLevels, pmsLevelOf };')();
// a kind as the page is told it: `sends`, what it holds can be changed from here; `answers`, that is answering somebody
const homes = { h: 'Listings', sends: true }, talks = { h: 'Conversations', sends: true, answers: true }, stars = { h: 'GuestReviews' }, by = (...perms) => k => perms[[homes, talks, stars].indexOf(k)];
assert.deepStrictEqual(pmsLevels([homes, talks, stars]), ['read', 'answer', 'change']); assert.deepStrictEqual(pmsLevels([talks, stars]), ['read', 'answer'], 'a mailbox: nothing to change but what is answered');
assert.deepStrictEqual(pmsLevels([homes, stars]), ['read', 'change']); assert.deepStrictEqual(pmsLevels([stars]), ['read']);
assert.deepStrictEqual(['read', 'answer', 'change'].map(l => [homes, talks, stars].map(PMSLEVEL[l])), [['read', 'read', 'read'], ['read', 'write', 'read'], ['write', 'write', 'read']]);
assert.deepStrictEqual([by('read', 'read', 'read'), by('read', 'write', 'read'), by('write', 'write', 'read'), by('write', 'read', 'read'), by('read', 'write', 'none')].map(p => pmsLevelOf([homes, talks, stars], p)), ['read', 'answer', 'change', '', ''], 'one that was set kind by kind stands at none of them');
console.log('connecting an app: what a connection may do is one choice');
