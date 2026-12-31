// One agent asked by another, within one answer (apps/7694826.consult.js). Run: node apps/7694826.consult.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert');
const consulting = require('./7694826.consult'), { PmsError } = require('./43017'), { planOf } = require('./7880038');
require('../skills').stub();                                   // what a model is told is on Mench; here each skill is the bare list of what it holds
let passed = 0; const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n  ' + String(e.stack || e.message).slice(0, 1200)); } };
const refused = (run, says) => assert.rejects(run, e => e instanceof PmsError && e.kind === 'asked' && (!says || says.test(e.message)));
const me = { id: 1, handle: 'Ann' }, agent = { id: 10, handle: 'Turnover', name: 'Turnover Manager' }, others = [agent, { id: 11, handle: 'Linen', name: 'Linen Counter' }, { id: 12, handle: 'Books', name: 'Bookkeeper' }];

// what the answer hands it: the models, the apps and the words are stood in for, and `log` keeps what was done
function world({ replies = [], limit = null, word = '', acts = true } = {}) {
  const log = [], within = { parts: { proposed: [], reads: [] } };
  const it = consulting({ me, agent, through: () => within, acting: { intent: { id: 900 }, how: { site: { id: 5 }, readOnly: false } }, rules: 'RULES', notebook: async x => ({ on: true, text: 'What ' + x.name + ' wrote down' }), past: async x => (limit === x.id ? 'It spent all it may' : ''), never: t => (word && t.includes(word) ? word : ''),
    agents: { usable: async () => others, usesOf: async x => new Set([x.id * 10]), armed: async x => ({ ...x, names: [{ id: 7, says: '' }] }), roleOf: async (x, book) => 'ROLE ' + x.handle + ' keeps ' + !!book.on + ' "' + book.text + '"' },
    acts: { acting: async (who, intent, how) => { log.push(['acting', who.id, intent.id, how.agent.handle, [...how.among], how.consult, how.within === within]); let round = 0; return acts ? { rules: 'ITS ACTIONS', turns: out => (round ? [{ text: out('FOUND ' + round), turn: true, cache: true }] : []), wants: raw => (raw.startsWith('{"actions"') ? JSON.parse(raw).actions : null), round: async w => { round++; log.push(['round', w]); } } : null; } },
    told: async (x, words) => { log.push(['told', x.handle, words]); return { text: 'WHAT ' + x.handle + ' KNOWS', ids: [] }; }, question: v => [v.role, v.words, v.entities].join(' | '), planOf: t => planOf(t, []), plusUsed: (a, b) => ({ in: (a ? a.in : 0) + b.in }), masks: { out: t => t.replace(/Bo Lee/g, '[name 1]'), back: t => t.replace(/\[name 1\]/g, 'Bo Lee'), backIn: x => x },
    ask: async (system, parts, cache) => { log.push(['ask', system, parts.map(p => p.text), cache]); const r = replies.shift(); return r.error ? { error: r.error, used: { in: 1 } } : { text: r, used: { in: 10 } }; } });
  return { it, log, within };
}
const says = (title, summary) => JSON.stringify({ title, summary, ideas: [] });

(async () => {
  await test('it is told what it is for, what it knows and what it wrote down, acts as whoever asked the first, and answers that one alone', async () => {
    const { it, log } = world({ replies: ['{"actions":[{"do":"stock"}]}', says('Ten towels are short', 'At [name 1].')] }), got = await it.consult('@linen', 'What does Bo Lee need?');
    assert.deepStrictEqual(got, { agent: '@Linen', says: 'Ten towels are short\nAt Bo Lee.' }); assert.deepStrictEqual(log[0], ['told', 'Linen', 'What does Bo Lee need?']);
    assert.deepStrictEqual(log[1], ['acting', 1, 900, 'Linen', [110], null, true], 'through its own connections, asking no further agent, with what it proposes beside what the first one does');
    const [first, second] = log.filter(x => x[0] === 'ask'); assert.strictEqual(first[1], 'RULES\n\nITS ACTIONS'); assert.ok(/ROLE Linen keeps false "What Linen Counter wrote down"/.test(first[2][0]) && /by = Turnover/.test(first[2][0]) && /WHAT Linen KNOWS/.test(first[2][0]) && !/Bo Lee/.test(first[2][0]), first[2][0]);
    assert.deepStrictEqual([second[2][1], log.find(x => x[0] === 'round')[1]], ['FOUND 1', [{ do: 'stock' }]]); assert.deepStrictEqual([it.took(), it.took()], [{ in: 20 }, null], 'what it took is part of the answer, once');
  });
  await test('by its name as well as its handle, and not itself, nobody, or one that may spend no more', async () => {
    const { it } = world({ replies: [says('Paid', 'All of it.')], limit: 11, acts: false }); assert.strictEqual((await it.consult('bookkeeper', 'Who is paid?')).agent, '@Books'); await refused(() => it.consult('Turnover', 'x')); await refused(() => it.consult('Nobody', 'x'), /Nobody/); await refused(() => it.consult('Linen', 'x'), /It spent all it may/);
  });
  await test('one answer asks no more of them than Mench says', async () => { const most = consulting.MOST.asked, { it } = world({ replies: Array.from({ length: most + 1 }, () => says('Yes', 'It is.')) }); for (let i = 0; i < most; i++) await it.consult('Linen', 'x'); await refused(() => it.consult('Linen', 'x'), new RegExp(String(most))); });
  await test('one that does not answer is said to, and a word its member never sends is sent to nobody', async () => { const a = world({ replies: [{ error: 'down' }] }); await refused(() => a.it.consult('Linen', 'x'), /Linen Counter/); const b = world({ word: 'secret' }); await refused(() => b.it.consult('Linen', 'the secret')); assert.ok(!b.log.length); });
  if (!process.exitCode) console.log('one agent asks another: ' + passed + ' tests passed');
})();
