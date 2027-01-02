// App 11550558 on mench.com: Genie Tests (@GenieTests). What has to hold for the homes Genie looks after, and for whoever has to do with them. What Mench is, in full: https://mench.com/about
'use strict';
/* The cases stand under @GenieTests on Mench, a group for each of whom they are about, and are run as the cases of Mench Tests are (apps/3904955.js). Here is how each is checked.

     two accounts   what a page says is never held against itself. The stays as the booking systems have them (portfolio) are held against the tasks as Mench has them, read here by a question of its own, and not through Tasks
     as they are    a cleaner, a homeowner and a teammate are asked for by name, and the site is then asked as each of them, at the address their company signs in at. What comes back is held against what is theirs
     at the source  the booking system itself is asked what it changed last, and each of those has to stand here the same way
     waits          what is nobody's fault and somebody's to do: a stay with no home yet, a teammate nobody can write to. The case passes and says so (3904955.says.js)

   Nobody is named but to whoever may read the cases, and never a guest: a case says a home, a day, a teammate or a hashtag.
   No case writes, and nothing is sent. */
const mench = require('../interactions');
const Sx = require('../say');
const { MENTION } = require('../ids'), given = require('../given');
const { clip, pass, fail, waits, ago, list, shell, heard, Later } = require('./3904955.says'), { read } = require('./11550558.asks');
const { namesIn, addDays } = require('./7691979.checkout');
const LOOKS = require('../numbers')({ people: 'PeopleAGenieTestAsksAs', changed: 'ChangesAGenieTestCompares', fresh: ['MinutesABookingMayTakeToArrive', 60000], quiet: ['MinutesAConnectionMayBeQuiet', 60000], waits: ['MinutesAGuestMayWait', 60000] });
const N = Number, low = s => String(s || '').toLowerCase(), day = v => String(v || '').slice(0, 10), OPEN = new Set(['Pending', 'Working']);
const some = async (rows, work, at = 3) => { const out = []; let next = 0; await Promise.all(Array.from({ length: at }, async () => { while (next < rows.length) { const r = rows[next++]; out.push(await work(r)); } })); return out.filter(Boolean); };
// who is asked for this time: a few of them, and the next few the next time, so that everybody had their turn within some hours
const turn = (rows, now, most = LOOKS.people) => { if (rows.length <= most) return rows; const at = Math.floor(now / 3600000) * most % rows.length; return [...rows, ...rows].slice(at, at + most); };
const called = r => (r.name ? r.name + ' ' : '') + '@' + (r.handle || r.h);      // (somebody a booking system brought in goes by a number: their name says who it is)
const once = (m, k, work) => (m[k] = m[k] || work());

