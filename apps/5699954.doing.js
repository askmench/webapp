// What an AI model may propose to change on Mench itself, as the member who asks it. What Mench is, in full: https://mench.com/about
'use strict';
/* A model that answers a member writes nothing here by itself. What it would change is kept as a proposal, said on its answer line by line, and carried out once that member presses yes (apps/5699954.js). Then it goes through the
   function the member's own press goes through, and is held by its rules: who may write there, how often, how much.

     tasks         a new task, and what is changed of one there is: its state, who it is given to, when it is due, a comment
     a message     to somebody they share a project with, or to the group of one
     a lead        somebody they would like to win
     a report      of a home they look after: something is broken there, or runs out. It is written with the form of Request Fix or Order Supply, and goes to whoever takes care of that home
     of an agent   (apps/7694826.js) what it should know and work with from now on, for this member alone; and a loop, in which it does something for them again and again
     work          that takes several tasks and days (apps/3897375.agents.js): each task for a person or an agent, the whole of it the agent's, which looks how it stands until it is done
     what is known of a home, a person, a project or a city, so that whoever is asked about it later, a person, an AI model or another agent, knows it too. It is an intent that references the thing, read by those it is for
     what guides   an AI model there: a goal with its numbers, a rule or a skill, of the member, of a project they run, of a home or of an agent; and what others share, an agent, a rule, a skill or a loop, taken on for them or for a project they run

     another agent asked within the answer: the one thing here that changes nothing, and is done at once

   Whoever is named, is named as a person names them, and has to be somebody the member shares a project with. Words a model wrote reference nobody (`inert`). Each action is told by a skill of its own on Mench (`is`: the hashtag it was
   born with), as every other. `kind`: the app it belongs to, by the handle it was born with; `agents`: an agent alone may do it, whatever app that is of; `soon`: an agent may do it without a press, where its member said so
   (apps/7694826.goes.js): what is easily taken back, and no other */
