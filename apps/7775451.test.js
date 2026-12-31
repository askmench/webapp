// The versions of an intent (apps/7775451.js): what of an intent may be written again, what a model sends back made safe to stand in it, and
// a version saved, listed and brought back. No database and no model. Run: node apps/7775451.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { writes } = require('../tools/standin');
const V = require('./7775451');
let passed = 0; const waits = [];
const test = (name, fn) => waits.push((async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } })());
class Say extends Error {}
const INTENT = ';@Crew\nTurn over the flat\nAsk @Ann for the code, then:\n#OpenDoor\n@Claude go through the options for a dishwasher that fits\n@Payout 45\nLock up.\n\n@Skill\n@MENCH';

test('the lines that wire an intent stay apart, and the intent is whole again from its parts', () => {
  const l = V.laid(INTENT);
  assert.deepStrictEqual(l.head, [';@Crew']); assert.deepStrictEqual(l.tail, ['', '@Skill', '@MENCH']);
  assert.ok(l.words.startsWith('Turn over the flat\n') && l.words.endsWith('\nLock up.'));
  assert.strictEqual(V.join(l.head, l.words, l.tail), INTENT);
  assert.strictEqual(V.laid('@Skill\n#Next').words, '', 'an intent of references alone has no words');
});

test('a model is shown a number for each line that wires the intent, and for the reference a sentence begins with', () => {
  const m = V.masked(V.laid(INTENT).words);
  assert.deepStrictEqual(m.lines, ['#OpenDoor', '@Claude', '@Payout 45']);
  assert.ok(m.text.includes('\n[[1]]\n[[2]] go through the options') && m.text.includes('\n[[3]]\n') && m.text.includes('Ask @Ann for'));
  assert.ok(!/45|#OpenDoor|@Claude/.test(m.text), 'what a field says is no words to rewrite');
  const again = V.masked('Turn over\n@Payout 45\n#OpenDoor\n;@New', m.lines);      // a later version keeps the numbers
  assert.strictEqual(again.text, 'Turn over\n[[3]]\n[[1]]\n[[4]]'); assert.deepStrictEqual(again.lines, [...m.lines, ';@New']);
});

test('what comes back: its lines in their places, none lost, and no reference the intent did not make', () => {
  const words = V.laid(INTENT).words, m = V.masked(words), back = t => V.read(t, m.lines, V.refsOf(words));
  assert.strictEqual(back('```\nTurn it over\nAsk @Ann.\n- [[1]]\n[[2]] compare the dishwashers\nLock up\n```'), 'Turn it over\nAsk @Ann.\n#OpenDoor\n@Claude compare the dishwashers\nLock up\n@Payout 45');
  const v = back('Tell @Bob and =@Ann about #Secret\n;@Everyone\n[[1]] [[1]] [[9]]');
  for (const bad of ['@Bob', '=@Ann', '#Secret', ';@Everyone']) assert.ok(!v.includes(bad), bad + ' would be a reference: ' + v);
  assert.strictEqual(v.split('#OpenDoor').length, 2, 'a line stands once');
  assert.ok(back('One sentence [[3]] around a line').startsWith('One sentence around a line\n@Payout 45'));
  assert.strictEqual(back('"All of it in quotation marks"').split('\n')[0], 'All of it in quotation marks');
});

test('a version offered was written with its references as plain text: the intent\'s own are references again, and no other', () => {
  assert.strictEqual(V.revived('Ask @\u2060Ann and @\u2060Bob', V.refsOf('Ask @Ann')), 'Ask @Ann and @\u2060Bob');
});

/* A Mench of one intent, stood in for: its versions, and what was written */
const LIMIT = 27984, MENTION = 31835;
function site({ body = 'Hello\nAsk @Ann\n;@Crew', me = { id: 1 }, creator = 1, versions = null } = {}) {
  const wrote = [], interactions = versions || [{ id: 10, value: '#Plan\n' + body, time: 't', creator, handle: 'S', name: 'S', app: '' }];
  const intent = () => ({ id: 10, hashtag: 'Plan', body: interactions[interactions.length - 1].value.split('\n').slice(1).join('\n'), creator, version: interactions[interactions.length - 1].id });
  const q = async (sql, args) => {
    if (/FROM mench\.active_intents p WHERE lower\(p\.hashtag\) = \$1/.test(sql)) return args[0].toLowerCase() === 'plan' ? [intent()] : [];
    if (/^SELECT version FROM/.test(sql)) return [{ version: intent().version }];
    if (/count\(\*\) OVER/.test(sql)) return [...interactions].reverse().map(c => ({ ...c, all_of: interactions.length }));
    if (/^SELECT id, value FROM mench\.interactions c WHERE c\.id/.test(sql)) return interactions.filter(c => String(c.id) === String(args[0]));
    if (/lower\(p\.hashtag\) = ANY/.test(sql)) return args[0].includes('draft') ? [{ id: 77, hashtag: 'Draft', body: 'x', creator: 5 }] : [];
    const interaction = writes(sql, args, c => { wrote.push(c); return 99; }); if (interaction) return interaction;
    return [];
  };
  const pub = { Say, lookup: async () => ({}), named: t => t, parse: async (_, t) => { const lines = t.split('\n').map(raw => ({ raw, structural: /^[;]?@/.test(raw) })), refs = [];
    lines.forEach((l, line) => { for (const m of l.raw.matchAll(/(;?)@([A-Za-z]+)/g)) refs.push({ line, start: m.index, prefix: m[1], sign: '@', name: m[2], as: { id: m[1] ? LIMIT : MENTION } }); }); return { lines, refs }; } };
  const A = V({ q, pub, readAs: async p => p.body, owns: async (p, who) => p.creator === who.id, limits: [LIMIT],
    still: async (id, text) => (/;@(?=[A-Za-z])/.test(text) ? [] : [';@Crew']), write: async (s, who, b) => { interactions.push({ id: interactions[interactions.length - 1].id + 1, value: '#Plan\n' + b.text, time: 't', creator: who.id, handle: 'S', name: 'S', app: '' }); wrote.push(b); return { hashtag: 'Plan', interactions: 2 }; } });
  return { A, me, interactions, wrote };
}
test('a new version is the words between the lines that wire the intent, and says where it came from', async () => {
  const s = site(), r = await s.A.save({ id: 2 }, s.me, { intent: 'Plan', version: 10, text: 'Hello there\nAsk @Ann', from: ['#Draft'] });
  assert.ok(r.ok && s.wrote[0].edit === '10'); assert.strictEqual(s.wrote[0].text, 'Hello there\nAsk @Ann\n;@Crew');
  const chose = s.wrote[1]; assert.deepStrictEqual([chose.type, chose.intent_in, chose.intent_out, chose.num], [V.CHOSE, 10, 77, 11], 'its writer chose, at the intent, the intent it came from, with the version');
  assert.ok((await s.A.save({ id: 2 }, s.me, { intent: 'Plan', version: 11, text: 'Hello there\nAsk @Ann' })).same, 'the same words write nothing');
});

test('a version is saved by whoever may change the intent, on the version they read, and never opens the intent', async () => {
  const s = site(); await assert.rejects(s.A.save({ id: 2 }, { id: 9 }, { intent: 'Plan', version: 10, text: 'Mine now' }), Say);
  await assert.rejects(s.A.save({ id: 2 }, s.me, { intent: 'Plan', version: 9, text: 'Late words' }), /changed since/);
  await assert.rejects(s.A.list({ id: 9 }, 'Plan'), Say); assert.strictEqual(s.wrote.length, 0);
  const inner = site({ body: 'Hello\n;@Crew\nBye' }); await inner.A.save({ id: 2 }, inner.me, { intent: 'Plan', version: 10, text: 'Hello again' });
  assert.ok(inner.wrote[0].text.endsWith('\n;@Crew'), 'a limit the new words left out is still said: ' + inner.wrote[0].text);
});

test('an earlier version comes back as a new one, read by whoever reads the intent now', async () => {
  const v = (id, t) => ({ id, value: '#Plan\n' + t, time: 't', creator: 1, handle: 'S', name: 'S', app: 'Note' });
  const s = site({ versions: [v(10, 'First words\n@Skill'), v(11, 'Second words, for ;@Old alone\n;@Old'), v(12, 'Third words\n;@Crew')] });
  const l = await s.A.act({ id: 2 }, s.me, { intent: 'Plan' }); assert.deepStrictEqual(l.versions.map(x => [x.n, x.id]), [[3, 12], [2, 11], [1, 10]]); assert.strictEqual(l.versions[2].text, 'First words\n@Skill');
  await s.A.act({ id: 2 }, s.me, { do: 'back', intent: 'Plan', to: '10', version: 12 }); assert.strictEqual(s.wrote[0].text, 'First words\n@Skill\n;@Crew', 'the open version of then is kept to the readers of now');
  await s.A.act({ id: 2 }, s.me, { do: 'back', intent: 'Plan', to: '11', version: 13 }); assert.strictEqual(s.wrote[1].text, 'Second words, for ;@\u2060Old alone\n;@Crew', 'who read it then does not read it again');
  await assert.rejects(s.A.act({ id: 2 }, s.me, { do: 'back', intent: 'Plan', to: '14', version: 14 }), Say);
  await assert.rejects(s.A.act({ id: 2 }, s.me, { do: 'back', intent: 'Plan', to: '999', version: 14 }), Say); assert.strictEqual(s.interactions.length, 5, 'nothing is taken off Mench');
});

Promise.all(waits).then(() => console.log('versions: ' + passed + ' tests passed'));
