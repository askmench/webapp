// The proof itself (proof.js): it says so where a site does not follow, and leaves nothing changed. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { ten, proof } = require('./proof');
// a site that has read one thing of Mench: `follows` says whether it reads it again
const one = (follows, more = {}) => { const at = { mench: 'as it was', site: 'as it was', changes: 0 }; const set = v => { at.mench = v; at.changes++; if (follows) setTimeout(() => { at.site = v; }, 5); };
  return Object.assign(at, { what: 'a name', change: async () => { set('changed'); return async () => set('as it was'); }, shows: async on => (at.site === 'changed') === on }, more); };
(async () => {
  assert.strictEqual(ten({}).length, 10); for (const t of ten({})) assert.ok(t.what && typeof t.change === 'function' && typeof t.shows === 'function', t.what);
  const good = one(true), deaf = one(false), refused = one(true, { change: async () => { throw new Error('you may not'); } }), already = one(true, { site: 'changed' }), said = [];
  const r = await proof({}, { all: [good, deaf, refused, already], wait: 60, log: l => said.push(l) });
  assert.deepStrictEqual(r.map(x => x.ok), [true, false, false, false]); assert.ok(/^ok   1 a name: followed after/.test(said[0]) && /^NOT  2 a name: the site did not follow/.test(said[1]), said.join('\n'));
  assert.ok(/you may not/.test(said[2]) && /it is so already/.test(said[3])); assert.strictEqual(already.changes, 0, 'what cannot be told apart is not changed');
  assert.strictEqual(deaf.mench, 'as it was', 'what was not followed is changed back all the same');
  assert.deepStrictEqual((await proof({}, { all: [good, deaf], only: [1], wait: 60 })).map(x => x.n), [1]);
  // A page is told of Mench in more than one place, and the proof finds a menu in whichever it is: here one an app alone names, among signs that end the telling elsewhere. Words and code are
  // written as the site writes them (pageparts.js), so a new way of writing them that the proof cannot read fails here, and not after the push
  const { address, asCode, sent } = require('../pageparts'), [app, other] = ['3897375', '3900164'].map(id => address(id)), codeOf = (id, own) => sent(id, Buffer.from(own ? asCode.own(own) : '')).toString();
  const site = { '/tasks': '<link rel="preload" as="script" href="' + app + '">\n<link rel="preload" as="script" href="' + other + '">\n<script src="/words.js?v=c"></script>', '/words.js?v=c': asCode.every({ words: { tasks: { name: 'Tasks' } }, tree: {}, look: '1' }),
    [app]: codeOf('3897375', { words: { done: { name: 'Done; "so"); ' } }, tree: { taskstatus: { s: [['Todo']] } } }), [other]: codeOf('3900164') }, order = () => ten({ page: async at => site[at] })[2].shows(false);
  assert.strictEqual(await order(), true); site[app] = codeOf('3897375'); await assert.rejects(order(), /no such menu/);
  console.log('proof: 6 tests passed');
})().catch(e => { console.error(e); process.exit(1); });
