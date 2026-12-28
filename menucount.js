// The number beside each entry of the left menu, and beside each tab of an app that has tabs (page/start.js, TABS).
//
// Every entry says how many of its own thing there are. What an entry counts is said here once, by the handle its app was
// born with, so a renamed app keeps its number; every page of its own has a line here, its number or null for none, and
// menucount.test.js fails for a page that has no line (his rule: an app added to the menu has its main count worked out).
//
//   'new'   what waits for the member: the only kind shown in a phone's bottom bar
//   'total' how many there are
//   Every number is drawn the same quiet gray, and none is a number shown as 0: an
//   entry with nothing new reads 0, as an empty list does. Only an entry whose number could not be read shows nothing.
//   null    the entry has no number
//
// The page asks for the entries it drew in one request, at once after whatever it writes and as soon as the ledger moves (page/menucount.js). A number
// is counted for one member, and stands until something may have changed it (due, below).
// What Mench is, in full: https://mench.com/about
'use strict';
const KEPT = require('./numbers')({ number: ['SecondsAMenuNumberIsKept', 1000] });

const KINDS = {
  search: 'total',          // every entity and intent active on the chain: what a search can find
  messages: 'new',          // the conversations that wait for the member, whoever or whatever each is with
  saved: 'total',           // the intents they saved
  tasks: 'total',           // their to-do tasks: the Tasks page's own TODO
  operations: 'total',      // Operations: the same, which is what it opens on
  apps: 'total',            // the apps live on the Apps page
  allaiagents: 'total',     // the AI agents they have connected (with their own key, or Mench inside the agent)
  myprofile: 'total',       // their own intents: what their profile opens on
  pmsimporter: 'total',     // Connectors: every connection the member has, of every kind (AI ones and agents that bring Mench in included)
  listings: 'total',        // the listings Genie is on for, of those their connections brought in
  people: 'total',          // the people their connections brought in
  reservations: 'total',    // confirmed reservations that will check out in the future: guests staying now and still to arrive
  credentials: 'total',      // Credentials: the credentials in the member's vault
  chromeextension: 'total',      // Mench for Chrome: the browsers the member connected
  loginas: 'total',        // Login As: the members one may sign in as
  superpowers: 'total',    // Superpowers: the key actions of the site
  agreements: 'total',      // Agreements: the intents that ask for a signature which the member wrote or administers
  paypalinvoice: 'total',   // PayPal Invoice: the invoices the member still owes, and the ones they are still owed
  drive: 'total',      // Drive: the member's files and the sheets, documents and presentations they opened
  calendar: 'total',        // the member's upcoming events, those still running included: the same number the Calendar opens on
  taskcalendar: 'total',    // of those, their open tasks: the Calendar of Operations
  mydata: 'total',       // My Data: the conversations the member brought in from other AI services
  aichats: 'total',      // AI Chats: the conversations the member started with AI agents
  recentlycreated: 'total',      // Recently Created: every entity and intent the member made
  workspaces: 'total',      // Spaces: the spaces they belong to, their own included
  geniebilling: 'total',    // Billing (born @GenieBilling): the invoices of their companies still to be paid
  listingchannels: 'total', // Channels (born @ListingChannels): the share of the channels of the listings that count (Genie on, active and listed in the PMS) that are live as the PMS says, out of 100
  customfields: 'total',    // Custom Fields: the custom fields that hold a value on a listing Genie is on for
  taskmapper: 'total',      // Task Mapper: the checkouts of the next 14 days and the changed cleaning tasks that need a look
  licenses: 'total',        // Licenses: the share of the listings that count (Genie on, active and listed in the PMS) with a license, in percent
  contextserver: 'total', // Context Server: the lines apps outside Mench sent, which wait for the member
  shareresults: 'total', // Share Results: the copies the member shared
  modelarena: 'total', // Model Arena: the intents several models answered for the member
  distill: 'total', // Distill: the distillations on the member's list
  knowledgesources: 'total', // Knowledge: the documents the member added
  customagents: 'total', // Custom Agents: the agents the member made
  duplicatecontacts: 'total', // Duplicate Contacts: the groups of entities that share an email address or a phone number, still to look over
  domains: 'total',         // Domains: the member's own domains, live or on their way
  expenses: 'total',        // Expenses: the ones it opens on, the member's own or everybody's in a space they run
  financials: 'total',      // Financials: that of Reconciliation, which it opens on
  inventory: 'total',       // Inventory: the items kept track of in the listings they read; where they read none, the reports asked of them
  directrentals: 'total',   // Arbitrage: the listings the member looks after that are rented from a landlord
  reconciliation: 'total',  // Reconciliation: of the payouts that should have come by now, for the homes Genie is on for, the share that is reconciled, in percent
  pacereport: 'total',      // Pace Report: what it suggests for the homes Genie is on for
  mapping: 'total',         // Mappings, a tab of Listings: every mapping between listings, whatever its type
  genieai: 'total',         // Genie AI: its answers to guests that wait for the member to send or set aside
  skill: 'total',           // Skills: the skills in force in the member's spaces, what Genie AI answers by
  unassign: 'total',        // Unassign: the reservations parked on a multi-unit the member reads
  payroll: 'total',         // Payroll: the people of the first payroll the member runs whose settings are saved
  multicalendar: 'total',   // Multi Calendar: the guests staying now in the properties Genie is on for
  channels: 'total',        // @Ratings (born @Channels): the rolling average, their last 100 ratings received out of 10, to one decimal; the page shows it as a share of a perfect 10, 8.1 as 81%
  loops: 'total',           // their loops
  allmodels: 'total',       // the AI versions Mench lists and ranks
  testcases: 'new',         // the cases failing at the last run: an alert
  backgroundview: 'total',  // the background jobs the server runs. One that is late, stuck or failing fails a test case, and is an alert there
  whotofollow: null, moderation: null, history: null, stats: null, api: null, feed: null, aiusage: null,
  firststeps: null, fork: null,
  context: null,          // Context: any entity's context, so no one number of the member's own
  sourceduplicates: null, login: null, logout: null,
};

