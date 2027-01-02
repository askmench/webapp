// @ts-check
// App 44172 on mench.com: Slide (@slide). What stands under an entity, a page at a time, as Slide goes through it, and what it offers to begin once something is gone through. What Mench is, in full: https://mench.com/about
'use strict';
/* Slide goes through a tree of intents (apps/44328.js), and through what stands under an entity: the landmarks in @Landmarks, the provinces of @Canada, the kinds of things in @Encyclopedia. What stands there is the list the page of that
   entity shows to this reader, in the same order (apps/5736774.js). So what is kept from them on that page is kept from them here.

     open(site, me, handle, { from, at })   a page of it: the entity itself first, then what stands under it, of one kind (`under`). `at`: the page that begins there, such as o30, or as the one before said (`more`); o0 is its beginning.
                                            Without it, it begins where this reader stopped: a member at the last one they saw in Slide, which their View Entity of it says with the app it was done through, so nothing is kept beside that; a
                                            visitor at `from`, the handle their own browser kept.
                                            { of, total, first: its place in the list of the first one given, start: which of those given is in front, more, rows }
     others(site, me, of)                   what to begin after this one: other trees this site shows as covers (apps/14565.covers.js), chosen by hand, and on Mench itself other lists of what everybody knows, which change with what was gone through
     home(site)                             all of both: what there is to go through
     leads(id)                              whether there is something to go through under an entity that everybody knows: its page has a button for it (apps/5736774.js)

   What it goes through is of one kind: what lies in a place (499 in Paris), what is in a list, or what one fact says of others, whichever has the most: the countries of a continent, what a company makes. Who joined it comes last. So every one of them that everybody
   knows leads on to others.

   One of them on a slide: { handle, name, cover, bio, where, facts, follows, leads: { name: what it goes through under it, as the other end of that fact is called, n: how many }, wrote: the newest intents about it that this reader may
   open, pics: their photos and videos }.
   Which facts a slide leaves out, since nobody reads them with a thumb (a number elsewhere, coordinates), is said on Mench by what stands under @FactsSlideLeavesOut. */
