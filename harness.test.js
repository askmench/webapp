// The harness (harness.js): what it asks the ledger to hold, and what an answer says of a choice made for its member
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const harness = require('./harness'), route = require('./apps/5705432');
require('./skills').stub();
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const DECIMAL = 4319, SINGLE = 33331, MULTI_CHOICE = 33332, PROFILES = 42145, FORM = 42179;

test('what a rule says: which word, which rule by its ledger name, and never a reference of its own', () => {
  assert.strictEqual(harness.neverSays('Anthropic', 'passport', 'Never Send to an AI'), 'Not sent to Anthropic: the post, or one it answers or leads to, holds \u201cpassport\u201d, and Never Send to an AI in your profile says such a post is sent to no AI.');
  assert.strictEqual(harness.capSays('Claude Fable 5.2', 0.0281, 0.02, 'AI Budget for One Answer'), 'Not asked of Claude Fable 5.2: this answer is taken to cost about US$0.028, more than the US$0.020 that AI Budget for One Answer in your profile allows for one answer.');
  assert.strictEqual(harness.capNoneSays(0.000001, 0.000312, 'AI Budget for One Answer'), 'Not asked: the lowest cost model your keys offer is taken to cost about US$0.00031 for this answer, more than the US$0.000001 that AI Budget for One Answer in your profile allows for one answer.'.replace('US$0.000001', harness.money(0.000001)));
  assert.strictEqual(harness.maskSays('Anthropic', 'Email Addresses 2, Phone Numbers 1'), 'Masked before Anthropic saw this post: Email Addresses 2, Phone Numbers 1.');
  assert.strictEqual(harness.heldTitle('Claude Opus 5.5'), 'An answer by Claude Opus 5.5 was held back');
  assert.ok(/^It holds \u201cguaranteed\u201d, and Never Answer With in your profile says an answer to you never does\./.test(harness.heldSays('guaranteed', 'Never Answer With')));
  assert.strictEqual(harness.heldLine('guaranteed'), 'Held back: the answer holds \u201cguaranteed\u201d.');
  for (const t of [harness.neverSays('@Anthropic', '#tag @user', '@Field'), harness.maskSays('@A', '#x'), harness.heldLine('@you #there'), harness.heldSays('@x', '#y')]) assert.ok(!/[@#]/.test(t), t);
  const capped = harness.autoSays({ policy: 'best', among: 2, within: 2, cost: 0.013, kept: [], priced: true, capped: { cap: 0.02, out: 3 } }, { weight: 'light', why: 'short' }, 'Gemini 4 Carbon', 0, 'Best Quality');
  assert.strictEqual(capped, 'Best Quality: Gemini 4 Carbon is the best scored of the 2 models your keys offer. 3 more would cost over the US$0.020 you allow for one answer, and were left out. About US$0.013 for this answer.');
  assert.ok(/One more would cost over the US\$0\.020 you allow for one answer, and was left out\./.test(harness.autoSays({ policy: 'best', among: 2, within: 2, cost: 0.013, kept: [], priced: true, capped: { cap: 0.02, out: 1 } }, { weight: 'light', why: 'short' }, 'Gemini 4 Carbon', 0, 'Best Quality')));
});
test('what an answer says holds nothing a post would read as a reference, and fits a line', () => {
  const pick = { policy: 'balanced', share: 0.85, among: 4, within: 2, cost: 0.01234, kept: ['web'], priced: true };
  const lines = [
    harness.autoSays(pick, { weight: 'standard', why: '' }, 'Claude @Opus #5.5', 0, 'Balanced'),
    harness.autoSays({ ...pick, within: 1, kept: [] }, { weight: 'heavy', why: 'tree' }, 'Claude Fable 5.2', 9, 'Balanced'),
    harness.autoSays({ ...pick, among: 1, within: 1, kept: [] }, { weight: 'light', why: 'short' }, 'Grok 4.7', 0, 'Balanced'),
    harness.autoSays({ ...pick, policy: 'lowest', cost: null }, { weight: 'light', why: 'short' }, 'Gemini 4 Carbon', 0, 'Lowest Cost'),
    harness.autoSays({ ...pick, policy: 'best' }, { weight: 'heavy', why: 'code' }, 'Claude Fable 5.2', 0, 'Best Quality'),
    harness.autoSays({ ...pick, priced: false, cost: null }, { weight: 'light', why: 'short' }, 'Muse Spark', 0, 'Balanced'),
    harness.fellSays('Gemini 4 @Carbon', 'credit', 'Claude Opus 5.5'), harness.fellSays('Grok 4.7', '', 'Claude Opus 5.5'),
    harness.overSays({ which: 'day', spent: { day: 2.61 }, caps: { day: 2.5 } }, 'Claude Haiku 5.5'), harness.nearSays('month', 21.5, 25)];
  for (const l of lines) { assert.ok(l && !/[@#\n]/.test(l) && l.length <= 400, l); }
  assert.ok(/^Balanced: Claude Opus 5\.5 is the lowest cost of the 2 models that score at least 85% of the best, among the 4 your keys offer\. The post is of standard weight\. Kept to the models that can do what the post needs: searches the web\. About US\$0\.012 for this answer\.$/.test(lines[0]), lines[0]);
  assert.ok(/is the one model of the 4 your keys offer that scores at least 85% of the best\. The post is heavy: it starts a tree of 9 posts\./.test(lines[1]), lines[1]);
  assert.ok(/^Balanced: Grok 4\.7 is the one model your keys offer\./.test(lines[2]), lines[2]);
  assert.ok(/^Lowest Cost: Gemini 4 Carbon is the lowest cost of the 4 models your keys offer\.( Kept[^.]*\.)?$/.test(lines[3]), lines[3]);
  assert.ok(/was out of credit, so Claude Opus 5\.5 answered in its place\.$/.test(lines[6]) && /^Grok 4\.7 did not answer, so/.test(lines[7]), lines[6] + ' | ' + lines[7]);
  assert.strictEqual(lines[8], 'US$2.61 of US$2.50 spent in the last 24 hours: answered by Claude Haiku 5.5, the lowest cost model your keys offer.');
  assert.strictEqual(lines[9], '86% spent: US$21.50 of US$25.00 in the last 30 days.');
  const told = harness.spentSays({ which: 'day', spent: { day: 2.61 }, caps: { day: 2.5 } }, 'AI Settings');      // raised on AI Settings since 15 December
  assert.ok(/^Your AI budget is spent: US\$2\.61 of US\$2\.50 in the last 24 hours\./.test(told) && /raise the budget on AI Settings$/.test(told), told);
  assert.strictEqual(harness.nearSays('week', 8.5, 10), '85% spent: US$8.50 of US$10.00 in the last 7 days.');
  assert.strictEqual(harness.limitSays('@Claude', 12.3, 12, 'AI Budget for One App'), 'Not asked of Claude: it has cost US$12.30 in the last 30 days, past the limit of US$12.00 you set on it (AI Budget for One App).');
  const rows = [{ what: 'AI Budget for 7 Days', which: 'week', share: 0.8, spent: 8.1, cap: 10 }];
  assert.strictEqual(harness.alertTitle(rows), 'Your AI spending has passed 80% of AI Budget for 7 Days');
  assert.strictEqual(harness.alertLine(rows[0]), 'AI Budget for 7 Days: US$8.10 of US$10.00 in the last 7 days, past 80%.');
});
test('money reads to the cent, and finer under a cent', () => {
  assert.strictEqual(harness.money(12.345), 'US$12.35'); assert.strictEqual(harness.money(1), 'US$1.00');
  assert.strictEqual(harness.money(0.0123), 'US$0.012'); assert.strictEqual(harness.money(0.00042), 'US$0.00042');
});
test('a post is one question of the hour, however many models it is asked of (15 December)', () => {
  // the count as ai.js keeps it: 60 an hour for one member
  const log = [], within = most => { if (log.length >= most) return false; log.push(1); return true; };
  // the hour it went wrong, counted by model as it was: 44 versions, a ranking of 6, then a ranking of 44, which had 7 left
  const byModel = n => { let asked = 0; for (let i = 0; i < n; i++) if (within(60)) asked++; return asked; };
  assert.strictEqual(byModel(44), 44);
  assert.strictEqual(byModel(1 + 1 + 5), 7);
  assert.strictEqual(byModel(1 + 1), 2);
  assert.strictEqual(byModel(44), 7, 'which is how 37 of 44 models went unasked');
  // counted by post: each of the three takes one turn, and every model of each is asked
  log.length = 0;
  for (const models of [44, 6, 44]) { const may = harness.turn(() => within(60)); let asked = 0; for (let i = 0; i < models + 2; i++) if (may()) asked++; assert.strictEqual(asked, models + 2); }
  assert.strictEqual(log.length, 3, 'three questions were counted, not ninety-eight');
  // and once the hour is full a post is asked of nobody, rather than of some of those it names
  while (within(60)) { /* the rest of the hour's questions */ }
  const may = harness.turn(() => within(60));
  assert.strictEqual(may(), false); assert.strictEqual(may(), false); assert.strictEqual(log.length, 60);
  // ai.js counts through a turn wherever one post may set off several asks: the count itself is taken in three places only
  // (the turn, an agent another site runs, a translation, a draft made from a post), never once for each model in a loop
  const src = fs.readFileSync(path.join(__dirname, 'ai.js'), 'utf8');
  assert.strictEqual((src.match(/within\(asked, me\.id, 60\)/g) || []).length, 4);
  assert.ok(/const turnOf = me => harness\.turn\(\(\) => within\(asked, me\.id, 60\)\);/.test(src));
  assert.ok(/const may = async r => \{\s+if \(!turn\(\)\)/.test(src), 'a ranking asks through the post\'s turn');
});
// 18 December 2026: from 15 December (bc957aa) a comment at the end of a line of harnessOf had the next four settings behind
// it on the same line, so "Stop Asking" when a budget is spent, the budget for one answer, the least minutes between runs
// of a loop and who goes first in a ranking were read as nothing. What a member chose is read where no comment hides it.
test('every setting harnessOf reads is one it hands back, with none behind a comment', () => {
  const src = fs.readFileSync(path.join(__dirname, 'ai.js'), 'utf8'), from = src.indexOf('  async function harnessOf(me, note) {'), body = src.slice(from, src.indexOf('\n  }\n', from));
  assert.ok(from > 0 && /return harness\.settings\(at, rows,/.test(body));      // (read by one pure function since 22 December 2026: harness.settings)
  const keys = new Set(Object.keys(harness.settings({}, [])));
  for (const k of ['policy', 'fallback', 'day', 'week', 'month', 'alerts', 'over', 'answer', 'loopEvery', 'lead', 'delay', 'length', 'effort', 'timeout', 'retry', 'followUps', 'askedBy', 'maxModels', 'quiet', 'actions', 'media', 'batchLoops', 'email', 'showCost']) assert.ok(keys.has(k), 'harnessOf hands back "' + k + '"');
});
test('quiet hours: two times and a time zone, over midnight, and words that are not two times are no quiet hours', () => {
  const at = iso => new Date(iso), v = '22:00-07:00 America/Vancouver';
  assert.strictEqual(harness.quietOf(v, at('2026-12-18T09:30:00Z')).now, true, '1:30 am in Vancouver');
  assert.strictEqual(harness.quietOf(v, at('2026-12-18T20:00:00Z')).now, false, 'noon in Vancouver');
  assert.strictEqual(harness.quietOf(v, at('2026-12-18T15:00:00Z')).now, false, '7:00 am sharp is outside');
  assert.strictEqual(harness.quietOf(v, at('2026-07-01T05:00:00Z')).now, true, '10 pm in summer: the zone keeps its own clock');
  assert.deepStrictEqual([harness.quietOf('9-17', at('2026-12-18T09:30:00Z')).zone, harness.quietOf('9-17', at('2026-12-18T09:30:00Z')).now, harness.quietOf('9 to 17', at('2026-12-18T17:00:00Z')).now], ['UTC', true, false]);
  assert.strictEqual(harness.quietOf('22:00-07:00 Nowhere/Land').zone, 'UTC', 'a zone this server does not know is UTC');
  assert.strictEqual(harness.quietOf(v).says, '22:00\u201307:00 America/Vancouver');
  for (const bad of ['', 'at night', '25:00-07:00', '22:61-07:00', '8-8', '22:00', null, undefined]) assert.strictEqual(harness.quietOf(bad), null, String(bad));
});
test('what may ask: a loop and a key are held by What May Ask My AI and by quiet hours, a post written signed in never is', () => {
  const night = new Date('2026-12-18T09:30:00Z'), day = new Date('2026-12-18T20:00:00Z'), quiet = '22:00-07:00 America/Vancouver', B = harness.BORN;
  assert.strictEqual(harness.mayAsk({ askedBy: 'all' }, { viaLoop: true }), ''); assert.strictEqual(harness.mayAsk({}, { viaKey: true }), '');
  assert.strictEqual(harness.mayAsk({ askedBy: 'loops' }, { viaLoop: true }), ''); assert.strictEqual(harness.mayAsk({ askedBy: 'loops' }, { viaKey: true }), B.askedBy);
  assert.strictEqual(harness.mayAsk({ askedBy: 'site' }, { viaLoop: true }), B.askedBy); assert.strictEqual(harness.mayAsk({ askedBy: 'site' }, { viaKey: true }), B.askedBy);
  assert.strictEqual(harness.mayAsk({ askedBy: 'site', quiet }, { id: 1 }, night), '', 'the member, signed in, always asks');
  assert.strictEqual(harness.mayAsk({ quiet }, { viaLoop: true }, night), B.quiet); assert.strictEqual(harness.mayAsk({ quiet }, { viaKey: true }, night), B.quiet);
  assert.strictEqual(harness.mayAsk({ quiet }, { viaLoop: true }, day), ''); assert.strictEqual(harness.mayAsk({ quiet: 'whenever' }, { viaLoop: true }, night), '');
});
test('what a model is asked with: nothing where nothing is chosen, room for a long answer or hard thinking, and a wait that is only ever shorter', () => {
  assert.deepStrictEqual(harness.asking({}), {}); assert.deepStrictEqual(harness.asking(null), {}); assert.deepStrictEqual(harness.asking({ length: 'standard', effort: '', timeout: 0 }), {});
  assert.deepStrictEqual(harness.asking({ length: 'short' }), {}, 'a short answer is asked for in words: the room stays, since a model\'s thinking is counted in it');
  assert.deepStrictEqual(harness.asking({ length: 'long' }), { most: 12000 }); assert.deepStrictEqual(harness.asking({ effort: 'high' }), { most: 12000, effort: 'high' });
  assert.deepStrictEqual(harness.asking({ effort: 'low', timeout: 30 }), { effort: 'low', ms: 30000 }); assert.deepStrictEqual(harness.asking({ effort: 'extreme', timeout: 999 }), {});
  for (const ms of Object.values({ a: harness.asking({ timeout: 120 }).ms, b: harness.asking({ timeout: 60 }).ms })) assert.ok(ms < 180000, 'shorter than any service is given');
  assert.strictEqual(harness.lengthRule('standard'), ''); assert.strictEqual(harness.lengthRule(undefined), ''); assert.ok(/KeepTheAnswerShort/.test(harness.lengthRule('short')) && /GiveTheAnswerRoom/.test(harness.lengthRule('long')));
});
test('asked once more only where waiting can help, and the most models are the best scored among those asked', () => {
  assert.ok(harness.retries({ error: 'x', trouble: 'busy' }) && harness.retries({ error: 'x', how: 'no reply in time' }) && harness.retries({ error: 'x', how: 'status 503' }));
  for (const no of [{ error: 'x', trouble: 'key' }, { error: 'x', trouble: 'credit' }, { error: 'x', how: 'status 404' }, { error: 'x', how: 'status 400' }, { error: 'x', how: 'a reply with no words' }, { text: 'fine' }, null]) assert.ok(!harness.retries(no), JSON.stringify(no));
  const score = { a: 1, b: null, c: 9, d: 9, e: 5 }, of = x => score[x];
  assert.deepStrictEqual(harness.most(['a', 'b', 'c', 'd', 'e'], 2, of), { kept: ['c', 'd'], left: ['a', 'b', 'e'] }); assert.deepStrictEqual(harness.most(['a', 'b', 'c', 'd', 'e'], 3, of).kept, ['c', 'd', 'e'], 'kept in the order they were asked');
  assert.deepStrictEqual(harness.most(['b', 'a'], 1, of).kept, ['a'], 'one with no score comes after every one that has one');
  assert.deepStrictEqual(harness.most(['a', 'b'], 5, of), { kept: ['a', 'b'], left: [] }); assert.deepStrictEqual(harness.most(['a', 'b'], 0, of).kept, ['a', 'b']); assert.deepStrictEqual(harness.most(['a', 'b'], null, of).kept, ['a', 'b']);
});
test('the answering code keeps each setting where it says it does', () => {
  const src = fs.readFileSync(path.join(__dirname, 'ai.js'), 'utf8'), acts = fs.readFileSync(path.join(__dirname, 'acts.js'), 'utf8');
  assert.strictEqual((src.match(/\[tokens\]: opts\.most \|\| 6000/g) || []).length, 1); assert.ok(/max_tokens: opts\.most \|\| 6000/.test(src) && /maxOutputTokens: Math\.max\(8000, opts\.most \|\| 0\)/.test(src), 'the room for an answer, at each maker');
  assert.ok(/reasoning_effort: opts\.effort/.test(src) && /output_config: \{ effort \}/.test(src) && /thinkingConfig: \{ thinkingLevel: effort \}/.test(src), 'how hard to think, in each maker\'s own words');
  assert.ok(/if \(r\.status === 400 && body\.reasoning_effort\) \{ delete body\.reasoning_effort;/.test(src) && /if \(r\.status === 400 && effort\) \{ effort = ''; r = await send\(\); \}/.test(src) && /if \(r\.status === 400 && opts\.effort\) r = await send\(''\);/.test(src), 'a model that takes no such choice is asked again without it');
  assert.ok(/const ms = opts\.ms \|\| 180000;/.test(src) && (src.match(/ms: opts\.ms \|\| 240000/g) || []).length === 2, 'how long it is waited for');
  assert.ok(/\{ web, cache: !!through, code, \.\.\.asking \}/.test(src) && /!via\.rank && harness\.lengthRule\(chose\.length\)/.test(src));
  assert.ok(/if \(!via\.got && chose\.retry && !retried && !spent && !rounds && harness\.retries\(got\)\)/.test(src), 'once, and never after something was read through a connection');
  assert.ok(/if \(replied\.length && !opts\.again\) \{ const c = await harnessOf\(me, post\.id\)\.catch\(\(\) => null\);\n\s+if \(c && !c\.followUps\) \{ followUps = false;/.test(src) && /const ag = ag0 && \(followUps \|\| refs\.includes\(ag0\.id\)\) \? ag0 : null;/.test(src));
  assert.ok(/const no = harness\.mayAsk\(set, me\);/.test(src) && /harness\.BORN\.askedBy, harness\.BORN\.quiet\];/.test(src), 'a post a setting stopped is no failure of a model');
  assert.ok(/chose\.actions !== 'off'\) \{ try \{ through = await acts\.acting\([^\n]+readOnly: chose\.actions === 'read',/.test(src) && /const offer = c => offered\(c\)\.filter\(a => !readOnly \|\| !a\.changes\);/.test(acts) && !/[^.]offered\(c\)\.find/.test(acts.replace(/const offer = [^\n]+/, '')));
  assert.ok(/if \(chose\.media === 'none' \|\| \(chose\.media === 'pictures' && x\.kind === 'video'\)\)/.test(src) && /if \(k\.kind !== 'video' && set\.media !== 'none'\) continue;/.test(src));
  assert.ok(/const batchLoop = !!\(set\.batchLoops && me\.viaLoop && !opts\.again\) && !refs\.includes\(/.test(src));
  assert.ok(/harness\.most\(ready, set\.maxModels,/.test(src));
});
test('an answer is emailed once for a post, to a member who chose so, and the count lines are left off posts only for a member who chose that', () => {
  const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), src = read('ai.js'), server = read('server.js'), posts = read('page/posts.js');
  assert.ok(/if \(chose\.email && answered && !me\.viaLoop && !via\.rank && !via\.flow && !via\.team && !via\.teamSaid && onceMailed\(p\.id\)\)/.test(src), 'not a loop, a team, a workflow or a ranking, and once for a post');
  assert.ok(/answered: async \(site, me, x\) => \{/.test(server) && /if \(await quietNow\(me\.id\)\.catch\(\(\) => false\)\) return console\.log\('\[ai\] an answer was not emailed/.test(server), 'never to a member whose notifications are off');
  assert.ok(!/console\.log\([^\n]*x\.title/.test(server), 'the log never holds the answer\'s words');
  assert.ok(/if \(!me \|\| \(await harnessOf\(me\)\)\.showCost\) return undefined;/.test(src) && /hides: await ai\.hiddenCounts\(me\)\.catch\(\(\) => undefined\)/.test(server));
  assert.ok(/const hides = ME && Array\.isArray\(ME\.hides\) && ME\.hides\.length \? new Set\(ME\.hides\) : null;/.test(posts) && /if \(hides && m && hides\.has\(m\[1\]\.toLowerCase\(\)\)\) continue;/.test(posts));
  assert.ok(/answered your post/.test(harness.answerMailTitle('Claude Fable 5.2')) && harness.answerMailFoot('AI Answer Notifications', 'AI Settings', 'https://mench.com/aisettings').includes('https://mench.com/aisettings'));
});
// Off the Record (18 December)
test('Off the Record: what is the member\'s own is left out wherever an answer would be told or kept it', () => {
  const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), src = read('ai.js'), brief = read('brief.js'), distill = read('apps/7694817.js');
  assert.ok(/off the record/.test(harness.offRecordSays()));
  // what is theirs to switch is not told; what a site, a workspace or a project sets still is
  assert.ok(/&& !\(bare && SWITCHED\.has\(r\.from\)\)\)/.test(brief) && /const SWITCHED = new Set\(\['own', 'saved', 'pack'\]\);/.test(brief));
  assert.ok(/const bare = !!\(await askedBy\(p\.id\)\.catch\(\(\) => \(\{\}\)\)\)\.offrecord;/.test(src) && /brief\.gather\(\{ site, me, p, text, skip: never, agent, bare \}\)/.test(src));
  // nothing kept of the conversation is told, no summary is written after it, and no notebook is told or kept
  assert.ok(/if \(!me\.viaKey && !me\.viaLoop && !offRecord\) try \{ tmDoer = /.test(src) && /notebook = agent && !offRecord \? await agents\.notebookOf\(me, agent\)/.test(src));
  assert.ok(/if \(tm && tmDoer\) threadKeep\(/.test(src) && /if \(agent && notebook && notebook\.on && plan\.notebook\) agents\.noteKeep\(/.test(src), 'both follow from what was not read');
  // a post of context found near the post by its words is not told either; should that not be read, no post near it is told
  assert.ok(/if \(offRecord && around\.posts\.length\) try \{/.test(src) && /around = \{ \.\.\.around, posts: around\.posts\.filter\(x => !ctx\.has\(/.test(src) && /\} catch \(e\) \{ around = \{ \.\.\.around, posts: \[\] \};/.test(src));
  // the answer says so on itself, and that reference is how a later summary and Distill pass both posts over
  assert.ok(/if \(offRecord && offAsk\.handles && offAsk\.handles\.offrecord\) said\.push\('@' \+ offAsk\.handles\.offrecord \+ ' ' \+ harness\.offRecordSays\(\)\);/.test(src));
  assert.ok(/quiet = await offRecordAmong\(notes\.map\(n => n\.id\)\)/.test(src) && /const posts = notes\.filter\(n => !quiet\.has\(n\.id\)\)/.test(src) && /for \(const id of order\) \{ if \(quiet\.has\(id\)\) continue;/.test(distill) && /if \(quiet\.has\(N\(p\.id\)\)\) throw new Say/.test(distill));
});
if (!process.exitCode) console.log('harness: ' + passed + ' tests passed');
