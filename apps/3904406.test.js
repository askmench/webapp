// node apps/3904406.test.js: what a run of a loop came to, as the value of its view, and how a view is read back
'use strict';
const assert = require('assert'), test = require('node:test');
const loops = require('./3904406');
const told = more => ({ state: 'done', made: 0, changed: 0, gone: 0, intents: 0, interactions: 0, failed: 0, bad: [], ...more });

test('a run that looked and found nothing is a blank view', () => {
  const sync = loops.outcome({ synced: [{ handle: 'GuestyCanada', started: true, told: told() }, { handle: 'GuestyUSA', started: true, told: told() }] });
  assert.deepStrictEqual([sync.state, sync.value], ['none', null]);
  const scout = loops.outcome({ scouted: { found: [], trouble: [] } });
  assert.deepStrictEqual([scout.state, scout.value], ['none', null]);
  assert.strictEqual(loops.read(null).state, 'none');
  assert.strictEqual(loops.read('  ').state, 'none');
});

test('a run that added or changed something says what, and reads back as found', () => {
  const o = loops.outcome({ synced: [{ handle: 'GuestyCanada', started: true, told: told({ made: 3, changed: 1, intents: 2 }) }, { handle: 'GuestyUSA', started: true, told: told() }] });
  assert.strictEqual(o.state, 'found');
  assert.strictEqual(o.value, '@GuestyCanada: 3 new, 1 changed, 2 messages');
  assert.strictEqual(loops.read(o.value).state, 'found');
  { const out = Object.assign([], { held: [{ handle: 'Grok', why: 'not asked: it did not answer the last 2 times', stopped: true }] }), o = loops.outcome({ asked: out }); assert.deepStrictEqual([o.state, o.value], ['trouble', '@Grok not asked: it did not answer the last 2 times'], 'a model that has stopped answering is left out, and the run says that alone'); }
  const asked = loops.outcome({ asked: ['Claude', 'ChatGPT'] });
  assert.deepStrictEqual([asked.state, asked.value], ['found', 'asked @Claude @ChatGPT']);
  const scout = loops.outcome({ scouted: { found: ['added @GPT63Astra (gpt-6.3-astra)'], trouble: [] } });
  assert.deepStrictEqual([scout.state, scout.value], ['found', 'added @GPT63Astra (gpt-6.3-astra)']);
  const sent = loops.outcome({ synced: [{ handle: 'GuestyUSA', started: true, sent: 1, told: told() }] });
  assert.strictEqual(sent.value, '@GuestyUSA: 1 change sent');
  assert.strictEqual(loops.outcome({ synced: [{ handle: 'GuestyUSA', started: true, told: told({ interactions: 14 }) }] }).value, '@GuestyUSA: 14 interactions written');
});

test('what an entity no longer lists is counted on every run and written by none: it is not a change', () => {
  const o = loops.outcome({ synced: [{ handle: 'StubAll', started: true, told: told({ gone: 8481 }) }] });
  assert.deepStrictEqual([o.state, o.value], ['none', null]);
});

