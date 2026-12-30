// https://mench.com/@44348 Documents
// The rules Mench is built by and the ways of working on its code, printed from mench.com, where they are written and changed. What Mench is, in full: https://mench.com/about
// Run: node tools/guide.js [folder]      One file for each intent, by its hashtag, and one for each tree of them. A workflow keeps them in the branch `guide` (.github/workflows/guide.yml), for
// whoever works where mench.com cannot be reached: git fetch origin guide && git show origin/guide:BuildMenchByTheseRules.md
'use strict';
const fs = require('fs'), path = require('path');
const HOME = 'https://mench.com/', TREES = ['BuildMenchByTheseRules', 'DoEachThingTheWayItIsDoneHere', 'about', 'SeeWhatEachAppDoes', 'PrivacyPolicy'];

/** A tree of intents as one text (/Hashtag.md): under each heading its words, and then a line that begins with its hashtag. Gives each by its hashtag, with what stands under it: { Hashtag: text }. Pure
 *  @param {string} text @returns {Record<string, string>} */
function parts(text) {
  const lines = String(text).split('\n'), heads = lines.map((l, i) => ({ i, deep: (/^(#{1,6}) /.exec(l) || ['', ''])[1].length })).filter(h => h.deep), out = /** @type {Record<string, string>} */ ({});
  heads.forEach((h, n) => {
    const next = heads[n + 1] ? heads[n + 1].i : lines.length, named = lines.slice(h.i + 1, next).map(l => /^#([A-Za-z0-9]+)(?: |$)/.exec(l)).filter(Boolean).pop(); if (!named) return;
    const after = heads.slice(n + 1).find(x => x.deep <= h.deep), whole = lines.slice(h.i, after ? after.i : lines.length).map(l => (/^#{1,6} /.test(l) ? l.slice(h.deep - 1) : l));
    out[/** @type {any} */ (named)[1]] = whole.join('\n').trim() + '\n';
  });
  return out;
}

async function main(folder) {
  const said = {}, read = async tag => { const r = await fetch(HOME + tag + '.md', { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(HOME + tag + '.md answered ' + r.status); return r.text(); };
  for (const tag of TREES) { const text = await read(tag).catch(e => { if (tag === 'BuildMenchByTheseRules') throw e; console.error(String(e.message)); return ''; }); if (text) Object.assign(said, parts(text), { [tag]: text }); }
  fs.mkdirSync(folder, { recursive: true });
  for (const [tag, text] of Object.entries(said)) fs.writeFileSync(path.join(folder, tag + '.md'), text);
  fs.writeFileSync(path.join(folder, 'README.md'), '# The rules of Mench and the ways of working on its code\n\nPrinted from mench.com after every push and once an hour, for whoever works where it cannot be reached. Each file is an intent there, by its hashtag: change it at https://mench.com/ and its name, never here.\n'
    + 'Begin with BuildMenchByTheseRules.md and DoEachThingTheWayItIsDoneHere.md. What Mench is, in full: https://mench.com/about\n');
  console.log(Object.keys(said).length + ' intents printed to ' + folder);
}
module.exports = { parts, TREES };
if (require.main === module) main(process.argv[2] || 'guide').catch(e => { console.error(e.message); process.exitCode = 1; });