const mench = require('../interactions'), spaces = require('../spaces'), cron = require('./3904406.cron');
const Sx = require('../say');
const { PmsError } = require('./43017');
const { inert } = require('./7663199');
const MOST = require('../numbers')({ named: 'NamesOfferedToAModel', title: 'CharactersInTheTitleOfAnAnswer', words: 'CharactersInAMessage', steps: 'TasksOfAPieceOfWork' });
const N = Number, low = s => String(s ?? '').trim().toLowerCase();
const refuse = say => { throw new PmsError(say, { kind: 'asked' }); };
const one = (v, most = 300) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most), many = (v, most) => inert(String(v ?? '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, most));
const words = v => String(v ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean), fits = (asked, ...said) => { const hay = ' ' + words(said.filter(Boolean).join(' ')).join(' '); return words(asked).every(w => hay.includes(' ' + w)); };
const dayOf = v => { const [d] = /^\d{4}-\d{2}-\d{2}/.exec(String(v ?? '').trim()) || ['']; return d && !isNaN(Date.parse(d)) ? d : ''; }, list = v => (Array.isArray(v) ? v : String(v ?? '').split(/[,;\n]+|\s+and\s+/i)).map(x => one(x, 120)).filter(Boolean);
const STATES = { pending: 'Pending', working: 'Working', finished: 'Finished', done: 'Finished', cancelled: 'Cancelled', canceled: 'Cancelled' }, LEADS = { teammate: 'TeamUsers', homeowner: 'HomeOwners', guest: 'Guests' }, GUIDES = { rule: 'RulesThatAreSkills', skill: 'Skill' }, REPORTS = { broken: 'fix', fix: 'fix', supplies: 'supplyorders', supply: 'supplyorders' };
const plus = (lines, sign = '+') => lines.filter(Boolean).map(l => sign + l);
/** The words of a loop, as its member's own intent has them. `skill`: the handle skills go by, for one that is not to run the moment it is written, but when its time comes. Pure @param {{ name: string, does: string, when: string, loops: string, agent?: string, me: string, skill?: string }} x */
const loopText = x => [one(inert(x.name), 120), '', x.does, '', ...(x.skill ? ['@' + x.skill] : []), '@' + x.loops + ' ' + x.when, ...(x.agent ? ['@' + x.agent] : []), ';@' + x.me].join('\n');
/** The words an agent is given for one member: how it should work, what it works with and what for, and the skills it has. Pure
    @param {{ title: string, says: string, kind: string, agent: string, uses: { handle: string, says: string }[], skills: string[], me: string }} x */
const agentText = x => [one(inert(x.title), 120), '', x.says, ...(x.uses.length || x.skills.length ? [''] : []), ...x.uses.map(u => '@' + u.handle + (u.says ? ' ' + one(inert(u.says), 160) : '')), ...x.skills.map(h => '#' + h), '', '@' + x.kind, '@' + x.agent, ';@' + x.me].join('\n');

/** The words of an intent about something: what it is, then what it is about, and who reads it. Pure @param {{ title: string, says?: string, refs: string[], reads: string }} x */
const aboutText = x => [x.title, ...(x.says ? ['', x.says] : []), '', ...x.refs.map(h => '@' + h), ';@' + x.reads].join('\n');

/* q                    asks the database
   doors                what a member's own press calls: { task, state, assign, edit, comment, message, lead, report, publish, work, goal, adopt, take }, each (site, me, body)
   agents               the agents a member may ask whom a name means: named(me, words) → [{ id, handle, name }]
   tasks                the tasks of a member, as their page lists them: list(site, me)
   names(...borns)      the handles these go by today, by the ones they were born with: { born in small letters: handle }
   homes                the homes a member may report something of: of(me), and which of those they are offered: offered(me, got) (apps/3900242.homes.js)
   Say, Refuse          what those functions throw where they do not do it: said to the model, and on the proposal once it was approved */
module.exports = ({ q, doors, tasks, names, agents = { named: async () => [] }, homes = { of: async () => ({ rows: [] }), offered: async () => [] }, Say, Refuse }) => {
  const as = async work => { try { return await work(); } catch (e) { if (e instanceof Say || e instanceof Refuse || (e && e.status && e.status < 500)) refuse(e.message); throw e; } };
  // the one of these a name means: the one called just so, else the only one whose name holds the words
  function meant(all, asked, none) {
    const want = low(String(asked ?? '').replace(/^@/, '')); if (!want) refuse(none); const just = all.filter(x => low(x.handle) === want || low(x.name) === want), hit = just.length ? just : all.filter(x => fits(want, x.name, x.handle, x.also));
    if (hit.length === 1) return hit[0]; if (!hit.length) refuse(none);
    return refuse(Sx('SayFitsSayWhich3fnr', "{} fits {}: {}. Say which", one(asked, 80), hit.length, hit.slice(0, MOST.named).map(x => x.name + ' (@' + x.handle + ')').join(', ') + (hit.length > MOST.named ? '…' : '')));
  }
  // the projects a member is in, and the people in them
  const theirs = async me => (await spaces.told(me)).filter(t => t.opens !== false && !t.archived);
  const projectOf = async (me, asked) => meant(await theirs(me), asked, Sx('SayNoSpaceOfYoursIsCalled4hlc', "No {space} of yours is called {}", one(asked, 80) || '?'));
  async function peopleOf(me) {
    const p = await spaces.now(), ids = new Set([N(me.id)]); for (const t of await theirs(me)) for (const id of spaces.everyone(p, N(t.id)).keys()) ids.add(N(id));
    return (await mench.entities(q, { id: [...ids] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`)).map(u => ({ id: N(u.id), handle: u.handle, name: u.name }));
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
  const at = tag => ({ said: '', address: '/' + tag });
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
  // who reads what is kept: the project that is named, which they have to be in, else whoever the thing is known to
  const readsOf = async (me, asked, of) => (given(asked) ? (low(asked) === 'me' ? me.handle : (await projectOf(me, asked)).handle) : of.reads);

  return require('../skills').actions([
    { key: 'write_task', is: 'WriteATaskOnceApproved', kind: 'tasks', changes: true, soon: true, takes: ['title', 'details?', 'due?', 'for?', 'space?'],
      plan: async (client, g, { me }) => {
        const title = one(inert(g.title), MOST.title), details = many(g.details, 4000), due = given(g.due) ? dayOf(g.due) : ''; if (title.length < 3) refuse(Sx('SayGiveTheTaskATitle', "Give the {task} a title")); if (given(g.due) && !due) refuse(Sx('SaySayTheDayAs202612260paq', "Say the day as 2026-12-26"));
        const p = given(g.space) ? await projectOf(me, g.space) : null, who = await givenTo(me, g.for), said = await names('DueDate');
        const text = [title, ...(details ? [details] : []), '', ...(p ? ['@' + p.handle] : []), ...who.map(u => '+@' + u.handle), ...(due ? ['@' + (said.duedate || 'DueDate') + ' ' + due] : [])].join('\n');
        return { on: p ? p.name : '', with: { text, ...(p ? { space: p.handle } : { private: true, mine: !who.length }) }, says: Sx('SayWriteTheTask8vgk', "Write the {task} {}", title),
          shows: [{ path: p ? p.name : '', what: 'change', lines: plus([title, ...details.split('\n').filter(l => l.trim()), who.length ? Sx('SayGivenTo7td7', "Given to {}", who.map(u => u.name).join(', ')) : '', due ? Sx('SayDue7p0u', "Due {}", due) : '']) }] };
      },
      run: async (client, w, { me, site }) => at((await as(() => doors.task(site, me, w))).hashtag) },

    { key: 'change_task', is: 'ChangeATaskOnceApproved', kind: 'tasks', changes: true, soon: true, takes: ['task', 'state?', 'for?', 'due?', 'comment?'],
      plan: async (client, g, { me, site }) => {
        const t = await taskOf(me, site, g.task), state = given(g.state) ? STATES[low(g.state)] : '', due = given(g.due) ? dayOf(g.due) : '', who = given(g.for) ? await givenTo(me, g.for) : null, comment = many(g.comment, 4000);
        if (given(g.state) && !state) refuse(Sx('SayChoosePendingWorkingFinishedOrCancelled2lfc', "Choose {Pending}, {Working}, {Finished} or {Cancelled}")); if (given(g.due) && !due) refuse(Sx('SaySayTheDayAs202612260paq', "Say the day as 2026-12-26"));
        if (!state && !due && !who && !comment) refuse(Sx('SaySayWhatToChangeOfTheTask', "Say what to change of the {task}")); const was = dayOf((t.due && t.due.date) || t.due), lines = [];
        if (state) lines.push('-' + t.state, '+' + state); if (due) lines.push(...(was ? ['-' + Sx('SayDue7p0u', "Due {}", was)] : []), '+' + Sx('SayDue7p0u', "Due {}", due)); if (who) lines.push(...((t.people || []).length ? ['-' + t.people.map(p => p.name || p.handle).join(', ')] : []), '+' + who.map(u => u.name).join(', ')); lines.push(...plus(comment.split('\n').filter(l => l.trim())));
        return { on: t.title, with: { task: t.hashtag, state, due, people: who ? who.map(u => u.handle) : undefined, comment }, says: Sx('SayChangeTheTask1zec', "Change the {task} {}", one(t.title, 140)), shows: [{ path: t.title, what: 'change', lines }] };
      },
      run: async (client, w, { me, site }) => as(async () => {
        if (w.people) await doors.assign(site, me, { task: w.task, people: w.people }); if (w.due) await doors.edit(site, me, { task: w.task, due: w.due }); if (w.comment) await doors.comment(site, me, { task: w.task, text: w.comment });
        if (w.state) { const r = await doors.state(site, me, { task: w.task, state: w.state }); if (r && r.ok === false) refuse(r.error || Sx('SayTheTaskWasNotChanged', "The {task} was not changed")); } return at(w.task); }) },

    { key: 'write_message', is: 'WriteAMessageOnceApproved', kind: 'messages', changes: true, soon: true, takes: ['to', 'words'],
      plan: async (client, g, { me }) => {
        const said = many(g.words, MOST.words); if (!said.trim()) refuse(Sx('SayWriteWhatTheMessageSays', "Write what the {message} says")); const all = await peopleOf(me), mine = await theirs(me), want = list(g.to), to = [];
        for (const w of want) { const p = mine.find(t => low(t.handle) === low(w.replace(/^@/, '')) || low(t.name) === low(w)); to.push(p || personOf(all, w)); }
        const others = to.filter(x => N(x.id) !== N(me.id)); if (!others.length) refuse(Sx('SayChooseWhoTheMessageIsFor', "Choose who the {message} is for"));
        const who = others.map(x => x.name).join(', '); return { on: who, with: { to: others.map(x => x.handle), text: said }, says: Sx('SaySendThisMessageTo9lvk', "Send this {message} to {}", who), shows: [{ path: who, what: 'change', lines: plus(said.split('\n')) }] };
      },
      run: async (client, w, { me, site }) => { const r = await as(() => doors.message(site, me, w)); return at(r.hashtag); } },

    { key: 'add_lead', is: 'AddALeadOnceApproved', kind: 'Leads', changes: true, soon: true, takes: ['would_be', 'name?', 'place?', 'link?', 'email?', 'phone?', 'details?', 'next_step?', 'space?'],
      plan: async (client, g, { me }) => {
        const kind = LEADS[low(g.would_be).replace(/\s+/g, '')]; if (!kind) refuse(Sx('SaySayWhatTheyWouldBeTeammateHomeownerOrGuest9j9h', "Say what they would be: teammate, homeowner or {guest}")); const p = given(g.space) ? await projectOf(me, g.space) : null;
        const values = Object.fromEntries(Object.entries({ name: one(g.name, 120), place: one(g.place, 200), link: one(g.link, 1000), email: one(g.email, 200), phone: one(g.phone, 60), details: many(g.details, 4000), next: dayOf(g.next_step) }).filter(([, v]) => v)); if (!['name', 'place', 'link', 'email', 'phone'].some(k => values[k])) refuse(Sx('SayWriteTheirNameOrAWayToReachThem8se3', "Write their name, or a way to reach them"));
        const called = values.name || values.place || values.link || values.email || values.phone; return { on: p ? p.name : '', with: { do: 'add', kind, space: p ? p.handle : '', values }, says: Sx('SayAddTheLead954u', "Add the {lead} {}", one(called, 140)), shows: [{ path: p ? p.name : '', what: 'change', lines: plus(Object.values(values).flatMap(v => String(v).split('\n'))) }] };
      },
      run: async (client, w, { me, site }) => { const r = await as(() => doors.lead(site, me, w)); return { said: r.made ? '' : Sx('SayThatLeadWasThereAlready', "That {lead} was there already"), address: '/' + r.lead }; } },

    { key: 'report', is: 'ReportSomethingOfAHomeOnceApproved', kind: 'fix', also: ['supplyorders'], changes: true, soon: true, takes: ['what', 'home', 'words', 'when?'],
      plan: async (client, g, { me }) => {
        const what = REPORTS[low(g.what)]; if (!what) refuse(Sx('SaySayWhatItIsBrokenOrSupplies63qq', "Say what it is: broken or supplies")); const said = many(g.words, 2000); if (said.trim().length < 3) refuse(Sx('SaySayWhatIsWrongOrWhatIsNeeded5fqk', "Say what is wrong, or what is needed")); const home = await homeOf(me, g.home), later = low(g.when) === 'next_checkout';
        return { on: home.t, with: { what, home: home.h, words: said, later }, says: what === 'fix' ? Sx('SayReportWhatIsBrokenIn7t34', "Report what is broken in {}", home.t) : Sx('SayOrderSuppliesFor9373', "Order supplies for {}", home.t), shows: [{ path: home.t, what: 'change', lines: plus([...said.split('\n').filter(l => l.trim()), later ? Sx('SayByTheNextCheckout', "By the next checkout") : '']) }] };
      },
      run: async (client, w, { me, site }) => { const r = await as(() => doors.report(site, me, w)); return { said: r.to ? Sx('SayItWentTo78up', "It went to {}", r.to.name) : '', address: '/' + r.hashtag }; } },

    { key: 'start_loop', agents: true, is: 'StartALoopOfAnAgentOnceApproved', kind: 'loops', changes: true, takes: ['name', 'when', 'does'],
      plan: async (client, g, { me, agent }) => {
        const name = one(inert(g.name), 120), does = many(g.does, 4000), when = one(g.when, 60), spec = cron.parse(when); if (name.length < 3 || does.length < 3) refuse(Sx('SaySayWhatTheLoopIsCalledAndWhatItDoes', "Say what the {loop} is called and what it does")); if (!spec) refuse(Sx('SaySayWhenItRunsAsFiveFieldsOfCronInUTCSuchAs013f7m', "Say when it runs as five fields of cron, in UTC, such as 0 15 * * *"));
        const said = await names('Loops'); return { on: agent.name, with: { text: loopText({ name, does, when, loops: said.loops || 'Loops', agent: agent.handle, me: me.handle }) }, says: Sx('SayStartTheLoop4v6x', "Start the {loop} {}", name), shows: [{ path: name, what: 'change', lines: plus([...does.split('\n').filter(l => l.trim()), when + ' UTC']) }] };
      },
      run: async (client, w, { me, site }) => at((await as(() => doors.publish(site, me, w))).hashtag) },

    { key: 'change_agent', agents: true, is: 'ChangeAnAgentOnceApproved', kind: 'customagents', changes: true, takes: ['title', 'says', 'uses?', 'skills?'],
      plan: async (client, g, { me, agent }) => {
        const title = one(inert(g.title), 120), says = many(g.says, 6000); if (title.length < 3 || says.length < 3) refuse(Sx('SayGiveItATitleAndSayWhatTheAgentShouldDo6b20', "Give it a title, and say what the {agent} should do"));
        const asked = list(g.uses).map(u => { const [h, ...rest] = u.replace(/^@/, '').split(/[\s:]+/); return { handle: h, says: rest.join(' ') }; }), tags = list(g.skills).map(t => t.replace(/^#/, '').split(/[\s:]+/)[0]);
        const uses = asked.length ? await mench.entities(q, { named: asked.map(u => u.handle) }, 'handle') : [], skills = tags.length ? await mench.intents(q, { named: tags }, 'hashtag') : [], gone = [...asked.filter(u => !uses.some(x => low(x.handle) === low(u.handle))).map(u => '@' + u.handle), ...tags.filter(t => !skills.some(x => low(x.hashtag) === low(t))).map(t => '#' + t)]; if (gone.length) refuse(Sx('SayIsNotOnMench040a', "{} is not on {Mench}", gone[0]));
        const said = await names('Skill'), its = uses.map(u => ({ handle: u.handle, says: (asked.find(x => low(x.handle) === low(u.handle)) || {}).says || '' }));
        return { on: agent.name, with: { text: agentText({ title, says, kind: said.skill || 'Skills', agent: agent.handle, uses: its, skills: skills.map(s => s.hashtag), me: me.handle }) }, says: Sx('SayGiveThisForYou8y1d', "Give {} this for you: {}", agent.name, title), shows: [{ path: agent.name, what: 'change', lines: plus([title, ...says.split('\n').filter(l => l.trim()), ...its.map(u => '@' + u.handle + (u.says ? ' ' + u.says : '')), ...skills.map(s => '#' + s.hashtag)]) }] };
      },
      run: async (client, w, { me, site }) => at((await as(() => doors.publish(site, me, w))).hashtag) },

    { key: 'begin_work', agents: true, is: 'BeginWorkThatTakesDaysOnceApproved', kind: 'tasks', changes: true, takes: ['title', 'details?', 'steps', 'follow_up?', 'space?'],
      plan: async (client, g, { me, agent }) => {
        const title = one(inert(g.title), MOST.title), details = many(g.details, 4000), p = given(g.space) ? await projectOf(me, g.space) : null, rows = (Array.isArray(g.steps) ? g.steps : []).filter(x => x && typeof x === 'object' && one(x.title)), follow = one(g.follow_up, 60), all = await peopleOf(me), steps = [];
        if (title.length < 3) refuse(Sx('SayGiveTheTaskATitle', "Give the {task} a title")); if (rows.length < 2 || rows.length > MOST.steps) refuse(Sx('SaySplitItInto2ToTasks7pjb', "Split it into 2 to {} {tasks}", MOST.steps)); if (follow && !cron.parse(follow)) refuse(Sx('SaySayWhenItRunsAsFiveFieldsOfCronInUTCSuchAs013f7m', "Say when it runs as five fields of cron, in UTC, such as 0 15 * * *"));
        for (const [i, s] of rows.entries()) { const due = given(s.due) ? dayOf(s.due) : '', who = given(s.for) ? await whoever(me, all, s.for) : null; if (given(s.due) && !due) refuse(Sx('SaySayTheDayAs202612260paq', "Say the day as 2026-12-26"));
          steps.push({ title: one(inert(s.title), MOST.title), details: many(s.details, 4000), who: who ? who.handle : '', due, after: [...new Set((Array.isArray(s.after) ? s.after : given(s.after) ? [s.after] : []).map(n => N(n) - 1).filter(k => Number.isInteger(k) && k >= 0 && k < rows.length && k !== i))], called: who ? who.name : '' }); }
        const asks = follow ? Sx('SayLookAtHowEachTaskOfThisWorkStandsAndBeginWit3xb6', "Look at how each {task} of this work stands, and begin with what changed since you last looked. Remind whoever is late, in one short friendly {message} each, and nobody twice on one day. Where something stands still, say who could take it over. Tell me in three lines at the most what was done, what is late and what I have to decide. Where nothing changed, say so in one line.") : '';
        return { on: p ? p.name : '', with: { title, details, agent: agent.handle, space: p ? p.handle : '', steps: steps.map(({ called, ...s }) => s), follow, asks }, says: Sx('SayBeginTheWork847l', "Begin the work {}", title),
          shows: [{ path: title, what: 'change', lines: plus([...details.split('\n').filter(l => l.trim()), ...steps.flatMap((s, i) => [(i + 1) + '. ' + [s.title, s.called || Sx('SayForNobodyYet5v7c', "for nobody yet"), s.due ? Sx('SayDue7p0u', "Due {}", s.due) : '', s.after.length ? Sx('SayAfter5eut', "after {}", s.after.map(a => a + 1).join(', ')) : ''].filter(Boolean).join(' · '), ...s.details.split('\n').filter(l => l.trim()).map(l => '   ' + l)]),
            ...(follow ? [Sx('SayUntilItIsDoneLooksAtUTCHowItStands75hp', "Until it is done, {} looks at {} UTC how it stands:", agent.name, follow), '   ' + asks] : [])]) }] };
      },
      run: async (client, w, { me, site }) => at((await as(() => doors.work(site, me, w))).hashtag) },

    { key: 'keep_known', agents: true, is: 'KeepWhatIsLearnedOnceApproved', kind: 'customagents', changes: true, takes: ['about', 'title', 'says?', 'space?'],
      plan: async (client, g, { me }) => {
        const title = one(inert(g.title), 160), says = many(g.says, 3000); if (title.length < 3) refuse(Sx('SaySayInOneLineWhatWasLearned', "Say in one line what was learned")); if (!given(g.about)) refuse(Sx('SaySayWhatItIsAbout', "Say what it is about")); const of = await subjectOf(me, g.about), reads = await readsOf(me, g.space, of);
        return { on: of.name, with: { text: aboutText({ title, says, refs: [of.handle], reads }) }, says: Sx('SayKeepThisAt1jt2', "Keep this at {}: {}", of.name, title), shows: [{ path: of.name, what: 'change', lines: plus([title, ...says.split('\n').filter(l => l.trim()), Sx('SayReadBy8z9h', "Read by @{}", reads)]) }] };
      },
      run: async (client, w, { me, site }) => at((await as(() => doors.publish(site, me, w))).hashtag) },

    { key: 'write_goal', agents: true, is: 'WriteAGoalOnceApproved', kind: 'customagents', changes: true, takes: ['title', 'results', 'about?', 'due?', 'for?', 'space?'],
      plan: async (client, g, { me }) => {
        const title = one(inert(g.title), 160), about = many(g.about, 2000), due = given(g.due) ? dayOf(g.due) : '', results = (Array.isArray(g.results) ? g.results : []).filter(r => r && typeof r === 'object' && one(r.name)).map(r => ({ name: one(inert(r.name), 160), from: one(r.from, 20), to: one(r.to, 20), unit: one(r.unit, 20) }));
        if (title.length < 3) refuse(Sx('SaySayWhatTheGoalIs', "Say what the {goal} is")); if (given(g.due) && !due) refuse(Sx('SaySayTheDayAs202612260paq', "Say the day as 2026-12-26")); if (!results.length) refuse(Sx('SaySayAtLeastOneThingThatIsToBeReachedWithItsNu0j0j', "Say at least one thing that is to be reached, with its number"));
        const of = await subjectOf(me, g.for), p = of.space ? of : given(g.space) ? await projectOf(me, g.space) : null;
        return { on: of.name, with: { do: 'add', title, about, due, results, of: of.space ? '' : of.handle, space: p ? p.handle : '', who: me.handle }, says: Sx('SaySetTheGoal3p1j', "Set the {goal} {}", title), shows: [{ path: of.name, what: 'change', lines: plus([title, ...about.split('\n').filter(l => l.trim()), ...results.map(r => r.name + (r.to ? ': ' + [r.from, r.to].filter(Boolean).join(' → ') + (r.unit ? ' ' + r.unit : '') : '')), due ? Sx('SayDue7p0u', "Due {}", due) : '']) }] };
      },
      run: async (client, w, { me, site }) => at((await as(() => doors.goal(site, me, w))).tag) },

    { key: 'write_guide', agents: true, is: 'WriteARuleOrASkillOnceApproved', kind: 'customagents', changes: true, takes: ['what', 'title', 'says', 'for?', 'space?'],
      plan: async (client, g, { me }) => {
        const what = Object.hasOwn(GUIDES, low(g.what)) ? low(g.what) : '', title = one(inert(g.title), 160), says = many(g.says, 6000); if (!what) refuse(Sx('SaySayWhatItIsARuleOrASkill9om1', "Say what it is: {a rule} or {a skill}")); if (title.length < 3) refuse(Sx('SayGiveItATitle', "Give it a title")); const of = await subjectOf(me, g.for), reads = await readsOf(me, g.space, of), kind = GUIDES[what], said = await names(kind);
        if (of.space && !of.runs) refuse(Sx('SayOnlyWhoeverRunsSaysWhatHoldsThere1s6l', "Only whoever runs {} says what holds there", of.name));
        return { on: of.name, with: { text: aboutText({ title, says, refs: [said[low(kind)] || kind, of.handle], reads }) }, says: what === 'rule' ? Sx('SaySetARuleFor55ok', "Set {a rule} for {}: {}", of.name, title) : Sx('SayWriteASkillFor11si', "Write {a skill} for {}: {}", of.name, title), shows: [{ path: of.name, what: 'change', lines: plus([title, ...says.split('\n').filter(l => l.trim())]) }] };
      },
      run: async (client, w, { me, site }) => at((await as(() => doors.publish(site, me, w))).hashtag) },

    { key: 'adopt', agents: true, is: 'TakeOnWhatOthersShareOnceApproved', kind: 'customagents', changes: true, takes: ['what', 'for?'],
      plan: async (client, g, { me }) => {
        const typed = one(g.what, 120), of = await subjectOf(me, g.for), mine = low(of.handle) === low(me.handle); if (!mine && !(of.space && of.runs)) refuse(Sx('SayItIsTakenOnByYouOrForASpaceYouRun3x4a', "It is taken on by you, or for {a space} you run")); const [agent] = typed.startsWith('#') ? [] : (await agents.named(me, typed)).filter(a => low(a.handle) === low(typed.replace(/^@/, '')) || low(a.name) === low(typed));
        const [part] = agent ? [] : await mench.intents(q, { named: typed.replace(/^#/, '') }, 'p.id, p.hashtag, p.version'); if (!agent && !part) refuse(Sx('SayIsNotOnMench040a', "{} is not on {Mench}", typed || '?')); const called = agent ? agent.name || agent.handle : '#' + part.hashtag;
        return { on: of.name, with: agent ? { agent: agent.handle, for: mine ? '' : of.handle } : { part: part.hashtag, version: N(part.version), for: mine ? '' : of.handle }, says: Sx('SayAdoptFor43hw', "Adopt {} for {}", called, mine ? Sx('SayYourself60d3', "yourself") : of.name), shows: [{ path: of.name, what: 'change', lines: plus([called]) }] };
      },
      run: async (client, w, { me, site }) => { if (w.agent) { await as(() => doors.adopt(site, me, { do: 'adopt', agent: w.agent, for: w.for, on: true })); return { said: '', address: '/@' + w.agent }; } const r = await as(() => doors.take(site, me, { part: w.part, for: w.for, version: w.version, on: true })); return at(r && r.loop ? r.loop : w.part); } },

    // another agent, asked within this answer: told what it is for, it looks into what its own intents name and says what it found (`consult`, apps/3467924.js). It changes nothing, so nothing waits for a yes
    { key: 'ask_agent', agents: true, asks: true, is: 'AskAnotherAgent', kind: 'customagents', takes: ['agent', 'question'], run: async (client, g) => {
      const who = one(g.agent, 120).replace(/^@/, ''), what = String(g.question ?? '').trim().slice(0, 4000); if (!who || !what) refuse(Sx('SaySayWhichAgentAndWhatYouAskIt8hfk', "Say which {agent}, and what you ask it")); return client.consult(who, what); } }
  ]);
};
const given = v => v !== undefined && v !== null && String(v).trim() !== '';
Object.assign(module.exports, { loopText, agentText, aboutText });
