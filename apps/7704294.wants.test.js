// What guests want, which skill answers each, and the facts a skill works with (apps/7704294.wants.js). What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { writes } = require('../tools/standin'), make = require('./7704294.wants'), { treeOf, nearness, answering, told, filled } = make, { REPLY, NEXT, LISTED_INTENT: LISTED, INCLUDE, INCLUDES_ANY: ONLY } = require('../ids');
let passed = 0; const waiting = [], t = (name, fn) => waiting.push([name, fn]);
const EVERY = { every: true, ids: [], off: 0 }, only = (...ids) => ({ every: false, ids, off: 0 });

t('what guests want is a tree: one stands under the one that leads to it, once, and never under one of its own', () => {
  const T = treeOf([{ id: 1, tag: 'A' }, { id: 2, tag: 'B' }, { id: 3, tag: 'C' }, { id: 4, tag: 'D' }], [{ up: 1, id: 3 }, { up: 3, id: 1 }, { up: 2, id: 3 }, { up: 1, id: 4 }, { up: 9, id: 2 }]);
  assert.deepStrictEqual(T.map(w => [w.n, w.tag, w.depth, w.up]), [['1', 'A', 0, 0], ['1.1', 'C', 1, 1], ['1.2', 'D', 1, 1], ['2', 'B', 0, 0]]);
  assert.deepStrictEqual(treeOf([{ id: 1, tag: 'A' }, { id: 2, tag: 'B' }, { id: 3, tag: 'C' }], [], [3, 1]).map(w => w.n + w.tag), ['1C', '2A', '3B'], 'at the top in the order somebody led to them');
});
t('one skill answers a want in a home: the nearest place wins, there the newest, and a want with none takes the one above it', () => {
  const T = treeOf([{ id: 1, tag: 'Broken' }, { id: 2, tag: 'NoHeat' }, { id: 3, tag: 'Pets' }], [{ up: 1, id: 2 }]), home = { id: 5, pid: 50 };
  const S = [{ id: 10, version: 10, scope: EVERY, listings: [], wants: [1] }, { id: 11, version: 40, scope: EVERY, listings: [], wants: [1] }, { id: 12, version: 12, scope: only(5, 6), listings: [50], wants: [1] }, { id: 13, version: 13, scope: only(5), listings: [5], wants: [2] }, { id: 14, version: 14, scope: EVERY, listings: [], wants: [] }];
  assert.deepStrictEqual(S.map(s => nearness(s, home)), [1, 1, 2, 3, 1]); assert.deepStrictEqual(S.map(s => nearness(s, null)), [1, 1, 0, 0, 1]);
  const set = { id: 15, version: 99, scope: EVERY, listings: [], wants: [1], set: true }; assert.deepStrictEqual([S, [], S.slice(3)].map(x => answering(T, [...x, set], null).get(1).skill.id), [11, 15, 15], 'what comes with Genie answers what the space says nothing of, however new it is');
  const of = h => [...answering(T, S, h)].map(([w, a]) => [w, a.skill.id, a.from]);
  assert.deepStrictEqual([of(home), of({ id: 6, pid: 50 }), of({ id: 7, pid: 0 }), of(null)], [[[1, 12, 1], [2, 13, 2]], [[1, 12, 1], [2, 12, 1]], [[1, 11, 1], [2, 11, 1]], [[1, 11, 1], [2, 11, 1]]]);
  assert.deepStrictEqual(told(S, answering(T, S, home)).map(s => s.id), [12, 13, 14], 'the one that answers each, and those that answer nothing named');
});
t('a fact stands in its place in a skill\'s words, one that says nothing is named, and a placeholder is a fact by another name', () => {
  const facts = new Map([[1, '10 dollars'], [2, 'Ana Lima'], [3, '4 pm']]), names = new Map([['laundryprice', { id: 1, name: 'Laundry Price' }], ['bagsfrom', { id: 4, name: 'Bags From' }]]);
  const holds = w => ({ guest_first: { id: 2, first: true }, checkin_time: { id: 3 }, balance_due: { id: 9 } })[w] || null;
  assert.deepStrictEqual(filled('Hi {{ guest_first }}, a load is @LaundryPrice. Bags from @BagsFrom, in from {{checkin_time}}, {{balance_due}} due, {{other}}. Write to a@laundryprice.com or @Somebody.', { facts, names, holds }),
    { how: 'Hi Ana, a load is 10 dollars. Bags from (Bags From: not known for this home), in from 4 pm, {{balance_due}} due, {{other}}. Write to a@laundryprice.com or @Somebody.', missing: ['Bags From'], used: [[1, '10 dollars'], [2, 'Ana'], [3, '4 pm']] });
});