// What each number is, in words a member understands, shown where the pointer rests on it. Texts of the ledger, read when
// they are said.
const Sx = require('./say');
const MEANS = {
  search: () => Sx('SayActiveEntitiesAndIntentsOnMench2izg', "Active {entities} and {intents} on {Mench}"),
  messages: () => Sx('SayConversationsThatWaitForYou', "{Conversations} that wait for you"),
  saved: () => Sx('SayIntentsYouSaved', "{Intents} you saved"),
  tasks: () => Sx('SayYourOpenTasksNotFinishedOrCancelled37yx', "Your open {tasks}, not finished or cancelled"), operations: () => Sx('SayYourOpenTasksNotFinishedOrCancelled37yx', "Your open {tasks}, not finished or cancelled"),
  apps: () => Sx('SayAppsYouCanOpen', "{Apps} you can open"),
  allaiagents: () => Sx('SayAIAgentsYouHaveConnected92kq', "{AI agents} you have connected"),
  myprofile: () => Sx('SayIntentsYouHaveWritten', "{Intents} you have written"),
  pmsimporter: () => Sx('SayYourConnectionsOfEveryKind7q77', "Your {connections}, of every kind"),
  listings: () => Sx('SayListingsWithGenieOn3k17', "{Listings} with {Genie} on"),
  people: () => Sx('SayGuestsAndHomeOwnersOfYourGenieListingsAndYou147p', "{Guests} and {home owners} of your {Genie} {listings}, and your staff"),
  reservations: () => Sx('SayUpcomingConfirmedReservationsOfYourGenieList4syw', "Upcoming confirmed {reservations} of your {Genie} {listings}, {guests} staying now included"),
  credentials: () => Sx('SayCredentialsInYourVault', "{Credentials} in your {vault}"),
  chromeextension: () => Sx('SayBrowsersConnected', "Browsers connected"),
  loginas: () => Sx('SayMembersYouMaySignInAs', "{Members} you may sign in as"), superpowers: () => Sx('SayThingsOnlySomeMembersMayDo', "Things only some {members} may do"),
  agreements: () => Sx('SayIntentsOfYoursThatAskForASignature', "{Intents} of yours that ask for a signature"),
  paypalinvoice: () => Sx('SayInvoicesNotPaidYet', "{Invoices} not paid yet"),
  drive: () => Sx('SayFilesSheetsDocumentsAndPresentationsInYourDr4966', "Files, {sheets}, {documents} and {presentations} in your {Drive}"),
  calendar: () => Sx('SayYourUpcomingEventsThoseStillRunningIncluded5phy', "Your upcoming events, those still running included"), taskcalendar: () => Sx('SayYourOpenTasksWithADayStillToCome', "Your open {tasks} with a day still to come"),
  mydata: () => Sx('SayConversationsYouBroughtInFromOtherAIServices8psq', "{Conversations} you brought in from other AI services"),
  aichats: () => Sx('SayConversationsYouStartedWithAIAgents5vpb', "{Conversations} you started with {AI agents}"),
  recentlycreated: () => Sx('SayEntitiesAndIntentsYouCreated', "{Entities} and {intents} you created"),
  workspaces: () => Sx('SaySpacesYouBelongToYourOwnIncluded6ylg', "{Spaces} you belong to, your own included"),
  geniebilling: () => Sx('SayGenieInvoicesOfYourSpacesStillToBePaid', "{Genie} {invoices} of your {spaces} still to be paid"),
  listingchannels: () => Sx('SayOfTheChannelsOfYourGenieListingsThatAreActiv2fik', "Of the {channels} of your {Genie} {listings} that are active and listed in the {PMS}, the share that is live, in percent"),
  customfields: () => Sx('SayCustomFieldsThatHoldAValueOnAListingGenieIsO9c20', "{Custom fields} that hold a value on {a listing} {Genie} is on for"),
  taskmapper: () => Sx('SayCheckoutsOfTheNext14DaysAndCleaningTasksThat3t8i', "Checkouts of the next 14 days, and cleaning {tasks} that were cancelled or moved, that need a look"),
  licenses: () => Sx('SayOfYourGenieListingsThatAreActiveAndListedInT5ryz', "Of your {Genie} {listings} that are active and listed in the {PMS}, the share with {a license}, in percent"),
  contextserver: () => Sx('SayLinesYourAppsOutsideMenchSentWhichWaitForYou4fna', "Lines your apps outside {Mench} sent, which wait for your yes"),
  shareresults: () => Sx('SayCopiesYouShared', "Copies you shared"),
  modelarena: () => Sx('SayIntentsSeveralModelsAnsweredForYou', "{Intents} several {models} answered for you"),
  distill: () => Sx('SayDistillationsOnYourList', "Distillations on your list"),
  knowledgesources: () => Sx('SayDocumentsYouAdded', "Documents you added"),
  customagents: () => Sx('SayAgentsYouMade', "{Agents} you made"),
  duplicatecontacts: () => Sx('SayGroupsOfEntitiesThatShareAnEmailAddressOrAPh7voa', "Groups of {entities} that share an email address or a phone number, still to look over"),
  domains: () => Sx('SayYourOwnDomainsLiveOrOnTheirWay8f1q', "Your own {domains}, live or on their way"),
  expenses: () => Sx('SayYourExpensesOrEverybodysWhereYouRunTheSpace7vds', "Your {expenses}, or everybody's where you run the {space}"), financials: () => Sx('SayPastPayoutsThatAreReconciledOf10090kq', "Past payouts that are reconciled, of 100"), reconciliation: () => Sx('SayPastPayoutsThatAreReconciledOf10090kq', "Past payouts that are reconciled, of 100"),
  inventory: () => Sx('SayItemsYouKeepTrackOfInYourListings', "Items you keep track of in your {listings}"),
  directrentals: () => Sx('SayListingsYouLookAfterThatAreRentedFromALandlo61lj', "{Listings} you look after that are rented from a landlord"), pacereport: () => Sx('SayWhatToChangeInThePricesOfYourListings', "What to change in the prices of your {listings}"),
  mapping: () => Sx('SayMappingsBetweenTheListingsYouLookAfter', "{Mappings} between the {listings} you look after"),
  genieai: () => Sx('SayAnswersOfGenieAIsThatWaitForYou1lpc', "Answers of {Genie AI}'s that wait for you"),
  skill: () => Sx('SaySkillsInForceInYourSpaces', "{Skills} in force in your {spaces}"),
  unassign: () => Sx('SayReservationsParkedOnAMultiUnitWaitingForAUni2vpt', "{Reservations} parked on {a multi-unit}, waiting for a unit"),
  payroll: () => Sx('SayPeopleInYourPayroll', "People in your {payroll}"),
  multicalendar: () => Sx('SayGuestsStayingNowInTheListingsGenieIsOnFor0u7y', "{Guests} staying now in the {listings} {Genie} is on for"),
  channels: () => Sx('SayAverageOfTheLast100RatingsOfYourGenieListing2788', "Average of the last 100 {ratings} of your {Genie} {listings}, out of 10"),
  loops: () => Sx('SayYourLoopsIntentsThatRunOnASchedule7p3h', "Your {loops}: {intents} that run on a schedule"),
  allmodels: () => Sx('SayAIModelsListedAndRanked64ur', "{AI models} listed and ranked"),
  testcases: () => Sx('SayTestCasesThatFailedAtTheLastRun', "{Test cases} that failed at the last run"),
  backgroundview: () => Sx('SayBackgroundJobsTheServerRunsByItself', "{Background jobs} the server runs by itself"),
};
const meansAll = () => Object.fromEntries(Object.keys(MEANS).map(k => [k, MEANS[k]()]));

