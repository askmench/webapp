// @ts-check
// A locked copy of all of Mench, every night, in the bucket the site keeps its files in. What Mench is, in full: https://mench.com/about
//
// What is copied is every interaction, and nothing else: all that Mench shows is made from them (mench.rebuild, db/schema.sql), and the photos and the
// videos lie in the bucket already.
//
//   a block   the interactions of 50,000 numbers in a row, a line of JSON for each (LINE, below), in their order. One file, named by the block's place
//             and the SHA-256 of its lines
//   a night   which blocks Mench was made of: for each how many interactions, the SHA-256 and the file. A block that says what it said the night
//             before is not written again, so a night costs what came since. And should an interaction have been changed by hand, it shows: its block is
//             written anew beside the older one, and the night before still opens that one
//   locked    each file is compressed and locked (AES-256-GCM) before it leaves the server, with a key made from the site key, and opens only
//             under its own name. The folder is named by the site key too, so nobody else can tell where the files lie
//   proved    the night's list and one of its blocks are read back from the bucket, opened, and held against what Mench says. Then the three
//             caches are held against Mench (db/measure.js). What came of both stands in the night's list: Mench Tests reads it there
//   kept      for DaysACopyIsKept. An older night is deleted, with every file that no night since names: what somebody had on Mench before they were
//             erased (apps/7663199.erase.js) lies here until then, and no longer
//   back      node tools/restore.js opens a night, checks every file of it, and writes it into an empty database
'use strict';
const mench = require('../interactions');
const crypto = require('crypto'), zlib = require('zlib'), { promisify } = require('util');
const Sx = require('../say');                                  // what the job says of its turn: Background View shows it
const { slowly } = require('../db/measure');
const gzip = promisify(zlib.gzip), gunzip = promisify(zlib.gunzip), N = Number;

const SIZE = 50000, HOUR = 3600000, GAP = 60, MARK = Buffer.from('MENCHCOPY1\n'), KEPT = require('../numbers')({ days: 'DaysACopyIsKept' });      // GAP: where so many days before those have no night, there is no older one
// an interaction as a line: its time in microseconds, and its number (num) as text, since it can be longer than JavaScript counts
const COLUMNS = ['id', 'time', 'entity_domain', 'entity_creator', 'entity_app', 'entity_type', 'entity_in', 'entity_out', 'intent_in', 'intent_out', 'num', 'replaces', 'value'];
const LINE = 'json_build_array(c.id, (extract(epoch FROM c.time) * 1000000)::bigint, c.entity_domain, c.entity_creator, c.entity_app, c.entity_type, c.entity_in, c.entity_out, c.intent_in, c.intent_out, c.num::text, c.replaces, c.value)::text';
const BLOCK = `WITH b AS (SELECT count(*) AS n, coalesce(string_agg(${LINE}, E'\\n' ORDER BY c.id), '') AS t FROM mench.interactions c WHERE c.id > $1 AND c.id <= $2), d AS (SELECT n, t, encode(sha256(convert_to(t, 'UTF8')), 'hex') AS sha FROM b)
  SELECT n, sha, CASE WHEN n > 0 AND sha IS DISTINCT FROM $3 THEN t END AS t FROM d`;
// ...and back: the lines of a block as interactions, in one step ($1: a JSON list of them)
const BACK = `INSERT INTO mench.interactions (id, time, entity_domain, entity_creator, entity_app, entity_type, entity_in, entity_out, intent_in, intent_out, num, replaces, value)
  SELECT (x->>0)::bigint, 'epoch'::timestamptz + (x->>1)::bigint * interval '1 microsecond', (x->>2)::bigint, (x->>3)::bigint, (x->>4)::bigint, (x->>5)::bigint, (x->>6)::bigint, (x->>7)::bigint, (x->>8)::bigint, (x->>9)::bigint, (x->>10)::bigint, (x->>11)::bigint, x->>12 FROM json_array_elements($1::json) x`;

/** The night a moment belongs to: a day begins at ten in the morning, UTC, which is the small hours in Vancouver. @param {number} t */
const nightOf = t => new Date(t - 10 * HOUR).toISOString().slice(0, 10);
const shaOf = async (/** @type {Buffer} */ b) => Buffer.from(await crypto.webcrypto.subtle.digest('SHA-256', /** @type {any} */ (b))).toString('hex');

