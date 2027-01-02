// App 7256 on mench.com: Search (@search), as pages of a phone app (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* Every entity and intent its reader may open, by the words that are typed. Before anything is typed it shows what moves many today. */
const Sx = require('../say');
const { ENTITY, INTENT } = require('../ids');

module.exports = async c => {
  const q = String(c.a.q || '').trim(), title = (await c.called('search')).name, page = { title, find: c.here({ q: '' }), typed: q || undefined };
  if (!q) { const t = await c.read(c.me ? 'timeline' : 'feed', { tab: 'trending' }), no = c.not(t, title); return no ? { ...page, ...no } : { ...page, rows: await c.cards([...(t.covers || []), ...(t.intents || [])]) }; }
  const r = await c.read('search', { q, full: 1, uf: c.a.uf, pf: c.a.pf, sid: c.a.sid }), no = c.not(r, title); if (no) return { ...page, ...no }; const more = r.more && (r.more.u || r.more.p) && r.next, on = c.a.uf || c.a.pf, people = (r.entities || []).map(u => ({ title: u.name || '@' + u.handle, about: '@' + u.handle, more: String(u.bio || '').split('\n')[0].slice(0, 160) || undefined, cover: u.cover || undefined, at: c.to(5736774, { entity: u.handle }) }));
  return { ...page, next: more ? c.here({ q, uf: r.next.u, pf: r.next.p, sid: r.next.sid }) : undefined, rows: people.length || (r.intents || []).length ? [...(people.length && !on ? [{ head: (await c.called(ENTITY)).name }] : []), ...people, ...((r.intents || []).length && !on ? [{ head: (await c.called(INTENT)).name }] : []), ...await c.cards(r.intents || [])] : [{ words: Sx('SayNothingFitsThat', "Nothing fits that"), quiet: true }] };
};
module.exports.anybody = module.exports;