const { createHash } = require('crypto');
const mench = require('../interactions'), entities = require('../entities'), facts = require('./5736774.facts'), { idsOf } = require('../born'), { made } = require('../memory');
const { INCLUDE, LOCATE_ENTITY, SEEN_ENTITY, FOLLOW, MENTION } = require('../ids');
const MOST = require('../numbers')({ facts: 'FactsOnASlide', names: 'NamesOfAFactOnASlide', wrote: 'IntentsOnASlide', others: 'OfferedAtTheEnd' });
const N = Number, low = (/** @type {any} */ v) => String(v ?? '').trim().replace(/^[#@]/, '').toLowerCase();
const BACK = 6, SEEN = 400, LOOKED = 120, PLACE = 10;           // how many before the one in front come with it; how many of the last views are looked through for where somebody stopped, and how many of the newest references for what may be read; and from how many on what lies in a place is what it goes through, whatever else is said of it
/** @typedef {{ handle: string, name: string, cover: string, bio: string, where: any[], facts: any[], follows?: boolean, leads?: { name: string, n: number }, wrote?: any[], pics?: any[] }} Slid */

/** Another order each time, and the same for whoever asks the same again. Pure @param {any[]} list @param {string} by */
const turned = (list, by) => list.map(x => ({ x, at: createHash('sha256').update(by + ' ' + x.handle).digest('hex') })).sort((a, b) => (a.at < b.at ? -1 : 1)).map(y => y.x);

/** @param {{ q: Mench.Query, home: () => number, page: (...a: any[]) => Promise<any>, readable: (me: any) => string, cards: (ids: number[], me: any) => Promise<any[]>, viewless: (kind: string, ids: number[]) => Promise<Set<number>>, covers: (site: any) => Promise<any[]>, imported: (handle: string) => boolean }} at
    home: the number of mench.com; page: the page of an entity as a reader is shown it (api.entity); readable: SQL, that this reader may open the intent `p`; cards: intents as a page shows them;
    viewless: which of these are skills and loops, which nobody wrote to be read; covers: the trees a site opens on; imported: whether a handle is that of a record a connection brought in, which is told to whoever reads that connection alone */
module.exports = ({ q, home, page, readable, cards, viewless, covers, imported }) => {
  // the links of one kind, as SQL: what lies in it, what one fact says (an Include whose value is the number of the field), or what is in it, which is an Include that says no fact
  const of = async (/** @type {number} */ kind) => (kind === LOCATE_ENTITY ? `l.entity_type = ${LOCATE_ENTITY}` : kind === INCLUDE ? `l.entity_type = ${INCLUDE} AND NOT ${(await facts.ties(q)).is('l')}` : `l.entity_type = ${INCLUDE} AND l.value = '@${N(kind)}'`);
  /** What is gone through under each of these, of those that everybody knows: how many stand under anything else is for its own page to say, to whom it may
      @param {number[]} ids @returns {Promise<Map<number, { kind: number, n: number }>>} */
  async function under(ids) {
    const out = new Map(), lists = new Set([...await facts.kinds(q), N((await idsOf(q, ['Encyclopedia'])).encyclopedia)]), { by } = await facts.ties(q), rows = ids.length ? await mench.entities(q, { id: ids }, `u.id, u.stats, ${await facts.rank(q, 'u')} AS known`) : [], ask = [];
    for (const u of rows) {
      const id = N(u.id), has = (/** @type {number} */ type) => N((u.stats || {})[type]) || 0; if (!lists.has(id) && u.known === null) continue;
      if (lists.has(id)) out.set(id, { kind: INCLUDE, n: has(INCLUDE) }); else if (has(LOCATE_ENTITY) >= PLACE) out.set(id, { kind: LOCATE_ENTITY, n: has(LOCATE_ENTITY) }); else if (has(INCLUDE) || has(LOCATE_ENTITY)) ask.push(id);
    }
    const much = (/** @type {{ kind: any, n: any }} */ x) => N(x.n) + (N(x.kind) !== INCLUDE && N(x.n) >= PLACE ? 1e9 : 0);      // what facts say of ten or more is meant before whoever joined it: the 52 countries of Europe before its 81 members
    for (const r of ask.length ? await mench.links(q, { entity_in: ask, entity_out: mench.SOME, entity_type: [INCLUDE, LOCATE_ENTITY], alone: true, by: '1, 2' }, `l.entity_in AS id, CASE WHEN ${(await facts.ties(q)).is('l')} THEN substr(l.value, 2)::bigint ELSE l.entity_type END AS kind, count(*) AS n`) : []) {
      const id = N(r.id), f = by.get('@' + r.kind), had = out.get(id); if ((!f || f.other) && (!had || much(r) > much(had))) out.set(id, { kind: N(r.kind), n: N(r.n) });      // (a fact that is called nothing from its other end, such as a border, leads back to where one came from)
    }
    return out;
  }
  const but = () => made('the facts Slide leaves out', async () => { const at = await idsOf(q, ['FactsSlideLeavesOut']), id = N(at.factsslideleavesout) || 0; return id ? (await entities.under(q, id)).map(f => f.id) : []; });

  /** how many stand before this one in that list, in its order (listorder.js); -1: it stands there no more @param {number} list @param {number} kind @param {number} one */
  async function before(list, kind, one) {
    const where = { entity_in: list, alone: true, if: await of(kind) }, [l] = await mench.links(q, { ...where, entity_out: one }, 'l.id, l.num', 'l.id DESC', 1); if (!l) return -1;
    const num = N(l.num) || 0, [{ n }] = await mench.links(q, { ...where, entity_out: mench.SOME, if: `(${where.if}) AND (${num ? 'l.num > 0 AND (l.num < :num OR (l.num = :num AND l.id > :id))' : 'l.num > 0 OR l.id > :id'})`, given: { id: N(l.id), ...(num ? { num } : {}) } }, 'count(*) AS n'); return N(n);
  }
  /** where this member stopped: the last one of that list they saw in Slide @param {any} me @param {number} list @param {number} kind */
  async function stopped(me, list, kind) {
    const [r] = await q(`SELECT s.entity_in AS id FROM (SELECT l.id, l.entity_in FROM mench.active_links l WHERE l.entity_out = $1 AND l.entity_type = ${SEEN_ENTITY} AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id DESC LIMIT ${SEEN}) s
      JOIN mench.interactions c ON c.id = s.id AND c.entity_app = $2 WHERE EXISTS (SELECT 1 FROM mench.active_links l WHERE l.entity_in = $3 AND l.entity_out = s.entity_in AND l.intent_in IS NULL AND l.intent_out IS NULL AND ${await of(kind)}) ORDER BY s.id DESC LIMIT 1`, [N(me.id), N((await idsOf(q, ['slide'])).slide) || 0, list]);
    return r ? N(r.id) : 0;
  }
  /** the newest intents about each of these that this reader may open @param {number[]} ids @param {any} me @returns {Promise<Map<number, any[]>>} */
  async function written(ids, me) {
    const rows = ids.length ? await q(`SELECT e.id AS of, x.id FROM unnest($1::bigint[]) AS e(id) CROSS JOIN LATERAL (SELECT p.id, n.link FROM (SELECT l.id AS link, l.intent_in FROM mench.active_links l WHERE l.entity_in = e.id AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL AND l.entity_type = ${MENTION} ORDER BY l.id DESC LIMIT ${LOOKED}) n
      JOIN mench.active_intents p ON p.id = n.intent_in WHERE ${readable(me)} ORDER BY n.link DESC LIMIT ${MOST.wrote * 2}) x`, [ids]) : [], all = [...new Set(rows.map(r => N(r.id)))]; if (!all.length) return new Map();
    const [none, list] = await Promise.all([viewless('intent', all), cards(all, me)]), by = new Map(list.filter(c => !none.has(N(c.id)) && !c.closed).map(c => [N(c.id), c])), out = new Map();
    for (const r of rows) { const c = by.get(N(r.id)), at = out.get(N(r.of)) || []; if (c && (c.title || c.text) && at.length < MOST.wrote) out.set(N(r.of), [...at, c]); } return out;
  }
  /** These as slides show them @param {any} me @param {{ id: number, handle: string, name: string, cover: string }[]} list @returns {Promise<Slid[]>} */
  async function dressed(me, list) {
    const ids = list.filter(u => !imported(u.handle)).map(u => N(u.id)); if (!list.length) return [];
    const [own, leads, { by }, said, wrote, mine] = await Promise.all([ids.length ? mench.entities(q, { id: ids }, 'u.id, u.bio') : [], under(ids), facts.ties(q), facts.some(q, ids, { most: MOST.facts, names: MOST.names, but: await but() }), written(ids, me),
      me && ids.length ? mench.links(q, { entity_type: FOLLOW, entity_out: N(me.id), entity_in: ids, alone: true }, 'l.entity_in AS id') : []]);
    const at = new Map(own.map(u => [N(u.id), u])), follows = new Set(mine.map(r => N(r.id)));
    return list.map(u => {
      const id = N(u.id), its = at.get(id), to = leads.get(id), fact = said.get(id) || { where: [], facts: [] }, about = wrote.get(id) || [], pics = about.flatMap(c => (c.files || []).filter((/** @type {any} */ f) => f.kind === 'photo' || f.kind === 'video').slice(0, 2).map((/** @type {any} */ f) => ({ url: f.url, kind: f.kind, says: c.title || '' })));
      return { handle: u.handle, name: u.name || u.handle, cover: u.cover || '', bio: (its && its.bio) || '', where: fact.where, facts: fact.facts, follows: follows.has(id) || undefined, leads: to && to.n ? { name: (by.get('@' + to.kind) || { other: '' }).other, n: to.n } : undefined,
        wrote: about.length ? about.map(c => ({ hashtag: c.hashtag, title: c.title || String(c.text || '').split('\n')[0].slice(0, 120), by: { handle: c.author.handle, name: c.author.name || c.author.handle, cover: c.author.cover || '' } })) : undefined, pics: pics.length ? pics.slice(0, 4) : undefined };
    });
  }

  /** @param {any} site @param {any} me @param {any} handle @param {{ from?: any, at?: any }} [how] */
  async function open(site, me, handle, { from = '', at = '' } = {}) {
    const [u] = await mench.entities(q, { named: low(handle) }, 'u.id, u.handle, u.name, u.cover, u.stats'); if (!u) { const d = await page(site, String(handle || '').replace(/^@/, ''), me, 'followers', '', '', { alone: true }); return d && d.moved ? { moved: d.moved } : null; }
    const list = N(u.id), to = (await under([list])).get(list), kind = to ? to.kind : N((u.stats || {})[LOCATE_ENTITY]) ? LOCATE_ENTITY : INCLUDE, says = /^o(\d{1,9})$/.exec(String(at)), paged = says ? N(says[1]) : 0, list$ = (/** @type {string} */ b, /** @type {any} */ how) => page(site, u.handle, me, 'followers', b, String(kind), how);
    let front = -1; if (!says) { const [f] = low(from) && !me ? await mench.entities(q, { named: low(from) }, 'id') : [], one = f ? N(f.id) : me ? await stopped(me, list, kind) : 0; front = one ? await before(list, kind, one) : -1; }
    const first = paged || Math.max(0, front - BACK), [d, n] = await Promise.all([list$('o' + first, { alone: true }), paged ? null : list$('', { numbers: true, soon: true })]); if (!d) return null; if (d.moved) return { moved: d.moved };
    const rows = (d.rows || []).map((/** @type {any} */ r) => ({ id: N(r.uid), handle: r.handle, name: r.name, cover: r.cover })), itself = first ? [] : [{ id: list, handle: u.handle, name: u.name, cover: u.cover }], counted = ((n && n.types) || []).find((/** @type {any} */ t) => N(t.id) === kind);
    const slides = await dressed(me, [...itself, ...rows]);      // (the entity itself comes first, where its list begins)
    return { ok: true, of: { handle: u.handle, name: u.name || u.handle, cover: u.cover || '', says: kind === INCLUDE || kind === LOCATE_ENTITY ? undefined : ((await facts.ties(q)).by.get('@' + kind) || {}).other || undefined }, total: paged ? undefined : counted ? N(counted.count) : d.more ? undefined : first + rows.length, first, itself: itself.length > 0 || undefined, start: front < 0 ? 0 : front - first + itself.length, more: d.more || undefined, signed: !!me, rows: slides };
  }

  // the lists of what everybody knows, each with how many are in it
  const lists = () => made('the lists Slide goes through', async () => { const at = await idsOf(q, ['Encyclopedia']), all = at.encyclopedia ? await entities.under(q, N(at.encyclopedia)) : [], stats = new Map((all.length ? await mench.entities(q, { id: all.map(x => x.id) }, 'u.id, u.stats') : []).map(r => [N(r.id), N((r.stats || {})[INCLUDE]) || 0]));
    return all.map(x => ({ handle: x.handle, name: x.name, cover: x.cover, about: x.about, n: stats.get(x.id) || 0 })).filter(x => x.n > 1); });
  const everything = async (/** @type {any} */ site) => { const [trees, all] = await Promise.all([covers(site), N(site.id) === home() ? lists() : []]); return { trees, lists: all }; };

  /** @param {any} site @param {any} me @param {any} of what was gone through: #Hashtag or @Handle */
  async function others(site, me, of) {
    const { trees, lists: all } = await everything(site), is = low(of), entity = String(of || '').trim()[0] === '@', t = trees.filter(c => low(c.hashtag) !== is).slice(0, entity ? 1 : MOST.others - 1), l = turned(all.filter(x => low(x.handle) !== is), is).slice(0, MOST.others - t.length);
    return { ok: true, trees: t, lists: l };      // (what was gone through is followed by more of its kind first: the page puts them in that order)
  }
  return { open, others, leads: async (/** @type {number} */ id) => ((await under([id])).get(id) || { n: 0 }).n > 1, home: async (/** @type {any} */ site) => ({ ok: true, ...(await everything(site)) }) };
};
Object.assign(module.exports, { turned });
