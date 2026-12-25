'use strict';
// The one standard for an AI model's answer (answer.js): what a model wrote, read whole, broken or cut off, and what an intent says of itself
const test = require('node:test'), assert = require('node:assert');
const answer = require('./answer');

const KINDS = [['Decision', 'ranked'], ['Option'], ['ReasonFor', '', 'For'], ['ReasonAgainst', '', 'Against'], ['StepToTake', '', 'Step'], ['Fact'], ['OpenQuestion', '', 'Open Question']]
  .map(([handle, value, name], i) => ({ id: 100 + i, handle, name: name || handle, cover: '', about: 'What ' + handle + ' is', ranked: value === 'ranked' }));
const said = o => JSON.stringify({ language: 'en', kind: 'decision', title: 'Bet on Google', summary: 'Its own chips decide.', ...o });

test('an answer is read into what it names, its intents by kind, and a tree of them', () => {
  const p = answer.planOf('```json\n' + said({
    entities: [{ name: 'Google', kind: 'thing', maker: '', is: 'A search company', says: 'its own chips' }, { name: ' google ', says: 'twice' }, { name: '@OpenAI', says: 'ships #fast' }, { name: '' }, 'no'],
    ideas: [{ kind: 'for', title: 'It makes its own chips.', about: 'Google', under: null }, { kind: '', title: '' }, { kind: 'Question', title: 'What are the odds?', under: null }, { kind: 'reason against', title: 'Not proven', under: 0 }, { kind: 'poem', title: 'Of no kind', text: 'Its text' }],
    pictures: [{ prompt: 'A chip', caption: 'The chip', idea: 2 }], videos: [{ prompt: 'It moves', seconds: 99 }] }) + '\n```', KINDS, { seconds: v => Math.min(v, 15) });
  assert.deepStrictEqual([p.shaped, p.kind.handle, p.title, p.summary, p.language, p.writing], [true, 'Decision', 'Bet on Google', 'Its own chips decide.', 'en', '']);
  assert.deepStrictEqual(p.entities.map(x => [x.name, x.kind, x.says]), [['Google', 'thing', 'its own chips'], ['OpenAI', '', 'ships fast']], 'each once, and nothing a reader would take for a reference');
  assert.deepStrictEqual(p.ideas.map(x => [x.kind && x.kind.handle, x.title, x.about, x.under]), [['ReasonFor', 'It makes its own chips.', 'Google', -1], ['OpenQuestion', 'What are the odds?', '', -1], ['ReasonAgainst', 'Not proven', '', 0], [null, 'Of no kind', '', -1]]);
  assert.deepStrictEqual([p.pictures[0].idea, p.videos[0].idea, p.videos[0].seconds], [1, -1, 15], 'a picture stays with its intent when an empty one before it is left out');
  assert.deepStrictEqual([answer.treeOf(p.ideas).top, [...answer.treeOf(p.ideas).under]], [[0, 1, 3], [[0, [2]]]]);
  assert.ok(answer.wordsOf(p).includes('its own chips') && answer.wordsOf(p).includes('What are the odds?'));
});

test('ideas by another name are read too, and what is no object is taken as it is', () => {
  const old = answer.planOf(JSON.stringify({ title: 'T', summary: 'S', intents: [{ title: 'One', text: 'a' }, { title: 'Two' }], pictures: [{ prompt: 'x', intent: 1 }] }));
  assert.deepStrictEqual([old.kind, old.ideas.map(x => x.title), old.entities, old.pictures[0].idea], [null, ['One', 'Two'], [], 1]);
  const words = answer.planOf('Just words\n\nand more of them'); assert.deepStrictEqual([words.shaped, words.title, words.summary, words.ideas], [false, 'Just words', 'and more of them', []]);
  assert.strictEqual(answer.planOf('').title, '');
  assert.strictEqual(answer.planOf(JSON.stringify({ writing: 'Dear Ana,\n\nCome at four.' })).title, 'Dear Ana, Come at four.');
});

test('an intent under itself, under nothing, or too deep stands on its own', () => {
  const at = under => ({ kind: 'fact', title: 'x' + under, under });
  assert.deepStrictEqual(answer.planOf(said({ ideas: [at(0), at(2), at(1), at(9)] }), KINDS).ideas.map(x => x.under), [-1, -1, 1, -1]);
  assert.deepStrictEqual(answer.planOf(said({ ideas: [at(null), at(0), at(1), at(2)] }), KINDS).ideas.map(x => x.under), [-1, 0, 1, -1]);
  assert.strictEqual(answer.planOf(said({ ideas: Array.from({ length: 40 }, (_, i) => ({ title: 'n' + i })) }), KINDS).ideas.length, answer.MOST.ideas);
});

