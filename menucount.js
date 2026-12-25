// The numbers of the left menu and of the tabs of an app (page/start.js, TABS). Beside an entry of the menu: what waits for
// the member there, and only that. Nothing waiting, no number. Beside a tab: how many it holds.
//
//   WAITS   what waits in an app, in words. These alone have a number in the menu
//   KINDS   what an app holds in all ('total'): said on its page, beside its tab where it is one, and where the pointer
//           rests on its entry (MEANS). Never drawn in the menu. null: it has no such number.
//           'waits': what waits is all it counts
//
// Both are said here once, by the handle the app was born with, so a renamed app keeps them; every page of its own has a
// line in KINDS, and menucount.test.js fails for one that has none (an app added to the menu has its count worked out).
// A new app with something that waits for somebody has its line in WAITS too.
//
// They are read for one member at a time and kept a minute: what waits for the entries the page drew in one request, a
// total when it is asked for.
'use strict';

const KINDS = {
  search: 'total',          // every entity and intent active on the chain: what a search can find
  notifications: 'waits',
  messages: 'waits',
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
  loginas: 'total',        // Login As: the members a holder of the superpower of Ideation may sign in as
  agreements: 'total',      // Agreements: the intents that ask for a signature which the member wrote or administers
  paypalinvoice: 'total',   // PayPal Invoice: the invoices the member still owes, and the ones they are still owed
  drive: 'total',      // Drive: the member's files and the sheets, documents and presentations they opened
  calendar: 'total',        // the member's upcoming events, those still running included: the same number the Calendar opens on
  mydata: 'total',       // My Data: the conversations the member brought in from other AI services
  aichats: 'total',      // AI Chats: the conversations the member started with AI agents
  recentlycreated: 'total',      // Recently Created: every entity and intent the member made
  workspaces: 'total',      // Spaces: the spaces they belong to, their own included
  geniebilling: 'waits',
  listingchannels: 'total', // Channels (born @ListingChannels): the share of the channels of the listings that count (Genie on, active and listed in the PMS) that are live as the PMS says, out of 100
  customfields: 'total',    // Custom Fields: the custom fields that hold a value on a listing Genie is on for
  taskmapper: 'waits',
  licenses: 'total',        // Licenses: the share of the listings that count (Genie on, active and listed in the PMS) with a license, in percent
  contextserver: 'total', // Context Server: the lines apps outside Mench sent, which wait for the member
  shareresults: 'total', // Share Results: the copies the member shared
  modelarena: 'total', // Model Arena: the intents several models answered for the member
  distill: 'total', // Distill: the distillations on the member's list
  knowledgesources: 'total', // Knowledge: the documents the member added
  customagents: 'total', // Custom Agents: the agents the member made
  duplicatecontacts: 'waits',
  domains: 'total',         // Domains: the member's own domains, live or on their way
  supplyorders: 'total',    // Supply Orders: the orders the member placed
  directrentals: 'total',   // Direct Rentals: the homes the member looks after that are rented from a landlord
  mapping: 'total',         // Mapping, a tab of Listings: the pairs of listings that are linked, whatever ties them
  genieai: 'waits',
  skill: 'total',           // Skills: the skills in force in the member's spaces, what Genie AI answers by
  unassign: 'waits',
  payroll: 'total',         // Payroll: the people of the first payroll the member runs whose settings are saved
  multicalendar: 'total',   // Multi Calendar: the guests staying now in the properties Genie is on for
  channels: 'total',        // @Ratings (born @Channels): the rolling average, their last 100 ratings received out of 10, to one decimal; the page shows it as a share of a perfect 10, 8.1 as 81%
  loops: 'total',           // their loops
  allmodels: 'total',       // the AI versions Mench lists and ranks
  testcases: 'waits',
  backgroundview: 'total',  // the background jobs the server runs. One that is late, stuck or failing fails a test case, and is an alert there
  whotofollow: null, moderation: null, history: null, stats: null, api: null, feed: null, aiusage: null,
  firststeps: null, fork: null,
  context: null,          // Context: any entity's context, so no one number of the member's own
  sourceduplicates: null, login: null, logout: null,
};