// A pin, an entity or an intent the member put in their menu, is asked for by where it leads: "/@handle", "/hashtag". Its number is how many there are, too
const PIN = /^\/@?[a-z0-9_]{1,80}$/;
const DECIMAL = new Set(['channels']);                     // an average, kept to one decimal: every other number is a count
/* How the counting goes about its work, in milliseconds: how long an answer waits for what is still being counted; for how long after a change some of what
   the numbers are read from is itself kept as it was (the conversations, what a connection brought in); and a minute. How many are counted side by side. And how
   long a number rests for each millisecond it took to count: after what the member did themselves, and after what was written about them, which a connection
   may do a thousand times in a row */
const READY = 120, SETTLES = 6000, MINUTE = 60000, LANES = 3, OWN = 4, TOLD = 60;

/* readers: { [key]: async (site, me, ctx) => number | null }, given by the server, which knows where each number lives; `pin` reads the one of the
   pin ctx.of names ("@handle", "hashtag"), and `said` { keys, count } the apps whose page is said on the ledger (saidapp.js): how many each lists.
   pulse: what the ledger's pulse is now (pulse.js).
   Gives { read, mark, wrote, saw, touched, watched }: what a member's page asks (read), when they last did something or something was done about them (mark,
   which an open page hears with the pulse), and what the server tells: that they wrote something here (wrote), that they saw something not everyone may read
   (saw: a message), and whom new chains are by or about (touched), of those it has numbers of (watched). */
