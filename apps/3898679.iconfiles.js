// @ts-check
// App 3898679 on mench.com: Interface (@Interface). The icons, sent by Mench itself. What Mench is, in full: https://mench.com/about
'use strict';
/* Every icon is one of Font Awesome's, from the kit of whoever runs this Mench, whose plan lets them serve the kit themselves. The server asks for the kit's styles as it starts, and sends what a page needs of
   them with the addresses of this site; a file of icons is asked for once too (fromhere.js), when the first page needs it. So a browser asks nobody but Mench for an icon.

     /icons.css                       every icon, and the faces of the styles nearly all of them are worn in: solid, regular and brands
     /icons.more.css                  the faces of every other style, and the names an earlier Font Awesome had ("fa fa-envelope-o"): a page brings it with the first icon that needs one of them (page/icons.js)
     /icons/<version>/<file>.woff2    a file of the kit's

   A page waits for none of it: until it is here its icons are the small set of web/icons.js. Where Font Awesome does not answer the server, a page brings the kit from Font Awesome (`tag`).
   An icon uploaded into the kit itself stands in a sheet of its own there, which is not brought: this kit has none. */
const { createHash } = require('crypto'), fromHere = require('../fromhere'), { rules, says } = fromHere;
const KIT = 'https://kit.fontawesome.com/fbf7f3ae67.js', FILES = 'ka-p.fontawesome.com', HERE = '/icons';
const FILE = /^pro-fa-[a-z-]{1,40}-\d{3}-\d{1,3}\.woff2$/, PATH = /^\/(\d{1,2}\.\d{1,3}\.\d{1,3})\/([a-z0-9-]{1,60}\.woff2)$/, FACED = /url\(\/icons\/[\d.]+\/([a-z0-9.-]+)\)/;
const USUAL = new Set(['Brands 400', 'Pro 400', 'Pro 900']), MOVES = new Set(['@keyframes', '@media', '@supports']);      // the styles nearly every icon is worn in, and the rules of a stylesheet that hold others

/** What the kit's styles come to here: `all`, what every page has, and `more`, the faces of the styles few icons are worn in. A face of an earlier Font Awesome, and whatever asks for anything but a file of the kit's, is left out. Pure
    @param {string} css @param {string} version @returns {{ all: string, more: string }} */
function own(css, version) {
  const said = (/^\s*\/\*[\s\S]*?\*\//.exec(css) || [''])[0].trim(), all = /** @type {string[]} */ ([]), more = /** @type {string[]} */ ([]), family = 'Font Awesome ' + version.split('.')[0] + ' ';
  for (const [on, body] of rules(css)) {
    if (on !== '@font-face') { if (!/url\(/i.test(body) && (on[0] !== '@' || MOVES.has(on.split(/[ (]/)[0]))) all.push(on + '{' + body + '}'); continue; }
    const x = says(body), of = (x['font-family'] || '').replace(/"/g, ''), file = (/^url\((?:\.\.\/webfonts\/)([^)?]+)\)$/.exec(x.src || '') || [])[1] || ''; if (!of.startsWith(family) || !FILE.test(file)) continue;
    (USUAL.has(of.slice(family.length) + ' ' + x['font-weight']) ? all : more).push([on, Object.entries({ ...x, src: 'url(' + HERE + '/' + version + '/' + file + ') format("woff2")' }).map(([k, v]) => k + ':' + v).join(';') + '}'].join('{'));
  }
  return { all: said + '\n' + all.join('\n'), more: said + '\n' + more.join('\n') };
}

/** @param {{ ask?: any, now?: () => number, log?: (line: string) => void, most?: number }} [how] */
module.exports = (how = {}) => {
  const here = fromHere(how); let kit = /** @type {{ v: string, base: string, sheets: Record<string, { v: string, text: Buffer }> } | null} */ (null);
  /** asks for the kit: true once its styles are here */
  const begin = async () => !!kit || !!(await here.once(KIT, async () => {
    const m = /FontAwesomeKitConfig\s*=\s*(\{[^;]*\});/.exec(await here.text(KIT)), set = m && JSON.parse(m[1]); if (!set || !/^\d+\.\d+\.\d+$/.test(set.version) || new URL(set.baseUrl).host !== FILES) throw new Error('the kit does not say where its styles are');
    const base = set.baseUrl + '/releases/v', styles = async (/** @type {string} */ name) => own(await here.text(base + set.version + '/css/' + name + '.min.css?token=' + encodeURIComponent(set.token)), set.version), { all, more } = await styles('pro'), old = (await styles('pro-v4-shims').catch(() => ({ all: '' }))).all; const one = (all.match(FACED) || [])[1]; if (!one || !all.includes('{--fa:')) throw new Error('its styles say no icon');
    if (!(await here.file('/' + set.version + '/' + one, base + set.version + '/webfonts/' + one, fromHere.woff2))) throw new Error('its files do not come');      // (its styles without its files would draw nothing)
    const v = createHash('sha256').update(all + more + old).digest('hex').slice(0, 10); kit = { v, base, sheets: { '/icons.css': { v, text: Buffer.from(all) }, '/icons.more.css': { v, text: Buffer.from(more + '\n' + old) } } }; return kit;
  }));
  /** the styles at an address, once they are here @param {string} url */
  const sheet = url => (kit && kit.sheets[url]) || null;
  /** @param {string} path what follows /icons: one file @returns {Promise<Buffer | null>} */
  const file = async path => { const p = PATH.exec(path); return kit && p && FILE.test(p[2]) ? here.file(path, kit.base + p[1] + '/webfonts/' + p[2], fromHere.woff2) : null; };
  /** what brings the icons to a page that waits for nothing: these, or the kit itself while they are not here, which is asked for behind whoever asks */
  const tag = () => { if (kit) return '<link rel="stylesheet" href="/icons.css?v=' + kit.v + '" media="print" onload="this.media=\'all\';window.MENCH_KIT=\'' + kit.v + '\'">'; begin().catch(() => {}); return '<script src="' + KIT + '" crossorigin="anonymous" async></script>'; };
  return { begin, sheet, file, tag };
};
Object.assign(module.exports, { own, KIT });
