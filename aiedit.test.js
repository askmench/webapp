// AI Edit (aiedit.js): what a model is told, what comes back made safe, whose instructions can be asked for, and what is done with a
// member's press. No database and no model: the ledger and the AI are stood in for. Run: node aiedit.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const skills = require('./skills'), spaces = require('./spaces');
require('./born').idsOf = async () => ({ aiedit: 100, skill: 200, versionfrom: 500 });      // the entities it reads, on a ledger that is stood in for
spaces.of = async me => ({ opens: new Set(me.id === 7 ? [40] : []) }); spaces.ran = async () => who => who === 9; spaces.held = () => ({ byId: new Map([[40, { name: 'Crew' }]]) });
const A = require('./aiedit'), V = require('./versions');
skills.stub();                                               // what a model is told is on the ledger: here each skill stands in as the bare list of what it holds
skills.put(101, 'Shorten it.'); skills.put(102, 'Fold these in: {{replies}}');
let passed = 0; const waits = [];
const test = (name, fn) => waits.push((async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } })());
class Say extends Error {}

/* A site of a few intents. `says`: what the model sends back; `asked`: each question it was asked */
function site({ says = '"A shorter plan. Ask @Ann and @Bob."', skillIntents = [], replies = [], intents = {} } = {}) {
  const all = { Plan: { id: 5, creator: 7, body: 'We ship on Friday.\nAsk @Ann first.\n#Step\n@Skill' }, Step: { id: 6, creator: 7, body: 'Pack the box\nTape it twice.' }, Theirs: { id: 8, creator: 9, body: 'Their words are here.' }, ...intents };
  const asked = [], saved = [], pub = { Say }, readAs = async p => (p.secret ? null : p.body);
  const q = async (sql, args) => {
    if (/FROM mench\.intents p WHERE p\.body IS NOT NULL AND EXISTS/.test(sql)) return skillIntents;
    if (/WITH RECURSIVE d/.test(sql)) return replies;
    if (/count\(\*\)::int/.test(sql)) return [{ n: replies.length }];
    if (/SELECT p\.hashtag FROM mench\.links l/.test(sql)) return args[0] === 8 ? [{ hashtag: 'Plan' }] : [];
    if (/FROM mench\.entities WHERE id/.test(sql)) return [{ handle: 'AIEdit', name: 'AI Edit' }];
    return [];
  };
  const versions = { known: async () => ({ from: 500 }), save: async (s, me, b) => { saved.push(b); if (b.intent === 'Gone') throw new Say('It was changed'); return { ok: true, hashtag: b.intent, same: b.text === 'the same' }; },
    intentOf: async (me, t) => { const tag = String(t).replace('#', ''), p = all[tag]; if (!p) throw new Say('There is no intent'); return { row: { ...p, hashtag: tag, version: p.id }, text: p.body, ...V.laid(p.body), mine: p.creator === me.id }; } };
  const ai = { readAs, modelChoices: async () => [], resolveModel: async (me, to) => (to === 'None' ? null : { app: { handle: 'Claude' }, model: 'm-1', handle: 'Claude', name: 'Claude' }),
    aside: async (s, me, o) => { asked.push(o); const kept = o.reshape(says); return { hashtag: 'Draft', by: { handle: 'ClaudeX', name: 'Claude X' }, text: kept, cost: 0.01 }; } };
  const readers = { everyone: async () => ({ open: true }), tells: async (them, ids) => new Set(ids.map(Number)) };      // (who may be told what is readers.test.js's and spaces.test.js's)
  const mod = A({ q, ai, pub, versions, readers, under: async () => [{ id: 101, handle: 'AIEditShorten', name: 'Shorten', cover: 'c', about: 'less' }, { id: 999, handle: 'Stray', name: 'Stray' }, { id: 102, handle: 'AIEditReplies', name: 'Add What Replies Say' }],
    tree: async () => ({ intents: [{ hashtag: 'Plan' }, { hashtag: 'Step' }, { hashtag: 'Shut', closed: true }] }) });
  return { act: (me, b) => mod.act({ id: 1 }, me, b), asked, saved, mod };
}
const me = { id: 7 };