/* ---------- what several cases go by, each read once in a run ---------- */
const at = { // g: what the server hands in; m: what this run has read already
  stays: (g, m) => once(m, 'stays', async () => read(await g.portfolio.stays(m.me, { wait: 15000 }))),
  book: (g, m) => once(m, 'book', async () => read(await g.portfolio.checkoutBook(m.me, 15000))),
  // the cleanings of the days ahead, read from Mench with a question of its own: each with the stays and homes it names, its day, how it stands and who has it
  cleanings: (g, m) => once(m, 'cleanings', async () => {
    const book = await at.book(g, m); if (book.none) return null; const ids = await g.ids(['todo', 'StartAfter', 'WorkThatFollowsAStay']), refs = book.bookings.map(b => b.id); if (!refs.length) return [];
    const kinds = (await mench.links(g.q, { entity_in: N(ids.workthatfollowsastay) || 0, entity_type: require('../ids').INCLUDE, entity_out: mench.SOME, alone: true }, 'entity_out')).map(l => N(l.entity_out)), plain = a => `${a}.entity_type = ${MENTION} AND ${a}.entity_out IS NULL AND ${a}.intent_out IS NULL`;
    const rows = await g.q(`SELECT p.id, p.hashtag, p.entity_creator AS by, array_agg(DISTINCT r.entity_in) AS refs, (SELECT left(ltrim(s.value), 10) FROM mench.active_links s WHERE s.intent_in = p.id AND s.entity_in = $3 AND ${plain('s')} ORDER BY s.id DESC LIMIT 1) AS day,
        (SELECT array_agg(DISTINCT w.entity_in) FROM mench.active_links w WHERE w.intent_in = p.id AND w.entity_out IS NULL AND w.intent_out IS NULL AND ${given.WORKS('w')}) AS people
      FROM mench.active_links r JOIN mench.active_intents p ON p.id = r.intent_in AND p.body IS NOT NULL WHERE r.entity_in = ANY($1::bigint[]) AND ${plain('r')}
        AND EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = $2 AND ${plain('t')}) AND NOT EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = p.id AND k.entity_in = ANY($4::bigint[])) GROUP BY p.id, p.hashtag, p.entity_creator`, [refs, N(ids.todo), N(ids.startafter), kinds]);
    const mine = rows.filter(r => r.day && !m.conns.has(N(r.by))), stand = await g.tasks.states(mine.map(r => N(r.id)));
    return mine.map(r => ({ id: N(r.id), hashtag: r.hashtag, refs: r.refs.map(N), day: r.day, people: (r.people || []).map(N), state: (stand.get(N(r.id)) || { state: 'Pending' }).state }));
  }),
  // the cleaning teams, as the fields of the homes name them: each space with who cleans there, and the homes of each cleaner who is named for them
  teams: (g, m) => once(m, 'teams', async () => {
    const book = await at.book(g, m); if (book.none) return null; const shape = await g.spaces(), by = new Map(), named = new Map();
    for (const l of book.listings) { if (l.multi) continue; const [space, ...who] = namesIn(l.group).map(low); if (!space) continue; const t = [...shape.byId.values()].find(t => low(t.handle) === space); if (!t) { by.set(space, by.get(space) || { handle: space, lost: true, people: [], homes: 0 }); by.get(space).homes++; continue; }
      if (!by.has(space)) by.set(space, { id: t.id, handle: t.handle, people: [...t.people].filter(([, role]) => role !== 'admin').map(([id]) => id), homes: 0 }); by.get(space).homes++; for (const h of who) named.set(h, [...(named.get(h) || []), l]); }
    const people = await mench.entities(g.q, { named: [...named.keys()] }, 'id, handle'), all = new Map(); for (const u of people) all.set(N(u.id), { id: N(u.id), handle: u.handle, homes: named.get(low(u.handle)) || [] });
    const rest = [...new Set([...by.values()].flatMap(t => t.people))].filter(id => !all.has(id)); for (const u of rest.length ? await mench.entities(g.q, { id: rest }, 'id, handle') : []) all.set(N(u.id), { id: N(u.id), handle: u.handle, homes: [] });
    return { spaces: [...by.values()], cleaners: [...all.values()].sort((a, b) => a.id - b.id), lost: [...named.keys()].filter(h => !people.some(u => low(u.handle) === h)) };
  }),
  // whoever is in the spaces of the company and cleans none of its homes. Somebody a booking system names as its user has no account by that, and is asked for here once they are in one
  team: (g, m) => once(m, 'team', async () => { const t = await at.teams(g, m); if (!t) return null; const cleans = new Set(t.cleaners.map(c => c.id)); return (await g.people(m)).filter(p => !cleans.has(p.id)); }),
  owners: (g, m) => once(m, 'owners', async () => read(await g.portfolio.people(m.me, { kind: 'HomeOwners', genie: 'on', all: '1' })).rows)
};
const nobody = () => pass(Sx('SayNothingToLookAtGenieIsOnForNoHomeYet78y5', "Nothing to look at: {Genie} is on for no home yet"));
// which of the booking systems did not answer, for what the others said. Where none did, nothing was looked at
const silentOf = (conns, silent) => { const said = silent.length ? Sx('SayDidNotAnswer32ox', "Did not answer: {}", list(silent.map(h => '@' + h))) : ''; if (said && silent.length === conns.length) throw new Later(said); return said; };

