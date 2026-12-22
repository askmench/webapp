// The number beside each entry of the left menu (Shervin, 9 December, rebuilt 10 December: the first build was never pushed).
//
// Every entry says how many of its own thing there are. What an entry counts is said here once, by the handle its app was
// born with, so a renamed app keeps its number; every page of its own has a line here, its number or null for none, and
// menucount.test.js fails for a page that has no line (his rule: an app added to the menu has its main count worked out).
//
//   'new'   what waits for the member: the only kind shown in a phone's bottom bar
//   'total' how many there are
//   Every number is drawn the same quiet gray, and none is a number shown as 0 (Shervin, 10 December, 12:25 pm): an
//   entry with nothing new reads 0, as an empty list does. Only an entry whose number could not be read shows nothing.
//   null    the entry has no number
//
// The numbers are read for one member at a time and kept a minute; the page asks for the entries it drew in one request.
'use strict';

const KINDS = {
  search: 'total',          // every user and post active on the chain: what a search can find
  notifications: 'new',     // unread notifications (the bell's own count, read on the page)
  messages: 'new',          // what waits for the member: every guest who waits for a reply (Shervin, 22 December 2026), and each chat with a message from others since they last wrote or looked (looked: kept in their browser)
  saved: 'total',           // the posts they saved
  tasks: 'total',           // their to-do tasks: the Tasks page's own TODO
  apps: 'total',            // the apps live on the Apps page
  allaiagents: 'total',     // the AI agents they have connected (with their own key, or Mench inside the agent)
  myprofile: 'total',       // their own posts: what their profile opens on
  pmsimporter: 'total',     // Connectors: every connection the member has, of every kind (AI ones and agents that bring Mench in included)
  listings: 'total',        // the listings Genie is on for, of those their connections brought in (Shervin, 11 December)
  people: 'total',          // the people their connections brought in
  reservations: 'total',    // confirmed reservations that will check out in the future: guests staying now and still to arrive (Shervin, 10 December)
  credentials: 'total',      // Credentials: the credentials in the member's vault
  chromeextension: 'total',      // Mench for Chrome: the browsers the member connected (14 December 2026)
  loginas: 'total',        // Login As: the members a holder of the superpower of Ideation may sign in as (Shervin, 13 December, 11:08 pm)
  agreements: 'total',      // Agreements: the posts that ask for a signature which the member wrote or administers (Shervin, 12 December, 4:13 pm)
  drive: 'total',      // Drive: the member's files and the sheets, documents and presentations they opened (Shervin, 12 December, 4:08 pm)
  calendar: 'total',        // the member's upcoming events, those still running included: the same number the Calendar opens on (Shervin, 13 December, 2:34 pm)
  mydata: 'total',       // My Data: the conversations the member brought in from other AI services (Shervin, 13 December, 4:29 pm)
  aichats: 'total',      // AI Chats: the conversations the member started with AI agents (Shervin, 12 December, 4:44 pm)
  recentlycreated: 'total',      // Recently Created: every user and post the member made (Shervin, 12 December, 2:14 pm)
  workspaces: 'total',      // Workspaces: the workspaces they belong to, their own included (Shervin, 11 December, 6:57 pm)
  geniebilling: 'total',    // Genie Billing: the invoices of their companies still to be paid (Shervin, 11 December, 7:02 pm)
  listingchannels: 'total', // Channels (born @ListingChannels): the share of the channels of the listings that count (Genie on, active and listed in the PMS) that are live as the PMS says, out of 100 (Shervin, 13 December, 7:25 pm)
  customfields: 'total',    // Custom Fields: the custom fields that hold a value on a listing Genie is on for (Shervin, 15 December 2026, 8:04 am)
  taskmapper: 'total',      // Task Mapper: the checkouts of the next 14 days and the changed cleaning tasks that need a look (Shervin, 15 December 2026, 7:39 am)
  licenses: 'total',        // Licenses: the share of the listings that count (Genie on, active and listed in the PMS) with a license, in percent (Shervin, 14 December 2026)
  contextserver: 'total', // Context Server: the kinds of context turned on for connected apps (Shervin, 16 December 2026)
  contextstore: 'total', // Context Store: the open packs and skills on the shelf (Shervin, 16 December 2026)
  shareresults: 'total', // Share Results: the copies the member shared (Shervin, 16 December 2026)
  modelarena: 'total', // Model Arena: the posts several models answered for the member (Shervin, 16 December 2026)
  distill: 'total', // Distill: the distillations on the member's list (Shervin, 16 December 2026)
  knowledgesources: 'total', // Knowledge Sources: the documents the member keeps as knowledge (Shervin, 16 December 2026)
  customagents: 'total', // Custom Agents: the agents the member made (Shervin, 16 December 2026)
  contexthub: 'total',   // Context Hub: the posts the member's AIs are told beyond each post, that are switched on (Shervin, 16 December 2026)
  duplicatecontacts: 'total', // Duplicate Contacts: the groups of users that share an email address or a phone number, still to look over (Shervin, 16 December 2026, 4:07 am)
  domains: 'total',         // Domains: the member's own domains, live or on their way (Shervin, 22 December 2026, 1:30 pm)
  supplyorders: 'total',    // Supply Orders: the orders the member placed (Shervin, 16 December 2026, 12:56 am)
  genieai: 'total',         // Genie AI: its answers to guests that wait for the member to send or set aside (Shervin, 16 December 2026, 1:44 am)
  skill: 'total',           // Skills: the skills in force in the member's projects, what Genie AI answers by (Shervin, 16 December 2026, 1:44 am)
  today: 'new',             // Today: what needs the member today: guests waiting, cleans to sort out, arrivals without a unit or who still owe money (Shervin, 22 December 2026, 1:18 pm)
  homeissues: 'total',      // Issues: the issues still open (Shervin, 22 December 2026, 1:18 pm)
  hostreports: 'total',     // Reports: this month's income beside the same point of last year, in percent (Shervin, 22 December 2026, 1:18 pm)
  pricing: 'total',         // Pricing: how much of the next 30 nights is booked in the homes Genie is on for, in percent (Shervin, 22 December 2026, 1:18 pm)
  access: 'total',          // Access: guests who arrive within three days with no way in written down (Shervin, 22 December 2026, 1:18 pm)
  owners: 'total',          // Owners: the owners of the homes Genie is on for (Shervin, 22 December 2026, 1:18 pm)
  hostfinance: null,        // Finance: no number yet: payouts are not matched, since no bank is connected (Shervin, 22 December 2026, 1:18 pm)
  unassign: 'total',        // Unassign: the reservations parked on a multi-unit the member reads (Shervin, 16 December 2026, 1:48 am)
  payroll: 'total',         // Payroll: the people of the first payroll the member runs whose settings are saved (Shervin, 14 December 2026, 4:37 pm)
  multicalendar: 'total',   // Multi Calendar: the guests staying now in the properties Genie is on for (Shervin, 13 December, 7:23 pm)
  channels: 'total',        // @Ratings (born @Channels): the rolling average, their last 100 ratings received out of 10, to one decimal (Shervin, 11 December); the page shows it as a share of a perfect 10, 8.1 as 81% (13 December)
  loops: 'total',           // their loops
  allmodels: 'total',       // the AI versions Mench lists and ranks
  testcases: 'new',         // the cases failing at the last run: an alert
  backgroundview: 'total',  // the background jobs the server runs (Shervin, 12 December, 4:47 pm). One that is late, stuck or failing fails a test case, and is an alert there
  whotofollow: null, moderation: null, history: null, stats: null, api: null, feed: null, about: null, aiusage: null,
  firststeps: null, fork: null,
  context: null,          // Context: any user's context, so no one number of the member's own (Shervin, 18 December 2026)
  sourceduplicates: null, login: null, logout: null,
};

