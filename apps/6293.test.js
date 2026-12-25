// GIPHY (apps/6293.js): the connection a site's GIFs come through, who is handed its key, and what the page may do with it.
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const giphy = require('./6293');
let passed = 0; const tests = [];
const test = (name, fn) => tests.push(async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } });
const KEY = 'Ab12Cd34Ef56Gh78Ij90Kl12Mn34Op56', page = fs.readFileSync(path.join(__dirname, '6293.page.js'), 'utf8');

test('a key is tried as it is given, by the one thing GIPHY lets a server ask, and a wrong one is said', async () => {
  const asked = [], a = giphy({ base: 'https://stand.in', sleep: async () => {}, fetch: async url => { asked.push(url); return { status: /bad/.test(url) ? 401 : /often/.test(url) ? 429 : /down/.test(url) ? 500 : 200 }; } });
  assert.ok(a.looksRight({ apiKey: 'too short' })); assert.strictEqual(a.looksRight({ apiKey: ' ' + KEY + ' ' }), '');
  const open = async key => a.account(a.open(await a.issue({ apiKey: key })));
  const acc = await open(KEY); assert.strictEqual(acc.name, 'GIPHY'); assert.ok(!JSON.stringify(acc).includes(KEY), 'the account says nothing of the key');
  assert.deepStrictEqual(asked, ['https://stand.in/v1/randomid?api_key=' + KEY], 'no search and nothing popular is asked by the server');
  await assert.rejects(open('bad'), /did not accept/); await open('often'); await assert.rejects(open('down'), /500/);
});
test('the picker is handed the key of the connection the site uses, and says so where there is none', async () => {
  const site = { id: 7 }, uses = c => ({ of: async (app, id) => { assert.strictEqual(app, 'GIPHY'); return id === 7 ? c : null; } }), pms = { clientFor: async id => { assert.strictEqual(id, 91); return { key: () => KEY }; } };
  assert.deepStrictEqual(await giphy.pickerOf({ uses: uses({ conn: { id: 91 } }), pms })(site), { ok: true, key: KEY, rating: 'pg' });
  for (const none of [null, { conn: null }]) { const r = await giphy.pickerOf({ uses: uses(none), pms })(site); assert.ok(!r.ok && r.error && !r.key); }
  const gone = await giphy.pickerOf({ uses: uses({ conn: { id: 91 } }), pms: { clientFor: async () => { throw new Error('removed'); } } })(site); assert.ok(!gone.ok);
});
test('the key goes to whoever is signed in on the site itself, and to nobody else', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), reads = server.slice(server.indexOf('const READS = new Map(')), here = reads.slice(reads.indexOf('\n  here: {'), reads.indexOf('\n  known: {'));
  assert.ok(/\bgifs: site => gifsFor\(site\)/.test(here), 'the address stands among what is read signed in on the site'); assert.strictEqual((server.match(/gifsFor\(/g) || []).length, 1, 'and is given nowhere else');
});
test('the browser asks GIPHY itself, with no cookie; what is picked is GIPHY\'s own address, and nothing is kept', () => {
  assert.ok(/fetch\('https:\/\/api\.giphy\.com\/v1\/gifs\//.test(page) && /credentials: 'omit'/.test(page) && /rating: GIF\.rating/.test(page));
  assert.ok(!/localStorage|sessionStorage|caches\b|intent\(/.test(page), 'no result and no pick is kept or sent to Mench'); assert.ok(/Powered By \{GIPHY\}/.test(page), 'GIPHY\'s name stands with its results'); assert.ok(/insLine\(pick\.dataset\.gif\)/.test(page));
});
(async () => { for (const t of tests) await t(); if (!process.exitCode) console.log('giphy: ' + passed + ' tests passed'); })();
