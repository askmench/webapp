// Tests for apps/3900164.builds.js: a connector somebody approved, built. Run: node apps/3900164.builds.test.js
// Mench, Claude Code and the branch it pushes to are stood in for by what each of them would say.
'use strict';
const assert = require('assert'), test = require('node:test'), fs = require('fs'), path = require('path');
const Said = require('./3900164.said'), M = require('./3900164.pmsmodel'), Builds = require('./3900164.builds'), { look } = require('../tools/connector');
require('../skills').stub();      // once each file has said which skills it reads
const low = s => String(s).toLowerCase(), EXAMPLE = fs.readFileSync(path.join(__dirname, '../docs/connector.md'), 'utf8').trim();
const OPEN = 'See what the city says\n\n@ConnectorSpeaksTo @Two\n@ConnectorAddress https://data.city.org\n@ConnectorList @Listings /rows\n@ConnectorRowID id\n@PMSCity city';
/** a world: apps approved, what is on a branch, whether Claude Code is connected and takes what it is sent */
function world(more = {}) {
  const w = { now: Date.parse('2027-01-05T10:00:00Z'), standing: new Map(), approved: [{ id: 1, handle: 'One', born: 'One', name: 'One', about: '' }, { id: 2, handle: 'Two', born: 'Two', name: 'Two', about: '' }], branches: {}, fired: [], asked: [], published: [], told: [], over: [], begun: 0, ready: true, counts: true, picks: null, ...more };
  const mine = (app, n) => Object.hasOwn(Said.PARTS, low(n)) || !!M.keyBorn(n) || !!Said.kindOf(low(n)) || low(n) === low(app.handle) || /^pmsapikey$/i.test(n);
  w.builds = Builds({ standing: async () => w.standing, approved: async () => w.approved, today: async () => w.begun, ready: async () => w.ready, now: () => w.now,
    put: async (app, state, lines, was, since) => { if (lines.length > 1 && state === 'building') w.begun++; const b = { app, state, lines, since: since || (was && was.since) || w.now, link: 1 }; w.standing.set(app.id, b); return b; }, drop: async b => { w.standing.delete(b.app.id); },
    fire: async text => { if (w.refuses) throw new Error(w.refuses); w.fired.push(text); return { watch: 'https://claude.ai/code/session_' + w.fired.length }; }, read: async b => { if (w.unread) throw new Error('GitHub answered 503'); return w.branches[b] || ''; }, page: b => 'https://github.com/x/y/blob/' + b,
    take: async (text, app) => { const d = Said.read(text, n => (mine(app, n) ? { id: low(n) === low(app.handle) ? app.id : 9, born: low(n) } : null)); return { text, d, wrong: [...d.wrong, ...Builds.strays(text, n => mine(app, n))], hosts: d.address ? Said.hostsOf(d) : [] }; },
    words: async () => ({ need: '', parts: [], kinds: [], fields: [], keys: [], examples: [] }), publish: async text => { if (w.shut) throw new Error(w.shut); w.published.push(text); return 'Tag' + w.published.length; }, counts: async () => w.counts,
    ask: async x => { w.asked.push(x); return 'Task' + w.asked.length; }, picked: async () => w.picks, over: async app => { w.over.push(app.id); w.approved = w.approved.filter(a => a.id !== app.id); }, built: async (app, tag) => { w.told.push(app.handle + ' ' + tag); } });
  w.stand = id => (w.standing.get(id) || {}).state || ''; w.branch = id => w.standing.get(id).lines[0]; return w;
}

