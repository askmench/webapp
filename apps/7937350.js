// @ts-check
// The pictures other companies serve, copied into the site's own storage. What Mench is, in full: https://mench.com/about
'use strict';
/* The picture of an entity is an address. Where that address is another company's, the browser of everybody who is shown the entity asks that company for it: it learns who looks, and
   the picture is gone the day it is taken down there. So each is copied once, kept as a photo a member sends is (apps/12524.js), and the entity shows the copy: a new version of it, written
   by the site and different in nothing else.

   Which companies: the entities under @PicturesFromElsewhere, each placed there by a link for each of its addresses, whose value it is (gstatic.com: that host and every one under it: onebyone.js).
   Whoever places another there has its pictures copied too. GIPHY is not among them: its GIFs are shown from its own address, as it asks.

   The earlier platform showed a photo as the square of 377 pixels Cloudinary cut of it, and it is the square that was copied. A picture an intent shows gets the photo itself instead, whole and as large as a page
   draws one: it is at the address of the square without the cut. The one referenced last comes first, and once none is left nothing is asked any more.

   What a site shows behind its home page, and its logo, are the value of a link (@Background, @WebsiteLogo): that is copied the same way, a video too.

   Work the server does by itself (@JobPictures, server.js), some at a time. One that cannot be read (taken down there, too large, of a kind no browser shows) is left as it is, and
   that stands on Mench: a link from @PicturesNotCopied to the entity that shows it, which says why (WHY) and names the address. It is not asked for again as long as that stands: whoever takes
   the link back has it tried once more. It is taken back by itself once that entity shows another picture. */
const mench = require('../interactions');
const Sx = require('../say');
const born = require('../born'), entities = require('../entities'), { made } = require('../memory'), together = require('../together');
const { ENTITY, BACKGROUND, IMAGE, INCLUDE, MENTION } = require('../ids');

const N = Number, LIST = 'PicturesFromElsewhere', NOT = 'PicturesNotCopied', WHOLE = '/image/upload/c_limit,', SIDE_BY_SIDE = 4, IN_ONE_CHANGE = 50, CUT = '/image/upload/c_fill,h_377,w_377/';
const WHY = require('../named')({ gone: 'PictureIsGone', large: 'PictureIsTooLarge', unread: 'PictureCouldNotBeRead' });
const MOST = require('../numbers')({ turn: 'PicturesCopiedAtOnce', wide: 'PixelsOfAPictureCopied', whole: 'PixelsOfAPhotoMadeWhole', heavy: ['LargestPictureCopiedAsItIsInMB', 1048576] });
/** these hosts, as a pattern of the addresses that are theirs; '' where none of them is one @param {string[]} values */
const theirs = values => { const hosts = [...new Set(values.map(v => String(v || '').trim().toLowerCase()).filter(h => /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(h)))]; return hosts.length ? '^https?://([a-z0-9-]+[.])*(' + hosts.map(h => h.replace(/\./g, '[.]')).join('|') + ')/' : ''; };
const hostOf = (/** @type {string} */ url) => { try { return new URL(url).hostname.split('.').slice(-2).join('.'); } catch (e) { return ''; } };

/** pool, q  the database.  media  apps/12524.js.  site  the id of the site, which writes the new versions.  base()  where the site hands its files out, where its bucket does not
 * @param {{ pool: any, q: Mench.Query, media: any, site: number, base: () => Promise<string>, log?: (line: string) => void }} at */
