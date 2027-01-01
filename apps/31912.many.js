// App 31912 on mench.com: Entity Editor (@EntityEditor). Many entities at once, each with what it is, where it belongs and what is said of it.
// What Mench is, in full: https://mench.com/about
'use strict';
/* One entity is written in the Entity Editor. What everybody names, the places of the world, its languages, its companies, comes in here, some hundreds at a time, from a page of the site whoever brings it is signed in on.
   The list stays with them: nothing here says where it is, and nothing runs by itself.

     { entities: [{ key, id, handles, name, cover, about, same, links, anew }], look }
       key       what the list calls it. The answer says by it which entity each one is
       id        the entity it is already
       same      [[the field, its number, what it says]]: what it is known by elsewhere, `['@Wikidata', 24639, 'Q24639']`. Whichever entity holds that number is it, so a list that broke off is sent again and goes on where it stood
       handles   the handles it is to have: the first one nobody has, or the first of all with a number. `own: true`: whoever has the first of them is it
       links     [[whom it stands under, the type of the link (Include where it is empty), what the link says, its place there, whose place it takes]]
                 a link that is there and says something else is changed, one that says the same is left. `whose place it takes`: the entity it stood under by a link of that type until now
                 what it says may be an entity, `=@Capital` or `@` and its number: a fact that ties the two (apps/5736774.facts.js). Two facts that name one and the same are two links. With no place of its own, one has that of whom it is said of: how well known it is
                 in a list that says several things of one entity, each by itself (onebyone.js), each is a link: what is typed there stands beside what does already
       anew      its name, its picture and its description are to be these, whatever it has. Without it, one that is there is given only what it lacks
       look      nothing is written: which of them are on Mench, and who has the handle each would like

   Another entity is said by its number, by the handle it was born with (`@Countries`), or by its key in the same list (`=its key`).

   What a field says of many in words, or by the numbers of entities, becomes a link between each of them and the entity it names (tie):

     { field, means, after, look }
       field     the number of the field, one of the list @Facts
       means     { what it says: the number of the entity that is it, or of several }. What names them by their numbers already, `@7 @12`, needs none
       after     the last link gone through: some hundreds are changed at a time, and the answer says where to go on, 0 once there are none left
       look      nothing is written: what the field says, and of how many */
const mench = require('../interactions'), together = require('../together'), pub = require('../publish'), { refused, mayAll } = require('../rights'), { told } = require('./3900164.catalogue');
const { idsOf } = require('../born'), { INCLUDE, ENTITY } = require('../ids'), facts = require('./5736774.facts'), oneByOne = require('../onebyone');
const Sx = require('../say');
const N = Number, low = v => String(v ?? '').toLowerCase(), line = (v, most) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most).trim();
const AT_ONCE = 600, NUMBERS = /^@\d+(\s+@\d+)*$/, LETTERS = { name: 160, about: 1500, value: 500, handle: 55 };

