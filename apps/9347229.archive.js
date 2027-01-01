// @ts-check
// App 9347229 on mench.com: Genie Law (@GenieLaw). A code of laws that a state hands out to programs as one archive.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Some states turn programs away from the pages of their code, or build those in the browser, and hand the same code out to programs as one archive (.zip), new every day or every week. A rule names the section it stands on there by an address a
   browser opens as well, on the list of what there is:

     California    https://downloads.leginfo.legislature.ca.gov/?lawCode=CIV&sectionNum=1864.    a table of all sections, and the words of each in a file of its own
     New Jersey    https://pub.njleg.gov/statutes/?section=2C:20-8                               all of them in one text

   An archive is a hundred megabytes and a section of it two kilobytes, so what is not needed is not fetched: the list of its contents stands at its end, and each file in it is asked for alone. What was read of an archive is kept while one section
   after the other is asked for, and let go of soon after the last. */
const inflate = require('util').promisify(require('zlib').inflateRaw);
const KEPT = 120000, MOST = 3e8, END = Buffer.from('PK\x05\x06'), ENTRY = 0x02014b50;

/** Who hands its laws out so: where, the files the newest of which is read, what of an address names a section, and its words
    @type {{ at: string, files: RegExp, names: (p: URLSearchParams) => string[] | null, read: (zip: any, names: string[], as: { plain: (html: any) => string, lines: (t: string) => string }) => Promise<string> }[]} */
const HANDED = [
  { at: 'https://downloads.leginfo.legislature.ca.gov/', files: /\bpubinfo_20\d\d\.zip\b/g,
    names: p => { const code = p.get('lawCode') || '', num = p.get('sectionNum') || ''; return /^[A-Z]{2,4}$/.test(code) && /^\d[\w.-]*\.$/.test(num) ? [code, num] : null; },
    read: async (zip, [code, num], { plain }) => {
      const rows = await zip.file('LAW_SECTION_TBL.dat', true), its = '`' + code + '`\t`' + num + '`', out = [];
      for (let i = rows.indexOf(its); i >= 0; i = rows.indexOf(its, i + 1)) {
        const end = rows.indexOf('\n', i), c = rows.toString('utf8', rows.lastIndexOf('\n', i) + 1, end < 0 ? rows.length : end).split('\t').map(x => x.trim().replace(/^`|`$/g, '')); if (c[15] !== 'Y') continue;
        // when it was last changed, and by which act, stands behind its first line: a section may be longer than what is compared of it
        const [first, ...rest] = plain(String(await zip.file(c[14]))).split('\n'); out.push([num + ' ' + first, '(' + c[13].replace(/\s+/g, ' ') + ')', ...rest].join('\n'));
      }
      return out.join('\n');
    } },
  { at: 'https://pub.njleg.gov/statutes/', files: /\bSTATUTES-TEXT\.zip\b/g,
    names: p => { const num = p.get('section') || ''; return /^\d+[A-Z]?:[\w.-]+$/.test(num) ? [num] : null; },
    read: async (zip, [num], { lines }) => {
      const text = await zip.file(/\.txt$/i, true), starts = []; for (let i = text.indexOf('\n' + num); i >= 0; i = text.indexOf('\n' + num, i + 1)) if (!/^(?:[\w-]|\.\d)/.test(text.toString('latin1', i + 1 + num.length, i + 3 + num.length))) starts.push(i + 1);
      return starts.length ? lines(text.toString('utf8', starts[0], Math.min(starts[starts.length - 1] + 40000, starts[0] + 200000))) : '';
    } }
];
/** The one an address is of, and the section it names @param {string} url */
function named(url) { let u; try { u = new URL(url); } catch { return null; } const h = HANDED.find(x => x.at === u.origin + u.pathname), names = h && h.names(u.searchParams); return h && names ? { h, names } : null; }

