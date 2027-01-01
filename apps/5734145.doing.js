// App 5734145 on mench.com: Projects (@projects). What an AI model may propose there: who is in a project, where it stands, and a new one. What Mench is, in full: https://mench.com/about
'use strict';
/* A model that answers a member puts nobody into a project by itself, and moves none. It says what it would do, line by line, with what follows from it: who opens what they did not before, and who no longer does. That member presses
   yes (apps/5699954.js), and then it goes through the function their own press in Projects goes through (`act`, apps/5734145.js), by its rules:

     who is in a project   put in as a member or as an administrator, made the one or the other, or taken out
     where it stands       under another project, or at the top
     a new one             its name, the project it goes under, what it is for, and who is in it from the start

   It is proposed of a project this member runs, and of no other: a model is told so before anything stands on an answer. Whoever is put in has an account: somebody they share a project with, by name, or anybody by their handle. Where
   they are in a project under that one already, that stays as it is. None of it is done by an agent without a press (`soon`, apps/5699954.doing.js) */
const mench = require('../interactions'), spaces = require('../spaces'), { refuse, low, one, list, carried } = require('./5699954.named');
const Sx = require('../say');
const { holds, refused } = require('../rights'), { inert } = require('./7663199');
const MOST = require('../numbers')({ name: 'CharactersInTheNameOfASpace', about: 'CharactersInADescription', named: 'NamesOfferedToAModel' });
const N = Number, given = v => v !== undefined && v !== null && String(v).trim() !== '', TOP = new Set(['top', 'none', 'the top']);

/* q               asks the database
   named           what a name means to this member (apps/5699954.named.js)
   act             what their own press in Projects calls: act(site, me, { do, … })
   isMember(id)    whether that entity is somebody with an account
   Say, Refuse     what that function throws where it does not do it */
