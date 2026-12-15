// apps/3467947.js: which of the ledger's AI users is an agent a member connects (the Agents page, Connectors' AI group).
'use strict';
const assert = require('assert');
const { isAgent } = require('./3467947');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

// ai.apps() as it lists them since 13 December 2026: the apps, the collections of them, then the AI commands
const apps = [
  { handle: 'ChatGPT', service: {} }, { handle: 'Claude', service: {} }, { handle: 'OpenAICompatible', service: {} }, { handle: 'NewMaker' },
  { handle: 'AllAgents', all: true }, { handle: 'AllModelsOfAllAgents', every: true }, { handle: 'Auto', auto: true }, { handle: 'AllPhotoAgents', makes: 'image' }, { handle: 'AllVideoAgents', makes: 'video' },
  { handle: 'AIRanking', rank: true, command: true }, { handle: 'AITeam', team: true, command: true }, { handle: 'AIWorkflow', flow: true, command: true }, { handle: 'CodeSandbox', sandbox: true, command: true }, { handle: 'Batch', batch: true, command: true },
  { handle: 'DeepThinking', command: true, asks: 'deep', beside: true }, { handle: 'QuickAnswer', command: true, asks: 'quick', beside: true }, { handle: 'WebSearch', command: true, asks: 'web', beside: true },
  { handle: 'MakePicture', command: true, asks: 'draws', beside: true }, { handle: 'MakeVideo', command: true, asks: 'films', beside: true }, { handle: 'EmailAnswer', command: true, emails: true, beside: true }];

test('an agent is an AI app: no collection of them and no AI command is listed as one', () => {
  assert.deepStrictEqual(apps.filter(isAgent).map(a => a.handle), ['ChatGPT', 'Claude', 'OpenAICompatible', 'NewMaker']);
});
test('a command the ledger places among the AI apps again is still no agent: what it does says so, wherever it is listed', () => {
  // (ai.apps() says such a user once, as the list of apps has it: without `command`)
  const again = [{ handle: 'AIRanking', rank: true }, { handle: 'Batch', batch: true }, { handle: 'DeepThinking', asks: 'deep', beside: true }, { handle: 'EmailAnswer', emails: true, beside: true }];
  assert.deepStrictEqual(again.filter(isAgent), []);
});
console.log(process.exitCode ? 'apps/3467947.test.js: FAILED' : 'apps/3467947.test.js: ' + passed + ' passed');
