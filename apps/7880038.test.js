'use strict';
const { SAID } = require('./3895805.tally');      // what stands beside whoever asked
// The one standard for an AI model's answer (apps/7880038.js): what a model wrote, read whole, broken or cut off, and what an intent says of itself
const test = require('node:test'), assert = require('node:assert');
const answer = require('./7880038');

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
  assert.deepStrictEqual(p.ideas.map(x => [x.kind && x.kind.handle, x.title, x.about, x.under]), [['ReasonFor', 'It makes its own chips.', 'Google', -1], ['ReasonAgainst', 'Not proven', '', 0], ['OpenQuestion', 'What are the odds?', '', -1], [null, 'Of no kind', '', -1]], 'in the order they are read');
  assert.deepStrictEqual([p.pictures[0].idea, p.videos[0].idea, p.videos[0].seconds], [2, -1, 15], 'a picture stays with its intent when an empty one before it is left out, and one after it comes before');
  assert.deepStrictEqual([answer.treeOf(p.ideas).top, [...answer.treeOf(p.ideas).under]], [[0, 2, 3], [[0, [1]]]]);
  assert.ok(answer.wordsOf(p).includes('its own chips') && answer.wordsOf(p).includes('What are the odds?'));
});

test('ideas by another name are read too, and what is no object is taken as it is', () => {
  const old = answer.planOf(JSON.stringify({ title: 'T', summary: 'S', intents: [{ title: 'One', text: 'a' }, { title: 'Two' }], pictures: [{ prompt: 'x', intent: 1 }] }));
  assert.deepStrictEqual([old.kind, old.ideas.map(x => x.title), old.entities, old.pictures[0].idea], [null, ['One', 'Two'], [], 1]);
  const words = answer.planOf('Just words\n\nand more of them'); assert.deepStrictEqual([words.shaped, words.title, words.summary, words.ideas], [false, 'Just words', 'and more of them', []]);
  assert.strictEqual(answer.planOf('').title, '');
  const lots = answer.planOf(JSON.stringify({ title: 'Two of them', summary: 'I read 14 pages.', leads: [{ name: 'Ana', phone: 6045550199, odd: { x: 1 } }, 'no', { name: 'Bo' }] })); assert.deepStrictEqual([lots.leads, lots.ideas, old.leads], [[{ name: 'Ana', phone: '6045550199' }, { name: 'Bo' }], [], []], 'whom it found stands apart from what it says'); assert.deepStrictEqual(answer.planOf(JSON.stringify({ title: 'One rule', summary: 'It changed.', laws: [{ rule: '#ARule', comes_to: 3 }] })).laws, [{ rule: '#ARule', comes_to: '3' }]); assert.ok(/Ana/.test(answer.wordsOf(lots)));
  assert.strictEqual(answer.planOf(JSON.stringify({ writing: 'Dear Ana,\n\nCome at four.' })).title, 'Dear Ana, Come at four.');
});

