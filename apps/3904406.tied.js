// App 3904406 on mench.com: Loops (@Loops). What is tied together (@WhatBelongsTogether), as it is read and put right. What Mench is, in full: https://mench.com/about
'use strict';
/* What one thing on Mench has to do with another stands on the lists under @WhatBelongsTogether, each link an intent for an entity or at another intent. A loop makes them every night (apps/3904406.ties.js). Here they are read, and put right:

     of      what is tied to one intent, at either end, for whoever reads its page, and of that what they may read: each list by its name, and from the other end by that of the entity which stands under it
     among   the same of several intents, link by link: what an AI model is told of them (apps/7723776.context.js)
     about   the intents that such a link says are about an entity, and aboutThese those of several, as one member may read them
     worksOn the kinds of thing some words name, such as invoices: the skills of an app are looked for by them too
     off     one that is not right, taken off by whoever wrote either intent or may change any. What stands in its place says that it was looked at, and @NotRight behind it that somebody said so: nothing makes it again, and the interaction it
             replaces says what it was
     wrong   what was taken off so: an AI model is told of it before it makes others, so that one press teaches it

   Two of these links are about what holds. @Contradicts: a loop found an intent and an older one that cannot both hold (apps/3904406.holds.js). Nobody but whoever decides is shown it, no AI model is told it, and it waits for their word:
     holds   this one does, and the other gives way to it: @GivesWayTo stands in place of the link that asked. Both hold where that one is taken off. Whoever wrote the other says so, or whoever may change it as their own: a skill
             somebody keeps in a project they run
     gone    which intents give way, and to which: an AI model is told the one that holds wherever it would have been told the other. Taken off as any link is, the other holds again */
const mench = require('../interactions'), { onLists } = require('../listed'), entities = require('../entities'), pub = require('../publish'), rights = require('../rights');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const SAID = require('../named')({ wrong: 'NotRight' }), W = require('./3904406.tiewords');
const { LISTED_INTENT: LISTED } = require('../ids'), { made } = require('../memory');
const N = Number, LISTS = { template: 'SentFromTemplate', works: 'WorksOn', first: 'FirstSaidIn', about: 'IsAbout', same: 'SameQuestion', cause: 'CauseOfATask', does: 'DoneByATask', gone: 'GivesWayTo', clash: 'Contradicts' }, BACK = ['first', 'cause', 'does'];      // BACK: what the intent at the other end is told too. That a template has thousands of messages says nothing of it

