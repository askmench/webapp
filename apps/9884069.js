// App 9884069 on mench.com: Goals (@Goals). What a space wants to reach and by when: each goal with its key results, how far it is, and whether it keeps up with its time.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A goal is a task (apps/3897375.js) that references @Goals as well. So it has people, a space and a day it is due, is read by whoever reads a task, stands in Tasks, and is finished as one is: nothing of that is said again
   here. What it adds, all of it on Mench:

     a key result      a step of the goal: an intent it leads to, with a line `@KeyResults 70 → 85 %`: the number it begins at, the one it is to reach, and what they count. One number alone is the one to reach, from nothing;
                       what stands between the two decides nothing ("70 to 85 %" is the same). A step with no such line is done or it is not. One that is a goal itself is as far as that goal is
     its number        one that references an entity under @KeyResultNumbers (@CancellationRate) takes it from the bookings, the ratings and the homes of whoever wrote it, once a day, and nobody types it (apps/9884069.numbers.js)
     where it stands   the key result stands on the list @WhereAResultStands (listed.js) within its goal: a link by whoever says it, its value the number. A number said anew takes the place of the one before, so every one
                       that was ever said is on Mench, with who said it and when
     a pattern         an intent that references @Goals and leads to key results, and is no task: a goal for everyone, which somebody shares in Marketplace. It is nobody's to do, and has no day. Whoever joins it has a goal of their own, and how all of
                       them are getting on is counted together (apps/9884069.joined.js)
     what it is of     besides its space a goal can be of anything: an agent, a home, a city, each named on a line of its own (`of`). Whoever answers as that agent, or a question about that home, is told it with how far it is (told)

   How far a key result is: what part of the way from the one number to the other it has made, never less than none and never more than all of it. One that reached its number is Finished in its goal, as any step is, and open again
   where it falls short later; one somebody set to Finished is reached, and one that is Cancelled counts for nothing. A goal is as far as its key results are on average.
   Behind is a goal that is further back than the part of its time that is gone, by more points than @PointsBehindAGoalMayBe says; late is one whose day is over. Its time begins on the day it says it starts, or the day it was written. */
