// Context Server (apps/7694841.js): the rules that need no ledger, what a key is and is not given, and that it is wired where it must be.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const C = require('./7694841'), api = require('./3901682'), mcp = require('../mcp');
let passed = 0; const tests = [];
const test = (name, fn) => tests.push(async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } });

test('what is given: only the kinds turned on, each at the level chosen, masked as the member\'s guardrails mask', () => {
  const x = (hashtag, text, from = 'own') => ({ hashtag, title: hashtag, text, from });
  const open = { instructions: [x('OpenRule', 'Be plain.')], memory: [x('OpenFact', 'The door is blue. Mail ann@example.com')], knowledge: [x('Doc', 'A part.')] };
  const all = { instructions: [x('OpenRule', 'Be plain.'), x('PrivateRule', 'Never quote margins.')], memory: [x('OpenFact', 'The door is blue. Mail ann@example.com'), x('PrivateFact', 'The code is kept by the manager.')], knowledge: [x('Doc', 'A part.'), x('PrivateDoc', 'A private part.')] };
  const mask = t => t.replace(/\S+@\S+/g, '[email 1]');
  const got = C.given({ instructions: 'all', skills: 'off', memory: 'open', knowledge: 'off' }, open, all, mask);
  assert.deepStrictEqual(Object.keys(got), ['instructions', 'memory'], 'a kind that is off is not there at all');
  assert.deepStrictEqual(got.instructions.map(i => i.post), ['OpenRule', 'PrivateRule']); assert.deepStrictEqual(got.memory.map(i => i.post), ['OpenFact'], 'at "open", nothing only its member reads');
  assert.strictEqual(got.memory[0].text, 'The door is blue. Mail [email 1]');
  assert.deepStrictEqual(C.given({}, open, all), {}, 'with nothing turned on, nothing is given');
  assert.ok(C.given({ knowledge: 'all' }, open, { knowledge: [x('Long', 'w '.repeat(9000))] }).knowledge[0].text.length <= C.MOST.each + 2);
});
test('a memory sent back as a post: limited to its member right under its words, a memory, naming the key, and no sign in it references anything', () => {
  const t = C.memoryText({ me: 7, memory: 14, text: 'The fuse is in the grey box,\nask @Sam about #Rules', key: 'My @bot' }).split('\n');
  assert.deepStrictEqual(t.slice(1, 4), [';@7', '@14', '']);
  assert.ok(!/[@#](?=[A-Za-z0-9])/.test(t[0]) && !/[@#](?=[A-Za-z0-9])/.test(t[4]) && /by the key My/.test(t[4]) && t.length === 5);
});
test('a member\'s instructions and skills as one file that says where it came from', () => {
  const f = C.fileOf({ site: 'https://mench.com', handle: 'Shervin', instructions: [{ post: 'HouseStyle', title: 'House style', text: 'Answer plainly.' }], skills: [{ post: 'GuestReply', title: 'Guest reply', text: 'When: a guest writes.\nHow: warmly.' }] });
  assert.ok(f.startsWith('# Context of @Shervin on https://mench.com\n') && f.includes('https://mench.com/about') && f.includes('## Instructions\n\n### House style\n\nAnswer plainly.') && f.includes('## Skills\n\n### Guest reply') && f.endsWith('\n'));
  assert.ok(!C.fileOf({ site: 's', handle: 'h' }).includes('## '), 'a kind with nothing in it has no heading');
});
test('off until its member turns it on; turned on only by them, signed in on the site; a key that only reads sends nothing back', async () => {
  class Say extends Error {}
  let links = [], wrote = [], gathered = [];
  const q = async (sql, args) => /SELECT min\(u\.id\) AS id/.test(sql) ? [{ born: 'contextserver', id: 12 }, { born: 'contextserved', id: 13 }].filter(u => args[0].includes(u.born))
    : /FROM mench\.links WHERE type = \$1 AND user_in = \$2 AND creator = \$2/.test(sql) ? links.filter(l => l.me === args[1]) : [];
  const pool = { connect: async () => ({ query: async (sql, args) => { if (/p_voids/.test(sql)) links = links.filter(l => l.id !== args[3]); else if (/mench\.append/.test(sql)) links.push({ id: links.length + 100, me: args[3], user_out: args[4], value: args[5] }); return { rows: [] }; }, release() {} }) };
  const brief = { kinds: async () => ({ instructions: { id: 21, handle: 'AIInstructions', name: 'AI Instructions' }, skills: { id: 22, handle: 'AISkills', name: 'AI Skills' }, memory: { id: 23, handle: 'AIMemory', name: 'AI Memory' }, knowledge: { id: 24, handle: 'AIKnowledge', name: 'AI Knowledge' } }) };
  const ai = { brief, contextFor: async (site, me, text, alone) => { gathered.push([me.id, text, alone]); return { used: { instructions: [{ hashtag: alone ? 'PrivateRule' : 'OpenRule', title: 'R', text: 'A rule', from: 'own' }], memory: [{ hashtag: 'Fact', title: 'F', text: 'A fact', from: 'own' }] }, mask: t => t }; } };
  const pub = { Say, writeOne: async (run, o) => { wrote.push(o.text); return { id: 9, hashtag: 'Mem', limited: true }; } };
  const k = C({ q, pool, pub, ai }), me = { id: 5, handle: 'ann' }, key = { id: 5, handle: 'ann', viaKey: true, scope: 'write', keyName: 'bot' }, site = { id: 1 };
  let r = await k.give(site, key, { for: 'a question' });
  assert.ok(r.ok && r.on === false && Object.keys(r.context).length === 0 && gathered.length === 0, 'while it is off nothing is even gathered');
  await assert.rejects(k.remember(site, key, { text: 'A memory.' }), Say, 'and no memory is taken');
  await assert.rejects(k.act(site, key, { do: 'set', kind: 'memory', to: 'all' }), Say, 'a key cannot turn it on'); await assert.rejects(k.act(site, { ...me, viaLoop: true }, { do: 'set', kind: 'memory', to: 'all' }), Say, 'nor a loop');
  await assert.rejects(k.act(site, me, { do: 'set', kind: 'everything', to: 'all' }), Say); await assert.rejects(k.act(site, me, { do: 'set', kind: 'memory', to: 'maybe' }), Say);
  assert.strictEqual(links.length, 0);
  r = await k.act(site, me, { do: 'set', kind: 'instructions', to: 'open' }); assert.deepStrictEqual([r.ok, r.chains, r.set.instructions], [true, 1, 'open']);
  assert.strictEqual((await k.act(site, me, { do: 'set', kind: 'instructions', to: 'open' })).chains, 0, 'set to what it is: nothing is written');
  r = await k.give(site, key, { for: 'a question' });
  assert.deepStrictEqual([r.on, Object.keys(r.context), r.context.instructions[0].post], [true, ['instructions'], 'OpenRule']); assert.deepStrictEqual(gathered, [[5, 'a question', false]], 'at "open" nothing is gathered as for the member alone');
  r = await k.act(site, me, { do: 'set', kind: 'instructions', to: 'all' }); assert.strictEqual(r.chains, 2, 'the link before is voided, and the new one written'); assert.strictEqual(links.length, 1);
  assert.strictEqual((await k.give(site, key, { for: 'q' })).context.instructions[0].post, 'PrivateRule');
  await k.act(site, me, { do: 'set', kind: 'memory', to: 'open' });
  await assert.rejects(k.remember(site, { ...key, scope: 'read' }, { text: 'A memory.' }), Say, 'a key that only reads sends nothing back');
  await assert.rejects(k.remember(site, key, { text: ' ' }), Say);
  r = await k.remember(site, key, { text: 'The fuse is in the grey box.' }); assert.ok(r.ok && r.post === 'Mem' && /^The fuse is in the grey box\.\n;@5\n@23\n\n.*by the key bot\.$/.test(wrote[0]), wrote[0]);
  r = await k.act(site, me, { do: 'set', kind: 'instructions', to: 'off' }); await k.act(site, me, { do: 'set', kind: 'memory', to: 'off' });
  assert.strictEqual(links.length, 0); assert.strictEqual((await k.give(site, key, { for: 'q' })).on, false, 'turned off: nothing from that moment');
  assert.strictEqual(await k.count(me), 0);
});
test('each app may have a setting of its own, and a space is given with the closed notes kept to it, by name and for the words that bear on it', async () => {
  class Say extends Error {}
  let links = [], next = 100; const asks = [], by = [];
  const q = async (sql, args) => /SELECT min\(u\.id\) AS id/.test(sql) ? [{ born: 'contextserver', id: 12 }, { born: 'contextserved', id: 13 }].filter(u => args[0].includes(u.born)) : /^SELECT num FROM/.test(sql) ? links.filter(l => l.user_out === 12) : /FROM mench\.links WHERE type = \$1 AND user_in = \$2 AND creator = \$2/.test(sql) ? links : [];
  const pool = { connect: async () => ({ query: async (sql, args) => { if (/p_voids/.test(sql)) links = links.filter(l => l.id !== args[3]); else if (/mench\.append/.test(sql)) links.push({ id: next++, user_out: args[4], value: args[5], num: args[6] }); return { rows: [] }; }, release() {} }) };
  const x = (hashtag, from, space) => ({ hashtag, title: hashtag, text: hashtag + ' words', from, space });
  const ai = { brief: { kinds: async () => ({ instructions: { id: 21, name: 'AI Instructions' }, memory: { id: 23, name: 'AI Memory' } }) }, contextFor: async (site, me, text, alone, spaces) => { asks.push([alone, spaces]); return { never: null, mask: t => t.replace('0100', '…'), used: spaces ? { instructions: [x('SpaceRule', 'space', { handle: 'Crew' }), x('MyRule', 'own', { handle: 'Crew' })] } : { instructions: [x('MyRule', 'own')] } }; } };
  const giving = async (me, names, o) => { by.push([names, o.spaces, !!o.bearing]); return names.map(n => ({ of: n, text: n + ' call 0100' })); };
  const k = C({ q, pool, pub: { Say }, ai, giving, spaces: async () => [{ id: 7, handle: 'Crew', name: 'Crew', above: [] }, { id: 8, handle: 'Sub', name: 'Sub', above: [7] }, { id: 9, handle: 'Left', name: 'Left', opens: false }], keys: async () => [{ id: '55', name: 'Claude', may: 'write', via: 'agent' }] });
  const me = { id: 5, handle: 'ann' }, key = { id: 5, handle: 'ann', viaKey: true, scope: 'write', keyLink: '55' }, site = { id: 1 };
  await k.act(site, me, { do: 'set', kind: 'instructions', to: 'open' });
  await assert.rejects(k.act(site, me, { do: 'space', space: 'Left', on: true }), Say, 'a space they do not open'); await assert.rejects(k.act(site, me, { do: 'set', kind: 'memory', to: 'all', key: '99' }), Say, 'an app they do not have'); await assert.rejects(k.act(site, me, { do: 'space', space: 'Crew', on: true, key: '55' }), Say, 'an app without a setting of its own is given what every app is');
  let r = await k.act(site, me, { do: 'own', on: true, key: '55' }); assert.deepStrictEqual([r.chains, r.set.instructions], [2, 'open'], 'it begins as what every app is given');
  await k.act(site, me, { do: 'space', space: '@Crew', on: true, key: '55' }); r = await k.give(site, key, { for: 'the roof', about: '@Heron, #Plan nonsense' });
  assert.deepStrictEqual(r.context.instructions.map(i => [i.post, i.from, i.space]), [['MyRule', 'own', undefined], ['SpaceRule', 'space', 'Crew']]); assert.deepStrictEqual(asks[asks.length - 1], [true, [7]]);
  assert.deepStrictEqual(by, [[['@Heron', '#Plan'], [7], false], [['@Crew'], [7], true]], 'what it asked about by name, then its spaces where they bear on the words'); assert.ok(r.about.every(a => / call …$/.test(a.text)), 'masked as the member\'s guardrails mask');
  by.length = 0; r = await k.give(site, { ...key, keyLink: '56' }, { for: 'the roof' }); assert.deepStrictEqual([r.context.instructions.length, r.spaces, by.length], [1, [], 0], 'another app is given what every app is: no space');
  r = await k.page(site, me, { key: '55' }); assert.deepStrictEqual([r.at, r.own, r.apps[0].own, r.spaces.map(t => [t.handle, t.on, t.under])], ['55', true, true, [['Crew', true, 1], ['Sub', undefined, 0]]]); assert.strictEqual((await k.page(site, me)).spaces[0].on, undefined);
  r = await k.act(site, me, { do: 'own', on: false, key: '55' }); assert.strictEqual(links.length, 1, 'its own setting ended: every app\'s stands'); assert.strictEqual((await k.give(site, key, { for: 'x' })).spaces.length, 0);
});
(async () => { for (const t of tests) await t(); if (!process.exitCode) console.log('contextserver: ' + passed + ' tests passed'); })();
