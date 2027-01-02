// @ts-check
// https://mench.com/@3898679 Interface
// The page's code, in parts.
//
// The page is one program: its parts are written beside each other as if inside one function, so each reads the names of every
// other. It is written as many files, so that a file is one subject and can be read whole:
//
//   page/<name>.js              what the whole page shares: the shell, routing, the writing window, lists, small renderers
//   apps/<id>.page.js           one app's own part of the page, named by the id of the app's entity (apps/README.md)
//   apps/<id>.page.<part>.js    a further part of the same app
//
// page/order.json lists them all, in the order they are joined. The order matters: a `const` is there for the lines under
// it and not for those above. Nothing is built ahead: the server joins the parts when a file is first asked for, leaves out what
// only a reader of the code needs (its comments and the spaces its lines begin with), and compresses the result once (server.js).
//
// What every page shares is sent at once, as /app.js. What is one app's own is sent by itself, as /app.<id>.js, when the page needs
// it: page/bring.js says when, and asks. Each is a script of its own at the top of the page, where they share their names as they
// would inside one function. What the page has to know for it (which app has which view, what is called of it and what it answers)
// is read out of the parts themselves (map), but for one thing: page/needs.json, the apps that say one another's names.
//
// The styles are parted in the same way: web/styles.css is what every page shares, and apps/<id>.css what an app's own parts
// alone draw, which comes with that app's code as /app.<id>.css (sheets.test.js says which of them a style belongs in).
// So is what Mench says, the words and the menus a page is drawn with: what one app's own parts alone name comes at the beginning
// of its code (told).
//
// Every part keeps the two spaces its lines begin with, and what is sent keeps every line where it was, so a line of
// /app.js or of /app.<id>.js is a line of a part.
//
//   node pageparts.js              the parts in order, with the lines each holds
//   node pageparts.js 5321         the part line 5321 of /app.js is written in (the line a browser's error names)
//   node pageparts.js 43017:120    the same of line 120 of /app.43017.js
//   node pageparts.js agoWords     the parts that say this name, with the line of each
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const OPEN = '(() => {\n', CLOSE = '})();\n';

