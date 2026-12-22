// cleantemplates.js: every template has one shape (the guest review, 10 to 15 steps, the after photos), comes as a CAD and a
// USD template linked to @EstimatedMinutes and its currency's payout, every post it references is shared and written once
// before whatever leads to it, and write() puts them on the ledger once, as Shervin: the templates first written without a
// currency renamed, the rest written, and the parent listing them all, CAD then USD.
'use strict';
const assert = require('assert');
const make = require('./cleantemplates');
const { UNITS, TEMPLATES, KINDS, REVIEW, STEPS, OWN_STEPS, ALL, textOf, taskText, order } = make;
const cleaning = require('./cleaning');
let n = 0;
const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } };
const OWN = ['Downtown0B1BStripBed', 'Downtown0B1BMakeBed', 'Downtown0B1BStorageOpen', 'Downtown0B1BStorageLock'];      // the studio's own, written at 2:44 pm
const byTag = new Map(ALL.map(p => [p.hashtag, p]));

t('every hashtag is one the ledger takes, and none is used twice, here, in the names the CAD templates had, or in the studio template of 10 December', () => {
  const all = [...ALL.map(p => p.hashtag), ...TEMPLATES.map(x => x.task), ...TEMPLATES.filter(x => x.was).map(x => x.was), make.PARENT.hashtag, ...cleaning.posts().map(p => p.hashtag), cleaning.TASK];
  for (const h of all) assert.ok(/^[A-Za-z0-9]{1,55}$/.test(h) && /[A-Za-z]/.test(h), h);
  assert.strictEqual(new Set(all.map(x => x.toLowerCase())).size, all.length);
  for (const p of ALL) assert.ok(!/[@#]/.test(p.title + ' ' + p.words), p.hashtag + ' says @ or # in its words');
});
t('thirteen kinds of unit: each a CAD template and a USD template, but 5B/4B and the 4B/2B with a movie room, CAD ones only', () => {
  assert.deepStrictEqual(UNITS.map(u => u.title), ['Homestay: private room, private washroom', 'Homestay: private room, shared washroom', '0B/1B in Downtown', '1B/1B Apartment', '1B/2B Apartment', '2B/1B Apartment', '2B/2B Apartment', '3B/2B Apartment', '4B/4B Apartment', '5B/4B Home', '4B/2B Home with movie room, sauna and jacuzzi', '8B/8B Apartment on two levels', 'Homestay: family double room, private washroom (2B/1B)']);
  assert.strictEqual(TEMPLATES.length, 24);
  for (const k of ['5B4B', '4B2BMovieSaunaJacuzzi']) assert.ok(TEMPLATES.some(x => x.task === 'CADClean' + k) && !TEMPLATES.some(x => x.task === 'USDClean' + k), k);
  for (const [code, term] of [['CAD', 'FixedPayoutCAD'], ['USD', 'FixedPayoutUSD']]) {
    const these = TEMPLATES.filter(x => x.currency === code);
    assert.strictEqual(these.length, code === 'CAD' ? 13 : 11);
    for (const x of these) {
      assert.ok(x.task.startsWith(code + 'Clean') && x.title.startsWith(code + ' '), x.task + ' / ' + x.title);
      const lines = taskText(x).split('\n');
      assert.deepStrictEqual(lines.slice(-2), ['@' + term + ' ' + x.payout[1], '@EstimatedMinutes ' + x.minutes], x.task);
      assert.ok(!/CleanVancouver/i.test(lines.join('\n')), x.task + ': no workspace (4:32 pm)');
      assert.ok(x.payout[1] > 0 && x.minutes > 0 && !lines.some(l => /FixedPayout/.test(l) && !l.startsWith('@' + term)), x.task + ': its own currency only');
    }
  }
  assert.deepStrictEqual(TEMPLATES.filter(x => x.was).map(x => [x.was, x.task]), UNITS.filter(u => u.was).map(u => [u.was, 'CAD' + u.was]), 'the ten written before keep their names after CAD');
  assert.ok(!TEMPLATES.find(x => x.task === 'CADClean1B2B').was && !TEMPLATES.some(x => x.currency === 'USD' && x.was));
});
t('every template: the guest review first, 10 to 15 general steps (and those it has alone), the after photos last', () => {
  const shared = new Set(STEPS.map(p => p.hashtag));
  for (const x of TEMPLATES) {
    const general = x.steps.filter(s => shared.has(s)).length;
    assert.ok(general >= 10 && general <= 15, x.task + ': ' + general + ' general steps');
    for (const s of x.steps) assert.ok(byTag.has(s) || OWN.includes(s), x.task + ': #' + s + ' is not written');
    for (const s of x.steps.filter(y => OWN_STEPS.some(p => p.hashtag === y))) assert.ok(/4B2BMovieSaunaJacuzzi/.test(x.task), '#' + s + ' is that template\'s alone');
    assert.strictEqual(new Set(x.steps).size, x.steps.length, x.task + ' names a step twice');
    const lines = taskText(x).split('\n'), refs = lines.filter(l => l.startsWith('#'));
    assert.deepStrictEqual([refs[0], refs[refs.length - 1]], ['#' + KINDS[x.kind].review, '#' + KINDS[x.kind].after], x.task);
    assert.ok(!lines.some(l => l.startsWith('_@')), x.task + ': its writer is its admin already');
    assert.ok(/Getting in is in this task's details/.test(x.about), x.task + ': getting in is never a step');
  }
  for (const x of TEMPLATES.filter(y => y.kind === 'homestay')) assert.ok(!x.steps.some(s => /Kitchen|Fridge|Dishes/.test(s)), x.task + ': the shared kitchen is not cleaned');
  assert.ok(TEMPLATES.filter(x => /8B8B|5B4B/.test(x.task)).every(x => x.steps.includes('CleanStepStairs')));
  assert.ok(TEMPLATES.filter(x => /SharedBath/.test(x.task)).every(x => x.steps.includes('CleanStepSharedWashroom') && !x.steps.includes('CleanStepBathrooms')));
  const movie = TEMPLATES.find(x => x.task === 'CADClean4B2BMovieSaunaJacuzzi');
  assert.deepStrictEqual(OWN_STEPS.map(p => p.hashtag).filter(h => movie.steps.includes(h)), ['Home4B2BSauna', 'Home4B2BJacuzzi', 'Home4B2BMovieRoom']);
  assert.ok(movie.steps.indexOf('Home4B2BSauna') === movie.steps.indexOf('CleanStepBathrooms') + 1 && movie.steps.indexOf('Home4B2BMovieRoom') === movie.steps.indexOf('CleanStepMakeBeds') + 1);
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
  assert.strictEqual(issues.next.length, 9);
  for (const h of issues.next) assert.deepStrictEqual(byTag.get(h).refs, ['LongText', 'Required'], h);
  for (const h of [...rating.next, ...issues.next]) assert.ok(!byTag.get(h).refs.includes('todo'), h + ' is a choice, not a to-do');
});
t('the parent: a plain post, not a to-do, that leads to the CAD templates and then the USD ones', () => {
  const lines = make.parentText().split('\n');
  assert.strictEqual(lines[0], 'Cleaning Templates');
  assert.deepStrictEqual(lines.filter(l => l.startsWith('#')), TEMPLATES.map(x => '#' + x.task));
  assert.ok(lines.filter(l => l.startsWith('#')).slice(0, 13).every(l => l.startsWith('#CAD')) && lines.filter(l => l.startsWith('#')).slice(13).every(l => l.startsWith('#USD')));
  assert.ok(!lines.some(l => l.startsWith('@')), 'no @todo, no limit: a regular post');
});
t('each post is written after everything it leads to', () => {
  const at = new Map(order().map((p, i) => [p.hashtag, i]));
  assert.strictEqual(at.size, ALL.length);
  for (const p of ALL) for (const x of p.next) assert.ok(at.get(x) < at.get(p.hashtag), x + ' before ' + p.hashtag);
});

const waits = [(async () => {
  // write(): against a pretend ledger. `rows` are the posts there are today, by hashtag
  const ledger = ({ ever = [], held = [], rows = {} } = {}) => {
    const handles = { 1: 'Shervin', 10: 'todo', 11: 'ViewPerStart', 12: 'EstimatedMinutes', 13: 'FixedPayoutCAD', 14: 'CleanVancouver', 15: 'MinFileCount', 16: 'FixedPayoutUSD', 7637: 'FileUpload', 28239: 'Required', 6684: 'SingleChoice', 7231: 'MultipleChoice', 6683: 'LongText' };
    const published = [], created = [];
    const q = async (sql, args) => {
      if (/= 'shervin'/.test(sql)) return [{ id: 1, handle: 'Shervin' }];
      if (/GROUP BY 1/.test(sql)) return [];
      if (/SELECT id, handle FROM mench\.users WHERE id = ANY/.test(sql)) return args[0].filter(id => handles[id]).map(id => ({ id, handle: handles[id] }));
      if (/SELECT lower\(hashtag\) AS tag, creator/.test(sql)) return held;
      if (/SELECT creator FROM mench\.posts WHERE lower\(hashtag\)/.test(sql)) return [];
      if (/SELECT id, (hashtag, )?body, creator FROM mench\.posts WHERE lower\(hashtag\)/.test(sql)) { const r = rows[args[0].toLowerCase()]; return r ? [{ hashtag: args[0], creator: 1, ...r }] : []; }
      throw new Error('not asked for here: ' + sql.slice(0, 80));
    };
    const born = { BORN: () => 'x', IS: () => 'x', notesOf: async (q2, tags) => new Map(tags.map(x => x.toLowerCase()).filter(x => ever.includes(x)).map(x => [x, 1])), idsOf: async () => ({ shervin: 1, todo: 10, viewperstart: 11, estimatedminutes: 12, fixedpayoutcad: 13, cleanvancouver: 14, minfilecount: 15, fixedpayoutusd: 16 }) };
    const pub = { POST: 12273, named: b => b, lookup: async () => ({}), publish: async (pool, q2, o) => { published.push(o); return { id: published.length }; } };
    const tasks = { create: async (site, me, body) => { created.push(body); return { hashtag: body.hashtag }; } };
    return { w: make({ pool: {}, q, pub, tasks, born }), published, created };
  };
  const low = a => a.map(x => x.toLowerCase());
  // a ledger that never held any of it: the shared posts, every template, and the parent
  let l = ledger(); let done = await l.w.write({ id: 2738 });
  assert.deepStrictEqual([done.posts, done.tasks.length, done.renamed.length, done.parent], [ALL.length, 24, 0, { written: 'CleaningTemplates' }]);
  assert.deepStrictEqual(l.published.map(p => p.hashtag), [...order().map(p => p.hashtag), 'CleaningTemplates'], 'the shared posts, in order, before the templates; the parent after them');
  assert.ok(l.created.every(b => !b.private && b.importing && !b.workspace && !/_@|CleanVancouver/.test(b.text)), 'limited to nobody (4:25 pm), in no workspace (4:32 pm)');
  n++;
  // production at 4:09 pm: the ten written under their first names, the parent listing them, 1B/2B and every USD template still to write
  const before = TEMPLATES.filter(x => x.was);
  const rows = Object.fromEntries(before.map((x, i) => [x.was.toLowerCase(), { id: 100 + i, hashtag: x.was, body: x.title.replace(/^CAD /, '') + '\nWords\n\n#GuestReviewEntireHome\n\n@' + x.payout[0] + ' ' + x.payout[1] + '\n@EstimatedMinutes ' + x.minutes + '\n;@CleanVancouver\n@todo' }]));
  rows.cleaningtemplates = { id: 88, body: 'Cleaning Templates\nWords\n\n' + before.map(x => '#' + x.was).join('\n') + '\n#SomethingShervinAdded' };
  l = ledger({ ever: low([...ALL.map(p => p.hashtag), ...before.map(x => x.was), 'CleaningTemplates']), rows });
  done = await l.w.write({ id: 2738 });
  assert.deepStrictEqual(done.renamed, before.map(x => ({ from: x.was, to: x.task })));
  assert.deepStrictEqual(done.tasks.map(d => d.task), ['CADClean1B2B', 'CADClean5B4B', 'CADClean4B2BMovieSaunaJacuzzi', ...TEMPLATES.filter(x => x.currency === 'USD').map(x => x.task)]);
  const renames = l.published.filter(p => p.edit && p.hashtag);
  assert.deepStrictEqual(renames.map(p => p.hashtag), before.map(x => x.task));
  assert.ok(renames.every((p, i) => p.text.split('\n')[0] === before[i].title && p.text.endsWith(';@CleanVancouver\n@todo') && p.me.id === 1 && p.trusted), 'CAD before the title; the rest as it stood');
  const regroup = l.published.find(p => p.edit === 88);
  assert.ok(regroup.trusted && regroup.me.id === 1);
  n++;
  // the parent's list, in the pretend ledger that does not follow renames, still names every template in order, and keeps what Shervin added
  assert.strictEqual(regroup.text.split('\n').filter(x => x.startsWith('#')).slice(-1)[0], '#SomethingShervinAdded');
  assert.ok(TEMPLATES.every(x => regroup.text.includes('#' + x.task)), 'every template is listed');
  n++;
  // a template renamed before keeps its name: its CAD title is not written twice, and a missing link is added
  const one = before[3];
  l = ledger({ ever: low([...ALL.map(p => p.hashtag), ...TEMPLATES.map(x => x.task), 'CleaningTemplates']), rows: { [one.was.toLowerCase()]: { id: 7, hashtag: one.was, body: 'CAD ' + one.title.replace(/^CAD /, '') + '\n\n@' + one.payout[0] + ' ' + one.payout[1] } } });
  done = await l.w.write({ id: 2738 });
  assert.deepStrictEqual(l.published[0].text, 'CAD ' + one.title.replace(/^CAD /, '') + '\n\n@FixedPayoutCAD ' + one.payout[1] + '\n@EstimatedMinutes ' + one.minutes);
  n++;
  // once only: once every template goes by its new name, a start writes nothing
  l = ledger({ ever: low([...ALL.map(p => p.hashtag), ...TEMPLATES.map(x => x.task), ...before.map(x => x.was), 'CleaningTemplates']),
    rows: { cleaningtemplates: { id: 88, body: make.parentText() } } });
  done = await l.w.write({ id: 2738 });
  assert.deepStrictEqual([done.posts, done.tasks.length, done.renamed.length, done.parent, l.published.length, l.created.length], [0, 0, 0, null, 0, 0]); n++;
  // never over someone else's post
  l = ledger({ held: [{ tag: 'usdclean2b2b', creator: 9 }] });
  assert.deepStrictEqual([(await l.w.write({ id: 2738 })).posts, l.published.length, l.created.length], [0, 0, 0]); n++;
  // unselfAdmin: the writer's own _@ line taken off, as the writer; another person's _@ kept; a post without one left alone
  const bodies = { 5: 'Studio Apartment Cleaning\nWords\n\n#StudioCleanArrival\n\n@CleanVancouver\n_@Shervin', 6: '0B/1B in Downtown\nWords\n\n@CleanVancouver\n_@Maria', 7: 'X\n\n@CleanVancouver' };
  const edits = [];
  const q = async sql => { if (/FROM mench\.posts p JOIN mench\.users u/.test(sql)) return [5, 6, 7].map(id => ({ id, hashtag: 'T' + id, body: bodies[id], creator: 1, handle: 'Shervin' })); throw new Error(sql); };
  const pub = { named: b => b, lookup: async () => ({}), publish: async (pool, q2, o) => { edits.push(o); return {}; } };
  assert.deepStrictEqual(await make({ pool: {}, q, pub, tasks: {}, born: {} }).unselfAdmin({ id: 2738 }, ['T5', 'T6', 'T7']), ['T5']);
  assert.deepStrictEqual([edits[0].edit, edits[0].text], [5, 'Studio Apartment Cleaning\nWords\n\n#StudioCleanArrival\n\n@CleanVancouver']);
  n++;
  // unlimit (4:25 pm): ";@CleanVancouver" made a plain reference, as the writer, on the templates whose limit was written before he asked
  {
    const body = 'CAD 1B/1B Apartment\nWords\n\n#GuestReviewEntireHome\n\n@FixedPayoutCAD 110\n@EstimatedMinutes 180\n;@CleanVancouver\n@todo';
    assert.strictEqual(make.unlimited(body, 'CleanVancouver'), body.replace(';@CleanVancouver', '@CleanVancouver'));
    assert.strictEqual(make.unlimited('X\n;@Maria\n ;@cleanvancouver \n;@CleanVancouverTeam\nsay ;@CleanVancouver', 'CleanVancouver'), 'X\n;@Maria\n @cleanvancouver\n;@CleanVancouverTeam\nsay ;@CleanVancouver', 'only a line that is the limit alone, and only the workspace');
    assert.ok(Date.parse(make.UNLIMIT_BEFORE) > Date.parse('2026-12-15T00:25:00Z'), 'after he asked');
    const asked = [], wrote = [];
    const q = async (sql, args) => {
      if (/= 'shervin'/.test(sql)) return [{ id: 1, handle: 'Shervin' }];
      if (/GROUP BY 1/.test(sql)) return [];
      if (/SELECT id, handle FROM mench\.users WHERE id = ANY/.test(sql)) return [{ id: 14, handle: 'CleanVancouver' }];
      if (/SELECT id FROM mench\.users WHERE lower\(handle\)/.test(sql)) return [{ id: 14 }];
      if (/c\.time < \$5/.test(sql)) { asked.push(args); return [{ id: 50, hashtag: 'CADClean1B1B', body }, { id: 51, hashtag: 'USDClean1B1B', body: body.replace(';@CleanVancouver', '@CleanVancouver') }]; }
      throw new Error('not asked for here: ' + sql.slice(0, 80));
    };
    const born = { BORN: () => 'x', IS: () => 'x', idsOf: async () => ({ shervin: 1, cleanvancouver: 14 }) };
    const pub = { types: async () => ({ ref: { '@': new Map([[';', { id: 27984 }], ['', { id: 5 }]]) } }), named: b => b, lookup: async () => ({}), publish: async (pool, q2, o) => { wrote.push(o); return {}; } };
    assert.deepStrictEqual(await make({ pool: {}, q, pub, tasks: {}, born }).unlimit({ id: 2738 }), ['CADClean1B1B']);
    assert.deepStrictEqual(asked[0].slice(1), [1, 14, 27984, make.UNLIMIT_BEFORE]);
    assert.ok(asked[0][0].length === 24 && asked[0][0].includes('usdclean1b1b') && asked[0][0].includes('cadclean5b4b'), 'every template, CAD and USD');
    assert.deepStrictEqual(wrote.map(o => [o.edit, o.me.id, o.trusted, o.language, o.text]), [[50, 1, true, 'en', body.replace(';@CleanVancouver', '@CleanVancouver')]]);
    n++;
  }
  // unworkspace (4:32 pm): the line that is only the workspace, open or limiting, taken off, as the writer, once
  {
    const body = 'CAD 1B/1B Apartment\nWords\n\n#GuestReviewEntireHome\n\n@FixedPayoutCAD 110\n@EstimatedMinutes 180\n@CleanVancouver\n@todo';
    assert.strictEqual(make.unworkspaced(body, 'CleanVancouver'), body.replace('\n@CleanVancouver', ''));
    assert.strictEqual(make.unworkspaced('X\n;@CleanVancouver\n:@cleanvancouver\n@CleanVancouverTeam\nsay @CleanVancouver\n@Maria', 'CleanVancouver'), 'X\n@CleanVancouverTeam\nsay @CleanVancouver\n@Maria', 'only a line that is the workspace alone, in any of its forms');
    assert.strictEqual(make.unworkspaced('X\n\n@CleanVancouver', 'CleanVancouver'), 'X', 'and the empty line it leaves at the end');
    assert.ok(Date.parse(make.UNWORKSPACE_BEFORE) > Date.parse('2026-12-15T00:32:00Z'), 'after he asked');
    const wrote = [], asked = [];
    const q = async (sql, args) => {
      if (/= 'shervin'/.test(sql)) return [{ id: 1, handle: 'Shervin' }];
      if (/GROUP BY 1/.test(sql)) return [];
      if (/SELECT id, handle FROM mench\.users WHERE id = ANY/.test(sql)) return [{ id: 14, handle: 'CleanVancouver' }];
      if (/SELECT id FROM mench\.users WHERE lower\(handle\)/.test(sql)) return [{ id: 14 }];
      if (/c\.time < \$4/.test(sql)) { asked.push(args); return [{ id: 50, hashtag: 'CADClean1B1B', body }, { id: 51, hashtag: 'USDClean1B1B', body: body.replace('\n@CleanVancouver', '') }]; }
      throw new Error('not asked for here: ' + sql.slice(0, 80));
    };
    const born = { BORN: () => 'x', IS: () => 'x', idsOf: async () => ({ shervin: 1, cleanvancouver: 14 }) };
    const pub = { named: b => b, lookup: async () => ({}), publish: async (pool, q2, o) => { wrote.push(o); return {}; } };
    assert.deepStrictEqual(await make({ pool: {}, q, pub, tasks: {}, born }).unworkspace({ id: 2738 }), ['CADClean1B1B']);
    assert.deepStrictEqual(asked[0].slice(1), [1, 14, make.UNWORKSPACE_BEFORE]);
    assert.deepStrictEqual(wrote.map(o => [o.edit, o.me.id, o.trusted, o.text]), [[50, 1, true, body.replace('\n@CleanVancouver', '')]]);
    n++;
  }
})().catch(e => { console.error(e); process.exitCode = 1; })];
Promise.all(waits).then(() => console.log('cleantemplates: ' + n + ' tests passed'));
