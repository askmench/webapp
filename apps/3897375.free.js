// App 3897375 on mench.com: Tasks (@tasks). A task nobody has, and one that changed by itself: whoever could take it, or has it, is told by the agent of their site.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A task of a space that is given to nobody waits for whoever of the space takes it (3897375.js). Everybody placed in that space is told of it, in the name of the agent that welcomes on their site: the nearest site,
   from the space upwards, that chose one (7694826.greet.js). Where none did, nobody is written to, and Messages alone says what happened. No AI model writes any of it, so it costs nothing.

     stepped    somebody left a task and nobody has it any more: at once. The agent says so under the task, and tells everybody in the space but the one who left it
     look       a task that nobody took starts soon: everybody in the space is told, of all such tasks of the space together. How many hours before it starts that is said, the rules of Tasks say
                (3897375.rules.js, `told`: a day before, and again three hours before, unless the space says it otherwise), and it is said only between two hours of the day there (@HourMembersAreToldFrom, @HourMembersAreToldUntil):
                what falls into the night waits for the morning. One that has begun is counted from the hour it is due; one that is past that is told of no more

     changed    a task somebody has was cancelled, or is to be done at another time, because what it is about changed: a cleaning follows its reservation (7691979.checkout.js). The agent said under it what happened and why.
                Whoever has it is told the same outside Mench: an email of a kind of its own (@EmailsYouGetYourTasks) and a notification, with how to leave it where it is still to be done

   Told is, of a task nobody has: an email of a kind of its own (@EmailsYouGetFreeTasks), which anybody can stop, a notification on the phone or computer they chose, and a line in the group of the space in Messages, with a button to take it.
   Whoever keeps a phone number gets a text too, between those two hours alone and so many a day at the most (@TextsAboutFreeTasksADay). Who stopped the email gets no text either, nor does a phone that answered STOP.
   That it was told stands on Mench: the task on the list @ToldNobodyHasIt, by the agent, once for each time. So every server knows it, Messages reads its line from it (3541686.actions.js), and what was said to
   everybody at once when somebody left it, which its value says, is not said again until the next of those hours comes.

   An email, a text and a notification are read outside Mench, so they name no guest: the title of a cleaning ends with whoever leaves, and is said up to the home (`calls`) */
const mench = require('../interactions'), spaces = require('../spaces'), zones = require('../zones'), together = require('../together');
const { INCLUDE, LISTED_INTENT: LISTED } = require('../ids');
const Sx = require('../say');
const N = Number, MOST = require('../numbers')({ from: 'HourMembersAreToldFrom', until: 'HourMembersAreToldUntil', texts: 'TextsAboutFreeTasksADay' }), STEPPED = 'WhenSomebodyStepsOffATask';
const one = v => String(v ?? '').replace(/\s+/g, ' ').trim(), minutes = t => Math.floor(Date.parse(t.slice(0, 10) + 'T' + (t.slice(11, 16) || '00:00') + ':00Z') / 60000);
const dayName = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });

/** Whether it is time to say that a task nobody has is free: the moment since which that holds, as the wall there says it in minutes, or null. `start`, `due`: as a task says them, a day with an hour or without one (which begins with the
    hour from which members are told); `at`: now, on that wall; `hours`: how long before. Pure @param {{ start?: string, due?: string }} t @param {string} at '2026-12-31 08:05' @param {number[]} hours @param {number} [from] */