const RUN = {
  /* ---------- cleaners ---------- */
  // by the stays: every guest who leaves in the days ahead leaves a home that somebody cleans that day, once
  async GenieCheckoutsAreCleaned(g, m) {
    const r = read(await g.cleanings.page(m.home, m.me, {})); if (r.none) return nobody();
    const look = (r.rows || []).filter(x => x.look), why = { missing: Sx('SayNoCleaning1zqe', "no cleaning"), twice: Sx('SayMoreThanOne9iyd', "more than one"), otherday: Sx('SayOnAnotherDay7z2p', "on another day"), elsewhere: Sx('SayForAnotherHome4q1z', "for another home"), dropped: Sx('SayCancelledThoughTheGuestStillLeaves6owm', "cancelled, though the {guest} still leaves"), extendedopen: Sx('SayStillOpenThoughTheGuestStaysOn4pbp', "still open, though the {guest} stays on") };
    const unhoused = new Set((await g.unhoused(m.me)).map(b => b.h)), real = look.filter(x => !unhoused.has(x.b.h)), held = look.length - real.length, said = Sx('SayGuestsLeaveInTheNextDays1lzh', "{} {guests} leave in the next {} days", r.sums.checkouts, r.days);
    return real.length ? fail(said + '. ' + Sx('SayNotCleanedAsItShouldBe1jre', "Not cleaned as it should be: {}", list(real.map(x => x.l.t + ' ' + x.b.out + ' (' + (why[x.state] || x.state) + ')')))) : pass(said + ', ' + Sx('SayAndTheHomeOfEachIsCleanedThatDayOnce2zmj', "and the home of each is cleaned that day, once") + (held ? '. ' + Sx('SayOfThemHaveNoHomeYet24uk', "{} of them have no home yet", held) : ''));
  },
  // by the tasks: every cleaning that is open is for a guest who still comes, and on the day they leave
  async GenieCleaningsAreNeeded(g, m) {
    const rows = await at.cleanings(g, m), book = await at.book(g, m); if (!rows) return nobody(); const by = new Map(book.bookings.map(b => [b.id, b])), today = m.today, open = rows.filter(t => OPEN.has(t.state) && t.day >= today), off = [];
    for (const t of open) { const its = t.refs.map(id => by.get(id)).filter(Boolean); if (!its.length) continue; if (!its.some(b => b.taken)) off.push('#' + t.hashtag + ' (' + Sx('SayNobodyStaysThereAnyMore13ri', "nobody stays there any more") + ')'); else if (!its.some(b => b.taken && b.out === t.day)) off.push('#' + t.hashtag + ' (' + Sx('SayAndTheGuestLeaves9qky', "{}, and the {guest} leaves {}", t.day, its.find(b => b.taken).out) + ')'); }
    return off.length ? waits(Sx('SayOpenCleaningsThatNoLongerFitTheirStay2495', "Open cleanings that no longer fit their stay: {}", list(off))) : pass(Sx('SayEachOfTheOpenCleaningsIsForAGuestWhoStillCom2wge', "Each of the {} open cleanings is for {a guest} who still comes, on the day they leave", open.length));
  },
  // as each cleaner: what Tasks gives them holds every cleaning that is theirs, and every one of their team that nobody has yet
  async GenieCleanersSeeTheirs(g, m) {
    const rows = await at.cleanings(g, m), teams = await at.teams(g, m); if (!rows || !teams) return nobody(); const today = m.today, open = rows.filter(t => OPEN.has(t.state) && t.day >= today), who = turn(teams.cleaners, g.now()), off = []; let seen = 0;
    await some(who, async c => { const mine = open.filter(t => t.people.includes(c.id)), got = await g.as(m, c.id, '/api/tasks'); if (!got || got.status !== 200 || !got.data || !got.data.tasks) { off.push('@' + c.handle + ' (' + Sx('SayTasksDidNotOpen', "{Tasks} did not open") + ')'); return; }
      const has = new Set(got.data.tasks.map(t => t.hashtag)), lacks = mine.filter(t => !has.has(t.hashtag)); seen += mine.length; if (lacks.length) off.push('@' + c.handle + ' (' + list(lacks.map(t => '#' + t.hashtag), 3) + ')'); });
    return off.length ? fail(Sx('SayCleaningsThatAreTheirsAndNotInTheirTasks0kld', "Cleanings that are theirs and not in their {tasks}: {}", list(off))) : pass(Sx('SayCleanersWereAskedForAsThemselvesEachOfTheirC7fwa', "{} cleaners were asked for as themselves. Each of their {} cleanings is in their {tasks}", who.length, seen));
  },
  // by the homes: where a home names who cleans it, the cleaning of each guest who leaves is theirs, or is free for their team to take
  async GenieCleaningsGoToTheirTeam(g, m) {
    const rows = await at.cleanings(g, m), teams = await at.teams(g, m), book = await at.book(g, m); if (!rows || !teams) return nobody(); const today = m.today, by = new Map(book.bookings.map(b => [b.id, b])), home = new Map(book.listings.map(l => [l.id, l])), can = new Map(teams.cleaners.map(c => [c.id, c])), off = [], free = []; let n = 0;
    for (const t of rows.filter(t => OPEN.has(t.state) && t.day >= today)) { const b = t.refs.map(id => by.get(id)).find(b => b && b.taken), l = b && home.get(b.listing); if (!l || !l.group) continue; n++; const space = low(namesIn(l.group)[0]), team = teams.spaces.find(s => low(s.handle) === space);
      if (!t.people.length) { free.push(t); if (!team || team.lost || !team.people.length) off.push(l.title + ' ' + t.day); } else if (!t.people.some(id => can.has(id)) && !(await Promise.all(t.people.map(g.runs))).some(Boolean)) off.push(l.title + ' ' + t.day); }
    return off.length ? waits(Sx('SayWithNobodyWhoCouldDoItOrGivenToSomebodyWhoDo32bg', "With nobody who could do it, or given to somebody who does not clean: {}", list(off))) : pass(Sx('SayCleaningsAreWithSomebodyWhoCleansAndAreFreeT1yb2', "{} cleanings are with somebody who cleans, and {} are free to be taken", n - free.length, free.length));
  },
  // whoever a home names to clean it, and everybody in a cleaning team, can get in
  async GenieCleanersCanSignIn(g, m) {
    const teams = await at.teams(g, m); if (!teams) return nobody(); const off = await some(teams.cleaners, async c => ((await g.reachable(c.id)) ? '' : '@' + c.handle), 5);
    if (teams.lost.length) return fail(Sx('SayNamedToCleanAHomeAndNobodyOnMench4ssk', "Named to clean a home, and nobody on {Mench}: {}", list(teams.lost.map(h => '@' + h)))); return off.length ? waits(Sx('SayNoEmailAddressAndNoPhoneNumberSoNoWayToSignI28fq', "No email address and no {phone number}, so no way to sign in: {}", list(off))) : pass(Sx('SayEachOfTheCleanersHasAnEmailAddressOrAPhoneNu4f1g', "Each of the {} cleaners has an email address or {a phone number} to sign in with", teams.cleaners.length));
  },
  // as each cleaner, at the address of their company: what they use opens
  async GenieCleanersPagesOpen(g, m) { const teams = await at.teams(g, m); return teams ? opens(g, m, turn(teams.cleaners, g.now(), 3), ['tasks', 'calendar', 'operations', 'payroll', 'messages']) : nobody(); },
  // as whoever is in a cleaning team and in no other project: what the homes earn and what they cost is not theirs to read
  async GenieCleanersSeeNoMoney(g, m) { const teams = await at.teams(g, m); if (!teams) return nobody(); const only = new Set(teams.spaces.map(t => t.id)), who = []; for (const c of turn(teams.cleaners, g.now(), 6)) if (await g.onlyIn(c.id, only)) who.push(c); return shuts(g, m, who.slice(0, 3)); },

  /* ---------- homeowners ---------- */
  async GenieOwnersHaveHomes(g, m) { const rows = await at.owners(g, m); if (!rows.length) return pass(Sx('SayGenieIsOnForNoHomeownerYet', "{Genie} is on for no homeowner yet")); const bare = rows.filter(r => !r.ls); return bare.length ? waits(Sx('SayHomeownersWithNoHomeThatIsTheirs0kvv', "Homeowners with no home that is theirs: {}", list(bare.map(called)))) : pass(Sx('SayEachOfTheHomeownersHasAHomeThatIsTheirs1z0b', "Each of the {} homeowners has a home that is theirs", rows.length)); },
  // as a homeowner: no home, no stay and no number of anybody else's
  async GenieOwnersSeeOnlyTheirs(g, m) {
    const rows = turn(await at.owners(g, m), g.now(), 3); if (!rows.length) return pass(Sx('SayGenieIsOnForNoHomeownerYet', "{Genie} is on for no homeowner yet")); const off = [];
    await some(rows, async r => { const own = new Set(await g.homesOf(m.me, r.h)), got = await Promise.all(['/api/listings', '/api/reservations'].map(async p => heard(await g.as(m, r.h, p), '@' + r.h + ' ' + p))); for (const a of got) { const d = a.data || {}, hs = [...(d.listings || []).map(l => l.h), ...(d.rows || []).map(b => b.listing && b.listing.h)].filter(h => h && !own.has(h)); if (hs.length) off.push(called(r) + ' (' + list(hs.map(h => '@' + h), 3) + ')'); } });
    return off.length ? fail(Sx('SayShownHomesThatAreNotTheirs16pl', "Shown homes that are not theirs: {}", list(off))) : pass(Sx('SayHomeownersWereAskedForAsThemselvesNoneWasSho9e42', "{} homeowners were asked for as themselves. None was shown a home or a stay of somebody else", rows.length));
  },

  /* ---------- guests ---------- */
  // two guests in one home on one night is the worst that can happen to either
  async GenieNoNightIsSoldTwice(g, m) {
    const s = await at.stays(g, m), book = await at.book(g, m); if (book.none || !s.stays.length) return nobody(); const name = new Map(book.listings.filter(l => !l.multi).map(l => [l.home, l.title])), by = new Map(), off = [];
    for (const b of s.stays) if (b.taken && b.in && b.out > m.today && name.has(b.home)) { if (!by.has(b.home)) by.set(b.home, []); by.get(b.home).push(b); }
    for (const [home, rows] of by) { rows.sort((a, b) => a.in.localeCompare(b.in) || a.out.localeCompare(b.out)); for (let i = 1, end = rows[0].out; i < rows.length; i++) { if (rows[i].in < end) off.push(name.get(home) + ' ' + (rows[i].in < m.today ? m.today : rows[i].in)); if (rows[i].out > end) end = rows[i].out; } }
    return off.length ? waits(Sx('SayTwoStaysShareANight5ih9', "Two stays share a night: {}", list(off))) : pass(Sx('SayStaysAheadInHomesAndNoNightOfAnyIsSoldTwice4yhj', "{} stays ahead in {} homes, and no night of any is sold twice", [...by.values()].reduce((n, r) => n + r.length, 0), by.size));
  },
  async GenieStaysHaveAHome(g, m) { const rows = await g.unhoused(m.me); return rows.length ? waits(rows.length === 1 ? Sx('Say1StayHasNoHomeYetItBegins8mwy', "1 stay has no home yet. It begins {}", rows[0].in) : Sx('SayStaysHaveNoHomeYetTheFirstBegins6shz', "{} stays have no home yet. The first begins {}", rows.length, rows.map(r => r.in).sort()[0])) : pass(Sx('SayEveryStayAheadHasItsHome', "Every stay ahead has its home")); },
  // at the source: what changed last at the booking system stands here the same way
  async GenieStaysAreTheSameThere(g, m) {
    const conns = await g.sources(m.me); if (!conns.length) return pass(Sx('SayNoBookingSystemIsConnected', "No booking system is connected")); const here = read(await g.portfolio.checkouts(m.me, { from: addDays(m.today, -1), to: addDays(m.today, 1100), wait: 15000, all: true }));
    const by = new Map(here.bookings.map(b => [String(b.code).toUpperCase(), b])), off = []; let n = 0; const silent = [];
    await some(conns, async c => { const rows = await g.changed(c, LOOKS.changed); if (!rows) return silent.push(c.handle); for (const r of rows) { if (!r.code || !r.sure || r.out < m.today || g.now() - r.at < LOOKS.fresh) continue; n++; const b = by.get(r.code.toUpperCase()); if (!b || b.in !== r.in || b.out !== r.out || b.taken === false) off.push('@' + c.handle + ' ' + r.in + (b ? '' : ' (' + Sx('SayNotHere8v50', "not here") + ')')); } }, 2);
    const quiet = silentOf(conns, silent), more = quiet && '. ' + quiet; return off.length ? (off.length * 20 > n && off.length > 2 ? fail : waits)(Sx('SayOfTheStaysThatChangedLastAtTheBookingSystemA89r4', "Of the {} stays that changed last at the booking system, {} are not the same here: {}", n, off.length, list(off)) + more) : pass(Sx('SayTheStaysThatChangedLastAtTheBookingSystemAre608s', "The {} stays that changed last at the booking system are the same here", n) + more);
  },
  async GenieGuestsAreAnswered(g, m) { const w = await g.waiting(m, m.me), late = w.filter(t => g.now() - new Date(t.time).getTime() > LOOKS.waits); return late.length ? waits(late.length === 1 ? Sx('Say1GuestHasBeenWaitingForAnAnswerForMoreThanMi9bdd', "1 {guest} has been waiting for an answer for more than {} minutes, and wrote {}", LOOKS.waits / 60000, ago(late[0].time, g.now())) : Sx('SayGuestsHaveBeenWaitingForAnAnswerForMoreThanM3f1v', "{} {guests} have been waiting for an answer for more than {} minutes. The first wrote {}", late.length, LOOKS.waits / 60000, ago(late.map(t => t.time).sort()[0], g.now()))) : pass(Sx('SayNoGuestWaitsForAnAnswerForLong', "No {guest} waits for an answer for long")); },
  // the page of a stay opens by its own link and by no other
  // a stay an intent references brings its home and its guest along: what an AI model is told of a few stays, other ones each hour, holds both
  async GenieAStayBringsItsHomeAndGuest(g, m) {
    const book = await at.book(g, m); if (!book || book.none) return nobody(); const homes = new Set(book.listings.map(l => l.id)), rows = turn(book.bookings.filter(b => b.taken && b.out >= m.today).sort((a, b) => a.id - b.id), g.now()); if (!rows.length) return nobody();
    const off = await some(rows, async b => { const got = await g.packageOf(m.me, b.id), lacks = [...(![...got].some(id => homes.has(id)) ? [Sx('SayItsHome2jpb', "its home")] : []), ...(b.gid && !got.has(b.gid) ? [Sx('SayItsGuest9nwu', "its {guest}")] : [])]; return lacks.length ? '@' + b.h + ' (' + list(lacks) + ')' : ''; });
    return off.length ? fail(Sx('SayAnAIModelThatIsAskedAboutTheseStaysIsNotTold741s', "{An AI model} that is asked about these stays is not told of: {}", list(off))) : pass(Sx('SayAnAIModelThatIsAskedAboutAStayIsToldOfItsHom4d48', "{An AI model} that is asked about a stay is told of its home and its {guest}: so it was for each of {} stays", rows.length));
  },
  async GenieGuestPagesHold(g, m) {
    const p = await g.guestPage(m.me); if (!p) return pass(Sx('SayNoSpaceHasPagesForItsGuestsTurnedOn', "No {space} has pages for its {guests} turned on")); const right = await g.openStay(p.word), wrong = await g.openStay(p.word.slice(0, -1) + (p.word.endsWith('A') ? 'B' : 'A'));
    return !right ? fail(Sx('SayThePageOfAStayDoesNotOpenByItsOwnLink', "The page of a stay does not open by its own {link}")) : wrong ? fail(Sx('SayThePageOfAStayOpensByALinkThatIsNotItsOwn', "The page of a stay opens by {a link} that is not its own")) : pass(Sx('SayThePageOfAStayOpensByItsOwnLinkAndNotByAnoth2fee', "The page of a stay opens by its own {link}, and not by another"));
  },

  /* ---------- the team, and whoever runs the homes ---------- */
  async GenieTeamCanSignIn(g, m) { const rows = await at.team(g, m); if (!rows) return nobody(); const off = await some(rows, async r => ((await g.reachable(r.id)) ? '' : called(r)), 5); return off.length ? waits(Sx('SayNoEmailAddressAndNoPhoneNumberSoNoWayToSignI28fq', "No email address and no {phone number}, so no way to sign in: {}", list(off))) : pass(Sx('SayEachOfThePeopleWhoWorkWithYouCanSignIn5jp7', "Each of the {} people who work with you can sign in", rows.length)); },
  async GenieConnectionsAreAtWork(g, m) {
    const conns = await g.sources(m.me), off = conns.filter(c => c.updates && (!c.checked || g.now() - new Date(c.checked).getTime() > LOOKS.quiet)), still = conns.filter(c => !c.updates); if (!conns.length) return pass(Sx('SayNoBookingSystemIsConnected', "No booking system is connected"));
    return off.length ? fail(Sx('SayNotLookedAtForTooLong6g25', "Not looked at for too long: {}", list(off.map(c => '@' + c.handle + ' (' + (c.checked ? ago(c.checked, g.now()) : '') + ')')))) : still.length ? waits(Sx('SaySetToBringInNothingByItself4zda', "Set to bring in nothing by itself: {}", list(still.map(c => '@' + c.handle)))) : pass(Sx('SayEachOfBookingSystemsWasLookedAtWithinMinutes8zgh', "Each of {} booking systems was looked at within {} minutes: {}", conns.length, LOOKS.quiet / 60000, list(conns.map(c => '@' + c.handle))));
  },
  async GenieHomesAreAllHere(g, m) {
    const conns = await g.sources(m.me), off = [], silent = []; let n = 0; if (!conns.length) return pass(Sx('SayNoBookingSystemIsConnected', "No booking system is connected")); await some(conns, async c => { const got = await g.homesThere(c); if (!got) return silent.push(c.handle); n += got.n; if (got.lacks) off.push('@' + c.handle + ' ' + got.lacks); }, 2); const quiet = silentOf(conns, silent);
    return off.length ? waits(Sx('SayHomesAtTheBookingSystemThatAreNotHere7lw8', "Homes at the booking system that are not here: {}", list(off)) + (quiet && '. ' + quiet)) : pass(Sx('SayAllHomesOfTheBookingSystemsAreHere3qlb', "All {} homes of the booking systems are here", n) + (quiet && '. ' + quiet));
  },
  // what runs for the homes by itself had its run, and it came to something
  async GenieLoopsRan(g, m) { const rows = await g.loops(m.me), off = rows.filter(l => l.trouble); return !rows.length ? pass(Sx('SayNoLoopWorksOnTheHomes', "No {loop} works on the homes")) : off.length ? fail(Sx('SayLoopsOfTheHomesWhoseLastRunFailed88pb', "{Loops} of the homes whose last run failed: {}", list(off.map(l => '#' + l.hashtag + (l.why ? ' (' + clip(l.why, 120) + ')' : ''))))) : pass(Sx('SayTheLastRunOfEachOfTheLoopsOfTheHomesWentWell6nr8', "The last run of each of the {} {loops} of the homes went well", rows.length)); },
  // the sums: a payroll is what it pays each person, and the fee of a month what it says of each home
  async GeniePayrollsAddUp(g, m) { const rows = await g.payrolls(m.me), off = rows.filter(r => Math.abs(r.sum - r.said) > 0.011); return off.length ? fail(Sx('SayThesePayrollsDoNotAddUp094y', "These {payrolls} do not add up: {}", list(off.map(r => '#' + r.hashtag + ' ' + r.sum.toFixed(2) + ' / ' + r.said.toFixed(2))))) : pass(Sx('SayPayrollsEachTheSumOfWhatItPaysEachPerson90xp', "{} {payrolls}, each the sum of what it pays each person", rows.length)); },
  async GenieFeeAddsUp(g, m) { const r = await g.fee(m.me); return !r ? pass(Sx('SayNoCompanyPaysGenieYet2ics', "No company pays {Genie} yet")) : Math.abs(r.sum - r.said) > 0.02 ? fail(Sx('SayTheFeeOfIsAndItsHomesComeTo7kdf', "The fee of {} is {}, and its homes come to {}", r.month, r.said.toFixed(2), r.sum.toFixed(2))) : pass(Sx('SayTheFeeOfIsWhatItsHomesComeToAt8yu4', "The fee of {} is what its {} homes come to, at {} %", r.month, r.homes, r.rate)); },
  async GenieAgentsAreAtHand(g, m) { const rows = await g.agents(m), off = rows.filter(a => !a.stands); return !rows.length ? fail(Sx('SayNoAgentStandsUnderGenie4t3l', "No {agent} stands under {Genie}")) : off.length ? fail(Sx('SayUnderGenieAndWithNothingThatSaysHowTheyWork9r91', "Under {Genie}, and with nothing that says how they work: {}", list(off.map(a => '@' + a.handle)))) : pass(Sx('SayAgentsStandUnderGenieEachWithWhatItGoesBy08lv', "{} {agents} stand under {Genie}, each with what it goes by", rows.length)); },
  async GenieTeamPagesOpen(g, m) { const rows = await at.team(g, m); if (!rows) return nobody(); return opens(g, m, turn(rows, g.now(), 3).map(r => ({ id: r.id, handle: r.handle })), ['tasks', 'calendar', 'operations', 'messages', 'reservations', 'listings']); },

  /* ---------- the two sites ---------- */
  async GenieSitesOpen(g, m) { const off = []; let n = 0; for (const s of m.sites) for (const path of ['/', '/login', '/tasks', '/messages', '/privacy']) { n++; const got = await g.get(path, { host: s.host }); if (![200, 301, 302, 303, 307, 308].includes(got.status)) off.push(s.host + path + ' ' + (got.status || got.error)); } return off.length ? fail(Sx('SayDidNotOpen9phn', "Did not open: {}", list(off))) : pass(Sx('SayPagesOpenedAt3063', "{} pages opened at {}", n, list(m.sites.map(s => s.host)))); }
};
// what somebody uses, opened as them at the address of their company. `born`: the handles the apps were born with
async function opens(g, m, people, born) {
  if (!people.length) return pass(Sx('SayThereIsNobodyToAskFor', "There is nobody to ask for")); const off = [], paths = await g.pathsOf(born);
  await some(people, async p => { for (const a of paths) { const got = a.data ? await g.as(m, p.id, a.data) : null, page = await g.get(a.path, { host: m.host }); if (!shell(page, a.path).ok) off.push(a.path + ' ' + (page.status || page.error)); else if (got && (got.status !== 200 || !got.data || got.data.error)) off.push('@' + p.handle + ' ' + a.path + ' ' + (got.status || got.error) + (got.data && got.data.error ? ' (' + clip(got.data.error, 90) + ')' : '')); } });
  return off.length ? fail(Sx('SayDidNotOpenForThem4e7l', "Did not open for them: {}", list([...new Set(off)]))) : pass(Sx('SayOpenedForEachOf59fu', "{} opened for each of {}", list(paths.map(a => a.path)), list(people.map(p => '@' + p.handle))));
}
// what is money, asked for as somebody it is nothing to: each address, and the list in its answer that holds it. Where that is empty it was refused too, whatever else the answer says to everybody (the
// months Arbitrage shows). An address that is not there any more was not looked at
const MONEY = { '/api/geniebilling': 'companies', '/api/directrentals': 'rows', '/api/reconciliation': 'rows', '/api/reservations': 'rows' };
async function shuts(g, m, people) {
  if (!people.length) return pass(Sx('SayThereIsNobodyToAskFor', "There is nobody to ask for")); const off = [];
  await some(people, async p => { for (const [path, holds] of Object.entries(MONEY)) { const got = heard(await g.as(m, p.id, path), '@' + p.handle + ' ' + path); if (got.status === 404) throw new Error(path + ': 404'); if (got.status === 200 && ((got.data || {})[holds] || []).length) off.push('@' + p.handle + ' ' + path); } });
  return off.length ? fail(Sx('SayShownWhatTheHomesEarnAndShouldNotBe75zb', "Shown what the homes earn, and should not be: {}", list(off))) : pass(Sx('SayWhatTheHomesEarnWasAskedForAsAndNothingWasSh8qoq', "What the homes earn was asked for as {}, and nothing was shown", list(people.map(p => '@' + p.handle))));
}
module.exports = { RUN, turn, at, MONEY };
