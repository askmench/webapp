// What a model means by a name: the project, the person, the task, the home or anything else of the member who asks. What Mench is, in full: https://mench.com/about
'use strict';
/* A model says whom and what it means as a person does, by a name, a handle or an address. What an AI model may propose on Mench (apps/5699954.doing.js, apps/5734145.doing.js) and what it may look up of what happened (apps/3445693.told.js) find it
   here, among what is that member's own: the projects they are in, the people in those, their tasks and the homes they look after. Where a name fits several, the model is told which, and nothing is guessed. */
const mench = require('../interactions'), spaces = require('../spaces');
const Sx = require('../say');
const { PmsError } = require('./43017');
const MOST = require('../numbers')({ named: 'NamesOfferedToAModel' });
const N = Number, low = s => String(s ?? '').trim().toLowerCase();
const refuse = say => { throw new PmsError(say, { kind: 'asked' }); };
const one = (v, most = 300) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most);
const words = v => String(v ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean), fits = (asked, ...said) => { const hay = ' ' + words(said.filter(Boolean).join(' ')).join(' '); return words(asked).every(w => hay.includes(' ' + w)); };
const list = v => (Array.isArray(v) ? v : String(v ?? '').split(/[,;\n]+|\s+and\s+/i)).map(x => one(x, 120)).filter(Boolean);

/* q                    asks the database
   tasks                the tasks of a member, as their page lists them: list(site, me)
   agents               the agents a member may ask whom a name means: named(me, words) → [{ id, handle, name }]
   homes                the homes a member may report something of: of(me), and which of those they are offered: offered(me, got) (apps/3900242.homes.js) */
