// App 7704294 on mench.com, Genie AI: what guests want, which skill answers each, and the facts a skill works with.
// What Mench is, in full: https://mench.com/about
/* How Genie answers has two halves, and both are intents:

       what the guest       an intent that references @GuestWants on a line of its own: its title is what a guest means to do ("Get in before the check-in time"),
       wants                the lines up to its first empty one how they say it. One stands under the one that leads to it (#hashtag), or that it replies to (+#hashtag): a
                            tree, the further down the more precise. The site's own and an administrator's are everybody's. One that is kept to a space is that space's
                            own, where whoever runs the space wrote it
       what Genie does      a skill (apps/7704290.js) that replies to it: +#GetInBeforeTheCheckInTime. One that was brought in, or written before, is put beside it by whoever
       about it             runs the space: it stands on the list @AnswersWhatAGuestWants (listed.js), the skill in intent_in, the want in intent_out, the space in entity_in

   Which skill answers is a rule, and never left to a model: for one want there is one skill in one home. The nearest place wins (the home itself, the multi-unit it is a
   unit of, the whole space, what comes with Genie: apps/7704290.js); there the newest; and a want with none of its own is answered by the skill of the want above it.

   The facts. A skill that references a field, such as @LaundryPrice, is told with what that field says of this home: what Genie may tell the guest already
   (apps/3900176.js genieFacts), else the value whoever runs the space gave it, on the home, on its multi-unit or on the space (an Include from the field, with the value). One
   that says nothing for this home is named as missing, and then no answer goes by itself. What stands in double braces in a saved reply, such as {{checkin_time}}, is a
   fact by another name: #KnowWhichFactAPlaceholderStandsFor says which. */
'use strict';
const mench = require('../interactions'), { made } = require('../memory'), limits = require('../limits'), listOrder = require('../listorder');
const Sx = require('../say');
const { MENTION, NEXT, REPLY, INCLUDE, LISTED_INTENT: LISTED } = require('../ids'), { onList } = require('../listed');
const { parse } = require('./7704290'), { rank } = require('./7723776.context'), { within, wrote, byThen, no } = require('../rights');
const N = Number, TEACHES = 'MayTeachGenie', BORN = { wants: 'GuestWants', answers: 'AnswersWhatAGuestWants', facts: 'SkillFacts', skill: 'Skill', skills: 'Skills', idea: 'ProposedSkill' };
const HOLDS = require('../theirwords').of('KnowWhichFactAPlaceholderStandsFor', { which: { fact: 'a placeholder is', first: 'the first word of' } });
const MOST = require('../numbers')({ value: 'CharactersInAFactOfASkill' }), MOST_NAMED = 500;

/* ---------- the rules: pure: no database ---------- */
/* The tree, in its order. rows: [{ id, tag, name, says }], in theirs; ups: [{ up, id }], which stands under which, the first word on each counts; `first`: the ids at the top
   in the order somebody led to them. [{ ...row, up (0 at the top), n (its place: '2.4'), depth }] */