// What each number is, in words a member understands, shown where the pointer rests on it (Shervin, 10 December, 4:21 pm:
// "not just the count, but what that count represents"). Texts of the ledger, read when they are said.
const Sx = require('./say');
const MEANS = {
  search: () => Sx('SayActiveUsersAndPostsOnMench5yvi', "Active users and posts on Mench"),
  notifications: () => Sx('SayUnreadNotifications', "Unread notifications"),
  messages: () => Sx('SayGuestsOfTheLast7DaysWhoWaitForAReplyAndChats4m1y', "Guests of the last 7 days who wait for a reply, and chats with unread messages"),
  saved: () => Sx('SayPostsYouSaved', "Posts you saved"),
  tasks: () => Sx('SayYourOpenTasksNotFinishedOrCancelled37yx', "Your open tasks, not finished or cancelled"),
  apps: () => Sx('SayAppsYouCanOpen', "Apps you can open"),
  allaiagents: () => Sx('SayAIAgentsYouHaveConnected92kq', "AI agents you have connected"),
  myprofile: () => Sx('SayPostsYouHaveWritten', "Posts you have written"),
  pmsimporter: () => Sx('SayYourConnectionsOfEveryKind7q77', "Your connections, of every kind"),
  listings: () => Sx('SayListingsWithGenieOn3k17', "Listings with Genie on"),
  people: () => Sx('SayGuestsAndOwnersOfYourGenieListingsAndYourTea0l89', "Guests and owners of your Genie listings, and your team, vendors and contacts"),
  reservations: () => Sx('SayUpcomingConfirmedReservationsOfYourGenieList4syw', "Upcoming confirmed reservations of your Genie listings, guests staying now included"),
  credentials: () => Sx('SayCredentialsInYourVault', "Credentials in your vault"),
  chromeextension: () => Sx('SayBrowsersConnected', "Browsers connected"),
  loginas: () => Sx('SayMembersYouMaySignInAs', "Members you may sign in as"),
  agreements: () => Sx('SayPostsOfYoursThatAskForASignature', "Posts of yours that ask for a signature"),
  drive: () => Sx('SayFilesSheetsDocumentsAndPresentationsInYourDr4966', "Files, sheets, documents and presentations in your Drive"),
  calendar: () => Sx('SayYourUpcomingEventsThoseStillRunningIncluded5phy', "Your upcoming events, those still running included"),
  mydata: () => Sx('SayConversationsYouBroughtInFromOtherAIServices8psq', "Conversations you brought in from other AI services"),
  aichats: () => Sx('SayConversationsYouStartedWithAIAgents5vpb', "Conversations you started with AI agents"),
  recentlycreated: () => Sx('SayUsersAndPostsYouCreated', "Users and posts you created"),
  workspaces: () => Sx('SayTeamsYouBelongToYourOwnIncluded1b5j', "Teams you belong to, your own included"),
  geniebilling: () => Sx('SayGenieInvoicesOfYourTeamsStillToBePaid', "Genie invoices of your teams still to be paid"),
  listingchannels: () => Sx('SayOfTheChannelsOfYourGenieListingsThatAreActiv2fik', "Of the channels of your Genie listings that are active and listed in the PMS, the share that is live, in percent"),
  customfields: () => Sx('SayCustomFieldsThatHoldAValueOnAListingGenieIsO9c20', "Custom fields that hold a value on a listing Genie is on for"),
  taskmapper: () => Sx('SayCheckoutsOfTheNext14DaysAndCleaningTasksThat3t8i', "Checkouts of the next 14 days, and cleaning tasks that were cancelled or moved, that need a look"),
  licenses: () => Sx('SayOfYourGenieListingsThatAreActiveAndListedInT5ryz', "Of your Genie listings that are active and listed in the PMS, the share with a license, in percent"),
  contextserver: () => Sx('SayKindsOfContextYourConnectedAppsAreGiven', "Kinds of context your connected apps are given"),
  contextstore: () => Sx('SayPacksAndSkillsOnTheShelf', "Packs and skills on the shelf"),
  shareresults: () => Sx('SayCopiesYouShared', "Copies you shared"),
  modelarena: () => Sx('SayPostsSeveralModelsAnsweredForYou', "Posts several models answered for you"),
  distill: () => Sx('SayDistillationsOnYourList', "Distillations on your list"),
  knowledgesources: () => Sx('SayDocumentsYouKeepAsKnowledge', "Documents you keep as knowledge"),
  customagents: () => Sx('SayAgentsYouMade', "Agents you made"),
  contexthub: () => Sx('SayPostsYourAIsAreToldBeyondEachPostSwitchedOn7u3w', "Posts your AIs are told beyond each post, switched on"),
  duplicatecontacts: () => Sx('SayGroupsOfUsersThatShareAnEmailAddressOrAPhone29tr', "Groups of users that share an email address or a phone number, still to look over"),
  domains: () => Sx('SayYourOwnDomainsLiveOrOnTheirWay8f1q', "Your own domains, live or on their way"),
  supplyorders: () => Sx('SaySupplyOrdersYouPlaced', "Supply orders you placed"),
  genieai: () => Sx('SayAnswersOfGenieAIsThatWaitForYou1lpc', "Answers of Genie AI's that wait for you"),
  skill: () => Sx('SaySkillsInForceInYourTeams', "Skills in force in your teams"),
  today: () => Sx('SayThingsThatNeedYouTodayGuestsWaitingForAReply0csp', "Things that need you today: guests waiting for a reply, cleans to sort out, and arrivals without a unit or who still owe money"),
  homeissues: () => Sx('SayIssuesStillOpen', "Issues still open"),
  hostreports: () => Sx('SayThisMonthsIncomeBesideWhatWasBookedByThisDay5a8v', "This month's income beside what was booked by this day last year"),
  pricing: () => Sx('SayOfTheNext30NightsOfYourHomesTheShareThatIsBo9y2f', "Of the next 30 nights of your homes, the share that is booked"),
  access: () => Sx('SayGuestsWhoArriveWithinThreeDaysWithNoWayInWri7x6n', "Guests who arrive within three days with no way in written down"),
  owners: () => Sx('SayOwnersOfTheHomesGenieIsOnFor3p6e', "Owners of the homes Genie is on for"),
  unassign: () => Sx('SayReservationsParkedOnAMultiUnitWaitingForAUni2vpt', "Reservations parked on a multi-unit, waiting for a unit"),
  payroll: () => Sx('SayPeopleInYourPayroll', "People in your payroll"),
  multicalendar: () => Sx('SayGuestsStayingNowInThePropertiesGenieIsOnFor2pw1', "Guests staying now in the properties Genie is on for"),
  channels: () => Sx('SayAverageOfTheLast100RatingsOfYourGenieListing2788', "Average of the last 100 ratings of your Genie listings, out of 10"),
  loops: () => Sx('SayYourLoopsPostsThatRunOnASchedule5rvo', "Your loops: posts that run on a schedule"),
  allmodels: () => Sx('SayAIModelsListedAndRanked64ur', "AI models listed and ranked"),
  testcases: () => Sx('SayTestCasesThatFailedAtTheLastRun', "Test cases that failed at the last run"),
  backgroundview: () => Sx('SayBackgroundJobsTheServerRunsByItself', "Background jobs the server runs by itself"),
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
      if (k === 'messages') { fresh.chats = v && Array.isArray(v.chats) ? v.chats : null; v = v && Number.isFinite(v.pending) ? v.pending : null; }      // the guests who wait for a reply; the page adds the chats with something unread (chats). Not read: no number, rather than 0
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
