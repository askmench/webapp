// App 3898679 on mench.com: Interface (@Interface). Once: an icon in the style Font Awesome calls sharp is worn in its usual one.
// What Mench is, in full: https://mench.com/about
'use strict';
/* The sharp style alone brings two thirds of the files Font Awesome sends at a first visit, for icons whose corners are a little less round. So each entity of the site or its owner that wears
   one wears the same icon in its usual style, in one change. Once it has run on mench.com this file is taken away. */
const mench = require('../interactions'), together = require('../together');
const { ENTITY } = require('../ids'), N = Number;
/** @param {string} cover */
const usual = cover => cover.replace(/(^|\s)fa-sharp(?=\s|$)/g, '$1').replace(/\s+/g, ' ').trim();

/** @param {{ q: Mench.Query, pool: any, site: number, by: number }} at @returns {Promise<number>} how many wear another icon now */
async function wear({ q, pool, site, by }) {
  const rows = by ? await mench.entities(q, { entity_creator: [...new Set([site, by])], if: `cover ~ '(^|\\s)fa-sharp(\\s|$)'` }, `id, version, handle, cover, coalesce(name, '') AS name, coalesce(bio, '') AS bio`, 'id') : [];
  if (rows.length) await together(pool, (/** @type {Mench.Query} */ run) => mench.writeAll(run, site, by, rows.map(u => ({ type: ENTITY, entity_in: N(u.id), value: mench.entityOf({ ...u, cover: usual(u.cover) }), replaces: N(u.version) }))));
  return rows.length;
}
module.exports = { wear, usual };
