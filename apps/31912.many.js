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
       anew      its name, its picture and its description are to be these, whatever it has. Without it, one that is there is given only what it lacks
       look      nothing is written: which of them are on Mench, and who has the handle each would like

   Another entity is said by its number, by the handle it was born with (`@Countries`), or by its key in the same list (`=its key`). */
const mench = require('../interactions'), together = require('../together'), pub = require('../publish'), { refused, mayAll } = require('../rights'), { told } = require('./3900164.catalogue');
const { idsOf } = require('../born'), { INCLUDE, ENTITY } = require('../ids');
const Sx = require('../say');
const N = Number, low = v => String(v ?? '').toLowerCase(), line = (v, most) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most).trim();
const AT_ONCE = 600, LETTERS = { name: 160, about: 1500, value: 500, handle: 55 };

/** A name as a handle: its letters and numbers, each word of it with a capital, or as it writes itself (eBay). '' where it has no letter. Pure @param {any} v */
const handleOf = v => { const h = String(v ?? '').normalize('NFKD').replace(/[\u0300-\u036f'’ʻ`]/g, '').replace(/[ıİ]/g, 'i').replace(/[øØ]/g, 'o').replace(/[łŁ]/g, 'l').replace(/[đĐ]/g, 'd').replace(/ß/g, 'ss').replace(/[æÆ]/g, 'ae').replace(/[œŒ]/g, 'oe')
  .split(/[^A-Za-z0-9]+/).map(w => (/[A-Z]/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join('').slice(0, LETTERS.handle); return /[A-Za-z]/.test(h) ? h : ''; };
/** The first of these nobody has, or the first of all with the next number. It is taken from then on. Pure @param {string[]} wanted @param {Set<string>} taken */
function free(wanted, taken) {
  let h = wanted.find(x => !taken.has(low(x))); for (let n = 2; !h; n++) { const t = wanted[0].slice(0, LETTERS.handle - String(n).length) + n; if (!taken.has(low(t))) h = t; }
  taken.add(low(h)); return h;
}

module.exports = ({ q, pool, log = () => {}, changed = () => {} }) => {
  async function many(site, me, body = {}) {
    if (!me || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInFirst', "Sign in first")); if (!mayAll(me)) throw new pub.Refuse(refused());      // (whoever stands under a superpower is an administrator's to say, and a list may say anything)
    const asked = (Array.isArray(body.entities) ? body.entities : []).filter(x => x && typeof x === 'object'); if (asked.length > AT_ONCE) throw new pub.Say(Sx('SayAtOnceAtMost9sel', "{} at once at most", AT_ONCE));
    const all = asked.map((x, i) => ({ key: String(x.key ?? i), id: N(x.id) || 0, own: !!x.own, anew: !!x.anew, name: line(x.name, LETTERS.name), cover: line(x.cover, 500), about: told(x.about).slice(0, LETTERS.about), handles: (Array.isArray(x.handles) ? x.handles : [x.name]).map(handleOf).filter(Boolean),
      same: (Array.isArray(x.same) ? x.same : []).map(([of, num, value]) => ({ of, num: N(num) || 0, value: line(value, LETTERS.value) })), links: (Array.isArray(x.links) ? x.links : []).map(([of, type, value, num, instead]) => ({ of, type: type || '', value: line(value, LETTERS.value), num: N(num) || 0, instead })) }));
    // the entities named by the handle each was born with
    const said = new Set(all.flatMap(x => [...x.same.map(s => s.of), ...x.links.flatMap(l => [l.of, l.type, l.instead])]).filter(v => typeof v === 'string' && v.startsWith('@')).map(v => v.slice(1))), at = said.size ? await idsOf(q, [...said]) : {}, by = new Map();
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
      const there = new Map(); for (const l of old.size ? await mench.links(run, { entity_out: [...old.keys()], entity_in: mench.SOME, alone: true }, 'l.id, l.entity_in, l.entity_out, l.entity_type AS type, l.value, l.num', 'l.id') : []) there.set([l.entity_out, l.type, l.entity_in].join(':'), l);
      const links = []; for (const x of all) { if (x.not) continue; const put = new Set(); for (const l of [...x.same, ...x.links]) {
        const of = idOf(l.of), type = l.type ? idOf(l.type) : INCLUDE; if (!of || !type || of === x.is) { left.push([x.key, 'link ' + l.of]); continue; } const key = [x.is, type, of].join(':'); if (put.has(key)) continue; put.add(key);
        const is = there.get(key), was = is || (l.instead ? there.get([x.is, type, idOf(l.instead)].join(':')) : null); if (is && String(is.value ?? '') === l.value && N(is.num) === l.num) continue;
        links.push({ type, entity_in: of, entity_out: x.is, value: l.value || undefined, num: l.num || undefined, replaces: was ? N(was.id) : undefined }); } }
      await mench.writeAll(run, site.id, me.id, links);
      return { ok: true, made: fresh.length, changed: words.length, links: links.length, left, entities: all.filter(x => !x.not).map(x => [x.key, x.is, x.now]) };
    };
    const done = body.look ? await work(q) : await together(pool, work);
    if (!body.look && done.made + done.changed + done.links) { changed(); log('[entities] member ' + me.id + ' brought ' + done.made + ' new ones, changed ' + done.changed + ' and wrote ' + done.links + ' links of ' + asked.length); }
    return done;
  }
  return { many };
};
Object.assign(module.exports, { handleOf, free, AT_ONCE });
