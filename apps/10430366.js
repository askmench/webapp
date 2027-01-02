// App 10430366 on mench.com: Rules (@Rules): what always holds, whatever else an AI model is told.
// What Mench is, in full: https://mench.com/about
/* A rule is an intent that references @Rules by itself, on a line of its own. Its first line says what always or never happens, and what stands below says more of it. What else it references on a line of its own is what it
   is for: an agent, a project, a person, a home, a city. One that references nothing else is for whatever its writer asks. Under @Rules stand the kinds of rules an app decides by (apps/7704290.js, ruleKinds), which no AI model is told here.

   Whose rule holds, from above (holds):
     Mench's        of whoever runs Mench, open to everyone: one that names @MENCH is for every answer, and one of a city or a home for whatever is asked of that
     an agent's     of whoever speaks for it (whoever made it, and of one everybody may ask whoever runs Mench): for everybody it answers
     a project's    of whoever runs it, kept to it or naming it: for whoever opens it, in what is asked there. One that names a home or an agent as well is for what is asked of that
     the asker's    their own: for whatever they ask, or for what is asked of whatever it names
   What anybody else wrote is what they say, and holds for nobody but them, and for whoever took it on (apps/7704290.taken.js): then it holds for them as their own, and for a project as the project's. So no stranger leads somebody else's AI model by a rule.

   One that gives way to another intent, as whoever may decide that said (apps/3904406.tied.js, gone), is told by the words of that one, for whom and what it holds itself. One that says until when it holds is told no more once that day is over (apps/7723776.until.js).

   Whole are told those that are for what the question references or for the agent that answers, and those that bear on what is asked (rank, apps/7723776.context.js), as many as Mench says (MOST.whole). Of the others the first line is told, which says what
   always or never happens: so a rule holds whatever is asked, and what it says more is spent on where it matters.

   An answer is told them above everything else it is told, those from above first (apps/7723776.context.js), and only what everybody who reads the answer may read, but for the asker's own. One that is long, or many, is cut at what Mench says (MOST). */
'use strict';
const mench = require('../interactions'), { made } = require('../memory'), spaces = require('../spaces'), limits = require('../limits'), oneByOne = require('../onebyone');
const { MENTION, INCLUDE } = require('../ids'), { parse } = require('./7704290'), { UNDER } = require('../listorder');
const skill = require('../skills').reads({ KeepTheRulesThatAlwaysHold: { lists: { rules: 'number, says' } } });      // what a model is told, as Mench has it
const MOST = require('../numbers')({ rules: 'RulesToldOfAnAnswer', each: 'CharactersToldOfARule', whole: 'RulesToldWholeOfAnAnswer' });
const N = Number, BORN = 'RulesThatAreSkills', HOME = 'MENCH';
// the entities an intent references on a line of their own: nothing else stands on it
const ALONE = /^[ \t]*@(\d+)[ \t\r]*$/gm, aloneIn = body => [...new Set([...String(body || '').matchAll(ALONE)].map(m => N(m[1])))];

/* Whether a rule holds for what is asked, and how far from above it comes: 0 Mench's, 1 an agent's, 2 a project's, 3 the asker's own; -1 where it does not. Pure
     r    { creator, version, about: [what it is for], kept: [the entities it is kept to], took: [who took it on] }
     at   { me, home: @MENCH, agents: Set (who answers, and the agents it was begun from), by: Set (who speaks for those), wrote: Map (who else wrote for the one that answers → the last interaction of theirs that is its own, apps/7694826.makers.js), of: Set (the entities the question is of), asked: Set (the projects it is asked in, with those above them),
            opens: Map (each project the asker opens → a Set of who runs it), ours: Set (who runs Mench), isSpace(id) } */
function holds(r, at) {
  const named = r.about.filter(id => id !== at.home), projects = [...new Set([...named, ...r.kept])].filter(id => at.isSpace(id)), rest = named.filter(id => !at.isSpace(id) && id !== at.me), its = rest.some(id => at.agents.has(id));
  if ((rest.length && !its && !rest.some(id => at.of.has(id))) || (r.not || []).some(id => at.asked.has(id) || at.of.has(id))) return -1;
  const open = !r.kept.length && !projects.length; if (open && at.ours.has(r.creator) && (r.about.includes(at.home) || (rest.length && !its))) return 0;
  if (its && !projects.length && (at.by.has(r.creator) || (!!at.wrote && r.version <= (at.wrote.get(r.creator) || 0)))) return 1;
  for (const p of projects) { const runs = at.opens.get(p); if (runs && runs.has(r.creator) && (at.asked.has(p) || at.of.has(p) || (rest.length > 0 && !at.asked.size))) return 2; }
  if ((r.took || []).some(id => at.asked.has(id))) return 2; if ((r.took || []).includes(at.me)) return 3;
  return r.creator === at.me && (!projects.length || projects.some(p => at.asked.has(p) || at.of.has(p))) ? 3 : -1;
}
// the rules as a model is told them, numbered in their order; '' where there are none
const told = rules => (rules.length ? skill('KeepTheRulesThatAlwaysHold', { rules: rules.map((r, i) => ({ number: i + 1, says: r.says })) }) : '');
// a rule in one piece: its first line, and under it what more it says
const saysOf = x => { const more = [x.when, x.how].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim(), t = x.name + (more ? (/[.!?:]$/.test(x.name) ? ' ' : ': ') + more : ''); return t.length > MOST.each ? t.slice(0, MOST.each).replace(/\s+\S*$/, '') + ' …' : t; };