/* readable(id): SQL, whether that member may read the intent p; owns(me, id): whether that member may change an intent somebody else wrote, as they may a skill of a project they run */
module.exports = ({ q, born, readable, past = async () => new Map(), owns = async () => false }) => {      // past(): which intents hold no more today (apps/7723776.until.js)
  const lists$ = async () => { const at = await born.idsOf(q, Object.values(LISTS)); return Object.fromEntries(Object.entries(LISTS).map(([k, h]) => [k, N(at[h.toLowerCase()]) || 0])); }, all = k => Object.values(k).filter(Boolean);
  // does `l` tie anything? What was only looked at stands on the list alone, and a complaint nobody had written of before, for that complaint, as what was looked at for somebody does for them
  const ties = k => `(l.intent_out IS NOT NULL OR (l.entity_in IS NOT NULL AND l.entity_out NOT IN (${k.first}, ${k.clash})))`;
  const face = u => u && { h: u.handle, name: u.name || u.handle, cover: u.cover || '' }, faces = async list => new Map((list.length ? await mench.entities(q, { id: [...new Set(list)] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), u]));
  /** What each list is called, from either end: Map(list → { near, far }), each an entity */
  async function called(lists) { const who = await faces(lists), out = new Map(); for (const id of who.keys()) out.set(id, { near: who.get(id), far: (await entities.under(q, id))[0] }); return out; }

  /** What is tied to an intent: [{ h, name, cover: the list, n: how many, of: the first of them, { tag, title } or { h, name, cover }, each with what it is for, `why`, and where they may take it off its number, `id` }] @param {any} me @param {number} intent @param {{ most?: number, mine?: boolean }} [how] mine: they wrote it */
  async function of(me, intent, { most = 5, mine = false } = {}) {
    const k = await lists$(), lists = all(k); if (!lists.length) return [];
    const rows = (await q(`SELECT * FROM (SELECT l.id, l.entity_out AS list, l.intent_in <> $1 AS far, l.entity_in AS whom, CASE WHEN l.intent_in <> $1 THEN l.intent_in ELSE l.intent_out END AS intent, count(*) OVER w AS n, row_number() OVER (w ORDER BY l.id DESC) AS i FROM mench.active_links l
      WHERE ${onLists('l', '$2::bigint[]')} AND ${ties(k)} AND $1 IN (l.intent_in, l.intent_out) WINDOW w AS (PARTITION BY l.entity_out, l.intent_in <> $1)) x WHERE i <= $3`, [intent, lists, most])).map(r => ({ id: N(r.id), list: N(r.list), far: r.far, whom: N(r.whom) || 0, intent: N(r.intent) || 0, n: N(r.n) })); if (!rows.length) return [];
    const names = await called([...new Set(rows.map(r => r.list))]), who = await faces(rows.map(r => r.whom).filter(Boolean)), at = [...new Set(rows.map(r => r.intent).filter(Boolean))], any = mine || rights.may(me, 'MayChangeIntents');
    const open = new Map((at.length ? await pub.titled(q, await mench.intents(q, { id: at, if: readable(me && me.id) }, `p.id, p.hashtag, p.entity_creator AS creator, ${pub.TITLE_PLAIN('p.body')} AS title`)) : []).map(p => [N(p.id), p])), out = new Map();
    for (const r of rows) {
      const p = open.get(r.intent), on = (names.get(r.list) || {})[r.far ? 'far' : 'near'], x = r.list === k.clash && !any && !(p && N(p.creator) === N(me && me.id)) ? null : r.intent ? p && { tag: p.hashtag, title: p.title || '', why: r.whom && r.list !== k.clash && who.has(r.whom) ? who.get(r.whom).name : undefined } : face(who.get(r.whom)); if (!x || !on) continue;
      const key = r.list + ' ' + r.far; (out.get(key) || out.set(key, { at: lists.indexOf(r.list), ...face(on), n: r.n, of: [] }).get(key)).of.push({ ...x, id: any || (me && p && N(p.creator) === N(me.id)) ? r.id : undefined }); }
    return [...out.values()].sort((a, b) => a.at - b.at).map(({ at, ...x }) => x);
  }
  /** The links of these intents, those of the first of them first: [{ near: the intent, list: its name from that end, whom: for which entity, at: at which intent }] @param {number[]} intents @param {number} most @param {number} [each] how many of one list for one of them */
  async function among(intents, most, each = 3) {
    const k = await lists$(), lists = all(k).filter(id => id !== k.clash); if (!lists.length || !intents.length) return []; const side = (near, at, of) => `(SELECT l.id, l.entity_out AS list, l.entity_in AS whom, l.${at} AS at, row_number() OVER (PARTITION BY l.entity_out ORDER BY l.id DESC) AS i FROM mench.active_links l WHERE l.${near} = x.id AND ${onLists('l', of)} AND ${ties(k)})`;
    const rows = await q(`SELECT x.id AS near, y.* FROM unnest($1::bigint[]) WITH ORDINALITY AS x(id, place) CROSS JOIN LATERAL (SELECT *, false AS far FROM ${side('intent_in', 'intent_out', '$2::bigint[]')} a WHERE i <= $4 UNION ALL SELECT *, true FROM ${side('intent_out', 'intent_in', '$3::bigint[]')} b WHERE i <= $4) y
      ORDER BY x.place, y.far, array_position($2::bigint[], y.list), y.i LIMIT $5`, [intents, lists, BACK.map(x => k[x]).filter(Boolean), each, most]), names = await called([...new Set(rows.map(r => N(r.list)))]);
    return rows.map(r => ({ near: N(r.near), list: ((names.get(N(r.list)) || {})[r.far ? 'far' : 'near'] || {}).name || '', whom: N(r.whom) || 0, at: N(r.at) || 0 })).filter(r => r.list);
  }
  /** The intents that stand on these lists for an entity, the newest first: [id] @param {number} entity @param {number[]} lists @param {number} most */
  const about = async (entity, lists, most) => (lists.length ? await mench.links(q, { entity_in: entity, intent_in: mench.SOME, if: onLists('l', ':lists::bigint[]'), given: { lists } }, 'DISTINCT l.intent_in AS id', '1 DESC', most) : []).map(r => N(r.id));

  /** What such a link says is about these entities, for a model that looks for something: Map(entity → [{ tag, title }]), the newest first, of what this member may read @param {any} me @param {number[]} ids @param {number} [most] */
  async function aboutThese(me, ids, most = 5) {
    const k = await lists$(), out = new Map(); if (!ids.length || !k.about) return out;
    const rows = await pub.titled(q, await q(`SELECT x.id AS of, y.hashtag AS tag, y.title FROM unnest($1::bigint[]) AS x(id) CROSS JOIN LATERAL (SELECT p.hashtag, ${pub.TITLE_PLAIN('p.body')} AS title FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in WHERE l.entity_in = x.id AND ${onLists('l', '$2::bigint[]')} AND ${readable(me && me.id)} ORDER BY l.intent_in DESC LIMIT $3) y`, [ids.map(N), [k.about], most]));
    for (const r of rows) (out.get(N(r.of)) || out.set(N(r.of), []).get(N(r.of))).push({ tag: r.tag, title: r.title || '' }); return out;
  }

  /** The kinds of thing these words name, such as invoices, which skills of apps are tied to: { list: @WorksOn, kinds: [ids], rest: the words that are left }, or null where they name none @param {string[]} words */
  async function worksOn(words) {
    const k = await lists$(), at = k.works ? await born.idsOf(q, ['PMSObjects', 'KindsOfThings']) : {}, all = (await Promise.all(Object.values(at).filter(Boolean).map(id => entities.under(q, N(id))))).flat().flatMap(x => x.name.split(/\s*(?:,|&|\band\b)\s*/).map(n => ({ id: x.id, w: W.words(n) })).filter(n => n.w.length));
    const typed = words.map(w => W.words(w)[0] || w), hit = all.filter(x => x.w.every(w => typed.includes(w))), most = Math.max(0, ...hit.map(x => x.w.length)), its = hit.filter(x => x.w.length === most), used = new Set(its.flatMap(x => x.w));
    return its.length ? { list: k.works, kinds: [...new Set(its.map(x => x.id))], rest: words.filter((w, i) => !used.has(typed[i])) } : null;
  }

  // one of these links as it stands, and who wrote either end
  async function linkOf(me, link, k) {
    if (!me || !me.id) throw new pub.Refuse(Sx('SaySignInFirst', "Sign in first")); const id = Number(link);
    const [l] = Number.isSafeInteger(id) ? await q(`SELECT l.id, l.entity_out AS list, l.entity_in AS whom, l.intent_in AS intent, l.intent_out AS at, a.entity_creator AS by, b.entity_creator AS other FROM mench.active_links l JOIN mench.active_intents a ON a.id = l.intent_in LEFT JOIN mench.active_intents b ON b.id = l.intent_out WHERE l.id = $1 AND ${onLists('l', '$2::bigint[]')} AND ${ties(k)}`, [id, all(k)]) : [];
    if (!l) throw new pub.Say(Sx('SayThatLinkIsNotThereAnyMore', "That {link} is not there any more")); return Object.fromEntries(Object.entries(l).map(([key, v]) => [key, N(v) || 0]));
  }
  /** POST /api/ties { link }: this one is not right. { link, holds }: of the two it says cannot both hold, this one does @param {any} site @param {any} me @param {any} body */
  async function off(site, me, body) {
    const k = await lists$(), l = await linkOf(me, body && body.link, k), any = rights.may(me, 'MayChangeIntents'); if (body.holds !== undefined) return holds(site, me, l, k, String(body.holds || '').replace(/^#/, ''), any);
    if (!any && ![l.by, l.other].includes(N(me.id))) throw new pub.Refuse(rights.refused());
    await mench.write(q, site.id, me.id, LISTED, { entity_out: l.list, intent_in: l.intent, entity_in: [k.first, k.clash].includes(l.list) ? l.whom : undefined, value: SAID.wrong, replaces: l.id }); return { ok: true };
  }
  // the other one gives way, which whoever wrote that says, who may change it as their own, or who may change any intent
  async function holds(site, me, l, k, tag, any) {
    const [keep] = tag ? await mench.intents(q, { named: tag }, 'id') : [], stays = keep ? N(keep.id) : 0; if (!k.gone || l.list !== k.clash || ![l.intent, l.at].includes(stays)) throw new pub.Say(Sx('SayThatIsNotThereToBeDecided', "That is not there to be decided"));
    const goes = stays === l.intent ? l.at : l.intent; if (!any && (goes === l.intent ? l.by : l.other) !== N(me.id) && !(await owns(me, goes))) throw new pub.Refuse(rights.refused());
    await mench.write(q, site.id, me.id, LISTED, { entity_out: k.gone, intent_in: goes, intent_out: stays, replaces: l.id }); return { ok: true };
  }
  /** Which intents give way to another: Map(each → the one that holds), to the end where that one gave way itself. What gave way to one whose day is over since gives way to it no more (apps/7723776.until.js). Of every reader: who may not read the one that holds is told the other as before */
  async function gone() {
    const k = await lists$(); if (!k.gone) return new Map();
    const next = await made('which intents give way to another', async () => new Map((await mench.links(q, { entity_type: LISTED, entity_out: k.gone, intent_in: mench.SOME, intent_out: mench.SOME }, 'l.intent_in, l.intent_out', 'l.id')).map(l => [N(l.intent_in), N(l.intent_out)])), { names: m => [k.gone, ...m.keys(), ...m.values()] }); if (!next.size) return next;
    const over = await past(), end = from => { const met = new Set([from]); let id = from, last = from; while (next.has(id)) { id = next.get(id); if (met.has(id)) return over.has(id) ? from : id; met.add(id); if (!over.has(id)) last = id; } return last; };      // (two that give way to one another both hold)
    return new Map([...next.keys()].map(id => [id, end(id)]).filter(([from, to]) => from !== to));
  }
  /** Which of these intents give way, and to which, as this member may read it: Map(each → { tag, title }) @param {any} me @param {number[]} ids */
  async function ways(me, ids) {
    const less = await gone(), some = ids.map(N).filter(id => less.has(id)); if (!some.length) return new Map();
    const at = new Map((await pub.titled(q, await mench.intents(q, { id: [...new Set(some.map(id => less.get(id)))], if: readable(me && me.id) }, `p.id, p.hashtag, ${pub.TITLE_PLAIN('p.body')} AS title`))).map(p => [N(p.id), { tag: p.hashtag, title: p.title || '' }])); return new Map(some.filter(id => at.has(less.get(id))).map(id => [id, at.get(less.get(id))]));
  }
  /** What was taken off as not right, of intents this member may read: [{ list, intent, title, whom: the entity or `at`: the intent it was tied to, name: what that is called }], the newest first @param {any} me @param {number} [most] */
  async function wrong(me, most = 400) {
    const k = await lists$(), lists = all(k); if (!lists.length) return [];
    const rows = await q(`SELECT l.entity_out AS list, l.intent_in AS intent, w.entity_in AS whom, w.intent_out AS at, ${pub.TITLE_PLAIN('p.body')} AS title FROM mench.active_links l JOIN mench.interactions c ON c.id = l.id JOIN mench.interactions w ON w.id = c.replaces JOIN mench.active_intents p ON p.id = l.intent_in
      WHERE ${SAID.is('l.value', 'wrong')} AND l.value ~ '^@[0-9]+$' AND ${onLists('l', '$1::bigint[]')} AND ${readable(me && me.id)} ORDER BY l.id DESC LIMIT $2`, [lists, most]), who = await faces(rows.map(r => N(r.whom)).filter(Boolean)), at = rows.map(r => N(r.at)).filter(Boolean);
    const open = new Map((at.length ? await pub.titled(q, await mench.intents(q, { id: at, if: readable(me && me.id) }, `p.id, p.hashtag, ${pub.TITLE_PLAIN('p.body')} AS title`)) : []).map(p => [N(p.id), p.title || '#' + p.hashtag])); await pub.titled(q, rows);
    return rows.map(r => ({ list: N(r.list), intent: N(r.intent), title: r.title || '', whom: N(r.whom) || 0, at: N(r.at) || 0, name: r.at ? open.get(N(r.at)) || '' : (who.get(N(r.whom)) || {}).name || '' }));
  }
  return { of, among, about, aboutThese, worksOn, off, gone, ways, wrong, lists: lists$ };
};
Object.assign(module.exports, { LISTS, SAID });
