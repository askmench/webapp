// Domains (apps/7763693.js): a member's own domain, from typed to live. DNS, Render and the outside world are stand-ins.
'use strict';
const assert = require('assert');
const D = require('./7763693');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const target = { host: 'mench-site.onrender.com', ip: '216.24.57.1' }, HOST = target.host, IP = target.ip;
const dns = (host, more = {}) => ({ host, zone: host.split('.').slice(-2).join('.'), root: host.split('.').length === 2, ns: ['ns01.domaincontrol.com'], a: [], aaaa: [], cname: [], www: [], wwwA: [], txt: [], caa: [], target: ['216.24.57.7'], ...more });
const state = (d, txt) => { const n = D.needs(d, { target, txt }); return { ok: n.ok, lines: Object.fromEntries(n.lines.map(l => [l.key, l.state])), all: n.lines }; };
(async () => {
  await test('a domain is read however it is typed', () => {
    for (const t of ['mybrand.com', ' MyBrand.com ', 'https://www.mybrand.com/shop?x=1', 'www.mybrand.com.', 'http://me@mybrand.com:8080/']) assert.strictEqual(D.tidy(t).host, 'mybrand.com', t);
    assert.strictEqual(D.tidy('shop.mybrand.co.uk').host, 'shop.mybrand.co.uk'); assert.deepStrictEqual(['mybrand.co.uk', 'mybrand.com.au', 'shop.mybrand.de', 'mybrand.coop.fr'].map(D.nameFrom), ['Mybrand', 'Mybrand', 'Mybrand Shop', 'Coop Mybrand'], 'what stands before the letters of a country is as Mench lists it'); assert.strictEqual(D.tidy('bücher.de').host, 'xn--bcher-kva.de');
    assert.strictEqual(D.tidy('').bad, 'empty'); assert.strictEqual(D.tidy('co.uk').host, 'co.uk', 'two parts are a name of their own where the first is no shared ending of three');
    for (const t of ['mybrand', '10.0.0.1', 'my brand', 'a..com', '-x.com', 'thing.local', 'x.test']) assert.ok(D.tidy(t).bad, t);
  });
  await test('the site is named from its domain', () => {
    assert.strictEqual(D.nameFrom('mybrand.com'), 'Mybrand'); assert.strictEqual(D.nameFrom('atlas-camp.org'), 'Atlas Camp');
    assert.strictEqual(D.nameFrom('shop.mybrand.co.uk'), 'Mybrand Shop'); assert.strictEqual(D.nameFrom('xn--bcher-kva.de'), 'Bücher');
  });
  await test('a root domain needs its address and its www, each said as it stands', () => {
    assert.deepStrictEqual(state(dns('mybrand.com')).lines, { a: 'missing', www: 'missing' });
    const wrong = state(dns('mybrand.com', { a: ['192.0.2.1'], www: ['shops.example.net'] })); assert.deepStrictEqual(wrong.lines, { a: 'wrong', www: 'wrong' }); assert.deepStrictEqual(wrong.all[0].now, ['192.0.2.1']);
    assert.deepStrictEqual(state(dns('mybrand.com', { a: [IP, '192.0.2.1'], www: [HOST] })).lines, { a: 'extra', www: 'ok' }, 'the old address beside the new one sends some visitors elsewhere');
    const right = state(dns('mybrand.com', { a: [IP], www: [HOST] })); assert.ok(right.ok);
    assert.ok(state(dns('mybrand.com', { a: ['216.24.57.7'], www: [HOST] })).ok, 'an ALIAS answers with the addresses of the host itself');
    assert.ok(!state(dns('mybrand.com', { a: [IP], www: ['mybrand.com'] })).ok, 'a www that only leads to the root proves nothing about whose domain it is');
  });
  await test('a subdomain needs one record', () => {
    assert.deepStrictEqual(state(dns('shop.mybrand.com')).all.map(l => [l.type, l.name, l.value]), [['CNAME', 'shop', HOST]]);
    assert.ok(state(dns('shop.mybrand.com', { cname: [HOST] })).ok);
    assert.deepStrictEqual(state(dns('shop.mybrand.com', { a: ['192.0.2.9'] })).lines, { sub: 'wrong' });
  });
  await test('what else can stand in the way: the orange cloud, an old AAAA, a list of who may make certificates', () => {
    const cf = { ns: ['ada.ns.cloudflare.com'] };
    assert.deepStrictEqual(state(dns('mybrand.com', { ...cf, a: ['104.21.3.4'], wwwA: ['172.67.1.1'], aaaa: ['2606:4700::1'] })).lines, { a: 'proxy', www: 'proxy' }, 'the AAAA is Cloudflare\'s own while it stands in front');
    const theirs = D.frontOf(cf.ns); assert.deepStrictEqual(['104.21.3.4', '188.114.97.3', IP, '8.8.8.8', '2606:4700::1'].map(theirs), [true, true, false, false, false]); assert.ok(![['ns1.somewhere.net'], [], ['ns51.domaincontrol.com']].some(ns => D.frontOf(ns)('104.21.3.4')), 'nobody else stands in front with those');
    assert.deepStrictEqual(state(dns('mybrand.com', { a: [IP], www: [HOST], aaaa: ['2001:db8::1'] })).lines, { a: 'ok', www: 'ok', aaaa: 'remove' });
    const caa = state(dns('mybrand.com', { a: [IP], www: [HOST], caa: [{ critical: 0, issue: 'digicert.com' }] })); assert.strictEqual(caa.all.filter(l => l.key === 'caa').length, 2); assert.ok(!caa.ok);
    assert.ok(state(dns('mybrand.com', { a: [IP], www: [HOST], caa: [{ issue: 'letsencrypt.org' }, { issue: 'pki.goog; cansignhttpexchanges=yes' }] })).ok);
  });
  await test('a line of their own is asked where the records prove nothing', () => {
    assert.ok(D.ledHere(dns('mybrand.com', { a: [IP] }), target) && D.ledHere(dns('shop.mybrand.com', { cname: [HOST] }), target) && !D.ledHere(dns('mybrand.com', { a: ['192.0.2.1'] }), target));
    const d = dns('mybrand.com', { a: [IP], www: [HOST] }); assert.ok(!state(d, 'mench-verify=abc').ok); assert.ok(state({ ...d, txt: ['v=spf1 -all', 'mench-verify=abc'] }, 'mench-verify=abc').ok);
    assert.strictEqual(state(dns('shop.mybrand.com'), 't').all.find(l => l.key === 'txt').name, '_mench.shop');
  });
  await test('who keeps the DNS is known by its name servers', () => {
    for (const [ns, who] of [['ns51.domaincontrol.com', 'GoDaddy'], ['dns1.registrar-servers.com', 'Namecheap'], ['ns-12.awsdns-01.com', 'Amazon Route 53'], ['ns-34.awsdns-04.co.uk', 'Amazon Route 53'], ['kim.ns.cloudflare.com', 'Cloudflare'], ['NS1.SQUARESPACEDNS.COM', 'Squarespace'], ['ns1085.ui-dns.biz', 'IONOS'], ['ns1.somewhere.net', undefined], ['cloudflare.com.example.net', undefined]]) assert.strictEqual((D.providerOf([ns]) || {}).name, who, ns);
    assert.strictEqual(D.providerOf([]), null);
  });
  await test('what a new site starts with is what Mench places under what it is for', () => {
    const kid = (id, born, value = '', kids = undefined) => ({ id, born, handle: 'Now' + id, name: 'Name ' + id, value, ...(kids ? { kids } : {}) });
    const got = D.kindsIn({ kids: [kid(1, 'sitekindsacommunity', '', [kid(10, 'feed'), kid(12, 'workspaces')]), kid(2, 'sitekindspropertymanagement', '', []), kid(3, 'sitekindsashop', '', [kid(13, 'orders')])] }, new Map([[1, new Set([11])], [2, new Set()]]));
    assert.deepStrictEqual(got.map(k => [k.key, k.name, k.apps.map(a => a.id), k.out]), [['community', 'Name 1', [10, 12], [11]], ['manager', 'Name 2', [], []], ['Now3', 'Name 3', [13], []]], 'a kind somebody placed there since goes by its handle');
    assert.deepStrictEqual(D.kindsIn(null), [], 'a Mench that holds no such list');
  });
  await test('a host is one of a site\'s whole hosts, never a part of one', () => { assert.deepStrictEqual(D.hostsIn('MyBrand.com, shop.mybrand.com'), ['mybrand.com', 'shop.mybrand.com']); assert.ok(!D.hostsIn('mybrand.com').includes('brand.com')); });
  await test('its DNS is asked of the domain\'s own name servers, and one that is not registered is said to be', async () => {
    const asked = []; class Resolver { setServers(s) { this.s = s; } async resolve(name, type) { asked.push([this.s[0], name, type]); const no = c => { throw Object.assign(new Error(c), { code: c }); };
      const z = { 'mybrand.com NS': ['NS1.x.net'], 'ns1.x.net A': ['10.0.0.5', '198.41.0.4'], 'mybrand.com A': [IP], 'www.mybrand.com CNAME': [HOST + '.'], [HOST + ' A']: ['216.24.57.7'], '_mench.mybrand.com TXT': [['mench-', 'verify=1']] }; return z[name + ' ' + type] || (name.includes('nowhere') ? no('ENOTFOUND') : no('ENODATA')); } }
    const read = D.dnsReader({ Resolver, target }), d = await read('mybrand.com');
    assert.deepStrictEqual([d.root, d.a, d.www, d.txt], [true, [IP], [HOST], ['mench-verify=1']]); assert.ok(asked.some(a => a[0] === '198.41.0.4' && a[1] === 'mybrand.com' && a[2] === 'A'), 'asked at its own name server');
    assert.ok(!asked.some(a => a[0].startsWith('10.')), 'a name server said to be inside this network is never asked');
    assert.strictEqual((await read('nowhere-at-all.com')).gone, true);
    class Silent { setServers() {} async resolve() { throw Object.assign(new Error('t'), { code: 'ETIMEOUT' }); } } const s = await D.dnsReader({ Resolver: Silent, target })('mybrand.com'); assert.ok(!s.gone && s.failed, 'no answer is not the same as not registered');
  });
  await test('a new site is a new space, so making one takes the right to start one, and so does making an entity one; another domain for a site of theirs takes nothing more', async () => {
    const { writes } = require('../tools/standin'), { Refuse } = require('../publish'), me = { id: 7, handle: 'ann' }, starts = { ...me, powers: ['maystartspaces'] }; class Say extends Error {} class Resolver { setServers() {} async resolve() { throw Object.assign(new Error('t'), { code: 'ETIMEOUT' }); } }
    const go = async (who, body, space = true) => { const wrote = [], run = async (sql, args) => writes(sql, args, c => { wrote.push(c.entity_in === 901 ? 'on its way: ' + c.value : c.entity_in === 902 ? 'a space' : 'else'); return 50; }) || (/AS space FROM/.test(sql) ? [{ id: 30, handle: 'Crew', name: 'Crew', creator: 7, space }] : []);
      const d = D({ q: run, pool: {}, pub: { Say, Refuse, clean: String }, born: { idsOf: async () => ({ connectingdomains: 901, workspaces: 902 }) }, sites: async () => [], freeHandle: async (_, name) => name, tasks: { create: async () => ({}) }, HOME: { id: 1 }, who: async () => [], write$: work => work(run), Resolver, target, answers: async () => false });
      const r = await d.make({ id: 1 }, who, { domain: 'mybrand.com', intent: '', ...body }).catch(e => e); return r instanceof Refuse ? (assert.ok(!wrote.length), 'no') : r instanceof Error ? r.stack : wrote.filter(w => w !== 'else').join(', '); };
    assert.deepStrictEqual([await go(me, {}), await go(starts, {}), await go(me, { site: 'Crew' }, false), await go(starts, { site: 'Crew' }, false), await go(me, { site: 'Crew' })], ['no', 'a space, on its way: mybrand.com', 'no', 'a space, on its way: mybrand.com', 'on its way: mybrand.com']);
  });
  await test('the intent that names Domains is begun there: its button takes the address its reference has', () => {
    const read = f => require('fs').readFileSync(require('path').join(__dirname, '..', f), 'utf8'); assert.match(read('apps/6287.js'), /begins: stand\.begins\.has\(b\)/);
    const [, rule] = /const begins = (.+);\n/.exec(read('apps/5736771.page.js')), to = p => { const a = new Function('p', 'LEGEND', 'opensTo', 'return ' + rule)({ nexts: [], ...p }, { appsOnIntent: { domains: { to: '/domains/{intent}', begins: true }, sheet: { to: '/sheet/{intent}' } } }, () => true); return a ? a.to : ''; };
    assert.strictEqual(to({ known: ['@MENCH', '@Domains'] }), '/domains/{intent}'); assert.strictEqual(to({ known: ['@Domains'], nexts: [{}] }) + to({ known: ['@Domains'], closedNexts: 1 }), '', 'one that leads on is gone through first');
    assert.strictEqual(to({ known: ['@Sheet', '#Domains'] }), '', 'an app that only shows an intent begins nothing');
  });
  if (process.env.MENCH_TEST_PG) await test('what our host says is wrong with a domain is told once, whichever server asks, and again only once it is another thing', async () => {
    const { Pool } = require('pg'), fs = require('fs'), path = require('path'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (sql, args) => (await pool.query(sql, args)).rows, mench = require('../interactions'), ID = require('../ids');
    try {
      await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
      const by = ID.ENTITY, entity = handle => mench.write(q, by, by, ID.ENTITY, { value: mench.entityOf({ handle, name: handle }) }), list = await entity('DomainHeldUpBy'), site = await entity('MyBrand'), write = work => require('../together')(pool, work);
      const says = (host, why) => D.heldUp(q, write, { list, site, host, why, by }), stands = async () => (await mench.links(q, { entity_in: list, entity_out: site }, 'l.value', 'l.value')).map(l => l.value);
      assert.deepStrictEqual([await says('mybrand.com', ''), await says('mybrand.com', 'none'), await says('mybrand.com', 'none'), await says('shop.mybrand.com', 'none')], [false, true, false, true]); assert.deepStrictEqual(await stands(), ['mybrand.com: none', 'shop.mybrand.com: none']);
      assert.deepStrictEqual([await says('mybrand.com', 'read'), await says('mybrand.com', ''), await says('mybrand.com', ''), await says('mybrand.com', 'read')], [true, true, false, true]); assert.deepStrictEqual(await stands(), ['mybrand.com: read', 'shop.mybrand.com: none']);
    } finally { await pool.end(); }
  });
  console.log(passed + ' domain tests passed');
})();
