// App 3897375 on mench.com: Tasks (@tasks). The task manager (the app @tasks).
//
// A task is an intent that references @todo. Nothing else makes it one, and nothing about it is kept off Mench:
//   its people      the members it names with +@, or _@ on the older ones (given.js): who it is given to, and nobody else. Whoever wrote it is
//                   not on it unless it says so. A task that names none is unassigned: anyone who has it in front of them (the
//                   people of its space, a member it names) takes it, which adds their line to the intent and nothing else.
//                   The people it is given to do the work of it: they set its state, go through its steps, track their time on
//                   it, say when it is due, and leave it.
//                   What the work is is said by its creator, and by whoever runs its space, or a space above it (spaces.js): its
//                   words, what it pays, the minutes it should take, who reads it, its steps, its space, when it may start, and who it
//                   is given to. Whoever they give it to is one of the people of its space, but where it is the creator who gives it.
//   its space        a space it references (spaces.js): a task is its people's, and of those of the spaces above it.
//   when it is due  the value of its link to @DueDate, written in the intent as "@DueDate 2026-12-31" or, with an hour,
//                   "@DueDate 2026-12-31 17:00". @StartAfter is written the same way: the task is not to be started before it
//   its time        it stands on the list @TimeTracked from whoever spent time on it, once for each stretch: see "time tracked" below
//   its steps       the intents it leads to (every #hashtag it references), and the intents those lead to. A step that is a
//                   plain intent is checked off in the task, so a template of steps is an intent like any other and every
//                   task that references it walks the same steps with checks of its own. A step that is itself a task
//                   is one step of the task above it, with the one state it has as a task: so tasks that reference
//                   tasks are a tree, and what such a step leads to are its own steps. A task is Finished after its
//                   steps: while one of them is still Pending or Working, it cannot be.
//                   A step that is a task and also references @ViewPerStart is done again from
//                   every start: it is a to-do, but its state is the one it has in the task it is met from (the start),
//                   as a plain step's is, and the walk goes on into its own steps within that start. So the 9 areas and
//                   54 items of a cleaning are to-dos, and every new cleaning, a new task that leads to them, does
//                   them all again. A @ViewPerStart to-do that an intent leads to is listed within its starts, not alone.
//   its state       the list it stands on, of the four under @TaskStatus (Pending, Working, Finished, Cancelled): a List Intent
//                   (listed.js) written by the member who set it: from them, at the intent (the task, or one of its steps), in
//                   the task. Setting another replaces the one before, so every change stays on Mench, with who made it and when.
//                   A task with no state yet is Pending. A member moves the steps that have nothing under them, and
//                   the rest follow: once everything under a step is Finished or Cancelled, the
//                   step is Finished, then the step above it, up to the task, which is left for somebody to finish: its window
//                   says so once nothing under it is open. Taking a check back reopens every Finished step and task above it.
//                   Each of these is written by the
//                   member whose check moved it. A step or task with something open under it is not Finished by hand.
//                   A step is checked off when it is Finished; checking it off again writes Pending.
//   a yes or a no   a task that names @YesOrNo, on a line of its own, asks it of each of its steps: whoever may set the status of one says Yes or No to it, a List Intent on @YesOrNoYes or
//                   @YesOrNoNo from them, at the step, in the task. A No cancels the step, a Yes leaves it to be done. It is said on the site alone, never through a key
//   its comments    the intents that answer it (Reply, Community Notes)
// A task is private when it carries a limit, as every intent with a limit is: read only by its author and the
// people its limits name (;@me makes it private to its author alone). Its comments carry the same limits, and the people
// it is given to read them (named ;@ there: +@ would give them the comment as work).
'use strict';
const mench = require('../interactions'), { picture } = require('./3898679.pictures');
const { may: may$, within, shut } = require('../rights');
const often = require('../often');
const ID = require('../ids'), { INCLUDE, FOLLOW, ENTITY, INTENT, NEXT, REPLY, CHOOSE, REQUIRED, MENTION, INCLUDES_ANY: NAMED, GRANT, LISTED_INTENT: LISTED } = ID;
const letsIn = require('../limits');                          // which references let somebody read an intent, as Mench says it
const together = require('../together');
const { made, apart } = require('../memory'), { moment, acting, now: inHand } = require('./6287.layer');
const { ANSWERS } = require('../readers');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const listOrder = require('../listorder');      // the one order of a list on Mench, as its followers are shown
const entities = require('../entities');

