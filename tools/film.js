// https://mench.com/@12853345 Drawn Films
// Draws a film of Mench anew, as its drawing in the code says it. What Mench is, in full: https://mench.com/about
//
//   node tools/film.js                   the films there are: each by the name of its drawing, and how long it is
//   node tools/film.js rounds            draws it: rounds.mp4, 1080 by 1920, in the folder of the moment (it says where)
//   node tools/film.js rounds look       six moments of it side by side, as rounds.png: to look at before the film is made
//   node tools/film.js rounds 30 24      at 30 pictures a second, and as finely as 24 says to ffmpeg (less is finer and heavier). 30 and 26 where nothing is said
//
// A drawing is a function of t, from 0 to 1, on the stage (tools/film.stage.js); the files beside it hold the films, a file for each tree. Each film stands under
// @DrawnFilms on Mench with the name of its drawing, and the site makes a task where the intent that shows one was changed since (apps/12853345.js). How a film
// that was drawn anew takes the place of the one before: apps/12853345.md.
//
// It needs what the machine of whoever runs it has, and no package: Chrome (CHROME=<where it is>, where it is not found by its name) and ffmpeg. Chrome opens a
// page this serves, the page draws each picture and sends it here, and ffmpeg makes the film of them. The films are set in Source Sans 3 and Roboto Mono: where
// Chrome has one of them not, this says how to bring it, and FONTS=<folder> says where they lie.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), { spawn, spawnSync } = require('child_process');
const PARTS = ['film.stage.js', 'film.about.js', 'film.burn.js'];      // the stage first, then the films
const SET_IN = [['Source Sans 3', 'source-sans-3'], ['Roboto Mono', 'roboto-mono']], WEIGHTS = [400, 500, 600, 700];      // a font, and the package of @fontsource it comes in

/* A canvas that takes whatever is drawn on it and shows nothing: for reading which films there are where no browser is, and for the test that runs every drawing */
function standIn() {
  const shade = { addColorStop() {} }, gives = /** @type {Record<string, any>} */ ({ measureText: (/** @type {string} */ s) => ({ width: String(s).length * 20 }), createLinearGradient: () => shade, createRadialGradient: () => shade, createConicGradient: () => shade,
    createPattern: () => ({}), getImageData: (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), getShaderParameter: () => true, getProgramParameter: () => true });
  const surface = () => new Proxy(/** @type {Record<string | symbol, any>} */ ({}), { get: (kept, k) => (k in kept ? kept[k] : gives[String(k)] || (() => ({}))), set: (kept, k, v) => { kept[k] = v; return true; } });
  const canvas = () => { const held = new Map(); return { width: 0, height: 0, getContext: (/** @type {string} */ kind) => held.get(kind) || held.set(kind, surface()).get(kind), toBlob: (/** @type {Function} */ done) => done(null) }; };
  return { document: { getElementById: canvas, createElement: canvas, fonts: { load: async () => [], check: () => true } }, OffscreenCanvas: function () { return canvas(); } };
}
/** The films there are, each by the name of its drawing: { name: { seconds, draw } }, read here on a canvas that shows nothing */
function films() {
  const g = /** @type {any} */ (globalThis), had = { document: g.document, OffscreenCanvas: g.OffscreenCanvas, stage: g.stage };
  try { Object.assign(g, standIn()); for (const f of PARTS) { delete require.cache[require.resolve('./' + f)]; require('./' + f); } return g.stage.films; } finally { Object.assign(g, had); }
}