test('only a member signed in on the site asks, and only of an intent they may read', async () => {
  const s = site(); for (const who of [null, { id: 7, viaKey: true }, { id: 7, viaLoop: true }]) await assert.rejects(s.act(who, { do: 'open', intent: 'Plan' }), Say);
  await assert.rejects(s.act(me, { do: 'open', intent: 'Nope' }), Say); await assert.rejects(s.act(me, { do: 'constructor' }), Say);
  await assert.rejects(s.act(me, { do: 'make', intent: 'Plan' }), /Choose what to do/); await assert.rejects(s.act(me, { do: 'make', intent: 'Plan', option: 999 }), /not something AI Edit can be asked/);
  await assert.rejects(s.act(me, { do: 'make', intent: 'Plan', say: 'shorter', to: 'None' }), /Connect an AI model/); assert.strictEqual(s.asked.length, 0, 'a model was asked');
});

test('the window opens with the words of the intent and what can be asked, and asks nothing', async () => {
  const s = site(), o = await s.act(me, { do: 'open', intent: '#Plan' });
  assert.deepStrictEqual(o.options.map(x => [x.name, !!x.replies]), [['Shorten', false], ['Add What Replies Say', true]], 'an entity no skill is about is left out');
  assert.strictEqual(o.intents[0].words, 'We ship on Friday.\nAsk @Ann first.'); assert.deepStrictEqual(o.intents[0].kept, ['#Step', '@Skill']); assert.ok(o.mine && o.inside === 1 && !s.asked.length);
  assert.ok(!(await site().act(me, { do: 'open', intent: 'Theirs' })).mine);
});

