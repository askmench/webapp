#!/usr/bin/env node
// @ts-check
// https://mench.com/@3898679 Interface
// Every size of text and every corner of a box in the sheets goes by a name, and how large each is Mench says (apps/3898679.sizes.js). What Mench is, in full: https://mench.com/about
//
//   node tools/sizes.js         which sheet writes one in pixels, and by which name it is to go
//   node tools/sizes.js --fix   puts the names in their place
//
// A size that follows the window (clamp, min) or what stands around it (em, %) stays as it is written, and so does a circle (50%).
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
/** up to how many pixels each name goes, the smallest first @type {Record<string, [number, string][]>} */
const SCALE = {
  t: [[9.5, 'smallest'], [10.5, 'tiny'], [11.5, 'label'], [12.5, 'fine'], [13.5, 'small'], [14.5, 'medium'], [15.5, 'normal'], [16.5, 'body'], [17.5, 'lead'], [18.5, 'name'], [21.5, 'title'], [23, 'headline'], [31, 'large'], [39, 'huge'], [1e4, 'largest']],
  r: [[4.5, 'line'], [7.5, 'mark'], [9.5, 'small'], [11.5, 'row'], [13.5, 'field'], [17, 'card'], [60, 'window'], [1e4, 'button']] };
const nameOf = (/** @type {string} */ of, /** @type {string} */ px) => 'var(--' + of + '-' + (SCALE[of].find(([most]) => Number(px) <= most) || ['', 'button'])[1] + ')';
/** a sheet with the names in it. What stands in a comment is left alone @param {string} css */
const named = css => css.split(/(\/\*[\s\S]*?\*\/)/).map((part, i) => (i % 2 ? part : part
  .replace(/(font-size:\s*)(\d+(?:\.\d+)?)px(?=\s*(?:!important\s*)?[;}])/g, (was, at, px) => at + nameOf('t', px))
  .replace(/((?:^|[;{\s])font:\s*(?:[a-z0-9-]+\s+)*?)(\d+(?:\.\d+)?)px(?=[\s/])/g, (was, at, px) => at + nameOf('t', px))
  .replace(/(border(?:-[a-z]+)*-radius:)([^;}]+)/g, (was, at, all) => at + all.replace(/(?<![\w.-])(\d+(?:\.\d+)?)px/g, (/** @type {string} */ one, /** @type {string} */ px) => (Number(px) ? nameOf('r', px) : one))))).join('');
const sheets = () => ['web/styles.css', ...fs.readdirSync(path.join(ROOT, 'apps')).filter(f => /\.css$/.test(f)).map(f => 'apps/' + f)];
/** the lines of a sheet that write one in pixels: [{ line, now: as it is to be written }] @param {string} css */
const bare = css => { const was = css.split('\n'), now = named(css).split('\n'); return was.map((l, i) => ({ line: i + 1, was: l, now: now[i] })).filter(x => x.was !== x.now); };
module.exports = { SCALE, named, bare, sheets };

if (require.main === module) { const fix = process.argv.includes('--fix'); let n = 0;
  for (const f of sheets()) { const at = path.join(ROOT, f), css = fs.readFileSync(at, 'utf8'), all = bare(css); n += all.length; if (fix && all.length) fs.writeFileSync(at, named(css)); else for (const x of all) console.log(f + ':' + x.line + '\n  ' + x.now.trim().slice(0, 200)); }
  console.log(n ? n + ' lines ' + (fix ? 'say their sizes by name now' : 'write a size in pixels: node tools/sizes.js --fix') : 'every size of text and every corner goes by its name'); process.exitCode = n && !fix ? 1 : 0; }