const spaces = require('../spaces');      // which spaces there are, who is in each and what they open
const given = require('../given');      // who has the work of an intent, +@, and who are its administrators, _@
const time = require('./3898243');      // the time somebody spent on a task: a link for each stretch
const { units, web } = require('./4592');      // what a number counts: minutes, or money in a currency
const { onList } = require('../listed');      // an intent on a list: a task on that of its state, or put away
// a line that is one reference to an entity, with whatever follows it: "@DueDate 2026-12-31", ";@Name"
const refOf = line => { const m = /^\s*([;:_.,!+|=?~^*-]?)@([A-Za-z0-9_.]+)(?:[ \t]+(.*))?\s*$/.exec(line); return m ? { mark: m[1], handle: m[2].toLowerCase(), rest: (m[3] || '').trim() } : null; };
const bareRef = line => /^\s*[+\-!?:;.,|=_~^*]?[@#][A-Za-z0-9_.]+\s*$/.test(line);      // a line that is a reference and nothing else
const handlesIn = text => new Set([...String(text).matchAll(/(?:^|[^A-Za-z0-9_.])[;:_|+]?@([A-Za-z0-9_.]+)/gm)].map(m => m[1].replace(/[._]+$/, '').toLowerCase()));
// A task's words, as lines, with another title: it is their first line, whole. A first line that is a reference and nothing else, or one
// of its dates (`dates`: their handles), stays, and the title goes above it. What makes the intent a task (`todo`) stays too, where the line said it
function retitle(lines, title, { dates = [], todo = '' } = {}) {
  const first = lines[0] || '', r = refOf(first), stays = bareRef(first) || (!!r && dates.some(h => h && h.toLowerCase() === r.handle)), now = [title, ...(stays ? lines : lines.slice(1))];
  return !todo || handlesIn(now.join('\n')).has(todo.toLowerCase()) ? now : [...now, '@' + todo];
}
// Who reads a task that is written: what its writer chose, true to close it and false to leave it open to everyone; and where nothing was said, it is closed,
// where it is a task of its own (`own`) and neither a step of another one nor brought in. Closed, each member and space it names on a line of its own (`names`) is one it is open to
const SEALS = [';', ':'], closes = (chosen, own) => chosen === undefined || chosen === null ? !!own : !!chosen;
const sealed = lines => lines.some(l => { const r = refOf(l); return !!r && SEALS.includes(r.mark) && !r.rest; });
const closed = (lines, names) => lines.map(l => { const r = refOf(l); return r && !r.mark && !r.rest && names(r.handle) ? ';' + l.trim() : l; });
// What the title of an intent names, as it is kept: [['@', an entity's number], ['#', an intent's]]. The title is its first line that says anything
const inTitle = body => [...(String(body || '').split('\n').find(l => l.trim()) || '').matchAll(/([@#])(\d+)/g)].map(m => [m[1], Number(m[2])]);
// rows by what `of` says of each: Map(that → the rows)
const grouped = (rows, of) => { const out = new Map(); for (const r of rows) { const at = String(of(r)), its = out.get(at); if (its) its.push(r); else out.set(at, [r]); } return out; };
// The files Mench holds, in the order they were sent: a walk through a home is read in the order it was photographed,
// and Mench answers in an order of its own (a photo's handle is made of its hash)
const asSent = (sent, rows) => { const there = new Map(rows.map(r => [r.handle.toLowerCase(), r.handle])); return sent.map(h => there.get(h.toLowerCase())).filter(Boolean); };

const MAY = require('../numbers')({ made: 'TasksAndCommentsAnHour', set: 'ChangesOfTasksAnHour', listed: 'TasksInAList', steps: 'StepsReadOfATask', deep: 'LevelsOfSteps', text: 'CharactersInAMessage', photos: 'PhotosAtAStepOfATask' });
module.exports = ({ pool, q, pub, LIMITS, OPEN, GRANTED, CARD, present, tree, freeHandle, idsOf, social, after, ACTIVE, NOTIFY = 0, members = async () => [ACTIVE], besides = async () => false, spaceOrder = async () => [], asked = async () => new Set(), source, read, reports = async () => undefined, buys = async () => false, comes = async () => undefined, learned = async () => undefined, keptOf = async (me, rows) => rows, called = async () => new Map(), as = async () => undefined, IS_FILE = null, readers = null, asking = () => '', agents = { among: async () => new Set(), named: async () => [], near: async () => [] }, ruledBy = null, doneByLoops = async () => ({}), remove }) => {      // (ruledBy: whose rules hold for everybody (3897375.rules.js), doneByLoops: which makers of tasks a loop does, and whether one does for whoever asks (3897375.makers.js), and remove: takes an intent away (apps/31912.js); asking: how this member reads, where they are who asks, signed in on the site, and '' for anybody else; reports: what this member can report of the home a task names; comes: who comes next to that home; learned: what is known there, and keptOf: of some updates, the skill each was kept as (7704290.keep.js); called: of some entities, what those that a connection brought in are called to this member, '' where they are not told)
  const { Say, Refuse } = pub;
  const N = Number;
  const CHOICE_MARKS = [ID.SINGLE, ID.MULTI];         // @SingleChoice and @MultipleChoice: an intent that asks to pick
  // What a step asks, answered in the task itself (the guest review a cleaner writes first, with photos that are a must): the
  // forms an intent references, as apps/44328.js reads them, and @Required. A step that asks for files may say how many at least,
  // with @MinFileCount and a number on its line.
  const ASK = { [ID.SINGLE]: 'single', [ID.MULTI]: 'multi', [ID.TEXT]: 'text', [ID.NUMBER]: 'number', [ID.DATE]: 'date', [ID.URL]: 'url', [ID.FILE]: 'file' };
  // the references that put a member on an intent: Mention, Includes Any, Includes All, the two that give it (given.js), Entity Notify
  const ASSIGN = () => [MENTION, ...letsIn.of({ by: 'entity', out: false }), ...given.TYPES(), ID.ENTITY_NOTIFY];
  const STATES = require('./3900164.pmsmodel').TASK.states;
  const oneLine = (text, max) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const tag = s => String(s || '').trim().replace(/^#/, '');
  const handleOf = s => String(s || '').trim().replace(/^[;:_]?@/, '');
  const may = (r, me) => !!r && (r.open || N(r.creator) === me.id || r.granted);      // open to all, written by them, or naming them
  const isOpen = at => OPEN.replace('$L', at);
  const GIVE = () => given.now.mark;                                  // +@ (Entity Include), as Mench writes it today
  const MARKS = () => ['', ';', ':', '_', GIVE()[0]];                 // the marks that put a member or a space on an intent: @ ;@ :@ _@ +@
  const LIMIT_MARKS = () => [...SEALS, '_', GIVE()[0]];               // the ones that open a closed intent to whoever they name: the two that close it to everyone else, and the two that give it
  // whether a text names an entity anywhere, on a line of its own or among its words
  const namedIn = (text, h) => new RegExp('(^|[^A-Za-z0-9_.])[;:_|+]?@' + h.replace(/[.]/g, '[.]') + '(?![A-Za-z0-9_])', 'im').test(text);
  // a member: an entity placed under @ActiveMembers or under another of the states of @NotificationLevel (a member who snoozed their notifications is still one)
  const MEMBER = `EXISTS (SELECT 1 FROM mench.active_links a WHERE a.entity_type = ${INCLUDE} AND a.entity_out = u.id AND a.intent_in IS NULL AND a.intent_out IS NULL
    AND (a.entity_in = ${N(ACTIVE)} OR a.entity_in IN (SELECT n.entity_out FROM mench.active_links n WHERE n.entity_in = ${N(NOTIFY)} AND n.entity_type = ${INCLUDE} AND n.intent_in IS NULL AND n.intent_out IS NULL)))`;
  const wordsOf = h => String(h).replace(/([a-z0-9])([A-Z])/g, '$1 $2');      // a hashtag read as words: DesignHomepage → Design Homepage

  // where somebody checks a step themselves: the apps under @WhereACheckIsYourOwn, by their numbers (Tasks, as in its window over any page, and the API, through which a phone writes).
  // A Mench that holds none yet is asked again a minute later: the list may be laid after the first who asks
  const ownHand = () => made('where a check is somebody\'s own', async () => (((await entities.tree(q, 'WhereACheckIsYourOwn', 1)) || {}).kids || []).map(x => N(x.id)).filter(Boolean), { lasts: v => (v.length ? null : 60000) });
  // the entities this app reads, found by the handles they were born with (registry.js writes them), so renaming one moves nothing
  const ids = () => made('the entities of Tasks', async () => {
    const want = ['todo', 'DueDate', ...STATES, 'StartAfter', 'TimeTracked', 'ArchivedTasks', 'ViewPerStart', 'CompletedTasks', 'MinFileCount', 'Listings', 'TaskAdministrators', 'YesOrNo', 'YesOrNoYes', 'YesOrNoNo', 'Leads', 'WentLiveWith'], got = await idsOf(q, want);
    const missing = want.map(h => h.toLowerCase()).filter(h => !got[h]);
    if (missing.length) for (const r of await mench.entities(q, { named: missing, by: '1' }, 'lower(handle) AS h, min(id) AS id')) got[r.h] = Number(r.id);      // an entity written by hand is found by the handle it has today
    const k = { todo: got.todo, due: got.duedate, state: {} };
    for (const s of STATES) k.state[s] = got[s.toLowerCase()];
    if (!k.todo || !k.due || STATES.some(s => !k.state[s])) return null;
    // the newer ones: a Mench that does not hold them yet (the registry writes them at the next start) simply goes without
    k.start = got.startafter || 0;
    k.archive = got.archivedtasks || 0;
    // +@, who a task is given to without being made its admin (given.js), with the mark Mench has for it today
    const ty = (await pub.types(q)).byId.get(given.WORK); given.now.mark = ty && ty.prefix && ty.sign === '@' ? ty.prefix + '@' : given.MARK;
    given.now.line = N(got.taskadministrators) || Infinity;      // from which link on _@ names an administrator of a task, and gives nobody its work
    k.perStart = got.viewperstart || 0;                             // a to-do that is done again from every start (see "its steps")
    k.homes = got.listings || 0;                                    // what the listings stand under: the one a task is for is said at its top (one)
    k.leads = got.leads || 0;                                       // what a lead names: it is a task while it has a next step (apps/5699101.leads.js)
    k.minFiles = got.minfilecount || 0;                             // how many files a step that asks for them needs at least (asksOf)
    k.yn = got.yesorno && got.yesornoyes && got.yesornono ? { is: got.yesorno, yes: got.yesornoyes, no: got.yesornono } : null;      // a task that names the first asks a yes or a no of each of its steps
    k.time = got.timetracked || 0;
    k.live = got.wentlivewith || 0;                                 // the updates of the site that brought what a step asks for (apps/6287.updates.js)
    k.stateIds = STATES.map(s => k.state[s]);
    k.stateOf = new Map(STATES.map(s => [k.state[s], s]));
    // done: the statuses placed under @CompletedTasks (DONE) on Mench, Finished and Cancelled. Until Mench lists
    // them, those two.
    const listed = got.completedtasks ? (await mench.links(q, { entity_in: got.completedtasks, entity_type: INCLUDE, entity_out: k.stateIds, alone: true }, 'entity_out')).map(r => k.stateOf.get(N(r.entity_out))) : [];
    DONE = new Set(listed.length ? listed : DONE_FIRST);
    k.done = DONE;
    return k;
  });
  const goes = require('./3897375.rules')({ q, pool, pub, by: ruledBy, remove: (site, me, r) => remove(site, me, r.id, { confirm: '#' + r.h }) });      // when a task can be finished, when its clock starts and stops, and who reads a new one
  const makers = require('./3897375.makers')({ q, pool, pub, order: spaceOrder, loops: doneByLoops, remove: (site, me, r) => remove(site, me, r.id, { confirm: '#' + r.h }) });      // what makes tasks by itself, and the space its tasks go to where somebody said so
  const ready = async () => { const [k] = await Promise.all([ids(), goes.look()]); if (!k) throw new Say(Sx('SayTasksAreBeingPreparedTryAgainInAMinute8rmy', "{Tasks} are being prepared. Try again in a minute")); return k; };
  // the rules a page goes by itself, as somebody presses (3897375.page.atonce.js), in a space or (0) in none
  const rulesTold = space => Object.fromEntries(['sealed', 'starts', 'kept'].map(what => [what, goes.at(space).when(what)]));
  // the space a task is in: the first it names
  const placeOf = async (run, id) => { const all = [...spaces.held().byId.keys()], [l] = all.length ? await mench.links(run, { intent_in: id, entity_in: all, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.entity_in', 'l.id', 1) : []; return l ? N(l.entity_in) : 0; };

  // The terms of a task (what it pays, how long it should take): the entities placed under @TaskTerms, in its order. A task or
  // a step names one on a line of its own, with its value after it ("@EstimatedMinutes 30"); the value is read from the
  // words as the reader is shown them, so a private task reads too. `unit`: what the number counts (apps/4592.js), 'min' for
  // minutes, else a currency's three letters. One that is a single choice as well (it stands under Mench's own list of those,
  // as @ClaudeChats does) is said by naming one of the entities under it (`of`), on a line of its own ("@TasksChat").
  const termsList = () => made('the terms of a task', async () => {
    const list = ((await entities.tree(q, 'TaskTerms')) || {}).kids || [], counts = list.length ? await units(q) : new Map(), picks = list.length ? (await mench.links(q, { entity_in: ID.DATA_SINGLE, entity_out: list.map(u => u.id), entity_type: INCLUDE, alone: true }, 'entity_out')).map(l => N(l.entity_out)) : [], of = await entities.lists(q, picks);
    return list.map(u => ({ id: u.id, handle: u.handle, name: u.name, cover: u.cover, unit: counts.get(u.id), of: of.get(u.id) }));
  });
  const termsIn = (list, text) => {
    if (!list.length || !text) return undefined;
    const said = new Map(), alone = new Set(), low = h => String(h).toLowerCase();
    for (const l of String(text).split('\n')) { const r = refOf(l); if (!r || r.mark) continue; if (!r.rest) alone.add(r.handle); else if (!said.has(r.handle)) said.set(r.handle, r.rest.slice(0, 60)); }
    const out = list.flatMap(({ of, ...t }) => (of ? of.filter(x => alone.has(low(x.handle))).map(x => ({ ...t, handle: x.handle, cover: x.cover || t.cover, value: x.name })) : said.has(low(t.handle)) ? [{ ...t, value: said.get(low(t.handle)) }] : []));
    return out.length ? out : undefined;
  };

  // Limits on how fast one member writes: comments and new tasks, and states set
  const logs = { made: often(Infinity, { of: { type: INTENT, app: 'tasks', anew: false } }), set: often(Infinity, { of: { type: LISTED, app: 'tasks' } }) }, allowed = (kind, id, most) => logs[kind](id, most);

  // Every space (spaces.js), and how this member stands with each: `member`, they open it, so its tasks are theirs to see, take
  // and write; `follows`, one they follow, whose open tasks they are shown and may take too
  async function theirSpaces(run, me) {
    const p = await spaces.now(), how = await spaces.of(me), all = [...p.byId.keys()];
    const follows = new Set((all.length ? await mench.links(run, { entity_type: FOLLOW, entity_out: me.id, entity_in: all, alone: true }, 'entity_in') : []).map(r => N(r.entity_in)));
    return new Map([...p.byId.values()].map(t => [t.id, { id: t.id, handle: t.handle, name: t.name, cover: t.cover, runs: how.runs.has(t.id), follows: follows.has(t.id), member: how.opens.has(t.id), archived: t.archived }]));
  }
  const theirsOf = w => !!w && (w.member || w.follows);
  // who a task of a space is offered to: everyone the space lists, its own people and those of the spaces under it (told as a page shows them)
  async function folkOf(ids) {
    const p = spaces.held(), by = new Map(ids.map(id => [id, [...spaces.everyone(p, id).keys()]])), all = [...new Set([...by.values()].flat())];
    const u = new Map((all.length ? await mench.entities(q, { id: all }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(r => [N(r.id), { handle: r.handle, name: r.name, cover: r.cover }]));
    return new Map([...by].map(([id, list]) => [id, list.map(x => u.get(x)).filter(Boolean)]));
  }

  // The steps of tasks. A task's steps are the intents it leads to and the intents those lead to, level by level, each taken
  // once, up to MAY.steps, and only those this member may open (an intent behind a limit is left out with everything only
  // it leads to). A step that is itself a task is one step of the task above it and the walk ends there: what it leads to
  // are its own steps, checked off in it. A to-do that references @ViewPerStart is not such a step: it is checked off in
  // the task it is met from, and the walk goes on into what it leads to.
  //   root id → { list: [step ids, level by level], tasks: the steps that are tasks, kids: intent → the steps under it }
  // `all`: a step that is a task counts even when this member may not open it (every task on a task's checklist is
  // finished before the task is). Such a step is in `shut`, and nothing of it but its state is read.
  // `on`: what a list that is kept is made of (listed): every intent met on the way, and which of them are limited, is noted there
  async function stepsOf(run, roots, me, k, all = false, on = null) {
    const own = new Map(roots.map(r => [String(r), { list: [], tasks: new Set(), kids: new Map(), shut: new Set() }]));
    let front = new Map(roots.map(r => [String(r), [String(r)]]));
    // A task that is also a form (it references @SingleChoice or @MultipleChoice, as a poll does) leads to its choices:
    // they are what is picked in it, not steps to check off. What a choice leads to is not walked either.
    const forms = new Set((await mench.links(run, { entity_in: CHOICE_MARKS, intent_in: roots.map(r => String(r)), entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT intent_in')).map(r => String(r.intent_in)));
    const opened = new Set(), isTask = new Map(), given$ = on ? on.forms : await asked();
    for (let level = 0; level < MAY.deep && front.size; level++) {
      const from = [...new Set([...front.values()].flat())], kids = new Map(), fresh = new Set();
      for (const e of await mench.links(run, { entity_type: NEXT, intent_in: from, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'intent_in, intent_out', listOrder.LEADS(''))) {
        const a = String(e.intent_in), b = String(e.intent_out);
        if (!kids.has(a)) kids.set(a, []);
        if (!kids.get(a).includes(b)) kids.get(a).push(b);
        if (!isTask.has(b)) fresh.add(b);
      }
      if (fresh.size) {
        for (const r of await mench.intents(run, { id: [...fresh], given: { limits: LIMITS, me: me.id } }, `p.id, p.entity_creator AS creator, (${isOpen(':limits')}) AS open, ${GRANTED('p', ':me', me.id)} AS granted`)) {
          if (may(r, me)) opened.add(String(r.id)); if (on) { on.names.add(N(r.id)); if (!r.open) on.limited.push(N(r.id)); } }
        // a task: it references @todo, and not @ViewPerStart (a to-do done again from every start is walked as a step of it)
        const todo = new Set(), per = new Set();
        for (const r of await mench.links(run, { entity_in: [k.todo, k.perStart || k.todo], intent_in: [...fresh], entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT intent_in, entity_in'))
          (N(r.entity_in) === k.todo ? todo : per).add(String(r.intent_in));
        for (const f of fresh) isTask.set(f, todo.has(f) && !(k.perStart && per.has(f)));
        // a step that asks to pick, at any level, leads to its choices: they are picked when it is answered, not checked off
        for (const r of await mench.links(run, { entity_in: CHOICE_MARKS, intent_in: [...fresh], entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT intent_in')) forms.add(String(r.intent_in));
      }
      const next = new Map();
      for (const [root, nodes] of front) {
        const o = own.get(root), on = [];
        for (const n of nodes) for (const c of kids.get(n) || []) {
          if (forms.has(n)) continue;      // a form's choices: the task's own, or those of a step that asks to pick
          if (!level && given$.has(N(c))) continue;      // what was answered at a step of the form the task was written with, as in an order for supplies (apps/7938657.js)
          const closed = !opened.has(c);
          if (c === root || (closed && !(all && isTask.get(c))) || o.list.includes(c) || o.list.length >= MAY.steps) continue;
          o.list.push(c); if (closed) o.shut.add(c);
          if (!o.kids.has(n)) o.kids.set(n, []);
          o.kids.get(n).push(c);
          if (isTask.get(c)) o.tasks.add(c); else on.push(c);
        }
        if (on.length) next.set(root, on);
      }
      front = next;
    }
    return own;
  }
  // The steps of one task as its window lists them: in the author's order, depth first, each with the task it is checked
  // off in (`in`: the nearest task above it). A step that is a task is followed into its own steps, which are checked off
  // in it; a task met again on the way down from itself is listed and not followed again.
  async function walkSteps(run, rootId, me, k) {
    const trees = new Map();
    for (let level = [String(rootId)], depth = 0; level.length && depth < 12 && trees.size < 200; depth++) {
      const next = [];
      for (const [root, own] of await stepsOf(run, level, me, k)) { trees.set(root, own); for (const s of own.tasks) if (!trees.has(s) && !next.includes(s)) next.push(s); }
      level = next.filter(s => !trees.has(s));
    }
    const out = [], onPath = new Set([String(rootId)]);
    const walk = (ctx, node, depth) => {
      const own = trees.get(ctx);
      for (const c of (own && own.kids.get(node)) || []) {
        if (out.length >= MAY.steps) return;
        const sub = own.tasks.has(c);
        out.push({ id: c, depth, in: ctx, task: sub });
        if (!sub) walk(ctx, c, depth + 1);
        else if (!onPath.has(c) && trees.has(c)) { onPath.add(c); walk(c, c, depth + 1); onPath.delete(c); }
      }
    };
    walk(String(rootId), String(rootId), 1);
    return out;
  }
  // the state of a step as a task counts it: its own when it is a task, the one it has in this task otherwise
  const stepState = (states, taskId, stepId, sub) => (states.get(sub ? stepId + ':' + stepId : String(taskId) + ':' + stepId) || {}).state || 'Pending';
  // What each of these intents asks when it is a step: id → { inputs: ['file', 'single', ...], required, min }. Only the intents
  // that ask something are in it. An intent picks one or several, never both (the first it names), as apps/44328.js reads it.
  async function asksOf(run, intentIds, k) {
    const out = new Map();
    if (!intentIds.length) return out;
    const marks = [...Object.keys(ASK).map(N), REQUIRED, ...(k.minFiles ? [k.minFiles] : [])];
    for (const r of await mench.links(run, { intent_in: intentIds.map(String), entity_in: marks, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, entity_in, value', 'id')) {
      const id = String(r.intent_in), u = N(r.entity_in), a = out.get(id) || { inputs: [], required: false, min: 0 };
      const kind = ASK[u];
      if (kind && !a.inputs.includes(kind) && !((kind === 'single' || kind === 'multi') && a.inputs.some(x => x === 'single' || x === 'multi'))) a.inputs.push(kind);
      if (u === REQUIRED) a.required = true;
      if (k.minFiles && u === k.minFiles) a.min = Math.max(0, Math.min(50, parseInt(String(r.value || '').trim(), 10) || 0));
      out.set(id, a);
    }
    for (const [id, a] of out) if (!a.inputs.length) out.delete(id);
    return out;
  }
  // The choices of the steps that ask to pick: step id → [{ id, hashtag, title, details, required }], in the author's order.
  // A choice that asks for words (@LongText) wants them written when it is picked, and must have them when it is @Required.
  // One that is not open to whoever asks is left out: an intent of somebody else's named as a choice said its first line.
  async function choicesOf(run, stepIds, me, k) {
    const out = new Map();
    if (!stepIds.length) return out;
    const rows = (await run(`SELECT n.intent_in, p.id, p.hashtag, p.body, p.entity_creator AS creator, (${isOpen('$3')}) AS open, ${GRANTED('p', '$4', me.id)} AS granted FROM mench.active_links n JOIN mench.active_intents p ON p.id = n.intent_out WHERE n.intent_in = ANY($1::bigint[]) AND n.entity_type = $2 AND n.entity_in IS NULL AND n.entity_out IS NULL AND p.body IS NOT NULL ORDER BY ${listOrder.LEADS('n')}`, [stepIds.map(String), NEXT, LIMITS, me.id])).filter(r => may(r, me));
    const theirs = await asksOf(run, [...new Set(rows.map(r => String(r.id)))], k);
    for (const r of rows) {
      const list = out.get(String(r.intent_in)) || [], a = theirs.get(String(r.id));
      if (list.some(o => o.id === String(r.id)) || list.length >= 30) continue;
      list.push({ id: String(r.id), hashtag: r.hashtag, title: String(r.body).split('\n')[0].trim() || r.hashtag, details: !!(a && a.inputs.includes('text')) || undefined, required: !!(a && a.inputs.includes('text') && a.required) || undefined });
      out.set(String(r.intent_in), list);
    }
    return out;
  }
  // The answers already given in these tasks: "task:step" → { comment, by, at }, the latest comment on the task that
  // references the step (answer, below, writes it so).
  async function answersOf(run, taskIds, stepIds) {
    const out = new Map();
    if (!taskIds.length || !stepIds.length) return out;
    for (const r of await run(`SELECT c.intent_out AS task, s.intent_out AS step, p.hashtag, p.entity_creator AS creator, p.id FROM mench.active_links c
        JOIN mench.active_links s ON s.intent_in = c.intent_in AND s.entity_type = $4 AND s.entity_in IS NULL AND s.entity_out IS NULL
        JOIN mench.active_intents p ON p.id = c.intent_in
      WHERE c.intent_out = ANY($1::bigint[]) AND c.entity_type = ANY($3::bigint[]) AND c.entity_in IS NULL AND c.entity_out IS NULL AND s.intent_out = ANY($2::bigint[]) ORDER BY p.id`, [taskIds.map(String), stepIds.map(String), ANSWERS, NEXT]))
      out.set(String(r.task) + ':' + String(r.step), { comment: r.hashtag, by: N(r.creator), id: String(r.id) });
    return out;
  }

  // a status that is done: one @CompletedTasks lists (read again with the other entities of this app, in ids)
  const DONE_FIRST = ['Finished', 'Cancelled'];
  let DONE = new Set(DONE_FIRST);
  const isClosed = s => DONE.has(s);

  // Which of these lists each intent stands on within each task: "task:intent" → { list, by, at }. So stands the live state of each (statesOf), and what was said to a step where the task asks (saidOf)
  const standsOn = async (run, taskIds, lists) => new Map((taskIds.length ? await mench.links(run, { intent_out: taskIds, entity_type: LISTED, entity_out: lists }, 'l.intent_in, l.intent_out, l.entity_out AS list, l.entity_in, (SELECT c.time FROM mench.interactions c WHERE c.id = l.id) AS at', 'l.id') : [])
    .map(r => [String(r.intent_out) + ':' + String(r.intent_in), { list: N(r.list), by: N(r.entity_in), at: r.at }]));
  const statesOf = async (run, taskIds, k) => new Map([...await standsOn(run, taskIds, k.stateIds)].map(([at, x]) => [at, { ...x, state: k.stateOf.get(x.list) }]));
  const saidOf = async (run, taskIds, k) => new Map([...await standsOn(run, taskIds, [k.yn.yes, k.yn.no])].map(([at, x]) => [at, { ...x, said: x.list === k.yn.yes ? 'yes' : 'no' }]));

  /** Where each of these stands that is a task, and since when: Map(its number → { state: Pending, Working ..., at }) */
  async function states(ids) {
    if (!ids.length) return new Map(); const k = await ready(), are = (await mench.links(q, { intent_in: ids, entity_in: k.todo, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT intent_in')).map(r => N(r.intent_in)), at = await statesOf(q, are.map(String), k);
    return new Map(are.map(id => { const s = at.get(id + ':' + id); return [id, { state: s ? s.state : STATES[0], at: s ? s.at : 0 }]; }));
  }

  /** Of these intents, those that are a task or a step of one and that this member may open: Map(its number → { state, done: whether that is the end of it, said: 'yes' or 'no' where the task asked and they said so }).
      What was said no to is over. The tasks they stand under are looked for above them */
  async function standOf(ids, me) {
    const of = new Set(ids.map(String)), out = new Map(); if (!of.size || !me) return out; const k = await ready(), all = new Set(of);
    for (let front = [...of], level = 0; front.length && level < MAY.deep; level++) {
      front = (await mench.links(q, { entity_type: NEXT, intent_out: front, intent_in: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'DISTINCT intent_in')).map(r => String(r.intent_in)).filter(x => !all.has(x)); front.forEach(x => all.add(x)); }
    const on = (await mench.links(q, { intent_in: [...all], entity_in: k.todo, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT intent_in')).map(r => String(r.intent_in)); if (!on.length) return out;
    const [own, states, said] = await Promise.all([stepsOf(q, on, me, k), statesOf(q, on, k), k.yn ? saidOf(q, on, k) : new Map()]), put = (id, state, s) => { const done = isClosed(state) || !!(s && s.said === 'no'), had = out.get(N(id)); if (!had || (had.done && !done)) out.set(N(id), { state, done, said: s ? s.said : undefined }); };      // (a step of several tasks is open as long as it is in one of them)
    for (const t of on) { if (of.has(t)) put(t, stepState(states, t, t, true)); const o = own.get(t); for (const s of o ? o.list : []) if (of.has(s)) put(s, stepState(states, t, s, o.tasks.has(s)), said.get(t + ':' + s)); }
    return out;
  }
  /** Of these, those that are not done */
  const undone = async (ids, me) => new Map([...await standOf(ids, me)].filter(([, x]) => !x.done));
  /** What an intent that is no task comes to, by the tasks and the steps of tasks it leads to: Map(its number → { state, of: how many it leads to, done: how many of these are }). One that leads to none has no such state */
  async function comesTo(ids, me) {
    const leads = ids.length ? await mench.links(q, { entity_type: NEXT, intent_in: ids, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'DISTINCT intent_in, intent_out') : [], at = await standOf([...new Set(leads.map(l => N(l.intent_out)))], me), out = new Map();
    for (const id of ids.map(N)) { const all = leads.filter(l => N(l.intent_in) === id).map(l => at.get(N(l.intent_out))).filter(Boolean), done = all.filter(x => x.done).length; if (all.length) out.set(id, { state: STATES[done === all.length ? (all.some(x => x.state === STATES[2]) ? 2 : 3) : done || all.some(x => x.state === STATES[1]) ? 1 : 0], of: all.length, done }); }
    return out;
  }

  /** How many of the steps under each of these tasks are not done yet, whoever may open them: Map(its number → n) @param {any[]} of */
  async function open(of) {
    const k = await ready(), steps = of.length ? await stepsOf(q, of, { id: 0 }, k, true) : new Map(), all = await statesOf(q, [...new Set([...of.map(String), ...[...steps.values()].flatMap(o => [...o.tasks])])], k);
    return new Map(of.map(id => { const own = steps.get(String(id)); return [N(id), own ? own.list.filter(s => !isClosed(stepState(all, id, s, own.tasks.has(s)))).length : 0]; }));
  }

  // The lines of a task that say who reads it, and the space it is in: what is written under it says the same
  function carriedOf(text, byHandle) {
    const limits = text.split('\n').filter(l => { const r = refOf(l); return !!r && LIMIT_MARKS().includes(r.mark) && !r.rest; }), at = [...handlesIn(text)].find(h => byHandle.has(h));
    return [...limits.map(l => l.trim()), ...(at && !limits.some(l => refOf(l).handle === at) ? ['@' + byHandle.get(at).handle] : [])];
  }
  const carries = async (me, text) => { await ready(); return carriedOf(String(text), new Map([...(await theirSpaces(q, me)).values()].map(w => [w.handle.toLowerCase(), w]))); };

  /** What stands right under each of these tasks, in its writer's order: Map(its number → [{ id, state, done, task: it is one itself }]), of the steps this member may open @param {any} me @param {any[]} of */
  async function under(me, of) {
    const k = await ready(), steps = of.length ? await stepsOf(q, of, me, k) : new Map(), all = await statesOf(q, [...new Set([...of.map(String), ...[...steps.values()].flatMap(o => [...o.tasks])])], k);
    return new Map(of.map(id => { const own = steps.get(String(id)); return [N(id), ((own && own.kids.get(String(id))) || []).map(s => { const task = own.tasks.has(s), state = stepState(all, id, s, task); return { id: N(s), state, done: isClosed(state), task: task || undefined }; })]; }));
  }

  /* ---------- time tracked ----------
     The time somebody spent on a task is one link for each stretch of it (apps/3898243.js). Setting a task to Working is what starts one, for the member who set it; the task leaving Working, whoever moves it, ends every
     one running on it. A member has one running at most. One can also be written whole, by hand, put right, and taken away again. */
  const stop = async (run, site, me, k, x, at) => { await time.put(run, site.id, me.id, k.time, { ...x, end: await leftAt(run, x, at, await placeOf(run, x.task)) || at }, x.id); return 1; };
  // One that somebody left running ends with the last thing they did on its task, a line they checked or what they wrote under it, where a rule says that it was left (3897375.rules.js). '' where it was not
  async function leftAt(run, x, at, space) {
    const left = since => goes.at(space).says('stops', { idle: (Date.parse(at) - Date.parse(since)) / 3600000 }); if (!left(x.start)) return '';
    const [r] = await mench.interactions(run, { entity_creator: x.who, intent_out: x.task, time: { from: x.start, under: at }, if: 'c.intent_in IS DISTINCT FROM c.intent_out' }, 'max(c.time) AS time'), last = r && r.time ? new Date(r.time).toISOString() : ''; return last && left(last) ? last : '';
  }

  // Who a task is given to: the members and the agents it names with +@, or with _@ on an older one (given.js), and nobody else.
  //   named: its references that put an entity on it; folk: which of those entities are members, or agents (3897375.agents.js)
  const givenTo = (named, folk) => [...new Set(named.filter(given.works).map(x => N(x.entity_in)).filter(id => folk.has(id)))];
  /* A task somebody gives this member who is in no space with them, whom they do not follow and never let in, waits for their yes, as a first message of theirs does (apps/3541686.own.js): until then it is
     not one of theirs. It counts nowhere, stands in no calendar and on no phone, and is asked about at the top of their tasks. A yes lets in whoever wrote it, for messages too; and whoever says where a
     task stands took it. A connection is nobody, and what it gives waits for nothing. (These writers, a Set) */
  async function strangers(me, writers) {
    const others = me && N(me.id) && social.welcome ? [...new Set(writers.map(N))].filter(id => id && id !== N(me.id)) : []; if (!others.length) return new Set();
    await spaces.now(); const far = others.filter(id => !spaces.common(spaces.held(), me.id, id).length); if (!far.length) return new Set();
    const [folk, known] = await Promise.all([mench.links(q, { entity_type: INCLUDE, entity_in: await members(), entity_out: far, alone: true }, 'entity_out'), social.welcome(me)]);
    return new Set(folk.map(r => N(r.entity_out)).filter(id => !known.has(id)));
  }
  // A member's own open tasks, in SQL: `col` is a task's id, `who` the member (`me`). The same rules as the list's: given to them
  // (givenTo), its latest state not one of those that are done, not put away, and not waiting for their yes. What asks this is the
  // calendar, for its number and for what it shows. '' until Mench holds what the app needs.
  async function mineOpen(col, who, me = null) {
    const k = await ids(); if (!k) return '';
    const far = me ? [...await strangers(me, (await mench.links(q, { with: { p: 'intent_in' }, entity_in: me.id, entity_out: mench.NONE, intent_out: mench.NONE, if: given.WORKS('l') }, 'DISTINCT p.entity_creator AS by')).map(r => r.by))] : [];
    const closed = STATES.filter(isClosed).map(s => N(k.state[s]));
    return `EXISTS (SELECT 1 FROM mench.active_links ga WHERE ga.intent_in = ${col} AND ${given.WORKS('ga')} AND ga.entity_in = ${who} AND ga.entity_out IS NULL AND ga.intent_out IS NULL)
      AND coalesce((SELECT ts.entity_out FROM mench.active_links ts WHERE ts.intent_out = ${col} AND ts.intent_in = ${col} AND ts.entity_type = ${LISTED} AND ts.entity_out = ANY(${`'{${k.stateIds.map(N).join(',')}}'::bigint[]`}) ORDER BY ts.id DESC LIMIT 1) <> ALL('{${closed.join(',')}}'::bigint[]), true)
      ${k.archive ? `AND NOT EXISTS (SELECT 1 FROM mench.active_links tr WHERE ${onList('tr', N(k.archive))} AND tr.intent_out = ${col} AND tr.intent_in = ${col})` : ''}
      ${far.length ? `AND NOT EXISTS (SELECT 1 FROM mench.active_intents fa WHERE fa.id = ${col} AND fa.entity_creator = ANY('{${far.join(',')}}'::bigint[]) AND NOT EXISTS (SELECT 1 FROM mench.active_links ow WHERE ow.intent_out = ${col} AND ow.intent_in = ${col} AND ow.entity_type = ${LISTED} AND ow.entity_out = ANY('{${k.stateIds.map(N).join(',')}}'::bigint[]) AND ow.entity_in = ${who}))` : ''}`;
  }
  // What each of these may do with a task, from how they stand with it (rightsOf, at the foot of this file):
  //   state   set its state, go through its steps: the people it is given to, and whoever runs its space
  //   time    track time on it: the people it is given to, and nobody else
  //   due     say when it is due: the people it is given to, and whoever may change it
  //   set     change when it may start, its space and its steps: its creator, its administrators, and whoever runs its space
  //   edit    change the intent itself, its words, what it pays, the minutes it should take and who reads it: the same
  //   give    change who it is given to: the same
  //   pick    take it themselves: anyone who has it in front of them, while it is given to nobody
  //   leave   have it no more: the people it is given to
  //   shelve  put it away: the same as change it
  // Its administrators are whom it names with _@ (given.js): they do with it what its creator does, and do not have it by that.
  // So whoever has a task does the work of it, and what the work is and what it pays is said by whoever gave it.
  // Whoever may change any intent changes a task that is not private as they change any intent.
  // A task a connection brought in (its creator is not a member) is kept where it came from: its words, its dates and its
  // space are not changed here, since the next import would write them again. It is taken, handed on and moved.
  // Who runs a space runs the tasks of it and of every space under it (`leads`): a private one only where it is kept to such a space.
  // Whoever may run every space (@MayRunEverySpace, rights.js) changes who any task they read is given to, a private one included,
  // choosing among the people of its space. Where running its space, or every one, is the only reason somebody may (group),
  // whoever they add must be one of the space's people.
  // How one member stands with these tasks, read inside whatever is being written: Map(a task → how). All of them at once, in four questions however many there are
  async function standings(run, me, tasks) {
    const out = new Map(); if (!tasks.length) return out;
    const all = await mench.links(run, { intent_in: tasks.map(t => t.id), entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, entity_type: [...new Set([...ASSIGN(), ...LIMITS])] }, 'l.id, l.intent_in, l.entity_type AS type, l.entity_in', 'l.id');
    const refsOf = new Map(); for (const r of all) refsOf.set(N(r.intent_in), [...(refsOf.get(N(r.intent_in)) || []), r]);
    const every = [...new Set(all.filter(r => ASSIGN().includes(N(r.type))).map(r => N(r.entity_in)))];
    const folk = new Set((await mench.links(run, { entity_type: INCLUDE, entity_in: await members(), entity_out: [...new Set([...every, ...tasks.map(t => N(t.creator))])], alone: true }, 'entity_out')).map(r => N(r.entity_out)));
    // a space it is in, that this member opens or follows (read as it was held before Mench was locked: spaces.js)
    const p = spaces.held(), { opens, runs } = spaces.stand(p, me.id), lets = letsIn.lets(), shut = every.filter(id => p.byId.has(id) && !opens.has(id));
    const follows = new Set(shut.length ? (await mench.links(run, { entity_type: FOLLOW, entity_out: me.id, entity_in: shut, alone: true }, 'entity_in')).map(r => N(r.entity_in)) : []);
    const aides = await agents.among(every.filter(id => !folk.has(id)), run), works = new Set([...folk, ...aides]);
    for (const t of tasks) {
      const refs = refsOf.get(N(t.id)) || [], named = refs.filter(r => ASSIGN().includes(N(r.type))), ids = [...new Set(named.map(r => N(r.entity_in)))], theirs = ids.filter(id => p.byId.has(id)), priv = refs.some(r => lets.includes(N(r.type)));      // (private: it says whom it is for. One that only leaves somebody out is as open as any)
      const who = givenTo(named, works), mine = N(t.creator) === me.id;
      const s = { who, forMe: who.includes(me.id), aided: who.some(id => aides.has(id)), mine, admins: named.filter(given.runs).map(r => N(r.entity_in)), admin: named.some(r => given.runs(r) && N(r.entity_in) === me.id), at: theirs[0] || 0, circle: mine || ids.includes(me.id) || theirs.some(id => opens.has(id) || follows.has(id)), priv, kept: !folk.has(N(t.creator)),
        space: theirs.length > 0, ...(at => ({ leads: at(runs).length > 0, there: at(opens) }))(of => [...new Set(refs.filter(r => of.has(N(r.entity_in)) && (!priv ? ASSIGN().includes(N(r.type)) : lets.includes(N(r.type)))).map(r => N(r.entity_in)))]) };
      out.set(N(t.id), { ...s, may: rightsOf(s, me) });
    }
    return out;
  }
  const standing = async (run, me, intent) => (await standings(run, me, [intent])).get(N(intent.id));

  // What a list of tasks shows: each as a card, with its due date, space, people, state and steps done (`on`: as in stepsOf, and whose name and picture it shows)
  async function describe(rows, me, k, known, on = null) {
    if (!rows.length) return [];
    const ids = rows.map(r => r.id), cards = new Map((await present(rows, { lean: true })).map(c => [String(c.id), c]));      // (its title, who wrote it and when)
    const refs = await mench.links(q, { intent_in: ids, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.id, l.intent_in, l.entity_type AS type, l.entity_in, l.value', listOrder.LEADS('l'));
    const spent = await time.of(q, k.time, { task: ids }), far = await strangers(me, rows.map(r => r.creator)), refsOf = grouped(refs, r => r.intent_in), spentOn = grouped(spent, x => x.task);
    const entityIds = [...new Set([...refs.map(r => N(r.entity_in)), ...rows.map(r => N(r.creator)), ...spent.map(x => x.who)])];
    const entities = new Map((await mench.entities(q, { id: entityIds }, `id, handle, name, coalesce(cover, '') AS cover`)).map(u => [N(u.id), { handle: u.handle, name: u.name || u.handle, cover: u.cover }]));
    const people = new Set((await mench.links(q, { entity_type: INCLUDE, entity_in: await members(), entity_out: entityIds, alone: true }, 'entity_out')).map(r => N(r.entity_out))), aides = await agents.among(entityIds.filter(id => !people.has(id))), folk = new Set([...people, ...aides]);
    for (const id of aides) if (entities.has(id)) entities.get(id).agent = true;
    const steps = await stepsOf(q, ids, me, k, true, on);
    const states = await statesOf(q, [...new Set([...ids.map(String), ...[...steps.values()].flatMap(o => [...o.tasks])])], k);
    // archived: the task stands on the list @ArchivedTasks, put there by whoever put it away (see archive below)
    // (and whether the reader is who put it away: Archived lists those too, whoever they are given to, so that what they
    // archived can be brought back)
    const shelf = k.archive ? await mench.links(q, { entity_type: LISTED, entity_out: k.archive, intent_out: ids, if: 'l.intent_in = l.intent_out', by: 'l.intent_out', given: { x: me ? me.id : 0 } }, 'l.intent_out, bool_or(l.entity_in = :x) AS mine') : [];
    const shelved = new Set(shelf.map(r => String(r.intent_out))), shelvedMine = new Set(shelf.filter(r => r.mine).map(r => String(r.intent_out)));
    const out = [], W = await repeats.ways();
    for (const r of rows) {
      const c = cards.get(String(r.id)), own = refsOf.get(String(r.id)) || [], creator = N(r.creator);
      // a day, with an hour when one was written: the value of the task's link to @DueDate, and to @StartAfter
      const whenOf = async field => {
        const l = field ? own.find(x => N(x.entity_in) === field) : null;
        if (!l || !l.value) return '';
        const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{1,2}:\d{2}))?/.exec(String(l.value).trim());
        return m && !isNaN(Date.parse(m[1])) ? m[1] + (m[2] ? ' ' + m[2].padStart(5, '0') : '') : '';
      };
      const due = await whenOf(k.due), start = await whenOf(k.start);
      const named = own.filter(x => ASSIGN().includes(N(x.type)));
      const wsRef = named.find(x => known.has(N(x.entity_in))), ws = wsRef ? known.get(N(wsRef.entity_in)) : null;
      // who it is given to. Nobody, and it is unassigned
      const who = givenTo(named, folk);
      const st = states.get(String(r.id) + ':' + String(r.id)), stp = steps.get(String(r.id)) || { list: [], tasks: new Set(), shut: new Set() };
      // its steps: how many are done (a status DONE lists), of all of them
      const stepStates = stp.list.map(s => stepState(states, r.id, s, stp.tasks.has(s))), counted = stepStates.length, done = stepStates.filter(isClosed).length;
      const lets = letsIn.lets(), priv = own.some(x => lets.includes(N(x.type))), near = named.some(x => theirsOf(known.get(N(x.entity_in))));
      const admins = named.filter(given.runs).map(x => N(x.entity_in));      // its administrators, who do with it what its writer does
      const stand = { who, forMe: who.includes(me.id), aided: who.some(id => aides.has(id)), mine: creator === me.id, admin: admins.includes(me.id), circle: creator === me.id || named.some(x => N(x.entity_in) === me.id) || near, priv, kept: !people.has(creator),
        leads: named.some(x => (known.get(N(x.entity_in)) || {}).runs && (!priv || lets.includes(N(x.type)))) }, can = rightsOf(stand, me);
      // given by a stranger, in no space of the member's, and they said nothing of it yet: it waits for their yes
      const asks = stand.forMe && far.has(creator) && !(ws && theirsOf(ws)) && !(st && N(st.by) === N(me.id));
      // the time spent on it: what is closed, in seconds, and who is on the clock now, since when
      const mineHere = spentOn.get(String(r.id)) || [], live = mineHere.filter(x => !x.end);
      if (on) { for (const id of admins.concat(creator, who, live.map(x => x.who))) on.shows.add(id); for (const [sign, id] of inTitle(r.body)) (sign === '#' ? on.names : on.shows).add(id); }
      const tracked = mineHere.length ? { spent: mineHere.reduce((sum, x) => sum + time.seconds(x), 0),
        live: live.map(x => ({ handle: (entities.get(x.who) || {}).handle || '', since: x.start })), mine: (live.find(x => x.who === me.id) || {}).start } : undefined;
      out.push({ id: N(r.id), archived: shelved.has(String(r.id)) || undefined, archivedMine: shelvedMine.has(String(r.id)) || undefined, hashtag: r.hashtag, title: c ? c.title : '', author: c ? c.author : { handle: '', name: '' }, time: c ? c.time : null,
        due, start, lead: (!!k.leads && own.some(x => N(x.type) === MENTION && N(x.entity_in) === k.leads)) || undefined, repeats: repeats.told(own, W), state: st ? st.state : 'Pending', done: isClosed(st ? st.state : 'Pending') || undefined, stateAt: st ? st.at : undefined, space: ws ? { handle: ws.handle, name: ws.name, cover: ws.cover } : null,
        people: who.map(id => entities.get(id)).filter(Boolean), admins: admins.length ? admins.map(id => entities.get(id)).filter(Boolean) : undefined, private: priv || undefined, tracked,
        steps: counted ? [done, counted] : undefined, hidden: stp.shut.size || undefined, mine: creator === me.id, forMe: (stand.forMe && !asks) || undefined, asks: asks || undefined, aided: (creator === me.id && stand.aided) || undefined, leads: stand.leads || undefined, unassigned: !who.length || undefined,
        // aided: an agent does it for them (3897375.agents.js). What the reader may do with it (rightsOf). on: sets its state; dates: says when it is due; set: changes when it may start, its space and its steps; edit: changes the intent; give: changes who it is given to; pick: may take it; shelve: puts it away; hours: corrects the time others tracked on it
        on: can.state, dates: can.due, set: can.set, edit: can.edit, give: can.give || undefined, giveGroup: can.group || undefined, pick: can.pick || undefined, shelve: can.shelve || undefined, hours: can.hours || undefined });
    }
    return out;
  }

  /* The open tasks of these spaces that nobody has, as the list shows them: those that start or are due from one day to another ('2026-12-30'), or this one alone (`only`). One kept from the people of its space is left out,
     one that leaves somebody out or waits for something to be viewed first, which somebody gives by hand, and what a space that was put away holds. For whoever tells those people of them (3897375.free.js) */
  async function free(places, { from = '', to = '', only = 0 } = {}) {
    const k = await ids(), p = spaces.held(), known = new Map(places.map(id => p.byId.get(N(id))).filter(t => t && !t.archived).map(t => [t.id, { id: t.id, handle: t.handle, name: t.name, cover: t.cover }])); if (!k || !known.size) return [];
    const has = (a, by) => `EXISTS (SELECT 1 FROM mench.active_links ${a} WHERE ${a}.intent_in = p.id AND ${a}.entity_out IS NULL AND ${a}.intent_out IS NULL AND ${by})`, limit = (a, of = letsIn.lets()) => `${a}.entity_type = ANY('{${of.map(N).join(',')}}'::bigint[])`, others = LIMITS.filter(t => !letsIn.lets().includes(t));
    const rows = await mench.intents(q, { ...(only ? { id: N(only) } : {}), if: `${has('t', 't.entity_in = :todo')} AND ${has('s', 's.entity_in = ANY(:places::bigint[]) AND s.entity_type = ANY(:puts::bigint[])')} AND (NOT ${has('x', limit('x'))} OR ${has('y', limit('y') + ' AND y.entity_in = ANY(:places::bigint[])')}) AND NOT EXISTS (SELECT 1 FROM mench.active_links z WHERE z.intent_in = p.id AND z.entity_out IS NULL AND ${limit('z', others)})${only ? '' : ` AND ${has('d', 'd.entity_in = ANY(:days::bigint[]) AND left(d.value, 10) BETWEEN :from AND :to')}`}`,
      given: { todo: k.todo, places: [...known.keys()], puts: ASSIGN(), days: [k.due, k.start].filter(Boolean), from, to } }, CARD + ', true AS open, true AS granted', 'p.id');
    return (await describe(rows, { id: 0 }, k, known)).filter(t => t.unassigned && !t.done && !t.archived && t.space);
  }

  // The member's tasks: every task that they wrote, that names them, or that is in a space of theirs (one they open, or
  // follow), and that they may open. The newest first; the page sorts them by when they are due.
  // A to-do that references @ViewPerStart and that an intent leads to is done within the tasks it is met from, so it is
  // not listed alone: the 63 to-dos of the cleaning template are seen in each cleaning, not 63 times in the list.
  /* An open page asks for it again whenever anything was written on Mench. So the list of whoever asks for their own is kept (memory.js), and put together again only once something was written that names them, a
     space of theirs, one of its tasks or a step of one, or @todo; once somebody it shows, or a space, has another name or picture; or once they viewed something, where one of these opens by what was viewed.
     What goes into it that is said of none of these is theirs at the next time it is read again, five minutes later at the most. Everybody has a copy of their own: a page is given pictures for what it names */
  async function list(site, me) {
    if (!me) return { signin: true };
    const k = await ids();
    if (!k) return { preparing: true };
    const how = asking(me), near = () => agents.near(me); if (!how) return { ...(await listed(me, k)).list, agents: await near().catch(() => []) };      // (agents: whom a task can be given to besides the people of its space)
    const powers = ['MayChangeIntents', 'MayRunEverySpace'].filter(a => may$(me, a));
    const [got, aides] = await Promise.all([made('the tasks of ' + [me.id, how, ...powers].join(' '), async () => listed(me, await ids()), { names: x => x.names, shows: x => x.shows, seen: x => x.views }), made('the agents ' + me.id + ' has at hand', near, { of: [me.id], behind: true }).catch(() => [])]);
    const out = structuredClone({ ...got.list, agents: aides }); await openings.told(me, out.tasks).catch(() => {}); return out;      // (who opened them is asked each time: nothing that is kept changes with a view)
  }
  // the same put together, with what it is made of: { list, names, shows, views } (memory.js says what each is)
  async function listed(me, k) {
    const on = { names: new Set([me.id, k.todo, N(k.perStart)]), shows: new Set(), limited: [], forms: await apart(asked) };      // (the steps of the forms that write tasks are read anew far more often than they change)
    const known = await theirSpaces(q, me), theirs = [...known.values()].filter(theirsOf).map(w => w.id); await goes.look();
    const all = await q(`SELECT ${CARD}, (${isOpen('$5')}) AS open, ${GRANTED('p', '$2', me.id)} AS granted,
        ${k.perStart ? `(EXISTS (SELECT 1 FROM mench.active_links v WHERE v.intent_in = p.id AND v.entity_in = ${N(k.perStart)} AND v.entity_out IS NULL AND v.intent_out IS NULL)
          AND EXISTS (SELECT 1 FROM mench.active_links n WHERE n.entity_type = ${NEXT} AND n.intent_out = p.id AND n.intent_in IS NOT NULL AND n.entity_in IS NULL AND n.entity_out IS NULL))` : 'false'} AS inside      -- seen in the tasks it is met from, and not alone
      FROM mench.active_intents p
      WHERE p.id IN (SELECT t.intent_in FROM mench.active_links t WHERE t.entity_in = $1 AND t.intent_in IS NOT NULL AND t.entity_out IS NULL AND t.intent_out IS NULL)
        AND (p.entity_creator = $2 OR EXISTS (SELECT 1 FROM mench.active_links r WHERE r.intent_in = p.id AND r.entity_type = ANY($3::bigint[]) AND (r.entity_in = $2 OR r.entity_in = ANY($4::bigint[])) AND r.entity_out IS NULL AND r.intent_out IS NULL)
          ${k.archive ? `OR EXISTS (SELECT 1 FROM mench.active_links a WHERE ${onList('a', N(k.archive))} AND a.intent_out = p.id AND a.intent_in = p.id AND a.entity_in = $2)` : ''})      -- or a task they archived themselves
      ORDER BY inside, p.id DESC LIMIT ${MAY.listed + 1}`, [k.todo, me.id, ASSIGN(), theirs, LIMITS]), rows = all.filter(r => !r.inside);
    for (const r of all) { on.names.add(N(r.id)); if (!r.open) on.limited.push(N(r.id)); }      // (those that are not listed too: one may open to them, or be led to no longer)
    const kept = rows.slice(0, MAY.listed).filter(r => may(r, me)), tasks = await describe(kept, me, k, known, on);
    // a task that another of these tasks leads to is a step of it: it says which, so the list can show where it belongs
    const at = new Map(kept.map((r, i) => [String(r.id), i]));
    if (kept.length) for (const e of await mench.links(q, { entity_type: NEXT, intent_in: kept.map(r => r.id), intent_out: kept.map(r => r.id), entity_in: mench.NONE, entity_out: mench.NONE }, 'intent_in, intent_out', 'id')) {
      const child = tasks[at.get(String(e.intent_out))], parent = tasks[at.get(String(e.intent_in))];
      if (child && parent && child !== parent && !child.under) child.under = { hashtag: parent.hashtag, title: parent.title };
    }
    // the spaces to filter by, as the tree they are in Spaces, level by level in the same order: the member's own, and then every
    // other one their tasks are in. `under`: the nearest space above it that is listed too, whose own list holds this one's tasks
    // as well. Who is in each is offered when a task of it is given to someone
    const first = await spaceOrder(me).catch(() => []), onTasks = new Set(tasks.filter(t => t.space).map(t => t.space.handle.toLowerCase())), p = spaces.held(), left = [], been = new Set();
    const walk = (id, up) => { const t = p.byId.get(id); if (!t || been.has(id)) return; been.add(id);
      const w = known.get(id), on = !!w && (theirsOf(w) || onTasks.has(w.handle.toLowerCase())); if (on) left.push({ ...w, under: up ? up.handle : '' }); for (const x of t.kids) walk(x, on ? w : up); };
    for (const id of [...first, ...p.tops]) walk(id, null);
    const folk = await folkOf(left.map(w => w.id)), viewed = letsIn.of({ by: 'intent' });
    // (every space above and under these too, a closed one as well: who is in one of them may be offered here, and is no stranger)
    for (const id of [...theirs, ...left.map(w => w.id)]) if (!on.names.has(id)) for (const top of [spaces.above(p, id).pop() || id]) for (const x of [top, ...spaces.under(p, top, true)]) on.names.add(x);
    for (const w of left) for (const id of [w.id, ...spaces.everyone(p, w.id).keys()]) on.shows.add(id);
    const views = on.limited.length && viewed.length && (await mench.links(q, { intent_in: [...new Set(on.limited)], entity_type: viewed, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, '1', '', 1)).length ? [me.id] : [];
    const every = rulesTold(0), own = left.map(w => [w.handle.toLowerCase(), rulesTold(w.id)]).filter(([, x]) => JSON.stringify(x) !== JSON.stringify(every));
    return { names: on.names, shows: on.shows, views, list: { tasks, goes: { '': every, ...Object.fromEntries(own) }, more: rows.length > MAY.listed || undefined, spaces: left.map(w => ({ id: w.id, handle: w.handle, name: w.name, cover: w.cover, runs: w.runs || undefined, follows: w.follows || undefined, member: w.member || undefined, archived: w.archived || undefined, under: w.under || undefined, members: folk.get(w.id) || [] })) } };
  }

  // The tasks that name any of these entities, newest first, as the list describes them, and only those the reader may read: the
  // People app shows a person a PMS brought in with the tasks its own connection gave them
  async function naming(me, entities, most = 60, only = '') {      // `only`: the one of them with this hashtag
    const k = await ids();
    if (!k || !me || !entities.length) return [];
    const known = await theirSpaces(q, me);
    const rows = await q(`SELECT ${CARD}, (${isOpen('$3')}) AS open, ${GRANTED('p', '$4', me.id)} AS granted FROM mench.active_intents p
      WHERE p.id IN (SELECT r.intent_in FROM mench.active_links r WHERE r.entity_in = ANY($1::bigint[]) AND r.intent_in IS NOT NULL AND r.entity_out IS NULL AND r.intent_out IS NULL)
        AND EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = $2 AND t.entity_out IS NULL AND t.intent_out IS NULL)${only ? ' AND lower(p.hashtag) = lower($5)' : ''}
        AND (p.entity_creator = $4 OR (${isOpen('$3')}) OR ${GRANTED('p', '$4', me.id)})
      ORDER BY p.id DESC LIMIT ${Math.max(1, Math.min(200, N(most) || 60))}`, [entities.map(N), k.todo, LIMITS, me.id, ...(only ? [tag(only)] : [])]);
    return describe(rows.filter(r => may(r, me)), me, k, known);
  }

  /* Task Mapper (apps/7691979.js): the tasks that reference any of these entities (the reservations a checkout cleaning
     references), and the tasks due from `from` to `to` that reference any of `near` (the spaces and listings a
     cleaning made by hand or imported names), read lightly: no steps, no time tracked. Each with when it was written, its
     state with who set it and when, when it starts and is due, every day it was ever due, the first one first (a task the
     checkout sync moved was due another day before), the members it is given to, and the entities it references. Only those the reader may read are
     described; the others are given as the entities they reference alone, with no hashtag. */
  async function mapped(me, { refs = [], near = [], from = '', to = '' } = {}) {
    const k = await ids();
    if (!k || !me) return { tasks: [], hidden: [] };
    const R = [...new Set(refs.map(N).filter(Boolean))], G = [...new Set(near.map(N).filter(Boolean))], dayRe = /^\d{4}-\d{2}-\d{2}$/;
    const pick = `SELECT ${CARD}, (${isOpen('$3')}) AS open, ${GRANTED('p', '$4', me.id)} AS granted FROM mench.active_intents p
      WHERE p.body IS NOT NULL AND p.id IN (SELECT r.intent_in FROM mench.active_links r WHERE r.entity_in = ANY($1::bigint[]) AND r.intent_in IS NOT NULL AND r.entity_out IS NULL AND r.intent_out IS NULL)
        AND EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = $2 AND t.entity_out IS NULL AND t.intent_out IS NULL)`;
    const byRef = R.length ? await q(pick + ` ORDER BY p.id DESC LIMIT 3000`, [R, k.todo, LIMITS, me.id]) : [];
    const byDay = G.length && dayRe.test(from) && dayRe.test(to) ? await q(pick + ` AND EXISTS (SELECT 1 FROM mench.active_links d WHERE d.intent_in = p.id AND d.entity_in = $5 AND d.entity_out IS NULL AND d.intent_out IS NULL AND left(trim(d.value), 10) BETWEEN $6 AND $7)
      ORDER BY p.id DESC LIMIT 2000`, [G, k.todo, LIMITS, me.id, k.due, from, to]) : [];
    const rows = [...new Map([...byRef, ...byDay].map(r => [String(r.id), r])).values()];
    if (!rows.length) return { tasks: [], hidden: [] };
    const ids$ = rows.map(r => r.id);
    const refsAll = await mench.links(q, { intent_in: ids$, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.id, l.intent_in, l.entity_type AS type, l.entity_in, l.value', 'l.id');
    const refsOf = new Map(); for (const l of refsAll) { const key = String(l.intent_in); if (!refsOf.has(key)) refsOf.set(key, []); refsOf.get(key).push(l); }
    const shown = rows.filter(r => may(r, me)), hidden = rows.filter(r => !may(r, me)).map(r => ({ refs: [...new Set((refsOf.get(String(r.id)) || []).map(l => N(l.entity_in)))] }));
    if (!shown.length) return { tasks: [], hidden };
    const sIds = shown.map(r => r.id), cards = new Map((await present(shown, { lean: true })).map(c => [String(c.id), c]));      // (its words and when it was written: there can be thousands)
    const states = await statesOf(q, sIds.map(String), k);
    const entityIds = [...new Set([...refsAll.map(l => N(l.entity_in)), ...shown.map(r => N(r.creator)), ...[...states.values()].map(s => N(s.by))])].filter(Boolean);
    const entities = new Map((await mench.entities(q, { id: entityIds }, `id, handle, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), { handle: u.handle, name: u.name }]));
    const folk = new Set((await mench.links(q, { entity_type: INCLUDE, entity_in: await members(), entity_out: entityIds, alone: true }, 'entity_out')).map(r => N(r.entity_out))); for (const id of await agents.among(entityIds.filter(id => !folk.has(id)))) folk.add(id);
    const when = v => { const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{1,2}:\d{2}))?/.exec(String(v || '').trim()); return m ? m[1] + (m[2] ? ' ' + m[2].padStart(5, '0') : '') : ''; };
    // every day each was due: the links to @DueDate Mench holds for it, archived ones included
    const dues = new Map(sIds.map(id => [String(id), new Set()]));
    for (const c of await mench.interactions(q, { intent_in: sIds, entity_in: k.due, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME }, 'c.intent_in, c.value', 'c.id')) if (when(c.value)) dues.get(String(c.intent_in)).add(when(c.value).slice(0, 10));
    const tasks = shown.map(r => {
      const c = cards.get(String(r.id)) || {}, own = refsOf.get(String(r.id)) || [], st = states.get(String(r.id) + ':' + String(r.id));
      const valueOf = field => { const l = field ? own.find(x => N(x.entity_in) === N(field)) : null; return l ? when(l.value) : ''; };
      const who = givenTo(own, folk);
      return { id: N(r.id), hashtag: r.hashtag, title: c.title || '', text: String(c.text || ''), time: c.time || null, author: entities.get(N(r.creator)) || null,
        due: valueOf(k.due), start: valueOf(k.start), dues: [...dues.get(String(r.id))], state: st ? st.state : 'Pending', closed: isClosed(st ? st.state : 'Pending'),
        stateAt: st ? st.at : null, stateBy: st ? entities.get(N(st.by)) || null : null, people: who.map(id => entities.get(id)).filter(Boolean), refs: [...new Set(own.map(x => N(x.entity_in)))] };
    });
    return { tasks, hidden };
  }

  // One task, whole: its words, its steps with who checked each off and when, and its comments. What happened to it is read when it is asked for (history, below)
  async function one(site, me, wanted) {
    if (!me) return { signin: true };
    const k = await ids();
    if (!k) return { preparing: true };
    const [row] = await mench.intents(q, { named: tag(wanted), given: { limits: LIMITS, me: me.id } }, `${CARD}, (${isOpen(':limits')}) AS open, ${GRANTED('p', ':me', me.id)} AS granted`);
    if (!row) return null;
    if (!may(row, me)) return { hashtag: row.hashtag, locked: true };
    const isTask = (await mench.links(q, { intent_in: row.id, entity_in: k.todo, entity_out: mench.NONE, intent_out: mench.NONE }, '1', '', 1)).length > 0;
    const known = await theirSpaces(q, me); await goes.look();
    const [t] = await describe([row], me, k, known), refs = isTask ? await mench.links(q, { intent_in: row.id, entity_type: MENTION, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'entity_in, value', listOrder.LEADS('')) : [], told = refs.length ? reports(me, refs.map(r => N(r.entity_in))).catch(() => undefined) : undefined,
      ahead = refs.length && !t.done ? comes(me, refs.map(r => N(r.entity_in)), String(t.start || t.due || '').slice(0, 10)).catch(() => undefined) : undefined;      // (what is done needs to know of nobody who comes)
    // what it names that no field of its window says, such as a home and a booking: each by its name and its picture. One that a connection brought in is called nothing but what it is there ("Listing"): it is said by the
    // name its connection has for it to whoever may read that, and left out for everybody else. `listing`: it is one, which the window says at its top. (A value in quotes says for which words of the task it stands: page/meant.js)
    const yn = !!k.yn && refs.some(r => !r.value && N(r.entity_in) === k.yn.is), things = refs.filter(r => (!r.value || /^"[^"]*"$/.test(r.value)) && ![k.todo, k.due, k.start, k.yn && k.yn.is].includes(N(r.entity_in)) && !known.has(N(r.entity_in))).map(r => N(r.entity_in)), it = things.length ? (await mench.entities(q, { id: things }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`)).sort((a, b) => things.indexOf(N(a.id)) - things.indexOf(N(b.id))) : [], says = it.length ? await called(me, it).catch(() => new Map()) : new Map();
    const homes = new Set(it.length && k.homes ? (await mench.links(q, { entity_type: INCLUDE, entity_in: k.homes, entity_out: it.map(u => u.id), alone: true }, 'entity_out')).map(r => N(r.entity_out)) : []);
    const knows = homes.size ? learned(me, [...homes]).catch(() => undefined) : undefined, about = it.length ? it.map(({ id, ...u }) => ({ ...u, name: says.has(N(id)) ? says.get(N(id)) : u.name, ...(homes.has(N(id)) ? { listing: true } : {}) })).filter(u => u.name) : undefined;
    const [card] = await present([row]);
    // the steps: the tree the task leads to, in its author's order. A step that is a task carries what a task carries
    // (its own state, when it is due, how far its own steps are), and its steps follow under it.
    const nest = await walkSteps(q, row.id, me, k), stepIds = [...new Set(nest.map(x => x.id))];
    const stepRows = stepIds.length ? await mench.intents(q, { id: stepIds, given: { limits: LIMITS, me: me.id } }, `${CARD}, (${isOpen(':limits')}) AS open, ${GRANTED('p', ':me', me.id)} AS granted`) : [];
    const stepCards = new Map((await present(stepRows)).map(c => [String(c.id), c]));
    const subIds = new Set(nest.filter(x => x.task).map(x => x.id)), subRows = stepRows.filter(r => subIds.has(String(r.id)));
    const subs = new Map((await describe(subRows, me, k, known)).map((d, i) => [String(subRows[i].id), d]));
    const within = [...new Set([String(row.id), ...nest.map(x => x.in), ...subIds])], states = await statesOf(q, within, k), saids = yn ? await saidOf(q, within, k) : new Map();
    const who = new Map((await mench.entities(q, { id: [...new Set([...states.values(), ...saids.values()].map(x => x.by))] }, `id, handle, name, coalesce(cover, '') AS cover`))
      .map(u => [N(u.id), { handle: u.handle, name: u.name || u.handle, cover: u.cover }]));
    const tagOf = id => id === String(row.id) ? row.hashtag : (stepCards.get(id) || {}).hashtag || '', onOf = id => id === String(row.id) ? t.on : !!(subs.get(id) || {}).on;
    const terms = await termsList().catch(() => []), live = new Map();
    for (const r of k.live && stepIds.length ? await mench.links(q, { with: { p: 'intent_out' }, intent_in: stepIds, entity_out: k.live, entity_type: LISTED, 'p.body': mench.SOME }, `l.intent_in, p.hashtag, ${pub.TITLE_PLAIN('p.body')} AS title, (SELECT c.time FROM mench.interactions c WHERE c.id = p.id) AS at`, 'l.id DESC') : []) live.set(String(r.intent_in), [...(live.get(String(r.intent_in)) || []), { hashtag: r.hashtag, title: r.title, at: r.at }]);
    const stepsList = nest.map(x => {
      const c = stepCards.get(x.id), d = x.task ? subs.get(x.id) : null, at = (x.task ? x.id : x.in) + ':' + x.id, l = states.get(at), a = saids.get(at);
      return !c ? null : { hashtag: c.hashtag, title: c.title, depth: x.depth, in: tagOf(x.in), task: x.task || undefined, may: (x.task ? !!(d && d.on) : onOf(x.in)) || undefined,
        state: l ? l.state : 'Pending', by: l ? who.get(l.by) : undefined, at: l ? l.at : undefined, ...(a ? { said: a.said, saidBy: who.get(a.by), saidAt: a.at } : {}),
        due: d && d.due ? d.due : undefined, steps: d ? d.steps : undefined, clock: d && d.tracked && d.tracked.live.length ? { mine: !!d.tracked.mine } : undefined,
        terms: termsIn(terms, c.text), live: live.get(String(x.id)),
        // its own words, photos and videos, shown in the checklist itself
        text: c.text || '', known: c.known, files: c.files && c.files.length ? c.files : undefined };
    }).filter(Boolean);
    // what a step asks, answered right here in the task (answer, below): its forms, its choices, and the answer given in
    // the task it is in, if one was
    const plainIds = nest.filter(x => !x.task).map(x => x.id), asks = await asksOf(q, plainIds, k);
    if (asks.size) {
      const choices = await choicesOf(q, [...asks].filter(([, a]) => a.inputs.includes('single') || a.inputs.includes('multi')).map(([id]) => id), me, k);
      const given = await answersOf(q, [...new Set(nest.filter(x => asks.has(x.id)).map(x => x.in))], [...asks.keys()]);
      const authors = new Map((await mench.entities(q, { id: [...new Set([...given.values()].map(g => g.by))] }, `id, handle, name, coalesce(cover, '') AS cover`))
        .map(u => [N(u.id), { handle: u.handle, name: u.name || u.handle, cover: u.cover }]));
      const byTag = new Map(stepRows.map(r => [String(r.hashtag).toLowerCase(), String(r.id)]));
      const minH = k.minFiles && [...asks.values()].some(a => a.min) ? ((await mench.entities(q, { id: k.minFiles }, 'handle'))[0] || {}).handle : '';
      for (const e of stepsList) {
        const id = byTag.get(String(e.hashtag).toLowerCase()), a = id && asks.get(id), x = a && nest.find(n => n.id === id && tagOf(n.in) === e.in);
        if (!a || !x) continue;
        const g = given.get(String(x.in) + ':' + id);
        if (a.min && minH) e.text = e.text.split('\n').filter(l => !new RegExp('^\\s*@' + minH + '(\\s+\\d+)?\\s*$', 'i').test(l)).join('\n');      // how many photos: the form under it says so
        e.ask = { inputs: a.inputs, required: a.required || undefined, min: a.min || undefined,
          options: (choices.get(id) || []).map(o => ({ hashtag: o.hashtag, title: o.title, details: o.details, required: o.required })),
          answer: g ? { comment: g.comment, by: authors.get(g.by) } : undefined };
      }
    }
    const own = states.get(String(row.id) + ':' + String(row.id));
    // the tasks it is a step of: every task that leads straight to it and that this member may open
    const ups = await mench.intents(q, { if: 'p.id IN (SELECT l.intent_in FROM mench.active_links l WHERE l.entity_type = :ext AND l.intent_out = :row AND l.intent_in IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL) AND EXISTS (SELECT 1 FROM mench.active_links d WHERE d.intent_in = p.id AND d.entity_in = :todo AND d.entity_out IS NULL AND d.intent_out IS NULL)', given: { ext: NEXT, row: row.id, todo: k.todo, limits: LIMITS, me: me.id } }, `${CARD}, (${isOpen(':limits')}) AS open, ${GRANTED('p', ':me', me.id)} AS granted`, 'p.id', 20);
    const parents = (await present(ups.filter(r => may(r, me)))).map(c => ({ hashtag: c.hashtag, title: c.title }));
    // the comments: every intent that answers it and that this member may open, oldest first
    const ans = await mench.intents(q, { if: 'p.id IN (SELECT l.intent_in FROM mench.active_links l WHERE l.intent_out = :row AND l.entity_type = ANY(:answers::bigint[]) AND l.entity_in IS NULL AND l.entity_out IS NULL) AND NOT EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = :todo AND t.entity_out IS NULL AND t.intent_out IS NULL)', given: { row: row.id, answers: ANSWERS, todo: k.todo, limits: LIMITS, me: me.id } }, `${CARD}, (${isOpen(':limits')}) AS open, ${GRANTED('p', ':me', me.id)} AS granted`, 'p.id', 300);      // (a task that answers it is the next of one that repeats, and no update)
    const comments = await keptOf(me, (await present(ans.filter(r => may(r, me)))).map(c => ({ hashtag: c.hashtag, title: c.title, head: c.head, text: c.text, known: c.known, files: c.files, author: c.author, time: c.time })));
    // the time spent on it, stretch by stretch, the newest first
    const stretches = await time.of(q, k.time, { task: row.id });
    const trackers = new Map((await mench.entities(q, { id: [...new Set(stretches.map(x => x.who))] }, `id, handle, name, coalesce(cover, '') AS cover`))
      .map(u => [N(u.id), { handle: u.handle, name: u.name || u.handle, cover: u.cover }]));
    const entries = stretches.map(x => ({ entry: String(x.id), by: trackers.get(x.who) || { handle: '', name: '' }, start: x.start, end: x.end || undefined, seconds: time.seconds(x),
      mine: x.who === me.id || undefined, may: !!x.end && (x.who === me.id || t.hours) || undefined })).reverse();
    // and the time on the tasks among its steps, all the way down: what a task took with everything under it
    const below = await time.of(q, k.time, { task: [...subIds] });
    const stepsTime = below.length ? { spent: below.reduce((sum, x) => sum + time.seconds(x), 0), since: below.filter(x => !x.end).map(x => x.start) } : undefined;
    // a task that is a form: its choices in their order, and the one(s) this member picked
    let form;
    const marks = (await mench.links(q, { entity_in: CHOICE_MARKS, intent_in: row.id, entity_out: mench.NONE, intent_out: mench.NONE }, 'entity_in')).map(r => N(r.entity_in));
    if (marks.length) {
      const opts = (await choicesOf(q, [row.id], me, k)).get(String(row.id)) || [];
      const picked = new Set(opts.length ? (await mench.links(q, { entity_type: CHOOSE, entity_in: me.id, intent_in: row.id, intent_out: opts.map(o => o.id) }, 'intent_out')).map(r => String(r.intent_out)) : []);
      const byAll = opts.length ? await mench.links(q, { with: { u: 'entity_in' }, entity_type: CHOOSE, intent_in: row.id, intent_out: opts.map(o => o.id) }, 'l.intent_out, u.handle', 'l.id') : [];
      if (opts.length) form = { multi: marks.includes(ID.MULTI) && !marks.includes(ID.SINGLE), options: opts.map(o => ({ hashtag: o.hashtag, title: o.title, picked: picked.has(String(o.id)) || undefined,
        by: byAll.filter(b => String(b.intent_out) === String(o.id)).map(b => b.handle) })) };
    }
    // whoever runs its space, or every one, and changes who it is given to only as that: the people of its space, to choose among
    const group = t.giveGroup && t.space ? spaces.find(spaces.held(), t.space.handle) : null, groupPeople = group ? (await folkOf([group.id])).get(group.id) : undefined;
    return { ...t, ...(Openings.reads(t) ? await openings.one(me, row.id, t.people.map(u => u.handle)).catch(() => ({})) : {}), goes: rulesTold(await placeOf(q, row.id)), groupPeople, isTask, yn: yn || undefined, form, reports: await told, buys: (refs.length > 0 && !t.done && (await buys(refs.map(r => N(r.entity_in))).catch(() => false))) || undefined, ahead: await ahead, knows: await knows, about, text: card.text, known: card.known, edits: card.edits, files: card.files, may: { state: t.on, dates: t.dates, set: t.set, edit: t.edit, give: !!t.give, giveGroup: !!t.giveGroup, pick: !!t.pick, time: !!t.forMe && !!k.time }, entries, stepsTime,
      stateBy: own ? who.get(own.by) : undefined, stateAt: own ? own.at : undefined, parents: parents.length ? parents : undefined,
      progress: t.steps, steps: stepsList, terms: termsIn(terms, card.text), comments, ...(t.repeats || /(^|\s)\+#/.test(card.text || '') ? await repeats.around(row.id, k, `(${isOpen(':limits')} OR p.entity_creator = :me OR ${GRANTED('p', ':me', me.id)})`, { limits: LIMITS, me: me.id }) : {}) };
  }

  // What happened to a task, the whole of it, for its tab in the window (apps/3897375.log.js)
  const Openings = require('./3897375.opened'), openings = Openings({ q, idsOf });      // who opened a task, for whoever runs its project
  const repeats = require('./3897375.repeats')({ q, pool, idsOf, pub, made, ids, read, as, steps: async (run, id, me) => (await stepsOf(run, [id], me, await ready())).get(String(id)), today: async id => { await spaces.now(); return require('../zones').today(q, await placeOf(q, id)); } });      // a task that repeats
  const logOf = require('./3897375.log')({ q, pub, members, limits: LIMITS, spaceIds: () => spaces.held().byId });
  async function history(site, me, wanted) {
    if (!me) return { signin: true };
    const k = await ids(); if (!k) return { preparing: true };
    const given$ = { limits: LIMITS, me: me.id }, seen = `(${isOpen(':limits')}) AS open, ${GRANTED('p', ':me', me.id)} AS granted`;
    const [row] = await mench.intents(q, { named: tag(wanted), given: given$ }, `p.id, p.hashtag, p.entity_creator AS creator, ${seen}`);
    if (!row) return null; if (!may(row, me)) return { hashtag: row.hashtag, locked: true };
    const opens = async list => new Map(list.length ? (await present((await mench.intents(q, { id: list, given: given$ }, `${CARD}, ${seen}`)).filter(r => may(r, me)))).map(c => [String(c.id), { hashtag: c.hashtag, title: c.title }]) : []);
    const terms = await termsList().catch(() => []);
    return { hashtag: row.hashtag, history: await logOf({ id: row.id, k, subs: (await walkSteps(q, row.id, me, k)).filter(x => x.task).map(x => x.id), fields: new Map([[k.due, 'date'], [k.start, 'date'], ...terms.map(x => [x.id, x.unit || ''])].filter(x => x[0])), opens }) };
  }

  // What is said to someone who may not do what the people a task is given to do, and whoever runs its space (`theirs`: only they): who has it, or that nobody does
  async function notYours(run, s, what, theirs = false) {
    const led = s.space && !theirs;
    if (!s.who.length) return new Refuse(s.may.pick ? Sx('SayNobodyHasTakenThisTaskYetAssignItToYourselfF7k2m', "Nobody has taken this {task} yet. Assign it to yourself first, then {}", what) : led ? Sx('SayNobodyHasTakenThisTaskYetAndOnlyThePeopleItI5v4v', "Nobody has taken this {task} yet, and only the people it is given to, and whoever runs its {space}, {}", what) : Sx('SayNobodyHasTakenThisTaskYetAndOnlyThePeopleItI45cx', "Nobody has taken this {task} yet, and only the people it is given to {}", what));
    const names = (await mench.entities(run, { id: s.who.slice(0, 3) }, 'handle', 'id')).map(u => '@' + u.handle).join(', ');
    const given = names + (s.who.length > 3 ? ', …' : '');
    return new Refuse(led ? Sx('SayThisTaskIsGivenToOnlyTheyAndWhoeverRunsItsSp1t1d', "This {task} is given to {}. Only they, and whoever runs its {space}, {}", given, what) : Sx('SayThisTaskIsGivenToOnlyThePeopleItIsGivenTo9ip3', "This {task} is given to {}. Only the people it is given to {}", given, what));
  }

  // What is above a step follows it: see setState. `start` is the task the step was checked in (the step itself when it is
  // a task), `node` the intent that moved, `closing` whether it was closed (Finished or Cancelled) or opened again.
  //   ctx.write(at, state, inTask)  writes a state as this member and says whether anything was written
  //   ctx.standing(intent)            how this member stands with a task: whether they may set its state
  //   ctx.moved                     filled with what moved by itself: closed, opened (intent ids)
  async function follow(ctx, start, node, closing) {
    const { run, k } = ctx, trees = new Map(), seen = new Set();
    let writes = 0;
    // a task's tree, read once: its steps as stepsOf reads them (every step that is a task counts), and each step's parent
    const treeOf = async id => {
      if (!trees.has(id)) {
        const own = (await stepsOf(run, [id], ctx.me, k, true)).get(id), up = new Map();
        for (const [p, cs] of own.kids) for (const c of cs) if (!up.has(c)) up.set(c, p);
        trees.set(id, { own, up });
      }
      return trees.get(id);
    };
    const statesIn = (S, tree, ids) => statesOf(run, [S, ...ids.filter(c => tree.own.tasks.has(c))], k);
    const set = async (at, state, inTask) => {
      if (writes >= 400) return false;                               // a tree this deep is left as far as it got
      const done = await ctx.write({ id: at }, state, { id: inTask });
      if (done) { writes++; (state === 'Pending' ? ctx.moved.opened : ctx.moved.closed).push(at); }
      return done;
    };
    // the tasks this task is a step of: a task that leads to it, straight or through steps that are not tasks themselves,
    // and that this member may set the state of. Read upward level by level; the walk stops at a task, since what is
    // above that task sees it as the step, not this one.
    const above = async T => {
      const out = [], met = new Set([T]);
      for (let front = [T], d = 0; front.length && d < 12 && met.size < 300; d++) {
        const ups = await mench.links(run, { with: { p: 'intent_in' }, entity_type: NEXT, intent_out: front, entity_in: mench.NONE, entity_out: mench.NONE, given: { todo: k.todo, x: k.perStart || 0 } }, 'DISTINCT p.id, p.entity_creator AS creator, EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = :todo AND t.entity_out IS NULL AND t.intent_out IS NULL) AS todo, EXISTS (SELECT 1 FROM mench.active_links v WHERE v.intent_in = p.id AND v.entity_in = :x AND v.entity_out IS NULL AND v.intent_out IS NULL) AS per', '', 300);
        front = [];
        for (const p of ups) {
          const id = String(p.id); if (met.has(id)) continue; met.add(id);
          if (!p.todo || p.per) { front.push(id); continue; }          // a plain step, or a to-do done per start: what leads to it is looked at
          const tree = await treeOf(id);
          if (tree.own.tasks.has(T) && (await ctx.standing(p)).may.state) out.push(id);
        }
      }
      return out;
    };
    const perStart = async id => !!k.perStart && (await mench.links(run, { intent_in: id, entity_in: k.perStart, entity_out: mench.NONE, intent_out: mench.NONE }, '1', '', 1)).length > 0;
    // closing: from `n` up to the start S, each step whose steps are all closed is Finished. S itself is a task, and no task is finished but by somebody: its window says when nothing is left to do
    async function close(S, n) {
      const tree = await treeOf(S);
      for (let at = n; at !== S;) {
        const p = tree.up.get(at); if (!p) return;
        if (p === S) break;
        const kids = tree.own.kids.get(p) || [], all = await statesIn(S, tree, kids);
        if (kids.some(c => !isClosed(stepState(all, S, c, tree.own.tasks.has(c))))) return;
        if (!isClosed(stepState(all, S, p, false))) await set(p, 'Finished', S);      // one closed already stays as it is
        at = p;
      }
    }
    // opening: every Finished step above `n` in S goes back to Pending, then S, and the tasks above it
    async function open(S, n) {
      const tree = await treeOf(S);
      for (let p = tree.up.get(n); p && p !== S; p = tree.up.get(p)) {
        const all = await statesIn(S, tree, [p]);
        if (stepState(all, S, p, false) === 'Finished') await set(p, 'Pending', S);
      }
      const all = await statesIn(S, tree, []);
      if (stepState(all, S, S, true) === 'Finished' && await set(S, 'Pending', S)) await upward(S, false);
    }
    // from a task to the tasks it is a step of. A to-do done again from every start has no tasks above it: in each start it
    // is a step, checked there
    async function upward(T, closing) {
      if (seen.has(T + ':' + closing) || seen.size > 60 || await perStart(T)) return;
      seen.add(T + ':' + closing);
      for (const P of await above(T)) await (closing ? close(P, T) : open(P, T));
    }
    const S = String(start.id), n = String(node.id);
    if (n === S) await upward(S, closing);
    else await (closing ? close(S, n) : open(S, n));
  }

  // Set the state of a task, or of one of its steps (body: task, step?, state). Each change is written by this member.
  // The people a task is given to set its state and check off its steps, and so does whoever runs its space or a space above
  // it: not its creator, not the rest of its space. A task nobody has taken is taken first.
  //
  // A task is finished after its steps. Setting it to Finished while one of its steps is still Pending or Working is
  // answered with `open` (how many) and nothing is written. Whoever may finish tasks early (@MayFinishTasksEarly, rights.js) does so
  // all the same: its steps stay as they are, and the answer says how many are open (`left`). A step that is a task counts whether or not this member may
  // open it: every task on the checklist is done before the task is. A step that is itself a task has the one state it has as a
  // task: setting it as a step sets the task it is, for whoever is on that task.
  //
  // What is above a step follows it (the member works on the last level of the tree, and the rest completes by itself). Once
  // everything under a step is Finished or Cancelled, the step is Finished in the same task, then the step above it, up to the
  // task, which is never finished by itself: whoever goes through its steps is told that nothing is left, and finishes it. A
  // check taken back takes every Finished step and task above it back to Pending. A task above is moved only for a member who may set its
  // state; each move is an interaction of its own, written by this member. The answer lists what moved by itself: `closed` and
  // `opened`, by hashtag.
  //
  // The clock follows the task's own state. A member who sets a task to Working starts a stretch of their time on it, and so does whoever checks
  // a line of its checklist, where the rules say so and their clock runs on no other task. A task that leaves Working, whoever moved it, ends every stretch running on it. A member
  // is on one clock at a time: setting a second task to Working is answered with `busy` and the task they are on, and
  // nothing is written, until they say `switch`: then that stretch ends, its task goes back to Pending (unless someone
  // else is still on its clock), and this one starts.
  //
  // The page shows all of this as somebody presses, before it is asked here (3897375.page.atonce.js, which follows `follow` and `assign` too): whoever changes one of these rules changes it there as well.
  async function setState(site, me, body, sure = false) {      // (sure: said by the server's own code, which has settled that they may: a payroll marked as paid by whoever was given that, apps/7687070.js)
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!allowed('set', me.id, MAY.set)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    const k = await ready();
    // `say`: 'yes' or 'no' to a step of a task that asks, or '' to take back what was said. A no sets it to Cancelled, out of the way; a yes to one that is Cancelled opens it again, and changes no other status
    const { say } = body; if (say !== undefined && me.viaKey) throw new Refuse(Sx('SayAYesOrANoIsSaidOnTheSiteByWhoeverIsAsked3b0n', "A yes or a no is said on the {site}, by whoever is asked"));
    let want = say === 'no' ? 'Cancelled' : say === undefined ? STATES.find(s => s.toLowerCase() === String(body.state || '').toLowerCase()) : ['yes', ''].includes(say) && k.yn && 'Pending';
    if (!want) throw new Say(Sx('SayChoosePendingWorkingFinishedOrCancelled2lfc', "Choose {Pending}, {Working}, {Finished} or {Cancelled}"));
    let done = null, to = want; const said = await together(pool, async run => {
      const find = async h => (await mench.intents(run, { named: tag(h), given: { limits: LIMITS, me: me.id } }, `p.id, p.hashtag, p.entity_creator AS creator, (${isOpen(':limits')}) AS open, ${GRANTED('p', ':me', me.id)} AS granted`))[0];
      let task = await find(body.task);
      if (!task) throw new Say(Sx('SayThatTaskNoLongerExists', "That {task} no longer exists"));
      if (!may(task, me)) throw new Refuse(Sx('SayThatTaskIsNotOpenToYou', "That {task} is not open to you"));
      if (!(await mench.links(run, { intent_in: task.id, entity_in: k.todo, entity_out: mench.NONE, intent_out: mench.NONE }, '1', '', 1)).length) throw new Say(Sx('SayIsNotATaskItDoesNotReferenceTodo55wl', "#{} is not {a task}: it does not reference {@todo}", task.hashtag));
      let node = task;
      if (body.step && tag(body.step).toLowerCase() !== task.hashtag.toLowerCase()) {
        node = await find(body.step);
        const own = (await stepsOf(run, [task.id], me, k)).get(String(task.id));
        if (!node || !own.list.includes(String(node.id))) throw new Say(Sx('SayThatIsNotAStepOfThisTask', "That is not {a step} of this {task}"));
        if (own.tasks.has(String(node.id))) task = node;            // a step that is a task: its state is its own, wherever it is a step
        // a step that leads to steps of its own (an area of a cleaning and its items) is checked off after them, as a task is
        // after its steps: its items first, then the area, then the task
        else if (want === 'Finished') {
          const under = own.kids.get(String(node.id)) || [];
          const all = under.length ? await statesOf(run, [String(task.id), ...under.filter(c => own.tasks.has(c))], k) : null;
          const left = under.filter(c => !isClosed(stepState(all, task.id, c, own.tasks.has(c)))).length;
          if (left) {
            return { ok: false, open: left, step: node.hashtag, error: left === 1 ? Sx('SayOneItemUnderItIsNotDoneYetSetItToFinishedFir4sxc', "One item under it is not done yet. Set it to {Finished} first") : Sx('SayItemsUnderItAreNotDoneYetSetThemToFinishedFi4fi8', "{} items under it are not done yet. Set them to {Finished} first", left) };
          }
        }
      }
      // a step that asks something (photos, a choice, words) is checked off by answering it, in this task (answer, below)
      if (node !== task && want === 'Finished' && (await asksOf(run, [String(node.id)], k)).size && !(await answersOf(run, [String(task.id)], [String(node.id)])).size) {
        return { ok: false, ask: node.hashtag, error: Sx('SayThisStepAsksForAnAnswerAnswerItHereAndItIsCh7o3q', "This {step} asks for an answer: answer it here, and it is checked once it is sent") };
      }
      const stand = await standing(run, me, task);
      if (!stand.may.state && sure !== true) throw await notYours(run, stand, Sx('SayChangeItsStatus7oi6', "change its status"));
      if (node === task && body.was && say === undefined) { const had = (await statesOf(run, [task.id], k)).get(String(task.id) + ':' + String(task.id)), no = await setSince(run, me, 'state', had ? had.state : 'Pending', body.was.state, want, { intent_in: task.id, intent_out: task.id, entity_type: LISTED, entity_out: k.stateIds }); if (no) return no; }
      // finished after its steps: each of them Finished, or Cancelled and so out of the way. Early for whoever was given that, and where the rules let everybody (3897375.rules.js). far: how many are open and done
      const far = async () => { const own = (await stepsOf(run, [task.id], me, k, true)).get(String(task.id)), all = own.list.length ? await statesOf(run, [String(task.id), ...own.tasks], k) : null, open = own.list.filter(id => !isClosed(stepState(all, task.id, id, own.tasks.has(id)))); return { unseen: open.filter(id => own.shut.has(id)).length, is: { open: open.length, done: own.list.length - open.length } }; };
      let early = 0; if (node === task && want === 'Finished') {
        const { unseen, is } = await far(), left = is.open;
        if (may$(me, 'MayFinishTasksEarly') || !goes.at(stand.at).says('sealed', is)) early = left;
        else if (left) {
          return { ok: false, open: left, hidden: unseen || undefined, hashtag: task.hashtag, error: shut(me, 'MayFinishTasksEarly', 0, (left === 1 ? Sx('SayOneOfItsStepsIsStillOpenATaskIsFinishedAfter6fup', "One of its {steps} is still open. {A task} is finished after its {steps}") : Sx('SayOfItsStepsAreStillOpenATaskIsFinishedAfterIt4wih', "{} of its {steps} are still open. {A task} is finished after its {steps}", left))
            + (unseen ? '. ' + (unseen === 1 ? Sx('SayOneOfThemIsATaskYouCannotOpen', "One of them is {a task} you cannot open") : Sx('SayOfThemAreTasksYouCannotOpen6tue', "{} of them are {tasks} you cannot open", unseen)) : '')) };
        }
      }
      let interactions = 0, last = 0;
      const said = k.yn && await mench.links(run, { intent_in: node.id, intent_out: task.id, entity_type: LISTED, entity_out: [k.yn.yes, k.yn.no] }, 'l.id, l.entity_out', 'l.id');
      const stateNow = async at => { const s = (await statesOf(run, [task.id], k)).get(String(task.id) + ':' + String(at.id)); return s ? s.state : 'Pending'; };
      if (say !== undefined && say !== 'no') { const s = await stateNow(node); if (s !== 'Cancelled') want = s; }
      // what was said to it goes as something else is said, and a no as its status opens it again
      for (const l of said || []) if (say === undefined ? want !== 'Cancelled' && N(l.entity_out) === k.yn.no : N(l.entity_out) !== k.yn[say]) { await mench.takeBack(run, site.id, me.id, l.id); interactions++; }
      if (say && !said.some(l => N(l.entity_out) === k.yn[say])) { last = await mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: k.yn[say], intent_in: node.id, intent_out: task.id }); interactions++; }
      const write = async (at, s, inTask = task) => {
        const had = await mench.links(run, { intent_in: at.id, intent_out: inTask.id, entity_type: LISTED, entity_out: k.stateIds }, 'l.id, l.entity_out AS state', 'l.id');
        const now = had.length ? k.stateOf.get(N(had[had.length - 1].state)) : 'Pending';
        if (now === s && had.length <= 1) return false;            // already so: nothing to write
        for (const h of had) { await mench.takeBack(run, site.id, me.id, h.id); interactions++; }
        last = await mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: k.state[s], intent_in: at.id, intent_out: inTask.id }); interactions++;
        return true;
      };
      const clocked = !!k.time && node === task && want === 'Working' && stand.may.time && say === undefined, nowIso = moment();      // (on a phone without signal it was set earlier than it is written: apps/3901682.phone.js)
      const runningOn = id => time.of(run, k.time, { task: id, running: true });
      const mineRunning = clocked ? await time.of(run, k.time, { who: me.id, running: true }) : [], elsewhere = mineRunning.filter(x => String(x.task) !== String(task.id));
      if (elsewhere.length && !body.switch) {
        const [o] = await mench.intents(run, { id: elsewhere[0].task }, 'hashtag');
        return { ok: false, busy: { hashtag: o ? o.hashtag : '', since: elsewhere[0].start } };
      }
      for (const x of elsewhere) {
        interactions += await stop(run, site, me, k, x, nowIso);
        const [o] = await mench.intents(run, { id: x.task }, 'id, hashtag');
        if (o && !(await runningOn(o.id)).length && ((await statesOf(run, [o.id], k)).get(String(o.id) + ':' + String(o.id)) || {}).state === 'Working') await write(o, 'Pending', o);
      }
      const changed = await write(node, want); if (changed && node === task) done = { id: N(task.id), hashtag: task.hashtag };
      const moved = { closed: [], opened: [] };
      if (changed) await follow({ run, me, k, write, standing: p => standing(run, me, p), moved }, task, node, isClosed(want));
      let task_state = await stateNow(task), since;
      if (k.time) {
        // a line that whoever has it checks says that they are at it: their clock starts, as if they had set it to Working. One that runs on another task goes on there, and one they left running here before they came back is another stretch. What an agent or an app checks for them is no work of theirs
        const checks = changed && node !== task && want === 'Finished' && stand.may.time && !me.viaKey && !me.viaLoop && !acting() && (!inHand() || (await ownHand()).includes(N(inHand()))) && !isClosed(task_state), [on] = checks ? await time.of(run, k.time, { who: me.id, running: true }) : [], back = !!on && String(on.task) === String(task.id) && !!(await leftAt(run, on, nowIso, stand.at));
        if (back) interactions += await stop(run, site, me, k, on, nowIso);
        if (checks && (back || (!on && goes.at(stand.at).says('starts', (await far()).is)))) { if (task_state !== 'Working') { await write(task, to = task_state = 'Working'); done = { id: N(task.id), hashtag: task.hashtag }; } await time.put(run, site.id, me.id, k.time, { who: me.id, task: task.id, start: nowIso }); interactions++; since = nowIso; }
        if (task_state !== 'Working') for (const x of await runningOn(task.id)) interactions += await stop(run, site, me, k, x, nowIso);
        else if (clocked) {
          const here = mineRunning.find(x => String(x.task) === String(task.id));
          if (here) since = here.start; else { await time.put(run, site.id, me.id, k.time, { who: me.id, task: task.id, start: nowIso }); interactions++; since = nowIso; }
        }
      }
      const named = async ids => ids.length ? (await mench.intents(run, { id: ids }, 'id, hashtag')).sort((a, b) => ids.indexOf(String(a.id)) - ids.indexOf(String(b.id))).map(r => r.hashtag) : [];
      const closed = await named(moved.closed), opened = await named(moved.opened);
      const [now] = last ? await mench.interactions(run, { id: last }, 'time') : [];      // the moment it was recorded, which its line in the checklist shows
      return { ok: true, hashtag: task.hashtag, interactions, at: now ? now.time : undefined, state: task_state, step: node !== task ? want : undefined, said: say, left: early || undefined, tracking: since,
        closed: closed.length ? closed : undefined, opened: opened.length ? opened : undefined };
    });
    const { MakeTheNextTask: next } = (done && await after('WhenTheStatusOfATaskChanges', { site, me, done, state: to, closed: isClosed(to) || undefined })) || {};      // (a step that is checked off sets nothing off, but for the clock that starts with it)
    return next ? { ...said, next } : said;      // next: the one that comes after it, where it repeats (3897375.repeats.js)
  }

  // A day as Mench keeps it on a task: "2026-12-31", or with an hour "2026-12-31 17:00". Empty stays empty.
  function dayOf(value, what) {
    const v = String(value ?? '').trim().replace('T', ' ');
    if (!v) return '';
    const m = /^(\d{4}-\d{2}-\d{2})(?: (\d{2}:\d{2}))?$/.exec(v);
    if (!m || isNaN(Date.parse(m[1])) || m[1] < '2000-01-01' || m[1] > '2199-12-31' || (m[2] && !/^([01]\d|2[0-3]):[0-5]\d$/.test(m[2]))) throw new Say(what === 'start' ? Sx('SayStartAfterIsADayWithAnHourIfYouLikeAs20261239ubd', "{Start After} is a day, with an hour if you like, as 2026-12-31 or 2026-12-31 17:00") : Sx('SayADueDateIsADayWithAnHourIfYouLikeAs20261231O6mfn', "A due date is a day, with an hour if you like, as 2026-12-31 or 2026-12-31 17:00"));
    return m[1] + (m[2] ? ' ' + m[2] : '');
  }

  // A new task. It is written the way an intent is: `text` is its words as its author typed them, its title on the first
  // line, and every @name and #hashtag in it a reference like any other. What makes it a task is added when it is not
  // there already: the reference to @todo, and (given beside the text) `space`, the space the list was opened in.
  //   +@Name          a member the task is given to. _@Name makes them an administrator of it (given.js), @Name is a mention, and
  //                   ;@Name opens a private task to them: none of these gives it to anyone
  //   @Name           the space it is in (one the author opens or follows), or a mention
  //   @DueDate …      when it is due, and @StartAfter … when it may be started: a day, with an hour if you like
  //   #hashtag        a step. One that nobody has yet is started here, as a task of its own in the same space and
  //                   open to the same people, so a task written with its steps is a tree of tasks from the start
  //   private         true: every member and space on a line of its own is written ;@, which limits the task to them, and it is
  //                   kept to its space; one that is in no space and names nobody that way is its author's alone. false: everyone
  //                   can read it. Left out: as the rules say (3897375.rules.js), but for a step, which is read by whoever reads the task it is under, and for what is brought in
  //   mine            true: given to its writer (the Me chip of the page), as a +@ line of its own
  //   maker           what makes it, where an app or a loop does and asks where its tasks go: the handle that maker was born with, one of those under
  //                   @WhatMakesTasks (3897375.makers.js). `near`: the space it belongs to where its maker puts it in none, so that this space and those above it are asked
  //   under           the hashtag of a task this one is a step of: this task takes its space, its limits and the
  //                   people it is given to, and is added to it as a step. Its creator adds a step to it, and whoever
  //                   runs its space.
  // The older form is still read: title, details, due, people (handles: who it is given to), steps (a hashtag).
  async function create(site, me, body, form = null) {      // `form`: what the server itself gives the task, never read from a page's request: choices (apps/3900164.js: approve or decline), or the steps it begins with, written in the same change (apps/9884069.js: `leads`, handed the lines that keep them to whoever reads the task)
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!(body.importing && may$(me, 'MayGoPastLimits')) && !allowed('made', me.id, MAY.made)) throw new Say(Sx('SayThatIsALotOfTasksAndUpdatesInOneHourTryAgain19h2', "That is a lot of {tasks} and updates in one hour. Try again a little later"));
    const k = await ready();
    const fields = new Map((await mench.entities(q, { id: [k.todo, k.due, k.start].filter(Boolean) }, 'id, handle')).map(u => [N(u.id), u.handle]));      // the handles they go by today
    const todoH = fields.get(k.todo) || 'todo', dueH = fields.get(k.due) || 'DueDate', startH = (k.start && fields.get(k.start)) || '';
    const lineFor = h => l => { const r = refOf(l); return !!r && !!h && r.handle === h.toLowerCase(); };
    let lines;
    // a reference added under the words: after an empty line when the words come right before it
    const add = line => { const last = lines.length ? lines[lines.length - 1] : ''; if (last.trim() && !bareRef(last) && !refOf(last)) lines.push(''); lines.push(line); };
    if (body.text !== undefined && body.text !== null) lines = pub.clean(String(body.text)).slice(0, 12000).split('\n');
    else {
      const title = oneLine(body.title, 200), details = pub.clean(String(body.details || '')).trim().slice(0, MAY.text);
      lines = [title, ...(details ? details.split('\n') : [])];
      if (body.steps) {
        const [st] = await mench.intents(q, { named: tag(body.steps), given: { limits: LIMITS, me: me.id } }, `p.id, p.hashtag, p.entity_creator AS creator, (${isOpen(':limits')}) AS open, ${GRANTED('p', ':me', me.id)} AS granted`);
        if (!st || !may(st, me)) throw new Say(Sx('SayIsNotAnIntentYouCanUseAsSteps7nrt', "#{} is not {an intent} you can use as {steps}", tag(body.steps)));
        add('#' + st.hashtag);
      }
      const asked = [...new Set((Array.isArray(body.people) ? body.people : String(body.people || '').split(/[\s,]+/)).map(handleOf).filter(Boolean).map(h => h.toLowerCase()))].slice(0, 30);
      const found = asked.length ? await mench.entities(q, { named: asked }, 'id, handle') : [];
      const missing = asked.filter(h => !found.some(f => f.handle.toLowerCase() === h));
      if (missing.length) throw new Say(Sx('SayIsNotOnMench6z7s', "@{} is not on {Mench}", (missing[0])));
      for (const f of found) add(GIVE() + f.handle);            // who it is given to (given.js)
    }
    // its title: a line that says something, and is not only a reference or one of its dates
    if (!lines.some(l => l.trim() && !bareRef(l) && !lineFor(dueH)(l) && !lineFor(startH)(l))) throw new Say(Sx('SayGiveTheTaskATitle', "Give the {task} a title"));
    // under another task: only whoever may change that task adds a step to it, so this is settled before anything is written.
    // The step starts where the task is: in its space, and open to the same people.
    let parent = null;
    const known = await theirSpaces(q, me), byHandle = new Map([...known.values()].map(w => [w.handle.toLowerCase(), w])), usable = theirsOf;
    if (body.under) {
      const [up] = await mench.intents(q, { named: tag(body.under), given: { limits: LIMITS, me: me.id } }, `p.id, p.hashtag, p.entity_creator AS creator, (${isOpen(':limits')}) AS open, ${GRANTED('p', ':me', me.id)} AS granted`);
      const at = up && may(up, me) ? await standing(q, me, up) : null; parent = at && at.may.set ? await read(site, up.hashtag, me) : null;
      if (!parent) throw new Refuse(Sx('SayOnlyTheCreatorOfATaskAndWhoeverRunsItsSpaceA4hbi', "Only the creator of {a task}, and whoever runs its {space}, add {steps} to it"));
      if (!(await mench.links(q, { intent_in: parent.id, entity_in: k.todo, entity_out: mench.NONE, intent_out: mench.NONE }, '1', '', 1)).length) throw new Say(Sx('SayIsNotATaskItDoesNotReferenceTodo55wl', "#{} is not {a task}: it does not reference {@todo}", parent.hashtag));
      // what it takes from the task above it: its limits, the people it is given to (both lines of their own), and its space
      const theirs = String(parent.text).split('\n'), heads = new Set(at.admins.length ? (await mench.entities(q, { id: at.admins }, 'lower(handle) AS h')).map(u => u.h) : []);
      const limits = theirs.filter(l => { const r = refOf(l); return !!r && LIMIT_MARKS().includes(r.mark) && !r.rest && !(r.mark === '_' && heads.has(r.handle) && r.handle === me.handle.toLowerCase()); })      // (its writer needs no line that says they run it)
        .map(l => (refOf(l).mark === '_' && !heads.has(refOf(l).handle) ? l.replace('_@', GIVE()) : l));      // (an older task gives its work with _@: given.js)
      const said = handlesIn(lines.join('\n'));
      for (const l of [...limits, ...theirs.filter(l => { const r = refOf(l); return !!r && r.mark === '' && !r.rest && byHandle.has(r.handle); })]) if (!said.has(refOf(l).handle)) { add(l.trim()); said.add(refOf(l).handle); }
    }
    if (body.repeats) lines = (await repeats.put(lines, body.repeats, dueH, refOf)) || lines;
    // the dates, as Mench keeps them
    lines = lines.map(l => { const r = refOf(l); if (!r || r.mark || !r.rest) return l;
      return r.handle === dueH.toLowerCase() ? '@' + dueH + ' ' + dayOf(r.rest, 'due') : startH && r.handle === startH.toLowerCase() ? '@' + startH + ' ' + dayOf(r.rest, 'start') : l; });
    if (!handlesIn(lines.join('\n')).has(todoH.toLowerCase())) add('@' + todoH);
    if (body.mine && !lines.some(l => { const r = refOf(l); return !!r && !r.rest && ['_', GIVE()[0]].includes(r.mark) && r.handle === me.handle.toLowerCase(); })) add(GIVE() + me.handle);
    if (body.due && !lines.some(lineFor(dueH))) add('@' + dueH + ' ' + dayOf(body.due, 'due'));
    // its space: one it names on a line of its own is one of the author's, and when it names none it is in the one it was
    // written in. (One named within its words is named, as any entity is: whose it is, is not asked)
    // what makes tasks by itself asks where this one goes (3897375.makers.js, `maker`: the handle it was born with): the space that the nearest space said, from the one it would choose
    // itself upwards (`space`, or `near`: the one it belongs to and is not put in), takes the place of that one, where its writer has it in front of them
    if (body.maker && !parent) { const own = byHandle.get(handleOf(body.space || body.near || '').toLowerCase()), to = await makers.of(body.maker, me, own ? own.id : 0).catch(() => null), w = to && byHandle.get(to.handle.toLowerCase()); if (w && usable(w)) body = { ...body, space: w.handle }; }
    const said = handlesIn(lines.join('\n')), inText = [...said].filter(h => byHandle.has(h)), put = lines.map(refOf).filter(r => r && !r.rest && byHandle.has(r.handle)).map(r => r.handle);
    if (!parent && !body.importing) for (const h of put) if (!usable(byHandle.get(h))) throw new Say(Sx('SayIsNotASpaceOfYours6fn0', "@{} is not {a space} of yours", (byHandle.get(h).handle)));
    let home = inText.map(h => byHandle.get(h)).find(usable);
    if (!inText.length && body.space) {
      home = byHandle.get(handleOf(body.space).toLowerCase());
      if (!usable(home)) throw new Say(Sx('SayIsNotASpaceOfYours6fn0', "@{} is not {a space} of yours", handleOf(body.space)));
      add('@' + home.handle);
    }
    // who reads it (a step reads as the task it is under). One that names nobody it is open to is kept to its space, or is its author's
    // alone. (Their own ;@ line gives the task to nobody: it is given to the members it names with +@.)
    if (closes(body.private, !parent && !body.importing && goes.at(home ? home.id : 0).says('kept'))) {
      const asked = [...new Set(lines.map(refOf).filter(r => r && !r.mark && !r.rest).map(r => r.handle))];
      const members = new Set(asked.length ? (await mench.entities(q, { named: asked, if: MEMBER }, 'lower(u.handle) AS h')).map(r => r.h) : []);
      lines = closed(lines, h => members.has(h) || byHandle.has(h));
      if (!sealed(lines)) add(';@' + (home || me).handle);
    }
    const text = lines.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '');
    await social.guard(me, text);
    // a hashtag of its own is chosen only by the server, for a task it writes for whoever may go past the limits; everyone else's is made
    // (a task that is also a form: its choices are written with it, as a poll's are, and whoever it is given to picks one)
    const carried = carriedOf(text, byHandle);
    const done = await pub.publish(pool, q, { site, me, text, hashtag: body.importing && may$(me, 'MayGoPastLimits') && body.hashtag ? String(body.hashtag) : undefined, ...(form && Array.isArray(form.options) && form.options.length ? { options: form.options, form: true } : {}), ...(form && form.leads ? { first: async run => [text, ...await form.leads(run, carried)].join('\n') } : {}) });
    let interactions = done.interactions;
    // A hashtag nobody had yet was started as an intent of its own. Here it starts as a task of its own: in the space of
    // the task that names it, behind the same limits when that task is private, and given to the same people.
    for (const h of done.created || []) {
      const [made] = await mench.intents(q, { named: h, entity_creator: me.id }, 'id, hashtag');
      if (!made) continue;
      try { interactions += (await pub.publish(pool, q, { site, me, text: [wordsOf(made.hashtag), '', '@' + todoH, ...carried].join('\n'), edit: N(made.id) })).interactions; }
      catch (e) { if (!(e instanceof Say)) throw e; }               // it stays the plain intent it was started as: a step all the same
    }
    // and the task it is a step of now leads to it
    if (parent && !new RegExp('(^|[^A-Za-z0-9])#' + done.hashtag + '(?![A-Za-z0-9])', 'i').test(parent.text))
      interactions += (await pub.publish(pool, q, { site, me, text: String(parent.text).replace(/\s+$/, '') + '\n#' + done.hashtag, edit: N(parent.id), trusted: true })).interactions;      // (who adds a step to it was settled above)
    if (!body.importing) await after('WhenATaskIsWritten', { site, me, done });
    return { ok: true, id: done.id, hashtag: done.hashtag, interactions, created: done.created && done.created.length ? done.created : undefined, under: parent ? parent.hashtag : undefined };
  }

  // A step that asks something, answered in the task (the cleaner's guest review first): what the step's intent asks is
  // checked here against what is sent (at least as many photos as it says, one choice or several, the words each picked
  // choice asks for, words or a number of its own), then the answer is one comment on the task: the step's title, what
  // was picked with what was written for it, the photos and videos, and a reference to the step and to each choice, so
  // Mench keeps which answer is which. The step is then checked (Finished) as whoever answered, and what is above it
  // follows as it always does.
  async function answer(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const k = await ready();
    const find = async h => (await mench.intents(q, { named: tag(h), given: { limits: LIMITS, me: me.id } }, `p.id, p.hashtag, p.entity_creator AS creator, p.body, (${isOpen(':limits')}) AS open, ${GRANTED('p', ':me', me.id)} AS granted`))[0];
    const task = await find(body.task);
    if (!task) throw new Say(Sx('SayThatTaskNoLongerExists', "That {task} no longer exists"));
    if (!may(task, me)) throw new Refuse(Sx('SayThatTaskIsNotOpenToYou', "That {task} is not open to you"));
    const stand = await standing(q, me, task);
    if (!stand.may.state) throw await notYours(q, stand, Sx('SayAnswerItsSteps6so0', "answer its {steps}"));
    const node = await find(body.step), own = (await stepsOf(q, [task.id], me, k)).get(String(task.id));
    if (!node || !own.list.includes(String(node.id)) || own.tasks.has(String(node.id))) throw new Say(Sx('SayThatIsNotAStepOfThisTask', "That is not {a step} of this {task}"));
    const a = (await asksOf(q, [String(node.id)], k)).get(String(node.id));
    if (!a) throw new Say(Sx('SayThisStepAsksForNothingCheckItOffInstead14v7', "This {step} asks for nothing: check it off instead"));
    const lines = [String(node.body || '').split('\n')[0].trim() || '#' + node.hashtag], refs = ['#' + node.hashtag];
    // what a person wrote stays words: an @ or a # in it does not reference anything (as an AI's answer is kept, apps/3467924.js)
    const words = v => pub.inert(pub.clean(String(v ?? '')).trim());
    // the photos and videos: entities that stand for files, at least as many as the step says
    const files = [...new Set((Array.isArray(body.files) ? body.files : []).map(h => String(h || '').replace(/^@/, '').trim()).filter(h => /^[A-Za-z0-9_.]{1,80}$/.test(h)))]; if (files.length > MAY.photos) throw new Say(Sx('SayAnAnswerHoldsPhotosAndVideosAtTheMost1if9', "An answer holds {} photos and videos at the most", MAY.photos));
    if (a.inputs.includes('file')) {
      const need = Math.max(a.required ? 1 : 0, a.min || 0);
      const real = asSent(files, files.length ? await q(`SELECT u.handle FROM mench.active_entities u WHERE lower(u.handle) = ANY($1)` + (IS_FILE ? ` AND ${IS_FILE()}` : ''), [files.map(h => h.toLowerCase())]) : []);
      if (real.length < files.length) throw new Say(Sx('SayOneOfThosePhotosIsNotOnMenchAnyMoreAddItAgai4oac', "One of those photos is not on {Mench} any more. Add it again"));
      if (real.length < need) throw new Say(need === 1 ? Sx('SayThisStepAsksForAPhotoOrAVideo', "This {step} asks for a photo or a video") : Sx('SayThisStepAsksForAtLeastPhotosOrVideosSoFar3vs3', "This {step} asks for at least {} photos or videos: {} so far", need, real.length));
      files.length = 0; files.push(...real);
    } else if (files.length) throw new Say(Sx('SayThisStepDoesNotAskForPhotos', "This {step} does not ask for photos"));
    // what was picked: one, or several; the words a picked choice asks for
    const pick = a.inputs.find(x => x === 'single' || x === 'multi');
    if (pick) {
      const options = (await choicesOf(q, [String(node.id)], me, k)).get(String(node.id)) || [];
      const want = [...new Set((Array.isArray(body.picks) ? body.picks : []).map(h => tag(h).toLowerCase()))], picked = options.filter(o => want.includes(o.hashtag.toLowerCase()));
      if (picked.length !== want.length) throw new Say(Sx('SayOneOfThoseAnswersIsNoLongerThereOpenTheTreeA7t3w', "One of those answers is no longer there. Open the tree again"));
      if (pick === 'single' && options.length && (picked.length > 1 || (a.required && !picked.length))) throw new Say(Sx('SayChooseOneToGoOn', "Choose one to go on"));
      if (pick === 'multi' && a.required && !picked.length) throw new Say(Sx('SayChooseAtLeastOneToGoOn', "Choose at least one to go on"));
      const said = body.details && typeof body.details === 'object' ? body.details : {};
      for (const o of picked) {
        const w = words(said[o.hashtag] || said[o.hashtag.toLowerCase()]).replace(/\s+/g, ' ').slice(0, 1000);
        if (o.required && !w) throw new Say(Sx('SayWriteWhatHappenedFor4usa', "Write what happened for {}", o.title));
        lines.push((pick === 'multi' ? '- ' : '') + o.title + (w ? ': ' + w : ''));
        refs.push('#' + o.hashtag);
      }
      if (!picked.length) lines.push(pick === 'multi' ? Sx('SayNoneOfThese', "None of these") : Sx('SayNothingChosen', "Nothing chosen"));
    }
    // words, or a number, of the step's own
    const written = a.inputs.find(x => x === 'text' || x === 'number' || x === 'date' || x === 'url');
    if (written) {
      let v = words(body.value).slice(0, 4000);
      if (!v && a.required) throw new Say(Sx('SayThisStepAsksForAnAnswer', "This {step} asks for an answer"));
      if (v && written === 'number' && !/^-?\d{1,15}([.,]\d{1,6})?$/.test(v)) throw new Say(Sx('SayThisStepAsksForANumber', "This {step} asks for a number"));
      if (v && written === 'url') { v = web(v); if (!v) throw new Say(Sx('SayThisStepAsksForAWebAddressSuchAsExampleCom7v63', "This {step} asks for a web address, such as example.com")); }
      if (v) lines.push(v);
    }
    const text = [...lines, ...(files.length ? ['', ...files.map(h => '@' + h)] : []), '', ...refs].join('\n');
    const c = await comment(site, me, { task: task.hashtag, text });
    const set = await setState(site, me, { task: task.hashtag, step: node.hashtag, state: 'Finished' });
    return { ok: true, hashtag: c.hashtag, comment: c.hashtag, state: set, interactions: (c.interactions || 0) + ((set && set.interactions) || 0) };
  }

  // A comment: a reply to the task that carries the task's own limits, so a private task's comments are as private as it is
  async function comment(site, me, body, ours = false) {      // `ours`: the server's own code says it (settle): whom the task is open to is not asked of it
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!ours && !allowed('made', me.id, MAY.made)) throw new Say(Sx('SayThatIsALotOfTasksAndUpdatesInOneHourTryAgain19h2', "That is a lot of {tasks} and updates in one hour. Try again a little later"));
    const words = pub.clean(String(body.text || '')).replace(/\s+$/, '');
    if (!words.trim()) throw new Say(Sx('SayWriteAnUpdateFirst', "Write an update first"));
    if (words.length > MAY.text) throw new Say(Sx('SayThatIsTooLongForOneUpdateCharactersAtMost60mi', "That is too long for one update: {} characters at most", MAY.text.toLocaleString('en-US')));
    const [task] = await mench.intents(q, { named: tag(body.task), given: { limits: LIMITS, me: me.id } }, `p.id, p.hashtag, p.entity_creator AS creator, (${isOpen(':limits')}) AS open, ${GRANTED('p', ':me', me.id)} AS granted`);
    if (!task) throw new Say(Sx('SayThatTaskNoLongerExists', "That {task} no longer exists"));
    if (!ours && !may(task, me)) throw new Refuse(Sx('SayThatTaskIsNotOpenToYou', "That {task} is not open to you"));
    const t = await pub.types(q), answer = t.byId.get(REPLY);
    // a task that is not private has nothing to carry; on one that is, whoever reads the task reads its comments (readers.js)
    const text = [words, (answer && answer.prefix !== null ? answer.prefix + answer.sign : '+#') + task.hashtag, ...(await readers.of(task, me)).map(x => x.line)].join('\n');
    if (!ours) await social.guard(me, text);
    const done = await pub.publish(pool, q, { site, me, text });
    await after('WhenACommentIsWritten', { site, me, done });
    return { ok: true, hashtag: done.hashtag, interactions: done.interactions };
  }

  // One task, as whatever changes it starts from: there, open to this member, and a task
  async function taskFor(me, k, wanted, run = q) {
    const [intent] = await mench.intents(run, { named: tag(wanted), given: { limits: LIMITS, me: me.id } }, `p.id, p.hashtag, p.entity_creator AS creator, (${isOpen(':limits')}) AS open, ${GRANTED('p', ':me', me.id)} AS granted`);
    if (!intent) throw new Say(Sx('SayThatTaskNoLongerExists', "That {task} no longer exists"));
    if (!may(intent, me)) throw new Refuse(Sx('SayThatTaskIsNotOpenToYou', "That {task} is not open to you"));
    if (!(await mench.links(run, { intent_in: intent.id, entity_in: k.todo, entity_out: mench.NONE, intent_out: mench.NONE }, '1', '', 1)).length) throw new Say(Sx('SayIsNotATaskItDoesNotReferenceTodo55wl', "#{} is not {a task}: it does not reference {@todo}", intent.hashtag));
    return intent;
  }
  const asHandles = list => [...new Set((Array.isArray(list) ? list : String(list || '').split(/[\s,]+/)).map(handleOf).filter(Boolean).map(h => h.toLowerCase()))].slice(0, 30);

  /* What somebody else set since this member looked (`was`, what their page showed them), where it is neither that nor what they want as well: nothing is written, and they are shown the two and choose (page/newer.js). null where there is nothing to
     ask, as where they changed it themselves, on another device say */
  async function setSince(run, me, field, now, was, want, of) {
    if (was === undefined || [was, want].some(v => String(v || '') === String(now || ''))) return null;
    const [l] = await mench.links(run, { with: { u: 'entity_creator', c: 'id' }, ...of }, `l.id, u.id AS by, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, c.time`, 'l.id DESC', 1); if (!l || N(l.by) === me.id) return null;
    return { ok: false, error: Sx('SayItWasChangedMeanwhileThisIsHowItStandsNow93i7', "It was changed meanwhile. This is how it stands now"), newer: { v: N(l.id), by: { id: N(l.by), handle: l.handle, name: l.name }, own: false, at: new Date(l.time).toISOString(), apart: [{ field, theirs: String(now || ''), mine: String(want || '') }] } };
  }

  // One or more fields of a task changed with a press, from the list or from its window (body: task, and any of
  // title, space, due, start, addStep; people is who it is given to: see assign). A task is an intent and its fields are
  // lines of it, so the change is a change of those lines, exactly as if they had been retyped: `title` its first line,
  // `space` a handle or '', `due` and `start` a day or '', and `addStep` the hashtag of an intent (or a task) that becomes one
  // of its steps. Its creator changes them, and whoever runs its space; when it is due, the people it is given to as well. Nothing else of the
  // intent is touched.
  async function edit(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!allowed('set', me.id, MAY.set)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    const k = await ready(), intent = await taskFor(me, k, body.task), was = body.was && typeof body.was === 'object' ? body.was : {};      // was: what their page showed of what they change
    let interactions = 0;
    if (['start', 'due', 'repeats', 'space', 'addStep', 'title'].some(f => body[f] !== undefined)) {
      const stand = await standing(q, me, intent);
      const only = () => (stand.space ? Sx('SayOnlyWhoeverWroteThisTaskItsAdministratorsAnd3isv', "Only whoever wrote this {task}, its {administrators} and whoever runs its {space} change that") : Sx('SayOnlyWhoeverWroteThisTaskChangesThat', "Only whoever wrote this {task} changes that")), more = ['start', 'repeats', 'space', 'addStep'].some(f => body[f] !== undefined);
      if (stand.kept) throw new Say(Sx('SayThisTaskIsKeptByTheConnectionThatBroughtItIn16u8', "This {task} is kept by the {connection} that brought it in: its dates, its {space} and its {steps} are changed where it came from"));
      if ((body.title !== undefined && !stand.may.edit) || (more && !stand.may.set)) throw new Refuse(only());
      if (!stand.may.due) throw stand.who.length ? new Refuse(Sx('SayOnlyThePeopleThisTaskIsGivenToItsCreatorAndW45wb', "Only the people this {task} is given to, its creator and whoever runs its {space} change it")) : await notYours(q, stand, Sx('SayChangeIt63cy', "change it"));
      const src = await read(site, intent.hashtag, me);
      if (!src) throw new Refuse(Sx('SayThatTaskIsNotOpenToYou', "That {task} is not open to you"));
      const mark = stand.priv ? ';@' : '@';
      const handles = new Map((await mench.entities(q, { id: [k.todo, k.due, k.start].filter(Boolean) }, 'id, handle')).map(u => [N(u.id), u.handle]));
      const named = namedIn;
      let lines = String(src.text).split('\n');
      const lineOf = id => { const h = (handles.get(id) || '').toLowerCase(); return h ? lines.findIndex(l => { const r = refOf(l); return !!r && r.handle === h; }) : -1; };
      // a field that is a line of its own: "@DueDate 2026-12-31". Taken out, then written again where it belongs.
      const setField = (id, value, afterId, beforeId) => {
        const h = handles.get(id);
        if (!h) throw new Say(Sx('SayThatFieldIsNotOnThisMenchYetTryAgainInAMinut6hus', "That field is not on this {Mench} yet. Try again in a minute"));
        lines = lines.filter(l => { const r = refOf(l); return !(r && r.handle === h.toLowerCase()); });
        if (!value) return;
        const before = beforeId ? lineOf(beforeId) : -1, after = lineOf(afterId) >= 0 ? lineOf(afterId) : lineOf(k.todo);
        lines.splice(before >= 0 ? before : after >= 0 ? after + 1 : lines.length, 0, '@' + h + ' ' + value);
      };
      for (const f of ['start', 'due']) if (body[f] !== undefined) { const at = lineOf(k[f]), no = await setSince(q, me, f, at < 0 ? '' : refOf(lines[at]).rest, was[f], dayOf(body[f], f), { intent_in: intent.id, entity_in: k[f], entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE }); if (no) return no; }
      if (body.start !== undefined) setField(k.start, dayOf(body.start, 'start'), k.todo, k.due);
      if (body.due !== undefined) setField(k.due, dayOf(body.due, 'due'), k.start && lineOf(k.start) >= 0 ? k.start : k.todo);
      if (body.repeats !== undefined) { const put = await repeats.put(lines, body.repeats, handles.get(k.due) || '', refOf); if (!put) throw new Say(Sx('SayChooseHowOftenItRepeats', "Choose how often it repeats")); lines = put; }
      if (body.space !== undefined) {
        const known = await theirSpaces(q, me), byHandle = new Map([...known.values()].map(w => [w.handle.toLowerCase(), w])), want = handleOf(body.space).toLowerCase(), w = byHandle.get(want);
        if (want && !theirsOf(w)) throw new Say(Sx('SayIsNotASpaceOfYours6fn0', "@{} is not {a space} of yours", handleOf(body.space)));
        lines = lines.filter(l => { const r = refOf(l); return !(r && byHandle.has(r.handle) && MARKS().includes(r.mark)); });
        const still = [...byHandle.keys()].find(h => named(lines.join('\n'), h));
        if (still && still !== want) throw new Say(Sx('SayIsNamedInTheWordsOfTheTaskItselfOpenEditToTa8x7j', "@{} is named in the words of the {task} itself. Open {[Edit]} to take it out", (byHandle.get(still).handle)));
        if (w && !named(lines.join('\n'), want)) lines.push(mark + w.handle);
        // a private task stays private when the space that limited it goes: to its author, until it is opened to others again
        if (stand.priv && !sealed(lines)) { const [au] = await mench.entities(q, { id: intent.creator }, 'handle'); if (au) lines.push(';@' + au.handle); }
      }
      if (body.title !== undefined) {
        const title = oneLine(body.title, 12000);
        if (!title) throw new Say(Sx('SayATaskNeedsATitle', "{A task} needs a title"));
        lines = retitle(lines, title, { dates: [handles.get(k.due), handles.get(k.start)], todo: handles.get(k.todo) });
      }
      if (body.addStep !== undefined) {
        const [st] = await mench.intents(q, { named: tag(body.addStep), given: { limits: LIMITS, me: me.id } }, `p.id, p.hashtag, p.entity_creator AS creator, (${isOpen(':limits')}) AS open, ${GRANTED('p', ':me', me.id)} AS granted`);
        if (!st || !may(st, me)) throw new Say(Sx('SayIsNotAnIntentYouCanOpenToStartANewStepTypeWh2bei', "#{} is not {an intent} you can open. To start a new {step}, type what it is", tag(body.addStep)));
        if (N(st.id) === N(intent.id)) throw new Say(Sx('SayATaskIsNotAStepOfItself', "{A task} is not {a step} of itself"));
        if (!new RegExp('(^|[^A-Za-z0-9])#' + st.hashtag + '(?![A-Za-z0-9])', 'i').test(lines.join('\n'))) lines.push('#' + st.hashtag);
      }
      const text = lines.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '');
      if (text !== String(src.text).replace(/\s+$/, '')) {
        await social.guard(me, text, intent.id);
        const done = await pub.publish(pool, q, { site, me, text, edit: N(intent.id), trusted: body.title === undefined }); interactions += done.interactions;      // who may change these lines was settled above; a title may name people, and who a task is given to has a rule of its own (guardEdit)
        await after('WhenATaskIsChanged', { site, me, done });      // an AI model its new title names answers it, as one named by editing the intent does
      }
    }
    if (body.people !== undefined) interactions += (await assign(site, me, { task: intent.hashtag, people: body.people, were: was.people })).interactions;
    return { ok: true, hashtag: intent.hashtag, interactions };
  }

  // Who a task is given to, changed. body: task, and one of
  //   take: true     assign it to me: for a task given to nobody, by anyone who has it in front of them
  //   leave: true    have it no more: by someone it is given to. Given to nobody again, anyone can pick it up
  //   people: […]    every member it is to be given to, by handle: by its creator, by whoever runs its space, and by whoever is in that space and was given it (rightsOf)
  // Being given a task is being named in it with +@ (given.js): the work is theirs, and the intent is not. So this is a change of
  // the intent, the one a member who is not on a task may make: their own line is added, and nothing else is touched.
  // A line of its own that named someone who is on it no longer, in whatever way, goes with them.
  async function assign(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!allowed('set', me.id, MAY.set)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    const k = await ready(), intent = await taskFor(me, k, body.task);
    // Read and written under the writer lock, so two members who reach for one task at the same moment are
    // answered one after the other: the second is told who has it.
    let off = false, begins = null; const out = await together(pool, async run => {
      const stand = await standing(run, me, intent);
      const now = stand.who.length ? await mench.entities(run, { id: stand.who }, 'id, handle') : [], nowH = now.map(u => u.handle.toLowerCase()), mine = me.handle.toLowerCase();
      // an assigned task is taken by nobody else: whoever has it hands it on, or leaves it, first
      if (body.take && stand.who.length && !stand.forMe && !stand.leads) throw await notYours(run, stand, Sx('SayLeaveIt10z2', "leave it"));
      if (body.leave && !stand.forMe) throw new Say(Sx('SayThisTaskIsNotGivenToYou', "This {task} is not given to you"));
      const says = body.people && asHandles(body.people), had = body.people && Array.isArray(body.were) ? asHandles(body.were) : null;      // (were: whom their page showed. Whoever somebody else put on it since stays, and whoever was taken off is not put back)
      const asked = body.take ? [...new Set([...nowH, mine])] : body.leave ? nowH.filter(h => h !== mine) : had ? [...nowH.filter(h => says.includes(h) || !had.includes(h)), ...says.filter(h => !had.includes(h) && !nowH.includes(h))] : says || asHandles(body.people);
      if (asked.length === nowH.length && asked.every(h => nowH.includes(h))) return { ok: true, hashtag: intent.hashtag, interactions: 0, people: now.map(u => u.handle) };
      const self = !stand.who.length && asked.length === 1 && asked[0] === mine && stand.may.pick;
      if (!stand.may.give && !self && !body.leave) throw stand.who.length ? new Refuse(stand.space ? shut(me, 'MayAssignTasks', stand.there, Sx('SayOnlyWhoeverWroteThisTaskItsAdministratorsWho78ob', "Only whoever wrote this {task}, its {administrators}, whoever runs its {space} and {members} who were given that change who it is given to")) : Sx('SayOnlyWhoeverWroteThisTaskChangesWhoItIsGivenT7w2h', "Only whoever wrote this {task} changes who it is given to"))
        : new Refuse(stand.space ? shut(me, 'MayAssignTasks', stand.there, Sx('SayOnlyTheMembersOfItsSpaceTakeThisTask', "Only the {members} of its {space} take this {task}")) : Sx('SayOnlyTheMembersOfItsSpaceTakeThisTask', "Only the {members} of its {space} take this {task}"));
      // whoever runs its space, or every one, who may only as that: whoever they add is one of the people of its space
      const added = asked.filter(h => !nowH.includes(h));
      if (stand.may.group && added.length) {
        const p = spaces.held(), groups = (await mench.links(run, { intent_in: intent.id, entity_in: [...p.byId.keys()], entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT entity_in')).map(r => p.byId.get(N(r.entity_in)));
        if (groups.length) {
          const inIt = new Set((await mench.entities(run, { id: [...new Set(groups.flatMap(g => [...spaces.everyone(p, g.id).keys()]))] }, 'lower(handle) AS h')).map(r => r.h));
          const out = added.find(h => !inIt.has(h)), [agent] = out ? await agents.named(me, [out]) : [];      // (an agent works in every space its member asks it in)
          if (out && !agent) { const [u] = await mench.entities(run, { named: out }, 'handle'); throw new Say(Sx('SayIsNotOneOfThePeopleOfItsSpace4pi3', "@{} is not one of the people of its {space}, @{}", u ? u.handle : out, groups[0].handle)); }
        }
      }
      const found = asked.length ? await mench.entities(run, { named: asked, if: MEMBER }, 'u.id, u.handle') : [], aides = asked.some(h => !found.some(f => f.handle.toLowerCase() === h)) ? await agents.named(me, asked) : []; found.push(...aides.filter(a => !found.some(f => N(f.id) === N(a.id))));
      const missing = asked.filter(h => !found.some(f => f.handle.toLowerCase() === h));
      if (missing.length) throw new Say(Sx('SayIsNotAMemberOfMench7ho8', "@{} is not {a member} of {Mench}", (missing[0])));
      const src = await read(site, intent.hashtag, me);         // the intent as it stands: nothing else is written while the lock is held
      if (!src) throw new Refuse(Sx('SayThatTaskIsNotOpenToYou', "That {task} is not open to you"));
      let lines = String(src.text).split('\n');
      // every line of its own that names someone it was given to, or is given to now, goes: who it is given to is written again below
      const touched = new Set([...nowH, ...asked]), gone = nowH.filter(h => !asked.includes(h)), runs = new Set(stand.admins.length ? (await mench.entities(run, { id: stand.admins }, 'lower(handle) AS h')).map(u => u.h) : []);      // (runs: its administrators, whose lines say nothing of who has it)
      lines = lines.filter(l => { const r = refOf(l); return !(r && !r.rest && MARKS().includes(r.mark) && touched.has(r.handle) && !(r.mark === '_' && runs.has(r.handle))); });
      // someone it is no longer given to, still named in its words in a way that would keep them on it: that is for whoever edits the intent
      const words = lines.join('\n'), givenIn = (text, h) => new RegExp('(^|[^A-Za-z0-9_.])[' + (runs.has(h) ? '' : '_') + '|+]@' + h.replace(/[.]/g, '[.]') + '(?![A-Za-z0-9_])', 'i').test(text);
      const still = gone.find(h => givenIn(words, h));
      if (still) throw new Say(Sx('SayIsNamedInTheWordsOfTheTaskItselfOpenEditToTa1pa2', "@{} is named in the words of the {task} itself. Open {[Edit]} to take them out", still));
      for (const f of found) if (!givenIn(lines.join('\n'), f.handle.toLowerCase())) lines.push(GIVE() + f.handle);
      // a private task stays private when a line that limited it goes: to its author, who reads it anyway
      if (stand.priv && !sealed(lines)) { const [au] = await mench.entities(run, { id: intent.creator }, 'handle'); if (au) lines.push(';@' + au.handle); }
      const text = pub.clean(lines.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, ''));
      await social.guard(me, text, intent.id);
      const done = await pub.writeOne(run, { site, me, text, edit: N(intent.id), trusted: true }); off = gone.includes(mine);      // who may make this change was settled above
      const asks = aides.filter(a => !nowH.includes(a.handle.toLowerCase())); if (asks.length) begins = { id: N(intent.id), hashtag: intent.hashtag, added: { entities: asks.map(a => N(a.id)), intents: [] } };
      return { ok: true, hashtag: intent.hashtag, interactions: done.interactions, people: found.map(f => f.handle) };
    });
    if (begins) await after('WhenATaskIsChanged', { site, me, done: begins });      // an agent it is given to now begins it
    if (off) await after('WhenSomebodyStepsOffATask', { site, me, task: N(intent.id) });      // where nobody has it any more, whoever could take it is told (3897375.free.js)
    return out;
  }

  // The two things publishing asks of a task whenever an intent is changed by anyone, from anywhere (pub.editWith):
  // who else may change the intent, and what a change of it may not do.
  //   A task's intent is changed by its creator and by whoever runs its space, and by nobody it is only given to, however it names them (rightsOf). `named`: any other is changed by whoever it names as its admin
  //   (_@) too, its words as well as what its fields say (apps/4592.js), and a skill that is kept to a space by whoever runs that space (apps/7704290.js), but for those of the platform itself;
  //   and what guides an agent by whoever makes that with its writer (`besides`, apps/7694826.makers.js). But no loop: it does
  //   what it says with the rights of whoever wrote it.
  async function adminOf(run, me, intent, named = false) { return !!me && !!intent && (await adminsOf(run, me, [intent], named)).has(N(intent.id)); }
  // ...and of many, all at once: the numbers of those
  async function adminsOf(run, me, intents, named = false) {
    const out = new Set(), k = me && intents.length ? await ids() : null; if (!k) return out;
    const { loops, skill, skills, proposedskill, mench: platform } = await idsOf(q, ['loops', 'Skill', 'Skills', 'ProposedSkill', 'MENCH']), kinds = [skill, skills, proposedskill].map(N).filter(Boolean), is = new Map(), has = (p, ...of) => of.some(x => !!x && !!is.get(N(p.id)) && is.get(N(p.id)).has(N(x)));
    for (const l of await mench.links(run, { intent_in: intents.map(p => p.id), entity_in: [k.todo, loops, ...kinds].filter(Boolean), entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, entity_in')) is.set(N(l.intent_in), (is.get(N(l.intent_in)) || new Set()).add(N(l.entity_in)));
    for (const [id, s] of await standings(run, me, intents.filter(p => has(p, k.todo)))) if (s.may.edit) out.add(id);
    const open = named ? intents.filter(p => !has(p, k.todo, loops)) : [], kept = open.filter(p => has(p, ...kinds)); if (kept.length) await spaces.now();
    const runs = kept.length ? [...spaces.stand(spaces.held(), me.id).runs].filter(id => id !== N(platform)) : []; for (const l of runs.length ? await mench.links(run, { intent_in: kept.map(p => p.id), entity_type: LIMITS, entity_in: runs, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT intent_in') : []) out.add(N(l.intent_in));
    const rest = named ? open : [], names = new Set(rest.length ? (await mench.links(run, { intent_in: rest.map(p => p.id), entity_type: GRANT, entity_in: me.id, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT intent_in')).map(l => N(l.intent_in)) : []);
    const by = [...new Set(rest.filter(p => names.has(N(p.id))).map(p => N(p.creator)))], folk = new Set(by.length ? (await mench.links(run, { entity_type: INCLUDE, entity_in: await members(), entity_out: by, alone: true }, 'DISTINCT entity_out')).map(l => N(l.entity_out)) : []);
    for (const p of rest) if (names.has(N(p.id)) && folk.has(N(p.creator))) out.add(N(p.id));
    for (const p of open) if (!out.has(N(p.id)) && (await besides(run, me, p))) out.add(N(p.id));
    return out;
  }
  //   And whoever changes it, who the task is given to stays as it is unless its creator makes the change, or whoever runs its space (or it was given to nobody). And nobody but its writer makes it act in the
  //   writer's name: what makes an intent do that stands under @OnlyItsWriterAdds (a loop runs with the rights of whoever wrote it, a skill is in force by them).
  async function guardEdit(run, { me, intent, before, want }) {
    if (may$(me, 'MayChangeIntents') || N(intent.creator) === me.id) return;                 // whoever may change any intent (and an import, which writes as one) changes a task as any
    const { todo, loops, onlyitswriteradds: own } = await idsOf(q, ['todo', 'loops', 'OnlyItsWriterAdds']), had = new Set(before.map(l => N(l.entity_in))), anew = [...new Set(want.map(l => N(l.entity_in)).filter(id => id && !had.has(id)))];
    const [acts] = anew.length ? await mench.entities(run, { id: anew, if: '(u.id = :loops OR EXISTS (SELECT 1 FROM mench.active_links l WHERE l.entity_in = :own AND l.entity_out = u.id AND l.entity_type = :include AND l.intent_in IS NULL AND l.intent_out IS NULL))', given: { loops: N(loops) || 0, own: N(own) || 0, include: INCLUDE } }, 'u.handle', 'u.id', 1) : [];
    if (acts) throw new Say(Sx('SayOnlyWhoeverWroteThisIntentOrAnAdministratorA5qrf', "Only whoever wrote this {intent}, or {an administrator}, adds @{} to it: it would act in their name", acts.handle));
    if (!todo || !before.some(l => N(l.entity_in) === todo)) return;      // not a task before this change: nothing more is read for it
    const { runs } = spaces.stand(spaces.held(), me.id); if (before.some(l => l.entity_in && (runs.has(N(l.entity_in)) || (N(l.entity_in) === me.id && given.runs(l))))) return;      // who runs its space gives its tasks, and so do its administrators
    const k = await ids();
    if (!k) return;
    const named = list => list.filter(l => l.entity_in && ASSIGN().includes(N(l.type))), b = named(before), w = named(want).map(x => ({ ...x, id: (b.find(l => N(l.type) === N(x.type) && N(l.entity_in) === N(x.entity_in)) || {}).id })), all = [...new Set([...b, ...w].map(l => N(l.entity_in)))];
    if (!all.length) return;
    const folk = new Set((await mench.links(run, { entity_type: INCLUDE, entity_in: await members(), entity_out: all, alone: true }, 'entity_out')).map(r => N(r.entity_out))); for (const id of await agents.among(all.filter(id => !folk.has(id)), run)) folk.add(id);
    const was = givenTo(b, folk), now = givenTo(w, folk);
    if ((was.length === now.length && was.every(id => now.includes(id))) || !was.length) return;
    throw new Say(Sx('SayOnlyTheCreatorOfThisTaskItsAdministratorsWho0jk2', "Only the creator of this {task}, its {administrators}, whoever runs its {space} and {members} who were given that change who it is given to. Leave their lines as they are, and the rest of your change can be saved"));
  }
  //   And no intent names its own writer as its admin (given.js): on a task that line says the work is theirs, which is what it meant. So does the line of an older task that names somebody it is given to.
  async function ownWords(run, { text, author, fresh, intent = 0 }) {
    const k = await ids(), [u] = await mench.entities(run, { id: author }, 'id, handle');
    if (!k || !u) return text;
    const [todo] = await mench.entities(run, { id: k.todo }, 'handle'), said = handlesIn(text), task = (!!todo && said.has(todo.handle.toLowerCase())) || said.has(String(k.todo));
    const had = task && intent && given.now.line < Infinity ? await mench.links(run, { with: { u: 'entity_in' }, intent_in: intent, entity_type: given.RUNS, entity_out: mench.NONE, intent_out: mench.NONE, if: given.WORKS('l') }, 'u.id, u.handle') : [];
    return given.own(text, { handle: u.handle, id: N(u.id), task, fresh, had, mark: GIVE() });
  }
  if (pub.editWith) pub.editWith({ editors: (run, me, intent) => adminOf(run, me, intent, true), guard: guardEdit, own: ownWords });

  // What a task waited for has happened (apps/7763693.js: a domain went live; apps/7691979.checkout.js: a cleaning nobody needs any more): said in a
  // comment, and its state set, by whoever saw it happen. For the server's own code alone: no request reaches it, so who may
  // set a state is not asked here. Its steps are left as they stand.
  async function settle(by, { task, state = '', text = '' }) {
    const k = await ready(), [intent] = await mench.intents(q, { named: tag(task) }, 'p.id, p.hashtag');
    if (!intent) return false;
    const site = { id: N(by.site) || by.id }, me = { ...by, admin: true };
    if (text) await comment(site, me, { task: intent.hashtag, text }, true);
    if (!state || !k.state[state]) return true;
    return together(pool, async run => {
      for (const l of await mench.links(run, { intent_in: intent.id, intent_out: intent.id, entity_type: LISTED, entity_out: k.stateIds }, 'l.id', 'l.id')) await mench.takeBack(run, site.id, me.id, l.id);
      await mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: k.state[state], intent_in: intent.id, intent_out: intent.id });
      return true;
    });
  }

  // Put away, and back: a task archived leaves TODO and DONE for a list of its own, @ArchivedTasks, on which it is put as on
  // that of its state (from the member, at the task, in the task); taken back, removed. Its creator archives it, whoever runs its space, and whoever is in that space and was given it (rightsOf).
  async function archive(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!allowed('set', me.id, MAY.set)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    const k = await ready();
    if (!k.archive) throw new Say(Sx('SayArchivingIsBeingPreparedTryAgainInAMinute117y', "Archiving is being prepared. Try again in a minute"));
    const [intent] = await mench.intents(q, { named: tag(body.task), given: { limits: LIMITS, me: me.id } }, `p.id, p.hashtag, p.entity_creator AS creator, (${isOpen(':limits')}) AS open, ${GRANTED('p', ':me', me.id)} AS granted`);
    if (!intent || !may(intent, me)) throw new Say(Sx('SayThatTaskNoLongerExists', "That {task} no longer exists"));
    const stand = await standing(q, me, intent); if (!stand.may.shelve) throw new Refuse(shut(me, 'MayArchiveTasks', stand.there, Sx('SayOnlyWhoeverWroteThisTaskItsAdministratorsWho6x34', "Only whoever wrote this {task}, its {administrators}, whoever runs its {space} and {members} who were given that put it away")));
    const on = body.on !== false;
    return together(pool, async run => {
      const live = await mench.links(run, { entity_type: LISTED, entity_out: k.archive, intent_in: intent.id, intent_out: intent.id }, 'l.id');
      let interactions = 0;
      if (on && !live.length) { await mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: k.archive, intent_in: intent.id, intent_out: intent.id }); interactions++; }
      if (!on) for (const l of live) { await mench.takeBack(run, site.id, me.id, l.id); interactions++; }
      return { ok: true, hashtag: intent.hashtag, archived: on, interactions };
    });
  }
  // A copy: a new intent with the same words, title first, limits and all, as the member who asks reads them. It starts
  // Pending, with none of the old one's checks, time or comments.
  async function duplicate(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!allowed('made', me.id, MAY.made)) throw new Say(Sx('SayThatIsALotOfTasksAndUpdatesInOneHourTryAgain19h2', "That is a lot of {tasks} and updates in one hour. Try again a little later"));
    await ready();
    const [row] = await mench.intents(q, { named: tag(body.task), given: { limits: LIMITS, me: me.id } }, `${CARD}, (${isOpen(':limits')}) AS open, ${GRANTED('p', ':me', me.id)} AS granted`);
    if (!row || !may(row, me)) throw new Say(Sx('SayThatTaskNoLongerExists', "That {task} no longer exists"));
    const [c] = await present([row]);
    if (!c || c.closed) throw new Say(Sx('SayThatTaskCannotBeReadHere', "That {task} cannot be read here"));
    const text = ((c.title || '') + '\n' + String(c.text || '')).replace(/\s+$/, '');
    await social.guard(me, text, row.id);
    const done = await pub.publish(pool, q, { site, me, text });
    await after('WhenATaskIsWritten', { site, me, done });
    return { ok: true, hashtag: done.hashtag, interactions: done.interactions };
  }

  /* Time by hand. A stretch written whole (body: task, start, end: two moments), by a member who has the task; one put right (entry, start, end) and one taken away (entry, confirm), by whoever
     tracked it, whoever runs the space of its task, whoever is in that space and was given the key action @MayCorrectTime, and whoever may take away what somebody did with an intent (@MayRemoveIntents). What it said before stays in the history of the task */
  const spanIn = body => {
    const a = Date.parse(String(body.start || '')), b = Date.parse(String(body.end || ''));
    if (isNaN(a) || isNaN(b)) throw new Say(Sx('SaySayWhenItBeganAndWhenItEnded', "Say when it began and when it ended"));
    if (b <= a) throw new Say(Sx('SayItHasToEndAfterItBegan', "It has to end after it began"));
    if (b - a > 86400000) throw new Say(Sx('SayOneEntryHoldsADayAtMostAddOneForEachDay5ega', "One entry holds a day at most. Add one for each day"));
    if (a < Date.parse('2000-01-01') || b > Date.now() + 300000) throw new Say(Sx('SayTimeCanBeAddedForThePastNotForWhatHasNotHapp1am4', "Time can be added for the past, not for what has not happened yet"));
    return [new Date(a).toISOString(), new Date(b).toISOString()];
  };
  const timed = async me => {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!allowed('set', me.id, MAY.set)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    const k = await ready(); if (!k.time) throw new Say(Sx('SayTimeTrackingIsBeingPreparedTryAgainInAMinute2env', "Time tracking is being prepared. Try again in a minute"));
    return k;
  };
  async function addTime(site, me, body) {
    const k = await timed(me), [start, end] = spanIn(body);
    return together(pool, async run => {
      const task = await taskFor(me, k, body.task, run), stand = await standing(run, me, task);
      if (!stand.may.time) throw await notYours(run, stand, Sx('SayAddTimeToIt9zrp', "add time to it"), true);
      return { ok: true, entry: String(await time.put(run, site.id, me.id, k.time, { who: me.id, task: task.id, start, end })), hashtag: task.hashtag, interactions: 1 };
    });
  }
  // the stretch a change is of, for whoever may make it: as it stands now, where somebody said it anew since the page was opened
  async function stretchFor(run, me, k, entry) {
    let id = /^\d{1,15}$/.test(String(entry)) ? N(entry) : 0; for (let [r] = [{ id }]; r && N(r.id);) { id = N(r.id); [r] = await mench.interactions(run, { replaces: id }, 'id'); }
    const [x] = await time.of(run, k.time, { id });
    if (!x) throw new Say(Sx('SayThatEntryIsAlreadyGone', "That entry is already gone"));
    if (x.who !== me.id) { const [task] = await mench.intents(run, { id: x.task }, 'id, hashtag, entity_creator AS creator'), stand = task && await standing(run, me, task); if (!(stand ? stand.may.hours : may$(me, 'MayRemoveIntents'))) throw new Refuse(shut(me, 'MayCorrectTime', stand ? stand.there : 0, Sx('SayOnlyWhoeverTrackedThisTimeWhoeverRunsTheSpac7ivd', "Only whoever tracked this time, whoever runs the {space} of its {task} and {members} who were given that change it"))); }
    return x;
  }
  async function changeTime(site, me, body) {
    const k = await timed(me), [start, end] = spanIn(body);
    return together(pool, async run => {
      const x = await stretchFor(run, me, k, body.entry); if (!x.end) throw new Say(Sx('SayThisClockIsRunningStopItFirstBySettingAnothe1460', "This clock is running: stop it first, by setting another status"));
      if (x.start === start && x.end === end) return { ok: true, entry: String(x.id), interactions: 0 };
      return { ok: true, entry: String(await time.put(run, site.id, me.id, k.time, { ...x, start, end }, x.id)), interactions: 1 };
    });
  }
  // Nothing is taken away on a bare request: the page asks first, and says that it did
  async function removeTime(site, me, body) {
    const k = await timed(me);
    if (!body.confirm) throw new Say(Sx('SayConfirmThatThisEntryIsToBeRemoved', "Confirm that this entry is to be removed"));
    return together(pool, async run => {
      const x = await stretchFor(run, me, k, body.entry); await mench.takeBack(run, site.id, me.id, x.id);
      return { ok: true, entry: String(x.id), interactions: 1 };
    });
  }

  return { STATES, goes, makers, again: (...a) => repeats.next(...a), known: ids, states, standing: standOf, undone, comesTo, under, open, carries, list, free, mineOpen, naming, mapped, one, history, setState, answer, create, comment, edit, assign, settle, changeTime, adminOf: (me, intent) => adminOf(q, me, intent), runs: (me, intent) => adminOf(q, me, intent, true), runsOf: (me, intents) => adminsOf(q, me, intents, true), addTime, removeTime, archive, duplicate };
};
/* What somebody may do with a task, from how they stand with it (the table is where `standing` is). `s`: who (it is given to), forMe (they are one
   of those), aided (one of those is an agent, which works for whoever wrote it), mine (they wrote it), admin (it names them an administrator of it), circle (they have it in front of them), leads (they run its space, or one above it), there (the spaces it is in that they open), priv (it has a
   limit), kept (a connection brought it in). Whoever may change any intent does so with a task that has no limit, and whoever may run every space gives any (rights.js). Somebody in its space gives it to others, puts it away or corrects the time others tracked on it where they were given that: @MayAssignTasks, @MayArchiveTasks, @MayCorrectTime */
const rightsOf = (s, me) => { const boss = may$(me, 'MayChangeIntents') && !s.priv, sup = may$(me, 'MayRunEverySpace') && !me.viaKey, leads = !!s.leads, own = !!(s.mine || s.admin), runs = own || leads || boss, lent = action => leads || (s.there || []).some(id => within(me, action, { id, opens: true })), gives = lent('MayAssignTasks');
  return { state: s.forMe || leads || !!(s.mine && s.aided), time: s.forMe, due: !s.kept && (runs || s.forMe), set: !s.kept && runs, edit: !s.kept && runs, give: runs || sup || gives, group: !own && !boss && (gives || sup),
    pick: !s.who.length && (s.circle || boss), leave: s.forMe, shelve: runs || lent('MayArchiveTasks'), hours: lent('MayCorrectTime') || may$(me, 'MayRemoveIntents') }; };
Object.assign(module.exports, { asSent, retitle, rightsOf, closes, closed, sealed });