const Sx = require('./say');
// What waits, in the words shown where the pointer rests on the number: not just the count, but what it counts. Texts of the
// ledger, read when they are said.
const WAITS = {
  notifications: () => Sx('SayUnreadNotifications', "Unread {notifications}"),      // (the bell's own count, read on the page)
  // every guest who waits for a reply, and each chat with a message from others since the member last wrote or looked (looked: kept in their browser)
  messages: () => Sx('SayGuestsOfTheLast7DaysWhoWaitForAReplyAndChats4m1y', "{Guests} of the last 7 days who wait for a reply, and chats with unread messages"),
  genieai: () => Sx('SayAnswersOfGenieAIsThatWaitForYou1lpc', "Answers of {Genie} AI's that wait for you"),
  tasks: () => Sx('SayYourOpenTasksThatAreDueTodayOrLate', "Your open tasks that are due today or late"),
  reservations: () => Sx('SayReservationsParkedOnAMultiUnitWaitingForAUni2vpt', "{Reservations} parked on {a multi-unit}, waiting for a unit"),
  unassign: () => Sx('SayReservationsParkedOnAMultiUnitWaitingForAUni2vpt', "{Reservations} parked on {a multi-unit}, waiting for a unit"),
  licenses: () => Sx('SayActiveGenieListingsWithNoLicenseOrWithOneTha7wjf', "Active {Genie} {listings} with no license, or with one that has expired"),
  taskmapper: () => Sx('SayCheckoutsOfTheNext14DaysAndCleaningTasksThat3t8i', "Checkouts of the next 14 days, and cleaning tasks that were cancelled or moved, that need a look"),
  workspaces: () => Sx('SayPeopleWhoAskedToJoinASpaceYouRun', "People who asked to join {a space} you run"),
  payroll: () => Sx('SayPayrollsOfSpacesYouRunWhosePeriodIsOverAndWh8y5a', "{Payrolls} of {spaces} you run whose period is over and whose pay day has not passed"),
  geniebilling: () => Sx('SayGenieInvoicesOfYourSpacesStillToBePaid', "{Genie} {invoices} of your {spaces} still to be paid"),
  pmsimporter: () => Sx('SayConnectionsOfYoursWhoseLastImportStopped', "Connections of yours whose last import stopped"),
  drive: () => Sx('SayAgreementsThatWaitForYourSignature', "{Agreements} that wait for your signature"),
  agreements: () => Sx('SayAgreementsThatWaitForYourSignature', "{Agreements} that wait for your signature"),
  loops: () => Sx('SayYourLoopsWhoseLastRunFailed', "Your {loops} whose last run failed"),
  duplicatecontacts: () => Sx('SayGroupsOfEntitiesThatShareAnEmailAddressOrAPh7voa', "Groups of {entities} that share an email address or a phone number, still to look over"),
  testcases: () => Sx('SayTestCasesThatFailedAtTheLastRun', "{Test cases} that failed at the last run"),
};
// What a total is, the same way
const MEANS = {
  search: () => Sx('SayActiveEntitiesAndIntentsOnMench2izg', "Active {entities} and {intents} on {Mench}"),
  saved: () => Sx('SayIntentsYouSaved', "{Intents} you saved"),
  tasks: () => Sx('SayYourOpenTasksNotFinishedOrCancelled37yx', "Your open tasks, not finished or cancelled"),
  apps: () => Sx('SayAppsYouCanOpen', "Apps you can open"),
  allaiagents: () => Sx('SayAIAgentsYouHaveConnected92kq', "{AI agents} you have connected"),
  myprofile: () => Sx('SayIntentsYouHaveWritten', "{Intents} you have written"),
  pmsimporter: () => Sx('SayYourConnectionsOfEveryKind7q77', "Your connections, of every kind"),
  listings: () => Sx('SayListingsWithGenieOn3k17', "{Listings} with {Genie} on"),
  people: () => Sx('SayGuestsAndOwnersOfYourGenieListingsAndYourTea0l89', "{Guests} and owners of your {Genie} {listings}, and your team, {vendors} and contacts"),
  reservations: () => Sx('SayUpcomingConfirmedReservationsOfYourGenieList4syw', "Upcoming confirmed {reservations} of your {Genie} {listings}, {guests} staying now included"),
  credentials: () => Sx('SayCredentialsInYourVault', "{Credentials} in your {vault}"),
  chromeextension: () => Sx('SayBrowsersConnected', "Browsers connected"),
  loginas: () => Sx('SayMembersYouMaySignInAs', "{Members} you may sign in as"),
  agreements: () => Sx('SayIntentsOfYoursThatAskForASignature', "{Intents} of yours that ask for a signature"),
  paypalinvoice: () => Sx('SayInvoicesNotPaidYet', "{Invoices} not paid yet"),
  drive: () => Sx('SayFilesSheetsDocumentsAndPresentationsInYourDr4966', "Files, {sheets}, {documents} and {presentations} in your {Drive}"),
  calendar: () => Sx('SayYourUpcomingEventsThoseStillRunningIncluded5phy', "Your upcoming events, those still running included"),
  mydata: () => Sx('SayConversationsYouBroughtInFromOtherAIServices8psq', "{Conversations} you brought in from other AI services"),
  aichats: () => Sx('SayConversationsYouStartedWithAIAgents5vpb', "{Conversations} you started with {AI agents}"),
  recentlycreated: () => Sx('SayEntitiesAndIntentsYouCreated', "{Entities} and {intents} you created"),
  workspaces: () => Sx('SaySpacesYouBelongToYourOwnIncluded6ylg', "{Spaces} you belong to, your own included"),
  listingchannels: () => Sx('SayOfTheChannelsOfYourGenieListingsThatAreActiv29n4', "Of the channels of your {Genie} {listings} that are active and listed, the share that is live"),
  customfields: () => Sx('SayCustomFieldsThatHoldAValueOnAListingGenieIsO9c20', "{Custom fields} that hold a value on {a listing} {Genie} is on for"),
  licenses: () => Sx('SayOfYourGenieListingsThatAreActiveAndListedThe1465', "Of your {Genie} {listings} that are active and listed, the share with a license"),
  contextserver: () => Sx('SayKindsOfContextYourConnectedAppsAreGiven', "Kinds of context your connected apps are given"),
  shareresults: () => Sx('SayCopiesYouShared', "Copies you shared"),
  modelarena: () => Sx('SayIntentsSeveralModelsAnsweredForYou', "{Intents} several {models} answered for you"),
  distill: () => Sx('SayDistillationsOnYourList', "Distillations on your list"),
  knowledgesources: () => Sx('SayDocumentsYouKeepAsKnowledge', "Documents you keep as knowledge"),
  customagents: () => Sx('SayAgentsYouMade', "Agents you made"),
  domains: () => Sx('SayYourOwnDomainsLiveOrOnTheirWay8f1q', "Your own {domains}, live or on their way"),
  supplyorders: () => Sx('SaySupplyOrdersYouPlaced', "Supply orders you placed"),
  directrentals: () => Sx('SayListingsYouLookAfterThatAreRentedFromALandlo61lj', "{Listings} you look after that are rented from a landlord"),
  mapping: () => Sx('SayPairsOfListingsThatAreLinkedToOneAnother', "Pairs of {listings} that are linked to one another"),
  skill: () => Sx('SaySkillsInForceInYourSpaces', "{Skills} in force in your {spaces}"),
  payroll: () => Sx('SayPeopleInYourPayroll', "People in your {payroll}"),
  multicalendar: () => Sx('SayGuestsStayingNowInThePropertiesGenieIsOnFor2pw1', "{Guests} staying now in the properties {Genie} is on for"),
  channels: () => Sx('SayAverageOfTheLast100RatingsOfYourGenieListing0cf6', "Average of the last 100 {ratings} of your {Genie} {listings}, as a share of a perfect 10"),
  loops: () => Sx('SayYourLoopsIntentsThatRunOnASchedule7p3h', "Your {loops}: {intents} that run on a schedule"),
  allmodels: () => Sx('SayAIModelsListedAndRanked64ur', "{AI models} listed and ranked"),
  backgroundview: () => Sx('SayBackgroundJobsTheServerRunsByItself', "{Background jobs} the server runs by itself"),
};
const DECIMAL = new Set(['channels']);                     // an average, kept to one decimal: every other number is a count
const clean = (k, v) => (Number.isFinite(v) && v >= 0 ? (DECIMAL.has(k) ? Math.round(v * 10) / 10 : Math.round(v)) : null);
// waits, totals: { [key]: async (site, me, { day }) => number | null }, given by the server, which knows where each number
// lives. Messages' says { pending, chats }: who waits for a reply, and the chats the page holds against what was looked at
module.exports = ({ waits = {}, totals = {} }) => {
  const memo = new Map();                                    // member, site, their day → { at, counts, totals, chats }
  const kept = (site, me, day) => { const key = me.id + '|' + site.id + '|' + (day || ''), had = memo.get(key); if (had && Date.now() - had.at < 60000) return had;
    if (memo.size > 300) memo.clear(); const fresh = { at: Date.now(), counts: {}, totals: {}, chats: null }; memo.set(key, fresh); return fresh; };
  const words = () => Object.fromEntries(Object.keys(WAITS).map(k => [k, WAITS[k]()]));
  // what waits, for the entries asked for
  async function read(site, me, asked, day) {
    if (!me) return { counts: {}, means: words() };
    const want = [...new Set(String(asked || '').toLowerCase().split(',').map(s => s.trim()).filter(k => WAITS[k] && waits[k]))].slice(0, 40), had = kept(site, me, day), counts = {};
    for (const k of want) {
      if (!(k in had.counts)) {
        let v = null; try { v = await waits[k](site, me, { day }); } catch (e) { v = null; }      // one that could not be read is no number, rather than 0
        if (k === 'messages') { had.chats = v && Array.isArray(v.chats) ? v.chats : null; v = v && Number.isFinite(v.pending) ? v.pending : null; }      // the page adds the chats with something unread
        had.counts[k] = clean(k, v);
      }
      counts[k] = had.counts[k];
    }
    return { counts, means: words(), chats: want.includes('messages') ? had.chats : undefined };
  }
  // how many an app holds in all: for the entry the pointer rests on, and beside each tab of an app. Of one that counts only what waits, that
  async function total(site, me, asked, day) {
    const out = { totals: {}, means: {} }; if (!me) return out;
    const had = kept(site, me, day), want = [...new Set(String(asked || '').toLowerCase().split(',').map(s => s.trim()).filter(k => (KINDS[k] === 'total' && totals[k]) || (KINDS[k] === 'waits' && waits[k])))].slice(0, 12);
    for (const k of want) {
      if (KINDS[k] === 'waits') { out.totals[k] = (await read(site, me, k, day)).counts[k]; out.means[k] = WAITS[k](); continue; }
      if (!(k in had.totals)) { let v = null; try { v = await totals[k](site, me, { day }); } catch (e) { v = null; } had.totals[k] = clean(k, v); }
      out.totals[k] = had.totals[k]; out.means[k] = MEANS[k]();
    }
    return out;
  }
  const forget = me => { for (const k of memo.keys()) if (k.startsWith(me.id + '|')) memo.delete(k); };
  return { read, total, forget, KINDS, WAITS, MEANS };
};
Object.assign(module.exports, { KINDS, WAITS, MEANS });
