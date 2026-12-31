// @ts-check
// https://mench.com/@3898679 Interface
// What a page needs of another company, sent from here. What Mench is, in full: https://mench.com/about
'use strict';
/* A font or an icon of somebody else's is asked for once, by the server, and sent from this site: so a browser asks nobody but Mench, a page waits for no second server, and no other company learns who reads what.
   Who may be asked, and for what, is said by whoever uses this (apps/42582.fontfiles.js, apps/3898679.iconfiles.js): nothing here is asked because a browser named it.

     const here = require('./fromhere')({ log })
     await here.once(key, make)      what `make` gives, made once however many wait for it. null where it failed, and it is not tried again for half a minute
     await here.file(key, url, is)   the bytes at an address, where `is(bytes)` holds. Kept in memory: once there is no more room, the one asked for longest ago goes
     await here.text(url)            the words at an address, asked for now

   And how a stylesheet of theirs is read: rules(css), [what each is for, what it says] in their order, and says(body), what one of them says, by the name of each thing. */
const WAIT = 30000;
// a company that answers a browser with what that browser can read answers this one with the smallest files
const BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

/** @param {{ ask?: (url: string) => Promise<{ status: number, body: Buffer }>, now?: () => number, log?: (line: string) => void, most?: number }} [at] `most`: how many bytes of files are kept */
const fromHere = ({ now = Date.now, log = () => {}, most = 24e6, ask = async url => { const r = await fetch(url, { headers: { 'user-agent': BROWSER, referer: 'https://mench.com/' }, redirect: 'error', signal: AbortSignal.timeout(8000) }); return { status: r.status, body: Buffer.from(await r.arrayBuffer()) }; } } = {}) => {
  const files = new Map(), under = new Map(), failed = new Map(); let held = 0;
  /** @param {string} key @param {() => Promise<any>} make @returns {Promise<any>} */
  function once(key, make) {
    if (under.has(key)) return under.get(key); if ((failed.get(key) || 0) > now()) return Promise.resolve(null);
    const p = make().catch(e => { failed.set(key, now() + WAIT); log(key.split('?')[0].slice(0, 80) + ' did not come: ' + String((e && e.message) || e).slice(0, 120)); return null; }).finally(() => under.delete(key)); under.set(key, p); return p;
  }
  const got = async (/** @type {string} */ url) => { const r = await ask(url); if (r.status !== 200) throw new Error(new URL(url).host + ' answered ' + r.status); return r.body; };
  const text = async (/** @type {string} */ url) => (await got(url)).toString('utf8');
  /** @param {string} key @param {string} url @param {(b: Buffer) => boolean} is @returns {Promise<Buffer | null>} */
  async function file(key, url, is) {
    const had = files.get(key); if (had) { files.delete(key); files.set(key, had); return had; }
    return once(key, async () => { const b = await got(url); if (!is(b)) throw new Error('it is not what was asked for'); files.set(key, b); held += b.length; for (const [k, x] of files) { if (held <= most || k === key) break; files.delete(k); held -= x.length; } return b; });
  }
  return { once, file, text };
};
/** a font in the form browsers read best @param {Buffer} b */
const woff2 = b => b.subarray(0, 4).toString('latin1') === 'wOF2';
/** A stylesheet as its rules, without its comments. A sign inside quotes is no sign @param {string} css @returns {[string, string][]} */
function rules(css) {
  const s = String(css).replace(/\/\*[\s\S]*?\*\//g, ''), out = /** @type {[string, string][]} */ ([]); let from = 0, open = 0, deep = 0;
  for (const m of s.matchAll(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[{}]/g)) { if (m[0] === '{') { if (!deep++) open = m.index; } else if (m[0] === '}' && !--deep) { out.push([s.slice(from, open).trim(), s.slice(open + 1, m.index)]); from = m.index + 1; } }
  return out;
}
/** @param {string} body @returns {Record<string, string>} */
const says = body => Object.fromEntries(body.split(';').map(l => l.trim()).filter(l => l.includes(':')).map(l => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));
module.exports = Object.assign(fromHere, { woff2, rules, says });
