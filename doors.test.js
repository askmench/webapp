// The doors: what may be written through each address, and who may go through it (server.js, DOORS). Run: node doors.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), acorn = require('acorn');
const src = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8'), at = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));

// The table as it is written: its groups, and the addresses in each
const table = acorn.parse('(' + at('{\n  anyone: {', '\n}).flatMap(') + '\n})', { ecmaVersion: 'latest' }).body[0].expression, groups = {}, all = new Map();
for (const g of table.properties) { groups[g.key.name] = g.value.properties.map(p => p.key.name || p.key.value); for (const name of groups[g.key.name]) { assert.ok(!all.has(name), name + ' is in the table twice'); all.set(name, g.key.name); } }
assert.deepStrictEqual(Object.keys(groups), ['anyone', 'member', 'here', 'person']); assert.ok(all.size > 100, 'every address is in the table');
assert.ok(!/req\.method === 'POST' && url === '\/api\/(?!media'|mydata\/file')/.test(src), 'an address written to stands in the table, or takes a file as it is');
for (const list of ['MORE', 'COUNTED', 'UNSAID']) for (const m of at('const ' + list + ' = new Set([', ']);').matchAll(/'([^']+)'/g)) assert.ok(all.has(m[1]), list + ' names ' + m[1] + ', which is no door');

// What nobody signed in is asked to be: signing in and out, and two that see for themselves who asks
assert.deepStrictEqual(groups.anyone.sort(), ['login/start', 'login/verify', 'logout', 'newnote', 'order', 'signup']);
// Never through a key: what makes or takes back a key, opens a secret, spends or moves money, lets another person in, or is an administrator's
for (const name of ['keys', 'connect', 'vault', 'teams', 'payroll', 'geniebilling/card/start', 'geniebilling/card/done', 'geniebilling/card', 'geniebilling/pay', 'geniebilling/admin', 'pms/act', 'pms/serve', 'allmodels/key', 'allmodels/read', 'duplicatecontacts', 'domains/make', 'domains/close', 'tasks/checkoutsync', 'contexthub', 'customagents']) assert.strictEqual(all.get(name), 'here', name);
// Nor through a loop: whoever signs in as another, a member's own past brought in, a fork, and the windows that ask an AI
for (const name of ['loginas', 'loginas/back', 'fork/make', 'mydata', 'mydata/bring', 'contextserver', 'context', 'aiedit', 'shareresults', 'distill', 'knowledgesources']) assert.strictEqual(all.get(name), 'person', name);

// Who each group lets through
const shut = new Function('Sx', at('function shut(who, me, req) {', '\nasync function through') + '\nreturn shut;')((handle, text) => text), req = site => ({ headers: site ? { 'sec-fetch-site': site } : {} });
const who = { visitor: null, member: { id: 5 }, key: { id: 5, viaKey: 1 }, loop: { id: 5, viaLoop: 1 } }, lets = group => Object.keys(who).filter(w => !shut(group, who[w], req('same-origin')));
assert.deepStrictEqual(Object.fromEntries(Object.keys(groups).map(g => [g, lets(g).join(' ')])), { anyone: 'visitor member key loop', member: 'member key loop', here: 'member loop', person: 'member' });
assert.deepStrictEqual(['member', 'here', 'person'].map(g => (shut(g, who.member, req('cross-site')) || [200])[0]), [200, 400, 400], 'a page of another site opens no door that is for this one\'s own pages');
assert.deepStrictEqual([shut('member', null, req())[0], shut('here', who.key, req())[1]], [401, 'Sign in on the site first']);
console.log('doors: ' + all.size + ' addresses, each with who may write through it: 1 test passed');
