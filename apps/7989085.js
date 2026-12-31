// @ts-check
// Which app a tree of intents opens in. What Mench is, in full: https://mench.com/about
'use strict';
/* A tree is gone through one intent at a time, and more than one app can show it: Slide (apps/44172.md) and Discover (apps/44328.md). Those there are to choose from stand under @DiscoveryApps, in their
   order. It is a field that a site is asked in its Website Settings and a member in their Discovery Design, so a choice is the site, or the member, being placed under the app, as every choice of a
   profile is (apps/42145.js, apps/42582.fonts.js).

   Whose choice opens a tree: the reader's own, on every site; where they chose none, the site's; where the site chose none, that of Mench's own site; and else the first app of the list. The page
   puts the reader's before the site's (fxWhich, apps/44328.page.js). An app that is closed opens nothing, whoever chose it (apps/6287.js).

     of(entity)           the app this member or this site chose, by the handle it was born with, or ''
     on(site, home)       the app a tree opens in on this site for whoever chose none of their own */
const mench = require('../interactions');
const listOrder = require('../listorder');
const born = require('../born'), { made } = require('../memory'), { INCLUDE, PIN_ENTITY: PIN } = require('../ids');
const LIST = 'DiscoveryApps', PLACED = [INCLUDE, PIN], N = Number;
/** @param {{ q: Mench.Query, closed?: (app: string) => boolean }} with$ closed: whether an app is, by the handle it was born with */
module.exports = ({ q, closed = () => false }) => {
  /** @returns {Promise<{ id: number, born: string }[]>} the apps of the list, in its order */
  const list = () => made('the apps a tree opens in', async () => { const at = await born.idOf(q, LIST); return !at ? [] : (await mench.links(q, { with: { u: 'entity_out' }, entity_in: at, entity_type: PLACED, alone: true }, `u.id, ${born.BORN('u')} AS born`, listOrder.UNDER('l'))).map(r => ({ id: N(r.id), born: String(r.born) })); });
  /** @param {any} entity */
  const chosen = entity => made('the discovery app of ' + (N(entity) || 0), async () => { const all = await list(), under = N(entity) && all.length ? await mench.links(q, { entity_out: N(entity), entity_in: all.map(a => a.id), entity_type: PLACED, alone: true }, 'l.entity_in AS id') : []; return all.filter(a => under.some(r => N(r.id) === a.id)).map(a => a.born); });
  /** @param {any} entity */
  const of = async entity => (await chosen(entity)).find(b => !closed(b)) || '';
  /** @param {any} site @param {any} home */
  const on = async (site, home) => (await of(site)) || (N(site) === N(home) ? '' : await of(home)) || ((await list()).find(a => !closed(a.born)) || { born: '' }).born;
  return { list, of, on };
};
