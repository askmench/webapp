// Tests for apps/5699954.js: who may make an AI app act through a connection, what is carried out at once, and what waits to be
// approved. Run: node apps/5699954.test.js
'use strict';
const assert = require('assert');
const acts = require('./5699954');
require('../skills').stub();                                   // what a model is told is on Mench: here each skill stands in as the bare list of what it holds
require('../zones').stub({ site: 'America/Vancouver' });
const { PmsError } = require('./43017'), { fits, writes } = require('../tools/standin'), { STANDS, PART } = require('./5699954.kept');
const BORN = { pmsactions: 4000, actiontool: 4001, actionabout: 4002, actionwith: 4003, actionchanges: 4004, actionstands: 4005, actionholdsuntil: 4006 };      // the lists a proposal is said on

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
class Say extends Error {}
const refused = async (work, like) => { try { await work(); } catch (e) { assert.ok(e instanceof Say, 'said to the member, not a fault: ' + e.message); assert.ok(like.test(e.message), e.message); return e; } assert.fail('it was not refused'); };

// A pretend Mench and connection code: member 1 made connection 50 (@Host, read and write) and connection 51 (@Code, read);
// member 2 made connection 60. Intent 900 names all three, and thing 70, which connection 50 keeps.
// Connection 52 (@Tools, member 1's) is to an app that reads its actions from its service for each connection, as an
// MCP server's tools are (apps/5707023.js): intent 902 names it, and intent 903 names thing 71, a tool it keeps. Intent 917 names
// intent 72, a tool it wrote as an intent, and intent 918 names intent 73, something else it wrote.
function world({ may = { 50: 'write', 51: 'read', 52: 'write', 60: 'write' }, down = false, overview = null, beside, clock, ours, declined } = {}) {      // overview(conns): what the connections module says of a member's connections (the connections line)
  const ran = [], links = [], logs = [], asked = [], time = { now: 1765000000000 };      // (Friday evening, 5 December 2025, in Vancouver)
  const TOOLS = [{ key: 'peek', name: 'peek', kind: 'PMSTools', takes: { 'at?': 'what to look at' }, tells: 'Look, and change nothing.', run: async (client, given) => { ran.push(['peek', given]); return { answered: 'saw ' + (given.at || 'it') }; } },
    { key: 'poke', name: 'poke', kind: 'PMSTools', changes: true, takes: { at: 'what to poke' }, tells: 'Poke something.', plan: async (client, given) => ({ on: 'Poke', with: { args: given }, says: 'Call Poke with ' + JSON.stringify(given), shows: [{ path: 'poke', what: 'given', lines: ['{}'] }] }), run: async (client, w) => { ran.push(['poke', w]); return { said: 'Poked' }; } }];
  const tools = { who: 'The MCP server', whoIn: 'an MCP server', born: 'MCPServer', actKinds: ['PMSTools'], holds: async (client, { only = [] } = {}) => ['ToolBox, with 2 tools' + (only.length ? ': the intent names ' + only.join(', ') : '')],
    actsFor: async (client, { only = [], key = '' } = {}) => { asked.push({ only, key }); if (down) throw new PmsError('The MCP server did not answer', { kind: 'network' }); return key ? TOOLS.filter(t => t.key === key) : only.length ? TOOLS.filter(t => only.includes(t.name)) : TOOLS; } };
  const adapter = (who, born) => ({ who, born, holds: async () => [who + ' thing (id-1)'],
    acts: [{ key: 'look', kind: 'Things', takes: { 'what?': 'what to look at' }, tells: 'Look at a thing.', run: async (client, given) => { ran.push(['look', who, given]); if (given.what === 'boom') throw new PmsError('It is not there', { said: 'no such thing' }); if (given.what === 'fault') throw new Error('a fault with secret-detail'); return { saw: given.what || 'everything', big: given.what === 'big' ? 'x'.repeat(50000) : undefined }; } },
      { key: 'change', kind: 'Things', changes: true, takes: { to: 'what it becomes' }, tells: 'Change a thing.',
        plan: async (client, given, ctx) => { ran.push(['plan', who, given]); if (!given.to) throw new PmsError('Say what it becomes'); return { on: 'thing', with: { to: given.to, signs: ctx.signs }, says: 'Change the thing to ' + given.to, shows: [{ path: 'a.js', what: 'changed', lines: ['- old', '+ ' + given.to] }] }; },
        run: async (client, w) => { ran.push(['run', who, w]); if (w.to === 'refuse') throw new PmsError('The service said no', { kind: 'refused', said: 'not allowed' }); if (w.to === 'silent') throw new PmsError('It did not answer', { kind: 'network' }); if (w.to === 'slow') await new Promise(r => setTimeout(r, 40)); return { said: 'It is ' + w.to + ' now', address: 'https://example.test/1' }; } }] });
  const conns = { 50: { id: 50, handle: 'Host', creator: 1, site: 2738, adapter: adapter('Render', 'Render') }, 51: { id: 51, handle: 'Code', creator: 1, site: 2738, adapter: adapter('GitHub', 'GitHub') }, 60: { id: 60, handle: 'Theirs', creator: 2, site: 2738, adapter: adapter('Render', 'Render') },
    52: { id: 52, handle: 'Tools', creator: 1, site: 2738, adapter: tools } };
  const q = async (sql, args) => {
    const made = writes(sql, args, c => links.push({ ...c, id: 1001 + links.length, creator: c.by, time: new Date(1765000000000) })); if (made) return made;
    if (/ AS born, c\.id/.test(sql)) return Object.entries({ ...BORN, ...(ours ? { mench: 2738 } : {}) }).map(([born, id]) => ({ born, id })); if (/^SELECT min\(u\.id\)/.test(sql)) return [];
    if (/FROM mench\.active_links l JOIN mench\.interactions c/.test(sql)) return links.filter(fits(sql, args));
    if (/FROM mench\.active_links l WHERE l\.intent_in = \$1/.test(sql)) return args[0] === 900 ? [{ id: 50 }, { id: 51 }, { id: 60 }, { id: 70 }, { id: 999 }] : args[0] === 901 ? [{ id: 70 }] : args[0] === 902 ? [{ id: 52 }] : args[0] === 903 ? [{ id: 71 }] : args[0] === 904 ? [{ id: 71 }, { id: 52 }] : [];
    if (/SELECT DISTINCT p\.id, p\.entity_creator AS creator FROM mench\.active_links l JOIN/.test(sql)) return args[0] === 917 ? [{ id: 72, creator: 52 }] : args[0] === 918 ? [{ id: 73, creator: 52 }, { id: 74, creator: 1 }, { id: 75, creator: 2 }] : [];
    // a thing is under the connection that brought it in, by a link that connection wrote itself (apps/3900164.pmsimport.js); or under one its member placed it under
    if (/l\.entity_out = \$1 AND l\.entity_type = \d+ AND \(l\.entity_creator = l\.entity_in OR l\.entity_creator = \$2\)/.test(sql)) return args[0] === 70 ? [{ id: 12 }, { id: 50 }] : args[0] === 71 ? [{ id: 52 }] : [];
    if (/FROM mench\.active_entities u WHERE u\.id = \$1/.test(sql)) return [{ id: args[0], handle: args[0] === 4000 ? 'AIActions' : args[0] === 3000 ? 'ModelX' : 'U' + args[0], name: 'Name ' + args[0] }];
    if (/FROM mench\.active_intents p WHERE p\.id = ANY/.test(sql)) return [{ id: 77, hashtag: 'NeverBlue' }].filter(r => args.flat().map(Number).includes(r.id));
    throw new Error('not asked for here: ' + sql.slice(0, 80));
  };
  const pms = {
    reach: async id => (conns[id] ? { conn: conns[id], own: { id: conns[id].site }, at: { pmsactions: 4000 }, me: { id: conns[id].creator } } : null),
    adapterOf: c => c.adapter, permOf: async id => may[id] || 'none', clientFor: async id => ({ of: id }),
    ...(overview ? { overview: async () => overview(conns) } : {}),
    engine: { pmsIdOf: async (connId, kind, objId) => (connId === 52 && kind === 'PMSTools' && [71, 72].includes(objId) ? 'peek' : '') }
  };
  const pool = { connect: async () => ({ query: async (sql, args) => ({ rows: /^(BEGIN|COMMIT|ROLLBACK|SELECT pg_advisory)/.test(sql) ? [] : await q(sql, args) }), release() {} }) };
  const pub = { Say }, A = acts({ clock, q, pool, pms, pub, beside, ours, declined, log: l => logs.push(l), now: () => time.now }); A.pub = pub;
  // what stands of the proposals: who wrote it, on which list, and what it says
  const told = () => links.map(l => [l.creator, Object.keys(BORN).find(k => BORN[k] === l.entity_out), l.value]);
  return { A, ran, links, told, logs, conns, asked, time };
}
// what the next question says of all that was found, as one text
const saidOf = t => t.turns().map(x => x.text).join('\n\n');
const me = { id: 1, handle: 'Shervin' }, intent = { id: 900 }, by = { id: 3000, handle: 'ModelX' };

