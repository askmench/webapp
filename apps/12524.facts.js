// @ts-check
// App 12524 on mench.com: Uploads (@Uploads). What is known of a file, said as facts of its own. What Mench is, in full: https://mench.com/about
'use strict';
/* A file is an entity (server.js, fileEntity). What is known of it is said by the fields Mench has for that under @MediaInformation, each a link from the field to the file, as the
   files of the earlier platform say theirs:

     @MediaFormat       what kind of file it is: the file stands under the one of the formats listed there whose place there says the ending of its name, jpg or mp4, or, where that says
                        nothing, which is called so
     @MediaSizeBytes    how many bytes it is
     @MediaWidth, @MediaHeight     how wide and high a photo or a film is, in pixels
     @MediaDuration     how long a film or a sound is, in seconds, where the server could read it (apps/12524.js, measure)
     @MediaeTag         the SHA-256 of its bytes, by which the same bytes are always the same file

   So the description of a file is free for what somebody says of it. A locked file says none of these: its description says that it is locked, and its name says nothing of its bytes.
   The first files kept here said all of it in one sentence of their description, "image/jpeg, 1080 × 1920, 189 KB", with the SHA-256 under it. `sweep` says each of those anew,
   in the name of whoever sent it: the facts, with the bytes as the store counts them, and a description that is empty. */
const mench = require('../interactions');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { INCLUDE, ENTITY } = require('../ids'), { made } = require('../memory');
const N = Number, FIELDS = { format: 'MediaFormat', bytes: 'MediaSizeBytes', wide: 'MediaWidth', high: 'MediaHeight', length: 'MediaDuration', etag: 'MediaeTag' };
const TIMES = ' \u00d7 ', FIRST = /^[a-z]+\/[a-z0-9.+-]+(?:, (\d+) \u00d7 (\d+))?, [\d.]+ [A-Za-z]+\nSHA-256 ([0-9a-f]{64})$/, FIRST_SQL = '^[a-z]+/[a-z0-9.+-]+(, [0-9]+ \u00d7 [0-9]+)?, [0-9.]+ [A-Za-z]+\nSHA-256 [0-9a-f]{64}$';

