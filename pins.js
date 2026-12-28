// @ts-check
// An app in a left menu with what it opens on: Documents with #about, Tasks with one space. What Mench is, in full:
// https://mench.com/about
'use strict';
/* It stands under the entity that keeps the menu (a member's own on one site, mymenu.js; a site's, leftmenu.js), so it is in
   that menu alone:

     the menu -> the intent       a link of the type @Pin, as a site pins an intent on its home
     the menu -> the entity     placed as an app is, its value beginning with `pin`
       its number               its place in the menu, in the one order of apps and pins
       its value                the app that opens it, by its number (@44348), which no rename changes

   Which apps open on an intent or an entity, and at which address, is the App Store's to say (apps/6287.js opensOn). Where the app
   is gone, or not open to the reader, the entry leads to the page of the intent or the entity itself; but where that is an app with no
   view (a connector, a skill, a loop), which stands in no menu by itself (leftmenu.js viewless). (What a member pins with no app is a
   link between the two, in every menu of theirs: server.js pinsOf.) */
const Sx = require('./say');
const { opens } = require('./rights');
const { INCLUDE, PIN, VOID } = require('./ids');
const MAY = require('./numbers')({ pins: 'PinnedAppsInAMenu' });
const N = Number;
/** @typedef {{ kind: 'intent' | 'entity', of: number, app: number, num?: number | null, link?: number }} Pin */
const same = (/** @type {Pin} */ a, /** @type {Pin} */ b) => a.kind === b.kind && a.of === b.of;

/**
 * q          asks the database
 * opensOn    the apps that open on an intent or an entity: Map(id → { id, handle, name, cover, on: { intent, entity }, members, gated, … })
 * find       an intent or an entity by its name, as this reader may open it: (kind, name, me) => { id } or null
 * intents      the intents of these ids this reader may open; null: those open to everyone. [{ id, hashtag }]
 * entities    the entities of these ids: [{ id, handle, name, cover }]
 * fit        whether an app has something to show of an intent or an entity: (app, kind, id, me) => boolean
 * led        where entities that were merged into others are now: ids => Map(id → id)
 * viewless   which of these entities, or intents, are apps with no view: (kind, ids) => Set(id)
 * @param {{ q: Mench.Query, pub: any, opensOn: () => Promise<Map<number, any>>, find: (kind: string, name: string, me: any) => Promise<any>, intents: (ids: number[], me: any) => Promise<any[]>,
 *   entities: (ids: number[]) => Promise<any[]>, fit: (app: any, kind: string, id: number, me: any) => Promise<boolean>, led?: (ids: number[]) => Promise<Map<number, number>>, viewless?: (kind: 'entity' | 'intent', ids: number[]) => Promise<Set<number>> }} at
 */
