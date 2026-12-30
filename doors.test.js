// https://mench.com/@3904955 Test Cases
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
assert.ok(!/req\.method === 'POST' && url === '\/api\/(?!media'|mydata\/file'|gueststay\/photo')/.test(src), 'an address written to stands in the table, or takes a file as it is');
for (const list of ['MORE', 'STILL', 'UNSAID']) for (const m of at('const ' + list + ' = new Set([', ']);').matchAll(/'([^']+)'/g)) assert.ok(all.has(m[1]), list + ' names ' + m[1] + ', which is no door');

// What nobody signed in is asked to be: signing in and out, and two that see for themselves who asks
assert.deepStrictEqual(groups.anyone.sort(), ['gueststay', 'login/link', 'login/start', 'login/verify', 'logout', 'new', 'order', 'signup']);
// Never through a key: what makes or takes back a key, opens a secret, spends or moves money, lets another person in, or is an administrator's
for (const name of ['keys', 'connect', 'vault', 'spaces', 'payroll', 'geniebilling/card/start', 'geniebilling/card/done', 'geniebilling/card', 'geniebilling/automatic', 'geniebilling/details', 'geniebilling/pay', 'geniebilling/admin', 'pms/act', 'pms/serve', 'pms/mailback', 'calendar/event', 'invoices/sell', 'allmodels/key', 'allmodels/read', 'duplicatecontacts', 'domains/make', 'domains/close', 'tasks/checkoutsync', 'chromeextension/keep', 'customagents']) assert.strictEqual(all.get(name), 'here', name);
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
for (const name of ['mydata', 'mydata/chat', 'mydata/memory', 'shareresults', 'modelarena', 'distill', 'knowledgesources', 'customagents', 'duplicatecontacts', 'domains', 'genieai', 'genieai/facts', 'skills', 'unassign']) assert.strictEqual(reads.get(name), 'here', name + ' is read by a member on the site alone');
for (const name of ['vault', 'inbox', 'messages', 'work', 'drafts', 'loginas', 'loginas/links', 'payroll', 'geniebilling', 'spaces', 'loops']) assert.strictEqual(reads.get(name), 'member', name + ' is read by a member');
for (const name of ['listings', 'people', 'reservations', 'channels', 'licenses', 'customfields', 'msg/lines', 'msg/thread', 'manage', 'saved']) assert.strictEqual(reads.get(name), 'known', name + ' refuses whoever is not signed in');
const readAt = new Function('READS', 'Sx', 'onSite', 'appShut', 'appAt', at('async function readAt(', '\n}\n') + '\n}\nreturn readAt;')(new Map([['a', { who: 'anyone', run: (site, me, arg, rest) => rest.join('/') || 'all' }], ['a/b', { who: 'here', run: () => null }], ['m', { who: 'member', run: () => undefined }], ['k', { who: 'known', run: () => 1 }]]), (handle, text) => text, me => me && !me.viaKey ? me : null, (me, app) => (app === 'closed' ? 'This app is closed for now' : ''), p => (p === 'a/shut' ? 'closed' : ''));
(async () => {
  const says = async (path, me) => { const [status, out] = await readAt(path, {}, me); return status + ' ' + (out && out.signin ? 'sign in' : out && out.error ? out.error : out); };
  assert.deepStrictEqual([await says('a', null), await says('a/x/y', null), await says('nothing', who.member)], ['200 all', '200 x/y', '404 No such address'], 'what stands after a name is handed on, and an address nobody has is told as such');
  assert.deepStrictEqual([await says('a/b', null), await says('a/b', who.key), await says('a/b', who.member)], ['200 sign in', '200 sign in', '404 Not found'], 'read on the site alone');
  assert.deepStrictEqual([await says('m', null), await says('m', who.key), await says('k', null), await says('k', who.key)], ['200 sign in', '404 No such address', '401 Sign in first', '200 1']);
  assert.strictEqual(await says('a/shut', who.member), '403 This app is closed for now', 'an app that is closed gives nothing');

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
  const named = [...page.matchAll(/\b(?:H|W|pic|word)\('([A-Za-z][A-Za-z0-9]*)'/g), ...['APP_VIEWS', 'PAGE_APPS', 'RULE'].flatMap(t => [...new RegExp('const ' + t + ' = \\{([^}]*)\\}').exec(page)[1].matchAll(/: '([A-Za-z0-9]+)'/g)])].map(m => m[1]);
  assert.ok(named.length > 500); assert.deepStrictEqual([...new Set(named)].filter(h => !sent.has(h.toLowerCase())), [], 'the page names an entity the server does not send: add it to WORDS, server.js');
  

// (`app` is any app whose page is said on Mench, each by its own name behind it: appAt.) The app each address is the doing of (DOING, server.js): closed with its app, or kept to whoever was given it. Those that are no single app's are named here, so a new address is one or the other
const drawn = new Set(require('./apps/6287')({ ai: {} }).drawn());
const doing = new Function(at('const DOING = {', '\nconst appAt') + '\nreturn DOING;')(), appAt = p => doing[p] ?? doing[p.split('/')[0]];
for (const [k, app] of Object.entries(doing)) assert.ok(!app || drawn.has(app), k + ' is said to be the doing of ' + app + ', and apps/6287.js draws no such app');
const NONE = 'app logout login signup new order preview intents seen drafts naming shown act report react step discover website keep leftmenu manage ai pms connect pins spaces sendpreview context aiedit versions tolist me legend numbers interactions apps forest menucounts widgets fonts timeline intent entity source tree search searchguide names glance peek mine points suggest handle handles formsettings writemenu readers agents apidocs gifs homes'.split(' ');
assert.deepStrictEqual([...all.keys(), ...reads.keys()].filter(p => appAt(p) === undefined && !NONE.includes(p.split('/')[0])).sort(), [], 'say in DOING (server.js) which app this is the doing of, or here that it is no single app\'s');
console.log('doors: ' + all.size + ' addresses written to and ' + reads.size + ' read, each with whom it is for: 1 test passed');
})().catch(e => { console.error(e); process.exitCode = 1; });
