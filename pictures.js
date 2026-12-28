// @ts-check
// The pictures other companies serve, copied into the site's own storage. What Mench is, in full: https://mench.com/about
'use strict';
/* The picture of an entity is an address. Where that address is another company's, the browser of everybody who is shown the entity asks that company for it: it learns who looks, and
   the picture is gone the day it is taken down there. So each is copied once, kept as a photo a member sends is (media.js), and the entity shows the copy: a new version of it, written
   by the site and different in nothing else.

   Which companies: the entities under @PicturesFromElsewhere, each with its addresses as the value of the link that places it there ("google.com gstatic.com": that host and every one
   under it). Whoever places another there has its pictures copied too. GIPHY is not among them: its GIFs are shown from its own address, as it asks.

   Work the server does by itself (@JobPictures, server.js), some at a time. One that cannot be read (taken down there, too large, of a kind no browser shows) is left as it is and
   counted. */
const mench = require('./ledger');
const Sx = require('./say');
const born = require('./born'), entities = require('./entities'), handover = require('./handover'), together = require('./together');
const { ENTITY } = require('./ids');

const N = Number, LIST = 'PicturesFromElsewhere', AT_ONCE = 300, SIDE_BY_SIDE = 4, IN_ONE_CHANGE = 50, WIDE = 2000, HEAVY = 1500000;
/** the hosts a value names, as a pattern of the addresses that are theirs; '' where it names none @param {string[]} values */
const theirs = values => { const hosts = [...new Set(values.flatMap(v => String(v || '').toLowerCase().split(/[\s,]+/)).filter(h => /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(h)))]; return hosts.length ? '^https?://([a-z0-9-]+[.])*(' + hosts.map(h => h.replace(/\./g, '[.]')).join('|') + ')/' : ''; };
const hostOf = (/** @type {string} */ url) => { try { return new URL(url).hostname.split('.').slice(-2).join('.'); } catch (e) { return ''; } };

/** pool, q  the database.  media  media.js.  site  the id of the site, which writes the new versions.  base()  where the site hands its files out, where its bucket does not
 * @param {{ pool: any, q: Mench.Query, media: any, site: number, base: () => Promise<string>, log?: (line: string) => void }} at */
module.exports = ({ pool, q, media, site, base, log = () => {} }) => {
  const left = handover.map('pictures', /** @type {Map<string, string>} */ (new Map()));      // an address that could not be copied → why: not asked for again as long as one server follows another (handover.js)
  /** @param {string} url @param {string} to @returns {Promise<string>} where it is kept now, '' where it is left */
  async function copy(url, to) {
    try {
      const got = await media.read(url.replace(/^http:/, 'https:'), media.LIMIT.photo); if (!got || !got.bytes) { left.set(url, got && got.big ? 'too large' : 'not there'); return ''; }
      const small = got.bytes.length > HEAVY && got.ext === 'jpg' ? await media.shrink(got.bytes, got.ext, WIDE) : null;      // a photo as a camera took it, where a page never shows it larger than this
      return (await media.takeBytes(small && small.length < got.bytes.length ? small : got.bytes, to)).url;
    } catch (e) { left.set(url, String(/** @type {any} */ (e).message).slice(0, 80)); return ''; }
  }
  /** a turn: gives what it did, in words, or '' where nothing was left to do */
  async function turn() {
    const list = N(await born.idOf(q, LIST)), at = list ? theirs((await entities.under(q, list)).map(x => x.value)) : ''; if (!at || !media.on) return '';
    const rows = await mench.entities(q, { cover: { match: at, not: [...left.keys()] } }, 'id, cover', 'id', AT_ONCE); if (!rows.length) return '';
    const to = await base(), urls = [...new Set(rows.map(r => String(r.cover)))], now = new Map();
    await Promise.all(Array.from({ length: SIDE_BY_SIDE }, async () => { for (let url; (url = urls.shift());) { const kept = await copy(url, to); if (kept) now.set(url, kept); } }));
    const ids = rows.filter(r => now.has(r.cover)).map(r => N(r.id)); let n = 0;
    for (let i = 0; i < ids.length; i += IN_ONE_CHANGE) n += await together(pool, async run => { let some = 0;      // (read again under the lock: one somebody changed meanwhile keeps what they gave it)
      for (const u of await mench.entities(run, { id: ids.slice(i, i + IN_ONE_CHANGE) }, `id, version, handle, name, coalesce(cover, '') AS cover, coalesce(bio, '') AS bio`, 'id')) { const kept = now.get(u.cover); if (!kept) continue;
        await mench.write(run, site, site, ENTITY, { entity_in: u.id, value: mench.entityOf({ ...u, cover: kept }), voids: u.version }); some++; }
      return some; });
    const [{ n: more }] = await mench.entities(q, { cover: { match: at } }, 'count(*)::int AS n');
    if (left.size) log('[pictures] left as they are: ' + [...[...left].reduce((m, [url, why]) => m.set(hostOf(url) + ', ' + why, (m.get(hostOf(url) + ', ' + why) || 0) + 1), new Map())].map(([k, c]) => c + ' at ' + k).join('; '));
    return n || !more ? Sx('SayPicturesAreKeptHereNowAndAreStillAtAnotherCo4o58', "{} pictures are kept here now, and {} are still at another company", n, more) : '';
  }
  return { turn };
};
Object.assign(module.exports, { theirs, LIST });
