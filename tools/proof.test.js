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
  // a page is told of Mench in more than one place, and the proof finds a menu in whichever it is (page/start.js, tell): here one that an app alone names, with signs in it that end the telling elsewhere
  const pages = { '/tasks': '<link href="/app.5.js?v=a-b"><script src="/words.js?v=c"></script><link href="/app.6.js?v=d">', '/words.js?v=c': 'window.MENCH_WORDS = {"words":{"tasks":{"name":"Tasks"}},"tree":{},"look":"1"};\n', '/app.6.js?v=d': "'use strict'; (function () { tell({ no: 1 }); })();",
    '/app.5.js?v=a-b': "'use strict'; tell({\"words\":{\"done\":{\"name\":\"Done; \\\"so\\\"); \"}},\"tree\":{\"taskstatus\":{\"s\":[[\"Todo\"]]}}}); (function () { return ';'; })();" };
  assert.strictEqual(await ten({ page: async at => pages[at] })[2].shows(false), true); pages['/app.5.js?v=a-b'] = "'use strict'; (function () {})();"; await assert.rejects(ten({ page: async at => pages[at] })[2].shows(false), /no such menu/);
  console.log('proof: 6 tests passed');
})().catch(e => { console.error(e); process.exit(1); });