test('a run that could not do its work says why, and is never read as nothing new', () => {
  const nobody = loops.outcome({});
  assert.strictEqual(nobody.state, 'trouble');
  assert.ok(nobody.value.startsWith('nobody was asked: no AI model'), nobody.value);
  assert.deepStrictEqual([loops.read(nobody.value, 'trouble').state, loops.read(nobody.value, 'trouble').said.slice(0, 16)], ['trouble', 'nobody was asked']);
  assert.ok(/one of its writer's own rules/.test(loops.outcome({ stopped: true }).value));
  const kept = loops.outcome({ asked: Object.assign([], { held: [{ handle: 'Genie', why: 'Rivers has used up the AI that is in what Genie costs' }] }) }); assert.deepStrictEqual([kept.state, kept.value], ['trouble', 'nobody was asked: Rivers has used up the AI that is in what Genie costs'], 'what keeps its agent from it, where that is known');
  const why = loops.outcome({ why: 'it could not be run' });
  assert.deepStrictEqual([why.state, why.value], ['trouble', 'it could not be run']);
  const held = loops.outcome({ synced: [{ handle: 'GuestyCanada', started: false, said: '@GuestyCanada was not updated: it has no company yet' }] });
  assert.deepStrictEqual([held.state, held.value], ['trouble', '@GuestyCanada was not updated: it has no company yet']);
  const failed = loops.outcome({ synced: [{ handle: 'GuestyCanada', started: true, told: told({ state: 'failed', error: 'The import stopped on an error' }) }] });
  assert.deepStrictEqual([failed.state, failed.value], ['trouble', '@GuestyCanada failed (The import stopped on an error)']);
  const lost = loops.outcome({ synced: [{ handle: 'GuestyCanada', started: true, lost: true }] });
  assert.deepStrictEqual([lost.state, lost.value], ['trouble', '@GuestyCanada did not say how its update ended']);
});

test('a run that added something and also met trouble says both, and counts as done in part', () => {
  const o = loops.outcome({ asked: ['Claude'], synced: [{ handle: 'GuestyCanada', started: true, told: told({ made: 2, failed: 1, bad: ['Reservations'] }) }] });
  assert.strictEqual(o.state, 'part');
  assert.strictEqual(o.value, 'asked @Claude; @GuestyCanada: 2 new. Not done: @GuestyCanada was updated in part, 1 not written, not finished: Reservations');
  assert.strictEqual(loops.read(o.value).state, 'found');
});

test('how the runs of a loop went is counted by how each stands, and one that was cut off counts by the run that was made again', () => {
  const rows = [[1, 'asked @Claude', 'found', 3], [1, 'asked @Claude. Not done: no email was sent', 'part', 2], [1, '', '', 9], [1, 'nobody was asked', 'trouble', 1], [1, 'the server stopped', 'cut', 4], [1, 'updating @GuestyCanada', 'open', 1], [2, 'Not done: no key', '', 1], [7, 'asked @Claude', 'found', 1]].map(([intent, value, state, n]) => ({ intent, value, state, n }));
  assert.deepStrictEqual([...loops.counted([1, 2, 3], rows)], [[1, { runs: 15, did: 3, part: 2, not: 1, none: 9 }], [2, { runs: 1, did: 0, part: 0, not: 1, none: 0 }], [3, { runs: 0, did: 0, part: 0, not: 0, none: 0 }]]);
});

test('a part of its work that a loop does not do run after run is known again by its words, whatever their numbers, and since when', () => {
  const at = h => new Date(Date.UTC(2027, 0, 9, -h)).toISOString(), view = (h, state, said, more) => ({ at: at(h), state, said, ...more }), why = n => '13 of ' + n + ' pages read. Not done: Booking.com asked for a person ' + n + ' times';
  assert.deepStrictEqual([loops.notDone(view(0, 'part', why(61))), loops.notDone(view(0, 'trouble', 'no key')), loops.notDone(view(0, 'found', 'all'))], ['Booking.com asked for a person 61 times', 'no key', '']);
  const same = [view(1, 'open', 'updating'), view(2, 'part', why(61)), view(26, 'trouble', 'the server stopped', { cut: true }), view(27, 'part', why(60)), view(50, 'part', why(59)), view(74, 'found', 'all'), view(98, 'part', why(58))];
  assert.deepStrictEqual(loops.undone(same), { n: 3, since: Date.parse(at(50)), why: 'Booking.com asked for a person 61 times' }); assert.strictEqual(loops.undone([view(0, 'found', 'all'), ...same]), null, 'its newest run did all of it'); assert.strictEqual(loops.undone([]), null);
});

test('a run that takes time is under way until every connection has said how it ended', () => {
  const run = { synced: [{ handle: 'GuestyCanada', started: true }, { handle: 'GuestyUSA', started: true }] };
  const first = loops.outcome(run);
  assert.deepStrictEqual([first.state, first.value], ['open', 'updating @GuestyCanada @GuestyUSA']);
  assert.deepStrictEqual([loops.read(first.value, 'open').state, loops.read(first.value, 'open').said], ['open', 'updating @GuestyCanada @GuestyUSA']);
  run.synced[0].told = told({ changed: 4 });
  assert.strictEqual(loops.outcome(run).value, '@GuestyCanada: 4 changed; updating @GuestyUSA');
  run.synced[1].told = told();
  assert.deepStrictEqual([loops.outcome(run).state, loops.outcome(run).value], ['found', '@GuestyCanada: 4 changed']);
});

test('a value is never longer than a view should carry', () => {
  const o = loops.outcome({ scouted: { found: ['added ' + 'x'.repeat(4000)], trouble: [] } });
  assert.ok(o.value.length <= 1500 && o.value.endsWith('…'));
});

test('runs written before 11 December are read by their words', () => {
  const r = v => loops.read(v);
  assert.deepStrictEqual([r('no new model at @ChatGPT @Grok').state, r('no new model at @ChatGPT @Grok').hand], ['none', false]);
  assert.strictEqual(r('no new model at @ChatGPT; index: 6 facts written (Artificial Analysis 40 met, Arena 31 met)').state, 'found');
  assert.strictEqual(r('no new model at @ChatGPT; index: 0 facts written (Artificial Analysis 40 met, Arena 31 met)').state, 'none');
  assert.deepStrictEqual([r('run by hand: added @GPT63Astra (gpt-6.3-astra) at @ChatGPT').state, r('run by hand: added @GPT63Astra (gpt-6.3-astra) at @ChatGPT').hand, r('run by hand: added @GPT63Astra').said], ['found', true, 'added @GPT63Astra']);
  assert.strictEqual(r('nobody was asked: no AI app this intent references is connected').state, 'trouble');
  assert.strictEqual(r('updating @GuestyCanada; updating @GuestyUSA').state, 'none');
  assert.strictEqual(r('@GuestyCanada updated: 0 new, 0 changed, 4 interactions, 61 requests').state, 'none');
  assert.strictEqual(r('@GuestyCanada updated: 2 new, 0 changed, 9 interactions, 61 requests').state, 'found');
  assert.strictEqual(r('@GuestyCanada failed: 0 new, 0 changed, 0 interactions, 3 requests').state, 'trouble');
  assert.strictEqual(r('@GuestyCanada was not updated: it is being brought in right now; updating @GuestyUSA').state, 'trouble');
  assert.strictEqual(r('asked @Claude').state, 'found');
});

test('how a run stands is the entity its view names, whatever the words beside it say (22 December: no word decides anything)', () => {
  assert.deepStrictEqual(loops.read('Not done: this is what somebody wrote', 'found'), { state: 'found', said: 'Not done: this is what somebody wrote', hand: false });
  assert.deepStrictEqual([loops.read('pas fait', 'trouble').state, loops.read('en cours', 'open').state, loops.read(null, 'open').state, loops.read('coupé', 'cut').state, loops.read('coupé', 'cut').cut], ['trouble', 'open', 'open', 'trouble', true]);
  // a Mench that does not hold one of the states yet has it said in the words that were read until then, and they are read still
  for (const [state, value, as] of [['trouble', 'it could not be run', 'trouble'], ['open', null, 'open'], ['open', 'asked @Claude', 'open'], ['cut', 'the server stopped', 'trouble'], ['found', '@X: 1 new', 'found'], ['none', null, 'none']])
    assert.strictEqual(loops.read(loops.asWords(state, value)).state, as, state);
  assert.deepStrictEqual([loops.read('Not done: it could not be run').said, loops.read('Not done: cut off: the server stopped').cut], ['it could not be run', true]);
});

test('a run says it has begun, and what became of one that was cut off (12 December, 4:47 pm)', () => {
  const cut = loops.cutOff(), left = loops.leftCut(3);
  assert.deepStrictEqual([loops.STARTED, loops.isStarted(loops.STARTED), loops.isStarted({ value: 'Under way: started' })], [{ state: 'open', value: null }, true, true], 'a run that has begun reads as under way, as its words said it before too');
  assert.deepStrictEqual([cut.state, loops.isCut(cut), loops.isCut({ value: 'Not done: cut off: the server stopped' })], ['cut', true, true]);
  assert.strictEqual(cut.value, 'the server stopped while it was running (a deploy or a restart). It is run again');
  // left after being cut off too often: how that minute ended, so it is not what marks a run still owed
  assert.deepStrictEqual([left.state, loops.isCut(left)], ['trouble', false]);
  assert.ok(/left after being cut off 3 times/.test(left.value));
  assert.ok(!loops.isCut({ value: 'Not done: it could not be run' }) && !loops.isCut({ value: null }) && !loops.isCut(loops.STARTED));
});

test('a run cut off after its first view is closed with what it had done, and what was not seen', () => {
  const two = { state: 'open', value: 'asked @Claude; updating @GuestyCanada @GuestyUSA' };
  assert.deepStrictEqual([loops.restOf(two), loops.restOf({ value: 'Under way: updating @GuestyCanada' })], [{ did: 'asked @Claude', names: ['GuestyCanada', 'GuestyUSA'] }, { did: '', names: ['GuestyCanada'] }], 'what it was updating is updated once more, and nobody is asked again');
  assert.deepStrictEqual([loops.goesOn(loops.restOf(two)), loops.cutOn(loops.restOf(two)).state], [two, 'cut'], 'the view of what goes on reads as the one that was cut off did, so it is known again where that is cut off too');
  assert.deepStrictEqual(loops.cutLate(two), { state: 'part', value: 'asked @Claude. Not done: the update of @GuestyCanada @GuestyUSA did not come to its end: the server stopped each time. The next run updates it again' });
  assert.strictEqual(loops.cutLate({ value: 'Under way: updating @GuestyCanada' }).state, 'trouble', 'one that did nothing else did not do its work');
  // an email that had gone out: said by the run at once, and never sent a second time
  const sent = loops.soFar({ asked: ['Claude'], did: ['emailed 7 members of @SuperpowerOfIdeation: We are updating our rules'] });
  assert.deepStrictEqual(sent, { state: 'open', value: 'asked @Claude; emailed 7 members of @SuperpowerOfIdeation: We are updating our rules' });
  assert.strictEqual(loops.restOf(sent), null);
  assert.deepStrictEqual(loops.cutLate(sent), { state: 'part', value: 'asked @Claude; emailed 7 members of @SuperpowerOfIdeation: We are updating our rules. Not done: the server stopped before this run had ended (a deploy or a restart). What it had done is not done a second time' });
  for (const v of [loops.cutLate(sent), loops.cutLate({ state: 'open', value: 'updating @X' })]) assert.ok(!loops.isCut(v) && !loops.isStarted(v) && v.state !== 'open', 'it is how that minute ended');
  assert.deepStrictEqual([loops.isStarted(loops.STARTED), loops.isStarted(sent), loops.isStarted({ value: null })], [true, false, false]);
});

test('a loop is a loop of an app by the app\'s own entity, or by an entity that does the app\'s work in a loop', () => {
  assert.deepStrictEqual(loops.about('tasks'), ['tasks']);
  assert.deepStrictEqual(loops.about('AllModels'), ['AllModels', 'NewModels'], 'All Models names the loop that imports new models by @NewModels');
  assert.deepStrictEqual(loops.about('allmodels'), ['allmodels', 'NewModels'], 'whatever the capitals of the handle asked with');
  assert.deepStrictEqual(loops.about('NewModels'), ['NewModels']);
});

test('every intent that references @Loops is listed: the loops, and those that are none with why', async () => {
  const born = require('../born'), skills = require('../skills'), pub = require('../publish'), entities = require('../entities'), was = [born.idOf, skills.isCore, pub.types, entities.tree]; born.idOf = async () => 9; entities.tree = async () => ({ kids: [{ id: 60, born: 'whenaguestwrites', handle: 'WhenAGuestWrites', name: 'A Guest Writes' }] }); pub.types = async () => ({ kinds: [{ key: 'mentions', types: [{ id: 1 }] }] }); skills.isCore = id => id === 2;
  try {
    const row = (intent, value, creator = 1) => ({ intent, value, hashtag: 'I' + intent, creator, version: 1 });
    const q = async sql => (/SELECT intent_in, entity_in/.test(sql) ? [{ intent_in: 5, entity_in: 60 }] : [row(1, '0 9 * * *'), row(2, ''), row(3, '0 9 * * *', 70), row(4, 'soon'), row(6, require('../named')({ changed: 'ChangedByAnUpdate' }).changed), row(1, '5 5 * * *'), row(5, '')]), ai = { modelsUnder: async ids => ids.filter(id => id === 70).map(id => ({ id })) };      // 70 is a model
    const run = require('./3904406.run')({ q, ai, made: (w, f) => f(), pool: {}, claims: { has: () => false }, stopping: () => false, state: {}, HOME: {}, quiet: String });
    assert.deepStrictEqual((await run.loopNamed()).map(l => [l.intent, l.why]), [[1, ''], [2, 'skill'], [3, 'model'], [4, ''], [6, 'update'], [5, '']]);
    assert.deepStrictEqual((await run.loopLinks()).map(l => [l.intent, !!l.spec]), [[1, true], [4, false], [5, false]]); assert.deepStrictEqual((await run.loopLinks()).find(l => l.intent === 5).starts.map(e => e.handle), ['WhenAGuestWrites'], 'one that waits for no time says what starts it');      // what a run is owed to is a loop alone; one whose times cannot be read is shown as such
  } finally { [born.idOf, skills.isCore, pub.types, entities.tree] = was; }
});

test('how often a new loop runs is chosen by the clock of whoever writes it, kept in UTC, and read back as it was chosen', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '3904406.page.js'), 'utf8'), from = src.indexOf('  function loopSpec('), to = src.indexOf('  const loopShown = '); assert.ok(from > 0 && to > from);
  const { loopSpec, loopSaid } = new Function(src.slice(from, to) + '\nreturn { loopSpec, loopSaid };')(), cron = require('./3904406.cron'), WEST = 480, EAST = -540;      // (Vancouver in winter, Tokyo)
  assert.deepStrictEqual(['daily', 'weekdays', 'weekly', 'monthly', 'hourly'].map(how => loopSpec(how, '09:00', 1, WEST)), ['0 17 * * *', '0 17 * * 1,2,3,4,5', '0 17 * * 1', '0 17 1 * *', '0 * * * *']);
  assert.deepStrictEqual(['daily', 'weekdays', 'weekly', 'monthly'].map(how => loopSpec(how, '20:30', 6, WEST)), ['30 4 * * *', '30 4 * * 2,3,4,5,6', '30 4 * * 0', '59 23 1 * *'], 'the evening here is the next day in UTC');
  assert.deepStrictEqual(['daily', 'weekdays', 'weekly', 'monthly'].map(how => loopSpec(how, '08:15', 0, EAST)), ['15 23 * * *', '15 23 * * 0,1,2,3,4', '15 23 * * 6', '0 0 1 * *'], 'and the morning there the day before');
  for (const off of [WEST, EAST, 0, -330]) for (const how of ['daily', 'weekdays', 'weekly']) for (const time of ['00:05', '09:00', '20:30', '23:59']) for (const day of how === 'weekly' ? [0, 3, 6] : [1]) { const spec = loopSpec(how, time, day, off); assert.ok(cron.parse(spec), spec); assert.deepStrictEqual(loopSaid(spec, off), { how, time, day }, [how, time, day, off].join(' ')); }
  assert.deepStrictEqual([loopSaid('0 17 1 * *', WEST), loopSaid('5 * * * *', 0).how, loopSaid('*/5 * * * *', 0).how, loopSaid('0 9 15 * *', 0).how, loopSaid('0 9 * * 1,3', 0).how], [{ how: 'monthly', time: '09:00', day: 1 }, 'hourly', '', '', ''], 'what the choices do not say is left as it was written');
});