/* ---------- Mench, as a small stand-in ---------- */
class Say extends Error {}
function world() {
  const links = [], entities = new Map([[21, 'GuestWants'], [22, 'AnswersWhatAGuestWants'], [23, 'SkillFacts'], [31, 'LaundryPrice'], [32, 'BagsFrom'], [500, 'Superhost'], [1, 'Shervin'], [66, 'Stranger'], [2738, 'MENCH']].map(([id, handle]) => [id, { id, handle, name: handle.replace(/([a-z])([A-Z])/g, '$1 $2') }]));
  const intents = new Map([[701, 'Leave|Leave\nThey are leaving.\n@21\n#702'], [702, 'StayPast|Stay past the check-out time\nThe guest asks to leave later.\n\nMore.\n@21'], [703, 'Sauna|Use the sauna\n@21\n;@500\n+#701'], [704, 'NotTheirs|Get a free night\n@21'], [705, 'FindThem|Find everything a guest asks for\nYou read what a guest wrote.\n@25\n@21'], [706, 'PickOne|Answer a guest\nYou answer.\n@24\n@21']].map(([id, x]) => { const [hashtag, body] = x.split('|'); return [id, { id, version: id, hashtag, body, creator: id === 704 ? 66 : id === 703 ? 1 : 2738 }]; }));
  const push = (type, x) => links.push({ id: 9000 + links.length, type, creator: 1, ...x }); push(NEXT, { intent_in: 701, intent_out: 702 }); push(NEXT, { intent_in: 850, intent_out: 703, creator: 77 }); push(REPLY, { intent_in: 703, intent_out: 701 }); push(ONLY, { intent_in: 703, entity_in: 500 });
  push(REPLY, { intent_in: 80, intent_out: 702 }); push(INCLUDE, { entity_in: 31, entity_out: 500, value: '$10' }); push(INCLUDE, { entity_in: 31, entity_out: 5, value: '$15' }); push(INCLUDE, { entity_in: 32, entity_out: 5, value: '9 am', creator: 66 });
  let next = 100;
  const q = async (sql, args) => {
    const wrote = writes(sql, args, c => { if (c.replaces) links.splice(links.findIndex(l => l.id === Number(c.replaces)), 1); if (c.type !== 44395) links.push({ id: ++next, creator: c.by, ...c }); return next; }); if (wrote) return wrote;
    if (/^SELECT p\.id, p\.version, p\.hashtag, p\.body, p\.entity_creator AS creator FROM/.test(sql)) return [...intents.values()];
    if (/^SELECT intent_in, entity_in, entity_type AS type FROM/.test(sql)) return links.filter(l => l.type === ONLY);
    if (/^SELECT l\.intent_in, l\.intent_out FROM/.test(sql)) return links.filter(l => l.type === NEXT && args.some(a => Array.isArray(a) && a.includes(l.intent_out)) && args.some(a => Array.isArray(a) && a.includes(l.creator)));
    if (/^SELECT l\.intent_out, l\.intent_in FROM/.test(sql)) return links.filter(l => l.type === REPLY && args.some(a => Array.isArray(a) && a.includes(l.intent_in)) && args.some(a => Array.isArray(a) && a.includes(l.intent_out)));
    if (/^SELECT l\.intent_in, l\.intent_out, l\.entity_type AS type FROM/.test(sql)) return links.filter(l => (l.type === REPLY || l.type === LISTED) && args[0].includes(l.intent_in));
    if (/^SELECT u\.id, u\.handle, coalesce/.test(sql)) return [31, 32].map(id => ({ ...entities.get(id), cover: '', about: 'Said of a home.' }));
    if (/^SELECT l\.entity_in, l\.entity_out, l\.value FROM/.test(sql)) return links.filter(l => l.type === INCLUDE && l.creator === 1 && args.some(a => Array.isArray(a) && a.includes(l.entity_in)) && args.some(a => Array.isArray(a) && a.includes(l.entity_out))).reverse();
    if (/^SELECT id, handle, coalesce/.test(sql)) return [...entities.values()].filter(u => args[0].includes(u.handle.toLowerCase()));
    if (/^SELECT l\.id, l\.entity_out, l\.value FROM/.test(sql)) return links.filter(l => l.type === INCLUDE && l.creator === 1 && args.includes(l.entity_in) && args.some(a => Array.isArray(a) && a.includes(l.entity_out))).reverse();
    if (/^SELECT l\.id FROM/.test(sql)) return links.filter(l => l.type === LISTED);
    throw new Error('a query the stand-in does not know: ' + sql.slice(0, 120));
  };
  const p = { id: 500, handle: 'Superhost', name: 'Superhost', runs: true, runners: new Set([1]), conns: new Set([10]), listings: [{ id: 5, pid: 0, h: 'S00000000000005', t: 'Suite 201' }, { id: 6, pid: 0, h: 'S00000000000006', t: 'Garden' }] };
  const list = [{ id: 80, version: 80, hashtag: 'Late', name: 'Late check-out', when: '', how: 'Until 1 pm. Laundry is @LaundryPrice, bags from @BagsFrom.', scope: EVERY, listings: [], creator: 1 }, { id: 81, version: 81, hashtag: 'Towels', name: 'Towels', when: '', how: 'Leave the towels.', scope: EVERY, listings: [], creator: 10 }], said = [];
  const pub = { Say, lookup: async () => null, named: body => body.replace(/@21\b/g, '@GuestWants').replace(/@500\b/g, '@Superhost') };
  const w = make({ q, pub, born: { idsOf: async () => ({ guestwants: 21, answerswhataguestwants: 22, skillfacts: 23, skill: 24, proposedskill: 25 }) }, skills: { spacesOf: async () => [p], forSpace: async () => list.filter(s => !said.includes(s.hashtag)), leftOut: async () => list.filter(s => said.includes(s.hashtag)), decide: async (site, me, x) => { if (x.yes) said.splice(said.indexOf(x.skill), 1); else said.push(x.skill); assert.ok(x.version && x.space === 'Superhost'); } }, byWhom: async () => [2738] });
  return { w, p, list, links };
}
const refused = async (pr, re) => { try { await pr; } catch (e) { assert.ok(e instanceof Say, 'a Say, not ' + e.stack); assert.match(e.message, re); return; } assert.fail('it went through'); };
t('the tree is the site\'s, and what whoever runs the space wrote for it; nobody else\'s', async () => {
  const { w, p } = world(); assert.deepStrictEqual((await w.tree(p)).map(x => [x.n, x.tag, x.name, x.says, x.own]), [['1', 'Leave', 'Leave', 'They are leaving.', undefined], ['1.1', 'StayPast', 'Stay past the check-out time', 'The guest asks to leave later.', undefined], ['1.2', 'Sauna', 'Use the sauna', '', true]]);
  assert.deepStrictEqual((await w.tree(null)).map(x => x.tag), ['Leave', 'StayPast'], 'and no instruction that is about what guests want, in force or only proposed');
});
t('the tab shows what guests want with the skills that answer it, those that answer nothing yet, and the facts', async () => {
  const { w } = world(), r = await w.page({ id: 1 }, {});
  assert.deepStrictEqual(r.wants.map(x => [x.tag, x.group, x.by.map(s => s.tag), x.above]), [['Leave', true, [], undefined], ['StayPast', undefined, ['Late'], undefined], ['Sauna', undefined, [], undefined]]);
  assert.deepStrictEqual([r.free, r.facts.map(f => [f.handle, f.value, f.homes])], [[{ tag: 'Towels', name: 'Towels', out: true }], [['LaundryPrice', '$10', [{ h: 'S00000000000005', t: 'Suite 201', value: '$15' }]], ['BagsFrom', '', []]]]);
});
t('whoever runs the space puts a skill beside what it answers, and takes it from there; one that says so itself is changed in its words', async () => {
  const { w, links, p } = world(), site = { id: 3 }, me = { id: 1 };
  assert.deepStrictEqual((await w.fits(me, { want: 'Leave' })).near.concat((await w.fits(me, { want: 'Leave' })).rest).map(s => s.tag), ['Towels']);
  await w.put(site, me, { want: '#Leave', skill: 'Towels' }); const l = links.at(-1); assert.deepStrictEqual([l.type, l.entity_out, l.entity_in, l.intent_in, l.intent_out], [LISTED, 22, 500, 81, 701]);
  assert.deepStrictEqual((await w.page(me, {})).wants[0].by.map(s => [s.tag, s.put]), [['Towels', true]]); assert.deepStrictEqual((await w.page(me, {})).wants[2].above, { tag: 'Towels', name: 'Towels', homes: undefined, set: undefined, out: true }, 'and what stands under it');
  await w.put(site, me, { want: 'Leave', skill: 'Towels', off: true }); assert.deepStrictEqual((await w.page(me, {})).wants[0].by, []);
  await refused(w.put(site, me, { want: 'StayPast', skill: 'Late', off: true }), /says itself what it answers/); await refused(w.put(site, me, { want: 'Nothing', skill: 'Late' }), /from the list/); p.runs = false; await refused(w.put(site, me, { want: 'Leave', skill: 'Towels' }), /Only whoever runs/);
});
t('a skill is told with what each fact says of this home, the home before the space, and what nobody of the space said counts for nothing', async () => {
  const { w, p, list } = world(), at = pid => ({ listing: { id: pid, pid: 0, facts: [] }, stay: null });
  assert.deepStrictEqual((await w.inWords(p, list, at(5))).map(s => [s.how, s.missing]), [['Until 1 pm. Laundry is $15, bags from (Bags From: not known for this home).', ['Bags From']], ['Leave the towels.', []]]);
  assert.strictEqual((await w.inWords(p, list, at(6)))[0].how.slice(12, 28), 'Laundry is $10, '); assert.strictEqual((await w.inWords(p, list, { listing: { id: 6, pid: 0, facts: [['Laundry Price', 'free', 31]] } }))[0].how.slice(12, 29), 'Laundry is free, ', 'what Genie may tell already comes first');
});
t('what a fact says in a whole space is set, changed and taken back by whoever runs it', async () => {
  const { w, links } = world(), me = { id: 1 }, of = () => links.filter(l => l.type === INCLUDE && l.entity_out === 500).map(l => [l.entity_in, l.value]);
  await w.fact({ id: 3 }, me, { field: '@BagsFrom', value: ' 11:30  am ' }); assert.deepStrictEqual(of(), [[31, '$10'], [32, '11:30 am']]); await w.fact({ id: 3 }, me, { field: 'LaundryPrice', value: '$12' }); assert.deepStrictEqual(of(), [[32, '11:30 am'], [31, '$12']]);
  await w.fact({ id: 3 }, me, { field: 'BagsFrom', value: '' }); assert.deepStrictEqual(of(), [[31, '$12']]);
  // and for some of its homes alone
  const at = () => links.filter(l => l.type === INCLUDE && l.creator === 1 && l.entity_in === 31 && l.entity_out < 100).map(l => [l.entity_out, l.value]).sort(); await w.fact({ id: 3 }, me, { field: 'LaundryPrice', value: 'free', homes: ['@S00000000000005', 'S00000000000006'] }); assert.deepStrictEqual([at(), of()], [[[5, 'free'], [6, 'free']], [[31, '$12']]]);
  await w.fact({ id: 3 }, me, { field: 'LaundryPrice', value: '', homes: ['S00000000000006'] }); assert.deepStrictEqual(at(), [[5, 'free']]); for (const homes of [[], ['Sffffffffffffff'], ['S00000000000005', 'Sffffffffffffff']]) await refused(w.fact({ id: 3 }, me, { field: 'LaundryPrice', value: 'x', homes }), /Choose a listing Genie is on for/); await refused(w.fact({ id: 3 }, me, { field: 'Shervin', value: 'x' }), /from the list/);
});

