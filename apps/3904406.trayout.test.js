// What the nightly check of the code takes out of the tray (3904406.trayout.js): the lines Mench holds by now, and no other. With MENCH_TEST_PG, the name of a scratch database, asked of a Mench as a start asks it.
// Run: node --test apps/3904406.trayout.test.js . What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const make = require('./3904406.trayout'), { linesOf, onLine, without, load, sumOf } = make;

const needs = name => 'req' + "uire('./" + name + "')";                // (written so that nobody takes it for a file this test asks for)
const TRAY = `'use strict';
const ID = ${needs('ids')};
module.exports = {
  by: ${needs('born')}.OWNER,
  /** @type {any[]} */ entities: [
    // numbers of one app
    { handle: 'A', name: 'A', cover: 'x', under: [['List', 1, '5']] },
    { handle: 'B', name: 'B', cover: 'x' },
    // a list of its own
    { handle: 'C', name: 'C', cover: 'x', named: 'A' },
    { handle: 'New', name: 'New', cover: 'x' },
    // two lines of a comment
    // that say one thing
    { handle: 'D', name: 'D', cover: 'x', under: [[ID.ENTITY]] },
  ],
  /** @type {any[][]} */ links: [
    ['List', 'A', 2], ['List', 'B', 3],
    ['List', 'D', 4],      // (with a word behind it)
  ],
  /** @type {any[][]} */ moved: [
    ['List', 'A', 1, 1, '6'],
  ],
  /** @type {any[]} */ changes: [
    { handle: 'A', was: 'a', now: 'b' },
    { intent: 'About', was: 'a', now: 'b' },
    { intent: 'About', to: 'Other' },
    { handle: 'Long', was: 'a',
      now: 'b' },
  ],
  waits: { X: 'somebody' },
  /** @type {any[]} */ intents: [
    { key: 'K', title: 't', words: 'w' },
  ],
};
`;
// a Mench that holds every handle but those in `lacks`, and every place but where `noPlace` says so; the server started with everything but @New
function world({ lacks = [], noPlace = false, saysAnew = 0, text = TRAY } = {}) {
  const raw = load(text), asked = []; raw.entities = raw.entities.filter(u => u.handle !== 'New');
  const born = { idsOf: async (q, hs) => Object.fromEntries(hs.map(h => [String(h).toLowerCase(), lacks.includes(h) ? 0 : 7])), intentsOf: async (q, tags) => new Map(tags.filter(t => !lacks.includes(t)).map(t => [String(t).toLowerCase(), 9])) };
  const it = make({ q: async () => (noPlace ? [] : [{ id: 1 }]), born, own: async () => ({ raw, laid: raw }), lays: async what => { asked.push(what); return lacks.some(h => JSON.stringify(what).includes("'" + h + "'") || JSON.stringify(what).includes('"' + h + '"')) ? { missing: true } : {}; }, says: async () => saysAnew });
  return { it, asked, raw };
}

test('a line of the tray is what it lays by itself, in the part it stands in: a comment, a closing line and a part of something longer lay nothing', () => {
  assert.deepStrictEqual([onLine("    { handle: 'A', under: [[ID.ENTITY, 2]] },"), onLine("    ['L', 'A', 2], ['L', 'B'],      // (why)"), onLine('    // only words'), onLine(''), onLine("    { handle: 'Long', was: 'a',"), onLine("      now: 'b' },"), onLine('    process.exit(),')], [[{ handle: 'A', under: [[require('../ids').ENTITY, 2]] }], [['L', 'A', 2], ['L', 'B']], null, null, null, null, null]);
  const lines = linesOf(TRAY), of = part => lines.filter(l => l.part === part), count = part => [of(part).filter(l => l.lays).length, of(part).filter(l => l.note).length];
  assert.deepStrictEqual([count('entities'), count('links'), count('moved'), count('changes'), count('intents'), of('waits').length, lines.find(l => /Long/.test(l.text)).lays], [[5, 4], [2, 0], [1, 0], [3, 0], [0, 0], 0, null], 'what is laid whole, and what waits for somebody, is no part it reads');
});

