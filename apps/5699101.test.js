// Tests for the page of People (apps/5699101.page.js): what stands in a tab, and where somebody is found who is not in it. Its tabs are in page/tabs.test.js.
// Run: node apps/5699101.test.js What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { MENUS } = require('./7748583'), portfolio = fs.readFileSync(path.join(__dirname, '3900176.js'), 'utf8');
const src = fs.readFileSync(path.join(__dirname, '5699101.page.js'), 'utf8'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
let passed = 0; const test = (what, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n', e); process.exitCode = 1; } };

// the list of a tab, with what the page keeps of it: its people, and how many each tab holds
const say = (h, t, ...v) => t.replace(/\{([^{}]*)\}/g, (all, term) => term || String(v.shift())), kinds = [['TeamUsers', 'Users'], ['HomeOwners', 'Homeowners'], ['Guests', 'Guests']];
const list = (state, partNums) => new Function('pf', 'partNums', 'menuChoices', 'TABS', 'partUrl', 'Hx', 'Tx', 'n', 'esc', 'menuSay', 'pic', 'icon', 'nothingFits', cut('  const PFP_GENIE = ', '  function pfPeopleFilters() {') + cut('  const pfFace = ', '  async function pfPeopleGenie(') + 'return pfPeopleList();')(
  { p: { q: '', genie: '', source: '', rows: [], total: 0, bulk: { on: 0, off: 0 }, can: true, more: false, ...state } }, partNums, () => kinds.map(([key, name]) => ({ key, name })), { people: 'PeopleTabs' }, (v, e) => '/people?tab=' + e.key.toLowerCase(), say, say, String, String, (m, k) => k, () => '[picture]', () => '', (view, more) => (state.q ? 'No search results found. ' + more : ''));

test('somebody who is looked for and not in this tab is found in the ones that have them', () => {
  const html = list({ q: 'ana' }, { TeamUsers: 0, HomeOwners: 1, Guests: 12 });
  assert.match(html, /^No search results found\. <span class="pfthere">Found in another tab:/); assert.deepStrictEqual([...html.matchAll(/href="([^"]+)">([^<]+)<i>(\d+)</g)].map(m => [m[1], m[2].trim(), m[3]]), [['/people?tab=homeowners', 'Homeowners', '1'], ['/people?tab=guests', 'Guests', '12']]);
  assert.doesNotMatch(list({ q: 'ana' }, { TeamUsers: 0, HomeOwners: 0, Guests: 0 }), /another tab|href=/, 'found in none of them'); const none = list({}, { TeamUsers: 0, HomeOwners: 1, Guests: 12 }); assert.ok(none.includes('Nobody here yet') && !none.includes('href='), 'with nothing asked, an empty tab says only that it is');
});
test('a line says who somebody is and what they are tied to, and never the kind its tab says already', () => {
  const html = list({ total: 2, rows: [{ h: 'Sa', k: 'Guests', name: 'Ana', sub: 'ana@x.co', n: 1, ls: 1, tags: [], g: 'auto' }, { h: 'Sb', k: 'Guests', name: 'Ben', sub: '', n: 3, ls: 2, tags: [], g: 'auto' }] }, { Guests: 2 });
  assert.ok(html.includes('1 reservation · 1 listing') && html.includes('3 reservations · 2 listings')); assert.ok(!html.includes('pfkind') && !html.includes('[picture]'));
});
test('every kind of person the server brings has its tab, by the name the server calls it', () => {
  const [, are] = portfolio.match(/const PEOPLE = \[([^\]]+)\]/); assert.deepStrictEqual(Object.keys(MENUS.PeopleTabs).filter(k => k !== 'Leads').sort(), are.split(',').map(s => s.trim().slice(1, -1)).sort());      // (whom somebody wants to win is no record of a PMS)
});
console.log('people: ' + passed + ' tests passed');
