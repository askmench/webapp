// App 6287 on mench.com: the App Store (@apps).
// Every app the ledger lists under @apps, with how each stands: live, in the making, or for administrators.
'use strict';
const born = require('../born'), ledgerOrder = require('../ledgerorder'), pub = require('../publish'), { made } = require('../memory');
const Sx = require('../say');

module.exports = ({ APPS_HOME, EMAIL, PHONE, WAIT, ai, holds, isAdmin, q }) => {
  // The apps of the 2017-2026 platform are users under @apps. This says where each one stands here: live (with its address),
  // ready (reads data that exists; can be built now), waiting (on the piece named) or retire. An app not named is "waiting".
  // The note on each is a text of the server's own (say.js), read when it is shown, so it follows the ledger.
  // What an app asks for when it opens: the lists under @AppInputs, each a user on the ledger. An app under one of them is
  // opened with that: one user, one post, two posts, a post and a user, or either a post or a user.
  const INPUTS = { 42922: '', 42905: 'user', 42911: 'post', 44329: 'post post', 44330: 'post user', 3460085: 'post|user' };
  // Where an app that takes a post or a user opens, once it has been given one. {Followers} and {Followings} are the
  // entries of a profile's menu, by the handles the ledger gives them.
  const APP_OPEN = { forms: '/forms/{post}', presentation: '/presentation/{post}', doc: '/doc/{post}', json: '/json/{post}', sheet: '/sheet/{post}', tree: '/{post}', treemap: 'map:{post}', up: '/@{user}?tab={Followings}', community: '/@{user}?tab={Followers}',
    // every view is an app: a post's page and a user's page open on what they are given, and the windows that write a post or a
    // user open as windows (new: and edit:, see appEnter in the page's code)
    post: '/{post}', profile: '/@{user}', newidea: 'new:post', newsource: 'new:user', ideaeditor: 'edit:{post}', sourceeditor: 'edit:@{user}',
    // two pages of their own that open on a post they are given: a task in its window over Tasks, a loop opened in Loops
    tasks: '/tasks?task={post}', loops: '/loops?loop={post}',
    // and Domains, which asks for nothing: a note that names it leads to the maker of a site (the note #ConnectYourDomain does)
    domains: '/domains?from={post}' };
  // an address of this code's as the site has it now: an app's page is at the handle the ledger gives the app today
  const spelled = (to, b, handle) => to.replace(new RegExp('^/' + b + '(?=[/?])', 'i'), '/' + String(handle).toLowerCase());
  /* An app opened on one note or one source, as a left menu pins it (pins.js): Documents on #about, Tasks on one space. By the handle each
     was born with: its address with a note (`post`: said above, where it is not here) and with a source (`user`).
       needs   what the note references for it, by the handle that was born with, where not every note will do
       only    'space': a source that is a space its reader opens. 'person': one that is a member. 'sheet': a note whose sheet they may open */
  const OPENS_ON = { doc: {}, presentation: {}, json: {}, sheet: { only: 'sheet' }, forms: { needs: 'start' }, loops: { needs: 'Loops' }, tasks: { needs: 'ToDo', user: '/tasks?ws={user}', only: 'space' },
    workspaces: { user: '/workspaces?space={user}', only: 'space' }, messages: { user: '/messages/{user}', only: 'person' },
    context: { post: '/context/%23{post}', user: '/context/{user}' }, history: { post: '/history?post={post}', user: '/history?user={user}' } };
  // They are read with what the ledger says of each: { id, handle, name, cover, about, on: { post, user }, needs: an id, only, asks: it opens on something or not at all, members, gated }
  const opensOn = () => made('the apps that open on a note or a source', async () => {
    const lists = await born.idsOf(q, [...Object.keys(OPENS_ON), ...Object.values(OPENS_ON).map(o => o.needs).filter(Boolean), 'RequireMemberApps', 'HiddenApp', 'HiddenApps']), of = new Map(Object.keys(OPENS_ON).map(b => [Number(lists[b]) || 0, b]));
    const under = id => `EXISTS (SELECT 1 FROM mench.links x WHERE x.user_in = ${Number(id) || 0} AND x.user_out = u.id AND x.type = ${pub.INCLUDE} AND x.post_in IS NULL AND x.post_out IS NULL)`;
    const rows = await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about, ${under(lists.requirememberapps)} AS members, ${under(lists.hiddenapp)} OR ${under(lists.hiddenapps)} AS hidden,
        EXISTS (SELECT 1 FROM mench.links x JOIN mench.users g ON g.id = x.user_in WHERE x.user_out = u.id AND x.type = ${pub.INCLUDE} AND x.post_in IS NULL AND x.post_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%') AS gated
      FROM mench.users u WHERE u.id = ANY($1::bigint[]) ORDER BY lower(u.name)`, [[...of.keys()].filter(Boolean)]);
    return new Map(rows.filter(r => !r.hidden).map(r => { const b = of.get(Number(r.id)), o = OPENS_ON[b], post = o.post || APP_OPEN[b], at = to => (to ? spelled(to, b, r.handle) : undefined);
      return [Number(r.id), { id: Number(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about, on: { post: at(post), user: at(o.user) }, needs: o.needs ? Number(lists[o.needs.toLowerCase()]) || 0 : 0, only: o.only || '', asks: APP_STATE[b][1] !== 'self', members: !!r.members, gated: !!r.gated }]; }));
  });
  // Where each live app that opens on a post opens with one, by the handle the app has today. The page sends a post's
  // reference to one of these apps there, with the post.
  async function appsOnPost() {
    const at = Object.entries(APP_OPEN).filter(([b, to]) => /^\/[^:]*\{post\}/.test(to) && (APP_STATE[b] || [])[0] === 'live');
    const ids = await born.idsOf(q, [...at.map(([b]) => b), 'AppReads']), rows = await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [at.map(([b]) => ids[b] || ids[b.toLowerCase()]).filter(Boolean)]);
    const out = {}, opens = new Map();
    for (const [b, to] of at) {
      const r = rows.find(x => Number(x.id) === Number(ids[b] || ids[b.toLowerCase()])); if (!r) continue;
      out[String(r.handle).toLowerCase()] = spelled(to, b, r.handle);
      opens.set(Number(r.id), out[String(r.handle).toLowerCase()]);
    }
    // What an app reads beside itself: a user an app holds by a link of the type @AppReads leads to that app too, with the
    // post. Tasks reads the user that makes a post a task, so a post's @ToDo opens that task in Tasks. The ledger says
    // which: a link from another app to another user adds one, with no change here. An app's own handle is never taken by
    // this.
    const reads = Number(ids.appreads) || 0;
    if (reads && opens.size) for (const r of await q(`SELECT l.user_in AS app, u.handle FROM mench.links l JOIN mench.users u ON u.id = l.user_out
        WHERE l.type = $1 AND l.user_in = ANY($2::bigint[]) AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id`, [reads, [...opens.keys()]])) {
      const k = String(r.handle).toLowerCase(); if (!out[k]) out[k] = opens.get(Number(r.app)); }
    return out;
  }
  const APP_STATE = { chromeextension: ['live', 'self', () => Sx('SayMenchInChromeYourCredentialsFilledInAndSaved8pki', "Mench in Chrome: your {credentials} filled in and saved as you sign in, and any page snapped to see what Mench holds that it speaks of")], loginas: ['live', 'self', () => Sx('SaySignInAsAnotherMemberToTryTheSiteAsTheySeeIt2waf', "Sign in as another {member}, to try the site as they see it")], mydata: ['live', 'self', () => Sx('SayBringYourConversationsAndMemoryInFromOtherAI7ctn', "Bring your {conversations} and memory in from other AI services, and take what you have here out to them")], aichats: ['live', 'self', () => Sx('SayTheConversationsYouStartedWithAIAgentsNewest8z97', "The {conversations} you started with {AI agents}, newest first")], credentials: ['live', 'self', () => Sx('SayYourCredentialsVaultEachOneLockedAndOpenedOn7o4n', "Your {credentials} vault: each one locked, and opened only for you")], recentlycreated: ['live', 'self', () => Sx('SayTheSourcesAndNotesYouCreatedNewestFirst7se3', "The {sources} and {notes} you created, newest first")], fork: ['live', 'self', () => Sx('SayStartAMenchOfYourOwnTheOpenCodeAndOneFileWit6e8w', "Start a Mench of your own: the open code, and one file with the basic {sources} every Mench needs")], allmodels: ['live', 'self', () => Sx('SayEveryAIModelOnMenchRankedPricesReleaseDatesI0k9v', "Every {AI model} on Mench, ranked: prices, release dates, {Intelligence Index}, latency, cost per {task} and Arena score")],
    listings: ['live', 'self', () => Sx('SayEveryListingYourPMSConnectionsBroughtInFilte8jrc', "Every {listing} your PMS {connections} brought in, filtered by tag, with Genie turned on or off for one or many")],
    people: ['live', 'self', () => Sx('SayTheGuestsTeamOwnersVendorsAndContactsYourPMS5215', "The {guests}, team, owners, vendors and contacts your PMS {connections} brought in, each with their bookings and {tasks}")],
    reservations: ['live', 'self', () => Sx('SayTheBookingsOfTheListingsGenieIsOnForAsAListA7z9a', "The bookings of the {listings} Genie is on for, as a list and on {a calendar}")],
    workspaces: ['live', 'self', () => Sx('SayTheSpacesYouBelongToAndTheOneYouAreInSwitchA57ft', "The {spaces} you belong to and the one you are in: switch, and {Listings}, {Reservations}, Ratings, {Channels} and {Genie Billing} show that {space}")],
    geniebilling: ['live', 'self', () => Sx('SayWhatGenieCostsYourSpaceLastMonthThisMonthAnd0q7h', "What Genie costs your {space}: last month, this month and next, your cards and your invoices")],
    listingchannels: ['live', 'self', () => Sx('SayEveryChannelYourGenieListingsAreLiveOnAndWhe2hhu', "Every {channel} your Genie {listings} are live on, and whether each is taking {reservations}")],
    licenses: ['live', 'self', () => Sx('SayTheLicenseOfEachListingGenieIsOnForWhoHoldsI0li7', "The {license} of each {listing} Genie is on for: who holds it, its numbers and when they expire, and whether Airbnb, Vrbo and Booking.com show it")],
    customfields: ['live', 'self', () => Sx('SayEveryListingGenieIsOnForALineEachAndTheNewes9z9v', "Every {listing} Genie is on for, a line each, and the newest value of each of its PMS custom fields in a column each")],
    taskmapper: ['live', 'self', () => Sx('SayEveryCheckoutOfTheListingsGenieIsOnForBeside3s26', "Every checkout of the {listings} Genie is on for beside its cleaning {task}, and the {tasks} that were cancelled or moved, to see that each is as it should be")],
    skill: ['live', 'self', () => Sx('SayTheSkillsGenieAIAnswersByEachANoteThatRefere0jdb', "The {skills} {Genie AI} answers by: each {a note} that references {@Skill}, for every property of {a space} Genie is on for or for the ones it names")],
    genieai: ['live', 'self', () => Sx('SayAskGenieAIAsAGuestWouldAboutAPropertyAndASta8tn4', "Ask {Genie AI} as {a guest} would, about a property and a stay: it answers from your {space}'s {skills}. And its answers to {guests}' {messages} that wait for you")],
    unassign: ['live', 'self', () => Sx('SayTheReservationsParkedOnAMultiUnitWaitingForO4d9u', "The {reservations} parked on a multi-unit, waiting for one of its units, each with {a task} to assign it")],
    domains: ['live', 'self', () => Sx('SayYourOwnWebsiteUnderYourOwnDomainFromItsNameT9o7z', "Your own website under your own domain, from its name to live: type the domain, see the site, add two records")],
    supplyorders: ['live', 'self', () => Sx('SayPlaceASupplyOrderForAPropertyGenieIsOnForDel7vx5', "Place a supply order for a property Genie is on for, delivered today or at its next checkout")],
    contextserver: ['live', 'self', () => Sx('SayTheAIAgentsYouConnectFromOutsideMenchAreGive0bot', "The {AI agents} you connect from outside Mench are given the {context} Mench would tell, of the kinds you turn on, and can send back memories")],
    contextstore: ['live', 'self', () => Sx('SayAPublicShelfOfThePacksAndSkillsThatAreOpenTo2cf5', "A public shelf of the packs and {skills} that are open to everyone: follow one to stay on its maker's latest {version}, or copy it to make it your own")],
    shareresults: ['live', 'self', () => Sx('SayShareAChatAnAnswerOrAWholeRunAsACopyOfYourOw00wg', "Share a chat, an answer or a whole run as a copy of your own: with only you, {a space}, named people or everyone, with or without the {context} behind it. Or by a link for somebody with no account, or as a Word file or a PDF")],
    modelarena: ['live', 'self', () => Sx('SayTheNotesSeveralModelsAnsweredForYouSideBySid90uf', "The {notes} several {models} answered for you, side by side: each answer with its tokens, cost and seconds, and the one you pick as best")],
    distill: ['live', 'self', () => Sx('SayOneOfYourAIModelsReadsAConversationADocument0lg8', "One of your {AI models} reads {a conversation}, a document or a web page and breaks it into facts, decisions, {tasks} and open questions for you to keep, with the people, places and things they are about as {sources}")],
    knowledgesources: ['live', 'self', () => Sx('SayFilesAndWebPagesAsKnowledgeYourAIsDrawOnAPDF2bxv', "Files and web pages as knowledge your AIs draw on: a PDF, a Word file, a text file or a web address, split into parts")],
    customagents: ['live', 'self', () => Sx('SayAgentsYouMakeANameWhatEachIsForAndTheModelTh6xi3', "{Agents} you make: a name, what each is for and the {model} that answers as it, with {a context} and a notebook of its own")],
    context: ['live', 'self', () => Sx('SayAnySourcesContextInOnePlaceWhatAIsAreToldWhe7lbn', "Any {source}'s {context} in one place: what AIs are told when {a note} names it, the open {notes} that reference it and the {sources} linked to it, with {Optimize Context}")],
    contexthub: ['live', 'self', () => Sx('SayEverythingYourAIsAreToldBeyondTheNoteTheyAns9huc', "Everything your AIs are told beyond the {note} they answer: what each item is, how large, how often it was told and what that cost, with a switch")],
    duplicatecontacts: ['live', 'self', () => Sx('SaySourcesThatShareAnEmailAddressOrAPhoneNumber7d2g', "{Sources} that share an email address or a phone number, ten groups at a time: keep the busiest, merge the others into it")],
    payroll: ['live', 'self', () => Sx('SayYourPayrollHistoryFivePayrollsAPageEachWithW84h7', "Your {payroll} history, five {payrolls} a page, each with what it paid you, and your reimbursements, added with a photo of the receipt; whoever runs {a space}, its {payroll} period by period")],
    multicalendar: ['live', 'self', () => Sx('SayEveryPropertyGenieIsOnForOnOneCalendarEachRe91sh', "Every property Genie is on for on one {calendar}, each {reservation} from its check-in to its check-out")],
    channels: ['live', 'self', () => Sx('SayTheBookingSitesYourGenieListingsAreOnWithThe7dyk', "The booking sites your Genie {listings} are on, with their pages and ratings there")],
    // every view is an app: the two pages that had none, and the four windows that write a post or a user
    post: ['live', '', () => Sx('SayANoteOnItsOwnPageAtItsHashtag12x4', "{A note} on its own page, at its {hashtag}")], profile: ['live', '', () => Sx('SayASourceOnItsOwnPageAtAndItsHandle19t8', "{A source} on its own page, at @ and its {handle}")],
    newidea: ['live', '', () => Sx('SayTheWindowANoteOrAReplyIsWrittenIn', "The window {a note} or {a reply} is written in")], newsource: ['live', '', () => Sx('SayTheWindowANewSourceIsMadeInForMembersWhoHold2zyc', "The window a new {source} is made in, for {members} who hold the {superpower} of Ideation")],
    ideaeditor: ['live', '', () => Sx('SayTheWindowWhereAnAuthorChangesANote', "The window where an author changes {a note}")], sourceeditor: ['live', '', () => Sx('SayTheWindowWhereASourceIsChangedItsNameHandleP7r9a', "The window where {a source} is changed: its name, {handle}, picture and description")],
    backgroundview: ['live', 'self', () => Sx('SayEverythingTheServerDoesByItselfEachBackgroun6h5l', "Everything the server does by itself: each background job with when it last ran and will next, what it did, and whether one is late, failing or paused")],
    testcases: ['live', 'self', () => Sx('SayEverythingThatHasToHoldForMenchAndItsChainTo2de2', "Everything that has to hold for Mench and its {chain} to work, checked each time it is opened")], loops: ['live', 'self', () => Sx('SayNotesThatRunAgainAndAgainAtTheTimesEachOneSa0zjx', "{Notes} that run again and again, at the times each one says: the {AI models} {a loop} references answer it afresh every time")], api: ['live', 'self', () => Sx('SayKeysAndDocumentationForReadingAndWritingTheL2hv7', "Keys and documentation for reading and writing the {ledger} from your own code")], allaiagents: ['live', 'self', () => Sx('SayEveryAIAgentInOnePlaceWhichYouFollowWhichAre3c60', "Every {AI agent} in one place: which you follow, which are connected, and how to connect each")], firststeps: ['live', 'self', () => Sx('SayWhereANewMemberStartsPeopleAndHashtagsToFoll5a8r', "Where a new {member} starts: people and {hashtags} to follow, {an AI model} to connect, a first {note}")], feed: ['live', 'self', () => Sx('SayNotesFromAcrossMenchForYouRankedForEachReade0zc8', "{Notes} from across Mench: {For You}, ranked for each reader, and {Following}")], aiusage: ['live', 'self', () => Sx('SayTheTokensAndCostOfYourAIAnswersByAppVersionA4lnt', "The tokens and cost of your AI answers, by {app}, {version} and month")], pmsimporter: ['live', 'self', () => Sx('SayConnectThePropertyManagementSystemsYouUseAnd6t8n', "Connect the property management systems you use, and preview what each holds")], whotofollow: ['live', 'self', () => Sx('SayWhoToFollowStartingWithTheAIModelsAtTheFootO6l8m', "Who to follow, starting with the {AI models}: at the foot of the menu, and on a page of its own")], home: ['live', '/'], login: ['live', 'self'], logout: ['live', 'self', () => Sx('SaySignOutOfThisSiteFromAnyPageItsAddressSignsY8qfe', "Sign out of this site, from any page: its address signs you out")], stats: ['live', 'self'], apps: ['live', 'self'], ideation: ['live', '', () => Sx('SayWritingAndEditingNotesInAWindowOverAnyPage0t9z', "Writing and editing {notes}, in a window over any page")], search: ['live', 'self', () => Sx('SayPeopleAndNotesWhileYouType2ynl', "People and {notes}, while you type")], saved: ['live', 'self'], moderation: ['live', 'self'], media: ['live', '', () => Sx('SayWhereAPhotoOrAVideoIsReadFromWhenTheFileStor9bh9', "Where a photo or a video is read from when the file store keeps its files closed")],
    history: ['live', 'self', () => Sx('SayEveryChainNewestFirstWithFiltersAndOrdersAdm7y9n', "Every {chain}, newest first, with filters and orders ({administrators})")], ideachains: ['word'], chainusertype: ['word'],      /* words of the ledger, not apps: the chain itself and a chain's type are users History and Stats name their parts by. The old
platform listed them under @apps, and each was given the other page's address: they are left out of the Apps list, and have no
address but their user's */ 
    json: ['live', '', () => Sx('SayANotesWholeSequenceAsJSONAtItsAddressFollowe1hrg', "{A note}'s whole sequence as JSON, at its address followed by {a hashtag}")], doc: ['live', '', () => Sx('SayANotesWholeSequenceAsOneDocumentAtItsAddress8pa7', "{A note}'s whole sequence as one {document}, at its address followed by {a hashtag}")], checkmy: ['live', '', () => Sx('SayYourOwnLinksUnderFollowingOnYourProfile96ow', "Your own {links}, under {Following} on your profile")],
    up: ['live', '', () => Sx('SayFollowingOnAProfile5rin', "Following, on a profile")], community: ['live', '', () => Sx('SayFollowersOnAProfile58rx', "Followers, on a profile")], 
    tree: ['live', '', () => Sx('SayTheWalkThroughATreeStartOnANoteThatLeadsSome8jds', "The walk through a tree: Start on {a note} that leads somewhere")], treemap: ['live', '', () => Sx('SayInTheMenuOfANoteForItsAuthorAndAdministrator75aq', "In the menu of {a note}, for its author and {administrators}")], sheet: ['live', '', () => Sx('SayANotesMembersAndWhatEachAnsweredAtItsAddress2hua', "{A note}'s {members} and what each answered, at its address followed by {a hashtag} (its author and {administrators})")], 
    sourceduplicates: ['live', 'self', () => Sx('SaySourcesWithTheSameName', "{Sources} with the same name")], 
    
    
    messages: ['live', 'self', () => Sx('SayDirectAndGroupMessagesEachANoteLimitedWithTo778q', "Direct and group {messages}: each {a note} limited with ;@ to the {members} of its chat")], tasks: ['live', 'self', () => Sx('SayYourTasksByWhenTheyAreDueWithTheirSpacesPeop3wyq', "Your {tasks} by when they are due, with their {spaces}, people, steps, comments and history")], notifications: ['live', 'self', () => Sx('SayWhatOthersDidThatConcernsYouTasksMessagesMen4log', "What others did that concerns you: {tasks}, {messages}, mentions, {replies} and follows")], calendar: ['live', 'self', () => Sx('SayEveryDateThatBearsOnYouFromYourNotesAndTheLi1b0q', "Every date that bears on you, from your {notes} and the {links} on them, {tasks} included, by month")],
    paypalinvoice: ['live', '', () => Sx('SayANoteThatReferencesItStartsThePartOfATreeAnI2e6y', "{A note} that references it starts the part of a tree an invoice is made from: what {a member} picks there that has a price is added up, and PayPal emails them the invoice once they finish that part")],
    chatgpt: ['waiting', '', WAIT.ai], claude: ['waiting', '', WAIT.ai], geminiai: ['waiting', '', WAIT.ai], grok: ['waiting', '', WAIT.ai], 
    forms: ['live', '', () => Sx('SayANoteThatReferencesStartAsAFormToFillInAtIts2ohd', "{A note} that references {@Start} as {a form} to fill in, at its address followed by {a hashtag}")],
    presentation: ['live', '', () => Sx('SayANotesWholeTreeAsSlidesOneNoteASlideAtItsAdd8m5t', "{A note}'s whole tree as slides, one {note} a slide, at its address followed by {a hashtag}")],
    agreements: ['live', 'self', () => Sx('SayTheNotesOfYoursThatAskForASignatureEverySign0pxp', "The {notes} of yours that ask for a signature, every signature collected on each, and what you signed")],
    drive: ['live', 'self', () => Sx('SayYourFilesAndEverySheetDocumentAndPresentatio8774', "Your files, and every {sheet}, {document} and {presentation} you opened of {a note}")],
    // only what the ledger places under @apps is listed here
  };
  // The apps of the old platform, read from the ledger (the users under @apps), each with where it stands here.
  // Members see the ones that are live. The members in ADMINS see all of them: it is the list of what is left to bring over.
  async function apps(site, me) {
    const admin = !!me && isAdmin(me);
    // an app and the lists it is under are known by the handles they were born with, so a renamed app keeps its page and its place
    const rows = await q(`SELECT u.id, u.handle, ${born.BORN('u')} AS born, u.name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\n', 1) AS about,
        ARRAY(SELECT ${born.BORN('g')} FROM mench.links x JOIN mench.users g ON g.id = x.user_in WHERE x.user_out = u.id AND x.post_in IS NULL AND x.post_out IS NULL) AS groups,
        ARRAY(SELECT g.name FROM mench.links x JOIN mench.users g ON g.id = x.user_in WHERE x.user_out = u.id AND x.post_in IS NULL AND x.post_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%' ORDER BY x.id LIMIT 1) AS powers,
        ARRAY(SELECT ${born.BORN('g')} FROM mench.links x JOIN mench.users g ON g.id = x.user_in WHERE x.user_out = u.id AND x.post_in IS NULL AND x.post_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%' ORDER BY x.id LIMIT 1) AS powerborn,
        ARRAY(SELECT x.user_in FROM mench.links x WHERE x.user_out = u.id AND x.type = ${pub.INCLUDE} AND x.post_in IS NULL AND x.post_out IS NULL) AS ids,
        EXISTS (SELECT 1 FROM mench.links x JOIN mench.links gx ON gx.user_out = x.user_in AND gx.user_in = $3 AND gx.type = ${pub.INCLUDE} AND gx.post_in IS NULL AND gx.post_out IS NULL
          WHERE x.user_out = u.id AND x.type = ${pub.INCLUDE} AND x.post_in IS NULL AND x.post_out IS NULL) AS connector
      FROM mench.links l JOIN mench.users u ON u.id = l.user_out
      WHERE l.user_in = $1 AND l.type = ${pub.INCLUDE} AND l.post_in IS NULL AND l.post_out IS NULL AND u.id <> $1      -- placed under @apps: another kind of link (a site that blocks @apps from its menu) is not
        AND NOT EXISTS (SELECT 1 FROM mench.links c WHERE c.user_out = u.id AND c.user_in = ANY($2))         -- a person listed under @apps is not an app
      ORDER BY lower(u.name)`, [APPS_HOME, [EMAIL, PHONE], (await born.idOf(q, 'ConnectorGroups')) || 0]);
    const talks = new Map((await ai.apps()).map(a => [a.id, a]));                       // the AI apps: live where this code can speak to them, or need no key of their own
    // Apps and connectors are apart. An app that needs a connection to something outside Mench is a connector, and is in
    // Connectors alone, not in the App Store: an AI app that speaks to an outside service (ChatGPT, Claude, Gemini AI, Grok:
    // Connectors lists them under AI Models), and any app placed in one of Connectors' groups. What works on Mench itself
    // (stats, sheets, messages, All AI Agents, which asks the member's own connections) stays an app. Its page and its place
    // on the ledger are as they were.
    const connector = r => r.connector === true || !!(talks.get(Number(r.id)) || {}).service;
    const fid = await born.idOf(q, 'FeaturedApps'), featured = new Map(fid ? (await q(`SELECT user_out FROM mench.links WHERE user_in = $1 AND type = $2 AND post_in IS NULL AND post_out IS NULL ORDER BY ${ledgerOrder.UNDER('')}`, [fid, pub.INCLUDE])).map((x, i) => [Number(x.user_out), i + 1]) : []);
    // an app with a page of its own opens that page, an AI app among them (All AI Agents asks for no post)
    const connectors = new Set(rows.filter(connector).map(r => Number(r.id)));
    const apps = rows.map(r => { const bot = talks.get(Number(r.id)), own = APP_STATE[r.born], paged = !!own && own[0] === 'live' && own[1] === 'self',
        st = paged ? own : bot && (bot.service || bot.all || bot.every || bot.makes) ? ['live', '', () => Sx('SayFollowItAndConnectYourOwnKeyItAnswersTheNote4cyj', "Follow it and connect your own key: it answers the {notes} where you reference it")] : own || ['waiting', '', WAIT.new], power = (r.powers || [])[0] || '', powerBorn = (r.powerborn || [])[0] || '';      // the superpower it needs, by the name the ledger gives it today (and the handle it was born with)
      const to = st[1] === 'self' ? r.handle : String(st[1] || '').startsWith('@') ? (rows.find(x => x.born === st[1].slice(1).toLowerCase()) || {}).handle : '';      // a page's address is the handle of its app, as the ledger spells it today
      return { id: Number(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about, status: st[0], href: st[1] === '/' ? '/' : to ? '/' + to.toLowerCase() : bot && st[0] === 'live' ? '/@' + r.handle : '', note: st[2] ? st[2]() : '', power, powerBorn, ai: !!bot || undefined,
        hidden: r.groups.some(g => /^hiddenapps?$/.test(g)), featured: featured.get(Number(r.id)) || 0, scheduled: r.groups.includes('cronjobs'),      // featured: its place on @FeaturedApps, from 1
        inputs: INPUTS[(r.ids || []).map(Number).find(id => INPUTS[id] !== undefined)] || '',
        // where the app opens once it has what it asks for: an address with {post} or {user} in it, or what the page does with them
        open: st[0] !== 'live' || paged ? '' : bot ? 'ask:{post}' : APP_OPEN[r.born] || '' }; })
      .map(a => ({ ...a, inputs: a.open ? ['post', 'user'].filter(k => a.open.includes('{' + k + '}')).join(' ') : a.href ? '' : a.inputs }));      // what it is asked before it opens; an app that opens at its own address asks for nothing
    const real = apps.filter(a => a.status !== 'word' && !connectors.has(a.id)).map(({ powerBorn, ...a }) => ({ ...a, held: powerBorn === 'superpowerofideation' }));
    // An app under a superpower is an administrator's, but for the one superpower a member can hold today: Ideation, which
    // makes users, so New User is in the App Store of a member who holds it
    const ideation = !admin && !!me && real.some(a => a.held && a.power) ? await holds(me.id, 'SuperpowerOfIdeation').catch(() => false) : false;
    return { admin, apps: (admin ? real : real.filter(a => a.status === 'live' && (a.href || a.open) && !a.hidden && (!a.power || (ideation && a.held)))).map(({ held, ...a }) => a) };
  }
  return { appsOnPost, opensOn, APP_STATE, apps };
};
