// Tests for Login As: the way back stands at the top of the profile of whoever one is signed in as, and on no other page. Run: node apps/27238.test.js
'use strict';
const assert = require('assert'), pageparts = require('../pageparts');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.stack); process.exitCode = 1; } };
const its = pageparts.read('apps/27238.page.js'), profile = pageparts.read('apps/5736774.page.js'), cut = (src, from, to) => { const a = src.indexOf(from), b = to ? src.indexOf(to, a) : src.length; assert.ok(a > 0 && b > a, from + ' is not there'); return src.slice(a, b); };
const line = cut(its, '  const asBar = ', '  document.addEventListener('), page = cut(profile, '  views.entity = async');

/** The page of an entity as somebody is shown it. What it asks of the rest of the page is stood in for: a name nobody says here gives nothing */
async function shown(ME, u) {
  const said = { ME, Promise, URLSearchParams, location: { search: '', hash: '' }, document: {}, views: {}, SITE: { name: 'Mench' }, esc: String, n: String, Hx: (h, t, ...v) => t.replace(/\{\}/g, () => v.shift()).replace(/[{}]/g, ''), rich: () => ({ html: '' }), word: () => ({}), head: title => '<h1>' + title + '</h1>', late: async name => said.views[name](), earlyTake: async () => ({ tabs: [], own: !!ME && ME.handle === u, handle: u, name: u }) };
  const rest = new Proxy(said, { has: () => true, get: (all, k) => (k === Symbol.unscopables ? undefined : k in all ? all[k] : () => '') });
  new Function('rest', 'with (rest) {\n' + line + '\nviews.asBar = asBar;\n' + page + '\n}')(rest); return said.views.entity(u);
}
const back = html => /data-asback/.test(html), BOSS = { handle: 'Boss', admin: true }, ANA = { handle: 'Ana' }, ANA_BY_BOSS = { ...ANA, loginAs: BOSS };

(async () => {
  await test('whoever is signed in as somebody else finds the way back at the top of the profile of that one', async () => {
    const html = await shown(ANA_BY_BOSS, 'Ana'); assert.match(html, /^<div class="asbar">.*You are signed in as @Ana, through Login As.*<button type="button"[^>]* data-asback>Back to me \(@Boss\)<\/button><\/div><h1>Ana<\/h1>/);
  });
  await test('on the page of anybody else there is none, their own before all', async () => {
    for (const u of ['Boss', 'Cleaners']) assert.ok(!back(await shown(ANA_BY_BOSS, u)), u);
  });
  await test('nor is there one for whoever signed in as themselves, and for a visitor', async () => {
    for (const me of [ANA, BOSS, null]) assert.ok(!back(await shown(me, 'Ana')));
  });
  await test('no other part of the page draws it, so no app has it', () => {
    const say = re => pageparts.files().filter(f => re.test(pageparts.read(f))).sort(); assert.deepStrictEqual(say(/\basBar\b/), ['apps/27238.page.js', 'apps/5736774.page.js']); assert.deepStrictEqual(say(/data-asback/), ['apps/27238.page.js']);
    assert.strictEqual(profile.split("late('asBar')").length, 2, 'asked for once');
  });
  if (!process.exitCode) console.log('login as: ' + passed + ' tests passed');
})();
