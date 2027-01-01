// Mench for Chrome (apps/7722704.js, extension/). Run: node apps/7722704.test.js
'use strict';
const assert = require('assert'), { fits, writes } = require('../tools/standin'), zlib = require('zlib'), fs = require('fs'), path = require('path');
const ext = require('./7722704'), goes = require('./7722704.set'), EXT = path.join(__dirname, '..', 'extension');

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
  const site = await import('../extension/site.js'), words = await import('../extension/words.js'), set = await goes.of(async () => [], 0); words.use(set);      // (as ready() does in a browser)
  await test('a site is told by its host and the name its owner holds', () => {
    const base = a => site.siteOf(a).base;
    assert.deepStrictEqual(site.siteOf('https://www.Airbnb.com/login?x=1'), { host: 'airbnb.com', base: 'airbnb.com' });
    assert.deepStrictEqual(site.siteOf('accounts.shop.example.co.uk'), { host: 'accounts.shop.example.co.uk', base: 'example.co.uk' });
    assert.deepStrictEqual(site.siteOf('http://127.0.0.1:8788/x'), { host: '127.0.0.1', base: '127.0.0.1' }); assert.strictEqual(base('http://localhost:3000'), 'localhost');
    assert.strictEqual(site.siteOf('javascript:alert(1)'), null); assert.strictEqual(site.siteOf(''), null);
    // the endings many owners share (extension/suffixes.js), the names under *.ck, and the one name there that is an owner's own
    assert.strictEqual(base('https://a.shop-one.myshopify.com'), 'shop-one.myshopify.com'); assert.strictEqual(base('https://www2.gov.bc.ca'), 'gov.bc.ca'); assert.strictEqual(base('https://github.io'), 'github.io');
    assert.strictEqual(base('https://a.b.shop.ck'), 'b.shop.ck'); assert.strictEqual(base('https://x.www.ck'), 'www.ck'); assert.strictEqual(base('https://a.example.unheardof'), 'example.unheardof');
    assert.strictEqual(base('https://b\u00fccher.example.\u516c\u53f8.cn'), 'example.xn--55qx5d.cn', 'an ending written in another alphabet');
  });
  await test('a password is offered on its own site and on no one else\'s', () => {
    const fit = (url, address, title = '') => site.fit({ url, title }, address);
    assert.strictEqual(fit('https://example.com', 'https://www.example.com/login'), 2); assert.strictEqual(fit('https://admin.booking.com', 'https://account.booking.com/sign-in'), 1, 'another address of the same owner');
    for (const [kept, other] of [['https://shop-one.myshopify.com', 'https://shop-two.myshopify.com'], ['https://ada.github.io', 'https://ben.github.io'], ['https://one.onrender.com', 'https://two.onrender.com'], ['https://gov.bc.ca', 'https://somebody.bc.ca'],
      ['https://a.vercel.app', 'https://b.vercel.app'], ['https://a.blogspot.com', 'https://b.blogspot.com'], ['https://a.com.au', 'https://b.com.au'], ['https://example.com', 'https://example.com.evil.net'], ['https://example.com', 'https://example-com.net'], ['http://10.0.0.1', 'http://192.0.0.1']])
      assert.strictEqual(fit(kept, other), 0, kept + ' on ' + other);
    assert.strictEqual(fit('https://example.com', 'http://example.com/login'), 0, 'a secure site\'s password is never offered on a plain page');
    assert.strictEqual(fit('example.com', 'http://example.com/'), 0, 'nor one whose address does not say which it is'); assert.strictEqual(fit('http://10.0.0.1', 'http://10.0.0.1/'), 2);
    assert.strictEqual(fit('', 'https://www.airbnb.com/', 'airbnb.com'), 2); assert.strictEqual(fit('', 'https://airbnb.com', 'Airbnb'), 0);
  });
  await test('what was typed is compared in the browser: kept, changed or new, and nothing typed is sent before Save', async () => {
    const rows = [{ id: '7', title: 'example.com', url: 'https://example.com', username: 'ada@example.com', password: true }, { id: '8', title: 'example.com', url: 'https://example.com', username: 'ben@example.com', password: true }, { id: '9', title: 'bank', url: 'https://bank.example', username: 'ada@example.com', password: true }];
    const kept = { 7: 'one', 8: 'two', 9: 'one' }, opened = [], judge = (url, username, password) => { opened.length = 0; return site.judge(rows, { url, username, password }, async id => { opened.push(id); return kept[id]; }); };
    assert.strictEqual((await judge('https://login.example.com/x', ' ADA@example.com', 'one')).found, 'same'); assert.deepStrictEqual(opened, ['7'], 'one password of the vault is opened to compare with');
    assert.deepStrictEqual(await judge('https://example.com', 'ada@example.com', 'new one'), { found: 'changed', id: '7', title: 'example.com' });
    assert.deepStrictEqual(await judge('https://example.com', 'someone@else.com', 'one'), { found: 'new' }); assert.deepStrictEqual(opened, [], 'a new user name asks Mench for nothing');
    assert.strictEqual((await judge('https://another.org', 'ada@example.com', 'one')).found, 'new');
    assert.strictEqual((await judge('https://example.com', '', 'two')).found, 'same'); assert.strictEqual((await judge('https://example.com', '', 'zzz')).found, 'new', 'with no user name, nothing is replaced');
    const bg = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8'), at = bg.indexOf('async function answer('), end = bg.indexOf('// ---- a password, handed to the page it is for');
    assert.ok(at > 0 && end > at && !/api\([^\n]*item\.(password|username)/.test(bg.slice(0, at) + bg.slice(end)), 'a typed password goes to Mench when the member says Save or Update, and at no other time');
  });
  await test('the download is a zip of the extension in one folder, which says the site it came from', () => {
    const files = ext.extensionFiles(), names = files.map(f => f.name);
    for (const f of ['manifest.json', 'background.js', 'content.js', 'popup.html', 'snap.html', 'read.js', 'ask.js', 'open.js', 'mark.js', 'kept.js', 'pages.js', 'website.html', 'tick.js', 'websites.js', 'shared.js', 'site.js', 'suffixes.js', 'seal.js', 'vault.js', 'share.js', 'spaces.js', 'asks.js', 'unlock.html', 'passwords.html', 'icons/icon128.png']) assert.ok(names.includes(f), f);
    assert.ok(!names.some(n => /\.test\.js$|^\.|^package\.json$/.test(n)), 'no test, no hidden file, no package.json of Node');
    const z = ext.zip([...files, { name: 'defaults.json', data: Buffer.from('{"server":"https://atlascamp.org"}') }].map(f => ({ ...f, name: 'mench-for-chrome/' + f.name })));
    const back = unzip(z), m = back.find(f => f.name === 'mench-for-chrome/manifest.json');
    assert.strictEqual(back.length, files.length + 1);
    assert.strictEqual(JSON.parse(m.data).manifest_version, 3);
    assert.deepStrictEqual(back.find(f => f.name === 'mench-for-chrome/icons/icon128.png').data, fs.readFileSync(path.join(EXT, 'icons/icon128.png')));
  });
  await test('the extension asks only for what it uses, and runs no code it was not shipped with', () => {
    const m = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8'));
    assert.deepStrictEqual(m.permissions.sort(), ['contextMenus', 'favicon', 'idle', 'scripting', 'sidePanel', 'storage']);      // (none of them, beside every site, says anything more to whoever adds it)
    for (const f of fs.readdirSync(EXT).filter(f => /\.js$/.test(f))) {
      const src = fs.readFileSync(path.join(EXT, f), 'utf8');
      assert.ok(!/\beval\(|new Function\(|innerHTML\s*=\s*[^'"`]*\bresponse\b/.test(src), f);
    }
  });

  // the addresses, with a Mench in memory
  const links = [], entities = [{ id: 1, handle: 'ada', name: 'Ada', cover: '' }, { id: 2, handle: 'ben', name: 'Ben', cover: '' }];
  let next = 100;
  const q = async (sql, args) => {
    const wrote = writes(sql, args, c => { if (c.replaces) links.splice(links.findIndex(l => String(l.id) === String(c.replaces)), 1); if (c.type !== 44395) links.push({ id: ++next, ...c, time: new Date().toISOString() }); return next; }); if (wrote) return wrote;      // (44395: taken back, and nothing in its place)
    if (/FROM mench\.active_links l/.test(sql)) return links.filter(fits(sql, args)).map(l => ({ ...l, member: l.entity_out }));
    if (/FROM mench\.active_entities u WHERE u\.id = \$1/.test(sql)) return entities.filter(u => u.id === Number(args[0]));
    if (/SELECT hashtag FROM mench\.active_intents p WHERE p\.id = \$1/.test(sql)) return [{ hashtag: 'HowMenchKeepsYourData' }];
    throw new Error('not in this test: ' + sql.slice(0, 60));
  };
  class Say extends Error {}
  let policyIs = 0; const born = { intentsOf: async () => new Map(policyIs ? [['privacypolicy', policyIs]] : []), idOf: async (_, h) => ({ browserconnections: 50, webpages: 51, auto: 0 })[h.toLowerCase()] || 0 };
  // (what is said of a key is found by the memory every module shares: apps/3901691.js)
  const SAYS = { keylastused: 62, keyname: 63, keymay: 64, keyends: 65, keyaddress: 66, keyreturnsto: 67, keysigns: 68, apiscoperead: 71, apiscopewrite: 72, apiscopeadmin: 73 }; require('../born').idsOf = async (_, hs) => Object.fromEntries(hs.map(h => [h.toLowerCase(), SAYS[h.toLowerCase()]]));
  const pool = { connect: async () => ({ query: async (sql, a) => ({ rows: /mench\./.test(sql) ? await q(sql, a) : [] }), release() {} }) };
  let said = {}; const told = [];
  const how = { q, said: async () => said, pool, pub: { Say, Refuse: class extends Say {}, INCLUDE: 4230, REMOVAL: 44395 }, born, keys: async () => ({ index: Buffer.alloc(32, 7) }), reader: { enterWith() {} },
    api: { search: async (site, t) => ({ entities: [{ id: 9, handle: 'Found', name: 'Found ' + t, cover: '', bio: 'x\ny', intents: 2 }], intents: [] }) }, freeHandle: async () => 'X', apiMay: () => 0,
    vault: { list: async me => { if (me.id !== 1) throw new Say('The vault is for members who hold the superpower of Ideation'); return { ok: true, owner: 1, ways: [], rows: [] }; }, act: async (site, me, body) => ({ ok: true, ids: (body.put || []).map(() => '1') }) }, told: (site, me, what, name) => told.push(what + ' ' + name) }; let b = ext(how);
  const call = (method, url, { body, cookie, bearer, fetchSite, signed } = {}) => new Promise(resolve => {
    const { Readable } = require('stream'), req = Readable.from(body ? [Buffer.from(JSON.stringify(body))] : []);
    req.method = method; req.headers = { ...(body ? { 'content-type': 'application/json' } : {}), ...(bearer ? { authorization: 'Bearer ' + bearer } : {}), ...(fetchSite ? { 'sec-fetch-site': fetchSite } : {}), ...(signed ? { 'x-mench-signed': signed } : {}) }; req.url = url;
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
    assert.deepStrictEqual(links.slice(1).map(l => [l.entity_in, String(l.num), l.value]), [[63, String(links[0].id), 'Chrome · Mac'], [65, String(links[0].id), token.slice(-4)]], 'what it is called and its last four characters are a link each');
    const l = await call('GET', '/api/ext/browsers', { cookie: ada }); assert.strictEqual(l.data.total, 1); assert.strictEqual(l.data.rows[0].name, 'Chrome · Mac');
  });
  await test('anyone may ask which version the site hands out, so an older one installed is told to update', async () => {
    const v = await call('GET', '/api/ext/version'); assert.strictEqual(v.code, 200);
    assert.strictEqual(v.data.version, JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8')).version);
    const shared = fs.readFileSync(path.join(EXT, 'shared.js'), 'utf8'), src = shared.slice(shared.indexOf('export function newer'), shared.indexOf('export async function server'));
    const { newer } = await import('data:text/javascript,' + encodeURIComponent(src));
    assert.ok(newer('1.0.10', '1.0.9')); assert.ok(newer('1.1', '1.0.9')); assert.ok(!newer('1.0.0', '1.0.0')); assert.ok(!newer('', '1.0.0')); assert.ok(!newer('1.0.0', '1.0.1'));
  });
  await test('every text of its windows is an entity on Mench, and what Mench calls it goes out with the version and the download', async () => {
    const h = require('./3901966').handleOf, here = { [h('Save to Mench')]: 'Keep in Mench', [h('Snap this page to Mench')]: 'Snap it' };
    said = { ...here, SayOpenTheChat: 'a text of the site, not of the extension' }; require('../say').told(said);
    const v = await call('GET', '/api/ext/version'); assert.deepStrictEqual(v.data.words, here);
    const back = unzip((await b.download('https://atlascamp.org')).data), read = name => JSON.parse(back.find(f => f.name === 'mench-for-chrome/' + name).data);
    assert.deepStrictEqual(read('words.json'), v.data.words); assert.deepStrictEqual(read('defaults.json'), { server: 'https://atlascamp.org' });
    assert.strictEqual(read('manifest.json').commands.snap.description, 'Snap it'); assert.ok(read('manifest.json').description.length <= 132); assert.strictEqual(back.filter(f => /manifest\.json$/.test(f.name)).length, 1);
    // as the Chrome Web Store takes it: its files and not a folder of them, and no name of a browser in its own
    const shop = await b.download('https://mench.com', true), its = unzip(shop.data), m = JSON.parse(its.find(f => f.name === 'manifest.json').data); assert.ok(/^mench-for-the-store-[\d.]+\.zip$/.test(shop.name), shop.name); assert.strictEqual(its.length, back.length); assert.strictEqual(m.name, 'Mench'); assert.ok(!('update_url' in m) && !/chrome/i.test(m.name + m.description));
    // what goes to Mench is said before anybody connects, in the browser and on the site, and the policy is named once there is one
    const says = fs.readFileSync(path.join(EXT, 'popup.js'), 'utf8'), page = fs.readFileSync(path.join(__dirname, '7722704.page.js'), 'utf8'); for (const [where, text] of [['the window', says], ['the page', page]]) assert.ok(/"Agree and connect"/.test(text) && /and the ideas you pick go to \{Mench\}\./.test(text) && /and can open none\./.test(text), where);
    assert.strictEqual(v.data.policy, undefined); policyIs = 77; assert.strictEqual((await call('GET', '/api/ext/version')).data.policy, '/HowMenchKeepsYourData'); policyIs = 0;
    // and so does what it goes by: every number, list and color its files name, today's, and the sheet wears the colors. No file of it types one
    assert.deepStrictEqual([v.data.set, read('set.json')], [set, set]); assert.ok(Object.keys(set.numbers).length > 20 && set.lists['an address leads to a file'].includes('pdf') && Object.values({ ...set.lists, ...set.any, ...set.whole }).every(l => l.length && l.every(p => p && typeof p === 'string')) && set.colors.marker.length === 1, 'none of them is empty');
    assert.deepStrictEqual(Object.keys(set).sort(), ['any', 'colors', 'lists', 'numbers', 'whole'], 'words, numbers and colors, and nothing that runs');
    const ui = String(back.find(f => f.name === 'mench-for-chrome/ui.css').data); assert.ok(ui.includes(':root{--bg:#ffffff;') && !ui.includes('{{')); for (const f of fs.readdirSync(EXT).filter(f => /\.css$/.test(f))) assert.deepStrictEqual(fs.readFileSync(path.join(EXT, f), 'utf8').match(/#(?!0{6})[0-9a-f]{6}\b|#(?!000|fff)[0-9a-f]{3}\b(?![0-9a-z-])/gi), null, f + ' names its colors');
    said = {}; require('../say').told({});
    // what the extension's words.js says: Mench's words where it has others, a value as it is given, and the words made safe inside HTML
    // (a new version of it may name what a browser was not told of yet: it has that from its own download)
    global.chrome = { storage: { local: { get: async () => ({ latest: { words: { SayA: 'Now <b>{}</b> of {}' }, set: { numbers: { MinutesUntilTheVaultLocks: 7 }, lists: { 'a list': ['new'] } } } }) } }, runtime: { getURL: x => 'data:application/json,' + encodeURIComponent(JSON.stringify(x === 'set.json' ? { numbers: { MinutesUntilTheVaultLocks: 10, JustNamed: 3 }, lists: { 'a list': ['old'] }, any: { 'a line': ['said'] } } : {})) } };
    const w = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(path.join(EXT, 'words.js'), 'utf8'))); await w.ready(); delete global.chrome; assert.deepStrictEqual([w.Nx('MinutesUntilTheVaultLocks'), w.Nx('JustNamed'), w.Lx('a list'), w.Wx('a line', 'It was said')], [7, 3, ['new'], true]);
    assert.deepStrictEqual([w.Tx('SayA', 'Was {}', 1, 2), w.Hx('SayA', 'Was {}', '<i>1</i>', 2), w.Mx('SayA', 'Was {}', 1, 2), w.Tx('SayB', 'Was {}', 1), w.Hx('SayB', 'It\'s {}')], ['Now <b>1</b> of 2', 'Now &lt;b&gt;<i>1</i>&lt;/b&gt; of 2', 'Now <b>1</b> of 2', 'Was 1', 'It&#39;s ']);
  });

  await test('each thing it does stands on its page with its icon, drawn once', () => {
    const page = fs.readFileSync(path.join(__dirname, '7722704.page.js'), 'utf8'), says = /const mfcFeature = (\(drawn.*?);\s*\/\//.exec(page), feature = new Function('icon', 'return ' + says[1])(() => assert.fail('its icon is drawn a second time'));
    assert.ok(page.includes('mfcFeature(coverIcon(e.cover')); assert.strictEqual(feature('<i class="far fa-key"></i>', 'Snap', 'One press').split('<i class="far fa-key"></i>').length, 2);
  });
  await test('a handle in its windows opens the entity on Mench', async () => {
    const shared = fs.readFileSync(path.join(EXT, 'shared.js'), 'utf8'), line = shared.slice(shared.indexOf('export const leads'), shared.indexOf('export function avatar')), esc = /export const (esc = .*)/.exec(shared)[1], { leads } = await import('data:text/javascript,' + encodeURIComponent('const ' + esc + '\n' + line));
    assert.deepStrictEqual([leads('https://mench.com/', 'Ana'), leads('https://mench.com', '')], ['<a class="at" href="https://mench.com/@Ana" target="_blank">@Ana</a>', '@']);
    for (const f of ['popup.js', 'snap.js', 'website.js', 'passwords.js', 'unlock.js']) assert.ok(!/>@' \+ esc\(/.test(fs.readFileSync(path.join(EXT, f), 'utf8')), f + ' writes a handle that leads nowhere');
  });
  await test('what guards a password Mench makes stricter and never looser, and a field, a button and a column are known by the words Mench has', async () => {
    const { Nx, Wx, Ix, Lx, use } = words, { weak } = await import('../extension/code.js'), { inside } = await import('../extension/ask.js');
    use({ numbers: { MinutesUntilTheVaultLocks: 60, CharactersInANewPassword: 8, BitsOfAStrongPassword: 5, NamesShownOfAPage: 30 } }); assert.deepStrictEqual([Nx('MinutesUntilTheVaultLocks', { most: 10 }), Nx('CharactersInANewPassword', { least: 20 }), Nx('NamesShownOfAPage')], [10, 20, 30]); assert.ok(weak('Password123') && inside('router.lan') && !weak('x9$Kq2!vBn7@Lm4#'), 'with none of its lists as well');
    use({ numbers: { MinutesUntilTheVaultLocks: 5, CharactersInANewPassword: 32, BitsOfAStrongPassword: 'many' }, lists: { 'a password everybody tries': ['kelowna'], 'an address inside a network': ['camp'] } }); assert.deepStrictEqual([Nx('MinutesUntilTheVaultLocks', { most: 10 }), Nx('CharactersInANewPassword', { least: 20 }), Nx('BitsOfAStrongPassword', { least: 50 }), Nx('Nothing', { most: 3 }), Nx('Nothing')], [5, 32, 50, 3, 0]); assert.ok(weak('Kelowna2026!') && weak('Password123') && inside('a.camp') && inside('a.local') && !inside('a.example'));
    use(set); const field = (line, ...names) => names.map(n => Wx(line, n)), t = true, f = false;
    assert.deepStrictEqual(field('a field takes a user name', 'txtUserName', 'user_login', 'Email or phone', 'Benutzername', 'q Search'), [t, t, t, t, f]); assert.deepStrictEqual(field('a field takes no user name', 'Search', 'zipCode', 'address-line1', 'Email address', 'username'), [t, t, t, f, f], 'an email address is no address'); assert.deepStrictEqual(field('a field takes a sign-in code', 'verificationCode', 'one-time-code', 'otp', 'comment'), [t, t, t, f]);
    assert.deepStrictEqual(field('a button leads to another way in', 'Continue with Google', 'Forgot password?', 'Sign in'), [t, t, f]); assert.deepStrictEqual(field('a button sends a sign-in', 'Sign in', 'Se connecter', 'Go', 'Google', 'Menu'), [t, t, t, f, f]); assert.deepStrictEqual(['User ID', 'login_username', 'user name of the owner'].map(h => Ix('a column holds the user name', h)), [t, t, f], 'a heading is that and nothing more'); assert.deepStrictEqual(Lx('no such line'), []);
    assert.strictEqual(words.css(':host'), ':host{' + Object.entries(set.colors).map(([n, p]) => '--' + n + ':' + p[0]).join(';') + '}@media (prefers-color-scheme:dark){:host{' + Object.entries(set.colors).filter(([, p]) => p[1]).map(([n, p]) => '--' + n + ':' + p[1]).join(';') + '}}'); use({ colors: { ink: ['red;}*{display:none'], Blue: ['#fff'], bg: ['#fff', '#000'] } }); assert.strictEqual(words.css(), ':root{--bg:#fff}@media (prefers-color-scheme:dark){:root{--bg:#000}}', 'and nothing that is no color'); use(set);
    // the script in a page has a copy of the reading, since it cannot ask for that file
    const page = fs.readFileSync(path.join(EXT, 'content.js'), 'utf8').split('\n').filter(l => /^  const (flat|Wx) = /.test(l)).join('\n'), mine = new Function('kinds', 'patterns', page + '\nreturn Wx;')(words.says(), new Map()); for (const n of ['txtUserName', 'E-Mail-Adresse', 'coupon', 'Bestätigungscode']) for (const line of Object.keys(set.any)) assert.strictEqual(mine(line, n), Wx(line, n), line + ': ' + n);
    // and a pattern is made of the words in the browser as Mench makes one of them
    const theirs = { ...set.any, more: ['[please] sign/log in', 'pass*', '*code*', 'thank you ... for', 'c++ (x)'] }, { pattern } = require('./3901966.phrases'); use({ any: theirs, whole: theirs }); for (const [line, list] of Object.entries(theirs)) { assert.strictEqual(words.says()[line], pattern(list, 'any').source, line); for (const n of ['Log in', 'please sign in', 'passwort', 'Bestätigungscode', 'Thank you so much for', 'c++ (x)']) assert.strictEqual(Ix(line, n), pattern(list, 'whole').test(require('./3901966.phrases').flat(n)), line + ': ' + n); } use(set);
  });
  await test('Save to my context: the extension opens the site with what would be kept after the #, and sends nothing itself', async () => {
    const shared = fs.readFileSync(path.join(EXT, 'shared.js'), 'utf8'), src = shared.slice(shared.indexOf('export function keepAddress'), shared.indexOf('export async function server'));
    const { keepAddress } = await import('data:text/javascript,' + encodeURIComponent(src));
    const a = keepAddress('https://mench.com/', { url: 'https://example.com/a?b=1#c', title: 'A title', text: 'x'.repeat(20000), description: 'About it' });
    assert.ok(a.startsWith('https://mench.com/#keep='), 'what is kept travels after the #, which no browser sends to a server');
    const k = JSON.parse(decodeURIComponent(a.split('#keep=')[1]));
    assert.deepStrictEqual([k.u, k.t, k.d, k.s.length], ['https://example.com/a?b=1#c', 'A title', 'About it', 9000]);
    assert.deepStrictEqual(JSON.parse(decodeURIComponent(keepAddress('https://x.test', {}).split('#keep=')[1])), { u: '', t: '', s: '', d: '' });
    const lead = keepAddress('https://x.test', { url: 'https://homes.test/1', title: 'Three beds', text: 'Call Ana (604) 555-0142, ana@homes.test. Free from 2027-01-05 10:00' }, 'lead'); assert.ok(lead.startsWith('https://x.test/#lead=')); assert.ok(keepAddress('https://x.test', {}, 'other').startsWith('https://x.test/#keep='));
    const page = fs.readFileSync(path.join(__dirname, '7722704.page.snap.js'), 'utf8'), leadOf = new Function(page.slice(page.indexOf('  const leadOf = '), page.indexOf('  function leadWaiting')) + 'return leadOf;')(), of = leadOf(JSON.parse(decodeURIComponent(lead.split('#lead=')[1])));
    assert.deepStrictEqual([of.name, of.link, of.email, of.phone, of.details], ['Three beds', 'https://homes.test/1', 'ana@homes.test', '(604) 555-0142', 'Call Ana …, …. Free from 2027-01-05 10:00'], 'an address and a number that stand in what was selected go into their own fields'); assert.deepStrictEqual([leadOf({ s: '$2,950 from 2027-01-05 10:00 to 12:00' }).phone, leadOf({ s: 'or +44 7990 579 001' }).phone, leadOf({ d: 'Says of itself' }).details], ['', '+44 7990 579 001', 'Says of itself']);
    const m = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8'));
    assert.ok(!m.permissions.includes('tabs') && !m.permissions.includes('clipboardRead'), 'it asks for no new permission');
  });
  await test('a text with a place for a value is said with the value, in a page as in a window', async () => {
    // the script in a page has its own copy of what the extension's words.js says; both are run here, on a text with a place in it
    new (require('vm').Script)(fs.readFileSync(path.join(EXT, 'content.js'), 'utf8'));      // (it parses: Chrome says nothing of a script that does not, and nothing is offered)
    const lines = fs.readFileSync(path.join(EXT, 'content.js'), 'utf8').split('\n'), from = lines.findIndex(l => /^  const plain = /.test(l)), esc = s => String(s).replace(/</g, '&lt;');
    const page = new Function('now', 'esc', lines.slice(from, from + 3).join('\n') + '\n  return { Tx, Hx };'), win = await import('../extension/words.js');
    for (const w of [page({}, esc), win]) {
      assert.strictEqual(w.Tx('NotOnMenchYet', 'Saved for {}', 'admin.example.net'), 'Saved for admin.example.net');
      assert.strictEqual(w.Hx('NotOnMenchYet', '{} < {}', 'a', 'b'), 'a &lt; b');
    }
    assert.strictEqual(page({ X: '{}, kept' }, esc).Tx('X', 'Saved for {}', 'a'), 'a, kept', 'and in the words Mench has today');
    assert.strictEqual(page({}, esc).Tx('NotOnMenchYet', 'That {credential} is for {}', '{another}'), 'That credential is for {another}', 'a term is said without its braces, and a value is left as it is');
  });
  await test('every other address takes the browser\'s key alone', async () => {
    assert.deepStrictEqual((await call('GET', '/api/ext/me', { cookie: ada })).code, 401, 'a cookie opens nothing here');
    const bad = await call('GET', '/api/ext/me', { bearer: 'menchx_' + 'A'.repeat(43) }); assert.strictEqual(bad.code, 401); assert.strictEqual(bad.data.connect, true);
    assert.strictEqual((await call('GET', '/api/ext/me', { bearer: 'mench_' + 'A'.repeat(43) })).code, 401, 'an API key is not a browser\'s key');
    const me = await call('GET', '/api/ext/me', { bearer: token }); assert.strictEqual(me.code, 200); assert.strictEqual(me.data.member.handle, 'ada'); assert.strictEqual(me.data.vault, true);
    const s = await call('GET', '/api/ext/search?q=rental%20rules', { bearer: token }); assert.strictEqual(s.code, 200, JSON.stringify(s.data)); assert.strictEqual(s.data.entities[0].handle, 'Found'); assert.strictEqual(s.data.entities[0].bio, 'x\ny');
  });
  await test('the day a browser was last used stands on Mench, written once a day as its member, and is what is said after an update of the site', async () => {
    const zones = require('../zones'), was = zones.today, days = () => links.filter(l => l.entity_in === SAYS.keylastused).map(l => [l.by, l.entity_out, String(l.num), l.value]), used = async () => { await call('GET', '/api/ext/me', { bearer: token }); await new Promise(r => setTimeout(r, 5)); }, rows = async () => (await call('GET', '/api/ext/browsers', { cookie: ada })).data.rows;
    zones.today = async () => '2026-12-31'; await used(); await used(); assert.deepStrictEqual(days(), [[1, 1, String(links[0].id), '2026-12-31']]); assert.match((await rows())[0].used, /^\d{4}-\d\d-\d\dT/, 'the server that saw it knows the minute');
    zones.today = async () => '2027-01-01'; await used(); assert.deepStrictEqual(days().map(d => d[3]), ['2027-01-01'], 'the last day alone'); b = ext(how); assert.strictEqual((await rows())[0].used, '2027-01-01'); zones.today = was;
  });
  await test('a browser signs what it asks, so a copy of its key opens nothing, and only one that signs is given the vault', async () => {
    assert.strictEqual((await call('GET', '/api/ext/vault?lock=2', { bearer: token })).code, 400, 'one connected before browsers signed: the vault stays shut');
    const crypto = require('crypto'), pair = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }), signer = pair.publicKey.export({ format: 'der', type: 'spki' }).toString('base64url');
    assert.strictEqual((await call('POST', '/api/ext/pair', { body: { name: 'x', signer: 'AAAA' }, cookie: ada, fetchSite: 'same-origin' })).code, 400);
    const r = await call('POST', '/api/ext/pair', { body: { name: 'Signs', signer }, cookie: ada, fetchSite: 'same-origin' }), bearer = r.data.token; assert.ok(told.includes('browser Signs'), 'and its member is told by email');
    const sign = (method, url, { at = Date.now(), once = crypto.randomBytes(12).toString('base64url') } = {}) => at + '.' + once + '.' + crypto.sign('sha256', Buffer.from(method + ' ' + url + '\n' + at + '\n' + once), { key: pair.privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64url');
    const at = '/api/ext/vault?lock=2', good = sign('GET', at); assert.strictEqual((await call('GET', at, { bearer, signed: good })).code, 200);
    assert.strictEqual((await call('GET', at, { bearer, signed: good })).code, 401, 'the same line does not serve twice'); const bare = await call('GET', at, { bearer }); assert.strictEqual(bare.code, 401); assert.strictEqual(bare.data.connect, true);
    assert.strictEqual((await call('GET', '/api/ext/me', { bearer, signed: sign('GET', at) })).code, 401, 'nor for another address'); assert.strictEqual((await call('GET', at, { bearer, signed: sign('GET', at).slice(0, -4) + 'AAAA' })).code, 401);
    const late = await call('GET', at, { bearer, signed: sign('GET', at, { at: Date.now() - 600000 }) }); assert.strictEqual(late.code, 401); assert.ok(Math.abs(late.data.clock - Date.now()) < 5000, 'a computer whose clock is wrong is told the time'); assert.ok(!late.data.connect);
    assert.strictEqual((await call('GET', '/api/ext/vault', { bearer, signed: sign('GET', '/api/ext/vault') })).code, 400, 'an older version is told to get the new one');
    assert.deepStrictEqual((await call('POST', '/api/ext/vault', { bearer, signed: sign('POST', '/api/ext/vault'), body: { put: [{ v: 'v2.x' }] } })).data.ids, ['1']);
    await call('POST', '/api/ext/forget', { body: { id: r.data.id }, cookie: ada, fetchSite: 'same-origin' });
  });
  await test('what a member is told by email says what happened, and where to undo it', () => {
    for (const what of ['browser', 'lock', 'way', 'again']) { const m = ext.letterOf(what, { name: 'Chrome · Mac', link: 'https://mench.com/x' }); assert.ok(m.subject.length > 10 && m.text.length > 60, what); if (what !== 'lock') assert.ok(m.text.includes('https://mench.com/x'), what); } assert.strictEqual(ext.letterOf('other'), null);
  });
  await test('Disconnect stops the key at once', async () => {
    const id = (await call('GET', '/api/ext/browsers', { cookie: ada })).data.rows[0].id;
    assert.strictEqual((await call('POST', '/api/ext/forget', { body: { id }, cookie: { id: 2, handle: 'ben' }, fetchSite: 'same-origin' })).code, 400, 'not another member\'s');
    assert.strictEqual((await call('POST', '/api/ext/forget', { body: { id }, cookie: ada, fetchSite: 'same-origin' })).data.total, 0);
    assert.strictEqual((await call('GET', '/api/ext/me', { bearer: token })).code, 401);
  });
  await test('a page is read by plain rules: whose it is, where it is kept, and the names in it', async () => {
    const { analyze, namesIn, canonical } = await import('../extension/read.js'), of = more => analyze({ url: 'https://www.dailyhive.com/a?utm_source=x#top', title: 'Kelowna goes first | Daily Hive', blocks: [], ...more });
    assert.strictEqual(canonical('https://A.example/b?utm_source=x&c=1&fbclid=2#d'), 'https://a.example/b?c=1'); assert.strictEqual(canonical('javascript:alert(1)'), ''); assert.strictEqual(canonical('https://me:pw@a.example/'), '', 'never one with a password in it');
    assert.strictEqual(of({ canonical: 'http://dailyhive.com/b' }).url, 'https://dailyhive.com/b', 'by the address it gives itself, as safely as it came'); for (const no of ['https://elsewhere.example/b', 'https://dailyhive.com/', 'not an address']) assert.strictEqual(of({ canonical: no }).url, 'https://www.dailyhive.com/a', no);
    const site = (host, more) => { const a = analyze({ url: 'https://' + host + '/x', title: '', blocks: [], ...more }); return [a.website, a.known]; }; assert.deepStrictEqual([of({}).title, of({}).website], ['Kelowna goes first', 'Daily Hive']);
    assert.deepStrictEqual(site('nytimes.com', { title: 'A deal - The New York Times' }), ['The New York Times', true]); assert.deepStrictEqual(site('en.wikipedia.org', { websites: ['Wikimedia Foundation, Inc.'] }), ['Wikipedia', true]); assert.deepStrictEqual(site('evil.example', { websites: ['Reuters'], sitename: 'Reuters' }), ['Reuters', false], 'a name its address does not say: the panel shows the address beside it');
    const names = (text, title, lang) => namesIn(text, title, lang).filter(n => !n.part).map(n => n.name), text = 'Yesterday Kelowna asked the Ministry of Housing. However, the ministry waited. Barack Obama spoke on Monday, and Obama left in April. We saw New Zealand\u2019s Northland and Kelowna. It rained yesterday. Open the door.';
    assert.deepStrictEqual(names(text, 'Kelowna goes first').sort(), ['Barack Obama', 'Kelowna', 'Ministry of Housing', 'New Zealand', 'Northland']); assert.ok(namesIn(text).some(n => n.name === 'Obama' && n.part), 'a last name is a part of the whole one, and looked up all the same'); assert.deepStrictEqual(names('Il est venu en mars, un Lundi. La loi de Paris passe.', '', 'fr'), ['Paris']);
  });
  await test('a page is open to everyone only where a stranger is shown the same; a sign-in in its place is not, and where nothing tells, its member is asked', async () => {
    const { judged, secretIn, samples } = await import('../extension/open.js'), { inside } = await import('../extension/ask.js'), blocks = Array.from({ length: 12 }, (_, i) => 'Sentence number ' + i + ' of an article that has quite a few words in it, so that a sample can be taken from its middle.'), page = { url: 'https://news.example/a', title: 'Kelowna leaves the rental rules first', blocks }, same = '<title>' + page.title + '</title>' + blocks.map(b => '<p>' + b.replace('article', '<a>article</a>') + '</p>').join('');
    const says = more => judged({ status: 200, url: page.url, html: same, ...more }, page); assert.strictEqual(samples(blocks).length, 10); assert.strictEqual(says(), 'open'); assert.strictEqual(says({ html: same.slice(0, 520) }), 'open', 'its beginning alone, as a paper that asks for money shows it');
    assert.strictEqual(says({ html: '<div id=root></div><script type="application/json">' + JSON.stringify({ t: page.title, b: blocks }) + '</script>' }), 'open', 'words its own code lays out'); assert.strictEqual(says({ url: 'https://accounts.example/in', html: '<h1>Sign in</h1><input type="email">' }), 'shut'); assert.strictEqual(says({ html: '<title>Welcome</title><input name=p type=password>' }), 'shut'); assert.strictEqual(says({ status: 404, html: '' }), 'shut', 'a page that is there for its member alone');
    for (const [what, more] of [['a page about cookies', { url: 'https://consent.example/', html: '<h1>Before you go on</h1><button>Accept</button>' }], ['an empty shell', { html: '<title>App</title><div id=root></div>' }], ['a site that turns programs away', { status: 403, html: '' }]]) assert.strictEqual(says(more), 'ask', what);
    for (const yes of ['https://docs.example/d/1AbCdEfGhIjKlMnOpQrStUv/edit', 'https://a.example/reset?token=0a1b2c3d4e5f60718293a4b5c6d7e8f9']) assert.ok(secretIn(yes), yes); for (const no of ['https://a.example/2026/04/kelowna-goes-first-on-1-june-2026.html', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://git.example/commit/4241b83d0c6b5a4f3e2d1c0b9a8f7e6d5c4b3a29']) assert.ok(!secretIn(no), no);
    for (const h of ['localhost', '10.0.0.4', 'printer.local', '192.168.1.1', '[::1]']) assert.ok(inside(h), h); assert.ok(!inside('mench.com'));
  });
  await test('one name in the browser\'s store is one file\'s to write: two that keep something under the same one write over each other', () => {
    const { parse } = require('acorn'), by = new Map(); let what = '', src = '';
    const names = n => { if (!n) return; if (n.type === 'ObjectExpression') for (const p of n.properties) { if (p.type === 'SpreadElement') names(p.argument); else if (!p.computed) { const k = p.key.name || p.key.value; by.set(k, (by.get(k) || new Set()).add(what)); } } else if (n.type === 'ConditionalExpression') { names(n.consequent); names(n.alternate); } };
    const walk = n => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(walk); if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.property.name === 'set' && /^(chrome\.storage\.local|box)$/.test(src.slice(n.callee.object.start, n.callee.object.end))) names(n.arguments[0]); for (const k of Object.keys(n)) if (n[k] && typeof n[k] === 'object') walk(n[k]); };
    for (const f of fs.readdirSync(EXT).filter(f => /\.js$/.test(f))) { what = f; src = fs.readFileSync(path.join(EXT, f), 'utf8'); walk(parse(src, { ecmaVersion: 'latest', sourceType: 'module' })); }
    assert.deepStrictEqual([...by].filter(([, files]) => files.size > 1).map(([k, files]) => k + ': ' + [...files].join(', ')), []); assert.ok(by.get('sites').has('vault.js') && by.get('websites').has('website.js') && by.size > 10, [...by.keys()].join(' '));
  });
  await test('no file asks for a word, a number or a color of Mench while it is loaded: they are there once ready() is done', () => {
    const { parse } = require('acorn'), early = []; for (const f of fs.readdirSync(EXT).filter(f => /\.js$/.test(f))) (function walk(n) { if (!n || typeof n.type !== 'string' || /Function/.test(n.type)) return; if (n.type === 'CallExpression' && /^([NLWITHM]x|color|canonical|inside|byWords)$/.test(n.callee.name)) early.push(f + ': ' + n.callee.name); for (const k in n) [].concat(n[k]).forEach(x => { if (x && typeof x === 'object') walk(x); }); })(parse(fs.readFileSync(path.join(EXT, f), 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' }));
    assert.deepStrictEqual(early, []);
  });
  await test('an AI model asks to sign in: only by a key, and it is told what became of it and nothing more', async () => {
    let now = 1000000, said = []; const real = setTimeout, pub = require('../publish'), asks = require('./7722704.asks')({ Say: pub.Say, can: async id => id !== 9, log: l => said.push(l), now: () => now }), ada = { id: 1, viaKey: true, keyLink: '71', keyName: 'Claude\u202e\nfrom Mench' }, bob = { id: 2, viaKey: true, keyLink: '72', keyName: 'Claude' };
    global.setTimeout = (f, ms) => real(f, ms / 100); const soon = ms => new Promise(done => real(done, ms)), at = 'https://www.airbnb.com/login?next=/x', ask = (more = {}, me = ada) => asks.ask(me, { url: at, ...more }), waits = (me = ada) => asks.waiting(me).asks;
    try {
      for (const me of [{ id: 1 }, { ...ada, viaLoop: true }, null]) await assert.rejects(asks.ask(me, { url: at }), /connected/); for (const url of ['', 'javascript:1', 'file:///x', 'https://a:b@c.example/', 'x']) await assert.rejects(ask({ url }), /address/);
      assert.strictEqual((await asks.ask({ id: 9, viaKey: true, keyLink: '9' }, { url: at })).status, 'none', 'nobody who may keep no passwords is asked');
      // no browser has such a page in front; asked again it is the same question, in the words of now
      assert.strictEqual((await ask({ why: 'first' })).status, 'nowhere'); const p = ask({ why: 'To read <b>tomorrow</b>\n' }); await soon(5); const [w] = waits();
      assert.deepStrictEqual([w.who, w.url, w.why, waits().length, Object.keys(w).sort().join()], ['Claude from Mench', 'https://www.airbnb.com/login', 'To read <b>tomorrow</b>', 1, 'id,lives,url,user,who,why'], 'named by its key, and nothing that turns a line around'); assert.deepStrictEqual(waits(bob), [], 'and for its own member alone');
      asks.answer(bob, { id: w.id, answer: 'done' }); asks.answer(ada, { id: w.id, answer: 'heard' }); asks.answer(ada, { id: w.id, answer: 'anything' }); assert.strictEqual((await p).status, 'waiting', 'nobody else answers it'); const q = ask(); await soon(5); asks.answer(ada, { id: w.id, answer: 'done' });
      const r = await q; assert.strictEqual(r.status, 'done'); assert.deepStrictEqual(Object.keys(r).sort(), ['ask', 'ok', 'says', 'status']); assert.deepStrictEqual(waits(), []);
      // told once: asked after that it is another question; a no holds for a minute
      const q2 = ask(); await soon(5); const [w2] = waits(); assert.notStrictEqual(w2.id, w.id); asks.answer(ada, { id: w2.id, answer: 'no' }); assert.strictEqual((await q2).status, 'no'); assert.strictEqual((await ask()).status, 'no'); assert.deepStrictEqual(waits(), []);
      now += 61000; const q3 = ask(); await soon(5); assert.strictEqual(waits().length, 1); assert.strictEqual((await q3).status, 'nowhere'); now += 181000; assert.deepStrictEqual(waits(), [], 'and it runs out');
      for (let i = 0; i < 7; i++) await ask({ url: 'https://s' + i + '.example/' }); await assert.rejects(ask({ url: 'https://more.example/' }), /10 times/); assert.strictEqual((await ask({}, bob)).status, 'nowhere', 'for each member by themselves');
      assert.ok(said.length && !said.some(l => /airbnb|example|tomorrow|Claude/.test(l)), said.join('; '));
    } finally { global.setTimeout = real; }
  });
  await test('a password goes to the one page it was asked for, and never to what its tab went on to', () => {
    let n = 0; for (const f of fs.readdirSync(EXT).filter(f => /\.js$/.test(f))) for (const [, call] of fs.readFileSync(path.join(EXT, f), 'utf8').matchAll(/tabs\.sendMessage\(([^\n]*)/g)) if (/password|fillNow|signIn/.test(call.split('catch')[0])) { n++; assert.ok(/\{ documentId: doc \}\)/.test(call) && /\bon: new URL\(at\)\.origin/.test(call), f + ': ' + call.slice(0, 160)); }
    assert.strictEqual(n, 2); assert.ok(/msg\.on !== location\.origin\) return/.test(fs.readFileSync(path.join(EXT, 'content.js'), 'utf8')), 'and the page looks once more');
  });
  await test('a website\'s pages are those it lists itself, by section, and what it asks of programs is kept to', async () => {
    const { rulesOf, listIn, linksIn, pagesOf, sections, newest } = await import('../extension/pages.js'), at = p => 'https://a.example' + p, says = (...lines) => rulesOf(lines.join('\n'));
    const r = says('# hello', 'User-agent: GPTBot', 'Disallow: /', '', 'User-agent: *', 'Disallow: /private/', 'Disallow: /*?sort=', 'Allow: /private/open', 'Disallow: /*.php$', 'Crawl-delay: 7', '', 'Sitemap: https://a.example/map.xml   # ours', 'User-agent: Claude-User', 'Disallow: /');
    assert.deepStrictEqual(['/', '/private/x', '/private/open/y', '/list?sort=a', '/x.php', '/x.php5'].map(p => r.may(at(p))), [true, false, true, false, false, true], 'the longest rule that fits decides'); assert.deepStrictEqual([r.wait, r.lists, r.ai(at('/'))], [7, ['https://a.example/map.xml'], false], 'and one that shuts out what an AI maker sends for a person is read without an AI');
    assert.ok(says('').may(at('/')) && says('').ai(at('/')) && says('User-agent: *', 'Disallow:').may(at('/')) && !says('User-agent: *', 'Disallow: /').may(at('/'))); assert.ok(says('User-agent: MenchForChrome', 'Disallow:', 'User-agent: *', 'Disallow: /').may(at('/a')), 'what is said to us counts over what is said to all');
    assert.deepStrictEqual(listIn('<?xml version="1.0"?><sitemapindex xmlns="x"><sitemap><loc>https://a.example/1.xml</loc><lastmod>2024-01-02T10:00:00Z</lastmod></sitemap><sitemap><loc><![CDATA[https://a.example/2.xml?a=1&b=2]]></loc></sitemap></sitemapindex>').lists, [{ at: 'https://a.example/1.xml', day: '2024-01-02' }, { at: 'https://a.example/2.xml?a=1&b=2', day: '' }]);
    assert.deepStrictEqual(listIn('<urlset xmlns:image="i"><url><image:image><image:loc>https://a.example/p.jpg</image:loc></image:image><loc>https://a.example/g/one?x=1&amp;y=2</loc><lastmod>2026-05-01</lastmod><changefreq>Daily</changefreq></url></urlset>').pages, [{ at: 'https://a.example/g/one?x=1&y=2', day: '2026-05-01', often: 'daily' }]);
    assert.strictEqual(listIn('https://a.example/a\nhttps://a.example/b\n').pages.length, 2, 'a list of plain lines'); assert.deepStrictEqual(listIn('<html><a href="x">').pages, []); assert.deepStrictEqual(linksIn('<a class=x href="/g/a">A</a><a href=\'b?x=1&amp;y=2\'>B</a><a href=c>C</a>', 'https://a.example/d/'), ['https://a.example/g/a', 'https://a.example/d/b?x=1&y=2', 'https://a.example/d/c']);
    // a website with a list of lists, one shut part, a page of somebody else's, a file, and a language every address begins with
    const h = 'https://www.h.example/', list = xs => '<urlset>' + xs.map(([p, more = '']) => '<url><loc>' + (p.startsWith('http') ? p : h + p) + '</loc>' + more + '</url>').join('') + '</urlset>', many = (n, f) => Array.from({ length: n }, (_, i) => f(i)), web = { 'robots.txt': 'User-agent: *\nDisallow: /admin', 'sitemap.xml': '<sitemapindex><sitemap><loc>' + h + 'a.xml</loc></sitemap><sitemap><loc>' + h + 'b.xml</loc></sitemap></sitemapindex>',
      'a.xml': list([...many(24, n => ['en/guides/walk-' + n, '<lastmod>2026-0' + (1 + n % 9) + '-01</lastmod>']), ['en/guides'], ['admin/x'], ['https://elsewhere.example/x'], ['en/map.pdf']]), 'b.xml': list([...many(40, n => ['en/homes/home-' + n + '/', '<changefreq>daily</changefreq>']), ['en/about'], ['en/contact'], ...[2019, 2020, 2026].flatMap(y => many(3, n => ['en/blog/' + y + '/post-' + n]))]) };
    const get = of => async a => { const b = a.replace('https://h.example/', h), text = of(b); return { status: text === undefined ? 404 : 200, url: b, text: text || '' }; }, p = await pagesOf('https://h.example/en/guides/walk-1', get(a => web[a.replace(h, '')])), s = sections(p.pages);
    assert.deepStrictEqual([p.root, p.pages.length, p.from, p.shut, p.cut], [h, 76, 'list', '', false]); assert.deepStrictEqual(s.map(x => [x.name, x.pages.length]), [['Homes', 40], ['Guides', 25], ['Blog', 9], ['', 2]]); assert.ok(s[0].daily); assert.deepStrictEqual([s[2].years, s[3].some[0], newest(s[1].pages)[0].day], [['2019', '2026'], 'About', '2026-09-01']);
    const n = 'https://n.example/', none = await pagesOf(n + 'a', get(a => (a === n ? '<a href="/b/c">x</a><a href="/b/d#e">y</a><a href="https://o.example/">z</a>' : a === n + 'a' ? '<p>no link</p>' : undefined))); assert.deepStrictEqual([none.from, none.pages.map(x => x.at)], ['links', [n, n + 'b/c', n + 'b/d', n + 'a']], 'one without a list is read by the links on its front page');
    assert.strictEqual((await pagesOf(n + 'a', get(() => 'User-agent: *\nDisallow: /'))).shut, 'asked', 'one that asks to be left alone is left alone'); assert.strictEqual((await pagesOf(n + 'a', async a => ({ status: 503, url: a, text: '' }))).shut, 'later');
  });
  await test('what runs in a page carries all it uses, and leaves nothing there when the panel is closed', () => {
    const vm = require('vm'); for (const [file, name] of [['read.js', 'extract'], ['mark.js', 'inPage']]) { const src = fs.readFileSync(path.join(EXT, file), 'utf8'), at = src.indexOf('export function ' + name), end = src.indexOf('\n}\n', at) + 2; assert.ok(at >= 0 && end > at, name); const f = src.slice(at + 7, end); new vm.Script('(' + f + ')'); const inFile = [...src.slice(0, at).matchAll(/^(?:export )?(?:const|let|function) (\w+)/gm)].map(m => m[1]); for (const x of inFile) assert.ok(!new RegExp('\\b' + x + '\\b').test(f), name + ' reads ' + x + ', which is not in the page'); }
    const mark = fs.readFileSync(path.join(EXT, 'mark.js'), 'utf8'); assert.ok(/attachShadow\(\{ mode: 'closed' \}\)/.test(mark) && /e\.isTrusted/.test(mark) && /onDisconnect\.addListener\(end\)/.test(mark));
  });
  console.log('Mench for Chrome: ' + passed + ' tests passed');
})();