/* ---------- the lock ---------- */
/** @param {{ copies: Buffer }} keys @param {string} name @param {Buffer} plain */
async function lock(keys, name, plain) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', keys.copies, iv); c.setAAD(Buffer.from(name));
  const body = Buffer.concat([c.update(await gzip(plain)), c.final()]);
  return Buffer.concat([MARK, iv, c.getAuthTag(), body]);
}
/** @param {{ copies: Buffer }} keys @param {string} name @param {Buffer} file */
async function unlock(keys, name, file) {
  const at = MARK.length; if (file.length < at + 28 || !file.subarray(0, at).equals(MARK)) throw new Error(name + ' is no copy of a Mench');
  const d = crypto.createDecipheriv('aes-256-gcm', keys.copies, file.subarray(at, at + 12)); d.setAAD(Buffer.from(name)); d.setAuthTag(file.subarray(at + 12, at + 28));
  let body; try { body = Buffer.concat([d.update(file.subarray(at + 28)), d.final()]); } catch (e) { throw new Error(name + ' does not open with this site key, or was changed'); }
  return gunzip(body);
}
/** Where the files of a site lie in its bucket. @param {{ index: Buffer }} keys */
const folder = keys => 'copies/' + crypto.createHmac('sha256', keys.index).update('copies').digest('hex').slice(0, 32) + '/';

// The nights that are kept from before a count was called `interactions` have it under another name: it is the one number beside those named here
/** @param {any} x @param {string[]} others */
const counted = (x, others) => { const k = x.interactions === undefined && Object.keys(x).find(k => typeof x[k] === 'number' && !others.includes(k)); if (k) x.interactions = x[k]; return x; };
/** One night, read and opened. @param {any} keys @param {(name: string) => Promise<Buffer | null>} get @param {string} [night] */
async function open(keys, get, night) {
  const name = night ? 'nights/' + night : 'last', file = await get(folder(keys) + name); if (!file) return null;
  const n = counted(JSON.parse(String(await unlock(keys, name, file))), ['v', 'latest', 'size']); n.blocks.forEach((/** @type {any} */ b) => counted(b, ['n', 'bytes'])); return n;
}
/** The lines of one block, opened and held against what its night says of it. @param {any} keys @param {(name: string) => Promise<Buffer | null>} get @param {any} b */
async function block(keys, get, b) {
  const file = await get(folder(keys) + b.name); if (!file) throw new Error(b.name + ' is not in the bucket');
  const lines = await unlock(keys, b.name, file); if (await shaOf(lines) !== b.sha) throw new Error(b.name + ' does not hold what it held when it was written');
  return lines;
}

