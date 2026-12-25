// App 7704966 on mench.com: Duplicate Contacts (@DuplicateContacts).
'use strict';
// Duplicate Contacts: "I previously asked you to help me clean up the database, so I need you to create a new app called
// Duplicate Contacts. In this app, you're looking for all the entities that share the same email or phone number. Every time
// the app loads, it would load 10 duplicate entities that are all grouped together, either duplicated by phone number or
// email. It should mention that at the top of the group. It would then select the single entity that has the most
// interactions and activity, and it would choose that to merge everyone else into. I would review this group of 10, and
// one by one, I would adjust. Then I would click Submit, and boom, it would submit that, refresh, and go to the next
// batch of 10 ... Eventually, this app should show nothing, and then we just retire the app."
//
// What it reads: the groups unique.js makes of the entities that share a value no two entities may share (an email address, a
// phone number: the fields that follow @UniquePerEntity). Ten groups a page: the smallest first and, among groups of one
// size, the busiest first, so the pairs go by quickly and a line many people share comes last. For each entity: how many
// links name it or were written by it and how many intents it wrote (its activity), when it was written and by whom, its
// own email addresses and phone numbers, and whether the rules of a merge (merge.js) let it be merged away, or anything
// be merged into it. The values are shown: this page is for administrators, who may read a member's email and phone. In
// each group the entity kept is the one with the most activity, unless one may not be merged away.
//
// What it writes, as the administrator who pressed Merge, and only then:
//   - a merge of each entity left on "Merge" into the entity kept (merge.js: one chain each, by its rules and its refusals);
//   - for each entity marked "Not a duplicate", a Block of @UniquePerEntity by that entity (unique.js: set apart), so the two
//     are not offered again.
// An entity left for "Later" is not written about: the page leaves its group out for the rest of the sitting, says how many
// it left out, and shows them again when asked.
// What is asked is checked against the groups as the ledger holds them at that moment: an entity that is no longer in the
// group it was shown in is passed over, and counted.
//
// When no two entities share a value the page says so, and the app can be retired.
const Sx = require('../say');
const { KEY, LIVE, EMAIL, PHONE } = require('../unique'), rights = require('../rights');

const N = Number;
const SHOWS = require('../numbers')({ page: 'DuplicatesOnAPage', asked: 'DuplicatesMergedAtOnce', later: 'DuplicatesLeftForLater' });                                             // groups a page: "it would load 10"

// The order the groups are gone through: the fewest entities first, then the most links and intents among them, then the one
// that holds the entity written first.
const weight = g => g.entities.reduce((n, u) => n + N(u.links || 0) + N(u.intents || 0), 0), first = g => Math.min(...g.entities.map(u => N(u.id)));
const order = groups => [...groups].sort((a, b) => a.entities.length - b.entities.length || weight(b) - weight(a) || first(a) - first(b));

// A page of groups: none that holds an entity left for later.
const batch = (groups, later = new Set(), size = SHOWS.page) => order(groups).filter(g => !g.entities.some(u => later.has(N(u.id)))).slice(0, size);

// Who is kept in a group: an entity that is never merged away before the others, then the one with the most activity, then
// the one written first. An entity nothing is merged into is never chosen; with nobody to choose, 0.
const choose = entities => {
  const can = entities.filter(u => !u.into).sort((a, b) => (b.away ? 1 : 0) - (a.away ? 1 : 0) || N(b.activity || 0) - N(a.activity || 0) || N(a.id) - N(b.id));
  return can.length ? N(can[0].id) : 0;
};