test('a new version: one question in plain words, kept for its member alone, with no reference the intent did not make', async () => {
  const s = site(), r = await s.act(me, { do: 'make', intent: 'Plan', option: 101, say: 'one line' }), a = s.asked[0];
  assert.ok(s.asked.length === 1 && a.words && a.limits[0] === ';@7' && a.refs[0] === 'AIEdit');
  assert.ok(/^to do = Shorten it\.$/m.test(a.text) && /^own words = one line$/m.test(a.text) && /^words = We ship on Friday\.$/m.test(a.text) && !/so far = /.test(a.text) && !/#Step|@Skill/.test(a.text), a.text);
  assert.strictEqual(r.intents[0].text, 'A shorter plan. Ask @Ann and @\u2060Bob.'); assert.deepStrictEqual([r.draft, r.by.name, r.cost, r.asked], ['Draft', 'Claude X', 0.01, 'Shorten']);
  assert.ok(!/@(?!\u2060)/.test(a.reshape('Tell @Ann')), 'what is kept as the model\'s intent names nobody');
});

test('going on from a version: the model is shown the intent and the version so far', async () => {
  const s = site(); await s.act(me, { do: 'make', intent: 'Plan', say: 'now shorter', so: [{ intent: 'Plan', text: 'We ship Friday.\nAsk @Ann first.' }] });
  assert.ok(/^words = We ship on Friday\.$/m.test(s.asked[0].text) && /^so far = We ship Friday\.$/m.test(s.asked[0].text));
  await s.act(me, { do: 'make', intent: 'Plan', say: 'again', so: [{ intent: 'Plan', text: 'We ship on Friday.\nAsk @Ann first.' }] }); assert.ok(!/so far = /.test(s.asked[1].text), 'a version that is the intent itself is not told twice');
});

test('the intents inside it: one question for all, each taken apart by its number', async () => {
  const s = site({ says: 'Sure:\n\nINTENT 2\nPack it\nTape it twice.\n\n**INTENT 9**\nNobody asked for this' }), r = await s.act(me, { do: 'make', intent: 'Plan', inside: true, say: 'verbs first' });
  assert.ok(/^intents = INTENT 1$/m.test(s.asked[0].text) && /^INTENT 2$/m.test(s.asked[0].text)); assert.deepStrictEqual(r.intents, [{ intent: 'Step', text: 'Pack it\nTape it twice.' }]);
  assert.deepStrictEqual((await s.act(me, { do: 'inside', intent: 'Plan' })).intents.map(n => n.intent), ['Plan', 'Step']);
  assert.deepStrictEqual([...A.apart('INTENT 1\na\nb\n\n## INTENT 3:\nc')], [[1, 'a\nb'], [3, 'c']]);
});

test('what replies say is told where the option asks for it, and is not asked for where nobody replied', async () => {
  await assert.rejects(site().act(me, { do: 'make', intent: 'Plan', option: 102 }), /Nobody has replied/);
  const s = site({ replies: [{ id: 21, name: 'Ann', body: 'It is Monday now.\n+#Plan' }, { id: 20, name: 'Bo', body: 'Thanks' }] }); await s.act(me, { do: 'make', intent: 'Plan', option: 102 });
  assert.ok(s.asked[0].text.includes('Fold these in: Bo: Thanks\n\nAnn: It is Monday now.'), s.asked[0].text);
});

test('a space adds what can be asked by a skill of its own; a stranger adds nothing to anybody else\'s', async () => {
  const intent = (id, creator, name, inSpace) => ({ id, version: id, hashtag: 'S' + id, creator, spaces: inSpace ? [40] : [], body: name + '\nWhen it is for cleaners.\n\nBegin with a verb.\n@Skill\n@AIEdit' });
  const s = site({ skillIntents: [intent(31, 9, 'For the crew', true), intent(32, 11, 'Not an administrator', true), intent(33, 9, 'A stranger', false), intent(34, 7, 'My own', false)] }), o = await s.act(me, { do: 'open', intent: 'Plan' });
  assert.deepStrictEqual(o.options.slice(2).map(x => [x.name, x.of, x.about]), [['For the crew', 'Crew', 'When it is for cleaners.'], ['My own', undefined, 'When it is for cleaners.']]); assert.ok(!JSON.stringify(o.options).includes('Begin with'), 'what a model is told is not sent to the page');
  await s.act(me, { do: 'make', intent: 'Plan', option: 31 }); assert.ok(/^to do = Begin with a verb\.$/m.test(s.asked[0].text)); await assert.rejects(s.act(me, { do: 'make', intent: 'Plan', option: 33 }), Say);
  assert.deepStrictEqual(A.asked('Only a title'), { name: 'Only a title', about: '', how: 'Only a title' });
});

test('what is kept is saved as each intent\'s new version, and what could not be is said', async () => {
  const s = site(), r = await s.act(me, { do: 'save', from: ['Draft'], intents: [{ intent: 'Plan', version: 5, text: 'new' }, { intent: 'Step', version: 6, text: 'the same' }, { intent: 'Gone', version: 1, text: 'x' }] });
  assert.deepStrictEqual([r.saved, r.failed], [['Plan'], [{ intent: 'Gone', error: 'It was changed' }]]); assert.deepStrictEqual(s.saved[0], { intent: 'Plan', version: 5, text: 'new', from: ['Draft'] });
  await assert.rejects(s.act(me, { do: 'save', intents: [{ intent: 'Gone' }] }), /It was changed/);
});

test('a version offered as a reply opens beside the intent of whoever wrote the intent, and asks no model', async () => {
  const s = site({ intents: { Theirs: { id: 8, creator: 9, body: 'We ship on Monday.\nAsk @\u2060Ann first.\n@AIEdit Shorten, GPT\n+#Plan' } } }), o = await s.act(me, { do: 'offer', intent: 'Theirs' });
  assert.strictEqual(o.offered.text, 'We ship on Monday.\nAsk @Ann first.'); assert.strictEqual(o.intents[0].intent, 'Plan'); assert.strictEqual(s.asked.length, 0);
  await assert.rejects(s.act({ id: 9 }, { do: 'offer', intent: 'Theirs' }), /no version of an intent of yours/);
});

test('one place asks a model, through ai.aside, which holds the key, the budget and the guardrails; and nothing is written here', () => {
  const own = fs.readFileSync(path.join(__dirname, 'aiedit.js'), 'utf8');
  assert.strictEqual((own.match(/ai\.aside\(/g) || []).length, 1); assert.ok(!/service\.ask|fetch\(|mench\.append|pub\.publish/.test(own));
});

Promise.all(waits).then(() => console.log('aiedit: ' + passed + ' tests passed'));
