// Names that follow a rename (refnames.js; Shervin, 14 December 2026, 1:44 am)
const assert = require('assert');
const refs = require('./refnames')({ q: async () => [], pool: null });
let n = 0;
const test = (name, fn) => { fn(); n++; };
test('a text\'s names by text are rewritten, everything else is left exactly as it was written', () => {
  const to = (sign, name) => ({ '@AllAIAgents': 'AllAgents', '#OldTag': '9' })[sign + name] ?? null;
  const r = refs.rewrite('Every model of @AllAIAgents, (@AllAIAgents) and :@AllAIAgents.\nSee #OldTag, @12 and #34; mail a@AllAIAgents.com\n`@AllAIAgents` stays\n```\n@AllAIAgents\n```\n@Someone else', to);
  assert.strictEqual(r.text, 'Every model of @AllAgents, (@AllAgents) and :@AllAgents.\nSee #9, @12 and #34; mail a@AllAIAgents.com\n`@AllAIAgents` stays\n```\n@AllAIAgents\n```\n@Someone else');
  assert.strictEqual(r.changed, 4);
  assert.deepStrictEqual(refs.rewrite('nothing to change @x', () => null), { text: 'nothing to change @x', changed: 0 });
  assert.strictEqual(refs.rewrite('a\r\n@AllAIAgents', to).changed, 0, 'a text with a carriage return is left alone');
});
test('the names a text holds, lower case with their sign; ids and code are not names', () => {
  assert.deepStrictEqual(refs.namesIn('Hi @Ali and #Tag, @123 #456 `@Code`\n```\n@Fence\n```'), ['@ali', '#tag']);
});
console.log('refnames: ' + n + ' tests passed');