function treeOf(rows, ups, first = []) {
  const at = new Map(rows.map(r => [r.id, { ...r, up: 0 }])), kids = new Map(), out = [];
  const below = (id, up) => { for (let x = at.get(up), i = 0; x && i < 50; x = at.get(x.up), i++) if (x.id === id) return true; return false; };      // never under one of its own
  for (const l of ups) { const w = at.get(l.id); if (!w || w.up || !at.has(l.up) || below(l.id, l.up)) continue; w.up = l.up; kids.set(l.up, [...(kids.get(l.up) || []), w]); }
  const walk = (list, place, depth) => list.forEach((w, i) => { const n = place + (i + 1); out.push({ ...w, n, depth }); walk(kids.get(w.id) || [], n + '.', depth + 1); });
  const place = w => (first.includes(w.id) ? first.indexOf(w.id) : first.length);
  walk([...at.values()].filter(w => !w.up).sort((a, b) => place(a) - place(b)), '', 0); return out;
}
// how near a skill's place is to a home: 3 written for the home, 2 for the multi-unit it is a unit of, 1 for the whole space, a half where it comes with Genie, 0 not for it. `home`: { id, pid } or null, where none is known
const nearness = (s, home) => (s.scope && s.scope.every ? (s.set ? 0.5 : 1) : !home || !s.scope || !(s.scope.ids || []).map(N).includes(N(home.id)) ? 0 : (s.listings || []).map(N).includes(N(home.id)) ? 3 : 2);
/* Which skill answers each want in a home. skills: each with `wants`, the wants it replies to. Map(want id → { skill, from: the want it was written for, that one or one above it }) */
function answering(tree, skills, home) {
  const own = new Map(), at = new Map(tree.map(w => [w.id, w])), out = new Map();
  for (const s of skills) for (const w of s.wants || []) { const near = nearness(s, home), had = own.get(w); if (near && (!had || near > had.near || (near === had.near && N(s.version || s.id) > N(had.s.version || had.s.id)))) own.set(w, { s, near }); }
  for (const w of tree) { let x = w; while (x && !own.has(x.id)) x = at.get(x.up); if (x) out.set(w.id, { skill: own.get(x.id).s, from: x.id }); }
  return out;
}
// the skills Genie is told for a home: the one that answers each want, and every one that answers none of them
function told(skills, answers) { const used = new Set([...answers.values()].map(a => a.skill.id)); return skills.filter(s => !(s.wants || []).length || used.has(s.id)); }
/* A skill's words with every fact in its place. `facts`: Map(a field's entity → what it says of this home), `names`: Map(a handle in small letters → { id, name }) of the fields a
   skill may reference, `holds`: which fact a placeholder stands for, by its words ({ id, first } or null). { how, missing: the names of the fields that say nothing here, used: [[the entity of each that says something, what it says]] } */
function filled(words, { facts, names, holds = () => null }) {
  const missing = [], used = new Map(), how = String(words || '')
    .replace(/(^|[^\w@])@([A-Za-z0-9_]+)/g, (all, before, h) => { const f = names.get(h.toLowerCase()); if (!f) return all; const v = facts.get(f.id); if (v === undefined || v === '') { if (!missing.includes(f.name)) missing.push(f.name); return before + Sx('SayNotKnownForThisHome4jai', "({}: not known for this home)", f.name); } used.set(f.id, v); return before + v; })
    .replace(/\{\{\s*([^{}]{1,60}?)\s*\}\}/g, (all, word) => { const f = holds(word), v = f && facts.get(f.id); if (!v) return all; const says = f.first ? String(v).trim().split(/\s+/)[0] : v; used.set(f.id, says); return says; });
  return { how, missing, used: [...used] };
}

