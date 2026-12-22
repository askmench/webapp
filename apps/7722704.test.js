// Mench for Chrome (apps/7722704.js, extension/). Run: node apps/7722704.test.js
'use strict';
const assert = require('assert'), zlib = require('zlib'), fs = require('fs'), path = require('path');
const ext = require('./7722704'), EXT = path.join(__dirname, '..', 'extension');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } };

// a zip read back: each file's name and bytes, its sum checked
function unzip(buf) {
  const out = [], end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06])), n = buf.readUInt16LE(end + 10); let at = buf.readUInt32LE(end + 16);
  for (let i = 0; i < n; i++) {
    const method = buf.readUInt16LE(at + 10), sum = buf.readUInt32LE(at + 16), size = buf.readUInt32LE(at + 20), len = buf.readUInt16LE(at + 28), local = buf.readUInt32LE(at + 42), name = buf.toString('utf8', at + 46, at + 46 + len);
    const nl = buf.readUInt16LE(local + 26), xl = buf.readUInt16LE(local + 28), body = buf.subarray(local + 30 + nl + xl, local + 30 + nl + xl + size), data = method === 8 ? zlib.inflateRawSync(body) : body;
    assert.strictEqual(ext.crc32(data), sum, 'the sum of ' + name); out.push({ name, data }); at += 46 + len;
  }
  return out;
}