/* ---------- a night ---------- */
// store: where the files go ({ on(), put(name, bytes), get(name) → bytes or null, size(name) → how many bytes, drop(name) }, apps/12524.js). keys(): the site key's. code(): what the server runs.
/** @param {{ pool: any, store: any, keys: () => Promise<any>, compare?: any, now?: () => number, log?: (line: string) => void, code?: () => string }} given */
const copiesOf = ({ pool, store, keys, compare = null, now = Date.now, log = () => {}, code = () => '' }) => {
  /** @type {{ at: number, night: any }} */ const held = { at: 0, night: null };
  // the last night, as the bucket has it: asked once an hour
  async function last(again = false) {
    if (!store.on()) return null;
    if (again || !held.at || now() - held.at > HOUR) { held.night = await open(await keys(), store.get); held.at = now(); }
    return held.night;
  }
  // One copy, now: every block that is not in the bucket as Mench has it today, then the night's list, read back, with what came of comparing the caches
  async function copy() {
    const k = await keys(), at = folder(k), was = await last(true), began = now(), had = new Map((was && was.size === SIZE ? was.blocks : []).map((/** @type {any} */ b) => [b.n, b]));
    const blocks = /** @type {any[]} */ ([]); let latest = 0, interactions = 0, written = 0, sent = 0, caches = null;
    await slowly(pool, async run => {
      latest = N((await mench.interactions(run, {}, 'coalesce(max(id), 0) AS id'))[0].id);      // what is written from here on is the next night's
      for (let n = 0; n * SIZE < latest; n++) {
        const was$ = had.get(n), old = was$ && await store.size(at + was$.name) === was$.bytes ? was$ : null;      // (a file that is gone from the bucket is written again)
        const [b] = await run(BLOCK, [n * SIZE, Math.min((n + 1) * SIZE, latest), old ? old.sha : '']); if (!N(b.n)) continue;
        if (b.t === null) { blocks.push({ n, interactions: N(b.n), sha: old.sha, name: old.name, bytes: old.bytes }); interactions += N(b.n); continue; }      // in the bucket as it is
        const plain = Buffer.from(b.t), name = 'blocks/' + [String(n).padStart(5, '0'), b.sha.slice(0, 16)].join('-'), file = await lock(k, name, plain);
        await store.put(at + name, file); blocks.push({ n, interactions: N(b.n), sha: b.sha, name, bytes: file.length }); interactions += N(b.n); written++; sent += file.length;
      }
      if (compare) try { const r = await compare(run); caches = { at: new Date(now()).toISOString(), rows: r.rows, interactions: r.interactions, open: r.open }; } catch (e) { log('[copies] the caches could not be compared: ' + String(e && /** @type {any} */ (e).message).slice(0, 200)); }
    });
    const handed = blocks.length && store.handed ? await store.handed(at + blocks[0].name) : null;      // to whoever asks for it by its name (it is locked either way)
    const night = { v: 1, night: nightOf(began), at: new Date(began).toISOString(), latest, interactions, size: SIZE, columns: COLUMNS, blocks, caches, handed, code: code() }, text = Buffer.from(JSON.stringify(night));
    await store.put(at + 'nights/' + night.night, await lock(k, 'nights/' + night.night, text));
    // read back what was just written, and one block of any age: what cannot be opened is no copy
    const read = await open(k, store.get, night.night); if (!read || read.latest !== latest || read.blocks.length !== blocks.length) throw new Error('The copy of this night could not be read back from the bucket');
    if (blocks.length) await block(k, store.get, blocks[Math.floor(Math.random() * blocks.length)]);
    await store.put(at + 'last', await lock(k, 'last', text)); held.night = night; held.at = now();
    log('[copies] ' + interactions + ' interactions up to ' + latest + ' in ' + blocks.length + ' files, ' + written + ' of them written now (' + Math.round(sent / 104857.6) / 10 + ' MB), in ' + Math.round((now() - began) / 1000) + ' s' + (handed === null ? '' : handed ? '; the bucket hands them, locked, to whoever knows their names' : '; the bucket hands them to nobody'));
    return { night, written, sent };
  }
  // The nights that are too old, deleted. Which files a night names is read from its list, so a list that does not open stops it: nothing is deleted on a guess
  async function tidy() {
    const k = await keys(), at = folder(k), kept = new Set(), old = /** @type {any[]} */ ([]), first = nightOf(now() - KEPT.days * 24 * HOUR);
    for (let d = 0, none = 0; none < GAP; d++) { const day = nightOf(now() - d * 24 * HOUR), n = await open(k, store.get, day); if (!n) { if (day < first) none++; continue; } none = 0; if (day < first) old.push(n); else n.blocks.forEach((/** @type {any} */ b) => kept.add(b.name)); }
    const newest = await last(true); if (!old.length || !newest || !newest.blocks.every((/** @type {any} */ b) => kept.has(b.name))) return 0;
    const files = new Set(old.flatMap(n => n.blocks.map((/** @type {any} */ b) => b.name)).filter(name => !kept.has(name)));
    for (const name of files) await store.drop(at + name);
    for (const n of old) await store.drop(at + 'nights/' + n.night);      // (its list last: cut off half way, the next turn finds it again)
    log('[copies] ' + old.length + ' nights before ' + first + ' were deleted, and ' + files.size + ' files only they named'); return old.length;
  }
  // the job's turn: once a night, or at once where somebody asks for it
  /** @param {boolean} [asked] */
  async function turn(asked) {
    if (!store.on()) return '';
    const was = await last(); if (!asked && was && was.night === nightOf(now())) return '';
    const { night, written } = await copy(); await tidy();
    return { said: Sx('SayInteractionsLieLockedInFilesOfTheBucketOfThe15xp', "{} {interactions} lie locked in {} files of the bucket, {} of them written now, and were read back", night.interactions.toLocaleString('en'), night.blocks.length, written), keep: true };
  }
  return { turn, copy, tidy, last, forget: () => { held.at = 0; } };
};
module.exports = Object.assign(copiesOf, { SIZE, COLUMNS, BACK, nightOf, lock, unlock, folder, open, block });
