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
// an app nobody connected before looks as ready as any other: where its key is made, and where it is pasted
const k = src.indexOf('  const pmsMore = '), l = src.indexOf('  const pmsBackPick = '), m = src.indexOf('  function pmsFirst('), n = src.indexOf('  // had: a connection there is'); assert.ok(k > 0 && l > k && m > l && n > m);
const say = (h, t, ...v) => t.replace(/\{\}/g, () => v.shift()), esc = x => String(x ?? ''), field = (h, name, more = {}) => ({ handle: h, name, about: '', secret: true, ...more });
const first = new Function('esc', 'Hx', 'Tx', 'W', 'H', 'icon', 'fl', 'n', 'urlOf', src.slice(k, l) + src.slice(m, n) + ' return pmsFirst;')(esc, say, say, x => x, x => x, () => '', (id, name, box) => '<label>' + name + box + '</label>', String, () => '/apps?tab=connectors');
const step = (i, body) => '<li>' + body + '</li>', ask = (p, had) => first({ name: 'Turno', site: 'turno.com', asks: [], ...p }, step, x => x, '<ret>', had), needed = html => [...html.matchAll(/data-field="(\w+)"[^>]*?( required)?>/g)].map(x => x[1] + (x[2] ? '!' : ''));
const any = ask({ any: true, by: { name: 'Claude', most: 3 }, asks: [field('PMSAPIKey', 'API key'), field('ClientID', 'Client ID', { optional: true })] });
assert.ok(/href="https:\/\/turno\.com"/.test(any.steps) && /Paste it here/.test(any.steps) && !/<ret>/.test(any.steps) && /10 to 15 minutes/.test(any.told) && /Your Claude helps to connect it, on your own key: \$3 at the most/.test(any.told) && !/built|finds out/.test(any.told)); assert.deepStrictEqual(needed(any.steps), ['PMSAPIKey', 'ClientID'], 'one of them is enough, and which one is seen as it is sent');
assert.ok(/It needs \{an AI model\} of yours to finish connecting/.test(ask({ any: true, by: null, asks: [field('PMSAPIKey', 'API key')] }).told), 'and whoever has no AI model that could find it out is told so before they press');
// one that turned out to need more: the app's own steps and words, what was typed before kept, and the return address where it is signed in to
const more = ask({ mustSignIn: true, sentTo: ['api.turno.com'], steps: ['Open it', 'Add the return address'], asks: [field('PMSAccountID', 'Company ID'), field('ClientSecret', 'Client Secret')] }, ['ClientSecret']);
assert.deepStrictEqual(needed(more.steps), ['PMSAccountID!', 'ClientSecret']); assert.ok(/Kept as you typed it/.test(more.steps) && /<ret>/.test(more.steps) && /goes to <b>api\.turno\.com<\/b> and nowhere else/.test(more.told) && !/10 to 15/.test(more.told));
console.log('connecting an app: what a connection may do is one choice, and one that nobody connected before is asked for like any other');
