// App 7723776 on mench.com: Context. What guides an AI model wherever something is concerned: its goals, its rules, its skills and its loops.
// What Mench is, in full: https://mench.com/about
/* Any entity can have the four: an agent, a project, a person, a home, a city. Each is an intent that references what it is, and what it is for, both by themselves:

     a goal     what is to be reached, and by when: @Goals (apps/9884069.js)
     a rule     what always or never happens: @Rules, or one of the kinds of rules under it (apps/10430366.js)
     a skill    how something is done: @Skill (apps/7704290.js)
     a loop     when it is done by itself: @Loops, with its times behind it (apps/3904406.md)

   They are the entries of one menu, @WhatGuidesAI, which gives them their names, their pictures and their order. What is for a project is kept to it as well, as everything about a project may be (;@project). An intent that is more than one of them
   is the first of these that it is: a loop is a skill too, and is listed as a loop.

   Read for the page of an entity (the tab Context) and for that of an agent (apps/7694826.js), for one reader: only what they may read, each with who wrote it. Nothing here decides what an AI model is told: that is the context's (apps/7723776.context.js). */
'use strict';
const mench = require('../interactions'), { made } = require('../memory'), spaces = require('../spaces'), limits = require('../limits');
const { MENTION, INCLUDE, NEXT, INTENT, CHOOSE } = require('../ids'), { parse } = require('./7704290'), { UNDER, LEADS } = require('../listorder'), cron = require('./3904406.cron');
const MOST = require('../numbers')({ each: 'GuidesShownOfAnEntity', about: 'CharactersInATitleInContext' });
const N = Number, BORN = { goal: ['Goals'], rule: ['RulesThatAreSkills'], loop: ['Loops'], skill: ['Skill', 'Skills'] }, KINDS = Object.keys(BORN);
// a line that only references an entity, with what stands behind it
const LINE = /^[ \t]*@(\d+)(?:[ \t]+(\S.*?))?[ \t\r]*$/gm;
/** Which of the four an intent is, by its words as Mench holds them: { kind, times: when a loop runs }, or null. What says so stands on a line of its own, and of a loop its times behind it. Pure @param {string} body @param {Record<string, number[]>} kinds */
function kindIn(body, kinds) {
  let out = null; for (const [, id, value = ''] of String(body || '').matchAll(LINE)) { const kind = KINDS.find(k => kinds[k].includes(N(id))); if (!kind || (kind === 'loop' ? !value : !!value)) continue; if (!out || KINDS.indexOf(kind) < KINDS.indexOf(out.kind)) out = { kind, ...(kind === 'loop' ? { times: value } : {}) }; }
  return out;
}
const short = (t, n) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + ' …' : s; };

/* q, pub, born     the database, the names, an entity by the handle it was born with
   bodies(rows, me) the words of these intents as one member may read them: Map(id → words, or null) (server.js)
   goals(me)        the goals a member reads, each with how far it is (apps/9884069.js);  taken(who): what a person or a project took on of what others share (apps/7704290.taken.js) */
