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
// The numbers are read for one member at a time and kept a minute; the page asks for the entries it drew in one request.
'use strict';

const KINDS = {
  search: 'total',          // every entity and intent active on the chain: what a search can find
  notifications: 'new',     // unread notifications (the bell's own count, read on the page)
  messages: 'new',          // what waits for the member: every pending conversation a connection brought in, and each chat with a message from others since they last wrote or looked (looked: kept in their browser)
  saved: 'total',           // the intents they saved
  tasks: 'total',           // their to-do tasks: the Tasks page's own TODO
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
  mydata: 'total',       // My Data: the conversations the member brought in from other AI services
  aichats: 'total',      // AI Chats: the conversations the member started with AI agents
  recentlycreated: 'total',      // Recently Created: every entity and intent the member made
  workspaces: 'total',      // Spaces: the spaces they belong to, their own included
  geniebilling: 'total',    // Genie Billing: the invoices of their companies still to be paid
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
  supplyorders: 'total',    // Supply Orders: the orders the member placed
  directrentals: 'total',   // Arbitrage: the listings the member looks after that are rented from a landlord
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
  notifications: () => Sx('SayUnreadNotifications', "Unread {notifications}"),
  messages: () => Sx('SayPendingConversationsAndChatsWithUnreadMessag37po', "Pending {conversations}, and chats with unread {messages}"),
  saved: () => Sx('SayIntentsYouSaved', "{Intents} you saved"),
  tasks: () => Sx('SayYourOpenTasksNotFinishedOrCancelled37yx', "Your open {tasks}, not finished or cancelled"),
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
  calendar: () => Sx('SayYourUpcomingEventsThoseStillRunningIncluded5phy', "Your upcoming events, those still running included"),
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
  supplyorders: () => Sx('SaySupplyOrdersYouPlaced', "Supply orders you placed"),
  directrentals: () => Sx('SayListingsYouLookAfterThatAreRentedFromALandlo61lj', "{Listings} you look after that are rented from a landlord"),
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

const DECIMAL = new Set(['channels']);                     // an average, kept to one decimal: every other number is a count
// readers: { [key]: async (site, me, ctx) => number | null | { chats } }, given by the server, which knows where each number lives
module.exports = readers => {
  const memo = new Map();                                    // member → { at, site, day, counts }
  async function read(site, me, asked, day) {
    if (!me) return { counts: {}, means: meansAll() };
    const want = [...new Set(String(asked || '').toLowerCase().split(',').map(s => s.trim()).filter(k => KINDS[k] && readers[k]))].slice(0, 40);
    const key = me.id + '|' + site.id + '|' + (day || ''), had = memo.get(key), fresh = had && Date.now() - had.at < 60000 ? had : { at: Date.now(), counts: {}, chats: null };
    const counts = {};
    for (const k of want) {
      if (k in fresh.counts) { counts[k] = fresh.counts[k]; continue; }
      let v = null;
      try { v = await readers[k](site, me, { day }); } catch (e) { v = null; }
      if (k === 'messages') { fresh.chats = v && Array.isArray(v.chats) ? v.chats : null; v = v && Number.isFinite(v.pending) ? v.pending : null; }      // the pending conversations; the page adds the chats with something unread (chats). Not read: no number, rather than 0
      fresh.counts[k] = counts[k] = Number.isFinite(v) && v >= 0 ? (DECIMAL.has(k) ? Math.round(v * 10) / 10 : Math.round(v)) : null;
    }
    if (memo.size > 300) memo.clear();
    memo.set(key, fresh);
    return { counts, kinds: Object.fromEntries(want.map(k => [k, KINDS[k]])), means: meansAll(), chats: want.includes('messages') ? fresh.chats : undefined };
  }
  const forget = me => { for (const k of memo.keys()) if (k.startsWith(me.id + '|')) memo.delete(k); };
  return { read, forget, KINDS, MEANS };
};
module.exports.KINDS = KINDS;
module.exports.MEANS = MEANS;
