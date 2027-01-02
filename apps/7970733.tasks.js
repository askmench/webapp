// App 7970733 on mench.com, Listing Studio: what its rules ask of the listings, as tasks. What Mench is, in full: https://mench.com/about
'use strict';
/* Whoever may change the listings makes a task of a rule. It is titled as the rule is, says why in its words, and leads to a step for each listing that does not do it yet: a task of its own, which says how far that listing is and can be
   given to somebody else. All of it is the task of whoever made it, in the nearest space every one of these listings is in.

   What such a task is of is said by what it references, and kept nowhere else: the app, what the rule measures and the channels it names, and a step its listing besides. So a rule has one open task for whoever reads it (of), and one whose
   lines say something else since is the task of no rule any more.

   A step is finished by itself once its listing does what was asked, and the task after its last step: the job @JobListingTasks looks as whoever made it, and says so in their name (look). One that somebody cancelled stays as it is. */
const mench = require('../interactions'), given = require('../given'), { MENTION, NEXT } = require('../ids');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on Mench
const N = Number, low = s => String(s ?? '').trim().toLowerCase().replace(/^#/, ''), inert = v => String(v || '').replace(/[\r\n]+/g, ' ').replace(/([@#])/g, '$1⁠').trim();      // (a name or a text from elsewhere references nothing)
const SIGN = { '>=': '≥', '<=': '≤' };

/** How far a listing is from what a rule asks: "Photos 8 (≥ 24)". Of what differs from channel to channel, the one that is furthest off is the one that counts
 *  @param {{ when: { key: string, op: string, n: number }[] }} r @param {Record<string, number | null>[]} is what is counted of it on each channel that does not do it yet @param {(key: string) => string} called */
function farOf(r, is, called) {
  return [...new Set(r.when.map(w => w.key))].map(k => { const all = is.map(x => x[k]).filter(v => v !== null && v !== undefined).map(N), want = r.when.filter(w => w.key === k), most = want.every(w => w.op.startsWith('<')), v = all.length ? (most ? Math.max(...all) : Math.min(...all)) : null;
    return called(k) + ' ' + (v === null ? '–' : Math.round(v * 10) / 10) + ' (' + want.map(w => (SIGN[w.op] || w.op) + ' ' + w.n).join(', ') + ')'; }).join(', ');
}

/* `studio(me)`: the listings as the rules weigh them (read, apps/7970733.js); `readable(id)`: in SQL, whether the member of this number may read the intent `p`; `as(id)`: a member as the server acts for them; `spaces`: spaces.js */
module.exports = ({ q, pub, tasks, born, studio, readable, as, spaces, past = () => false, log = () => {} }) => {
  const ids = async () => { const at = await born.idsOf(q, ['ListingStudio', 'todo']); return { app: N(at.listingstudio) || 0, todo: N(at.todo) || 0 }; };
  // what a rule measures, and the channels it names, by the numbers of their entities; and whether an intent references just these of them
  const marksOf = (got, r) => [...new Set([...r.when.map(w => got.measures.get(w.key)), ...r.ch.map(c => got.sites.get(c))])].filter(Boolean), is = (got, x, marks) => marks.length > 0 && marks.every(m => x.of.has(m)) && ![...got.measures.values(), ...got.sites.values()].some(m => x.of.has(m) && !marks.includes(m));
  /* The tasks of this app that lead to steps, the newest first: [{ id, h, by: who made it, of: what it references, steps: [{ id, h, of }] }]. Those `me` may read or, where nobody asks, everybody's */
  async function all(me) {
    const k = await ids(); if (!k.app || !k.todo) return [];
    const its = await mench.links(q, { with: { p: 'intent_in' }, entity_in: k.app, entity_type: MENTION, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, ...(me ? { if: readable(me.id) } : {}) }, 'DISTINCT p.id, p.hashtag, p.entity_creator AS by', 'p.id DESC'); if (!its.length) return [];
    const list = its.map(p => N(p.id)), leads = await mench.links(q, { entity_type: NEXT, intent_in: list, intent_out: list, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, l.intent_out', 'l.id'), of = new Map(list.map(id => [id, new Set()])), at = new Map(its.map(p => [N(p.id), p.hashtag]));
    for (const l of leads.length ? await mench.links(q, { intent_in: list, entity_type: MENTION, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in') : []) of.get(N(l.intent_in)).add(N(l.entity_in));
    return its.map(p => ({ id: N(p.id), h: p.hashtag, by: N(p.by), of: of.get(N(p.id)), steps: [...new Set(leads.filter(l => N(l.intent_in) === N(p.id)).map(l => N(l.intent_out)))].map(id => ({ id, h: at.get(id), of: of.get(id) })) })).filter(t => t.steps.length && t.of.has(k.todo));
  }
  // of these tasks, and of their steps, those that are not done
  const undone = async (its, me) => (its.length ? await tasks.undone(its.flatMap(t => [t.id, ...t.steps.map(s => s.id)]), me) : new Map());
  /** The open task of each of these rules, for whoever asks: Map(the rule → { h, of: how many steps it has, done: how many of these are done, at: Map(the number of a listing → its step, where that is open) }) */
  async function of(me, got) {
    const its = await all(me), left = await undone(its, me), out = new Map();
    for (const r of got.said) { const marks = marksOf(got, r), t = its.find(x => left.has(x.id) && is(got, x, marks)); if (!t) continue; const open = t.steps.filter(s => left.has(s.id)); out.set(r, { h: t.h, of: t.steps.length, done: t.steps.length - open.length, at: new Map(got.rows.flatMap(x => { const s = open.find(y => y.of.has(x.id)); return s ? [[x.id, s.h]] : []; })) }); }
    return out;
  }
  /* A rule made into a task: { ok, task, steps }, or the one there is ({ had }). Its steps are written with it, so nobody ever finds it without them */
  async function make(site, me, rule) {
    const got = await studio(me); if (!got) throw new pub.Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment")); const r = (got.said || []).find(x => low(x.h) === low(rule)); if (!r) throw new pub.Say(Sx('SayThatIsNoLongerThere', "That is no longer there"));
    const its = got.rows.map(x => ({ x, on: (x.todo.find(t => t.r === r) || { on: [] }).on })).filter(y => y.on.length); if (!its.length) throw new pub.Say(Sx('SayEveryListingDoesItAlready', "Every {listing} does it already"));
    const had = (await of(me, got)).get(r); if (had) return { ok: true, task: had.h, steps: had.of, had: true };
    const k = await ids(), marks = marksOf(got, r), names = new Map((await mench.entities(q, { id: [k.app, k.todo, ...marks, ...got.measures.values()] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), u])); if (!names.has(k.app) || !names.has(k.todo) || !marks.length) throw new pub.Say(Sx('SayItIsWrittenWhenTheServerStartsTryAgainInAMin9yhi', "It is written when the server starts. Try again in a minute."));
    const held = await spaces.now(), { opens } = await spaces.of(me), lists = its.map(y => y.x.spaces || []), at = (lists[0] || []).find(id => opens.has(id) && lists.every(l => l.includes(id))), home = at && held.byId.get(at), refs = [k.app, ...marks].map(id => '@' + names.get(id).handle), todo = '@' + names.get(k.todo).handle, mine = given.now.mark + me.handle;
    const step = ({ x, on }) => [inert(x.t) + ': ' + inert(farOf(r, on.map(c => c.is), key => (names.get(got.measures.get(key)) || { name: key }).name)), '', '@' + x.h, ...refs, todo, mine];
    const done = await tasks.create(site, me, { text: [inert(r.title), '', inert(r.about), '', ...refs, todo, mine].join('\n'), private: true, space: home ? home.handle : undefined, importing: past(me) },
      { leads: async (run, keeps) => { const out = []; for (const y of its) { const lines = step(y); out.push('#' + (await pub.writeOne(run, { site, me: { id: me.id }, text: [...lines, ...keeps.filter(l => !lines.includes(l))].join('\n') })).hashtag); } return out; } });
    log('[studio] member ' + me.id + ' made a task of #' + r.h + ', with ' + its.length + ' steps: #' + done.hashtag); return { ok: true, task: done.hashtag, steps: its.length };
  }
  /** The work of the job @JobListingTasks: the steps whose listing does by now what was asked of it are finished, and each task after its last one. What it did, in words, or '' @param {any} site */
  async function look(site) {
    const every = await all(null); let steps = 0, whole = 0;
    for (const by of new Set(every.map(t => t.by))) {
      const me = await as(by), its = me ? every.filter(t => t.by === by) : [], left = await undone(its, me), open = its.filter(t => left.has(t.id)), got = open.length ? await studio(me).catch(() => null) : null; if (!got || !got.rows) continue; const finish = h => tasks.settle({ ...me, site: site.id }, { task: h, state: 'Finished' });
      for (const t of open) { const r = got.said.find(x => is(got, t, marksOf(got, x))); if (!r) continue; let over = 0;
        for (const s of t.steps) { const x = left.has(s.id) && got.rows.find(y => s.of.has(y.id)); if (!left.has(s.id)) over++; else if (x && !x.todo.some(y => y.r === r)) { await finish(s.h); over++; steps++; } }
        if (over === t.steps.length) { await finish(t.h); whole++; } }
    }
    return steps || whole ? [steps ? (steps === 1 ? '1 listing does' : steps + ' listings do') + ' what was asked' : '', whole ? (whole === 1 ? '1 task is' : whole + ' tasks are') + ' finished' : ''].filter(Boolean).join(', ') : '';
  }
  return { of, make, look };
};
Object.assign(module.exports, { farOf });
