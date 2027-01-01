// What an AI model may propose to change on Mench itself, as the member who asks it. What Mench is, in full: https://mench.com/about
'use strict';
/* A model that answers a member writes nothing here by itself. What it would change is kept as a proposal, said on its answer line by line, and carried out once that member presses yes (apps/5699954.js). Then it goes through the
   function the member's own press goes through, and is held by its rules: who may write there, how often, how much.

     tasks         a new task, and what is changed of one there is: its state, who it is given to, when it is due, a comment
     a message     to somebody they share a project with, or to the group of one
     a lead        somebody they would like to win
     a report      of a home they look after: something is broken there, or runs out. It is written with the form of Request Fix or Order Supply, and goes to whoever takes care of that home
     of an agent   (apps/7694826.js) what it should know and work with from now on, for this member alone; and a loop, in which it does something for them again and again

     another agent asked within the answer: the one thing here that changes nothing, and is done at once

   Whoever is named, is named as a person names them, and has to be somebody the member shares a project with. Words a model wrote reference nobody (`inert`). Each action is told by a skill of its own on Mench (`is`: the hashtag it was
   born with), as every other. `kind`: the app it belongs to, by the handle it was born with; `agents`: an agent alone may do it, whatever app that is of; `soon`: an agent may do it without a press, where its member said so
   (apps/7694826.goes.js): what is easily taken back, and no other */
const mench = require('../interactions'), spaces = require('../spaces'), cron = require('./3904406.cron');
const Sx = require('../say');
const { PmsError } = require('./43017');
const { inert } = require('./7663199');
const MOST = require('../numbers')({ named: 'NamesOfferedToAModel', title: 'CharactersInTheTitleOfAnAnswer', words: 'CharactersInAMessage' });
const N = Number, low = s => String(s ?? '').trim().toLowerCase();
const refuse = say => { throw new PmsError(say, { kind: 'asked' }); };
const one = (v, most = 300) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most), many = (v, most) => inert(String(v ?? '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, most));
const words = v => String(v ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean), fits = (asked, ...said) => { const hay = ' ' + words(said.filter(Boolean).join(' ')).join(' '); return words(asked).every(w => hay.includes(' ' + w)); };
const dayOf = v => { const [d] = /^\d{4}-\d{2}-\d{2}/.exec(String(v ?? '').trim()) || ['']; return d && !isNaN(Date.parse(d)) ? d : ''; }, list = v => (Array.isArray(v) ? v : String(v ?? '').split(/[,;\n]+|\s+and\s+/i)).map(x => one(x, 120)).filter(Boolean);
const STATES = { pending: 'Pending', working: 'Working', finished: 'Finished', done: 'Finished', cancelled: 'Cancelled', canceled: 'Cancelled' }, LEADS = { teammate: 'TeamUsers', homeowner: 'HomeOwners', guest: 'Guests' }, REPORTS = { broken: 'fix', fix: 'fix', supplies: 'supplyorders', supply: 'supplyorders' };
const plus = (lines, sign = '+') => lines.filter(Boolean).map(l => sign + l);
/** The words of a loop, as its member's own intent has them. Pure @param {{ name: string, does: string, when: string, loops: string, agent?: string, me: string }} x */
const loopText = x => [one(inert(x.name), 120), '', x.does, '', '@' + x.loops + ' ' + x.when, ...(x.agent ? ['@' + x.agent] : []), ';@' + x.me].join('\n');
/** The words an agent is given for one member: how it should work, what it works with and what for, and the skills it has. Pure
    @param {{ title: string, says: string, kind: string, agent: string, uses: { handle: string, says: string }[], skills: string[], me: string }} x */
const agentText = x => [one(inert(x.title), 120), '', x.says, ...(x.uses.length || x.skills.length ? [''] : []), ...x.uses.map(u => '@' + u.handle + (u.says ? ' ' + one(inert(u.says), 160) : '')), ...x.skills.map(h => '#' + h), '', '@' + x.kind, '@' + x.agent, ';@' + x.me].join('\n');

/* q                    asks the database
   doors                what a member's own press calls: { task, state, assign, edit, comment, message, lead, report, publish }, each (site, me, body)
   tasks                the tasks of a member, as their page lists them: list(site, me)
   names(...borns)      the handles these go by today, by the ones they were born with: { born in small letters: handle }
   homes                the homes a member may report something of: of(me) (apps/3900242.homes.js)
   Say, Refuse          what those functions throw where they do not do it: said to the model, and on the proposal once it was approved */
module.exports = ({ q, doors, tasks, names, homes = { of: async () => ({ rows: [] }) }, Say, Refuse }) => {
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
  const givenTo = async (me, asked) => { const want = list(asked); if (!want.length) return []; const all = await peopleOf(me), out = []; for (const w of want) { const u = personOf(all, w); if (!out.includes(u)) out.push(u); } return out; };
  const taskOf = async (me, site, asked) => { const want = low(String(asked ?? '').replace(/^.*[/#]/, '')), all = (await tasks.list(site, me)).tasks || [], t = all.find(x => low(x.hashtag) === want) || (l => (l.length === 1 ? l[0] : null))(all.filter(x => !x.archived && !x.done && low(x.title) === low(asked)));
    return t || refuse(Sx('SayNoTaskOfYoursIsAt7x20', "No {task} of yours is at {}", one(asked, 80) || '?')); };
  // the home of theirs that a name means, by its own or by the name of any listing it is rented as
  async function homeOf(me, asked) {
    const got = await homes.of(me); if (!got) refuse(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    return meant(got.rows.map(x => ({ handle: x.h, name: x.t, also: [x.parent, x.city, ...(x.all || []).map(y => y.t)].filter(Boolean).join(' '), home: x })), asked, Sx('SayNoHomeOfYoursIsCalled31yf', "No home of yours is called {}", one(asked, 80) || '?')).home;
  }
  const at = tag => ({ said: '', address: '/' + tag });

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

    // another agent, asked within this answer: told what it is for, it looks into what its own intents name and says what it found (`consult`, apps/3467924.js). It changes nothing, so nothing waits for a yes
    { key: 'ask_agent', agents: true, asks: true, is: 'AskAnotherAgent', kind: 'customagents', takes: ['agent', 'question'], run: async (client, g) => {
      const who = one(g.agent, 120).replace(/^@/, ''), what = String(g.question ?? '').trim().slice(0, 4000); if (!who || !what) refuse(Sx('SaySayWhichAgentAndWhatYouAskIt8hfk', "Say which {agent}, and what you ask it")); return client.consult(who, what); } }
  ]);
};
const given = v => v !== undefined && v !== null && String(v).trim() !== '';
Object.assign(module.exports, { loopText, agentText });
