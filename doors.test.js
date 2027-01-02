// https://mench.com/@3904955 Mench Tests
// The doors and the reads: what may be written through each address and what each gives, and to whom (server.js, DOORS and
// READS). Run: node doors.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), acorn = require('acorn');
const src = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8'), at = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));

// The table as it is written: its groups, and the addresses in each
const table = acorn.parse('(' + at('{\n  anyone: {', '\n}).flatMap(') + '\n})', { ecmaVersion: 'latest' }).body[0].expression, groups = {}, all = new Map();
for (const g of table.properties) { groups[g.key.name] = g.value.properties.map(p => p.key.name || p.key.value); for (const name of groups[g.key.name]) { assert.ok(!all.has(name), name + ' is in the table twice'); all.set(name, g.key.name); } }
assert.deepStrictEqual(Object.keys(groups), ['anyone', 'member', 'here', 'person']); assert.ok(all.size > 100, 'every address is in the table');
assert.ok(!/req\.method === 'POST' && url === '\/api\/(?!media'|mydata\/file'|gueststay\/photo'|slack')/.test(src), 'an address written to stands in the table, or takes a file as it is, or a call that another service signed');
for (const list of ['MORE', 'STILL', 'UNSAID']) for (const m of at('const ' + list + ' = new Set([', ']);').matchAll(/'([^']+)'/g)) assert.ok(all.has(m[1]), list + ' names ' + m[1] + ', which is no door');

// What nobody signed in is asked to be: signing in and out, two that see for themselves who asks, the one that counts a page a visitor opened, and the two that hear what broke on a page and what took long to open. None of these writes anything of who it was
assert.deepStrictEqual(groups.anyone.sort(), ['broke', 'forms', 'gueststay', 'homecodes', 'leadpage', 'login/link', 'login/start', 'login/verify', 'logout', 'new', 'opened', 'order', 'phone/page', 'signup', 'slow']);
// Never through a key: what makes or takes back a key, opens a secret, spends or moves money, lets another person in, or is an administrator's
for (const name of ['keys', 'connect', 'vault', 'spaces', 'payroll', 'geniebilling/card/start', 'geniebilling/card/done', 'geniebilling/card', 'geniebilling/automatic', 'geniebilling/details', 'geniebilling/pay', 'geniebilling/admin', 'pms/act', 'pms/serve', 'pms/mailback', 'calendar/event', 'invoices/sell', 'allmodels/key', 'allmodels/read', 'domains/make', 'domains/close', 'tasks/checkoutsync', 'chromeextension/keep', 'customagents']) assert.strictEqual(all.get(name), 'here', name);
// Nor through a loop: an intent sent to a list, whoever signs in as another, a member's own past brought in, a fork, and the windows that ask an AI
for (const name of ['tolist', 'loginas', 'loginas/back', 'loginas/link', 'fork/make', 'mydata', 'mydata/bring', 'contextserver', 'context', 'aiedit', 'shareresults', 'distill', 'knowledgesources']) assert.strictEqual(all.get(name), 'person', name);

// Who each group lets through
const shut = new Function('Sx', at('function shut(who, me, req) {', '\nasync function through') + '\nreturn shut;')(require('./say')), req = site => ({ headers: site ? { 'sec-fetch-site': site } : {} });
const who = { visitor: null, member: { id: 5 }, key: { id: 5, viaKey: 1 }, loop: { id: 5, viaLoop: 1 } }, lets = group => Object.keys(who).filter(w => !shut(group, who[w], req('same-origin')));
assert.deepStrictEqual(Object.fromEntries(Object.keys(groups).map(g => [g, lets(g).join(' ')])), { anyone: 'visitor member key loop', member: 'member key loop', here: 'member loop', person: 'member' });
assert.deepStrictEqual(['member', 'here', 'person'].map(g => (shut(g, who.member, req('cross-site')) || [200])[0]), [200, 400, 400], 'a page of another site opens no door that is for this one\'s own pages');
assert.deepStrictEqual([shut('member', null, req())[0], shut('here', who.key, req())[1]], [401, 'Sign in on the site first']);

// The reads, as they are written: whom each group answers, and the ones that hold what is a member's own or came through a connection
const readTable = acorn.parse('(' + at('const READS = new Map(Object.entries(', '\n}).flatMap(').slice('const READS = new Map(Object.entries('.length) + '\n})', { ecmaVersion: 'latest' }).body[0].expression, reads = new Map();
for (const g of readTable.properties) for (const r of g.value.properties) { const name = r.key.name || r.key.value; assert.ok(!reads.has(name), name + ' is read in two ways'); reads.set(name, g.key.name); }
assert.deepStrictEqual([...new Set(reads.values())], ['anyone', 'member', 'here', 'known']); assert.ok(reads.size > 120, 'every read is in the table');
for (const name of ['mydata', 'mydata/chat', 'mydata/memory', 'shareresults', 'modelarena', 'distill', 'knowledgesources', 'customagents', 'domains', 'genieai', 'genieai/facts', 'skills', 'unassign']) assert.strictEqual(reads.get(name), 'here', name + ' is read by a member on the site alone');
for (const name of ['vault', 'inbox', 'messages', 'work', 'drafts', 'loginas', 'loginas/links', 'payroll', 'geniebilling', 'spaces', 'loops']) assert.strictEqual(reads.get(name), 'member', name + ' is read by a member');
for (const name of ['listings', 'people', 'reservations', 'channels', 'licenses', 'customfields', 'msg/lines', 'msg/thread', 'manage']) assert.strictEqual(reads.get(name), 'known', name + ' refuses whoever is not signed in');
const readAt = new Function('READS', 'Sx', 'onSite', 'appShut', 'appAt', 'closed', 'ownName', 'yeses', at('async function readAt(', '\n}\n') + '\n}\nreturn readAt;')(new Map([['a', { who: 'anyone', run: (site, me, arg, rest) => rest.join('/') || 'all' }], ['app', { who: 'here', run: (site, me, arg, rest) => rest.join('/') }], ['a/b', { who: 'here', run: () => null }], ['m', { who: 'member', run: () => undefined }], ['k', { who: 'known', run: () => 1 }], ['c', { who: 'anyone', run: () => 1 }], ['d', { who: 'anyone', run: () => 1 }]]), (handle, text) => text, me => me && !me.viaKey ? me : null, (me, app) => (app === 'closed' ? 'This app is closed for now' : ''), p => (p === 'a/shut' ? 'closed' : ''),
  async (kind, p, most, me) => (p === 'c' || p === 'app/shut' ? [403, 'Not given to you'] : p === 'd' && !me ? [401, 'Sign in first'] : null), new Function('saidApps', at('const ownName = ', '\n') + '\nreturn ownName;')({ bornOf: h => h.toLowerCase() }), { lacking: async me => (me ? { power: 7 } : undefined) });      // (what Mench says: apps/10957.js)
(async () => {
  const says = async (path, me) => { const [status, out] = await readAt(path, {}, me); return status + ' ' + (out && out.signin ? 'sign in' : out && out.error ? out.error : out); };
  assert.deepStrictEqual([await says('a', null), await says('a/x/y', null), await says('nothing', who.member)], ['200 all', '200 x/y', '404 No such address'], 'what stands after a name is handed on, and an address nobody has is told as such');
  assert.deepStrictEqual([await says('a/b', null), await says('a/b', who.key), await says('a/b', who.member)], ['200 sign in', '200 sign in', '404 Not found'], 'read on the site alone');
  assert.deepStrictEqual([await says('m', null), await says('m', who.key), await says('k', null), await says('k', who.key)], ['200 sign in', '404 No such address', '401 Sign in first', '200 1']);
  assert.strictEqual(await says('a/shut', who.member), '403 This app is closed for now', 'an app that is closed gives nothing'); assert.deepStrictEqual((await readAt('a/shut', {}, who.member))[1].lacks, { power: 7 }, 'and says which superpower opens it');
  assert.deepStrictEqual([await says('app/Open', who.member), await says('app/Shut', who.member)], ['200 Open', '403 Not given to you'], 'an app whose page is said on Mench is opened by its own name');
  assert.deepStrictEqual([await says('c', who.member), await says('d', null), await says('d', who.member)], ['403 Not given to you', '200 sign in', '200 1'], 'what Mench opens to fewer is given to them alone, and a visitor is shown the sign-in');

  // a text asked for by a name its entity or intent had before is at the name it has now
  const were = { '@teams': 'Spaces', '#putpeopleinteams': 'PutPeopleInSpaces' }, textNow = new Function('formerly', at('const textNow = ', '\n') + '\nreturn textNow;')(async (sign, name) => were[sign + name.toLowerCase()] || null);
  assert.deepStrictEqual(await Promise.all(['/@Teams.md', '/PutPeopleInTeams.md', '/about.md', '/@Teams', '/api/teams.md'].map(textNow)), ['/@Spaces.md', '/PutPeopleInSpaces.md', '', '', '']);

  // every address the page asks for, or writes to, is there to answer
  const page = require('./pageparts').code(), lost = new Set(), elsewhere = /^(pulse$|media|mydata\/file|export\.(json|md)|ext\/|site$|v1\b)/, known = (table, path) => table.has(path) || table.has(path.split('/')[0]);
  for (const [, verb, path] of page.matchAll(/\b(get|peekAt|fetch|intent|ask)\(\s*'\/api\/([a-z0-9/.]+)/g)) if (!elsewhere.test(path)) { const p = path.replace(/\/$/, ''); if (!(verb === 'intent' ? known(all, p) : known(reads, p) || known(all, p))) lost.add(verb + ' ' + p); }
  assert.deepStrictEqual([...lost], [], 'the page asks for an address that nothing answers');

  // every entity the page names, by the handle it was born with, is sent to it: among WORDS, or as a menu. One that is not shows that
  // handle for a name, and an app of it is not found at the handle it wears today
  const { MENUS, BARS, ROOTS } = require('./apps/7748583'), sent = new Set([...Object.keys(new Function('ID', at('const WORDS = {', '\n// The fields of an interaction') + '\nreturn WORDS;')(require('./ids'))), ...Object.keys(MENUS), ...ROOTS, ...Object.keys(BARS), ...Object.values(BARS).flat()].map(h => h.toLowerCase()));
  const named = [...page.matchAll(/\b(?:H|W|pic|word)\('([A-Za-z][A-Za-z0-9]*)'/g), ...['APP_VIEWS', 'PART_VIEWS', 'PAGE_APPS', 'RULE'].flatMap(t => [...new RegExp('const ' + t + ' = \\{([^}]*)\\}').exec(page)[1].matchAll(/: '([A-Za-z0-9]+)'/g)])].map(m => m[1]);
  assert.ok(named.length > 500); assert.deepStrictEqual([...new Set(named)].filter(h => !sent.has(h.toLowerCase())), [], 'the page names an entity the server does not send: add it to WORDS, server.js');
  

// (`app` is any app whose page is said on Mench, each by its own name behind it: appAt.) The app each address is the doing of is Mench's to say (@AppAddresses, callOf in apps/6287.js; here as it said so, apps/6287.test.json): closed with its app, or kept to whoever was given it. Those that are no single app's are named here, so a new address is one or the other
const store = require('./apps/6287')({ ai: {}, said: { now: () => new Map([['recentlycreated', {}], ['supplyorders', {}]]) } }), appAt = p => store.callOf(p), said$ = require('./apps/6287.test.json');      // (the page of both is said on Mench. The list at the foot of the menu asks for the first, and an order of the second is opened at a shop: apps/7703601.js)
for (const list of ['AppAddresses', 'AppPageReads']) for (const app of Object.keys(said$[list])) assert.ok(store.drawn().includes(app), '@' + list + ' names ' + app + ', and apps/6287.js draws no such app');
const NONE = 'app logout login signup new order preview intents seen drafts naming shown act report react step discover opened broke slow website keep leftmenu manage ai pms connect pins spaces sendpreview context aiedit versions offers articles everyside tolist me legend savedviews numbers interactions apps forest covers menucounts widgets fonts timeline intent entity source tree search searchguide names glance peek mine points suggest handle handles formsettings writemenu readers agents apidocs homes law entities ties yesorno loginas/back tasks/checkoutsync tasks/checkoutsetup phone/site phone/store phone/read phone/write phone/page tray'.split(' ');
for (const p of ['phone/site', 'phone/store', 'phone/read', 'phone/write', 'phone/page']) assert.ok(all.has(p) || reads.has(p), p); for (const p of ['phone/site', 'phone/store', 'phone/read', 'phone/write', 'phone/page', 'login/start', 'logout', 'pms/act', 'tasks/checkoutsync']) assert.strictEqual(appAt(p), '', p + ' is no app\'s, whatever Mench says: closed with one, nobody could sign in, or what goes on by itself would stop'); assert.deepStrictEqual(['inbox', 'phone', 'ai/usage', 'gueststay/photo', 'nothing'].map(appAt), ['messages', 'messages', 'aiusage', 'yourstay', '']);
assert.deepStrictEqual([...all.keys(), ...reads.keys()].filter(p => !appAt(p) && !NONE.includes(p) && !NONE.includes(p.split('/')[0])).sort(), [], 'say on Mench which app this is an address of (@AppAddresses, and apps/6287.test.json), or here that it is no single app\'s');
// What the page of each app asks first: what Mench says of it (@AppPageReads), else the address called as the app was born (pageReads, server.js). The rest ask nothing until their reader does something, and Mench Tests does not ask itself
const asksNothing = store.drawn().filter(b => store.howOf(b) !== 'inside' && b !== 'recentlycreated' && !store.readsOf(b) && !reads.has(b)); assert.deepStrictEqual(asksNothing.sort(), ['earn', 'guestlist', 'join', 'login', 'logout', 'sourceduplicates', 'whotofollow'], 'say on Mench what its page reads (@AppPageReads, and apps/6287.test.json), or here that it reads nothing');
for (const [app, path] of Object.entries(said$.AppPageReads)) assert.ok(reads.has(path.split('?')[0]) || /^(app|ext)\//.test(path), app + ' is said to read ' + path + ', which is no address');
// Whom each is open to is said by an entity Mench holds (apps/10957.js): one laid for Mench is asked for by an address
const { namesOf } = require('./apps/10957')({ q: null, home: () => 0, admins: new Set(), things: () => [], appOf: p => (p.startsWith('app/') ? p.slice(4) : appAt(p)) }), said = ['supplyorders', 'fix'].map(b => 'app/' + b), asked = new Set([...[...all.keys(), ...said].flatMap(p => namesOf('Do', p)), ...[...reads.keys(), ...said].flatMap(p => namesOf('See', p))]);      // (said: the apps whose page is said on Mench, which a test has none of)
assert.deepStrictEqual(require('./tray').entities.map(e => e.handle).filter(h => /^May(See|Do)[A-Z]/.test(h) && !asked.has(h.toLowerCase())), [], 'no address asks whom this is open to');
console.log('doors: ' + all.size + ' addresses written to and ' + reads.size + ' read, each with whom it is for: 1 test passed');
})().catch(e => { console.error(e); process.exitCode = 1; });