// The parts, in the order they are joined: paths from the repository's root.
const files = (root = __dirname) => JSON.parse(fs.readFileSync(path.join(root, 'page', 'order.json'), 'utf8'));
// One part, as it is written.
const read = (file, root = __dirname) => fs.readFileSync(path.join(root, file), 'utf8');
// The whole of the page's code, as one program inside one function: what a test and a tool read.
const code = (root = __dirname) => OPEN + files(root).map(f => read(f, root)).join('') + CLOSE;
// The app a part is of, or '' for what every page shares; the apps there are; and the parts of one
const appOf = (/** @type {string} */ file) => (/^apps\/(\d+)\./.exec(file) || [])[1] || '';
const apps = (root = __dirname) => [...new Set(files(root).map(appOf))].filter(Boolean);
const partsOf = (id = '', root = __dirname) => files(root).filter(f => appOf(f) === id);
// A script an app's page asks for by itself, as it needs it: apps/<id>.browser.js, which the server and its tests read as well
const scripts = (root = __dirname) => fs.readdirSync(path.join(root, 'apps')).filter(f => /^\d+\.browser\.js$/.test(f)).map(f => 'apps/' + f);
// The apps with styles of their own; the file the styles of an app are in, or those every page shares (''); and all of them, one after the other
const styled = (root = __dirname) => fs.readdirSync(path.join(root, 'apps')).filter(f => /^\d+\.css$/.test(f)).map(f => f.slice(0, -4));
const sheetOf = (id = '') => id ? 'apps/' + id + '.css' : 'web/styles.css', styles = (root = __dirname) => ['', ...styled(root)].map(id => read(sheetOf(id), root)).join('');
// The version of a text: what it says, in ten characters
const version = (/** @type {string | Buffer} */ text) => crypto.createHash('sha256').update(text).digest('hex').slice(0, 10);
// The parts with where each begins in the joined code: [{ file, src, at, line, lines }]. `at` counts characters, `line`
// counts from 1; the line that opens the function is the first.
function parts(root = __dirname) {
  let at = OPEN.length, line = 2;
  return files(root).map(file => { const src = read(file, root), lines = src.split('\n').length - 1, part = { file, src, at, line, lines }; at += src.length; line += lines; return part; });
}
// The part a line of what is sent is written in, and its line there: { file, line }, or null. `id`: of which app; '' for /app.js
/** @param {number} line @param {string} [id] */
function sentAt(line, id = '', root = __dirname) {
  let at = 1; for (const file of partsOf(id, root)) { const lines = read(file, root).split('\n').length - 1; if (line < at + lines) return { file, line: line - at + 1 }; at += lines; }
  return null;
}
// The same of the joined code. Null for the two lines that open and close the function, and for a line the code does not have.
function where(line, root = __dirname) {
  for (const p of parts(root)) if (line >= p.line && line < p.line + p.lines) return { file: p.file, line: line - p.line + 1 };
  return null;
}
// JavaScript without its comments, and without the spaces its lines begin and end with. Every line stays where it was. The
// pieces a program is read in: a space, a comment, a string, a pattern, a word, and any other sign. A slash opens a pattern
// where a value may begin, and divides after one. The text of a template is left as it is; what stands in its ${} is code.
// (pageparts.test.js holds it to the page's code: the same tokens, on the same lines.)
const PIECE = /([ \t\r]+)|(\n)|(\/\/[^\n]*)|(\/\*[^]*?\*\/)|('(?:[^'\\\n]|\\[^])*'|"(?:[^"\\\n]|\\[^])*")|([\w$\u0080-\uffff]+)|(\/(?:[^\/\\[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/\w*)|([^])/y;
const BEFORE_VALUE = new Set(['return', 'typeof', 'case', 'in', 'of', 'do', 'else', 'void', 'delete', 'instanceof', 'new', 'throw', 'yield', 'await']);
/** @param {string} src */
function bare(src) {
  const out = /** @type {string[]} */ ([]), open = /** @type {number[]} */ ([]);      // open: the templates this place is inside of, and how many { stand open in the ${} of each
  let i = 0, gap = false, fresh = true, value = false, dot = false;      // a space not written yet; at the start of a line; a value has just ended; a point has
  const put = (/** @type {string} */ text, /** @type {boolean} */ ends) => { if (gap && !fresh) out.push(' '); out.push(text); gap = fresh = false; value = ends; dot = text === '.'; };
  const lines = (/** @type {number} */ n) => { out.push('\n'.repeat(n)); gap = false; fresh = true; };
  // the text of a template, from \` or from the } that ends a ${}, to the next ${ or its end
  const template = (/** @type {string} */ sign) => { const m = /(?:[^\\`$]|\\[^]|\$(?!\{))*(?:`|\$\{)/y; m.lastIndex = i; const t = m.exec(src); if (!t) throw new Error('a template of the page does not end'); i = m.lastIndex; const ends = t[0].endsWith('`'); if (ends) open.pop(); put(sign + t[0], ends); };
  while (i < src.length) {
    PIECE.lastIndex = i; let m = /** @type {RegExpExecArray} */ (PIECE.exec(src)), text = m[0];
    if (m[7] && value) { text = '/'; PIECE.lastIndex = i + 1; }      // it divides
    i = PIECE.lastIndex;
    if (m[1]) gap = true;
    else if (m[2]) lines(1);
    else if (m[3]) continue;
    else if (m[4]) { const n = text.split('\n').length - 1; if (n) lines(n); else gap = true; }
    else if (m[5]) put(text, true);
    else if (m[6]) put(text, dot || !BEFORE_VALUE.has(text));
    else if (m[7]) put(text, text !== '/');
    else if (text === '`') { open.push(0); template(text); }
    else if (text === '}' && open.length && open[open.length - 1] === 0) template(text);
    else { if (open.length) open[open.length - 1] += text === '{' ? 1 : text === '}' ? -1 : 0; put(text, text === ')' || text === ']' || text === '}'); }
  }
  return out.join('');
}
// A stylesheet without its comments and the spaces around its rules
const bareCss = (/** @type {string} */ css) => css.replace(/("(?:[^"\\]|\\[^])*"|'(?:[^'\\]|\\[^])*')|\/\*[^]*?\*\//g, (all, text) => text || '').replace(/\s*\n\s*/g, '\n').replace(/^\n/, '');
/* What the page has to know of the apps' parts, read out of the parts (page/bring.js):
     views    which app draws a view: the lines of a part that begin with `views.<name> =`
     calls    which app has a function that another part calls late: late('taskOpen', …), or that an entry of a dropdown opens (OPENS in page/act.js), or that a form of it is handed to once it was walked (then and made in apps/<id>.forms.js)
     press    which app answers something that can be pressed and that another part draws: a [data-…] it looks for with closest or matches. Not one that the shared parts or whoever draws it answer too, or keep a value in
     needs    the apps that are to come with an app, since its parts say their names (page/needs.json) */
/** @returns {{ views: Record<string, string>, calls: Record<string, string>, press: Record<string, string>, needs: Record<string, string[]> }} */
function map(root = __dirname) {
  const all = (/** @type {RegExp} */ re, /** @type {string} */ text) => [...text.matchAll(re)].map(m => m[1]), out = { views: {}, calls: {}, press: {}, needs: JSON.parse(fs.readFileSync(path.join(root, 'page', 'needs.json'), 'utf8')) }, has = new Map();
  const of = new Map(['', ...apps(root)].map(id => {
    const text = partsOf(id, root).map(f => read(f, root)).join(''), looks = all(/\.(?:closest|matches)\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g, text).join(',');
    if (id) for (const line of text.split('\n')) { const m = /^  (?:async )?(?:function|const|let) ([\w$]+)/.exec(line); if (m) has.set(m[1], id); if (/^  \S/.test(line)) for (const v of all(/(?:^  |; )views\.(\w+) = /g, line)) out.views[v] = id; }
    return [id, { text, looks: new Set(all(/\[(data-[a-z0-9-]+)(?=[\]=~^$*|])/g, looks)), draws: new Set(all(/(?<![[\w-])(data-[a-z0-9-]+)(?=[=\s>'"])/g, text)),
      own: new Set([...all(/['",]\s*[\w.#-]*\[(data-[a-z0-9-]+)/g, looks), ...all(/\bdataset\.([A-Za-z0-9]+)/g, text).map(k => 'data-' + k.replace(/[A-Z]/g, c => '-' + c.toLowerCase()))]) }]; }));
  for (const { text } of of.values()) for (const first of [...all(/(?<![\w$.])late\(([^,)]*)/g, text), ...all(/const OPENS = \{([^}]*)\}/g, text)]) for (const name of all(/'([\w$]+)'/g, first)) if (has.has(name)) out.calls[name] = has.get(name);
  for (const f of fs.readdirSync(path.join(root, 'apps')).filter(f => /^\d+\.forms\.js$/.test(f))) for (const { then, made } of Object.values(require(path.join(root, 'apps', f)))) for (const name of [then, made]) if (has.has(name)) out.calls[name] = has.get(name);
  for (const [id, { looks }] of of) if (id) for (const a of looks) if (!of.get('').own.has(a) && [...of].some(([by, x]) => by !== id && x.draws.has(a) && !x.own.has(a))) out.press[a] = id;
  return out;
}
/* What a browser is sent, made once: the parts do not change under a server that runs. On a development copy they do, and it is made again when one did.
     sent('')     what every page shares, as /app.js
     sent(id)     one app's own, as /app.<id>.js. Its last line says that it has come, and hands over what others call of it. A script of an app that its page asks for by itself is <id>.browser
     said()       what a page is told as it is sent (PARTS in page/bring.js): the map, with the version of each app's code and styles (`v`), and which apps have styles of their own (`css`). A page asks for each by its version, so a browser keeps it until it says something else
     shared()     the version of what every page shares
     viewOf(born) the view that stands for an app, by the handle its entity was born with (APP_VIEWS in page/start.js), or for a part of one (PART_VIEWS)
     pages()      the apps a page is drawn of, by the handles their entities were born with
     address(id)  where the page asks for an app's own code: by the version it knows, so a browser keeps it for as long as that app's code stays as it is. (…, 'css') its styles: the server says the colors of now after it */
let made = /** @type {{ mark: string, sent: Map<string, Buffer>, views: Map<string, string>, pages: string[], code: string, names?: { by: Map<string, string>, about: Set<string>, asks: Map<string, string> }, said: { v: Record<string, string>, css: string[] } & ReturnType<typeof map> } | null} */ (null);
/** @returns {NonNullable<typeof made>} */
function now() {
  if (made && !process.env.MENCH_DEV) return made;
  const own = new Set(styled()), mark = process.env.MENCH_DEV ? [...files(), ...scripts(), ...[...own].map(sheetOf), 'page/order.json', 'page/needs.json'].map(f => fs.statSync(path.join(__dirname, f)).mtimeMs).join() : '';
  if (made && made.mark === mark) return made;
  const its = map(), sent = new Map(), v = /** @type {Record<string, string>} */ ({}), keep = (/** @type {string} */ id, /** @type {string} */ text) => { sent.set(id, Buffer.from(text)); v[id] = version(own.has(id) ? text + read(sheetOf(id)) : text); };
  for (const id of ['', ...apps()]) {
    const text = bare(partsOf(id).map(f => read(f)).join('')), does = Object.keys(its.calls).filter(name => its.calls[name] === id);
    keep(id, !id ? text : BEGINS + text + "came('" + id + "', { " + does.join(', ') + ' });\n');
  }
  for (const f of scripts()) { const id = f.slice(5, -3); keep(id, bare(read(f)) + "came('" + id + "', {});\n"); }
  const names = (/** @type {string} */ list) => [...(new RegExp('const ' + list + ' = \\{([^}]*)\\}').exec(read('page/start.js')) || ['', ''])[1].matchAll(/(\w+): '(\w+)'/g)].map(m => /** @type {[string, string]} */ ([m[2].toLowerCase(), m[1]])), paged = names('APP_VIEWS'), views = new Map([...paged, ...names('PART_VIEWS')]);
  const { '': code, ...rest } = v; return (made = { mark, sent, views, pages: paged.map(([b]) => b), code, said: { v: rest, css: [...own], ...its } });
}
const BEGINS = "'use strict'; ";      // the first words of an app's code, on the line its first part begins on
/** `words`: what the app names of Mench and no other does (told), as the server writes it: at the beginning, on the first line, so every line stays where it was @param {string} [id] @param {Buffer} [words] */
const sent = (id = '', words) => { const all = /** @type {Buffer} */ (now().sent.get(id)); return words && all ? Buffer.concat([Buffer.from(BEGINS), words, all.subarray(BEGINS.length)]) : all; };
const said = () => now().said, shared = () => now().code;
const viewOf = (/** @type {string} */ born) => now().views.get(String(born).toLowerCase()), pages = () => now().pages;
const address = (/** @type {string} */ id, kind = 'js') => '/app.' + id + '.' + kind + '?v=' + said().v[id];
// Who says each name in the code, in lower case, read once: `by` name → '' where a shared part does or the parts of several apps, the id of the app whose parts alone do. `about`: the ones a part asks what they say of themselves (ofItself, page/start.js).
// `asks`: in the same way, the forms a window draws in the words of their tree (asForm, page/asks.js), by what each is a form of
function names() {
  const at = now(); if (at.names) return at.names;
  const by = new Map(), about = new Set(), asks = new Map(), says = (/** @type {Map<string, string>} */ of, /** @type {string} */ n, /** @type {string} */ app) => { const had = of.get(n); of.set(n, had === undefined || had === app ? app : ''); };
  for (const [id, code] of at.sent) { const app = id.split('.')[0], text = code.toString(); for (const n of new Set(text.toLowerCase().match(/[a-z][a-z0-9_]*/g))) says(by, n, app); for (const m of text.matchAll(/\bofItself\('(\w+)'\)/g)) about.add(m[1].toLowerCase()); for (const m of text.matchAll(/\basForm\('(\w+)'/g)) says(asks, m[1], app); }
  return (at.names = { by, about, asks });
}
const GOES = [/\blongest\('(\w+)'\)/g, /\bdecides\('(\w+)'\)/g];      // how a part says a number of Mench (page/start.js)
/** The numbers of Mench the page goes by, by the handles they were born with, as a part writes them out: longest('CharactersInAName') */
/** The icons the pages draw by a name: icon('lock'), and each of them where one is chosen, icon(on ? 'lock' : 'unlock'). Each is the cover of an entity (page/icons.js) @returns {string[]} */
const icons = () => [...new Set([...code().matchAll(/\bicon\(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)/g)].flatMap(m => [...m[1].matchAll(/(?:^|[?:]|\|\|)\s*'([a-z][a-z0-9-]*)'/g)].map(x => x[1].replace(/-on$/, ''))))].sort();
const measures = () => [...new Set([...now().sent.values()].flatMap(code => GOES.flatMap(g => [...code.toString().matchAll(g)].map(m => m[1]))))].sort();
/* What Mench says (LEGEND, legendRead in server.js), divided as the code is: { every, own }. `every` is told to every page, `own` (app → what) comes with the code of an app, since its own parts alone name it.
     words   by the handle each was born with: its handle, its name and its icon, and what it says of itself where a part asks for that. An icon is its handle and its cover, and every page has them all
     tree    the menus, in the same way
     most    the numbers a page goes by, such as how long a name may be (longest, page/start.js) and from which rating on a score is good (decides, there too)
     lists   what the window New offers, which comes with it (WRITING)
     asks    what a window asks, in the words of the form it is on Mench (asForm, page/asks.js)
   A name that no part says is told to nobody. `always`: the ones every page needs though no part spells them: the rows of tabs, the apps whose page is said on Mench */
const WRITING = '44403';
/** @param {any} data @param {Iterable<string>} [always] */
function told(data, always = []) {
  const { by, about, asks } = names(), keep = new Set([...always].map(k => k.toLowerCase())), own = /** @type {Map<string, any>} */ (new Map([[WRITING, { lists: data.lists }]])), every = { ...data, words: {}, tree: {}, most: {}, asks: undefined, lists: undefined, mark: undefined };
  const put = (/** @type {string} */ kind, /** @type {string} */ k, /** @type {any} */ x, app = keep.has(k) || /^icon/.test(k) ? '' : by.get(k)) => { if (app === undefined) return; if (app && !own.has(app)) own.set(app, {}); const at = app ? own.get(app) : every; (at[kind] = at[kind] || {})[k] = x; };
  for (const [k, w] of Object.entries(data.words)) put('words', k, /^icon/.test(k) ? { handle: w.handle, cover: w.cover } : { handle: w.handle, name: w.name, cover: w.cover, about: about.has(k) ? w.about : undefined });
  for (const [k, t] of Object.entries(data.tree)) put('tree', k, t); for (const [k, n] of Object.entries(data.most || {})) put('most', k, n); for (const [k, list] of Object.entries(data.asks || {})) put('asks', k, list, asks.get(k));
  return { every, own };
}
/* The two as a browser reads them: a script every page asks for, and the first words of an app's code (tell in page/start.js). tools/proof.js reads them back */
const asCode = { every: (/** @type {any} */ x) => 'window.MENCH_WORDS = ' + JSON.stringify(x) + ';\n', own: (/** @type {any} */ x) => 'tell(' + JSON.stringify(x) + '); ' };

module.exports = { OPEN, CLOSE, files, read, code, appOf, apps, partsOf, scripts, styled, sheetOf, styles, version, map, bare, bareCss, sent, said, shared, viewOf, pages, address, names, icons, measures, told, asCode, parts, where, sentAt };

if (require.main === module) {
  const arg = process.argv[2] || '', all = parts();
  if (/^(\d+:)?\d+$/.test(arg)) { const [line, id = ''] = arg.split(':').reverse(), w = sentAt(Number(line), id); console.log(w ? w.file + ':' + w.line : 'Line ' + line + ' is not in a part of ' + (id ? '/app.' + id + '.js' : '/app.js') + '.'); }
  else if (arg) { let found = 0; for (const p of all) p.src.split('\n').forEach((l, i) => { if (l.includes(arg)) { found++; console.log(p.file + ':' + (i + 1) + ': ' + l.trim().slice(0, 140)); } }); if (!found) console.log('No part says ' + arg + '.'); }
  else { for (const p of all) console.log(String(p.line).padStart(6) + '  ' + String(p.lines).padStart(5) + ' lines  ' + p.file); console.log(all.length + ' parts, ' + (all.reduce((n, p) => n + p.lines, 0) + 2) + ' lines joined'); }
}