test('what only comes after another stands beside it, and what a model put under the answer said once more stands under the answer', () => {
  const plan = (ideas, more = {}) => answer.planOf(said({ ideas, ...more }), KINDS), shape = p => p.ideas.map(x => [x.title, x.under]);
  // five steps, each under the one before
  const steps = [null, 0, 1, 2, 3].map((under, i) => ({ kind: 'step', title: (i + 1) + '. Do it', under }));
  assert.deepStrictEqual(shape(plan(steps)), steps.map(s => [s.title, -1])); assert.deepStrictEqual(shape(plan([steps[0], { kind: 'step', title: 'B', under: null }, { ...steps[1], under: 0 }])), [['1. Do it', -1], ['2. Do it', -1], ['B', -1]], 'right after the one it follows');
  // the decision once more, with the options and the reasons under it; the answer is a decision itself
  const again = [{ kind: 'decision', title: 'Google, all told', text: 'By a little', under: null }, { kind: 'option', title: 'Google', under: 0 }, { kind: 'for', title: 'For: It makes its own chips', under: 1 }, { kind: 'against', title: 'Against \u2013 it is late', under: 0 }];
  assert.deepStrictEqual(shape(plan(again)), [['Google, all told', -1], ['Google', -1], ['It makes its own chips', 1], ['It is late', -1]], 'a title does not say its kind again');
  assert.deepStrictEqual(shape(plan(again, { kind: 'fact' })).map(x => x[1]), [-1, 0, 1, 0], 'under an answer of another kind it belongs there');
  const bare = plan([{ ...again[0], text: '' }, ...again.slice(1)], { pictures: [{ prompt: 'x', idea: 0 }, { prompt: 'y', idea: 2 }] });
  assert.deepStrictEqual([shape(bare), bare.pictures.map(x => x.idea)], [[['Google', -1], ['It makes its own chips', 0], ['It is late', -1]], [-1, 1]], 'a heading alone is no idea, and its picture is the answer\'s');
  // what belongs to an idea stays under it
  assert.deepStrictEqual(shape(plan([{ kind: 'step', title: 'A', under: null }, { kind: 'step', title: 'a1', under: 0 }, { kind: 'step', title: 'a2', under: 0 }, { kind: 'option', title: 'B', under: null }, { kind: 'for', title: 'b1', under: 3 }])).map(x => x[1]), [-1, 0, 0, -1, 3]);
  assert.deepStrictEqual(plan([{ kind: 'step', title: 'A', under: null }, { kind: 'step', title: 'B', under: null }, { kind: 'step', title: 'after A', under: 0 }], { pictures: [{ prompt: 'x', idea: 1 }, { prompt: 'y', idea: 2 }] }).pictures.map(x => x.idea), [2, 1], 'a picture stays with its idea');
  assert.strictEqual(plan([{ kind: 'for', title: 'For whom is it?', under: null }]).ideas[0].title, 'For whom is it?');
});

test('an intent under itself, under nothing, or too deep stands on its own', () => {
  const at = (under, i = 0) => ({ kind: i % 2 ? 'fact' : 'option', title: 'x' + under, under });
  assert.deepStrictEqual(answer.planOf(said({ ideas: [at(0), at(2), at(1, 1), at(9)] }), KINDS).ideas.map(x => [x.title, x.under]), [['x0', -1], ['x2', -1], ['x1', 1], ['x9', -1]]);
  assert.deepStrictEqual(answer.planOf(said({ ideas: [at(null), at(0, 1), at(1), at(2, 1)] }), KINDS).ideas.map(x => x.under), [-1, 0, 1, -1]);
  assert.strictEqual(answer.planOf(said({ ideas: Array.from({ length: 40 }, (_, i) => ({ title: 'n' + i })) }), KINDS).ideas.length, answer.MOST.ideas);
});