module.exports = ({ q, pub, born, bodies, goals = async () => [], taken = async () => [] }) => {
  /** What makes an intent each of the four: { goal: [ids], rule, loop, skill } */
  const kinds = () => made('what guides an AI model, by the entities that say so', async () => {
    const at = await born.idsOf(q, KINDS.flatMap(k => BORN[k])), out = Object.fromEntries(KINDS.map(k => [k, BORN[k].map(h => N(at[h.toLowerCase()]) || 0).filter(Boolean)])), rules = out.rule[0];
    if (rules) out.rule.push(...(await mench.links(q, { entity_in: rules, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'l.entity_out', UNDER('l'))).map(r => N(r.entity_out))); return out;
  });
  // what these intents lead to, so many steps down: { rows, kids: Map(id → [ids], in its writer's order) }
  async function below(ids, deep) {
    const kids = new Map(), all = new Set(); let at = ids;
    for (let i = 0; i < deep && at.length && all.size < MOST.each; i++) { const next = []; for (const l of await mench.links(q, { entity_type: NEXT, intent_in: at, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, l.intent_out', LEADS('l'), MOST.each)) { const a = N(l.intent_in), b = N(l.intent_out); kids.set(a, [...(kids.get(a) || []), b]); if (!all.has(b) && !ids.includes(b)) { all.add(b); next.push(b); } } at = next; }
    return { kids, rows: all.size ? await mench.intents(q, { id: [...all], body: mench.SOME }, 'id, version, hashtag, body, entity_creator AS creator') : [] };
  }
  /** Who wrote each of these, and whoever changed one they did not write, or proposed what it says now: its versions say so, and where they came from (apps/7775451.js). Map(its number → { by, also }) @param {{ id: any, creator: any }[]} rows */
  async function credit(rows) {
    const ids = [...new Set(rows.map(r => N(r.id)))], also = new Map(), add = (id, who) => { const had = also.get(N(id)) || []; if (!had.includes(N(who))) also.set(N(id), [...had, N(who)]); }; if (!ids.length) return new Map();
    for (const x of await mench.interactions(q, { entity_type: INTENT, intent_in: ids }, 'DISTINCT c.intent_in AS id, c.entity_creator AS who')) add(x.id, x.who);
    for (const x of await mench.links(q, { with: { p: 'intent_out' }, entity_type: CHOOSE, intent_in: ids, intent_out: mench.SOME, num: { over: 0 } }, 'DISTINCT l.intent_in AS id, p.entity_creator AS who')) add(x.id, x.who);
    const who = new Map((await mench.entities(q, { id: [...new Set([...rows.map(r => N(r.creator)), ...[...also.values()].flat()])] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`)).map(w => [N(w.id), { handle: w.handle, name: w.name, cover: w.cover }]));
    return new Map(rows.map(r => { const others = (also.get(N(r.id)) || []).filter(id => id !== N(r.creator) && who.has(id)).map(id => ({ handle: who.get(id).handle, name: who.get(id).name })); return [N(r.id), { by: who.get(N(r.creator)) || { handle: '', name: '', cover: '' }, also: others.length ? others : undefined }]; }));
  }
  /** Which of these intents are a skill or a rule @param {any[]} ids */
  async function skillsAmong(ids) { const k = await kinds(), of = [...k.skill, ...k.rule]; return new Set((ids.length && of.length ? await mench.links(q, { entity_type: MENTION, intent_in: ids.map(N), entity_in: of, entity_out: mench.NONE, intent_out: mench.NONE, if: `coalesce(l.value, '') = ''` }, 'DISTINCT l.intent_in AS id') : []).map(r => N(r.id))); }
  /* What guides an AI model where this entity is concerned, for one reader: { goal: [row], rule, skill, loop }, the newest first, and the rules in the order they were written.
       row    { id, version, tag, title, about: when it applies, by: { handle, name, cover }, also: [whoever else improved it], creator, mine, kept: [the projects it is kept to], limited, often: when a loop runs, far, pace, due: how far a goal is, took: they took it on, and did not write it, again: it was changed since and waits for a yes once more,
              kids: [row] of what it leads to }
       only   whose: a test of one, { creator, version, kept } → boolean
       deep   how many steps down what each skill leads to is given too */
  async function of(u, me, { only = null, deep = 0 } = {}) {
    const k = await kinds(), ids = KINDS.flatMap(x => k[x]), out = Object.fromEntries(KINDS.map(x => [x, []])); if (!ids.length || !u) return out; const p = await spaces.now(), types = p.byId.has(N(u.id)) ? [MENTION, ...limits.lets()] : [MENTION];
    const found = (await mench.links(q, { entity_in: u.id, entity_type: types, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: `coalesce(l.value, '') = '' AND EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = l.intent_in AND k.entity_in = ANY(:ids::bigint[]) AND k.entity_type = ${MENTION} AND k.entity_out IS NULL AND k.intent_out IS NULL OFFSET 0)`, given: { ids } }, 'DISTINCT l.intent_in AS id', 'l.intent_in DESC', MOST.each)).map(r => N(r.id)), took = new Map(only ? [] : (await taken([u.id])).map(x => [x.id, x])); for (const id of took.keys()) if (!found.includes(id)) found.push(id); else took.delete(id); if (!found.length) return out;
    const [rows, { kept }] = await Promise.all([mench.intents(q, { id: found, body: mench.SOME }, 'id, version, hashtag, body, entity_creator AS creator', 'id DESC'), limits.whom(q, found)]);
    const what = new Map(rows.map(r => [N(r.id), kindIn(r.body, k)]).filter(x => x[1])), its = rows.filter(r => what.has(N(r.id)) && (!only || only({ creator: N(r.creator), version: N(r.version), kept: kept.get(N(r.id)) || [] }))), down = await below(its.filter(r => what.get(N(r.id)).kind === 'skill').map(r => N(r.id)), deep), every = [...its, ...down.rows], words = every.length ? await bodies(every, me) : new Map(), said = id => words.get(id) ?? words.get(String(id));
    const wrote = await credit(every);
    const row = (r, x) => ({ id: N(r.id), version: N(r.version), tag: r.hashtag, title: x.name, about: short(x.when || x.how, MOST.about), ...wrote.get(N(r.id)), creator: N(r.creator), mine: (!!me && N(r.creator) === N(me.id)) || undefined });
    const met = new Set(its.map(r => N(r.id))), under = new Map(down.rows.map(r => [N(r.id), r])), leads = id => { const out = []; for (const k of down.kids.get(id) || []) { const r = under.get(k), text = r && !met.has(k) ? said(k) : null; if (text === null || text === undefined) continue; met.add(k); const kids = leads(k); out.push({ ...row(r, parse(text)), kids: kids.length ? kids : undefined }); } return out; };
    const far = new Map(me && its.some(r => what.get(N(r.id)).kind === 'goal') ? (await goals(me).catch(() => [])).map(g => [g.id, g]) : []);
    for (const r of its) {
      const id = N(r.id), text = said(id); if (text === null || text === undefined) continue; const { kind, times } = what.get(id), spec = times ? cron.parse(times) : null, g = far.get(id), on = (kept.get(id) || []).filter(s => p.byId.has(s)), kids = kind === 'skill' ? leads(id) : [];
      out[kind].push({ ...row(r, parse(text)), kids: kids.length ? kids : undefined, kept: on.length ? on.map(s => p.byId.get(s).handle) : undefined, limited: kept.has(id) || undefined, took: took.has(id) || undefined, again: (took.has(id) && !took.get(id).stands) || undefined,
        ...(kind === 'loop' ? { cron: times, often: spec ? cron.often(spec) : undefined, ok: !!spec } : {}), ...(g ? { far: g.far, pace: g.pace, due: g.due, done: g.done || undefined } : {}) });
    }
    out.rule.reverse(); return out;
  }
  return { of, kinds, credit, skillsAmong };
};
Object.assign(module.exports, { KINDS, BORN, kindIn });
