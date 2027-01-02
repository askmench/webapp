// @ts-check
// App 10957 on mench.com: Superpowers (@Superpowers). The skills that come with a superpower: how what it is for is done here. What Mench is, in full: https://mench.com/about
'use strict';
/* A skill (@Skill, apps/7704290.js) that references a superpower by itself, on a line of its own, comes with it: the AI model of whoever holds that superpower goes by it, for as long as they hold it, and nobody else's does. So how guests are answered is
   written once, and whoever is given Guest Answering has it the same day, until that is taken back.

   Whose counts (counts):
     open to everyone     of whoever writes what the site works by: an administrator, and whoever was given @MayChangeRules. For everybody who holds the superpower, wherever that is
     kept to a space      of whoever runs that space, and of those above: for whoever holds it there, in what is asked of that space or of none
     kept to somebody     of those above, for them alone
   What names the superpower that gives everything (@SuperpowerOfIdeation) is about administrators, and not how one thing is done: nothing comes with that one.
   What anybody else writes about a superpower is what they say, and leads nobody's AI. One that gives way to another intent, as whoever may decide that said (apps/3904406.tied.js, gone), is told by the words of that one.

   An answer is told whole those that bear on what is asked, and of the others their titles, so that nothing is spent on what has nothing to do with it (apps/7723776.context.js). Genie, which answers a guest, is told those of whoever asks it that come with what
   lets them answer guests (`giving`, apps/7704294.js). Only what everybody who reads the answer may read is told. */
const mench = require('../interactions'), { made } = require('../memory'), spaces = require('../spaces'), limits = require('../limits'), born = require('../born');
const { MENTION } = require('../ids'), { IDEATION } = require('../rights'), { parse } = /** @type {any} */ (require('./7704290')), { aloneIn } = /** @type {any} */ (require('./10430366'));
const skill = require('../skills').reads({ GoByWhatComesWithASuperpower: { may: 'others count', lists: { skills: 'of, says', 'others?': 'one' } } });      // what a model is told, as Mench has it
const MOST = require('../numbers')({ each: 'CharactersToldOfASuperpowersSkill', all: 'SuperpowersSkillsToldOfAnAnswer' });
const N = Number, cut = (/** @type {string} */ t, /** @type {number} */ n) => (t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + ' …' : t);

/** @typedef {{ id: number, version: number, hashtag: string, creator: number, name: string, when: string, how: string, of: number[], kept: number[] }} Skill `of`: the superpowers it comes with; `kept`: whom it is kept to */
/* Whether one is told whoever holds these. Pure
     r    the skill
     at   { me, holds: Map(a superpower they hold → { all: everywhere, at: [the spaces it is for, with those under them] }), by: Set (who writes what the site works by), isSpace(id), opens: Set (the spaces they are in), runs(space): who runs it, asked: Set (the spaces it is asked in), or none } */
function counts(/** @type {Skill} */ r, /** @type {any} */ at, /** @type {Set<number> | null} */ of = null) {
  // The same superpower must both grant the action and be held where the skill applies.
  const its = r.of.filter(id => (!of || of.has(id)) && at.holds.has(id)); if (!its.length) return false; if (!r.kept.length) return at.by.has(r.creator);
  return r.kept.some(id => (!at.isSpace(id) ? id === at.me && at.by.has(r.creator) : at.opens.has(id) && (!at.asked.size || at.asked.has(id)) && (at.by.has(r.creator) || at.runs(id).includes(r.creator)) && its.some(p => { const h = at.holds.get(p); return h.all || h.at.includes(id); })));
}
// one in one piece, as a model is told it: what it is for, and how
const saysOf = (/** @type {Skill} */ r) => { const more = [r.when, r.how].filter(Boolean).join('\n').trim(); return r.name + (more ? (/[.!?:]$/.test(r.name) ? '\n' : ':\n') + more : ''); };
/** As a model is told them; '' where there are none @param {{ of: string, says: string, whole: boolean }[]} list */
const told = list => {
  if (!list.length) return '';
  const skills = [], others = [];
  for (const { of, says, whole } of list) {
    if (whole) skills.push({ of, says });
    else others.push({ one: says });
  }
  return skill('GoByWhatComesWithASuperpower', { skills, others, 'others count': others.length });
};

