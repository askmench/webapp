// App 5736774 on mench.com: Entity (@Profile): anybody and anything, as a page of a phone app (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* What it is called and says of itself, and what its page lists, a tab for each: the intents it wrote, those that name it, and the entities that stand under it or that it stands under. */
const Sx = require('../say');

module.exports = async c => {
  const h = String(c.a.entity || '').replace(/^@/, ''), r = await c.read('entity/' + h, { tab: c.a.tab, before: c.a.before }), u = r && r.moved ? await c.read('entity/' + String(r.moved).replace(/^@/, ''), { tab: c.a.tab }) : r, no = c.not(u); if (no) return no; if (!u.handle) return { no: Sx('SayNotFound', "Not found") };
  const here = on => c.here({ entity: u.handle, ...on }), rows = (u.rows || []).filter(x => x.handle || x.hashtag).map(x => (x.hashtag ? { title: x.title || '#' + x.hashtag, about: x.by && x.by.name || undefined, at: c.to(5736771, { intent: x.hashtag }) } : { title: x.name || '@' + x.handle, about: '@' + x.handle, cover: x.cover || undefined, at: c.here({ entity: x.handle }) }));
  return { title: u.name || '@' + u.handle, photo: /^(https:\/)?\//.test(u.cover || '') ? u.cover : undefined, about: '@' + u.handle, tabs: (u.tabs || []).filter(t => t.count).map(t => ({ name: t.name, n: undefined, at: here({ tab: t.key }), on: t.key === u.tab || undefined })), next: u.more ? here({ tab: u.tab, before: u.more }) : undefined,
    rows: [...(c.a.before || !String(u.bio || '').trim() ? [] : [{ words: c.plain(u.bio) }]), ...await c.cards(u.intents || []), ...rows].filter(x => x.words !== '') };
};
module.exports.anybody = module.exports;
