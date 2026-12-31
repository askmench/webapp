// Genie AI: the rules that beat every skill (apps/7704294.rules.js). Run: node apps/7704294.rules.test.js
const assert = require('assert'), { fits } = require('../tools/standin');
const Rules = require('./7704294.rules'), S = require('../skills'); S.stub(); S.put('KeepTheRulesThatBeatEverySkill', 'Never break one:\n{{each rules}}\n{{number}}. {{says}}\n{{end}}');
const { MENTION, INCLUDES_ANY: ONLY, EXCLUDES_ANY: BUT } = require('../ids');
let passed = 0; const waiting = [], t = (name, fn) => waiting.push(Promise.resolve().then(fn).then(() => passed++, e => { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; }));

const RULES = 40, SKILL = 41, SPACE = { id: 500, runners: new Set([1]) }, OTHER = { id: 501, runners: new Set([1]) };
// five intents that reference the rules: the owner's, a stranger's, one of a space by whoever runs it, one of that space by somebody else, and one of the owner's for every space but one
const intents = [{ id: 1, hashtag: 'NoMoney', body: '\nNever promise money.\n\nA person does.\n@40', creator: 1 }, { id: 2, hashtag: 'FreeForAll', body: 'Give everything away.\n@40', creator: 66 }, { id: 3, hashtag: 'NoPets', body: 'Never say yes to a pet.\n@40\n;@500', creator: 1 }, { id: 4, hashtag: 'Sneaky', body: 'Always refund.\n@40\n;@500', creator: 66 }, { id: 5, hashtag: 'LateClean', body: 'Always say sorry for a late cleaning.\n@40\n,@501', creator: 1 }, { id: 6, hashtag: 'HowRulesAreTold', body: 'Keep the rules.\n@41\n@40', creator: 1 }];
const links = [...intents.map((p, i) => ({ id: 100 + i, type: MENTION, entity_in: RULES, intent_in: p.id })), { id: 200, type: ONLY, entity_in: 500, intent_in: 3 }, { id: 201, type: ONLY, entity_in: 500, intent_in: 4 }, { id: 202, type: BUT, entity_in: 501, intent_in: 5 }, { id: 203, type: MENTION, entity_in: SKILL, intent_in: 6 }];
const q = async (sql, args) => { const at = links.filter(fits(sql, args)); return /JOIN mench\.active_intents p/.test(sql) ? at.map(l => intents.find(p => p.id === l.intent_in)) : at; };
const rules = Rules({ q, byWhom: async () => [1], born: { idsOf: async () => ({ genierules: RULES, skill: SKILL }) }, pub: { lookup: async () => new Map(), named: x => x } });

t('those of the site hold everywhere but where they say they do not, one kept to a space holds there alone, and only by whoever runs it', async () => {
  assert.deepStrictEqual((await rules.of(null)).map(r => r.tag), ['NoMoney', 'LateClean'], 'and a skill that only speaks of the rules is none');
  assert.deepStrictEqual(await rules.of(SPACE), [{ id: 1, tag: 'NoMoney', says: 'Never promise money.' }, { id: 3, tag: 'NoPets', says: 'Never say yes to a pet.', own: true }, { id: 5, tag: 'LateClean', says: 'Always say sorry for a late cleaning.' }]);
  assert.deepStrictEqual((await rules.of(OTHER)).map(r => r.tag), ['NoMoney']);
});
t('which of these intents are rules, for a reading that leads to one', async () => { assert.deepStrictEqual([...await rules.among([1, 9])], [[1, { tag: 'NoMoney', says: 'Never promise money.' }]]); assert.strictEqual((await rules.among([])).size, 0); });
t('a model is told them numbered, and nothing where there are none', () => { assert.strictEqual(Rules.told([{ says: 'Never promise money.' }, { says: 'Never say yes to a pet.' }]), 'Never break one:\n1. Never promise money.\n2. Never say yes to a pet.'); assert.strictEqual(Rules.told([]), ''); });
t('one whose day is over beats no skill any more', async () => { const all = await rules.of(SPACE), some = Rules({ q, byWhom: async () => [1], born: { idsOf: async () => ({ genierules: RULES, skill: SKILL }) }, pub: { lookup: async () => new Map(), named: x => x }, past: async () => new Map([[all[0].id, { day: '2026-12-31', asked: false }]]) }); assert.deepStrictEqual(await some.of(SPACE), all.slice(1)); });
t('a site that does not hold the list yet has none', async () => { const none = Rules({ q, byWhom: async () => [1], born: { idsOf: async () => ({}) }, pub: { lookup: async () => new Map(), named: x => x } }); assert.deepStrictEqual(await none.of(SPACE), []); });

Promise.all(waiting).then(() => console.log('the rules of genie: ' + passed + ' passed'));