module.exports = ({ q, pub, born, ours = async () => [], tells = async () => new Set(), taken = async () => [], gone = async () => new Map(), past = async () => new Map(), rank = null }) => {      // gone(): which intents give way, and to which; past(): which hold no more today (apps/7723776.until.js); ours: whoever runs Mench, and the site itself; tells(them, ids): which of these everybody who reads the answer may read (readers.js); taken(who): what these people and projects took on (apps/7704290.taken.js)
  const at$ = () => made('the entity of the rules', async () => { const ids = await born.idsOf(q, [BORN, HOME]); return { rules: N(ids[BORN.toLowerCase()]) || 0, home: N(ids[HOME.toLowerCase()]) || 0 }; });
  // the intents that reference one of these by itself, on a line of its own, in the order they were written: [{ id, version, tag, creator, says, name, more, about, kept, kind }]
  async function of$(kinds) {
    const rows = [...new Map((await mench.links(q, { with: { p: 'intent_in' }, entity_in: kinds, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, if: `coalesce(l.value, '') = ''` }, 'p.id, p.version, p.hashtag, p.body, p.entity_creator AS creator', 'p.id')).map(r => [N(r.id), r])).values()].filter(r => aloneIn(r.body).some(id => kinds.includes(id)));
    const { kept, not } = await limits.whom(q, rows.map(r => N(r.id))), names = rows.length ? await pub.lookup(q, rows.map(r => r.body), []) : null;
    return rows.map(r => { const x = parse(pub.named(r.body, names)), alone = aloneIn(r.body); return { id: N(r.id), version: N(r.version), tag: r.hashtag, creator: N(r.creator), says: saysOf(x), name: x.name, more: x.when || x.how, about: alone.filter(id => !kinds.includes(id)), kept: kept.get(N(r.id)) || [], not: not.get(N(r.id)), kind: alone.find(id => kinds.includes(id)) }; }).filter(r => r.says);
  }
  /** Every rule there is for an AI model, in the order they were written */
  const all = () => made('every rule an AI model keeps to', async () => { const { rules } = await at$(); return rules ? of$([rules]) : []; }, { of: rows => rows.map(r => r.id) });
  /* What the tab Rules of Marketplace lists for a member: their own, those of the spaces they open, those of whoever runs Mench, for an AI model and for an app (of a kind under @Rules), and what other members wrote for everybody, which holds for those
     alone who wrote it until somebody takes it on: [{ tag, version, name, about, in, home, of: what each is for, mine, shared, by, limited, ours: Mench works by it, took: who of theirs took it on, again: it was changed since, and waits for a yes once more }], the newest first */
  async function tiles(me) {
    const { rules, home } = await at$(); if (!rules || !me) return []; const kinds = await mench.links(q, { entity_in: rules, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'entity_out, value', UNDER('l')), apps = oneByOne.names(kinds);
    const p = await spaces.now(), opens = spaces.stand(p, N(me.id)).opens, by = new Set((await ours()).map(N)), runs = (id, who) => spaces.runners(p, id).has(who), rows = [], took = new Map(); for (const x of await taken([N(me.id), ...opens])) took.set(x.id, [...(took.get(x.id) || []), x]);
    const every = [...await all(), ...(kinds.length ? await of$([...apps.keys()]) : [])].sort((a, b) => b.id - a.id), others = every.filter(r => r.creator !== N(me.id)).map(r => r.id), may = others.length ? await tells({ who: [N(me.id)] }, others) : new Set();      // may: what they may read of what others wrote
    for (const r of every) {
      const at = [...new Set([...r.kept, ...r.about])].filter(id => p.byId.has(id) && id !== home), mine = r.creator === N(me.id), theirs = at.find(id => opens.has(id) && runs(id, r.creator)); if (!mine && (!may.has(r.id) || (!theirs && r.kept.length))) continue;      // (kept from them, whatever project it names, or to a project whose rules others say)
      const on = took.get(r.id) || []; rows.push({ r, at: [...new Set([...at, ...on.map(x => x.who).filter(id => p.byId.has(id))])], on, mine, shared: !mine && !theirs && !by.has(r.creator) && !on.length, of: [...new Set([...r.about.filter(id => !p.byId.has(id) || id === home), ...(apps.get(r.kind) || [])])] }); }
    const names = new Map((rows.length ? await mench.entities(q, { id: [...new Set(rows.flatMap(x => [x.r.creator, ...x.of]))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []).map(u => [N(u.id), { handle: u.handle, name: u.name }]));
    return rows.map(({ r, at, on, mine, shared, of }) => { const s = at.map(id => p.byId.get(id)); return { tag: r.tag, version: r.version, took: on.length ? on.map(x => (p.byId.has(x.who) ? p.byId.get(x.who).handle : me.handle || '')) : undefined, again: on.some(x => !x.stands) || undefined, name: r.name, about: r.more, in: s.map(x => x.handle), home: s[0] ? { handle: s[0].handle, name: s[0].name } : undefined, of: of.map(id => names.get(id)).filter(Boolean), mine: mine || undefined, shared: shared || undefined, ours: (by.has(r.creator) && !r.kept.length && (r.kind !== rules || r.about.includes(home))) || undefined, by: names.get(r.creator), limited: r.kept.length > 0 || undefined }; });
  }
  /* Those that hold for one answer, from above: [{ id, tag, says, level }]
       me, them    who asks (or null), and everybody who reads the answer
       agent       the agent that answers: { id, from: [the ones it was begun from], by: [who speaks for them], wrote }
       of          the entities the question is of: [ids], the projects it is asked in among them
       only        those alone that are for this entity, for what is told of it by itself */
  async function of({ me = null, them = { open: true }, agent = null, of: names = [], only = 0, text = '', said = '' }) {
    const over = await past(), every = (await all()).filter(r => !over.has(r.id)); if (!every.length) return [];
    const { home } = await at$(), p = await spaces.now(), stand = me ? spaces.stand(p, N(me.id)) : { opens: new Set(), runs: new Set() }, isSpace = id => p.byId.has(id), asked = new Set(names.map(N).filter(isSpace).flatMap(id => [id, ...spaces.above(p, id)])), theirs = [...new Set([me ? N(me.id) : 0, ...[...asked].filter(id => stand.opens.has(id))])].filter(Boolean);
    const took = new Map(); for (const x of theirs.length ? await taken(theirs) : []) if (x.stands) took.set(x.id, [...(took.get(x.id) || []), x.who]);
    const rows = every.map(r => (took.has(r.id) ? { ...r, took: took.get(r.id) } : r)).filter(r => !only || r.about.includes(N(only)) || r.kept.includes(N(only)) || (r.took || []).includes(N(only))); if (!rows.length) return [];
    const at = { me: me ? N(me.id) : 0, home, agents: new Set(agent ? [agent.id, ...(agent.from || [])].map(N) : []), by: new Set(((agent && agent.by) || []).map(N)), wrote: agent && agent.wrote, of: new Set(names.map(N)), asked, opens: new Map([...new Set([...stand.opens, ...stand.runs])].map(id => [id, new Set(spaces.runners(p, id))])), ours: new Set((await ours()).map(N)), isSpace };
    const held = rows.map(r => ({ id: r.id, tag: r.tag, says: r.says, level: holds(r, at), mine: !!me && r.creator === N(me.id), name: r.name, more: r.more, its: r.about.some(id => id !== home && (at.of.has(id) || at.agents.has(id))) })).filter(r => r.level >= 0), may = held.some(r => !r.mine) ? await tells(them, held.filter(r => !r.mine).map(r => r.id)) : new Set();
    const list = held.filter(r => r.mine || may.has(r.id)).sort((a, b) => a.level - b.level || a.id - b.id).slice(0, MOST.rules), rest = list.filter(r => !r.its && r.more);
    // of one that is neither for what is asked of nor bears on it, its first line
    const bears = new Set(rank && !only && (text || said) ? rank(text, rest.map(r => ({ id: r.id, title: r.name, text: r.more })), said).slice(0, MOST.whole).map(x => x.doc.id) : rest.map(r => r.id));
    return instead(list.map(({ mine, name, more, its, ...r }) => (its || !more || bears.has(r.id) ? r : { ...r, says: name, short: true })), me, them);
  }
  // those that give way, each by the words of the one that holds in its place: once, where that is a rule that holds here as well, and as before for whoever may not read it
  async function instead(rows, me, them) {
    const less = await gone(), to = [...new Set(rows.filter(r => less.has(r.id)).map(r => less.get(r.id)))]; if (!to.length) return rows;
    const its = await mench.intents(q, { id: to, body: mench.SOME }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator'), may = await tells(them, to), names = its.length ? await pub.lookup(q, its.map(r => r.body), []) : null, at = new Map(its.filter(r => may.has(N(r.id)) || (me && N(r.creator) === N(me.id))).map(r => [N(r.id), { id: N(r.id), tag: r.hashtag, says: saysOf(parse(pub.named(r.body, names))) }]));
    return rows.map(r => { const x = at.get(less.get(r.id)); return !x ? r : rows.some(o => o.id === x.id) ? null : { ...r, ...x }; }).filter(Boolean);
  }
  return { of, all, tiles, id: async () => (await at$()).rules, any: async id => (await all()).some(r => r.about.includes(N(id))) };      // any: whether a rule is for this entity
};
Object.assign(module.exports, { BORN, holds, told, aloneIn });