/* What the page does once the stage and the films are there: it draws the film that was asked for, picture by picture, and sends each here */
async function drive() {
  const { document, location } = /** @type {any} */ (globalThis), { films, show, cv } = /** @type {any} */ (globalThis).stage, ask = new URLSearchParams(location.search);
  const send = (/** @type {string} */ what, /** @type {any} */ body) => fetch('/' + what, { method: 'POST', body }), jpeg = (/** @type {any} */ c, /** @type {string} */ kind) => new Promise(done => c.toBlob(done, kind, .96));
  try {
    const name = ask.get('film') || '', fps = Number(ask.get('fps')) || 30, fonts = (ask.get('fonts') || '').split('|').filter(Boolean);
    if (!films[name]) return await send('failed', 'no film is drawn by the name ' + name);
    // a font is there where a text is as wide in it whatever would stand in for it
    const x = document.createElement('canvas').getContext('2d'), wideIn = (/** @type {string} */ font) => { x.font = '600 40px ' + font; return x.measureText('Mench 0123 @#').width; };
    await Promise.all(fonts.flatMap(f => [400, 600, 700].map(w => document.fonts.load(w + ' 40px "' + f + '"').catch(() => []))));
    const lacks = fonts.filter(f => wideIn('"' + f + '", monospace') !== wideIn('"' + f + '", serif'));
    if (lacks.length) return await send('lacks', lacks.join('|'));
    if (ask.get('look')) {
      const at = [0, .2, .4, .6, .8, .98], s = .28, w = Math.round(cv.width * s), h = Math.round(cv.height * s), sheet = document.createElement('canvas'); sheet.width = w * at.length + 8 * (at.length - 1); sheet.height = h;
      const to = sheet.getContext('2d'); to.fillStyle = '#444'; to.fillRect(0, 0, sheet.width, sheet.height); at.forEach((t, i) => { show(name, t); to.drawImage(cv, i * (w + 8), 0, w, h); });
      await send('picture', await jpeg(sheet, 'image/png'));
    } else { const all = Math.round(films[name].seconds * fps); for (let i = 0; i < all; i++) { show(name, i / all); await send('picture', await jpeg(cv, 'image/jpeg')); } }
    await send('done', '');
  } catch (e) { await send('failed', String((e && /** @type {any} */ (e).stack) || e)); }
}

/** Where Chrome is on this machine, or '' */
const chrome = () => [process.env.CHROME, 'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome'].find(c => c && spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0) || '';
/* The fonts of a folder as a page asks for them: [the rules of its style, Map(the address a file is asked by → where it lies)]. A folder holds the packages of @fontsource, each with its files */
function fontsOf(/** @type {string} */ dir) {
  const rules = [], at = new Map();
  for (const [family, pack] of dir ? SET_IN : []) for (const w of WEIGHTS) { const file = pack + '-latin-' + w + '-normal.woff2', lies = path.join(dir, pack, 'files', file); if (fs.existsSync(lies)) { at.set('/font/' + file, lies); rules.push('@font-face{font-family:"' + family + '";font-weight:' + w + ';src:url(/font/' + file + ') format("woff2")}'); } }
  return /** @type {[string, Map<string, string>]} */ ([rules.join(''), at]);
}

/** Draws one film, or six moments of it. Gives where it lies and how many pictures it is of
    @param {string} name @param {{ look?: boolean, fps?: number, fine?: number, to?: string, say?: (line: string) => void }} [how] */
