// App 3901682 on mench.com: API (@API). What the App Store and Google Play say of the phone app of a site. What Mench is, in full: https://mench.com/about
'use strict';
/* An intent says it, one that the site or an administrator wrote:

     @StorePage @SuperhostManagement       whose app it is: a site
     @StoreSubtitle Every home and guest   what one of the entities under @StorePage holds. The number of that entity is how many characters a store takes
     @NewInTheApp 1.0 The first version    what is new in a version, a line for each, the last one last
     @APhoto                               a picture, in the order the stores show them: each store is sent those of a size it takes (tools/stores.js of the branch `phones`)
     its other words, below its title      the description

   It goes out only as it was read (#PublishOnlyWhatItsAuthorHasRead). Every interaction has a number, and of two the greater is the later one: an administrator's yes (@YesOrNo, 7756197.js) counts while it is greater than that of the last change.
   So one word that was changed waits for another yes, and with that yes it is what anybody may read here, as they may in the stores.

     GET /api/phone/store   { ok, page: { at: its hashtag, yes: when that was said, says: { storename, storesubtitle, … }, news: [{ version, words }], text, pictures: [address] } }
                            page is null where there is none yet: `waits` for a yes, or `long`, what does not fit: { storesubtitle: [34, 30] } */
const mench = require('../interactions'), Mench = require('../engine/mench'), pub = require('../publish');
const { MENTION, LISTED_INTENT } = require('../ids'), N = Number;
const MOST = require('../numbers')({ storename: 'StoreName', storesubtitle: 'StoreSubtitle', storesummary: 'StoreSummary', storekeywords: 'StoreKeywords', newintheapp: 'NewInTheApp', text: 'StorePage' });
const PAGE = 'storepage', NEW = 'newintheapp', YES = 'yesornoyes', PARTS = [PAGE, NEW, 'storename', 'storesubtitle', 'storesummary', 'storekeywords', 'storecategory'];

/** What the words of an intent say, as Mench keeps them (references by number): { site, says, news, lines: the others, each with the entity it opens with, `of`, and whether it only references, `bare` }
    @param {any} body @param {Map<number, string>} parts an entity's number → what a line that opens with it holds */
function readStore(body, parts) {
  const out = { site: 0, says: /** @type {Record<string, string>} */ ({}), news: /** @type {{ version: string, words: string }[]} */ ([]), lines: /** @type {{ raw: string, of: number, bare: boolean }[]} */ ([]) };
  for (const ln of Mench.tokenize(String(body || '')).slice(1)) {
    const segs = ln.segs.filter((/** @type {any} */ s) => s.ref || (s.text || '').trim()), first = segs[0], of = first && first.ref && first.sign === '@' && !first.prefix ? N(first.name) : 0, part = parts.get(of), rest = part ? ln.raw.slice(first.start + 1 + first.name.length).trim() : '';
    if (part === PAGE) out.site = N((segs[1] && segs[1].ref && segs[1].name) || 0); else if (part === NEW) { const [version, ...words] = rest.split(/\s+/); if (version) out.news.push({ version, words: words.join(' ') }); }
    else if (part) out.says[part] = rest; else out.lines.push({ raw: ln.raw, of, bare: !!segs.length && segs.every((/** @type {any} */ s) => s.ref) });
  }
  return out;
}

/** @param {{ q: any, born: any, byWhom: () => Promise<any[]>, files: (ids: number[]) => Promise<Map<number, { url: string }>> }} at how the server asks Mench, whose intents the site works by, and which entities are files */
module.exports = ({ q, born, byWhom, files }) => async function store(/** @type {{ id: any }} */ site) {
  const ids = await born.idsOf(q, [...PARTS, YES]), k = (/** @type {string} */ h) => N(ids[h]) || 0, hands = (await byWhom()).map(N), parts = new Map(PARTS.filter(k).map(h => [k(h), h])); if (!k(PAGE)) return { ok: true, page: null };
  const named = (await mench.links(q, { entity_type: MENTION, entity_in: k(PAGE), intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT intent_in')).map((/** @type {any} */ r) => N(r.intent_in));
  const all = named.length ? await mench.intents(q, { with: { c: 'version' }, id: named, body: mench.SOME }, 'p.id, p.version, p.hashtag, p.body, p.entity_creator AS creator, c.entity_creator AS hand', 'p.id DESC') : [];
  const [p] = all.filter((/** @type {any} */ r) => hands.includes(N(r.creator)) && hands.includes(N(r.hand))).map((/** @type {any} */ r) => ({ ...r, ...readStore(r.body, parts) })).filter((/** @type {any} */ r) => r.site === N(site.id)); if (!p) return { ok: true, page: null };
  const shown = await files([...new Set(p.lines.map((/** @type {any} */ l) => l.of).filter(Boolean))].map(N)), text = pub.named(p.lines.filter((/** @type {any} */ l) => !l.bare && !shown.has(l.of)).map((/** @type {any} */ l) => l.raw).join('\n').replace(/\n{3,}/g, '\n\n').trim(), await pub.lookup(q, [p.body]));
  const held = { ...p.says, text, newintheapp: (p.news[p.news.length - 1] || { words: '' }).words }, long = Object.fromEntries(Object.entries(held).filter(([h, v]) => MOST[h] && v.length > MOST[h]).map(([h, v]) => [h, [v.length, MOST[h]]]));
  const [yes] = k(YES) ? await mench.links(q, { entity_type: LISTED_INTENT, entity_out: k(YES), entity_in: hands, intent_in: p.id }, 'l.id, (SELECT i.time FROM mench.interactions i WHERE i.id = l.id) AS time', 'l.id DESC', 1) : [], read = !!yes && N(yes.id) > N(p.version);
  if (!read || Object.keys(long).length) return { ok: true, page: null, ...(read ? {} : { waits: true }), ...(Object.keys(long).length ? { long } : {}) };
  return { ok: true, page: { at: p.hashtag, yes: new Date(yes.time).toISOString(), says: p.says, news: p.news, text, pictures: p.lines.map((/** @type {any} */ l) => shown.get(l.of)).filter(Boolean).map((/** @type {any} */ f) => f.url) } };
};
module.exports.readStore = readStore;