const mench = require('../interactions'), listOrder = require('../listorder'), spaces = require('../spaces'), zones = require('../zones'), together = require('../together'), often = require('../often'), { made } = require('../memory');
const { idsOf } = require('../born'), { NEXT, MENTION, INTENT, CHOOSE, LISTED_INTENT: LISTED } = require('../ids');
const { inert, oneLine, whole } = require('./7663199'), { aloneIn } = require('./10430366'), { KeyResultNumbers: TAKES } = require('./9884069.menus');
const Sx = require('../say');
const MOST = require('../numbers')({ name: 'CharactersInAName', about: 'CharactersInADescription', unit: 'CharactersInAUnit', results: 'KeyResultsOfAGoal', behind: 'PointsBehindAGoalMayBe', hour: 'GoalChangesAnHour', days: 'DaysOfAGoalForEveryone' });
const N = Number, DAY = 86400000, READ = 200, low = v => String(v ?? '').trim().replace(/^[@#]/, '').toLowerCase();

/* ---------- what needs no database ---------- */
// a number as somebody writes one, 1,250.5 or -3. A dash behind a digit stands between two numbers, and is no sign of the second
const NUMBER = /(?:(?<!\d\s?)-)?\d[\d,]*(?:\.\d+)?/g, SIGN = /^(?:\p{Sc}|[A-Z]{1,3}\$|[A-Z]{3})$/u;
const asNumber = s => N(String(s).replace(/,/g, '')), short = n => String(Math.round(n * 1e6) / 1e6);
/** The number somebody says, or null @param {any} v */
function numberOf(v) { const all = String(v ?? '').match(NUMBER) || []; return all.length === 1 && Number.isFinite(asNumber(all[0])) && Math.abs(asNumber(all[0])) < 1e12 ? asNumber(all[0]) : null; }
/** What the line of a key result says: { from, to, unit: what they count, sign: what stands before them ($) }, or null @param {any} value */
function targetOf(value) {
  const s = String(value ?? '').trim(), all = [...s.matchAll(NUMBER)].slice(0, 2); if (!all.length) return null; const last = all[all.length - 1], first = all[0], sign = s.slice(0, first.index).trim();
  const from = all.length > 1 ? asNumber(first[0]) : 0, to = asNumber(last[0]); if (![from, to].every(n => Number.isFinite(n) && Math.abs(n) < 1e12)) return null;
  return { from, to, unit: s.slice(last.index + last[0].length).trim().slice(0, MOST.unit), sign: SIGN.test(sign) ? sign : '' };
}
/** The same as such a line says it @param {{ from: number, to: number, unit?: string, sign?: string }} t */
const sayTarget = t => (t.sign ? t.sign + (/[A-Za-z]$/.test(t.sign) ? ' ' : '') : '') + short(t.from) + ' → ' + short(t.to) + (t.unit ? ' ' + t.unit : '');
/** How far a number is on the way of a key result, from 0 to 1, as the page reckons it too while somebody types (glFar, 9884069.page.js) @param {{ from: number, to: number }} t @param {number | null} now */
const farOf = (t, now) => (now === null || now === undefined ? 0 : t.to === t.from ? (now >= t.to ? 1 : 0) : Math.max(0, Math.min(1, (now - t.from) / (t.to - t.from))));
/** How a goal keeps up with its time: { pace, gone: what part of its time is over, from 0 to 1, or null }. The days are "2026-12-31" @param {{ far: number, done?: boolean, begins: string, due: string }} g @param {string} today @param {number} points */
function paceOf(g, today, points) {
  const at = d => Date.parse(String(d || '').slice(0, 10)), due = at(g.due), begins = at(g.begins), now = at(today), all = due - begins, gone = Number.isNaN(due) ? null : all > 0 ? Math.max(0, Math.min(1, (now - begins) / all)) : now >= due ? 1 : 0;
  return { gone, pace: g.done || g.far >= 1 ? 'reached' : gone === null ? 'open' : now > due ? 'late' : Math.round((gone - g.far) * 100) > points ? 'behind' : 'track' };
}
// the words of an intent without the lines that only wire it: its first line, and the rest
const wire = l => /^\s*[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9]/.test(l), partsOf = text => { const [title = '', ...rest] = whole(text).trim().split('\n').filter(l => !wire(l)); return { title: title.trim(), about: rest.join('\n').replace(/\n{3,}/g, '\n\n').trim() }; };

/* q, pool     the database.   pub: Say, Refuse, writes an intent
   tasks       what a goal is as a task (apps/3897375.js)
   reads(me)   SQL that is true of an intent `p` this member may read
   source      the words of an intent as its writer has them: (site, hashtag, me) → { id, text }
   guard       whether a member may name what a text names
   goes(who)   the skills, open to everybody, that people and spaces go by: Map(who → [intent]);  skills(ids, me): these skills, as this member may read them: [{ id, tag, title, took }]
   numbers     what a key result takes by itself (apps/9884069.numbers.js): ids(), days(key), say(me, goal, how);  as(id)  a member, as the server acts for them
   changed()   something was written: what is kept of it elsewhere is read anew */
module.exports = ({ q, pool, pub, tasks, reads, source, guard = async () => {}, goes = async () => new Map(), skills = async () => [], numbers = null, as = async () => null, changed = () => {}, log = () => {} }) => {
  const { Say, Refuse } = pub, wrote = often(() => MOST.hour, { of: { type: INTENT, app: 'Goals' } });
  const signed = me => { if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); if (!wrote(me.id)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later")); };
  const known = () => made('the entities of Goals', async () => { const ids = await idsOf(q, ['Goals', 'KeyResults', 'WhereAResultStands', 'todo']), k = { goals: N(ids.goals), results: N(ids.keyresults), stands: N(ids.wherearesultstands), todo: N(ids.todo) }; return Object.values(k).every(Boolean) ? k : null; });
  const ready = async () => { const k = await known(); if (!k) throw new Say(Sx('SayGoalsAreBeingPreparedTryAgainInAMinute29di', "{Goals} are being prepared. Try again in a minute")); return k; };
  const handles = async (...ids) => new Map((await mench.entities(q, { id: ids.filter(Boolean) }, 'id, handle')).map(u => [N(u.id), u.handle]));
  const wordsOf = async ids => { const rows = ids.length ? await mench.intents(q, { id: ids }, 'id, hashtag, body, entity_creator AS creator') : [], names = await pub.lookup(q, rows.map(r => r.body)); return new Map(rows.map(r => [N(r.id), { tag: r.hashtag, by: N(r.creator), alone: aloneIn(r.body), ...partsOf(pub.named(r.body, names)) }])); };
  const targets = async (ids, k) => { const out = new Map(); if (ids.length) for (const l of await mench.links(q, { entity_type: MENTION, intent_in: ids, entity_in: k.results, entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, value', 'id')) if (!out.has(N(l.intent_in))) { const t = targetOf(l.value); if (t) out.set(N(l.intent_in), t); } return out; };

  // which number each of these key results takes by itself: Map(the key result → what the code calls that number)
  const takers = async ids => { const at = numbers ? await numbers.ids() : new Map(), out = new Map(); if (ids.length && at.size) for (const l of await mench.links(q, { entity_type: MENTION, intent_in: ids, entity_in: [...at.keys()], entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, entity_in', 'id')) if (!out.has(N(l.intent_in))) out.set(N(l.intent_in), at.get(N(l.entity_in))); return out; };

  /* ---------- the goals a member reads ---------- */
  /** Each with its key results, how far each is and how it keeps up with its time, the newest first. `only`: the one with this hashtag @param {any} me @param {string} [only] */
  async function read(me, only = '') {
    const k = await known(); if (!k || !me) return []; const all = (await tasks.naming(me, [k.goals], READ, only)).filter(t => !t.archived), ids = all.map(t => t.id); if (!ids.length) return [];
    const under = await tasks.under(me, ids), steps = [...new Set([...under.values()].flat().map(s => s.id))], p = await spaces.now(), z = await zones.now(q);
    const [words, aims, takes, stands, said] = await Promise.all([wordsOf([...ids, ...steps]), targets(steps, k), takers(steps), steps.length ? mench.links(q, { entity_type: LISTED, entity_out: k.stands, intent_out: ids, intent_in: steps }, 'id, intent_in, intent_out, value', 'id') : [],
      steps.length ? mench.interactions(q, { entity_type: LISTED, entity_out: k.stands, intent_out: ids, intent_in: steps }, 'id, intent_in, intent_out, value, time, entity_creator AS by', 'id') : []]);
    const key = r => N(r.intent_out) + ':' + N(r.intent_in), last = new Map(stands.map(r => [key(r), N(r.id)])), line = new Map(); for (const r of said) if (last.has(key(r)) && N(r.id) <= last.get(key(r)) && numberOf(r.value) !== null) line.set(key(r), [...(line.get(key(r)) || []), r]);
    const people = await handles(...new Set(said.map(r => N(r.by)))), tops = new Map(all.map(t => [t.id, t])), far = new Map(), names = new Map([...p.byId.values()].map(s => [low(s.handle), s]));
    const results = t => (under.get(t.id) || []).map(s => { const w = words.get(s.id) || {}, aim = aims.get(s.id) || null, own = line.get(t.id + ':' + s.id) || [], r = own[own.length - 1], now = r ? numberOf(r.value) : null;
      return { id: s.id, tag: w.tag, title: w.title || '#' + w.tag, state: s.state, done: s.done || undefined, out: s.state === 'Cancelled' || undefined, task: s.task, goal: tops.has(s.id) || undefined, far: 0, wrote: w.by, ...(aim ? { aim, takes: takes.get(s.id), days: takes.has(s.id) ? numbers.days(takes.get(s.id)) : undefined, now, at: r && r.time, by: r && people.get(N(r.by)), said: own.slice(-24).map(x => [x.time, numberOf(x.value)]) } : {}) }; });
    const whole$ = new Map(all.map(t => [t.id, results(t)])), farAt = (id, seen = new Set()) => { if (far.has(id)) return far.get(id); const t = tops.get(id); seen.add(id);
      const of = whole$.get(id).filter(r => !r.out), each = of.map(r => (r.done ? 1 : r.goal && !seen.has(r.id) ? farAt(r.id, seen) : r.aim ? farOf(r.aim, r.now) : 0)); of.forEach((r, i) => { r.far = each[i]; }); const v = t.done && t.state !== 'Cancelled' ? 1 : each.length ? each.reduce((a, b) => a + b, 0) / each.length : 0; far.set(id, v); return v; };
    return all.map(t => { const s = t.space ? names.get(low(t.space.handle)) : null, w = words.get(t.id) || {}, today = zones.dayIn(s ? z.of(s.id) : z.site), begins = (t.start || new Date(t.time || Date.now()).toISOString()).slice(0, 10), v = farAt(t.id), its = whole$.get(t.id), keeps = (far, done) => paceOf({ far, done, begins, due: t.due }, today, MOST.behind);
      return { id: t.id, by: w.by || 0, of: (w.alone || []).filter(id => id !== k.goals && id !== k.todo), steps: its.map(r => r.id), makers: its.map(r => r.wrote), tag: t.hashtag, title: t.title, about: w.about || '', space: t.space, home: s ? s.id : 0, people: t.people, due: t.due, begins, state: t.state, done: t.done, out: t.state === 'Cancelled' || undefined, private: t.private, mine: t.mine || undefined, forMe: t.forMe, far: v, none: !its.length || undefined, ...keeps(v, t.done), results: its.map(({ id, wrote: writer, ...r }) => ({ ...r, pace: r.out || !(r.aim || r.goal) ? undefined : keeps(r.far, r.done).pace })), may: { say: t.on || undefined, set: t.set || undefined } }; });
  }
  // the goals that are this member's to see on a dashboard: those of the spaces they open or run, and their own, wherever they stand. (One a stranger left open to everyone is found in Marketplace)
  const theirs = async (me, all) => { const how = await spaces.of(me); return all.filter(g => (g.home ? how.opens.has(g.home) || how.runs.has(g.home) : false) || g.mine || g.forMe); };
  const bare = ({ id, by, of, home, steps, makers, ...g }) => g;
  // ...and what each goal is of, besides its space: an agent, a home, a city
  const named = async goals => { const at = new Map((goals.some(g => g.of.length) ? await mench.entities(q, { id: [...new Set(goals.flatMap(g => g.of))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), { handle: u.handle, name: u.name, cover: u.cover }])); return goals.map(g => ({ ...bare(g), of: g.of.length ? g.of.map(id => at.get(id)).filter(Boolean) : undefined })); };
  // what goals are of at all, whoever reads them: most entities have none, and nothing more is asked for those
  const aimed = () => made('what goals are of', async () => { const k = await known(); return new Set(!k ? [] : (await q(`SELECT DISTINCT a.entity_in AS id FROM mench.active_links g JOIN mench.active_links a ON a.intent_in = g.intent_in AND a.entity_in IS NOT NULL AND a.entity_out IS NULL AND a.intent_out IS NULL WHERE g.entity_in = $1 AND g.entity_type = ${MENTION} AND g.intent_in IS NOT NULL AND g.entity_out IS NULL AND g.intent_out IS NULL AND coalesce(g.value, '') = ''`, [k.goals])).map(r => N(r.id))); }, { of: [] });

  /** GET /api/goals: the dashboard. `space`: of that one and of those under it, else of all. `who`: the people of a space, whom a goal of it can be given to. `add`: what the window of a new one needs alone, with the pattern it is begun with (`like`)
   *  `join`: for whom this member may join a goal for everyone. `numbers`: what each number a key result can take by itself is today, for a goal of this space and of what it names
   *  @param {any} me @param {{ space?: string, who?: string, add?: any, like?: string, join?: string, numbers?: any, of?: string }} [at] */
  async function page(me, { space = '', who = '', add: fresh = '', like = '', join: for$ = '', numbers: count$ = '', of: what = '' } = {}) {
    if (for$) return whom(me, for$);
    if (!me) return { signin: true }; const k = await known(); if (!k) return { ok: true, ready: false, spaces: [], goals: [] };
    const p = await spaces.now(), how = await spaces.of(me), open = id => how.opens.has(id) || how.runs.has(id);
    if (who) { const s = spaces.find(p, who); if (!s || !open(s.id)) throw new Refuse(Sx('SayIsNotASpaceOfYours6fn0', "@{} is not {a space} of yours", low(who))); return { ok: true, people: await folk(p, s.id) }; }
    if (count$) { const s = space ? spaces.find(p, space) : null, u = what ? await ofWhat(what) : null; if (space && (!s || !open(s.id))) throw new Refuse(Sx('SayIsNotASpaceOfYours6fn0', "@{} is not {a space} of yours", low(space))); const got = numbers ? await numbers.say(me, { space: s ? s.id : 0, of: u ? [N(u.id)] : [] }) : { none: true }; return { ok: true, ...got }; }
    if (fresh) return { ok: true, most: MOST.results, today: zones.dayIn((await zones.now(q)).site), spaces: spaces.order(p).map(id => p.byId.get(id)).filter(s => !s.archived && open(s.id)).map(s => ({ handle: s.handle, name: s.name, cover: s.cover, level: spaces.level(p, s.id) })), like: like ? (await patterns(me)).filter(g => low(g.tag) === low(like)).map(({ id, writer, of, ...g }) => g)[0] || null : null };
    const one = space ? spaces.find(p, space) : null; if (space && (!one || !open(one.id))) throw new Refuse(Sx('SayIsNotASpaceOfYours6fn0', "@{} is not {a space} of yours", low(space)));
    const all = await theirs(me, await read(me)), at = one ? new Set([one.id, ...spaces.under(p, one.id)]) : null, count = id => { const its = new Set([id, ...spaces.under(p, id)]); return all.filter(g => its.has(g.home)).length; };
    const list = spaces.order(p).map(id => p.byId.get(id)).filter(s => !s.archived && how.opens.has(s.id)); if (one && !list.includes(one)) list.unshift(one);
    return { ok: true, space: one ? one.handle : '', spaces: list.map(s => ({ handle: s.handle, name: s.name, cover: s.cover, level: spaces.level(p, s.id), n: count(s.id) })), all: all.length, today: zones.dayIn((await zones.now(q)).site), most: MOST.results,
      goals: await named(all.filter(g => !at || at.has(g.home))) };
  }
  async function folk(p, id) { const ids = [...spaces.everyone(p, id).keys()], by = new Map((ids.length ? await mench.entities(q, { id: ids }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), { handle: u.handle, name: u.name, cover: u.cover }])); return ids.map(x => by.get(x)).filter(Boolean); }

  /* ---------- in Marketplace ---------- */
  const joined = require('./9884069.joined')({ q, known, targets, numberOf, farOf, states: ids => tasks.states(ids), goes });      // who joined each goal for everyone, and how far they are
  // The patterns: what somebody shares for others to begin with, the newest first, each with its key results
  async function patterns(me) {
    const k = await known(); if (!k) return []; const on = (h, e) => `EXISTS (SELECT 1 FROM mench.active_links ${h} WHERE ${h}.intent_in = p.id AND ${h}.entity_in = :${e} AND ${h}.entity_out IS NULL AND ${h}.intent_out IS NULL`;
    const rows = await mench.intents(q, { if: `${on('g', 'goals')} AND coalesce(g.value, '') = '') AND NOT ${on('t', 'todo')}) AND ${reads(me)} AND EXISTS (SELECT 1 FROM mench.active_links n JOIN mench.active_links r ON r.intent_in = n.intent_out AND r.entity_in = :results AND r.entity_out IS NULL AND r.intent_out IS NULL WHERE n.intent_in = p.id AND n.entity_type = :next AND n.intent_out IS NOT NULL AND n.entity_in IS NULL AND n.entity_out IS NULL)`,
      given: { goals: k.goals, todo: k.todo, results: k.results, next: NEXT } }, 'p.id', 'p.id DESC', READ), ids = rows.map(r => N(r.id)); if (!ids.length) return [];
    const leads = await mench.links(q, { entity_type: NEXT, intent_in: ids, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, l.intent_out', listOrder.LEADS('l')), steps = [...new Set(leads.map(l => N(l.intent_out)))];
    const open = new Set((steps.length ? await mench.intents(q, { id: steps, if: reads(me) }, 'p.id') : []).map(r => N(r.id))), [words, aims, takes] = await Promise.all([wordsOf([...ids, ...open]), targets([...open], k), takers([...open])]);
    const by = new Map((await mench.entities(q, { id: [...new Set(ids.map(id => (words.get(id) || {}).by).filter(Boolean))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), { handle: u.handle, name: u.name }]));
    // who joined each, all together, and the skills that moved it most; where nobody can say yet, those it leads to itself
    const came = await joined.of(ids).catch(e => { log('who joined the goals was not counted: ' + e.message); return new Map(); }), own = id => leads.filter(l => N(l.intent_in) === id && !aims.has(N(l.intent_out))).map(l => ({ id: N(l.intent_out) })), use = new Map(ids.map(id => { const c = came.get(id); return [id, c && c.skills.length ? c.skills : own(id)]; })), at = new Map((await skills([...new Set([...use.values()].flat().map(s => s.id))], me).catch(e => { log('the skills of the goals were not read: ' + e.message); return []; })).map(s => [s.id, s]));
    const told = id => { const c = came.get(id), list = use.get(id).filter(s => at.has(s.id)).map(({ id: x, ...s }) => { const { id: no, ...is } = at.get(x); return { ...is, ...s }; }); return { ...(c ? { joined: c.joined, reached: c.reached || undefined, far: c.far } : {}), skills: list.length ? list : undefined }; };
    return ids.map(id => { const w = words.get(id); return { id, writer: w.by, of: w.alone.filter(x => x !== k.goals), tag: w.tag, title: w.title, about: w.about, pattern: true, shared: !me || w.by !== N(me.id) || undefined, mine: (me && w.by === N(me.id)) || undefined, by: by.get(w.by), ...told(id), results: leads.filter(l => N(l.intent_in) === id && open.has(N(l.intent_out)) && (aims.has(N(l.intent_out)) || !at.has(N(l.intent_out)))).map(l => ({ title: words.get(N(l.intent_out)).title, aim: aims.get(N(l.intent_out)) || null, takes: takes.get(N(l.intent_out)) })) }; });
  }
  /** What the tab Goals of Marketplace lists: the member's, by the space each is of, then the patterns @param {any} me */
  const tiles = async me => { const [own, shared] = await Promise.all([me ? read(me).then(all => theirs(me, all)) : [], patterns(me)]); return [...own.map(tile), ...shared.map(({ id, writer, of, ...g }) => g)]; };
  const tile = g => ({ tag: g.tag, title: g.title, about: g.about, in: g.space ? [g.space.handle] : [], home: g.space ? { handle: g.space.handle, name: g.space.name } : undefined, limited: g.private, mine: g.mine, far: g.far, pace: g.pace, due: g.due, done: g.done, results: g.results.length });
  /** The member's goals that are not over and name one of these entities, by themselves or in a key result, as `tiles` gives them: what stands over an app that one of them is about. Goals itself is named by each, and lists them
   *  @param {any} me @param {number[]} of */
  async function aims(me, of) {
    const k = await known(), on = of.map(N).filter(id => k && id !== k.goals); if (!me || !on.length) return []; const all = (await theirs(me, await read(me))).filter(g => !g.done && !g.out), ids = [...new Set(all.flatMap(g => [g.id, ...g.steps]))]; if (!ids.length) return [];
    const say = new Set((await mench.links(q, { entity_type: MENTION, intent_in: ids, entity_in: on }, 'DISTINCT l.intent_in AS id')).map(l => N(l.id))); return all.filter(g => [g.id, ...g.steps].some(id => say.has(id))).map(tile);
  }

  /** How many of a member's goals are behind, or past their day: what the left menu says beside Goals @param {any} me */
  const count = async me => (me ? (await theirs(me, await read(me))).filter(g => ['behind', 'late'].includes(g.pace) && !g.done).length : 0);

  /** The goals of a space, or of anything a goal names on a line of its own (an agent, a home, a city), that are not over, in words, for whoever answers a question about it (plans, apps/7723776.context.js): those that ask for somebody first, of the
   *  intents every reader of the answer may read (`tells`). Of anything but a space those alone that whoever asks wrote, or has, or whoever speaks for it (`speaks`), or somebody for a space that whoever asks opens: what a stranger wants to reach with an agent is no goal of it
   *  @param {number} id @param {{ me: any, tells: (ids: number[]) => Promise<Set<number>>, speaks?: Set<number> }} at @returns {Promise<{ field: string, value: string, ids: number[] }[]>} */
  async function told(id, { me, tells, speaks = new Set() }) {
    const of = N(id), p = await spaces.now(); if (!p.byId.has(of) && !(await aimed()).has(of)) return []; const how = await spaces.of(me), its = g => g.home === of || (g.of.includes(of) && !p.byId.has(of) && (!!g.mine || !!g.forMe || speaks.has(g.by) || (!!g.home && how.opens.has(g.home))));
    const mine = await read(me), all = mine.filter(g => its(g) && !g.done && !g.out), open = p.byId.has(of) ? [] : (await patterns(me)).filter(g => g.of.includes(of) && speaks.has(g.writer) && !mine.some(x => low(x.title) === low(g.title))), may = all.length || open.length ? await tells([...all.flatMap(g => [g.id, ...g.steps]), ...open.map(g => g.id)]) : new Set(), ORDER = ['late', 'behind'], place = g => (ORDER.indexOf(g.pace) + 1 || 9), pct = v => Math.round(v * 100) + '%', num = (v, aim) => (aim.sign || '') + short(v) + (aim.unit === '%' ? '%' : aim.unit ? ' ' + aim.unit : '');
    return all.filter(g => may.has(g.id)).sort((a, b) => place(a) - place(b) || String(a.due || '9').localeCompare(String(b.due || '9'))).map(g => { const its = g.results.filter((r, i) => !r.out && may.has(g.steps[i]));
      return { ids: [g.id, ...g.steps.filter(id => may.has(id))], field: g.pace === 'late' ? Sx('SayGoalPastItsDay', "{Goal} past its day") : g.pace === 'behind' ? Sx('SayGoalBehindItsTime', "{Goal} behind its time") : Sx('SayGoal', "{Goal}"),
        value: (g.due ? Sx('SayOfTheWayOfItsTimeOverDue17vq', "{} ({} of the way, {} of its time over, due {})", g.title, pct(g.far), pct(g.gone || 0), String(g.due).slice(0, 10)) : Sx('SayOfTheWay9bnq', "{} ({} of the way)", g.title, pct(g.far))) + (its.length ? ': ' + its.map(r => (r.aim ? Sx('SayIsToReach521c', "{} is {}, to reach {}", r.title, num(r.now ?? r.aim.from, r.aim), num(r.aim.to, r.aim)) : r.goal ? Sx('SayIsOfTheWay4tkn', "{} is {} of the way", r.title, pct(r.far)) : r.done ? Sx('SayIsDone1wkq', "{} is done", r.title) : Sx('SayIsNotDoneYet89we', "{} is not done yet", r.title))).join('; ') : '') }; })
      .concat(open.filter(g => may.has(g.id)).map(g => ({ ids: [g.id], field: Sx('SayGoal', "{Goal}"), value: g.title + (g.results.length ? ': ' + g.results.map(r => r.title + (r.aim ? ' ' + sayTarget(r.aim) : '')).join('; ') : '') })));      // (one whoever speaks for it set for everybody, and whoever asks has not taken on)
  }

  /* ---------- what a member writes ---------- */
  const line = (v, most = MOST.name) => inert(oneLine(v, most)), lines = v => inert(whole(v)).replace(/\n{3,}/g, '\n\n').trim().slice(0, MOST.about);
  // a key result as a window sends it: what is to be reached, and its numbers, or none where it is done or not
  function resultIn(r) {
    const title = line(r && r.name); if (!title) return null; const typed = v => String(v ?? '').trim(), from = typed(r.from), to = typed(r.to), unit = line(r.unit, MOST.unit), takes = numbers && r.takes !== '_' && Object.hasOwn(TAKES, String(r.takes)) ? String(r.takes) : undefined; if (!from && !to && !takes) return { title };
    const a = from ? numberOf(from) : 0, b = numberOf(to); if (b === null || a === null) throw new Say(Sx('SayWriteTheNumberIsToReachAndTheOneItBeginsAt921m', "Write the number “{}” is to reach, and the one it begins at", title)); return { title, takes, open: !from, near: numberOf(r.near), aim: { from: a, to: b, unit: SIGN.test(unit) ? '' : unit, sign: SIGN.test(unit) ? unit : '' } };
  }
  const resultsIn = b => { const all = (Array.isArray(b.results) ? b.results : []).map(resultIn).filter(Boolean); if (all.length > MOST.results) throw new Say(Sx('SayAGoalHasKeyResultsAtMost4vnu', "{A goal} has {} key results at most", MOST.results)); return all; };
  const aimOf = (r, handle) => (r.aim ? ['@' + handle + ' ' + sayTarget(r.aim), ...(r.by$ ? ['@' + r.by$] : [])] : []), textOf = (r, handle, keeps = []) => [r.title, ...(r.aim || keeps.length ? [''] : []), ...aimOf(r, handle), ...keeps].join('\n');
  /* Of these key results, the ones that take their number by themselves: each counts in what that number does, and begins where it stands today unless somebody says where. One begun from a goal for everyone begins there too; but where
     it is past the mark already it begins where that goal does (`near`), and is reached. What cannot be reckoned yet begins at what was said @param {any} me @param {any[]} list @param {{ space?: number, of?: number[] } | null} goal null: a goal for everyone, which has no homes */
  async function begins(me, list, goal) {
    const its = list.filter(r => r.takes && r.aim); if (!its.length) return list; const at = new Map([...await numbers.ids()].map(([id, key]) => [key, id])), called = await handles(...at.values()), code = s => (/^[A-Z]{3}$/.test(s) ? s : ''); for (const r of its) r.by$ = called.get(at.get(r.takes));
    for (const cur of goal ? new Set(its.map(r => code(r.aim.sign))) : []) { const of = its.filter(r => code(r.aim.sign) === cur), got = new Map(((await numbers.say(me, goal, { cur, keys: [...new Set(of.map(r => r.takes))] }).catch(() => ({}))).list || []).map(x => [x.key, x]));
      for (const r of of) { const now = got.get(r.takes), past = now && r.near !== null && (r.near < r.aim.to ? now.value >= r.aim.to : now.value <= r.aim.to); if (now) Object.assign(r.aim, { unit: now.unit, sign: now.sign }); if (!now || past) { if (r.near !== null) r.aim.from = r.near; } else if (r.open) r.aim.from = now.value; } }
    return list;
  }
  // what keeps a step to whoever reads its goal: a line that gives the goal to somebody lets them read the step, and gives them nothing
  const keeping = keeps => [...new Set(keeps.map(l => l.replace(/^[_+]@/, ';@')))];

  // what a goal is of besides its space, as a page names it
  async function ofWhat(handle) { const h = low(handle); if (!h) return null; const [u] = /^[a-z0-9_.]{1,120}$/.test(h) ? await mench.entities(q, { named: h }, 'id, handle', '', 1) : []; if (!u) throw new Say(Sx('SayThereIsNoSuchEntity', "There is no such {entity}")); return (await spaces.now()).byId.has(N(u.id)) ? null : u; }

  /** A new goal, with its key results, all of it or none. `of`: what it is a goal of besides its space, an agent or a home. `everybody`: a pattern for whoever wants to begin with it @param {any} site @param {any} me @param {any} b */
  async function add(site, me, b) {
    const k = await ready(), title = line(b.title), about = lines(b.about), results = resultsIn(b), at = await handles(k.goals, k.results), of = await ofWhat(b.of), text = [title, ...(about ? ['', about] : []), '', '@' + at.get(k.goals), ...(of ? ['@' + of.handle] : [])].join('\n'); if (!title) throw new Say(Sx('SaySayWhatTheGoalIs', "Say what the {goal} is"));
    const home = low(b.space) && !b.everybody ? spaces.find(await spaces.now(), low(b.space)) : null; await begins(me, results, b.everybody ? null : { space: home ? home.id : 0, of: of ? [N(of.id)] : [] });
    if (b.everybody) {
      if (!results.some(r => r.aim)) throw new Say(Sx('SaySayAtLeastOneThingThatIsToBeReachedWithItsNu0j0j', "Say at least one thing that is to be reached, with its number")); await guard(me, text);
      const done = await together(pool, async run => { const its = []; for (const r of results) its.push('#' + (await pub.writeOne(run, { site, me: { id: me.id }, text: textOf(r, at.get(k.results)) })).hashtag); return pub.writeOne(run, { site, me: { id: me.id }, text: [text, ...its].join('\n') }); });
      changed(); log('member ' + me.id + ' shared a pattern of a goal, intent ' + done.id); return { ok: true, tag: done.hashtag, everybody: true };
    }
    const person = low(b.who), done = await tasks.create(site, me, { text: text + (person && person !== low(me.handle) ? '\n+@' + String(b.who).replace(/^@/, '') : ''), mine: person === low(me.handle), due: b.due, space: b.space || '', private: b.space ? undefined : true },
      { leads: async (run, keeps) => { const its = []; for (const r of results) its.push('#' + (await pub.writeOne(run, { site, me: { id: me.id }, text: textOf(r, at.get(k.results), keeping(keeps)) })).hashtag); return its; } });
    changed(); const like = low(b.like) ? (await patterns(me)).find(g => low(g.tag) === low(b.like)) : null; if (like) await cameFrom(site, me, done.hashtag, like.id);      // (begun with one for everyone, and changed first)
    if (results.some(r => r.by$)) await stand(site, me, done.hashtag); return { ok: true, tag: done.hashtag };
  }
  // where a goal came from: the one for everyone that it was begun with
  async function cameFrom(site, me, tag, from) { const [now] = await mench.intents(q, { named: tag }, 'id, version'); if (now) await mench.write(q, N(site.id), N(me.id), CHOOSE, { entity_in: N(me.id), intent_in: N(now.id), intent_out: from, num: N(now.version) }); log('member ' + me.id + ' joined goal ' + from); changed(); }
  // the goals of this member that were begun from one for everyone and are not over
  async function begun(me, id) { const from = await mench.links(q, { entity_type: CHOOSE, intent_out: id, intent_in: mench.SOME, entity_in: N(me.id), num: { over: 0 } }, 'DISTINCT l.intent_in AS id'); return from.length ? (await read(me)).filter(g => from.some(r => N(r.id) === g.id) && !g.done && !g.out) : []; }
  /** For whom this member may join a goal for everyone, themselves and each space they run, and for whom they did: { title, whom: [{ handle, name, you, goal: the one they have }] } @param {any} me @param {string} tag */
  async function whom(me, tag) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first")); const like = (await patterns(me)).find(g => low(g.tag) === low(tag)); if (!like) throw new Say(Sx('SayThatGoalIsNoLongerThereOrIsNotOpenToYou5d5m', "That {goal} is no longer there, or is not open to you"));
    const p = await spaces.now(), { runs } = await spaces.of(me), has = await begun(me, like.id), goal = id => (has.find(g => (id ? g.home === id : !g.home)) || {}).tag;
    return { ok: true, title: like.title, days: MOST.days, whom: [{ handle: me.handle, name: me.name || me.handle, you: true, goal: goal(0) }, ...spaces.order(p).filter(id => runs.has(id) && !p.byId.get(id).archived).map(id => ({ handle: p.byId.get(id).handle, name: p.byId.get(id).name, goal: goal(id) }))] };
  }
  /** A goal for everyone, joined by this member for themselves or for a space they run: a goal of their own with its words and its key results, which says where it came from @param {any} site @param {any} me @param {any} b { goal, for: a space, or '' for themselves } */
  async function join(site, me, b) {
    const like = (await patterns(me)).find(g => low(g.tag) === low(b.goal)), p = await spaces.now(), to = low(b.for) ? spaces.find(p, low(b.for)) : null; if (!like) throw new Say(Sx('SayThatGoalIsNoLongerThereOrIsNotOpenToYou5d5m', "That {goal} is no longer there, or is not open to you")); if (low(b.for) && low(b.for) !== low(me.handle) && (!to || !(await spaces.of(me)).runs.has(to.id))) throw new Refuse(Sx('SayOnlyWhoeverRunsASpaceJoinsAGoalForIt', "Only whoever runs {a space} joins {a goal} for it"));
    const has = (await begun(me, like.id)).find(g => (to ? g.home === to.id : !g.home)); if (has) return { ok: true, tag: has.tag, again: true };
    const made$ = await add(site, me, { title: like.title, about: like.about, due: await zones.today(q, to ? to.id : 0, Date.now() + MOST.days * DAY), space: to ? to.handle : '', results: like.results.map(r => ({ name: r.title, ...(r.aim ? { ...(r.takes ? { takes: r.takes, near: r.aim.from } : { from: String(r.aim.from) }), to: String(r.aim.to), unit: r.aim.sign || r.aim.unit } : {}) })) });
    await cameFrom(site, me, made$.tag, like.id); return made$;
  }
  const goalFor = async (me, tag) => { const [g] = low(tag) ? await read(me, low(tag)) : []; if (!g) throw new Say(Sx('SayThatGoalIsNoLongerThereOrIsNotOpenToYou5d5m', "That {goal} is no longer there, or is not open to you")); return g; };
  const again = async (me, g) => { changed(); const [now] = await read(me, g.tag); return { ok: true, goal: now ? (await named([now]))[0] : null }; };

  /** One more key result @param {any} site @param {any} me @param {any} b */
  async function result(site, me, b) {
    const k = await ready(), g = await goalFor(me, b.goal); if (!g.may.set) throw new Refuse(Sx('SayOnlyWhoeverWroteItAndWhoeverRunsItsSpaceChan5h03', "Only whoever wrote it, and whoever runs its {space}, change it")); const r = resultIn(b); if (!r) throw new Say(Sx('SaySayWhatIsToBeReached', "Say what is to be reached"));
    if (g.results.length >= MOST.results) throw new Say(Sx('SayAGoalHasKeyResultsAtMost4vnu', "{A goal} has {} key results at most", MOST.results)); const at = await handles(k.results), own = await source(site, g.tag, me); if (!own) throw new Say(Sx('SayThatGoalIsNoLongerThereOrIsNotOpenToYou5d5m', "That {goal} is no longer there, or is not open to you"));
    const keeps = keeping(await tasks.carries(me, own.text)); await begins(me, [r], { space: g.home, of: g.of });
    await pub.publish(pool, q, { site, me, edit: N(own.id), trusted: true, first: async run => String(own.text).replace(/\s+$/, '') + '\n#' + (await pub.writeOne(run, { site, me: { id: me.id }, text: textOf(r, at.get(k.results), keeps) })).hashtag });
    if (r.by$) await stand(site, me, g.tag); return again(me, g);
  }
  /** A key result in other words, or with other numbers. Its words are those of its intent, so it says the same wherever it stands. By whoever changes the goal, where they wrote it, or whoever wrote the goal did @param {any} site @param {any} me @param {any} b */
  async function change(site, me, b) {
    const k = await ready(), g = await goalFor(me, b.goal), r = g.results.find(x => low(x.tag) === low(b.result)), now = resultIn(b); if (!r || r.task || r.goal) throw new Say(Sx('SayThatKeyResultIsNoLongerThere', "That key result is no longer there")); if (!g.may.set) throw new Refuse(Sx('SayOnlyWhoeverWroteItAndWhoeverRunsItsSpaceChan5h03', "Only whoever wrote it, and whoever runs its {space}, change it"));
    if (!now) throw new Say(Sx('SaySayWhatIsToBeReached', "Say what is to be reached")); const own = await source(site, r.tag, me), by = new Map((await mench.intents(q, { id: [g.id, own ? N(own.id) : 0] }, 'id, entity_creator AS creator')).map(p => [N(p.id), N(p.creator)]));
    if (!own || ![N(me.id), by.get(g.id)].includes(by.get(N(own.id)))) throw new Refuse(Sx('SaySomebodyElseWroteThatKeyResultAndOnlyTheyCha2bpr', "Somebody else wrote that key result, and only they change its words"));
    await begins(me, [now], { space: g.home, of: g.of }); const at$ = await handles(k.results, ...(numbers ? (await numbers.ids()).keys() : [])), mark = at$.get(k.results), names = new Set([...at$.values()].map(low)), its = l => l.trim()[0] === '@' && names.has(low(l.trim().split(/\s+/)[0])), [, ...rest] = String(own.text).replace(/\s+$/, '').split('\n'), lines$ = aimOf(now, mark), at = rest.findIndex(its), kept = rest.filter(l => !its(l));
    await pub.publish(pool, q, { site, me, edit: N(own.id), trusted: true, text: [now.title, ...(at < 0 && lines$.length ? ['', ...lines$, ...rest.filter((l, i) => i || l.trim())] : at < 0 ? rest : [...kept.slice(0, at), ...lines$, ...kept.slice(at)])].join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() });
    if (now.by$) { await stand(site, me, g.tag); return again(me, g); }
    if (now.aim) await settle(site, me, g, r, farOf(now.aim, r.now)); return again(me, g);
  }
  // one that reached its number is finished in its goal, and open where it falls short of it
  const settle = async (site, me, g, r, far) => { if (!r.out && !r.task && (far >= 1) !== !!r.done) await tasks.setState(site, me, { task: g.tag, step: r.tag, state: far >= 1 ? 'Finished' : 'Pending' }).catch(e => { if (!(e instanceof Say) && !(e instanceof Refuse)) throw e; }); };
  /** Where a key result stands, said by whoever has the goal, wrote it or runs its space. Reached, it is finished in its goal; short of its number again, it is open @param {any} site @param {any} me @param {any} b */
  async function say(site, me, b) {
    const k = await ready(), g = await goalFor(me, b.goal), r = g.results.find(x => low(x.tag) === low(b.result)); if (!r || !r.aim) throw new Say(Sx('SayThatKeyResultIsNoLongerThere', "That key result is no longer there"));
    if (!g.may.say) throw new Refuse(Sx('SayOnlyWhoeverHasThisGoalWroteItOrRunsItsSpaceS0u2a', "Only whoever has this {goal}, wrote it or runs its {space} says where it stands")); if (r.takes) throw new Say(Sx('SayItTakesItsNumberByItselfChangeTheKeyResultTo8l0x', "It takes its number by itself. Change the key result to say it yourself")); const now = numberOf(b.value); if (now === null) throw new Say(Sx('SayWriteANumber', "Write a number"));
    await put(site, me, g, r, now); return again(me, g);
  }
  // the number itself, in the place of the one before, and its key result finished or open by it
  async function put(site, me, g, r, now) {
    const ids = await idsAt([g.tag, r.tag]), goal = ids.get(low(g.tag)), step = ids.get(low(r.tag)), k = await ready();
    await together(pool, async run => { const had = await mench.links(run, { entity_type: LISTED, entity_out: k.stands, intent_in: step, intent_out: goal }, 'id', 'id'), last = had.pop(); if (had.length) await mench.takeBack(run, N(site.id), N(me.id), had.map(l => N(l.id)));
      await mench.write(run, N(site.id), N(me.id), LISTED, { entity_in: N(me.id), entity_out: k.stands, intent_in: step, intent_out: goal, value: short(now), replaces: last ? N(last.id) : undefined }); });
    await settle(site, me, g, r, farOf(r.aim, now)); log('member ' + me.id + ' said where a key result of goal ' + goal + ' stands');
  }

  /* ---------- key results that take their number by themselves ---------- */
  /* Those of these goals that this member wrote, each where its number stands now: { said: how many numbers are others than before, waits: how many are still being read }. `daily`: once a day each, by the day of its space, so one that was said today is
     left as it is, and so is one that was looked at since this server started (held) @param {any} site @param {any} me @param {any[]} goals @param {boolean} [daily] */
  const held = new Map();
  async function fill(site, me, goals, daily = false) {
    const z = await zones.now(q), out = { said: 0, waits: 0 }, code = s => (/^[A-Z]{3}$/.test(s) ? s : ''); if (!numbers) return out;
    for (const g of goals.filter(g => !g.done && !g.out)) { const zone = g.home ? z.of(g.home) : z.site, today = zones.dayIn(zone), its = g.results.filter((r, i) => r.takes && r.aim && !r.out && !r.task && g.makers[i] === N(me.id) && !(daily && (held.get(g.id + ':' + g.steps[i]) === today || (r.at && zones.dayIn(zone, Date.parse(r.at)) === today))));
      for (const cur of new Set(its.map(r => code(r.aim.sign)))) { const of = its.filter(r => code(r.aim.sign) === cur), got = await numbers.say(me, { space: g.home, of: g.of }, { cur, keys: [...new Set(of.map(r => r.takes))], wait: daily ? 120000 : undefined }); if (got.loading) { out.waits += of.length; continue; }
        for (const r of of) { const now = (got.list || []).find(x => x.key === r.takes); held.set(g.id + ':' + g.steps[g.results.indexOf(r)], today); if (!now || now.value === r.now) continue; await put(site, me, g, r, now.value); out.said++; } } }
    if (out.said) changed(); return out;
  }
  const stand = async (site, me, tag) => fill(site, me, await read(me, low(tag))).catch(e => log('the numbers of a goal were not read: ' + e.message));      // (the goal is written: what its numbers are now is read again with the next turn)
  /** The work of the job JobGoalNumbers: every key result that takes its number by itself, once a day, as whoever wrote it → what was done, in words @param {any} site */
  async function turn(site) {
    const at = numbers ? await numbers.ids() : new Map(); if (!at.size) return ''; let said = 0, waits = 0;
    for (const { by } of await mench.links(q, { with: { p: 'intent_in' }, entity_type: MENTION, entity_in: [...at.keys()], intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT p.entity_creator AS by')) { const me = await as(N(by)); if (!me) continue; const did = await fill(site, me, await read(me), true); said += did.said; waits += did.waits; }
    return said || waits ? [said ? (said === 1 ? '1 number of a goal' : said + ' numbers of goals') : '', waits ? waits + ' still being read' : ''].filter(Boolean).join(', ') : '';
  }
  const idsAt = async tags => new Map((await mench.intents(q, { named: tags.map(low) }, 'id, lower(hashtag) AS h')).map(r => [r.h, N(r.id)]));

  const DOES = { add, join, result, change, say };
  /** POST /api/goals { do: 'add' | 'join' | 'result' | 'change' | 'say', … } */
  const act = async (site, me, b) => { const f = Object.hasOwn(DOES, String((b || {}).do)) ? DOES[b.do] : null; if (!f) throw new Say(Sx('SayThatWasNotReadable', "That was not readable")); signed(me); return f(site, me, b); };
  return { page, act, read, theirs, tiles, aims, patterns, count, told, turn };
};
Object.assign(module.exports, { numberOf, targetOf, sayTarget, farOf, paceOf });