(async () => {
  await test('a site is told by its host and the name one signs in to', () => {
    assert.deepStrictEqual(ext.siteOf('https://www.Airbnb.com/login?x=1'), { host: 'airbnb.com', base: 'airbnb.com' });
    assert.deepStrictEqual(ext.siteOf('accounts.shop.example.co.uk'), { host: 'accounts.shop.example.co.uk', base: 'example.co.uk' });
    assert.deepStrictEqual(ext.siteOf('http://127.0.0.1:8788/x'), { host: '127.0.0.1', base: '127.0.0.1' });
    assert.strictEqual(ext.siteOf('javascript:alert(1)'), null); assert.strictEqual(ext.siteOf(''), null);
    assert.ok(ext.sameSite('https://login.example.com', 'example.com')); assert.ok(!ext.sameSite('https://example.com.evil.net', 'https://example.com'));
    assert.ok(!ext.sameSite('Airbnb', 'https://airbnb.com'));
  });
  await test('a page is kept by its address without a fragment or tracking words', () => {
    assert.strictEqual(ext.canonical('https://News.Example.com/a/b?utm_source=x&id=3&fbclid=1#top'), 'https://news.example.com/a/b?id=3');
    assert.strictEqual(ext.canonical('https://example.com/?utm_medium=y'), 'https://example.com/');
    assert.strictEqual(ext.canonical('ftp://example.com/x'), ''); assert.strictEqual(ext.canonical('https://user:pw@example.com/'), '');
    assert.strictEqual(ext.canonical('https://example.com/' + 'x'.repeat(2100)), '');
  });
  await test('a page\'s handle is made from its title, without the site\'s name or a possessive', () => {
    assert.strictEqual(ext.handleWords("Vancouver's new short-term rental rules, explained | City Desk"), 'VancouverNewShortTermRentalRules');
    assert.strictEqual(ext.handleWords('', 'news.airbnb.com'), 'NewsAirbnbCom');
    assert.strictEqual(ext.handleWords('Ok', 'example.org'), 'ExampleOrg');
    assert.strictEqual(ext.pictureOf('https://e.com/a.png'), 'https://e.com/a.png'); assert.strictEqual(ext.pictureOf('http://e.com/a.png'), ''); assert.strictEqual(ext.pictureOf('https://e.com/a b.png'), '');
  });
  await test('the download is a zip of the extension in one folder, which says the site it came from', () => {
    const files = ext.extensionFiles(), names = files.map(f => f.name);
    for (const f of ['manifest.json', 'background.js', 'content.js', 'popup.html', 'snap.html', 'read.js', 'shared.js', 'icons/icon128.png']) assert.ok(names.includes(f), f);
    assert.ok(!names.some(n => /\.test\.js$|^\.|^package\.json$/.test(n)), 'no test, no hidden file, no package.json of Node');
    const z = ext.zip([...files, { name: 'defaults.json', data: Buffer.from('{"server":"https://atlascamp.org"}') }].map(f => ({ ...f, name: 'mench-for-chrome/' + f.name })));
    const back = unzip(z), m = back.find(f => f.name === 'mench-for-chrome/manifest.json');
    assert.strictEqual(back.length, files.length + 1);
    assert.strictEqual(JSON.parse(m.data).manifest_version, 3);
    assert.deepStrictEqual(back.find(f => f.name === 'mench-for-chrome/icons/icon128.png').data, fs.readFileSync(path.join(EXT, 'icons/icon128.png')));
  });
  await test('the extension asks only for what it uses, and runs no code it was not shipped with', () => {
    const m = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8'));
    assert.deepStrictEqual(m.permissions.sort(), ['clipboardWrite', 'contextMenus', 'scripting', 'storage']);
    assert.ok(!m.content_scripts[0].all_frames, 'only the page itself, never a frame inside it');
    for (const f of fs.readdirSync(EXT).filter(f => /\.js$/.test(f))) {
      const src = fs.readFileSync(path.join(EXT, f), 'utf8');
      assert.ok(!/\beval\(|new Function\(|innerHTML\s*=\s*[^'"`]*\bresponse\b/.test(src), f);
    }
    const content = fs.readFileSync(path.join(EXT, 'content.js'), 'utf8');
    assert.ok(/attachShadow\(\{ mode: 'closed' \}\)/.test(content), 'what it draws in a page is closed to that page');
  });

  // the addresses, with a ledger in memory
  const links = [], users = [{ id: 1, handle: 'ada', name: 'Ada', cover: '' }, { id: 2, handle: 'ben', name: 'Ben', cover: '' }];
  let next = 100;
  const q = async (sql, args) => {
    if (/mench\.append\(\$1, \$2, \$3, p_user_in => \$4, p_user_out => \$2, p_num => \$5, p_value => \$6\)/.test(sql)) { const id = ++next; links.push({ id, user_in: args[3], user_out: args[1], num: args[4], value: args[5], time: new Date().toISOString() }); return [{ id }]; }
    if (/p_voids => \$4/.test(sql)) { const i = links.findIndex(l => String(l.id) === String(args[3])); links.splice(i, 1); return [{ id: ++next }]; }
    if (/SELECT l\.id, l\.value, c\.time/.test(sql)) return links.filter(l => l.user_in === args[0] && l.user_out === args[1]).map(l => ({ id: l.id, value: l.value, time: l.time }));
    if (/SELECT l\.id, l\.user_out AS member, l\.value/.test(sql)) return links.filter(l => l.user_in === args[0] && l.num === args[1]).map(l => ({ id: l.id, member: l.user_out, value: l.value }));
    if (/SELECT id FROM mench\.links WHERE id = \$1/.test(sql)) return links.filter(l => String(l.id) === String(args[0]) && l.user_in === args[1] && l.user_out === args[2]).map(l => ({ id: l.id }));
    if (/FROM mench\.users WHERE id = \$1/.test(sql)) return users.filter(u => u.id === Number(args[0]));
    throw new Error('not in this test: ' + sql.slice(0, 60));
  };
  class Say extends Error {}
  const kept = { 1: [{ id: '7', title: 'example.com', url: 'https://example.com', username: 'ada@example.com', password: 'one' }] };
  const born = { idOf: async (_, h) => ({ browserconnections: 50, webpages: 51, auto: 0 })[h.toLowerCase()] || 0 };
  let said = {};
  const b = ext({ q, said: async () => said, pool: null, pub: { Say, INCLUDE: 4230, VOID: 44395 }, born, keys: async () => ({ index: Buffer.alloc(32, 7) }), siteKey: require('../sitekey'), reader: { enterWith() {} },
    api: { search: async (site, t) => ({ users: [{ id: 9, handle: 'Found', name: 'Found ' + t, cover: '', bio: 'x\ny', posts: 2 }], posts: [] }) }, freeHandle: async () => 'X', apiMay: () => 0,
    vault: { list: async me => { if (me.id !== 1) throw new Say('The vault is for members who hold the superpower of Ideation'); return { ok: true, total: 1, rows: [] }; }, entries: async me => kept[me.id] || [], act: async () => ({ ok: true, password: 'one' }) } });
  const call = (method, url, { body, cookie, bearer, fetchSite } = {}) => new Promise(resolve => {
    const { Readable } = require('stream'), req = Readable.from(body ? [Buffer.from(JSON.stringify(body))] : []);
    req.method = method; req.headers = { ...(body ? { 'content-type': 'application/json' } : {}), ...(bearer ? { authorization: 'Bearer ' + bearer } : {}), ...(fetchSite ? { 'sec-fetch-site': fetchSite } : {}) };
    const res = { setHeader() {} }, json = (r, code, data) => resolve({ code, data }), readJson = r => new Promise(done => { const parts = []; r.on('data', d => parts.push(d)); r.on('end', () => done(JSON.parse(Buffer.concat(parts).toString() || '{}'))); });
    b.handle(req, res, { id: 2738 }, cookie || null, url.split('?')[0], new URL('http://x' + url), { json, readJson });
  });
  const ada = { id: 1, handle: 'ada', name: 'Ada', cover: '' };
  let token = '';
  await test('a browser is connected by its member signed in on the site, from the site itself, and nobody else', async () => {
    assert.strictEqual((await call('POST', '/api/ext/pair', { body: {} })).code, 401);
    assert.strictEqual((await call('POST', '/api/ext/pair', { body: {}, cookie: { ...ada, viaKey: true } })).code, 401, 'never through an API key');
    assert.strictEqual((await call('POST', '/api/ext/pair', { body: {}, cookie: ada, fetchSite: 'cross-site' })).code, 403, 'never from another site');
    const r = await call('POST', '/api/ext/pair', { body: { name: 'Chrome · Mac' }, cookie: ada, fetchSite: 'same-origin' });
    assert.strictEqual(r.code, 200); assert.ok(ext.TOKEN.test(r.data.token)); token = r.data.token;
    assert.ok(!links[0].value.includes(token) && !links[0].value.includes(token.slice(7, 20)), 'the key itself is never written');
    assert.strictEqual(JSON.parse(links[0].value).t, token.slice(-4));
    const l = await call('GET', '/api/ext/browsers', { cookie: ada }); assert.strictEqual(l.data.total, 1); assert.strictEqual(l.data.rows[0].name, 'Chrome · Mac');
  });
  await test('anyone may ask which version the site hands out, so an older one installed is told to update', async () => {
    const v = await call('GET', '/api/ext/version'); assert.strictEqual(v.code, 200);
    assert.strictEqual(v.data.version, JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8')).version);
    const shared = fs.readFileSync(path.join(EXT, 'shared.js'), 'utf8'), src = shared.slice(shared.indexOf('export function newer'), shared.indexOf('export async function server'));
    const { newer } = await import('data:text/javascript,' + encodeURIComponent(src));
    assert.ok(newer('1.0.10', '1.0.9')); assert.ok(newer('1.1', '1.0.9')); assert.ok(!newer('1.0.0', '1.0.0')); assert.ok(!newer('', '1.0.0')); assert.ok(!newer('1.0.0', '1.0.1'));
  });
  await test('every text of its windows is a source on the ledger, and what the ledger calls it goes out with the version and the download', async () => {
    const h = require('../words').handleOf, here = { [h('Save to Mench')]: 'Keep in Mench', [h('Snap this page to Mench')]: 'Snap it' };
    said = { ...here, SayOpenTheChat: 'a text of the site, not of the extension' }; require('../say').told(said);
    const v = await call('GET', '/api/ext/version'); assert.deepStrictEqual(v.data.words, here);
    const back = unzip((await b.download('https://atlascamp.org')).data), read = name => JSON.parse(back.find(f => f.name === 'mench-for-chrome/' + name).data);
    assert.deepStrictEqual(read('words.json'), v.data.words); assert.deepStrictEqual(read('defaults.json'), { server: 'https://atlascamp.org' });
    assert.strictEqual(read('manifest.json').commands.snap.description, 'Snap it'); assert.ok(read('manifest.json').description.length <= 132); assert.strictEqual(back.filter(f => /manifest\.json$/.test(f.name)).length, 1);
    said = {}; require('../say').told({});
    // what words.js says: the ledger's words where it has others, a value as it is given, and the words made safe inside HTML
    global.chrome = { storage: { local: { get: async () => ({ latest: { words: { SayA: 'Now <b>{}</b> of {}' } } }) } }, runtime: { getURL: x => x } };
    const w = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(path.join(EXT, 'words.js'), 'utf8'))); await w.ready(); delete global.chrome;
    assert.deepStrictEqual([w.Tx('SayA', 'Was {}', 1, 2), w.Hx('SayA', 'Was {}', '<i>1</i>', 2), w.Mx('SayA', 'Was {}', 1, 2), w.Tx('SayB', 'Was {}', 1), w.Hx('SayB', 'It\'s {}')], ['Now <b>1</b> of 2', 'Now &lt;b&gt;<i>1</i>&lt;/b&gt; of 2', 'Now <b>1</b> of 2', 'Was 1', 'It&#39;s ']);
  });
  await test('Save to my context: the extension opens the site with what would be kept after the #, and sends nothing itself', async () => {
    const shared = fs.readFileSync(path.join(EXT, 'shared.js'), 'utf8'), src = shared.slice(shared.indexOf('export function keepAddress'), shared.indexOf('export async function server'));
    const { keepAddress } = await import('data:text/javascript,' + encodeURIComponent(src));
    const a = keepAddress('https://mench.com/', { url: 'https://example.com/a?b=1#c', title: 'A title', text: 'x'.repeat(20000), description: 'About it' });
    assert.ok(a.startsWith('https://mench.com/#keep='), 'what is kept travels after the #, which no browser sends to a server');
    const k = JSON.parse(decodeURIComponent(a.split('#keep=')[1]));
    assert.deepStrictEqual([k.u, k.t, k.d, k.s.length], ['https://example.com/a?b=1#c', 'A title', 'About it', 9000]);
    assert.deepStrictEqual(JSON.parse(decodeURIComponent(keepAddress('https://x.test', {}).split('#keep=')[1])), { u: '', t: '', s: '', d: '' });
    const bg = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8'), keep = bg.slice(bg.indexOf('async function keep(tab'), bg.indexOf('async function menus()'));
    assert.ok(/id: 'keep', title: Tx\('\w+', "Save to my context on Mench"\), contexts: \['page', 'selection'\]/.test(bg) && /info\.menuItemId === 'keep'\) keep\(tab, info\.selectionText \|\| ''\)/.test(bg) && /case 'keep': return keep\(await chrome\.tabs\.get\(msg\.tab\)\)/.test(bg));
    assert.ok(/chrome\.tabs\.create\(\{ url: keepAddress\(await server\(\)/.test(keep) && !/api\(|fetch\(/.test(keep), 'saving sends nothing to Mench by itself: it opens a tab the member reads');
    assert.ok(/\^https\?:/.test(keep), 'only a web page is saved');
    assert.ok(/id="keep"/.test(fs.readFileSync(path.join(EXT, 'popup.js'), 'utf8')));
    const m = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8'));
    assert.deepStrictEqual(m.permissions.slice().sort(), ['clipboardWrite', 'contextMenus', 'scripting', 'storage'], 'it asks for no new permission');
    assert.ok(require('../' + 'extension/../apps/7694814.js').keepText && /keepFromHash\(\)/.test(fs.readFileSync(path.join(__dirname, '..', 'page/typing.js'), 'utf8')));
  });
  await test('every other address takes the browser\'s key alone', async () => {
    assert.deepStrictEqual((await call('GET', '/api/ext/me', { cookie: ada })).code, 401, 'a cookie opens nothing here');
    const bad = await call('GET', '/api/ext/me', { bearer: 'menchx_' + 'A'.repeat(43) }); assert.strictEqual(bad.code, 401); assert.strictEqual(bad.data.connect, true);
    assert.strictEqual((await call('GET', '/api/ext/me', { bearer: 'mench_' + 'A'.repeat(43) })).code, 401, 'an API key is not a browser\'s key');
    const me = await call('GET', '/api/ext/me', { bearer: token }); assert.strictEqual(me.code, 200); assert.strictEqual(me.data.member.handle, 'ada'); assert.strictEqual(me.data.vault, true);
    const s = await call('GET', '/api/ext/search?q=rental%20rules', { bearer: token }); assert.strictEqual(s.code, 200, JSON.stringify(s.data)); assert.strictEqual(s.data.users[0].handle, 'Found'); assert.strictEqual(s.data.users[0].bio, 'x\ny');
  });
  await test('what was typed is compared on the server: kept, changed, or new', async () => {
    const check = async c => (await call('POST', '/api/ext/vault', { bearer: token, body: { check: c } })).data;
    assert.strictEqual((await check({ url: 'https://login.example.com/x', username: 'ADA@example.com ', password: 'one' })).found, 'same');
    const ch = await check({ url: 'https://example.com', username: 'ada@example.com', password: 'two' }); assert.strictEqual(ch.found, 'changed'); assert.strictEqual(ch.id, '7'); assert.ok(!('password' in ch));
    assert.strictEqual((await check({ url: 'https://example.com', username: 'someone@else.com', password: 'two' })).found, 'new');
    assert.strictEqual((await check({ url: 'https://another.org', username: 'ada@example.com', password: 'one' })).found, 'new');
    assert.strictEqual((await check({ url: 'https://example.com', username: '', password: 'zzz' })).found, 'new', 'with no user name, nothing is replaced');
    const many = await call('POST', '/api/ext/vault', { bearer: token, body: { add: [{ title: 'a', password: 'x' }, { title: 'b', password: 'y' }] } }); assert.strictEqual(many.code, 400);
  });
  await test('Disconnect stops the key at once', async () => {
    const id = (await call('GET', '/api/ext/browsers', { cookie: ada })).data.rows[0].id;
    assert.strictEqual((await call('POST', '/api/ext/forget', { body: { id }, cookie: { id: 2, handle: 'ben' }, fetchSite: 'same-origin' })).code, 400, 'not another member\'s');
    assert.strictEqual((await call('POST', '/api/ext/forget', { body: { id }, cookie: ada, fetchSite: 'same-origin' })).data.total, 0);
    assert.strictEqual((await call('GET', '/api/ext/me', { bearer: token })).code, 401);
  });
  await test('the page reader finds what a page is about, its ideas and its sources', async () => {
    const read = await import('../extension/read.js');
    const paras = ['British Columbia now requires every short-term rental host to hold a provincial registration number, and Vancouver enforces its own business licence.', 'Since May, platforms like Airbnb must display a valid registration number on every listing in Vancouver, or remove the listing.', 'Several Vancouver hosts said dynamic pricing with PriceLabs kept occupancy above seventy percent through the winter months.'];
    const a = read.analyze({ url: 'https://citydesk.example/str?utm_source=x', title: "Vancouver's short-term rental rules | City Desk", siteName: 'City Desk', description: '', headings: ['What changed for hosts'], paras, text: paras.join(' '), words: 60,
      links: [{ href: 'https://www2.gov.bc.ca/registry', text: 'the registry' }, { href: 'https://twitter.com/intent/tweet?u=1', text: 'Share' }, { href: 'https://citydesk.example/other', text: 'More' }, { href: 'https://www.facebook.com/sharer/sharer.php?u=1', text: 'f' }, { href: 'https://news.example.org/login', text: 'Log in' }] });
    assert.strictEqual(a.url, 'https://citydesk.example/str'); assert.strictEqual(a.title, "Vancouver's short-term rental rules");
    assert.strictEqual(a.terms[0].q, 'City Desk'); assert.ok(a.terms.some(t => /vancouver/i.test(t.q)) && a.terms.some(t => /short-term rental/i.test(t.q)), a.terms.map(t => t.q).join(', '));
    assert.strictEqual(a.terms.filter(t => /^short-term rental/i.test(t.q)).length, 1, 'rental and rentals are one');
    assert.deepStrictEqual(a.refs.map(r => r.url), ['https://www2.gov.bc.ca/registry'], 'not its own pages, sharing buttons or sign-in pages');
    assert.ok(a.ideas.length >= 2);
    const shared = fs.readFileSync(path.join(EXT, 'shared.js'), 'utf8'), fitSrc = shared.slice(shared.indexOf('const SECOND'), shared.indexOf('export async function server'));
    const { fit } = await import('data:text/javascript,' + encodeURIComponent(fitSrc));
    assert.strictEqual(fit({ url: 'https://example.com' }, 'https://example.com/login'), 2); assert.strictEqual(fit({ url: 'https://example.com' }, 'https://id.example.com/'), 1);
    assert.strictEqual(fit({ url: 'https://example.com' }, 'http://example.com/login'), 0, 'a secure site\'s password is never offered on a plain page');
    assert.strictEqual(fit({ url: 'https://example.com' }, 'https://example.com.evil.net/'), 0); assert.strictEqual(fit({ url: '', title: 'airbnb.com' }, 'https://www.airbnb.com/'), 2);
    assert.strictEqual(read.postText({ title: 'T', page: 'Page', ideas: ['one', 'two'], refs: ['R'], auto: 'Auto' }), 'T\n@Page\n\n- one\n- two\n\n@R\n\n@Auto list the key ideas of this page, one a line');
  });
  console.log('Mench for Chrome: ' + passed + ' tests passed');
})();