module.exports = ({ pool, q, media, site, base, log = () => {} }) => {
  /** what could not be copied, as Mench has it: [{ id: the link, entity, url }] @returns {Promise<any[]>} */
  const notCopied = () => made('the pictures that could not be copied', async () => { const list = N(await born.idOf(q, NOT));
    return (list ? await mench.links(q, { entity_in: list, entity_out: mench.SOME, entity_type: INCLUDE, value: mench.SOME, alone: true }, 'l.id, l.entity_out, l.value', 'l.id') : []).map(l => ({ id: N(l.id), entity: N(l.entity_out), url: WHY.rest(l.value) })); });
  /** @param {string} url @param {string} to @param {Map<string, [string, string?]>} left what could not be copied this time: an address → why, and what was said of it @returns {Promise<string>} where it is kept now, '' where it is left */
  async function copy(url, to, left) {
    try {
      const got = await media.read(url.replace(/^http:/, 'https:'), media.LIMIT[/\.(mp4|mov|webm)([?#]|$)/i.test(url) ? 'video' : 'photo']); if (!got || !got.bytes) { left.set(url, [got && got.big ? 'large' : 'gone']); return ''; }
      const small = got.bytes.length > MOST.heavy && got.ext === 'jpg' ? await media.shrink(got.bytes, got.ext, MOST.wide) : null;      // a photo as a camera took it, where a page never shows it larger than this
      return (await media.takeBytes(small && small.length < got.bytes.length ? small : got.bytes, to)).url;
    } catch (e) { left.set(url, ['unread', String(/** @type {any} */ (e).message).slice(0, 80)]); return ''; }
  }
  let more = true;      // whether any square is left whose photo was not asked for
  /** the pictures that are still a square cut of a photo: { id, cover, from: where the photo itself is }. `none`: those whose photo is no longer there @param {number[]} none @returns {Promise<any[]>} */
  async function squares(none) {
    if (!more) return [];
    const rows = await q(`SELECT u.id, u.cover, split_part(cut.value, E'\\n', 2) AS cut FROM mench.active_entities u JOIN mench.active_links l ON l.entity_out = u.id AND l.entity_in = $1 AND l.entity_type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL
        JOIN mench.interactions now ON now.id = u.version AND now.entity_creator = $7 JOIN mench.interactions cut ON cut.id = now.replaces AND split_part(cut.value, E'\\n', 2) LIKE $3
        JOIN LATERAL (SELECT max(m.id) AS last FROM mench.active_links m WHERE m.entity_in = u.id AND m.entity_type = $4 AND m.intent_in IS NOT NULL) s ON s.last IS NOT NULL
      WHERE u.id <> ALL($5::bigint[]) ORDER BY s.last DESC LIMIT $6`, [IMAGE, INCLUDE, '%' + CUT + '%', MENTION, none, MOST.turn, site]);      // (now.creator: the site copied it, and nobody gave it another picture since)
    more = rows.length > 0; return rows.map(r => ({ id: N(r.id), cover: String(r.cover), from: String(r.cut).replace(CUT, WHOLE + 'h_' + MOST.whole + ',w_' + MOST.whole + ',q_auto/') }));
  }
  /** those of them whose entity shows that address still: where it shows another picture now, the link is taken back @param {any[]} was @param {number[]} shown */
  async function others(was, shown) {
    const ids = [...new Set(was.map(x => x.entity))], of = was.filter(x => !x.url.includes(WHOLE)); if (!of.length) return was;      // (a square whose photo is gone stays the square)
    const has = new Set([...(await mench.entities(q, { id: ids }, 'id, cover')).map(u => N(u.id) + ' ' + u.cover), ...(await mench.links(q, { entity_in: shown, entity_out: ids, value: mench.SOME, alone: true }, 'entity_out, value')).map(l => N(l.entity_out) + ' ' + l.value)]);
    const gone = new Set(of.filter(x => !has.has(x.entity + ' ' + x.url))); if (gone.size) await together(pool, run => mench.takeBack(run, site, site, [...gone].map(x => x.id))); return was.filter(x => !gone.has(x));
  }
  /** a turn: gives what it did, in words, or '' where nothing was left to do */
  async function turn() {
    const list = N(await born.idOf(q, LIST)), at = list ? theirs((await entities.under(q, list)).flatMap(x => x.values || [x.value])) : ''; if (!at || !media.on) return '';
    const shown = [BACKGROUND, N(await born.idOf(q, 'WebsiteLogo'))].filter(Boolean), was = await others(await notCopied(), shown), still = { match: at, not: [...new Set(was.map(x => x.url))] }, left = /** @type {Map<string, [string, string?]>} */ (new Map());      // (shown: the fields of a site whose value is a picture)
    const rows = await mench.entities(q, { cover: still }, 'id, cover', 'id', MOST.turn), links = await mench.links(q, { entity_in: shown, value: still, alone: true }, 'id, entity_type AS type, entity_in, entity_out, num, value', 'id', MOST.turn), cuts = await squares(was.filter(x => x.url.includes(WHOLE)).map(x => x.entity)); if (!rows.length && !links.length && !cuts.length) return '';
    const to = await base(), urls = [...new Set([...rows.map(r => String(r.cover)), ...links.map(l => String(l.value)), ...cuts.map(c => c.from)])], now = new Map();
    await Promise.all(Array.from({ length: SIDE_BY_SIDE }, async () => { for (let url; (url = urls.shift());) { const kept = await copy(url, to, left); if (kept) now.set(url, kept); } }));
    for (const c of cuts) if (now.has(c.from)) now.set(c.cover, now.get(c.from));
    const ids = [...rows, ...cuts].filter(r => now.has(r.cover)).map(r => N(r.id)); let n = 0;
    for (let i = 0; i < ids.length; i += IN_ONE_CHANGE) n += await together(pool, async run => { let some = 0;      // (read again under the lock: one somebody changed meanwhile keeps what they gave it)
      for (const u of await mench.entities(run, { id: ids.slice(i, i + IN_ONE_CHANGE) }, `id, version, handle, name, coalesce(cover, '') AS cover, coalesce(bio, '') AS bio`, 'id')) { const kept = now.get(u.cover); if (!kept) continue;
        await mench.write(run, site, site, ENTITY, { entity_in: u.id, value: mench.entityOf({ ...u, cover: kept }), replaces: u.version }); some++; }
      return some; });
    for (const l of links.filter(x => now.has(x.value))) n += await together(pool, async run => { if (!(await mench.links(run, { id: l.id }, 'id')).length) return 0; await mench.write(run, site, site, l.type, { entity_in: l.entity_in, entity_out: l.entity_out, num: l.num, value: now.get(l.value), replaces: l.id }); return 1; });
    const [{ n: rest }] = await mench.entities(q, { cover: { match: at } }, 'count(*)::int AS n');
    const lost = [...rows.map(r => ({ entity: N(r.id), url: String(r.cover) })), ...links.map(l => ({ entity: N(l.entity_out), url: String(l.value) })), ...cuts.map(c => ({ entity: N(c.id), url: c.from }))].filter(x => left.has(x.url)), list$ = lost.length ? N(await born.idOf(q, NOT)) : 0;
    if (list$) await together(pool, run => mench.writeAll(run, site, site, lost.map(x => ({ type: INCLUDE, entity_in: list$, entity_out: x.entity, value: WHY.say((left.get(x.url) || ['unread'])[0], x.url) }))));
    if (left.size) log('[pictures] left as they are: ' + [...[...left].reduce((m, [url, [why, said]]) => { const k = hostOf(url) + ', ' + (said || WHY.name(why)); return m.set(k, (m.get(k) || 0) + 1); }, new Map())].map(([k, c]) => c + ' at ' + k).join('; '));
    return n || !rest ? Sx('SayPicturesAreKeptHereNowAndAreStillAtAnotherCo4o58', "{} pictures are kept here now, and {} are still at another company", n, rest) : '';
  }
  return { turn };
};
Object.assign(module.exports, { theirs, LIST });