module.exports = ({ q, pub, opensOn, find, intents: intentsOf, entities: entitiesOf, fit, led = async () => new Map(), viewless = async () => new Set() }) => {
  const open = (/** @type {any} */ a, /** @type {any} */ me) => me === 'all' || ((!a.members || !!me) && (!a.gated || opens(me, a.gated)));

  /** what stands so under a menu, in its order @param {Mench.Query} run @param {number} menu @returns {Promise<Pin[]>} */
  const under = async (run, menu) => (await run(`SELECT l.id, l.entity_out, l.intent_out, l.num, l.value FROM mench.links l WHERE l.entity_in = $1 AND l.intent_in IS NULL
      AND ((l.type = $2 AND l.intent_out IS NOT NULL AND l.entity_out IS NULL) OR (l.type = $3 AND l.entity_out IS NOT NULL AND l.intent_out IS NULL AND l.value LIKE 'pin %'))`, [menu, PIN, INCLUDE]))
    .map(l => ({ link: N(l.id), kind: /** @type {'intent' | 'entity'} */ (l.intent_out === null ? 'entity' : 'intent'), of: N(l.intent_out ?? l.entity_out), app: N((/@(\d{1,18})$/.exec(String(l.value || '')) || [])[1]) || 0, num: l.num === null ? null : N(l.num) }))
    .sort((a, b) => (a.num ?? 1e9) - (b.num ?? 1e9) || a.link - b.link);

  /** as a menu draws them, for one reader. `me`: null for a visitor, 'all' for a menu everyone is sent, whose page leaves out what its reader is not shown @param {Pin[]} rows @param {any} me @returns {Promise<any[]>} */
  async function drawn(rows, me) {
    if (!rows.length) return [];
    const ids = (/** @type {string} */ kind) => [...new Set(rows.filter(r => r.kind === kind).map(r => r.of))], intents = ids('intent'), entities = ids('entity'), apps = await opensOn();
    const at = { intent: new Map((intents.length ? await intentsOf(intents, me === 'all' ? null : me) : []).map(p => [N(p.id), p])), entity: new Map((entities.length ? await entitiesOf(entities) : []).map(u => [N(u.id), u])) };
    const gone = rows.map(r => r.app).filter(id => id && !apps.has(id)), into = gone.length ? await led(gone) : new Map(), bare = { intent: await viewless('intent', intents), entity: await viewless('entity', entities) };
    return rows.flatMap(r => {
      const t = at[r.kind].get(r.of), a = apps.get(r.app) || apps.get(into.get(r.app)), to = a && open(a, me) ? a.on[r.kind] : ''; if (!t || (!to && bare[r.kind].has(r.of))) return [];
      const name = r.kind === 'intent' ? t.hashtag : t.handle, own = r.kind === 'intent' ? '#' : '@';
      return [{ pin: r.kind, born: '', handle: r.kind === 'entity' ? t.handle : '', hashtag: r.kind === 'intent' ? t.hashtag : undefined, name: r.kind === 'entity' ? t.name : own + name, num: r.num ?? undefined,
        ...(to ? { app: a.handle, by: a.name, cover: a.cover, href: to.replace('{' + r.kind + '}', name), members: a.members || undefined, gated: a.gated || undefined } : { cover: t.cover || '', href: r.kind === 'entity' ? '/@' + name : '/' + name }) }];
    });
  }

  /** the apps that open this intent or this entity for this reader @param {'intent' | 'entity'} kind @param {number} id @param {any} me */
  async function fits(kind, id, me) {
    const out = [];
    for (const a of (await opensOn()).values()) if (a.on[kind] && open(a, me) && await fit(a, kind, id, me)) out.push(a);
    return out;
  }
  /** the same for one named in words: "#about", "@Handle" @param {string} text @param {any} me */
  async function fitsOf(text, me) {
    const kind = text[0] === '#' ? 'intent' : 'entity', t = /^[@#][A-Za-z0-9_]{1,80}$/.test(text) ? await find(kind, text.slice(1), me) : null;
    return t ? (await fits(kind, N(t.id), me)).map(a => a.handle) : [];
  }

  /** one as it is asked for in words, "#about @Documents": the intent or the entity, then the app that opens it @param {string} text @param {any} me @returns {Promise<Pin & { said: string, by: any }>} */
  async function read(text, me) {
    const m = /^([@#])([A-Za-z0-9_]{1,80})\s+@([A-Za-z0-9_]{1,80})$/.exec(String(text || '').trim());
    if (!m) throw new pub.Say(Sx('SayNameAnEntityAsHandleOrAnIntentAsHashtagThenT393x', "Name {an entity} as @{handle} or {an intent} as #{hashtag}, then the {app} that opens it as @{handle}"));
    const kind = m[1] === '#' ? 'intent' : 'entity', t = await find(kind, m[2], me), a = [...(await opensOn()).values()].find(x => x.handle.toLowerCase() === m[3].toLowerCase());
    if (!t) throw new pub.Say(kind === 'intent' ? Sx('SayIsNotAnIntentYouCanOpen1n7p', "#{} is not {an intent} you can open", m[2]) : Sx('SayIsNotAnEntity2ht2', "@{} is not {an entity}", m[2]));
    if (!a || !a.on[kind] || !open(a, me)) throw new pub.Say(Sx('SayDoesNotOpen3nho', "{} does not open {}", a ? a.name : '@' + m[3], m[1] + m[2]));
    return { kind, of: N(t.id), app: a.id, said: m[1] + m[2], by: a };
  }

  /** What stands so under a menu, written as it is wanted, inside the caller's own change to the ledger: one that keeps its place and its app is
      left as it is, one that changes is written over its old link, one that is gone is voided. The number of chains written.
      @param {Mench.Query} run @param {{ domain: number, by: number, menu: number, wanted: Pin[], me: any }} o */
  async function place(run, { domain, by, menu, wanted, me }) {
    const now = await under(run, menu), kept = new Set(), want = wanted.filter((w, i) => wanted.findIndex(x => same(x, w) && x.app === w.app) === i); let chains = 0;
    if (want.length > MAY.pins) throw new pub.Say(Sx('SayAMenuHoldsPinsAtTheMost4v9u', "A menu holds {} pins at the most", MAY.pins));
    for (const w of want) {
      const left = now.filter(r => !kept.has(r.link) && same(r, w)), had = left.find(r => r.app === w.app) || left[0], num = w.num ?? null;
      if (!(had && had.app === w.app) && w.app && !(await fits(w.kind, w.of, me)).some(a => a.id === w.app)) { const x = /** @type {any} */ (w); throw new pub.Say(Sx('SayDoesNotOpen3nho', "{} does not open {}", x.by ? x.by.name : '@' + w.app, x.said || '')); }
      if (had) { kept.add(had.link); if (had.app === w.app && had.num === num) continue; }
      await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_out => $6, p_num => $7, p_value => $8, p_voids => $9)`,
        [domain, by, w.kind === 'intent' ? PIN : INCLUDE, menu, w.kind === 'entity' ? w.of : null, w.kind === 'intent' ? w.of : null, num, [w.kind === 'entity' ? 'pin' : '', w.app ? '@' + w.app : ''].filter(Boolean).join(' ') || null, had ? had.link : null]); chains++;
    }
    for (const r of now) if (!kept.has(r.link)) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [domain, by, VOID, r.link]); chains++; }
    return chains;
  }
  return { under, drawn, fits, fitsOf, read, place, same, opensOn };
};
require('./numbers').live(module.exports, { get MOST() { return MAY.pins; } });