t('whoever runs the space leaves out what nobody there wrote, some at once, and puts it back; what they wrote themselves is changed where it stands', async () => {
  const { w, p } = world(), site = { id: 6 }, me = { id: 1 }, at = async () => { const r = await w.page(me); return [r.free.map(s => [s.tag, !!s.out]), r.left.map(s => s.name)]; };
  assert.deepStrictEqual(await at(), [[['Towels', true]], []]);
  assert.deepStrictEqual([await w.leave(site, me, { space: 'Superhost', skills: ['#Towels'] }), await at()], [{ ok: true, n: 1 }, [[], ['Towels']]]);
  await refused(w.leave(site, me, { space: 'Superhost', skills: ['Late'] }), /no skill of this space/); await refused(w.leave(site, me, { space: 'Superhost', skills: [] }), /no skill of this space/); await refused(w.leave(site, me, { space: 'Superhost', skills: ['Towels'] }), /no skill of this space/);
  await w.leave(site, me, { space: 'Superhost', skills: ['Towels'], back: true }); assert.deepStrictEqual(await at(), [[['Towels', true]], []]); p.runs = false; await refused(w.leave(site, me, { space: 'Superhost', skills: ['Towels'] }), /Only whoever runs/);
});
(async () => { for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } } console.log('what guests want: ' + passed + ' passed'); })();