test('a reply that was cut off, or is not quite JSON, is read as far as it goes', () => {
  const whole = said({ entities: [{ name: 'Guidepost', says: 'its first' }, { name: 'Protocol', says: 'its second' }], ideas: [{ kind: 'for', title: 'One' }, { kind: 'for', title: 'Two' }] });
  for (let n = whole.indexOf('Its own chips') + 5; n <= whole.length; n++) { const p = answer.planOf(whole.slice(0, n), KINDS); assert.ok(p.shaped && p.title === 'Bet on Google', 'cut at ' + n + ': ' + JSON.stringify(p.title)); assert.ok(!/[{}"]/.test(p.title + p.summary)); }
  const cut = answer.planOf('```json\n' + whole.slice(0, whole.indexOf('its second')), KINDS); assert.deepStrictEqual(cut.entities.map(x => x.name), ['Guidepost', 'Protocol']); const mid = answer.planOf(whole.slice(0, whole.indexOf('Protocol') + 4), KINDS); assert.deepStrictEqual(mid.entities.map(x => x.name), ['Guidepost'], 'half a name is no name'); assert.strictEqual(answer.planOf(whole.slice(0, whole.indexOf('chips decide') + 5), KINDS).summary, 'Its own chips…');
  const p = answer.planOf('Here it is:\n{"title": "A line\nbroken", "summary": "tab\there", "entities": [{"name": "A",},], "intents": [],}\nThanks', KINDS);
  assert.deepStrictEqual([p.title, p.summary, p.entities[0].name], ['A line broken', 'tab\there', 'A']);
  assert.strictEqual(answer.read('no object here'), null); assert.strictEqual(answer.read('{{{'), null); assert.strictEqual(answer.read(''), null);
});

test('a kind is found by its name as the ledger has it today, and by a word only one kind holds', () => {
  assert.strictEqual(answer.kindOf('Open question', KINDS).handle, 'OpenQuestion');
  assert.strictEqual(answer.kindOf('steps', KINDS).handle, 'StepToTake');
  assert.strictEqual(answer.kindOf('pro', KINDS.map(k => (k.handle === 'ReasonFor' ? { ...k, name: 'Pro' } : k))).handle, 'ReasonFor', 'renamed on the ledger');
  assert.strictEqual(answer.kindOf('', KINDS), null); assert.strictEqual(answer.kindOf('nonsense', KINDS), null); assert.strictEqual(answer.kindOf('for', []), null);
  assert.ok(answer.kindsSay(KINDS).startsWith('- decision: What Decision is\n- option: '));
});

test('an intent says its kind and what it names by the lines that follow its words, written and read back', () => {
  const kinds = new Set(KINDS.map(k => k.id)), o = { quiet: new Set([9]), says: new Set(['asked, with their own key']) };
  assert.strictEqual(answer.linesOf(KINDS[0], [{ handle: 'Google', name: 'Google', says: 'its own chips' }, { handle: '', name: 'Ana Diaz', says: 'has led it' }, { name: 'Nobody' }]), '@Decision\n@Google its own chips\n- Ana Diaz: has led it\n- Nobody');
  assert.strictEqual(answer.linesOf(null, []), '');
  assert.deepStrictEqual(answer.partsOf('Bet on Google\nWhy.\n@100\n@7 its own chips\n- Ana Diaz: has led it: well\n@8\n+#5\n#6\n@9 asked\n@12 no', kinds, o), { kind: 100, about: null, named: [{ id: 7, name: '', says: 'its own chips' }, { id: 0, name: 'Ana Diaz', says: 'has led it: well' }, { id: 8, name: '', says: '' }], bare: false });
  assert.deepStrictEqual(answer.partsOf('It makes its own chips.\n@102\n@7\n@3 asked, with their own key\n@9 1200', kinds, o), { kind: 102, about: { id: 7, name: '', says: '' }, named: [{ id: 7, name: '', says: '' }], bare: true }, 'who asked is not what it is about');
  assert.deepStrictEqual(answer.partsOf('A question\n@106', kinds), { kind: 106, about: null, named: [], bare: true });
  const bare = t => answer.partsOf(t, kinds, o).bare; assert.deepStrictEqual([bare('T\nand why\n@102\n@7'), bare('T\n;@3\n@102\n@7\n_@3 asked, with their own key\n;@3'), bare('T\n@102\n@7\n#5'), bare('T\n@102\n@7\n\nmore')], [false, true, false, false], 'whether it says anything more than its title');
  assert.strictEqual(answer.partsOf('No kind\n@7 says something\n@100 with words after it', kinds), null, 'a kind named in passing says nothing of the intent');
  assert.strictEqual(answer.partsOf('@100', kinds), null, 'nor does one that is the title');
});