function dueSince({ start = '', due = '' }, at, hours, from = 8) {
  const next = [start, due].filter(Boolean).map(w => (w.length > 10 ? w : w + ' ' + zones.oclock(from))).find(w => w > at); if (!next) return null;
  const left = minutes(next) - minutes(at), last = hours.filter(h => left <= h * 60).sort((a, b) => a - b)[0]; return last === undefined ? null : minutes(next) - last * 60;
}
/** What a task is called outside Mench: its title, and of one about a stay only what stands up to the home, since the guest comes after it. '' where that cannot be told. Pure @param {string} title @param {{ stay?: boolean, home?: string }} about */
function calls(title, { stay = false, home = '' } = {}) {
  const t = one(title); if (!stay) return t.slice(0, 160); if (!home) return ''; const i = t.toLowerCase().indexOf(home.toLowerCase()); return i < 0 ? home : t.slice(0, i + home.length);
}
/** When a task is to be done, in words. Pure @param {{ start?: string, due?: string }} t */
function when({ start = '', due = '' }) {
  const day = w => dayName(w.slice(0, 10)), hour = w => w.slice(11, 16), full = w => day(w) + (hour(w) ? ', ' + hour(w) : '');
  if (start && due && start.slice(0, 10) === due.slice(0, 10) && hour(start) && hour(due)) return Sx('SayTo825d', "{}, {} to {}", day(start), hour(start), hour(due));
  return start && due ? Sx('SayTo22du', "{} to {}", full(start), full(due)) : due ? Sx('SayDue7pum', "due {}", full(due)) : start ? Sx('SayFrom372w', "from {}", full(start)) : '';
}

/* q, pool, idsOf      ask the database, write, and find an entity by the handle it was born with
   tasks               free(spaces, { from, to, only }): the open tasks of these spaces that nobody has; comment(): an update under one; goes: the rules (3897375.rules.js)
   agentOn, siteOf     the agent that welcomes on a site, and a site by its number, with the host its links lead to
   email, text, tell   email(member, { kind, subject, text, site }) → '' or why it was not sent; text(member, { words, site, most }) the same, `most` a day; tell(member, { title, body, to, tag }): their phone
   called              called(me, entities): what the homes a connection brought in are called to a member (server.js, calledFor)
   as                  as(member, work): what `work` reads meanwhile it reads as them. A task of a space is closed to everybody else, the server's own code too, so it is read as one of those who are told of it
   at                  the address of a task: at(hashtag) → '/tasks/…' */
