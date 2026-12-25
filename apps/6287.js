// App 6287 on mench.com: the App Store (@apps).
// Every app the ledger lists under @apps, with how each stands: live, in the making, or for administrators.
'use strict';
const born = require('../born'), ledgerOrder = require('../ledgerorder'), pub = require('../publish'), { made } = require('../memory');
const { INPUTS_NOTHING, INPUTS_ENTITY, INPUTS_INTENT, INPUTS_TWO_INTENTS, INPUTS_BOTH, INPUTS_EITHER } = require('../ids');
const Sx = require('../say');
const { opens } = require('../rights');

module.exports = ({ APPS_HOME, EMAIL, PHONE, WAIT, ai, holds, isAdmin, q }) => {
  // The apps of the 2017-2026 platform are entities under @apps. This says where each one stands here: live (with its address),
  // ready (reads data that exists; can be built now), waiting (on the piece named) or retire. An app not named is "waiting".
  // The intent on each is a text of the server's own (say.js), read when it is shown, so it follows the ledger.
  // What an app asks for when it opens: the lists under @AppInputs, each an entity on the ledger. An app under one of them is
  // opened with that: one entity, one intent, two intents, an intent and an entity, or either an intent or an entity.
  const INPUTS = { [INPUTS_NOTHING]: '', [INPUTS_ENTITY]: 'entity', [INPUTS_INTENT]: 'intent', [INPUTS_TWO_INTENTS]: 'intent intent', [INPUTS_BOTH]: 'intent entity', [INPUTS_EITHER]: 'intent|entity' };
  // Where an app that takes an intent or an entity opens, once it has been given one. {Followers} and {Followings} are the
  // entries of a profile's menu, by the handles the ledger gives them.
  const APP_OPEN = { forms: '/forms/{intent}', presentation: '/presentation/{intent}', doc: '/doc/{intent}', json: '/json/{intent}', sheet: '/sheet/{intent}', tree: '/{intent}', treemap: 'map:{intent}', up: '/@{entity}?tab={Followings}', community: '/@{entity}?tab={Followers}',
    // every view is an app: an intent's page and an entity's page open on what they are given, and the windows that write an intent or an
    // entity open as windows (new: and edit:, see appEnter in the page's code)
    post: '/{intent}', profile: '/@{entity}', newidea: 'new:intent', newsource: 'new:entity', ideaeditor: 'edit:{intent}', sourceeditor: 'edit:@{entity}',
    // two pages of their own that open on an intent they are given: a task in its window over Tasks, a loop opened in Loops
    tasks: '/tasks?task={intent}', loops: '/loops?loop={intent}',
    // and Domains, which asks for nothing: an intent that names it leads to the maker of a site (the intent #ConnectYourDomain does)
    domains: '/domains?from={intent}' };
  // an address of this code's as the site has it now: an app's page is at the handle the ledger gives the app today
  const spelled = (to, b, handle) => to.replace(new RegExp('^/' + b + '(?=[/?])', 'i'), '/' + String(handle).toLowerCase());
  /* An app opened on one intent or one entity, as a left menu pins it (pins.js): Documents on #about, Tasks on one space. By the handle each
     was born with: its address with an intent (`intent`: said above, where it is not here) and with an entity (`entity`).
       needs   what the intent references for it, by the handle that was born with, where not every intent will do
       only    'space': an entity that is a space its reader opens. 'person': one that is a member. 'sheet': an intent whose sheet they may open */
  const OPENS_ON = { doc: {}, presentation: {}, json: {}, sheet: { only: 'sheet' }, forms: { needs: 'start' }, loops: { needs: 'Loops' }, tasks: { needs: 'ToDo', entity: '/tasks?ws={entity}', only: 'space' },
    workspaces: { entity: '/workspaces?space={entity}', only: 'space' }, messages: { entity: '/messages/{entity}', only: 'person' },
    context: { intent: '/context/%23{intent}', entity: '/context/{entity}' }, history: { intent: '/history?intent={intent}', entity: '/history?entity={entity}' } };
  // They are read with what the ledger says of each: { id, handle, name, cover, about, on: { intent, entity }, needs: an id, only, asks: it opens on something or not at all, members, gated }
  const opensOn = () => made('the apps that open on an intent or an entity', async () => {
    const lists = await born.idsOf(q, [...Object.keys(OPENS_ON), ...Object.values(OPENS_ON).map(o => o.needs).filter(Boolean), 'RequireMemberApps', 'HiddenApp', 'HiddenApps']), of = new Map(Object.keys(OPENS_ON).map(b => [Number(lists[b]) || 0, b]));
    const under = id => `EXISTS (SELECT 1 FROM mench.links x WHERE x.entity_in = ${Number(id) || 0} AND x.entity_out = u.id AND x.type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL)`;
    const rows = await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about, ${under(lists.requirememberapps)} AS members, ${under(lists.hiddenapp)} OR ${under(lists.hiddenapps)} AS hidden,
        EXISTS (SELECT 1 FROM mench.links x JOIN mench.entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%') AS gated
      FROM mench.entities u WHERE u.id = ANY($1::bigint[]) ORDER BY lower(u.name)`, [[...of.keys()].filter(Boolean)]);
    return new Map(rows.filter(r => !r.hidden).map(r => { const b = of.get(Number(r.id)), o = OPENS_ON[b], intent = o.intent || APP_OPEN[b], at = to => (to ? spelled(to, b, r.handle) : undefined);
      return [Number(r.id), { id: Number(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about, on: { intent: at(intent), entity: at(o.entity) }, needs: o.needs ? Number(lists[o.needs.toLowerCase()]) || 0 : 0, only: o.only || '', asks: APP_STATE[b][1] !== 'self', members: !!r.members, gated: r.gated ? b : '' }]; }));
  });
  // Where each live app a reference can name is loaded, by the handle the app has today: { to, app: what it is called, gated }. An app that opens
  // on an intent is loaded with the intent that names it ({intent}), any other at its own page. The page draws this as a second link beside the
  // reference (page/intents.js): the reference itself leads to the entity, as every other does. Left out: the walk and an intent's own page,
  // which are where the reader is, and the pages that sign in and out. `gated`: it needs a superpower, said by the handle it was born with (rights.js opens).
  const NO_LOAD = new Set(['login', 'logout']);
  async function appsOnIntent() {
    const at = Object.entries(APP_STATE).filter(([b, st]) => st[0] === 'live' && !NO_LOAD.has(b)).map(([b, st]) => [b, /^\/[^:{]+\{intent\}/.test(APP_OPEN[b] || '') ? APP_OPEN[b] : hasPage(b) ? '/' + b : '']).filter(([, to]) => to);
    const ids = await born.idsOf(q, [...at.map(([b]) => b), 'AppReads']), idOf = b => Number(ids[b] || ids[b.toLowerCase()]) || 0;
    const rows = await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name,
        EXISTS (SELECT 1 FROM mench.links x JOIN mench.entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%') AS gated
      FROM mench.entities u WHERE u.id = ANY($1::bigint[])`, [at.map(([b]) => idOf(b)).filter(Boolean)]);
    const out = {}, opens = new Map();
    for (const [b, to] of at) {
      const r = rows.find(x => Number(x.id) === idOf(b)); if (!r) continue;
      const one = { to: to.includes('{') ? spelled(to, b, r.handle) : '/' + String(r.handle).toLowerCase(), app: r.name, gated: r.gated ? b : undefined };
      out[String(r.handle).toLowerCase()] = one;
      if (to.includes('{')) opens.set(Number(r.id), one);
    }
    // What an app reads beside itself: an entity an app holds by a link of the type @AppReads has that app loaded beside it too, with the
    // intent. Tasks reads the entity that makes an intent a task, so beside an intent's @ToDo that task is loaded in Tasks. The ledger says
    // which: a link from another app to another entity adds one, with no change here. An app's own handle is never taken by
    // this.
    const reads = Number(ids.appreads) || 0;
    if (reads && opens.size) for (const r of await q(`SELECT l.entity_in AS app, u.handle FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out
        WHERE l.type = $1 AND l.entity_in = ANY($2::bigint[]) AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id`, [reads, [...opens.keys()]])) {
      const k = String(r.handle).toLowerCase(); if (!out[k]) out[k] = opens.get(Number(r.app)); }
    return out;
  }
  // 'self': it is a page at its own handle, in the App Store and in any menu. 'tab': a tab of another app (TAB_OF, page/start.js), which its own address leads to:
  // that app stands for it in the App Store and in every menu
  const APP_STATE = { chromeextension: ['live', 'self', () => Sx('SayMenchInChromeYourCredentialsFilledInAndSaved8pki', "{Mench} in {Chrome}: your {credentials} filled in and saved as you sign in, and any page snapped to see what {Mench} holds that it speaks of")], loginas: ['live', 'self', () => Sx('SaySignInAsAnotherMemberToTryTheSiteAsTheySeeIt2waf', "Sign in as another {member}, to try the site as they see it")], mydata: ['live', 'self', () => Sx('SayBringYourConversationsAndMemoryInFromOtherAI7ctn', "Bring your {conversations} and memory in from other AI services, and take what you have here out to them")], aichats: ['live', 'self', () => Sx('SayTheConversationsYouStartedWithAIAgentsNewest8z97', "The {conversations} you started with {AI agents}, newest first")], credentials: ['live', 'self', () => Sx('SayYourCredentialsVaultEachOneLockedAndOpenedOn7o4n', "Your {credentials} {vault}: each one locked, and opened only for you")], recentlycreated: ['live', 'self', () => Sx('SayTheEntitiesAndIntentsYouCreatedNewestFirst25wi', "The {entities} and {intents} you created, newest first")], fork: ['live', 'self', () => Sx('SayStartAMenchOfYourOwnTheOpenCodeAndOneFileWit3iyh', "Start {a Mench} of your own: the open code, and one file with the basic {entities} every {Mench} needs")], allmodels: ['live', 'self', () => Sx('SayEveryAIModelOnMenchRankedPricesReleaseDatesI0k9v', "Every {AI model} on {Mench}, ranked: prices, release dates, {Intelligence Index}, latency, cost per {task} and {Arena} score")],
    listings: ['live', 'self', () => Sx('SayEveryListingYourPMSConnectionsBroughtInFilte8jrc', "Every {listing} your {PMS} {connections} brought in, filtered by tag, with {Genie} turned on or off for one or many")],
    people: ['live', 'self', () => Sx('SayTheStaffHomeOwnersAndGuestsYourPMSConnection8pog', "The staff, {home owners} and {guests} your {PMS} {connections} brought in, each with their {reservations} and {tasks}")],
    reservations: ['live', 'self', () => Sx('SayTheReservationsOfTheListingsGenieIsOnForAsAL0l0p', "The {reservations} of the {listings} {Genie} is on for, as a list and on {a calendar}")],
    workspaces: ['live', 'self', () => Sx('SayTheSpacesYouBelongToAndTheOneYouAreInSwitchA2yf9', "The {spaces} you belong to and the one you are in: switch, and {Listings}, {Reservations}, {Reviews}, {Channels} and {Genie Billing} show that {space}")],
    geniebilling: ['live', 'self', () => Sx('SayWhatGenieCostsYourSpaceLastMonthThisMonthAnd0q7h', "What {Genie} costs your {space}: last month, this month and next, your cards and your {invoices}")],
    listingchannels: ['live', 'tab', () => Sx('SayEveryChannelYourGenieListingsAreLiveOnAndWhe2hhu', "Every {channel} your {Genie} {listings} are live on, and whether each is taking {reservations}")],
    licenses: ['live', 'tab', () => Sx('SayTheLicenseOfEachListingGenieIsOnForWhoHoldsI0li7', "The {license} of each {listing} {Genie} is on for: who holds it, its numbers and when they expire, and whether {Airbnb}, {Vrbo} and {Booking.com} show it")],
    customfields: ['live', 'self', () => Sx('SayEveryListingGenieIsOnForALineEachAndTheNewes9z9v', "Every {listing} {Genie} is on for, a line each, and the newest value of each of its {PMS} {custom fields} in a column each")],
    taskmapper: ['live', 'self', () => Sx('SayEveryCheckoutOfTheListingsGenieIsOnForBeside3s26', "Every checkout of the {listings} {Genie} is on for beside its cleaning {task}, and the {tasks} that were cancelled or moved, to see that each is as it should be")],
    skill: ['live', 'self', () => Sx('SayTheSkillsGenieAIAnswersByEachAnIntentThatRef3yyy', "The {skills} {Genie AI} answers by: each {an intent} that references {@Skill}, for every {listing} of {a space} {Genie} is on for or for the ones it names")],
    genieai: ['live', 'self', () => Sx('SayAskGenieAIAsAGuestWouldAboutAListingAndAStay7028', "Ask {Genie AI} as {a guest} would, about {a listing} and a stay: it answers from your {space}'s {skills}. And its answers to {guests}' {messages} that wait for you")],
    unassign: ['live', 'self', () => Sx('SayTheReservationsParkedOnAMultiUnitWaitingForO4d9u', "The {reservations} parked on {a multi-unit}, waiting for one of its units, each with {a task} to assign it")],
    domains: ['live', 'self', () => Sx('SayYourOwnWebsiteUnderYourOwnDomainFromItsNameT9o7z', "Your own website under your own {domain}, from its name to live: type the {domain}, see the site, add two records")],
    supplyorders: ['live', 'self', () => Sx('SayPlaceASupplyOrderForAListingGenieIsOnForDeli6xre', "Place a supply order for {a listing} {Genie} is on for, delivered today or at its next checkout")],
    directrentals: ['live', 'tab', () => Sx('SayTheListingsGenieIsOnForThatAreRentedFromALan46a9', "The {listings} {Genie} is on for that are rented from a landlord: their rent, hydro, deposit and landlord, and what each of the last six months left once the landlord was paid")],
    contextserver: ['live', 'self', () => Sx('SayWhatTheAIAgentsYouConnectFromOutsideMenchAre0bsd', "What the {AI agents} you connect from outside {Mench} are given: the {context} of whatever they name, as {an AI model} on {Mench} would be told it, and of what is not open to everyone only what you turn on. What they send back waits for your yes")],
    shareresults: ['live', 'self', () => Sx('SayShareAChatAnAnswerOrAWholeRunAsACopyOfYourOw00wg', "Share a chat, an answer or a whole run as a copy of your own: with only you, {a space}, named people or everyone, with or without the {context} behind it. Or by a link for somebody with no account, or as a Word file or a PDF")],
    modelarena: ['live', 'self', () => Sx('SayTheIntentsSeveralModelsAnsweredForYouSideByS30n9', "The {intents} several {models} answered for you, side by side: each answer with its tokens, cost and seconds, and the one you pick as best")],
    distill: ['live', 'self', () => Sx('SayOneOfYourAIModelsReadsAConversationADocument9rho', "One of your {AI models} reads {a conversation}, a document or a web page and breaks it into facts, decisions, {tasks} and open questions for you to keep, with the people, places and things they are about as {entities}")],
    knowledgesources: ['live', 'self', () => Sx('SayAFileAWebPageOrARepositoryAddedToTheContextO3p8g', "A file, a web page or {a repository} added to the {context} of any {entity}: its words, split into parts, told where they bear on what is asked")],
    superpowers: ['live', 'self', () => Sx('SayWhoHoldsEachSuperpowerAndEveryKeyActionOfThe975d', "Who holds each {superpower}, and every key action of the {site} with who may take it")],
    customagents: ['live', 'self', () => Sx('SayAgentsYouMakeANameWhatEachIsForAndTheModelTh2gku', "{Agents} you make: a name, what each is for and the {model} that answers as it, with {skills} and {a notebook} of its own")],
    context: ['live', 'self', () => Sx('SayWhatAnAIModelIsToldOfAnyEntityAndAnyIntentIn14jx', "What {an AI model} is told of any {entity} and any {intent}, in the very words it is told: each {intent} of it, who reads it and how often it was told, with a line to add your own")],
    duplicatecontacts: ['live', 'self', () => Sx('SayEntitiesThatShareAnEmailAddressOrAPhoneNumbe6u6t', "{Entities} that share an email address or a phone number, ten groups at a time: keep the busiest, merge the others into it")],
    payroll: ['live', 'self', () => Sx('SayYourPayrollHistoryFivePayrollsAPageEachWithW84h7', "Your {payroll} history, five {payrolls} a page, each with what it paid you, and your {reimbursements}, added with a photo of the receipt; whoever runs {a space}, its {payroll} period by period")],
    multicalendar: ['live', 'self', () => Sx('SayEveryListingGenieIsOnForOnOneCalendarEachRes0ose', "Every {listing} {Genie} is on for on one {calendar}, each {reservation} from its check-in to its check-out")],
    channels: ['live', 'self', () => Sx('SayTheChannelsYourGenieListingsAreOnWithTheirPa8s17', "The {channels} your {Genie} {listings} are on, with their pages and {ratings} there")],
    // every view is an app: the two pages that had none, and the four windows that write an intent or an entity
    post: ['live', '', () => Sx('SayAnIntentOnItsOwnPageAtItsHashtag1dto', "{An intent} on its own page, at its {hashtag}")], profile: ['live', '', () => Sx('SayAnEntityOnItsOwnPageAtAndItsHandle5bze', "{An entity} on its own page, at @ and its {handle}")],
    newidea: ['live', '', () => Sx('SayTheWindowAnIntentOrAReplyIsWrittenIn', "The window {an intent} or {a reply} is written in")], newsource: ['live', '', () => Sx('SayTheWindowANewEntityIsMadeInForMembersWhoHold2vav', "The window a new {entity} is made in, for {members} who hold the {superpower} of {Ideation}")],
    ideaeditor: ['live', '', () => Sx('SayTheWindowWhereAnAuthorChangesAnIntent', "The window where an author changes {an intent}")], sourceeditor: ['live', '', () => Sx('SayTheWindowWhereAnEntityIsChangedItsNameHandle33pg', "The window where {an entity} is changed: its name, {handle}, picture and description")],
    backgroundview: ['live', 'self', () => Sx('SayEverythingTheServerDoesByItselfEachBackgroun6h5l', "Everything the server does by itself: each {background job} with when it last ran and will next, what it did, and whether one is late, failing or paused")],
    testcases: ['live', 'self', () => Sx('SayEverythingThatHasToHoldForMenchAndItsChainTo2de2', "Everything that has to hold for {Mench} and its {chain} to work, checked each time it is opened")], loops: ['live', 'self', () => Sx('SayIntentsThatRunAgainAndAgainAtTheTimesEachOne89e6', "{Intents} that run again and again, at the times each one says: the {AI models} {a loop} references answer it afresh every time")], api: ['live', 'self', () => Sx('SayKeysAndDocumentationForReadingAndWritingTheL2hv7', "Keys and documentation for reading and writing the {ledger} from your own code")], allaiagents: ['live', 'self', () => Sx('SayEveryAIAgentInOnePlaceWhichYouFollowWhichAre3c60', "Every {AI agent} in one place: which you follow, which are connected, and how to connect each")], firststeps: ['live', 'self', () => Sx('SayWhereANewMemberStartsPeopleAndHashtagsToFoll3r4j', "Where a new {member} starts: people and {hashtags} to follow, {an AI model} to connect, a first {intent}")], feed: ['live', 'self', () => Sx('SayIntentsFromAcrossMenchForYouRankedForEachRea8ch1', "{Intents} from across {Mench}: {For You}, ranked for each reader, and {Following}")], aiusage: ['live', 'self', () => Sx('SayTheTokensAndCostOfYourAIAnswersByAppVersionA4lnt', "The tokens and cost of your AI answers, by {app}, {version} and month")], pmsimporter: ['live', 'self', () => Sx('SayConnectThePropertyManagementSystemsYouUseAnd6t8n', "Connect the property management systems you use, and preview what each holds")], whotofollow: ['live', 'self', () => Sx('SayWhoToFollowStartingWithTheAIModelsAtTheFootO6l8m', "Who to follow, starting with the {AI models}: at the foot of the menu, and on a page of its own")], home: ['live', '/'], login: ['live', 'self'], logout: ['live', 'self', () => Sx('SaySignOutOfThisSiteFromAnyPageItsAddressSignsY8qfe', "Sign out of this {site}, from any page: its address signs you out")], stats: ['live', 'self'], apps: ['live', 'self'], ideation: ['live', '', () => Sx('SayWritingAndEditingIntentsInAWindowOverAnyPage2t3x', "Writing and editing {intents}, in a window over any page")], search: ['live', 'self', () => Sx('SayPeopleAndIntentsWhileYouType6k9e', "People and {intents}, while you type")], saved: ['live', 'self'], moderation: ['live', 'self'], media: ['live', '', () => Sx('SayWhereAPhotoOrAVideoIsReadFromWhenTheFileStor9bh9', "Where a photo or a video is read from when the file store keeps its files closed")],
    history: ['live', 'self', () => Sx('SayEveryChainNewestFirstWithFiltersAndOrdersAdm7y9n', "Every {chain}, newest first, with filters and orders ({administrators})")], ideachains: ['word'], chainusertype: ['word'],      /* words of the ledger, not apps: the chain itself and a chain's type are entities History and Stats name their parts by. The old
platform listed them under @apps, and each was given the other page's address: they are left out of the Apps list, and have no
address but their entity's */ 
    json: ['live', '', () => Sx('SayAnIntentsWholeSequenceAsJSONAtItsAddressFoll3nvn', "{An intent}'s whole sequence as JSON, at its address followed by {a hashtag}")], doc: ['live', '', () => Sx('SayAnIntentsWholeSequenceAsOneDocumentAtItsAddr654g', "{An intent}'s whole sequence as one {document}, at its address followed by {a hashtag}")], checkmy: ['live', '', () => Sx('SayYourOwnLinksUnderFollowingOnYourProfile96ow', "Your own {links}, under {Following} on your {profile}")],
    up: ['live', '', () => Sx('SayFollowingOnAProfile5rin', "Following, on {a profile}")], community: ['live', '', () => Sx('SayFollowersOnAProfile58rx', "{Followers}, on {a profile}")],
    tree: ['live', '', () => Sx('SayTheWalkThroughATreeStartOnAnIntentThatLeadsS24ow', "The walk through a tree: Start on {an intent} that leads somewhere")], treemap: ['live', '', () => Sx('SayInTheMenuOfAnIntentForItsAuthorAndAdministra3wqw', "In the menu of {an intent}, for its author and {administrators}")], sheet: ['live', '', () => Sx('SayAnIntentsMembersAndWhatEachAnsweredAtItsAddr4n3t', "{An intent}'s {members} and what each answered, at its address followed by {a hashtag} (its author and {administrators})")], 
    sourceduplicates: ['live', 'self', () => Sx('SayEntitiesWithTheSameName', "{Entities} with the same name")], 
    
    
    messages: ['live', 'self', () => Sx('SayDirectAndGroupMessagesEachAnIntentLimitedWit1s1h', "Direct and group {messages}: each {an intent} limited with ;@ to the {members} of its chat")], tasks: ['live', 'self', () => Sx('SayYourTasksByWhenTheyAreDueWithTheirSpacesPeop3wyq', "Your {tasks} by when they are due, with their {spaces}, people, {steps}, comments and history")], notifications: ['live', 'self', () => Sx('SayWhatOthersDidThatConcernsYouTasksMessagesMen4log', "What others did that concerns you: {tasks}, {messages}, {mentions}, {replies} and follows")], calendar: ['live', 'self', () => Sx('SayEveryDateThatBearsOnYouFromYourIntentsAndThe9ind', "Every date that bears on you, from your {intents} and the {links} on them, {tasks} included, by month")],
    paypalinvoice: ['live', 'self', () => Sx('SayTheInvoicesYouOweAndTheOnesYouAreOwedEachAsP474z', "The {invoices} you owe and the ones you are owed, each as {PayPal} says it stands. {An intent} that references it starts the part of a tree {an invoice} is made from: what {a member} picks there that has a price is added up, and {PayPal} emails them the {invoice}")],
    chatgpt: ['waiting', '', WAIT.ai], claude: ['waiting', '', WAIT.ai], geminiai: ['waiting', '', WAIT.ai], grok: ['waiting', '', WAIT.ai], 
    forms: ['live', '', () => Sx('SayAnIntentThatReferencesStartAsAFormToFillInAt01zm', "{An intent} that references {@Start} as {a form} to fill in, at its address followed by {a hashtag}")],
    presentation: ['live', '', () => Sx('SayAnIntentsWholeTreeAsSlidesOneIntentASlideAtI89q0', "{An intent}'s whole tree as slides, one {intent} a slide, at its address followed by {a hashtag}")],
    agreements: ['live', 'self', () => Sx('SayTheIntentsOfYoursThatAskForASignatureEverySi8la2', "The {intents} of yours that ask for a signature, every signature collected on each, and what you signed")],
    drive: ['live', 'self', () => Sx('SayYourFilesAndEverySheetDocumentAndPresentatio8ns4', "Your files, and every {sheet}, {document} and {presentation} you opened of {an intent}")],
    // only what the ledger places under @apps is listed here
  };
  // whether this code draws a page for an app, by the handle it was born with; `alone`: one of its own, which a menu can lead to, and no tab of another app
  const hasPage = (b, alone) => { const st = APP_STATE[b]; return !!st && st[0] === 'live' && (st[1] === 'self' || (!alone && st[1] === 'tab')); };
  // The apps of the old platform, read from the ledger (the entities under @apps), each with where it stands here.
  // Members see the ones that are live. The members in ADMINS see all of them: it is the list of what is left to bring over.
  async function apps(site, me) {
    const admin = !!me && isAdmin(me);
    // an app and the lists it is under are known by the handles they were born with, so a renamed app keeps its page and its place
    const rows = await q(`SELECT u.id, u.handle, ${born.BORN('u')} AS born, u.name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\n', 1) AS about,
        ARRAY(SELECT ${born.BORN('g')} FROM mench.links x JOIN mench.entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.intent_in IS NULL AND x.intent_out IS NULL) AS groups,
        ARRAY(SELECT g.name FROM mench.links x JOIN mench.entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.intent_in IS NULL AND x.intent_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%' ORDER BY x.id LIMIT 1) AS powers,
        ARRAY(SELECT ${born.BORN('g')} FROM mench.links x JOIN mench.entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.intent_in IS NULL AND x.intent_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%' ORDER BY x.id LIMIT 1) AS powerborn,
        ARRAY(SELECT x.entity_in FROM mench.links x WHERE x.entity_out = u.id AND x.type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL) AS ids,
        EXISTS (SELECT 1 FROM mench.links x JOIN mench.links gx ON gx.entity_out = x.entity_in AND gx.entity_in = $3 AND gx.type = ${pub.INCLUDE} AND gx.intent_in IS NULL AND gx.intent_out IS NULL
          WHERE x.entity_out = u.id AND x.type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL) AS connector
      FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out
      WHERE l.entity_in = $1 AND l.type = ${pub.INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL AND u.id <> $1      -- placed under @apps: another kind of link (a site that blocks @apps from its menu) is not
        AND NOT EXISTS (SELECT 1 FROM mench.links c WHERE c.entity_out = u.id AND c.entity_in = ANY($2))         -- a person listed under @apps is not an app
      ORDER BY lower(u.name)`, [APPS_HOME, [EMAIL, PHONE], (await born.idOf(q, 'ConnectorGroups')) || 0]);
    const talks = new Map((await ai.apps()).map(a => [a.id, a]));                       // the AI apps: live where this code can speak to them, or need no key of their own
    // Apps and connectors are apart. An app that needs a connection to something outside Mench is a connector, and is in
    // Connectors alone, not in the App Store: an AI app that speaks to an outside service (ChatGPT, Claude, Gemini AI, Grok:
    // Connectors lists them under AI Models), and any app placed in one of Connectors' groups. What works on Mench itself
    // (stats, sheets, messages, All AI Agents, which asks the member's own connections) stays an app. Its page and its place
    // on the ledger are as they were.
    const connector = r => r.connector === true || !!(talks.get(Number(r.id)) || {}).service;
    const fid = await born.idOf(q, 'FeaturedApps'), featured = new Map(fid ? (await q(`SELECT entity_out FROM mench.links WHERE entity_in = $1 AND type = $2 AND intent_in IS NULL AND intent_out IS NULL ORDER BY ${ledgerOrder.UNDER('')}`, [fid, pub.INCLUDE])).map((x, i) => [Number(x.entity_out), i + 1]) : []);
    // an app with a page of its own opens that page, an AI app among them (All AI Agents asks for no intent)
    const connectors = new Set(rows.filter(connector).map(r => Number(r.id)));
    const apps = rows.map(r => { const bot = talks.get(Number(r.id)), own = APP_STATE[r.born], paged = hasPage(r.born, true),
        st = paged ? own : bot && (bot.service || bot.all || bot.every || bot.makes) ? ['live', '', () => Sx('SayFollowItAndConnectYourOwnKeyItAnswersTheInte2v1d', "Follow it and connect your own key: it answers the {intents} where you reference it")] : own || ['waiting', '', WAIT.new], power = (r.powers || [])[0] || '', powerBorn = (r.powerborn || [])[0] || '';      // the superpower it needs, by the name the ledger gives it today (and the handle it was born with)
      const to = st[1] === 'self' ? r.handle : String(st[1] || '').startsWith('@') ? (rows.find(x => x.born === st[1].slice(1).toLowerCase()) || {}).handle : '';      // a page's address is the handle of its app, as the ledger spells it today
      return { id: Number(r.id), born: r.born, handle: r.handle, name: r.name, cover: r.cover, about: r.about, status: st[0], href: st[1] === '/' ? '/' : to ? '/' + to.toLowerCase() : bot && st[0] === 'live' ? '/@' + r.handle : '', note: st[2] ? st[2]() : '', power, powerBorn, ai: !!bot || undefined,
        hidden: r.groups.some(g => /^hiddenapps?$/.test(g)), featured: featured.get(Number(r.id)) || 0, scheduled: r.groups.includes('cronjobs'),      // featured: its place on @FeaturedApps, from 1
        inputs: INPUTS[(r.ids || []).map(Number).find(id => INPUTS[id] !== undefined)] || '',
        // where the app opens once it has what it asks for: an address with {intent} or {entity} in it, or what the page does with them
        open: st[0] !== 'live' || paged ? '' : bot ? 'ask:{intent}' : APP_OPEN[r.born] || '' }; })
      .map(a => ({ ...a, inputs: a.open ? ['intent', 'entity'].filter(k => a.open.includes('{' + k + '}')).join(' ') : a.href ? '' : a.inputs }));      // what it is asked before it opens; an app that opens at its own address asks for nothing
    const real = apps.filter(a => a.status !== 'word' && !connectors.has(a.id)).map(({ powerBorn, ...a }) => ({ ...a, held: powerBorn === 'superpowerofideation' }));
    // An app under a superpower is an administrator's, but for the one superpower a member can hold today: Ideation, which
    // makes entities, so New Entity is in the App Store of a member who holds it
    const ideation = !admin && !!me && real.some(a => a.held && a.power) ? await holds(me.id, 'SuperpowerOfIdeation').catch(() => false) : false;
    return { admin, apps: (admin ? real : real.filter(a => a.status === 'live' && (a.href || a.open) && !a.hidden && (!a.power || (ideation && a.held) || opens(me, a.born)))).map(({ held, born: _, ...a }) => a) };
  }
  return { appsOnIntent, opensOn, APP_STATE, hasPage, apps };
};