(async () => {
  await test('what was read is kept for the member who asked alone: as the connection it came through, with what was asked for and found', async () => {
    const { A, links } = world(), a = await A.acting(me, intent, { model: 'ModelX' }), wrote = [], write = pubLike => { let id = 700; return async (run, o) => { wrote.push(o); return { id: ++id, limited: pubLike }; }; };
    await a.round([{ do: 'look', on: 'host', with: { what: 'a @gate' } }, { do: 'look', on: 'code', with: { what: 'boom' } }, { do: 'change', on: 'host', with: { to: 'blue' } }, { do: 'look', on: 'code', with: {} }]);
    A.pub.writeOne = write(true); const told = await a.kept(null, { id: 2738 }, 'Is the #gate shut?');
    assert.deepStrictEqual(told.map(t => t.intent), [701, 702], 'what was read: not what failed, nor a change it only proposed'); assert.strictEqual(links.length, 0); assert.ok(told[0].chars > 0);
    assert.deepStrictEqual(wrote.map(w => [w.me, w.site]), [[{ id: 50, admin: false }, { id: 2738 }], [{ id: 51, admin: false }, { id: 2738 }]], 'written as the connection');
    const lines = wrote[0].text.split('\n'); assert.deepStrictEqual(lines.slice(0, 4), ['Look: a gate', ';@1', '@4000 ' + acts.SAYS.say('read', 'look'), ''], 'its limit right under its title');
    assert.ok(/ModelX/.test(lines[4]) && /2025-12-06/.test(lines[4]) && /Is the gate shut\?/.test(lines[4]) && lines.slice(6).join('\n').startsWith('saw: '), wrote[0].text);
    assert.ok(!/[@#](?=[A-Za-z])/.test(wrote.map(w => w.text).join('\n').replace(/^[;]?@\d+.*$/gm, '')), 'and nothing it found references anything');
    A.pub.writeOne = write(false); await assert.rejects(a.kept(null, { id: 2738 }, 'x'), /not limited/, 'never written in the open by mistake');
    const none = await A.acting(me, intent, { model: 'ModelX' }); assert.deepStrictEqual(await none.kept(null, { id: 2738 }, 'x'), []);
  });
  await test('what was found is said in lines: each thing under its name, with every value it holds', () => {
    assert.deepStrictEqual(acts.inLines({ stays: [{ guest: 'Sam', nights: 2, paid: false, note: 'two\nlines', none: null, home: { name: 'Kits' } }], tags: ['a'], total: 0 }),
      ['stays:', '   1. guest: Sam', '      nights: 2', '      paid: false', '      note: two\n         lines', '      home:', '         name: Kits', 'tags:', '   - a', 'total: 0']);
    assert.deepStrictEqual([acts.inLines('words\nof a tool'), acts.inLines(null)], [['words\nof a tool'], ['']]);
  });

  await test('a reply is read as actions only when it is nothing but actions', () => {
    assert.deepStrictEqual(acts.wantsOf('{"actions":[{"do":" Look ","on":"@Host","with":{"what":"a"}},{"do":"x"},{"nothing":1},"text"]}'), [{ do: 'look', on: 'host', with: { what: 'a' } }, { do: 'x', on: '', with: {} }]);
    assert.deepStrictEqual(acts.wantsOf('```json\n{"actions":[{"do":"look","with":["not","this"]}]}\n```'), [{ do: 'look', on: '', with: {} }]);
    assert.strictEqual(acts.wantsOf('{"title":"An answer","actions":[{"do":"look"}]}'), null, 'an answer that also lists actions is an answer');
    assert.strictEqual(acts.wantsOf('{"actions":[]}'), null); assert.strictEqual(acts.wantsOf('Just words'), null); assert.strictEqual(acts.wantsOf('{"actions":"look"}'), null); assert.strictEqual(acts.wantsOf('{broken'), null);
    assert.strictEqual(acts.wantsOf(JSON.stringify({ actions: Array.from({ length: 20 }, () => ({ do: 'look' })) })).length, acts.MOST.each);
    assert.deepStrictEqual(acts.objectIn('before {"a":1} after'), { a: 1 }); assert.strictEqual(acts.objectIn('[1,2]'), null);
  });

  await test('an intent acts only through the connections its own writer made, by name or by what one keeps', async () => {
    const { A } = world();
    assert.deepStrictEqual((await A.named(me, 900)).map(c => c.conn.handle), ['Host', 'Code'], 'not the one another member made, and each once');
    assert.deepStrictEqual((await A.named(me, 901)).map(c => c.conn.handle), ['Host'], 'the connection that keeps the thing the intent names');
    assert.deepStrictEqual(await A.named({ id: 3, handle: 'Other' }, 900), []); assert.deepStrictEqual(await A.named(null, 900), []);
    assert.strictEqual(await A.acting({ id: 3, handle: 'Other' }, intent), null, 'nothing is told to a model about a connection that is not its asker\'s');
    assert.deepStrictEqual((await world({ may: { 50: 'none', 51: 'none' } }).A.named(me, 900)), [], 'a connection at none is not offered');
  });

  await test('the model is told what each connection holds and may do: at read, no change', async () => {
    const { A } = world(), t = await A.acting(me, intent, { model: 'ModelX' });
    assert.strictEqual(t.conns, 2);
    assert.ok(/connection = Host\n *holds = {3}Render thing \(id-1\)/.test(t.rules), t.rules);
    const host = t.rules.split('connection = Code')[0], code = t.rules.split('connection = Code')[1];
    assert.ok(/action = look; does = Look at a thing\.;\s+takes: what = what; optional = true; means = what to look at;/.test(host) && /action = change; changes = true;/.test(host), host);
    assert.ok(/action = look;/.test(code) && !/action = change;/.test(code) && /read only = true/.test(code), 'at read the change is not offered, and the model is told why');
    assert.strictEqual(saidOf(t), '', 'nothing found yet');
  });

  await test('a reading is carried out at once and put before the model; a change is planned and kept, never run', async () => {
    const { A, ran, logs } = world(), t = await A.acting(me, intent, { model: 'ModelX', signs: 'Proposed by @ModelX.' });
    await t.round([{ do: 'look', on: 'host', with: { what: 'a' } }, { do: 'change', on: 'host', with: { to: 'blue' } }, { do: 'change', on: 'code', with: { to: 'red' } }, { do: 'dance', on: 'host', with: {} }, { do: 'look', on: 'nobody', with: {} }, { do: 'look', on: '', with: {} }]);
    assert.deepStrictEqual(ran, [['look', 'Render', { what: 'a' }], ['plan', 'Render', { to: 'blue' }]], 'the change at Render was planned; the one through the connection that only reads was not even looked up');
    assert.ok(!ran.some(r => r[0] === 'run'), 'nothing that changes anything was run');
    assert.strictEqual(t.proposed(), 1);
    const said = saidOf(t);
    assert.ok(/round = 1; action = look; connection = Host; given = \{"what":"a"\};\n\{"saw":"a"\}/.test(said));
    assert.ok(/"proposed":"Change the thing to blue","mind":"\(proposed\) member = Shervin;"/.test(said));
    assert.ok(/\(read only\)/.test(said) && /\(no such action\) others = look, change;/.test(said) && /\(not named\) member = Shervin; name = nobody; others = @Host, @Code;/.test(said));
    assert.ok(/\(act again\)$/.test(said));
    assert.ok(logs.some(l => /ModelX acted for member 1 on intent 900, round 1: look, change, change, dance, look, look$/.test(l)) && !logs.some(l => /blue|"what"/.test(l)), 'the log names the actions and nothing they were given');
  });

  await test('a model is told what day it is, by the clock that what it looks up goes by', async () => {
    const { A } = world({ clock: async () => ({ day: 'Wednesday 2026-12-30', hour: '17:00', zone: 'America/Vancouver' }) }), { rules } = await A.acting(me, intent); assert.ok(/day = Wednesday 2026-12-30/.test(rules) && /hour = 17:00/.test(rules) && /zone = America\/Vancouver/.test(rules), rules);
    const none = await world({ clock: async () => { throw new Error('no clock'); } }).A.acting(me, intent); assert.ok(none && !/day = /.test(none.rules), 'one that cannot be read holds no answer back');
  });

  await test('each round of what was found is a part of its own, and what one question held stands in the next as it was: a maker reads it from what it kept', async () => {
    const { A } = world(), t = await A.acting(me, intent), look = what => t.round([{ do: 'look', on: 'host', with: { what } }]); assert.deepStrictEqual(t.turns(), []);
    await look('a'); const one = t.turns(); await look('b'); await look('c'); const all = t.turns(x => x.replace('"saw":"c"', '"saw":"[masked]"'));
    assert.deepStrictEqual([one.length, all.length], [1, 3]); assert.strictEqual(all[0].text, one[0].text, 'what was sent before was written anew'); assert.ok(/"saw":"b"/.test(all[1].text) && !/"saw":"a"/.test(all[1].text) && /\[masked\]/.test(all[2].text));
    assert.deepStrictEqual(all.map(x => [x.turn, x.cache]), [[true, false], [true, false], [true, true]], 'the last of them is where the next question goes on'); assert.ok(all.every(x => /\(act again\)$/.test(x.text)));
  });

  await test('an error nobody counted on goes to the log by its kind alone, and to the model as one that did not answer; what is offered is what may be done', async () => {
    const w = world(), secret = () => { throw Object.assign(new Error('connect to 10.0.0.7 with secret-detail'), { code: 'ECONNRESET' }); }; w.conns[50].adapter.holds = secret; const t = await w.A.acting(me, intent, { model: 'ModelX' });
    assert.ok(/not reached/.test(t.rules) && !/secret-detail|10\.0\.0\.7/.test(t.rules)); await t.round([{ do: 'look', on: 'host', with: { what: 'fault' } }]); assert.ok(!/secret-detail/.test(saidOf(t) + w.logs.join('\n')) && w.logs.some(l => /look through connection 50 failed: Error$/.test(l)), w.logs.join('\n'));
    const only = await world().A.acting(me, intent, { model: 'ModelX', readOnly: true }); await only.round([{ do: 'dance', on: 'host', with: {} }]); assert.ok(/\(no such action\) others = look;/.test(saidOf(only)), saidOf(only));
  });
  await test('what went wrong is said to the model in words, and a fault says nothing of itself', async () => {
    const { A } = world(), t = await A.acting(me, intent);
    await t.round([{ do: 'look', on: 'host', with: { what: 'boom' } }, { do: 'look', on: 'host', with: { what: 'fault' } }, { do: 'change', on: 'host', with: {} }]);
    const said = saidOf(t);
    assert.ok(/"problem":"It is not there \(Render said: no such thing\)"/.test(said) && /"problem":"\(not done\)"/.test(said) && /"problem":"Say what it becomes"/.test(said));
    assert.ok(!/secret-detail/.test(said)); assert.strictEqual(t.proposed(), 0);
  });

  await test('what is found is cut to what a model should be handed, the oldest first, and the rounds end', async () => {
    const { A } = world(), t = await A.acting(me, intent);
    for (let r = 0; r < acts.MOST.rounds; r++) { assert.ok(t.wants('{"actions":[{"do":"look"}]}'), 'round ' + (r + 1)); await t.round(Array.from({ length: 2 }, () => ({ do: 'look', on: 'host', with: { what: 'big' } }))); }
    const said = saidOf(t);
    assert.ok(said.length < acts.MOST.kept + 4000, 'no more than is kept: ' + said.length); assert.ok(/\(found so far\) dropped = \d+;/.test(said) && /"cut_short":"\(cut short\) most = /.test(said));
    assert.ok(/\(last round\)$/.test(said)); assert.strictEqual(t.wants('{"actions":[{"do":"look"}]}'), null, 'after the last round a reply is an answer, whatever it asks for');
    const many = await world().A.acting(me, intent);
    await many.round(Array.from({ length: 6 }, (_, i) => ({ do: 'change', on: 'host', with: { to: 'c' + i } }))); await many.round([{ do: 'change', on: 'host', with: { to: 'c7' } }]);
    assert.strictEqual(many.proposed(), acts.MOST.proposals); assert.ok(/\(proposed enough\) most = 6;/.test(saidOf(many)));
  });

  await test('a proposal is a line of the lead, and everything said of it a link of its own, written by the model at the answer', async () => {
    const { A, links, told } = world(), t = await A.acting(me, intent, { signs: 'Proposed by @ModelX.' });
    await t.round([{ do: 'change', on: 'host', with: { to: '#7 @all' } }]);
    assert.deepStrictEqual(await t.lines(), ['@AIActions Change the thing to 7 all'], 'a reference to the list, and words an intent reads as words');
    assert.strictEqual(await t.keep(by, { id: 950 }), 1);
    assert.ok(links.every(l => l.site === 2738 && l.entity_in === 50 && l.intent_in === 950 && l.num === 1), 'on the site of the connection, for it, at the answer');
    assert.deepStrictEqual(told(), [[3000, 'pmsactions', 'Change the thing to #7 @all'], [3000, 'actiontool', 'change'], [3000, 'actionabout', 'thing'], [3000, 'actionwith', 'to: #7 @all'], [3000, 'actionwith', 'signs: Proposed by @ModelX.'], [3000, 'actionchanges', PART.changed + ' a.js\n- old\n+ #7 @all']]);
  });

  await test('a proposal shows to the member who made its connection, and to nobody else', async () => {
    const { A } = world(), t = await A.acting(me, intent);
    await t.round([{ do: 'change', on: 'host', with: { to: 'blue' } }]); await t.keep(by, { id: 950 });
    const mine = await A.asked(me, [950, 951]);
    assert.deepStrictEqual([...mine.keys()], [950]);
    assert.deepStrictEqual(mine.get(950), [{ n: 1, state: 'waiting', stands: '', connection: 'Host', says: 'Change the thing to blue', shows: [{ path: 'a.js', what: 'changed', is: PART.name('changed'), lines: ['- old', '+ blue'] }], by: { handle: 'ModelX', name: 'Name 3000' }, can: true, said: '', at: 1765000000000, rule: undefined }]);
    assert.ok(!JSON.stringify(mine.get(950)).includes('signs'), 'what it would be run with stays on the server');
    assert.strictEqual((await A.asked({ id: 2, handle: 'Other' }, [950])).size, 0); assert.strictEqual((await A.asked(null, [950])).size, 0);
  });

  await test('approved by its member, it is carried out once: their yes is written before, and what came of it after, as the connection', async () => {
    const { A, ran, told, conns } = world(), t = await A.acting(me, intent);
    await t.round([{ do: 'change', on: 'host', with: { to: 'blue' } }]); await t.keep(by, { id: 950 }); const kept = told().length;
    await refused(() => A.decide({ id: 2 }, { intent: 950, n: 1, approve: true }), /That proposal is not there/);
    await refused(() => A.decide(null, { intent: 950, n: 1, approve: true }), /Sign in first/);
    await refused(() => A.decide(me, { intent: 950, n: 2, approve: true }), /That proposal is not there/);
    assert.ok(!ran.some(r => r[0] === 'run')); const change = conns[50].adapter.acts[1], run = change.run; change.run = async (...a) => { ran.push(['said by then', told().slice(kept)]); return run(...a); };
    assert.deepStrictEqual(await A.decide(me, { intent: 950, n: 1, approve: true }), { ok: true, state: 'done', stands: 'ActionCarriedOut', said: 'It is blue now https://example.test/1' });
    assert.deepStrictEqual(ran.filter(r => r[0] !== 'plan'), [['said by then', [[1, 'actionstands', STANDS.approved]]], ['run', 'Render', { to: 'blue', signs: '' }]]);
    assert.deepStrictEqual(told().slice(kept), [[1, 'actionstands', STANDS.approved], [50, 'actionstands', STANDS.say('done', 'It is blue now https://example.test/1')]], 'nothing is written over');
    await refused(() => A.decide(me, { intent: 950, n: 1, approve: true }), /dealt with already/);
    assert.strictEqual(ran.filter(r => r[0] === 'run').length, 1);
    assert.deepStrictEqual((await A.asked(me, [950])).get(950).map(a => [a.state, a.stands, a.can, a.said]), [['done', STANDS.name('done'), false, 'It is blue now https://example.test/1']]);
  });
  await test('it waits until the last day it is of use on is over, and one with no such day so long as Mench says; then it asks for nobody, and is done by whoever says so once more', async () => {
    const { A, ran, links, time } = world(), t = await A.acting(me, intent), states = async () => (await A.asked(me, [950])).get(950).map(a => [a.state, a.can].join()), day = (d, h = '12:00') => { time.now = Date.parse(d + 'T' + h + ':00-08:00'); }, MOST = acts.MOST.days;
    assert.strictEqual(MOST, 3); assert.deepStrictEqual(acts.wantsOf('{"actions": [{"do": "change", "with": {}, "until": "2025-12-20"}, {"do": "change", "until": "tonight"}]}'), [{ do: 'change', on: '', with: {}, until: '2025-12-20' }, { do: 'change', on: '', with: {} }]);
    await t.round([{ do: 'change', on: 'host', with: { to: 'blue' } }, { do: 'change', on: 'host', with: { to: 'red' }, until: '2025-12-20' }, { do: 'change', on: 'host', with: { to: '2025-12-10' } }]); await t.keep(by, { id: 950 });
    assert.deepStrictEqual(links.filter(l => l.entity_out === BORN.actionholdsuntil).map(l => [l.num, l.value]), [[2, '2025-12-20'], [3, '2025-12-10']], 'the day it says, and a day it would be done with');
    day('2025-12-08', '21:45'); assert.deepStrictEqual(await states(), ['waiting,true', 'waiting,true', 'waiting,true']); day('2025-12-08', '21:47'); assert.deepStrictEqual(await states(), ['over,false', 'waiting,true', 'waiting,true']);
    day('2025-12-10', '23:59'); assert.strictEqual((await states())[2], 'waiting,true'); day('2025-12-11', '00:00'); assert.strictEqual((await states())[2], 'over,false'); day('2025-12-20', '23:59'); assert.strictEqual((await states())[1], 'waiting,true'); day('2025-12-21', '00:00'); assert.strictEqual((await states())[1], 'over,false');
    const no = await A.decide(me, { intent: 950, n: 1, approve: true }); assert.deepStrictEqual([no.ok, no.state, ran.some(r => r[0] === 'run')], [false, 'over', false]); assert.ok(/time has passed/.test(no.error) && /time has passed/.test(no.stands));
    assert.strictEqual((await A.decide(me, { intent: 950, n: 1, approve: true, late: true })).state, 'done'); assert.strictEqual((await A.decide(me, { intent: 950, n: 2, approve: false })).state, 'declined'); assert.deepStrictEqual(await states(), ['done,false', 'declined,false', 'over,false']);
    assert.deepStrictEqual(acts.became((await A.asked(me, [950])).get(950)).map(x => [x.done, x.declined, x.waits, x.passed]), [[true, false, false, false], [false, true, false, false], [false, false, false, true]], 'and whoever goes on with that is told');
  });
  await test('why it was declined stands with the word of whoever declined it, and with the rule that was made of it', async () => {
    const { A, links } = world(), t = await A.acting(me, intent); await t.round([{ do: 'change', on: 'host', with: { to: 'blue' } }]); await t.keep(by, { id: 950 });
    await refused(() => A.no(me, { intent: 950, n: 1 }), /you declined/); await A.decide(me, { intent: 950, n: 1, approve: false }); await refused(() => A.no({ id: 2 }, { intent: 950, n: 1 }), /not there/); await refused(() => A.no(null, { intent: 950, n: 1 }), /Sign in first/);
    const p = await A.no(me, { intent: 950, n: 1 }); assert.deepStrictEqual([p.answer, p.by, p.says, p.with, p.said, p.rule], [950, 3000, 'Change the thing to blue', { to: 'blue', signs: '' }, '', 0]); await p.because('Never blue', 77);
    assert.deepStrictEqual(links.slice(-1).map(l => [l.creator, l.entity_out, l.entity_in, l.intent_in, l.intent_out, l.value]), [[1, BORN.actionstands, 50, 950, 77, STANDS.say('declined', 'Never blue')]]); const [row] = (await A.asked(me, [950])).get(950); assert.deepStrictEqual([row.state, row.said, row.rule], ['declined', 'Never blue', 'NeverBlue']);
  });
  await test('one that was approved and never said what came of it was cut off: nobody knows whether it was done, and it is not done again', async () => {
    const { A, ran, links, conns } = world(), t = await A.acting(me, intent); await t.round([{ do: 'change', on: 'host', with: { to: 'blue' } }, { do: 'change', on: 'host', with: { to: 'slow' } }]); await t.keep(by, { id: 950 });
    links.push({ ...links.find(l => l.num === 1), id: 2000, entity_out: BORN.actionstands, creator: 1, value: STANDS.approved }); const states = async () => (await A.asked(me, [950])).get(950).map(a => [a.state, a.can]);
    assert.deepStrictEqual(await states(), [['refused', false], ['waiting', true]]); assert.match((await A.asked(me, [950])).get(950)[0].said, /^Render did not answer, so it is not known whether this was done/); await refused(() => A.decide(me, { intent: 950, n: 1, approve: true }), /dealt with already/);
    const going = A.decide(me, { intent: 950, n: 2, approve: true }); await new Promise(r => setTimeout(r, 15)); assert.deepStrictEqual((await states())[1], ['approved', false], 'while it is carried out it says so'); await going; assert.deepStrictEqual((await states())[1], ['done', false]);
    // a fault of the code says the same, and no word of itself
    const w = world(), v = await w.A.acting(me, intent); await v.round([{ do: 'change', on: 'host', with: { to: 'blue' } }]); await v.keep(by, { id: 951 }); w.conns[50].adapter.acts[1].run = async () => { throw new Error('a fault with secret-detail'); }; await assert.rejects(w.A.decide(me, { intent: 951, n: 1, approve: true }), /secret-detail/);
    const [row] = (await w.A.asked(me, [951])).get(951); assert.strictEqual(row.state, 'refused'); assert.ok(/not known whether this was done/.test(row.said) && !/secret/.test(row.said)); assert.ok(ran.length && conns[50]);
  });

  await test('what its member declined before is no proposal any more, whichever model makes it, unless one that was told so proposes it once more', async () => {
    const seen = [], declined = { before: async (who, p) => { seen.push([who.id, p.tool, p.with]); return p.with.to === 'blue' ? { key: 'blue', says: 'They declined this on Monday' } : null; } }, { A, links } = world({ declined }), t = await A.acting(me, intent, { model: 'ModelX' }), blue = { do: 'change', on: 'host', with: { to: 'blue' } };
    await t.round([blue, { do: 'change', on: 'host', with: { to: 'red' } }]); assert.strictEqual(t.proposed(), 1); assert.ok(/They declined this on Monday/.test(saidOf(t))); assert.deepStrictEqual(seen[0], [1, 'change', { to: 'blue', signs: '' }]);
    await t.round([blue]); assert.strictEqual(t.proposed(), 2, 'told so, it says that the question asks for just that'); await t.keep(by, { id: 950 }); assert.ok(links.length > 0);
  });
  await test('what an answer hands over waits at it beside what it proposes, by a number of its own, for as long as its member says, and reminds nobody', async () => {
    const { put } = require('../skills'), did = []; require('../born').forget(); put('TestKeep', 'Keep it.\nabout: what\ntitle: what', undefined, true, { tasks: 71001, changes: 71008 });
    const keep = { key: 'keep_it', is: 'TestKeep', keeps: true, takes: ['about', 'title'], plan: async (c, g) => { if (!g.title) throw new PmsError('Say it'); return { on: g.about, with: { text: g.title + '\n\nFrom May on\n\n@' + g.about + '\n;@' + (g.about === 'Shervin' ? 'Shervin' : 'Hosts') }, says: 'Keep ' + g.title, shows: [] }; }, run: async (c, w, ctx) => { did.push([w.text.split('\n')[0], ctx.until, ctx.answer]); return { said: 'Remembered', address: '/Made' }; } };
    const ours = { born: 'MENCH', who: 'Mench', has: async () => true, acts: [], more: [keep] }, no = { before: async (who, p) => (/tea/.test(p.with.text) ? { key: 'tea', says: 'no' } : null) }, { A, time } = world({ ours, declined: no }), site = { id: 2738 };
    const t = await A.acting(me, intent, { model: 'ModelX' }); await t.round([{ do: 'change', on: 'host', with: { to: 'blue' } }]); await t.keep(by, { id: 950 });
    assert.strictEqual(await A.handOver(me, site, { by: 3000, answer: 950, key: 'keep_it', rows: [{ about: 'Harbour', title: 'The heater is loud' }, { about: 'Shervin', title: 'I like tea' }, { about: 'Shervin' }, { about: 'Shervin', title: 'I am in Toronto', until: '2025-12-20' }] }), 2);
    const rows = (await A.asked(me, [950])).get(950); assert.deepStrictEqual(rows.map(r => [r.n, r.keep]), [[1, undefined], [2, { title: 'The heater is loud', more: 'From May on', of: 'Harbour', reads: 'Hosts', until: undefined }], [3, { title: 'I am in Toronto', more: 'From May on', of: '', reads: '', until: '2025-12-20' }]]);
    assert.deepStrictEqual(rows.map(r => r.can), [true, true, true]); const waits = await A.waiting(me); assert.deepStrictEqual([...waits.values()].flat().map(r => r.n), [1], 'it counts in nothing that waits'); assert.strictEqual(await A.handOver(me, site, { by: 3000, answer: 950, key: 'nothing', rows: [{}] }), 0);
    const press = (n, holds) => A.decide(me, { intent: 950, n, approve: true, late: true, holds, site }); assert.strictEqual((await press(2, 'week')).state, 'done'); await press(3, 'day'); assert.deepStrictEqual(did, [['The heater is loud', '2025-12-12', 950], ['I am in Toronto', '2025-12-20', 950]]); time.now += 1;
    assert.strictEqual((await A.decide(me, { intent: 950, n: 1, approve: true, holds: 'week' })).state, 'done', 'of anything else for how long says nothing'); require('../born').forget();
  });
  await test('declined, it is never carried out; and two approvals at once carry it out once', async () => {
    const a = world(), t = await a.A.acting(me, intent);
    await t.round([{ do: 'change', on: 'host', with: { to: 'blue' } }, { do: 'change', on: 'host', with: { to: 'slow' } }]); await t.keep(by, { id: 950 });
    assert.deepStrictEqual(await a.A.decide(me, { intent: 950, n: 1, approve: false }), { ok: true, state: 'declined', stands: 'ActionDeclined' });
    await refused(() => a.A.decide(me, { intent: 950, n: 1, approve: true }), /was declined/);
    const both = await Promise.allSettled([a.A.decide(me, { intent: 950, n: 2, approve: true }), a.A.decide(me, { intent: 950, n: 2, approve: true })]);
    assert.deepStrictEqual(both.map(b => b.status).sort(), ['fulfilled', 'rejected']); assert.ok(/being carried out right now/.test(both.find(b => b.status === 'rejected').reason.message));
    assert.deepStrictEqual(a.ran.filter(r => r[0] === 'run').map(r => r[2].to), ['slow']);
  });

  await test('a service that says no, or does not answer, leaves it not taken, in words; a connection that only reads carries out nothing', async () => {
    const a = world(), t = await a.A.acting(me, intent);
    await t.round([{ do: 'change', on: 'host', with: { to: 'refuse' } }, { do: 'change', on: 'host', with: { to: 'silent' } }, { do: 'change', on: 'host', with: { to: 'blue' } }]); await t.keep(by, { id: 950 });
    assert.deepStrictEqual(await a.A.decide(me, { intent: 950, n: 1, approve: true }), { ok: true, state: 'refused', stands: 'ActionNotTaken', said: 'The service said no (not allowed)' });
    const silent = await a.A.decide(me, { intent: 950, n: 2, approve: true });
    assert.strictEqual(silent.state, 'refused'); assert.ok(/Render did not answer, so it is not known whether this was done\. Look there before asking again/.test(silent.said));
    await refused(() => a.A.decide(me, { intent: 950, n: 2, approve: true }), /dealt with already/);
    const c = world({ may: { 50: 'write' } });
    const v = await c.A.acting(me, intent); await v.round([{ do: 'change', on: 'host', with: { to: 'blue' } }]); await v.keep(by, { id: 950 });
    // its member gives the connection Read after the proposal was made
    const pmsRead = world({ may: { 50: 'read' } });
    pmsRead.links.push(...c.links.map(l => ({ ...l })));
    await refused(() => pmsRead.A.decide(me, { intent: 950, n: 1, approve: true }), /reads and does not change anything/);
    assert.ok(!pmsRead.ran.some(r => r[0] === 'run')); assert.strictEqual(pmsRead.links.length, c.links.length, 'and nothing is said of it: it waits still');
  });

  await test('an app that reads its actions from its service is asked for them only when an answer is written, and they are told like any other', async () => {
    const { A, ran, asked } = world();
    assert.deepStrictEqual((await A.named(me, 902)).map(c => [c.conn.handle, c.acts]), [['Tools', null]], 'finding the connection asks its service nothing');
    assert.strictEqual(asked.length, 0);
    const t = await A.acting(me, { id: 902 }, { model: 'ModelX' });
    assert.deepStrictEqual(asked, [{ only: [], key: '' }]);
    assert.ok(/connection = Tools\n *holds = {3}ToolBox, with 2 tools\nservice = an MCP server/.test(t.rules) && /action = peek; does = Look, and change nothing\.;\s+takes: what = at; optional = true; means = what to look at;/.test(t.rules) && /action = poke; changes = true; does = Poke something\.;/.test(t.rules), t.rules.slice(-500));
    await t.round([{ do: 'peek', on: 'tools', with: { at: 'the door' } }, { do: 'poke', on: 'tools', with: { at: 'the bell' } }]);
    assert.deepStrictEqual(ran, [['peek', { at: 'the door' }]], 'the one that only reads was run; the other was planned and not run');
    assert.ok(/\{"answered":"saw the door"\}/.test(saidOf(t)) && /"proposed":"Call Poke with \{\\"at\\":\\"the bell\\"\}"/.test(saidOf(t)), saidOf(t));
    await t.keep(by, { id: 960 });
    assert.deepStrictEqual(await A.decide(me, { intent: 960, n: 1, approve: true }), { ok: true, state: 'done', stands: 'ActionCarriedOut', said: 'Poked' });
    assert.deepStrictEqual(asked[1], { only: [], key: 'poke' }, 'approving asks its service for that one action again');
    assert.deepStrictEqual(ran[1], ['poke', { args: { at: 'the bell' } }]);
    // at read, the one that changes is not offered, and approving is refused
    const read = world({ may: { 52: 'read' } }), tr = await read.A.acting(me, { id: 902 });
    assert.ok(/action = peek;/.test(tr.rules) && !/action = poke;/.test(tr.rules) && /read only = true/.test(tr.rules));
    assert.deepStrictEqual(await world({ may: { 52: 'none' } }).A.named(me, 902), [], 'at none it is not offered at all');
  });
  await test('an intent that names things such a connection keeps is offered those alone; one whose service cannot be read says so', async () => {
    const { A, asked } = world(), t = await A.acting(me, { id: 903 });
    assert.deepStrictEqual(asked, [{ only: ['peek'], key: '' }], 'the thing the intent names is looked up as the action it is');
    assert.ok(/ToolBox, with 2 tools: the intent names peek/.test(t.rules) && /action = peek;/.test(t.rules) && !/action = poke;/.test(t.rules), t.rules.slice(-300));
    const both = world(), tb = await both.A.acting(me, { id: 904 });
    assert.deepStrictEqual([tb.conns, both.asked], [1, [{ only: ['peek'], key: '' }]], 'named with its connection, it is still that one alone, and the connection is told once');
    const by$ = world(); assert.deepStrictEqual((await by$.A.named(me, 917)).map(c => [c.conn.handle, c.things]), [['Tools', [72]]], 'a tool that is an intent names its connection too'); await by$.A.acting(me, { id: 917 }); assert.deepStrictEqual(by$.asked.map(x => x.only), [['peek']]);
    assert.deepStrictEqual(await world().A.named(me, 918), [], 'and nothing else a connection wrote does');
    const off = world({ down: true }), td = await off.A.acting(me, { id: 902 });
    assert.ok(/connection = Tools\nfailed = The MCP server did not answer\nservice = an MCP server/.test(td.rules), td.rules.slice(-300));
    await td.round([{ do: 'peek', on: 'tools', with: {} }]);
    assert.ok(/\(no such action\)/.test(saidOf(td)));
    const kept = world(), tk = await kept.A.acting(me, { id: 902 }); await tk.round([{ do: 'poke', on: 'tools', with: { at: 'x' } }]); await tk.keep(by, { id: 961 }); delete kept.conns[52];
    await refused(() => kept.A.decide(me, { intent: 961, n: 1, approve: true }), /That proposal is not there/);
  });

  // The connections line
  const seen = (c, more = {}) => ({ id: c.id, handle: c.handle, name: more.name || c.handle, creator: c.creator, own: c.creator === 1, spaces: more.spaces || [], ready: more.ready !== false, service: c.adapter.who, adapter: more.bare ? { who: c.adapter.who, born: c.adapter.born } : c.adapter,
    kinds: new Map(more.kinds || [['Things', 'write'], ['PMSTools', 'write']]), names: new Map([['Things', 'Things'], ['PMSTools', 'Tools']]) });
  await test('one connection in a line: what may be read and proposed through it, and nothing else of it', () => {
    const c = { handle: 'Code', name: 'My code', service: 'GitHub', reads: ['Repositories'], proposes: ['Repositories'], held: ['Secrets'], space: '', own: true, ready: true, acts: true };
    const line = (x, o) => /^connections: (.*?);? *$/m.exec(acts.lineText('Shervin', [x], o))[1];
    assert.strictEqual(line(c), 'connection = Code; name = My code; service = GitHub; reads = Repositories; proposes = Repositories; held = Secrets; reads or proposes = 1');
    assert.strictEqual(line({ ...c, proposes: [], held: [], name: 'Code' }), 'connection = Code; service = GitHub; reads = Repositories; nothing to change = true; reads or proposes = 1');
    assert.strictEqual(line({ ...c, reads: [], proposes: [], held: ['Repositories'] }), 'connection = Code; name = My code; service = GitHub; nothing to change = true; held = Repositories');
    assert.strictEqual(line({ ...c, reads: [], proposes: [], held: [] }), 'connection = Code; name = My code; service = GitHub; nothing to change = true; nothing = true');
    for (const [more, as] of [[{ own: false }, 'of another'], [{ acts: false }, 'only brings in'], [{ ready: false }, 'waiting']]) assert.strictEqual(line({ ...c, ...more, space: 'Ops' }), 'connection = Code; name = My code; service = GitHub; space = Ops; ' + as + ' = true', 'nothing is said of what it may do');
  });
  await test('the whole line says who reads the intent, how many more there are, and the keys shared with a space', () => {
    const list = [{ handle: 'Code', name: 'Code', service: 'GitHub', reads: ['Repositories'], proposes: [], held: [], space: '', own: true, ready: true, acts: true }], is = (t, n) => new RegExp('^' + n + ' = ', 'm').test(t);
    const open = acts.lineText('Shervin', list, { reads: true }), shut = acts.lineText('Shervin', list, { more: 3, keys: ['Claude (shared by @Ann with the space @Ops)'] }), out = acts.lineText('Shervin', list, { outside: true });
    assert.ok(is(open, 'alone') && !is(shut, 'alone') && !is(open, 'outside') && is(out, 'outside'));
    assert.ok(/^more = 3$/m.test(shut) && /^keys = Claude \(shared by @Ann with the space @Ops\)$/m.test(shut) && !is(open, 'more'));
  });
  await test('the line is read from what each connection is given: his own, a space\'s only where the intent names the space, and no proposal where he chose read only', async () => {
    const over = cs => [seen(cs[50], { spaces: [77] }), seen(cs[51], { kinds: [['Things', 'read']] }), seen(cs[60], { spaces: [77] }), seen(cs[52]), seen({ id: 53, handle: 'Guests', creator: 1, adapter: { who: 'Guesty', born: 'Guesty' } }, { bare: true })];
    const { A } = world({ overview: over });
    const plain = await A.lineFor(me), handles = l => l.list.map(x => x.handle);
    assert.deepStrictEqual(handles(plain), ['Host', 'Code', 'Tools', 'Guests'], 'somebody else\'s connection is not listed for an intent that names no space of it');
    assert.strictEqual(plain.n, 4); assert.strictEqual(plain.chars, plain.text.length);
    const has = (t, h, ...what) => { const l = t.split('\n').find(x => x.startsWith('connections: connection = ' + h + ';')); assert.ok(l && what.every(w => l.includes(w)), h + ': ' + l); return true; };
    has(plain.text, 'Host', 'service = Render', 'reads = Things', 'proposes = Things'); has(plain.text, 'Code', 'service = GitHub', 'reads = Things', 'nothing to change = true'); has(plain.text, 'Guests', 'service = Guesty', 'only brings in = true'); has(plain.text, 'Tools', 'reads = Tools', 'proposes = Tools');
    const space = await A.lineFor(me, { spaces: [{ id: 77, handle: 'Ops' }] });
    assert.deepStrictEqual(handles(space).slice(0, 2), ['Host', 'Theirs'], 'the space\'s stand first');
    has(space.text, 'Host', 'space = Ops', 'reads = '); has(space.text, 'Theirs', 'space = Ops', 'of another = true');
    const ro = await A.lineFor(me, { readOnly: true });
    assert.ok(!/proposes = /.test(ro.text.replace(/reads or proposes = /g, ''))); has(ro.text, 'Host', 'reads = Things', 'nothing to change = true');
    assert.ok(!/secret|token|password|https?:/i.test(plain.text.replace(/Never write one[^\n]*/g, '')), 'nothing of a credential or an address');
    assert.strictEqual(await world().A.lineFor(me), null, 'a Mench whose connections cannot be listed tells no line');
    assert.strictEqual(await A.lineFor(null), null);
  });
  await test('a connection the intent does not name is opened only in an intent its writer alone reads, then told and acted through', async () => {
    const over = cs => [seen(cs[50]), seen(cs[51], { kinds: [['Things', 'read']] }), seen(cs[60]), seen(cs[52])];
    const w = world({ overview: over }), bare = { id: 905 };            // intent 905 names nothing
    assert.strictEqual(await w.A.acting(me, bare), null, 'with no line told, an intent that names nothing is not acted for');
    assert.strictEqual(await w.A.acting(me, bare, { open: { reads: false } }), null, 'nor one others read, whatever the line says');
    const t = await w.A.acting(me, bare, { open: { reads: true } });
    assert.ok(t && t.conns === 0 && t.opens === 3, 'his own three that an AI can act through');
    assert.ok(!/^connections = /m.test(t.rules) && /^may open = @Host, @Code, @Tools$/m.test(t.rules) && !/holds = /.test(t.rules), t.rules);
    await t.round([{ do: 'look', on: 'host', with: { what: 'a' } }]);
    assert.ok(/\(open it first\) name = Host;/.test(saidOf(t)) && !w.ran.length, 'nothing is done through a connection before it is opened');
    await t.round([{ do: 'open', on: 'theirs', with: {} }, { do: 'open', on: 'host', with: {} }]);
    assert.ok(/\(none to open\) member = Shervin; name = theirs; others = /.test(saidOf(t)) && /connection = Host\nholds =   Render thing \(id-1\)\nservice = Render\n[\s\S]*action = look;/.test(saidOf(t)), saidOf(t));
    await t.round([{ do: 'look', on: 'host', with: { what: 'a' } }, { do: 'change', on: 'host', with: { to: 'b' } }, { do: 'open', on: 'host', with: {} }]);
    assert.deepStrictEqual(w.ran.map(r => r[0]), ['look', 'plan'], 'read at once; a change is planned and proposed, never run');
    assert.strictEqual(t.proposed(), 1); assert.ok(/\(open already\)/.test(saidOf(t)));
    const ro = await w.A.acting(me, bare, { open: { reads: true }, readOnly: true }); await ro.round([{ do: 'open', on: 'host', with: {} }]);
    assert.ok(/action = look;/.test(saidOf(ro)) && !/action = change;/.test(saidOf(ro)), 'read only: an opened connection offers no change');
    const many = await world({ overview: cs => [50, 51, 52].map(id => seen(cs[id])) }).A.acting(me, bare, { open: { reads: true } });
    await many.round([{ do: 'open', on: 'host', with: {} }, { do: 'open', on: 'code', with: {} }, { do: 'open', on: 'tools', with: {} }]);
    assert.ok(!/\(opened enough\)/.test(saidOf(many)));
    const named = await w.A.acting(me, { id: 902 }, { open: { reads: true } });
    assert.ok(named.conns === 1 && named.opens === 2 && /^connections = /m.test(named.rules) && !/^several = /m.test(named.rules) && /^may open = @Host, @Code$/m.test(named.rules), 'a named connection is told at once, the rest may be opened');
  });
  await test('what is about guests (apps/5699954.hosts.js) is offered with who asks and where, and in no intent that everybody reads', async () => {
    const seen = [], stays = [{ key: 'who_stays', kind: 'Things', takes: { 'when?': 'a day' }, tells: 'Who stays.', run: async (client, given, ctx) => { seen.push(['read', ctx.me.id, ctx.site.id, ctx.conn.handle]); return { guest: 'Dana' }; } },
      { key: 'move', kind: 'Things', changes: true, takes: { to: 'when' }, tells: 'Move a stay.', plan: async (client, given, ctx) => { seen.push(['plan', ctx.me.id, ctx.conn.handle, ctx.signs]); return { on: 'Home', with: { to: given.to }, says: 'Move it to ' + given.to }; }, run: async (client, w, ctx) => { seen.push(['run', ctx.me.id, ctx.site.id, ctx.conn.handle, w.to]); return { said: 'Moved' }; } }], site = { id: 2738 };
    const { A, told } = world({ beside: { Render: stays } }), a = await A.acting(me, { id: 901 }, { model: 'ModelX', signs: 'By X', site }); assert.ok(/who_stays/.test(a.rules) && /change/.test(a.rules));
    await a.round([{ do: 'who_stays', on: '', with: {} }, { do: 'move', on: '', with: { to: 'Friday' } }]); assert.match(saidOf(a), /Dana/); assert.strictEqual(a.proposed(), 1); await a.keep(by, { id: 950 });
    const r = await A.decide(me, { intent: 950, n: 1, approve: true, site }); assert.deepStrictEqual([r.state, r.said], ['done', 'Moved']); assert.deepStrictEqual(seen, [['read', 1, 2738, 'Host'], ['plan', 1, 'Host', 'By X'], ['run', 1, 2738, 'Host', 'Friday']]); assert.deepStrictEqual(told().filter(l => l[1] === 'actionstands').map(l => l[2]), [STANDS.approved, STANDS.say('done', 'Moved')]);
    const open = await A.acting(me, { id: 901 }, { model: 'ModelX', site, everybody: true }); assert.ok(!/who_stays/.test(open.rules) && /not everybody reads/.test(open.rules), open.rules); await open.round([{ do: 'who_stays', on: 'host', with: {} }]); assert.ok(/not everybody reads/.test(saidOf(open)) && !/Dana/.test(saidOf(open))); assert.strictEqual(seen.length, 3);
  });
  await test('an answer that read the web opens nothing and does nothing through a connection, whatever it asks for', async () => {
    const w = world({ overview: cs => [50, 51].map(id => seen(cs[id])) }), t = await w.A.acting(me, { id: 905 }, { open: { reads: true } });
    assert.strictEqual(t.holds(), false, 'told that there are connections, and of none what it holds'); t.shut();
    await t.round([{ do: 'open', on: 'host', with: {} }, { do: 'look', on: 'host', with: { what: 'a' } }]);
    assert.ok(saidOf(t).split('(web first) member = Shervin').length === 3 && !t.holds() && !w.ran.length && !/holds = /.test(saidOf(t)), saidOf(t));
    const o = await w.A.acting(me, { id: 905 }, { open: { reads: true } }); await o.round([{ do: 'open', on: 'host', with: {} }]); assert.strictEqual(o.holds(), true, 'and one it opened counts from then on');
    assert.strictEqual((await w.A.acting(me, intent)).holds(), true, 'as one the intent names does from the start');
  });

  await test('a loop opens nothing by itself: the agent it asks reads through what that one works with, where its writer alone reads the answer, and changes nothing there', async () => {
    const w = world({ overview: conns => [50, 51].map(id => ({ id, handle: conns[id].handle, name: conns[id].handle, own: true, ready: true, spaces: [], kinds: new Map(), names: new Map(), adapter: conns[id].adapter })) }), agent = { id: 77, names: [] }, ask = more => w.A.acting(me, { id: 905 }, { open: { reads: true }, alone: true, ...more });
    for (const [more, why] of [[{}, 'no agent is asked'], [{ agent, among: null }, 'nobody chose what that one may use'], [{ agent, among: new Set() }, 'it works with none of theirs'], [{ agent, among: new Set([50]), open: { reads: false } }, 'others read the answer']]) assert.strictEqual(await ask(more), null, why);
    assert.strictEqual(await w.A.acting(me, intent, { open: { reads: true }, alone: true }), null, 'and a connection the loop names is brought up to date, and no more');
    const t = await ask({ agent, among: new Set([50]) }); assert.deepStrictEqual([t.conns, t.opens], [0, 1]); await t.round([{ do: 'open', on: 'host', with: {} }]);
    await t.round([{ do: 'look', on: 'host', with: { what: 'a' } }, { do: 'change', on: 'host', with: { to: 'b' } }, { do: 'open', on: 'code', with: {} }]);
    assert.deepStrictEqual([w.ran, t.proposed()], [[['look', 'Render', { what: 'a' }]], 0]); assert.ok(/\(no such action\)|\(read only\)/.test(saidOf(t)) && /\(none to open\)/.test(saidOf(t)), saidOf(t));
  });

  await test('Mench itself: read by its member, told where the intent names one of its apps, opened where it does not, and never where somebody else reads the answer', async () => {
    require('../skills').put('TestWhoArrives', 'Who arrives.\nfrom: a day', undefined, true, { Reservations: 71000, Reads: 4002 }); const looked = [], ours = { born: 'MENCH', who: 'Mench', has: async m => m.id === 1, acts: [{ key: 'arrivals', is: 'TestWhoArrives', takes: ['from?', 'words?'], run: async (client, given) => { looked.push([client.me.id, client.site && client.site.id, given]); return { rows: ['Anna'] }; } }] };
    const at = { mench: 2738, pmsactions: 4000, lookedintofirst: 4001 }, q = async (sql, args) => {
      if (/FROM mench\.active_links/.test(sql) && args.includes(4001)) return [{ id: 71000, name: 'Reservations' }, { id: 71001, name: 'Tasks' }];
      if (/lower/.test(sql) && args.some(a => Array.isArray(a) && a.some(x => String(x).toLowerCase() === 'mench'))) return Object.entries(at).map(([born, id]) => ({ born, id }));
      if (/FROM mench\.active_entities u WHERE u\.id = \$1/.test(sql)) return [{ id: 2738, handle: 'MENCH', name: 'Mench' }];
      if (/entity_in = ANY/.test(sql) && args.some(a => Array.isArray(a) && a.includes(71000))) return args.includes(950) ? [{ x: 1 }] : []; return []; };
    const pms = { reach: async () => null, overview: async () => [], clientFor: async () => { throw new Error('nobody connects Mench'); } }, A = require('./5699954')({ q, pms, pub: { Say }, ours, log: () => {} });
    const line = await A.lineFor(me, { reads: true }); assert.deepStrictEqual(line.list.map(c => [c.handle, c.reads, c.proposes]), [['MENCH', ['Reservations', 'Tasks'], []]]); assert.strictEqual(await A.lineFor(me, { reads: false }), null); assert.strictEqual(await A.lineFor({ id: 2, handle: 'Bo' }, { reads: true }), null);
    assert.strictEqual(await A.acting(me, { id: 950 }, { open: { reads: false } }), null, 'others read this one'); assert.strictEqual(await A.acting(me, { id: 951 }, { open: { reads: true }, alone: true }), null, 'a loop that names none of its apps');
    const named = await A.acting(me, { id: 950 }, { open: { reads: true }, alone: true, site: { id: 2738 } }); assert.deepStrictEqual([named.conns, named.opens], [1, 0]); assert.ok(/arrivals/.test(named.rules) && /what = from/.test(named.rules) && !/what = words/.test(named.rules), 'it is told what its skill has a line for, and nothing else');
    await named.round([{ do: 'arrivals', on: 'mench', with: { from: '2026-12-28' } }]); assert.deepStrictEqual(looked, [[1, 2738, { from: '2026-12-28' }]]); assert.ok(/Anna/.test(saidOf(named)));
    const beside = await A.acting(me, { id: 951 }, { open: { reads: true } }); assert.deepStrictEqual([beside.conns, beside.opens], [0, 1]);
  });
  await test('an agent looks into the apps its own intents name and proposes there; what is an agent\'s own is offered to nobody else, and what is of no app to all', async () => {
    require('../born').forget(); const ID = { reservations: 71000, tasks: 71001, fix: 71002, operations: 71003, search: 71004, customagents: 71005, ineveryanswer: 71006, reads: 71007, changes: 71008 }, act = (key, names, more = {}) => { require('../skills').put('Test_' + key, key, undefined, true, Object.fromEntries(names.split(' ').map(h => [h, ID[h]]))); return { key, is: 'Test_' + key, takes: [], run: async () => ({ did: key }), ...(/changes/.test(names) ? { plan: async () => ({ on: '', with: {}, says: 'Do #' + key, shows: [] }) } : {}), ...more }; };
    const ours = { born: 'MENCH', who: 'Mench', has: async () => true, acts: [act('arrivals', 'reservations reads'), act('open_tasks', 'tasks reads')], more: [act('repairs', 'fix operations reads'), act('find', 'search ineveryanswer reads'), act('write_task', 'tasks changes'), act('learn', 'customagents changes'), act('ask_agent', 'customagents reads', { asks: true })] };
    const at = { mench: 2738, pmsactions: 4000, lookedintofirst: 4001 }, q = async (sql, args) => (/FROM mench\.active_links/.test(sql) && args.includes(4001) ? [{ id: 71000, name: 'Reservations' }, { id: 71001, name: 'Tasks' }] : /lower/.test(sql) && args.some(a => Array.isArray(a) && a.some(x => String(x).toLowerCase() === 'mench')) ? Object.entries(at).map(([born, id]) => ({ born, id })) : /FROM mench\.active_entities/.test(sql) ? [{ id: 2738, handle: 'MENCH', name: 'Mench' }] : []);
    const A = require('./5699954')({ q, pms: { reach: async () => null, overview: async () => [], clientFor: async () => { throw new Error('nobody connects Mench'); } }, pub: { Say }, ours, log: () => {} }), all = [...ours.acts, ...ours.more].map(a => a.key), of = async more => { const a = await A.acting(me, { id: 951 }, { open: { reads: true }, site: { id: 2738 }, ...more }); if (a && !a.conns) await a.round([{ do: 'open', on: 'mench', with: {} }]); return a ? all.filter(k => new RegExp('\\b' + k + '\\b').test(a.rules + saidOf(a))) : null; };
    assert.deepStrictEqual(await of({}), ['arrivals', 'open_tasks', 'find'], 'any answer: the look-ups of the apps that are looked into first, and what every answer may use'); const agent = names => ({ id: 5, handle: 'Scout', name: 'Scout', store: true, names: names.map(id => ({ id, says: '' })) }), who = async () => ({});
    assert.deepStrictEqual(await of({ among: new Set(), agent: agent([71003]), consult: who }), ['repairs', 'find', 'learn', 'ask_agent'], 'those its intents name, and nothing it does not'); assert.deepStrictEqual(await of({ among: new Set(), agent: agent([71001]) }), ['open_tasks', 'find', 'write_task', 'learn'], 'it proposes in an app it is given by itself, and asks nobody where it was asked itself');
    assert.deepStrictEqual(await of({ among: new Set(), agent: agent([]), readOnly: true, consult: who }), ['find', 'ask_agent'], 'one whose member lets no AI model propose reads alone'); assert.strictEqual(await A.acting(me, { id: 951 }, { open: { reads: false }, among: new Set(), agent: agent([71001]) }), null, 'others read this one');
  });
  await test('of Mench itself, which can be asked dozens of things, those the question is about are told in full and the rest in a line each, until the words of one are asked for', async () => {
    require('../born').forget(); const kinds = ['pace', 'stock', 'licences', 'repairs', 'payouts', 'ratings', 'leads', 'files', 'people', 'month', 'extras', 'orders'], act = k => { require('../skills').put('Test_see_' + k, 'Shows the ' + k + ' of each home, whole.\nwords: only those that hold these words', undefined, true, { tasks: 71001, reads: 71007 }); return { key: 'see_' + k, is: 'Test_see_' + k, takes: ['words?'], run: async () => ({ did: k }) }; };
    const ours = { born: 'MENCH', who: 'Mench', has: async () => true, acts: kinds.map(k => act(k)), more: [] }, at = { mench: 2738, pmsactions: 4000 }, q = async (sql, args) => (/lower/.test(sql) && args.some(a => Array.isArray(a) && a.some(x => String(x).toLowerCase() === 'mench')) ? Object.entries(at).map(([born, id]) => ({ born, id })) : /FROM mench\.active_entities/.test(sql) ? [{ id: 2738, handle: 'MENCH', name: 'Mench' }] : []);
    const A = require('./5699954')({ q, pms: { reach: async () => null, overview: async () => [], clientFor: async () => { throw new Error('nobody connects Mench'); } }, pub: { Say }, ours, log: () => {} }), t = await A.acting(me, { id: 951 }, { open: { reads: true }, among: new Set(), asked: 'Which payouts of Anna are late?', agent: { id: 5, handle: 'Scout', name: 'Scout', store: true, names: [{ id: 71001, says: '' }] } });
    assert.ok(/Shows the payouts of each home/.test(t.rules) && !/Shows the stock/.test(t.rules) && /see_stock\(words\?\): see stock/.test(t.rules) && !/see_payouts\(words/.test(t.rules), t.rules);
    await t.round([{ do: 'how', on: 'mench', with: { what: 'see_stock, see_pace' } }, { do: 'how', on: 'mench', with: { what: 'nothing' } }, { do: 'see_ratings', on: 'mench', with: {} }]); const s = saidOf(t); assert.ok(/Shows the stock/.test(s) && /Shows the pace/.test(s) && /only those that hold/.test(s) && /no such action/.test(s) && /"did":"ratings"/.test(s), s);
    const few = await A.acting(me, { id: 951 }, { open: { reads: true }, among: new Set(), asked: '¿Quién llega?', agent: { id: 5, handle: 'Scout', name: 'Scout', store: true, names: [{ id: 71001, says: '' }] } }); assert.ok(!/Shows the/.test(few.rules) && /see_pace/.test(few.rules), 'in another language none of them is told in full, and each has its line');
  });
  await test('at a connection an action goes by the kind of record its skill names, whatever the code thinks: another kind, another permission; none, and nobody is offered it', async () => {
    const { put } = require('../skills'), asked = [], may = { Listings: 'write', Reservations: 'read' }, ran = [], names = (...l) => Object.fromEntries(l.map((h, i) => [h, 800 + i]));
    const acts = [{ key: 'look_in', is: 'TestLook', takes: ['what?'], run: async () => ({}) }, { key: 'set', is: 'TestSet', takes: ['to'], plan: async () => ({ on: 'x', with: { to: 1 }, says: 'Set it', shows: [] }), run: async () => { ran.push('set'); return { said: 'Set' }; } }];
    const adapter = { born: 'Desk', who: 'Desk', kinds: [{ born: 'Listings' }, { born: 'Reservations' }], acts }, conn = { id: 50, handle: 'Host', creator: 1, site: 2738 }, notes = [];
    const pms = { reach: async id => (id === 50 ? { conn, own: { id: 2738 }, at: { pmsactions: 4000 }, me: { id: 1 } } : null), adapterOf: () => adapter, permOf: async (id, kind) => { asked.push(kind); return may[kind] || 'none'; }, clientFor: async () => ({}), overview: async () => [{ id: 50, handle: 'Host', name: 'Host', adapter, spaces: [], own: true, ready: true, kinds: new Map(Object.entries(may)), names: new Map() }] };
    const A = require('./5699954')({ q: async sql => (/l\.intent_in = \$1/.test(sql) ? [{ id: 50 }] : []), pms, pub: { Say }, log: () => {} }), told = async () => { const a = await A.acting(me, { id: 900 }); return a ? ['look_in', 'set'].filter(k => a.rules.includes('action = ' + k + ';')) : null; }, line = async () => { const [c] = (await A.lineFor(me)).list; return [c.reads, c.proposes]; };
    const say = (look, set) => { put('TestLook', 'Look.\nwhat: a thing', undefined, true, names(...look)); put('TestSet', 'Set.\nto: what', undefined, true, names(...set)); };
    say(['Desk', 'Listings', 'Reads'], ['Desk', 'Listings', 'Changes']); assert.deepStrictEqual([await told(), await line()], [['look_in', 'set'], [['Listings'], ['Listings']]]);
    say(['Desk', 'Listings', 'Reads'], ['Desk', 'Reservations', 'Changes']); assert.deepStrictEqual([await told(), await line()], [['look_in'], [['Listings'], []]], 'where its member lets it read alone, no change is offered');
    say(['Desk', 'Listings', 'Reads'], ['Desk', 'Listings', 'Reservations', 'Changes']); assert.deepStrictEqual(await told(), ['look_in'], 'one of two kinds needs both'); say(['Desk', 'Reads'], ['Desk', 'Listings', 'Changes']); assert.deepStrictEqual(await told(), ['set'], 'one that names no kind is offered to nobody');
    say(['Desk'], ['Desk']); assert.strictEqual(await told(), null); assert.ok(asked.every(k => ['Listings', 'Reservations'].includes(k)));
  });
  await test('every action there is has the skill of an app or of a kind of record, and that skill says whether it changes something', () => {
    const said = require('./5699954.test.json'), marks = ['Reads', 'Changes', 'Deletes'], fs = require('fs'), files = fs.readdirSync(__dirname).filter(f => /^\d+(\.\w+)?\.js$/.test(f)).map(f => fs.readFileSync(__dirname + '/' + f, 'utf8')).filter(t => /skills'\)\.actions|\bactions = require/.test(t)), keys = [...new Set(files.flatMap(t => [...t.matchAll(/\bkey: '[a-z_]+',(?: asks: true,)? is: '(\w+)'/g)].map(m => m[1])))];
    assert.ok(keys.length > 100, String(keys.length)); assert.deepStrictEqual(keys.filter(k => !said[k]).sort(), [], 'add what its skill references to apps/5699954.test.json'); assert.deepStrictEqual(Object.keys(said).filter(k => !keys.includes(k)), [], 'and take out what is no more');
    for (const [k, v] of Object.entries(said)) { const w = v.split(' '); assert.ok(marks.includes(w.at(-1)) && w.length > 1 && !w.slice(0, -1).some(x => marks.includes(x)), k); }
  });
  await test('what was proposed is said once: on its own, or with what became of it', () => {
    const rows = [{ says: 'Write the task Clean #1206 ' + 'x'.repeat(200), state: 'done', said: '/Made' }, { says: 'Start the loop', state: 'waiting', said: '' }], line = r => '@AIActions ' + r.says.replace('#', '').slice(0, 180);
    assert.strictEqual(acts.unsaid(['One home is free', line(rows[0]), line(rows[1])].join('\n'), rows), 'One home is free'); assert.strictEqual(acts.unsaid('Start the loops yourself', rows), 'Start the loops yourself'); assert.strictEqual(acts.unsaid('As it was ', undefined), 'As it was ');
    assert.deepStrictEqual(acts.became(rows).map(x => [x.done, x.waits, x.declined, x.refused, x.came]), [[true, false, false, false, '/Made'], [false, true, false, false, '']]);
  });
  console.log(process.exitCode ? 'acts: some tests failed' : 'acts: ' + passed + ' tests passed');
})();
