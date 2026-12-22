// Custom Agents with Agent Notebooks (apps/7694826.js): the rules that need no ledger, and that it is wired where it must be.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const A = require('./7694826');
require('../skills').stub();                                   // what a model is told is on the ledger; here each skill is the bare list of what it holds
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

test('what the model is told when it answers as an agent', () => {
  const agent = { handle: 'ContractReviewer', name: 'Contract Reviewer', maker: 'Shervin', about: 'Reads contracts.' }, plain = A.roleText(agent, { on: false });
  for (const says of ['agent = ContractReviewer', 'name = Contract Reviewer', 'maker = Shervin', 'about = Reads contracts.']) assert.ok(plain.includes(says), says);
  assert.ok(!/keeps = /.test(plain) && !/keeps = /.test(A.roleText(agent, null)), 'an agent that keeps no notebook is asked for none: no tokens for it');
  const first = A.roleText(agent, { on: true, text: '' }), later = A.roleText(agent, { on: true, text: 'Pending: clause 4.' });
  assert.ok(/keeps = true/.test(first) && !/notebook = /.test(first) && /notebook = Pending: clause 4\./.test(later));
  assert.ok(!/about = /.test(A.roleText({ ...agent, about: '' }, null)));
  assert.ok(A.roleText(agent, { on: true, text: 'n'.repeat(9000) }).length < 2800, 'a long notebook is cut before it is told');
});
test('a notebook as it is kept, and a name as it is taken', () => {
  assert.strictEqual(A.noteOf('  Did: a.  \n\n\n\nPending: b.\r\n'), 'Did: a.\n\nPending: b.');
  assert.strictEqual(A.noteOf(''), ''); assert.strictEqual(A.noteOf(null), '');
  assert.ok(A.noteOf('w '.repeat(3000)).length <= A.MOST.notebook + 2);
  assert.strictEqual(A.nameOf('  Contract\n@Reviewer  #One '), 'Contract Reviewer One');
  assert.ok(A.nameOf('x'.repeat(200)).length === A.MOST.name);
});
test('it is wired where it must be', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ai = read('ai.js'), brief = read('brief.js'), server = read('server.js');
  assert.ok(/const ag0 = await agents\.asked\(me, post\.id, refs, await wholesOf\(\[post\.id\]\)\)/.test(ai) && /const ag = ag0 && \(followUps \|\| refs\.includes\(ag0\.id\)\) \? ag0 : null;/.test(ai) && /add\(d\.app\.id, d\.model \|\| LATEST\); agentAsked = \{ agent: ag/.test(ai), 'a post that references an agent asks the agent\'s model');
  assert.ok(/r\.via = \{ \.\.\.\(r\.via \|\| \{\}\), agent: agentAsked\.agent \}/.test(ai), 'and that model is told it answers as the agent');
  assert.ok(/replied\.length = 0;/.test(ai), 'a reply to an agent\'s answer is the agent\'s alone to answer');
  assert.ok(/const question = skill\('ShowAnAIAllANoteAsks', \{ role, review: arenaSaid, /.test(ai));
  assert.ok(/if \(agent && notebook && notebook\.on && plan\.notebook\) agents\.noteKeep\(/.test(ai), 'a notebook is kept only where the agent keeps one');
  assert.ok(/said\.push\('@' \+ agent\.handle \+ ' '/.test(ai), 'the answer names the agent, so a reply to it is answered as the agent');
  assert.ok(/rows\.filter\(r => !at\.has\(r\.id\) \|\| \(agent && at\.get\(r\.id\)\.includes\(N\(agent\)\)\)\)/.test(brief), 'context that names an agent is told to that agent\'s answers and to no other');
  assert.ok(/url === '\/api\/customagents'/.test(server) && /name === 'customagents' \? \(!me \|\| me\.viaKey \? \{ signin: true \}/.test(server));
  assert.ok(JSON.parse(read('page/order.json')).includes('apps/7694826.page.js') && /customagents: 'CustomAgents'/.test(read('page/start.js')));
});
if (!process.exitCode) console.log('customagents: ' + passed + ' tests passed');