/* q, pub           the database, and the names in a text
   rights           who holds which (rights.js)
   by()             whose skills the site works by
   tells(them, ids) which of these everybody who reads the answer may read (readers.js)
   gone()           which intents give way, and to which: Map(number → number)
   past()           which intents hold no more today, by what they say themselves: Map, by their number (apps/7723776.until.js)
   rank             the texts that bear on what is asked, best first (apps/7723776.context.js) */
/** @param {{ q: Mench.Query, pub: any, rights: any, by: () => Promise<any[]>, tells: (them: any, ids: number[]) => Promise<Set<number>>, gone?: () => Promise<Map<number, number>>, past?: () => Promise<Map<number, any>>, rank: (asked: string, docs: any[], said?: string) => { doc: any }[] }} at */
module.exports = ({ q, pub, rights, by, tells, gone = async () => new Map(), past = async () => new Map(), rank }) => {
  // these intents as skills: each with its name, when it is for and how it goes
  const read = async (/** @type {any[]} */ rows) => { const names = rows.length ? await pub.lookup(q, rows.map(r => r.body), []) : null; return rows.map(r => { const x = parse(pub.named(r.body, names)); return { id: N(r.id), version: N(r.version), hashtag: r.hashtag, creator: N(r.creator), name: x.name, when: x.when, how: x.how }; }); };
  /** Every skill that comes with a superpower, in the order they were written @returns {Promise<Skill[]>} */
  const every = () => made('the skills that come with the superpowers', async () => {
    const at = await born.idsOf(q, ['Skill', 'Skills']), kinds = [N(at.skill), N(at.skills)].filter(Boolean), powers = (await rights.powers()).filter((/** @type {any} */ p) => p.born !== IDEATION).map((/** @type {any} */ p) => p.id); if (!kinds.length || !powers.length) return [];
    const rows = [...new Map((await mench.links(q, { with: { p: 'intent_in' }, entity_in: powers, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, if: `coalesce(l.value, '') = ''` }, 'p.id, p.version, p.hashtag, p.body, p.entity_creator AS creator', 'p.id')).map(r => [N(r.id), r])).values()].filter(r => { const alone = aloneIn(r.body); return alone.some((/** @type {number} */ id) => kinds.includes(id)) && alone.some((/** @type {number} */ id) => powers.includes(id)); });
    const { kept } = await limits.whom(q, rows.map(r => N(r.id))); return (await read(rows)).map((x, i) => ({ ...x, of: aloneIn(rows[i].body).filter((/** @type {number} */ id) => powers.includes(id)), kept: kept.get(x.id) || [] })).filter(r => r.name);
  }, { of: rows => rows.map((/** @type {any} */ r) => r.id) });
  // those that are told this member, in what is asked of these spaces. `of`: of these superpowers alone
  async function theirs(/** @type {any} */ me, /** @type {number[]} */ asked, /** @type {Set<number> | null} */ of = null) {
    const all = me ? await every() : []; if (!all.length) return [];
    const holds = await rights.carried(me.id); if (!holds.size) return []; const p = await spaces.now(), at = { me: N(me.id), holds, by: new Set((await by()).map(N)), isSpace: (/** @type {any} */ id) => p.byId.has(N(id)), opens: spaces.stand(p, N(me.id)).opens, runs: (/** @type {any} */ id) => [...spaces.runners(p, id)], asked: new Set(asked.filter(id => p.byId.has(id)).flatMap(id => [id, ...spaces.above(p, id)])) };
    const less = await gone(), over = await past(), rows = all.filter(r => !over.has(r.id) && counts(r, at, of)), ids = new Set(rows.map(r => r.id)), held = rows.filter(r => !ids.has(/** @type {number} */ (less.get(r.id)))), to = [...new Set(held.map(r => less.get(r.id)).filter(Boolean))]; if (!to.length) return held;      // (once, where the one that holds comes with a superpower of theirs as well)
    const its = new Map((await read(await mench.intents(q, { id: to, body: mench.SOME }, 'p.id, p.version, p.hashtag, p.body, p.entity_creator AS creator'))).map(x => [x.id, x])); return held.map(r => ({ ...r, ...its.get(/** @type {number} */ (less.get(r.id))) }));
  }
  /* What an answer to somebody is told of them: [{ id, tag, of: the superpowers it comes with, by name, says: all of it, or its title, whole }], what bears on the question first.
       me, them   who asks, and everybody who reads the answer
       of         the entities the question is of: [ids], the spaces it is asked in among them
       asked, said   the words of the question, and of the conversation above it */
  async function of({ me = null, them = { open: true }, of: names = [], asked = '', said = '' }) {
    const some = await theirs(me, names.map(N)), may = some.length ? await tells(them, some.map(r => r.id)) : new Set(), list = some.filter(r => may.has(r.id)); if (!list.length) return [];
    const most = MOST.all; if (most === 0) return [];
    const called = new Map((await rights.powers()).map((/** @type {any} */ p) => [p.id, p.name])), docs = new Map(list.map(r => [r.id, { id: r.id, title: [r.name, ...r.of.map(id => called.get(id))].join(' '), text: r.when + '\n' + r.how }])), near = rank(asked, [...docs.values()], said).slice(0, most).map(x => x.doc.id), whole = new Set(near);
    const row = (/** @type {Skill} */ r) => ({ id: r.id, tag: r.hashtag, of: r.of.map(id => called.get(id)).filter(Boolean).join(', '), whole: whole.has(r.id), says: whole.has(r.id) ? cut(saysOf(r), MOST.each) : '#' + r.hashtag + ': ' + r.name });
    return [...near.map(id => list.find(r => r.id === id)), ...list.filter(r => !whole.has(r.id)).slice(-most)].map(r => row(/** @type {Skill} */ (r)));
  }
  /** Those this member is told that come with what lets them take this key action in a space, as the skills of that space are (apps/7704290.js, forSpace) @param {any} me @param {string} action @param {number} space */
  async function giving(me, action, space) {
    const a = (await rights.actions()).find((/** @type {any} */ x) => x.born === action.toLowerCase()); if (!a || !me) return [];
    return (await theirs(me, [N(space)], new Set(a.under.map((/** @type {any} */ x) => x.id)))).map(r => ({ id: r.id, version: r.version, hashtag: r.hashtag, creator: r.creator, name: r.name, when: r.when, how: r.how, listings: [], scope: { every: true, ids: [], off: 0 } }));
  }
  /** Those that count, by the superpower they come with, as its page lists them to one reader: Map(its number → [{ tag, title, in: the space it is kept to }]) @param {any} me */
  async function listed(me) {
    const all = me ? await every() : [], out = new Map(); if (!all.length) return out; const may = await tells({ who: [N(me.id)] }, all.map(r => r.id)), from = new Set((await by()).map(N)), p = await spaces.now();
    for (const r of all) { const at = r.kept.map(id => p.byId.get(id)).filter(Boolean); if ((r.creator !== N(me.id) && !may.has(r.id)) || !(from.has(r.creator) || at.some(t => spaces.runners(p, t.id).has(r.creator)))) continue; for (const id of r.of) out.set(id, [...(out.get(id) || []), { tag: r.hashtag, title: r.name, in: at.length ? at.map(t => t.name).join(', ') : undefined }]); }
    return out;
  }
  return { every, of, giving, listed, id: async () => N(await born.idOf(q, 'Superpowers')) || 0 };
};
Object.assign(module.exports, { counts, told, saysOf });
