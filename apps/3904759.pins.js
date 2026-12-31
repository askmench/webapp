// @ts-check
// What an intent or an entity in a left menu opens on: its own page, or an app opened on it. What Mench is, in full:
// https://mench.com/about
'use strict';
/* Documents with #about, Tasks with one space, Messages with one member: an app that opens on an intent or an entity stands in a
   left menu with that one chosen, under its own picture. Which apps do, and at which address, is Marketplace's to say
   (apps/6287.js opensOn). Where the app is gone, or not open to the reader, the entry leads to the page of the intent or the
   entity itself; but where that is an app with no view (a connector, a skill, a loop), which stands in no menu by itself, it is not
   drawn. How an entry is kept is apps/3904759.js. */
const { opens } = require('../rights'), { calledBy } = require('./7697939');
/** One entry of a menu: `by`, the app that opens it, 0 for its own page. An intent comes with its hashtag, as its reader may open it
 * @typedef {{ what: 'app' | 'intent' | 'entity', of: number, by?: number, num?: number | null, hashtag?: string, title?: string, cover?: string }} Row */

/**
 * opensOn    the apps that open on an intent or an entity: Map(id → { id, handle, name, cover, on: { intent, entity }, members, gated, asks, … })
 * entities   the entities of these ids: Map(id → { id, handle, name, cover })
 * fit        whether an app has something to show of an intent or an entity: (app, what, id, me) => boolean
 * led        where entities that were merged into others are now: ids => Map(id → id)
 * bare       which of these entities, or intents, are apps with no view: (what, ids) => Set(id)
 * @param {{ opensOn: () => Promise<Map<number, any>>, entities: (ids: number[]) => Promise<Map<number, any>>, fit: (app: any, what: string, id: number, me: any) => Promise<boolean>, led?: (ids: number[]) => Promise<Map<number, number>>, bare?: (what: 'entity' | 'intent', ids: number[]) => Promise<Set<number>> }} at
 */
module.exports = ({ opensOn, entities: entitiesOf, fit, led = async () => new Map(), bare = async () => new Set() }) => {
  // `me`: null for a visitor, 'all' for a menu everyone is sent, whose page leaves out what its reader is not shown
  const open = (/** @type {any} */ a, /** @type {any} */ me) => me === 'all' || ((!a.members || !!me) && (!a.gated || opens(me, a.gated)));

  /** Intents and entities as a menu draws them for one reader: Map(row → entry). One that is no more is left out @param {Row[]} rows @param {any} me @returns {Promise<Map<Row, any>>} */
  async function drawn(rows, me) {
    const out = new Map(); if (!rows.length) return out;
    const ids = (/** @type {string} */ what) => [...new Set(rows.filter(r => r.what === what).map(r => r.of))].sort((a, b) => a - b), entities = ids('entity'), who = entities.length ? await entitiesOf(entities) : new Map(), apps = rows.some(r => r.by) ? await opensOn() : new Map();
    const gone = rows.map(r => r.by || 0).filter(id => id && !apps.has(id)), into = gone.length ? await led(gone) : new Map(), shut = { entity: await bare('entity', entities), intent: await bare('intent', ids('intent')) };
    for (const r of rows) {
      const intent = r.what === 'intent', u = intent ? null : who.get(r.of), name = intent ? r.hashtag : u && u.handle, a = r.by ? apps.get(r.by) || apps.get(into.get(r.by)) : null, to = a && open(a, me) ? a.on[r.what] : '', said = (intent ? '#' : '@') + name;
      if (!name || (!to && shut[intent ? 'intent' : 'entity'].has(r.of))) continue;
      out.set(r, { key: said + (a ? ' @' + a.handle : ''), pin: r.what, handle: intent ? undefined : name, hashtag: intent ? name : undefined, name: intent ? calledBy(name, r.title) : u.name,
        ...(to ? { app: a.handle, by: a.name, cover: a.cover, self: (intent ? r.cover : u.cover) || '', href: to.replace('{' + r.what + '}', name), members: a.members || undefined, gated: a.gated || undefined } : { cover: (intent ? r.cover : u.cover) || '', href: (intent ? '/' : '/@') + name }) });
    }
    return out;
  }

  /** the apps that open this intent or this entity for this reader @param {'intent' | 'entity'} what @param {number} id @param {any} me @returns {Promise<any[]>} */
  async function fits(what, id, me) {
    const out = [];
    for (const a of (await opensOn()).values()) if (a.on[what] && open(a, me) && await fit(a, what, id, me)) out.push(a);
    return out;
  }
  /** every app that opens on one, for the window that changes a menu @param {any} me */
  const openers = async me => [...(await opensOn()).values()].filter(a => open(a, me)).map(a => ({ id: a.id, handle: a.handle, name: a.name, cover: a.cover, about: a.about, intent: !!a.on.intent || undefined, entity: !!a.on.entity || undefined, asks: a.asks || undefined }));
  /** an app that opens on one, by its handle @param {string} handle @param {any} me */
  const named = async (handle, me) => [...(await opensOn()).values()].find(a => open(a, me) && String(a.handle).toLowerCase() === String(handle).toLowerCase()) || null;
  return { drawn, fits, openers, named };
};
