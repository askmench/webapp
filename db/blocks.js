// @ts-check
// What a list leaves out is blocked from it (listed.js, leftOut). A ledger that still says it by a word is brought to it here, once, at a start.
// What Mench is, in full: https://mench.com/about
'use strict';
/* What said it before, and what says it from then on. Each is one chain that takes the place of the link before it, in the name of whoever wrote that one:

     a link of a left menu, or of a kind of site, whose value references @LeftMenuLeftOut       a Block from the same menu, or kind, to the same thing
     a choice of an AI feature that names @AIFeatureOff                                          a Block from the feature to its member
     what stood under @NotInTheFeed                                                              a Block from @feed
     what stood under @HiddenApp or @HiddenApps                                                  a Block from @apps

   And what says nothing any more is taken back: the Blocks by which a site once kept an app out of its menu, which is a list of its own since (leftmenu.js); and
   the five entities themselves, once nothing is linked to them but the lists they stand in, what they are named after and who looked at them. Where there is nothing of this left, nothing is asked twice and nothing is written. */
const mench = require('../ledger'), together = require('../together'), born = require('../born');
const { INCLUDE, FOLLOW, PIN, BLOCK, VOID, CHAIN_DOMAIN, SEEN_ENTITY, LISTED_ENTITY } = require('../ids'), { SAYS } = require('./keep');
const N = Number, WORDS = ['LeftMenuLeftOut', 'AIFeatureOff', 'NotInTheFeed', 'HiddenApp', 'HiddenApps'];

/** @param {any} pool @param {{ log?: (line: string) => void }} [how] @returns {Promise<{ blocks: number, back: number, gone: number }>} */
async function blocks(pool, { log = () => {} } = {}) {
  const q = async (/** @type {string} */ sql, /** @type {any[]} */ args) => (await pool.query(sql, args)).rows, done = { blocks: 0, back: 0, gone: 0 };
  const at = await born.idsOf(q, [...WORDS, 'AIFeatures', 'feed', 'apps']), id = (/** @type {string} */ h) => N(at[h.toLowerCase()]) || 0;
  if (!WORDS.some(id)) return done;                            // the usual start: the five are gone, and with them all of this
  const out = id('LeftMenuLeftOut'), LINK = 'l.id, l.creator, l.entity_in, l.entity_out, l.intent_out, l.num, l.value, (SELECT c.domain FROM mench.chains c WHERE c.id = l.id) AS site';
  // the links whose value references this one, found by the index of what values say (keep.js)
  const naming = async (/** @type {any} */ run, /** @type {number} */ u) => (await mench.links(run, { if: `${SAYS('l')} AND lower(l.value) LIKE :holds`, given: { holds: '%@' + u + '%' } }, LINK + ', l.type', 'l.id')).filter(l => new RegExp('@' + u + '(?!\\d)').test(l.value));
  await together(pool, async (/** @type {any} */ run) => {
    const said = async (/** @type {any} */ l, /** @type {any} */ c) => { await mench.write(run, N(l.site), N(l.creator), BLOCK, { ...c, voids: N(l.id) }); done.blocks++; };
    const without = (/** @type {string} */ v) => v.replace(new RegExp('@' + out + '(?!\\d)', 'g'), '').replace(/\s+/g, ' ').trim() || null;      // (an app that opened what was taken out stays named)
    const back = async (/** @type {any[]} */ list) => { for (const l of list) { await mench.takeBack(run, N(l.site), N(l.creator), N(l.id)); done.back++; } };
    // a site's Blocks of the older left menu come first: @feed and @apps are among what they are on
    await back(await mench.links(run, { type: BLOCK, entity_out: mench.SOME, alone: true, if: `l.creator <> l.entity_out AND EXISTS (SELECT 1 FROM mench.links d WHERE d.entity_in = ${CHAIN_DOMAIN} AND d.entity_out = l.entity_out AND d.value ~ '[.]')` }, LINK, 'l.id'));
    if (out) for (const l of (await naming(run, out)).filter(l => l.entity_in !== null && [INCLUDE, PIN].includes(N(l.type)))) await said(l, { entity_in: l.entity_in, entity_out: l.entity_out, intent_out: l.intent_out, num: l.num, value: without(String(l.value)) });
    const off = id('AIFeatureOff'), features = off && id('AIFeatures') ? (await mench.links(run, { type: INCLUDE, entity_in: id('AIFeatures'), entity_out: mench.SOME, alone: true }, 'l.entity_out AS id')).map(r => N(r.id)) : [];
    if (features.length) for (const l of await mench.links(run, { type: INCLUDE, entity_in: features, entity_out: mench.SOME, num: off, alone: true }, LINK, 'l.id')) await said(l, { entity_in: l.entity_in, entity_out: l.entity_out });
    for (const [list, words] of /** @type {[string, string[]][]} */ ([['feed', ['NotInTheFeed']], ['apps', ['HiddenApp', 'HiddenApps']]])) {
      const seen = new Set(), from = words.map(id).filter(Boolean); if (!id(list) || !from.length) continue;
      for (const l of await mench.links(run, { type: INCLUDE, entity_in: from, entity_out: mench.SOME, alone: true }, LINK, 'l.id')) if (seen.has(N(l.entity_out))) await back([l]); else { seen.add(N(l.entity_out)); await said(l, { entity_in: id(list), entity_out: l.entity_out, num: l.num }); }
    }
    // the five: one that an intent still references, or that a link still names, stays until it does not
    for (const h of WORDS) { const u = id(h); if (!u) continue;
      const its = await mench.links(run, { if: '(l.entity_in = :u OR l.entity_out = :u OR l.type = :u OR l.creator = :u)', given: { u } }, 'l.id, l.type, l.entity_in, l.entity_out, l.intent_in, l.intent_out'), named = await naming(run, u);
      const its$ = (/** @type {any} */ l) => l.intent_in === null && l.intent_out === null && (N(l.entity_out) === u ? [INCLUDE, FOLLOW].includes(N(l.type)) : [SEEN_ENTITY, LISTED_ENTITY].includes(N(l.type)));      // (a Follow says what one of the five is named after: related.js)
      if (named.length || !its.every(its$)) { log('@' + h + ' stays: something is linked to it'); continue; }
      const [e] = await mench.entities(run, { id: u }, 'version, creator, (SELECT c.domain FROM mench.chains c WHERE c.id = u.id) AS site'); if (!e) continue;
      await mench.writeAll(run, N(e.site), N(e.creator), [...its.map(l => N(l.id)), N(e.version)].map(voids => ({ type: VOID, voids }))); done.gone++; }
  });
  if (done.blocks + done.back + done.gone) { log(done.blocks + ' links that said that something is left out are Blocks, ' + done.back + ' that said nothing any more are taken back, and ' + done.gone + ' of the five entities that said it are gone'); born.forget(); }
  return done;
}
module.exports = { blocks, WORDS };