/** A name as a handle: its letters and numbers, each word of it with a capital, or as it writes itself (eBay). '' where it has no letter. Pure @param {any} v */
const handleOf = v => { const h = String(v ?? '').normalize('NFKD').replace(/[\u0300-\u036f'’ʻ`]/g, '').replace(/[ıİ]/g, 'i').replace(/[øØ]/g, 'o').replace(/[łŁ]/g, 'l').replace(/[đĐ]/g, 'd').replace(/ß/g, 'ss').replace(/[æÆ]/g, 'ae').replace(/[œŒ]/g, 'oe')
  .split(/[^A-Za-z0-9]+/).map(w => (/[A-Z]/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join('').slice(0, LETTERS.handle); return /[A-Za-z]/.test(h) ? h : ''; };
/** The first of these nobody has, or the first of all with the next number. It is taken from then on. Pure @param {string[]} wanted @param {Set<string>} taken */
function free(wanted, taken) {
  let h = wanted.find(x => !taken.has(low(x))); for (let n = 2; !h; n++) { const t = wanted[0].slice(0, LETTERS.handle - String(n).length) + n; if (!taken.has(low(t))) h = t; }
  taken.add(low(h)); return h;
}

module.exports = ({ q, pool, log = () => {}, changed = () => {} }) => {
  const allowed = me => { if (!me || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInFirst', "Sign in first")); if (!mayAll(me)) throw new pub.Refuse(refused()); };      // (whoever stands under a superpower is an administrator's to say, and a list may say anything)
  async function many(site, me, body = {}) {
    allowed(me);
    const asked = (Array.isArray(body.entities) ? body.entities : []).filter(x => x && typeof x === 'object'); if (asked.length > AT_ONCE) throw new pub.Say(Sx('SayAtOnceAtMost9sel', "{} at once at most", AT_ONCE));
    const all = asked.map((x, i) => ({ key: String(x.key ?? i), id: N(x.id) || 0, own: !!x.own, anew: !!x.anew, name: line(x.name, LETTERS.name), cover: line(x.cover, 500), about: told(x.about).slice(0, LETTERS.about), handles: (Array.isArray(x.handles) ? x.handles : [x.name]).map(handleOf).filter(Boolean),
      same: (Array.isArray(x.same) ? x.same : []).map(([of, num, value]) => ({ of, num: N(num) || 0, value: line(value, LETTERS.value) })), links: (Array.isArray(x.links) ? x.links : []).map(([of, type, value, num, instead]) => ({ of, type: type || '', value: line(value, LETTERS.value), num: N(num) || 0, instead })) }));
    // the entities named by the handle each was born with
    const said = new Set(all.flatMap(x => [...x.same.map(s => s.of), ...x.links.flatMap(l => [l.of, l.type, l.instead, ...(l.value.startsWith('=@') ? [l.value.slice(1)] : [])])]).filter(v => typeof v === 'string' && v.startsWith('@')).map(v => v.slice(1))), at = said.size ? await idsOf(q, [...said]) : {}, by = new Map();
    const idOf = v => (typeof v === 'string' && v.startsWith('=') ? by.get(v.slice(1)) : typeof v === 'string' && v.startsWith('@') ? N(at[low(v.slice(1))]) : N(v)) || 0, left = [];
    const work = async run => {
      // which are there: by their number, by what they are known by elsewhere, or by their handle
      const nums = new Map(); for (const x of all) for (const s of x.same) { if (!s.num) continue; const of = idOf(s.of); if (!of) continue; if (!nums.has(of)) nums.set(of, []); nums.get(of).push(s.num); }
      const known = new Map(); for (const [of, list] of nums) for (const l of await mench.links(run, { entity_in: of, num: list, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'l.num, l.entity_out')) known.set(of + ':' + l.num, N(l.entity_out));
      const names = [...new Set(all.flatMap(x => x.handles.map(low)))], had = names.length ? await mench.entities(run, { named: names }, 'id, handle, name') : [], holder = new Map(had.map(u => [low(u.handle), u])), taken = new Set(holder.keys());
      for (const x of all) { x.is = x.id || x.same.map(s => known.get(idOf(s.of) + ':' + s.num)).find(Boolean) || (x.own && x.handles[0] && holder.has(low(x.handles[0])) ? N(holder.get(low(x.handles[0])).id) : 0); if (x.is) by.set(x.key, x.is); }
      const old = new Map((by.size ? await mench.entities(run, { id: [...new Set(by.values())] }, `id, version, handle, coalesce(name, '') AS name, coalesce(cover, '') AS cover, coalesce(bio, '') AS bio`) : []).map(u => [N(u.id), u]));
      for (const x of all) { if (x.is && !old.has(x.is)) { left.push([x.key, 'id']); by.delete(x.key); x.not = true; } else if (!x.is && (!x.name || !x.handles.length)) { left.push([x.key, 'name']); x.not = true; } }
      if (body.look) return { ok: true, left, entities: all.filter(x => !x.not).map(x => { const u = x.is ? old.get(x.is) : null, h = x.handles[0] ? holder.get(low(x.handles[0])) : null; return u ? [x.key, x.is, u.handle, u.name] : [x.key, 0, free(x.handles, taken), h ? [N(h.id), h.handle, h.name] : undefined]; }) };
      // the entities themselves, and the words of those that are there
      const fresh = all.filter(x => !x.is && !x.not); for (const x of fresh) x.now = free(x.handles, taken);
      const ids = await mench.writeAll(run, site.id, me.id, fresh.map(x => ({ type: ENTITY, value: mench.entityOf({ handle: x.now, cover: x.cover, name: x.name, bio: x.about }) }))); fresh.forEach((x, i) => { x.is = ids[i]; by.set(x.key, ids[i]); });
      const words = []; for (const x of all) { const u = !x.not && old.get(x.is); if (!u) continue; const pick = (mine, its) => (x.anew ? mine || its : its || mine), to = { handle: x.anew && x.handles[0] && low(x.handles[0]) !== low(u.handle) && !taken.has(low(x.handles[0])) ? x.handles[0] : u.handle, cover: pick(x.cover, u.cover), name: pick(x.name, u.name), bio: pick(x.about, u.bio) };
        x.now = to.handle; if (to.handle !== u.handle || to.cover !== u.cover || to.name !== u.name || to.bio !== u.bio) { taken.add(low(to.handle)); words.push({ type: ENTITY, entity_in: x.is, value: mench.entityOf(to), replaces: u.version }); } }
      await mench.writeAll(run, site.id, me.id, words);
      // where each stands, and what is said of it: what is there already is read once for all of them
      const NAMED = /^@\d+$/, there = new Map(), any = new Map(), known$ = new Map(), lists = new Set(await facts.kinds(q)), each = await oneByOne.lists(q), key = (one, type, of, value) => [one, type, of, ...(NAMED.test(value || '') || (value && each.has(N(of))) ? [value] : [])].join(':');
      for (const x of all) x.links = x.links.flatMap(l => (l.value && each.has(idOf(l.of)) && !l.value.startsWith('=@') ? oneByOne.parts(l.value, each.get(idOf(l.of))) : [l.value]).map((value, i) => ({ ...l, value, instead: i ? undefined : l.instead })));
      const knows = (one, of, num) => { if (lists.has(of) && num > 0) known$.set(one, Math.min(num, known$.get(one) || num)); };
      for (const l of old.size ? await mench.links(run, { entity_out: [...old.keys()], entity_in: mench.SOME, alone: true }, 'l.id, l.entity_in, l.entity_out, l.entity_type AS type, l.value, l.num', 'l.id') : []) { there.set(key(l.entity_out, l.type, l.entity_in, l.value), l); any.set(key(l.entity_out, l.type, l.entity_in), l); knows(N(l.entity_out), N(l.entity_in), N(l.num)); }
      for (const x of all) if (!x.not) for (const l of x.links) knows(x.is, idOf(l.of), l.num);
      const links = [], whose = new Map(); for (const x of all) { if (x.not) continue; const put = new Set(); for (const l of [...x.same, ...x.links]) {
        const of = idOf(l.of), type = l.type ? idOf(l.type) : INCLUDE, what = l.value.startsWith('=@') ? idOf(l.value.slice(1)) : 1; if (!of || !type || !what || of === x.is) { left.push([x.key, 'link ' + (what ? l.of : l.value)]); continue; }
        const value = l.value.startsWith('=@') ? '@' + what : l.value, num = l.num || (NAMED.test(value) ? known$.get(x.is) || 0 : 0), one = key(x.is, type, of, value); if (put.has(one)) continue; put.add(one);
        const is = there.get(one), was = is || (l.instead ? any.get(key(x.is, type, idOf(l.instead))) : null); if (is && String(is.value ?? '') === value && N(is.num) === num) continue;
        const link = { type, entity_in: of, entity_out: x.is, value: value || undefined, num: num || undefined, replaces: was ? N(was.id) : undefined }; links.push(link); whose.set(link, [x.key, l.of]); } }
      // whoever is named by a number nobody has any more, merged or archived since the list was made, is told, and holds nothing else back
      const ofs = [...new Set(links.map(l => l.entity_in))], live = new Set((ofs.length ? await mench.entities(run, { id: ofs }, 'id') : []).map(u => N(u.id))), fit = links.filter(l => live.has(l.entity_in));
      for (const l of links) if (!live.has(l.entity_in)) { const [k, of] = whose.get(l); left.push([k, 'link ' + of]); }
      await mench.writeAll(run, site.id, me.id, fit);
      return { ok: true, made: fresh.length, changed: words.length, links: fit.length, left, entities: all.filter(x => !x.not).map(x => [x.key, x.is, x.now]) };
    };
    const done = body.look ? await work(q) : await together(pool, work);
    if (!body.look && done.made + done.changed + done.links) { changed(); log('[entities] member ' + me.id + ' brought ' + done.made + ' new ones, changed ' + done.changed + ' and wrote ' + done.links + ' links of ' + asked.length); }
    return done;
  }
  async function tie(site, me, body = {}) {
    allowed(me); const field = N(body.field) || 0, says = '@' + field, where = { entity_in: field, entity_type: INCLUDE, entity_out: mench.SOME, value: mench.SOME, alone: true };
    if (!(await facts.ties(q)).by.has(says)) throw new pub.Say(Sx('SayThereIsNoSuchField', "There is no such field"));
    if (body.look) return { ok: true, says: (await mench.links(q, { ...where, by: 'l.value' }, 'l.value, count(*) AS n', '2 DESC, 1')).map(r => [r.value, N(r.n)]) };
    const means = new Map(Object.entries(body.means || {}).map(([v, to]) => [v, [].concat(to).map(N).filter(Boolean)])), named = v => (NUMBERS.test(v) ? v.match(/\d+/g).map(N) : means.get(v) || []), rank = await facts.rank(q, 'u');
    const done = await together(pool, async run => {
      const rows = await mench.links(run, { ...where, with: { u: 'entity_out' }, id: { over: N(body.after) || 0 } }, `l.id, l.entity_out, l.value, ${rank} AS known`, 'l.id', AT_ONCE), ids = [...new Set(rows.flatMap(r => named(r.value)))];
      const live = new Set((ids.length ? await mench.entities(run, { id: ids }, 'id') : []).map(u => N(u.id))), there = new Set((rows.length ? await mench.links(run, { entity_out: rows.map(r => r.entity_out), entity_in: mench.SOME, entity_type: INCLUDE, value: says, alone: true }, 'l.entity_in, l.entity_out') : []).map(l => l.entity_in + ':' + l.entity_out));
      // the first of them takes the place of what the field said, the others stand beside it. One that names nobody, or somebody who is gone, is told
      const links = [], gone = [], left = [];
      for (const r of rows) {
        const all = named(r.value), to = all.filter(id => live.has(id) && id !== N(r.entity_out)); if (!to.length || to.length < all.length) left.push([N(r.entity_out), r.value]); if (!to.length) continue;
        const fresh = to.filter(id => { const one = id + ':' + r.entity_out; return !there.has(one) && there.add(one); }); if (!fresh.length) gone.push(N(r.id));
        fresh.forEach((id, i) => links.push({ type: INCLUDE, entity_in: id, entity_out: r.entity_out, value: says, num: N(r.known) || undefined, replaces: i ? undefined : N(r.id) })); }
      await mench.writeAll(run, site.id, me.id, links); if (gone.length) await mench.takeBack(run, site.id, me.id, gone);
      return { ok: true, links: links.length, gone: gone.length, left, after: rows.length < AT_ONCE ? 0 : N(rows[rows.length - 1].id) };
    });
    if (done.links + done.gone) { changed(); log('[entities] member ' + me.id + ' made ' + done.links + ' links of what @' + field + ' said'); }
    return done;
  }
  return { many, tie };
};
Object.assign(module.exports, { handleOf, free, AT_ONCE });