async function draw(name, { look = false, fps = 30, fine = 26, to = os.tmpdir(), say = () => {} } = {}) {
  const browser = chrome(); if (!browser) throw new Error('Chrome is not on this machine by any of its names: say where it is, as CHROME=/path/to/chrome');
  if (!look && spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status !== 0) throw new Error('ffmpeg is not on this machine: a film is made of its pictures by it');
  const [rules, fontAt] = fontsOf(process.env.FONTS || ''), out = path.join(to, name + (look ? '.png' : '.mp4')), own = fs.mkdtempSync(path.join(os.tmpdir(), 'film-'));
  const page = '<!doctype html><meta charset="utf-8"><style>' + rules + '</style><body style="margin:0;background:#000"><canvas id="c"></canvas>' + PARTS.map(f => '<script type="module" src="/' + f + '"></script>').join('') + '<script type="module" src="/drive.js"></script></body>';
  const ff = look ? null : spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(fps), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(fine), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  let pictures = 0, last = Date.now(), /** @type {any} */ run = null, /** @type {(v?: any) => void} */ over = () => {}, /** @type {(e: Error) => void} */ broke = () => {}; const ended = new Promise((yes, no) => { over = yes; broke = no; });
  const server = http.createServer((req, res) => {
    const u = new URL(req.url || '/', 'http://film'), what = u.pathname.slice(1), give = (/** @type {string} */ type, /** @type {any} */ body) => { res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }); res.end(body); };
    if (req.method === 'GET') return what === '' ? give('text/html; charset=utf-8', page) : PARTS.includes(what) ? give('text/javascript; charset=utf-8', fs.readFileSync(path.join(__dirname, what))) : what === 'drive.js' ? give('text/javascript; charset=utf-8', '(' + drive + ')();')
      : fontAt.has(u.pathname) ? give('font/woff2', fs.readFileSync(/** @type {string} */ (fontAt.get(u.pathname)))) : (res.writeHead(404), res.end());
    const all = /** @type {Buffer[]} */ ([]); req.on('data', d => all.push(d)).on('end', async () => {
      const body = Buffer.concat(all); last = Date.now();
      try {
        if (what === 'picture') { pictures++; if (ff) { if (!ff.stdin.write(body)) await new Promise(done => ff.stdin.once('drain', done)); } else fs.writeFileSync(out, body); }
        else if (what === 'done') over();
        else if (what === 'lacks') broke(new Error('The films are set in ' + SET_IN.map(f => f[0]).join(' and ') + ', and this Chrome has no ' + String(body).split('|').join(' and no ') + '. They are free. Bring them with\n  npm install --no-save --prefix ' + path.join(os.tmpdir(), 'fonts') + ' ' + SET_IN.map(f => '@fontsource/' + f[1]).join(' ') + '\nand run this again with FONTS=' + path.join(os.tmpdir(), 'fonts', 'node_modules', '@fontsource') + ' before it'));
        else if (what === 'failed') broke(new Error('the page could not draw it: ' + String(body).slice(0, 600)));
      } catch (e) { broke(/** @type {Error} */ (e)); }
      give('text/plain', 'ok');
    });
  });
  await new Promise(done => server.listen(0, '127.0.0.1', () => done(null)));
  const { port } = /** @type {any} */ (server.address()), quiet = setInterval(() => { if (Date.now() - last > 90000) broke(new Error('nothing came from Chrome for a minute and a half' + (pictures ? ', after ' + pictures + ' pictures' : ': it may not have started'))); }, 5000);
  try {
    run = spawn(browser, ['--headless=new', '--no-sandbox', '--no-first-run', '--no-proxy-server', '--mute-audio', '--hide-scrollbars', '--user-data-dir=' + own, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
      'http://127.0.0.1:' + port + '/?film=' + encodeURIComponent(name) + '&fps=' + fps + (look ? '&look=1' : '') + '&fonts=' + encodeURIComponent(SET_IN.map(f => f[0]).join('|'))], { stdio: 'ignore' });
    run.on('error', broke); say('Chrome draws ' + name + (look ? ', six moments of it' : ', ' + fps + ' pictures a second')); await ended;
    if (ff) { const made = new Promise(done => ff.on('close', done)); ff.stdin.end(); if (await made) throw new Error('ffmpeg could not make the film of its pictures'); }
    return { at: out, pictures, bytes: fs.statSync(out).size };
  } finally { clearInterval(quiet); if (run) run.kill('SIGKILL'); if (ff && ff.exitCode === null) ff.kill('SIGKILL'); server.close(); fs.rm(own, { recursive: true, force: true }, () => {}); }
}

module.exports = { PARTS, standIn, films, draw };
if (require.main === module) (async () => {
  const [name, ...rest] = process.argv.slice(2), all = films();
  if (!name) return console.log(Object.entries(all).map(([n, f]) => n.padEnd(10) + ' ' + f.seconds + ' s').join('\n') + '\n\n' + Object.keys(all).length + ' films. node tools/film.js <name> draws one; node tools/film.js <name> look shows six moments of it first');
  if (!all[name]) throw new Error('no film is drawn by the name ' + name + ': node tools/film.js says which there are');
  const look = rest[0] === 'look', t0 = Date.now(), made = await draw(name, { look, fps: Number(rest[0]) || 30, fine: Number(rest[1]) || 26, say: line => console.log(line) });
  console.log(made.at + ': ' + (look ? '' : made.pictures + ' pictures, ') + Math.max(1, Math.round(made.bytes / 1024)) + ' KB, in ' + Math.round((Date.now() - t0) / 1000) + ' s' + (look ? '' : '. How it takes the place of the film before: apps/12853345.md'));
})().catch(e => { console.error(String((e && e.message) || e)); process.exit(1); });
