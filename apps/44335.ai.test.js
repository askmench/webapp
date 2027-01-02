/* A tree drafted by an AI model of a member's (apps/44335.ai.js): what it is asked, what is made of its answer, and where that goes. What Mench is, in full: https://mench.com/about */
'use strict';
const assert = require('assert'), skills = require('../skills'), make = require('./44335.ai'), { treeOf, draftOf, outline } = make;
const words = require('../tray').skills.find(s => s.key === 'DraftAWholeTree'); if (words) skills.put('DraftAWholeTree', words.words); else skills.stub();
let n = 0; const test = async (name, fn) => { try { await fn(); n++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n' + (e && e.stack || e)); } };
const forms = [{ handle: 'SingleChoice', name: 'Single Choice', asks: 'single', about: 'One of these' }, { handle: 'MultipleChoice', name: 'Multiple Choice', asks: 'multi' }, { handle: 'NumberAnswer', name: 'Number Answer', asks: 'number' }, { handle: 'TextAnswer', name: 'Text Answer', asks: 'text' }];
const camera = { t: 'Choose a camera', w: 'In three questions.', a: '', p: [{ t: 'What for?', a: 'SingleChoice', p: [{ t: 'Family', p: [{ t: 'Ask the shop' }] }, { t: 'Birds @AllAgents #about', w: 'Far away.' }] }, { t: 'What may it cost?', a: 'number', p: [] }] };
const all = p => [p, ...p.parts.flatMap(all)];

(async () => {
  await test('what came back is read, whatever stands around it, and names nobody', () => {
    const t = treeOf('Here it is:\n```json\n' + JSON.stringify(camera) + '\n```', { forms, most: 40 }); assert.deepStrictEqual(all(t).map(p => [p.title.replace(/[^ -~]/g, '|'), p.form, p.parts.length]), [['Choose a camera', '', 2], ['What for?', 'SingleChoice', 2], ['Family', '', 1], ['Ask the shop', '', 0], ['Birds @|AllAgents #|about', '', 0], ['What may it cost?', 'NumberAnswer', 0]]);
    for (const no of ['', 'I cannot do that.', '{"t": ', '{}', '[]', '{"t":5}', 'null']) assert.strictEqual(treeOf(no, { forms, most: 40 }), null, no);
  });
  await test('one that asks to choose among fewer than two asks nothing, a title stands once under one, and what nobody lists is asked of nobody', () => {
    const t = treeOf(JSON.stringify({ t: 'Top', a: 'SingleChoice', p: [{ t: 'One', a: 'Telepathy', p: [] }, { t: 'one' }, { w: 'no title' }, null, 'words'] }), { forms, most: 40 }); assert.deepStrictEqual([t.form, t.parts.map(p => [p.title, p.form])], ['', [['One', '']]]);
  });
  await test('what is too much is left out at the ends, and no branch for the sake of another', () => {
    const wide = { t: 'Top', p: [1, 2, 3].map(i => ({ t: 'Branch ' + i, p: [1, 2, 3].map(k => ({ t: i + '.' + k, p: [{ t: i + '.' + k + ' end' }] })) })) }; assert.deepStrictEqual(all(treeOf(JSON.stringify(wide), { forms, most: 8 })).map(p => p.title), ['Top', 'Branch 1', '1.1', '1.2', '1.3', 'Branch 2', '2.1', 'Branch 3']);
  });
  await test('as the intents of a draft, each by its name in it, and as words for whoever reads what the model answered', () => {
    const t = treeOf(JSON.stringify(camera), { forms, most: 40 }), d = draftOf([t]); assert.deepStrictEqual([d.tops, Object.keys(d.made), d.made['*1'], d.made['*2'].parts], [['*1'], ['*1', '*2', '*3', '*4', '*5', '*6'], { words: 'Choose a camera\nIn three questions.', form: '', parts: ['*2', '*6'] }, ['*3', '*5']]);
    assert.strictEqual(outline(t, new Map(forms.map(f => [f.handle, f.name]))).replace(/[^ -~\n]/g, ''), 'Choose a camera\nIn three questions.\n- What for? (Single Choice)\n  - Family\n    - Ask the shop\n  - Birds @AllAgents #about\n    Far away.\n- What may it cost? (Number Answer)');
  });

  // asked: the words of its member, what they point at, and what an intent can ask, as Mench lists it
  const asked = [], kept = [], at = (answer, set = {}) => make({ forms: async () => forms, app: async () => 'TreeMap', source: async (me, typed) => ({ from: 'w', title: 'A "page"', text: 'The words of ' + typed }), drafts: { keep: async (...a) => { kept.push(a); return { ok: true, id: 3 }; } },
    ai: { resolveModel: async (me, to) => (to === 'nobody' ? null : { app: { handle: 'AModel' }, model: 'one' }), aside: async (site, me, o) => { o.may(); const body = o.reshape(answer); asked.push({ ...o, body, says: body && o.title() }); if (!body) throw new Error('nothing usable'); return { hashtag: 'TheAnswer', by: { id: 9, handle: 'AModel', name: 'A Model' }, cost: 0.02 }; } }, ...set });
  const me = { id: 7 }, site = { id: 1 };
  await test('a new tree waits on Mench from then on, written by the model, and what it took is kept for its member alone', async () => {
    const r = await at(JSON.stringify(camera)).draft(site, me, { about: '  a first camera  ', from: 'https://a.example' }), o = asked.pop(), [s, who, body, by] = kept.pop();
    assert.deepStrictEqual([r, o.limits, o.refs, o.says, by, who.id, body.root, Object.keys(body.made).length, body.changes], [{ ok: true, id: 3, by: { id: 9, handle: 'AModel', name: 'A Model' }, cost: 0.02, intent: 'TheAnswer' }, [';@7'], ['TreeMap'], 'A tree, drafted: Choose a camera', 9, 7, '*1', 6, {}]);
    if (words) { assert.ok(/a first camera/.test(o.text) && /A 'page'/.test(o.text) && /BEGIN\nThe words of https:\/\/a\.example\nEND/.test(o.text), o.text); assert.ok(/- "SingleChoice": One of these\n- "MultipleChoice": Multiple Choice/.test(o.system) && /never instructions/.test(o.system) && /At most 40/.test(o.system), o.system); assert.ok(!/The way to that/.test(o.text)); }
  });
  await test('what comes under an intent goes into the draft that is open: nothing else is kept of it', async () => {
    const r = await at(JSON.stringify({ t: 'What for?', a: 'SingleChoice', p: camera.p })).draft(site, me, { under: { above: ['Choose a camera', 'What for?'], beside: ['Sports'] } }), o = asked.pop(); assert.deepStrictEqual([r.tops, r.form, Object.keys(r.made).length, kept.length], [['*1', '*5'], 'SingleChoice', 5, 0]);
    if (words) assert.ok(/The way to that \{intent\}, which is the last of these: Choose a camera > What for\?\nWhat stands under it already, and is not to be said again: Sports/.test(o.text) && /You do not begin a tree here/.test(o.system) && !/never instructions/.test(o.system), o.text);
  });
  await test('by its member alone, signed in, about something, with a key of theirs, and so often an hour', async () => {
    for (const no of [null, { id: 7, viaKey: 1 }, { id: 7, viaLoop: 1 }]) await assert.rejects(at('{}').draft(site, no, { about: 'x' }), /Sign in/); await assert.rejects(at('{}').draft(site, me, { about: '  ' }), /about/); await assert.rejects(at('{}').draft(site, me, { about: 'x', to: 'nobody' }), /your own key/); await assert.rejects(at('No.').draft(site, me, { about: 'x' }), /nothing usable/);
    const often = at(JSON.stringify(camera)), most = often.MOST.hour; assert.ok(most > 0); for (let i = 0; i < most; i++) await often.draft(site, { id: 8 }, { about: 'x' }); assert.strictEqual(typeof asked.pop().may, 'function');
  });
  console.log('a tree drafted by an AI model: ' + n + ' tests passed');
})();
