// Context Store (apps/7694847.js): the rules that need no ledger, what is and is not on the shelf, and that it is wired where it must be.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const C = require('./7694847');
let passed = 0; const tests = [];
const test = (name, fn) => tests.push(async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } });

test('on the ledger: nothing new but the app among the apps, and a description that promises what is built', () => {
  assert.deepStrictEqual(C.SPEC.users, []); assert.ok(C.SPEC.place.some(([l, u]) => l === 'apps' && u === 'ContextStore'));
  for (const [handle, was, now] of C.REWORD) { assert.strictEqual(handle, 'ContextStore'); assert.ok(/agents/.test(was) && !/agents/.test(now), 'agents are not on the shelf yet, so it does not say they are'); }
});
test('a post as the shelf shows it: its name and what it says, without the lines that only reference', () => {
  assert.deepStrictEqual(C.shown('Hosting starter pack\nEverything a new co-host needs.\n@AIPacks\n#GuestReplyTone\n#HouseVoice'), { title: 'Hosting starter pack', about: 'Everything a new co-host needs.' });
  assert.deepStrictEqual(C.shown('Guest reply @tone\n\nAnswer #guests warmly,\nin two paragraphs.\n@AISkills'), { title: 'Guest reply tone', about: 'Answer guests warmly, in two paragraphs.' });
  assert.ok(C.shown('T\n' + 'word '.repeat(400)).about.length <= C.MOST.about); assert.deepStrictEqual(C.shown(''), { title: '', about: '' });
});
test('the shelf\'s order: what most members follow first, then the newest', () => {
  assert.deepStrictEqual(C.ordered([{ id: 1, users: 0 }, { id: 2, users: 3 }, { id: 3, users: 0 }, { id: 4, users: 3 }]).map(x => x.id), [4, 2, 3, 1]);
});
test('what is on the shelf: open packs and skills; never one somebody the member blocked wrote, a pack that holds nothing open, or what cannot be read', async () => {
  class Say extends Error {}
  const asked = [];
  const q = async (sql, args) => { asked.push(sql);
    if (/SELECT min\(u\.id\) AS id/.test(sql)) return [{ born: 'contextstore', id: 12 }];
    if (/FROM mench\.users WHERE id = \$1/.test(sql)) return [{ handle: 'ContextStore', name: 'Context Store', about: 'A shelf.' }];
    if (/FROM mench\.posts p JOIN mench\.users u ON u\.id = p\.creator\s+WHERE EXISTS/.test(sql)) return args[0] === 70 ? [{ id: 1, hashtag: 'PackA', body: 'Pack A\nFor hosts.', creator: 6, handle: 'bea', name: 'Bea', users: 2, saved: true }, { id: 2, hashtag: 'PackEmpty', body: 'Pack empty', creator: 6, handle: 'bea', name: 'Bea', users: 9, saved: false }, { id: 3, hashtag: 'PackBlocked', body: 'Pack of a blocked member', creator: 9, handle: 'zed', name: 'Zed', users: 5, saved: false }]
      : [{ id: 4, hashtag: 'SkillA', body: 'Skill A\nDo it well.\n@AISkills', creator: 5, handle: 'ann', name: 'Ann', users: 0, saved: false }, { id: 5, hashtag: 'SkillB', body: 'Skill B\nAnother.', creator: 6, handle: 'bea', name: 'Bea', users: 1, saved: false }];
    if (/GROUP BY n\.post_in/.test(sql)) return [{ pack: 1, posts: 3, chars: 400 }, { pack: 3, posts: 2, chars: 100 }];
    return [];
  };
  const ai = { readAs: async row => row.body, brief: { kinds: async () => ({ skills: { id: 71, handle: 'AISkills', name: 'AI Skills' } }), packUser: async () => ({ id: 70, handle: 'AIPacks', name: 'AI Packs' }) } };
  const pub = { Say, types: async () => ({ byId: new Map([[32247, { sign: '#', prefix: '=' }]]) }) };
  const k = C({ q, pub, ai, social: { hidden: async () => new Set([9]) }, LIMITS: [27984] }), d = await k.page(null, { id: 5 });
  assert.deepStrictEqual(d.shelf.map(x => [x.post, x.kind, x.users, x.holds, x.mine, x.saved]), [['PackA', 'pack', 2, 3, false, true], ['SkillB', 'skill', 1, 1, false, false], ['SkillA', 'skill', 0, 1, true, false]]);
  assert.strictEqual(d.shelf[0].tokens, 100); assert.strictEqual(d.following, 1); assert.strictEqual(d.mark, '=#');
  assert.ok(d.shelf.find(x => x.post === 'SkillB').copy.startsWith('Skill B') && d.shelf.find(x => x.post === 'SkillA').copy === '', 'a skill of somebody else carries its words for a copy; one\'s own needs none');
  const shelfSql = asked.find(s => /WHERE EXISTS \(SELECT 1 FROM mench\.links k/.test(s));
  assert.ok(/NOT EXISTS \(SELECT 1 FROM mench\.links x WHERE x\.post_in = p\.id AND x\.type = ANY\(\$4::bigint\[\]\) AND x\.post_out IS NULL\)/.test(shelfSql), 'a post with a limit on it is never on the shelf');
  assert.ok(/NOT EXISTS \(SELECT 1 FROM mench\.links c WHERE c\.post_in = p\.id AND c\.type = \$6 AND c\.post_out IS NOT NULL\)/.test(shelfSql), 'a copy of another post is not on the shelf: the original is');
  assert.ok(/coalesce\(k\.value, ''\) = ''/.test(shelfSql), 'an answer that only says it was told a skill is no skill');
  await assert.rejects(k.page(null, { id: 5, viaKey: true }), Say); await assert.rejects(k.page(null, null), Say);
});
test('it is wired where it must be, and writes nothing', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), server = read('server.js'), own = read('apps/7694847.js'), page = read('apps/7694847.page.js');
  assert.ok(!/mench\.append|writeOne|aside\(|pool\b/.test(own), 'the store reads, and nothing else');
  assert.ok(/name === 'contextstore' \? \(!me \|\| me\.viaKey \? \{ signin: true \}/.test(server) && /\['ContextBeingBuilt', \[[^\]]*'ContextStore'[^\]]*\], 'Shervin'\]/.test(server));
  assert.ok(/post\('\/api\/act', \{ verb: 'save', post: x\.post, on: !x\.saved \}\)/.test(page) && /post\('\/api\/packs\/copy', \{ post: x\.post \}\)/.test(page), 'following and copying are the presses the ledger already had');
  assert.ok(/if \(!\(await sure\(/.test(page), 'copying a pack is asked first');
  assert.ok(JSON.parse(read('page/order.json')).includes('apps/7694847.page.js') && /contextstore: 'ContextStore'/.test(read('page/start.js')));
});
(async () => { for (const t of tests) await t(); if (!process.exitCode) console.log('store: ' + passed + ' tests passed'); })();
