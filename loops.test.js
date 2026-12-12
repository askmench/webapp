// node loops.test.js: what a run of a loop came to, as the value of its view, and how a view is read back
'use strict';
const assert = require('assert'), test = require('node:test');
const loops = require('./loops');
const told = more => ({ state: 'done', made: 0, changed: 0, gone: 0, posts: 0, chains: 0, failed: 0, bad: [], ...more });

test('a run that looked and found nothing is a blank view', () => {
  const sync = loops.outcome({ synced: [{ handle: 'GuestyCanada', started: true, told: told() }, { handle: 'GuestyUSA', started: true, told: told() }] });
  assert.deepStrictEqual([sync.state, sync.value], ['none', null]);
  const scout = loops.outcome({ scouted: { found: [], trouble: [] } });
  assert.deepStrictEqual([scout.state, scout.value], ['none', null]);
  assert.strictEqual(loops.read(null).state, 'none');
  assert.strictEqual(loops.read('  ').state, 'none');
});

test('a run that added or changed something says what, and reads back as found', () => {
  const o = loops.outcome({ synced: [{ handle: 'GuestyCanada', started: true, told: told({ made: 3, changed: 1, posts: 2 }) }, { handle: 'GuestyUSA', started: true, told: told() }] });
  assert.strictEqual(o.state, 'found');
  assert.strictEqual(o.value, '@GuestyCanada: 3 new, 1 changed, 2 messages');
  assert.strictEqual(loops.read(o.value).state, 'found');
  const asked = loops.outcome({ asked: ['Claude', 'ChatGPT'] });
  assert.deepStrictEqual([asked.state, asked.value], ['found', 'asked @Claude @ChatGPT']);
  const scout = loops.outcome({ scouted: { found: ['added @GPT63Astra (gpt-6.3-astra)'], trouble: [] } });
  assert.deepStrictEqual([scout.state, scout.value], ['found', 'added @GPT63Astra (gpt-6.3-astra)']);
  const sent = loops.outcome({ synced: [{ handle: 'GuestyUSA', started: true, sent: 1, told: told() }] });
  assert.strictEqual(sent.value, '@GuestyUSA: 1 change sent');
  assert.strictEqual(loops.outcome({ synced: [{ handle: 'GuestyUSA', started: true, told: told({ chains: 14 }) }] }).value, '@GuestyUSA: 14 chains written');
});

test('what a source no longer lists is counted on every run and written by none: it is not a change', () => {
  const o = loops.outcome({ synced: [{ handle: 'StubAll', started: true, told: told({ gone: 8481 }) }] });
  assert.deepStrictEqual([o.state, o.value], ['none', null]);
});

test('a run that could not do its work says why, and is never read as nothing new', () => {
  const nobody = loops.outcome({});
  assert.strictEqual(nobody.state, 'trouble');
  assert.ok(nobody.value.startsWith('Not done: nobody was asked: no AI app'), nobody.value);
  assert.deepStrictEqual([loops.read(nobody.value).state, loops.read(nobody.value).said.slice(0, 16)], ['trouble', 'nobody was asked']);
  assert.ok(/one of its writer's own rules/.test(loops.outcome({ stopped: true }).value));
  const why = loops.outcome({ why: 'it could not be run' });
  assert.deepStrictEqual([why.state, why.value], ['trouble', 'Not done: it could not be run']);
  const held = loops.outcome({ synced: [{ handle: 'GuestyCanada', started: false, said: '@GuestyCanada was not updated: it has no company yet' }] });
  assert.deepStrictEqual([held.state, held.value], ['trouble', 'Not done: @GuestyCanada was not updated: it has no company yet']);
  const failed = loops.outcome({ synced: [{ handle: 'GuestyCanada', started: true, told: told({ state: 'failed', error: 'The import stopped on an error' }) }] });
  assert.deepStrictEqual([failed.state, failed.value], ['trouble', 'Not done: @GuestyCanada failed (The import stopped on an error)']);
  const lost = loops.outcome({ synced: [{ handle: 'GuestyCanada', started: true, lost: true }] });
  assert.deepStrictEqual([lost.state, lost.value], ['trouble', 'Not done: @GuestyCanada did not say how its update ended']);
});

test('a run that added something and also met trouble says both, and counts as found', () => {
  const o = loops.outcome({ asked: ['Claude'], synced: [{ handle: 'GuestyCanada', started: true, told: told({ made: 2, failed: 1, bad: ['Reservations'] }) }] });
  assert.strictEqual(o.state, 'found');
  assert.strictEqual(o.value, 'asked @Claude; @GuestyCanada: 2 new. Not done: @GuestyCanada was updated in part, 1 not written, not finished: Reservations');
  assert.strictEqual(loops.read(o.value).state, 'found');
});

test('a run that takes time is under way until every connection has said how it ended', () => {
  const run = { synced: [{ handle: 'GuestyCanada', started: true }, { handle: 'GuestyUSA', started: true }] };
  const first = loops.outcome(run);
  assert.deepStrictEqual([first.state, first.value], ['open', 'Under way: updating @GuestyCanada @GuestyUSA']);
  assert.deepStrictEqual([loops.read(first.value).state, loops.read(first.value).said], ['open', 'updating @GuestyCanada @GuestyUSA']);
  run.synced[0].told = told({ changed: 4 });
  assert.strictEqual(loops.outcome(run).value, 'Under way: @GuestyCanada: 4 changed; updating @GuestyUSA');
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
  assert.strictEqual(r('nobody was asked: no AI app this post references is connected').state, 'trouble');
  assert.strictEqual(r('updating @GuestyCanada; updating @GuestyUSA').state, 'none');
  assert.strictEqual(r('@GuestyCanada updated: 0 new, 0 changed, 4 chains, 61 requests').state, 'none');
  assert.strictEqual(r('@GuestyCanada updated: 2 new, 0 changed, 9 chains, 61 requests').state, 'found');
  assert.strictEqual(r('@GuestyCanada failed: 0 new, 0 changed, 0 chains, 3 requests').state, 'trouble');
  assert.strictEqual(r('@GuestyCanada was not updated: it is being brought in right now; updating @GuestyUSA').state, 'trouble');
  assert.strictEqual(r('asked @Claude').state, 'found');
});

test('a tally of the views that say anything', () => {
  assert.deepStrictEqual(loops.tally(['asked @Claude', 'Not done: it could not be run', 'Under way: updating @X', '@X: 1 new', 'no new model at @ChatGPT']), { found: 2, trouble: 1, open: 1, none: 1 });
});