/* ---------- Mench ---------- */
module.exports = ({ q, pub, born, skills, byWhom, tells = async () => [], log = () => {} }) => {
  const Say = pub.Say;
  const ids = () => made('the entities of what guests want', async () => { const at = await born.idsOf(q, Object.values(BORN)); return Object.fromEntries(Object.entries(BORN).map(([k, h]) => [k, N(at[h.toLowerCase()]) || 0])); });
  // What guests want, for a space (null: what is everybody's alone), as the tree
  async function tree(p = null) {
    const K = await ids(); if (!K.wants) return [];
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: K.wants, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, if: `coalesce(l.value, '') = ''` }, 'p.id, p.version, p.hashtag, p.body, p.entity_creator AS creator', 'p.id');
    // a skill that names @GuestWants among what it is about says what to do, and is nothing a guest wants
    const does = [K.skill, K.skills, K.idea].filter(Boolean), skill = does.length ? new RegExp('^[ \\t]*@(?:' + does.join('|') + ')(?![A-Za-z0-9])', 'm') : null;
    const at = [...new Map(rows.filter(r => !skill || !skill.test(String(r.body))).map(r => [N(r.id), r])).values()], { kept, not } = await limits.whom(q, at.map(r => N(r.id)));
    const all = new Set((await byWhom()).map(N)), then = p ? await byThen(TEACHES, p.id) : () => false, holds = r => { const k = kept.get(N(r.id)); return p && (not.get(N(r.id)) || []).includes(N(p.id)) ? false : !k ? all.has(N(r.creator)) : !!p && k.every(id => id === N(p.id)) && (p.runners.has(N(r.creator)) || then(r.creator, r.version)); };
    const mine = at.filter(holds), names = await pub.lookup(q, mine.map(r => r.body), []), id = mine.map(r => N(r.id));
    // which leads to which, by who may write one (a reading leads to the want it found, and says nothing of the tree), and which replies to which. What leads to one and is none itself orders the top
    const to = id.length ? (await mench.links(q, { entity_type: NEXT, intent_out: id, entity_creator: [...all, ...(p ? [...p.runners].map(N) : [])], entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, l.intent_out', 'l.num NULLS LAST, l.id')).map(l => ({ up: N(l.intent_in), id: N(l.intent_out) })) : [];
    const back = id.length ? (await mench.links(q, { entity_type: REPLY, intent_in: id, intent_out: id, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_out, l.intent_in', 'l.id')).map(l => ({ up: N(l.intent_out), id: N(l.intent_in) })) : [];
    return treeOf(mine.map(r => { const x = parse(pub.named(r.body, names)); return { id: N(r.id), tag: r.hashtag, name: x.name, says: x.when, own: kept.has(N(r.id)) || undefined }; }), [...to.filter(l => id.includes(l.up)), ...back], [...new Set(to.filter(l => !id.includes(l.up)).map(l => l.id))]);
  }
  // Each skill with the wants it answers, by its own words or put beside them by whoever runs the space: [{ ...skill, wants: [ids], put: [ids: the ones it was put beside] }]
  async function linked(p, list, wants) {
    const K = await ids(), by = new Map(list.map(s => [N(s.id), { ...s, wants: [], put: [] }]));
    if (list.length && wants.length) for (const l of await mench.links(q, { intent_in: [...by.keys()], intent_out: wants.map(w => w.id), if: `((l.entity_type = ${REPLY} AND l.entity_in IS NULL AND l.entity_out IS NULL) OR (${onList('l', K.answers || 0)} AND l.entity_in = :space::bigint AND ${await wrote('l', TEACHES, p.runners, undefined, p.id)}))`, given: { space: N(p.id) } }, 'l.intent_in, l.intent_out, l.entity_type AS type', 'l.id')) {
      const s = by.get(N(l.intent_in)), w = N(l.intent_out); if (!s.wants.includes(w)) s.wants.push(w); if (N(l.type) === LISTED && !s.put.includes(w)) s.put.push(w); }
    return [...by.values()];
  }

  /* ---------- the facts ---------- */
  // the fields a skill may work with that are nobody's yet: those under @SkillFacts, [{ id, handle, name, cover, about }], in Mench's order
  const fields = () => made('the facts a skill works with', async () => { const K = await ids(); if (!K.facts) return [];
    return (await mench.links(q, { with: { u: 'entity_out' }, entity_in: K.facts, entity_type: INCLUDE, alone: true }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS about`, 'l.num NULLS LAST, l.id')).map(u => ({ id: N(u.id), handle: u.handle, name: u.name, cover: u.cover, about: u.about })); });
  // the handles a skill can reference a fact by, in small letters: those, and what Genie may tell a guest of a home and a stay
  const names = async () => { const of = (await tells()).map(x => N(x.id)).filter(Boolean); return new Set([...(await fields()).map(f => f.handle), ...(of.length ? await mench.entities(q, { id: of }, 'handle') : []).map(u => u.handle)].map(h => String(h).toLowerCase())); };
  // What whoever runs the space, or a connection of it, says of these fields for a home: the home's own value, else its multi-unit's, else the space's. Map(field → value)
  async function values(p, of, at) {
    const out = new Map(), places = [...new Set([at && at.id, at && at.pid, p.id].map(N).filter(Boolean))]; if (!of.length) return out;
    const rows = await mench.links(q, { entity_type: INCLUDE, entity_in: of, entity_out: places, value: mench.SOME, alone: true, if: await wrote('l', TEACHES, [...p.runners, ...p.conns], undefined, p.id) }, 'l.entity_in, l.entity_out, l.value', 'l.id DESC');
    for (const place of places) for (const r of rows) if (N(r.entity_out) === place && !out.has(N(r.entity_in)) && String(r.value).trim() && !/^@\d+$/.test(r.value)) out.set(N(r.entity_in), String(r.value).trim().slice(0, 3000));
    return out;
  }
  // the skills as they are told in a home: each fact in its place, and which of them say nothing there. `facts`: as portfolio.genieFacts gives them, each [what, value, its entity]
  async function inWords(p, list, facts) {
    const at = facts && facts.listing, known = new Map(), typed = [...new Set(list.flatMap(s => [...String(s.how || '').matchAll(/(?:^|[^\w@])@([A-Za-z0-9_]+)/g)].map(m => m[1].toLowerCase())))];
    const refs = (typed.length ? await mench.entities(q, { named: typed }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []).map(u => ({ id: N(u.id), handle: String(u.handle).toLowerCase(), name: u.name }));
    for (const [, v, id] of [...((at && at.facts) || []), ...((facts && facts.stay && facts.stay.facts) || [])]) if (id) known.set(N(id), v);
    const own = new Set((await fields()).map(f => f.id)), said = await values(p, refs.map(r => r.id).filter(id => !known.has(id)), at);
    const names = new Map(refs.filter(r => known.has(r.id) || said.has(r.id) || own.has(r.id)).map(r => [r.handle, r]));      // an entity that says nothing of any home is no fact, and stays as it is written
    const here = new Map([...said, ...known]), byName = new Map([...((at && at.facts) || []), ...((facts && facts.stay && facts.stay.facts) || [])].map(([k, , id]) => [String(k).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''), N(id)]));
    const holds = word => { let f = null; try { f = HOLDS.which('first', word); if (f) return { id: N(f.id), first: true }; f = HOLDS.which('fact', word); } catch (e) { return null; } return f ? { id: N(f.id) } : byName.has(word.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')) ? { id: byName.get(word.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')) } : null; };
    return list.map(s => ({ ...s, ...filled(s.how, { facts: here, names, holds }) }));
  }

  /* ---------- the tab ---------- */
  const spaceOf = async (me, handle) => { const want = String(handle || '').replace(/^@/, '').toLowerCase(), all = await skills.spacesOf(me); return want ? all.find(x => x.handle.toLowerCase() === want) || null : all[0] || null; };
  // GET /api/genieai/wants?space=: what guests want, with every skill of the space that answers each, which of them does, those that answer none, and the facts of the space
  async function page(me, query = {}) {
    if (!me) return { signin: true };
    const p = await spaceOf(me, query.space); if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    const T = await tree(p), list = await linked(p, await skills.forSpace(p, p.listings || []), T), general = answering(T, list, null), byWant = new Map(), chip = s => ({ tag: s.hashtag, name: s.name, homes: s.scope.every ? undefined : (s.listings || []).length, set: s.set, out: ends(s) }), ends = s => !!s.set || p.conns.has(N(s.creator)) || undefined;      // (out: whoever runs the space can leave it out)
    for (const s of list) for (const w of s.wants) byWant.set(w, [...(byWant.get(w) || []), s]);
    const F = await fields(), at = p.id, said = await values(p, F.map(f => f.id), null), homes = new Map(F.map(f => [f.id, new Map()])), rows = new Map((p.listings || []).map(l => [N(l.id), l]));
    if (F.length && rows.size) for (const r of await mench.links(q, { entity_type: INCLUDE, entity_in: F.map(f => f.id), entity_out: [...rows.keys()], value: mench.SOME, alone: true, if: await wrote('l', TEACHES, [...p.runners, ...p.conns], undefined, p.id) }, 'l.entity_in, l.entity_out, l.value', 'l.id DESC')) { const of = homes.get(N(r.entity_in)); if (of && !of.has(N(r.entity_out)) && String(r.value).trim()) of.set(N(r.entity_out), String(r.value).trim()); }
    return { ok: true, ready: !!(await ids()).wants, space: p.handle, can: within(me, TEACHES, p), loading: p.listings === null || undefined,
      wants: T.map(w => { const own = (byWant.get(w.id) || []).sort((a, b) => N(b.version || b.id) - N(a.version || a.id)), g = general.get(w.id);
        return { id: w.id, tag: w.tag, name: w.name, says: w.says, depth: w.depth, group: T.some(x => x.up === w.id) || undefined, own: w.own, by: own.map(s => ({ ...chip(s), put: s.put.includes(w.id) || undefined, old: s.scope.every && g && g.skill.id !== s.id && g.from === w.id ? true : undefined })).filter(x => !x.set || !x.old), above: g && g.from !== w.id ? chip(g.skill) : undefined }; }),
      left: (await skills.leftOut(p)).map(s => ({ tag: s.hashtag, name: s.name })), free: list.filter(s => !s.wants.length).map(s => ({ tag: s.hashtag, name: s.name, out: ends(s) })).sort((a, b) => a.name.localeCompare(b.name)),
      facts: F.map(f => ({ handle: f.handle, name: f.name, about: f.about, value: said.get(f.id) || '', homes: [...homes.get(f.id)].map(([id, value]) => ({ h: rows.get(id).h, t: rows.get(id).t || '', value })).sort((a, b) => listOrder.names(a.t, b.t)) })), at };
  }
  // GET /api/genieai/fits?space=&want=: the skills of the space that answer nothing yet, the nearest to what this guest wants first (a fixed rule, no AI)
  async function fits(me, query = {}) {
    if (!me) return { signin: true };
    const p = await spaceOf(me, query.space), T = p ? await tree(p) : [], w = T.find(x => x.tag.toLowerCase() === String(query.want || '').replace(/^#/, '').toLowerCase());
    if (!w) throw new Say(Sx('SayChooseWhatTheGuestWantsFromTheList', "Choose what the {guest} wants from the list"));
    const free = (await linked(p, await skills.forSpace(p, p.listings || []), T)).filter(s => !s.wants.length), near = rank([w.name, w.says].join(' '), free.map(s => ({ id: N(s.id), title: s.name, text: [s.name, s.when, s.how].join('\n') }))).slice(0, 5).map(r => N(r.doc.id));
    return { ok: true, near: near.map(id => free.find(s => N(s.id) === id)).filter(Boolean).map(s => ({ tag: s.hashtag, name: s.name })), rest: free.filter(s => !near.includes(N(s.id))).map(s => ({ tag: s.hashtag, name: s.name })).sort((a, b) => a.name.localeCompare(b.name)) };
  }
  const runs = async (me, handle) => { const p = await spaceOf(me, handle); if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours")); if (!within(me, TEACHES, p)) throw new Say(no(p.name)); return p; };
  // POST { do: 'answers', space, want, skill, off }: a skill of the space put beside what it answers, or taken from there
  async function put(site, me, body = {}) {
    const K = await ids(), p = await runs(me, body.space), low = v => String(v || '').replace(/^#/, '').toLowerCase(), T = await tree(p), w = T.find(x => x.tag.toLowerCase() === low(body.want));
    if (!w || !K.answers) throw new Say(Sx('SayChooseWhatTheGuestWantsFromTheList', "Choose what the {guest} wants from the list"));
    const s = (await linked(p, await skills.forSpace(p, p.listings || []), T)).find(x => x.hashtag.toLowerCase() === low(body.skill));
    if (!s) throw new Say(Sx('SayThatIsNoSkillOfThisSpace', "That is no {skill} of this {space}"));
    if (body.off) { const had = await mench.links(q, { entity_type: LISTED, entity_out: K.answers, entity_in: N(p.id), intent_in: N(s.id), intent_out: w.id }, 'l.id'); if (!had.length) throw new Say(Sx('SayTheSkillSaysItselfWhatItAnswersChangeItsWord3new', "The {skill} says itself what it answers: change its words"));
      await mench.takeBack(q, site.id, me.id, had.map(l => N(l.id))); }
    else if (!s.wants.includes(w.id)) await mench.write(q, site.id, me.id, LISTED, { entity_out: K.answers, entity_in: N(p.id), intent_in: N(s.id), intent_out: w.id });
    log('[genie] member ' + me.id + (body.off ? ' took #' : ' put #') + s.hashtag + (body.off ? ' from #' : ' beside #') + w.tag + ' in space ' + p.id);
    return { ok: true };
  }
  // POST { do: 'leave', space, skills: [hashtags], back }: what comes with Genie, or what a connection brought in, that Genie is to answer by no more in this space; or, with `back`, by again. Skills has them among what was declined
  async function leave(site, me, body = {}) {
    const p = await runs(me, body.space), want = new Set((Array.isArray(body.skills) ? body.skills : []).slice(0, MOST_NAMED).map(h => String(h).replace(/^#/, '').toLowerCase()));
    const some = (body.back ? await skills.leftOut(p) : (await skills.forSpace(p, p.listings || [])).filter(s => s.set || p.conns.has(N(s.creator)))).filter(s => want.has(s.hashtag.toLowerCase()));
    if (!want.size || some.length < want.size) throw new Say(Sx('SayThatIsNoSkillOfThisSpace', "That is no {skill} of this {space}"));
    for (const s of some) await skills.decide(site, me, { space: p.handle, skill: s.hashtag, version: s.version, yes: !!body.back });
    return { ok: true, n: some.length };
  }
  // POST { do: 'fact', space, field, value, homes }: what a field says in every home of the space that says nothing itself, or, with `homes` (the handles of its listings), in those; empty takes it back
  async function fact(site, me, body = {}) {
    const p = await runs(me, body.space), f = (await fields()).find(x => x.handle.toLowerCase() === String(body.field || '').replace(/^@/, '').toLowerCase()), value = String(body.value ?? '').replace(/\s+/g, ' ').trim();
    if (!f) throw new Say(Sx('SayChooseAFactFromTheList', "Choose a fact from the list"));
    if (value.length > MOST.value) throw new Say(Sx('SayAFactIsCharactersAtMost27gm', "A fact is {} characters at most", MOST.value));
    const some = Array.isArray(body.homes), want = new Set((some ? body.homes : []).slice(0, MOST_NAMED).map(h => String(h).replace(/^@/, '').toLowerCase())), at = (p.listings || []).filter(l => want.has(String(l.h).toLowerCase()));
    if (some && (!want.size || at.length < want.size)) throw new Say(Sx('SayChooseAListingGenieIsOnForIn0s24', "Choose {a listing} {Genie} is on for in {}", p.name));
    const places = some ? at.map(l => N(l.id)) : [N(p.id)], had = await mench.links(q, { entity_type: INCLUDE, entity_in: f.id, entity_out: places, alone: true, if: await wrote('l', TEACHES, p.runners, undefined, p.id) }, 'l.id, l.entity_out, l.value', 'l.id DESC');
    for (const place of places) {
      const its = had.filter(l => N(l.entity_out) === place); if (value ? its[0] && its[0].value === value : !its.length) continue;
      if (value) await mench.write(q, site.id, me.id, INCLUDE, { entity_in: f.id, entity_out: place, value, replaces: its.length ? N(its[0].id) : undefined }); else await mench.takeBack(q, site.id, me.id, its.map(l => N(l.id)));
    }
    log('[genie] member ' + me.id + ' set @' + f.handle + ' for ' + (some ? places.length + ' listings of ' : '') + 'space ' + p.id); return { ok: true };
  }
  return { tree, linked, inWords, fields, names, values, page, fits, put, leave, fact, ids };
};
Object.assign(module.exports, { BORN, treeOf, nearness, answering, told, filled });
