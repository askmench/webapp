// The rules and the ways of working, printed from mench.com one by one (tools/guide.js). Run: node tools/guide.test.js      What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { parts, TREES } = require('./guide');
const tree = `# Build Mench by the rules

Before anything is changed.

#BuildMench @Skills @MENCH

## Keep it small

Before code is written.

As small as it can be.
#fff is a color, and no hashtag of its own line

#KeepItSmall @Skills @MENCH

### Test it

Run npm test.

#TestIt @Skills

## Say it once

#SayItOnce

Each entity named here has a text of its own at https://mench.com/@Handle.md.
`;
const p = parts(tree);
assert.deepStrictEqual(Object.keys(p), ['BuildMench', 'KeepItSmall', 'TestIt', 'SayItOnce']);
assert.ok(p.BuildMench.includes('# Say it once') && p.BuildMench.startsWith('# Build Mench by the rules\n'), 'the first holds all of them');
assert.ok(p.KeepItSmall.startsWith('# Keep it small\n') && p.KeepItSmall.includes('\n## Test it\n') && !p.KeepItSmall.includes('Say it once'), 'each with what stands under it, and nothing beside it');
assert.strictEqual(p.TestIt, '# Test it\n\nRun npm test.\n\n#TestIt @Skills\n'); assert.deepStrictEqual(parts('no heading at all'), {});
assert.ok(TREES.includes('BuildMenchByTheseRules') && require('fs').readFileSync(require('path').join(__dirname, '..', 'AGENTS.md'), 'utf8').includes('https://mench.com/DoEachThingTheWayItIsDoneHere'), 'the guide says where they stand');
console.log('guide: all passed');