test('the oldest approval is built first, and one at a time', async () => {
  const w = world(); await w.builds.turn(); assert.deepStrictEqual([w.stand(1), w.stand(2), w.fired.length], ['building', '', 1]); assert.match(w.branch(1), /^claude\/connector-one-[a-z0-9]+$/); assert.strictEqual(w.standing.get(1).lines[1], 'https://claude.ai/code/session_1');
  assert.strictEqual(await w.builds.turn(), ''); assert.strictEqual(w.fired.length, 1);
});
test('one that sends a key waits for a yes, and is what its app is asked by from then on', async () => {
  const w = world({ approved: [{ id: 1, handle: 'HomeBook', born: 'HomeBook', name: 'HomeBook', about: '' }] }); await w.builds.turn(); w.branches[w.branch(1)] = EXAMPLE + '\n'; const b = w.branch(1); await w.builds.turn();
  assert.deepStrictEqual([w.stand(1), w.published.length, w.asked.length], ['look', 0, 1]); const [q] = w.asked; assert.strictEqual(q.options.length, 2); assert.ok(q.says[0].includes('api.homebook.com'), 'where its key goes is said first'); assert.ok(q.says.some(s => s.endsWith('/blob/' + b)), 'and where the whole text is');
  assert.strictEqual(await w.builds.decide({ id: 7 }, 'Another'), null); w.picks = null; assert.strictEqual(await w.builds.decide({ id: 7 }, 'Task1'), null, 'somebody who chose neither'); w.picks = true;
  assert.deepStrictEqual((await w.builds.decide({ id: 7 }, '#task1')).decision, 'used'); assert.deepStrictEqual([w.published, w.stand(1), w.told, w.over], [[EXAMPLE], '', ['HomeBook Tag1'], [1]]);
});
test('a no keeps it from being used, and from being built again by itself', async () => {
  const w = world({ approved: [{ id: 1, handle: 'HomeBook', born: 'HomeBook', name: 'HomeBook', about: '' }], picks: false }); await w.builds.turn(); w.branches[w.branch(1)] = EXAMPLE; await w.builds.turn();
  assert.strictEqual((await w.builds.decide({ id: 7 }, 'Task1')).decision, 'left'); assert.deepStrictEqual([w.stand(1), w.published.length], ['failed', 0]); await w.builds.turn(); assert.strictEqual(w.fired.length, 1);
});
test('one that is open to everyone, and tells nothing of ours, asks nobody', async () => {
  const w = world(); w.approved.shift(); await w.builds.turn(); w.branches[w.branch(2)] = OPEN; await w.builds.turn(); assert.deepStrictEqual([w.published, w.asked.length, w.told], [[OPEN], 0, ['Two Tag1']]);
  assert.strictEqual(Builds.asksFor(look(OPEN).d), false); assert.strictEqual(Builds.asksFor(look(OPEN.replace('@ConnectorRowID id', '@ConnectorFinds @PMSBookingLicenseNumber number')).d), true, 'one that is asked about our numbers is looked at');
});
test('why it could not be built is asked about once: again, or left', async () => {
  for (const [text, says] of [['Its maker lets in only programs it knows, @Shervin.', /lets in only programs it knows/], [EXAMPLE, /cannot work/], [OPEN.replace('@Two', '@One') + '\n@Somebody', /Somebody/], ['x'.repeat(9000), /./]]) {
    const w = world(); await w.builds.turn(); w.branches[w.branch(1)] = text; await w.builds.turn(); assert.deepStrictEqual([w.stand(1), w.stand(2), w.asked.length, w.published.length], ['failed', 'building', 1, 0]); assert.match(w.asked[0].says[0], says); assert.ok(!/@[A-Za-z]/.test(w.asked[0].says[0]), 'nothing in it is a reference');
    w.picks = true; assert.strictEqual((await w.builds.decide({ id: 7 }, 'Task1')).decision, 'again'); assert.strictEqual(w.stand(1), '');
  }
});
test('what nobody pushed in time is given up, and a branch that cannot be read is no reason to', async () => {
  const w = world({ unread: true }); await w.builds.turn(); w.now += 60000; assert.strictEqual(await w.builds.turn(), ''); assert.strictEqual(w.stand(1), 'building'); w.now += 91 * 60000; await w.builds.turn(); assert.strictEqual(w.stand(1), 'failed');
});
test('what cannot be published, or would not be used, is said and not tried for ever', async () => {
  for (const more of [{ shut: 'too long' }, { counts: false }]) { const w = world(more); w.approved.shift(); await w.builds.turn(); w.branches[w.branch(2)] = OPEN; await w.builds.turn(); assert.deepStrictEqual([w.stand(2), w.asked.length, w.told.length, w.over.length], ['failed', 1, 0, 0]); await w.builds.turn(); assert.strictEqual(w.fired.length, 1); }
});
test('nothing is begun without Claude Code, past what a day holds, or right after it did not take one', async () => {
  const none = world({ ready: false }); await none.builds.turn(); assert.deepStrictEqual([none.fired.length, none.standing.size], [0, 0]); const full = world({ begun: 3 }); await full.builds.turn(); assert.strictEqual(full.fired.length, 0);
  const w = world({ refuses: 'asked too often' }); assert.match(await w.builds.turn(), /asked too often/); assert.strictEqual(w.standing.size, 0); w.refuses = ''; w.now += 60000; await w.builds.turn(); assert.strictEqual(w.fired.length, 0); w.now += 3600000; await w.builds.turn(); assert.strictEqual(w.fired.length, 1);
});
test('the example a run is shown can work, names every kind of line it should know, and is no real app', () => {
  const { d, wrong } = look(EXAMPLE); assert.deepStrictEqual(wrong, []); assert.deepStrictEqual([d.lists.map(l => l.kind), d.lookups.length, d.steps.length, d.minute], [['Listings', 'Guests', 'Reservations'], 1, 2, 60]); assert.deepStrictEqual(d.lists[2].ties.map(t => t.kind), ['Listings', 'Guests']); assert.ok(EXAMPLE.length < Builds.LONGEST);
  assert.deepStrictEqual(look(EXAMPLE + '\n@Shervin').wrong.length, 1); assert.deepStrictEqual(look('It cannot be done.').d.lists, []);
});