/** An archive at an address, of which only what is asked for is fetched @param {(range: string) => Promise<any>} ask its bytes from one to another, or the last so many, as fetch answers */
async function opened(ask) {
  let all = /** @type {Buffer | null} */ (null); const bytes = async (/** @type {string} */ range) => { const r = await ask('bytes=' + range); if (r.status !== 206 && r.status !== 200) throw new Error('answered ' + r.status); const b = Buffer.from(await r.arrayBuffer()); if (r.status === 200) all = b; return b; };      // (one that knows of no parts sends all of it)
  const part = async (/** @type {number} */ from, /** @type {number} */ to) => (all ? all.subarray(from, to) : bytes(from + '-' + (to - 1))), last = (await bytes('-1000')).subarray(-1000), e = last.lastIndexOf(END); if (e < 0) throw new Error('is no archive');
  const from = last.readUInt32LE(e + 16), list = await part(from, from + last.readUInt32LE(e + 12)), kept = new Map();
  /** Where the list speaks of a file, by its name or by what its name is like @param {string | RegExp} name */
  const entry = name => {
    if (typeof name === 'string') { for (let i = list.indexOf(name); i >= 0; i = list.indexOf(name, i + 1)) if (i >= 46 && list.readUInt32LE(i - 46) === ENTRY && list.readUInt16LE(i - 18) === name.length) return i - 46; return -1; }
    for (let p = 0; p + 46 <= list.length && list.readUInt32LE(p) === ENTRY; p += 46 + list.readUInt16LE(p + 28) + list.readUInt16LE(p + 30) + list.readUInt16LE(p + 32)) if (name.test(list.toString('latin1', p + 46, p + 46 + list.readUInt16LE(p + 28)))) return p; return -1;
  };
  const read = async (/** @type {string | RegExp} */ name) => {
    const p = entry(name); if (p < 0) throw new Error('holds no ' + name); const at = list.readUInt32LE(p + 42), long = list.readUInt32LE(p + 20), some = await part(at, Math.min(from, at + 30 + list.readUInt16LE(p + 28) + 300 + long)), begins = 30 + some.readUInt16LE(26) + some.readUInt16LE(28);
    const its = some.length < begins + long ? await part(at + begins, at + begins + long) : some.subarray(begins, begins + long); return list.readUInt16LE(p + 10) ? /** @type {Buffer} */ (await inflate(its, { maxOutputLength: MOST })) : its;
  };
  return { /** What a file in it holds. The one every section is looked up in is kept @param {string | RegExp} name @param {boolean} [keep] */ file: (name, keep = false) => { if (!keep) return read(name); const k = String(name); if (!kept.has(k)) kept.set(k, read(name)); return kept.get(k); } };
}

/** @param {{ fetcher?: any, headers?: any, plain: (html: any) => string, lines: (t: string) => string, kept?: number }} at plain, lines: how the check reads a page (apps/9347229.check.js) */
const Archive = ({ fetcher = fetch, headers = {}, plain, lines, kept = KEPT }) => {
  const open = new Map(), get = (/** @type {string} */ url, more = {}) => fetcher(url, { redirect: 'follow', signal: AbortSignal.timeout(120000), headers: { ...headers, ...more } });
  /** The newest archive of one of them, opened once for all the sections that are asked for one after the other @param {typeof HANDED[0]} h */
  const zipOf = h => {
    const had = open.get(h); if (had) clearTimeout(had.ends); const zip = had ? had.zip : (async () => { const r = await get(h.at); if (!r.ok) throw new Error('answered ' + r.status); const name = [...new Set(Buffer.from(await r.arrayBuffer()).toString('latin1').match(h.files) || [])].sort().pop(); if (!name) throw new Error('names no archive'); return opened(range => get(h.at + name, { range })); })();
    const its = { zip, ends: setTimeout(() => { if (open.get(h) === its) open.delete(h); }, kept) }; its.ends.unref(); open.set(h, its); zip.catch(() => { if (open.get(h) === its) open.delete(h); }); return zip;
  };
  /** The words of the section an address names, '' where the archive holds no such one @param {string} url @returns {Promise<string>} */
  return async url => { const its = named(url); return its ? its.h.read(await zipOf(its.h), its.names, { plain, lines }) : ''; };
};
/** Is a section of such an archive meant? @param {string} url */
const holds = url => !!named(url);
/** What tells the day on which an address has its turn: of one archive every section has the same, so that it is opened once in a turn @param {string} url */
const turnOf = url => { const its = named(url); return its ? its.h.at : url; };
module.exports = Object.assign(Archive, { holds, turnOf });
