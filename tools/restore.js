#!/usr/bin/env node
// @ts-check
// https://mench.com/@7880109 Copy Mench
// Opens the locked copy of a Mench that the site keeps in its bucket every night (apps/7880109.js), checks it, and writes it into an empty database.
// What Mench is, in full: https://mench.com/about
//
//   node tools/restore.js <where>                 which night the last copy is of, and whether every file of it opens and holds what it held
//   node tools/restore.js <where> 2026-12-25      the same for that night
//   node tools/restore.js <where> [night] --into  and then writes it into the empty database DATABASE_URL names: every interaction, and what the pages read
//
// <where> is a folder that holds the bucket's folder `copies`, or s3://<bucket> with the settings AWS itself reads (AWS_ACCESS_KEY_ID,
// AWS_SECRET_ACCESS_KEY, AWS_REGION). MENCH_SITE_KEY is the key of the site the copy was made on: without it nothing opens.
// A database that holds a Mench already is left as it is.
'use strict';
const fs = require('fs'), path = require('path');
const siteKey = require('../sitekey'), copies = require('../apps/7880109'), N = Number;

/** Reads a file of the copies, or null where there is none. @param {string} where @returns {(name: string) => Promise<Buffer | null>} */
function reader(where) {
  const m = /^s3:\/\/([^/]+)\/?(.*)$/.exec(where), first = /** @type {string[]} */ (m ? [m[2] ? m[2].replace(/\/?$/, '/') : '', 'm/'] : ['', 'm/']);      // (the folder the site keeps its photos in is `m/`, where its key may write nowhere else)
  if (!m) return async name => { for (const f of first) { const b = await fs.promises.readFile(path.join(where, f, name)).catch(() => null); if (b) return b; } return null; };
  const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3'), s3 = new S3Client({ followRegionRedirects: true });
  return async name => { for (const f of first) try { return Buffer.from(await /** @type {any} */ ((await s3.send(new GetObjectCommand({ Bucket: m[1], Key: f + name }))).Body).transformToByteArray()); }
    catch (e) { const code = /** @type {any} */ (e).$metadata && /** @type {any} */ (e).$metadata.httpStatusCode; if (code !== 404 && code !== 403) throw e; } return null; };
}

/** Every file of a night, opened and checked; each block's lines are handed to `each`. @param {any} keys @param {(name: string) => Promise<Buffer | null>} get @param {string} [day] @param {(lines: Buffer, b: any) => Promise<void>} [each] */
async function read(keys, get, day, each = async () => {}) {
  const night = await copies.open(keys, get, day); if (!night) throw new Error(day ? 'There is no copy of the night of ' + day + ' there' : 'There is no copy there');
  let interactions = 0; for (const b of night.blocks) { const lines = await copies.block(keys, get, b), n = lines.reduce((a, c) => a + (c === 10 ? 1 : 0), 1); if (n !== b.interactions) throw new Error(b.name + ' holds ' + n + ' interactions, not ' + b.interactions); interactions += n; await each(lines, b); }
  if (interactions !== night.interactions) throw new Error('The files hold ' + interactions + ' interactions, not ' + night.interactions);
  return night;
}

/** Writes a night into an empty database: the schema, every interaction in its place, and the three caches made from them. @param {any} pool @param {any} keys @param {(name: string) => Promise<Buffer | null>} get @param {string} [day] @param {(line: string) => void} [log] */
async function into(pool, keys, get, day, log = () => {}) {
  const { slowly, compare } = require('../db/measure');
  return slowly(pool, async run => {
    if ((await run(`SELECT to_regclass('mench.interactions') IS NOT NULL AS there`))[0].there) throw new Error('This database holds a Mench already, and is left as it is');
    await run(fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8'));
    let done = 0; const night = await read(keys, get, day, async (lines, b) => { await run(copies.BACK, ['[' + String(lines).split('\n').join(',') + ']']); done += b.interactions; log(done.toLocaleString('en') + ' interactions written, up to ' + Math.min((b.n + 1) * copies.SIZE, N.MAX_SAFE_INTEGER)); });
    await run(`SELECT setval('mench.interactions_id_seq', $1)`, [night.latest]); await run('SELECT mench.rebuild()');
    return { night, ...(await compare(run)) };
  });
}
module.exports = { reader, read, into };

if (require.main === module) (async () => {
  const args = process.argv.slice(2), where = args.find(a => !/^(--|\d{4}-)/.test(a)), day = args.find(a => /^\d{4}-\d{2}-\d{2}$/.test(a)), write = args.includes('--into');
  if (!where) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').filter(l => /^\/\/ {1,3}/.test(l)).map(l => l.slice(3)).join('\n')); process.exit(1); }
  if (!process.env.MENCH_SITE_KEY) throw new Error('Set MENCH_SITE_KEY to the key of the site the copy was made on');
  const keys = await siteKey.open(/** @type {any} */ ({ given: process.env.MENCH_SITE_KEY })), get = reader(where);
  if (!write) { const n = await read(keys, get, day); console.log('The copy of ' + n.night + ', made ' + n.at + ', is whole: ' + n.interactions.toLocaleString('en') + ' interactions up to ' + n.latest + ' in ' + n.blocks.length + ' files.'); return; }
  if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL to an empty database');
  const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
  try { const r = await into(pool, keys, get, day, line => console.log(line)); console.log('Written, and compared: ' + r.rows.map(x => x.cache + ' ' + x.same + ' of ' + x.held).join(', ') + '. Start the site with this DATABASE_URL and the same MENCH_SITE_KEY.'); } finally { await pool.end(); }
})().catch(e => { console.error(String(e && e.message || e)); process.exit(1); });
