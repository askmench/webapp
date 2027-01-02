// @ts-check
// https://mench.com/@12761238 Integrations
// Which apps work together: the channels, the locks and the prices that fit with the system somebody runs their homes in. What Mench is, in full: https://mench.com/about
'use strict';
/* That two apps work together is a fact that ties them (apps/5736774.facts.js): a link between the two that says @Integrations, and each says it of the other, so it is read from either end. It comes from the page on which a maker says what
   it works with. One whose page was read says its address (@IntegrationsPage), and of that one it is known whole. Of any other only what those say of it is known, so nothing is narrowed by it.

     all(q)            Map(the number of an app → { with: the numbers of those it works with, the best known first, page: where its maker says so, or '' })
     hubs(fit, apps)   those whose maker's page was read, as categories of Marketplace, the one most work with first: [{ handle, name: "Works with Guesty", app: "Guesty", holds: [the handles of what works with it], fits: that page }]. Pure */
const mench = require('../interactions'), { idsOf } = require('../born'), { made } = require('../memory'), { INCLUDE } = require('../ids');
const Sx = require('../say');
const N = Number;
/** @typedef {{ with: number[], page: string }} Fit */

/** @param {Mench.Query} q @returns {Promise<Map<number, Fit>>} */
const all = q => made('which apps work together', async () => {
  const at = await idsOf(q, ['Integrations', 'IntegrationsPage']), field = N(at.integrations) || 0, where = N(at.integrationspage) || 0, /** @type {Map<number, Fit>} */ out = new Map(); if (!field) return out;
  const of = (/** @type {number} */ id) => out.get(id) || out.set(id, { with: [], page: '' }).get(id), both = { entity_type: INCLUDE, alone: true, entity_out: mench.SOME };
  const [ties, pages] = await Promise.all([mench.links(q, { ...both, entity_in: mench.SOME, value: '@' + field, if: "l.value ~ '^@[0-9]+$'" }, 'l.entity_in, l.entity_out', 'l.num NULLS LAST, l.id'), where ? mench.links(q, { ...both, entity_in: where, value: { like: 'https://%' } }, 'l.entity_out, l.value', 'l.id') : []]);
  // (the place of a link says how well known the one is that it is said of: so the list of the one it names stands in that order. One that only one of the two says is read from the other end too, after those)
  const add = (/** @type {number} */ a, /** @type {number} */ b) => { const x = /** @type {Fit} */ (of(a)); if (a !== b && !x.with.includes(b)) x.with.push(b); };
  for (const l of ties) add(N(l.entity_in), N(l.entity_out));
  for (const l of ties) add(N(l.entity_out), N(l.entity_in));
  for (const l of pages) { const x = out.get(N(l.entity_out)); if (x && !x.page) x.page = String(l.value); } return out;
});

/** @param {Map<number, Fit>} fit @param {{ id: any, handle: string, name?: string }[]} apps */
function hubs(fit, apps) {
  const by = new Map(apps.map(a => [N(a.id), a]));
  return [...fit].flatMap(([id, x]) => { const a = x.page ? by.get(id) : undefined, holds = a ? x.with.flatMap(i => { const b = by.get(i); return b ? [b.handle] : []; }) : []; return a && holds.length ? [{ handle: a.handle, name: Sx('SayWorksWith3rmj', "Works with {}", a.name || a.handle), app: a.name || a.handle, holds, fits: x.page }] : []; })
    .sort((a, b) => b.holds.length - a.holds.length || a.name.localeCompare(b.name));
}
module.exports = { all, hubs };
