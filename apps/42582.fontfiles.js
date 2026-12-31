// @ts-check
// App 42582 on mench.com: Design (@DiscoveryDesign). The files of the fonts, sent by Mench itself.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Every font a page is drawn in is one of Google Fonts, which are open: whoever uses one may serve it. The server asks Google for the stylesheet of a family once, and sends what it says with the addresses of this
   site; a file it names is asked for once too, when the first page needs it, and kept in memory. So a browser asks nobody but Mench: a page waits for no second server, and Google learns of no visitor.

     /fonts/css2?family=…, /fonts/css?family=…        the stylesheet of families Mench offers (42582.fonts.js), or of those web/styles.css is written with (BASE), and of no other
     /fonts/s/<family>/<version>/<file>.woff2         a file of a family one of them named

   The families of BASE go out inside the stylesheet every page shares (`faces`, server.js, sheet), so no page asks for them apart. Until Google has answered, and where it does not, a page is
   drawn in the fonts of the device, and it is asked again a little later. */
const { createHash } = require('crypto'), fromHere = require('../fromhere'), { rules, says } = fromHere;
const GOOGLE = 'https://fonts.googleapis.com', FILES = 'https://fonts.gstatic.com', HERE = '/fonts';
// what web/styles.css names in --font, --mono and beside them, and which of them a page is read in
const BASE = '/css2?family=Bodoni+Moda:wght@700&family=Dancing+Script:wght@600&family=Roboto+Mono:wght@400;500&family=Rubik:wght@400;500;700&display=swap', READ = 'Rubik';
const FILE = /^\/s\/([a-z0-9]{1,60})\/v\d{1,4}\/[A-Za-z0-9_-]{1,400}\.woff2$/;
// what may stand in a face, and nothing else does
const MAY = { 'font-family': /^[A-Za-z0-9 ]{1,60}$/, 'font-style': /^[a-z]{1,10}$/, 'font-weight': /^\d{1,4}(?: \d{1,4})?$/, 'font-stretch': /^[\d.% ]{1,20}$/, 'unicode-range': /^[Uu+0-9A-Fa-f?,-]{1,4000}$/ };
const same = (/** @type {string} */ s) => { try { return decodeURIComponent(String(s).replace(/\+/g, ' ')); } catch (e) { return ''; } };      // (a browser may write | and : the long way)

/** What Google's stylesheet says, said again in as many words as a page needs and with the files here. Whatever is no face is left out. `plain`: the file with the plain letters of the first family, or of the one that is asked for
    @param {string} css @param {string} [read] */
function own(css, read = '') {
  const faces = /** @type {string[]} */ ([]), families = new Set(); let plain = '';
  for (const [on, body] of rules(css)) {
    const x = says(body), src = /^url\(([^)\s]{1,600})\)/.exec(x.src || ''), at = src && src[1].startsWith(FILES) ? src[1].slice(FILES.length) : '', f = FILE.exec(at); if (on !== '@font-face' || !f) continue;
    const face = { ...x, 'font-family': (x['font-family'] || '').replace(/^['"]|['"]$/g, ''), 'unicode-range': (x['unicode-range'] || '').replace(/\s+/g, '') }, said = Object.entries(MAY).filter(([k]) => face[k]); if (!face['font-family'] || !said.every(([k, may]) => may.test(face[k]))) continue;
    families.add(f[1]); if (!plain && (!read || face['font-family'] === read) && face['unicode-range'].toUpperCase().startsWith('U+0000-')) plain = HERE + at;
    faces.push(['@font-face', said.map(([k]) => k + ':' + (k === 'font-family' ? '"' + face[k] + '"' : face[k])).join(';') + ';font-display:swap;src:url(' + HERE + at + ') format("woff2")}'].join('{'));
  }
  return { css: faces.join('\n'), families: [...families], plain };
}

/** @param {{ offered: () => Promise<string[]>, ask?: any, now?: () => number, log?: (line: string) => void, most?: number }} at `offered`: the stylesheets of the fonts Mench offers, as 42582.fonts.js names them */
module.exports = ({ offered, ...how }) => {
  const here = fromHere(how), sheets = new Map(), known = new Set(), plain = new Map(); let mark = '';
  /** @param {string} query what follows /fonts: a stylesheet as Google is asked for it @returns {Promise<string | null>} */
  async function sheet(query) {
    const key = same(query), had = sheets.get(key); if (had !== undefined) return had;
    const is = [BASE, ...(await offered()).map(h => h.slice(HERE.length))].find(q => same(q) === key); if (!is) return null;
    return here.once(is, async () => { const got = own(await here.text(GOOGLE + is), is === BASE ? READ : ''); if (!got.css) throw new Error('Google Fonts named no file'); got.families.forEach(f => known.add(f)); sheets.set(key, got.css); plain.set(key, got.plain); if (is === BASE) mark = createHash('sha256').update(got.css).digest('hex').slice(0, 8); return got.css; });
  }
  /** @param {string} path what follows /fonts: one file @returns {Promise<Buffer | null>} */
  const file = async path => { const f = FILE.exec(path); return f && known.has(f[1]) ? here.file(path, FILES + path, fromHere.woff2) : null; };
  /** the faces every page is drawn with, or '' until they are here: asked for behind whoever asks */
  const faces = () => { const had = sheets.get(same(BASE)); if (had === undefined) sheet(BASE).catch(() => {}); return had || ''; };
  /** the file with the plain letters a page is read in, once its stylesheet is here: it is on its way before the styles are read @param {string} [href] */
  const first = (href = HERE + BASE) => plain.get(same(href.slice(HERE.length))) || '';
  return { sheet, file, faces, first, mark: () => mark, begin: () => sheet(BASE) };
};
Object.assign(module.exports, { HERE, BASE, own });
