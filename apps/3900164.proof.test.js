// Whose address a key would go to (3900164.proof.js). Run: node apps/3900164.proof.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const { test } = require('node:test'), assert = require('assert'), { proven, ownerOf, holds, reader } = require('./3900164.proof');
const web = pages => { const asked = []; return { asked, read: async at => { asked.push(at); return pages[at] || ''; } }; };

test('a host of the same owner as the site of the maker is theirs, and nothing is read for it; what whoever connects types is their own', async () => {
  assert.deepStrictEqual(await Promise.all(['api.breezeway.io', 'https://www.shop.example.co.uk/a?b', '*.desk.com', 'one.myshopify.com', '*'].map(ownerOf)), ['breezeway.io', 'example.co.uk', 'desk.com', 'one.myshopify.com', 'x0']);
  const w = web({}); assert.deepStrictEqual(await proven({ hosts: ['api.breezeway.io', 'login.breezeway.io'], known: 'breezeway.io', name: 'Breezeway', ...w }), { ok: true, not: [], site: 'breezeway.io' }); assert.deepStrictEqual(w.asked, []);
  assert.ok((await proven({ hosts: ['*.freshservice.com'], known: 'freshworks.com freshservice.com' })).ok); assert.ok((await proven({ hosts: ['*'], known: 'n8n.io' })).ok, 'a server of their own'); assert.ok(!(await proven({ hosts: ['*.evil.com'], known: 'desk.com' })).ok);
});
test('a host of somebody else is the maker\'s where a page of theirs names it, or leads to the one that does', async () => {
  const known = 'zoho.com', page = 'https://www.zoho.com/crm/developer/docs/api', w = web({ [page]: '<code>https:\\/\\/www.zohoapis.com\\/crm\\/v8</code>' });
  assert.ok((await proven({ hosts: ['www.zohoapis.com'], known, pages: [page], ...w })).ok); assert.deepStrictEqual((await proven({ hosts: ['www.zohoapis.com.evil.com', 'evil-www.zohoapis.com'], known, pages: [page], ...w })).not, ['www.zohoapis.com.evil.com', 'evil-www.zohoapis.com'], 'a host it is only a part of is another one');
  const post = 'https://documenter.getpostman.com/view/77/abc', of = first => web({ 'https://desk.com/api': first, [post]: 'GET https://api.desk-cloud.net/v1/tickets' });
  assert.ok((await proven({ hosts: ['api.desk-cloud.net'], known: 'desk.com', pages: [post + '#intro', 'https://desk.com/api'], ...(() => { const x = of('<a href="' + post + '">Reference</a>'); return { read: at => x.read(at.split('#')[0]) }; })() })).ok);
  const alone = of('Our API is documented.'); assert.ok(!(await proven({ hosts: ['api.desk-cloud.net'], known: 'desk.com', pages: [post, 'https://desk.com/api'], ...alone })).ok); assert.deepStrictEqual(alone.asked, ['https://desk.com/api'], 'a page anybody could have made is not even opened');
});
test('where nobody has said whose site it is, only one that goes by the very name of the app counts', async () => {
  assert.ok((await proven({ hosts: ['api.breezeway.io'], name: 'Breezeway' })).ok); assert.ok((await proven({ hosts: ['api.touch-stay.com'], name: 'Touch Stay' })).ok);
  assert.deepStrictEqual(await proven({ hosts: ['api.breezeway-login.com'], name: 'Breezeway' }), { ok: false, not: ['api.breezeway-login.com'], site: '' }); assert.ok(!(await proven({ hosts: ['api.x.com'], name: 'X' })).ok, 'a name of a letter or two proves nothing');
  const w = web({ 'https://docs.duetto.com/api': 'https://api.duettocloud.com/v2' }); assert.ok((await proven({ hosts: ['api.duettocloud.com'], name: 'Duetto', pages: ['https://docs.duetto.com/api'], ...w })).ok, 'and a page of its own names the rest');
});
test('a host is found by itself, and not inside another; of one that begins with what somebody types, whatever stands there', () => {
  assert.deepStrictEqual([['at https://api.x.com/v1', 'api.x.com'], ['myapi.x.com', 'api.x.com'], ['api.x.com.evil.io', 'api.x.com'], ['api.x.com.', 'api.x.com'], ['{yourdomain}.x.com', '*.x.com'], ['https://acme.x.com/api', '*.x.com'], ['see .x.com', '*.x.com']].map(x => holds(...x)), [true, false, false, true, true, true, false]);
});
test('a page is followed to where its own site leads, and to no other', async () => {
  const at = { 'https://desk.com/api': { status: 301, headers: { location: '/docs/' } }, 'https://desk.com/docs/': { status: 302, headers: { location: 'https://developers.desk.com/start?x=1' } }, 'https://developers.desk.com/start?x=1': { status: 200, text: 'api.desk.com' }, 'https://desk.com/away': { status: 302, headers: { location: 'https://evil.com/' } }, 'https://evil.com/': { status: 200, text: 'api.evil.com' } }, asked = [];
  const read = reader(async (url, how) => { asked.push(url); assert.ok(how.raw && how.whole); return at[url] || { status: 404 }; }); assert.strictEqual(await read('https://desk.com/api#auth'), 'api.desk.com'); assert.strictEqual(await read('https://desk.com/away'), ''); assert.strictEqual(await read('https://desk.com/none'), ''); assert.ok(!asked.includes('https://evil.com/'));
});