// What a press of Merge asks, checked against the groups as the ledger holds them now. `asked` is a list of
// { keep, merge: [ids], apart: [ids] }: every entity named must be in one group today, the kept entity's (with nobody merged,
// the group of the first entity set apart). An entity is named once; whoever is not where it was shown is left out and counted.
function plan(groups, asked) {
  const at = new Map(), who = new Map();
  groups.forEach((g, i) => g.entities.forEach(u => { at.set(N(u.id), i); who.set(N(u.id), u); }));
  const ids = x => [...new Set((Array.isArray(x) ? x : []).map(N).filter(id => Number.isSafeInteger(id) && id > 0))];
  const out = [], seen = new Set();
  let missing = 0;
  for (const a of (Array.isArray(asked) ? asked : []).slice(0, SHOWS.asked)) {
    if (!a || typeof a !== 'object') continue;
    const keep = Number.isSafeInteger(N(a.keep)) && N(a.keep) > 0 ? N(a.keep) : 0;
    let merge = ids(a.merge).filter(id => id !== keep);
    const apart = ids(a.apart).filter(id => id !== keep && !merge.includes(id));
    if (merge.length && (!keep || !at.has(keep) || seen.has(keep))) { missing += merge.length; merge = []; }
    const home = merge.length ? at.get(keep) : apart.map(id => at.get(id)).find(i => i !== undefined);
    const here = id => home !== undefined && at.get(id) === home && !seen.has(id);
    const m = merge.filter(here), ap = apart.filter(here);
    missing += (merge.length - m.length) + (apart.length - ap.length);
    if (!m.length && !ap.length) continue;
    if (m.length) seen.add(keep);
    for (const id of [...m, ...ap]) seen.add(id);
    out.push({ keep: m.length ? who.get(keep) : null, merge: m.map(id => who.get(id)), apart: ap.map(id => who.get(id)) });
  }
  return { groups: out, missing };
}