module.exports = ({ q, named, act, isMember, Say, Refuse }) => {
  const as = carried(Say, Refuse);
  // a project this member runs, as the shape of all projects has it: { id, handle, name, people: Map(id → role), up, kids, closed }
  async function run(me, asked) { const t = await named.projectOf(me, asked); if (!(await spaces.of(me)).runs.has(N(t.id))) refuse(Sx('SayOnlyAnAdministratorOfDoesThat0lpt', "Only {an administrator} of {} does that", t.name)); return { ...spaces.held().byId.get(N(t.id)), name: t.name }; }
  // the people of these names: of the projects of this member, or anybody with an account who is called just so
  async function folk(me, asked) {
    const want = list(asked); if (!want.length) return []; const all = await named.peopleOf(me), out = new Map();
    for (const w of want) {
      const h = low(w.replace(/^@/, '')), just = h === 'me' ? all.filter(u => u.id === N(me.id)) : all.filter(u => low(u.handle) === h || low(u.name) === h), [u] = just.length || !/^[a-z0-9_.]{1,80}$/.test(h) ? [] : await mench.entities(q, { named: h }, `id, handle, coalesce(nullif(name, ''), handle) AS name`);
      const who = just.length === 1 ? just[0] : u && (await isMember(N(u.id))) ? { id: N(u.id), handle: u.handle, name: u.name } : named.personOf(all, w); out.set(who.id, who);
    }
    return [...out.values()];
  }
  const names = async ids => (await mench.entities(q, { id: [...ids].slice(0, MOST.named) }, `coalesce(nullif(name, ''), handle) AS name`)).map(u => u.name).join(', ') + (ids.size > MOST.named ? ' ' + Sx('SayAndMore9k2r', "and {} more", ids.size - MOST.named) : '');
  const called = (u, role) => u.name + ' (@' + u.handle + ')' + (role === 'admin' ? ', ' + Sx('SayAdministrator2hh0', "{administrator}") : role ? ', ' + Sx('SayMember1l2l', "{member}") : '');
  // everybody who opens a project: who is in it, and who is in one above it, as far up as it is open to them
  const openTo = (p, id) => new Set([...p.byId.get(id).people.keys(), ...spaces.over(p, id).keys()]);

  return require('../skills').actions([
    { key: 'change_project_people', is: 'ChangeWhoIsInAProjectOnceApproved', takes: ['space', 'members?', 'administrators?', 'out?'],
      plan: async (client, g, { me }) => {
        const t = await run(me, g.space), p = spaces.held(), runs = await folk(me, g.administrators), joins = (await folk(me, g.members)).filter(u => !runs.some(x => x.id === u.id)), out = (await folk(me, g.out)).filter(u => ![...runs, ...joins].some(x => x.id === u.id)), was = u => t.people.get(u.id) || '', opens = openTo(p, t.id), lines = [], steps = [], more = new Set();
        for (const [who, role] of [...runs.map(u => [u, 'admin']), ...joins.map(u => [u, 'member'])]) { const had = was(who); if (had === role) continue; if (had) lines.push('-' + called(who, had)); else if (!opens.has(who.id)) more.add(who.id); lines.push('+' + called(who, role)); steps.push({ do: had ? 'role' : 'add', member: who.handle, role }); }
        for (const who of out) { if (!was(who)) refuse(Sx('SayIsNotIn51gb', "{} is not in {}", who.name, t.name)); lines.push('-' + called(who, was(who))); steps.push({ do: 'remove', member: who.handle }); }
        if (!steps.length) refuse(Sx('SayNobodyWouldBeInWhoIsNotAlready6m4c', "Nobody would be in {} who is not already", t.name));
        // somebody has to run it: an administrator of its own, or whoever runs the one above it
        const left = new Map(t.people); for (const u of out) left.delete(u.id); for (const u of joins) left.set(u.id, 'member'); for (const u of runs) left.set(u.id, 'admin');
        if (![...left.values()].includes('admin') && !(t.up && !t.closed && spaces.runners(p, t.up, false).size)) refuse(Sx('SayMakeSomebodyElseAnAdministratorFirstSomebody06ik', "Make somebody else {an administrator} first: somebody has to run {}", t.name));
        const under = spaces.under(p, t.id).length, over = spaces.over(p, t.id);
        if (more.size) { const they = await names(more); lines.push(!under ? Sx('SayWillSeeWhatIsKeptToIt2mv3', "{} will see what is kept to it", they) : under === 1 ? Sx('SayWillSeeWhatIsKeptToItAndToTheSpaceUnderIt4ap5', "{} will see what is kept to it, and to the {space} under it", they) : Sx('SayWillSeeWhatIsKeptToItAndToTheSpacesUnderIt56bu', "{} will see what is kept to it, and to the {} {spaces} under it", they, under)); }
        for (const u of out) if (over.has(u.id)) lines.push(Sx('SayStillSeesItThrough34w1', "{} still sees it, through {}", u.name, p.byId.get(over.get(u.id)).name)); else if (spaces.placed(p, t.id, u.id).length) lines.push(Sx('SayStaysIn0zy9', "{} stays in {}", u.name, spaces.placed(p, t.id, u.id).map(x => p.byId.get(x.id).name).join(', ')));
        return { on: t.name, with: { space: t.handle, steps }, says: Sx('SayChangeWhoIsIn4ygl', "Change who is in {}", t.name), shows: [{ path: t.name, what: 'change', lines }] };
      },
      // whoever is to run it comes first and whoever leaves it last, so that somebody runs it at every moment
      run: async (client, w, { me, site }) => as(async () => { for (const s of w.steps || []) await act(site, me, { ...s, space: w.space, below: 'keep', confirmed: true }); return { said: '', address: '/@' + w.space }; }) },

    { key: 'move_project', is: 'MoveAProjectOnceApproved', takes: ['space', 'under'],
      plan: async (client, g, { me }) => {
        if (!given(g.under)) refuse(Sx('SaySayWhichSpaceItGoesUnderOrThatItGoesToTheTop6unt', "Say which {space} it goes under, or that it goes to the top"));
        const t = await run(me, g.space), p = spaces.held(), how = await spaces.of(me), from = t.up ? p.byId.get(t.up) : null, to = TOP.has(low(g.under)) ? null : await run(me, g.under);
        if (from && !how.runs.has(from.id)) refuse(Sx('SayIsUnderOnlyWhoRunsTakesItOut2ql0', "{} is under {}. Only who runs {} takes it out", t.name, from.name, from.name));
        if ((to ? to.id : 0) === (t.up || 0)) refuse(to ? Sx('SayIsUnderAlready7bk8', "{} is under {} already", t.name, to.name) : Sx('SayIsAtTheTopAlready4xqq', "{} is at the top already", t.name)); if (to && (to.id === t.id || spaces.above(p, to.id).includes(t.id))) refuse(Sx('SayASpaceDoesNotGoUnderItselfOrASpaceUnderIt', "{A space} does not go under itself or {a space} under it"));
        if (to && spaces.level(p, to.id) + spaces.height(p, t.id) > spaces.DEEPEST) refuse(Sx('SaySpacesGoLevelsDeepAtMost3eta', "{Spaces} go {} levels deep at most", spaces.DEEPEST)); if (!to && ![...t.people.values()].includes('admin')) refuse(Sx('SayGiveAnAdministratorFirstNobodyWouldRunItAtTh3low', "Give {} {an administrator} first: nobody would run it at the top", t.name));
        const was = openTo(p, t.id), is = new Set([...t.people.keys(), ...(to && !t.closed ? openTo(p, to.id) : [])]), more = new Set([...is].filter(x => !was.has(x))), fewer = new Set([...was].filter(x => !is.has(x))), place = x => (x ? Sx('SayUnder7zwi', "Under {}", x.name) : Sx('SayAtTheTop', "At the top"));
        return { on: t.name, with: { space: t.handle, under: to ? to.handle : '' }, says: to ? Sx('SayMoveUnder05ox', "Move {} under {}", t.name, to.name) : Sx('SayMoveToTheTop33kl', "Move {} to the top", t.name),
          shows: [{ path: t.name, what: 'change', lines: ['-' + place(from), '+' + place(to), ...(more.size ? [Sx('SayWillSeeIt9my0', "{} will see it", await names(more))] : []), ...(fewer.size ? [Sx('SayWillNotSeeItAnyMore3k3v', "{} will not see it any more", await names(fewer))] : [])] }] };
      },
      run: async (client, w, { me, site }) => as(async () => { await act(site, me, { do: 'move', space: w.space, under: w.under, confirmed: true }); return { said: '', address: '/@' + w.space }; }) },

    { key: 'start_project', is: 'StartAProjectOnceApproved', takes: ['name', 'under?', 'about?', 'members?', 'administrators?'],
      plan: async (client, g, { me }) => {
        if (!(await holds(me, 'MayStartSpaces'))) refuse(refused()); const name = one(inert(g.name), MOST.name), about = inert(one(g.about, MOST.about)); if (name.length < 2) refuse(Sx('SayGiveTheSpaceAName', "Give the {space} a name"));
        const there = (await named.theirs(me)).find(t => low(t.name) === low(name)); if (there) refuse(Sx('SayIsThereAlready7ijj', "{} is there already: @{}", there.name, there.handle));
        const up = given(g.under) && !TOP.has(low(g.under)) ? await run(me, g.under) : null, p = spaces.held(); if (up && spaces.level(p, up.id) >= spaces.DEEPEST) refuse(Sx('SaySpacesGoLevelsDeepAtMost3eta', "{Spaces} go {} levels deep at most", spaces.DEEPEST));
        const runs = (await folk(me, g.administrators)).filter(u => u.id !== N(me.id)), joins = (await folk(me, g.members)).filter(u => u.id !== N(me.id) && !runs.some(x => x.id === u.id)), from = up ? new Set([...openTo(p, up.id)].filter(x => x !== N(me.id) && ![...runs, ...joins].some(u => u.id === x))) : new Set();
        return { on: name, with: { name, under: up ? up.handle : '', about, people: [...runs.map(u => ({ member: u.handle, role: 'admin' })), ...joins.map(u => ({ member: u.handle, role: 'member' }))] }, says: Sx('SayStartTheSpace6ya4', "Start the {space} {}", name),
          shows: [{ path: name, what: 'change', lines: [name, up ? Sx('SayUnder7zwi', "Under {}", up.name) : '', about, Sx('SayYouRunIt', "You run it"), ...runs.map(u => called(u, 'admin')), ...joins.map(u => called(u, 'member'))].filter(Boolean).map(l => '+' + l).concat(from.size ? [Sx('SayWillSeeIt9my0', "{} will see it", await names(from))] : []) }] };
      },
      run: async (client, w, { me, site }) => as(async () => { const r = await act(site, me, { do: 'new', name: w.name, under: w.under, bio: w.about }); for (const u of w.people || []) await act(site, me, { ...u, do: 'add', space: r.handle, below: 'keep', confirmed: true }); return { said: '', address: '/@' + r.handle }; }) }
  ]);
};
