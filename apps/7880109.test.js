// The locked copy of Mench, every night (apps/7880109.js), and the way back (tools/restore.js). Run: node apps/7880109.test.js
// What Mench is: https://mench.com/about. MENCH_TEST_PG names a scratch database: a Mench is written there, copied, changed, copied again and brought back.
'use strict';
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const copies = require('./7880109'), siteKey = require('../sitekey'), restore = require('../tools/restore'), { compare } = require('../db/measure'), FAR = copies.SIZE * 80 + 7;
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } };
const keysOf = () => siteKey.open({ given: crypto.randomBytes(32).toString('base64') });
const shelf = () => { const files = new Map(); return { files, on: () => true, put: async (n, b) => { files.set(n, Buffer.from(b)); }, get: async n => files.get(n) || null, size: async n => files.has(n) ? files.get(n).length : -1, drop: async n => { files.delete(n); } }; };

(async () => {
  await test('a file opens under its own name with its own key, and in no other way', async () => {
    const k = await keysOf(), other = await keysOf(), text = Buffer.from('[1,"é\\n😀"]\n[2,null]'), file = await copies.lock(k, 'blocks/00000-a', text);
    assert.ok((await copies.unlock(k, 'blocks/00000-a', file)).equals(text)); assert.ok(!file.includes('null'));
    await assert.rejects(copies.unlock(other, 'blocks/00000-a', file), /does not open/); await assert.rejects(copies.unlock(k, 'blocks/00001-a', file), /does not open/);
    const bent = Buffer.from(file); bent[bent.length - 1] ^= 1; await assert.rejects(copies.unlock(k, 'blocks/00000-a', bent), /does not open/); await assert.rejects(copies.unlock(k, 'last', Buffer.from('hello')), /no copy/);
    assert.notStrictEqual(copies.folder(k), copies.folder(other)); assert.match(copies.folder(k), /^copies\/[0-9a-f]{32}\/$/);
  });
  await test('a night begins at ten in the morning, UTC', () => { assert.strictEqual(copies.nightOf(Date.UTC(2026, 11, 26, 9, 59)), '2026-12-25'); assert.strictEqual(copies.nightOf(Date.UTC(2026, 11, 26, 10, 0)), '2026-12-26'); });
  await test('where a site keeps no files nothing is copied', async () => { const c = copies({ pool: null, store: { on: () => false }, keys: keysOf }); assert.strictEqual(await c.turn(), ''); assert.strictEqual(await c.last(), null); });

  if (process.env.MENCH_TEST_PG) await test('a Mench is copied, a night costs what changed, and any night comes back as it was', async () => {
    const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows, k = await keysOf(), store = shelf();
    try {
      const begin = async () => { await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); }; await begin();
      const by = Number((await q(`SELECT mench.append(12274, 12274, 12274, p_value => $1) AS id`, ['@Ann\n🌍\nAnn "the first"\nTwo\\lines\n\tand a tab']))[0].id);
      await q(`SELECT mench.append($1, $1, 4230, p_entity_in => 12274, p_entity_out => $1, p_num => 9223372036854775807, p_value => '')`, [by]);
      await q(`SELECT mench.append($1, $1, 12273, p_id => $2, p_value => $3)`, [by, FAR, '#Far\nin a block of its own']);
      const all = () => q(`SELECT c.*, c.time::text AS time FROM mench.interactions c ORDER BY id`), first = await all(), blocks = [...new Set(first.map(c => Math.floor(Number(c.id) / copies.SIZE)))]; let t = Date.UTC(2026, 11, 25, 12);
      const job = copies({ pool, store, keys: async () => k, compare, now: () => t, code: () => 'abc' }), said = await job.turn();
      assert.ok(said.said.includes('lie locked in ' + blocks.length + ' files'), said.said); assert.strictEqual(said.keep, true); const night = await job.last();
      assert.deepStrictEqual([night.night, night.interactions, night.latest, night.blocks.map(b => b.n), night.code], ['2026-12-25', first.length, FAR, blocks, 'abc']); assert.ok(night.caches.rows.length >= 5 && night.caches.rows.every(r => Number(r.held) === Number(r.same)));
      assert.strictEqual(await job.turn(), ''); t += 86400000;                                  // the same night is copied once
      // a night from before a count was called so is read all the same, and the next one says it by its name of today
      { const at = copies.folder(k), kept = store.files.get(at + 'last'), { interactions: all, blocks: list, ...rest } = night; store.files.set(at + 'last', await copies.lock(k, 'last', Buffer.from(JSON.stringify({ ...rest, many: all, blocks: list.map(({ interactions: many, ...b }) => ({ ...b, many })) })))); job.forget();
        const older = await job.last(); assert.deepStrictEqual([older.interactions, older.blocks.map(b => b.interactions)], [all, list.map(b => b.interactions)]); store.files.set(at + 'last', kept); job.forget(); }
      const held = store.files.size; await job.turn(); assert.strictEqual(store.files.size, held + 1);      // nothing changed: only that night's list is new
      // an interaction changed by hand: its block is written anew, and the older night still opens the older one
      await q('ALTER TABLE mench.interactions DISABLE TRIGGER interactions_guard'); await q(`UPDATE mench.interactions SET value = 'changed' WHERE entity_type = 4230 AND entity_out = $1`, [by]); t += 86400000; const { written } = await job.copy(); assert.strictEqual(written, 1);
      // a file somebody took away is written again
      const at = copies.folder(k), gone = at + (await job.last()).blocks[1].name; store.files.delete(gone); assert.strictEqual((await job.copy()).written, 1); assert.ok(store.files.has(gone));
      // an old night is deleted with the files only it names, and what a night since names stays; a list that does not open stops it, and so does a store that deletes nothing
      const real = new Map(store.files), names = () => [...store.files.keys()].map(n => n.slice(at.length)).sort(), nights = () => names().filter(n => n.startsWith('nights/')), older = real.get(at + 'blocks/' + night.blocks[0].name.slice(7)); assert.ok(older);
      assert.strictEqual(await job.tidy(), 0); const days = t; t = Date.UTC(2026, 11, 25, 12) + 120 * 86400000; assert.strictEqual(await job.tidy(), 0, 'where nothing was copied since, however long ago, the last nights are all there is'); t -= 29 * 86400000; await job.copy(); const was = names();
      store.files.set(at + 'nights/2026-12-27', Buffer.from('MENCHCOPY1\nbroken beyond opening, and long enough')); await assert.rejects(job.tidy(), /does not open/); assert.deepStrictEqual(names(), was); store.files.set(at + 'nights/2026-12-27', real.get(at + 'nights/2026-12-27'));
      const drop = store.drop; store.drop = async () => { throw new Error('not allowed'); }; await assert.rejects(job.tidy(), /not allowed/); store.drop = drop; assert.deepStrictEqual(names(), was);
      assert.strictEqual(await job.tidy(), 1); assert.deepStrictEqual(nights(), ['nights/2026-12-26', 'nights/2026-12-27', 'nights/2027-03-26']); assert.ok(store.files.has(at + night.blocks[0].name), 'the night after names it too');
      t += 86400000; await job.copy(); assert.strictEqual(await job.tidy(), 1); assert.ok(!store.files.has(at + night.blocks[0].name), 'and now none does'); assert.deepStrictEqual(nights(), ['nights/2026-12-27', 'nights/2027-03-26', 'nights/2027-03-27']);
      for (const b of (await job.last()).blocks) assert.ok(store.files.has(at + b.name)); await restore.read(k, async n => store.files.get(n) || null, '2026-12-27'); await restore.read(k, async n => store.files.get(n) || null); assert.strictEqual(await job.tidy(), 0);
      store.files.clear(); for (const [n, b] of real) store.files.set(n, b); t = days; job.forget();
      // and back: the first night, into an empty database, from a folder
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mench-copies-')); for (const [n, b] of store.files) { const to = path.join(dir, n); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, b); }
      await assert.rejects(restore.into(pool, k, restore.reader(dir), '2026-12-25'), /holds a Mench already/);
      await q('DROP SCHEMA mench CASCADE'); const r = await restore.into(pool, k, restore.reader(dir), '2026-12-25'); assert.deepStrictEqual(await all(), first); assert.ok(r.rows.every(x => Number(x.held) === Number(x.same)));
      assert.strictEqual(Number((await q(`SELECT mench.append($1, $1, 12273, p_value => '#Next') AS id`, [by]))[0].id), FAR + 1);      // and it goes on from there
      await assert.rejects(restore.read(k, restore.reader(dir), '2026-12-01'), /no copy of the night/); fs.rmSync(dir, { recursive: true });
    } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
  });
  console.log('copies: ' + passed + ' tests passed');
})();
