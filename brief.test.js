// brief.js: what an AI is told beyond the post it answers is found by fixed rules, with no AI and no tokens
'use strict';
const assert = require('assert');
const brief = require('./brief'), harness = require('./harness');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const D = (id, title, text) => ({ id, title, text: title + '\n' + text });

test('the words of a text: any script, no marks, no endings, no words that say nothing', () => {
  assert.deepStrictEqual(brief.wordsOf('The guests are checking in at the studios, please!'), ['guest', 'check', 'studio']);
  assert.deepStrictEqual(brief.wordsOf('Café RÉSUMÉ cafe'), ['cafe', 'resum']);
  assert.deepStrictEqual(brief.wordsOf('تمیز کردن استودیو'), ['تمیز', 'کردن', 'استودیو']);
  assert.deepStrictEqual(brief.wordsOf('policies policy'), ['policy']);
  assert.deepStrictEqual(brief.wordsOf('cancelled cancelling cancels cancel'), ['cancel']);
  assert.deepStrictEqual(brief.wordsOf('parking park parked'), ['park']);
  assert.deepStrictEqual(brief.wordsOf('price pricing prices'), ['pric']);
  assert.deepStrictEqual(brief.wordsOf('address class business analysis'), ['address', 'class', 'business', 'analysis']);
  assert.deepStrictEqual(brief.wordsOf('@Shervin #StudioCleaning 2026'), ['shervin', 'studioclean', '2026']);
  assert.deepStrictEqual(brief.wordsOf(''), []);
});
test('the same words as the ledger\'s own search asks for them: each as it stands and without its ending, and nothing a search would trip over', () => {
  assert.strictEqual(brief.findIn('How are guests refunded?'), "'guest':* | 'guests':* | 'refund':* | 'refunded':*"); assert.strictEqual(brief.findIn('the & of it?!'), '');
  assert.ok(/'cafe':\* \| 'café':\*/.test(brief.findIn("Café's key")) && !/[&!()\\]/.test(brief.findIn("a'b & !(c) | \\d refund:* 'x'")));
});
test('what bears on a question is found by the words it shares, rarer words counting more', () => {
  const docs = [D(1, 'Refund policy', 'A guest who cancels a week before arrival is refunded in full.'), D(2, 'Studio cleaning checklist', 'Kitchen, bathroom, linens. Photos after each area.'),
    D(3, 'Late check-out', 'A guest may stay until 1 pm when the calendar is free the next night.'), D(4, 'Guest messages', 'Answer every guest within the hour, warmly, in their language.')];
  const hit = brief.rank('A guest asks for a refund after they cancel their stay', docs, { most: 2 });
  assert.strictEqual(hit[0].doc.id, 1, 'the refund policy is first: it shares the rare words');
  assert.ok(hit[0].shared.includes('refund') && hit[0].shared.includes('cancel'), hit[0].shared.join(' '));
  assert.ok(hit.length <= 2);
  assert.deepStrictEqual(brief.rank('What is the weather in Vancouver?', docs), [], 'nothing shares enough');
  assert.strictEqual(brief.rank('how do I clean it', docs)[0].doc.id, 2, 'one word is enough when it stands in the title, whatever its ending');
  assert.deepStrictEqual(brief.rank('linens', docs), [], 'one word in the body is not, unless a single word is asked for');
  assert.strictEqual(brief.rank('linens', docs, { least: 1 })[0].doc.id, 2);
  assert.deepStrictEqual(brief.rank('', docs), []); assert.deepStrictEqual(brief.rank('refund', []), []);
  const same = [D(5, 'Parking', 'The garage code is by the door'), D(9, 'Parking', 'The garage code is by the door')];
  assert.strictEqual(brief.rank('parking garage', same)[0].doc.id, 9, 'of equals, the newer');
});
test('a skill is a name, when to use it, and how', () => {
  const s = brief.skillOf('Guest refund reply\nUse when a guest asks for money back after cancelling.\nFor any booking channel.\n\n1. Read the policy of the listing.\n2. Say what is refunded and when.\n\nNever promise more than the policy.');
  assert.strictEqual(s.name, 'Guest refund reply');
  assert.strictEqual(s.when, 'Use when a guest asks for money back after cancelling. For any booking channel.');
  assert.ok(/^1\. Read the policy/.test(s.how) && /Never promise more than the policy\.$/.test(s.how));
  assert.deepStrictEqual(brief.skillOf('Only a name'), { name: 'Only a name', when: '', how: '' });
});
test('a skill is written as SKILL.md and read back from one', () => {
  const text = 'Guest refund reply\nUse when a guest asks for money back after cancelling.\n\n1. Read the policy.\n2. Say what is refunded.';
  const md = brief.toSkillMd(text);
  assert.ok(/^---\nname: guest-refund-reply\ndescription: "Use when a guest asks for money back after cancelling\."\n---\n\n# Guest refund reply\n\n1\. Read the policy\.\n2\. Say what is refunded\.\n$/.test(md), md);
  const back = brief.fromSkillMd(md);
  assert.strictEqual(back.name, 'Guest refund reply'); assert.strictEqual(back.when, 'Use when a guest asks for money back after cancelling.');
  assert.strictEqual(back.text, text);
  // one made elsewhere: a slug for a name, no heading
  const other = brief.fromSkillMd('---\nname: pdf-processing\ndescription: Extract text and tables from PDF files. Use when working with PDFs.\nlicense: MIT\n---\n\n## Steps\n\nUse the reader first.\n');
  assert.strictEqual(other.name, 'Pdf processing'); assert.ok(/^Pdf processing\nExtract text and tables from PDF files\. Use when working with PDFs\.\n\n## Steps\n\nUse the reader first\.$/.test(other.text), other.text);
  assert.strictEqual(brief.fromSkillMd('just words, no name'), null);
  assert.strictEqual(brief.fromSkillMd(''), null);
});
test('what an answer says it was told holds nothing a post would read as a reference, and fits a line', () => {
  const said = brief.told([{ title: 'Refund policy for @guests' }, { title: '#Studio cleaning checklist' }, ...Array.from({ length: 12 }, (_, i) => ({ title: 'A long name of a post that goes on and on, number ' + i }))]);
  assert.ok(!/[@#]/.test(said) && said.length < 260 && /^Refund policy for guests; Studio cleaning checklist; /.test(said) && /\(\+\d+\)$/.test(said), said);
});
if (!process.exitCode) console.log('brief: ' + passed + ' tests passed');
