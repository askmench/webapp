// @ts-check
// App 44328 on mench.com: Discover (@DiscoveryTree). How often each page of a tree was opened by people who are not signed in. What Mench is, in full: https://mench.com/about
'use strict';
/* A visitor's walk is kept in their own browser and is nothing on Mench (apps/44328.page.js). One number is kept of it: how often a page of a tree was opened on a day by people
   who are not signed in. It says nothing of who they were: no address, no browser, no answer, and not which pages one of them opened.

     the page tells     the tree, and the pages it showed for the first time in that walk, a few at a time (POST /api/opened)
     the server counts  a page that tree leads to as a stranger reads it, and no more than so many in an hour from one address (@PagesCountedFromOneAddressAnHour). That count
                        is forgotten within the hour and written nowhere (often.js)
     Mench holds        the list @OpenedByVisitors: a link for each page, tree, site and day. The page is its intent_in, the tree it was opened in its intent_out, the site it
                        was opened on its entity_in, how many its number, and the day what it says. Written by the site itself, which adds what came since it last wrote: at
                        each turn of the loop #CountThePagesVisitorsOpen, and as a server stops

   A server counts by itself only what came to it since it last wrote. Two servers answer for a moment at each update of the site: each adds its own to what Mench holds, so
   nothing is counted twice and nothing is left out. Where both write the first of a day at one moment, two links stand for it, and who reads adds them up. */
const mench = require('../interactions'), zones = require('../zones'), often = require('../often');
const { LISTED_INTENT: LISTED } = require('../ids');
const N = Number, MAY = require('../numbers')({ pages: 'PagesCountedFromOneAddressAnHour' }), AT_ONCE = 100, NAME = /^[A-Za-z0-9]{1,55}$/;

/** `write`: a change of Mench in one go. `walk(site, tag)`: a tree as a stranger walks it, { root, intents: { hashtag: { id } } }, or null. `list()`: the number of @OpenedByVisitors, or 0
    @param {{ q: Mench.Query, write: (change: (run: Mench.Query) => Promise<any>) => Promise<any>, walk: (site: any, tag: string) => Promise<any>, list: () => Promise<any>, now?: () => number, log?: (line: string) => void }} at */
module.exports = ({ q, write, walk, list, now = Date.now, log = () => {} }) => {
  const fresh = /** @type {Map<string, number>} */ (new Map()), asks = often(() => MAY.pages, { now });      // by site, tree, page and day: what came to this server and is not on Mench yet
  const add = (/** @type {number} */ site, /** @type {number} */ root, /** @type {number} */ page, /** @type {string} */ day, /** @type {number} */ n) => { const key = [site, root, page, day].join(' '); fresh.set(key, (fresh.get(key) || 0) + n); };
  const bare = (/** @type {any} */ x) => String(x ?? '').replace(/^#/, '');

  /** POST /api/opened { tree, pages }: somebody who is not signed in opened these pages of that tree. It answers the same whatever it counted
      @param {{ id: number }} site @param {any} me @param {{ tree?: any, pages?: any }} body @param {string} from */
  async function opened(site, me, body, from) {
    const tag = bare(body.tree), pages = [...new Set((Array.isArray(body.pages) ? body.pages : []).slice(0, AT_ONCE).map(bare))].filter(h => NAME.test(h));
    if (me || !pages.length || !NAME.test(tag)) return { ok: true };
    const t = await walk(site, tag), at = t && t.intents ? t.intents : {}, root = t && Object.hasOwn(at, t.root) ? at[t.root] : null; if (!root) return { ok: true };
    const day = zones.dayIn((await zones.now(q)).of(N(site.id)), now());
    for (const h of pages) { if (!Object.hasOwn(at, h)) continue; if (!asks(from)) break; add(N(site.id), N(root.id), N(at[h].id), day, 1); }
    return { ok: true };
  }

  /** What came is added to what Mench holds: at each turn of its loop, and as this server stops. Gives for how many pages */
  async function keep() {
    const to = N(await list()); if (!to || !fresh.size) return 0;
    const sets = /** @type {Map<string, { site: number, root: number, day: string, pages: Map<number, number> }>} */ (new Map());
    for (const [key, n] of fresh) { const [site, root, page, day] = key.split(' '), k = site + ' ' + root + ' ' + day, set = sets.get(k) || { site: N(site), root: N(root), day, pages: new Map() }; set.pages.set(N(page), n); sets.set(k, set); }
    fresh.clear(); let done = 0;
    for (const { site, root, day, pages } of sets.values()) try {
      await write(async run => {
        const had = new Map((await mench.links(run, { entity_type: LISTED, entity_out: to, entity_in: site, intent_out: root, intent_in: [...pages.keys()], value: day }, 'l.id, l.intent_in, l.num', 'l.id')).map(l => [N(l.intent_in), l]));
        await mench.writeAll(run, site, site, [...pages].map(([page, n]) => { const was = had.get(page); return { type: LISTED, entity_out: to, entity_in: site, intent_in: page, intent_out: root, num: n + (was ? N(was.num) || 0 : 0), value: day, replaces: was ? N(was.id) : undefined }; }));
      });
      done += pages.size;
    } catch (e) { for (const [page, n] of pages) add(site, root, page, day, n); log('[opened] what visitors opened of tree ' + root + ' was not kept: ' + String(e && /** @type {any} */ (e).message).slice(0, 160)); }
    return done;
  }

  /** How often each of these pages was opened by visitors within a tree, on every site and day together, with what this server has still to write: Map(the number of a page, as text → how many)
      @param {any} root @param {any[]} pages */
  async function of(root, pages) {
    const to = N(await list()), ids = pages.map(N).filter(Boolean), out = /** @type {Map<string, number>} */ (new Map()); if (!ids.length) return out;
    if (to) for (const r of await mench.links(q, { entity_type: LISTED, entity_out: to, intent_out: N(root), intent_in: ids, by: 'l.intent_in' }, 'l.intent_in AS id, sum(l.num) AS n')) out.set(String(r.id), N(r.n) || 0);
    const asked = new Set(ids); for (const [key, n] of fresh) { const [, r, page] = key.split(' '); if (N(r) === N(root) && asked.has(N(page))) out.set(page, (out.get(page) || 0) + n); }
    return out;
  }
  return { opened, keep, of };
};
