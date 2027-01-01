// What a member picks from at a step of a form, where the list is their own: their projects, the people in them, their calendars, their reservations. What Mench is, in full: https://mench.com/about
'use strict';
/* For the forms of the apps with code of their own (apps/6016312.trees.js): `from`, by what it is a form of and by the handle the list at a step was born with, gives its rows, { h: what is sent, t: what it is called, about, cover, in }.
   `in`: offered only once one of these was picked at a step before, as the people of the project that pays. `can`: whether a member has anything to fill that form in for; one that is not named here is for every member.
   Each is read from the app itself, which looks at what is sent once more: nothing is allowed here. */
const mench = require('../interactions');
const { titles } = require('../listorder');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
module.exports = ({ q, mench, spacesApp, payroll, inventory, reserve, rebook, calEvents, models, tasks, portfolio }) => {
  const row = (x, more) => ({ h: x.handle, t: x.name || '@' + x.handle, cover: x.cover || undefined, ...more }), sorted = rows => rows.sort((a, b) => titles(a.t, b.t));
  // the same row once, with every place it is offered in
  const joined = rows => { const all = new Map(); for (const r of rows) { const had = all.get(r.h); if (had) had.in.push(...r.in); else all.set(r.h, { ...r, in: [...r.in] }); } return [...all.values()]; };
  const projects = async (me, which = p => !!p) => (await spacesApp.brief(me)).filter(p => !p.archived && which(p)).map(p => row(p));      // (in their own order)
  const people = async me => { const all = new Map(); for (const p of await spacesApp.mine(me)) if (!p.archived) for (const u of p.members) all.set(u.handle, row(u)); return sorted([...all.values()]); };

  // the projects whose payroll they run, and who is in each
  const pays = async me => { const k = await payroll.ids(); return payroll.ready(k) ? (await payroll.theirs(me, k)).filter(x => x.runs) : []; };
  async function paid(me) {
    const all = await pays(me), ids = [...new Set(all.flatMap(x => [...x.people]))], who = new Map((ids.length ? await mench.entities(q, { id: ids }, "id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover") : []).map(u => [Number(u.id), u]));
    return sorted(joined(all.flatMap(x => [...x.people].filter(id => who.has(id)).map(id => row(who.get(id), { in: [x.handle] })))));
  }

  // the homes whose inventory they keep; and those they may check, with what is counted in each, the ones they were asked to check first
  const stock = async me => { const r = await inventory.page(me); return r.homes ? r : { homes: [], people: [] }; }, homes = list => list.map(x => ({ h: x.h, t: x.t, parent: x.up || undefined })), kept = async me => (await stock(me)).homes.filter(x => x.may);
  const toCheck = async me => (await inventory.forms(me)).map(x => ({ h: x.h, t: x.t, about: x.asked ? x.due || Sx('SayAskedOfYou75nc', "asked of you") : undefined }));
  const counted = async me => sorted(joined((await inventory.forms(me)).flatMap(x => x.items.map(i => ({ h: i.h, t: i.name, cover: i.cover, in: [x.h] })))));

  // the listings a reservation can be made on: those a connection of theirs may write to
  const bookable = async me => { const r = await reserve.form(me); return r.listings || []; }, onSale = async me => (await bookable(me)).map(l => ({ h: l.h, t: l.t, parent: l.parent || undefined }));
  const owners = async me => sorted(joined((await bookable(me)).flatMap(l => l.owners.map(o => ({ h: o.h, t: o.name, in: [l.h] })))));

  const chosen = async me => (await models(me)).flatMap(c => [row(c.app), ...c.versions.map(v => row(v))]);      // the AI models they connected, each with its versions
  const open = async me => { const r = await tasks(me); return (r.tasks || []).filter(t => !t.done && t.forMe).map(t => ({ h: t.hashtag, t: t.title || '#' + t.hashtag, about: t.space ? t.space.name : undefined })); };
  const some = f => async me => (await f(me)).length > 0;
  return {
    from: {
      Payroll: { Workspaces: async me => (await pays(me)).map(x => row(x)), Members: paid },
      InventoryItems: { GenieActivated: async me => homes(await kept(me)) },
      InventoryReports: { GenieActivated: async me => homes((await kept(me)).filter(x => x.items.length)), Members: async me => (await stock(me)).people.map(u => row(u)) },
      InventoryReport: { InventoryReports: toCheck, InventoryItems: counted },
      Reservations: { GenieActivated: onSale, HomeOwners: owners }, BlockReasons: { GenieActivated: onSale }, ReservationChanges: { Reservations: me => rebook.mine(me), GenieActivated: onSale },
      Calendar: { PMSCalendars: async me => (await calEvents.open(me)).calendars.map(c => ({ h: c.connection + '|' + c.id, t: c.name })) },
      GenieAI: { Workspaces: me => projects(me, p => p.runs) },
      CustomAgents: { AIModels: chosen },
      Distill: { AIModels: chosen }, ShareResults: { Workspaces: me => projects(me) },
      Tasks: { Workspaces: me => projects(me), Members: people }, TimeTracking: { Tasks: open },
      Workspaces: { Workspaces: me => projects(me, p => p.runs) },
      Context: { Workspaces: async me => [{ h: me.handle, t: Sx('SayYou', "You") }, ...await projects(me)] },
    },
    can: {
      Join: async () => false, Earn: async () => false, GuestList: async () => false,      // (each is filled in on its page, by whoever has no account)
      Payroll: some(pays), InventoryItems: some(kept), InventoryReports: some(async me => (await kept(me)).filter(x => x.items.length)), InventoryReport: some(toCheck), Reservations: some(bookable), BlockReasons: some(bookable), ReservationChanges: some(bookable), Calendar: me => calEvents.has(me),
      GenieAI: some(me => projects(me, p => p.runs)), Licenses: some(async me => ((await portfolio.edited(me)) || {}).listings || []), DirectRentals: some(async me => ((await portfolio.edited(me)) || {}).listings || []), TimeTracking: some(open), Distill: some(models),
    },
  };
};
