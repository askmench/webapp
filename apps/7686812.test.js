// apps/7686812.js: Mass Edit Links. Which lines of an intent give an entity a value, how a new value is written into them and
// nothing else, and who may list and save.
'use strict';
const assert = require('assert');
const make = require('./7686812');
const { valueLines, rewrite, clean } = make;
const Mench = require('../engine/mench.js'), { fits } = require('../tools/standin');
let n = 0;
const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } };
// the prefixes Mench has a type for: @ plain, ;@ includes any, :@ includes all, _@ admin; # plain, +# reply
const typed = (sign, prefix) => sign === '@' ? ['', ';', ':', '_'].includes(prefix) : ['', '+'].includes(prefix);
const TEMPLATE = 'CAD 1B/1B Apartment\nA turnover of a one-bedroom apartment.\n\n#GuestReviewEntireHome\n#CleanStepAirOut\n\n@FixedPayoutCAD 110\n@EstimatedMinutes 180\n@CleanVancouver\n@todo';

t('a line that opens with the entity gives it a value: the rest of the line', () => {
  const v = valueLines(TEMPLATE, 'FixedPayoutCAD', typed);
  assert.deepStrictEqual(v.lines.map(l => [l.line, l.prefix, l.head, l.value, l.names]), [[6, '', '@FixedPayoutCAD', '110', false]]);
  assert.strictEqual(v.inline, 0);
  assert.deepStrictEqual(valueLines(TEMPLATE, 'fixedpayoutcad', typed).lines.length, 1, 'a handle in any case');
  assert.deepStrictEqual(valueLines(TEMPLATE, 'CleanVancouver', typed).lines.map(l => l.value), [''], 'a line with the entity alone: an empty value');
  assert.deepStrictEqual(valueLines(TEMPLATE, 'FixedPayout', typed).lines, [], 'a handle that only begins another is not it');
});
t('inside a sentence, in code, after other words, or with a prefix Mench has no type for: no value', () => {
  const text = 'Pay @FixedPayoutCAD on Friday\n`@FixedPayoutCAD 5`\n```\n@FixedPayoutCAD 6\n```\nnote: @FixedPayoutCAD 7\n~@FixedPayoutCAD 8\n  @FixedPayoutCAD   95.50  \n_@FixedPayoutCAD admin\n;@FixedPayoutCAD';
  const v = valueLines(text, 'FixedPayoutCAD', typed);
  assert.deepStrictEqual(v.lines.map(l => [l.line, l.prefix, l.value]), [[7, '', '95.50'], [8, '_', 'admin'], [9, ';', '']]);
  assert.strictEqual(v.inline, 2, 'the sentence and the line after other words; code is not read and ~@ is words');
  assert.strictEqual(v.lines[0].head, '  @FixedPayoutCAD', 'what the line keeps: up to the end of the handle');
});
t('a line that names another entity or intent after it is marked, and twice on one intent is two lines', () => {
  const v = valueLines('X\n@Tag one @Shervin\n@Tag two #Post\n@Tag three', 'Tag', typed);
  assert.deepStrictEqual(v.lines.map(l => [l.value, l.names]), [['one @Shervin', true], ['two #Post', true], ['three', false]]);
});
t('rewrite: the new value on its line, and nothing else of the intent', () => {
  const r = rewrite(TEMPLATE, 'FixedPayoutCAD', typed, [{ k: 0, was: '110', value: ' 125 ' }]);
  assert.deepStrictEqual([r.changed, r.text], [1, TEMPLATE.replace('@FixedPayoutCAD 110', '@FixedPayoutCAD 125')]);
  assert.strictEqual(rewrite(TEMPLATE, 'FixedPayoutCAD', typed, [{ k: 0, was: '110', value: '' }]).text, TEMPLATE.replace('@FixedPayoutCAD 110', '@FixedPayoutCAD'), 'an empty value leaves the reference alone on its line');
  assert.deepStrictEqual(rewrite(TEMPLATE, 'FixedPayoutCAD', typed, [{ k: 0, was: '110', value: '110' }]), { text: TEMPLATE, changed: 0 }, 'the same value: no change');
  assert.deepStrictEqual(rewrite(TEMPLATE, 'FixedPayoutCAD', typed, [{ k: 0, was: '100', value: '125' }]), { stale: true }, 'changed since the window opened');
  assert.deepStrictEqual(rewrite(TEMPLATE, 'FixedPayoutCAD', typed, [{ k: 1, was: '', value: '125' }]), { stale: true }, 'a line it does not have');
  assert.deepStrictEqual(rewrite('X\n@Tag one @Shervin', 'Tag', typed, [{ k: 0, was: 'one @Shervin', value: 'two' }]), { names: true });
  const two = 'X\n@Tag a\nwords\n  _@Tag b', r2 = rewrite(two, 'Tag', typed, [{ k: 1, was: 'b', value: 'c d' }, { k: 0, was: 'a', value: 'z' }]);
  assert.deepStrictEqual([r2.changed, r2.text], [2, 'X\n@Tag z\nwords\n  _@Tag c d']);
  assert.strictEqual(clean('  one\r\n two \n'), 'one two', 'one line');
});
t('the engine reads the new line as the same reference with the new value', () => {
  const names = { entities: new Map([[1, { id: 1, handle: 'FixedPayoutCAD' }]]), intents: new Map(), entity: h => h.toLowerCase() === 'fixedpayoutcad' ? { id: 1, handle: 'FixedPayoutCAD' } : null, intent: () => null };
  const r = rewrite(TEMPLATE, 'FixedPayoutCAD', typed, [{ k: 0, was: '110', value: '125' }]);
  const refs = Mench.read(names, r.text).refs.filter(s => s.node && s.node.id === 1);
  assert.deepStrictEqual(refs.map(s => s.value), ['125']);
});