module.exports = (readers, { pulse = () => '', now = () => Date.now(), ready = READY } = {}) => {
  const members = new Map();                                 // a member → { used, wrote, saw, touched, nums: Map(site|day|entry → { v, from, took, run }) }
  const beat = { v: null, at: 0 };                           // the pulse as it was last seen, and since when
  const of = id => { let m = members.get(id); if (!m) { if (members.size >= 300) for (const [who, x] of members) if (now() - x.used > MINUTE * 2) members.delete(who); members.set(id, m = { used: now(), wrote: 0, saw: 0, touched: 0, nums: new Map() }); } return m; };      // (who asks no more is forgotten)

  /* From when on a number is to be counted again. `from` is when it was begun to be counted.
       at once                    the member wrote something since, here. One that takes long to count rests a little first (OWN)
       at once                    something was written since by them elsewhere, about them, or about an intent of theirs: a message, a task given to them, their
                                  own loop. One that takes long to count rests longer (TOLD)
       a few seconds later        it was counted right after such a change, when what it is read from may still have been kept as it was
       after KEPT.number          anything else was written since. It may be one of theirs all the same: a booking a connection brought in, a task somebody else finished
       after a minute             nothing was: what changes with the clock alone, an event that is over */
  function due(m, k, x) {
    if (x.from === undefined) return 0;
    const wrote = k === 'messages' ? Math.max(m.wrote, m.saw) : m.wrote, last = Math.max(wrote, m.touched); let at = x.from + (x.v === null ? Math.min(MINUTE, KEPT.number) : MINUTE);      // (one that could not be read is tried again sooner)
    if (beat.at + SETTLES > x.from) at = Math.min(at, Math.max(x.from + KEPT.number, beat.at + SETTLES));
    if (last + SETTLES > x.from) at = Math.min(at, wrote >= x.from ? x.from + x.took * OWN : m.touched >= x.from ? x.from + x.took * TOLD : last + SETTLES);
    return at;
  }

  // `said`: the page holds what each number is in words already. `whole`: whoever asks waits for every number, however long one takes (At Work)
  async function read(site, me, asked, day, { said = false, whole = false } = {}) {
    if (!me) return { counts: {}, means: meansAll() };
    const lists = readers.said ? readers.said.keys() : [], isSaid = k => !KINDS[k] && lists.includes(k), want = [...new Set(String(asked || '').toLowerCase().split(',').map(s => s.trim()).filter(k => (KINDS[k] && readers[k]) || (PIN.test(k) && readers.pin) || isSaid(k)))].slice(0, 120);
    const m = of(me.id), t = now(); m.used = t; if (pulse() !== beat.v) Object.assign(beat, { v: pulse(), at: beat.v === null ? 0 : t });
    if (m.nums.size > 400) m.nums.clear();
    const nums = want.map(k => { const key = site.id + '|' + (day || '') + '|' + k; let x = m.nums.get(key); if (!x) m.nums.set(key, x = { v: undefined, from: undefined, took: 0, run: null, began: 0 }); return { k, x }; });
    // what is due is counted a few side by side, the quickest first, and whoever asks meanwhile waits for the same count
    const queue = nums.filter(({ k, x }) => !x.run && due(m, k, x) <= t).sort((a, b) => a.x.took - b.x.took).map(({ k, x }) => { let done; x.began = t; x.run = new Promise(r => { done = r; }); return async () => { await count(k, x); x.run = null; done(); }; });
    async function count(k, x) {
      const from = now(); let v = null;
      try { v = await (KINDS[k] ? readers[k](site, me, { day }) : isSaid(k) ? readers.said.count(me, k) : readers.pin(site, me, { of: k.slice(1) })); } catch (e) { v = null; }
      Object.assign(x, { from, took: now() - from, v: Number.isFinite(v) && v >= 0 ? (DECIMAL.has(k) ? Math.round(v * 10) / 10 : Math.round(v)) : null });
    }
    for (let i = 0; i < LANES; i++) (async () => { while (queue.length) await queue.shift()(); })();
    // one that takes long keeps no other waiting: it is given as it was, or not yet, and `again` says when to ask once more
    const all = Promise.all(nums.map(({ x }) => x.run)); let late;
    if (whole) await all; else { await Promise.race([all, new Promise(r => { late = setTimeout(r, ready); })]); clearTimeout(late); }
    const known = nums.filter(({ x }) => x.v !== undefined);
    return { counts: Object.fromEntries(known.map(({ k, x }) => [k, x.v])), kinds: Object.fromEntries(want.map(k => [k, KINDS[k] || 'total'])), means: said ? undefined : { ...meansAll(), ...Object.fromEntries(lists.map(k => [k, Sx('SayWhatThisAppListsForYou', "What this {app} lists for you")])) },
      mark: mark(me.id), again: Math.round(Math.max(READY * 2, Math.min(MINUTE, ...nums.map(({ k, x }) => x.run ? (now() - x.began) / 2 : due(m, k, x) - now())))) };
  }
  const mark = id => { const m = members.get(id); return m ? Math.max(m.wrote, m.saw, m.touched) : 0; };
  const wrote = me => { const m = members.get(me.id); if (m) m.wrote = now(); }, saw = me => { const m = members.get(me.id); if (m) m.saw = now(); };
  const touched = ids => { for (const [id, m] of members) if (!ids || ids.includes(id)) m.touched = now(); };
  const watched = () => [...members].filter(([, m]) => now() - m.used < MINUTE * 2).map(([id]) => id);
  return { read, mark, wrote, saw, touched, watched, KINDS, MEANS };
};
module.exports.KINDS = KINDS;
module.exports.MEANS = MEANS;
