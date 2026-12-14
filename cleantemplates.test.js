// cleantemplates.js: every template has one shape (the guest review, 10 to 15 steps, the after photos), every post it
// references is shared and written once before whatever leads to it, and write() puts them on the ledger once, as Shervin.
'use strict';
const assert = require('assert');
const make = require('./cleantemplates');
const { TEMPLATES, KINDS, REVIEW, STEPS, ALL, textOf, taskText, order } = make;
const cleaning = require('./cleaning');
let n = 0;
const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } };
const OWN = ['Downtown0B1BStripBed', 'Downtown0B1BMakeBed', 'Downtown0B1BStorageOpen', 'Downtown0B1BStorageLock'];      // the studio's own, written at 2:44 pm
const byTag = new Map(ALL.map(p => [p.hashtag, p]));

t('every hashtag is one the ledger takes, and none is used twice, here or in the studio template of 10 December', () => {
  const all = [...ALL.map(p => p.hashtag), ...TEMPLATES.map(x => x.task), ...cleaning.posts().map(p => p.hashtag), cleaning.TASK];
  for (const h of all) assert.ok(/^[A-Za-z0-9]{1,55}$/.test(h) && /[A-Za-z]/.test(h), h);
  assert.strictEqual(new Set(all.map(x => x.toLowerCase())).size, all.length);
  for (const p of ALL) assert.ok(!/[@#]/.test(p.title + ' ' + p.words), p.hashtag + ' says @ or # in its words');
});
t('every template: the guest review first, 10 to 15 steps, the after photos last; the ten that were asked for', () => {
  assert.strictEqual(TEMPLATES.length, 10);
  for (const x of TEMPLATES) {
    assert.ok(x.steps.length >= 10 && x.steps.length <= 15, x.task + ': ' + x.steps.length + ' steps');
    for (const s of x.steps) assert.ok(byTag.has(s) || OWN.includes(s), x.task + ': #' + s + ' is not written');
    assert.strictEqual(new Set(x.steps).size, x.steps.length, x.task + ' names a step twice');
    const lines = taskText(x).split('\n'), refs = lines.filter(l => l.startsWith('#'));
    assert.deepStrictEqual([refs[0], refs[refs.length - 1]], ['#' + KINDS[x.kind].review, '#' + KINDS[x.kind].after], x.task);
    assert.ok(!lines.some(l => l.startsWith('_@')), x.task + ': its writer is its admin already');
    assert.deepStrictEqual(lines.slice(-3), ['@' + x.payout[0] + ' ' + x.payout[1], '@EstimatedMinutes ' + x.minutes, '@CleanVancouver']);
    assert.ok(/Getting in is in this task's details/.test(x.about) && !/(enter|code|lockbox|access)/i.test(x.steps.join(' ')), x.task + ': getting in is never a step');
  }
  assert.deepStrictEqual(TEMPLATES.filter(x => x.kind === 'homestay').map(x => x.task), ['CleanHomestayPrivateBath', 'CleanHomestaySharedBath', 'CleanHomestayFamilyDouble']);
  assert.ok(!TEMPLATES.find(x => x.task === 'CleanHomestaySharedBath').steps.includes('CleanStepBathrooms') && TEMPLATES.find(x => x.task === 'CleanHomestaySharedBath').steps.includes('CleanStepSharedWashroom'));
  for (const x of TEMPLATES.filter(y => y.kind === 'homestay')) assert.ok(!x.steps.some(s => /Kitchen|Fridge|Dishes/.test(s)), x.task + ': the shared kitchen is not cleaned');
  assert.ok(TEMPLATES.find(x => x.task === 'Clean8B8B').steps.includes('CleanStepStairs'));
  assert.deepStrictEqual(TEMPLATES.filter(x => x.written).map(x => x.task), ['Clean0B1BDowntown']);
});
t('the photos: required, at least 5 for an entire home and at least 1 for a homestay, before and after', () => {
  for (const [kind, k] of Object.entries(KINDS)) for (const h of [k.photos, k.after]) {
    const text = textOf(byTag.get(h));
    assert.ok(/\n@FileUpload\n@Required\n@MinFileCount (\d)\n/.test(text), h + ':\n' + text);
    assert.strictEqual(Number(/@MinFileCount (\d)/.exec(text)[1]), kind === 'home' ? 5 : 1, h);
  }
});
t('the guest review: its photos, the rating of one in five, and the report of what was found, each checked item asking what', () => {
  for (const k of Object.values(KINDS)) assert.deepStrictEqual(byTag.get(k.review).next, [k.photos, 'GuestReviewRating', 'GuestReviewIssues']);
  const rating = byTag.get('GuestReviewRating'), issues = byTag.get('GuestReviewIssues');
  assert.ok(rating.refs.includes('SingleChoice') && rating.refs.includes('Required') && rating.next.length === 5);
  assert.ok(issues.refs.includes('MultipleChoice') && !issues.refs.includes('Required'), 'nothing to report is a good stay');
  assert.deepStrictEqual(issues.next.map(h => byTag.get(h).title), ['Excessively messy', 'Smoke smell detected', 'Pet hair detected', 'Towels missing or damaged', 'Key fobs missing', 'Something damaged', 'Something missing', 'Personal belonging found', 'Guest no-show, unit is untouched']);
  for (const h of issues.next) assert.deepStrictEqual(byTag.get(h).refs, ['LongText', 'Required'], h);
  for (const h of [...rating.next, ...issues.next]) assert.ok(!byTag.get(h).refs.includes('todo'), h + ' is a choice, not a to-do');
  for (const p of [...STEPS, rating, issues, ...Object.values(KINDS).flatMap(k => [byTag.get(k.review), byTag.get(k.photos), byTag.get(k.after)])]) assert.ok(textOf(p).endsWith('@todo\n@ViewPerStart') || textOf(p).includes('\n@todo\n@ViewPerStart\n#'), p.hashtag + ' is a to-do done again from every start');
});
t('the parent: a plain post, not a to-do, that leads to every template in the order they were asked for', () => {
  const lines = make.parentText().split('\n');
  assert.strictEqual(lines[0], 'Cleaning Templates');
  assert.deepStrictEqual(lines.filter(l => l.startsWith('#')), TEMPLATES.map(x => '#' + x.task));
  assert.ok(!lines.some(l => l.startsWith('@')), 'no @todo, no limit: a regular post');
  assert.ok(/^[A-Za-z0-9]{1,55}$/.test(make.PARENT.hashtag) && !ALL.some(p => p.hashtag === make.PARENT.hashtag));
});
t('each post is written after everything it leads to', () => {
  const at = new Map(order().map((p, i) => [p.hashtag, i]));
  assert.strictEqual(at.size, ALL.length);
  for (const p of ALL) for (const x of p.next) assert.ok(at.get(x) < at.get(p.hashtag), x + ' before ' + p.hashtag);
});

const waits = [(async () => {
  // write(): against a pretend ledger
  const ledger = ({ ever = [], held = [], studio = 'S', parentBody = '' } = {}) => {
    const handles = { 1: 'Shervin', 10: 'todo', 11: 'ViewPerStart', 12: 'EstimatedMinutes', 13: 'FixedPayoutCAD', 14: 'CleanVancouver', 15: 'MinFileCount', 7637: 'FileUpload', 28239: 'Required', 6684: 'SingleChoice', 7231: 'MultipleChoice', 6683: 'LongText' };
    const published = [], created = [], studioBody = studio === 'S' ? '0B/1B in Downtown\nOld words\n\n#Downtown0B1BArrive\n#Downtown0B1BLockUp\n\n@FixedPayoutCAD 90\n@EstimatedMinutes 150\n;@CleanVancouver\n@todo' : studio;
    const q = async (sql, args) => {
      if (/FROM mench\.chains c/.test(sql)) return ever.map(tag => ({ tag }));
      if (/= 'shervin'/.test(sql)) return [{ id: 1, handle: 'Shervin' }];
      if (/GROUP BY 1/.test(sql)) return [];
      if (/SELECT id, handle FROM mench\.users WHERE id = ANY/.test(sql)) return args[0].filter(id => handles[id]).map(id => ({ id, handle: handles[id] }));
      if (/SELECT lower\(hashtag\) AS tag, creator/.test(sql)) return held;
      if (/SELECT creator FROM mench\.posts WHERE lower\(hashtag\)/.test(sql)) return [];
      if (/SELECT id, body, creator FROM mench\.posts WHERE lower\(hashtag\)/.test(sql)) return args[0] === 'CleaningTemplates' ? (parentBody ? [{ id: 88, body: parentBody, creator: 1 }] : []) : studioBody ? [{ id: 77, body: studioBody, creator: 1 }] : [];
      throw new Error('not asked for here: ' + sql.slice(0, 80));
    };
    const born = { BORN: () => 'x', idsOf: async () => ({ shervin: 1, todo: 10, viewperstart: 11, estimatedminutes: 12, fixedpayoutcad: 13, cleanvancouver: 14, minfilecount: 15 }) };
    const pub = { POST: 12273, named: b => b, lookup: async () => ({}), publish: async (pool, q2, o) => { published.push(o); return { id: published.length }; } };
    const tasks = { create: async (site, me, body) => { created.push(body); return { hashtag: body.hashtag }; } };
    return { w: make({ pool: {}, q, pub, tasks, born }), published, created };
  };
  let l = ledger(); const done = await l.w.write({ id: 2738 });
  assert.strictEqual(done.posts, ALL.length);
  assert.deepStrictEqual(done.tasks.map(d => d.task), TEMPLATES.filter(x => !x.written).map(x => x.task));
  assert.deepStrictEqual(done.reshaped, ['Clean0B1BDowntown']);
  assert.deepStrictEqual(done.parent, { written: 'CleaningTemplates' });
  const fresh = l.published.filter(p => !p.edit), edit = l.published.find(p => p.edit);
  assert.deepStrictEqual(fresh.map(p => p.hashtag), [...order().map(p => p.hashtag), 'CleaningTemplates'], 'the shared posts, in order, before the templates; the parent after them');
  assert.ok(fresh.every(p => p.me.id === 1 && p.language === 'en'));
  assert.ok(l.created.every(b => b.private && b.importing && b.workspace === 'CleanVancouver' && !/_@/.test(b.text)));
  assert.strictEqual(edit.edit, 77);
  const lines = edit.text.split('\n');
  assert.strictEqual(lines[3], '#GuestReviewEntireHome');
  assert.ok(lines.includes('#Downtown0B1BStripBed') && lines.includes('#CleanAfterPhotosHome') && !lines.includes('#Downtown0B1BArrive'));
  assert.deepStrictEqual(lines.slice(-4), ['@FixedPayoutCAD 90', '@EstimatedMinutes 150', ';@CleanVancouver', '@todo'], 'its terms, workspace and limits as they stood');
  n++;
  // once only: what was ever written is not written again; a studio that starts with a review is left alone
  l = ledger({ ever: [...ALL.map(p => p.hashtag), ...TEMPLATES.map(x => x.task), 'CleaningTemplates'].map(x => x.toLowerCase()), studio: '0B/1B in Downtown\nWords\n\n#GuestReviewEntireHome\n#CleanAfterPhotosHome\n\n@todo' });
  const again = await l.w.write({ id: 2738 });
  assert.deepStrictEqual([again.posts, again.tasks.length, again.reshaped.length, again.parent, l.published.length, l.created.length], [0, 0, 0, null, 0, 0]); n++;
  // a template written after the parent is added at its end, and only that one
  l = ledger({ ever: [...ALL.map(p => p.hashtag), ...TEMPLATES.filter(x => x.task !== 'Clean8B8B').map(x => x.task), 'CleaningTemplates'].map(x => x.toLowerCase()), studio: '0B/1B in Downtown\n\n#GuestReviewEntireHome\n@todo', parentBody: 'Cleaning Templates\nWords\n\n#Clean1B1B\n' });
  const later = await l.w.write({ id: 2738 });
  assert.deepStrictEqual(later.parent, { added: ['Clean8B8B'] });
  assert.deepStrictEqual([l.published[0].edit, l.published[0].text], [88, 'Cleaning Templates\nWords\n\n#Clean1B1B\n#Clean8B8B']); n++;
  // never over someone else's post
  l = ledger({ held: [{ tag: 'cleanstepfloors', creator: 9 }] });
  assert.deepStrictEqual([(await l.w.write({ id: 2738 })).posts, l.published.length, l.created.length], [0, 0, 0]); n++;
  // unselfAdmin: the writer's own _@ line taken off, as the writer; another person's _@ kept; a post without one left alone
  const bodies = { 5: 'Studio Apartment Cleaning\nWords\n\n#StudioCleanArrival\n\n@CleanVancouver\n_@Shervin', 6: '0B/1B in Downtown\nWords\n\n@CleanVancouver\n_@Maria', 7: 'X\n\n@CleanVancouver' };
  const edits = [];
  const q = async sql => { if (/FROM mench\.posts p JOIN mench\.users u/.test(sql)) return [5, 6, 7].map(id => ({ id, hashtag: 'T' + id, body: bodies[id], creator: 1, handle: 'Shervin' })); throw new Error(sql); };
  const pub = { named: b => b, lookup: async () => ({}), publish: async (pool, q2, o) => { edits.push(o); return {}; } };
  assert.deepStrictEqual(await make({ pool: {}, q, pub, tasks: {}, born: {} }).unselfAdmin({ id: 2738 }, ['T5', 'T6', 'T7']), ['T5']);
  assert.deepStrictEqual([edits[0].edit, edits[0].text], [5, 'Studio Apartment Cleaning\nWords\n\n#StudioCleanArrival\n\n@CleanVancouver']);
  n++;
})().catch(e => { console.error(e); process.exitCode = 1; })];
Promise.all(waits).then(() => console.log('cleantemplates: ' + n + ' tests passed'));