// the server side, with Mench stood in for
const waits = [(async () => {
  const { Say } = require('../publish');
  class Refuse extends Say {}
  const entities = { fixedpayoutcad: { id: 13, handle: 'FixedPayoutCAD', name: 'Fixed Payout (CAD)', cover: '💵' } };
  const intents = {
    cadclean1b1b: { id: 50, hashtag: 'CADClean1B1B', creator: 1, body: TEMPLATE },
    cadclean2b2b: { id: 51, hashtag: 'CADClean2B2B', creator: 1, body: TEMPLATE.replace('1B/1B', '2B/2B').replace('110', '145') },
    theirs: { id: 52, hashtag: 'Theirs', creator: 9, body: 'Theirs\n@FixedPayoutCAD 70' },
    shut: { id: 53, hashtag: 'Shut', creator: 9, body: 'Shut\n@FixedPayoutCAD 60\n;@Maria' },
    inline: { id: 54, hashtag: 'Inline', creator: 1, body: 'Pay @FixedPayoutCAD once' } };
  const asked = [];
  // three that name @todo: one with no day (a template), one that starts on a day, and one with no day that is given to somebody
  const says = [[50, 77, 5], [51, 77, 5], [51, 78, 5, '2026-12-28 11:00'], [54, 77, 5], [54, 9, 3453361], [52, 78, 5, '2026-12-29']].map(([intent_in, entity_in, type, value = null]) => ({ intent_in, entity_in, type, value, entity_out: null, intent_out: null }));
  const q = async (sql, args) => {
    asked.push(sql);
    if (/AS born, c\.id/.test(sql)) return args[0].map(h => ({ born: h.slice(1), id: { '@todo': 77, '@startafter': 78, '@duedate': 79 }[h], live: true }));
    if (/FROM mench\.active_links l/.test(sql) && /l\.intent_in, l\.entity_in/.test(sql)) return says.filter(fits(sql, args));
    if (/FROM mench\.active_entities u WHERE lower\(u\.handle\)/.test(sql)) return entities[String(args[0]).toLowerCase()] ? [entities[String(args[0]).toLowerCase()]] : [];
    const any = args.includes(true), me = args[args.length - 1];
    if (/^SELECT 1 FROM mench\.active_links l JOIN mench\.active_intents p/.test(sql)) return Object.values(intents).filter(p => any || p.creator === me).slice(0, 1).map(() => ({}));
    if (/count\(DISTINCT/.test(sql)) return [{ n: Object.keys(intents).length }];
    if (/ORDER BY p\.id DESC/.test(sql)) return Object.values(intents).filter(p => any || p.creator === me).sort((a, b) => b.id - a.id).map(p => ({ ...p, title: p.body.split('\n')[0] }));
    throw new Error('not asked for here: ' + sql.slice(0, 80));
  };
  const published = [];
  let previewWith = null;
  const pub = {
    Say, types: async () => ({ ref: { '@': new Map([['', { id: 5 }], [';', { id: 27984 }], ['_', { id: 3453361 }]]), '#': new Map([['', { id: 6 }]]) } }),
    preview: async (q2, text, me, id) => previewWith ? previewWith(text, id) : { editing: true, problems: [], removes: [{ sign: '@', name: 'FixedPayoutCAD' }], refs: [{ sign: '@', name: 'FixedPayoutCAD', state: 'new' }] },
    publish: async (pool, q2, o) => { published.push(o); return { interactions: 2 }; } };
  const byTag = tag => Object.values(intents).find(p => p.hashtag.toLowerCase() === String(tag).toLowerCase());
  let aiOf = { smallest: async () => null, aside: async () => { throw new Error('nobody is asked'); } };
  const lv = make({ pool: {}, q, pub, Refuse, GRANT: 3453361, ai: { smallest: (...a) => aiOf.smallest(...a), aside: (...a) => aiOf.aside(...a) }, TITLE_PLAIN: () => 'x', named: x => x, lookup: async () => ({}),
    owns: async (me, u) => me.id === 7,                                  // member 7 made the space it is
    read: async (rows, me) => { const shut = new Set(rows.filter(p => p.hashtag === 'Shut').map(p => String(p.id))); return { limited: shut, bodies: new Map(rows.map(p => [String(p.id), shut.has(String(p.id)) && p.creator !== me.id ? null : p.body])) }; },
    source: async (site, tag, me) => { const p = byTag(tag); return p && (p.creator === me.id || me.admin) && p.hashtag !== 'Shut' ? { id: p.id, hashtag: p.hashtag, text: p.body } : null; } });
  const powers = ['maymasseditlinks'], shervin = { id: 1, handle: 'Shervin', admin: true }, member = { id: 4, handle: 'Ana', powers }, maker = { id: 7, handle: 'Kai', powers };

  // the dropdown offers it to whoever may change the entity and an intent that references it
  assert.strictEqual(await lv.any(shervin, entities.fixedpayoutcad), true);
  assert.strictEqual(await lv.any(member, entities.fixedpayoutcad), false, 'not the entity\'s, and no intent of theirs references it'); assert.strictEqual(asked.filter(sql => /^SELECT 1 FROM/.test(sql)).length, 1, 'whoever may not change the entity has nothing looked for');
  assert.strictEqual(await lv.any({ ...shervin, viaKey: true }, entities.fixedpayoutcad), false, 'on the site, not through a key');
  // and to nobody who was not given the key action, whatever they may change by hand
  const theirs = { id: 7, handle: 'Kai' }, no = e => e instanceof require('../publish').Refuse;
  assert.strictEqual(await lv.any(theirs, entities.fixedpayoutcad), false); await assert.rejects(lv.list({}, theirs, 'FixedPayoutCAD'), no); await assert.rejects(lv.save({}, theirs, 'FixedPayoutCAD', { changes: [{ intent: 'Theirs', k: 0, was: '70', value: '1' }] }), no);
  n++;

  // the window: every intent that references it that this member may change and open, newest first, each line's value
  const r = await lv.list({}, shervin, 'FixedPayoutCAD');
  assert.deepStrictEqual(r.intents.map(p => p.hashtag), ['Inline', 'Theirs', 'CADClean2B2B', 'CADClean1B1B'], 'the limited intent another wrote is not listed, even to an administrator');
  assert.deepStrictEqual(r.intents.find(p => p.hashtag === 'CADClean2B2B').lines, [{ k: 0, mark: '@', value: '145', names: undefined }]);
  assert.deepStrictEqual([r.intents[0].lines, r.intents[0].inline], [[], 1], 'named inside its words: no value to change');
  assert.deepStrictEqual(r.intents.map(p => [p.hashtag, p.kind]), [['Inline', undefined], ['Theirs', undefined], ['CADClean2B2B', 'day'], ['CADClean1B1B', 'template']],
    'a task with no day given to nobody is a template, one with a day is scheduled; one given to somebody, and an intent that is no task, are neither');
  assert.deepStrictEqual([r.entity.handle, r.total, r.more], ['FixedPayoutCAD', 5, null]);
  await assert.rejects(lv.list({}, member, 'FixedPayoutCAD'), e => e instanceof Refuse, 'not the entity\'s');
  assert.deepStrictEqual((await lv.list({}, maker, 'FixedPayoutCAD')).intents, [], 'the maker of the space: only intents they may change');
  assert.strictEqual(await lv.list({}, shervin, 'Nobody'), null);
  n++;

  // saving: each intent once, through publishing, as the member, with the new values
  let s = await lv.save({ id: 2738 }, shervin, 'FixedPayoutCAD', { changes: [{ intent: 'CADClean1B1B', k: 0, was: '110', value: '125' }, { intent: '#CADClean2B2B', k: 0, was: '145', value: '160' }, { intent: 'CADClean2B2B', k: 0, was: '145', value: '165' }] });
  assert.deepStrictEqual([s.done, s.values, s.interactions, s.skipped], [2, 2, 4, []]);
  assert.deepStrictEqual(published.map(o => [o.edit, o.me.id, o.text.split('\n')[6]]), [['50', 1, '@FixedPayoutCAD 125'], ['51', 1, '@FixedPayoutCAD 165']], 'the last change of a line wins');
  assert.ok(published.every(o => !o.trusted), 'the Editor\'s rules apply');
  n++;

  // what is left as it was, and why
  published.length = 0;
  s = await lv.save({}, shervin, 'FixedPayoutCAD', { changes: [{ intent: 'CADClean1B1B', k: 0, was: '100', value: '125' }, { intent: 'Shut', k: 0, was: '60', value: '65' }, { intent: 'Theirs', k: 0, was: '70', value: '70' }] });
  assert.deepStrictEqual([s.done, s.same, s.skipped.map(x => x.intent), published.length], [0, 1, ['CADClean1B1B', 'Shut'], 0]);
  previewWith = () => ({ editing: true, problems: [], removes: [{ sign: '@', name: 'FixedPayoutCAD' }], refs: [{ sign: '@', name: 'FixedPayoutCAD', state: 'new' }, { sign: '@', name: 'French', state: 'new' }], language: { handle: 'French' } });
  s = await lv.save({}, shervin, 'FixedPayoutCAD', { changes: [{ intent: 'CADClean1B1B', k: 0, was: '110', value: '125' }] });
  assert.deepStrictEqual([s.done, s.skipped.length, published.length], [0, 1, 0], 'an edit that would change more than the value is not made');
  previewWith = () => { throw new Say('Only its author or an administrator can change an intent'); };
  s = await lv.save({}, shervin, 'FixedPayoutCAD', { changes: [{ intent: 'CADClean1B1B', k: 0, was: '110', value: '125' }] });
  assert.deepStrictEqual(s.skipped, [{ intent: 'CADClean1B1B', why: 'Only its author or an administrator can change an intent' }]);
  previewWith = null;
  await assert.rejects(lv.save({}, shervin, 'FixedPayoutCAD', { changes: [{ intent: 'CADClean1B1B', k: 0, was: '110', value: '125 @Shervin' }] }), e => e instanceof Say && /cannot name an entity or an intent/.test(e.message));
  await assert.rejects(lv.save({}, shervin, 'FixedPayoutCAD', { changes: [] }), e => e instanceof Say);
  await assert.rejects(lv.save({}, member, 'FixedPayoutCAD', { changes: [{ intent: 'Theirs', k: 0, was: '70', value: '1' }] }), e => e instanceof Refuse);
  assert.strictEqual(published.length, 0);
  n++;

  // a change said once: what each value shown would become, and nothing is saved. Words go through a model of the member's own, which is given the values and answers with rules alone
  const say = async (o, me = shervin) => (await lv.work({}, me, 'FixedPayoutCAD', o)).changes.map(c => [c.intent, c.was, c.value]);
  assert.deepStrictEqual(await say({ says: '+5' }), [['Theirs', '70', '75'], ['CADClean2B2B', '145', '150'], ['CADClean1B1B', '110', '115']]); assert.deepStrictEqual(await say({ says: '+5', kind: 'template' }), [['CADClean1B1B', '110', '115']], 'the templates alone');
  assert.deepStrictEqual(await say({ rule: '> 100 : ~10' }), [['CADClean2B2B', '145', '150']], 'by a rule, and what comes out the same is left out'); await assert.rejects(lv.work({}, shervin, 'FixedPayoutCAD', { says: 'raise the big ones by ten' }), e => e instanceof Say && /AI model/.test(e.message)); await assert.rejects(lv.work({}, member, 'FixedPayoutCAD', { says: '+5' }), e => e instanceof Refuse);
  let told = null, answers = '"2b/2b" : +10'; aiOf = { smallest: async () => ({ app: { handle: 'ChatGPT' }, h: { model: 'small' } }), aside: async (site, me, o) => { told = o; return { text: o.reshape(answers) }; } };
  const w = await lv.work({}, shervin, 'FixedPayoutCAD', { says: 'raise the big ones by ten' }); assert.deepStrictEqual([w.of, w.says, w.by, w.changes], [3, '10 more', 'small', [{ intent: 'CADClean2B2B', title: 'CAD 2B/2B Apartment', k: 0, was: '145', value: '155' }]]);
  assert.ok(told.text.includes('2 | CAD 2B/2B Apartment | 145') && told.text.includes('raise the big ones by ten') && told.system.includes('~5') && !/\{\{|\[\[/.test(told.text + told.system), told.text); assert.deepStrictEqual([told.limits, told.refs, told.model], [[';@1'], ['FixedPayoutCAD'], 'small'], 'kept for that member alone');
  answers = '? Which ones are the big ones'; await assert.rejects(lv.work({}, shervin, 'FixedPayoutCAD', { says: 'raise the big ones by ten' }), e => e instanceof Say && /big ones/.test(e.message)); assert.strictEqual(published.length, 0);
  n++;
})().catch(e => { console.error(e); process.exitCode = 1; })];
Promise.all(waits).then(() => { if (!process.exitCode) console.log('linkvalues: ' + n + ' tests passed'); });