module.exports = ({ q, tasks = { list: async () => ({ tasks: [] }) }, agents = { named: async () => [] }, homes = { of: async () => ({ rows: [] }), offered: async () => [] } }) => {
  // the one of these a name means: the one called just so, else the only one whose name holds the words. (`key`: how one is said that is no @handle)
  function meant(all, asked, none) {
    const want = low(String(asked ?? '').replace(/^@/, '')); if (!want) refuse(none); const just = all.filter(x => low(x.handle) === want || low(x.name) === want), hit = just.length ? just : all.filter(x => fits(want, x.name, x.handle, x.also));
    if (hit.length === 1) return hit[0]; if (!hit.length) refuse(none);
    return refuse(Sx('SayFitsSayWhich3fnr', "{} fits {}: {}. Say which", one(asked, 80), hit.length, hit.slice(0, MOST.named).map(x => x.name + ' (' + (x.key || '@' + x.handle) + ')').join(', ') + (hit.length > MOST.named ? '…' : '')));
  }
  // the projects a member is in, and the people in them
  const theirs = async me => (await spaces.told(me)).filter(t => t.opens !== false && !t.archived);
  const projectOf = async (me, asked) => meant(await theirs(me), asked, Sx('SayNoSpaceOfYoursIsCalled4hlc', "No {space} of yours is called {}", one(asked, 80) || '?'));
  async function peopleOf(me) {
    const p = await spaces.now(), ids = new Set([N(me.id)]); for (const t of await theirs(me)) for (const id of spaces.everyone(p, N(t.id)).keys()) ids.add(N(id));
    return (await mench.entities(q, { id: [...ids] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, cover`)).map(u => ({ id: N(u.id), handle: u.handle, name: u.name, cover: u.cover || '' }));
  }
  const personOf = (all, asked) => meant(all, asked, Sx('SayNobodyYouShareASpaceWithIsCalled6uwv', "Nobody you share {a space} with is called {}", one(asked, 80) || '?'));
  // somebody they share a project with, or an agent they may ask: who is called just so before who is only called like it, and a person before an agent
  const whoever = async (me, all, asked) => { const want = low(String(asked ?? '').replace(/^@/, '')), just = x => low(x.handle) === want || low(x.name) === want; if (all.filter(just).length === 1) return all.find(just);
    const its = (await agents.named(me, one(asked, 120))).map(a => ({ id: N(a.id), handle: a.handle, name: a.name || a.handle })); return its.find(just) || personOf([...all, ...its], asked); };
  const givenTo = async (me, asked) => { const want = list(asked); if (!want.length) return []; const all = await peopleOf(me), out = []; for (const w of want) { const u = await whoever(me, all, w); if (!out.some(x => x.id === u.id)) out.push(u); } return out; };
  const taskOf = async (me, site, asked) => { const want = low(String(asked ?? '').replace(/^.*[/#]/, '')), all = (await tasks.list(site, me)).tasks || [], t = all.find(x => low(x.hashtag) === want) || (l => (l.length === 1 ? l[0] : null))(all.filter(x => !x.archived && !x.done && low(x.title) === low(asked)));
    return t || refuse(Sx('SayNoTaskOfYoursIsAt7x20', "No {task} of yours is at {}", one(asked, 80) || '?')); };
  // the home of theirs that a name means, by its own or by the name of any listing it is rented as: one they are offered, or another that is called just so, as a task names it
  async function homeOf(me, asked) {
    const got = await homes.of(me); if (!got) refuse(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const own = new Set(await homes.offered(me, got)), want = low(String(asked ?? '').replace(/^@/, ''));
    return meant(got.rows.filter(x => own.has(x) || (x.all || [x]).some(y => low(y.h) === want || low(y.t) === want)).map(x => ({ handle: x.h, name: x.t, also: [x.parent, x.city, ...(x.all || []).map(y => y.t)].filter(Boolean).join(' '), home: x })), asked, Sx('SayNoHomeOfYoursIsCalled31yf', "No home of yours is called {}", one(asked, 80) || '?')).home;
  }
  /* What something is said of: this member (nothing, or "me"), a project they are in, a home they look after, an agent they may ask, or anything else by its handle. { handle, name, reads: who reads what is kept there, by the nearest project that knows it;
     space: it is a project; runs: and they run it } */
  async function subjectOf(me, asked) {
    const want = low(String(asked ?? '').replace(/^@/, '')); if (!want || want === 'me' || want === low(me.handle)) return { handle: me.handle, name: me.name || me.handle, reads: me.handle };
    const mine = await theirs(me), just = x => low(x.handle) === want || low(x.name) === want, hit = mine.find(just), of = t => ({ handle: t.handle, name: t.name, reads: t.handle, space: true, runs: !!t.runs }); if (hit) return of(hit);
    const got = await homes.of(me).catch(() => null), rows = ((got && got.rows) || []).map(x => ({ handle: x.h, name: x.t, also: [x.parent, x.city, ...(x.all || []).map(y => y.t)].filter(Boolean).join(' '), home: x })), its = rows.filter(just), homes$ = its.length ? its : rows.filter(x => fits(want, x.name, x.handle, x.also));
    if (homes$.length === 1) { const p = mine.find(t => N(t.id) === N((homes$[0].home.at || [])[0])); return { handle: homes$[0].handle, name: homes$[0].name, reads: p ? p.handle : me.handle }; }
    const [agent] = (await agents.named(me, one(asked, 120))).filter(just); if (agent) return { handle: agent.handle, name: agent.name || agent.handle, reads: me.handle };
    const [u] = /^[a-z0-9_.]{1,80}$/.test(want) ? await mench.entities(q, { named: want }, `handle, coalesce(nullif(name, ''), handle) AS name`) : []; if (u) return { handle: u.handle, name: u.name, reads: me.handle };
    return refuse(Sx('SayNothingOfYoursIsCalledSayASpaceAHomeOrAnAgen462d', "Nothing of yours is called {}: say {a space}, a home or {an agent} by its name, or anything else by its handle", one(asked, 80)));
  }
  return { meant, theirs, projectOf, peopleOf, personOf, whoever, givenTo, taskOf, homeOf, subjectOf };
};
// what a member's own press would have answered with a refusal, said to the model, and on the proposal once it was approved. Say, Refuse: what those functions throw where they do not do it
const carried = (Say, Refuse) => async work => { try { return await work(); } catch (e) { if (e instanceof Say || e instanceof Refuse || (e && e.status && e.status < 500)) refuse(e.message); throw e; } };
Object.assign(module.exports, { refuse, low, one, words, fits, list, carried });