module.exports = ({ q, pub, uniq, merging, Refuse, log = () => {} }) => {
  const { Say } = pub;
  const may = me => rights.may(me, 'MayMergeEntities') && !me.viaKey && !me.viaLoop;      // whoever may merge entities, signed in on the site: as Merge asks
  const memo = { at: 0, n: 0 };                                // how many groups are left, kept a minute for the menu

  // The page: ten groups to look over, and how many are left. `later` names the entities left for later in this sitting.
  async function page(site, me, { later = '' } = {}) {
    if (!may(me)) return { ok: true, locked: true };
    const aside = new Set(String(later || '').split(',').map(N).filter(id => Number.isSafeInteger(id) && id > 0).slice(0, SHOWS.later));
    const all = (await uniq.overlaps()).groups, some = batch(all, aside);
    const left = { groups: all.length, entities: all.reduce((n, g) => n + g.entities.length, 0), later: all.filter(g => g.entities.some(u => aside.has(N(u.id)))).length };
    memo.at = Date.now(); memo.n = all.length;
    if (!some.length) return { ok: true, size: SHOWS.page, left, groups: [] };
    const entities = some.flatMap(g => g.entities), ids = entities.map(u => N(u.id)), fields = [...await uniq.fields()];
    const [stand, more, values] = await Promise.all([
      merging.standing(me, entities),
      q(`SELECT u.id, u.creator, c.time AS since, (SELECT count(*) FROM mench.intents p WHERE p.creator = u.id)::int AS intents
        FROM mench.entities u LEFT JOIN mench.chains c ON c.id = u.id WHERE u.id = ANY($1::bigint[])`, [ids]),
      q(`SELECT l.entity_out AS id, l.entity_in AS field, l.value, ${KEY('l.entity_in', 'l.value')} AS k FROM mench.links l
        WHERE l.entity_in = ANY($1::bigint[]) AND l.entity_out = ANY($2::bigint[]) AND ${LIVE('l')} ORDER BY l.id`, [fields, ids])]);
    const extra = new Map(more.map(r => [N(r.id), r]));
    const named = new Map((await q(`SELECT id, handle, name FROM mench.entities WHERE id = ANY($1::bigint[])`, [[...new Set([...fields, ...more.map(r => N(r.creator))])]])).map(r => [N(r.id), r]));
    const kind = f => (N(f) === EMAIL ? 'email' : N(f) === PHONE ? 'phone' : ''), fieldName = f => { const u = named.get(N(f)); return u ? u.name || u.handle : ''; };
    const groups = some.map(g => {
      const mine = new Set(g.entities.map(u => N(u.id))), vals = values.filter(v => mine.has(N(v.id)) && v.k);
      const held = new Map();                                  // each value in its one form: the field, how it was first written, and who holds it
      for (const v of vals) {
        const key = v.field + '|' + v.k;
        if (!held.has(key)) held.set(key, { field: N(v.field), value: v.value, entities: new Set() });
        held.get(key).entities.add(N(v.id));
      }
      const shared = new Set([...held].filter(([, h]) => h.entities.size > 1).map(([key]) => key));
      const us = g.entities.map(u => {
        const id = N(u.id), s = stand.get(id) || { links: 0, away: '', into: '' }, x = extra.get(id) || {}, by = named.get(N(x.creator));
        return { id, handle: u.handle, name: u.name || u.handle, cover: u.cover || '', links: s.links, intents: N(x.intents || 0), activity: s.links + N(x.intents || 0), since: x.since || null,
          by: by && N(x.creator) !== id ? { handle: by.handle, name: by.name || by.handle } : undefined, me: id === me.id || undefined, away: s.away || undefined, into: s.into || undefined,
          values: vals.filter(v => N(v.id) === id).map(v => ({ kind: kind(v.field), field: fieldName(v.field), value: v.value, shared: shared.has(v.field + '|' + v.k) || undefined })) };
      });
      const keep = choose(us);
      us.sort((a, b) => (b.id === keep ? 1 : 0) - (a.id === keep ? 1 : 0) || b.activity - a.activity || a.id - b.id);
      return { keep, entities: us,
        share: [...held].filter(([key]) => shared.has(key)).map(([, h]) => ({ kind: kind(h.field), field: fieldName(h.field), value: h.value, entities: h.entities.size })).sort((a, b) => b.entities - a.entities) };
    });
    return { ok: true, size: SHOWS.page, left, groups };
  }

  // A press of Merge: body { confirmed: true, groups: [{ keep, merge: [ids], apart: [ids] }] }. Each entity is merged in a
  // transaction of its own, as Merge does it; one that may not be merged is named with why, and the rest goes on.
  async function submit(site, me, body) {
    if (!may(me)) throw new Refuse(Sx('SayOnlyAnAdministratorCanDoThat', "Only {an administrator} can do that"));
    if (!body || body.confirmed !== true) throw new Say(Sx('SayConfirmTheMergeFirst', "Confirm the merge first"));
    const p = plan((await uniq.overlaps()).groups, body.groups);
    if (!p.groups.length) throw new Say(p.missing ? Sx('SayThoseEntitiesAreNoLongerInTheGroupsTheyWereS5zb9', "Those {entities} are no longer in the groups they were shown in. The page was read again") : Sx('SayNothingWasChanged', "Nothing was changed"));
    const out = { ok: true, merged: 0, apart: 0, groups: 0, refused: [], missing: p.missing };
    for (const g of p.groups) {
      let did = 0;
      for (const u of g.merge) {
        try { await merging.into(site, me, u.handle, g.keep.handle); out.merged++; did++; }
        catch (e) { if (!(e instanceof Say)) throw e; out.refused.push({ handle: u.handle, into: g.keep.handle, why: e.message }); }
      }
      if (g.apart.length) { const n = await uniq.setApart({ domain: site.id, creator: me.id }, g.apart.map(u => N(u.id))); out.apart += n; did += n; }
      if (did) out.groups++;
    }
    const now = (await uniq.overlaps()).groups;
    memo.at = Date.now(); memo.n = now.length;
    out.left = { groups: now.length, entities: now.reduce((n, g) => n + g.entities.length, 0) };
    log('member ' + me.id + ': ' + out.merged + ' entities merged and ' + out.apart + ' set apart in ' + out.groups + ' groups' + (out.refused.length ? ', ' + out.refused.length + ' not merged' : '')
      + (out.missing ? ', ' + out.missing + ' no longer where they were shown' : '') + '; ' + out.left.groups + ' groups left');
    return out;
  }

  // The number beside the app in a menu: the groups still to look over. Read again after a minute, and by every page and press.
  async function count(me) {
    if (!may(me)) return null;
    if (Date.now() - memo.at > 60000) { memo.n = (await uniq.overlaps()).groups.length; memo.at = Date.now(); }
    return memo.n;
  }

  return { page, submit, count, get SIZE() { return SHOWS.page; } };
};
require('../numbers').live(module.exports, { order, batch, choose, plan, get SIZE() { return SHOWS.page; } });
