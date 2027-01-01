// apps/7780728.js: a text says what Mench calls a thing by its entity, so one rename reaches every form of the word. Run: node
// apps/7780728.test.js What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const terms = require('./7780728'), words = require('./3901966');
let passed = 0, failed = 0;
const test = (what, fn) => { try { fn(); passed++; } catch (e) { failed++; console.error('FAILED: ' + what + '\n ' + String(e.message).split('\n').slice(0, 14).join('\n ')); } };
// the keys of these texts as Mench would have them if each entity here were called this: { the handle it was born with: its name }
const said = (text, names, handles = {}) => { const now = {}; for (const k of terms.keysIn(text)) { const v = terms.say(k, h => names[h], h => handles[h]); if (v !== k) now[k] = v; } return terms.fill(text, now); };

test('nothing renamed: a text reads as it was written, and nothing is sent to the page', () => {
  const t = 'Nobody else is in this {space}. {An intent} of {AI models}, {an app} and {Mench} {}';
  assert.strictEqual(terms.plain(t), 'Nobody else is in this space. An intent of AI models, an app and Mench {}');
  for (const [k, born] of [['space', 'Spaces'], ['a space', 'Spaces'], ['Spaces', 'Spaces'], ['AI model', 'AI Models'], ['models', 'AI Models'], ['an app', 'Apps']]) assert.strictEqual(terms.say(k, () => born), k);
});
test('one entity renamed: one and several, small and capital, with the article the new word needs', () => {
  const to = { Workspaces: 'Projects' };
  assert.strictEqual(said('{Spaces} you belong to: share it with {a space}, or with several {spaces}. This {space}', to), 'Projects you belong to: share it with a project, or with several projects. This project');
  assert.strictEqual(said('{An intent} by {}, or {an intent} of yours', { Post: 'Idea' }), 'An idea by {}, or an idea of yours');
  assert.strictEqual(said('{An app}, {an app}', { AppViews: 'Tools' }), 'A tool, a tool'); assert.strictEqual(said('Open {Marketplace}, then {an app} of it', { apps: 'Shop', AppViews: 'Tools' }), 'Open Shop, then a tool of it');
  assert.strictEqual(said('{a subspace} and {subspaces}', { SubTeam: 'Subproject' }), 'a subproject and subprojects');
  assert.strictEqual(said('{An intent} and {an entity}', { Post: 'Hour', users: 'URLs' }), 'An hour and a URL');
});
test('a name of several words: capitals of its own stay, the rest is written as the text writes it, and its last word stands for it', () => {
  const to = { AIApps: 'AI Assistants' };
  assert.strictEqual(said('{AI models} you connected. Which {model}? {An AI model}, {a model}', to), 'AI assistants you connected. Which assistant? An AI assistant, an assistant');
  assert.strictEqual(said('{AI models} answer', { AIApps: 'Assistants' }), 'Assistants answer', 'a sentence still begins with a capital');
  assert.strictEqual(said('{Your} {skills}, {a skill}', { Skill: 'House Rules' }), 'Your rules, a rule');
  assert.strictEqual(said('open the {left menu}', { LeftMenu: 'Side Bar' }), 'open the side bar');
});
test('what one app or button is called is said letter for letter, and a handle as the entity has it today', () => {
  assert.strictEqual(said('Open {AI Settings}, then {New}', { AIUsage: 'My AIs', NewIdea: 'New Idea' }), 'Open My AIs, then New Idea');
  assert.strictEqual(said('an intent that references {@Skill}', {}, { Skill: 'GenieSkills' }), 'an intent that references @GenieSkills');
  assert.strictEqual(terms.bornOf('AI Settings'), 'AIUsage'); assert.strictEqual(terms.bornOf('an AI model'), 'AIApps'); assert.strictEqual(terms.bornOf('Skills'), 'Skill');
});
test('a renamed text keeps saying its terms, and one whose entity is called nothing says what it was written with', () => {
  assert.strictEqual(terms.fill('Your {spaces}', { spaces: 'projects' }), 'Your projects'); assert.strictEqual(said('Your {spaces}', { Workspaces: '' }), 'Your spaces');
});
test('one and several, for the words English has rules for and the ones it has not', () => {
  for (const [one, many] of [['space', 'spaces'], ['reply', 'replies'], ['box', 'boxes'], ['branch', 'branches'], ['person', 'people'], ['class', 'classes'], ['status', 'statuses'], ['day', 'days'], ['API', 'APIs'], ['movie', 'movies'], ['cache', 'caches'], ['series', 'series']]) {
    assert.strictEqual(terms.many(one), many); assert.strictEqual(terms.one(many), one); assert.strictEqual(terms.many(many), many); assert.strictEqual(terms.one(one), one); }
});
test('the page says a term as the server does', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'page', 'start.js'), 'utf8'), line = src.split('\n').find(l => /^ {2}function meant\(/.test(l)); assert.ok(line);
  const meant = new Function(line + '; return meant;')(), now = { space: 'project', 'a space': 'a project', 'AI models': 'assistants', '@Skill': '@Rules' };
  for (const t of ['{a space} and {spaces}, {}', '{AI models} answer. {AI models} ask {AI models}', 'Reference {@Skill}', 'none', 'Say: {AI models}']) assert.strictEqual(meant(t, now), terms.fill(t, now), t);
});
test('every term the site says is one the code knows, and each text says its terms the same way wherever it is written', () => {
  const want = words.want(words.sources(require('path').join(__dirname, '..'))), odd = [...new Set(want.words.flatMap(w => terms.keysIn(w.text)))].filter(k => !terms.bornOf(k));
  assert.deepStrictEqual(odd, []); assert.deepStrictEqual(want.split || [], []);
});
test('the article of a term stands inside its braces, since a new word may need the other one', () => {
  assert.strictEqual(terms.say('An entity', () => 'Entities'), 'An entity'); assert.strictEqual(terms.say('an AI model', () => 'Models'), 'a model');
  const outside = words.want(words.sources(require('path').join(__dirname, '..'))).words.map(w => w.text).filter(t => /(?<![A-Za-z0-9{])[Aa]n? \**\{[A-Za-z]/.test(t));
  assert.deepStrictEqual(outside, []);
});
test('what the tray lays says its terms too, at any depth, and a value a skill fills in is none', () => {
  const laid = { entities: [{ bio: 'What is kept to {a space}', under: [['X', 1, 'follow']] }], skills: [{ words: '{{entity}} of {a space}: {{each intents}}{{intent}}{{end}}' }], by: '', n: 3, none: null };
  assert.deepStrictEqual(terms.keysIn(JSON.stringify(laid)), ['a space', 'a space']);
  assert.deepStrictEqual(terms.through(laid, { 'a space': 'a project' }), { entities: [{ bio: 'What is kept to a project', under: [['X', 1, 'follow']] }], skills: [{ words: '{{entity}} of a project: {{each intents}}{{intent}}{{end}}' }], by: '', n: 3, none: null });
});
test('an entity that wears another handle than it was born with is found by a text that names it', () => {
  // apps/README.md says how each was born. A name no line of the table knows is looked for by itself, spaced out, which is the handle it wears today
  const all = [...fs.readFileSync(path.join(__dirname, 'README.md'), 'utf8').matchAll(/^\| \d+ \| \*\*([^*]+)\*\* `@(\w+)`, born `@(\w+)`/gm)], low = v => v.toLowerCase(); assert.ok(all.length > 15, 'the index says it in other words now');
  assert.deepStrictEqual(all.filter(([, name, handle, born]) => low(born) !== low(handle) && low(terms.bornOf(name)) === low(handle)).map(([, name, , born]) => name + ': ' + born), [], 'give each a line in NAMES');
});
console.log(failed ? 'terms: some tests failed' : 'terms: ' + passed + ' tests passed'); if (failed) process.exitCode = 1;