test('what Mench holds leaves the tray line by line, with the comment that had nothing else under it, and the rest stays as it is written', async () => {
  const { it } = world(), r = await it.emptied(TRAY), left = load(r.words);
  assert.deepStrictEqual([r.out, r.names, r.lost, r.why], [8, ['A', 'B', 'D', 'List under A', 'List under B', 'List under D', 'List under A', 'A', 'About'], [], undefined]);
  assert.deepStrictEqual([left.entities.map(u => u.handle), left.links, left.moved, left.changes, left.waits, left.intents.length, left.by], [['C', 'New'], [], [], [{ intent: 'About', to: 'Other' }, { handle: 'Long', was: 'a', now: 'b' }], { X: 'somebody' }, 1, load(TRAY).by], 'one named after another, one the server did not start with, a new hashtag and what runs over two lines stay');
  assert.ok(!/numbers of one app|two lines of a comment|that say one thing/.test(r.words) && /a list of its own/.test(r.words), 'a comment goes with the last line under it, whole');
  assert.strictEqual(r.words, TRAY.split('\n').filter(l => !/handle: '[ABD]'|numbers of one app|two lines|say one thing|\['List'|handle: 'A', was|intent: 'About', was/.test(l)).join('\n'), 'and not a letter of any other line changes');
});

test('a line stays where Mench lacks one thing on it, or a place it was given, and is said as laid and not arrived', async () => {
  const lacking = await world({ lacks: ['B'] }).it.emptied(TRAY), left = load(lacking.words);
  assert.deepStrictEqual([lacking.out, left.entities.map(u => u.handle), left.links, lacking.lost], [6, ['B', 'C', 'New'], [['List', 'A', 2], ['List', 'B', 3]], ['B', 'List under B']], 'the link beside it on the same line stays with it'); assert.ok(/numbers of one app/.test(lacking.words));
  const unplaced = await world({ noPlace: true }).it.emptied(TRAY); assert.deepStrictEqual([load(unplaced.words).entities.map(u => u.handle), unplaced.lost], [['A', 'C', 'New', 'D'], ['A', 'D']], 'one that stands under nothing it was laid under, though Mench has its name');
  const unsaid = await world({ saysAnew: 1 }).it.emptied(TRAY); assert.deepStrictEqual([load(unsaid.words).changes.map(c => c.intent || c.handle), unsaid.lost], [['About', 'About', 'Long'], ['About']], 'words of an intent that would still be said anew');
  assert.deepStrictEqual((({ words, out }) => [words, out])(await world({ lacks: ['A', 'B', 'D', 'List', 'About'] }).it.emptied(TRAY)), ['', 0], 'and where nothing goes, nothing is written');
});

test('no more lines go at once than Mench says, and what is left still reads as the tray less those', async () => {
  const many = 'module.exports = {\n  /** @type {any[]} */ entities: [\n' + Array.from({ length: 70 }, (x, i) => `    { handle: 'N${i}', name: 'n', cover: 'x' },`).join('\n') + '\n  ],\n};\n', r = await world({ text: many }).it.emptied(many);
  assert.deepStrictEqual([r.out, load(r.words).entities.map(u => u.handle)], [60, Array.from({ length: 10 }, (x, i) => 'N' + (60 + i))]);
  assert.strictEqual(without(linesOf(TRAY), new Set()), TRAY); assert.strictEqual(load('module.exports = {'), null);
});

test('a tray that takes lines from a file beside it is held to its own lines, a line that stands twice goes once for each time it is taken, and the tray of this repository reads', async () => {
  const beside = `const more = ${needs('apps/1.tray.json')};\nmodule.exports = {\n  /** @type {any[]} */ entities: [\n    { handle: 'A', name: 'A', cover: 'x' },\n    ...more.entities,\n    { handle: 'B', name: 'B', cover: 'x' },\n  ],\n  /** @type {any[][]} */ links: [\n    ...more.links,\n    ['L', 'A', 1],\n    ['L', 'A', 1],\n  ],\n  first: more.first,\n};\n`;
  assert.deepStrictEqual(load(beside), { entities: [{ handle: 'A', name: 'A', cover: 'x' }, { handle: 'B', name: 'B', cover: 'x' }], links: [['L', 'A', 1], ['L', 'A', 1]] }, 'what the other file lays is nothing here');
  const r = await world({ text: beside }).it.emptied(beside), left = load(r.words); assert.deepStrictEqual([r.out, r.why, left.entities, left.links], [4, undefined, [], []]); assert.match(r.words, /\.\.\.more\.entities,\n/, 'and the line that takes them stays');
  const once = await world({ text: beside, lacks: ['B'] }).it.emptied(beside); assert.deepStrictEqual([once.out, load(once.words).entities.map(u => u.handle)], [3, ['B']]);
  assert.deepStrictEqual([make.less([1, 2, 1, 3], [1]), make.less([1, 2, 1], [1, 1, 4])], [[2, 1, 3], [2]]);
  const ours = fs.readFileSync(path.join(__dirname, '..', 'tray.js'), 'utf8'), tray = load(ours); assert.ok(tray && Array.isArray(tray.entities) && Array.isArray(tray.changes), 'however the tray is put together, the check can read it: or it takes nothing out, night after night');
  const lines = linesOf(ours), some = new Set(lines.map((l, i) => (l.lays ? i : -1)).filter(i => i >= 0).slice(0, 5)), went = part => [...some].filter(n => lines[n].part === part).flatMap(n => lines[n].lays), after = load(without(lines, some));
  if (some.size) for (const part of make.PARTS) assert.deepStrictEqual(after[part], make.less(tray[part] || [], went(part)), part + ': what is left of it is the tray less the lines that went');
});

test('which lines it holds is said by their sums alone, and kept for the next who asks', async () => {
  const { it, asked, raw } = world({ lacks: ['B'] }), first = it.held(), r = await first, n = asked.length;
  assert.deepStrictEqual(r, { ok: true, held: [sumOf('entities', raw.entities[0]), sumOf('entities', raw.entities[3]), sumOf('links', raw.links[0]), sumOf('links', raw.links[2]), sumOf('moved', raw.moved[0]), sumOf('changes', raw.changes[0]), sumOf('changes', raw.changes[1]), sumOf('changes', raw.changes[3])] });
  assert.strictEqual(it.held(), first); await it.held(); assert.strictEqual(asked.length, n); assert.ok(!JSON.stringify(r).includes('List'));
});

if (process.env.MENCH_TEST_PG) test('on a Mench: asked as a start asks it, and nothing is written by asking', async () => {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (sql, args) => (await pool.query(sql, args)).rows, born = require('../born'), registry = require('../registry'), ID = require('../ids');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); require('../memory').forget();
    const text = `module.exports = {\n  /** @type {any[]} */ entities: [\n    { handle: 'TrayList', name: 'A list', cover: 'far fa-list' },\n    { handle: 'TrayOne', name: 'One', cover: 'far fa-hashtag', under: [['TrayList', 1, '5']] },\n    { handle: 'TrayTwo', name: 'Two', cover: 'far fa-hashtag', under: [['TrayNowhere', 1]] },\n    { handle: 'TrayLater', name: 'Later', cover: 'far fa-hashtag' },\n  ],\n  /** @type {any[][]} */ links: [\n    ['TrayList', 'TrayTwo', 2],\n  ],\n  /** @type {any[][]} */ moved: [\n    ['TrayList', 'TrayOne', 1, 1, '6'],\n  ],\n  /** @type {any[]} */ changes: [\n    { handle: 'TrayOne', was: 'One', now: 'One of them' },\n  ],\n};\n`;
    const raw = load(text), lay = (what, more = {}) => registry.write(pool, { domain: ID.ENTITY, creator: ID.ENTITY, by: '', ...what, ...more }), count = async () => Number((await q('SELECT count(*) AS n FROM mench.interactions'))[0].n);
    const it = make({ q, born, own: async () => ({ raw, laid: raw }), lays: what => lay(what, { dry: true }), says: async () => 0 });
    // the server starts with all of it but the last entity, the link and the two changes: those are laid later
    await lay({ entities: raw.entities.slice(0, 3) }); born.forget(); const before = await count(), a = await it.emptied(text);
    assert.deepStrictEqual([a.out, load(a.words).entities.map(u => u.handle), a.lost.sort(), await count()], [2, ['TrayTwo', 'TrayLater'], ['TrayLater', 'TrayList under TrayOne', 'TrayList under TrayTwo', 'TrayOne', 'TrayTwo'].sort(), before], 'the entity that never got its place stays, and so does what is not laid yet');
    await lay({ entities: raw.entities, links: raw.links, moved: raw.moved, changes: raw.changes }); born.forget(); const then = await count(), b = await it.emptied(text);
    assert.deepStrictEqual([b.out, load(b.words), b.lost, await count()], [6, { entities: [raw.entities[2]], links: [], moved: [], changes: [] }, ['TrayTwo'], then]);
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
});