module.exports = ({ q, pool, idsOf, tasks, agentOn, siteOf, email, text: texted = async () => 'nophone', tell, called = async () => new Map(), as = (who, work) => work(), at = async tag => '/' + tag, now = Date.now, log = () => {} }) => {
  /** Who speaks in a space, and from which site: the nearest that chose an agent, from the space upwards. null where none did @param {any} p @param {number} id */
  async function voice(p, id) { for (const x of [N(id), ...spaces.above(p, id)]) { const agent = await agentOn({ id: x }), site = agent ? await siteOf(x) : null; if (site) return { agent, site }; } return null; }
  // the agent as whoever writes under a task, and who says what became of a task of a space by itself, and from which site: { site, who }, or null
  const asMember = a => ({ id: a.id, handle: a.handle, name: a.name, admin: false });
  /** @param {string} handle the space's */
  async function speaks(handle) { const p = await spaces.now(), space = handle ? spaces.find(p, handle) : null, v = space ? await voice(p, space.id) : null; return v ? { site: v.site, who: asMember(v.agent) } : null; }
  const list = async () => { const got = await idsOf(q, ['ToldNobodyHasIt', STEPPED, 'Listings', 'Reservations']); return { told: N(got.toldnobodyhasit) || 0, stepped: N(got[STEPPED.toLowerCase()]) || 0, homes: N(got.listings) || 0, stays: N(got.reservations) || 0 }; };
  // that these were told of, written by the agent: an interaction each, so that Messages has a line for each
  const wrote = async (v, ids, value = null) => { const k = await list(); if (k.told) await together(pool, run => mench.writeAll(run, v.site.id, v.agent.id, ids.map(id => ({ type: LISTED, entity_in: v.agent.id, entity_out: k.told, intent_in: id, intent_out: id, value })))); };
  /** what each of these tasks is called outside Mench @param {any[]} all @param {number[]} people whom it is said to: a home is called as whoever looks after it knows it */
  async function names(all, people) {
    const k = await list(), kinds = [k.homes, k.stays].filter(Boolean), refs = kinds.length ? await mench.links(q, { with: { u: 'entity_in' }, intent_in: all.map(t => t.id), entity_out: mench.NONE, intent_out: mench.NONE, if: `EXISTS (SELECT 1 FROM mench.active_links o WHERE o.entity_out = l.entity_in AND o.entity_in = ANY(:kinds::bigint[]) AND o.entity_type = ${INCLUDE} AND o.intent_in IS NULL AND o.intent_out IS NULL)`, given: { kinds, homes: k.homes } },
      `l.intent_in AS task, u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, EXISTS (SELECT 1 FROM mench.active_links h WHERE h.entity_out = u.id AND h.entity_in = :homes AND h.entity_type = ${INCLUDE} AND h.intent_in IS NULL AND h.intent_out IS NULL) AS home`) : [];
    const homes = [...new Map(refs.filter(r => r.home).map(r => [N(r.id), { id: N(r.id), handle: r.handle, name: r.name }])).values()], known = new Map();
    for (const who of homes.length ? people : []) { for (const [id, name] of await called({ id: who }, homes)) if (name) known.set(id, name); if (homes.every(h => known.has(h.id))) break; }
    return new Map(all.map(t => { const own = refs.filter(r => N(r.task) === t.id), home = own.find(r => r.home); return [t.id, calls(t.title, { stay: own.some(r => !r.home), home: home ? known.get(N(home.id)) || '' : '' }) || Sx('SayATask', "{A task}")]; }));
  }
  // the clock of a space, now, and whether it is an hour at which its people are told
  const here = (z, id) => zones.wall(z.of(id), now()), awake = (z, id) => { const { time } = here(z, id); return time >= zones.oclock(MOST.from) && time < zones.oclock(MOST.until); };
  /** Everybody placed in a space is told of tasks of it that nobody has. `off`: who left one just now, who is not told @returns {Promise<{ people: number, emails: number, texts: number }>} */
  async function telling(p, space, v, all, off = null) {
    const people = [...p.byId.get(space).people.keys()].filter(id => !off || id !== N(off.id)), name = p.byId.get(space).name; if (!people.length) return { people: 0, emails: 0, texts: 0 };
    const said = await names(all, people), first = said.get(all[0].id), lines = []; for (const t of all) lines.push(said.get(t.id), ...[when(t)].filter(Boolean), 'https://' + v.site.host + await at(t.hashtag), '');
    const subject = off ? Sx('SayLeft05at', "{} left {}", off.name, first) : all.length > 1 ? Sx('SayTasksInThatNobodyHasTakenYet5hft', "{} {tasks} in {} that nobody has taken yet", all.length, name) : Sx('SayNobodyHasTakenYet5va8', "Nobody has taken {} yet", first);
    const opens = off ? Sx('SayLeftThisTaskAndNobodyInHasItNow9ijr', "{} left this {task}, and nobody in {} has it now:", off.name, name) : all.length > 1 ? Sx('SayNobodyInHasTakenTheseTasksYet9w6p', "Nobody in {} has taken these {tasks} yet:", name) : Sx('SayNobodyInHasTakenThisTaskYet1827', "Nobody in {} has taken this {task} yet:", name);
    const text = [opens, '', ...lines, all.length > 1 ? Sx('SayIfYouCanDoOneOpenItAndPressTakeItWhoeverIsFi6b5w', "If you can do one, open it and press {[Take it]}. Whoever is first has it.") : Sx('SayIfYouCanDoItOpenItAndPressTakeItWhoeverIsFir1812', "If you can do it, open it and press {[Take it]}. Whoever is first has it."), '', v.agent.name].join('\n');
    const body = off || all.length < 2 ? [first, when(all[0])].filter(Boolean).join('\n') : all.map(t => said.get(t.id)).join('\n').slice(0, 300), to = await at(all.length < 2 ? all[0].hashtag : ''); let emails = 0, texts = 0;
    const day = awake(await zones.now(q), space), words = [v.agent.name + ': ' + subject, all.length < 2 ? when(all[0]) : '', 'https://' + v.site.host + to, Sx('SayAnswerSTOPToGetNoMoreTexts2et0', "Answer STOP to get no more texts")].filter(Boolean).join('\n');      // (nobody's phone rings at night)
    for (const id of people) {
      try { if (!(await email(id, { kind: 'free', subject, text, site: v.site }))) emails++; } catch (e) { log('member ' + id + ' was not emailed that a task is free: ' + String((e && e.message) || e).replace(/\S+@\S+\.\S+/g, '…').slice(0, 160)); }
      if (day) try { if (!(await texted(id, { words, site: v.site, most: MOST.texts }))) texts++; } catch (e) { log('member ' + id + ' was not texted that a task is free: ' + String((e && e.message) || e).replace(/\+?\d{7,}/g, '…').slice(0, 160)); }
      await Promise.resolve(tell(id, { title: off ? Sx('SayLeftATask88kt', "{} left {a task}", off.name) : all.length > 1 ? Sx('SayTasksNobodyHasTakenYet3wa6', "{} {tasks} nobody has taken yet", all.length) : Sx('SayNobodyHasTakenThisTaskYet', "Nobody has taken this {task} yet"), body, to, tag: 'free' + (all.length < 2 ? all[0].id : 's' + space) })).catch(() => {});
    }
    return { people: people.length, emails, texts };
  }

  // the tasks of a space that nobody has, as one of its people reads them
  const read = async (p, space, o) => { const [who] = p.byId.get(space).people.keys(); return who ? as(who, () => tasks.free([space], o)) : []; };
  /** Somebody left a task. Nothing is said where somebody else has it still, or it is done, or in no space @param {{ id: number, name?: string, handle: string }} me @param {number} task */
  async function stepped(me, task) {
    const p = await spaces.now(), [found] = await tasks.free([...p.byId.keys()], { only: task }), space = found && spaces.find(p, found.space.handle), v = space && await voice(p, space.id); if (!v) return '';
    const [t] = await read(p, space.id, { only: task }); if (!t) return '';
    const off = { id: N(me.id), name: one(me.name) || '@' + me.handle }, k = await list();
    await wrote(v, [t.id], k.stepped ? '@' + k.stepped : null);
    await tasks.comment(v.site, asMember(v.agent), { task: t.hashtag, text: Sx('SayLeftSoNobodyHasThisNowWhoeverInTakesItFirstH8o9b', "{} left, so nobody has this now. Whoever in {} takes it first has it.", off.name, space.name) }, true).catch(e => log('it was not said under task ' + t.id + ' that somebody left it: ' + ((e && e.message) || e)));
    const did = await telling(p, space.id, v, [t], off); log('somebody left task ' + t.id + ': ' + did.emails + ' of ' + did.people + ' people of space ' + space.id + ' were emailed, ' + did.texts + ' texted'); return space.name;
  }
  /** The tasks that start soon and that nobody took: what every few minutes is looked for. Gives what it did, in words, '' where there was nothing to say */
  async function look() {
    const p = await spaces.now(), k = await list(); if (!k.told) return ''; await tasks.goes.look();
    const z = await zones.now(q), hoursOf = (/** @type {number} */ space) => tasks.goes.at(space).when('told').flatMap(r => r.filter(([of, op]) => of === 'ahead' && op === '<=').map(x => x[2]));      // (how many hours before, as that space has it)
    const speaks = new Map(); for (const t of p.byId.values()) if (!t.archived && t.people.size && awake(z, t.id)) { const v = hoursOf(t.id).length ? await voice(p, t.id) : null; if (v) speaks.set(t.id, v); } if (!speaks.size) return '';
    const day = n => new Date(now() + n * 86400000).toISOString().slice(0, 10), days = { from: day(-1), to: day(1 + Math.ceil(Math.max(...[...speaks.keys()].flatMap(hoursOf)) / 24)) }, all = await tasks.free([...speaks.keys()], days); if (!all.length) return '';
    const last = new Map((await mench.links(q, { entity_type: LISTED, entity_out: k.told, intent_out: all.map(t => t.id), by: 'l.intent_out' }, 'l.intent_out AS id, max((SELECT c.time FROM mench.interactions c WHERE c.id = l.id)) AS time')).map(r => [N(r.id), new Date(r.time).getTime()]));
    const by = new Map(); for (const t of all) { const space = spaces.find(p, t.space.handle).id, w = here(z, space), since = dueSince(t, w.day + ' ' + w.time, hoursOf(space), MOST.from); if (since === null) continue;
      if (last.has(t.id)) { const told = zones.wall(z.of(space), last.get(t.id)); if (minutes(told.day + ' ' + told.time) >= since) continue; }
      by.set(space, [...(by.get(space) || []), t.id]); }
    let n = 0; for (const [space, ids] of by) { const v = speaks.get(space), its = (await read(p, space, days)).filter(t => ids.includes(t.id)).sort((a, b) => String(a.start || a.due).localeCompare(String(b.start || b.due))); if (!its.length) continue;
      await wrote(v, its.map(t => t.id));      // (written first: what fails on the way is not said twice)
      const did = await telling(p, space, v, its); n += its.length; log(its.length + ' tasks of space ' + space + ' start soon and nobody took them: ' + did.emails + ' of ' + did.people + ' people were emailed, ' + did.texts + ' texted'); }
    return n ? Sx('SayToldOfThatNobodyHasTaken2qpb', "told {} of {} that nobody has taken", [...by.keys()].map(id => p.byId.get(id).name).join(', '), n === 1 ? Sx('Say1Task5avy', "1 {task}") : Sx('SayTasks3pk6', "{} {tasks}", n)) : '';
  }
  /** Whoever has a task that was cancelled, or is to be done at another time, is told so outside Mench. `task`: as it is now ({ id, hashtag, title, space, people, start, due }); `head`: what happened, in a few words; `words`: what was said under it, which names no guest;
      `stays`: whether it is still to be done @param {any} x @returns {Promise<{ people: number, emails: number }>} */
  async function changed({ site, me, task, head, words, stays = true }) {
    const had = (task.people || []).map(u => u.handle), people = had.length ? (await mench.entities(q, { named: had }, 'id')).map(u => N(u.id)) : []; if (!people.length) return { people: 0, emails: 0 };
    const v = await speaks(task.space ? task.space.handle : '').catch(() => null), from = v ? v.site : site, name = (await names([{ ...task, id: N(task.id) }], [...people, N(me.id)])).get(N(task.id)), to = await at(task.hashtag); let emails = 0;
    const text = [words, '', name, ...[when(task)].filter(Boolean), 'https://' + from.host + to, ...(stays ? ['', Sx('SayIfThatDoesNotSuitYouOpenItAndPressLeaveSomeb7rdy', "If that does not suit you, open it and press {[Leave]}. Somebody else can take it then.")] : []), ...(v ? ['', v.who.name] : [])].join('\n');
    for (const id of people) {
      try { if (!(await email(id, { kind: 'yours', subject: head + ': ' + name, text, site: from }))) emails++; } catch (e) { log('member ' + id + ' was not emailed that a task of theirs changed: ' + String((e && e.message) || e).replace(/\S+@\S+\.\S+/g, '…').slice(0, 160)); }
      await Promise.resolve(tell(id, { title: head, body: [name, ...(stays ? [when(task)] : [])].filter(Boolean).join('\n'), to, tag: 'task' + N(task.id) })).catch(() => {});
    }
    log('task ' + N(task.id) + ' changed by itself: ' + emails + ' of ' + people.length + ' people who have it were emailed'); return { people: people.length, emails };
  }
  return { stepped, look, voice, speaks, changed };
};
Object.assign(module.exports, { dueSince, calls, when, STEPPED });
