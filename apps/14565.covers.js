// @ts-check
// App 14565 on mench.com: Home (@Home). The trees a site opens on, each as a cover. What Mench is, in full: https://mench.com/about
'use strict';
/* What a stranger sees first is chosen by hand, on Mench. A site that is listed under @HomeCovers, one of the looks of a home page (@HomePageTheme), shows the intents it pins as covers: the picture of each, what it is called, who
   made it, how many people began it, and the button that begins it. Its Feed shows the same to whoever is not signed in (apps/3897349.js).

     which, and in what order   a link of the type @Pin from the site to the intent, with its place for a number (listorder.js). Whoever may place any entity chooses them, in the window over the covers (`choose`), or one at a time
                                on the page of the site
     read                       as a stranger reads them, once for everybody. One that is kept to some is left out
     the picture                the first photo or video the intent itself shows. One that shows none wears the shape of its tree: how it branches (`shape`), which the page draws (coverArt, page/covers.js). A picture from further down
                                in the tree says what a step of it is about, and not what the tree is
     how many                   the people who began it, each once. Nobody is a number nobody is told */
const mench = require('../interactions'), together = require('../together'), { made } = require('../memory'), { UNDER } = require('../listorder'), { needs } = require('../rights'), { PIN, START } = require('../ids');
const Sx = require('../say');
const MOST = require('../numbers')({ covers: 'CoversOnAHomePage', says: 'CharactersUnderACover', levels: 'LevelsDrawnOfATree', wide: 'IntentsDrawnOnALevel' });
const N = Number, low = (/** @type {any} */ v) => String(v || '').trim().replace(/^#/, '').toLowerCase();
/** @typedef {{ hashtag: string, title: string, line?: string, by: { handle: string, name: string, cover: string }, pic?: { url: string, kind: string }, shape?: number[][], began?: number }} Cover */

/** What an intent says of itself in a line: its first that is no bare reference, not longer than a cover has room for @param {any} text */
function lineOf(text) {
  const l = String(text || '').replace(/\u2060/g, '').split('\n').map(x => x.replace(/\s+/g, ' ').trim()).find(x => x && !/^(?:[^\w\s]+ )?[^\w\s]*[@#]\w+[:.]?(?: [\d:.,]+)?$/.test(x)) || ''; if (l.length <= MOST.says) return l;
  return l.slice(0, MOST.says).replace(/\s+\S*$/, '').replace(/[\s,;:.–-]+$/, '') + '…';
}
/** How a tree branches, level by level: of each intent, which one of the level above it leads to it (its place there). Enough of it to be told apart from another, and never all of a large one
    @param {Record<string, { next: string[] }>} intents @param {string} root @returns {number[][]} */
function shapeOf(intents, root) {
  const seen = new Set([root]), out = /** @type {number[][]} */ ([]); let level = intents[root] ? [root] : [];
  while (level.length && out.length < MOST.levels) {
    // in turns, so that the last of a level has its branches too where there are more than are drawn
    const kids = level.map(t => intents[t].next.filter(k => intents[k] && !seen.has(k) && seen.add(k))), took = kids.map(() => 0); let room = MOST.wide;
    for (let more = true; more && room > 0;) { more = false; for (let i = 0; i < kids.length && room > 0; i++) if (took[i] < kids[i].length) { took[i]++; room--; more = true; } }
    const at = took.flatMap((n, i) => Array(n).fill(i)); if (!at.length) break; out.push(at); level = kids.flatMap((k, i) => k.slice(0, took[i]));
  }
  return out;
}

/** Only intents everybody may read can appear on a cover or in the choices for one. @param {any} c */
const visible = c => c && !c.limited && !c.closed;

/** what an intent shows of its own, a photo or a film: the first @param {any} c */
const picOf = c => { const f = (c.files || []).find((/** @type {any} */ x) => x.kind === 'photo' || x.kind === 'video'); return f && { url: f.url, kind: f.kind }; };

/** @param {{ q: Mench.Query, pool: any, cards: (ids: number[]) => Promise<any[]>, walk: (site: any, hashtag: string) => Promise<any>, look: (site: any, me: any, typed: string) => Promise<any>, reads: string, limits: any, home?: () => number, named?: (handle: string) => Promise<any>, Say?: any, log?: (line: string) => void }} at
    cards: intents as a stranger sees them; walk: a tree as somebody goes through it; look: what there is to pin to a site, as its name is typed (apps/3898679.listbar.js); reads, limits: how a question says that everybody may read an intent;
    home(): the number of the home site; named(handle): another site by its handle, or null */
module.exports = ({ q, pool, cards, walk, look, reads, limits, home = () => 0, named = async () => null, Say = Error, log = () => {} }) => {
  const pins = (/** @type {Mench.Query} */ run, /** @type {number} */ site) => mench.links(run, { entity_in: site, entity_type: PIN, entity_out: mench.NONE, intent_in: mench.NONE, intent_out: mench.SOME }, 'l.id, l.num, l.intent_out AS intent', UNDER('l'));
  /** the covers of a site, in their order @param {{ id: number }} site @returns {Promise<Cover[]>} */
  const of = async site => (await made('the covers of ' + N(site.id), async () => {
    const ids = (await pins(q, N(site.id))).map(r => N(r.intent)).slice(0, MOST.covers); if (!ids.length) return { ids, list: [] };
    const all = new Map((await cards(ids)).map(c => [N(c.id), c])), list = ids.map(id => all.get(id)).filter(visible);
    const began = new Map((list.length ? await mench.links(q, { entity_type: START, entity_in: mench.SOME, if: '(l.intent_in = ANY(:ids::bigint[]) OR l.intent_out = ANY(:ids::bigint[]))', given: { ids: list.map(c => N(c.id)) }, by: '1' }, 'coalesce(l.intent_out, l.intent_in) AS intent, count(DISTINCT l.entity_in) AS n') : []).map(r => [N(r.intent), N(r.n)]));
    return { ids, list: await Promise.all(list.map(async c => {
      const pic = picOf(c), tree = pic ? null : await walk(site, c.hashtag).catch((/** @type {any} */ e) => { log('how #' + c.hashtag + ' branches was not read: ' + String(e && e.message).slice(0, 120)); return null; });
      return { hashtag: c.hashtag, title: c.title || '#' + c.hashtag, line: lineOf(c.text) || undefined, by: { handle: c.author.handle, name: c.author.name || c.author.handle, cover: c.author.cover || '' }, pic, shape: tree ? shapeOf(tree.intents, c.hashtag) : undefined, began: began.get(N(c.id)) || undefined };
    })) };
  }, { of: x => [N(site.id), ...x.ids] })).list;      // (it is made again where the site or one of its trees has changed, and not with everything that is written)
  const open = async (/** @type {string[]} */ tags) => new Map((await mench.intents(q, { named: tags, if: reads, given: { limits } }, 'p.id, lower(p.hashtag) AS tag')).map(r => [r.tag, N(r.id)]));      // of these, the ones everybody may read
  /** GET /api/covers/find?q=house: what could stand there, by what is typed of its title or its hashtag. Only what everybody may read
      @param {{ id: number }} site @param {any} me @param {any} typed */
  async function find(site, me, typed) {
    needs(me, 'MayPlaceEntities'); const at = low(typed).slice(0, 60), rows = at.length < 2 ? [] : (await look(site, me, at)).items || [];
    if (!rows.length) return { ok: true, found: [] };
    const had = await open(rows.map((/** @type {any} */ x) => low(x.name)));
    if (!had.size) return { ok: true, found: [] };
    const all = new Map((await cards([...had.values()])).map(c => [N(c.id), c]));
    return { ok: true, found: rows.map((/** @type {any} */ x) => all.get(had.get(low(x.name)))).filter(visible).map((/** @type {any} */ c) => ({ hashtag: c.hashtag, title: c.title || '#' + c.hashtag, pic: picOf(c) })) };
  }
  /** POST /api/covers { order: ['about', 'AGuidetoBurningMan'], off: ['Reimagine'] }: what the home page of this site opens on from now on, in this order, and what it opens on no more. What the site pins beside these stays, behind them.
      Sent to the home site with `of: '@AnotherSite'`, it is of that site: whoever chooses is signed in at one site, and runs several
      @param {{ id: number }} site @param {any} me @param {{ order?: any, off?: any, of?: any }} body */
  async function choose(site, me, { order, off, of: other }) {
    needs(me, 'MayPlaceEntities');
    const handle = String(other || '').trim().replace(/^@/, '').toLowerCase();
    if (handle && N(site.id) === N(home())) { const its = /^[a-z0-9]{1,55}$/.test(handle) ? await named(handle) : null; if (!its) throw new Say(Sx('SayIsNotASite4dx1', "@{} is not {a site}", handle)); site = its; }
    const said = (/** @type {any} */ v) => [...new Set((Array.isArray(v) ? v : []).slice(0, 200).map(low).filter(t => /^[a-z0-9]{1,55}$/.test(t)))], tags = said(order), gone = said(off).filter(t => !tags.includes(t));
    if (!tags.length) throw new Say(Sx('SayLeaveAtLeastOneOnThePage', "Leave at least one on the page")); if (tags.length > MOST.covers) throw new Say(Sx('SayNoMoreThanStandOnThePage7s9q', "No more than {} stand on the page", MOST.covers));
    const found = await open(tags), lost = tags.find(t => !found.has(t)); if (lost) throw new Say(Sx('SayIsNotThereOrIsKeptToSomeAndEverybodyReadsThe8ko7', "#{} is not there, or is kept to some, and everybody reads the home page of {a site}", lost));
    const want = [...new Set(tags.map(t => /** @type {number} */ (found.get(t))))], link = (/** @type {number} */ id) => ({ type: PIN, entity_in: N(site.id), intent_out: id });
    const n = await together(pool, async (/** @type {Mench.Query} */ run) => {
      const had = [...new Set((await pins(run, N(site.id))).map(r => N(r.intent)))], away = gone.length ? (await mench.intents(run, { id: had.length ? had : [0], named: gone }, 'p.id')).map(r => N(r.id)).filter(id => !want.includes(id)) : [], rest = had.filter(id => !want.includes(id) && !away.includes(id));
      return mench.facts(run, N(site.id), N(me.id), [...away.map(id => ({ ...link(id), off: true })), ...[...want, ...rest].map((id, i) => ({ ...link(id), num: i + 1 }))]);
    });
    if (n) log('member ' + me.id + ' chose ' + want.length + ' trees for the home page of site ' + site.id); return { ok: true, interactions: n, covers: await of(site) };
  }
  return { of, find, choose };
};
Object.assign(module.exports, { lineOf, shapeOf });