/** How much a file weighs, as a person says it @param {number} bytes */
const weight = bytes => (bytes >= 1048576 ? Sx('SayMB2heh', "{} MB", (bytes / 1048576).toFixed(1)) : Sx('SayKB6buq', "{} KB", Math.max(1, Math.round(bytes / 1024))));
/** How long something is, as a clock says it: 0:26, 1:02:07 @param {number} seconds */
const clock = seconds => { const s = Math.max(1, Math.round(seconds)), two = (/** @type {number} */ n) => String(n).padStart(2, '0'); return s >= 3600 ? Math.floor(s / 3600) + ':' + two(Math.floor(s / 60) % 60) + ':' + two(s % 60) : Math.floor(s / 60) + ':' + two(s % 60); };
/** the ending of the name a file is kept by: 'jpg' of https://…/ab12.jpg @param {string} url */
const endOf = url => (/\.([a-z0-9]{2,5})(?:[?#]|$)/i.exec(String(url || '').split('/').pop() || '') || ['', ''])[1].toLowerCase();

/** `write`: a change of Mench in one go. `idsOf(q, handles)`: entities by the handles they were born with. `under(q, id)`: what stands under an entity. `kinds()`: the lists a file
    stands under, @Image and the others. `weighs(name)`: how many bytes a file that is kept is, or 0
    @param {{ q: Mench.Query, write?: ((change: (run: Mench.Query) => Promise<any>) => Promise<any>) | null, idsOf: (q: Mench.Query, handles: string[]) => Promise<Record<string, any>>, under: (q: Mench.Query, id: number) => Promise<any[]>, kinds?: () => number[], weighs?: (name: string) => Promise<number>, log?: (line: string) => void }} at */
module.exports = ({ q, write = null, idsOf, under, kinds = () => [], weighs = async () => 0, log = () => {} }) => {
  // the fields, each by its number, and the formats by what each is called: read once, and again when one of them changes
  const fields = () => made('the fields a file says what it is by', async () => {
    const ids = await idsOf(q, Object.values(FIELDS)).catch(() => /** @type {Record<string, any>} */ ({})), at = /** @type {Record<string, number>} */ (Object.fromEntries(Object.entries(FIELDS).map(([k, h]) => [k, N(ids[h.toLowerCase()]) || 0])));
    const formats = new Map((at.format ? await under(q, at.format) : []).map(f => [String(f.value || f.name || '').trim().toLowerCase(), N(f.id)]));
    return { at, formats, names: new Map([...formats].map(([name, id]) => /** @type {[number, string]} */ ([id, name]))) };
  });
  const text = (/** @type {any} */ n) => (N(n) > 0 ? String(N(n)) : '');

  /** What is known of a file as it is kept, each fact a link of its own: for mench.writeAll, in the name of whoever sends the file
      @param {number} id the entity of the file @param {{ url?: string, bytes?: number, wide?: number, high?: number, length?: number, sha?: string }} kept */
  async function lines(id, kept) {
    const { at, formats } = await fields(), format = formats.get(endOf(kept.url || '')) || 0;
    return [format ? { type: INCLUDE, entity_in: format, entity_out: id } : null, ...[['bytes', text(kept.bytes)], ['wide', text(kept.wide)], ['high', text(kept.high)], ['length', text(kept.length)], ['etag', /^[0-9a-f]{64}$/.test(kept.sha || '') ? kept.sha : '']]
      .map(([k, value]) => (at[k] && value ? { type: INCLUDE, entity_in: at[k], entity_out: id, value } : null))].filter(Boolean);
  }

  /** What these files say of themselves: Map(the number of a file, as text → { format, bytes, wide, high, length }) @param {any[]} ids */
  async function of(ids) {
    const { at, names } = await fields(), out = /** @type {Map<string, Record<string, any>>} */ (new Map()), all = [...new Set(ids.map(N).filter(Boolean))];
    const by = /** @type {Map<number, string>} */ (new Map()); for (const k of ['bytes', 'wide', 'high', 'length']) if (at[k]) by.set(at[k], k);
    if (!all.length || (!by.size && !names.size)) return out;
    for (const l of await mench.links(q, { entity_type: INCLUDE, entity_in: [...by.keys(), ...names.keys()], entity_out: all, alone: true }, 'l.entity_in, l.entity_out, l.value', 'l.id')) {
      const one = out.get(String(l.entity_out)) || {}, what = by.get(N(l.entity_in)); out.set(String(l.entity_out), one);
      if (what) one[what] = N(l.value) || 0; else one.format = names.get(N(l.entity_in));
    }
    return out;
  }
  /** One line of it, for a list of files: "jpg, 1080 × 1920, 189 KB", "mp4, 1080 × 1920, 5.9 MB, 0:26" @param {Record<string, any>} f */
  const said = f => [f.format, f.wide && f.high ? f.wide + TIMES + f.high : '', f.bytes ? weight(f.bytes) : '', f.length ? clock(f.length) : ''].filter(Boolean).join(', ');
  /** ...of each of these files that says anything: Map(the number of a file, as text → that line) @param {any[]} ids */
  const about = async ids => { const out = /** @type {Map<string, string>} */ (new Map()); for (const [id, f] of await of(ids)) { const line = said(f); if (line) out.set(id, line); } return out; };

  /** The files that still say it in a sentence of their description say it by facts, up to `most` of them at a time. One the store cannot weigh just now is left as it is, so that nothing known
      of it is lost. Gives how many did @param {{ site: number, most?: number }} at */
  async function sweep({ site, most = 100 }) {
    const lists = kinds().map(N).filter(Boolean); if (!write || !lists.length || !(await fields()).at.bytes) return 0; let n = 0;
    for (const { id } of await mench.links(q, { with: { u: 'entity_out' }, entity_type: INCLUDE, entity_in: lists, alone: true, 'u.bio': { match: FIRST_SQL } }, 'DISTINCT u.id', 'u.id', most)) try {
      const [u] = await mench.entities(q, { id: N(id) }, 'id, handle, name, cover, bio'), m = u && FIRST.exec(String(u.bio || '')); if (!m) continue;
      const bytes = await weighs(String(u.cover || '').split('/').pop() || ''); if (!bytes) continue;
      const facts = await lines(N(u.id), { url: u.cover, bytes, wide: N(m[1]) || 0, high: N(m[2]) || 0, sha: m[3] });
      n += await write(async run => {
        const [now] = await mench.entities(run, { id: N(u.id) }, 'id, handle, name, cover, bio, version, entity_creator AS creator'); if (!now || now.bio !== u.bio) return 0;      // (read again under the lock: whoever changed it meanwhile is heard)
        const had = new Set((await mench.links(run, { entity_type: INCLUDE, entity_in: facts.map(f => /** @type {any} */ (f).entity_in), entity_out: N(u.id), alone: true }, 'l.entity_in')).map(l => N(l.entity_in)));
        await mench.writeAll(run, site, N(now.creator), /** @type {any[]} */ (facts).filter(f => !had.has(N(f.entity_in))));
        await mench.write(run, site, N(now.creator), ENTITY, { entity_in: N(now.id), value: mench.entityOf({ handle: now.handle, cover: now.cover, name: now.name, bio: '' }), replaces: now.version }); return 1;
      });
    } catch (e) { log('[media] what is known of file ' + id + ' was not said by facts: ' + String(e && /** @type {any} */ (e).message).slice(0, 160)); }
    return n;
  }
  return { lines, of, said, about, sweep, weight };
};
Object.assign(module.exports, { FIELDS, clock, endOf });
