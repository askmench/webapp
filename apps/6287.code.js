// @ts-check
/* Whose each file of the code is. Every file belongs to one entity on Mench, and says which by its number, which never changes:

     in its name          apps/43017.js, apps/3541686.page.near.js: a file that is one entity's own
     in its first lines   // https://mench.com/@4341 Interactions: a file the whole site stands on, which keeps a name of its own (interactions.js). The name after the number is what the entity was
                          called when the line was written; the number is what counts, and the address opens it
     beside another       ids.test.js is of whoever ids.js is

   So the code is read from Mench and back: from a file to its entity by the number, and from an entity to its files by what is said here. The page of an app (apps/6287.js) and the text of an
   entity (/@Handle.md, apps/7723776.js) list them, a test asks each day that both sides hold (apps/3904955.js), and layout.test.js takes no file that says nobody's number.
   What Mench is, in full: https://mench.com/about */
'use strict';
const fs = require('fs'), path = require('path'), mench = require('../interactions'), born = require('../born');
const ROOT = path.join(__dirname, '..');
// where the code is open to everybody
const REPO = 'https://github.com/askmench/webapp';
// the folders the code is in ('' for the root itself), and the files that are no code: what is installed, what npm and Git keep, the licence, the guides for whoever opens the repository, and what holds no word but data
const FOLDERS = ['', 'apps', 'page', 'engine', 'db', 'tools', 'web', 'extension', 'docs', '.github/workflows'], CODE = /\.(js|ts|css|html|sql|md|ya?ml)$/, NONE = ['README.md', 'AGENTS.md', 'CLAUDE.md', 'apps/README.md'], OWN = /^apps\/(\d+)\./;
const LINE = /^\s*(?:\/\/|\/\*|--|#|<!--)?\s*(?:[^\n]*? )?https:\/\/mench\.com\/@(\d+)\b/;

/** @param {string} root */
const all = (root = ROOT) => FOLDERS.flatMap(d => (fs.existsSync(path.join(root, d)) ? fs.readdirSync(path.join(root, d), { withFileTypes: true }) : []).filter(f => f.isFile()).map(f => (d ? d + '/' : '') + f.name)).filter(f => (CODE.test(f) || OWN.test(f)) && !NONE.includes(f)).sort();
// The number a file says, in its name or in one of its first seven lines, or ''
/** @param {string} file @param {(file: string) => string} read */
const says = (file, read) => (OWN.exec(file) || [])[1] || (read(file).split('\n', 7).map(l => LINE.exec(l)).find(Boolean) || [])[1] || '';
/* Every file with the number of its entity: a Map of path → number, '' where a file says none */
function whose(root = ROOT) {
  /** @param {string} f */ const read = f => fs.readFileSync(path.join(root, f), 'utf8');
  const files = all(root), there = new Set(files), of = new Map(files.map(f => [f, says(f, read)]));
  for (const f of files) if (!of.get(f)) { const m = /^(.*?)(?:\.[a-z0-9]+)?\.test\.js$/.exec(f), beside = m && [f.replace(/\.test\.js$/, '.js'), m[1] + '.js', m[1] + '.sql'].find(x => there.has(x)); if (beside) of.set(f, of.get(beside) || ''); }
  return of;
}
/* The other way: the number of an entity → its files, those that run first and their tests last. Read once: the files of a server that runs do not change */
/** @type {Map<string, string[]> | null} */ let held = null;
function files() {
  if (held) return held;
  held = new Map(); for (const [f, id] of whose()) if (id) held.set(id, [...(held.get(id) || []), f]);
  for (const [id, list] of held) held.set(id, list.sort((a, b) => Number(/\.test\./.test(a)) - Number(/\.test\./.test(b)) || (a < b ? -1 : 1)));
  return held;
}
/** @param {number | string} id */
const of = id => files().get(String(id)) || [];
/** the number one file says, by its path in the repository @param {string} file */
const ofFile = file => says(file, f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
/** Every line of the programs as they run here, each with its file, for whoever looks for where something is made. Read as it is asked for @returns {Generator<[string, string]>} */
function* lines() { for (const f of all()) if (/\.js$/.test(f) && !/\.test\.js$/.test(f)) for (const l of fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n')) yield [f, l]; }
/** @param {string} file */
const address = file => REPO + '/blob/main/' + file;
/* Both ways, asked of Mench itself. `drawn`: the apps this code draws, by the handles they were born with. Gives how many files and entities there are, the files whose number is no entity in force
   (`strange`), and the apps that no file is of (`bare`) */
/** @param {Mench.Query} q @param {string[]} drawn */
async function both(q, drawn) {
  const mine = files(), there = new Set((await mench.entities(q, { id: [...mine.keys()].map(Number) }, 'u.id')).map((/** @type {any} */ r) => String(r.id))), at = await born.idsOf(q, drawn);
  return { files: [...mine.values()].flat().length, entities: mine.size, strange: [...mine].filter(([id]) => !there.has(id)).flatMap(([, list]) => list), bare: drawn.filter(b => at[b] && !of(at[b]).length) };
}
module.exports = { REPO, all, whose, files, of, ofFile, lines, address, both };