test('a reply that was cut off, or is not quite JSON, is read as far as it goes', () => {
  const whole = said({ entities: [{ name: 'Guidepost', says: 'its first' }, { name: 'Protocol', says: 'its second' }], ideas: [{ kind: 'for', title: 'One' }, { kind: 'for', title: 'Two' }] });
  for (let n = whole.indexOf('Its own chips') + 5; n <= whole.length; n++) { const p = answer.planOf(whole.slice(0, n), KINDS); assert.ok(p.shaped && p.title === 'Bet on Google', 'cut at ' + n + ': ' + JSON.stringify(p.title)); assert.ok(!/[{}"]/.test(p.title + p.summary)); }
  const cut = answer.planOf('```json\n' + whole.slice(0, whole.indexOf('its second')), KINDS); assert.deepStrictEqual(cut.entities.map(x => x.name), ['Guidepost', 'Protocol']); const mid = answer.planOf(whole.slice(0, whole.indexOf('Protocol') + 4), KINDS); assert.deepStrictEqual(mid.entities.map(x => x.name), ['Guidepost'], 'half a name is no name'); assert.strictEqual(answer.planOf(whole.slice(0, whole.indexOf('chips decide') + 5), KINDS).summary, 'Its own chips…');
  const p = answer.planOf('Here it is:\n{"title": "A line\nbroken", "summary": "tab\there", "entities": [{"name": "A",},], "intents": [],}\nThanks', KINDS);
  assert.deepStrictEqual([p.title, p.summary, p.entities[0].name], ['A line broken', 'tab\there', 'A']);
  assert.strictEqual(answer.read('no object here'), null); assert.strictEqual(answer.read('{{{'), null); assert.strictEqual(answer.read(''), null);
  // quotation marks nobody escaped, and words that are no JSON in the middle of a long reply
  assert.deepStrictEqual(answer.read('{"title":"He said "yes" to it","summary":"The "why", and the "when"","under":null,"ideas":[{"title":"One","under":0},],}'), { title: 'He said "yes" to it', summary: 'The "why", and the "when"', under: null, ideas: [{ title: 'One', under: 0 }] });
  assert.deepStrictEqual(answer.read('{"title":"One","ideas":[{"title":"a"},{"title":"b"} and so on ' + '{"title":"c"},'.repeat(200) + ']}'), { title: 'One', ideas: [{ title: 'a' }, { title: 'b' }] });
});

test('a kind is found by its name as Mench has it today, and by a word only one kind holds', () => {
  assert.strictEqual(answer.kindOf('Open question', KINDS).handle, 'OpenQuestion');
  assert.strictEqual(answer.kindOf('steps', KINDS).handle, 'StepToTake');
  assert.strictEqual(answer.kindOf('pro', KINDS.map(k => (k.handle === 'ReasonFor' ? { ...k, name: 'Pro' } : k))).handle, 'ReasonFor', 'renamed on Mench');
  assert.strictEqual(answer.kindOf('', KINDS), null); assert.strictEqual(answer.kindOf('nonsense', KINDS), null); assert.strictEqual(answer.kindOf('for', []), null);
  assert.ok(answer.kindsSay(KINDS).startsWith('- decision: What Decision is\n- option: '));
});

test('an intent says its kind and what it names by the lines that follow its words, written and read back', () => {
  const kinds = new Set(KINDS.map(k => k.id)), o = { quiet: new Set([9]), says: new Set(['' + SAID.asked]) };
  assert.strictEqual(answer.linesOf(KINDS[0], [{ handle: 'Google', name: 'Google', says: 'its own chips' }, { handle: '', name: 'Ana Diaz', says: 'has led it' }, { name: 'Nobody' }]), '@Decision\n@Google its own chips\n- Ana Diaz: has led it\n- Nobody');
  assert.strictEqual(answer.linesOf(null, []), '');
  assert.deepStrictEqual(answer.partsOf('Bet on Google\nWhy.\n@100\n@7 its own chips\n- Ana Diaz: has led it: well\n@8\n+#5\n#6\n@9 asked\n@12 no', kinds, o), { kind: 100, about: null, named: [{ id: 7, name: '', says: 'its own chips' }, { id: 0, name: 'Ana Diaz', says: 'has led it: well' }, { id: 8, name: '', says: '' }], bare: false });
  assert.deepStrictEqual(answer.partsOf('It makes its own chips.\n@102\n@7\n@3 ' + SAID.asked + '\n@9 1200', kinds, o), { kind: 102, about: { id: 7, name: '', says: '' }, named: [{ id: 7, name: '', says: '' }], bare: true }, 'who asked is not what it is about');
  assert.deepStrictEqual(answer.partsOf('A question\n@106', kinds), { kind: 106, about: null, named: [], bare: true });
  const bare = t => answer.partsOf(t, kinds, o).bare; assert.deepStrictEqual([bare('T\nand why\n@102\n@7'), bare('T\n;@3\n@102\n@7\n_@3 ' + SAID.asked + '\n;@3'), bare('T\n@102\n@7\n#5'), bare('T\n@102\n@7\n\nmore')], [false, true, false, false], 'whether it says anything more than its title');
  assert.strictEqual(answer.partsOf('No kind\n@7 says something\n@100 with words after it', kinds), null, 'a kind named in passing says nothing of the intent');
  assert.strictEqual(answer.partsOf('@100', kinds), null, 'nor does one that is the title');
});
test('two halves of a reply are one, and what a model says twice is said once', () => {
  const half = '{"title": "Two hours", "summary": "A turnover of a one bed';
  assert.strictEqual(answer.joined(half, 'room home takes that long."}'), half + 'room home takes that long."}');
  assert.strictEqual(answer.joined(half, 'of a one bedroom home."}'), half + 'room home."}', 'its own last words again');
  assert.strictEqual(answer.joined(half, half + 'room."}'), half + 'room."}', 'the whole of it again');
  assert.strictEqual(answer.joined(half, '```json\n' + half + 'room."}'), half + 'room."}');
  assert.strictEqual(answer.read(answer.joined(half, 'room home."}')).summary, 'A turnover of a one bedroom home.'); assert.strictEqual(answer.joined('', 'x'), 'x');
  const anew = '{"title":"Two hours","summary":"In other words.","ideas":[]}'; assert.strictEqual(answer.joined(half, anew), anew, 'asked to go on, it answered anew, whole: that stands'); assert.strictEqual(answer.joined(half, '```json\n' + anew + '\n```'), anew + '\n```');
  assert.strictEqual(answer.joined('{"title":"a","ideas":[', '{"title":"b"}]}'), '{"title":"a","ideas":[{"title":"b"}]}', 'and an idea of it is no reply of its own');
});
test('numbers a model looked up are a table beside its words, in a block the page draws: what each line is of first, and a mark of a table in a cell is none', () => {
  const of = table => answer.planOf(JSON.stringify({ title: 'Airbnb leaves the most', summary: 'By far.', table })).table, t = of({ columns: ['Channel', 'Left in CAD', 'Left | a night'], rows: [['Airbnb', 2650.456, '66.25'], ['Vrbo @Vrbo', -120, null, 7], ['', 5], ['Nothing'], { a: 'Direct', b: 10 }] });
  assert.deepStrictEqual(t, { columns: ['Channel', 'Left in CAD', 'Left / a night'], rows: [['Airbnb', '2650.46', '66.25'], ['Vrbo Vrbo', '-120', ''], ['Direct', '10', '']] });
  assert.strictEqual(answer.tableSays(t), '```chart\n| Channel | Left in CAD | Left / a night |\n| --- | --- | --- |\n| Airbnb | 2650.46 | 66.25 |\n| Vrbo Vrbo | -120 |  |\n| Direct | 10 |  |\n```'); assert.match(answer.wordsOf({ ...answer.planOf('{"title":"a"}'), table: t }), /Airbnb/);
  for (const none of [undefined, null, 'words', {}, { columns: ['A'], rows: [['a', 1]] }, { columns: ['A', 'B'], rows: [] }, { columns: ['A', 'B'], rows: ['a', null] }]) assert.strictEqual(of(none), null, JSON.stringify(none)); assert.strictEqual(answer.tableSays(null), '');
  assert.strictEqual(of({ columns: ['A', 'B'], rows: Array.from({ length: 99 }, (x, i) => ['a' + i, i]) }).rows.length, answer.MOST.lines);
});
test('what a reply has said so far is read in whole sentences', () => {
  const all = '{"language": "en", "kind": "answer", "title": "Two hours", "summary": "A turnover takes two hours. The laundry is not counted in it. Ask for more (https://a.b/c?d=1). Then stop.", "entities": [], "ideas": [{"kind": "step", "title": "Strip the beds", "text": "First the beds.\\nThen the towels, all of them"}]}';
  const at = words => answer.soFar(all.slice(0, all.indexOf(words) + words.length));
  assert.strictEqual(at('"Two ho'), null); assert.deepStrictEqual(at('"Two hours"'), { title: 'Two hours', text: '', ideas: [] });
  assert.strictEqual(at('two hours. The laun').text, 'A turnover takes two hours.'); assert.strictEqual(at('two hours.').text, '', 'a sentence has ended once something follows it'); assert.strictEqual(at('Ask for more (https://a.b/c').text, 'A turnover takes two hours. The laundry is not counted in it.');
  assert.strictEqual(at('Then stop."').text, 'A turnover takes two hours. The laundry is not counted in it. Ask for more. Then stop.', 'an address is left out');
  assert.deepStrictEqual(at('Then the tow').ideas, [{ title: 'Strip the beds', text: 'First the beds.' }]); assert.deepStrictEqual(answer.soFar(all).ideas, [{ title: 'Strip the beds', text: 'First the beds.\nThen the towels, all of them' }]);
  assert.strictEqual(answer.soFar('Let me look that up'), null); assert.strictEqual(answer.soFar(''), null);
});
