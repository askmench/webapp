// Connectors, the window that connects an app (apps/3900164.page.window.js): what a connection may do there as one choice, and which choice a connection stands at. Run: node apps/3900164.page.window.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), src = require('fs').readFileSync(require('path').join(__dirname, '3900164.page.window.js'), 'utf8');
const i = src.indexOf('  const PMSALL = '), j = src.indexOf('  const pmsAllSay = '); assert.ok(i >= 0 && j > i);
const { PMSALL, pmsAllOf, pmsAtFirst } = new Function(src.slice(i, j) + ' return { PMSALL, pmsAllOf, pmsAtFirst };')();
// a kind as the page is told it: `sends`, what it holds can be changed from here; `answers`, that is answering somebody
const homes = { h: 'Listings', sends: true }, talks = { h: 'Conversations', sends: true, answers: true }, stars = { h: 'GuestReviews' }, by = (...perms) => k => perms[[homes, talks, stars].indexOf(k)], all = [homes, talks, stars];
assert.deepStrictEqual(Object.keys(PMSALL), ['none', 'read', 'write'], 'the one choice is the choice each kind has: nothing, read, or read and write');
assert.deepStrictEqual(['none', 'read', 'write'].map(l => all.map(PMSALL[l])), [['none', 'none', 'none'], ['read', 'read', 'read'], ['write', 'write', 'read']], 'a kind that cannot be changed from here is read where the rest is read and written');
assert.deepStrictEqual([by('none', 'none', 'none'), by('read', 'read', 'read'), by('write', 'write', 'read'), by('read', 'write', 'read'), by('write', 'read', 'read'), by('read', 'write', 'none'), by('write', 'write', 'write')].map(p => pmsAllOf(all, p)), ['none', 'read', 'write', '', '', '', ''], 'one whose kinds stand at different ones stands at none of them');
assert.deepStrictEqual([pmsAllOf([stars], () => 'read'), pmsAllOf([stars], () => 'none'), pmsAllOf([talks], () => 'write')], ['read', 'none', 'write'], 'where nothing can be changed, read is read and never read and write');
// before anybody chose: whoever writes is answered from here, an app of the member's own is read and written, any other is read
assert.deepStrictEqual([[all, false], [all, true], [[homes, stars], false], [[homes, stars], true], [[talks], false], [[stars], true]].map(([kinds, own]) => kinds.map(pmsAtFirst(kinds, own))), [['read', 'write', 'read'], ['read', 'write', 'read'], ['read', 'read'], ['write', 'read'], ['write'], ['read']]);
assert.deepStrictEqual([pmsAllOf([talks], pmsAtFirst([talks], false)), pmsAllOf(all, pmsAtFirst(all, false)), pmsAllOf([homes, stars], pmsAtFirst([homes, stars], false))], ['write', '', 'read'], 'a mailbox begins at read and write, a PMS with what is answered alone, which the choice says as chosen one by one');
// the connection's card and the window draw it with one dropdown, and every kind stands under it without a press
const card = require('fs').readFileSync(require('path').join(__dirname, '3900164.page.js'), 'utf8'), may = card.slice(card.indexOf('  const pmsMay = '), card.indexOf('  const pmsServes = '));
assert.ok(/pmsAllPick\(kinds, at, 'data-pmslevel'\)/.test(may) && /pmsElements\(c\)/.test(may) && !/<details|radio/.test(may), 'what a connection may do is one dropdown, with each kind shown under it');
assert.ok(!/type="radio" ' \+ attrs|data-pmseach|pmsLevel/.test(src) && /pmsAllPick\(kinds, pmsAllOf\(kinds, atFirst\), 'name="level"'\)/.test(src) && /pmsKindPicks\(kinds, atFirst\)/.test(src), 'and so in the window that connects an app');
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
