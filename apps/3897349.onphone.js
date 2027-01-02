// App 3897349 on mench.com: Feed (@feed), as pages of a phone app (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* The intents of everybody, by the same lists as on the site: what is chosen for its reader, those of whom they follow, and what moves many. Whoever has no account reads what the site shows them on its home page. */
const Sx = require('../say');

module.exports = async c => {
  const { a } = c, title = (await c.called('feed')).name, r = await c.read(c.me ? 'timeline' : 'feed', { tab: a.tab, seed: a.seed, before: a.before }), no = c.not(r, title); if (no) return no; const all = [...(r.covers || []), ...(r.intents || [])];
  return { title, tabs: a.before ? undefined : (r.tabs || []).map(t => ({ name: t.name, at: c.here({ tab: t.key }), on: t.key === r.tab || undefined })), rows: all.length ? await c.cards(all) : [{ words: Sx('SayNothingHere', "Nothing here"), quiet: true }], next: r.more ? c.here({ tab: r.tab, seed: r.seed, before: r.more }) : undefined };
};
module.exports.anybody = module.exports;
