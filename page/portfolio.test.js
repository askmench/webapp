// https://mench.com/@3900176 PMS Objects
// Tests for what the window of a listing, a person and a reservation is made of (page/portfolio.js): its parts in tabs, the links in what a field says, its pictures and its three dots.
// Run: node page/portfolio.test.js What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'portfolio.js'), 'utf8'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
let passed = 0; const test = (what, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n', e); process.exitCode = 1; } };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), say = (h, t, ...v) => t.replace(/\{([^{}]*)\}/g, (all, term) => term || String(v.shift()));
const TABS = ['overview', 'content', 'details', 'photos', 'custom'], listen = () => {};
const the = new Function('esc', 'Hx', 'n', 'icon', 'coverIcon', 'menuPairs', 'LEGEND', 'document', cut('  const pfSays = ', '  function pfShot(') + cut('  const pfDo = ', '  document.addEventListener(\'click\', e => { const b = e.target.closest && e.target.closest(\'[data-pfdots]\')') + 'return { pfSays, pfFields, pfCustoms, pfTabs, pfTab, pfGallery, pfDo, pfGo, pfMore };')(
  esc, say, String, k => '[' + k + ']', (c, k) => '[' + k + ']', (menu, more) => { assert.strictEqual(menu, 'RecordWindowTabs'); return TABS.map(k => [k, k.toUpperCase(), more[k]]); }, { menus: { entity: { name: 'More', cover: '' } } }, { addEventListener: listen });

test('an address in what a field says is a link that opens in a tab of its own, and nothing else of it is', () => {
  const html = the.pfSays('See https://www.airbnb.com/rooms/12?a=1&b="2", or <b>call</b>.');
  assert.strictEqual(html, 'See <a href="https://www.airbnb.com/rooms/12?a=1&amp;b=" target="_blank" rel="noopener noreferrer">airbnb.com/rooms/12?a=1&amp;b=</a>&quot;2&quot;, or &lt;b&gt;call&lt;/b&gt;.');
  assert.strictEqual(the.pfSays('javascript:alert(1) and 1234#'), 'javascript:alert(1) and 1234#'); assert.match(the.pfSays('https://x.test/' + 'a'.repeat(90)), />x\.test\/a{53}…<\/a>$/, 'a long one is said short, and leads to all of it');
  assert.match(the.pfFields([{ name: 'Map', type: 'text', value: 'http://x.test/m.' }]), /<dd><a href="http:\/\/x\.test\/m" target="_blank"[^>]*>x\.test\/m<\/a>\.<\/dd>/);
});
test('a part with nothing to say has no tab, one part alone has none at all, and the next window opens on the part that was open', () => {
  const html = the.pfTabs('listing', { overview: '<p>A</p>', content: '', photos: '<p>P</p>', custom: '<p>C</p>' }, { photos: 14 });
  assert.deepStrictEqual([...html.matchAll(/data-pftab="(\w+)" aria-selected="(\w+)"/g)].map(m => [m[1], m[2]]), [['overview', 'true'], ['photos', 'false'], ['custom', 'false']]); assert.ok(html.includes('PHOTOS<i>14</i>') && !html.includes('CUSTOM<i>'));
  assert.deepStrictEqual([...html.matchAll(/data-pfpane="(\w+)"( hidden)?/g)].map(m => [m[1], !!m[2]]), [['overview', false], ['photos', true], ['custom', true]]);
  assert.strictEqual(the.pfTabs('stay', { details: '<p>D</p>', custom: '' }), '<p>D</p>'); assert.strictEqual(the.pfTabs('stay', {}), '');
  the.pfTab.listing = 'custom'; assert.match(the.pfTabs('listing', { overview: 'A', custom: 'C' }), /data-pftab="custom" aria-selected="true"/); assert.match(the.pfTabs('listing', { overview: 'A', details: 'D' }), /data-pftab="overview" aria-selected="true"/, 'one that has no such part opens on its first');
});
test('pictures are shown, and their addresses are not read; custom fields lead to their entity; and three dots with nothing behind them are not drawn', () => {
  const g = the.pfGallery(['https://x.test/1.jpg', 'https://x.test/2.jpg']); assert.strictEqual(g.replace(/<[^>]*>/g, ''), '', 'no address is among what is read'); assert.strictEqual((g.match(/<img src="https:\/\/x\.test\/\d\.jpg" alt="" loading="lazy"/g) || []).length, 2); assert.ok(g.includes('aria-label="Picture 2 of 2"'));
  const c = the.pfCustoms([{ h: 'DoorCode', name: 'Door <Code>', value: '12#', up: true }]); assert.ok(c.includes('<dt><a href="/@DoorCode">Door &lt;Code&gt;</a></dt>') && c.includes('From its multi-unit')); assert.match(the.pfCustoms([]), /^<p class="hint">/);
  assert.strictEqual(the.pfMore(['', null]), ''); const m = the.pfMore([the.pfGo('/@A', '[i]', 'Open'), '', the.pfDo('data-pfedit="A"', '[i]', 'Edit')]); assert.ok(m.includes('role="menu" hidden') && (m.match(/role="menuitem"/g) || []).length === 2 && m.includes('aria-expanded="false"'));
});
console.log('portfolio windows: ' + passed + ' tests passed');
