// Mench web server: the web app, the protocol engine, sign-in, and a read API over the ledger's caches.
// One server answers for many domains. Each domain is a user on the ledger (mench.com is @MENCH),
// and the request's host name decides whose home page loads.
const http = require('http');
const fs = require('fs');
const path = require('path');
const applayer = require('./applayer');                      // the app layer: which app the work in hand belongs to, said on every chain
const ledgerOrder = require('./ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const menuTrees = require('./menus');              // the menus the ledger holds: a list under an app's user, and the trees of several levels

const WEB = path.join(__dirname, 'web');
const pageparts = require('./pageparts');                   // the page's code: its parts (page/, apps/<id>.page.js), joined in the order page/order.json lists them
const FILES = { '/engine/mench.js': path.join(__dirname, 'engine', 'mench.js'), '/mydata.js': path.join(__dirname, 'apps', '7663199.browser.js'), '/knowledge.js': path.join(__dirname, 'apps', '7694820.browser.js') };   // (the script My Data reads a member's files with, in their browser)
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon' };

/* ---------- the database ---------- */
let pool = null, pagePool = null, slowPool = null, answerPool = null;
const reading = new (require('node:async_hooks').AsyncLocalStorage)();      // whether the work in hand answers a page that only reads (GET)
if (process.env.DATABASE_URL) {
  const { Pool } = require('pg');
  const url = process.env.DATABASE_URL, ssl = /render\.com/.test(url) ? { rejectUnauthorized: false } : false;
  // PostgreSQL compiles a question it takes for a costly one before it runs it (jit). The site's questions are long and their
  // answers short: gathering a member's notifications took 0.3 seconds and compiling the question 3.9 (22 December 2026).
  const options = '-c jit=off';
  pool = new Pool({ connectionString: url, max: 8, ssl, options });
  pool.on('error', e => console.error('database', e.message));
  // Everything this pool sends, itself or through a connection taken from it, carries the app the work in hand belongs to:
  // each mench.append leaves as mench.append_via(app, ...), so every chain says the app it was written through (applayer.js).
  applayer.track(pool);
  // What a page reads goes through six connections of its own, and the database stops a question there after thirty seconds.
  // Between 18 and 22 December 2026 one count of a member's notes ran for hours; eight of those held every connection there
  // was, and mench.com answered nobody for nearly eight hours in all. What is written, and what works by itself, never waits
  // for a page's question now, and no page waits longer than that for another's.
  pagePool = new Pool({ connectionString: url, max: 6, ssl, options, statement_timeout: 30000, connectionTimeoutMillis: 30000 });
  pagePool.on('error', e => console.error('database', e.message));
  applayer.track(pagePool);
  // One page reads the ledger itself, the one large table, narrowed however its reader asks (see chains, below). It does so
  // through two connections of its own, each stopped by the database after five seconds, so it cannot slow the rest of the site.
  slowPool = new Pool({ connectionString: url, max: 2, ssl, options, statement_timeout: 5000, connectionTimeoutMillis: 8000 });
  slowPool.on('error', e => console.error('database', e.message));
  // The posts AI answers write go through three connections of their own (Shervin, 16 December 2026, 12:16 pm: "Answers
  // take turns"). A post asked of every model version writes a hundred posts and more within a minute, and every one
  // waits for the ledger's writer lock holding a connection. Through the pages' own eight they left none to read with:
  // on 16 December, while one loop's 42 answers were written, 24 of 125 addresses did not answer Test Cases within five
  // seconds. Two are written at a time (ai.js, writing), and each chain still says its app.
  answerPool = new Pool({ connectionString: url, max: 3, ssl, options });
  answerPool.on('error', e => console.error('database', e.message));
  applayer.track(answerPool);
}
const q = async (sql, args = []) => { const at = Date.now(); try { return (await (pagePool && reading.getStore() ? pagePool : pool).query(sql, args)).rows; } finally { if (Date.now() - at > 3000) slow(sql, Date.now() - at); } };
// A question that took more than three seconds is named in the log, so it is found there and not by whoever waits for it: the
// question as the code asks it, never what it was asked about, and the same one once in ten minutes.
const slowSaid = new Map();
function slow(sql, ms) {
  const line = String(sql).replace(/'[^']*'/g, "'…'").replace(/\d{4,}/g, '#').replace(/\s+/g, ' ').trim(), k = line.slice(0, 120);
  if (Date.now() - (slowSaid.get(k) || 0) < 600000) return;
  if (slowSaid.size > 500) slowSaid.clear();
  slowSaid.set(k, Date.now());
  console.warn('[slow] ' + (ms / 1000).toFixed(1) + ' s: ' + line.slice(0, 260));
}
// Claims (claims.js): what this server is doing that no other may do meanwhile (a loop being run, a background job that is
// one server's at a time). Each is a lock held on one connection this server keeps for that alone, so no page waits for
// it, and every claim is free the moment the server stops: that is how a run its server left unfinished is known.
const claimsOf = require('./claims');
const claims = claimsOf({ log: line => console.log('[claims] ' + line), open: async () => {
  const { Client } = require('pg'), url = process.env.DATABASE_URL; if (!url) throw new Error('there is no database');
  const c = new Client({ connectionString: url, ssl: /render\.com/.test(url) ? { rejectUnauthorized: false } : false, connectionTimeoutMillis: 8000, keepAlive: true, application_name: 'mench claims' });
  await c.connect(); return c; } });
// A read through those two connections. Its lists stop after one page of rows, so where a database compiles its plans
// first that costs more than it saves: each connection is told so once. A reader who has waited eight seconds for a
// connection is told the ledger is busy, and the queue does not grow without end.
const lq = async (sql, args = []) => {
  const client = await slowPool.connect().catch(e => { throw Object.assign(new Error('The ledger is busy: ' + e.message), { status: 503, say: Sx('SayTheLedgerIsBusyJustNowTryAgainInAMoment78np', "The ledger is busy just now. Try again in a moment") }); });
  try {
    if (!client.plain) { await client.query('SET jit = off').catch(() => {}); client.plain = true; }
    return (await client.query(sql, args)).rows;
  } finally { client.release(); }
};
const pub = require('./publish');
const engine = require('./skills'), core = engine.reads({ AnswerALoopWithTrueNumbers: { needs: 'email', may: 'loops', lists: { numbers: 'name, now, before?, growth?' } } });      // skills.js: every instruction the site works by is a skill on the ledger, kept in memory. What a loop's agent is told is one
pub.editWith({ check: (id, parsed) => engine.refusal(id, parsed), changed: id => { engine.changed(id).catch(e => console.error('[skills] not read again: ' + e.message)); } });      // a change of one that loses what the code needs is not taken; one that is taken is followed at once
const answersOf = require('./answers');                       // several answers to one post, kept as one value (13 December)
const registry = require('./registry');
const born = require('./born');                              // a user the code knows by name is found by the handle it was born with: every handle can change
const wording = require('./words');                           // the texts the site writes in its own words, each a user on the ledger
const Sx = require('./say');                                  // ...and the server's own among them: what it answers, as the ledger has it today
const apiv1 = require('./apps/3901682');                           // the API: one table of endpoints, read by the gateway, the API app's page, /api.md and /openapi.json
const oauth = require('./oauth');                           // signing an AI agent in to this site: OAuth 2.1, as the Model Context Protocol asks for it
const mcp = require('./mcp');                               // /mcp: the same endpoints as tools inside an agent
const a2aOf = require('./a2a');                             // /a2a and its Agent Card: this site as an agent other agents call (Shervin, 10 December)
const leftmenu = require('./leftmenu');                    // the left menu: the users the ledger places under @LeftMenu, in its order
const fontsOf = require('./fonts');                          // the header font, the body font and the size of the text, as the ledger says
const ranges = require('./ranges');                          // "over what time": the choices the ledger lists under @TimeRange, and the stretch a page asks for
const agentsOf = require('./apps/3467947');                       // All AI Agents: its users, the posts that say how to connect each agent, and what its page shows
// Administrators, as the ledger says (Shervin, 12 December 2026: "ADMINS should be removed, and instead, we should consider
// whoever is following this superpower of ideation as the admin ... only the ones who are also following active humans").
// An administrator is a member who holds @SuperpowerOfIdeation (placed under it or following it) and is an active human:
// placed under @ActiveUsers, or under another list @ActiveSubscriber ("Active Humans") holds. There is no setting for it.
// This one set, shared by every module, is filled from the ledger before sign-in opens and read again every minute, and a
// member is checked afresh as they sign in or join, so their session is given what the chain says they are (readAdmins,
// checkAdmin below).
const ADMINS = new Set();
// An administrator signed in on the site, or acting through an API key that was made as Administrator. A key made for less
// carries none of its member's administrator rights, whatever it asks for (apps/3901682.js).
const isAdmin = me => !!me && ADMINS.has(Number(me.id)) && !(me.viaKey && me.scope !== 'admin');

// Type ids are users on the ledger. These are the ones the read side needs to know by name.
const T = { seen: 1309378, next: 4228, mention: 31835, pin: 34513, start: 4235, startUser: 4235, cont: 4559, choose: 7712, agree: 42292, save: 12896, reply: 31834,
  domains: 14870, background: 28621, single: 6684, multi: 7231, text: 6683, required: 28239,
  // groups the sheet of a post reads: the types that mean a member went through a post, the kinds of number a column adds up,
  // the references that make a post or a user a column, and the apps (an app is not a column)
  interactions: 3470619, adds: 39609, sheetPosts: 2108854, sheetUsers: 2108865, apps: 6287,
  blackFont: 30984 };                                        // @HomeBlackFont: a site listed under it has a bright home picture, so its menu and name are written in black
const LIMITS = [43513, 27984, 26600, 43514, 40791, 44161, 44162, 40793];   // any of these on a post closes it to visitors who are not signed in
const OPEN = `NOT EXISTS (SELECT 1 FROM mench.links x WHERE x.post_in = p.id AND x.type = ANY($L))`;
// Who may open a post behind a limit: its author, an administrator, and a member the post itself names with an
// "Admin User" link (_@, a user permission on the ledger). An AI's answer to a limited post keeps its limits and names
// the member who asked this way, so they can read it. `who` is a member's id, or a query parameter such as '$4'.
const GRANT = 3453361, NAMED = 27984;                         // NAMED: Includes Any (;@). A member a post names this way, by their own user, may read it:
// that is what a direct or group message is (see the messages part of the api). The members a group holds are not checked yet.
// Who a limited post opens to, besides its author: a member it names with ;@ or _@, a member placed under a user it names
// with ;@ (Includes Any), and a member placed under every user it names with :@ (Includes All). "Placed under" is an Include
// link from the group to the member, which only the group's own side writes (an administrator), never a member's press.
const ALL_OF = 43513;
// A source a note names may be a team with teams above and under it (Shervin, 18 December 2026, 5:50 am: "they get to access all
// the subteams ... a parent ... would contain all the members of all the subteams"): a note kept to a team opens to whoever is
// placed in it, in a team under it, or in a team above it. Whom a reader stands with that way is teams.js, worked out once for
// a question. No note names a visitor, so nothing is asked for one.
const teams = require('./teams'), given = require('./given');      // and whom its work is given to (given.js), who reads it whatever its limits
const GRANTED = (alias, who) => { const w = typeof who === 'string' && who[0] === '$' ? who : Number(who) || 0; if (!w) return 'false';
  const stands = teams.STANDS_WITH(w);
  return `EXISTS (SELECT 1 FROM mench.links gr WHERE gr.post_in = ${alias}.id AND gr.user_out IS NULL AND gr.post_out IS NULL AND (
    (gr.type IN (${[...given.TYPES(), NAMED].join(', ')}) AND gr.user_in = ${w}) OR (gr.type = ${NAMED} AND gr.user_in IN ${stands})
    OR (gr.type = ${ALL_OF} AND NOT EXISTS (SELECT 1 FROM mench.links ga WHERE ga.post_in = ${alias}.id AND ga.type = ${ALL_OF} AND ga.user_out IS NULL AND ga.post_out IS NULL AND ga.user_in IS NOT NULL AND ga.user_in <> ${w} AND ga.user_in NOT IN ${stands}))))`; };

// Who may see a file. A photo, a video or a voice note is a source of its own, and until 22 December 2026 every one of them
// stood open to everyone: a photo sent in a private task or a message was listed under @Image and found by a search, signed in
// or not. A file is read by whoever may open a note that shows it, by who sent it, and by an administrator. One that no note
// shows is its sender's alone. SQL over a source named `a`; `mine` is the reader's id, 0 for a visitor.
const FILE_SEEN = (a, mine) => { const w = Number(mine) || 0, lim = `'{${LIMITS.join(',')}}'::bigint[]`;
  return `(coalesce(${a}.cover, '') !~ '^(https?:/)?/' OR ${a}.creator = ${w} OR NOT ${IS_FILE.replace(/\bu\.id\b/g, a + '.id')}
    OR EXISTS (SELECT 1 FROM mench.links fs JOIN mench.posts p ON p.id = fs.post_in WHERE fs.user_in = ${a}.id AND fs.user_out IS NULL AND fs.post_out IS NULL AND (${OPEN.replace('$L', lim)}${w ? ` OR p.creator = ${w} OR ${GRANTED('p', w)}` : ''})))`; };
const fileShut = async (id, me) => !(me && isAdmin(me)) && !(await q(`SELECT 1 FROM mench.users u WHERE u.id = $1 AND ${FILE_SEEN('u', me ? me.id : 0)}`, [id])).length;      // a file this reader may not see

/* ---------- the pulse: how the server and every open page know the ledger has changed ---------- */
// Two of them, both read in one question, once a second at the most (pulse.js). The first, pulse(), moves with every
// chain and every write to a cache: what a page lists is read again when it moves. The second, names(), moves only with
// a chain of a user or a link between two users: what the server remembers of the ledger's names, menus and lists (legend,
// below) is read again then, and not when a post, a reply or a view is written.
const { beat, pulse, names, hush: namesHush } = require('./pulse')({ q: (sql, args) => q(sql, args), on: () => !!pool });
// the turn of a job is a link between two users that changes no name and no list: its type is found once, by the handle it was born with
async function namesQuiet() { namesHush(await born.idOf(q, 'JobRun').catch(() => 0)); }
// Called before a page or an API answer is prepared: when the pulse has moved, forget what was remembered.
async function fresh() {
  const v = await pulse();
  if (v !== beat.seen) {
    beat.seen = v; sites.at = 0; profileCounts.clear(); lists.clear(); shapeMemo.clear(); pub.forget();
    await saidNow().catch(e => console.error('[words] ' + e.message));      // what the server says in its own words follows the ledger too (say.js)
  }
  return v;
}

/* ---------- the ledger's own words ---------- */
// Nothing the site calls a thing is typed in this code. A part of the interface that stands for a user on the ledger (an
// app, an entry of a menu, a kind of link, a button) shows that user's name, cover and description, read from the ledger
// and read again when the pulse moves: rename one on the ledger and the site follows. The lists are the ledger's too,
// in its order: the number on the link that lists a user, and among equal numbers the newest link first.
// These ids are the names of the users the code has to find; what they are called is theirs to say.
const LEDGER = { stats: 33292, nodes: 28956, links: 31770, voided: 44395, chains: 4341, users: 12274, posts: 12273,
  forms: 4737, groups: 3465306, byMembers: 3469913,          // what the stats page lists under posts and under users, and the groups counted through their members
  mentionOf: 42252, placedBy: 13548,                          // the types that count as "a post of this form" and "a user of this group"
  orgTypes: 7315,                                             // @OrganizationType: the kinds of organisation (For-Profit Incorporations, LLCs, Non-Profit Organizations and so on)
  defaults: 6404, perPage: 11064, codeSeconds: 11065, nameMax: 6197, nameMin: 12232,   // @PlatformDefault holds settings as the values of its links: items a page, how long a code lasts, how long and short a name may be
  emailUs: 28614,                                             // each site's own address is the value of the link that places it under @EmailUs
  userMenu: 31916, postMenu: 31890, userOrder: 32596, postOrder: 26005,      // the two menus, and which of their entries opens first
  evenEmpty: 42945,                                           // @ShowEvenifEmpty: entries offered with nothing in them, to whoever can add to them
  followings: 42279, followers: 42373, replies: 11019, references: 12840 }; // entries of those menus that are lists of types in their own right
// The users whose names the interface borrows. Each is kept by its id on the ledger, so that a renamed handle is followed like a
// renamed name; the key is only what this code calls it. An id of 0 is a user this code writes itself (registry.js), found by its handle.
const WORDS = { Points: 0, SendPreview: 0, AIConnectionsLine: 0, CalendarShow: 0, CalendarUpcoming: 0, CalendarPast: 0, CalendarAll: 0, CalendarKinds: 0, MyCalendar: 0, LoopViewKinds: 0, LoopViewsAll: 0, LoopViewsSaid: 0, LoopViewsFound: 0, LoopViewsTrouble: 0, LoopViewsNone: 0, TaskDueGroups: 0, TasksOverdue: 0, TasksDueToday: 0, TasksDueTomorrow: 0, TasksDueThisWeek: 0, TasksDueNextWeek: 0, TasksDueLater: 0, TasksNoDueDate: 0, AIBudgetWeekly: 0, AISpendAlerts: 0, AIAppBudget: 0, AIModelBudget: 0, HiddenApp: 0, BackgroundView: 0, RunJobNow: 0, PauseJob: 0, ResumeJob: 0, AIRanking: 0, RankedThings: 0, CodeSandbox: 0, CodeRuns: 0, AIWorkflow: 0, AIBilledTo: 0, AITeam: 0, AIPacks: 0, AIGuardrails: 0, AIMask: 0, AIMaskWords: 0, AINeverSend: 0, AINeverAnswer: 0, AIBudgetAnswer: 0, AILoopEvery: 0, AnswerSeconds: 0, BestAnswer: 0, FailedAnswer: 0, ActionRounds: 0, AIContext: 0, AIInstructions: 0, AISkills: 0, AIMemory: 0, AIKnowledge: 0, CachedInputTokens: 0, Auto: 0, AIHarness: 0, AIRouting: 0, RouteBalanced: 0, RouteLowestCost: 0, RouteBestQuality: 0, RouteMyPicks: 0, AIFallback: 0, FallbackOn: 0, FallbackOff: 0, AIBudgetDaily: 0, AIBudgetMonthly: 0, AIBudgetSpent: 0, BudgetStop: 0, BudgetCheapest: 0,
  LeftMenuEditor: 0, LeftMenuWidgets: 0, AIChats: 0, MyData: 0, MultiCalendar: 0, Licenses: 0, TaskMapper: 0, CustomFields: 0, Expenses: 0, PayrollExpense: 0, DuplicateContacts: 0, ContextHub: 0, ContextCosts: 0, CustomAgents: 0, KnowledgeSources: 0, Distill: 0, ModelArena: 0, ShareResults: 0, ContextStore: 0, ContextServer: 0, AIReview: 0, AIConsensus: 0, AgentNotebooks: 0, ThreadMemory: 0, DefaultAI: 0, SupplyOrders: 0, HomeIssues: 0, Access: 0, Pricing: 0, HostFinance: 0, Owners: 0, HostReports: 0, Today: 0, Unassign: 0, Unassigned: 0, MessagesSnoozed: 0, MessagesConversationMenu: 0, MessagesMarkRead: 0, MessagesSnooze: 0, MessagesPriority: 0, MessagesStar: 0, MessagesMarkDone: 0, MessagesMore: 0, MessagesSummarize: 0, MessagesTranslate: 0, MessagesAssignTo: 0, MessagesSnooze1Hour: 0, MessagesSnooze3Hours: 0, MessagesSnooze6Hours: 0, MessagesSnooze12Hours: 0, MessagesSnooze24Hours: 0, MessagesSnooze48Hours: 0, MessagesSnoozeCustom: 0, MessagesShow: 0, MessagesShowEvery: 0, MessagesShowUnread: 0, MessagesShowPriority: 0, MessagesShowStarred: 0, MessagesShowAssigned: 0, PrimaryLanguage: 0, ConversationSummary: 0, CalendarViews: 0, CalendarMonthView: 0, CalendarWeekView: 0, CalendarDayView: 0, CalendarSettings: 0, CalendarWeekStarts: 0, CalendarWeekStartsSunday: 0, CalendarWeekStartsMonday: 0, CalendarWeekStartsSaturday: 0, CalendarOpensOn: 0, CalendarOpensMonth: 0, CalendarOpensWeek: 0, CalendarOpensDay: 0, CalendarTimeFormat: 0, CalendarTime12Hour: 0, CalendarTime24Hour: 0, CalendarWeekends: 0, CalendarWeekendsShown: 0, CalendarWeekendsHidden: 0, CalendarDayStartsAt: 0, CalendarDayFrom7: 0, CalendarDayFrom6: 0, CalendarDayFrom8: 0, CalendarDayFrom9: 0, CalendarDayFromMidnight: 0, CalendarPastEvents: 0, CalendarPastGray: 0, CalendarPastHidden: 0, CalendarWrittenPosts: 0, CalendarWrittenShown: 0, CalendarWrittenHidden: 0, CalendarWeekNumbers: 0, CalendarWeekNumbersHidden: 0, CalendarWeekNumbersShown: 0, Payroll: 0, GenieCommissionRate: 0, LoginAs: 0, Forms: 0, Drive: 0, Agreements: 0, AgreementSign: 0, InSync: 0, LastSyncedOrUsed: 0, fork: 0, PMSActions: 0, ConnectorRequests: 0, ArtificialAnalysis: 0, ArenaAI: 0, ReleasedOn: 0, IntelligenceIndex: 0, CostPerTask: 0, TimePerTask: 0, FirstTokenSeconds: 0, OutputSpeed: 0, ArenaScore: 0, ModelPromo: 0, InputPrice: 0, OutputPrice: 0, Listings: 0, People: 0, Reservations: 0, Channels: 0, ListingChannels: 0, GenieActivated: 0, Guests: 0, TeamUsers: 0, HomeOwners: 0, Vendors: 0, PhoneBook: 0, TestCases: 0, TestRunAgain: 0, TestCopyFailures: 0, API: 0, AllAIAgents: 3467947, PartialAccess: 0, FullAccess: 0, FeaturedApps: 30841, PMSImporter: 0, ConnectorPermissions: 0, ConnectorNone: 0, ConnectorRead: 0, ConnectorReadWrite: 0, PMSApps: 0, PMSConnections: 0, PMSObjects: 0, PMSConnect: 0, PMSPreview: 0, PMSRemove: 0, PMSImport: 0, PMSStop: 0, PMSUpdate: 0, PMSUpdateSchedule: 0, PMSCompanyOf: 0, PMSChangePrices: 0, PMSPriceChanges: 0, PMSOccupancy: 0, PMSChanges: 0, PMSWebhook: 0, PMSLines: 0, PMSAssistant: 0, PMSSendMessage: 0, PMSCall: 0, PMSNewThread: 0, PhoneNumbers: 0, PMSTexts: 0, ArchivedTasks: 0, UnassignedTasks: 0, TaskCalendar: 0, Notifications: 0, calendar: 0, tasks: 0, StartAfter: 0, TimeTracking: 0, PendingTasks: 0, CompletedTasks: 0, todo: 0, workspace: 0, DueDate: 0, TaskStatus: 0, Pending: 0, Working: 0, Finished: 0, Cancelled: 0, HiddenTransaction: 0, feed: 0, ForYou: 0, Following: 0, Trending: 0, ShowFewer: 0, WhyThisPost: 0, CopyHandle: 0, CopyHashtag: 0, Invited: 0, InviteLink: 0, FirstSteps: 0, VerifiedWebsite: 0, VerifyWebsite: 0, MessageRequests: 0, MessageAccepted: 0, MessagesStatus: 0, MessagesPending: 0, MessagesDone: 0, MessagesAll: 0, MessagesDates: 0, MessagesAnyTime: 0, MessagesToday: 0, MessagesYesterday: 0, MessagesLast7Days: 0, MessagesLast30Days: 0, MessagesLast90Days: 0, MessagesBetweenDates: 0, MessagesGroupBy: 0, MessagesNewestFirst: 0, MessagesByDate: 0, MessagesByProperty: 0, MessagesByConnection: 0, MessagesByKind: 0, MessagesByStatus: 0, MessageReaction: 0, DownloadMyData: 0, MutedWords: 0, Reposted: 0, QuotePost: 0, Poll: 0, Draft: 0, Drafts: 0, SchedulePost: 0, VoiceNote: 0, Loops: 0, LoopRun: 0, NewLoop: 0, RunLoopNow: 0, PauseLoop: 0, ResumeLoop: 0, GenieBilling: 0, Skill: 0, GenieAI: 0, Workspaces: 0, Post: 0, Profile: 0, ChainApp: 0, RecentlyCreated: 0, Credentials: 0, AppViewed: 14067, saved: 0, moderation: 0, WhoToFollow: 0, AIUsage: 0, AllModels: 0, InputTokens: 0, OutputTokens: 0, ImagesMade: 0, VideoSeconds: 0, FlattenTree: 0, DiscoveryTreeInfo: 0, MonthlyTokens: 0, Messages: 3541686, IdeaOrphaned: 0, SourceDuplicates: 0, SourceOrphaned: 0, AIApps: 3467924, Media: 12524, FileUpload: 7637, Image: 4260, Video: 4258, Search: 7256, stats: 33292, login: 4269, logout: 7291, apps: 6287, about: 0, HomeTree: 0, LearnMore: 0, NewIdea: 44403, NewSource: 42819, username: 6197, userhandle: 32338, UserBio: 3423966, IdeaEditor: 31911, SourceEditor: 31912,
  SeeMore: 14538, ideachains: 4341, history: 3445693, doc: 44348, JSON: 44184, sheet: 13790, NextStep: 26104, start: 4235, Skip: 31022, Required: 28239, TreeMap: 44335, Youre100Done: 14730, Back: 12991, Save: 12896,
  ViewProfile: 26105, EditProfile: 42246, Home: 14565, LoginCode: 32078, EmailAddress: 3288, Phone: 4783, Undiscovered: 43010, Subscriber: 10573, posts: 12273, users: 12274, nodes: 28956, links: 31770,
  chainvoid: 44395, memory: 4527, Followings: 42279, Followers: 42373, Views: 31777, Mentions: 13550, Ideas: 4486, Follows: 32292, Quoted: 11019, Quotes: 12840,
  usercover: 6198, chainvalue: 4372, chainkey: 4370, chainusertype: 4593, chainuserinput: 4366, chainuseroutput: 4429, ApplyChanges: 14039, CancelEditing: 40639, SourceAdd: 14421, Updated: 14424,
  LinkSource: 26013, Unlink: 10673, DeleteIdea: 42648, SourceDeleted: 42649,
  FilterBy: 32599, SortBy: 32598, ExcludesAny: 43514,
  VoteUp: 42292, Follow: 3453406, Subscribe: 32486, Mute: 42580, Block: 3484679, ReportUser: 3464720, ReportPost: 3464734, PublicReply: 31834 };
// The fields of a chain. The ledger lists them under @ideachains, each a user with its own name and icon; this says which
// column of a chain each of those users stands for. The ledger page shows the fields the ledger lists, in the ledger's order.
const CHAIN_FIELD = new Map([[4367, 'id'], [44395, 'voids'], [4362, 'time'], [4593, 'type'], [14870, 'site'], [4364, 'by'], [4366, 'ui'], [4429, 'uo'], [4368, 'pi'], [4369, 'po'], [4370, 'num'], [4372, 'value']]);
const asWord = u => ({ id: Number(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: String(u.bio || '').split('\n')[0] });
const lists = new Map();                                     // a user's list, remembered until the pulse moves
async function under(id) {
  if (lists.has(id)) return lists.get(id);
  const rows = (await q(`SELECT u.id, u.handle, u.name, u.cover, u.bio, l.value FROM mench.links l JOIN mench.users u ON u.id = l.user_out
    WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY ${ledgerOrder.UNDER('l')}`, [id, pub.INCLUDE])).map(r => ({ ...asWord(r), value: r.value || '' }));
  lists.set(id, rows);
  return rows;
}
// Which link types are hidden: the users the ledger places under @HiddenTransaction (registry.js writes it once). Every other
// type is public: whoever can open the user or post on each end of a link may read it. A hidden link is read by the member who
// made it, the user or post on its other end, and administrators. Until the ledger holds the list, the types it starts with.
const HIDDEN_START = [44176, 14067, 3459270, 32486, 42580, 3484679, 1309378, 3112531, 29399, 27676, 31840, 12896, 4235, 4559, 7712, 31022, 44245, 26595, 3484644, 3464720, 3464734, 1734047];
let hiddenMemo = { key: '', set: null };
async function hiddenTypes() {
  const key = await pulse();
  if (hiddenMemo.set && hiddenMemo.key === key) return hiddenMemo.set;
  const h = await born.idOf(q, 'HiddenTransaction');                                   // by the handle it was born with: it may be renamed
  const set = new Set(h ? (await under(h)).map(x => x.id) : HIDDEN_START);
  hiddenMemo = { key, set };
  return set;
}
// Until 10 December 2026 a hidden link was written with a random value of its own, so that its hash could not be matched
// against a guess ("this member just viewed that post"). No chain carries a hash any more, so a hidden link is written
// without one. The values written before stay where they are, and are kept off every page (NOISE).
const NOISE = /^\u2063[0-9a-f]{32}$/;
const noise = async () => null;
let legendMemo = { key: '', data: null, busy: null, busyKey: '', built: 0, at: 0 };
const forestMemo = new Map();                                // the tree a home page opens on, until what it shows changes
// What a home page shows changes only when the ledger's content does: a chain of a type that is not hidden (a view, a
// listing, a walk's step are hidden, and come by the hundred). The newest such chain is the "content pulse": the home
// pages (their posts and the tree they open on) are kept until it moves, then made again, by a warmer that runs every
// few seconds for the sites read lately, so a visitor nearly never waits for them (Shervin, 8 December).
const cpMemo = { at: 0, v: '', busy: null };
async function contentPulse() {
  if (!pool) return '';
  if (Date.now() - cpMemo.at < 1500) return cpMemo.v;
  if (!cpMemo.busy) cpMemo.busy = (async () => {
    try { const hide = [...await hiddenTypes()]; const [r] = await q(`SELECT id FROM mench.chains WHERE NOT (type = ANY($1::bigint[])) ORDER BY id DESC LIMIT 1`, [hide.length ? hide : [0]]); cpMemo.v = String(r ? r.id : 0); }
    catch (e) { /* keep the last reading */ }
    cpMemo.at = Date.now(); cpMemo.busy = null;
  })();
  await cpMemo.busy; return cpMemo.v;
}
const homeMemo = new Map();                                   // site id -> { cp, feed, at }; the first batch of a home page's posts
const homeRead = new Map();                                   // site id -> the site, and when its home was last read
async function homeFeed(site, before) {
  if (/^\d{1,18}$/.test(before || '')) return api.feed(site, before);          // the batches after the first are read as asked
  const cp = await contentPulse(), h = homeMemo.get(site.id);
  homeRead.set(site.id, { site, at: Date.now() });
  if (h && h.cp === cp) return h.feed;
  const feed = await api.feed(site);
  homeMemo.set(site.id, { cp, feed, at: Date.now() });
  return feed;
}
// The warmer: a home page read in the last hour is made again as soon as its content changes. A background job
// (@JobHomePages, every four seconds): what it makes is not said, turn by turn, and a turn that fails is.
async function warmHomes() {
  if (!pool || !state.ledger) return '';
  const cp = await contentPulse();
  for (const [id, r] of homeRead) {
    if (Date.now() - r.at > 3600000) { homeRead.delete(id); continue; }
    const h = homeMemo.get(id);
    if (h && h.cp === cp) continue;
    const feed = await api.feed(r.site); homeMemo.set(id, { cp, feed, at: Date.now() });
    if (r.site.homeKind === 'tree') await api.forest(r.site).catch(() => {});
  }
  return '';
}
// A list of the ledger with what the composer needs to offer each entry: its handle to reference, its name, cover and first line.
// The AI apps as the composer offers them: each app, and under it its versions, newest first, to reference one by one.
async function aiList() {
  const l = await ledgerList(3467924);
  // what each is, for the menu that marks and sorts out what a post references (13 December, 1:19 pm): an app that answers
  // (agent), @AllAIAgents (all), or the one that asks every model of every app (every); the others add to how a post is answered
  const kinds = l ? new Map((await ai.apps()).map(a => [a.id, a.all ? 'all' : a.every ? 'every' : a.dflt ? 'default' : a.service ? 'agent' : ''])) : new Map();
  // The AI commands (harness.js; Shervin, 13 December, 3:35 pm: "create a new reference list under the AI agents of the new
  // post ... This allows the user to see these special AI references"). The list @AIApps holds is no entry to reference:
  // it is given apart, by its own name, with the commands under it in its own order, and the writing window lists them
  // under the AI apps. What a post references to change how its AIs answer is one of those users, and nothing else.
  const cid = l ? await ai.commandsId().catch(() => 0) : 0;
  if (cid && l.items.some(u => Number(u.id) === cid)) { l.items = l.items.filter(u => Number(u.id) !== cid); l.commands = await ledgerList(cid); }
  if (l) for (const u of l.items) { u.role = kinds.get(Number(u.id)) || undefined; const vs = await ai.versions(u); if (!vs.length) continue;
    // each with the day it came out, the most recently released first (Shervin, 13 December); one with no day keeps its place after them
    const out = await models.released(vs.map(v => v.id)).catch(() => new Map());
    u.versions = vs.map((v, i) => ({ handle: v.handle, name: v.name, cover: v.cover, model: v.model, released: out.get(v.id) || undefined, i }))
      .sort((a, b) => String(b.released || '').localeCompare(String(a.released || '')) || a.i - b.i).map(({ i, ...v }) => v); }
  return l;
}
// The form types, set right on the ledger as @Shervin (13 December 2026, 1:33 to 1:36 pm):
//   "Rename Start to Start Form and rename event to Event RSVP."
//   "Text Upload ... can be achieved by selecting both File Upload and Text Answer together ... we can completely remove
//    and delete Text Upload." It is taken off the list of forms; a post that still references it asks for a file and for
//    words, as those two together do (apps/44328.js).
//   "View per start should not be a form type, but rather it should be a setting that gets applied to every single form
//    type ... such as required." It is taken off the list of forms, placed under the settings of forms, and under every
//    form the ledger lists, so the composer suggests it with each. A form listed later gets it at the next start; one it
//    was taken off by hand is left alone (a placement the ledger ever held is not made again).
// Each step writes only what is not so yet.
async function formTypesSetRight() {
  const log = line => console.log('[forms] ' + line), base = { domain: HOME.id, creator: HOME.id, log };
  // (17 December 2026, 1:51 pm: "You're going to rename forms to 'human replies', and forms are basically ways to collect
  // human replies": the list of forms itself, which the writing window heads the left side of its Reply menu with. Its
  // handle and its description stay as they are.)
  const named = await registry.rename(pool, { ...base, names: [['start', 'Start', 'Start Form', 'Shervin'], ['Event', 'Event', 'Event RSVP', 'Shervin'], ['FormBuilder', 'Form Builder', 'Human Replies', 'Shervin']] });
  // (1:32 pm: "Remove the poll functionality ... still have the poll functionality, but in the form of single choice or
  // multiple choice": @Poll leaves the list of forms too; a post that references it already keeps its votes)
  const off = await registry.unlist(pool, { ...base, lists: [['PostType', ['TextUpload', 'ViewPerStart', 'Poll'], 'Shervin']] });
  const per = await born.idOf(q, 'ViewPerStart').catch(() => 0);
  let made = { users: 0, links: 0 };
  if (per) {
    const forms = await q(`SELECT l.user_out AS id FROM mench.links l WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY ${ledgerOrder.UNDER('l')}`, [4737, pub.INCLUDE]);
    made = await registry.model(pool, { ...base, spec: { users: [], place: [[FORM_SETTINGS, Number(per), null], ...forms.filter(f => Number(f.id) !== Number(per)).map(f => [Number(f.id), Number(per), null])] } });
    if (made.links) log('@ViewPerStart is a setting of ' + (made.links - 1 < 0 ? 0 : made.links) + ' placements: under the settings of forms and under each form');
  }
  if (off.length || made.links || named.length) { lists.clear(); settingsMemo.key = null; beat.at = 0; }
}
// The settings of each form, read from the ledger: a user placed under a form (a user under @PostType) that is also placed
// under @FormSettings (user 42179) is a setting of that form, in the order the form lists them. What a setting takes is the
// data type it is placed under (a user under @DataTypes): a number, a date, a time, words. A setting under none is a switch,
// on when it is referenced. The composer's guide shows a form's settings once that form is chosen.
const FORM_SETTINGS = 42179, DATA_TYPES = 4592;
// How many posts a post leads to, itself included: each post is visited once, however many paths lead to it, so posts
// that lead back together cost no more than any others (following every path instead grows twice over at each such fork).
const REACH = `WITH RECURSIVE t(id) AS (SELECT $1::bigint UNION SELECT l.post_out FROM t JOIN mench.links l ON l.post_in = t.id AND l.type = ANY (ARRAY[$2]::bigint[]) AND l.post_out IS NOT NULL) SELECT count(*) AS n FROM t`;
const settingsMemo = { key: '', data: null };
// Everything the writing window's menus hold that the legend does not, in one light read (Shervin, 14 December 2026, 2:20
// am: "when creating a new post, all of the post menu, its submenu items, and the information icons need to be preloaded,
// cached, saved, and instantly available because that menu is so broadly used"): the marks of the @ and # menus (read
// from the type tree, where /api/stats counted the whole ledger to give them), every form's settings, and what each entry
// of every menu is, as its information button says it: the forms, the AI apps, their versions, the AI commands, the marks
// and the settings. Read again when the ledger moves; the page keeps it, and reads it at its start.
const writeMemo = { key: '', data: null, busy: null };
const tipOf = bio => { const b = String(bio || '').trim(); return b.length > 280 ? b.slice(0, 279).trimEnd() + '…' : b; };      // as a glance says it
async function writeMenu() {
  const key = String(await names());                         // the kinds of link, the forms, the AI: users and the links between them, so the second pulse
  if (writeMemo.data && writeMemo.key === key) return writeMemo.data;
  if (writeMemo.busy) return writeMemo.busy;
  writeMemo.busy = (async () => {
    const t = await pub.types(q), fs = await formSettings(), L = (await legend()).lists || {};
    const kinds = t.kinds.filter(k => k.key === 'mentions' || k.key === 'ideas').map(k => ({ key: k.key, types: k.types.filter(x => x.prefix !== null).map(x => ({ mark: x.prefix + x.sign, name: x.name, handle: x.handle })) }));
    const handles = new Set(), add = h => { if (h) handles.add(String(h).toLowerCase()); };
    for (const k of kinds) for (const x of k.types) add(x.handle);
    for (const list of Object.values(fs.forms || {})) for (const x of list) add(x.handle);
    for (const l of [L.forms, L.ai, L.ai && L.ai.commands]) if (l) { add(l.handle); for (const u of l.items || []) { add(u.handle); for (const v of u.versions || []) add(v.handle); } }
    { const walk = n => { add(n.handle); (n.kids || []).forEach(walk); }; Object.values((await legend()).tree || {}).filter(n => n.kids).forEach(walk); }      // every entry of the bar, as the ledger holds its tree (menus.js)
    const tips = {};
    if (handles.size) for (const u of await q(`SELECT handle, name, bio FROM mench.users WHERE lower(handle) = ANY($1)`, [[...handles]])) tips[u.handle.toLowerCase()] = [u.name || u.handle, tipOf(u.bio)];
    return { at: Date.now(), kinds, fs, tips };
  })();
  try { const data = await writeMemo.busy; writeMemo.key = key; writeMemo.data = data; return data; } finally { writeMemo.busy = null; }
}
// The apps a visitor is sent to sign in for: the ones the ledger lists under @RequireMemberApps that have a page of their own
// here, by the address each has today, with the address of the sign-in page. Read again only when the ledger moves.
// The left menu, as a site or a member shapes it (Shervin, 7 December): the menu's own apps show unless the site or the
// member blocks them; an app the member follows is added. A site follows or blocks as any user does: its own user.
// An app a site follows is in the menu of everyone there who can open it (Shervin, 8 December: PMS Importer on Talk To
// Genie): `members` says it asks for a sign-in, `gated` that it sits under a superpower, so is for administrators for now.
const menuMemo = new Map();
// A member holds a superpower when they are placed under it or follow it (Shervin, 12 December 2026: "the superpower of
// ideation, which basically means they follow that"). @SuperpowerOfIdeation is who may make new users: the New User
// button under the left menu is theirs, and only theirs. The superpower's id is read once in ten minutes, since finding a
// user by the handle it was born with reads every user (decision 38); whether a member holds it is asked each time.
const powerIds = new Map();
async function powerId(power) {
  const key = power.toLowerCase(), had = powerIds.get(key);
  let id = had && Date.now() - had.at < 600000 ? had.id : 0;
  if (!id) { id = Number(await born.idOf(q, power).catch(() => 0)) || 0; powerIds.set(key, { id, at: Date.now() }); }
  return id;
}
async function holds(uid, power) {
  if (!uid) return false;
  const id = await powerId(power);
  if (!id) return false;
  return (await q(`SELECT 1 FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL LIMIT 1`, [id, uid, [pub.INCLUDE, social.TYPE.follow]])).length > 0;
}
// A post's words cut short for a glance, never inside a reference to a user or a post, nor an address (Shervin, 12 December):
// the cut moves to just before it, or just after when before would leave too little, then to the end of a word near it
function cleanCut(text, most) {
  const t = String(text || '');
  if (t.length <= most) return t;
  let at = most - 1;
  const spans = [];
  for (const m of t.matchAll(/(^|[\s(\[{"'])([+\-!?:;.,|=_~^*]?[@#][A-Za-z0-9][A-Za-z0-9._]{0,80})/g)) spans.push([m.index + m[1].length, m.index + m[0].length]);
  for (const m of t.matchAll(/https?:\/\/\S+/g)) spans.push([m.index, m.index + m[0].length]);
  for (const [from, to] of spans) if (at > from && at < to) { at = from >= most * 0.6 ? from : to; break; }
  if (at >= t.length) return t;
  const space = Math.max(t.lastIndexOf(' ', at), t.lastIndexOf('\n', at));
  if (space > at * 0.85) at = space;
  for (const [from, to] of spans) if (at > from && at < to) at = from;
  return t.slice(0, at).trimEnd() + '…';
}
async function menuOf(uid) {
  if (!uid) return { hide: [], add: [] };
  const key = await pulse(), m = menuMemo.get(uid);
  if (m && m.key === key) return m.data;
  const rows = await q(`SELECT l.type, u.handle, u.name, coalesce(u.cover, '') AS cover, ${born.BORN('u')} AS born,
      EXISTS (SELECT 1 FROM mench.links m WHERE m.user_in = $5 AND m.user_out = u.id AND m.type = $4 AND m.post_in IS NULL AND m.post_out IS NULL) AS members,
      EXISTS (SELECT 1 FROM mench.links x JOIN mench.users g ON g.id = x.user_in WHERE x.user_out = u.id AND x.type = $4 AND x.post_in IS NULL AND x.post_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%') AS gated
    FROM mench.links l JOIN mench.users u ON u.id = l.user_in
    WHERE l.user_out = $1 AND l.type = ANY($2) AND l.post_in IS NULL AND l.post_out IS NULL
      AND EXISTS (SELECT 1 FROM mench.links a WHERE a.user_in = $3 AND a.user_out = u.id AND a.type = $4 AND a.post_in IS NULL AND a.post_out IS NULL) ORDER BY l.id`, [uid, [social.TYPE.follow, social.TYPE.block], APPS_HOME, pub.INCLUDE, Number(await born.idOf(q, 'RequireMemberApps').catch(() => 0)) || 0]);
  const page = r => { const st = APP_STATE[r.born]; return st && st[0] === 'live' && st[1] === 'self'; };
  const data = { hide: [...new Set(rows.filter(r => Number(r.type) === social.TYPE.block).map(r => r.born))],
    add: rows.filter(r => Number(r.type) === social.TYPE.follow && page(r)).map(r => ({ born: r.born, handle: r.handle, name: r.name || r.handle, cover: r.cover, href: '/' + String(r.handle).toLowerCase(), members: !!r.members, gated: !!r.gated })) };
  if (menuMemo.size > 2000) menuMemo.clear();
  menuMemo.set(uid, { key, data });
  return data;
}
// Putting in order who follows a user (Shervin, 8 December; 55 since 10 December). A list of 55 or fewer can be sorted by hand by the
// user itself, whoever made it, or an administrator: each link gets the num of its place, 1, 2, 3 ... (a link is changed by
// writing it again with the new num, voiding the old one, oldest first). Reset writes every num back to 0, the order of a
// list never sorted, in which the newest come first. A list whose links carry private values (an AI key) is not sorted,
// since writing them again would copy a member's private value into a chain someone else wrote.
const ORDER_MOST = 55;
async function orderOf(me, handle) {
  if (!me) throw new pub.Say(Sx('SaySignInFirst', "Sign in first"));
  const [u] = await q(`SELECT id, handle, name, creator FROM mench.users WHERE lower(handle) = lower($1)`, [String(handle || '').replace(/^@/, '')]);
  if (!u) throw new pub.Say(Sx('SayNoUserIsCalled2wgl', "No user is called @{}", handle));
  if (!(me.admin || me.id === Number(u.id) || Number(u.creator) === me.id)) throw new pub.Say(Sx('SayOnlyWhoeverMadeItOrAnAdministratorPutsItsLis7org', "Only @{}, whoever made it, or an administrator puts its list in order", u.handle));
  const types = await followTypes(true);
  const rows = await q(`SELECT l.id, l.type, l.num, l.user_out, l.value, o.handle, o.name, coalesce(o.cover, '') AS cover,
      (SELECT c.time FROM mench.chains c WHERE c.id = (SELECT min(f.id) FROM mench.chains f WHERE f.type = l.type AND f.user_in = l.user_in AND f.user_out = l.user_out AND f.post_in IS NULL AND f.post_out IS NULL)) AS since
    FROM mench.links l JOIN mench.users o ON o.id = l.user_out WHERE l.user_in = $1 AND l.type = ANY($2) AND l.post_in IS NULL AND l.post_out IS NULL
    ORDER BY ${ledgerOrder.UNDER('l')} LIMIT ${ORDER_MOST + 1}`, [u.id, types]);
  return { u, rows };
}
async function orderRead(me, handle) {
  const { u, rows } = await orderOf(me, handle);
  await privateFields();
  return { user: { handle: u.handle, name: u.name || u.handle }, most: ORDER_MOST, too: rows.length > ORDER_MOST, sorted: rows.some(r => Number(r.num) > 0), hidden: rows.some(r => r.value && hiddenValue({ type: r.type, user_in: u.id })),
    rows: rows.slice(0, ORDER_MOST).map(r => ({ link: String(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover, num: Number(r.num) || 0, since: r.since, kind: (viaOf(Number(r.type)) || {}).name || '' })) };
}
async function orderSave(site, me, body) {
  const { u, rows } = await orderOf(me, body.user);
  if (rows.length > ORDER_MOST) throw new pub.Say(Sx('SayThisListHoldsMoreThanTooManyToPutInOrderByHa7oae', "This list holds more than {}, too many to put in order by hand", ORDER_MOST));
  await privateFields();
  if (rows.some(r => r.value && hiddenValue({ type: r.type, user_in: u.id }))) throw new pub.Say(Sx('SayThisListHoldsPrivateValuesSoItIsNotPutInOrde2ctk', "This list holds private values, so it is not put in order by hand"));
  const byId = new Map(rows.map(r => [String(r.id), r]));
  let want;
  if (body.reset) want = rows.filter(r => Number(r.num) > 0).sort((a, b) => new Date(a.since) - new Date(b.since)).map(r => [r, 0]);      // oldest first, so the newest stay first
  else {
    const ids = Array.isArray(body.links) ? body.links.map(String) : [];
    if (ids.length !== rows.length || new Set(ids).size !== ids.length || ids.some(id => !byId.has(id))) throw new pub.Say(Sx('SayTheListChangedWhileItWasBeingSortedOpenItAga6yun', "The list changed while it was being sorted. Open it again"));
    want = ids.map((id, i) => [byId.get(id), i + 1]).filter(([r, n]) => Number(r.num) !== n);
  }
  if (!want.length) return { ok: true, chains: 0 };
  const client = await pool.connect();
  try {
    await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
    for (const [r, n] of want) await client.query(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7, p_voids => $8)`, [site.id, me.id, Number(r.type), u.id, Number(r.user_out), n, r.value, Number(r.id)]);
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  beat.at = 0; profileCounts.clear();
  console.log('[order] @' + u.handle + ': ' + (body.reset ? 'order reset' : 'put in order') + ' by @' + me.handle + ', ' + want.length + ' links written again');
  return { ok: true, chains: want.length };
}
// The member's Appearance (a field of their profile): 'light', 'dark', or '' for as the device is set
// The widths a member keeps the second menus at (@SecondMenuWidth): { tasks: 260, messages: 320 }
const SIDE_KINDS = ['tasks', 'messages'];
async function widthsOf(uid) {
  const f = await born.idOf(q, 'SecondMenuWidth').catch(() => 0); if (!f) return {};
  const [r] = await q(`SELECT value FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND post_in IS NULL AND post_out IS NULL ORDER BY id DESC LIMIT 1`, [f, uid, pub.INCLUDE]);
  const out = {}; for (const m of String((r && r.value) || '').matchAll(/([a-z]+)=(\d{2,4})/g)) if (SIDE_KINDS.includes(m[1])) out[m[1]] = Number(m[2]);
  return out;
}
async function widthSave(site, me, body) {
  const kind = String(body.kind || ''), w = Math.round(Number(body.width));
  if (!SIDE_KINDS.includes(kind) || !(w >= 160 && w <= 560)) throw new pub.Say(Sx('SayAWidthIs160To560Pixels0c6a', "A width is 160 to 560 pixels"));
  const f = await born.idOf(q, 'SecondMenuWidth'); if (!f) throw new pub.Say(Sx('SayTheWidthIsNotSetUpOnThisLedgerYet', "The width is not set up on this ledger yet"));
  const client = await pool.connect(); const run = async (sql, args) => (await client.query(sql, args)).rows;
  try {
    await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
    const had = await run(`SELECT id, value FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [f, me.id, pub.INCLUDE]);
    const now = {}; for (const h of had) for (const m of String(h.value || '').matchAll(/([a-z]+)=(\d{2,4})/g)) if (SIDE_KINDS.includes(m[1])) now[m[1]] = Number(m[2]);
    if (now[kind] === w) { await client.query('COMMIT'); return { ok: true, widths: now, chains: 0 }; }
    now[kind] = w;
    const value = SIDE_KINDS.filter(k => now[k]).map(k => k + '=' + now[k]).join(' ');
    for (const h of had) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, pub.VOID, h.id]);
    await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [site.id, me.id, pub.INCLUDE, f, me.id, value]);
    await client.query('COMMIT');
    return { ok: true, widths: now, chains: had.length + 1 };
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
}
// A verified website (Shervin, 8 December). A member names a domain; the site gives them a token made from who they are
// and the domain; they put it in a TXT record of the domain, or in a file at /.well-known/mench-verify.txt; the site looks
// for it and, finding it, places the member under @VerifiedWebsite with the domain as the link's value, written by the
// site itself, so nobody can write their own. The file is fetched only from a public address, over https, with no redirect
// followed and a few kilobytes read, so the check cannot be turned on the server's own network.
const dns = require('dns').promises, https = require('https'), net = require('net');
const domainOf = v => { const d = String(v || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[\/?#].*$/, '').replace(/^www\./, '').replace(/\.$/, ''); return d.length <= 253 && /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(d) ? d : ''; };
const websiteToken = async (uid, domain) => 'mench-verify=' + (await sign('website:' + uid + ':' + domain)).replace(/[^A-Za-z0-9]/g, '').slice(0, 32);
const privateIp = ip => { const v4 = net.isIPv4(ip) ? ip : (/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip) || [])[1];
  if (v4) { const [a, b] = v4.split('.').map(Number); return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 || b === 0)) || (a === 198 && (b === 18 || b === 19)); }
  const x = ip.toLowerCase(); return x === '::' || x === '::1' || /^f[cd]/.test(x) || /^fe[89ab]/.test(x) || /^ff/.test(x) || /^2001:db8/.test(x) || /^64:ff9b/.test(x); };
async function websiteProof(domain, token) {
  const stub = DEV && process.env.VERIFY_STUB ? JSON.parse(process.env.VERIFY_STUB) : null;      // a test's stand-in for the outside world: { "example.com": "mench-verify=..." }
  if (stub) return String(stub[domain] || '').includes(token) ? 'dns' : '';
  for (const name of [domain, '_mench.' + domain]) { try { if ((await dns.resolveTxt(name)).some(parts => parts.join('').includes(token))) return 'dns'; } catch (e) { /* no record there */ } }
  try {
    const found = await dns.lookup(domain, { all: true });
    if (!found.length || found.some(a => privateIp(a.address))) return '';
    const text = await new Promise(done => {
      const req = https.request({ host: found[0].address, family: found[0].family, servername: domain, port: 443, method: 'GET', path: '/.well-known/mench-verify.txt', headers: { host: domain, 'user-agent': 'Mench website check (https://mench.com)', accept: 'text/plain' }, timeout: 6000 }, r => {
        if (r.statusCode !== 200) { r.resume(); return done(''); }
        let got = ''; r.setEncoding('utf8'); r.on('data', d => { got += d; if (got.length > 4096) { req.destroy(); done(got); } }); r.on('end', () => done(got));
      });
      req.on('timeout', () => { req.destroy(); done(''); }); req.on('error', () => done('')); req.end();
    });
    return String(text).includes(token) ? 'file' : '';
  } catch (e) { return ''; }
}
// Drafts and scheduling (Shervin, 8 December). A draft is a link of the hidden type @Draft at its writer: the words (and
// the poll with them) as its value, read by its writer alone (@Draft is under @PrivateValues, so no list shows it), and
// a draft that is to be published later carries its time as the link's number, in seconds. Nothing of a draft is a post
// until it is published.
const DRAFT_MOST = 50, DRAFT_AHEAD = 366 * 86400000;
const draftKey = async (id, json) => JSON.stringify(json);
// (A draft kept on 8 December could hold the further posts of a thread. Threads were retired the next day: those posts are
// read as the rest of the draft's words, so nothing a member wrote is lost.)
const draftRead = async (id, value) => { try { const j = value ? JSON.parse(value) : null; if (j && Array.isArray(j.thread)) { j.text = [j.text, ...j.thread].filter(x => String(x || '').trim()).join('\n\n'); delete j.thread; } return j; } catch (e) { return null; } };
const DRAFT_ROWS = `l.user_in = $1 AND l.type = $1 AND l.post_in IS NULL AND l.post_out IS NULL`;
async function drafts(me) {
  const t = await born.idOf(q, 'Draft').catch(() => 0); if (!t) return { ok: true, drafts: [] };
  const rows = await q(`SELECT l.id, l.num, l.value, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE ${DRAFT_ROWS} AND l.user_out = $2 ORDER BY l.id DESC LIMIT ${DRAFT_MOST}`, [t, me.id]);
  const out = [];
  for (const r of rows) { const j = await draftRead(me.id, r.value); if (!j) continue;
    out.push({ id: String(r.id), text: String(j.text || ''), hashtag: j.hashtag || '', options: j.options || null, multi: !!j.multi, when: null, late: j.late || null, error: j.error || '', saved: r.time }); }
  return { ok: true, drafts: out };
}
async function draftSave(site, me, body) {
  const t = await born.idOf(q, 'Draft').catch(() => 0); if (!t) throw new pub.Say(Sx('SayDraftsAreNotSetUpOnThisLedgerYet', "Drafts are not set up on this ledger yet"));
  const id = /^\d{1,18}$/.test(String(body.id || '')) ? String(body.id) : null, lines = v => String(v ?? '').replace(/\r/g, '').slice(0, 20000);
  let kept = null, when = null;
  if (!body.remove) {
    const text = lines(body.text);
    const options = (Array.isArray(body.options) ? body.options : []).slice(0, 12).map(o => String(o).replace(/\s+/g, ' ').trim().slice(0, 200)).filter(Boolean);
    if (!text.trim()) throw new pub.Say(Sx('SayWriteSomethingFirst', "Write something first"));
    // (Scheduling a draft was taken out on 9 December, at Shervin's word: a draft is kept, and published by its writer.)
    const hashtag = /^[A-Za-z0-9]{1,55}$/.test(String(body.hashtag || '').replace(/^#/, '')) ? String(body.hashtag).replace(/^#/, '') : '';
    kept = await draftKey(me.id, { text, hashtag, options, multi: !!body.multi, host: site.host });
  }
  const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
  try {
    await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
    const have = await run(`SELECT l.id FROM mench.links l WHERE ${DRAFT_ROWS} AND l.user_out = $2`, [t, me.id]);
    if (id && !have.some(h => String(h.id) === id)) { if (body.remove) { await client.query('COMMIT'); return { ok: true, chains: 0 }; } }
    else if (id) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, LEDGER.voided, id]);
    let made = null;
    if (kept) {
      if (have.length - (id && have.some(h => String(h.id) === id) ? 1 : 0) >= DRAFT_MOST) throw new pub.Say(Sx('SayYouHaveDraftsPublishOrDeleteOneFirst57i0', "You have {} drafts. Publish or delete one first", DRAFT_MOST));
      [{ id: made }] = await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7) AS id`, [site.id, me.id, t, t, me.id, when ? Math.floor(when / 1000) : null, kept]);
    }
    await client.query('COMMIT'); beat.at = 0;
    return { ok: true, id: made ? String(made) : null, when };
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
}
// Loops (Shervin, 9 December). A loop is a post that references @Loops on a line of its own, followed by when to run as
// the five fields of a cron expression, read in UTC ("@Loops 0 9 * * *"). That line is an ordinary reference: the rest of
// the line is the value of the link, as for any @ that opens a line. Twice a minute the server looks at every such link,
// and for each whose time has come it does what publishing the post did: the AI apps the post references answer it
// afresh, shown the whole tree it starts, on the writer's own keys.
//
// Every run is a view (Shervin, 11 December, 5:00 pm; apps/3904406.js): a link of the hidden type @LoopRun, one of the @Views,
// at the post, with the minute as its number. Who wrote it is who started that run: the Loops app when its time came,
// the member who ran it by hand. A run that found nothing to add or change is a blank view; one that added or changed
// something carries what, as its value; one that could not do its work says why ("Not done: …"). A loop its member
// paused (a link of the hidden type @LoopPaused at the post, voided to resume) is passed over when its time comes.
const cron = require('./apps/3904406.cron'), loops = require('./apps/3904406');
const LOOP_MOST = 30, LOOP_WAIT = 3 * 3600 * 1000;
const LOOP_HELP = 'is followed by when to run, as five cron fields in UTC: minute, hour, day of month, month, day of week. "@Loops 0 9 * * *" runs every day at 9:00, "@Loops */15 * * * *" every 15 minutes';
const loopSpec = value => cron.parse(String(value || '').trim().split(/\s+/).slice(0, 5).join(' '));
async function loopLinks(only) {
  const id = await born.idOf(q, 'Loops').catch(() => 0); if (!id) return [];
  const kinds = (await pub.types(q)).kinds.find(k => k.key === 'mentions').types.map(x => x.id);
  const rows = await q(`SELECT l.post_in AS post, l.value, p.hashtag, p.creator, p.version FROM mench.links l JOIN mench.posts p ON p.id = l.post_in
    WHERE l.user_in = $1 AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL AND l.type = ANY($2)${only ? ' AND p.creator = $3' : ''}
      -- a post a model wrote is never a loop, whatever its words (an answer that repeated its question's @Loops line became one on 12 December)
      AND NOT EXISTS (SELECT 1 FROM mench.links lv JOIN mench.users v ON v.id = lv.user_in WHERE lv.user_out = p.creator AND lv.type = ${pub.INCLUDE} AND lv.post_in IS NULL AND lv.post_out IS NULL AND ${born.BORN('v')} LIKE '%versions')
      ORDER BY l.id DESC`, only ? [id, kinds, only] : [id, kinds]);
  const out = [], met = new Set();
  for (const r of rows) {
    if (met.has(String(r.post)) || engine.isCore(r.post)) continue; met.add(String(r.post));                 // one schedule a post: its first @Loops line (a skill about loops is no loop)
    const value = r.value;
    out.push({ post: Number(r.post), hashtag: r.hashtag, creator: Number(r.creator), version: r.version, value: String(value || '').trim(), spec: loopSpec(value) });
  }
  return out;
}
// the users a loop's post references, each once
const loopRefs = async post => (await q(`SELECT DISTINCT user_in FROM mench.links WHERE post_in = $1 AND user_in IS NOT NULL AND user_out IS NULL AND post_out IS NULL`, [post])).map(r => Number(r.user_in));
// the loops among these posts that are paused: { post → { link, by, at } }
async function loopPaused(posts) {
  const type = await born.idOf(q, 'LoopPaused').catch(() => 0), out = new Map(); if (!type || !posts.length) return out;
  for (const r of await q(`SELECT l.id, l.post_out, c.time, u.handle FROM mench.links l JOIN mench.chains c ON c.id = l.id JOIN mench.users u ON u.id = l.creator
    WHERE l.type = $1 AND l.post_out = ANY($2::bigint[]) AND l.post_in IS NULL AND l.user_out IS NULL ORDER BY l.id`, [type, posts])) out.set(Number(r.post_out), { link: Number(r.id), by: r.handle, at: r.time });
  return out;
}
// ---- the credentials vault (Shervin, 11 December 6:37 pm, 12 December 3:48 pm): apps/5840354.js ----
// A member's own credentials, each a link of the hidden type @VaultEntry from the member to themselves with a locked
// value. Open to a member who holds the superpower of Ideation, signed in on the site: never through an API key, an
// agent or a loop, and no AI is shown one. The list gives every field but the password and the notes; those two are
// opened one credential at a time, sixty an hour at the most.
const vault = require('./apps/5840354'), VAULT_MOST = 5000, VAULT_AT_ONCE = 500, vaultOpened = new Map();
async function vaultFor(me) {
  if (!me || me.viaKey || me.viaLoop) throw new pub.Say(Sx('SaySignInOnTheSiteToOpenYourVault', "Sign in on the site to open your vault"));
  if (!(await holds(me.id, 'SuperpowerOfIdeation').catch(() => false))) throw new pub.Say(Sx('SayTheVaultIsForMembersWhoHoldTheSuperpowerOfId0raw', "The vault is for members who hold the superpower of Ideation"));
  const type = Number(await born.idOf(q, 'VaultEntry').catch(() => 0)) || 0; if (!type) throw new pub.Say(Sx('SayTheVaultIsNotSetUpOnThisLedgerYet', "The vault is not set up on this ledger yet"));
  return { type, root: (await keys()).root };
}
const vaultRows = (run, type, me, id) => run(`SELECT l.id, l.value, (SELECT time FROM mench.chains c WHERE c.id = l.id) AS at FROM mench.links l WHERE l.type = $1 AND l.user_in = $2 AND l.user_out = $2 AND l.post_in IS NULL AND l.post_out IS NULL${id ? ' AND l.id = $3' : ''} ORDER BY l.id DESC`, id ? [type, me.id, id] : [type, me.id]);
async function vaultList(me) {
  const { type, root } = await vaultFor(me), rows = [];
  for (const r of await vaultRows(q, type, me)) try { const e = vault.open(root, me.id, r.value); rows.push({ id: String(r.id), title: e.title, url: e.url, username: e.username, password: !!e.password, notes: !!e.notes, at: r.at }); }
    catch (e) { rows.push({ id: String(r.id), title: Sx('SayACredentialThatCouldNotBeOpened', "A credential that could not be opened"), url: '', username: '', password: false, notes: false, at: r.at, broken: true }); }
  rows.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
  return { ok: true, total: rows.length, rows };
}
async function vaultDo(site, me, body = {}) {
  const { type, root } = await vaultFor(me);
  if (body.reveal) {                                                                   // one credential's password and notes, for its owner
    const hour = Math.floor(Date.now() / 3600000), had = vaultOpened.get(me.id), n = had && had.hour === hour ? had.n : 0;
    if (n >= 60) throw new pub.Say(Sx('SaySixtyCredentialsAnHourAreOpenedAtTheMostTryA0v4l', "Sixty credentials an hour are opened at the most. Try again later"));
    const [r] = /^\d{1,18}$/.test(String(body.reveal)) ? await vaultRows(q, type, me, Number(body.reveal)) : [];
    if (!r) throw new pub.Say(Sx('SayThatCredentialIsNotInYourVault', "That credential is not in your vault"));
    vaultOpened.set(me.id, { hour, n: n + 1 }); if (vaultOpened.size > 5000) vaultOpened.clear();
    const e = vault.open(root, me.id, r.value); console.log('[vault] member ' + me.id + ' opened credential ' + r.id);
    return { ok: true, id: String(r.id), password: e.password, notes: e.notes };
  }
  // An export or pasted cells: `read` says what was found in it (which column is which, how many, the first few by name),
  // `import` keeps them. Nothing of it is logged, and no AI is shown any of it: the columns are told by their headings.
  if (typeof body.read === 'string' || typeof body.import === 'string') {
    const text = String(body.read ?? body.import); if (text.length > 4000000) throw new pub.Say(Sx('SayThatIsTooMuchAtOnceBringItInAsSmallerParts7bnv', "That is too much at once: bring it in as smaller parts"));
    const rows = vault.table(text), cols = vault.columns(rows), list = vault.entries(rows, cols);
    if (!list.length) throw new pub.Say(Sx('SayNoCredentialWasFoundInThatItNeedsAColumnForT8cev', "No credential was found in that: it needs a column for the name or site, and one for the user name or the password"));
    if (list.length > 2000) throw new pub.Say(Sx('SayCredentialsAreBroughtInAtOnceAtTheMost00xy', "{} credentials are brought in at once at the most", 2000));
    if (typeof body.read === 'string') return { ok: true, found: list.length, headed: cols.headed, columns: Object.fromEntries(vault.FIELDS.map(f => [f, cols.map[f] >= 0 ? (cols.headed ? String(rows[0][cols.map[f]] || '').trim().slice(0, 40) : String(cols.map[f] + 1)) : ''])),
      noPassword: list.filter(e => !e.password).length, sample: list.slice(0, 6).map(e => ({ title: e.title, username: e.username, url: e.url })) };
    body = { add: list, many: true };
  }
  const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
  try {
    await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
    let chains = 0;
    const put = async e => { await run(`SELECT mench.append($1, $2, $3, p_user_in => $2, p_user_out => $2, p_value => $4)`, [site.id, me.id, type, vault.lock(root, me.id, e)]); chains++; };
    if (Array.isArray(body.add)) {
      if (!body.many && body.add.length > VAULT_AT_ONCE) throw new pub.Say(Sx('SayCredentialsAreAddedAtOnceAtTheMost6xxz', "{} credentials are added at once at the most", VAULT_AT_ONCE));
      const list = body.add.map(vault.clean).filter(Boolean); if (!list.length) throw new pub.Say(Sx('SayGiveACredentialANameOrASiteAndSomethingToSig74vy', "Give a credential a name or a site, and something to sign in with"));
      const have = await vaultRows(run, type, me); if (have.length + list.length > VAULT_MOST) throw new pub.Say(Sx('SayAVaultHoldsCredentialsAtTheMost367j', "A vault holds {} credentials at the most", VAULT_MOST));
      // one already kept, the same in every field, is not kept twice: an export brought in again adds only what is new
      const seen = new Set(); for (const r of have) try { seen.add(JSON.stringify(vault.open(root, me.id, r.value))); } catch (e) {}
      let same = 0; for (const e of list) { const k = JSON.stringify(e); if (seen.has(k)) { same++; continue; } seen.add(k); await put(e); }
      await client.query('COMMIT'); if (chains) beat.at = 0;
      console.log('[vault] member ' + me.id + ' added ' + chains + ' credentials' + (same ? ', ' + same + ' already kept' : ''));
      return { ok: true, added: chains, same, ...(await vaultList(me)) };
    }
    const id = /^\d{1,18}$/.test(String(body.remove || body.edit || '')) ? Number(body.remove || body.edit) : 0, [r] = id ? await vaultRows(run, type, me, id) : [];
    if (!r) throw new pub.Say(Sx('SayThatCredentialIsNotInYourVault', "That credential is not in your vault"));
    if (body.edit) {                                                                   // a field left out keeps what it held
      const was = vault.open(root, me.id, r.value), now = vault.clean({ ...was, ...Object.fromEntries(vault.FIELDS.filter(f => typeof body[f] === 'string').map(f => [f, body[f]])) });
      if (!now) throw new pub.Say(Sx('SayGiveACredentialANameOrASiteAndSomethingToSig74vy', "Give a credential a name or a site, and something to sign in with"));
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $2, p_user_out => $2, p_value => $4, p_voids => $5)`, [site.id, me.id, type, vault.lock(root, me.id, now), r.id]); chains++;
    } else { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, pub.VOID, r.id]); chains++; }
    await client.query('COMMIT'); beat.at = 0;
    console.log('[vault] member ' + me.id + (body.edit ? ' changed' : ' removed') + ' credential ' + r.id);
    return { ok: true, ...(await vaultList(me)) };
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
}
// Every credential of a member, opened, for the server alone: Mench for Chrome asks whether what was just typed into a site
// is kept already, changed or new (apps/7722704.js check), and is told only that. Never sent to a page or a browser.
async function vaultEntries(me) {
  const { type, root } = await vaultFor(me), out = [];
  for (const r of await vaultRows(q, type, me)) try { const e = vault.open(root, me.id, r.value); out.push({ id: String(r.id), title: e.title, url: e.url, username: e.username, password: e.password }); } catch (e) { /* one that cannot be opened is no match */ }
  return out;
}
// ---- pins in the left menu (Shervin, 12 December 2026, 1:31 and 3:48 pm) ----
// A member pins any user, or any post they can read, in their own left menu. A user is shown by its name with the number
// of posts it wrote; a post by its hashtag alone, with the number of posts in the tree it leads to (itself counted). A pin
// is a link of the type @MenuPin: user_in the user and user_out the member, or user_in the member at post_in.
const PINS_MOST = 24;
async function pinType() { return Number(await born.idOf(q, 'MenuPin').catch(() => 0)) || 0; }
async function pinsOf(me) {
  const type = await pinType(); if (!type || !me) return { ok: true, pins: [], most: PINS_MOST };
  const users = await q(`SELECT l.id, l.num, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, (SELECT count(*) FROM mench.posts p WHERE p.creator = u.id) AS n
    FROM mench.links l JOIN mench.users u ON u.id = l.user_in WHERE l.type = $1 AND l.user_out = $2 AND l.post_in IS NULL AND l.post_out IS NULL`, [type, me.id]);
  // a post has no picture of its own: a hashtag, or the picture of the AI app it references (Shervin, 13 December, 2:17 pm)
  const posts = await q(`SELECT l.id, l.num, p.id AS post, p.hashtag, (SELECT coalesce(a.cover, '') FROM mench.links m JOIN mench.links ai ON ai.user_in = $4 AND ai.user_out = m.user_in AND ai.type = $5 AND ai.post_in IS NULL AND ai.post_out IS NULL
        JOIN mench.users a ON a.id = m.user_in WHERE m.type = $6 AND m.post_in = p.id AND m.user_out IS NULL AND m.post_out IS NULL ORDER BY m.id LIMIT 1) AS cover
    FROM mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.type = $1 AND l.user_in = $2 AND l.user_out IS NULL AND l.post_out IS NULL
    AND (p.creator = $2 OR ${OPEN.replace('$L', '$3')} OR ${GRANTED('p', '$2')})`, [type, me.id, LIMITS, ai.AI_APPS, pub.INCLUDE, T.mention]);
  for (const p of posts) p.n = Number((await q(REACH, [p.post, T.next]))[0].n);
  const placed = x => x.num === null || x.num === undefined ? null : Number(x.num);
  // in the order of their places among the menu's entries; one with no place yet (pinned before places were kept) comes after
  return { ok: true, most: PINS_MOST, pins: [...users.map(u => ({ id: Number(u.id), num: placed(u), kind: 'user', handle: u.handle, name: u.name, cover: u.cover, count: Number(u.n) })),
    ...posts.map(p => ({ id: Number(p.id), num: placed(p), kind: 'post', hashtag: p.hashtag, cover: p.cover || '', count: p.n }))].sort((a, b) => (a.num ?? 1e9) - (b.num ?? 1e9) || a.id - b.id).map(({ id, ...x }) => x) };
}
// Every pin of a member's menu written in one go, each with its place in the one order of apps, users and posts (Shervin,
// 13 December 2026, 2:17 pm: "The post and user pins are going to be sorted in between the apps that are pinned as well").
// `wanted`: [{ kind: 'user' | 'post', name, num }]. A pin that keeps its place is left as it is; one that moves is written
// again with its new number over the old link; one that is no longer wanted is voided. Inside the menu's own write.
async function pinsPlace(run, site, me, wanted) {
  const type = await pinType();
  if (!type) { if (wanted.length) throw new pub.Say(Sx('SayPinsAreNotSetUpOnThisLedgerYet', "Pins are not set up on this ledger yet")); return 0; }
  if (wanted.length > PINS_MOST) throw new pub.Say(Sx('SayAMenuHoldsPinsAtTheMost4v9u', "A menu holds {} pins at the most", PINS_MOST));
  const now = await run(`SELECT l.id, l.num, l.user_in, l.post_in FROM mench.links l WHERE l.type = $1 AND ((l.user_out = $2 AND l.post_in IS NULL) OR (l.user_in = $2 AND l.post_in IS NOT NULL AND l.user_out IS NULL)) AND l.post_out IS NULL`, [type, me.id]);
  const kept = new Set(); let chains = 0;
  for (const w of wanted) {
    const post = w.kind === 'post';
    if (!/^[A-Za-z0-9_]{1,80}$/.test(w.name)) throw new pub.Say(Sx('SayNameAUserAsHandleOrAPostAsHashtag9ahw', "Name a user as @handle or a post as #hashtag"));
    const [t] = post ? await run(`SELECT p.id FROM mench.posts p WHERE lower(p.hashtag) = lower($1) AND (p.creator = $2 OR ${OPEN.replace('$L', '$3')} OR ${GRANTED('p', '$2')})`, [w.name, me.id, LIMITS])
      : await run(`SELECT id FROM mench.users WHERE lower(handle) = lower($1)`, [w.name]);
    if (!t) throw new pub.Say(post ? Sx('SayIsNotAPostYouCanOpen7ji5', "#{} is not a post you can open", w.name) : Sx('SayIsNotAUser0d4h', "@{} is not a user", w.name));
    const had = now.find(l => !kept.has(l.id) && (post ? String(l.post_in) === String(t.id) : l.post_in === null && String(l.user_in) === String(t.id)));
    if (had) { kept.add(had.id); if (had.num !== null && Number(had.num) === w.num) continue; }
    await run(post ? `SELECT mench.append($1, $2, $3, p_user_in => $2, p_post_in => $4, p_num => $5, p_voids => $6)` : `SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $2, p_num => $5, p_voids => $6)`, [site.id, me.id, type, t.id, w.num, had ? had.id : null]); chains++;
  }
  for (const l of now) if (!kept.has(l.id)) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, pub.VOID, l.id]); chains++; }
  return chains;
}
async function pinSet(site, me, body = {}) {
  const type = await pinType(); if (!type) throw new pub.Say(Sx('SayPinsAreNotSetUpOnThisLedgerYet', "Pins are not set up on this ledger yet"));
  const what = String(body.add || body.remove || '').trim(), add = !!body.add, post = what.startsWith('#'), name = what.replace(/^[@#]/, '');
  if (!/^[A-Za-z0-9_]{1,80}$/.test(name)) throw new pub.Say(Sx('SayNameAUserAsHandleOrAPostAsHashtag9ahw', "Name a user as @handle or a post as #hashtag"));
  const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
  try {
    await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
    const [t] = post ? await run(`SELECT p.id, p.hashtag AS name FROM mench.posts p WHERE lower(p.hashtag) = lower($1) AND (p.creator = $2 OR ${OPEN.replace('$L', '$3')} OR ${GRANTED('p', '$2')})`, [name, me.id, LIMITS])
      : await run(`SELECT id, handle AS name FROM mench.users WHERE lower(handle) = lower($1)`, [name]);
    if (!t) throw new pub.Say(post ? Sx('SayIsNotAPostYouCanOpen7ji5', "#{} is not a post you can open", name) : Sx('SayIsNotAUser0d4h', "@{} is not a user", name));
    const where = post ? `l.user_in = $2 AND l.post_in = $3 AND l.user_out IS NULL` : `l.user_out = $2 AND l.user_in = $3 AND l.post_in IS NULL`;
    const had = await run(`SELECT l.id FROM mench.links l WHERE l.type = $1 AND ${where} AND l.post_out IS NULL`, [type, me.id, t.id]);
    let chains = 0;
    if (add && !had.length) {
      const [{ n }] = await run(`SELECT count(*) AS n FROM mench.links l WHERE l.type = $1 AND ((l.user_out = $2 AND l.post_in IS NULL) OR (l.user_in = $2 AND l.post_in IS NOT NULL)) AND l.post_out IS NULL`, [type, me.id]);
      if (Number(n) >= PINS_MOST) throw new pub.Say(Sx('SayAMenuHoldsPinsAtTheMost4v9u', "A menu holds {} pins at the most", PINS_MOST));
      await run(post ? `SELECT mench.append($1, $2, $3, p_user_in => $2, p_post_in => $4)` : `SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $2)`, [site.id, me.id, type, t.id]); chains++;
    } else if (!add) for (const h of had) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, pub.VOID, h.id]); chains++; }
    await client.query('COMMIT');
    if (chains) beat.at = 0;
    return { ok: true, chains, ...(await pinsOf(me)) };
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
}
// Recently Created (Shervin, 12 December 2026, 2:14 pm): the users and posts a member made themselves, newest first, each
// as one line: a user by its picture and name, a post by the first line of its words. `total` counts all of them.
// AI Chats (Shervin, 12 December 2026, 4:44 pm): the conversations a member started with AI agents, newest first. A chat
// starts with a post of theirs that references an AI app, a version of one, or a collection of them (all agents, every
// model, @Auto), and that does not itself answer an AI's post: a reply to an answer belongs to the chat it continues. For
// each: its first line, how many answers the agents wrote anywhere under it, and which agents. Only the member's own.
async function aiChats(me, { before = '', n = 10 } = {}) {
  const from = /^\d{1,18}$/.test(String(before || '')) ? Number(before) : 0, most = Math.min(Math.max(Number(n) || 10, 1), 60), REPLY = [31834, 42337, 1734047];
  // (a command that only says something beside an AI app asks nobody: a post that references it alone starts no chat)
  const apps = (await ai.apps()).filter(a => !a.beside), sets = await api.aiSets(), appOf = new Map(apps.map(a => [Number(a.id), a]));
  for (const s of sets) for (const id of s.ids) if (!appOf.has(Number(id))) appOf.set(Number(id), s.app);
  const all = [...appOf.keys()];
  if (!all.length) return { ok: true, total: 0, rows: [], more: null };
  // the guides to connecting an agent (apps/3467947.js) reference the agent too, and are written in their writer's name: they reference @PartialAccess or @FullAccess, and are no chat
  const guides = Object.values(await born.idsOf(q, ['PartialAccess', 'FullAccess']).catch(() => ({}))).map(Number).filter(Boolean);
  // a conversation brought in from another service (apps/7663199.js) is one of them: a post of theirs that carries an import's mark. It references no agent, and its answers are the posts it leads to
  const imports = await myData.importIds(me).catch(() => []), mine = imports.length ? imports : [0];
  // (nor is a skill the core engine works by, which references what it is about: skills.js)
  const START = `p.creator = $1 AND p.body IS NOT NULL AND p.id <> ALL('{${engine.all().join(',')}}'::bigint[]) AND (${myData.BROUGHT('p', '$4')} OR (EXISTS (SELECT 1 FROM mench.links l WHERE l.post_in = p.id AND l.user_in = ANY($2::bigint[]) AND l.user_out IS NULL AND l.post_out IS NULL)
    AND NOT EXISTS (SELECT 1 FROM mench.links r JOIN mench.posts o ON o.id = r.post_out WHERE r.post_in = p.id AND r.type = ANY($3::bigint[]) AND r.user_in IS NULL AND o.creator = ANY($2::bigint[]))
    AND NOT EXISTS (SELECT 1 FROM mench.links g WHERE g.post_in = p.id AND g.user_in = ANY('{${guides.join(',')}}'::bigint[]) AND g.user_out IS NULL AND g.post_out IS NULL)))`;
  const [c] = await q(`SELECT count(*)::int AS n FROM mench.posts p WHERE ${START}`, [me.id, all, REPLY, mine]);
  const rows = await q(`SELECT p.id, p.hashtag, p.body, (SELECT time FROM mench.chains c WHERE c.id = p.id) AS at FROM mench.posts p WHERE ${START} AND ($5::bigint = 0 OR p.id < $5) ORDER BY p.id DESC LIMIT $6`, [me.id, all, REPLY, mine, from, most + 1]);
  const page = rows.slice(0, most), under = new Map();
  if (page.length) for (const r of await q(`WITH RECURSIVE t AS (SELECT p.id AS root, p.id, 0 AS depth FROM mench.posts p WHERE p.id = ANY($1::bigint[])
        UNION ALL SELECT t.root, l.post_in, t.depth + 1 FROM t JOIN mench.links l ON l.post_out = t.id AND l.type = ANY($2::bigint[]) AND l.user_in IS NULL AND l.post_in IS NOT NULL WHERE t.depth < 12)
      SELECT t.root, count(DISTINCT x.id) FILTER (WHERE x.creator = ANY($3::bigint[]))::int AS answers, max(t.id) AS last, array_agg(DISTINCT x.creator) FILTER (WHERE x.creator = ANY($3::bigint[])) AS who
        FROM t JOIN mench.posts x ON x.id = t.id GROUP BY t.root`, [page.map(r => r.id), REPLY, all])) under.set(String(r.root), r);
  const brought = imports.length && page.length ? await myData.broughtAmong(me, page.map(r => r.id)).catch(() => new Map()) : new Map();
  // its first line of words: the references a line starts with are left out (the agent it asks is shown beside it), and so is a line that is only a schedule
  const line = b => { for (const l of String(b || '').replace(/\u200b/g, '').split('\n')) { const t = l.trim().replace(/^(?:[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]+[\s,]*)+/, '').trim(); if (t && !/^[\d*\/,\- ]+$/.test(t)) return t.slice(0, 160); } return ''; };
  return { ok: true, total: Number(c.n), more: rows.length > most ? String(page[page.length - 1].id) : null,
    rows: page.map(r => { const b = brought.get(String(r.id)), u = b ? { answers: b.answers, who: b.who } : under.get(String(r.id)) || { answers: 0, who: [] }, seen = new Map();
      for (const id of u.who || []) { const a = appOf.get(Number(id)); if (a && !seen.has(a.handle)) seen.set(a.handle, { handle: a.handle, name: a.name, cover: a.cover || '' }); }
      return { id: String(r.id), hashtag: r.hashtag, line: line(r.body) || '#' + r.hashtag, at: b && b.at ? new Date(b.at).toISOString() : r.at, answers: u.answers, agents: [...seen.values()].slice(0, 4), more: Math.max(0, seen.size - 4), brought: !!b || undefined }; }) };
}
async function createdBy(me, before, n, { only = '', noFiles = false } = {}) {      // only: 'users' or 'posts'; noFiles: a file a member sent is a user too, and Drive counts it among the files
  const from = /^\d{1,18}$/.test(String(before || '')) ? Number(before) : 0, most = Math.min(Math.max(Number(n) || 10, 1), 60);
  // the texts of the site are users too, written in their writer's name by the server's own start: they are nobody's making, and are left out
  const words = Number(await born.idOf(q, 'Words').catch(() => 0)) || 0, own = a => `${a}.creator = $1 AND ${a}.id <> $1 AND NOT EXISTS (SELECT 1 FROM mench.links w JOIN mench.links ww ON ww.user_out = w.user_in AND ww.user_in = ${words} AND ww.type = ${pub.INCLUDE} AND ww.post_in IS NULL AND ww.post_out IS NULL
    WHERE w.user_out = ${a}.id AND w.type = ${pub.INCLUDE} AND w.post_in IS NULL AND w.post_out IS NULL)` + (noFiles ? ` AND NOT ${IS_FILE.replace(/\bu\.id\b/g, a + '.id')}` : '');
  const [c] = await q(`SELECT (SELECT count(*) FROM mench.users u WHERE ${own('u')}) AS users, (SELECT count(*) FROM mench.posts WHERE creator = $1) AS posts`, [me.id]);
  const rows = await q(`SELECT x.*, (SELECT time FROM mench.chains c WHERE c.id = x.id) AS at FROM (
      SELECT u.id, 'user' AS kind, u.handle AS tag, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, NULL::text AS body FROM mench.users u WHERE ${own('u')}${only === 'posts' ? ' AND false' : ''}
      UNION ALL SELECT p.id, 'post', p.hashtag, NULL, NULL, p.body FROM mench.posts p WHERE p.creator = $1${only === 'users' ? ' AND false' : ''}) x
    WHERE ($2::bigint = 0 OR x.id < $2) ORDER BY x.id DESC LIMIT $3`, [me.id, from, most + 1]);
  const line = b => (ownWords(b).split('\n').map(l => l.trim()).find(Boolean) || '').slice(0, 160);
  return { ok: true, users: Number(c.users), posts: Number(c.posts), total: Number(c.users) + Number(c.posts), more: rows.length > most ? String(rows[most - 1].id) : null,
    rows: rows.slice(0, most).map(r => r.kind === 'user' ? { kind: 'user', id: String(r.id), handle: r.tag, name: r.name, cover: r.cover, at: r.at } : { kind: 'post', id: String(r.id), hashtag: r.tag, line: line(r.body) || '#' + r.tag, at: r.at }) };
}
// ---- what a loop's agent may read, and whom a loop may email: both by the authority of the loop's writer ----
// (Shervin, 12 December 2026, 1:46 pm: "Real ledger numbers for the agent would be available only if the user initiating
// the loop (who is the creator of the post) has the authority, the superpower of ideation ... The email function should
// be available to anyone as long as that user can reference the users and posts, and they have authority over them by
// either following them, or creating them, or belonging to them." At 3:53 pm he narrowed whom a loop may email to the
// lists its writer made or administers: see loopAudience.)
// The ledger's totals now and seven days ago. "Before" counts what is here today and was already here then.
async function ledgerWeek() {
  const [r] = await q(`SELECT (SELECT count(*) FROM mench.chains) AS chains, (SELECT count(*) FROM mench.chains WHERE time <= now() - interval '7 days') AS chains0,
    (SELECT count(*) FROM mench.users) AS users, (SELECT count(*) FROM mench.users u JOIN mench.chains c ON c.id = u.id WHERE c.time <= now() - interval '7 days') AS users0,
    (SELECT count(*) FROM mench.posts) AS posts, (SELECT count(*) FROM mench.posts p JOIN mench.chains c ON c.id = p.id WHERE c.time <= now() - interval '7 days') AS posts0,
    (SELECT count(*) FROM mench.links) AS links, (SELECT count(*) FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE c.time <= now() - interval '7 days') AS links0`);
  return [[Sx('SayChains', "Chains"), 'chains'], [Sx('SaySources', "Sources"), 'users'], [Sx('SayNotes', "Notes"), 'posts'], [Sx('SayLinks', "Links"), 'links']].map(([name, k]) => { const now = Number(r[k]), before = Number(r[k + '0']);
    return { name, now, before, growth: before > 0 ? Math.round((now - before) / before * 1000) / 10 : null }; });
}
// the words a post's writer wrote: its lines that do not open with a reference
const ownWords = body => String(body || '').replace(/\u200b/g, '').split('\n').filter(l => !/^[ \t]*[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]/.test(l)).join('\n').trim();
async function loopBrief(me, loop) {
  // Whether its answer is emailed is said by the AI command the post references, @EmailAnswer (harness.js). Until 13
  // December 2026, 4:27 pm, the word "email" among the post's own words said so, a test of this code that sent mail to
  // its members: "Every time you have done this assignment of a logic to a keyword or a phrase without indicating it as
  // a Mench user ... create new users to identify that logic" (Shervin). No word of a loop written since is read for it.
  // A loop written before @EmailAnswer was could not reference it, and is read as it was written (apps/3904406.js, emails):
  // without that the loops that emailed stopped the moment the command was made, and #MondayChainReport's first run,
  // that evening at 5:01 pm, sent nothing. Its words are read only where the reference is not there.
  const mailer = (await ai.apps().catch(() => [])).find(a => a.emails);
  const referenced = !!mailer && (await q(`SELECT 1 FROM mench.links WHERE post_in = $1 AND user_in = $2 AND user_out IS NULL AND post_out IS NULL LIMIT 1`, [loop.post, mailer.id])).length > 0;
  const older = !referenced && !!mailer && loops.olderThan(loop.post, mailer.id), [was] = older ? await q(`SELECT body FROM mench.posts WHERE id = $1`, [loop.post]) : [];
  const email = loops.emails({ referenced, post: loop.post, mailer: mailer ? mailer.id : 0, words: older ? ownWords(was && was.body) : '' });
  const ideation = await holds(me.id, 'SuperpowerOfIdeation').catch(() => false), rows = ideation ? await ledgerWeek() : null, [l] = email ? await q(`SELECT handle FROM mench.users WHERE id = $1`, [(await born.idsOf(q, ['Loops'])).loops || 0]) : [], n = v => v.toLocaleString('en-US');
  const told = core('AnswerALoopWithTrueNumbers', { numbers: rows ? rows.map(r => ({ name: r.name, now: n(r.now), before: n(r.before), growth: mail.pct(r.growth) })) : [], email, loops: l ? l.handle : 'Loops' });
  return { told, rows, email };
}
// Whom a loop's email goes to: the members its post is limited to (:@ every one of these, ;@ any of these), its writer
// among them, and the writer alone when it has no limit. The writer must have authority over each user the limit names:
// they made it, they are it, or they are an administrator. One they have none over stops the email, and the run says
// which. A limit of another kind is not followed yet: the writer alone is written to.
// (Shervin, 12 December 2026, 3:53 pm: "as long as the parent list of those users is controlled, created, and admined by
// the user who is initiating the email to be sent, that's okay ... Otherwise, they don't have the authority to send that
// email to that group of users. Depending on who creates what domain, what user, and what collection of users, they
// would have authority to send newsletters, communication, email, and text to their own users." Until then following a
// user, or being placed under it, was authority too (1:46 pm); any member can follow most users, so that is taken back.)
const LOOP_EMAIL_MOST = 200;
async function loopAudience(me, post) {
  const named = await q(`SELECT l.type, u.id, u.handle, u.creator FROM mench.links l JOIN mench.users u ON u.id = l.user_in WHERE l.post_in = $1 AND l.user_out IS NULL AND l.post_out IS NULL AND l.type = ANY($2::bigint[])`, [post, LIMITS]);
  if (!named.length) return { ids: [me.id], names: [] };
  if (named.some(n => ![ALL_OF, NAMED].includes(Number(n.type)))) return { ids: [me.id], names: [], other: true };
  const refused = [];
  for (const n of named) {
    const mine = Number(n.id) === Number(me.id) || Number(n.creator) === Number(me.id) || ADMINS.has(Number(me.id));
    if (!mine) refused.push(n.handle);
  }
  if (refused.length) return { ids: [], names: named.map(n => n.handle), refused };
  const all = named.filter(n => Number(n.type) === ALL_OF).map(n => Number(n.id)), any = named.filter(n => Number(n.type) === NAMED).map(n => Number(n.id)), ids = new Set([me.id]);
  const under = `type = ${pub.INCLUDE} AND post_in IS NULL AND post_out IS NULL`;
  if (all.length) for (const r of await q(`SELECT user_out FROM mench.links WHERE ${under} AND user_in = ANY($1::bigint[]) GROUP BY user_out HAVING count(DISTINCT user_in) = $2`, [all, all.length])) ids.add(Number(r.user_out));
  if (any.length) { for (const r of await q(`SELECT user_out FROM mench.links WHERE ${under} AND user_in = ANY($1::bigint[])`, [any])) ids.add(Number(r.user_out)); for (const id of any) ids.add(id); }
  return { ids: [...ids], names: named.map(n => n.handle) };
}
// The email itself: what the agents answered in this run (the posts written since `tip` in reply to the loop's post), sent
// to each member of the audience who keeps an email address, has not turned notifications off and has not muted or blocked
// the writer. One email a member a run, two hundred members at the most.
async function loopEmail(site, me, loop, tip, brief) {
  const who = await loopAudience(me, loop.post);
  if (who.refused) return { undone: ['no email was sent: its writer has no authority over ' + who.refused.map(h => '@' + h).join(', ') + ' (only whoever made a list, or an administrator, emails its members)'] };
  // an answer is written a moment after its agent was asked, and a model may take a while: it is waited for, three minutes at the most
  let answers = [];
  for (const until = Date.now() + (brief.wait || 180000); ;) {
    answers = await q(`SELECT DISTINCT p.id, p.hashtag, p.body FROM mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.post_out = $1 AND l.type = ANY($2::bigint[]) AND l.user_in IS NULL AND l.user_out IS NULL AND p.id > $3 AND p.creator <> $4 ORDER BY p.id LIMIT 3`, [loop.post, [31834, 42337, 1734047], tip, me.id]);
    if (answers.length || Date.now() > until) break;
    await new Promise(done => setTimeout(done, 2000));
  }
  const said = answers.map(a => ownWords(a.body)).filter(Boolean);
  if (!said.length) return { undone: ['no email was sent: the agent wrote no answer'] };
  const lines = said[0].split('\n'), title = lines[0].replace(/^(subject|title)\s*:\s*/i, '').trim(), words = [lines.slice(1).join('\n').trim(), ...said.slice(1)].filter(Boolean).join('\n\n');
  const origin = 'https://' + site.host, quietTo = new Set((await q(`SELECT user_out FROM mench.links WHERE user_in = $1 AND type = ANY($2::bigint[]) AND post_in IS NULL AND post_out IS NULL`, [me.id, [social.TYPE.mute, social.TYPE.block]])).map(r => Number(r.user_out)));
  const why = Sx('SayYouGetThisEmailBecauseItWasSentByTheLoopOfOn3z0h', "You get this email because it was sent by the loop #{} of @{} on {}. To stop emails from @{}, mute them on their profile: {}/@{}", loop.hashtag, me.handle, '' + site.name + (who.names.length ? Sx('SayWhichIsLimitedToAndYouAreAmongItsMembers2mdl', ", which is limited to {}, and you are among its members", (who.names.map(h => '@' + h).join(', '))) : Sx('SayWhichYouWrote4o8u', ", which you wrote")), me.handle, origin, encodeURIComponent(me.handle));
  const n = mail.report({ site: site.name, title, words, rows: brief.rows, link: origin + '/' + answers[0].hashtag, why });
  let sent = 0, skipped = 0, failed = 0;
  for (const id of who.ids.slice(0, LOOP_EMAIL_MOST)) {
    const address = id !== me.id && quietTo.has(id) ? '' : await contactOf(id, EMAIL).catch(() => '');
    if (!address || (id !== me.id && await quietNow(id).catch(() => false))) { skipped++; continue; }
    try { if (DEV) console.log('[dev] loop email for member ' + id + ': ' + n.subject); else await sendEmail(address, n.subject, n.text, site, n.html); sent++; }
    catch (e) { failed++; console.error('[loops] an email of #' + loop.hashtag + ' to member ' + id + ' was not sent: ' + quiet(e)); }
  }
  if (DEV) loopEmail.last = n;
  console.log('[loops] #' + loop.hashtag + ' of member ' + me.id + ' emailed ' + sent + ' of ' + who.ids.length + ' members' + (skipped ? ', ' + skipped + ' without an address or with notifications off' : '') + (failed ? ', ' + failed + ' failed' : ''));
  const out = { did: sent ? ['emailed ' + sent + (sent === 1 ? ' member' : ' members') + (who.names.length ? ' of ' + who.names.map(h => '@' + h).join(', ') : '') + ': ' + n.subject.slice(0, 80)] : [], undone: [] };
  if (!sent) out.undone.push('no email was sent: none of its ' + who.ids.length + ' members keeps an address with notifications on');
  if (failed) out.undone.push(failed + (failed === 1 ? ' email' : ' emails') + ' could not be sent');
  if (who.other) out.undone.push('its limit is of a kind an email does not follow yet, so only its writer was written to');
  if (who.ids.length > LOOP_EMAIL_MOST) out.undone.push((who.ids.length - LOOP_EMAIL_MOST) + ' members beyond the first ' + LOOP_EMAIL_MOST + ' were not written to');
  return out;
}
// One run of a loop, and its view. by: the member who runs it by hand; nobody when its time came, and the Loops app is then who started it.
async function loopRun(loop, minute, by, { done = null } = {}) {      // done(): called once the run has said how it ended, where that is after this returns ({ open: true })
  const byHand = !!by;
  const [u] = await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = $1`, [loop.creator]); if (!u) return null;
  const me = { id: Number(u.id), handle: u.handle, name: u.name, cover: u.cover || '', admin: ADMINS.has(Number(u.id)) };
  const [dom] = await q(`SELECT domain FROM mench.chains WHERE id = $1`, [loop.version]), home = dom ? (await loadSites().catch(() => [])).find(x => Number(x.id) === Number(dom.domain)) : null;
  const site = await siteFor({ headers: { host: (home && hostsOf(home)[0]) || 'mench.com' } }), type = await born.idOf(q, 'LoopRun').catch(() => 0);
  // the views so far that say how a run stands or ended (one that says a run was cut off and is made again does not): a
  // minute is run once, whatever restarts in it, and not once a view of a later minute stands: another server made this
  // run since it was found owed
  const [was] = type ? await q(`SELECT l.num, l.value FROM mench.links l WHERE l.post_out = $1 AND l.type = $2 AND coalesce(l.value, '') NOT LIKE $3 ORDER BY l.id DESC LIMIT 1`, [loop.post, type, loops.CUT + '%']) : [];
  if (!byHand && was && Number(was.num) >= minute) return null;
  // the least minutes between two runs of one loop, where its writer set it (@AILoopEvery, in their AI Harness): the schedule is kept, and a run that comes sooner is passed over
  if (!byHand && was) { const every = (await ai.harnessOf(me).catch(() => ({}))).loopEvery; if (every && minute - Number(was.num) < every) return null; }
  const starter = byHand ? Number(by.id) : Number(await born.idOf(q, 'Loops').catch(() => 0)) || me.id;      // who started this run writes its view
  const run = { asked: [], synced: [], scouted: null, why: '', stopped: false };
  const write = async (value, voids) => { if (!type) return 0;
    try { const [r] = await q(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_out => $5, p_num => $6, p_value => $7, p_voids => $8) AS id`, [site.id, starter, type, me.id, loop.post, minute, value || null, voids || null]); beat.at = 0; return Number(r.id); }
    catch (e) { console.error('[loops] the view of a run of #' + loop.hashtag + ' was not written: ' + quiet(e)); return 0; } };
  // A run whose time came says at once that it has begun: its view is "Under way: started" until its end replaces it. If
  // its server stops meanwhile, that view is what tells the next server the run was cut off (loopsDue). A run by hand
  // leaves none: who pressed it is there to press again.
  let marker = 0;
  // a new account's loops wait, as its own posts are held back for its first days
  if (!byHand && await isFresh(me)) {
    run.why = Sx('SayANewAccountsLoopsStartAfterItsFirstDays98nu', "a new account's loops start after its first {} days", FRESH_DAYS);
    if (was && /a new account's loops start after/.test(String(was.value || ''))) return null;      // it is not run at all while it waits: that is said once, not every time its time comes
  } else try {
    if (!byHand) marker = await write(loops.STARTED);
    // What the agent is told, by its writer's authority (Shervin, 12 December, 1:46 pm): the ledger's numbers only where the
    // writer holds the superpower of Ideation, since an agent may read no more than the member it answers for.
    const brief = await loopBrief(me, loop).catch(e => { console.error('[loops] #' + loop.hashtag + ' was not briefed: ' + quiet(e)); return { told: '', rows: null, email: false }; });
    const [tip] = await q(`SELECT max(id) AS id FROM mench.chains`), briefed = brief.told;
    // a loop that references @CheckoutCleaningSync: Mench creates, retimes and cancels its writer's checkout cleaning tasks
    // itself (checkout.js), before any agent it names is asked, and tells that agent what it did (Shervin, 14 December 2026,
    // 10:42 pm: "read that task and pass on the data, create and synchronize all the tasks for the next 2 weeks")
    try { const cs = Number(await born.idOf(q, 'CheckoutCleaningSync').catch(() => 0));
      if (cs && (await loopRefs(loop.post)).includes(cs)) { if (!(await holds(me.id, 'SuperpowerOfIdeation').catch(() => false))) throw new pub.Say(Sx('SayTheCheckoutCleaningSyncIsForMembersWhoHoldTh01z5', "The checkout cleaning sync is for members who hold the superpower of Ideation")); const rep = await checkout.sync(site, me, { loop: loop.hashtag }); run.more = [...(run.more || []), { found: [checkout.said(rep)], trouble: rep.notes.slice(0, 3) }]; brief.told = [brief.told, checkout.toldOf(rep)].filter(Boolean).join('\n\n'); } }
    catch (e) { console.error('[checkout] #' + loop.hashtag + ' did not sync the checkout cleanings: ' + quiet(e)); run.more = [...(run.more || []), { found: [], trouble: ['the checkout cleaning tasks were not synced: ' + (e instanceof pub.Say ? e.message : 'it did not work this time')] }]; }
    // (loopOnce: this run told its agent what it did itself, the checkout cleaning sync above. That cannot be told a second
    // time, so an answer of this run that a restart cuts off is not asked again: ai.js, cutShort)
    run.asked = await ai.wake(site, { ...me, viaLoop: true, loopTold: brief.told, loopTag: loop.hashtag, loopOnce: brief.told !== briefed }, { id: loop.post, hashtag: loop.hashtag });      // loopTag: whatever its agents write answers the loop (ai.js, loopBack) run.stopped = !!run.asked.stopped;
    // a loop that asks for an email sends what its agent answered to the members its post is limited to, where its writer has authority over each of them
    if (brief.email && run.asked.length) { const sent = await loopEmail(site, me, loop, Number(tip.id), { ...brief, wait: byHand ? 60000 : 180000 }).catch(e => { console.error('[loops] the email of #' + loop.hashtag + ' was not sent: ' + quiet(e)); return { undone: ['the email was not sent: it did not work this time'] }; });
      run.did = sent.did || []; run.undone = sent.undone || [];
      // The email has gone out: the run says so at once, in place of its first view. A run cut off from here on is past
      // the point where making it again would write to everyone twice, so it is closed and not made again (apps/3904406.loopclock.js).
      if (marker && run.did.length) marker = (await write(loops.soFar(run), marker)) || marker; }
    else if (brief.email) run.undone = ['no email was sent: no agent answered'];
  } catch (e) { run.why = Sx('SayItCouldNotBeRun0nh6', "it could not be run"); console.error('[loops] #' + loop.hashtag + ' was not run: ' + quiet(e)); }
  // a loop that names connections of its writer (Connectors) updates each. An update takes time: each says how it ended, and the view is settled when the last one has
  const ended = new Map(); let settle = () => {};
  if (!run.why || run.asked.length) try { run.synced = await pms.loop(site, me, await loopRefs(loop.post), (handle, said, told) => { ended.set(handle, told || { state: 'done' }); return settle(); }, { id: loop.post, hashtag: loop.hashtag }); }
    catch (e) { console.error('[loops] the connections of #' + loop.hashtag + ' were not updated: ' + quiet(e)); }
  // a loop that references @NewModels asks each AI app its writer connected which models their key can use, and adds the new ones (Shervin, 9 December)
  if (!run.why) try { const nm = Number(await born.idOf(q, 'NewModels').catch(() => 0)); if (nm && (await loopRefs(loop.post)).includes(nm)) run.scouted = await newModelsRun(site, me, loop); }
    catch (e) { console.error('[models] #' + loop.hashtag + ' did not look for new models: ' + quiet(e)); run.scouted = { said: 'new models were not looked for: it did not work this time', added: [], found: [], trouble: ['new models were not looked for: it did not work this time'] }; }
  // a loop that references @PayrollNextPeriod adds the payroll period that has begun, for each project its writer runs (apps/7687070.js; Shervin, 14 December 2026, 4:37 pm)
  if (!run.why) try { const pn = Number(await born.idOf(q, 'PayrollNextPeriod').catch(() => 0)), refs = pn ? await loopRefs(loop.post) : []; if (pn && refs.includes(pn)) run.more = [...(run.more || []), await payroll.loopRun(site, me, loop, refs)]; }
    catch (e) { console.error('[payroll] #' + loop.hashtag + ' did not add a payroll period: ' + quiet(e)); run.more = [...(run.more || []), { found: [], trouble: ['no payroll period was added: it did not work this time'] }]; }
  // a loop that references @Unassigned keeps that list of the reservations parked on a multi-unit, read again from their PMS, with a task for each (apps/7703989.js; Shervin, 16 December 2026, 1:48 am)
  if (!run.why) try { const un = Number(await born.idOf(q, 'Unassigned').catch(() => 0)); if (un && (await loopRefs(loop.post)).includes(un)) run.more = [...(run.more || []), await unassign.loopRun(site, me, loop)]; }
    catch (e) { console.error('[unassign] #' + loop.hashtag + ' did not check the unassigned reservations: ' + quiet(e)); run.more = [...(run.more || []), { found: [], trouble: ['the unassigned reservations were not checked: it did not work this time'] }]; }
  // a loop that references @LiveRatings opens the live page of each listing on each channel and records its rating (Shervin, 13 December 2026, 11:34 pm)
  if (!run.why) try { const lr = Number(await born.idOf(q, 'LiveRatings').catch(() => 0)); if (lr && (await loopRefs(loop.post)).includes(lr)) run.more = [...(run.more || []), await liveRatingsRun(site, me)]; }
    catch (e) { console.error('[channels] #' + loop.hashtag + ' did not read the live pages: ' + quiet(e)); run.more = [...(run.more || []), { found: [], trouble: ['the live pages were not read: it did not work this time'] }]; }
  const told = () => { for (const x of run.synced) if (!x.told && ended.has(x.handle)) x.told = ended.get(x.handle); return loops.outcome(run); };
  const says = o => '[loops] #' + loop.hashtag + ' of member ' + me.id + (byHand ? ' was run by hand by member ' + starter : ' ran') + ': ' + (o.state === 'none' ? 'nothing to add or change' : o.state === 'open' ? 'under way' : o.state === 'trouble' ? 'not done' : 'something was added or changed')
    + (run.asked.length ? ', asked ' + run.asked.join(', ') : '') + (run.synced.length ? ', ' + run.synced.filter(x => x.started).length + ' of ' + run.synced.length + ' connections' : '');
  let o = told();
  if (o.state !== 'open') { await write(o.value, marker); console.log(says(o)); return { asked: run.asked, value: o.value, state: o.state }; }
  // under way: its view says so now, and is replaced when the last connection has said how it ended, or after three hours
  const first = await write(o.value, marker); let closed = false;
  settle = async () => { if (closed) return; const now = told(); if (now.state === 'open') return; closed = true; await write(now.value, first); console.log(says(now)); if (done) done(); };
  { const t = setTimeout(() => { for (const x of run.synced) if (x.started && !x.told && !ended.has(x.handle)) x.lost = true; settle().catch(() => {}); }, LOOP_WAIT); if (t.unref) t.unref(); }
  console.log(says(o));
  await settle();                                              // all of them may have ended while the view was being written
  return { asked: run.asked, value: o.value, state: o.state, open: !closed };      // open: it goes on after this, and says so itself when it ends (done)
}
// New Models (Shervin, 9 December, 10:07 pm): "Every day, at the end of the day, if you did find a new model in that loop,
// also send me an email notification giving me a report that new models have been added. If the loop runs and there are
// no new models detected, there's no email." The run asks each AI app its writer connected (ai.js, discover); what it
// added is said on the loop, and emailed to the writer at the address they keep on the ledger. Nothing found, no email.
async function newModelsRun(site, me, loop) {
  const found = await ai.discover(site, me), added = found.flatMap(r => r.added.map(a => ({ ...a, app: r.app, appName: r.name, who: r.who })));
  const facts = await models.collect(site, me, { catalogs: found.made }).catch(e => { console.error('[models] the index was not read: ' + quiet(e)); return null; });      // and what is known of every version (apps/3895802.js)
  const asked = found.filter(r => !r.note || r.offered).map(r => '@' + r.app), missed = found.filter(r => r.note && !r.offered);
  const failed = found.flatMap(r => r.failed.map(m => m + ' (@' + r.app + ')')), gone = found.flatMap(r => r.gone.map(g => '@' + g.handle + ' (' + g.model + ')'));
  const said = (added.length ? 'added ' + added.map(a => '@' + a.handle + ' (' + a.model + ')').join(', ') : 'no new model') + (asked.length ? ' at ' + asked.join(' ') : '')
    + (failed.length ? '; offered but did not answer in writing, so not added: ' + failed.join(', ') : '') + (gone.length ? '; taken off its list, as it does not write: ' + gone.join(', ') : '')
    + (missed.length ? '; not asked: ' + missed.map(r => '@' + r.app + ' (' + r.note + ')').join(', ') : '')
    + (facts && !facts.error ? '; index: ' + facts.wrote + ' facts written (Artificial Analysis ' + (facts.aa.error || facts.aa.met + ' met') + ', Arena ' + (facts.arena.error || facts.arena.met + ' met') + ')' : '');
  if (added.length) await newModelsEmail(site, me, loop, found, added).catch(e => console.error('[models] the report for member ' + me.id + ' was not emailed: ' + quiet(e)));
  // for the loop's view (apps/3904406.js): what was added or changed, and what could not be done. An app its member never connected is no trouble of this run, unless none could be asked
  const unasked = missed.filter(r => !r.off), noted = found.filter(r => r.note && r.offered);
  const did = [added.length ? 'added ' + added.map(a => '@' + a.handle + ' (' + a.model + ')').join(', ') : '', gone.length ? 'taken off its list, as it does not write: ' + gone.join(', ') : '',
    facts && !facts.error && facts.wrote ? 'index: ' + facts.wrote + (facts.wrote === 1 ? ' fact' : ' facts') + ' written' : ''].filter(Boolean);
  const not = [!asked.length ? 'no AI app could be asked which models it offers' + (missed.length ? ': ' + missed.map(r => '@' + r.app + ' (' + r.note + ')').join(', ') : '') : unasked.length ? 'not asked: ' + unasked.map(r => '@' + r.app + ' (' + r.note + ')').join(', ') : '',
    failed.length ? 'offered but did not answer in writing, so not added: ' + failed.join(', ') : '', ...noted.map(r => '@' + r.app + ': ' + r.note),
    !facts || facts.error ? 'the index of models was not read' : ''].filter(Boolean);
  return { said: said.slice(0, 1500), added, found: did, trouble: not };
}
async function newModelsEmail(site, me, loop, found, added) {
  const address = await contactOf(Number(me.id), EMAIL);
  if (!address) return console.log('[models] member ' + me.id + ' keeps no email address: no report');
  const origin = 'https://' + (/\./.test(String(site.host || '')) ? site.host : 'mench.com'), one = added.length === 1, kinds = { chat: name => name, image: name => Sx('SayMakesPictures84id', "{} (makes pictures)", name), video: name => Sx('SayMakesVideo8l85', "{} (makes video)", name) };
  const lines = [one ? Sx('SayOneNewAIModelWasAddedToToday7ewr', "One new AI model was added to {} today.", site.name) : Sx('SayNewAIModelsWereAddedToToday2z46', "{} new AI models were added to {} today.", added.length, site.name),
    [one ? Sx('SayTheLoopThatChecksEveryDayAskedEachAICompanyY65m1', "The loop that checks every day asked each AI company you connected, with your own key, which models it offers, and found this one that {} did not list yet.", site.name)
      : Sx('SayTheLoopThatChecksEveryDayAskedEachAICompanyY3k7z', "The loop that checks every day asked each AI company you connected, with your own key, which models it offers, and found these that {} did not list yet.", site.name),
    added.some(a => a.kind === 'chat') ? Sx('SayAModelThatAnswersNotesWasFirstAskedOneShortQ5hij', "A model that answers notes was first asked one short question with your key, to be sure it writes.") : '',
    one ? Sx('SayItIsASourceOfItsOwnNowReadyToReferenceInANot6e45', "It is a source of its own now, ready to reference in a note.") : Sx('SayEachIsASourceOfItsOwnNowReadyToReferenceInAN4fee', "Each is a source of its own now, ready to reference in a note.")].filter(Boolean).join(' '), ''];
  for (const r of found.filter(x => x.added.length)) {
    lines.push(r.name + (r.who ? ' (' + r.who + ')' : ''));
    for (const a of r.added) lines.push('- ' + (kinds[a.kind] || kinds.chat)(a.name) + ': ' + a.model + ', @' + a.handle + ' ' + origin + '/@' + a.handle + (a.first ? '. ' + Sx('SayItIsFirstOnTheListSoAnswersWithItNow0kvg', "It is first on the list, so @{} answers with it now", r.app)
      : a.kind === 'chat' ? '. ' + Sx('SayNumberOnTheListOfVersionsStillAnswersWithAnd5ddq', "Number {} on the list of versions: @{} still answers with {}, and a note that references @{} is answered by it", a.place, r.app, a.lead ? a.lead.name : Sx('SayTheFirst4m3b', "the first"), a.handle) : ''));
    if (r.failed.length) lines.push('- ' + Sx('SayOfferedButNotAddedSinceItDidNotAnswerInWriti065w', "Offered but not added, since it did not answer in writing: {}", r.failed.join(', ')));
    lines.push('');
  }
  lines.push(Sx('SayNoneOfThemHasAPriceOnTheLedgerYetWhatTheyWri8xc5', "None of them has a price on the ledger yet: what they write is costed once one is set under @InputPrice and @OutputPrice (or @ImagePrice and @VideoPrice)."));
  const quiet$ = found.filter(r => r.note);
  if (quiet$.length) lines.push(Sx('SayNotAskedOrNotAnswered9edb', "Not asked or not answered: {}.", quiet$.map(r => r.name + ' (' + r.note + ')').join(', ')));
  lines.push('', Sx('SayTheLoop6akz', "The loop: {}", origin + '/' + loop.hashtag), Sx('SayEveryLoopYouKeep4k8w', "Every loop you keep: {}", origin + (await pathOf('Loops'))));
  const subject = one ? Sx('SayANewAIModelAddedTo018o', "A new AI model added to {}", site.name) : Sx('SayNewAIModelsAddedTo4ogr', "{} new AI models added to {}", added.length, site.name);
  if (DEV) return console.log('[dev] new models email for member ' + me.id + ': ' + subject + '\n' + lines.join('\n'));
  await sendEmail(address, subject, lines.join('\n'), site);
  console.log('[models] member ' + me.id + ' was emailed the ' + added.length + ' new models');
}
// The loop itself, written once as Shervin at his word (9 December, 10:07 pm), and run once at once: "start doing that from
// this very day". Every day at 06:30 UTC: 11:30 pm in Vancouver. It is his, private to him, and his to change or remove:
// once the ledger has held a post of his that references @NewModels, this writes none again.
async function newModelsLoop() {
  const [sh, nm, lp] = await Promise.all(['Shervin', 'NewModels', 'Loops'].map(h => born.idOf(q, h).catch(() => 0)));
  if (!sh || !nm || !lp) return;
  if ((await q(`SELECT 1 FROM mench.chains WHERE user_in = $1 AND post_in IS NOT NULL AND creator = $2 LIMIT 1`, [nm, sh])).length) return;
  const handles = new Map((await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [[sh, nm, lp]])).map(u => [Number(u.id), u.handle]));
  const text = 'Add the new AI models every day\n@' + handles.get(Number(lp)) + ' 30 6 * * *\n@' + handles.get(Number(nm)) + '\n;@' + handles.get(Number(sh))
    + '\nEvery day at 11:30 pm Vancouver time, ask each AI company I connected which models my keys can use, add the new ones to Mench, and email me a report when any were added.';
  const done = await pub.publish(pool, q, { site: HOME, me: { id: Number(sh), admin: ADMINS.has(Number(sh)) }, text, hashtag: await pub.freeTag(q, 'NewAIModelsEveryDay'), language: 'en' });
  beat.at = 0;
  console.log('[models] the loop #' + done.hashtag + ' was written as @' + handles.get(Number(sh)) + ': every day at 06:30 UTC');
  const loop = (await loopLinks(Number(sh))).find(l => l.post === Number(done.id));
  if (loop) { const r = await loopRun(loop, Math.floor(Date.now() / 60000), null); console.log('[models] its first run: ' + (r ? r.state : 'not run')); }
}
// Live ratings (Shervin, 13 December 2026, 11:34 pm; apps/3900252.livepages.js): the live page of every listing Genie is on for, on every
// channel it has a page address for, opened one at a time for each site (two seconds between two pages of one site, the
// sites side by side), and what each says written as the loop's writer (portfolio.setLive). A listing live on a channel
// with no page address needs attention in Channels, which says so by itself; the run counts them.
async function liveRatingsRun(site, me) {
  const got = await portfolio.liveTargets(me);
  if (!got) return { found: [], trouble: ['the live pages were not read: the listings are still being read'] };
  const by = new Map(); for (const t of got.targets) { const h = livepages.hostOf(t.url); if (!by.has(h)) by.set(h, []); by.get(h).push(t); }
  const out = [];
  await Promise.all([...by.values()].map(async list => { for (const [i, t] of list.entries()) { if (i) await new Promise(r => setTimeout(r, 2000)); out.push({ t, r: await livepages.read(t.url, { find: t.find || [] }) }); } }));
  const wrote = await portfolio.setLive(site, me, out.map(({ t, r }) => ({ holder: t.holder, cid: t.cid, had: t.had, gone: t.gone, read: r.read || null, goneSaid: r.lost || '', find: t.find, licSeen: t.licSeen, shows: r.found })));
  const read = out.filter(x => x.r.read), lost = out.filter(x => x.r.lost), refused = new Map();
  for (const x of out.filter(x => x.r.refused)) { const k = x.t.channel + ' (' + x.r.refused + ')'; refused.set(k, (refused.get(k) || 0) + 1); }
  const many = (n, one, more) => n + ' ' + (n === 1 ? one : more);
  const found = [], trouble = [];
  if (read.length) found.push('read ' + read.length + ' of ' + many(out.length, 'live page', 'live pages') + (wrote.changed ? ': ' + many(wrote.changed, 'rating', 'ratings') + ' new or changed' : ': no rating changed') + (wrote.back ? ', ' + many(wrote.back, 'page', 'pages') + ' back' : ''));
  if (lost.length) found.push(many(lost.length, 'page is', 'pages are') + ' gone or closed' + (wrote.gone ? ' (' + wrote.gone + ' newly)' : ''));
  if (got.nopage) found.push(many(got.nopage, 'listing has', 'listings have') + ' no page address on a channel');
  // a listing whose live rating fell below the line for a reset gets its task, by itself (Shervin, 14 December 2026, 1:02 am)
  const resets = await portfolio.resetTasks(site, me).catch(e => { console.error('[channels] the reset tasks were not made: ' + quiet(e)); return { made: 0 }; });
  if (resets.made) found.push(many(resets.made, 'reset task', 'reset tasks') + ' made');
  if (wrote.shown || wrote.missing) found.push('license numbers shown on ' + many(wrote.shown, 'live page', 'live pages') + (wrote.missing ? ', not on ' + wrote.missing : ''));      // Licenses (14 December 2026)
  for (const [k, n] of refused) trouble.push(k.replace(/ \(/, ': ' + many(n, 'page', 'pages') + ' not read (') );
  if (!out.length && !got.nopage) found.push('no listing has a page address on any channel');
  console.log('[channels] live pages for member ' + me.id + ': ' + out.length + ' opened, ' + read.length + ' read, ' + lost.length + ' gone, ' + [...refused].map(([k, n]) => k + ' ' + n).join(', ') + (got.nopage ? ', ' + got.nopage + ' with no page address' : ''));
  return { found, trouble };
}
// The loop itself, written once as Shervin at his word (13 December 2026, 11:34 pm: "Go ahead and create the loops ... It
// should run once every day, and it could be any time throughout the day"; and at 11:38 pm: "In that loop, we should also
// reference @Channels"). Every day at 11:17 UTC, in the small hours in Vancouver. It is his, private to him, and his to
// change or remove: once the ledger has held a post of his that references @LiveRatings, this writes none again.
// Genie's commission on talktogenie.ai's home (Shervin, 14 December 2026, 5:04 pm: "use that universal commission rate to
// both present on the TalkToGenie.ai website homepage and in a new message that explains the commission rate and how it's
// calculated ... add another post to showcase that we charge one-sixth of what a normal property manager charges (at 15%),
// but offer a much better product that's faster, cheaper, more affordable, and personalized and customized with full
// accuracy and a human in the loop"). Two posts, written once as him from the rates on the ledger (@GenieCommissionRate and
// @TypicalPropertyManagerFee, the values of their links under @TalkToGenieAI) and pinned on the site, how the commission is
// worked out first. Each says the rates it was written with on lines of their own; once a rate on the ledger is no longer
// the one a post says, the post is written again with it. A post or a pin taken back stays taken back.
const RATE_WORDS = { 2: 'one-half', 3: 'one-third', 4: 'one-quarter', 5: 'one-fifth', 6: 'one-sixth', 7: 'one-seventh', 8: 'one-eighth', 9: 'one-ninth', 10: 'one-tenth' };
function commissionTexts(rate, typical, h) {
  const pc = x => String(Math.round(x * 100) / 100), usd = x => '$' + Math.round(x).toLocaleString('en-US'), ratio = typical / rate;
  const part = Number.isInteger(Math.round(ratio * 1000) / 1000) && RATE_WORDS[Math.round(ratio)] ? RATE_WORDS[Math.round(ratio)] : 'about 1/' + (Math.round(ratio * 10) / 10);
  const fee = 10000 * rate / 100, theirs = 10000 * typical / 100;
  const explain = ["Genie's commission: " + pc(rate) + '% of top-line revenue',
    'Genie charges a commission of ' + pc(rate) + '% on the top-line revenue of each property it is on for, the same for every property.',
    '', 'How it is worked out, month by month and property by property:',
    '1. Top-line revenue is what guests paid for their stays before taxes: the nightly rate, cleaning and fees, before channel fees and your own costs.',
    '2. Each night counts in the month it falls in. A stay from November 28 to December 3 earns three nights in November and two in December.',
    '3. Genie is paid only for the days it was on. Switch it on halfway through a month, and that month counts half.',
    '4. The commission is the top-line revenue, times the share of the month Genie was on, times ' + pc(rate) + '%.',
    '', 'For example, a property that earns ' + usd(10000) + ' in a month, with Genie on all month, pays ' + usd(fee) + '.',
    '', 'Each currency is billed on its own, and last month, this month and next month are always in @' + h.billing + '.',
    '', '@' + h.rate + ' ' + pc(rate) + '%'].join('\n');
  const compare = [part[0].toUpperCase() + part.slice(1) + ' of what a property manager charges',
    'A traditional property manager takes ' + pc(typical) + '% of your revenue. Genie takes ' + pc(rate) + '%: ' + part + ' of that. And you get more for it, not less.',
    '', '- Faster: every guest call, email and message answered in seconds, day and night.',
    '- More affordable: on ' + usd(10000) + ' of monthly revenue, a property manager takes ' + usd(theirs) + '. Genie takes ' + usd(fee) + ', and you keep the other ' + usd(theirs - fee) + '.',
    '- Personalized and customized: Genie follows your own SOPs, house rules and voice, property by property.',
    '- Full accuracy, with a human in the loop: answers come from your live PMS data, and a person steps in whenever a decision needs one.',
    '', '@' + h.rate + ' ' + pc(rate) + '%', '@' + h.typical + ' ' + pc(typical) + '%'].join('\n');
  return { explain, compare };
}
async function genieCommission() {
  const [sh, rate, typical, billing] = await Promise.all(['Shervin', 'GenieCommissionRate', 'TypicalPropertyManagerFee', 'GenieBilling'].map(h => born.idOf(q, h).catch(() => 0)));
  if (!sh || !rate || !typical || !billing) return;
  // each rate: the newest link that places it with a value, and the site it is placed under (Talk To Genie, whatever it is called today)
  const placed = async id => { const [r] = await q(`SELECT user_in, value FROM mench.links WHERE user_out = $1 AND type = $2 AND post_in IS NULL AND post_out IS NULL AND coalesce(value, '') <> '' ORDER BY id DESC LIMIT 1`, [id, pub.INCLUDE]); return r ? { site: Number(r.user_in), pct: genieBillingRates.percentOf(r.value) } : null; };
  const rp = await placed(rate), tp = await placed(typical), r = rp && rp.pct, t = tp && tp.pct, site = rp && rp.site;
  if (!r || !t || !site) { console.log('[genie] the commission posts wait for both rates to be placed with a value'); return; }
  const handles = new Map((await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [[sh, rate, typical, site, billing]])).map(u => [Number(u.id), u.handle]));
  const h = { rate: handles.get(Number(rate)), typical: handles.get(Number(typical)), billing: handles.get(Number(billing)) }, texts = commissionTexts(r, t, h);
  const me = { id: Number(sh), admin: ADMINS.has(Number(sh)) }, at = { ...HOME, id: Number(site), handle: handles.get(Number(site)) };
  // the posts he wrote that say the commission: kept in step with the rates
  // (A post's words are kept with the id of what they reference, "@3914552 2.5%", never its handle. Until 15 December
  // this looked for the handle, never found a rate, and wrote both posts again at every start and every hour.)
  const ref = (id, handle) => '@(?:' + Number(id) + '|' + handle + ')(?![A-Za-z0-9])';
  const said = (body, id, handle) => { const m = new RegExp('^' + ref(id, handle) + '[ \\t]+(.+)$', 'mi').exec(String(body || '')); return m ? genieBillingRates.percentOf(m[1]) : null; };
  const had = await q(`SELECT DISTINCT p.id, p.hashtag, p.body FROM mench.links m JOIN mench.posts p ON p.id = m.post_in WHERE m.type = $1 AND m.user_in = $2 AND p.creator = $3 ORDER BY p.id`, [T.mention, rate, sh]);
  for (const p of had) {
    const explains = new RegExp(ref(billing, h.billing), 'i').test(p.body), stale = said(p.body, rate, h.rate) !== r || (!explains && said(p.body, typical, h.typical) !== t);
    if (!stale) continue;
    await pub.publish(pool, q, { site: at, me, text: explains ? texts.explain : texts.compare, edit: Number(p.id), language: 'en' });
    beat.at = 0; console.log('[genie] #' + p.hashtag + ' written again with the rates on the ledger: ' + r + '% and ' + t + '%');
  }
  // written once: never again after he wrote any post that references the rate, even one since taken back
  if ((await q(`SELECT 1 FROM mench.chains WHERE type = $1 AND user_in = $2 AND creator = $3 AND post_in IS NOT NULL LIMIT 1`, [T.mention, rate, sh])).length) return;
  for (const [tag, text] of [['GenieCommission', texts.explain], ['OneSixthOfAPropertyManager', texts.compare]]) {
    const done = await pub.publish(pool, q, { site: at, me, text, hashtag: await pub.freeTag(q, tag), language: 'en' });
    const client = await pool.connect();
    try { await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)'); await client.query(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_out => $5)`, [Number(site), Number(sh), T.pin, Number(site), Number(done.id)]); await client.query('COMMIT'); }
    catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
    beat.at = 0; console.log('[genie] #' + done.hashtag + ' written as @' + handles.get(Number(sh)) + ' and pinned on @' + at.handle);
  }
  factsMemo.clear();
}
async function liveRatingsLoop() {
  const [sh, lr, lp, ch] = await Promise.all(['Shervin', 'LiveRatings', 'Loops', 'ListingChannels'].map(h => born.idOf(q, h).catch(() => 0)));
  if (!sh || !lr || !lp || !ch) return;
  if ((await q(`SELECT 1 FROM mench.chains WHERE user_in = $1 AND post_in IS NOT NULL AND creator = $2 LIMIT 1`, [lr, sh])).length) return;
  const handles = new Map((await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [[sh, lr, lp, ch]])).map(u => [Number(u.id), u.handle]));
  const text = 'Update the live ratings of every listing on every channel\n@' + handles.get(Number(lp)) + ' 17 11 * * *\n@' + handles.get(Number(lr)) + '\n@' + handles.get(Number(ch)) + '\n;@' + handles.get(Number(sh))
    + '\nEvery day, open the live page of each of my listings on each channel it has a page address for, and record the rating it shows and how many reviews make it. A listing whose page is gone or closed, or that has no page address, needs attention in Channels.';
  const done = await pub.publish(pool, q, { site: HOME, me: { id: Number(sh), admin: ADMINS.has(Number(sh)) }, text, hashtag: await pub.freeTag(q, 'LiveRatingsEveryDay'), language: 'en' });
  beat.at = 0;
  console.log('[channels] the loop #' + done.hashtag + ' was written as @' + handles.get(Number(sh)) + ': every day at 11:17 UTC');
  const loop = (await loopLinks(Number(sh))).find(l => l.post === Number(done.id));
  if (loop) { const r = await loopRun(loop, Math.floor(Date.now() / 60000), null); console.log('[channels] its first run: ' + (r ? r.state + ' ' + (r.value || '') : 'not run')); }
}
// A member's primary language is a choice on every profile (@PrimaryLanguage; Shervin, 14 December 2026, 5:40 pm: "if the
// user has set a primary language in their profile"): its choices are the languages, placed under it once, as Shervin, in
// the order of their names. Once anything is under it, it is left as it stands, so what is changed on the ledger stays.
async function primaryLanguages() {
  const [sh, pl] = await Promise.all(['Shervin', 'PrimaryLanguage'].map(h => born.idOf(q, h).catch(() => 0)));
  if (!sh || !pl) return;
  if ((await q(`SELECT 1 FROM mench.links WHERE user_in = $1 AND type = $2 AND post_in IS NULL AND post_out IS NULL LIMIT 1`, [pl, pub.INCLUDE])).length) return;
  const L = [...(await pub.languages(q)).byId.values()].sort((a, b) => (a.code === 'en' ? -1 : b.code === 'en' ? 1 : a.name.localeCompare(b.name)));
  if (!L.length) return;
  const c = await pool.connect();
  try {
    await c.query('BEGIN'); await c.query('SELECT pg_advisory_xact_lock(64167)');
    let i = 0; for (const x of L) await c.query(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6)`, [HOME.id, Number(sh), pub.INCLUDE, Number(pl), x.id, ++i]);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  console.log('[inbox] ' + L.length + ' languages placed under @PrimaryLanguage, as @Shervin');
}
// The payroll loop, written once as Shervin at his word (14 December 2026, 4:37 pm: "Once it's initially working, each payroll
// period needs to be added manually unless a loop is set up. I also want you to set up a loop to add the next payroll
// period"). Every day at 8:07 UTC, just after midnight in Vancouver: on the 1st and the 16th it adds the period that has
// begun for each project he runs whose payroll is set, and on the other days finds it added. His, private to him, and his to
// change or remove: once the ledger has held a post of his that references @PayrollNextPeriod, this writes none again.
async function payrollLoop() {
  const [sh, pn, lp, pr] = await Promise.all(['Shervin', 'PayrollNextPeriod', 'Loops', 'Payroll'].map(h => born.idOf(q, h).catch(() => 0)));
  if (!sh || !pn || !lp || !pr) return;
  if ((await q(`SELECT 1 FROM mench.chains WHERE user_in = $1 AND post_in IS NOT NULL AND creator = $2 LIMIT 1`, [pn, sh])).length) return;
  const handles = new Map((await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [[sh, pn, lp, pr]])).map(u => [Number(u.id), u.handle]));
  const text = 'Add the next payroll period\n@' + handles.get(Number(lp)) + ' 7 8 * * *\n@' + handles.get(Number(pn)) + '\n@' + handles.get(Number(pr)) + '\n;@' + handles.get(Number(sh))
    + '\nEvery day, add the payroll period that has begun for each project I run whose payroll is set in Payroll, once. Twice a month, the 1st to the 15th is paid on the 22nd, and the 16th to the end of the month on the 7th of the next month.';
  const done = await pub.publish(pool, q, { site: HOME, me: { id: Number(sh), admin: ADMINS.has(Number(sh)) }, text, hashtag: await pub.freeTag(q, 'AddNextPayrollPeriod'), language: 'en' });
  beat.at = 0;
  console.log('[payroll] the loop #' + done.hashtag + ' was written as @' + handles.get(Number(sh)) + ': every day at 8:07 UTC');
}
// Expenses folded into Payroll (Shervin, 16 December 2026, 4:29 am: "Merge the expenses app into the payroll app"): whoever
// follows @Expenses (a site whose menu pinned it, a member's own menu) follows @Payroll instead, and the follow of @Expenses
// is voided. Only a follow that is there is moved, so this is done once; written as Shervin.
async function foldExpenses() {
  const FOLLOW = 3453406;
  const [ex, pay, sh] = await Promise.all(['Expenses', 'Payroll', 'Shervin'].map(h => born.idOf(q, h).catch(() => 0)));
  if (!ex || !pay || !sh) return;
  const rows = await q(`SELECT id, user_out FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [FOLLOW, ex]);
  if (!rows.length) return;
  const has = new Set((await q(`SELECT user_out FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL`, [FOLLOW, pay, rows.map(r => r.user_out)])).map(r => Number(r.user_out)));
  const client = await pool.connect(), moved = [];
  try {
    await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
    for (const r of rows) {
      const who = Number(r.user_out);
      await client.query(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [HOME.id, Number(sh), pub.VOID, r.id]);
      if (!has.has(who)) { await client.query(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [HOME.id, Number(sh), FOLLOW, Number(pay), who]); has.add(who); }
      moved.push(who);
    }
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  const names = new Map((await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [moved])).map(u => [Number(u.id), u.handle]));
  beat.at = 0;
  console.log('[payroll] Expenses is folded into Payroll: ' + moved.map(id => '@' + (names.get(id) || id)).join(', ') + ' follow @Payroll in its place, as @Shervin');
}
// The Unassign loop, written once as Shervin at his word (16 December 2026, 1:48 am: "Create a new loop that runs every 1 hour.
// It looks for all the reservations that I have connected and tries to find the reservations on Guesty that are
// unassigned"). Every hour at :23 it runs the check of apps/7703989.js for his reservations. His, private to him, and his to
// change or remove: once the ledger has held a post of his that references @Unassigned, this writes none again.
async function unassignLoop() {
  const [sh, un, lp, app] = await Promise.all(['Shervin', 'Unassigned', 'Loops', 'Unassign'].map(h => born.idOf(q, h).catch(() => 0)));
  if (!sh || !un || !lp || !app) return;
  if ((await q(`SELECT 1 FROM mench.chains WHERE user_in = $1 AND post_in IS NOT NULL AND creator = $2 LIMIT 1`, [un, sh])).length) return;
  const handles = new Map((await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [[sh, un, lp, app]])).map(u => [Number(u.id), u.handle]));
  const text = 'Find unassigned reservations\n@' + handles.get(Number(lp)) + ' 23 * * * *\n@' + handles.get(Number(un)) + '\n@' + handles.get(Number(app)) + '\n;@' + handles.get(Number(sh))
    + '\nEvery hour, look through my reservations for any that Guesty holds on a multi-unit itself rather than on one of its units, read each again from Guesty, and keep the list of unassigned reservations to what it shows. Give the administrators of its project a task for each one newly parked, and finish the task of each one given a unit since.';
  const done = await pub.publish(pool, q, { site: HOME, me: { id: Number(sh), admin: ADMINS.has(Number(sh)) }, text, hashtag: await pub.freeTag(q, 'FindUnassignedReservations'), language: 'en' });
  beat.at = 0;
  console.log('[unassign] the loop #' + done.hashtag + ' was written as @' + handles.get(Number(sh)) + ': every hour at :23');
}
// Hopper gives no page address for a listing (Shervin, 14 December 2026, 12:53 am: "make an exception for Hopper that does not
// require a URL"): the channel the imports named hopper is placed under @ChannelsWithoutPages, once, as him. A removal stands.
async function channelsWithoutPages() {
  const [list, sh, reset] = await Promise.all(['ChannelsWithoutPages', 'Shervin', 'ChannelsWithoutReset'].map(h => born.idOf(q, h).catch(() => 0)));
  const E = await pms.engine.ids().catch(() => null), choice = E && E.choice ? Number(E.choice.get('Channels')) : 0; if (!sh || !choice) return;
  // and Airbnb, under @ChannelsWithoutReset (1:02 am: "Do not include this listing reset logic for Airbnb")
  for (const [name, listOf] of [['hopper', list], ['airbnb', reset]]) {
    if (!listOf) continue;
    const [c] = await q(`SELECT u.id FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL AND (lower(u.handle) = $3 OR lower(coalesce(u.name, '')) = $3) ORDER BY u.id LIMIT 1`, [choice, pub.INCLUDE, name]);
    if (!c || (await q(`SELECT 1 FROM mench.chains WHERE user_in = $1 AND user_out = $2 AND type = $3 AND post_in IS NULL AND post_out IS NULL LIMIT 1`, [listOf, c.id, pub.INCLUDE])).length) continue;
    const client = await pool.connect();
    try { await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)'); await client.query(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [HOME.id, Number(sh), pub.INCLUDE, Number(listOf), Number(c.id)]); await client.query('COMMIT'); }
    catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
    beat.at = 0; console.log('[channels] ' + name + ' (user ' + c.id + ') placed under @' + (listOf === list ? 'ChannelsWithoutPages: it needs no page address' : 'ChannelsWithoutReset: its listings are never asked for a reset'));
  }
}
// The loops already written that are about one app, made to reference it, so the app names them (Shervin, 13 December
// 2026, 11:38 pm: "With all the other loops, if they're about a specific app, we make sure that that app is referenced in
// those loops"). Each post is edited as its writer, a line that references the app added at its end, once: a post that
// references the app already is left as it is, and so is one the ledger has ever held that reference for, so a reference
// its writer took off stays off (until 16 December 2026 the next start wrote it again, 49 seconds after it was taken
// off #NewAIModelsEveryDay). The loops about no one app (the weekly email draft, the Monday report) are not.
// #NewAIModelsEveryDay is no longer among them: a post that references All Models asks every model version, so its
// loop is named on All Models by its reference to @NewModels instead (loops.about, apps/3904406.js).
const LOOP_APPS = [['CreateNewDailyTaskTomorrowTitledCheck', 'tasks'], ['SyncCheckoutCleaningTasksRelated', 'tasks'], ['SyncConnectionsImport', 'PMSImporter']];
async function loopApps() {
  for (const [tag, app] of LOOP_APPS) {
    const id = Number(await born.idOf(q, app).catch(() => 0)); if (!id) continue;
    const [p] = await q(`SELECT p.id, p.body, p.creator, c.domain FROM mench.posts p JOIN mench.chains c ON c.id = p.version WHERE lower(p.hashtag) = lower($1)`, [tag]); if (!p) continue;
    if ((await loopRefs(Number(p.id))).includes(id)) continue;
    if ((await q(`SELECT 1 FROM mench.chains WHERE post_in = $1 AND user_in = $2 AND user_out IS NULL AND post_out IS NULL LIMIT 1`, [Number(p.id), id])).length) continue;
    await pub.publish(pool, q, { site: { id: Number(p.domain) }, me: { id: Number(p.creator), admin: ADMINS.has(Number(p.creator)) }, text: String(p.body).replace(/\s+$/, '') + '\n@' + id, edit: Number(p.id), trusted: true });
    beat.at = 0; console.log('[loops] #' + tag + ' now references the app it is about, @' + app);
  }
}
// The loops that reference an app (Shervin, 13 December 2026, 11:38 pm): "If we load the app, that app indicates the loop,
// so they can click on it, go to the loop, and see the loop to understand what's happening at what frequency." The
// member's own loops (every loop, for an administrator) whose post references the app's user, by the handle it was born
// with, or a user that does the app's work inside a loop (loops.about: @NewModels, for All Models).
async function loopsOfApp(me, app) {
  const found = /^[A-Za-z0-9]{1,55}$/.test(String(app || '')) ? await born.idsOf(q, loops.about(String(app))).catch(() => ({})) : {};
  if (!found[String(app).toLowerCase()]) return { ok: true, loops: [] };
  const ids = new Set(Object.values(found).map(Number));
  const list = await loopLinks(me.admin ? null : me.id), paused = await loopPaused(list.map(l => l.post)), out = [];
  for (const loop of list) {
    if (!(await loopRefs(loop.post)).some(r => ids.has(r))) continue;
    const [p] = await q(`SELECT body, creator FROM mench.posts WHERE id = $1`, [loop.post]); if (!p) continue;
    const body = await bodyFor({ id: loop.post, body: p.body, creator: p.creator }, me), head = body === null ? '' : String(body || '').split('\n')[0].slice(0, 160);
    const stop = paused.get(loop.post), next = loop.spec && !stop ? cron.next(loop.spec, new Date()) : null, last = (await loopViews(loop.post, { limit: 1 })).views[0];
    out.push({ hashtag: loop.hashtag, title: head ? named(head, await lookup([head])) : '', says: loop.spec ? cron.say(loop.spec) : '', next: next ? next.getTime() : null, paused: !!stop || undefined,
      last: last ? { at: last.at, state: last.state, said: String(last.said || '').slice(0, 200) } : null });
  }
  return { ok: true, loops: out };
}
// Once, as Shervin (see ai.js, repairFirstRun): the lists the first run of New Models put a smaller or a non-writing model first on
// The index as search engines and anyone without the page's code read it: its own title and description, the ranked
// table in the page itself, and the list as structured data. Kept five minutes; the page draws its own over it.
// The number beside each entry of the left menu (menucount.js; Shervin, 9 December): where each one is read
const menuCount = require('./menucount')({
  search: async () => { const l = await api.ledger(); return Number(l.users || 0) + Number(l.posts || 0); },
  saved: async (site, me) => Number((await q(`SELECT count(*)::int AS n FROM mench.links l JOIN mench.posts p ON p.id = l.post_in
      WHERE l.type = $3 AND l.user_in = $1 AND l.user_out IS NULL AND (${OPEN.replace('$L', '$2')} OR p.creator = $1 OR $4 OR ${GRANTED('p', '$1')})`, [me.id, LIMITS, T.save, isAdmin(me)]))[0].n),
  tasks: async (site, me) => { const r = await tasks.list(site, me); if (!r || !Array.isArray(r.tasks)) return null;
    const away = new Set((r.workspaces || []).filter(w => w.archived).map(w => w.handle.toLowerCase()));
    return r.tasks.filter(t => t.forMe && !t.archived && !(t.workspace && away.has(t.workspace.handle.toLowerCase())) && !t.done).length; },      // done: a status @CompletedTasks lists (apps/3897375.js)
  apps: async (site, me) => { const r = await api.apps(site, me); return (r && r.apps ? r.apps : []).filter(a => a.status === 'live' && !a.hidden).length; },
  allaiagents: async (site, me) => { const r = await agents.list(me, ''); return (r && r.agents ? r.agents : []).filter(a => (a.key && a.key.on) || (a.connections && a.connections.length)).length; },
  myprofile: async (site, me) => Number((await q(`SELECT count(*)::int AS n FROM mench.posts WHERE creator = $1`, [me.id]))[0].n),
  // Connectors: every connection the member has, of every kind, as its page lists them (Shervin, 10 December, 2:40 pm)
  pmsimporter: async (site, me) => { const r = await pms.state(site, me), a = await agents.list(me, '');
    return ((r && r.connections) || []).length + (a && a.agents ? a.agents.reduce((t, x) => t + (x.key && x.key.conn ? 1 : 0) + x.connections.length, 0) + a.connections.length : 0); },
  listings: async (site, me) => portfolio.counts(me, 'listings'),               // the listings Genie is on for (Shervin, 11 December, 10:47 am)
  people: async (site, me) => { const r = await portfolio.people(me, {}); return r && !r.loading && Number.isFinite(r.total) ? r.total : null; },
  reservations: async (site, me, { day }) => portfolio.counts(me, 'reservations', { day }),      // confirmed, checking out after the member's today (Shervin, 10 December, 2:14 pm)
  geniebilling: async (site, me) => genieBilling.unpaid(me),
  credentials: async (site, me) => (await vaultList(me).catch(() => ({ total: 0 }))).total,
  chromeextension: async (site, me) => (await browserExt.list(me)).total,      // Mench for Chrome: the browsers the member connected
  loginas: async (site, me) => (await loginAsList(me, '').catch(() => ({ total: null }))).total,      // Login As: the members one may sign in as      // Credentials: how many the member keeps
  agreements: async (site, me) => agreements.total(site, me),      // Agreements: the posts that ask for a signature which the member wrote or administers
  drive: async (site, me) => drive.total(me),      // Drive: the member's files and the sheets, documents and presentations they opened
  calendar: async (site, me, { day } = {}) => (await calendar.counts(site, me, day)).upcoming,      // the member's events that are not yet over on their day (Shervin, 13 December, 2:34 pm)
  contextserver: async (site, me) => ctxServer.count(me),   // Context Server: the kinds of context the member turned on for connected apps (apps/7694841.js)
  contextstore: async (site, me) => storeApp.count(me),   // Context Store: the open packs and skills on the shelf (apps/7694847.js)
  shareresults: async (site, me) => shareApp.count(me),   // Share Results: the copies the member shared (apps/7694844.js)
  modelarena: async (site, me) => arenaApp.count(me),   // Model Arena: the posts several models answered for the member (apps/7694832.js)
  distill: async (site, me) => distillApp.count(me),   // Distill: the distillations on the member's list (apps/7694817.js)
  knowledgesources: async (site, me) => knowledge.count(me),   // Knowledge Sources: the documents the member keeps as knowledge (apps/7694820.js)
  customagents: async (site, me) => ai.agents.count(me),   // Custom Agents: the agents the member made (apps/7694826.js)
  contexthub: async (site, me) => ai.hub.count(me),      // Context Hub: the posts of context the member has switched on (apps/7694814.js)
  mydata: async (site, me) => myData.total(me),      // My Data: the conversations the member brought in from other AI services
  aichats: async (site, me) => (await aiChats(me, { n: 1 })).total,      // AI Chats: the conversations the member started with AI agents
  recentlycreated: async (site, me) => (await createdBy(me, 0, 1)).total,      // Recently Created: every user and post the member made
  workspaces: async (site, me) => pms.workspaceCount(me),      // Workspaces: the workspaces they belong to, their own included      // Genie Billing: invoices of their companies still to be paid
  duplicatecontacts: async (site, me) => dupes.count(me),                            // Duplicate Contacts: the groups of users that share an email or a phone number, still to look over (Shervin, 16 December 2026, 4:07 am)
  domains: async (site, me) => domains.count(me),
  supplyorders: async (site, me) => supplyOrders.count(me),
  genieai: async (site, me) => Promise.race([genie.count(me), new Promise(r => setTimeout(() => r(null), 3000))]),      // Genie AI: its answers that wait for the member (Shervin, 16 December 2026, 1:44 am). No number rather than a menu that waits, while the properties are still being read after a start
  skill: async (site, me) => skills.count(me),                                        // Skills: the skills in force in the member's projects (Shervin, 16 December 2026, 1:44 am)
  today: async (site, me) => todayApp.count(site, me),                                // Today: what needs the member today (Shervin, 22 December 2026, 1:18 pm)
  homeissues: async (site, me) => issues.count(me),      // Issues: the issues still open (Shervin, 22 December 2026, 1:18 pm)
  hostreports: async (site, me) => numbers.reportsCount(me),      // Reports: this month's income beside the same point of last year, in percent (Shervin, 22 December 2026, 1:18 pm)
  pricing: async (site, me) => pricing.count(me),      // Pricing: how much of the next 30 nights is booked in the homes Genie is on for, in percent (Shervin, 22 December 2026, 1:18 pm)
  access: async (site, me) => access.count(me),      // Access: guests who arrive within three days with no way in written down (Shervin, 22 December 2026, 1:18 pm)
  owners: async (site, me) => numbers.ownersCount(me),      // Owners: the owners of the homes Genie is on for (Shervin, 22 December 2026, 1:18 pm)
  unassign: async (site, me) => unassign.count(me),                                  // Unassign: the reservations parked on a multi-unit, among those the member reads (Shervin, 16 December 2026, 1:48 am)                         // Supply Orders: the orders the member placed (Shervin, 16 December 2026, 12:56 am)
  payroll: async (site, me) => payroll.count(me),                                    // Payroll: the people of the first payroll the member runs (Shervin, 14 December 2026, 4:37 pm)
  multicalendar: async (site, me, { day } = {}) => portfolio.counts(me, 'staying', { day }),      // Multi Calendar: the guests staying now (Shervin, 13 December, 7:23 pm)
  licenses: async (site, me) => portfolio.counts(me, 'licenses'),                 // Licenses: the share of the listings that count with a license (Shervin, 14 December 2026, 12:30 am)
  customfields: async (site, me) => (me.viaKey ? null : portfolio.counts(me, 'customfields')),      // Custom Fields: the custom fields that hold a value on a listing Genie is on for (Shervin, 15 December 2026, 8:04 am)
  taskmapper: async (site, me) => taskMapper.count(site, me),                      // Task Mapper: the checkouts and changed cleaning tasks that need a look (Shervin, 15 December 2026, 7:39 am)
  listingchannels: async (site, me) => portfolio.counts(me, 'exposure'),        // Channels (born @ListingChannels): every channel live on a listing Genie is on for, added up (Shervin, 11 December, 1:06 pm)
  channels: async (site, me) => portfolio.counts(me, 'ratings'),                // Ratings (born @Channels): the average of the last 100 ratings received, out of 10 (Shervin, 11 December)
  loops: async (site, me) => (await loopLinks(me.admin ? null : me.id)).length,
  allmodels: async (site, me) => { const r = await models.index(me); return r && Array.isArray(r.models) ? r.models.length : null; },
  testcases: async (site, me) => { const r = health.last(); return isAdmin(me) && r ? r.failed : null; },
  // Background View: how many background jobs the server runs, for an administrator (one that is late, stuck or failing fails a test case)
  backgroundview: async (site, me) => (isAdmin(me) ? jobs.keys().length : null),
  // the chats where someone else wrote since the member last did: the latest of those messages, by chat, for the page to hold
  // against what the member has looked at in this browser. Requests, talk with AI apps and imported conversations are left out.
  messages: async (site, me) => {
    const m = await api.messageSql(me);
    const chats = await q(`${m.sql} SELECT s.who, max(p.id) FILTER (WHERE p.creator = $1) AS mine, (array_agg(p.id ORDER BY p.id DESC) FILTER (WHERE p.creator <> $1))[1:30] AS others,
        bool_or(p.creator = $1) AS wrote, (array_agg(p.creator ORDER BY p.id))[1] AS starter
      FROM msgs s JOIN mench.posts p ON p.id = s.id GROUP BY s.who ORDER BY max(p.id) DESC LIMIT 100`, m.args);
    const welcome = await api.welcomeFrom(me), aiApps = new Set((await api.aiSets()).map(x => x.app.id));
    const open = chats.filter(c => (c.wrote || Number(c.starter) === me.id || welcome.has(Number(c.starter))) && !(c.who.length === 2 && c.who.map(Number).some(id => aiApps.has(id))));
    const people = await api.messageUsers([...new Set(open.flatMap(c => c.who.map(Number)))]);
    return { chats: open.map(c => ({ key: c.who.map(Number).filter(id => id !== me.id).map(id => people.get(id)).filter(Boolean).map(x => x.handle).sort((a, b) => a.localeCompare(b)).join('+'),
      ids: (c.others || []).map(String).filter(id => !c.mine || Number(id) > Number(c.mine)) })).filter(c => c.key && c.ids.length),
      // and every guest who waits for a reply (Shervin, 22 December 2026, 1:18 pm: "Guests waiting for a reply, instead of about
      // 10,000 open conversations"; until then, every pending conversation)
      pending: await inbox.waiting(me).catch(() => null) };
  },
});
// The fork (apps/5705313.js; Shervin, 10 December): one file with the schema and the basic users, for anyone to start a Mench of
// their own from. Made from the ledger when first asked for, at most once in six hours; nothing of anyone is in it.
let forkApp = null;
const forkOf = () => forkApp || (forkApp = require('./apps/5705313')({ q, pool, GUEST, USER: USER_CHAIN, sites: loadSites, email: siteKey.email, phone: siteKey.phone, born, HOME: HOME.id, INCLUDE: pub.INCLUDE, FOLLOW: social.TYPE.follow, ACTIVE, NOTIFY, CONTACTS: [EMAIL, PHONE],
  SECRET: [...SECRET_FIELDS], KINDS: [...Object.values(pub.KIND), 31770], LIMITS, DOMAINS: T.domains, privateFields, hiddenTypes, skills: () => engine.all(),
  build: process.env.RENDER_GIT_COMMIT ? BUILD.slice(0, 7) : '', log: line => console.log('[fork] ' + line) }));
const allModelsMemo = { at: 0, key: '', body: null };
async function allModelsPage(html, site) {
  const origin = 'https://' + (/\./.test(String(site.host || '')) ? site.host : 'mench.com'), path = await pathOf('AllModels'), key = origin + path;
  if (!allModelsMemo.body || allModelsMemo.key !== key || Date.now() - allModelsMemo.at > 300000) {
    const r = await models.index(null), list = r.models, n$ = v => v === null || v === undefined ? '–' : String(v), money = v => v === null ? '–' : '$' + (Math.round(v * 100) / 100);
    const rows = list.map(m => '<tr><td>' + n$(m.rank) + '</td><th scope="row"><a href="/@' + esc(m.h) + '">' + esc(m.name) + '</a><br><small>' + esc(m.app.who || m.app.name) + ' · ' + esc(m.model) + (m.offered ? ' · offered by ' + esc(m.offered.map(o => o.who).join(', ')) : '') + '</small></th><td>' + n$(m.score) + '</td><td>' + esc(m.released || '–') + '</td><td>' + n$(m.arena) + '</td>'
      + '<td>' + money(m.input) + ' / ' + money(m.output) + '</td></tr>').join('');
    const promos = list.filter(m => m.promo);
    const title = 'All AI models, ranked: prices, release dates and scores', about = list.length + ' AI models on ' + site.name + ', ranked by total score, with their input and output prices, release dates and Arena score.';
    const body = '<div class="head"><h1>' + esc(title) + '</h1></div><div class="amseo"><p>' + esc(about) + '</p>'
      + (promos.length ? '<h2>Free periods and promotions</h2><ul>' + promos.map(m => '<li><a href="/@' + esc(m.h) + '">' + esc(m.name) + '</a>: ' + esc(m.promo) + '</li>').join('') + '</ul>' : '')
      + '<table><thead><tr><th>Rank</th><th>Model</th><th>Total score</th><th>Released</th><th>Arena score</th><th>Price per 1M tokens, in / out</th></tr></thead><tbody>' + rows + '</tbody></table>'
      + '<p>Arena score: <a href="https://arena.ai/leaderboard/text">Arena</a>, text, with style control. Release dates: <a href="https://artificialanalysis.ai/">Artificial Analysis</a>, each maker\'s own lists and announcements.</p></div>';
    const ld = { '@context': 'https://schema.org', '@type': 'ItemList', name: title, description: about, url: key, numberOfItems: list.length,
      itemListElement: list.slice(0, 200).map((m, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'SoftwareApplication', name: m.name, applicationCategory: 'AI model', url: origin + '/@' + m.h, ...(m.released ? { datePublished: m.released } : {}), ...(m.app.who ? { author: { '@type': 'Organization', name: m.app.who } } : {}),
        ...(m.input !== null ? { offers: { '@type': 'Offer', price: String(m.input), priceCurrency: 'USD', description: 'per million input tokens' } } : {}) } })) };
    allModelsMemo.at = Date.now(); allModelsMemo.key = key;
    allModelsMemo.body = { title: title + ' | ' + site.name, about, main: body, head: '<link rel="canonical" href="' + esc(key) + '">\n<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>\n' };
  }
  const b = allModelsMemo.body, at = s => s.replace(/\$/g, '$$$$');
  return html.replace(/<title>[^<]*<\/title>/, '<title>' + at(esc(b.title)) + '</title>').replace(/(<meta name="description" content=")[^"]*(")/, '$1' + at(esc(b.about)) + '$2')
    .replace(/(<meta property="og:title" content=")[^"]*(")/, '$1' + at(esc(b.title)) + '$2').replace(/(<meta property="og:description" content=")[^"]*(")/, '$1' + at(esc(b.about)) + '$2')
    .replace('</head>', at(b.head) + '</head>').replace('<main id="main"></main>', '<main id="main">' + at(b.main) + '</main>');
}
// Once at the start, as Shervin, while the index has never been read: Arena needs no key, so its scores are there from the first day
async function modelsFirst() {
  const [sh, arena] = await Promise.all(['Shervin', 'ArenaScore'].map(h => born.idOf(q, h).catch(() => 0)));
  if (!sh || !arena || (await q(`SELECT 1 FROM mench.links WHERE user_in = $1 LIMIT 1`, [arena])).length) return;
  const [u] = await q(`SELECT id, handle FROM mench.users WHERE id = $1`, [sh]); if (!u) return;
  await models.collect(await siteFor({ headers: { host: 'mench.com' } }), { id: Number(u.id), handle: u.handle, admin: ADMINS.has(Number(u.id)) });
}
// The release days looked up by hand (apps/3895802.js, RELEASED), for the versions that still have none: at each start, as Shervin
async function modelsReleased() {
  const sh = await born.idOf(q, 'Shervin').catch(() => 0); if (!sh) return;
  // one model, one user (ai.js, oneUserEach): a model a route once made a second user for is followed by the route instead
  if ((await ai.oneUserEach(await siteFor({ headers: { host: 'mench.com' } }), { id: Number(sh) }).catch(e => { console.error('[ai] the models two users stood for were not set right: ' + quiet(e)); return []; })).length) { lists.clear(); beat.at = 0; }
  // shortcuts (gemini-pro-latest) are not models: taken off every app's lists (ai.js, unmapGeneric; Shervin, 13 December, 11:56 pm)
  if ((await ai.unmapGeneric(await siteFor({ headers: { host: 'mench.com' } }), { id: Number(sh) }).catch(e => { console.error('[ai] the shortcuts were not taken off the lists of models: ' + quiet(e)); return []; })).length) { lists.clear(); beat.at = 0; }
  if (await models.seedReleased(await siteFor({ headers: { host: 'mench.com' } }), { id: Number(sh) })) { lists.clear(); beat.at = 0; }
  // the prices and free periods looked up by hand (apps/3895802.js, PRICES and PROMOS; Shervin, 13 December, 11:57 pm)
  if (await models.seedPrices(await siteFor({ headers: { host: 'mench.com' } }), { id: Number(sh) }).catch(e => { console.error('[models] the prices looked up by hand were not written: ' + quiet(e)); return 0; })) { lists.clear(); beat.at = 0; }
  // prices written wrong, put right once (apps/3895802.js, CORRECTED; Shervin, 16 December 2026, 12:10 pm)
  if (await models.correctPrices(await siteFor({ headers: { host: 'mench.com' } }), { id: Number(sh) }).catch(e => { console.error('[models] the prices written wrong were not put right: ' + quiet(e)); return 0; })) { lists.clear(); beat.at = 0; }
  await modelIcons();
}
// Names that follow a rename (refnames.js; Shervin, 14 December 2026, 1:44 am: "every time a handle or a hashtag is
// changed ... update ... to reflect the new handle or hashtag"). A reference written through the engine is an id and
// follows by itself; a name kept as text, in a post written by other code or a user's description, is written again.
// At each start every post and description is looked through once, as Shervin; then every 15 seconds the renames written
// since are followed, as whoever renamed.
const refs = require('./refnames')({ q, pool, log: line => console.log(line) });
const renamed = { last: 0, busy: false };
async function namesFollow() {
  if (!pool) return;
  const [m] = await q(`SELECT id FROM mench.chains ORDER BY id DESC LIMIT 1`); renamed.last = Number(m && m.id) || 0;
  const sh = await born.idOf(q, 'Shervin').catch(() => 0);
  const r = await refs.sweep({ domain: HOME.id, by: Number(sh) || HOME.id });
  if (r.written && (r.written.posts || r.written.bios)) beat.at = 0;
  const t = setInterval(() => namesTick().catch(e => console.error('[refs] ' + quiet(e))), 15000); if (t.unref) t.unref();
}
async function namesTick() {
  if (renamed.busy) return;
  renamed.busy = true;
  try {
    const [m] = await q(`SELECT id FROM mench.chains ORDER BY id DESC LIMIT 1`), upto = Number(m && m.id) || 0;
    if (upto <= renamed.last) return;
    const list = await refs.renames(renamed.last, upto); renamed.last = upto;
    if (list.length) { const w = await refs.follow(list); if (w.posts || w.bios) beat.at = 0; }
  } finally { renamed.busy = false; }
}
// A model wears the icon of its AI app (ai.js, icons; Shervin, 13 December 2026, 4:16 pm): set right at each start and
// when an administrator saves an AI app, as Shervin. Nothing is written when every model has it.
async function modelIcons() {
  const sh = await born.idOf(q, 'Shervin').catch(() => 0); if (!sh) return 0;
  const done = await ai.icons(await siteFor({ headers: { host: 'mench.com' } }), { id: Number(sh) }).catch(e => { console.error('[ai] the models were not given the icon of their AI app: ' + quiet(e)); return []; });
  if (done.length) { lists.clear(); beat.at = 0; }
  return done.length;
}
async function newModelsRepair() {
  const sh = await born.idOf(q, 'Shervin').catch(() => 0); if (!sh) return;
  const [u] = await q(`SELECT id, handle FROM mench.users WHERE id = $1`, [sh]); if (!u) return;
  const site = await siteFor({ headers: { host: 'mench.com' } });
  const me = { id: Number(u.id), handle: u.handle, admin: ADMINS.has(Number(u.id)) };
  await ai.repairFirstRun(site, me);
  await ai.catchUp(site, me).catch(e => console.error('[models] the picture models were not caught up: ' + quiet(e)));
  if (await ai.strayReplies(site, me).catch(e => { console.error('[ai] the replies of ideas were not taken back: ' + quiet(e)); return 0; })) beat.at = 0;
}
// Loops run once, a run that was missed is made up, and a run that was cut off is known and run again (Shervin, 12 December
// 2026). Which loops are owed a run, and the making of each once, is apps/3904406.loopclock.js: here is how it reads and writes the
// ledger, and the run itself (loopRun).
const loopClockOf = require('./apps/3904406.loopclock'), LOOP_OPEN = LOOP_WAIT / 60000 + 10, loopKey = loopClockOf.keyOf;
// the newest view of each of these loops that says how a run stands or ended: { post → { id, num, value } }
async function loopLast(posts) {
  const type = Number(await born.idOf(q, 'LoopRun').catch(() => 0)), out = new Map(); if (!type || !posts.length) return out;
  for (const r of await q(`SELECT DISTINCT ON (l.post_out) l.post_out, l.id, l.num, l.value FROM mench.links l
    WHERE l.type = $1 AND l.post_out = ANY($2::bigint[]) AND coalesce(l.value, '') NOT LIKE $3 ORDER BY l.post_out, l.id DESC`, [type, posts, loops.CUT + '%'])) out.set(Number(r.post_out), { id: Number(r.id), num: Number(r.num), value: r.value });
  return out;
}
// the minute up to which a loop is owed nothing: when its post was last written, or when it was last set going again
async function loopFloor(loop) {
  const paused = Number(await born.idOf(q, 'LoopPaused').catch(() => 0));
  const [r] = await q(`SELECT greatest((SELECT time FROM mench.chains WHERE id = $1), (SELECT max(v.time) FROM mench.chains p JOIN mench.chains v ON v.voids = p.id WHERE p.post_out = $2 AND p.type = $3)) AS at`, [loop.version, loop.post, paused]);
  return r && r.at ? Math.floor(new Date(r.at).getTime() / 60000) : 0;
}
// A deploy stops the old server once the new one answers (see below): from then on this server begins nothing.
const stopping = { at: 0 };
const loopClock = loopClockOf({ log: line => console.log(line), error: line => console.error(line), quiet: e => quiet(e), claims, cron, loops, open: LOOP_OPEN, ready: () => !!state.ready, stopping: () => !!stopping.at,
  loopsOf: () => loopLinks(), lastOf: posts => loopLast(posts), pausedOf: posts => loopPaused(posts), floorOf: loop => loopFloor(loop),
  // how many times the run of that minute was already found cut off: each time left a view that says so
  cutsOf: async (loop, num) => { const type = Number(await born.idOf(q, 'LoopRun').catch(() => 0)); return type ? Number((await q(`SELECT count(*)::int AS n FROM mench.links WHERE post_out = $1 AND type = $2 AND num = $3 AND value LIKE $4`, [loop.post, type, num, loops.CUT + '%']))[0].n) : 0; },
  // what became of an unfinished view is written in its place, by Loops, as the view of a run whose time came is
  writeCut: async (loop, view, value) => {
    const type = Number(await born.idOf(q, 'LoopRun').catch(() => 0)), app = Number(await born.idOf(q, 'Loops').catch(() => 0)); if (!type) throw new Error('@LoopRun is not on the ledger');
    const [dom] = await q(`SELECT domain FROM mench.chains WHERE id = $1`, [loop.version]);
    await asApp('Loops', () => q(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_out => $5, p_num => $6, p_value => $7, p_voids => $8)`, [dom ? Number(dom.domain) : HOME.id, app || loop.creator, type, loop.creator, loop.post, view.num, value, view.id]));
    beat.at = 0;
  },
  run: (loop, minute, o) => asApp('Loops', () => loopRun(loop, minute, null, o)) });
// (a run begun by the clock goes on after the turn of @JobLoops that found it: it is the doing of Loops all the same, see asApp)
const loopsDue = () => loopClock.due();
// A deploy stops the old server once the new one answers: it is asked to stop (SIGTERM) and given thirty seconds. It used
// to stop at once, in the middle of whatever it was doing. Now no job has another turn and no run is begun, the loop runs
// under way are given twenty seconds to end, and then it goes. A run that is still not done by then is cut off: its view
// says it is under way, nobody holds its claim once this server is gone, and the next server finds it so and runs it again.
process.on('SIGTERM', () => {
  if (stopping.at) return; stopping.at = Date.now();
  const under = () => loopClock.runs().filter(r => r.began);
  // (the AI answers under way are waited for too, twenty-two seconds at the most: ai.js, underWay. One still not back by
  // then is noted at its post as not answered, so nothing asked goes missing without a word: 15 December 2026)
  const answers = () => { try { return ai.underWay(); } catch (e) { return 0; } };
  console.log('[stop] asked to stop' + (under().length ? ': ' + under().map(r => '#' + r.hashtag).join(', ') + (under().length === 1 ? ' is' : ' are') + ' given twenty seconds to end' : ', with no loop running')
    + (answers() ? '; ' + answers() + ' AI answers under way are given twenty-two seconds to come' : ''));
  try { jobs.stop(); } catch (e) { /* not set up yet */ }
  // the calls a PMS made that still wait to be read are kept on the ledger for the server that follows (apps/3900164.js, keepCalls): five seconds at the most
  let kept = false;
  Promise.resolve().then(() => pms.keepCalls()).catch(e => console.error('[stop] the calls that waited were not kept: ' + quiet(e))).finally(() => { kept = true; });
  const wait = setInterval(() => {
    let left = []; try { left = under(); } catch (e) { /* it goes all the same */ }
    if (!kept && Date.now() - stopping.at < 5000) return;
    if (left.length && Date.now() - stopping.at < 20000) return;
    if (answers() && Date.now() - stopping.at < 22000) return;
    clearInterval(wait);
    if (left.length) console.log('[stop] stopped with ' + left.map(r => '#' + r.hashtag).join(', ') + ' still running: cut off, and run again by the next server');
    if (!answers()) return process.exit(0);
    // (the answers of a loop whose run is cut off here are asked by that run when the next server makes it again; every
    // other answer still out is asked again by the next server itself: ai.js, cutShort, and answersDue below)
    Promise.race([ai.cutShort({ loops: left.map(r => r.post) }), new Promise(done => setTimeout(() => done(-1), 4000))])
      .then(n => console.log('[stop] stopped with AI answers still to come: ' + (n < 0 ? 'not all could be noted in time' : n + ' noted at their posts as not answered')), () => {})
      .finally(() => process.exit(0));
  }, 200);
});
// @Batch (ai.js; Shervin, 10 December): a post that can wait is with its maker's batch service, and a hidden link at the
// post says so. Once a minute every such link is looked at: the maker is asked, with its member's own key, whether the
// batch has come back (no tokens), and when it has the answer is written. AI_BATCH_SECONDS: how often, for a test.
const batchState = { busy: false };
async function batchesDue() {
  if (!state.ready || batchState.busy) return '';
  batchState.busy = true; let n = 0;
  try {
    for (const run of await ai.batchRuns()) {
      const [u] = await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = $1`, [run.member]); if (!u) continue;
      const me = { id: Number(u.id), handle: u.handle, name: u.name, cover: u.cover || '', admin: ADMINS.has(Number(u.id)) };
      const home = (await loadSites().catch(() => [])).find(x => Number(x.id) === run.site), site = await siteFor({ headers: { host: (home && hostsOf(home)[0]) || 'mench.com' } });
      const did = await ai.batchLook(site, me, run).catch(e => { console.error('[ai] a batch of member ' + me.id + ' was not looked at: ' + quiet(e)); return ''; });
      if (did) { beat.at = 0; n++; }
    }
  } finally { batchState.busy = false; }
  return n ? (n === 1 ? '1 batch came back and was answered' : n + ' batches came back and were answered') : '';
}
// An AI answer a restart cut off is asked once more (ai.js: cutShort, cutRuns, askAgain; Shervin, 16 December 2026, 12:16 pm:
// "6. Ask again after deploy"). The server that stops notes each answer still with its maker at its post. Twice a minute
// the server that follows looks for those notes and asks each answer again, with its member's own key. One server does
// it (the job is one server's at a time), and each note is taken back before its answer is asked, so none is asked twice.
// A loop's answers too, where the loop's run had ended; a run that was itself cut off is made again whole (loopClock).
const againState = { busy: false };
async function answersDue() {
  if (!state.ready || againState.busy) return '';
  againState.busy = true; let asked = 0, left = 0;
  try {
    for (const run of await ai.cutRuns()) {
      const [u] = await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = $1`, [run.member]); if (!u) continue;
      const me = { id: Number(u.id), handle: u.handle, name: u.name, cover: u.cover || '', admin: ADMINS.has(Number(u.id)) };
      const home = (await loadSites().catch(() => [])).find(x => Number(x.id) === run.site), site = await siteFor({ headers: { host: (home && hostsOf(home)[0]) || 'mench.com' } });
      // An answer a loop asked for is asked as that loop's run asked it: by Loops, told what its writer may read, and
      // answering the loop (loopRun). A loop paused since, or a post that is no longer a loop, asks nothing.
      let who = me, leave = '', as = work => work();
      if (run.loop) {
        const loop = (await loopLinks(me.id).catch(() => [])).find(l => l.post === run.post);
        if (!loop) leave = 'its post is no longer a loop';
        else if ((await loopPaused([loop.post]).catch(() => new Map())).has(loop.post)) leave = 'its loop is paused';
        else { const brief = await loopBrief(me, loop).catch(e => { console.error('[loops] #' + loop.hashtag + ' was not briefed: ' + quiet(e)); return { told: '' }; });
          who = { ...me, viaLoop: true, loopTold: brief.told, loopTag: loop.hashtag }; as = work => asApp('Loops', work); }
      }
      const did = await as(() => ai.askAgain(site, who, run, { leave })).catch(e => { console.error('[ai] the answers of member ' + me.id + ' that a restart cut off were not asked again: ' + quiet(e)); return null; });
      if (did) { asked += did.asked; left += did.left; beat.at = 0; }
    }
  } finally { againState.busy = false; }
  return asked || left ? [asked ? (asked === 1 ? '1 answer a restart cut off was asked again' : asked + ' answers a restart cut off were asked again') : '', left ? (left === 1 ? '1 was left as not answered' : left + ' were left as not answered') : ''].filter(Boolean).join('; ') : '';
}
// A2A agents (apps/5707369.a2aout.js; Shervin, 10 December): a task an agent is still working at is a hidden link at the post that
// asked. Once a minute every such link is looked at: the agent is asked where its task stands (no tokens), and when it
// has ended its answer is written. So a task that takes an hour, or outlives a deploy, is still answered.
const agentState = { busy: false };
async function agentsDue() {
  if (!state.ready || agentState.busy) return '';
  agentState.busy = true; let n = 0;
  try {
    for (const run of await ai.agentRuns()) {
      const [u] = await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = $1`, [run.member]); if (!u) continue;
      const me = { id: Number(u.id), handle: u.handle, name: u.name, cover: u.cover || '', admin: ADMINS.has(Number(u.id)) };
      const home = (await loadSites().catch(() => [])).find(x => Number(x.id) === run.site), site = await siteFor({ headers: { host: (home && hostsOf(home)[0]) || 'mench.com' } });
      const did = await ai.agentLook(site, me, run).catch(e => { console.error('[a2a] a task an agent works at for member ' + me.id + ' was not looked at: ' + quiet(e)); return ''; });
      if (did) { beat.at = 0; n++; }
    }
  } finally { agentState.busy = false; }
  return n ? (n === 1 ? '1 task of an agent ended and was answered' : n + ' tasks of agents ended and were answered') : '';
}
// the connections among these users, as the Loops app and a connection's card name them
const connsOf = async users => { const list = await born.idOf(q, 'PMSConnections').catch(() => 0);
  return list && users.length ? (await q(`SELECT u.id, u.handle, u.name, coalesce(u.cover, '') AS cover FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.user_out = ANY($2::bigint[]) AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY u.id`, [list, users, pub.INCLUDE])).map(u => ({ id: Number(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover })) : []; };
// the loops of a member that name each connection: { a connection's handle → [{ hashtag, cron, says, next, last }] }, for its card in Connectors
async function loopsNaming(me) {
  const out = {}, type = await born.idOf(q, 'LoopRun').catch(() => 0), list = (await loopLinks(me.id)).slice(0, LOOP_MOST), paused = await loopPaused(list.map(l => l.post));
  for (const loop of list) {
    const conns = await connsOf(await loopRefs(loop.post)); if (!conns.length) continue;
    const [last] = type ? await q(`SELECT l.value, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.post_out = $1 AND l.type = $2 ORDER BY l.id DESC LIMIT 1`, [loop.post, type]) : [], next = loop.spec ? cron.next(loop.spec, new Date()) : null;
    const read = last ? loopRead(last.value, last.time) : null;
    for (const c of conns) (out[c.handle] = out[c.handle] || []).push({ hashtag: loop.hashtag, cron: loop.spec ? loop.spec.text : loop.value.slice(0, 60), ok: !!loop.spec, says: loop.spec ? cron.say(loop.spec) : '', often: loop.spec ? cron.often(loop.spec) : null, next: next && !paused.has(loop.post) ? next.getTime() : null, paused: paused.has(loop.post) || undefined, last: last ? { at: last.time, said: read.said.slice(0, 300), state: read.state } : null });
  }
  return out;
}
// The views of a loop, newest first: each says when, who started that run, and what it came to (apps/3904406.js).
// only: 'found' (it added or changed something), 'trouble' (it could not do its work), 'none' (it found nothing), or all of them
const LOOP_PAGE = 30;
// a view read back. One still "under way" long after a run could last was cut short (the server restarted under it): it is read as not done
const loopRead = (value, time) => { const v = loops.read(value);
  return v.state === 'open' && Date.now() - new Date(time).getTime() > LOOP_WAIT + 600000 ? { ...v, state: 'trouble', said: v.said + ': it was cut short and never said how it ended' } : v; };
async function loopViews(post, { limit = LOOP_PAGE, before = 0, only = '' } = {}) {
  const type = Number(await born.idOf(q, 'LoopRun').catch(() => 0)), app = Number(await born.idOf(q, 'Loops').catch(() => 0)); if (!type) return { views: [], more: false };
  const says = only === 'found' || only === 'trouble' || only === 'said', deep = only ? 1500 : limit + 1, args = [post, type, deep];      // a view that found something or met trouble says so: a blank one is neither
  if (before) args.push(before);
  const rows = await q(`SELECT l.id, l.value, l.creator, c.time, u.handle, u.name, coalesce(u.cover, '') AS cover FROM mench.links l JOIN mench.chains c ON c.id = l.id JOIN mench.users u ON u.id = l.creator
    WHERE l.post_out = $1 AND l.type = $2${before ? ' AND l.id < $4' : ''}${says ? " AND coalesce(l.value, '') <> ''" : ''} ORDER BY l.id DESC LIMIT $3`, args);
  // until 11 December every run was written as the loop's writer: one by hand said so in its words. Since then who wrote it is who started it
  const [since] = app ? await q(`SELECT min(id) AS id FROM mench.links WHERE type = $1 AND creator = $2`, [type, app]) : [], from = since && since.id ? Number(since.id) : Infinity;
  const all = rows.map(r => { const v = loopRead(r.value, r.time), hand = v.hand || (Number(r.creator) !== app && Number(r.id) > from);
    return { id: String(r.id), at: r.time, said: v.said, state: v.state, hand, by: { handle: r.handle, name: r.name || r.handle, cover: r.cover } }; });
  const fit = only === 'said' ? all.filter(v => v.state !== 'none') : only ? all.filter(v => v.state === only) : all;      // said: every view with something to say (Shervin, 12 December: the ones a history opens on)
  return { views: fit.slice(0, limit), more: fit.length > limit || (!!only && rows.length === deep) };
}
// how many views a loop has, and how many of each kind
async function loopCount(post) {
  const type = Number(await born.idOf(q, 'LoopRun').catch(() => 0)); if (!type) return { all: 0, found: 0, trouble: 0, open: 0, none: 0 };
  const [n] = await q(`SELECT count(*) AS n FROM mench.links WHERE post_out = $1 AND type = $2`, [post, type]);
  const said = await q(`SELECT l.value, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.post_out = $1 AND l.type = $2 AND coalesce(l.value, '') <> '' ORDER BY l.id DESC LIMIT 5000`, [post, type]);
  const t = { found: 0, trouble: 0, open: 0, none: 0 }; for (const r of said) t[loopRead(r.value, r.time).state]++;
  const last = said.find(r => loops.read(r.value).state === 'found');
  return { all: Number(n.n), found: t.found, trouble: t.trouble, open: t.open, none: Number(n.n) - t.found - t.trouble - t.open, lastFound: last ? last.time : null };
}
// the Loops app: a member's own loops (every loop, for an administrator), each with when it runs next, whether it is paused, and its views
async function loopsOf(me) {
  const list = await loopLinks(me.admin ? null : me.id), bots = await ai.apps(), out = [], paused = await loopPaused(list.map(l => l.post));
  const nm = Number(await born.idOf(q, 'NewModels').catch(() => 0)), [scout] = nm ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover FROM mench.users WHERE id = $1`, [nm]) : [];      // New Models is asked too, by a loop that references it
  for (const loop of list.slice(0, 200)) {
    const [p] = await q(`SELECT p.id, p.body, p.creator, u.handle, u.name, u.cover FROM mench.posts p JOIN mench.users u ON u.id = p.creator WHERE p.id = $1`, [loop.post]); if (!p) continue;
    const mine = loop.creator === me.id, body = await bodyFor({ id: p.id, body: p.body, creator: p.creator }, me);      // a limited loop this reader may not open is listed by its hashtag alone
    const refs = await loopRefs(loop.post), conns = await connsOf(refs);
    const seen = await loopViews(loop.post, { limit: 6 }), count = await loopCount(loop.post), stop = paused.get(loop.post);
    const next = loop.spec && !stop ? cron.next(loop.spec, new Date()) : null;
    const head = body === null ? '' : String(body || '').split('\n')[0].slice(0, 600);      // its whole first line: the page shows the title in full (14 December)
    out.push({ hashtag: loop.hashtag, title: head ? named(head, await lookup([head])) : '', limited: body === null || undefined, mine, author: { handle: p.handle, name: p.name, cover: p.cover || '' },
      cron: loop.spec ? loop.spec.text : loop.value.slice(0, 60), ok: !!loop.spec, says: loop.spec ? cron.say(loop.spec) : '', often: loop.spec ? cron.often(loop.spec) : null, next: next ? next.getTime() : null, paused: stop ? { by: stop.by, at: stop.at } : undefined,
      // who it asks: the models it names first (a loop that references @ClaudeOpus55 is answered as that model), then the AI apps,
      // the connections, and New Models (Shervin, 14 December 2026, 2:18 am)
      asks: [...(await ai.modelsAmong(refs).catch(() => [])), ...bots.filter(b => !b.beside && refs.includes(b.id)), ...conns, ...(scout && refs.includes(Number(scout.id)) ? [scout] : [])].map(b => ({ handle: b.handle, name: b.name, cover: b.cover })), views: seen.views, more: seen.more, count });
  }
  const app = Number(await born.idOf(q, 'Loops').catch(() => 0)), [au] = app ? await q(`SELECT handle, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = $1`, [app]) : [];
  return { ok: true, loops: out, now: Date.now(), app: au ? { handle: au.handle, name: au.name || au.handle, cover: au.cover } : null };
}
const loopMine = async (me, hashtag) => (await loopLinks(me.admin ? null : me.id)).find(l => l.hashtag.toLowerCase() === String(hashtag || '').replace(/^#/, '').toLowerCase());
// more of one loop's views: all of them, or only those that found or changed something, met trouble, or found nothing
async function loopViewsOf(me, hashtag, only, before) {
  const loop = await loopMine(me, hashtag); if (!loop) return { error: Sx('SayThatLoopWasNotFoundAmongYours', "That loop was not found among yours") };
  const kind = ['found', 'trouble', 'none', 'said'].includes(String(only)) ? String(only) : '', from = /^\d{1,18}$/.test(String(before || '')) ? Number(before) : 0;
  return { ok: true, hashtag: loop.hashtag, only: kind, ...(await loopViews(loop.post, { only: kind, before: from })), count: await loopCount(loop.post) };
}
async function loopNow(me, body) {
  const loop = await loopMine(me, body.hashtag);
  if (!loop) throw new pub.Say(Sx('SayThatLoopWasNotFoundAmongYours', "That loop was not found among yours"));
  if (!mayPost(me.id)) throw new pub.Say(Sx('SayThatIsALotInOneHourTryAgainALittleLater3xb3', "That is a lot in one hour. Try again a little later"));
  // a run by hand holds the loop's claim as any run does: one loop is run by one server at a time, and a run that goes on
  // (a connection being updated) is known to be alive for as long as its claim is held
  const key = loopKey(loop.post);
  if (!(await claims.take(key).catch(() => false))) throw new pub.Say(Sx('SayThatLoopIsRunningNowTryAgainOnceItHasEnded4qzx', "That loop is running now. Try again once it has ended"));
  let keep = false, r = null;
  try { r = await loopRun(loop, Math.floor(Date.now() / 60000), me, { done: () => { claims.free(key).catch(() => {}); } }); keep = !!(r && r.open); }
  finally { if (!keep) await claims.free(key).catch(() => {}); }
  const v = r ? loops.read(r.value) : null;
  return { ok: true, asked: r ? r.asked : [], said: v ? v.said : '', state: v ? v.state : '' };
}
// A loop is paused or set going again by its writer (any loop, by an administrator): while it is paused its time passes
// without a run. Running it by hand still works. body: { hashtag, pause: true | false }
async function loopPause(site, me, body) {
  const loop = await loopMine(me, body.hashtag);
  if (!loop) throw new pub.Say(Sx('SayThatLoopWasNotFoundAmongYours', "That loop was not found among yours"));
  const type = await born.idOf(q, 'LoopPaused').catch(() => 0); if (!type) throw new pub.Say(Sx('SayALoopCannotBePausedHereYet', "A loop cannot be paused here yet"));
  const now = (await loopPaused([loop.post])).get(loop.post), want = body.pause !== false;
  if (want && !now) await q(`SELECT mench.append($1, $2, $3, p_user_in => $2, p_post_out => $4)`, [site.id, me.id, type, loop.post]);
  if (!want && now) await q(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, LEDGER.voided, now.link]);
  if (want !== !!now) { beat.at = 0; console.log('[loops] #' + loop.hashtag + ' was ' + (want ? 'paused' : 'set going again') + ' by member ' + me.id); }
  return { ok: true, paused: want };
}
// a post that is being published with an @Loops line: the line must say when, and a member keeps thirty loops at most
async function loopCheck(me, text, editing) {
  const id = await born.idOf(q, 'Loops').catch(() => 0); if (!id) return;
  const [u] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [id]); if (!u) return;
  const line = String(text || '').split('\n').map(l => new RegExp('^\\s*@' + u.handle + '(?![A-Za-z0-9])\\s*(.*)$', 'i').exec(l)).find(Boolean);
  if (!line) return;
  if (!loopSpec(line[1])) throw new pub.Say('@' + u.handle + ' ' + LOOP_HELP);
  if (!editing && (await loopLinks(me.id)).length >= LOOP_MOST) throw new pub.Say(Sx('SayYouHaveLoopsRemoveOneFirst74tb', "You have {} loops. Remove one first", LOOP_MOST));
}

async function websiteOf(uid) {
  const f = await born.idOf(q, 'VerifiedWebsite').catch(() => 0); if (!f) return '';
  const [r] = await q(`SELECT value FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND creator <> $2 AND post_in IS NULL AND post_out IS NULL ORDER BY id DESC LIMIT 1`, [f, uid, pub.INCLUDE]);
  return r ? domainOf(r.value) : '';
}
const checked = new Map();
async function website(site, me, body) {
  const f = await born.idOf(q, 'VerifiedWebsite'); if (!f) throw new pub.Say(Sx('SayWebsiteChecksAreNotSetUpOnThisLedgerYet', "Website checks are not set up on this ledger yet"));
  const mineNow = async run => run(`SELECT id, value FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND post_in IS NULL AND post_out IS NULL`, [f, me.id, pub.INCLUDE]);
  const write = async work => { const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try { await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)'); const out = await work(run); await client.query('COMMIT'); beat.at = 0; return out; }
    catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); } };
  if (body.remove) return write(async run => { const had = await mineNow(run); for (const h of had) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, LEDGER.voided, h.id]); return { ok: true, website: '', chains: had.length }; });
  const domain = domainOf(body.domain);
  if (!domain) throw new pub.Say(Sx('SayEnterADomainSuchAsExampleCom6s2y', "Enter a domain, such as example.com"));
  const token = await websiteToken(me.id, domain), how = { ok: true, domain, token, file: 'https://' + domain + '/.well-known/mench-verify.txt', website: await websiteOf(me.id) };
  if (!body.check) return how;
  const now = Date.now(), log = (checked.get(me.id) || []).filter(t => now - t < 3600000);
  if (log.length >= 20) throw new pub.Say(Sx('SayThatIsALotOfChecksInOneHourTryAgainALittleLa7936', "That is a lot of checks in one hour. Try again a little later"));
  checked.set(me.id, [...log, now]);
  const by = await websiteProof(domain, token);
  if (!by) return { ...how, ok: false, error: Sx('SayTheRecordWasNotFoundOnYetANewDNSRecordCanTak2kq0', "The record was not found on {} yet. A new DNS record can take a few minutes to show; then check again.", domain) };
  return write(async run => {
    for (const h of await mineNow(run)) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, LEDGER.voided, h.id]);
    await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [site.id, site.id, pub.INCLUDE, f, me.id, domain]);      // written by the site: it is the site that checked
    console.log('[website] member ' + me.id + ' proved ' + domain + ' by ' + by);
    return { ...how, website: domain, by };
  });
}
// First steps (Shervin, 8 December): what a new member has done so far, and what to offer for the rest.
async function firstSteps(site, me) {
  const [n] = await q(`SELECT (SELECT count(*) FROM mench.links WHERE type = $2 AND user_out = $1 AND user_in IS NOT NULL AND post_in IS NULL AND post_out IS NULL) AS people,
    (SELECT count(*) FROM mench.links WHERE type = $2 AND user_in = $1 AND post_out IS NOT NULL AND user_out IS NULL AND post_in IS NULL) AS tags,
    (SELECT count(*) FROM mench.posts WHERE creator = $1) AS posts, (SELECT cover FROM mench.users WHERE id = $1) AS cover`, [me.id, social.TYPE.follow]);
  const connected = (await ai.mine(me).catch(() => [])).length, apps = new Set((await ai.apps()).map(a => a.id));
  const followed = new Set((await q(`SELECT user_in FROM mench.links WHERE type = $1 AND user_out = $2 AND user_in IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [social.TYPE.follow, me.id])).map(r => Number(r.user_in)));
  const sug = await api.tofollow(site, me, 0);
  const t = await trending(site, await social.hidden(me));
  const mineTags = new Set((await q(`SELECT lower(p.hashtag) AS h FROM mench.links l JOIN mench.posts p ON p.id = l.post_out WHERE l.type = $1 AND l.user_in = $2 AND l.user_out IS NULL AND l.post_in IS NULL`, [social.TYPE.follow, me.id])).map(r => r.h));
  return { done: { people: [...followed].filter(id => !apps.has(id)).length, tags: Number(n.tags), ai: connected, posts: Number(n.posts), photo: /^(https:\/\/|@)/.test(String(n.cover || '')) },
    people: sug.users.filter(u => !u.ai).slice(0, 8), apps: (await ai.apps()).filter(a => a.service).slice(0, 8).map(a => ({ handle: a.handle, name: a.name, cover: a.cover, following: followed.has(a.id) })),
    tags: t.tags.slice(0, 8).map(x => ({ ...x, on: mineTags.has(x.hashtag.toLowerCase()) })) };
}
// New accounts (Shervin, 8 December): for its first three days an account posts, messages and names people less in an
// hour than it may later, so a new account cannot be used to flood the site. Administrators are not held to it.
const joinedAt = new Map(), freshLog = new Map(), FRESH_DAYS = 3;
async function isFresh(me) {
  if (!me || isAdmin(me)) return false;
  let t = joinedAt.get(me.id);
  if (t === undefined) { const [r] = await q(`SELECT extract(epoch FROM time) AS t FROM mench.chains WHERE id = $1`, [me.id]); t = r ? Number(r.t) * 1000 : 0; if (joinedAt.size > 5000) joinedAt.clear(); joinedAt.set(me.id, t); }
  return Date.now() - t < FRESH_DAYS * 86400000;
}
function mayFresh(id, what, most, now = Date.now()) {
  const k = id + ':' + what, log = (freshLog.get(k) || []).filter(t => now - t < 3600000);
  if (log.length >= most) return false;
  if (freshLog.size > 5000) freshLog.clear();
  freshLog.set(k, [...log, now]);
  return true;
}
const namesIn = text => new Set([...String(text || '').matchAll(/(?:^|[\s(\[{"'])[+\-!?:;.,|=_~^*]?@([A-Za-z0-9]{1,55})/g)].map(m => m[1].toLowerCase()));
// The words a member muted (@MutedWords, a field of their profile): words, #hashtags and @handles, separated by commas.
const mutedMemo = new Map();
async function mutedOf(uid) {
  if (!uid) return [];
  const m = mutedMemo.get(uid); if (m && Date.now() - m.at < 15000) return m.list;
  const f = await born.idOf(q, 'MutedWords').catch(() => 0);
  const [r] = f ? await q(`SELECT value FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL ORDER BY id DESC LIMIT 1`, [f, uid, [pub.INCLUDE, 41011]]) : [];
  const v = r ? String(r.value || '') : '';
  const list = [...new Set(v.split(/[,\n]+/).map(w => w.trim().toLowerCase()).filter(w => w.replace(/^[@#]/, '').length >= 2))].slice(0, 200);
  if (mutedMemo.size > 2000) mutedMemo.clear();
  mutedMemo.set(uid, { at: Date.now(), list });
  return list;
}
// Whether a card holds one of them: a plain word anywhere in its title or text (whole words), a #hashtag it is or
// references, an @handle that wrote it or that it names.
function isMuted(card, list) {
  if (!list.length) return false;
  const text = (String(card.title || '') + '\n' + String(card.text || '')).toLowerCase(), by = String((card.author || {}).handle || '').toLowerCase(), tag = String(card.hashtag || '').toLowerCase();
  return list.some(w => w[0] === '@' ? by === w.slice(1) || new RegExp('(^|[^a-z0-9])' + w + '(?![a-z0-9])').test(text)
    : w[0] === '#' ? tag === w.slice(1) || new RegExp('(^|[^a-z0-9])' + w + '(?![a-z0-9])').test(text)
    : new RegExp('(^|[^\\p{L}\\p{N}])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}])', 'u').test(text));
}
// A member's own data (Shervin, 8 December): everything they wrote and every link they made or that names them, written
// out as it is read so that a long history does not have to be held in memory. JSON holds all of it; Markdown, the posts.
const exported = new Map();
async function exportData(res, site, me, kind) {
  const now = Date.now(), log = (exported.get(me.id) || []).filter(t => now - t < 3600000);
  if (log.length >= 6) { res.writeHead(429, { 'content-type': 'application/json; charset=utf-8' }); return res.end(JSON.stringify({ error: Sx('SayThatIsALotOfDownloadsInOneHourTryAgainALittl7afv', "That is a lot of downloads in one hour. Try again a little later") })); }
  exported.set(me.id, [...log, now]);
  const [u] = await q(`SELECT id, handle, name, cover, bio FROM mench.users WHERE id = $1`, [me.id]);
  const stamp = new Date().toISOString().slice(0, 10), md = kind === 'md';
  res.writeHead(200, { 'content-type': md ? 'text/markdown; charset=utf-8' : 'application/json; charset=utf-8', 'content-disposition': 'attachment; filename="' + site.name.replace(/[^A-Za-z0-9]+/g, '-').toLowerCase() + '-' + u.handle + '-' + stamp + (md ? '.md' : '.json') + '"', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  const contact = async field => { try { return [...new Set((await contactsOf(field, me.id)).map(tidyContact(field)).filter(Boolean))]; } catch (e) { return []; } };
  const profile = { id: Number(u.id), handle: u.handle, name: u.name || '', cover: u.cover || '', bio: u.bio || '', email: await contact(EMAIL), phone: await contact(PHONE) };
  const J = v => JSON.stringify(v);
  if (md) res.write('# ' + (profile.name || profile.handle) + ' (@' + profile.handle + ')\n\n' + (profile.bio ? profile.bio + '\n\n' : '') + Sx('SayExportedFromOn5cjo', "Exported from {} on {}.", site.name, stamp) + '\n\n## ' + Sx('SayPosts', "Posts") + '\n');
  else res.write('{"exported":' + J(new Date().toISOString()) + ',"site":' + J(site.name) + ',"user":' + J(profile) + ',"posts":[');
  let last = 0, first = true, posts = 0, links = 0;
  for (;;) {
    const rows = await q(`SELECT p.id, p.hashtag, p.body, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time FROM mench.posts p WHERE p.creator = $1 AND p.id > $2 ORDER BY p.id LIMIT 400`, [me.id, last]);
    if (!rows.length) break;
    last = rows[rows.length - 1].id;
    const texts = rows.map(r => r.body || ''), lim = await limitedOf(rows.map(r => r.id));
    const names = await lookup(texts);
    rows.forEach((r, i) => {
      const text = named(texts[i], names).replace(/^\n+/, ''), limited = lim.has(String(r.id));
      if (md) res.write('\n### #' + r.hashtag + '\n\n' + new Date(r.time).toISOString().slice(0, 16).replace('T', ' ') + (limited ? ' · ' + Sx('SayPrivate6jjb', "private") : '') + '\n\n' + text + '\n\n---\n');
      else { res.write((first ? '' : ',') + J({ id: Number(r.id), hashtag: r.hashtag, time: r.time, private: limited || undefined, text })); first = false; }
      posts++;
    });
  }
  if (md) { res.end('\n' + Sx('SayPosts4paq', "{} posts.", posts) + '\n'); return console.log('[export] member ' + me.id + ' downloaded ' + posts + ' posts as Markdown'); }
  res.write('],"links":[');
  const ids = (await q(`SELECT id FROM mench.links WHERE creator = $1 UNION SELECT id FROM mench.links WHERE user_in = $1 UNION SELECT id FROM mench.links WHERE user_out = $1`, [me.id])).map(r => String(r.id)).sort((a, b) => Number(a) - Number(b));
  first = true; await privateFields();
  for (let i = 0; i < ids.length; i += 2000) {
    const rows = await q(`SELECT l.id, l.type, l.num, l.value, l.creator, l.user_in, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS time, t.name AS type_name, w.handle AS by, ui.handle AS ui, uo.handle AS uo, pi.hashtag AS pi, po.hashtag AS po, pi.creator AS pi_by
      FROM mench.links l LEFT JOIN mench.users t ON t.id = l.type LEFT JOIN mench.users w ON w.id = l.creator LEFT JOIN mench.users ui ON ui.id = l.user_in LEFT JOIN mench.users uo ON uo.id = l.user_out
        LEFT JOIN mench.posts pi ON pi.id = l.post_in LEFT JOIN mench.posts po ON po.id = l.post_out WHERE l.id = ANY($1::bigint[]) ORDER BY l.id`, [ids.slice(i, i + 2000)]);
    for (const r of rows) {
      let value = NOISE.test(r.value || '') || hiddenValue(r) ? '' : answersOf.unpack(r.value) ? answersOf.plain(r.value) : String(r.value || '');      // (several answers kept together read as their words)      // a value no list shows is left out (their email and phone are given above)
      res.write((first ? '' : ',') + J({ id: Number(r.id), time: r.time, type: r.type_name || String(r.type), by: r.by ? '@' + r.by : undefined, userUp: r.ui ? '@' + r.ui : undefined, userDown: r.uo ? '@' + r.uo : undefined,
        postLeft: r.pi ? '#' + r.pi : undefined, postRight: r.po ? '#' + r.po : undefined, number: r.num === null ? undefined : Number(r.num), value: value || undefined }));
      first = false; links++;
    }
  }
  res.end(']}');
  console.log('[export] member ' + me.id + ' downloaded ' + posts + ' posts and ' + links + ' links as JSON');
}
async function appearanceOf(uid) {
  const [r] = await q(`SELECT ${born.BORN('o')} AS b FROM mench.links l JOIN mench.users o ON o.id = l.user_in WHERE l.user_out = $1 AND l.type = ANY($2::bigint[]) AND l.post_in IS NULL AND l.post_out IS NULL
    AND ${born.BORN('o')} IN ('appearancelight', 'appearancedark', 'appearancedevice') ORDER BY l.id DESC LIMIT 1`, [uid, [pub.INCLUDE, 41011]]);
  return r ? (r.b === 'appearancelight' ? 'light' : r.b === 'appearancedark' ? 'dark' : '') : '';
}
// Whether the ledger keeps an app (by the handle it was born with) under a superpower: then only its holders open it.
// An app the ledger does not hold counts as kept, so nothing opens by default.
async function underPower(app) {
  const id = Number(await born.idOf(q, app).catch(() => 0)) || 0;
  return !id || (await q(`SELECT 1 FROM mench.links x JOIN mench.users g ON g.id = x.user_in WHERE x.user_out = $1 AND x.type = $2 AND x.post_in IS NULL AND x.post_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%' LIMIT 1`, [id, pub.INCLUDE])).length > 0;
}
const gateMemo = { key: '', data: null };
async function gates() {
  const key = await pulse();
  if (gateMemo.key === key && gateMemo.data) return gateMemo.data;
  const need = await born.idOf(q, 'RequireMemberApps').catch(() => 0);
  const rows = await q(`SELECT u.handle, ${born.BORN('u')} AS born,
      EXISTS (SELECT 1 FROM mench.links m WHERE m.user_in = $2 AND m.user_out = u.id AND m.type = $3 AND m.post_in IS NULL AND m.post_out IS NULL) AS members
    FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL`, [APPS_HOME, Number(need) || 0, pub.INCLUDE]);
  const page = r => { const st = APP_STATE[r.born]; return st && st[0] === 'live' && st[1] === 'self'; };
  const login = rows.find(r => r.born === 'login');
  const data = { login: '/' + String(login ? login.handle : 'login').toLowerCase(), pages: new Set(rows.filter(r => r.members && page(r)).map(r => String(r.handle).toLowerCase())) };
  gateMemo.key = key; gateMemo.data = data;
  return data;
}

async function formSettings() {
  const key = await names();                                 // a form's settings are users placed under it: the second pulse
  if (settingsMemo.key === key && settingsMemo.data) return settingsMemo.data;
  const rows = await q(`SELECT pl.user_out AS form, s.id, s.handle, s.name, coalesce(s.cover, '') AS cover, split_part(coalesce(s.bio, ''), E'\n', 1) AS about, fl.value AS says,
      (SELECT dl.user_in FROM mench.links dl JOIN mench.links dd ON dd.user_in = $3 AND dd.user_out = dl.user_in AND dd.type = $2 AND dd.post_in IS NULL AND dd.post_out IS NULL
        WHERE dl.user_out = s.id AND dl.type = $2 AND dl.post_in IS NULL AND dl.post_out IS NULL ORDER BY ${ledgerOrder.UNDER('dd')} LIMIT 1) AS kind
    FROM mench.links pl JOIN mench.links fl ON fl.user_in = pl.user_out AND fl.type = $2 AND fl.post_in IS NULL AND fl.post_out IS NULL JOIN mench.users s ON s.id = fl.user_out
    WHERE pl.user_in = $1 AND pl.type = $2 AND pl.post_in IS NULL AND pl.post_out IS NULL
      AND EXISTS (SELECT 1 FROM mench.links x WHERE x.user_in = $4 AND x.user_out = s.id AND x.type = $2 AND x.post_in IS NULL AND x.post_out IS NULL)
    ORDER BY pl.user_out, ${ledgerOrder.UNDER('fl')}`, [4737, pub.INCLUDE, DATA_TYPES, FORM_SETTINGS]);
  const kinds = new Map((await q(`SELECT d.id, d.handle, d.name, l.value AS sample FROM mench.links l JOIN mench.users d ON d.id = l.user_out
    WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL`, [DATA_TYPES, pub.INCLUDE])).map(d => [Number(d.id), { handle: d.handle, name: d.name, sample: d.sample || '' }]));
  const forms = {};
  for (const r of rows) {
    const list = forms[String(r.form)] || (forms[String(r.form)] = []);
    if (list.some(x => x.handle === r.handle)) continue;
    const k = r.kind ? kinds.get(Number(r.kind)) : null;
    list.push({ handle: r.handle, name: r.name || r.handle, cover: r.cover, about: r.about || '', says: r.says ? String(r.says).slice(0, 200) : undefined,
      kind: k ? { handle: k.handle, name: k.name, sample: k.sample } : undefined });
  }
  // The options of an AI reply (Shervin, 17 December 2026, 1:51 pm: "The AI commands need to be reformatted so it becomes in
  // the form of a dynamic profile, and it gets suggested after a user selects an AI app ... in the same way that the form
  // settings become available if they select that form"). They are the users the ledger places under @AICommands, in its
  // order, each read as a form's setting is: one placed under a data type takes a value of that type, one under none is a
  // switch, on when it is referenced. The writing window offers them once a post asks an AI app.
  const cid = await ai.commandsId().catch(() => 0);
  const cmds = cid ? await q(`SELECT s.id, s.handle, s.name, coalesce(s.cover, '') AS cover, split_part(coalesce(s.bio, ''), E'\n', 1) AS about,
      (SELECT dl.user_in FROM mench.links dl JOIN mench.links dd ON dd.user_in = $3 AND dd.user_out = dl.user_in AND dd.type = $2 AND dd.post_in IS NULL AND dd.post_out IS NULL
        WHERE dl.user_out = s.id AND dl.type = $2 AND dl.post_in IS NULL AND dl.post_out IS NULL ORDER BY ${ledgerOrder.UNDER('dd')} LIMIT 1) AS kind
    FROM mench.links fl JOIN mench.users s ON s.id = fl.user_out WHERE fl.user_in = $1 AND fl.type = $2 AND fl.post_in IS NULL AND fl.post_out IS NULL
    ORDER BY ${ledgerOrder.UNDER('fl')}`, [cid, pub.INCLUDE, DATA_TYPES]) : [];
  const asked = [];
  for (const r of cmds) { if (asked.some(x => x.handle === r.handle)) continue; const k = r.kind ? kinds.get(Number(r.kind)) : null;
    asked.push({ handle: r.handle, name: r.name || r.handle, cover: r.cover, about: r.about || '', kind: k ? { handle: k.handle, name: k.name, sample: k.sample } : undefined }); }
  settingsMemo.key = key; settingsMemo.data = { forms, ai: asked };
  return settingsMemo.data;
}
async function ledgerList(id) {
  const [head] = await q(`SELECT id, handle, name, cover, split_part(coalesce(bio, ''), E'\n', 1) AS about FROM mench.users WHERE id = $1`, [id]);
  if (!head) return null;
  const items = await q(`SELECT u.id, u.handle, u.name, u.cover, split_part(coalesce(u.bio, ''), E'\n', 1) AS about FROM mench.links l JOIN mench.users u ON u.id = l.user_out
    WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY ${ledgerOrder.UNDER('l')}`, [id, pub.INCLUDE]);
  return { id: Number(head.id), handle: head.handle, name: head.name, cover: head.cover || '', about: head.about || '', items: items.map(u => ({ id: Number(u.id), handle: u.handle, name: u.name, cover: u.cover || '', about: u.about || '' })) };
}
// The address of a page that is an app: "/" and the handle of its user on the ledger, as @URLStructure lays it down for
// @apps. The code knows an app by its id (WORDS); what it is called and where it lives are read from the ledger, so a
// renamed handle moves the address with it. Before the ledger is read, the handle the app had when this was written.
async function pathOf(key) {
  const w = pool ? (await legend().catch(() => null)) : null, word = w && w.words[key.toLowerCase()];
  return '/' + String(word ? word.handle : key).toLowerCase();
}
// What the site says in its own words (words.js). Each text the page or the server writes itself is a user on the
// ledger, born with the text as its name, written as @Shervin and listed under @Words by the part of the site it stands
// in. They are written once, at the start, from the calls found in the sources. The page is then told only what has
// changed: the texts whose user says something else today. The server's own texts (say.js) are told the same, whenever
// the ledger moves.
const SAYS = { want: null, ids: new Map(), under: [], key: null, said: {} };
// The users of the site's own texts are kept out of what people search and choose from: a search for "task" is for the
// task app and for people, not for forty sentences that mention a task. They are found when what is typed asks for them
// by their own handles (@Say…, @Words…), and they stay open at their addresses, under @Words, and behind Alt and a click.
const quietUsers = (alias, typed, admin = false, mine = 0) => (!SAYS.under.length || /^@?\s*(say|words)/i.test(String(typed || '').trim()) ? ''
  : ` AND NOT EXISTS (SELECT 1 FROM mench.links wl WHERE wl.user_out = ${alias}.id AND wl.user_in IN (${SAYS.under.join(',')}))`)
  // The entries of the menus the same (menus.js: a tab, a column, a state, each a source of its own): kept out of what a note
  // references and of a member's search, and found by whoever changes them: an administrator's search, or a menu's own handle
  + (admin || !MENU_ENTRIES.ids.length || MENU_ENTRIES.asked(typed) ? '' : ` AND NOT (${alias}.id = ANY('{${MENU_ENTRIES.ids.join(',')}}'::bigint[]))`)
  + (admin ? '' : ` AND ${FILE_SEEN(alias, mine)}`);      // and the photos of notes this reader may not open
const MENU_ENTRIES = { ids: [], asked: typed => { const t = String(typed || '').trim().replace(/^@/, '').toLowerCase(); return t.length > 4 && menuTrees.TREES.some(x => t.startsWith(x.root.handle.toLowerCase())); } };
async function menuEntriesFound() { const ids = await born.idsOf(q, menuTrees.entries()); MENU_ENTRIES.ids = [...new Set(Object.values(ids).map(Number).filter(Boolean))]; }
const saySources = () => wording.sources(__dirname);       // the page, then every source of the server
async function seedWords() {
  const want = wording.want(saySources()), all = [want.root, ...want.lists, ...want.words];
  let made = 0;
  for (let i = 0; i < all.length; i += 100)                        // a hundred at a time, so the ledger's one writer is never held for long
    made += (await registry.seed(pool, { domain: HOME.id, creator: HOME.id, want: all.slice(i, i + 100), log: line => console.log('[words] ' + line) })).length;
  if (made) { console.log('[words] ' + made + ' users written for the texts of the site'); beat.at = 0; }
  // the users of the texts, found once by the handles they were born with. A user the ledger held under such a handle
  // before @Words itself was written is somebody else's, and is left alone.
  // a text that had left the ledger (wording.GONE) and is said again is written again
  const goneOnce = new Set(wording.GONE.map(h => h.toLowerCase())), back = want.words.filter(w => goneOnce.has(w.handle.toLowerCase()));
  if (back.length) { const n = (await registry.seed(pool, { domain: HOME.id, creator: HOME.id, want: back, again: true, log: line => console.log('[words] ' + line) })).length; if (n) { console.log('[words] ' + n + ' texts are said again, and are on the ledger again'); beat.at = 0; } }
  const ids = await born.idsOf(q, all.map(w => w.handle)), root = ids[want.root.handle.toLowerCase()] || 0;
  SAYS.ids = new Map(root ? want.words.map(w => [w.handle, ids[w.handle.toLowerCase()] || 0]).filter(([, id]) => id > root) : []);
  SAYS.under = root ? [want.root, ...want.lists].map(w => ids[w.handle.toLowerCase()] || 0).filter(id => id >= root) : [];
  SAYS.want = want; SAYS.key = null;
  // and the ones it says no more leave it, once
  const saidStill = new Set(want.words.map(w => w.handle.toLowerCase()));
  await registry.retireTexts(pool, { domain: HOME.id, creator: HOME.id, handles: wording.GONE.filter(h => !saidStill.has(h.toLowerCase())), under: SAYS.under, log: line => console.log('[words] ' + line) }).then(gone => { if (gone.length) beat.at = 0; }, e => console.error('[words] nothing left the ledger: ' + e.message));
  console.log('[words] ' + SAYS.ids.size + ' of ' + want.words.length + ' texts of the site are users on the ledger, in ' + want.lists.length + ' lists under @' + want.root.handle);
  const said = await saidNow();
  if (Object.keys(said).length) console.log('[words] ' + Object.keys(said).length + ' texts say something else on the ledger than in the source, and are said as the ledger has them');
}
// The texts whose user says something else today than the source: { handle: text }. Read once for each state of the
// ledger, and handed to say.js as it is read, so the server answers in the ledger's words as the page does.
async function saidNow() {
  if (!SAYS.want || !SAYS.ids.size) return {};
  const key = await names();                                 // a text says something else only once its user was renamed: a chain of a user
  if (SAYS.key === key) return SAYS.said;
  const byId = new Map((await q(`SELECT id, name, bio FROM mench.users WHERE id = ANY($1)`, [[...SAYS.ids.values()]])).map(r => [Number(r.id), r])), out = {};
  for (const w of SAYS.want.words) { const u = byId.get(SAYS.ids.get(w.handle)), now = u && wording.saidNow(w, u); if (now) out[w.handle] = now; }
  SAYS.key = key; SAYS.said = out; Sx.told(out);
  return out;
}

// The organisations: every user placed under one of the kinds @OrganizationType lists (a company, an LLC, a partnership,
// a non-profit, a government body...). The page draws their pictures square and everyone else's round, so the same
// profile and the same lists serve both. A kind placed under @OrganizationType counts at once; placing a user under a
// kind makes it one. Lower-case handles, so the page can tell any user it is handed by its handle.
async function orgHandles() {
  return (await q(`SELECT DISTINCT lower(u.handle) AS h FROM mench.links k JOIN mench.links m ON m.user_in = k.user_out JOIN mench.users u ON u.id = m.user_out
    WHERE k.user_in = $1 AND k.type = ANY($2) AND k.user_out IS NOT NULL AND k.post_in IS NULL AND k.post_out IS NULL
      AND m.type = ANY($2) AND m.post_in IS NULL AND m.post_out IS NULL ORDER BY 1`, [LEDGER.orgTypes, [4230, 41011]])).map(r => r.h);      // placed: Include or Pin
}
// { list: [the users under it] }, each by the name this code has for it (lower case), for every list among those users
async function listsInOrder(keyById) {
  const ids = [...keyById.keys()], out = {};
  if (!ids.length) return out;
  for (const r of await q(`SELECT l.user_in, l.user_out FROM mench.links l WHERE l.type = $2 AND l.user_in = ANY($1::bigint[]) AND l.user_out = ANY($1::bigint[]) AND l.post_in IS NULL AND l.post_out IS NULL
      ORDER BY l.user_in, ${ledgerOrder.UNDER('l')}`, [ids, pub.INCLUDE])) {
    const list = keyById.get(Number(r.user_in)), one = keyById.get(Number(r.user_out));
    if (!list || !one) continue;
    const at = out[list] || (out[list] = []);
    if (!at.includes(one)) at.push(one);
  }
  return out;
}
// The server's main cache: everything a page names and lists, read from the ledger and kept until a name or a list can
// have changed (the second pulse, names()). It is sent inside every page, so drawing a menu asks the server nothing, and
// it carries a mark of its own, `mark`, which /api/pulse repeats: an open page reads it again only when the mark it holds
// is no longer the server's. Whoever asks while it is being read waits for that one reading.
async function legend() {
  const key = await names();
  if (legendMemo.data && legendMemo.key === key) return legendMemo.data;
  if (legendMemo.busy && legendMemo.busyKey === key) return legendMemo.busy;
  const reading = legendRead(key).finally(() => { if (legendMemo.busy === reading) { legendMemo.busy = null; legendMemo.busyKey = ''; } });
  legendMemo.busy = reading; legendMemo.busyKey = key;
  return reading;
}
async function legendRead(key) {
  lists.clear();                                             // the lists remembered before the ledger moved: whoever asks first after it did (a job of the server's own asks without fresh()) reads them again, or what was then kept would be a reading of before
  const words = {};
  for (const [name] of registry.ICONS) if (WORDS[registry.iconHandle(name)] === undefined) WORDS[registry.iconHandle(name)] = 0;      // the icons: users this code wrote, found by the handles they were born with
  // a word with no id is a user this code wrote (registry.js), found by the handle it was born with, so renaming it moves nothing
  const keys = Object.keys(WORDS), bornIds = await born.idsOf(q, keys.filter(k => !WORDS[k])), idOfWord = k => WORDS[k] || bornIds[k.toLowerCase()] || 0;
  const unborn = keys.filter(k => !idOfWord(k)).map(k => k.toLowerCase());      // one written by hand, under the handle it has today
  if (unborn.length) for (const r of await q(`SELECT lower(handle) AS h, min(id) AS id FROM mench.users WHERE lower(handle) = ANY($1) GROUP BY 1`, [unborn])) bornIds[r.h] = Number(r.id);
  const found = await q(`SELECT id, handle, name, cover, bio FROM mench.users WHERE id = ANY($1)`, [keys.map(idOfWord).filter(Boolean)]);
  for (const k of keys) { const r = found.find(x => Number(x.id) === idOfWord(k)); if (r) words[k.toLowerCase()] = asWord(r); }
  const keyById = new Map(keys.filter(k => idOfWord(k)).map(k => [idOfWord(k), k.toLowerCase()]));      // a user by the name this code has for it
  const set = await under(LEDGER.defaults), num = (id, low, high, or) => { const v = Number((set.find(x => x.id === id) || {}).value); return v >= low && v <= high ? v : or; };
  let trees = null;
  const data = { words, said: await saidNow().catch(e => { console.error('[words] ' + e.message); return {}; }), statsEvery: num(LEDGER.stats, 2000, 600000, 8000), perPage: num(LEDGER.perPage, 5, 200, 34),
    codeSeconds: num(LEDGER.codeSeconds, 60, 3600, 600), nameMax: num(LEDGER.nameMax, 20, 400, 233), nameMin: num(LEDGER.nameMin, 1, 20, 2),
    menus: await manage.menus(),
    // the left menu, as the ledger lists it under @LeftMenu (leftmenu.js). `key`: what this code calls the entry, where it has a name for it; `page`: it is a page of its own that a menu can lead to
    leftMenu: (await leftmenu.list(q).catch(e => { console.error('[menu] ' + e.message); return []; })).map(e => ({ born: e.born, key: keyById.get(e.id) || '', handle: e.handle, name: e.name, cover: e.cover, about: e.about, href: '/' + String(e.handle).toLowerCase(),
      says: e.says, members: e.members || undefined, gated: e.gated || undefined, page: !!(APP_STATE[e.born] && APP_STATE[e.born][0] === 'live' && APP_STATE[e.born][1] === 'self') || undefined })),
    // what a post can reference to become something more: the forms of @PostType, and the AI apps of @AIApps, as the ledger lists them
    // (projects: the Projects app itself, for the button of the writing window that lists a member's own projects; who they are is asked as the member, /api/teams)
    lists: { forms: await ledgerList(4737), ai: await aiList(), projects: await born.idOf(q, 'Workspaces').then(id => id ? ledgerList(id) : null).then(l => l ? { ...l, items: [] } : null).catch(() => null) },
    appsOnPost: await appsOnPost().catch(e => { console.error('[apps] ' + e.message); return {}; }),      // a reference to one of these apps leads to it with the post (appsOnPost)
    // every list among the users this code names, in the order of its followers (ledgerorder.js): the page draws a menu made
    // of a list's users in this order and in no order of its own (Shervin, 13 December 2026, 6:30 pm)
    under: await listsInOrder(keyById),
    // every menu, each a tree of users on the ledger read whole: the page draws a menu from its tree and types nothing of it
    // (menus.js; Shervin, 21 December 2026, 11:06 am), and finds a menu's own name there too. Where the ledger cannot be read, as
    // menus.js has them. A menu of one level is sent in as few words as say it (wire)
    tree: menuTrees.wire(trees = await menuTrees.tree(q, { idsOf: born.idsOf, include: pub.INCLUDE, order: ledgerOrder.UNDER }).catch(e => { console.error('[menus] the trees were not read: ' + e.message); return menuTrees.plains(); })),
    orgs: await orgHandles() };                                                       // the organisations, drawn square (see orgHandles)
  // its mark: what it holds, in twelve characters. The same reading has the same mark, so a page that holds it is not sent it again
  const text = JSON.stringify(data);
  data.mark = crypto.createHash('sha256').update(text).digest('base64url').slice(0, 12);
  // (`inline`: as it is written into a page, made once for every page sent until the next reading)
  legendMemo = { key, data, trees, inline: JSON.stringify(data).replace(/</g, '\\u003c'), busy: legendMemo.busy, busyKey: legendMemo.busyKey, built: (legendMemo.built || 0) + 1, at: Date.now() };
  return data;
}

/* ---------- sites: one per domain ---------- */
// What a domain is called, its tagline, picture and background are the ledger's to say: the site's own user, its links
// under @Domains and @Background. Until 12 December 2026 a setting, SITES, could say otherwise for a host; what it still
// held was moved onto the ledger that day, as @Shervin, and the setting is deleted: nothing reads it.
const hostsOf = s => require('./apps/7763693').hostsIn(s.hosts);      // the hosts a site holds, each whole: brand.com is no part of mybrand.com
const HOME = { id: 2738, handle: 'MENCH', name: 'Mench', tagline: '', cover: '', background: '' };
let sites = { at: 0, list: [] };
async function loadSites() {
  if (!pool || Date.now() - sites.at < 300000) return sites.list;
  const rows = await q(`SELECT d.user_out AS id, u.handle, u.name, u.cover, u.bio AS tagline, lower(d.value) AS hosts,
      (SELECT b.value FROM mench.links b WHERE b.user_in = $2 AND b.user_out = d.user_out AND b.value ~ '^https://' ORDER BY b.id DESC LIMIT 1) AS background,
      EXISTS (SELECT 1 FROM mench.links k WHERE k.user_in = $3 AND k.user_out = d.user_out AND k.post_in IS NULL AND k.post_out IS NULL) AS dark,
      EXISTS (SELECT 1 FROM mench.links k WHERE k.user_in = $5 AND k.user_out = d.user_out AND k.type = $4 AND k.post_in IS NULL AND k.post_out IS NULL) AS tree
    FROM mench.links d JOIN mench.users u ON u.id = d.user_out WHERE d.user_in = $1 AND d.value ~ '[.]'`, [T.domains, T.background, T.blackFont, pub.INCLUDE, (await born.idOf(q, 'HomeTree')) || 0]);
  sites = { at: Date.now(), list: rows };
  // a domain the ledger gained since the projects were last stood becomes a project too (standProjects, below)
  const now = rows.map(r => Number(r.id)).sort((a, b) => a - b).join(',');
  if (projectsStood !== null && now !== projectsStood) standProjects().catch(e => console.error('[workspaces] the standing projects were not written: ' + e.message));
  return rows;
}
// Every site the ledger gives a domain is a project, and @Shervin belongs to each (Shervin, 12 December 2026, 2:47 pm:
// "add MENCH as a project and TalkToGenie as a project, along with Superhost Management ... I belong to all those three
// projects with on-chain links"; and 3:41 pm: "Add all my domains to my project list as well. All the active domains of
// Mench should be in my projects list"). Each is placed under the Projects app's user (born @Workspaces) and he is placed
// under each, in words (pms.stand). Written once, as @Shervin; a later start, or a later look at the sites, writes only
// for a domain that is new. A domain taken away leaves its project standing: taking one back is a person's to do.
let projectsStood = null;                                   // the sites the projects were last stood for; null until the start has done it
async function standProjects() {
  const all = await loadSites(), ids = all.map(s => Number(s.id)).sort((a, b) => a - b);
  projectsStood = ids.join(',');
  return asApp('Workspaces', () => pms.stand(HOME, { projects: [HOME.id, ...ids.filter(id => id !== HOME.id)], members: ['Shervin'], by: 'Shervin' }));
}
// What a site's home states under its name (Shervin, 14 December 2026, 5:04 pm: "present on the TalkToGenie.ai website
// homepage"): each user placed under @HomeFacts that the site holds with a value (placed under the site's own user, the
// value on that link), its newest value, in @HomeFacts' order, leading to the first post pinned on the site that
// references it. Read again a minute later at most.
const factsMemo = new Map();
async function factsOf(siteId) {
  const had = factsMemo.get(siteId); if (had && Date.now() - had.at < 60000) return had.facts;
  const facts = [];
  try {
    const hf = await born.idOf(q, 'HomeFacts');
    if (hf) {
      const rows = await q(`SELECT DISTINCT ON (l.user_out) l.user_out AS id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, l.value,
          (SELECT f.num FROM mench.links f WHERE f.user_in = $2 AND f.user_out = l.user_out AND f.type = $3 AND f.post_in IS NULL AND f.post_out IS NULL ORDER BY f.id DESC LIMIT 1) AS place
        FROM mench.links l JOIN mench.users u ON u.id = l.user_out
        WHERE l.user_in = $1 AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL AND coalesce(l.value, '') <> ''
          AND EXISTS (SELECT 1 FROM mench.links f WHERE f.user_in = $2 AND f.user_out = l.user_out AND f.type = $3 AND f.post_in IS NULL AND f.post_out IS NULL)
        ORDER BY l.user_out, l.id DESC`, [siteId, hf, pub.INCLUDE]);
      for (const r of rows.sort((a, b) => (Number(a.place) || 0) - (Number(b.place) || 0) || Number(a.id) - Number(b.id))) {
        const [p] = await q(`SELECT p.hashtag FROM mench.links pin JOIN mench.posts p ON p.id = pin.post_out
          WHERE pin.type = $1 AND pin.user_in = $2 AND EXISTS (SELECT 1 FROM mench.links m WHERE m.post_in = p.id AND m.type = $3 AND m.user_in = $4) ORDER BY pin.id LIMIT 1`, [T.pin, siteId, T.mention, r.id]);
        facts.push({ handle: r.handle, name: r.name, value: String(r.value).split('\n')[0].trim().slice(0, 60), post: p ? p.hashtag : '' });
      }
    }
  } catch (e) { console.error('[sites] what the home of site ' + siteId + ' states was not read: ' + e.message); }
  factsMemo.set(siteId, { at: Date.now(), facts });
  return facts;
}
async function siteFor(req) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase().split(':')[0].replace(/^www\./, '');
  let found = null;
  try { found = (await loadSites()).find(s => host && hostsOf(s).includes(host)) || null; } catch (e) { console.error('sites', e.message); }
  // a host no site names (the server's own address at its host, a new domain not yet on the ledger) is the home site, as the ledger describes it
  if (!found) { try { found = (await loadSites()).find(x => Number(x.id) === HOME.id) || null; } catch (e) { found = null; } }
  const s = { ...HOME, ...(found || {}), host };
  // every site wears its own name and logo; Mench's own home keeps the mark in /logo.svg
  return { id: Number(s.id), handle: s.handle, name: s.name, tagline: (s.tagline || '').split('\n')[0], cover: s.cover || '',
    logo: Number(s.id) === HOME.id ? '/logo.svg' : s.cover || '', background: s.background || '', ink: s.dark || s.ink === 'dark' ? 'dark' : 'light', host,
    home: Number(s.id) === HOME.id,
    uploads: media.on ? { photo: media.LIMIT.photo, video: media.LIMIT.video } : null,      // whether members can send photos and videos here, and how large
    homeKind: s.tree ? 'tree' : '',
    facts: await factsOf(Number(s.id)) };                         // which home page the ledger gives this site: listed under @HomeTree, its posts as a tree to walk                          // Mench's own site, which does not say what it is powered by
}
// The icon a browser tab shows for a site: its picture, its emoji, or its first letter.
const isPicture = c => /^https:\/\/\S+$/.test(c || '');
function tabIcon(site) {
  if (site.logo === '/logo.svg') return '/favicon.png';
  if (isPicture(site.logo)) return site.logo;
  const c = String(site.logo || '').trim(), emoji = c && c.length <= 16 && !/[\w<>&\s]/.test(c);
  const letter = String(site.name || '?').trim().slice(0, 1).toUpperCase().replace(/[<>&]/g, '');
  return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' + (emoji
    ? '<text x="50" y="78" font-size="78" text-anchor="middle">' + c + '</text>'
    : '<circle cx="50" cy="50" r="50"/><text x="50" y="70" font-size="58" font-weight="700" font-family="Georgia,serif" text-anchor="middle" fill="#fff">' + letter + '</text>') + '</svg>');
}

// Which of these users are real people, and which of them the reader follows already (Shervin, 9 December: a list of users
// offers Follow beside each real person the reader does not follow yet). A real person is a member of the group the
// ledger calls @ActiveSubscriber ("Active Humans"): placed under one of the lists it holds (@ActiveUsers,
// @EmailOnlyNoSMS). The lists themselves are not people. On a ledger without that group, a user placed under @ActiveUsers.
async function realPeople(ids, reader) {
  const list = [...new Set(ids.map(Number).filter(Boolean))], out = { human: new Set(), followed: new Set() };
  if (!list.length) return out;
  const group = HUMANS, placed = [pub.INCLUDE, 41011];
  for (const r of await q(`SELECT DISTINCT m.user_out AS id FROM mench.links m WHERE m.user_out = ANY($1::bigint[]) AND m.type = ANY($2) AND m.post_in IS NULL AND m.post_out IS NULL
      AND (m.user_in = $3 OR EXISTS (SELECT 1 FROM mench.links g WHERE g.user_in = $4 AND g.user_out = m.user_in AND g.type = ANY($2) AND g.post_in IS NULL AND g.post_out IS NULL))`, [list, placed, ACTIVE, group])) out.human.add(Number(r.id));
  if (reader) for (const r of await q(`SELECT l.user_in AS id FROM mench.links l WHERE l.user_out = $1 AND l.user_in = ANY($2::bigint[]) AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL`, [reader, list, social.TYPE.follow])) out.followed.add(Number(r.id));
  return out;
}

// The administrators the ledger names (see ADMINS): who holds @SuperpowerOfIdeation and is an active human. `only` asks
// about one member.
async function ledgerAdmins(only) {
  const power = await powerId('SuperpowerOfIdeation');
  if (!power) return [];
  return (await q(`SELECT DISTINCT p.user_out AS id FROM mench.links p WHERE p.user_in = $1 AND p.type = ANY($2::bigint[]) AND p.user_out IS NOT NULL AND p.post_in IS NULL AND p.post_out IS NULL
      ${only ? 'AND p.user_out = $6' : ''}
      AND EXISTS (SELECT 1 FROM mench.links m WHERE m.user_out = p.user_out AND m.type = ANY($3::bigint[]) AND m.post_in IS NULL AND m.post_out IS NULL
        AND (m.user_in = $4 OR EXISTS (SELECT 1 FROM mench.links g WHERE g.user_in = $5 AND g.user_out = m.user_in AND g.type = ANY($3::bigint[]) AND g.post_in IS NULL AND g.post_out IS NULL)))`,
    [power, [pub.INCLUDE, social.TYPE.follow], [pub.INCLUDE, 41011], ACTIVE, HUMANS, ...(only ? [Number(only)] : [])])).map(r => Number(r.id));
}
// the set, read again from the ledger; a change is said in the log
async function readAdmins(why) {
  const ids = await ledgerAdmins(), was = [...ADMINS].sort((a, b) => a - b).join(',');
  ADMINS.clear(); for (const id of ids) ADMINS.add(id);
  const now = [...ADMINS].sort((a, b) => a - b).join(',');
  if (now !== was) console.log('[admins] the administrators, as the ledger names them (' + why + '): ' + (now ? ids.map(id => 'member ' + id).join(', ') : 'none'));
}
// one member, as they sign in or join: their session is given what the chain says now
async function checkAdmin(uid) {
  const yes = (await ledgerAdmins(uid)).includes(Number(uid));
  if (yes) ADMINS.add(Number(uid)); else ADMINS.delete(Number(uid));
  return yes;
}

/* ---------- reading posts ---------- */
// The ledger stores references as ids. These two put the names back: lookup() finds them, named() writes them in.
const { named, TITLE } = pub, lookup = (texts, userIds) => pub.lookup(q, texts, userIds);
// What a post's body shows: the post as it was written, with names put back and the title split from the text. A line
// that opens with a reference is shown like any other, so a reader sees what the post refers to. Only a line that is one
// reference and nothing else is left out, and only where the page already shows the same thing another way:
//   a post (#): the page lists what a post leads to, and walks it
//   a file: the page shows the photo or the video itself
//   a setting: what the post asks or how it behaves (the users under @PostType, @Required, the old unlock marks)
//   a language: the post says beside its time which language it is in
const QUIET_UNDER = [4737, 6402, pub.LANGUAGES], QUIET_ALSO = [28239];      // a language (a user under @Languages) is shown beside the post's time instead
let hush = { at: 0, ids: new Set() };
async function quietIds() {
  if (Date.now() - hush.at < 300000) return hush.ids;
  const ids = new Set([...QUIET_UNDER, ...QUIET_ALSO]);
  for (const r of await q(`SELECT user_out FROM mench.links WHERE user_in = ANY($1) AND type = $2 AND post_in IS NULL AND post_out IS NULL`, [QUIET_UNDER, pub.INCLUDE])) ids.add(Number(r.user_out));
  hush = { at: Date.now(), ids };
  return ids;
}
// A post as it reads: every line as it is written, each reference by its name, nothing left out, so the Mench protocol is
// seen as it is used. A line that references a photo or video is where the page shows it.
function readable(body, names, known) {
  const shown = String(body || '').split('\n').map(l => named(l, names, known)), first = shown.findIndex(l => l.trim());
  return { title: first < 0 ? '' : shown[first].trim(), text: first < 0 ? '' : shown.slice(first + 1).join('\n').trim() };
}
async function present(rows, { embeds = false } = {}) {      // embeds: each post comes with the posts it leads on to (embedsOf), for the views that show them inside it ('page': all of them, on the post's own page)
  typeTree = await pub.types(q); await quietIds();
  // a limited post's words, for this reader where they may read them; a post they may not open shows its hashtag alone
  const { bodies, limited, opened } = await readFor(rows);
  const textOf = r => bodies.get(String(r.id)) ?? '';
  const valueOf = async (postId, v) => !v ? '' : !limited.has(String(postId)) || opened.has(String(postId)) ? v : '';
  const names = await lookup(rows.map(textOf), rows.map(r => r.creator));
  // the photos and videos a post shows: the users it references that stand for a file, in the order it names them
  const shows = new Map(), fileIds = new Set();
  if (rows.length) for (const f of await q(`SELECT l.post_in, u.id AS uid, u.handle, u.cover, l.value, (SELECT k.user_in FROM mench.links k WHERE k.user_in = ANY($2) AND k.user_out = u.id AND k.type = $3 AND k.post_in IS NULL AND k.post_out IS NULL ORDER BY k.id LIMIT 1) AS kind
    FROM mench.links l JOIN mench.users u ON u.id = l.user_in WHERE l.post_in = ANY($1) AND l.user_out IS NULL AND l.post_out IS NULL AND l.type = $4 AND u.cover ~ '^https://' ORDER BY l.id`, [rows.map(r => r.id), Object.values(FILE_KIND), pub.INCLUDE, T.mention]))
    if (f.kind && (!limited.has(String(f.post_in)) || opened.has(String(f.post_in))) && fileIds.add(Number(f.uid)))
      shows.set(String(f.post_in), [...(shows.get(String(f.post_in)) || []), { handle: f.handle, url: fileUrl(f.cover), kind: kindOfFile(f.kind), says: await valueOf(f.post_in, f.value) }]);
  // the posts that are a starting point: they reference @start, and only they offer to be walked from the top
  const starts = new Set(rows.length ? (await q(`SELECT DISTINCT post_in FROM mench.links WHERE post_in = ANY($1) AND type = $2 AND user_in = $3 AND user_out IS NULL AND post_out IS NULL`, [rows.map(r => r.id), T.mention, T.startUser])).map(r => String(r.post_in)) : []);
  const saids = new Map(); for (const r of rows) if (r.said) saids.set(String(r.id) + ':' + r.link, await valueOf(r.id, r.said));
  const shaped = await shapes(rows.filter(r => Number(r.follows || 0) > 0).map(r => r.id));
  // reposts and quotes (Shervin, 8 December): a quote is a post by someone else that references this one, not as a reply
  const ids = rows.map(r => r.id), REPLY_TYPES = [T.reply, social.TYPE.notes, social.TYPE.privateReply];
  const quoted = new Map(ids.length ? (await q(`SELECT l.post_out, count(*) AS n FROM mench.links l JOIN mench.posts x ON x.id = l.post_in JOIN mench.posts o ON o.id = l.post_out
      WHERE l.post_out = ANY($1) AND l.post_in <> l.post_out AND l.type <> ALL($2) AND x.creator <> o.creator GROUP BY 1`, [ids, REPLY_TYPES])).map(r => [String(r.post_out), Number(r.n)]) : []);
  const polls = await pollsOf(ids);
  // what an AI app proposed through a connection, on the answer that carries it (acts.js): shown to the member who made that
  // connection, signed in on the site, and to nobody else. Connectors is open to administrators for now, so nobody else is asked about
  const asker = readerNow(), asks = asker && !asker.viaKey && isAdmin(asker) && ids.length ? await acts.asked(asker, ids).catch(() => new Map()) : new Map();
  // which of these are answers an AI wrote for the reader: such a post's dropdown offers its sources (apps/7694814.js; Shervin, 18 December 2026)
  const forReader = asker && asker.id && !asker.viaKey && ids.length ? await ai.answeredFor(asker, ids.map(Number)).catch(() => new Set()) : new Set();
  // the posts by others each one quotes: referenced on a line of their own (it leads on to them), shown beneath its words
  const quoting = new Map();
  if (ids.length) for (const x of await q(`SELECT l.post_in, p.hashtag, ${TITLE('p.body')} AS title, u.handle, u.name, u.cover FROM mench.links l JOIN mench.posts p ON p.id = l.post_out
      JOIN mench.posts o ON o.id = l.post_in JOIN mench.users u ON u.id = p.creator
      WHERE l.post_in = ANY($1) AND l.type = $2 AND p.creator <> o.creator AND ${OPEN.replace('$L', '$3')} ORDER BY l.post_in, ${ledgerOrder.LEADS('l')}`, [ids, T.next, LIMITS])) {
    const k = String(x.post_in), l = quoting.get(k) || [];
    if (l.length < 2) l.push({ hashtag: x.hashtag, title: x.title || '#' + x.hashtag, author: { handle: x.handle, name: x.name || '', cover: x.cover || '' } });
    quoting.set(k, l);
  }
  // the posts each one leads on to, shown inside it (embedsOf): only where its reader may read its words, and never a poll's options, which are the poll
  const inside = embeds ? await embedsOf(rows.filter(r => bodies.get(String(r.id)) !== null && !polls.get(String(r.id))), embeds === 'page') : new Map();
  const tongues = await pub.languages(q), langOf = body => { for (const m of String(body || '').matchAll(/(^|[\s(\[{"'])@(\d+)(?![A-Za-z0-9])/g)) { const l = tongues.byId.get(Number(m[2])); if (l) return { handle: l.handle, name: l.name, code: l.code }; } return undefined; };
  return rows.map(r => {
    const known = new Set(), { title, text } = readable(textOf(r), names, known), a = names.un.get(Number(r.creator)) || {};
    const secret = limited.has(String(r.id)), said = r.said ? saids.get(String(r.id) + ':' + r.link) : undefined;
    const s = r.stats || {}, n = k => Number(s[k] || 0);
    return { id: Number(r.id), hashtag: r.hashtag, title, text,
      known: [...known],                                       // the references in the text that exist, so the page links those and nothing else
      files: shows.get(String(r.id)) || [],
      time: r.time, author: { id: Number(r.creator), handle: a.handle || '', name: a.name || '', cover: a.cover || '' },
      counts: { views: n(T.start) + n(T.cont) + n(T.seen), next: Number(r.follows || 0), likes: n(T.agree), saves: n(T.save), replies: n(T.reply), reposts: social.TYPE.repost ? n(social.TYPE.repost) : 0, quotes: quoted.get(String(r.id)) || 0 }, poll: polls.get(String(r.id)), asked: asks.get(Number(r.id)), quoting: quoting.get(String(r.id)), shape: shaped.has(String(r.id)) ? shapeOut(shaped.get(String(r.id))) : undefined, lang: langOf(r.body), pinned: !!r.pinned, limited: r.open === false, granted: r.granted === true || undefined,
      via: r.via ? viaOf(r.via) : undefined,
      link: r.said !== undefined && r.link ? String(r.link) : undefined,                                    // the link this card is listed by, where it can carry a value
      said: said ? String(said) : undefined, hidden: r.said && !said ? true : undefined,
      secret: secret || undefined, closed: secret && !opened.has(String(r.id)) ? true : undefined, starts: starts.has(String(r.id)) || undefined,
      answered: forReader.has(Number(r.id)) || undefined,
      embeds: inside.has(String(r.id)) ? inside.get(String(r.id)).list : undefined, embedsCut: inside.has(String(r.id)) && inside.get(String(r.id)).cut || undefined };
  });
}
// The posts each of these leads on to, shown inside it, indented under the line that references them (Shervin, 14 December
// 2026: "In a post, if there are immediate hashtag references, their content should be visible with an indentation, and
// the user should be able to toggle each hashtag reference's content open and closed. By default, it's open"). A post
// leads on to another by a #hashtag in its words: a Next link. Only those: the post a reply answers (+#) stands above it,
// and a copy's original (=#) or a limit (:# and the rest) is not what a post says. One level: what a post shown inside
// another leads on to stays a link. One this reader may not open comes with its hashtag alone, closed.
// Every one it leads on to is shown (Shervin, 14 December: "at some point, the expanded menu stops, and it no longer expands
// the menus for additional posts that are referenced"): on a post's own page all of them (EMBED.page, which no post comes
// near); in a list the first EMBED.list a post leads on to, which is more than its preview shows, and one page EMBED.all
// at the most. A post with more than its list sent says so (embedsCut), and its Show more reads the rest from its page.
const EMBED = { page: 400, list: 40, all: 600 };
async function embedsOf(rows, whole) {
  const EACH = whole ? EMBED.page : EMBED.list, ALL = whole ? EMBED.page : EMBED.all, cut = new Set();
  const ids = rows.map(r => r.id), out = new Map();
  if (!ids.length) return out;
  const each = new Map(), want = new Set();
  for (const l of await q(`SELECT l.post_in, l.post_out FROM mench.links l WHERE l.post_in = ANY($1::bigint[]) AND l.type = $2 AND l.post_out IS NOT NULL AND l.post_out <> l.post_in
      AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY l.post_in, ${ledgerOrder.LEADS('l')}`, [ids, T.next])) {
    const k = String(l.post_in), id = String(l.post_out), list = each.get(k) || [];
    if (list.includes(id)) continue;
    if (list.length >= EACH || (!want.has(id) && want.size >= ALL)) { cut.add(k); continue; }
    list.push(id); want.add(id); each.set(k, list);
  }
  if (!want.size) { for (const k of cut) out.set(k, { cut: true, list: [] }); return out; }
  const shown = new Map((await present(await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$2')}) AS open FROM mench.posts p WHERE p.id = ANY($1::bigint[])`, [[...want], LIMITS]))).map(c => [String(c.id), c]));
  for (const k of cut) if (!each.has(k)) each.set(k, []);
  for (const [k, list] of each) out.set(k, { cut: cut.has(k), list: list.map(id => shown.get(id)).filter(Boolean).map(c => c.closed ? { id: c.id, hashtag: c.hashtag, closed: true }      // (nothing of it but its hashtag, which the words that reference it hold already)
    : { id: c.id, hashtag: c.hashtag, title: c.title, text: c.text, known: c.known, files: c.files, time: c.time, author: c.author, lang: c.lang, limited: c.limited || undefined }) });
  return out;
}
const shapeOut = x => x && { min: x.min, max: x.max, dmin: x.dmin, dmax: x.dmax, more: x.more };
let feedPool = { at: 0, rows: null };                         // the posts the feed may show, with their worth: see api.timeline
const feedOrders = new Map();                                // one reading of For You: its order, kept so the batches that follow agree with the first
// Trending (Shervin, 8 December): what moved on a site in the last day. Every link written there in 24 hours that is a
// response to a post (a reply, a like, a save, a repost, a view, a step of a walk) counts for it, a reply and a repost the
// most; and the hashtags most referenced by new posts are shown above them. A site with little of its own counts every
// site's. Read again when two minutes old.
// The polls among these posts (Shervin, 8 December): a post that references @Poll. Its options are the posts it leads on to,
// in order; a vote is a Choose link from the voter at the poll to the option, as an answer in a walk is, and stays hidden.
// Only how many chose each option is given, and how many voted.
async function pollsOf(ids) {
  const pid = await born.idOf(q, 'Poll');
  if (!pid || !ids.length) return new Map();
  const polls = (await q(`SELECT DISTINCT post_in FROM mench.links WHERE post_in = ANY($1) AND type = $2 AND user_in = $3 AND user_out IS NULL AND post_out IS NULL`, [ids, T.mention, pid])).map(r => String(r.post_in));
  if (!polls.length) return new Map();
  const [opts, votes, multi, voters] = await Promise.all([
    q(`SELECT l.post_in, l.post_out AS oid, p.hashtag, ${TITLE('p.body')} AS title FROM mench.links l JOIN mench.posts p ON p.id = l.post_out WHERE l.post_in = ANY($1) AND l.type = $2 ORDER BY l.post_in, ${ledgerOrder.LEADS('l')}`, [polls, T.next]),
    q(`SELECT post_in, post_out, count(DISTINCT user_in) AS n FROM mench.links WHERE post_in = ANY($1) AND type = $2 AND post_out IS NOT NULL GROUP BY 1, 2`, [polls, T.choose]),
    q(`SELECT DISTINCT post_in FROM mench.links WHERE post_in = ANY($1) AND type = $2 AND user_in = $3`, [polls, T.mention, T.multi]),
    q(`SELECT post_in, count(DISTINCT user_in) AS n FROM mench.links WHERE post_in = ANY($1) AND type = $2 AND post_out IS NOT NULL GROUP BY 1`, [polls, T.choose])]);
  const out = new Map(polls.map(id => [id, { options: [], voters: 0, multi: multi.some(m => String(m.post_in) === id) || undefined }]));
  const tally = new Map(votes.map(v => [String(v.post_in) + ':' + v.post_out, Number(v.n)]));
  for (const o of opts) out.get(String(o.post_in)).options.push({ hashtag: o.hashtag, title: o.title || o.hashtag, votes: tally.get(String(o.post_in) + ':' + o.oid) || 0 });
  for (const v of voters) out.get(String(v.post_in)).voters = Number(v.n);
  return out;
}
// What is trending is worked out from the last day's chains, which takes several seconds on a ledger of production's size
// (imports write many chains a day). So a reader never waits for it twice: what was found last time is shown at once, and
// once that is two minutes old it is worked out again behind the answer, once for a site however many ask at that moment.
// Only the very first asking of a site after a start waits, and the home site's is asked for at the start itself. (Found
// 13 December 2026: First Steps read it afresh at every look of Test Cases, took ten seconds, and failed its case.)
const trendMemo = new Map(), trendBusy = new Map();
async function trending(site, hiddenFrom) {
  const memo = trendMemo.get(site.id);
  if (memo && Date.now() - memo.at < 120000) return filterTrend(memo, hiddenFrom);
  if (!trendBusy.has(site.id)) {
    const work = trendFresh(site).finally(() => trendBusy.delete(site.id));
    trendBusy.set(site.id, work);
    work.catch(e => console.error('[trending] not worked out for site ' + site.id + ': ' + (e && e.message)));
  }
  return filterTrend(memo || await trendBusy.get(site.id), hiddenFrom);
}
async function trendFresh(site) {
  const W8 = new Map([[T.reply, 4], [42337, 3], [T.agree, 3], [T.save, 3], [T.seen, 1], [T.start, 2], [T.cont, 2]]);
  if (social.TYPE.repost) W8.set(social.TYPE.repost, 4);
  const read = async own => q(`SELECT coalesce(l.post_out, l.post_in) AS post, l.type, count(*) AS n FROM mench.chains c JOIN mench.links l ON l.id = c.id
      WHERE c.time > now() - interval '24 hours' AND l.type = ANY($1) AND (l.post_out IS NOT NULL OR l.post_in IS NOT NULL)${own ? ' AND c.domain = $2' : ''} GROUP BY 1, 2`, own ? [[...W8.keys()], site.id] : [[...W8.keys()]]);
  let rows = await read(true);
  if (new Set(rows.map(r => r.post)).size < 8) rows = await read(false);
  const score = new Map();
  for (const r of rows) score.set(Number(r.post), (score.get(Number(r.post)) || 0) + (W8.get(Number(r.type)) || 1) * Number(r.n));
  const REPLIES = [T.reply, social.TYPE.notes, social.TYPE.privateReply];
  // only open posts that stand on their own, as For You shows them
  const ok = score.size ? await q(`SELECT p.id, p.creator FROM mench.posts p WHERE p.id = ANY($3) AND p.body IS NOT NULL AND ${OPEN.replace('$L', '$1')}
      AND NOT EXISTS (SELECT 1 FROM mench.links r WHERE r.post_in = p.id AND r.post_out IS NOT NULL AND r.type = ANY($2))`, [LIMITS, REPLIES, [...score.keys()]]) : [];
  const posts = ok.map(r => ({ id: Number(r.id), by: Number(r.creator), n: score.get(Number(r.id)) })).sort((a, b) => b.n - a.n || b.id - a.id).slice(0, 400);
  const tags = await q(`SELECT p.hashtag, ${TITLE('p.body')} AS title, count(DISTINCT l.post_in) AS n FROM mench.chains c JOIN mench.links l ON l.id = c.id JOIN mench.posts p ON p.id = l.post_out
      WHERE c.time > now() - interval '24 hours' AND l.post_in IS NOT NULL AND l.post_out IS NOT NULL AND l.post_in <> l.post_out AND ${OPEN.replace('$L', '$1')}
      GROUP BY 1, 2 HAVING count(DISTINCT l.post_in) > 1 ORDER BY 3 DESC, 1 LIMIT 8`, [LIMITS]).catch(() => []);
  const fresh = { at: Date.now(), posts, tags: tags.map(t => ({ hashtag: t.hashtag, title: t.title || '', count: Number(t.n) })) };
  if (trendMemo.size > 50) trendMemo.clear();
  trendMemo.set(site.id, fresh);
  return fresh;
}
function filterTrend(m, hiddenFrom) {
  const posts = m.posts.filter(x => !hiddenFrom.has(x.by)), score = new Map();
  for (const x of posts) score.set(x.id, { n: x.n, say: x.n >= 12 ? Sx('SayMovingOnThisSiteToday', "Moving on this site today") : Sx('SayGainingRepliesAndLikesToday', "Gaining replies and likes today") });
  return { ids: posts.map(x => x.id), score, tags: m.tags };
}
// Which hashtag a member follows each of these posts references: the first, by the order the member followed them
async function tagsReferenced(ids, tags) {
  if (!ids.length || !tags.length) return new Map();
  const rows = await q(`SELECT DISTINCT ON (l.post_in) l.post_in, p.hashtag FROM mench.links l JOIN mench.posts p ON p.id = l.post_out WHERE l.post_in = ANY($1) AND l.post_out = ANY($2) ORDER BY l.post_in, l.id`, [ids, tags]);
  return new Map(rows.map(r => [Number(r.post_in), r.hashtag]));
}
// Why each post of For You is there, in a line (Shervin, 8 December). The reason was chosen as the order was made; the
// names in it (who liked it, which hashtag) are read for the posts of this batch only.
async function whyOf(cards, whys, { me, site, follows, tags }) {
  const ids = cards.map(c => c.id), need = w => cards.filter(c => whys.get(c.id) === w).map(c => c.id);
  const proofIds = need('proof'), tagIds = need('tag');
  const [likers, via] = await Promise.all([
    proofIds.length && follows.length ? q(`SELECT coalesce(l.post_out, l.post_in) AS post, u.handle, l.type FROM mench.links l JOIN mench.users u ON u.id = l.user_in
      WHERE l.type = ANY($1) AND l.user_in = ANY($2) AND l.user_out IS NULL AND (l.post_out = ANY($3) OR l.post_in = ANY($3)) ORDER BY l.id DESC LIMIT 400`, [[T.agree, T.save, social.TYPE.repost || 0], follows.slice(0, 2000), proofIds]) : [],
    tagsReferenced(tagIds, tags)]);
  const by = new Map(), reposted = new Map();
  for (const r of likers) { const k = Number(r.post), l = by.get(k) || []; if (!l.includes(r.handle)) l.push(r.handle); by.set(k, l); if (Number(r.type) === social.TYPE.repost && !reposted.has(k)) reposted.set(k, r.handle); }
  for (const c of cards) {
    const w = whys.get(c.id), h = '@' + c.author.handle, l = by.get(c.id) || [];
    c.why = w === 'follow' ? Sx('SayYouFollow9oev', "You follow {}", h)
      : w === 'tag' && via.has(c.id) ? Sx('SayReferencesWhichYouFollow9tyk', "References #{}, which you follow", via.get(c.id))
      : w === 'proof' && reposted.has(c.id) ? (l.length > 1 ? Sx('SayRepostedWithMoreYouFollowLikingIt1bsj', "@{} reposted, with {} more you follow liking it", reposted.get(c.id), (l.length - 1)) : Sx('SayReposted3o4y', "@{} reposted", reposted.get(c.id)))
      : w === 'proof' && l.length ? (l.length > 1 ? Sx('SayLikedByAndMoreYouFollow3dbb', "Liked by @{} and {} more you follow", (l[0]), (l.length - 1)) : Sx('SayLikedBy1q1v', "Liked by @{}", (l[0])))
      : w === 'liked' ? Sx('SayYouLikedPostsBy9j72', "You liked posts by {}", h)
      : w === 'near' ? Sx('SayFollowedByPeopleYouFollow', "Followed by people you follow")
      : w === 'fresh' ? Sx('SayNewFewHaveSeenItYet33lf', "New: few have seen it yet")
      : w === 'new' ? Sx('SayNewOn4i2v', "New on {}", site.name)
      : Sx('SayPopularOn9uqs', "Popular on {}", site.name);
  }
  return ids;
}
let typeTree = null;                                         // the last type tree read, for labelling a link without another round trip
const viaOf = id => { const t = typeTree && typeTree.byId.get(Number(id)); return t ? { name: t.name, mark: t.prefix === null ? '' : t.prefix + t.sign } : undefined; };
const CARD = `p.id, p.hashtag, p.body, p.creator, p.stats, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time,
  (SELECT count(*) FROM mench.links f WHERE f.post_in = p.id AND f.type = ${T.next}) AS follows`;

// The apps of the 2017-2026 platform are users under @apps. This says where each one stands here: live (with its address),
// ready (reads data that exists; can be built now), waiting (on the piece named) or retire. An app not named is "waiting".
// The note on each is a text of the server's own (say.js), read when it is shown, so it follows the ledger.
// What an app asks for when it opens: the lists under @AppInputs, each a user on the ledger. An app under one of them is
// opened with that: one user, one post, two posts, a post and a user, or either a post or a user.
const INPUTS = { 42922: '', 42905: 'user', 42911: 'post', 44329: 'post post', 44330: 'post user', 3460085: 'post|user' };
// Where an app that takes a post or a user opens, once it has been given one. {Followers} and {Followings} are the
// entries of a profile's menu, by the handles the ledger gives them.
const APP_OPEN = { forms: '/forms/{post}', presentation: '/presentation/{post}', doc: '/doc/{post}', json: '/json/{post}', sheet: '/sheet/{post}', tree: '/{post}', treemap: 'map:{post}', up: '/@{user}?tab={Followings}', community: '/@{user}?tab={Followers}',
  // every view is an app (Shervin, 12 December): a post's page and a user's page open on what they are given, and the windows that write a post or a user open as windows (new: and edit:, see appEnter in the page's code)
  post: '/{post}', profile: '/@{user}', newidea: 'new:post', newsource: 'new:user', ideaeditor: 'edit:{post}', sourceeditor: 'edit:@{user}',
  // two pages of their own that open on a post they are given: a task in its window over Tasks, a loop opened in Loops
  tasks: '/tasks?task={post}', loops: '/loops?loop={post}',
  // and Domains, which asks for nothing: a note that names it leads to the maker of a site (the note #ConnectYourDomain does)
  domains: '/domains?from={post}' };
// Where each live app that opens on a post opens with one, by the handle the app has today (Shervin, 14 December 2026,
// 5:23 pm: "if a certain post references a user that is an app, then that reference in the preview should transform to a
// link to that app (where this post is loaded), so they can essentially load this post via the app directly as well. In
// that way, it's kind of like a shortcut"). The page sends a post's reference to one of these apps there, with the post.
async function appsOnPost() {
  const at = Object.entries(APP_OPEN).filter(([b, to]) => /^\/[^:]*\{post\}/.test(to) && (APP_STATE[b] || [])[0] === 'live');
  const ids = await born.idsOf(q, [...at.map(([b]) => b), 'AppReads']), rows = await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [at.map(([b]) => ids[b] || ids[b.toLowerCase()]).filter(Boolean)]);
  const out = {}, opens = new Map();
  for (const [b, to] of at) {
    const r = rows.find(x => Number(x.id) === Number(ids[b] || ids[b.toLowerCase()])); if (!r) continue;
    out[String(r.handle).toLowerCase()] = to.replace(new RegExp('^/' + b + '(?=[/?])', 'i'), '/' + String(r.handle).toLowerCase());      // an address is the app's handle as the ledger spells it today
    opens.set(Number(r.id), out[String(r.handle).toLowerCase()]);
  }
  // What an app reads beside itself (Shervin, 16 December 2026, 12:16 pm: "@ToDo opens Tasks"): a user an app holds by a
  // link of the type @AppReads leads to that app too, with the post. Tasks reads the user that makes a post a task, so a
  // post's @ToDo opens that task in Tasks. The ledger says which: a link from another app to another user adds one, with
  // no change here. An app's own handle is never taken by this.
  const reads = Number(ids.appreads) || 0;
  if (reads && opens.size) for (const r of await q(`SELECT l.user_in AS app, u.handle FROM mench.links l JOIN mench.users u ON u.id = l.user_out
      WHERE l.type = $1 AND l.user_in = ANY($2::bigint[]) AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id`, [reads, [...opens.keys()]])) {
    const k = String(r.handle).toLowerCase(); if (!out[k]) out[k] = opens.get(Number(r.app)); }
  return out;
}
// The apps as the ledger lists them (applayer.js): found by the handle each was born with, the one it has today, or the
// page a request came from. PAGE_APPS: the three pages whose address is not their app's handle, by the handles the apps
// were born with: the home page, a profile (/@handle) and a post (/hashtag).
const PAGE_APPS = { home: 'Home', profile: 'Profile', post: 'Post' };
const appDir = applayer.directory({ q: (sql, args) => q(sql, args), home: 6287, include: 4230, key: () => pulse() });
// How a site shows itself outside its own pages: what a pasted link says, and the site kept on a phone as an app (sharecard.js). It reads as a visitor does
const points = require('./points')({ q, idsOf: born.idsOf, names });              // what a member earned by discovering notes, and by writing notes others discover
const sharecard = require('./sharecard')({ q, pathOf, shut: id => fileShut(id, null), appOf: word => appDir.find(word, true).catch(() => 0), note: async tag => {
  const [p] = await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$2')}) AS open FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag, LIMITS]);
  return p && p.open ? (await present([p]))[0] : null; } });
// (a visitor sent to the sign-in page by an app for members is told what the app is; and a page never waits for this longer than a second and a half)
async function linkSays(site, u, url) {
  const next = u.searchParams.get('next') || '', to = /^\/[^/\\]/.test(next) && url.toLowerCase() === (await gates()).login ? decodeURIComponent(new URL(next, 'http://x').pathname) : url;
  return Promise.race([sharecard.link(site, to, hostOf(site)), new Promise(done => setTimeout(done, 1500, null))]);
}
// Work with no page behind it (a loop's minute, a connection's update, the month's invoices) is the doing of its app
const asApp = async (born, work) => applayer.as(pool ? await appDir.find(born).catch(() => 0) : 0, work);
// A page the server draws itself (Logout, JSON) is an app like the rest: a member who opens it has loaded it, which
// is a view of the app, and of the post it was opened on. Never in the way of the page: a view that cannot be written is
// left out, and the log says so.
const appSeen = async (site, me, born, on) => {
  if (!me || !pool || !state.ledger) return;
  try {
    const app = await appDir.find(born); if (!app) return;
    let chains = 0;
    await applayer.as(app, async () => { if (on) chains += (await social.seen(site, me, on)).chains; chains += (await social.loaded(site, me, app)).chains; });
    if (chains) beat.at = 0;
  } catch (e) { console.error('[apps] a view of @' + born + ' was not written: ' + quiet(e)); }
};
const APPS_HOME = 6287, WAIT = { steps: () => Sx('SayWaitsForRecordingAReadersStepsAndAnswers0bhv', "Waits for recording a reader's steps and answers"), send: () => Sx('SayWaitsForScheduledSendingByEmailAndText', "Waits for scheduled sending by email and text"), pay: () => Sx('SayWaitsForPayPal9gmg', "Waits for PayPal"),
  power: () => Sx('SayWaitsForSuperpowersSinceItOpensOrChangesPriv2lay', "Waits for superpowers, since it opens or changes private values"), ai: () => Sx('SayWaitsForAKeyFromTheAIProvider8s11', "Waits for a key from the AI provider"), new: () => Sx('SayRegisteredOnTheOldLedgerWithoutAPageOfItsOwn', "Registered on the old ledger without a page of its own") };
const APP_STATE = { chromeextension: ['live', 'self', () => Sx('SayMenchInChromeYourCredentialsFilledInAndSaved8pki', "Mench in Chrome: your credentials filled in and saved as you sign in, and any page snapped to see what Mench holds that it speaks of")], loginas: ['live', 'self', () => Sx('SaySignInAsAnotherMemberToTryTheSiteAsTheySeeIt2waf', "Sign in as another member, to try the site as they see it")], mydata: ['live', 'self', () => Sx('SayBringYourConversationsAndMemoryInFromOtherAI7ctn', "Bring your conversations and memory in from other AI services, and take what you have here out to them")], aichats: ['live', 'self', () => Sx('SayTheConversationsYouStartedWithAIAgentsNewest8z97', "The conversations you started with AI agents, newest first")], credentials: ['live', 'self', () => Sx('SayYourCredentialsVaultEachOneLockedAndOpenedOn7o4n', "Your credentials vault: each one locked, and opened only for you")], recentlycreated: ['live', 'self', () => Sx('SayTheUsersAndPostsYouCreatedNewestFirst1nwa', "The users and posts you created, newest first")], fork: ['live', 'self', () => Sx('SayStartAMenchOfYourOwnTheOpenCodeAndOneFileWit8ko4', "Start a Mench of your own: the open code, and one file with the basic users every Mench needs")], allmodels: ['live', 'self', () => Sx('SayEveryAIModelOnMenchRankedPricesReleaseDatesI0k9v', "Every AI model on Mench, ranked: prices, release dates, Intelligence Index, latency, cost per task and Arena score")],
  listings: ['live', 'self', () => Sx('SayEveryListingYourPMSConnectionsBroughtInFilte8jrc', "Every listing your PMS connections brought in, filtered by tag, with Genie turned on or off for one or many")],
  people: ['live', 'self', () => Sx('SayTheGuestsTeamOwnersVendorsAndContactsYourPMS5215', "The guests, team, owners, vendors and contacts your PMS connections brought in, each with their bookings and tasks")],
  reservations: ['live', 'self', () => Sx('SayTheBookingsOfTheListingsGenieIsOnForAsAListA7z9a', "The bookings of the listings Genie is on for, as a list and on a calendar")],
  workspaces: ['live', 'self', () => Sx('SayTheTeamsYouBelongToAndTheOneYouAreInSwitchAn97sc', "The teams you belong to and the one you are in: switch, and Listings, Reservations, Ratings, Channels and Genie Billing show that team")],
  geniebilling: ['live', 'self', () => Sx('SayWhatGenieCostsYourTeamLastMonthThisMonthAndN1qdd', "What Genie costs your team: last month, this month and next, your cards and your invoices")],
  listingchannels: ['live', 'self', () => Sx('SayEveryChannelYourGenieListingsAreLiveOnAndWhe2hhu', "Every channel your Genie listings are live on, and whether each is taking reservations")],
  licenses: ['live', 'self', () => Sx('SayTheLicenseOfEachListingGenieIsOnForWhoHoldsI0li7', "The license of each listing Genie is on for: who holds it, its numbers and when they expire, and whether Airbnb, Vrbo and Booking.com show it")],
  customfields: ['live', 'self', () => Sx('SayEveryListingGenieIsOnForALineEachAndTheNewes9z9v', "Every listing Genie is on for, a line each, and the newest value of each of its PMS custom fields in a column each")],
  taskmapper: ['live', 'self', () => Sx('SayEveryCheckoutOfTheListingsGenieIsOnForBeside3s26', "Every checkout of the listings Genie is on for beside its cleaning task, and the tasks that were cancelled or moved, to see that each is as it should be")],
  skill: ['live', 'self', () => Sx('SayTheSkillsGenieAIAnswersByEachAPostThatRefere7b70', "The skills Genie AI answers by: each a post that references @Skill, for every property of a team Genie is on for or for the ones it names")],
  genieai: ['live', 'self', () => Sx('SayAskGenieAIAsAGuestWouldAboutAPropertyAndASta7l25', "Ask Genie AI as a guest would, about a property and a stay: it answers from your team's skills. And its answers to guests' messages that wait for you")],
  today: ['live', 'self', () => Sx('SayOneDayOfTheHomesGenieIsOnForOnOnePageWhatNee7s8m', "One day of the homes Genie is on for, on one page: what needs you now, who arrives, and who leaves with the clean that follows")],
  homeissues: ['live', 'self', () => Sx('SayWhatWentWrongInAHomeFromTheReportToTheFixThe6lr7', "What went wrong in a home, from the report to the fix: the owner told, who fixes it, who pays and what it cost")],
  hostreports: ['live', 'self', () => Sx('SayIncomeOccupancyTheAverageNightAndTheStaysOfA3c64', "Income, occupancy, the average night and the stays of a month, by home, channel, owner or month, beside last year")],
  pricing: ['live', 'self', () => Sx('SayWhatEachHomeAsksForANightAndHowBookedItsComi02hy', "What each home asks for a night and how booked its coming nights are, beside its market, the least booked first")],
  access: ['live', 'self', () => Sx('SayHowEachGuestWhoArrivesInTheComingWeekGetsInA2p9w', "How each guest who arrives in the coming week gets in, and the ones for whom nothing is written down")],
  owners: ['live', 'self', () => Sx('SayEachHomeownerWithTheirHomesAndTheirMonthStay78ei', "Each homeowner with their homes and their month, stay by stay, to print or keep as a PDF")],
  hostfinance: ['live', 'self', () => Sx('SayWhatCameInAndWhatGoesOutInAMonthIncomeCleani033l', "What came in and what goes out in a month: income, cleaning, taxes, payroll and Genie")],
  unassign: ['live', 'self', () => Sx('SayTheReservationsParkedOnAMultiUnitWaitingForO4d9u', "The reservations parked on a multi-unit, waiting for one of its units, each with a task to assign it")],
  domains: ['live', 'self', () => Sx('SayYourOwnWebsiteUnderYourOwnDomainFromItsNameT9o7z', "Your own website under your own domain, from its name to live: type the domain, see the site, add two records")],
  supplyorders: ['live', 'self', () => Sx('SayPlaceASupplyOrderForAPropertyGenieIsOnForDel7vx5', "Place a supply order for a property Genie is on for, delivered today or at its next checkout")],
  contextserver: ['live', 'self', () => Sx('SayTheAIAppsYouConnectFromOutsideMenchAreGivenT8q34', "The AI apps you connect from outside Mench are given the context Mench would tell, of the kinds you turn on, and can send back memories")],
  contextstore: ['live', 'self', () => Sx('SayAPublicShelfOfThePacksAndSkillsThatAreOpenTo2cf5', "A public shelf of the packs and skills that are open to everyone: follow one to stay on its maker's latest version, or copy it to make it your own")],
  shareresults: ['live', 'self', () => Sx('SayShareAChatAnAnswerOrAWholeRunAsACopyOfYourOw90ze', "Share a chat, an answer or a whole run as a copy of your own: with only you, a team, named people or everyone, with or without the context behind it")],
  modelarena: ['live', 'self', () => Sx('SayThePostsSeveralModelsAnsweredForYouSideBySid7qp9', "The posts several models answered for you, side by side: each answer with its tokens, cost and seconds, and the one you pick as best")],
  distill: ['live', 'self', () => Sx('SayOneOfYourAIModelsReadsAConversationADocument9is0', "One of your AI models reads a conversation, a document or a web page and breaks it into facts, decisions, tasks and open questions for you to keep")],
  knowledgesources: ['live', 'self', () => Sx('SayFilesAndWebPagesAsKnowledgeYourAIsDrawOnAPDF2bxv', "Files and web pages as knowledge your AIs draw on: a PDF, a Word file, a text file or a web address, split into parts")],
  customagents: ['live', 'self', () => Sx('SayAgentsYouMakeANameWhatEachIsForAndTheModelTh6xi3', "Agents you make: a name, what each is for and the model that answers as it, with a context and a notebook of its own")],
  context: ['live', 'self', () => Sx('SayAnyUsersContextInOnePlaceWhatAIsAreToldWhenA37e1', "Any user's context in one place: what AIs are told when a post names it, the open posts that reference it and the users linked to it, with Optimize Context")],
  contexthub: ['live', 'self', () => Sx('SayEverythingYourAIsAreToldBeyondThePostTheyAns3w20', "Everything your AIs are told beyond the post they answer: what each item is, how large, how often it was told and what that cost, with a switch")],
  duplicatecontacts: ['live', 'self', () => Sx('SayUsersThatShareAnEmailAddressOrAPhoneNumberTe5dpq', "Users that share an email address or a phone number, ten groups at a time: keep the busiest, merge the others into it")],
  payroll: ['live', 'self', () => Sx('SayYourPayrollHistoryFivePayrollsAPageEachWithW5gwq', "Your payroll history, five payrolls a page, each with what it paid you, and your reimbursements, added with a photo of the receipt; whoever runs a team, its payroll period by period")],
  multicalendar: ['live', 'self', () => Sx('SayEveryPropertyGenieIsOnForOnOneCalendarEachRe91sh', "Every property Genie is on for on one calendar, each reservation from its check-in to its check-out")],
  channels: ['live', 'self', () => Sx('SayTheBookingSitesYourGenieListingsAreOnWithThe7dyk', "The booking sites your Genie listings are on, with their pages and ratings there")],
  // every view is an app (Shervin, 12 December, 12:10 pm): the two pages that had none, and the four windows that write a post or a user
  post: ['live', '', () => Sx('SayAPostOnItsOwnPageAtItsHashtag5uah', "A post on its own page, at its hashtag")], profile: ['live', '', () => Sx('SayAUserOnTheirOwnPageAtAndTheirHandle51jx', "A user on their own page, at @ and their handle")],
  newidea: ['live', '', () => Sx('SayTheWindowAPostOrAReplyIsWrittenIn', "The window a post or a reply is written in")], newsource: ['live', '', () => Sx('SayTheWindowANewUserIsMadeInForMembersWhoHoldTh21e1', "The window a new user is made in, for members who hold the superpower of Ideation")],
  ideaeditor: ['live', '', () => Sx('SayTheWindowWhereAnAuthorChangesAPost', "The window where an author changes a post")], sourceeditor: ['live', '', () => Sx('SayTheWindowWhereAUserIsChangedItsNameHandlePic719d', "The window where a user is changed: its name, handle, picture and description")],
  backgroundview: ['live', 'self', () => Sx('SayEverythingTheServerDoesByItselfEachBackgroun6h5l', "Everything the server does by itself: each background job with when it last ran and will next, what it did, and whether one is late, failing or paused")],
  testcases: ['live', 'self', () => Sx('SayEverythingThatHasToHoldForMenchAndItsChainTo2de2', "Everything that has to hold for Mench and its chain to work, checked each time it is opened")], loops: ['live', 'self', () => Sx('SayPostsThatRunAgainAndAgainAtTheTimesEachOneSa880n', "Posts that run again and again, at the times each one says: the AI apps a loop references answer it afresh every time")], api: ['live', 'self', () => Sx('SayKeysAndDocumentationForReadingAndWritingTheL2hv7', "Keys and documentation for reading and writing the ledger from your own code")], allaiagents: ['live', 'self', () => Sx('SayEveryAIAgentInOnePlaceWhichYouFollowWhichAre3c60', "Every AI agent in one place: which you follow, which are connected, and how to connect each")], firststeps: ['live', 'self', () => Sx('SayWhereANewMemberStartsPeopleAndHashtagsToFoll1pml', "Where a new member starts: people and hashtags to follow, an AI app to connect, a first post")], feed: ['live', 'self', () => Sx('SayPostsFromAcrossMenchForYouRankedForEachReade23ku', "Posts from across Mench: For You, ranked for each reader, and Following")], aiusage: ['live', 'self', () => Sx('SayTheTokensAndCostOfYourAIAnswersByAppVersionA4lnt', "The tokens and cost of your AI answers, by app, version and month")], pmsimporter: ['live', 'self', () => Sx('SayConnectThePropertyManagementSystemsYouUseAnd6t8n', "Connect the property management systems you use, and preview what each holds")], whotofollow: ['live', 'self', () => Sx('SayWhoToFollowStartingWithTheAIAppsAtTheFootOfT08b2', "Who to follow, starting with the AI apps: at the foot of the menu, and on a page of its own")], home: ['live', '/'], login: ['live', 'self'], logout: ['live', 'self', () => Sx('SaySignOutOfThisSiteFromAnyPageItsAddressSignsY8qfe', "Sign out of this site, from any page: its address signs you out")], stats: ['live', 'self'], apps: ['live', 'self'], about: ['live', 'self', () => Sx('SayMenchExplainedOnOnePage', "Mench explained on one page")], ideation: ['live', '', () => Sx('SayWritingAndEditingPostsInAWindowOverAnyPage261v', "Writing and editing posts, in a window over any page")], search: ['live', 'self', () => Sx('SayPeopleAndPostsWhileYouType02d3', "People and posts, while you type")], saved: ['live', 'self'], moderation: ['live', 'self'], media: ['live', '', () => Sx('SayWhereAPhotoOrAVideoIsReadFromWhenTheFileStor9bh9', "Where a photo or a video is read from when the file store keeps its files closed")],
  history: ['live', 'self', () => Sx('SayEveryChainNewestFirstWithFiltersAndOrdersAdm7y9n', "Every chain, newest first, with filters and orders (administrators)")], ideachains: ['word'], chainusertype: ['word'],      /* words of the ledger, not apps (Shervin, 11 December, 12:24 pm): the chain itself and a chain's type are users History and Stats name their parts by. The old platform listed them under @apps, and each was given the other page's address: they are left out of the Apps list, and have no address but their user's */ 
  json: ['live', '', () => Sx('SayAPostsWholeSequenceAsJSONAtItsAddressFollowe1htj', "A post's whole sequence as JSON, at its address followed by a hashtag")], doc: ['live', '', () => Sx('SayAPostsWholeSequenceAsOneDocumentAtItsAddress8bw4', "A post's whole sequence as one document, at its address followed by a hashtag")], checkmy: ['live', '', () => Sx('SayYourOwnLinksUnderFollowingOnYourProfile96ow', "Your own links, under Following on your profile")],
  up: ['live', '', () => Sx('SayFollowingOnAProfile5rin', "Following, on a profile")], community: ['live', '', () => Sx('SayFollowersOnAProfile58rx', "Followers, on a profile")], 
  tree: ['live', '', () => Sx('SayTheWalkThroughATreeStartOnAPostThatLeadsSome6zza', "The walk through a tree: Start on a post that leads somewhere")], treemap: ['live', '', () => Sx('SayInTheMenuOfAPostForItsAuthorAndAdministrator3ba7', "In the menu of a post, for its author and administrators")], sheet: ['live', '', () => Sx('SayAPostsMembersAndWhatEachAnsweredAtItsAddress6anf', "A post's members and what each answered, at its address followed by a hashtag (its author and administrators)")], 
  sourceduplicates: ['live', 'self', () => Sx('SayUsersWithTheSameName', "Users with the same name")], 
  
  
  messages: ['live', 'self', () => Sx('SayDirectAndGroupMessagesEachAPostLimitedWithTo31a9', "Direct and group messages: each a post limited with ;@ to the members of its chat")], tasks: ['live', 'self', () => Sx('SayYourTasksByWhenTheyAreDueWithTheirTeamsPeopl0pul', "Your tasks by when they are due, with their teams, people, steps, comments and history")], notifications: ['live', 'self', () => Sx('SayWhatOthersDidThatConcernsYouTasksMessagesMen4log', "What others did that concerns you: tasks, messages, mentions, replies and follows")], calendar: ['live', 'self', () => Sx('SayEveryDateThatBearsOnYouFromYourPostsAndTheLi9ksj', "Every date that bears on you, from your posts and the links on them, tasks included, by month")],
  paypalinvoice: ['live', '', () => Sx('SayAPostThatReferencesItStartsThePartOfATreeAnI0pjk', "A post that references it starts the part of a tree an invoice is made from: what a member picks there that has a price is added up, and PayPal emails them the invoice once they finish that part")],
  chatgpt: ['waiting', '', WAIT.ai], claude: ['waiting', '', WAIT.ai], geminiai: ['waiting', '', WAIT.ai], grok: ['waiting', '', WAIT.ai], 
  forms: ['live', '', () => Sx('SayAPostThatReferencesStartAsAFormToFillInAtIts6n5y', "A post that references @Start as a form to fill in, at its address followed by a hashtag")],
  presentation: ['live', '', () => Sx('SayAPostsWholeTreeAsSlidesOnePostASlideAtItsAdd2mxm', "A post's whole tree as slides, one post a slide, at its address followed by a hashtag")],
  agreements: ['live', 'self', () => Sx('SayThePostsOfYoursThatAskForASignatureEverySign0rpg', "The posts of yours that ask for a signature, every signature collected on each, and what you signed")],
  drive: ['live', 'self', () => Sx('SayYourFilesAndEverySheetDocumentAndPresentatio215e', "Your files, and every sheet, document and presentation you opened of a post")],
  // the old apps marked to retire were taken off @apps on 7 December, and ten more that evening (registry.js, UNLIST), so none is listed here
};

// What a row about a user shows under the name, as a post shows its counts: how many follow it, how many it follows, and
// how many posts it wrote. Everyone is told the Follow type; an administrator, who sees the whole of those two lists on a
// profile, is told all of them (the types the ledger lists there, without the ones that mean "see less of").
const followTypes = async full => full ? (await under(LEDGER.followers)).map(x => x.id).filter(t => ![social.TYPE.mute, social.TYPE.block, social.TYPE.seenUser, social.TYPE.listedUser].includes(t)) : [social.TYPE.follow];
async function countsOf(ids, full) {
  const list = [...new Set(ids.map(Number).filter(Boolean))], out = new Map();
  if (!list.length) return out;
  const types = await followTypes(full);
  for (const r of await q(`SELECT u.id, u.stats, (SELECT count(*) FROM mench.links l WHERE l.user_out = u.id AND l.type = ANY($2) AND l.post_in IS NULL AND l.post_out IS NULL) AS following,
      (SELECT count(*) FROM mench.posts p WHERE p.creator = u.id) AS posts FROM mench.users u WHERE u.id = ANY($1)`, [list, types]))
    out.set(Number(r.id), { followers: types.reduce((n, t) => n + Number((r.stats || {})[t] || 0), 0), following: Number(r.following), posts: Number(r.posts) });
  return out;
}
const profileCounts = new Map();                            // a profile's post counts, remembered for a minute
let statsMemo = { key: '', at: 0, data: null, busy: null }, aboutMemo = { key: '', at: 0, data: null };
let statsLoose = '';                                      // the link types no kind lists, as the log last said them
let countsMemo = { key: '', data: null };                    // the totals on the ledger page, counted again only when the pulse has moved
// Where this version stands, as the About page says it: what works, and what is being built. Kept in this one place;
// move a line from the second list to the first when its piece ships. (Brought up to date on 15 December 2026: the three
// that were still to come had shipped, and nothing built since 7 December was listed.)
const WORKS = [() => Sx('SayTasksPostsThatReferenceTodoByWhenTheyAreDueW8km9', "tasks: posts that reference @todo, by when they are due, with steps to check off"), () => Sx('SayMenchForChromeYourCredentialsOfferedAndSaved3h2t', "Mench for Chrome: your credentials offered and saved where you sign in, and any page snapped to see what Mench holds of it"), () => Sx('SayDirectAndGroupMessages41pd', "direct and group messages"), () => Sx('SayReadingPostsAndWholeSequences2yi7', "reading posts and whole sequences"), () => Sx('SayWalkingASequenceWithYourStepsAndAnswersKept6cj4', "walking a sequence with your steps and answers kept"), () => Sx('SaySearchByWordsExactWordsAndTheLedgersRestrict0oa1', "search by words, exact words and the ledger's restrictors"), () => Sx('SayWritingAndEditingPosts7j7x', "writing and editing posts"), () => Sx('SayPhotosAndVideosInPosts9mzq', "photos and videos in posts"),
  () => Sx('SayRepliesLikesSavesAndFollows2d46', "replies, likes, saves and follows"), () => Sx('SayAIAppsThatAnswerWithYourOwnKeyVersionByVersi1440', "AI apps that answer with your own key, version by version, with their tokens and cost"), () => Sx('SayALanguageReferencedOnEveryPostThatIsNotInEng49e3', "a language referenced on every post that is not in English"), () => Sx('SayReportsToModerators1cub', "reports to moderators"),
  () => Sx('SaySignInAndNewAccountsByACode62qa', "sign-in and new accounts by a code"), () => Sx('SayTheLedgerInNumbersLiveAndChainByChainForAdmi1h13', "the ledger in numbers, live, and chain by chain for administrators"), () => Sx('SaySheetsForAuthors8yv5', "sheets for authors"), () => Sx('SayManySitesOnOneLedger2ard', "many sites on one ledger"), () => Sx('SayYourOwnWebsiteUnderYourOwnDomainMadeByYouInD85ww', "your own website under your own domain, made by you in Domains and live by itself once two DNS records are added"), () => Sx('SayAnAPIWithKeysAMemberMakesToReadAndWriteTheLe4fpm', "an API with keys a member makes, to read and write the ledger from code"),
  () => Sx('SayNotificationsOfWhatConcernsYou2s7z', "notifications of what concerns you"), () => Sx('SayTranslationsOfAPostEachAPostOfItsOwn6wya', "translations of a post, each a post of its own"), () => Sx('SayPostsLimitedToTheMembersOfAGroup27ln', "posts limited to the members of a group"), () => Sx('SayUsersAndPostsOpenedByTheirNumberAsWellAsByTh0i6m', "users and posts opened by their number as well as by their name"), () => Sx('SayLoopsPostsThatRunAgainByThemselvesEachRunOnT93zv', "loops: posts that run again by themselves, each run on the record"), () => Sx('SayContextYourAIsAreToldKeptAsPostsInstructions1tc9', "context your AIs are told, kept as posts: instructions, skills, memory and documents"), () => Sx('SayAIAgentsThatWorkWithAMembersKeyAtMcpAndAgent26v7', "AI agents that work with a member's key at /mcp, and agents that call this site at /a2a"), () => Sx('SayTeamsWithTheirPeoplePayrollAndACalendarOfEve1f8v', "teams with their people, payroll and a calendar of every date"), () => Sx('SayAgreementsSignedOnAPostFormsAndADriveOfYourF0o5k', "agreements signed on a post, forms, and a drive of your files"), () => Sx('SayConversationsBroughtInFromOtherAIServicesAnd1e6n', "conversations brought in from other AI services, and yours written out"), () => Sx('SayConnectorsToBookingSystemsMailboxesPhoneNumb0jc6', "connectors to booking systems, mailboxes, phone numbers, payments and code"), () => Sx('SayTestCasesCheckedEveryFifteenMinutes8695', "test cases checked every fifteen minutes"), () => Sx('SayAMenchOfYourOwnFromOneFile96om', "a Mench of your own from one file"), () => Sx('SayTheHomesGenieIsOnForAsABusinessTodayIssuesAc7p3s', "the homes Genie is on for as a business: Today, Issues, Access, Pricing, Reports, Owners and Finance, read from what your property system brings in"), () => Sx('SayGenieAIAGuestsMessageMatchedToASkillAndAnswe3ro0', "Genie AI: a guest's message matched to a skill and answered in a draft, with your own AI app"), () => Sx('SaySkillsPostsThatReferenceSkillEachSomethingGe40ew', "skills: posts that reference @Skill, each something Genie AI holds true for a team's properties")];
const SOON = [() => Sx('SayTheContextFeaturesMarkedAsBeingBuiltOnThisPa7ouz', "the context features marked as being built on this page"), () => Sx('SayConnectorsThatWereAskedForAndAreNotBuiltYet20un', "connectors that were asked for and are not built yet")];
// The users that hold Mench's logic together, as the About page introduces them: by the handles they were born with, so a
// renamed one is still found. [group, the handles] — what each one does is said on the page (the page's code, KEY_SAYS).
const KEY_USERS = [
  ['ledger', ['ideachains', 'stats', 'nodes', 'links', 'chainvoid', 'chainusertype', 'users', 'posts', 'usertype', 'hiddentransaction']],
  ['ai', ['aiapps', 'aicommands', 'allaiagents', 'allmodels', 'allphotoagents', 'allvideoagents', 'aiusage', 'inputtokens', 'outputtokens', 'imagesmade', 'videoseconds', 'aicostusd', 'aicostcad', 'inputprice', 'outputprice', 'imageprice', 'videoprice', 'paymentcurrency', 'translation']],
  ['forms', ['posttype', 'start', 'singlechoice', 'multiplechoice', 'longtext', 'fileupload', 'required', 'todo', 'viewperstart', 'image', 'video']],
  ['people', ['languages', 'whotofollow', 'sourceloadingorder', 'sourcemenu', 'ideationmenu', 'hometree', 'emailus', 'sourcesettings']],
  ['apps', ['apps', 'appinputs', 'dropdowns', 'search', 'saved', 'moderation']]];
const TREE_MOST = 2000;                                     // the most posts one tree is read to: its map, its document, its JSON
// How long each tree is to walk (shape.js): the fewest and the most posts, and choices, from a post to the end of its
// tree. A post asks a choice when it mentions a user the ledger lists under @Choose; @MultipleChoice lets the reader take
// any or all, every other one (@SingleChoice) one. Remembered per post until the pulse moves.
const CHOOSE = 7712, shapeMemo = new Map();
async function choosers() {
  const asks = discover.ASKS;
  return new Map((await under(CHOOSE)).map(u => [u.id, asks[u.id] === 'multi' ? 'multi' : 'single']));
}
async function shapes(roots) {
  const want = [...new Set(roots.map(String))].filter(id => !shapeMemo.has(id));
  if (want.length) {
    const kids = new Map(), met = new Set(want);
    let front = want;
    for (let level = 0; front.length && level < 1000 && met.size < TREE_MOST * 10; level++) {
      const rows = await q(`SELECT l.post_in AS parent, l.post_out AS id FROM mench.links l WHERE l.type = $2 AND l.post_in = ANY($1) AND l.post_out IS NOT NULL AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY ${ledgerOrder.LEADS('l')}`, [front, T.next]);
      front = [];
      for (const r of rows) {
        const p = String(r.parent), id = String(r.id);
        if (!kids.has(p)) kids.set(p, []);
        kids.get(p).push(id);
        if (!met.has(id)) { met.add(id); front.push(id); }
      }
    }
    const who = await choosers(), kinds = new Map();
    if (who.size) for (const r of await q(`SELECT post_in, user_in FROM mench.links WHERE type = $1 AND post_in = ANY($2) AND user_in = ANY($3) AND post_out IS NULL AND user_out IS NULL ORDER BY id`, [T.mention, [...met], [...who.keys()]]))
      if (!kinds.has(String(r.post_in))) kinds.set(String(r.post_in), who.get(Number(r.user_in)));
    for (const id of want) {
      const { at, cut } = measure(id, kids, kinds, TREE_MOST), r = at.get(id);
      shapeMemo.set(id, { min: r.min, max: r.max, dmin: r.dmin, dmax: r.dmax, kind: r.kind || undefined, more: cut || undefined });
    }
  }
  return new Map(roots.map(id => [String(id), shapeMemo.get(String(id))]));
}
const { measure } = require('./shape');
const REPORT_KINDS = new Set(['sourceduplicates']);      // Duplicate Posts, Icon Search and Tree Lister left the ledger with their pages (Shervin, 13 December 2026)
// How deep the search page reads, people and posts: a reader who scrolls this far is asked to narrow the search instead
const SEARCH_DEEP = { u: 400, p: 900 };
// What each search on the search page has shown so far, by a token its first page hands back: a later page is the best of
// what it has not shown yet. A page reads more than the one before, so a result can rank higher on it than it did; with this
// nothing is shown twice and nothing is skipped. Kept 15 minutes, 2,000 searches at most.
const searchServed = new Map();
function servedFor(sid) {
  const now = Date.now();
  if (sid && searchServed.has(sid) && now - searchServed.get(sid).at < 15 * 60e3) { const x = searchServed.get(sid); x.at = now; return { sid, ...x }; }
  for (const [k, v] of searchServed) if (now - v.at > 15 * 60e3 || searchServed.size >= 2000) searchServed.delete(k); else break;
  const made = { at: now, u: new Set(), p: new Set() }, id = crypto.randomBytes(9).toString('hex');
  searchServed.set(id, made);
  return { sid: id, ...made };
}
// Two readings of the whole ledger, for an administrator (db/measure.js): `compare` and `measure`. Made on a connection of
// its own with no time limit; what it said is kept until it is asked for again.
const measures = require('./db/measure'), measured = {};
function measureOf(name, again = false) {
  const m = measured[name] || (measured[name] = { at: null, took: 0, said: null, busy: null, error: '' });
  if (!m.busy && (again || !m.said)) m.busy = (async () => {
    const t = Date.now(), client = await pool.connect();
    try { await client.query('SET statement_timeout = 0'); const said = await measures[name](async (sql, args) => (await client.query(sql, args)).rows);
      Object.assign(m, { at: new Date().toISOString(), took: Date.now() - t, said, error: '' });
      console.log('[ledger] ' + name + ' in ' + Math.round(m.took / 1000) + ' s' + (name === 'compare' ? ', ' + said.chains + ' chains: ' + said.rows.map(x => x.cache + ' ' + x.same + ' of ' + x.held + ' the same' + (x.lacks || x.extra || x.differ ? ', ' + x.lacks + ' lacking, ' + x.extra + ' too many, ' + x.differ + ' different' : '')).join('; ') : ''));
    } catch (e) { m.error = quiet(e); } finally { await client.query('RESET statement_timeout').catch(() => {}); client.release(); m.busy = null; } })();
  return { reading: !!m.busy, at: m.at, took: m.took, ...m.said, error: m.error || undefined };
}
const api = {
  async site(site) { return site; },
  async ledger() {
    const key = await pulse();
    if (!countsMemo.data || countsMemo.key !== key) {
      const [r] = await q(`SELECT (SELECT count(*) FROM mench.chains) AS chains, (SELECT count(*) FROM mench.users) AS users, (SELECT count(*) FROM mench.posts) AS posts, (SELECT count(*) FROM mench.links) AS links`);
      const [last] = await q(`SELECT id, time FROM mench.chains ORDER BY id DESC LIMIT 1`);
      countsMemo = { key, data: { chains: Number(r.chains), users: Number(r.users), posts: Number(r.posts), links: Number(r.links), last } };
    }
    return { ...countsMemo.data };
  },
  // The History app: the ledger itself, chain by chain, for the members in ADMINS. On the ledger @history sits under the
  // Administration superpower, so anyone else is told the list is closed; they keep the numbers the page shows above it.
  // The address says what is asked for, with a name for each field of a chain (the ledger lists the fields under @ideachains):
  //   type= site= by= up= down= left= right=   the chain's type, its domain, its creator, the user up or down, the post left or right
  //   app=                                     the app it was written through (its handle; 0 or none: the chains that name no app)
  //   user= post=                              this user up or down, this post left or right: everything that names one of them
  //   kind=                                    user, post, link, or one of the four kinds of link (follows, views, mentions, ideas)
  //   not=                                     types to leave out, by id or handle, with commas between; a user the ledger lists types
  //                                            under (@HiddenTransaction) stands for all of them, read from the ledger when asked
  //   from= to=  state=live|voided  q=  id=    its time, whether a later chain voided it, words in its value, one chain alone
  //   order=new|old|late|early|long            by id or by time, either way, or the longest values first
  // A batch is as long as the ledger says a page is (@ItemsPerPage). `more` is where the next one starts and `before` asks
  // for it; `after` asks only for what was written since, which is how an open page stays current; `count=1` counts the list.
  // A private value, and anything under the email and phone fields, is only ever reported as hidden, here as everywhere.
  async chains(site, me, arg) {
    if (!me || !isAdmin(me)) return { locked: true };
    for (const what of Object.keys(measures)) if (arg(what)) return measureOf(what, arg(what) === 'again');
    const N = Number, one = /^\d{1,18}$/, { words, perPage: PER } = await legend();
    const asked = k => String(arg(k) ?? '').replace(/\0/g, '').trim();       // what the address says for k, without the one byte the database cannot hold
    typeTree = await pub.types(q);
    const args = [], put = v => '$' + args.push(v), where = [], on = {}, missing = [];
    const SLOTS = `num_nonnulls(c.user_in, c.user_out, c.post_in, c.post_out)`, privates = [...SECRET_FIELDS, ...await privateFields()];
    // values no list shows (see hiddenValue), and the words of a limited post and of its links: never matched, never shown here
    const HIDDEN = () => `(c.type = ${Number(social.TYPE.follow)} OR (c.user_in = ANY(${put(privates)}::bigint[]) AND c.user_out IS NOT NULL) OR EXISTS (SELECT 1 FROM mench.links lim WHERE lim.post_in = coalesce(c.post_in, c.post_out) AND lim.type = ANY(${put(LIMITS)}::bigint[])))`;

    // 1. what was asked for
    const kinds = new Map(typeTree.kinds.map(k => [k.key, k])), kind = asked('kind');
    const SHAPE = { user: `(c.user_in IS NOT NULL AND c.user_out IS NULL AND c.post_in IS NULL AND c.post_out IS NULL)`,
      post: `(c.post_in IS NOT NULL AND c.user_in IS NULL AND c.user_out IS NULL AND c.post_out IS NULL)`, link: `${SLOTS} >= 2` };
    if (Object.hasOwn(SHAPE, kind)) { where.push(SHAPE[kind]); on.kind = kind; }
    else if (kinds.has(kind)) { where.push(`${SLOTS} >= 2 AND c.type = ANY(${put(kinds.get(kind).types.map(t => t.id))})`); on.kind = kind; }
    if (one.test(asked('type'))) { where.push(`c.type = ${put(asked('type'))}`); on.type = N(asked('type')); }
    // types left out. Each name is a type of chain, or a user the ledger lists types under, which then stands for every one of them
    const outs = [...new Set(asked('not').split(',').map(s => s.trim().replace(/^@/, '').slice(0, 120)).filter(Boolean))].slice(0, 12);
    if (outs.length) {
      const gone = new Set(), plain = new Set([LEDGER.users, LEDGER.posts, LEDGER.voided]);
      on.not = [];
      for (const ref of outs) {
        const [u] = one.test(ref) ? await q(`SELECT id, handle, name FROM mench.users WHERE id = $1`, [ref]) : await q(`SELECT id, handle, name FROM mench.users WHERE lower(handle) = lower($1)`, [ref]);
        if (!u && !one.test(ref)) { missing.push('@' + ref); continue; }
        const id = u ? N(u.id) : N(ref), held = u && !typeTree.byId.has(id) && !plain.has(id) ? (await under(id)).map(x => x.id) : [];
        for (const t of [id, ...held]) gone.add(String(t));
        on.not.push({ ref, id, name: u ? u.name || u.handle : ref, types: held.length || undefined });
      }
      if (gone.size) where.push(`c.type <> ALL(${put([...gone])}::bigint[])`);
    }
    // a user is named by handle and a post by hashtag; a number names one that was removed since, or the site 0 of the oldest chains
    const find = async (v, sign) => {
      const s = v.replace(sign === '@' ? /^@/ : /^#/, '').slice(0, 120);
      if (!s) return undefined;
      const [x] = sign === '@' ? await q(`SELECT id, handle AS name FROM mench.users WHERE lower(handle) = lower($1)`, [s]) : await q(`SELECT id, hashtag AS name FROM mench.posts WHERE lower(hashtag) = lower($1)`, [s]);
      return x ? { id: String(x.id), name: x.name } : one.test(s) ? { id: s, name: s } : (missing.push(sign + s), null);
    };
    // the app a chain was written through (Shervin, 12 December): by its handle, or 0 for the chains that name none (every chain before then)
    const hasApp = applayer.isReady(), appField = hasApp ? await born.idOf(q, 'ChainApp').catch(() => 0) : 0;
    if (hasApp && /^(0|none)$/i.test(asked('app'))) { where.push('c.app = 0'); on.app = '0'; }
    for (const [key, sign, sql] of [...(hasApp && !/^(0|none)$/i.test(asked('app')) ? [['app', '@', x => `c.app = ${x} AND c.app <> 0`]] : []), ['by', '@', x => `c.creator = ${x}`], ['site', '@', x => `c.domain = ${x}`], ['up', '@', x => `c.user_in = ${x}`], ['down', '@', x => `c.user_out = ${x}`],
      ['left', '#', x => `c.post_in = ${x}`], ['right', '#', x => `c.post_out = ${x}`], ['user', '@', x => `(c.user_in = ${x} OR c.user_out = ${x})`], ['post', '#', x => `(c.post_in = ${x} OR c.post_out = ${x})`]]) {
      const x = await find(asked(key), sign);
      if (x) { where.push(sql(put(x.id))); on[key] = x.name; }
    }
    // a day alone is that day in UTC, and "to" takes in the whole day; an instant is taken as it is
    const when = (v, end) => {
      const s = asked(v), day = /^\d{4}-\d{2}-\d{2}$/.test(s);
      if (!day && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:?\d{2})$/.test(s)) return null;
      const t = Date.parse(day ? s + 'T00:00:00Z' : s);
      return Number.isFinite(t) ? new Date(day && end ? t + 86400000 : t) : null;
    };
    const from = when('from'), to = when('to', true);
    if (from) { where.push(`c.time >= ${put(from)}`); on.from = from.toISOString(); }
    if (to) { where.push(`c.time < ${put(to)}`); on.to = to.toISOString(); }
    const st = asked('state');                              // live: no later chain voids it. voided: one does
    if (st === 'live' || st === 'voided') { where.push(`${st === 'live' ? 'NOT ' : ''}EXISTS (SELECT 1 FROM mench.chains v WHERE v.voids = c.id)`); on.state = st; }
    const text = asked('q').slice(0, 80);
    if (text.length >= 3) {                                 // a value this list does not show is never matched
      // (left(...) <> 'enc:1:' is the condition the index of values was built with, while some values were encrypted: said here so that index is used)
      where.push(`c.value IS NOT NULL AND left(c.value, 6) <> 'enc:1:' AND ${HIDDEN()} IS NOT TRUE AND lower(c.value) LIKE ${put('%' + text.toLowerCase().replace(/[\\%_]/g, '\\$&') + '%')}`);
      on.q = text;
    }
    if (one.test(asked('id'))) { where.push(`c.id = ${put(asked('id'))}`); on.id = N(asked('id')); }
    // with dates set the list follows the time each chain carries, so it is read along the same index that finds its days
    const want = ['new', 'old', 'late', 'early', 'long'].includes(asked('order')) ? asked('order') : 'new';
    const order = (from || to) && want === 'new' ? 'late' : (from || to) && want === 'old' ? 'early' : want;
    const ORDER = { new: 'c.id DESC', old: 'c.id', late: 'c.time DESC, c.id DESC', early: 'c.time, c.id', long: 'octet_length(c.value) DESC, c.id DESC' }[order];
    if (order === 'long') where.push('c.value IS NOT NULL');
    if (one.test(asked('at')) && (order === 'new' || order === 'old')) { where.push(`c.id ${order === 'new' ? '<=' : '>='} ${put(asked('at'))}`); on.at = N(asked('at')); }
    // The first batch also carries what the page is drawn with, all of it the ledger's own. The fields of a chain, in the
    // order @ideachains lists them and under their own names (a ledger that lists none gets every column under its plain
    // key). And for a list, what it can be narrowed to: the types that are not links (users and posts in the order @nodes
    // lists them, then the chains that only void another), the four kinds of link with their types, and the sites.
    const offer = async res => {
      if (asked('before') || asked('after')) return res;
      const listed = (await under(LEDGER.chains)).filter(x => CHAIN_FIELD.has(x.id) || (appField && x.id === appField)).map(x => ({ key: CHAIN_FIELD.get(x.id) || 'app', name: x.name, cover: x.cover, about: x.about }));
      res.fields = listed.length ? listed : [...CHAIN_FIELD.values()].map(key => ({ key, name: key, cover: '', about: '' }));
      if (on.id !== undefined) return res;
      const nodes = (await under(LEDGER.nodes)).map(x => x.id), place = id => { const i = nodes.indexOf(id); return i < 0 ? nodes.length : i; };
      const word = (key, id, w) => ({ key, id, name: words[w] ? words[w].name : w, cover: words[w] ? words[w].cover : '', about: words[w] ? words[w].about : '' });
      res.nodes = [...[word('user', LEDGER.users, 'users'), word('post', LEDGER.posts, 'posts')].sort((a, b) => place(a.id) - place(b.id)), word('void', LEDGER.voided, 'chainvoid')];
      res.kinds = typeTree.kinds.map(k => ({ key: k.key, name: k.name, cover: k.cover, about: k.about, types: k.types.map(t => ({ id: t.id, name: t.name, mark: t.prefix === null ? '' : t.prefix + t.sign })) }));
      res.sites = (await loadSites()).map(s => ({ handle: s.handle, name: s.name || s.handle })).sort((a, b) => a.name.localeCompare(b.name));
      // and the lists of types the ledger keeps, each of which can be left out as one: today the types it hides (@HiddenTransaction)
      const hid = words.hiddentransaction, held = hid ? (await under(hid.id)).map(x => x.id) : [];
      res.lists = held.length ? [{ id: hid.id, name: hid.name, cover: hid.cover, about: hid.about, types: held }] : [];
      return res;
    };
    if (asked('count')) return { total: missing.length ? 0 : where.length ? N((await lq(`SELECT count(*) AS n FROM mench.chains c WHERE ${where.join(' AND ')}`, args))[0].n) : (await api.ledger()).chains };
    if (missing.length) return offer({ rows: [], more: null, on, order, missing });

    // 2. where this batch starts: after the last chain of the batch before it, in whichever order is being read
    const cur = /^(\d{1,18})(?:\.(\d{1,18}))?$/.exec(asked('before')), less = order === 'old' || order === 'early' ? '>' : '<';
    if (cur && (order === 'new' || order === 'old')) where.push(`c.id ${less} ${put(cur[1])}`);
    else if (cur && cur[2] && order === 'long') where.push(`(octet_length(c.value), c.id) < (${put(Math.min(N(cur[1]), 2147483647))}::int, ${put(cur[2])}::bigint)`);
    else if (cur && cur[2]) where.push(`(c.time, c.id) ${less} ('epoch'::timestamptz + ${put(cur[1])}::bigint * interval '1 microsecond', ${put(cur[2])}::bigint)`);
    if (one.test(asked('after'))) where.push(`c.id > ${put(asked('after'))}`);       // only what was written since

    // 3. which chains make the batch, then everything about those and no others
    const picked = await lq(`SELECT c.id, (extract(epoch FROM c.time) * 1000000)::bigint AS us, coalesce(octet_length(c.value), 0) AS size
      FROM mench.chains c${where.length ? ' WHERE ' + where.join(' AND ') : ''} ORDER BY ${ORDER} LIMIT ${PER + 1}`, args);
    const last = picked[PER - 1], more = picked.length > PER ? (order === 'new' || order === 'old' ? String(last.id) : (order === 'long' ? last.size : last.us) + '.' + last.id) : null;
    const whole = on.id !== undefined, CUT = whole ? 20000 : 1200;
    const rows = picked.length ? await lq(`SELECT c.id, (extract(epoch FROM c.time) * 1000000)::bigint AS us, c.domain, c.creator, c.type, c.user_in, c.user_out, c.post_in, c.post_out, c.num, c.voids, ${hasApp ? 'c.app' : '0::bigint AS app'},
        left(c.value, ${CUT + 1}) AS value, (c.value IS NULL) AS empty, coalesce(octet_length(c.value), 0) AS size,
        b.id AS before, (SELECT min(v.id) FROM mench.chains v WHERE v.voids = c.id) AS voided_by${whole ? `,
        (SELECT min(n.id) FROM mench.chains n WHERE n.id > c.id) AS next` : ''}
      FROM unnest($1::bigint[]) WITH ORDINALITY x(id, place) JOIN mench.chains c ON c.id = x.id
      LEFT JOIN LATERAL (SELECT p.id FROM mench.chains p WHERE p.id < c.id ORDER BY p.id DESC LIMIT 1) b ON true
      ORDER BY x.place`, [picked.slice(0, PER).map(r => r.id)]) : [];
    // names for every id the batch shows, and for the references inside the posts among them
    const shape = r => r.user_in === null && r.user_out === null && r.post_in === null && r.post_out === null ? 'void'
      : r.user_out === null && r.post_out === null && (r.user_in === null) !== (r.post_in === null) ? (r.user_in !== null ? 'user' : 'post') : 'link';
    const uids = new Set(), pids = new Set();
    for (const r of rows) {
      for (const k of ['domain', 'creator', 'type', 'user_in', 'user_out']) if (r[k] !== null) uids.add(String(r[k]));
      if (N(r.app)) uids.add(String(r.app));
      for (const k of ['post_in', 'post_out']) if (r[k] !== null) pids.add(String(r[k]));
    }
    const limited = await limitedOf(rows.map(r => r.post_in ?? r.post_out)), shut = r => hiddenValue(r) || limited.has(String(r.post_in ?? r.post_out));
    const bodies = rows.filter(r => shape(r) === 'post' && r.value && !shut(r)).map(r => r.value);
    const names = await lookup([...bodies, ...[...pids].map(id => '#' + id)], [...uids]), users = {}, posts = {}, types = {}, gone = Object.fromEntries(names.was);      // gone: the last name of what was removed since, by its sign and its id
    for (const id of uids) { const u = names.un.get(N(id)); if (u) users[id] = [u.handle, u.name || '', u.cover || '']; }
    for (const id of pids) { const tag = names.pn.get(N(id)); if (tag) posts[id] = tag; }
    for (const r of rows) {
      if (types[r.type]) continue;
      const t = typeTree.byId.get(N(r.type)), u = names.un.get(N(r.type));
      types[r.type] = t ? { name: t.name, mark: t.prefix === null ? '' : t.prefix + t.sign, icon: t.icon, kind: t.kind } : { name: u ? u.name || u.handle : '', mark: '', icon: u ? u.cover || '' : '', kind: '' };
    }
    const n = v => v === null ? null : N(v);
    const out = rows.map(r => {
      const is = shape(r), hid = shut(r), value = hid || r.value === null ? undefined : r.value.slice(0, CUT);
      const body = is === 'post' && value !== undefined && value.includes('\n') ? readable(value.slice(value.indexOf('\n') + 1), names) : null;
      return { id: N(r.id), us: String(r.us), is, site: n(r.domain), by: n(r.creator), app: N(r.app) || 0, type: N(r.type), ui: n(r.user_in), uo: n(r.user_out), pi: n(r.post_in), po: n(r.post_out),
        num: r.num === null ? null : String(r.num), voids: n(r.voids), voidedBy: n(r.voided_by), before: n(r.before), next: whole ? n(r.next) : undefined, size: N(r.size),
        value, cut: value !== undefined && r.value.length > CUT || undefined, hidden: hid || undefined, empty: r.empty && is !== 'void' && is !== 'link' || undefined,
        title: body ? body.title.slice(0, 200) : undefined, text: body ? body.text.slice(0, 280) : undefined };
    });
    return offer({ rows: out, more, on, order, users, posts, types, gone, tip: Math.max(N(String(beat.v).split('.')[0]) || 0, ...out.map(r => r.id)) });
  },
  // A site's home: the posts its domain user pinned, then what those posts lead to.
  // The network's own home (mench.com) also shows every open post that starts a sequence.
  // A home feed: the posts the site pins, the posts those lead to, and on the home site the posts that mention @start,
  // newest first. That last list goes on in batches: `more` is where the next batch starts, and `before` asks for it.
  async feed(site, before) {
    const paging = /^\d{1,18}$/.test(before || ''), BATCH = (await legend()).perPage;      // a batch is as long as the ledger says a page is (@ItemsPerPage)
    const pinned = await q(`SELECT ${CARD}, true AS pinned FROM mench.links l JOIN mench.posts p ON p.id = l.post_out WHERE l.type = $1 AND l.user_in = $2 AND ${OPEN.replace('$L', '$3')} ORDER BY l.id DESC LIMIT 10`, [T.pin, site.id, LIMITS]);
    const led = pinned.length ? await q(`SELECT ${CARD} FROM mench.links l JOIN mench.posts p ON p.id = l.post_out WHERE l.type = $1 AND l.post_in = ANY($2) AND ${OPEN.replace('$L', '$3')} ORDER BY l.post_in, ${ledgerOrder.LEADS('l')} LIMIT 40`, [T.next, pinned.map(x => x.id), LIMITS]) : [];
    const top = [...pinned, ...led].map(x => x.id);
    const started = site.id !== HOME.id ? [] : await q(`SELECT ${CARD} FROM mench.posts p
      WHERE p.id IN (SELECT l.post_in FROM mench.links l WHERE l.type = $1 AND l.user_in = $2 AND l.post_in IS NOT NULL) AND NOT p.id = ANY($4) AND ${OPEN.replace('$L', '$3')}${paging ? ' AND p.id < $5' : ''}
      ORDER BY p.id DESC LIMIT ${BATCH + 1}`, paging ? [T.mention, T.startUser, LIMITS, top, before] : [T.mention, T.startUser, LIMITS, top]);
    const more = started.length > BATCH ? String(started[BATCH - 1].id) : null, batch = started.slice(0, BATCH);
    const seen = new Set(), all = (paging ? batch : [...pinned, ...led, ...batch]).filter(x => !seen.has(String(x.id)) && seen.add(String(x.id)));
    return { posts: await present(all), more };
  },
  // The sheet of a post (the old platform's "sheet" and "list" apps). Down the side: the members the post's limits name, or
  // with no limits whoever went through it. Across the top: the users listed under the groups that pin the post, and the posts
  // that mention those groups; with nothing pinned, the posts it leads to and the users it mentions. A cell holds what that
  // member has under that column: a mark, a value, a written answer, the options they chose.
  // The whole sheet is for the members in ADMINS. The post's author gets the members and the columns that are posts of their
  // own; what a member has under a user (a name, a status) is for that member and the administrators. A private value, and
  // anything under the email and phone fields, is only ever reported as hidden.
  async sheet(site, tag, me) {
    if (!me) return { locked: true };
    const N = Number, admin = isAdmin(me), NONE = new Set();
    const [p] = await q(`SELECT p.id, p.hashtag, p.creator, ${TITLE('p.body')} AS title FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag]);
    if (!p) return null;
    if (N(p.creator) !== me.id && !admin && !(await tasks.adminOf(me, p))) return { locked: true, hashtag: p.hashtag };      // (a task's admins, the members it names with _@, read who went through it as its author does)
    const post = N(p.id);
    // what the ledger itself lists under each of those groups
    const listed = await q(`SELECT user_in AS grp, user_out AS id FROM mench.links WHERE user_in = ANY($1) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL AND type = $2`,
      [[T.interactions, T.adds, T.domains, T.apps, T.sheetPosts, T.sheetUsers], pub.INCLUDE]);
    const under = g => listed.filter(r => N(r.grp) === g).map(r => N(r.id));
    const went = under(T.interactions), sites = new Set(under(T.domains)), apps = new Set(under(T.apps));

    // 1. the members: the same eight limits that open or close a post decide who is on its sheet
    const lim = await q(`SELECT type, user_in, post_out FROM mench.links WHERE post_in = $1 AND type = ANY($2) AND user_out IS NULL`, [post, LIMITS]);
    const L = type => [...new Set(lim.filter(l => N(l.type) === type).map(l => N(l.user_in ?? l.post_out)).filter(Boolean))];
    const allU = L(43513), anyU = L(27984), notAllU = L(26600), notAnyU = L(43514), anyP = L(40791), allP = L(44161), notAllP = L(44162), notAnyP = L(40793);
    const posts = [...new Set([post, ...anyP, ...allP, ...notAllP, ...notAnyP])], groups = [...new Set([...allU, ...anyU, ...notAllU, ...notAnyU])];
    const saw = new Map(), within = new Map(), put = (map, key, member, last) => { if (!map.has(key)) map.set(key, new Map()); map.get(key).set(member, last); };
    for (const r of await q(`SELECT post_in, user_in, max(id) AS last FROM mench.links WHERE post_in = ANY($1) AND type = ANY($2) AND user_in IS NOT NULL GROUP BY 1, 2`, [posts, went])) put(saw, N(r.post_in), N(r.user_in), N(r.last));
    if (groups.length) for (const r of await q(`SELECT user_in AS grp, user_out, max(id) AS last FROM mench.links WHERE user_in = ANY($1) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL AND type = $2 GROUP BY 1, 2`, [groups, pub.INCLUDE])) put(within, N(r.grp), N(r.user_out), N(r.last));
    const has = (x, m) => (saw.get(x) || NONE).has(m), isIn = (g, m) => m === g || (within.get(g) || NONE).has(m);
    // who is considered at all: the first of these the post names (as the old platform did), else whoever went through the post itself
    const from = anyP.length ? [saw, anyP] : allP.length ? [saw, allP] : anyU.length ? [within, anyU] : allU.length ? [within, allU] : [saw, [post]];
    const latest = new Map();
    for (const key of from[1]) for (const [m, last] of from[0].get(key) || []) if (!(latest.get(m) > last)) latest.set(m, last);
    const passes = m => (!allP.length || allP.every(x => has(x, m))) && (!anyP.length || anyP.some(x => has(x, m)))
      && (!notAllP.length || !notAllP.every(x => has(x, m))) && !notAnyP.some(x => has(x, m))
      && (!anyU.length || anyU.some(g => isIn(g, m))) && (!allU.length || allU.every(g => isIn(g, m)))
      && !notAnyU.some(g => isIn(g, m)) && (!notAllU.length || !notAllU.every(g => isIn(g, m)));
    const chosen = [...latest.keys()].filter(passes).sort((a, b) => latest.get(b) - latest.get(a));       // the latest to arrive comes first
    const CAP = 1000, capped = chosen.length > CAP, ask = chosen.slice(0, CAP);
    const people = new Map((ask.length ? await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = ANY($1)`, [ask]) : []).map(u => [N(u.id), u]));
    const members = ask.filter(m => people.has(m));

    // 2. the columns
    typeTree = await pub.types(q);
    const mentionTypes = typeTree.kinds.find(k => k.key === 'mentions').types.map(x => x.id);
    const pins = (await q(`SELECT user_in FROM mench.links WHERE type = $1 AND post_out = $2 AND user_in IS NOT NULL ORDER BY ${ledgerOrder.LEADS('')}`, [T.pin, post])).map(r => N(r.user_in)).filter(g => !sites.has(g));
    let cols = [];                                         // ['u', id] or ['p', id], in the order they are shown
    if (pins.length) {
      const us = await q(`SELECT l.user_out AS id FROM mench.links l WHERE l.user_in = ANY($1) AND l.user_out IS NOT NULL AND l.post_in IS NULL AND l.post_out IS NULL AND l.type = $2
        ORDER BY array_position($1::bigint[], l.user_in), ${ledgerOrder.UNDER('l')}`, [pins, pub.INCLUDE]);
      const ps = await q(`SELECT x.id FROM mench.posts x WHERE x.id <> $2 AND x.id IN (SELECT l.post_in FROM mench.links l WHERE l.user_in = ANY($1) AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.type = ANY($3)) ORDER BY x.hashtag`, [pins, post, mentionTypes]);
      cols = [...us.map(r => ['u', N(r.id)]), ...ps.map(r => ['p', N(r.id)])];
    } else {
      const own = await q(`SELECT l.type, l.user_in, l.post_out FROM mench.links l WHERE l.post_in = $1 AND l.user_out IS NULL
          AND ((l.type = ANY($2) AND l.post_out IS NOT NULL AND l.user_in IS NULL) OR (l.type = ANY($3) AND l.user_in IS NOT NULL AND l.post_out IS NULL AND NOT l.user_in = ANY($4)))
        ORDER BY ${ledgerOrder.LEADS('l')}`, [post, under(T.sheetPosts), under(T.sheetUsers), [T.single, T.multi, T.text, T.required, T.startUser]]);
      cols = own.map(l => l.post_out ? ['p', N(l.post_out)] : ['u', N(l.user_in)]);
    }
    const once = new Set(); cols = cols.filter(([k, id]) => !once.has(k + id) && once.add(k + id));
    const hidden = { apps: cols.filter(([k, id]) => k === 'u' && apps.has(id)).length, users: 0, posts: 0, more: 0 };
    cols = cols.filter(([k, id]) => !(k === 'u' && apps.has(id)));
    const colPosts = new Map((cols.some(c => c[0] === 'p') ? await q(`SELECT x.id, x.hashtag, x.creator, ${TITLE('x.body')} AS title FROM mench.posts x WHERE x.id = ANY($1)`, [cols.filter(c => c[0] === 'p').map(c => c[1])]) : []).map(x => [N(x.id), x]));
    const colUsers = new Map((cols.some(c => c[0] === 'u') ? await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = ANY($1)`, [cols.filter(c => c[0] === 'u').map(c => c[1])]) : []).map(u => [N(u.id), u]));
    cols = cols.filter(([k, id]) => (k === 'u' ? colUsers : colPosts).has(id));
    // The author's own sheet: nothing a member keeps under a user; and in a column that is a post, an answer to a post of the
    // author's own, or one given inside a sequence of the author's own (as when an application reuses someone else's question).
    const ownPost = id => N(colPosts.get(id).creator) === me.id;
    if (!admin) { hidden.users = cols.filter(c => c[0] === 'u').length; cols = cols.filter(c => c[0] === 'p'); }
    const WIDE = 150; if (cols.length > WIDE) { hidden.more = cols.length - WIDE; cols = cols.slice(0, WIDE); }
    const userCols = cols.filter(c => c[0] === 'u').map(c => c[1]), postCols = cols.filter(c => c[0] === 'p').map(c => c[1]);
    const adders = under(T.adds), sums = new Set(userCols.length && adders.length ? (await q(`SELECT DISTINCT user_out FROM mench.links WHERE user_in = ANY($1) AND user_out = ANY($2) AND post_in IS NULL AND post_out IS NULL AND type = $3`, [adders, userCols, pub.INCLUDE])).map(r => N(r.user_out)) : []);

    // 3. the cells
    const cells = new Map(members.map(m => [m, {}])), texts = [], optionIds = new Set();
    await privateFields();
    if (userCols.length && members.length) for (const r of await q(`SELECT DISTINCT ON (user_in, user_out) user_in, user_out, value FROM mench.links
        WHERE user_out = ANY($1) AND user_in = ANY($2) AND post_in IS NULL AND post_out IS NULL AND type = $3 ORDER BY user_in, user_out, id DESC`, [members, userCols, pub.INCLUDE])) {
      const v = String(r.value || '').trim(), field = N(r.user_in);
      cells.get(N(r.user_out))['u' + field] = hiddenValue({ type: pub.INCLUDE, user_in: field }) ? { s: 1 } : !v ? 1 : /^https?:\/\/\S+$/.test(v) ? { u: v.slice(0, 500) } : { t: v.slice(0, 500) };
    }
    if (postCols.length && members.length) {
      for (const r of await q(`SELECT l.type, l.user_in, l.post_in, l.post_out, l.value, (SELECT x.creator FROM mench.posts x WHERE x.id = l.post_out) AS top_by
          FROM mench.links l WHERE l.post_in = ANY($1) AND l.user_in = ANY($2) AND l.type = ANY($3) ORDER BY l.id`, [postCols, members, went])) {
        if (!admin && !ownPost(N(r.post_in)) && N(r.top_by) !== me.id) continue;
        const row = cells.get(N(r.user_in)), key = 'p' + r.post_in, cell = row[key] && row[key] !== 1 ? row[key] : {};
        const v0 = String(r.value || '').trim(), many = answersOf.unpack(v0), sg = !many && v0.includes('\n') ? agreements.parse(v0) : null, v = many ? answersOf.plain(v0) : sg && sg.drawn ? sg.name : v0;      // (several answers kept together read as their parts; a signature as its name)      // a drawn signature (apps/7660434.js) is its name here: the drawing is shown in Agreements
        if (v) cell.t = v.slice(0, 500);                                                 // a written answer: the latest one stands
        if (N(r.type) === T.choose && r.post_out && N(r.post_out) !== post) { (cell.c = cell.c || []).includes(N(r.post_out)) || cell.c.push(N(r.post_out)); optionIds.add(N(r.post_out)); }
        row[key] = cell.t || cell.c ? cell : 1;
      }
      // an answer written as a post of the member's own, linked to the question
      const answers = await q(`SELECT l.post_out, l.creator, b.id AS bid, left(b.body, 600) AS body FROM mench.links l JOIN mench.posts b ON b.id = l.post_in AND b.creator = l.creator
          WHERE l.type = $1 AND l.post_out = ANY($2) AND l.creator = ANY($3) AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY l.id`, [T.next, postCols, members]), shut = await limitedOf(answers.map(r => r.bid));
      for (const r of answers) {
        if (!admin && !ownPost(N(r.post_out))) continue;
        const row = cells.get(N(r.creator)), key = 'p' + r.post_out, cell = row[key] && row[key] !== 1 ? row[key] : {};
        cell.r = shut.has(String(r.bid)) ? '' : String(r.body || '').trim(); texts.push(cell.r); row[key] = cell;
      }
    }
    if (!admin) {                                          // a post by someone else with nothing in it for this author is not a column of theirs
      const bare = new Set(postCols.filter(id => !ownPost(id) && !members.some(m => cells.get(m)['p' + id] !== undefined)));
      hidden.posts = bare.size; cols = cols.filter(c => !bare.has(c[1]));
    }
    const optionRows = optionIds.size ? await q(`SELECT x.id, x.hashtag, ${TITLE('x.body')} AS title FROM mench.posts x WHERE x.id = ANY($1)`, [[...optionIds]]) : [];
    const names = await lookup([p.title, ...texts, ...optionRows.map(o => o.title), ...[...colPosts.values()].map(x => x.title)], [...groups, ...pins]);
    const say = s => named(String(s || ''), names).trim(), options = new Map(optionRows.map(o => [N(o.id), say(o.title) || '#' + o.hashtag]));
    for (const row of cells.values()) for (const key of Object.keys(row)) {
      const cell = row[key]; if (cell === 1) continue;
      if (cell.r !== undefined) { if (!cell.t) cell.t = say(cell.r).slice(0, 500); delete cell.r; }
      if (cell.c) cell.c = cell.c.map(id => options.get(id)).filter(Boolean);
      if (!cell.t && !(cell.c && cell.c.length) && !cell.s && !cell.u) row[key] = 1;
    }

    // 4. the answer: columns with their totals, rows, and the rule in words
    const amount = v => { const x = parseFloat(String(v).replace(/[^0-9.-]+/g, '')); return Number.isFinite(x) ? x : 0; };
    const columns = cols.map(([k, id]) => {
      const key = k + id, filled = members.filter(m => cells.get(m)[key] !== undefined);
      if (k === 'p') { const x = colPosts.get(id); return { key, kind: 'post', hashtag: x.hashtag, title: say(x.title) || '#' + x.hashtag, count: filled.length }; }
      const u = colUsers.get(id), sum = sums.has(id);
      return { key, kind: 'user', handle: u.handle, name: u.name || u.handle, cover: u.cover || '', count: filled.length, hidden: hiddenValue({ type: pub.INCLUDE, user_in: id }) || undefined,
        sum: sum ? Math.round(filled.reduce((s, m) => { const c = cells.get(m)[key]; return s + (c === 1 ? 1 : amount(c.t || '')); }, 0) * 100) / 100 : undefined };
    });
    const tags = new Map((posts.length > 1 ? await q(`SELECT id, hashtag FROM mench.posts WHERE id = ANY($1)`, [posts]) : []).map(x => [N(x.id), x.hashtag]));
    const pn = list => list.map(x => tags.get(x)).filter(Boolean).map(h => '#' + h), un = list => list.map(g => (names.un.get(g) || {}).handle).filter(Boolean).map(h => '@' + h);
    const rule = [[allP, 'all', pn], [anyP, 'any', pn], [notAllP, 'notAll', pn], [notAnyP, 'notAny', pn], [allU, 'allU', un], [anyU, 'anyU', un], [notAllU, 'notAllU', un], [notAnyU, 'notAnyU', un]]
      .filter(([list]) => list.length).map(([list, how, name]) => ({ how, names: name(list) }));
    return { hashtag: p.hashtag, title: say(p.title) || '#' + p.hashtag, admin, mine: N(p.creator) === me.id, rule, pinned: un(pins), columns,
      rows: members.map(m => { const u = people.get(m); return { id: m, handle: u.handle, name: u.name || u.handle, cover: u.cover || '', c: cells.get(m) }; }),
      count: members.length, capped, hidden };
  },
  // One post, with the lists of its own menu (see below). `tab` is an entry's handle, as in ?links=Quotes.
  async post(site, tag, me, tab, before, only) {
    const mine = me ? me.id : 0, admin = !!me && isAdmin(me);
    // A post's id in place of its hashtag (/7687579): it leads to the post's own address (Shervin, 15 December 2026,
    // 11:46 am). A hashtag always holds a letter, so a number is never one. A post the reader may not open is not named:
    // its hashtag could say what it is about, and ids are easy to count through.
    if (/^\d{1,18}$/.test(String(tag))) {
      const [byId] = await q(`SELECT p.hashtag, p.creator, (${OPEN.replace('$L', '$2')}) AS open, ${GRANTED('p', mine)} AS granted FROM mench.posts p WHERE p.id = $1`, [tag, LIMITS]);
      if (!byId) return null;
      return byId.open || byId.granted || Number(byId.creator) === mine || admin ? { moved: byId.hashtag } : { locked: true, hashtag: String(tag) };
    }
    const [p] = await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$2')}) AS open, ${GRANTED('p', mine)} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag, LIMITS]);
    if (!p) {                                                                       // a hashtag it had before; or the old address of an app, whose user was renamed
      const now = await formerly('#', tag); if (now) return { moved: now };
      const was = await formerly('@', tag), [app] = was ? await q(`SELECT u.handle FROM mench.users u JOIN mench.links l ON l.user_out = u.id AND l.user_in = $2 AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL WHERE lower(u.handle) = lower($1) LIMIT 1`, [was, APPS_HOME, pub.INCLUDE]) : [];
      return app ? { movedApp: app.handle } : null;
    }
    if (!p.open && !p.granted && Number(p.creator) !== mine && !admin) return { locked: true, hashtag: p.hashtag };
    const quick = tab === COUNTS_ONLY;                                              // a glance: only the entries of its menu and their counts
    const [card] = quick ? [null] : await present([p], { embeds: 'page' });
    if (tab === INSIDE_ONLY) return { hashtag: card.hashtag, embeds: card.embeds || [] };      // the posts it leads on to, for a list that sent only some of them (?inside=1)
    const nexts = quick ? [] : await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$3')}) AS open, ${GRANTED('p', mine)} AS granted FROM mench.links l JOIN mench.posts p ON p.id = l.post_out WHERE l.post_in = $1 AND l.type = $2 ORDER BY ${ledgerOrder.LEADS('l')}`, [p.id, T.next, LIMITS]);
    const prev = quick ? [] : await q(`SELECT p.hashtag FROM mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.post_out = $1 AND l.type = $2 AND (${OPEN.replace('$L', '$3')} OR p.creator = $4 OR $5 OR ${GRANTED('p', '$4')}) ORDER BY l.id LIMIT 1`, [p.id, T.next, LIMITS, mine, admin]);
    const marks = (await q(`SELECT user_in FROM mench.links WHERE post_in = $1 AND type = $2 AND user_in = ANY($3)`, [p.id, T.mention, [T.single, T.multi, T.text, T.required, T.startUser]])).map(x => Number(x.user_in));
    const [size] = quick ? [{ n: 0 }] : await q(REACH, [p.id, T.next]);
    const open = nexts.filter(n => n.open || n.granted || Number(n.creator) === mine || admin), shown = await present(open);
    // The post's own menu, as the ledger lays it out (@IdeationMenu): its entries, in its order, under their own names.
    //   @Quoted "Replies"      the posts that link to this one (its author and administrators: the ledger asks a superpower for it)
    //   @Quotes "References"   the posts this one links to, in the order its author gave them
    //   @Mentions              the users it references, with what each reference says
    //   @Views                 what people did on it (its author and administrators)
    // An entry with nothing in it is not offered; the one that opens first is the ledger's to say (@IdeaLoadingOrder).
    typeTree = await pub.types(q);
    const every = Number(p.creator) === mine || admin, set = await legend(), PER = set.perPage, K = pub.KIND, HIDE = await hiddenTypes();
    const shut = !p.open && !p.granted && Number(p.creator) !== mine;               // a limited post an administrator sees but may not read: what its links say is kept back
    const kindTypes = key => typeTree.kinds.find(k => k.key === key).types.map(t => t.id), listed = async id => (await under(id)).map(x => x.id);
    const B_OPEN = OPEN.replace('p.id', 'b.id').replace('$L', '$3'), MAY = admin ? '$3::bigint[] IS NOT NULL' : `(${OPEN.replace('$L', '$3')} OR p.creator = ${Number(mine)} OR ${GRANTED('p', mine)})`;
    // a reader does not meet the people they muted or blocked, nor the ones who blocked them (ids from the ledger, so safe to write into the query)
    const away = [...await social.hidden(me)], QUIET = away.length ? ` AND p.creator <> ALL(ARRAY[${away.join(',')}]::bigint[])` : '';
    // a link can name a third end, the post it was made in (a step checked off in a task, a step of a walk): it is read only
    // by whoever can open that post too, so a private task's checks are not seen on the public posts it uses as steps
    const CTX = every ? '' : ` AND (l.post_out IS NULL OR l.post_out = l.post_in OR EXISTS (SELECT 1 FROM mench.posts x WHERE x.id = l.post_out AND (${OPEN.replace('p.id', 'x.id').replace('$L', '$3')} OR x.creator = ${Number(mine)} OR ${GRANTED('x', mine)})))`;
    const KNOWN = {
      // `some`: the types of this entry that everyone who can open the post may read. The rest is its author's and administrators'.
      [LEDGER.replies]: { shape: 'replies', some: social.PUBLIC_REPLIES, types: () => listed(LEDGER.replies), from: `mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.post_out = $1 AND l.user_in IS NULL AND l.user_out IS NULL AND l.type = ANY($2) AND ${MAY}${QUIET}`, at: 'l.id' },
      [LEDGER.references]: { open: true, shape: 'references', types: () => listed(LEDGER.references), from: `mench.links l JOIN mench.posts b ON b.id = l.post_out WHERE l.post_in = $1 AND l.user_in IS NULL AND l.user_out IS NULL AND l.type = ANY($2) AND $3::bigint[] IS NOT NULL`, byNum: true },
      [K.mentions]: { open: true, shape: 'mentions', types: () => kindTypes('mentions'), from: `mench.links l JOIN mench.users o ON o.id = l.user_in WHERE l.post_in = $1 AND l.user_out IS NULL AND l.post_out IS NULL AND l.type = ANY($2) AND $3::bigint[] IS NOT NULL`, byNum: true },
      [K.views]: { shape: 'views', types: () => kindTypes('views'), from: `mench.links l JOIN mench.users u ON u.id = coalesce(l.user_in, l.creator) WHERE l.post_in = $1 AND l.type = ANY($2) AND $3::bigint[] IS NOT NULL${CTX}`, at: 'l.id' } };
    // Every entry is open to whoever can open the post, with the types the ledger hides (@HiddenTransaction) left out; its
    // author and administrators read all of it.
    // a copy of each entry for this request: the list itself is shared by every request, and two pages read at once must
    // not write their own post, types or arguments onto the same entry (a page could then be given another's list)
    const menu = (await under(LEDGER.postMenu)).filter(e => KNOWN[e.id]).map(e => ({ ...e }));
    const counts = {};
    for (const e of menu) {
      const k = KNOWN[e.id];
      e.types = await k.types();
      e.hidden = e.types.filter(t => HIDE.has(t));
      if (!every) e.types = e.types.filter(t => !HIDE.has(t));
      e.args = [p.id, e.types, LIMITS]; counts[e.id] = Number((await q(`SELECT count(*) AS n FROM ${k.from}`, e.args))[0].n);
    }
    const tabs = menu.filter(e => counts[e.id] > 0).map(e => ({ key: e.handle, id: e.id, name: e.name, cover: e.cover, about: e.about, count: counts[e.id],
      closed: every && e.types.length > 0 && e.hidden.length === e.types.length, partly: every && e.hidden.length > 0 && e.hidden.length < e.types.length }));
    if (quick) return { tabs };
    // an entry is asked for by the handle it has on the ledger today; the names older addresses used still lead to the entry they became
    const OLD = { refs: LEDGER.references, by: LEDGER.replies, activity: K.views }, asked = String(tab || '').toLowerCase(), isAsked = t => t.key.toLowerCase() === asked || t.id === OLD[asked];
    const paging = /^(o?\d{1,18})$/.test(before || '');
    const order = (await under(LEDGER.postOrder)).map(x => x.id), first = order.map(id => tabs.find(t => t.id === id)).find(Boolean) || tabs[0] || null;
    const now = tabs.find(isAsked) || first;
    const list = { tab: now ? now.key : '', first: first ? first.key : '', shape: '', rows: [], posts: [], more: null, only: null, types: [] };
    if (now) {
      const k = KNOWN[now.id], e = menu.find(x => x.id === now.id);
      list.shape = k.shape;
      // Views open on Start when there are any: where a reader began says the most. "All" is still there to press.
      const startFirst = k.shape === 'views' && !paging && only !== 'all' && e.types.includes(T.start) && (await q(`SELECT 1 FROM ${k.from} AND l.type = ${T.start} LIMIT 1`, e.args)).length > 0;
      const pick = /^\d{1,18}$/.test(only || '') && e.types.includes(Number(only)) ? Number(only) : startFirst ? T.start : null;
      list.only = pick;
      const skip = k.byNum && /^o\d+$/.test(before || '') ? Number(String(before).slice(1)) : 0;
      const cut = (pick ? ` AND l.type = ${pick}` : '') + (!k.byNum && /^\d+$/.test(before || '') ? ` AND l.id < ${before}` : '');
      const ORDER = k.byNum ? `ORDER BY ${ledgerOrder.LEADS('l')} LIMIT ${PER + 1} OFFSET ${skip}` : `ORDER BY l.id DESC LIMIT ${PER + 1}`;
      const page = rows => { list.more = rows.length > PER ? (k.byNum ? 'o' + (skip + PER) : String(rows[PER - 1].link ?? rows[PER - 1].id)) : null; return rows.slice(0, PER); };
      // a value on a link is the member's own (what they answered, a name they gave): read by its author and administrators only
      const TIME = `(SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS time`, typeOf = r => viaOf(r.type) || { name: '' }, plain = v => shut || NOISE.test(v || '') || (!every && k.shape === 'views') ? '' : String(v || '').slice(0, 400);
      if (k.shape === 'replies') {                           // the posts that answer this one, as the posts they are, newest first
        list.posts = await leadsOf((await present(page(await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$3')}) AS open, l.id AS link, l.type AS via FROM ${k.from}${cut} ${ORDER}`, e.args)), { embeds: true })).map(c => ({ ...c, pinned: false })), mine, admin);
      } else if (k.shape === 'references') {
        // a post this reader may not open is named by its hashtag alone, as it is in the text: its words are kept back
        const rows = await q(`SELECT l.id, l.type, ${TIME}, b.id AS post, b.hashtag, ${TITLE('b.body')} AS title, ${admin ? 'true' : `(${B_OPEN} OR b.creator = ${Number(mine)})`} AS may FROM ${k.from}${cut} ${ORDER}`, e.args);
        const names = await lookup(rows.filter(r => r.may).map(r => r.title));
        list.rows = page(rows).map(r => ({ id: String(r.id), type: typeOf(r), time: r.time, hashtag: r.hashtag, title: r.may ? named(r.title, names) : '', locked: !r.may || undefined, stored: '#' + r.post }));      // stored: how the ledger keeps the reference
      } else if (k.shape === 'mentions') {
        list.rows = page(await q(`SELECT l.id, l.type, l.value, ${TIME}, o.id AS uid, o.handle, o.name, o.cover FROM ${k.from}${cut} ${ORDER}`, e.args))
          .map(r => ({ id: String(r.id), type: typeOf(r), time: r.time, handle: r.handle, name: r.name || '', cover: r.cover || '', hidden: shut && !!r.value || undefined, value: plain(r.value), stored: '@' + r.uid }));
      } else {
        list.rows = page(await q(`SELECT l.id, l.type, l.value, ${TIME}, l.handle, l.name, l.cover, o.handle AS other, y.hashtag AS post
          FROM (SELECT l.*, u.handle, u.name, u.cover FROM ${k.from}${cut} ${ORDER}) l LEFT JOIN mench.users o ON o.id = l.user_out LEFT JOIN mench.posts y ON y.id = l.post_out ORDER BY l.id DESC`, e.args))
          .map(r => ({ id: String(r.id), type: typeOf(r), time: r.time, handle: r.handle, name: r.name || '', cover: r.cover || '', other: r.other || '', hashtag: r.post || '', hidden: shut && !!r.value || undefined, value: plain(r.value) }));
      }
      if (!paging) list.types = (await q(`SELECT l.type, count(*) AS n FROM ${k.from} GROUP BY 1 ORDER BY (l.type = ${k.shape === 'views' ? T.start : 0}) DESC, 2 DESC`, e.args)).map(r => ({ id: Number(r.type), ...(viaOf(r.type) || { name: '' }), count: Number(r.n) }));
    }
    // The conversation above it, as X shows it: the post it replies to, the one that replies to, and so on up to where the
    // conversation began, oldest first. A reply is a link from the reply to the post it answers, of the three types that
    // answer a post: Public Reply (+#), Community Notes (!#) and Private Reply (-#). The ledger's Replies list (@Quoted)
    // is wider (it holds Repost and the restrictors), so it is not the one followed here. A post above this reader may
    // not open is shown as closed, by its hashtag alone.
    const thread = [], replyTypes = [social.TYPE.reply, social.TYPE.notes, social.TYPE.privateReply], metUp = new Set([String(p.id)]);
    let up = p.id, more = false;
    for (let i = 0; i < 40 && replyTypes.length; i++) {
      const [r] = await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$3')}) AS open, ${GRANTED('p', mine)} AS granted FROM mench.links l JOIN mench.posts p ON p.id = l.post_out
        WHERE l.post_in = $1 AND l.type = ANY($2) AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY l.id LIMIT 1`, [up, replyTypes, LIMITS]);
      if (!r || metUp.has(String(r.id))) break;
      if (thread.length >= 12) { more = true; break; }
      metUp.add(String(r.id)); thread.unshift(r); up = r.id;
    }
    const shownUp = await present(thread.filter(r => r.open || r.granted || Number(r.creator) === mine || admin), { embeds: true }), byId = new Map(shownUp.map(c => [c.id, c]));
    const above = thread.map(r => byId.get(Number(r.id)) || { id: Number(r.id), hashtag: r.hashtag, locked: true });
    // its translations, and whether this reader can ask for one: only with an AI app of their own connected
    const translations = await ai.translationsOf(p.id).catch(() => []), translators = p.open && me ? (await ai.mine(me).catch(() => [])).map(a => ({ handle: a.handle, name: a.name })) : [];
    const tongues = translators.length ? [...(await pub.languages(q)).byId.values()].map(x => ({ handle: x.handle, name: x.name, code: x.code })).sort((a, b) => a.name.localeCompare(b.name)) : undefined;
    // a pack (brief.js): what it bundles, as this reader may read it, so it can be copied in one press
    const flow = await ai.flowOf(me, p.id).catch(() => null) || undefined;      // a workflow (ai.js): how many steps, and for its writer its latest runs
    const agreementAt = await agreements.at(me, p).catch(() => null) || undefined;      // a post that asks for a signature: whether this reader signed, and for who manages it how many did (apps/7660434.js)
    const driveAt = await drive.at(me, p).catch(() => null) || undefined;      // the shortcuts under a post: the sheet, the document and the presentation it has been opened as (apps/5990204.js)
    const ranking = await ai.rankingFor(me, p.id).catch(() => null) || undefined;      // a ranking (rank.js): the things, each order given, and the average place of each, read from the ledger
    const pk = await ai.brief.pack(me, p.hashtag).catch(() => null), pack = pk ? { mine: pk.mine, saved: pk.saved, items: pk.items.map(x => ({ hashtag: x.hashtag, title: x.title, name: x.name, by: x.by, own: x.own, copy: x.copy })) } : undefined;
    // who follows this hashtag, and whether this reader does (Shervin, 8 December: follow a #topic as a person)
    const [tf] = await q(`SELECT count(*) AS n, coalesce(bool_or(user_in = $3), false) AS mine FROM mench.links WHERE type = $1 AND post_out = $2 AND user_in IS NOT NULL AND user_out IS NULL AND post_in IS NULL`, [social.TYPE.follow, p.id, mine]);
    return { ...card, follow: { count: Number(tf.n), on: !!tf.mine }, above, aboveMore: more || undefined, translations, translators, tongues, pack, flow, ranking, drive: driveAt, agreement: agreementAt, menu: tabs, list, every, mine: Number(p.creator) === mine, limited: !p.open, readers: me && !p.open ? (await readers.of(p, me).catch(() => [])).map(x => x.name) : undefined, nexts: shown.map(n => ({ hashtag: n.hashtag, title: n.title })), closedNexts: nexts.length - open.length, previous: prev[0] ? prev[0].hashtag : null,
      input: marks.includes(T.single) ? 'single' : marks.includes(T.multi) ? 'multi' : marks.includes(T.text) ? 'text' : null,
      start: marks.includes(T.startUser), tree: Number(size.n) };
  },
  // What its author typed, with names: the text to edit.
  async source(site, tag, me) {
    if (!me) return null;
    const [p] = await q(`SELECT id, hashtag, body, creator FROM mench.posts WHERE lower(hashtag) = lower($1)`, [tag]);
    if (!p || (Number(p.creator) !== me.id && !me.admin && !(await tasks.adminOf(me, p)))) return null;      // its author, an administrator, or (a task) a member it names with _@: its admins
    const text = await bodyFor(p, me);
    if (text === null) return null;                                                // limited, and not this reader's to open: an administrator does not edit a limited post that is not theirs
    return { id: Number(p.id), hashtag: p.hashtag, text: named(text, { ...await lookup([text]), was: null }).replace(/^\n+/, '') };
  },
  // The same text for whoever may read the post. Not an answer to any request: the task engine asks, after it has settled
  // what this member may change of a task (their own _@ line on one nobody has taken, a date on one given to them).
  async sourceRead(site, tag, me) {
    if (!me) return null;
    const [p] = await q(`SELECT p.id, p.hashtag, p.body, p.creator, (${OPEN.replace('$L', '$2')}) AS open, ${GRANTED('p', '$3')} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag, LIMITS, me.id]);
    if (!p || !(p.open || p.granted || Number(p.creator) === me.id)) return null;
    const text = await bodyFor(p, me);
    if (text === null) return null;
    return { id: Number(p.id), hashtag: p.hashtag, text: named(text, { ...await lookup([text]), was: null }).replace(/^\n+/, '') };
  },
  // The posts a member saved, newest save first.
  async saved(me, before) {
    if (!me) return null;
    const PER = (await legend()).perPage, cut = /^\d{1,18}$/.test(before || '') ? ` AND l.id < ${before}` : '';
    const rows = await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$2')}) AS open, l.id AS link FROM mench.links l JOIN mench.posts p ON p.id = l.post_in
      WHERE l.type = $3 AND l.user_in = $1 AND l.user_out IS NULL AND (${OPEN.replace('$L', '$2')} OR p.creator = $1 OR $4 OR ${GRANTED('p', '$1')})${cut} ORDER BY l.id DESC LIMIT ${PER + 1}`, [me.id, LIMITS, T.save, isAdmin(me)]);
    return { shape: 'posts', posts: await present(rows.slice(0, PER), { embeds: true }), rows: [], more: rows.length > PER ? String(rows[PER - 1].link) : null };
  },
  // The feed (@feed): posts from across the ledger, one after another, in the two lists the ledger places under it.
  //
  // For You is ranked for the reader from what the ledger itself holds; no outside service and no AI is asked.
  //   What may be shown: an open post that stands on its own, so not an answer to another post, and not a step inside
  //   its author's own sequence (the post that starts the sequence stands for it).
  //   Its score: how people responded (likes, saves and replies, and how many of those who saw it did so), how new it is
  //   (it fades over days, never to nothing, so an old post people valued still shows), a little more for a photo, a
  //   video or a sequence to walk. For a member: more for an author they follow, for an author the people they follow
  //   follow or whose posts they acted on, and for a post the people they follow liked or saved; far less for a post
  //   they have already seen, so the feed moves on as it is read; nothing from anyone they muted or blocked, or who
  //   blocked them, and nothing of their own.
  //   The order: best first, but an author who was just shown counts for less, so creators mix, and every sixth place
  //   goes to a post few have seen yet, so anyone's post gets its chance. A little chance is in every score: opening
  //   the feed again gives another order, while one reading (its seed) keeps its order from batch to batch.
  // Following is the posts of the users the member follows, newest first, by the same rule of what may be shown.
  //
  // A post shown here is a card like any other on the site: when it comes on screen the page writes the member's View
  // Post (see social.seen), the same chain a post's own page and a walk write, so a post's views add up wherever it was seen.
  async timeline(site, me, arg) {
    const { words, perPage: PER } = await legend(), N = Number;
    const feedUser = words.feed, listed = feedUser ? (await under(feedUser.id)).map(x => x.id) : [];
    const tabs = [['foryou', words.foryou], ['following', words.following], ['trending', words.trending]].filter(t => t[1])
      .sort((a, b) => (listed.indexOf(a[1].id) + 1 || 99) - (listed.indexOf(b[1].id) + 1 || 99))
      .map(([key, w]) => ({ key, handle: w.handle, name: w.name, cover: w.cover, about: w.about }));
    const asked = String(arg('tab') || '').toLowerCase(), tab = (tabs.find(t => t.key === asked || t.handle.toLowerCase() === asked) || tabs[0] || { key: 'foryou' }).key;
    const REPLIES = [T.reply, social.TYPE.notes, social.TYPE.privateReply];
    // an open post that is not an answer, and not a step of its author's own sequence ($1 the limits, $2 the answer types)
    const ALONE = `p.body IS NOT NULL AND ${OPEN.replace('$L', '$1')}
      AND NOT EXISTS (SELECT 1 FROM mench.links r WHERE r.post_in = p.id AND r.post_out IS NOT NULL AND r.type = ANY($2))
      AND NOT EXISTS (SELECT 1 FROM mench.links n JOIN mench.posts o ON o.id = n.post_in WHERE n.post_out = p.id AND n.type = ${T.next} AND o.creator = p.creator AND o.id <> p.id)`;
    const out = extra => ({ shape: 'posts', rows: [], tab, tabs, signed: !!me, ...extra });
    const hiddenFrom = await social.hidden(me);
    const follows = me ? (await q(`SELECT user_in FROM mench.links WHERE type = $1 AND user_out = $2 AND post_in IS NULL AND post_out IS NULL`, [social.TYPE.follow, me.id])).map(r => N(r.user_in)).filter(id => !hiddenFrom.has(id)) : [];

    // the hashtags this member follows (Shervin, 8 December): a Follow link from the member at the post
    const tags = me ? (await q(`SELECT post_out FROM mench.links WHERE type = $1 AND user_in = $2 AND post_out IS NOT NULL AND user_out IS NULL AND post_in IS NULL`, [social.TYPE.follow, me.id])).map(r => N(r.post_out)) : [];
    const fewerType = social.TYPE.fewer || 0, mine0 = me ? me.id : 0;

    if (tab === 'trending') {
      const t = await trending(site, hiddenFrom);
      const at = Math.max(0, Math.min(400, N(/^\d{1,3}$/.test(arg('before') || '') ? arg('before') : 0))), ids = t.ids.slice(at, at + PER);
      const rows = ids.length ? await q(`SELECT ${CARD} FROM mench.posts p WHERE p.id = ANY($2) AND ${OPEN.replace('$L', '$1')}`, [LIMITS, ids]) : [];
      const byId = new Map(rows.map(r => [N(r.id), r])), cards = await present(ids.map(id => byId.get(id)).filter(Boolean), { embeds: true });
      for (const c of cards) { const n = t.score.get(c.id); if (n) c.why = n.say; }
      const mutedT = await mutedOf(mine0);
      return out({ posts: cards.filter(c => !isMuted(c, mutedT)), tags: at ? undefined : t.tags.filter(x => !mutedT.includes('#' + x.hashtag.toLowerCase())), more: at + PER < t.ids.length ? String(at + PER) : null });
    }
    if (tab === 'following') {
      if (!me) return out({ posts: [], more: null, signin: true });
      if (!follows.length && !tags.length) return out({ posts: [], more: null, nobody: true });
      const before = /^\d{1,18}$/.test(arg('before') || '') ? arg('before') : null;
      // the posts of the people followed, and the posts that reference a hashtag followed (a reference on a line of its own
      // is a Next link, "leads on to": every link from a post to the one followed counts)
      // and the posts the people followed reposted, placed at the time they reposted them (Shervin, 8 December)
      const rt = social.TYPE.repost || 0;
      const rows = await q(`WITH c AS (SELECT p.id, p.id AS at, NULL::bigint AS by FROM mench.posts p WHERE p.creator = ANY($3)
          UNION ALL SELECT r.post_in, r.post_in, NULL FROM mench.links r WHERE r.post_out = ANY($4) AND r.post_in IS NOT NULL AND r.post_in <> r.post_out
          UNION ALL SELECT r.post_out, r.id, r.user_in FROM mench.links r WHERE r.type = $7 AND r.user_in = ANY($3) AND r.post_out IS NOT NULL AND r.user_out IS NULL AND r.post_in IS NULL),
        d AS (SELECT DISTINCT ON (id) id, at, by FROM c WHERE ($6::bigint IS NULL OR at < $6) ORDER BY id, at DESC)
        SELECT ${CARD}, d.at AS feed_at, d.by AS reposted_by FROM mench.posts p JOIN d ON d.id = p.id WHERE ${ALONE} AND NOT (p.creator = ANY($5)) ORDER BY d.at DESC LIMIT ${PER + 1}`,
        [LIMITS, REPLIES, follows, tags, [...hiddenFrom], before, rt]);
      const cards = await present(rows.slice(0, PER), { embeds: true }), followed = new Set(follows);
      const via = await tagsReferenced(cards.filter(c => !followed.has(c.author.id)).map(c => c.id), tags);
      const byIds = [...new Set(rows.map(r => r.reposted_by).filter(Boolean).map(Number))], who = new Map(byIds.length ? (await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1)`, [byIds])).map(u => [Number(u.id), u.handle]) : []);
      rows.slice(0, PER).forEach((r, i) => { const c = cards[i]; if (!c) return; if (r.reposted_by) c.why = Sx('SayReposted3o4y', "@{} reposted", (who.get(Number(r.reposted_by)) || '')); else if (via.has(c.id)) c.why = Sx('SayReferencesWhichYouFollow9tyk', "References #{}, which you follow", via.get(c.id)); });
      const mutedF = await mutedOf(mine0);
      return out({ posts: cards.filter(c => !isMuted(c, mutedF)), more: rows.length > PER ? String(rows[PER - 1].feed_at) : null });
    }

    // every post that may be shown, with what its score is made of. Reading them all takes a moment, so it is done
    // apart from any reader: the first one waits for it, after that the list is read again in the background when it
    // is two minutes old, and readers are given the one there is meanwhile.
    const readPool = async () => ({ at: Date.now(), rows: (await q(`SELECT p.id, p.creator, p.stats, length(p.body) AS len,
        extract(epoch FROM (SELECT c.time FROM mench.chains c WHERE c.id = p.id)) AS at,
        EXISTS (SELECT 1 FROM mench.links m JOIN mench.users f ON f.id = m.user_in WHERE m.post_in = p.id AND m.type = ${T.mention} AND m.user_out IS NULL AND m.post_out IS NULL AND f.cover ~ '^https://') AS media,
        EXISTS (SELECT 1 FROM mench.links m WHERE m.post_in = p.id AND m.type = ${T.mention} AND m.user_in = ${T.startUser} AND m.user_out IS NULL AND m.post_out IS NULL) AS starts
      FROM mench.posts p WHERE ${ALONE} ORDER BY p.id DESC LIMIT 30000`, [LIMITS, REPLIES])).map(r => {
        const s = r.stats || {}, n = k => N(s[k] || 0), acts = 3 * n(T.agree) + 4 * n(T.save) + 2 * n(T.reply), views = n(T.seen) + n(T.start) + n(T.cont);
        // how much, and how often among those who saw it (steadied, so one like on one view does not win)
        let worth = Math.log1p(acts) + Math.log1p(views) / 5 + 2 * (acts + 1) / (views + 20);
        if (r.media) worth *= 1.2; if (r.starts) worth *= 1.15; if (N(r.len) < 40 && !r.media) worth *= 0.7;
        return { id: N(r.id), by: N(r.creator), at: N(r.at), views, worth };
      }) });
    if (!feedPool.rows) feedPool = await (feedPool.reading || (feedPool.reading = readPool()));
    else if (Date.now() - feedPool.at > 120000 && !feedPool.reading) { feedPool.reading = readPool().then(p => { feedPool = p; }).catch(e => { feedPool.reading = null; console.error('[feed] ' + e.message); }); }
    const seed = /^\d{1,9}$/.test(arg('seed') || '') ? N(arg('seed')) : 1 + Math.floor(Math.random() * 999999998);
    const key = (me ? me.id : 0) + ':' + seed, at = Math.max(0, Math.min(2000, N(/^\d{1,5}$/.test(arg('before') || '') ? arg('before') : 0)));
    let order = (feedOrders.get(key) || {}).ids;
    if (!order || (!at && !arg('keep'))) {      // a reading asked for again (keep=) is given as it was
      // chance, the same for one post through one reading: a number from 0 to 1 out of the seed and the post
      const lot = id => { let h = (seed ^ Math.imul(id | 0, 2654435761)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
      const followed = new Set(follows), near = new Map(), liked = new Map(), proof = new Map(), seen = new Set(), fewer = new Set(), fewerBy = new Map(), tagged = new Set();
      if (me) {
        const [a, b, c, d, e, g] = await Promise.all([
          // the authors the people I follow follow
          follows.length ? q(`SELECT f2.user_in AS id, count(*) AS n FROM mench.links f2 WHERE f2.type = $1 AND f2.user_out = ANY($2) AND f2.post_in IS NULL AND f2.post_out IS NULL GROUP BY 1 ORDER BY 2 DESC LIMIT 500`, [social.TYPE.follow, follows.slice(0, 2000)]) : [],
          // the authors whose posts I liked, saved or walked
          q(`SELECT p.creator AS id, count(*) AS n FROM (SELECT coalesce(post_in, post_out) AS post FROM mench.links WHERE user_in = $1 AND user_out IS NULL AND type = ANY($2) ORDER BY id DESC LIMIT 2000) l JOIN mench.posts p ON p.id = l.post GROUP BY 1 ORDER BY 2 DESC LIMIT 500`, [me.id, [T.agree, T.save, T.start, T.cont]]),
          // the posts the people I follow liked or saved
          follows.length ? q(`SELECT coalesce(post_out, post_in) AS post, count(DISTINCT user_in) AS n FROM mench.links WHERE type = ANY($1) AND user_in = ANY($2) AND user_out IS NULL GROUP BY 1 ORDER BY 2 DESC LIMIT 3000`, [[T.agree, T.save, social.TYPE.repost || 0], follows.slice(0, 2000)]) : [],
          // what I have seen, liked or saved already
          q(`SELECT DISTINCT coalesce(post_in, post_out) AS post FROM (SELECT post_in, post_out FROM mench.links WHERE user_in = $1 AND user_out IS NULL AND type = ANY($2) ORDER BY id DESC LIMIT 6000) l`, [me.id, [T.seen, T.start, T.cont, T.agree, T.save]]),
          // what I asked to see fewer of: those posts go, and their authors count for less
          fewerType ? q(`SELECT l.post_out AS post, p.creator FROM mench.links l JOIN mench.posts p ON p.id = l.post_out WHERE l.type = $1 AND l.user_in = $2 AND l.user_out IS NULL AND l.post_in IS NULL ORDER BY l.id DESC LIMIT 2000`, [fewerType, me.id]) : [],
          // the posts that reference a hashtag I follow
          tags.length ? q(`SELECT DISTINCT post_in AS post FROM mench.links WHERE post_out = ANY($1) AND post_in IS NOT NULL AND post_in <> post_out LIMIT 5000`, [tags]) : []]);
        for (const r of a) near.set(N(r.id), Math.min(N(r.n), 10) * 0.6);
        for (const r of b) { near.set(N(r.id), (near.get(N(r.id)) || 0) + Math.min(N(r.n), 10) * 0.4); liked.set(N(r.id), N(r.n)); }
        for (const r of e) { fewer.add(N(r.post)); fewerBy.set(N(r.creator), (fewerBy.get(N(r.creator)) || 0) + 1); }
        for (const r of g) tagged.add(N(r.post));
        for (const r of c) proof.set(N(r.post), N(r.n));
        for (const r of d) seen.add(N(r.post));
      }
      const now = Date.now() / 1000, scored = [], fresh = [];
      for (const x of feedPool.rows) {
        if (hiddenFrom.has(x.by) || (me && x.by === me.id) || fewer.has(x.id)) continue;
        const age = Math.max(0, now - x.at) / 3600, newness = Math.pow(1 + age / 48, -1.1);
        let s = (0.4 + x.worth) * (0.15 + 0.85 * newness);
        if (followed.has(x.by)) s *= 2.2;
        if (tagged.has(x.id)) s *= 1.8;
        if (fewerBy.has(x.by)) s *= Math.max(0.15, Math.pow(0.45, fewerBy.get(x.by)));
        s *= 1 + Math.min(near.get(x.by) || 0, 10) / 10 * 0.8;
        s *= 1 + Math.min(proof.get(x.id) || 0, 5) * 0.25;
        const old = seen.has(x.id);
        if (old) s *= 0.12;
        s *= 0.8 + 0.4 * lot(x.id);
        // why it is here, the strongest reason first (Shervin, 8 December: each post in For You says why)
        const why = followed.has(x.by) ? 'follow' : tagged.has(x.id) ? 'tag' : proof.get(x.id) ? 'proof' : (liked.get(x.by) || 0) >= 2 ? 'liked' : near.has(x.by) ? 'near' : x.worth > 2.2 ? 'popular' : age < 48 ? 'new' : 'popular';
        scored.push({ id: x.id, by: x.by, s, why });
        if (!old && x.views < 5) fresh.push({ id: x.id, by: x.by, s: (0.2 + newness) * (0.5 + lot(x.id + 7)), why: 'fresh' });
      }
      scored.sort((p1, p2) => p2.s - p1.s || p2.id - p1.id); fresh.sort((p1, p2) => p2.s - p1.s || p2.id - p1.id);
      // best first among the best 800, an author just shown counting for less; every sixth place to one few have seen
      const best = scored.slice(0, 800), used = new Set(), lately = [];
      order = [];
      const whys = new Map(), give = x => { order.push(x.id); whys.set(x.id, x.why); used.add(x.id); lately.push(x.by); if (lately.length > 8) lately.shift(); };
      let f = 0;
      while (order.length < 400 && best.length) {
        if (order.length % 6 === 5) { while (f < fresh.length && (used.has(fresh[f].id) || lately.includes(fresh[f].by))) f++; if (f < fresh.length) { give(fresh[f++]); continue; } }
        let pick = -1, top = -1;
        for (let i = 0; i < best.length && i < 120; i++) { const x = best[i]; if (used.has(x.id)) continue; const v = x.s * Math.pow(0.55, lately.filter(b => b === x.by).length) * (lately[lately.length - 1] === x.by ? 0.3 : 1); if (v > top) { top = v; pick = i; } }
        if (pick < 0) break;
        give(best.splice(pick, 1)[0]);
        while (best.length && used.has(best[0].id)) best.shift();
      }
      if (feedOrders.size > 400) feedOrders.delete(feedOrders.keys().next().value);
      feedOrders.set(key, { at: Date.now(), ids: order, whys });
    }
    const whys = (feedOrders.get(key) || {}).whys || new Map();
    const ids = order.slice(at, at + PER);
    const rows = ids.length ? await q(`SELECT ${CARD} FROM mench.posts p WHERE p.id = ANY($2) AND ${OPEN.replace('$L', '$1')}`, [LIMITS, ids]) : [];
    const byId = new Map(rows.map(r => [N(r.id), r])), cards = await present(ids.map(id => byId.get(id)).filter(Boolean), { embeds: true });
    await whyOf(cards, whys, { me, site, follows, tags });
    if (me && fewerType) for (const c of cards) c.fewer = true;      // each carries Show fewer like this
    const mutedY = await mutedOf(mine0);
    return out({ posts: cards.filter(c => !isMuted(c, mutedY)), more: at + PER < order.length ? String(at + PER) : null, seed, fewer: !!me && !!fewerType });
  },
  // The ledger in numbers, laid out as the ledger lays it out: @stats lists its parts (the nodes, the links, the voided),
  // each part lists what it holds, and every name, cover and description shown is that user's own. Recounted only when
  // the pulse has moved.
  async stats() {
    const [last] = await q(`SELECT id, time FROM mench.chains ORDER BY id DESC LIMIT 1`);
    const key = last.id + '/' + await pulse();              // the newest chain, read this instant, and the pulse (which also moves with the caches)
    if (statsMemo.data && statsMemo.key === key && Date.now() - statsMemo.at < 600000) return statsMemo.data;
    // counting every chain takes a second, and nearly every reader finds that one was written since: the last count is given at
    // once while a new one is made, which the page asks for by itself a moment later (it asks again every few seconds)
    const last$ = statsMemo.data && Date.now() - statsMemo.at < 600000 ? statsMemo.data : null;
    if (!statsMemo.busy) statsMemo.busy = (async () => {
      typeTree = await pub.types(q);
      const [n] = await q(`SELECT (SELECT count(*) FROM mench.chains) AS chains, (SELECT count(*) FROM mench.chains WHERE voids IS NOT NULL) AS voided,
        (SELECT count(*) FROM mench.users) AS users, (SELECT count(*) FROM mench.posts) AS posts, (SELECT count(*) FROM mench.links) AS links`);
      // Everything is counted in chains, the ledger's own unit, so the parts add up to the total: the chains that write a user
      // or a post (each version of it), the chains that write a link (live or voided since), and the chains that void.
      const by = new Map((await q(`SELECT type, count(*) AS n FROM mench.chains GROUP BY type`)).map(r => [Number(r.type), Number(r.n)]));
      const userChains = by.get(LEDGER.users) || 0, postChains = by.get(LEDGER.posts) || 0, voidChains = by.get(pub.VOID) || 0;
      const allChains = [...by.values()].reduce((sum, c) => sum + c, 0);      // the same reading, so the three parts make the whole
      for (const id of [LEDGER.users, LEDGER.posts, pub.VOID]) by.delete(id);      // those three are counted as their own parts, never as a link type
      const kinds = typeTree.kinds.map(k => ({ key: k.key, id: k.id, handle: k.handle, name: k.name, cover: k.cover, about: k.about, count: k.types.reduce((sum, t) => sum + (by.get(t.id) || 0), 0),
        types: k.types.map(t => ({ id: t.id, handle: t.handle, name: t.name, group: t.group, mark: t.prefix === null ? '' : t.prefix + t.sign, icon: t.icon, about: t.about, count: by.get(t.id) || 0 })) }));
      const heads = new Map((await q(`SELECT id, handle, name, cover, bio FROM mench.users WHERE id = ANY($1)`, [[LEDGER.stats, LEDGER.chains, LEDGER.forms, LEDGER.groups]])).map(u => [Number(u.id), asWord(u)]));
      const ids = async id => (await under(id)).map(x => x.id);
      // under posts: its forms, each with the posts that mention it. Under users: its groups, each with the users placed under it,
      // or under any of its members where the ledger says to count a group that way.
      const forms = await under(LEDGER.forms), groups = await under(LEDGER.groups), through = new Set(await ids(LEDGER.byMembers));
      const mentionOf = await ids(LEDGER.mentionOf), placedBy = await ids(LEDGER.placedBy);
      const formCount = new Map((await q(`SELECT user_in, count(*) AS n FROM mench.links WHERE type = ANY($1) AND user_in = ANY($2) AND post_in IS NOT NULL GROUP BY 1`, [mentionOf, forms.map(f => f.id)])).map(r => [Number(r.user_in), Number(r.n)]));
      const groupRows = [];
      for (const g of groups) {
        const targets = through.has(g.id) ? await ids(g.id) : [g.id];
        const [c] = targets.length ? await q(`SELECT count(*) AS n FROM mench.links WHERE type = ANY($1) AND user_in = ANY($2) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [placedBy, targets]) : [{ n: 0 }];
        groupRows.push({ ...g, value: undefined, count: Number(c.n) });
      }
      const sections = [];
      for (const part of await under(LEDGER.stats)) {
        const sec = { id: part.id, handle: part.handle, name: part.name, cover: part.cover, about: part.about };
        if (part.id === LEDGER.nodes) {
          sec.is = 'nodes';
          sec.items = (await under(part.id)).filter(x => x.id === LEDGER.users || x.id === LEDGER.posts).map(x => x.id === LEDGER.users
            ? { id: x.id, handle: x.handle, name: x.name, cover: x.cover, about: x.about, is: 'users', count: userChains, live: Number(n.users), list: heads.get(LEDGER.groups) || null, rows: groupRows }
            : { id: x.id, handle: x.handle, name: x.name, cover: x.cover, about: x.about, is: 'posts', count: postChains, live: Number(n.posts), list: heads.get(LEDGER.forms) || null, rows: forms.map(f => ({ ...f, value: undefined, count: formCount.get(f.id) || 0 })) });
          sec.count = sec.items.reduce((sum, x) => sum + x.count, 0);
        } else if (part.id === LEDGER.links) {
          sec.is = 'links';
          sec.kinds = (await under(part.id)).map(x => x.id).filter(id => kinds.some(k => k.id === id));
          // every other chain writes a link. Counted from the same reading as the kinds, so the parts add up to it exactly even
          // while chains are being written (read apart, a link written in between came out as one of no kind)
          sec.count = [...by.values()].reduce((sum, c) => sum + c, 0);
          sec.live = Number(n.links);
          // Every link type is to sit under one of the four kinds (Shervin, 10 December): a link chain of a type no kind lists
          // is named here, type by type, so the one to place is plain to see, and the server log says it too
          const listed = new Set(kinds.flatMap(k => k.types.map(t => t.id))), loose = [...by].filter(([id, c]) => c > 0 && !listed.has(id));
          if (loose.length) {
            sec.other = loose.reduce((sum, x) => sum + x[1], 0);
            const who = new Map((loose.length ? await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1)`, [loose.map(x => x[0])]) : []).map(u => [Number(u.id), u]));
            sec.unlisted = loose.sort((a, b) => b[1] - a[1]).map(([id, c]) => { const u = who.get(id); return { id, handle: u ? u.handle : '', name: u ? u.name || u.handle : '', cover: u ? u.cover : '', count: c }; });
            const said = sec.unlisted.map(t => (t.handle ? '@' + t.handle : 'type ' + t.id) + ' ' + t.count).join(', ');
            if (said !== statsLoose) { statsLoose = said; console.warn('[stats] link chains of a type no kind lists: ' + said); }
          }
        } else if (part.id === LEDGER.voided) { sec.is = 'voided'; sec.count = voidChains; }
        else sec.is = '';                                        // a part this code does not know how to count is still named
        sections.push(sec);
      }
      const { statsEvery } = await legend();
      statsMemo = { key, at: Date.now(), busy: null,
        data: { app: heads.get(LEDGER.stats) || null, total: heads.get(LEDGER.chains) || null, every: statsEvery, sections,
          chains: allChains, voided: Number(n.voided), users: Number(n.users), posts: Number(n.posts), links: Number(n.links), last: { id: String(last.id), time: last.time }, kinds } };
      return statsMemo.data;
    })().catch(e => { statsMemo.busy = null; throw e; });
    if (last$) { statsMemo.busy.catch(e => console.error('[stats] not counted again: ' + quiet(e))); return last$; }
    return statsMemo.busy;
  },
  // A profile, laid out by the ledger's own user menu (@SourceMenu): its entries, in its order, under their own names.
  // What each entry lists is what the earlier platform listed under it:
  //   @posts       the posts this user wrote                      @users       the users this user created
  //   @Ideas       the links between posts this user made         @Followings  the users this one is under
  //   @Mentions    the posts that reference this user             @Followers   the users under this one
  //   @Views       what this user did on posts, and what          @Follows     the links this user made between
  //                was sent to or by them                                      two other users
  // An entry with nothing in it is not offered. Visitors see the posts and the mentions that are open to everyone; the
  // member themselves, and the members in ADMINS, see every entry. The entry that opens first is the ledger's to say
  // (@SourceLoadingOrder), then the first that holds something. `tab` is an entry's handle.
  async user(site, handle, me, tab, before, only) {
    // A user's id in place of its handle (/@43017): it leads to the user's own address (Shervin, 15 December 2026,
    // 11:46 am). A handle always holds a letter, so a number is never one.
    // The id of a user since merged into another leads to that one, as the handles it had do (merge.js; seen on
    // 16 December 2026, when /@5708891 answered "Not found" a minute after its user was merged into @MuseEmber11).
    if (/^\d{1,18}$/.test(String(handle))) {
      let [byId] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [handle]);
      if (!byId) { const into = (await merging.mergedInto([Number(handle)]).catch(() => new Map())).get(Number(handle)); if (into) [byId] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [into]); }
      return byId ? { moved: byId.handle } : null;
    }
    const [u] = await q(`SELECT id, handle, name, cover, bio, creator FROM mench.users WHERE lower(handle) = lower($1)`, [handle]);
    if (!u) { const now = await formerly('@', handle); return now ? { moved: now } : null; }      // a handle it had before: the page goes on to the one it has now
    if (/^(https?:\/)?\//.test(u.cover || '') && await fileShut(u.id, me)) return null;      // a photo or a video of a note this reader may not open
    typeTree = await pub.types(q);
    const own = !!me && me.id === Number(u.id), admin = !!me && isAdmin(me), every = own || admin, mine = me ? me.id : 0;
    const set = await legend(), PER = set.perPage, K = pub.KIND, kindTypes = key => typeTree.kinds.find(k => k.key === key).types.map(t => t.id), HIDE = await hiddenTypes();
    const listed = async id => (await under(id)).map(x => x.id).filter(t => t !== social.TYPE.seenUser && t !== social.TYPE.listedUser);      // an impression is not a place under a user: View User and List User links stay out of who is above and under
    const IS_OPEN = OPEN.replace('$L', '$3'), SEEN = admin ? '$3::bigint[] IS NOT NULL' : `(${IS_OPEN} OR p.creator = ${Number(mine)} OR ${GRANTED('p', mine)})`, ALL = '$2::bigint[] IS NOT NULL AND $3::bigint[] IS NOT NULL';
    const FILES = a => every ? 'TRUE' : FILE_SEEN(a, mine);      // a list leaves out the files its reader may not see
    // a link is read only where the reader can open the posts on its ends: a post with a limit keeps its links to itself
    const MAY_POST = col => every ? 'TRUE' : `(${col} IS NULL OR EXISTS (SELECT 1 FROM mench.posts p WHERE p.id = ${col} AND ${SEEN}))`;
    // what the code knows how to list: who may see it, what it is made of ($1 the user, $2 the entry's types, $3 the types that limit a post), and its order
    const KNOWN = {
      [LEDGER.posts]: { open: true, shape: 'posts', from: `mench.posts p WHERE p.creator = $1 AND $2::bigint[] IS NOT NULL AND ${SEEN}`, at: 'p.id' },
      [K.ideas]: { shape: 'ideas', types: () => kindTypes('ideas'), from: `mench.links l WHERE l.creator = $1 AND l.type = ANY($2) AND l.post_in IS NOT NULL AND l.post_out IS NOT NULL AND $3::bigint[] IS NOT NULL AND ${MAY_POST('l.post_in')} AND ${MAY_POST('l.post_out')}`, at: 'l.id' },
      [K.mentions]: { open: true, shape: 'mentions', types: () => kindTypes('mentions'), from: `mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.user_in = $1 AND l.type = ANY($2) AND l.user_out IS NULL AND ${every ? '$3::bigint[] IS NOT NULL' : SEEN}`, at: 'l.id' },
      [K.views]: { shape: 'views', types: () => kindTypes('views'), from: `mench.links l WHERE (l.creator = $1 OR l.user_in = $1 OR l.user_out = $1) AND l.type = ANY($2) AND $3::bigint[] IS NOT NULL AND ${MAY_POST('l.post_in')} AND ${MAY_POST('l.post_out')}`, at: 'l.id' },
      [LEDGER.users]: { shape: 'users', from: `mench.users x WHERE x.creator = $1 AND x.id <> $1 AND ${ALL} AND ${FILES('x')}`, at: 'x.id' },
      [LEDGER.followings]: { shape: 'up', some: [social.TYPE.follow], types: () => listed(LEDGER.followings), from: `mench.links l JOIN mench.users o ON o.id = l.user_in WHERE l.user_out = $1 AND l.type = ANY($2) AND $3::bigint[] IS NOT NULL`, byNum: true },
      [LEDGER.followers]: { shape: 'down', some: [social.TYPE.follow], types: () => listed(LEDGER.followers), from: `mench.links l JOIN mench.users o ON o.id = l.user_out WHERE l.user_in = $1 AND l.type = ANY($2) AND $3::bigint[] IS NOT NULL AND ${FILES('o')}`, byNum: true },
      [K.follows]: { shape: 'between', types: () => kindTypes('follows'), from: `mench.links l JOIN mench.users o ON o.id = l.user_out JOIN mench.users i ON i.id = l.user_in WHERE l.creator = $1 AND l.type = ANY($2) AND l.user_in <> $1 AND l.user_out <> $1 AND $3::bigint[] IS NOT NULL AND ${FILES('o')}`, at: 'l.id' } };
    // Every entry is open to everyone, with the types the ledger hides (@HiddenTransaction) left out: the member and
    // administrators read those too. A value on a link stays the member's and administrators', since it may be personal.
    // (the users a list is made of are joined before a page is cut from it, so a link whose user is gone neither shortens a page nor ends the list early)
    // `some`: the types of an entry that everyone may see (who follows whom). The rest of it, and every value, is the member's and administrators'.
    // a copy of each entry for this request (Shervin, 8 December: his own posts vanished from his profile now and then). The
    // list is shared by every request; written onto directly, a profile read at the same moment as another (crawlers read
    // them all day) could have its entries' user and types replaced by the other's, and be given that user's empty list.
    const menu = (await under(LEDGER.userMenu)).filter(e => KNOWN[e.id]).map(e => ({ ...e }));
    for (const e of menu) { const k = KNOWN[e.id]; e.types = k.types ? await k.types() : []; e.hidden = e.types.filter(t => HIDE.has(t)); if (!every) e.types = e.types.filter(t => !HIDE.has(t)); e.args = [u.id, e.types, LIMITS]; }
    const paging = /^(o?\d{1,18})$/.test(before || '');
    // how many each entry holds, remembered for a minute (and dropped when the ledger changes)
    const memoKey = u.id + (admin ? 'a' : own ? 'o' : 'v' + (mine || ''));      // (each reader's own: how many there are that this one may open)
    let counts = (profileCounts.get(memoKey) || {}).counts;
    if (!counts || Date.now() - profileCounts.get(memoKey).at > 60000) {
      counts = {};
      // four at a time: a profile is counted in the time of its slowest few entries, not of all of them one after another
      const todo = menu.slice(), counting = async () => { for (let e; (e = todo.shift());) counts[e.id] = Number((await q(`SELECT count(*) AS n FROM ${KNOWN[e.id].from}`, e.args))[0].n); };
      await Promise.all([counting(), counting(), counting(), counting()]);
      if (profileCounts.size > 500) profileCounts.clear();
      profileCounts.set(memoKey, { at: Date.now(), counts });
    }
    // An entry with nothing in it is not offered. The ledger names the ones to offer all the same (@ShowEvenifEmpty); here that
    // holds for an administrator, who can add to them.
    const evenEmpty = admin ? (await under(LEDGER.evenEmpty)).map(x => x.id) : [];
    const tabs = menu.filter(e => counts[e.id] > 0 || evenEmpty.includes(e.id)).map(e => ({ key: e.handle, id: e.id, name: e.name, cover: e.cover, about: e.about, count: counts[e.id],
      closed: every && e.types.length > 0 && e.hidden.length === e.types.length, partly: every && e.hidden.length > 0 && e.hidden.length < e.types.length }));      // closed: all of it is hidden from others; partly: others see all but the hidden types
    if (tab === COUNTS_ONLY) return { tabs };                                       // a glance: the entries and how many each holds, nothing more
    // old addresses still lead somewhere: ?tab=following, ?tab=activity and the rest name the entry they became
    const OLD = { first: LEDGER.posts, all: LEDGER.posts, mentions: K.mentions, activity: K.views, following: LEDGER.followings, followers: LEDGER.followers };
    const asked = String(tab || '').toLowerCase(), isAsked = t => t.key.toLowerCase() === asked || t.id === OLD[asked];
    const order = (await under(LEDGER.userOrder)).map(x => x.id);
    const first = order.map(id => tabs.find(t => t.id === id && t.count > 0)).find(Boolean) || tabs.find(t => t.count > 0) || tabs[0] || null;
    const now = tabs.find(isAsked) || (paging ? menu.map(e => ({ key: e.handle, id: e.id })).find(isAsked) : null) || first;
    const out = { id: Number(u.id), handle: u.handle, name: u.name, cover: u.cover || '', bio: u.bio || '', own, admin, tab: now ? now.key : '', first: first ? first.key : '', tabs, shape: '', posts: [], rows: [], more: null, only: null };
    if (!paging) {                                                                    // what the page shows beside the list, asked all at once
      const [contact, files, aiState, around, website, lv, isPms, people] = await Promise.all([
        own ? ownContact(Number(u.id)) : null,                                        // opened for the member themselves, never for anyone else
        filesAmong([Number(u.id)]),                                                   // a user that stands for a photo or a video shows it
        ai.stateOf(me, u.id),                                                         // an AI app: whether this member is connected to it. Never the key
        social.around(me, u.id),
        websiteOf(Number(u.id)).catch(() => ''),                                      // a website it has proven is its own
        mine ? linkValues.any(me, u).catch(() => false) : false,                      // Mass Edit Links: this member may change the user and a post that references it
        mine ? pms.isPms(Number(u.id)).catch(() => false) : false,                    // a PMS: its page lists the member's connections to it, asked only there
        realPeople([u.id]).catch(() => null)]);                                       // a person: their points are asked for once the page is drawn
      if (own) out.contact = contact;
      out.made = !!mine && Number(u.creator) === mine && !own;                        // the reader wrote this user (a photo they sent): they are offered to remove it
      if (out.made) out.runs = (await tasks.ownsWorkspace(me, u).catch(() => false)) || undefined;      // a team or a site they made: they are offered to edit it too, as the server lets them (manage.js, `owns`; 22 December 2026)
      out.file = files.get(Number(u.id)) || null;
      if (aiState) out.ai = aiState;
      out.social = around;
      if (people && people.human.has(Number(u.id))) out.person = true;
      out.website = website || undefined;
      if (mine) out.linkValues = lv || undefined;
      if (isPms) out.pms = true;
    }
    if (!paging && mine && (admin || own || Number(u.creator) === mine)) { const n = counts[LEDGER.followers] || 0; if (n > 1 && n <= ORDER_MOST) out.sortable = n; }      // who follows it can be put in order by hand                         // how many follow and are followed, and what this reader has pressed
    if (!now) return out;
    const k = KNOWN[now.id], e = menu.find(x => x.id === now.id);
    out.shape = k.shape;
    // an administrator can add to the users above and under this one: which side this list is, and the types a link there may have
    if (admin && !paging && (k.shape === 'up' || k.shape === 'down')) out.adds = { side: k.shape === 'up' ? 'above' : 'under', of: Number(u.id), types: e.types.map(id => ({ id, ...(viaOf(id) || { name: '' }) })).filter(t => t.name) };
    // the totals by type (the chips above the list): asked now, beside the page of the list, and read at the end
    const typesAsk = !paging && e.types.length ? q(`SELECT l.type, count(*) AS n FROM ${k.from} GROUP BY 1 ORDER BY (l.type = ${k.shape === 'views' ? T.start : 0}) DESC, 2 DESC`, e.args).catch(err => err) : null;
    const startFirst = k.shape === 'views' && !paging && only !== 'all' && e.types.includes(T.start) && (await q(`SELECT 1 FROM ${k.from} AND l.type = ${T.start} LIMIT 1`, e.args)).length > 0;      // views open on Start when there are any
    const pick = /^\d{1,18}$/.test(only || '') && e.types.includes(Number(only)) ? Number(only) : startFirst ? T.start : null;
    out.only = pick;
    // a page of a list: by id, newest first, going on from the last one shown; a list the ledger keeps in its own order goes on by position
    const skip = k.byNum && /^o\d+$/.test(before || '') ? Number(String(before).slice(1)) : 0;
    const cut = (pick ? ` AND l.type = ${pick}` : '') + (!k.byNum && /^\d+$/.test(before || '') ? ` AND ${k.at} < ${before}` : '');
    const ORDER = k.byNum ? `ORDER BY ${ledgerOrder.UNDER('l')} LIMIT ${PER + 1} OFFSET ${skip}` : `ORDER BY ${k.at} DESC LIMIT ${PER + 1}`;      // sorted by hand (1, 2, 3 ...), else the newest first
    const page = (rows, id) => { out.more = rows.length > PER ? (k.byNum ? 'o' + (skip + PER) : String(rows[PER - 1][id])) : null; return rows.slice(0, PER); };
    await privateFields();
    const TIME = `(SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS time`, shown = r => hiddenValue(r) || NOISE.test(r.value || '') ? '' : (answersOf.unpack(r.value) ? answersOf.plain(r.value) : String(r.value || '')).slice(0, 400);
    const opens = await valueOpener(me), plainOf = r => NOISE.test(r.value || '') ? '' : (answersOf.unpack(r.value) ? answersOf.plain(r.value) : String(r.value || '')).slice(0, 400);
    // a private value this reader may read is shown, marked private; one they may not is said to be there, and kept back
    const valueOf = r => { const priv = !!r.value && hiddenValue(r), may = priv && opens(r);
      return may ? { value: plainOf(r), private: true } : { hidden: every && priv || undefined, value: every ? shown(r) : '' }; };
    const typeOf = r => viaOf(r.type) || { name: '' };
    if (k.shape === 'posts') {
      out.posts = await present(page(await q(`SELECT ${CARD}, (${IS_OPEN}) AS open FROM ${k.from}${cut} ${ORDER}`, e.args), 'id'), { embeds: true });
    } else if (k.shape === 'mentions') {
      out.posts = await present(page(await q(`SELECT ${CARD}, (${IS_OPEN}) AS open, ${GRANTED('p', mine)} AS granted, l.id AS link, l.type AS via, l.value AS said FROM ${k.from}${cut} ${ORDER}`, e.args), 'link'), { embeds: true });
      // a post this reader may not open is listed, since the link is theirs, but its words are kept back
      if (!admin) out.posts = out.posts.map(c => c.limited && !c.granted && c.author.id !== mine ? { ...c, title: '', text: '', known: [], files: [], locked: true, said: undefined, hidden: undefined } : c);
      out.posts = out.posts.map(c => ({ ...c, of: u.handle }));                         // whose link it is: the value on it is changed from this row
    } else if (k.shape === 'users') {
      out.rows = page(await q(`SELECT x.id, x.id AS uid, x.handle, x.name, x.cover, (SELECT c.time FROM mench.chains c WHERE c.id = x.id) AS time FROM ${k.from}${cut} ${ORDER}`, e.args), 'id')
        .map(r => ({ id: String(r.id), uid: Number(r.uid), time: r.time, handle: r.handle, name: r.name || '', cover: r.cover || '' }));
    } else if (k.shape === 'ideas') {
      const rows = await q(`SELECT l.id, l.type, ${TIME}, a.hashtag AS from_tag, b.hashtag, ${TITLE('b.body')} AS title, ${admin ? 'true' : `(b.id IS NULL OR ${IS_OPEN.replace('p.id', 'b.id')} OR b.creator = ${Number(mine)})`} AS may
        FROM (SELECT l.* FROM ${k.from}${cut} ${ORDER}) l LEFT JOIN mench.posts a ON a.id = l.post_in LEFT JOIN mench.posts b ON b.id = l.post_out ORDER BY l.id DESC`, e.args);
      const names = await lookup(rows.filter(r => r.may).map(r => r.title));
      out.rows = page(rows, 'id').map(r => ({ id: String(r.id), type: typeOf(r), time: r.time, hashtag: r.hashtag || '', title: r.may ? named(r.title, names) : '', locked: !r.may || undefined, from: r.from_tag || '' }));
    } else if (k.shape === 'views') {
      const rows = await q(`SELECT l.id, l.type, l.user_in, l.value, ${TIME}, p.hashtag, ${TITLE('p.body')} AS title, x.hashtag AS chose, o.handle AS other
        FROM (SELECT l.* FROM ${k.from}${cut} ${ORDER}) l LEFT JOIN mench.posts p ON p.id = coalesce(l.post_in, l.post_out)
        LEFT JOIN mench.posts x ON x.id = l.post_out AND l.post_in IS NOT NULL LEFT JOIN mench.users o ON o.id = CASE WHEN l.user_out = $1 THEN l.user_in ELSE l.user_out END AND o.id <> $1 ORDER BY l.id DESC`, e.args);
      const names = await lookup(rows.map(r => r.title));
      out.rows = page(rows, 'id').map(r => ({ id: String(r.id), type: typeOf(r), time: r.time, hashtag: r.hashtag || '', title: named(r.title, names), chose: r.chose || '', other: r.other || '', hidden: every && !!r.value && hiddenValue(r) || undefined, value: every ? shown(r) : '' }));
    } else if (k.shape === 'between') {
      const rows = await q(`SELECT l.id, l.type, l.user_in, l.user_out, l.creator, l.value, ${TIME}, o.id AS uid, o.handle, o.name, o.cover, (SELECT x.creator FROM mench.users x WHERE x.id = l.user_out) AS made, i.handle AS above FROM ${k.from}${cut} ${ORDER}`, e.args);
      out.rows = page(rows, 'id').map(r => ({ id: String(r.id), uid: Number(r.uid), type: typeOf(r), time: r.time, handle: r.handle, name: r.name || '', cover: r.cover || '', other: r.above, ...valueOf(r) }));
    } else {                                                                         // up, down: the users above this one, the users under it
      // the time a follow began: a link written again to put it in order keeps the time of the first one
      const SINCE = `(SELECT c.time FROM mench.chains c WHERE c.id = (SELECT min(f.id) FROM mench.chains f WHERE f.type = l.type AND f.user_in = l.user_in AND f.user_out = l.user_out AND f.post_in IS NULL AND f.post_out IS NULL)) AS time`;
      const rows = await q(`SELECT l.id, l.type, l.user_in, l.user_out, l.creator, l.value, l.num, ${SINCE}, o.id AS uid, o.handle, o.name, o.cover, (SELECT x.creator FROM mench.users x WHERE x.id = l.user_out) AS made FROM ${k.from}${cut} ${ORDER}`, e.args);
      out.rows = page(rows, 'id').map(r => ({ id: String(r.id), uid: Number(r.uid), type: typeOf(r), time: r.time, handle: r.handle, name: r.name || '', cover: r.cover || '', ...valueOf(r) }));
    }
    if (['users', 'up', 'down', 'between'].includes(k.shape)) {
      // what a connection brought in is listed by what it is called (a listing's title, a guest's name) for a reader who may read it
      const objs = out.rows.filter(r => IMPORTED.test(r.handle)).map(r => ({ id: r.uid, handle: r.handle })), uids = out.rows.map(r => r.uid);
      const [, cs, people] = await Promise.all([objs.length ? importedNames(objs, me, admin).catch(() => {}) : null, countsOf(uids, admin), realPeople(uids, mine)]);
      if (objs.length) { const t = new Map(objs.filter(o => o.title).map(o => [o.id, o.title])); out.rows = out.rows.map(r => t.has(r.uid) ? { ...r, name: t.get(r.uid) } : r); }
      // a real person the reader does not follow yet is offered to be followed right in the list (Shervin, 9 December)
      out.rows = out.rows.map(r => ({ ...r, counts: cs.get(r.uid), human: people.human.has(r.uid) || undefined, followed: people.followed.has(r.uid) || undefined }));
    }
    if (typesAsk) { const rows = await typesAsk; if (rows instanceof Error) throw rows; out.types = rows.map(r => ({ id: Number(r.type), ...(viaOf(r.type) || { name: '' }), count: Number(r.n) })); }
    return out;
  },
  // What the About page reads. Its words are in the app; every number, every name of a kind or a type, the newest chains
  // and the example it offers come from the ledger, so the page describes the ledger as it stands. Remembered until the
  // pulse moves, a minute at the most.
  // What the guide to searching says besides its own words (Shervin, 10 December, 4:18 pm: Search opens at once): the
  // names of the marks that narrow a search, as the ledger names them, and a post of this site to try them on. Nothing
  // is counted for it, so it is light: until then the guide read the stats and About, which count the whole ledger.
  async searchGuide(site) {
    const t = await pub.types(q), marks = {};
    for (const k of t.kinds) for (const x of k.types) { const m = x.prefix === null ? '' : x.prefix + x.sign; if (m) marks[m] = x.name; }
    let post = '';
    try { const lead = (await homeFeed(site)).posts.find(p => p.counts.next > 0 && !p.limited); if (lead) post = lead.hashtag; } catch (e) { console.error('[search] ' + e.message); }
    return { ok: true, marks, post };
  },
  async about(site) {
    const key = site.id + '/' + await pulse();
    if (aboutMemo.data && aboutMemo.key === key && Date.now() - aboutMemo.at < 60000) return aboutMemo.data;
    const s = await api.stats();
    const tail = await q(`SELECT id, time FROM mench.chains ORDER BY id DESC LIMIT 3`);        // the three newest chains, to show
    const { apps } = await api.apps(site, null);
    // a sequence to try: the first open post on this site's home that leads somewhere
    let example = null;
    try {
      const lead = (await homeFeed(site)).posts.find(p => p.counts.next > 0 && !p.limited);
      if (lead) example = { id: Number(lead.id), hashtag: lead.hashtag, title: lead.title, posts: Number((await q(REACH, [lead.id, T.next]))[0].n) };
    } catch (e) { console.error('[about] ' + e.message); }
    const data = { chains: s.chains, users: s.users, posts: s.posts, links: s.links, voided: s.voided, last: s.last,
      tail: tail.reverse().map(r => ({ id: String(r.id), time: r.time })),
      kinds: s.kinds.map(k => ({ key: k.key, handle: k.handle, name: k.name, about: k.about, count: k.count, types: k.types.map(t => ({ handle: t.handle, name: t.name, mark: t.mark, about: t.about, count: t.count })) })),
      sites: (await loadSites()).length, apps: apps.length, example, works: WORKS.map(say => say()), soon: SOON.map(say => say()) };
    // what the newer parts of the page are about, each as the ledger holds it today
    try {
      const bots = await ai.apps(), [home] = await q(`SELECT handle, name FROM mench.users WHERE id = $1`, [ai.AI_APPS]);
      data.ai = { handle: home ? home.handle : '', name: home ? home.name : '', took: await ai.totals(), apps: [] };
      for (const a of bots) { const vs = a.service ? await ai.versions(a) : []; data.ai.apps.push({ handle: a.handle, name: a.name, answers: !!a.service, all: !!a.all, every: !!a.every, auto: !!a.auto, dflt: !!a.dflt, batch: !!a.batch, team: !!a.team, flow: !!a.flow, sandbox: !!a.sandbox, beside: !!a.beside || undefined, rank: !!a.rank || undefined, makes: a.makes || undefined, versions: vs.length, newest: vs[0] ? { handle: vs[0].handle, name: vs[0].name } : null, second: vs[1] ? { handle: vs[1].handle, name: vs[1].name } : null }); }
      const every = s.kinds.flatMap(k => k.types.map(t => ({ ...t, kind: k.key })));
      data.limits = every.filter(t => LIMITS.includes(t.id)).map(t => ({ handle: t.handle, name: t.name, mark: t.mark, about: t.about, count: t.count, on: t.kind === 'ideas' ? 'post' : 'user' }));
      const g = every.find(t => t.id === GRANT); data.grant = g ? { handle: g.handle, name: g.name, mark: g.mark, count: g.count } : null;
      const tongues = await pub.languages(q), [lu] = await q(`SELECT handle, name FROM mench.users WHERE id = $1`, [pub.LANGUAGES]);
      const used = tongues.ids.size ? await q(`SELECT l.user_in AS id, count(DISTINCT l.post_in)::int AS n FROM mench.links l WHERE l.user_in = ANY($1) AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL GROUP BY 1 ORDER BY 2 DESC LIMIT 6`, [[...tongues.ids]]) : [];
      data.languages = { handle: lu ? lu.handle : '', name: lu ? lu.name : '', count: tongues.ids.size, used: used.map(r => ({ ...tongues.byId.get(Number(r.id)), posts: r.n })).filter(x => x.handle).map(({ id, ...x }) => x) };
    } catch (e) { console.error('[about] ' + e.message); }
    // the users that hold the logic together, each with how many users it lists and how many posts reference it
    try {
      const ids = await born.idsOf(q, KEY_USERS.flatMap(([, hs]) => hs)), list = Object.values(ids);
      const rows = list.length ? await q(`SELECT u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\n', 1) AS about,
          (SELECT count(*) FROM mench.links l WHERE l.user_in = u.id AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL AND l.user_out IS NOT NULL)::int AS holds,
          (SELECT count(DISTINCT l.post_in) FROM mench.links l WHERE l.user_in = u.id AND l.post_in IS NOT NULL)::int AS posts
        FROM mench.users u WHERE u.id = ANY($1)`, [list, pub.INCLUDE]) : [];
      const byId = new Map(rows.map(r => [Number(r.id), r]));
      data.keys = KEY_USERS.map(([group, hs]) => ({ group, users: hs.map(h => byId.get(ids[h])).filter(Boolean).map(r => ({ born: Object.keys(ids).find(k => ids[k] === Number(r.id)), handle: r.handle, name: r.name || r.handle, cover: r.cover, about: r.about, holds: r.holds, posts: r.posts })) }));
    } catch (e) { console.error('[about] ' + e.message); }
    // context management: the stages and their features, as the ledger lists them, and which are still being built
    try { data.context = await contextMap.read(); } catch (e) { console.error('[about] ' + e.message); }
    // What the parts of About that are written once say (apps/3895523.js, guide; Shervin, 15 December 2026, 11:57 am):
    // the apps this site opens to everyone, each in its own user's words; the groups of connectors with how many apps each
    // holds; how many texts the site writes; and the users those parts name, found by the handles they were born with, so
    // the page says the handle and the name each has today.
    try {
      data.appList = apps.map(x => ({ id: x.id, handle: x.handle, name: x.name, about: x.about, href: x.href, cover: x.cover }));
      const BORN_NAMED = ['apps', 'Points', 'Words', 'NewNoteMenu', 'todo', 'tasks', 'Loops', 'EmailAnswer', 'SuperpowerOfIdeation', 'MyData', 'PMSImporter', 'ConnectorGroups', 'CustomAgents', 'KnowledgeSources', 'Distill', 'ModelArena', 'AIReview', 'AIConsensus', 'ShareResults', 'ContextStore', 'ContextServer', 'OffTheRecord', 'SendPreview', 'AIConnectionsLine', 'Context', 'ChromeExtension', 'NewSource', 'Domains'];
      const ids = await born.idsOf(q, BORN_NAMED), byId = new Map((await q(`SELECT id, handle, name FROM mench.users WHERE id = ANY($1::bigint[])`, [Object.values(ids)])).map(u => [Number(u.id), u]));
      data.named = Object.fromEntries(Object.entries(ids).filter(([, id]) => byId.has(Number(id))).map(([was, id]) => [was, { handle: byId.get(Number(id)).handle, name: byId.get(Number(id)).name || byId.get(Number(id)).handle }]));
      data.connectorGroups = !ids.connectorgroups ? [] : (await q(`SELECT g.handle, g.name, (SELECT count(*) FROM mench.links x WHERE x.user_in = g.id AND x.type = ${pub.INCLUDE} AND x.post_in IS NULL AND x.post_out IS NULL) AS apps
        FROM mench.links l JOIN mench.users g ON g.id = l.user_out WHERE l.user_in = $1 AND l.type = ${pub.INCLUDE} AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY ${ledgerOrder.UNDER('l')}`, [ids.connectorgroups]))
        .map(g => ({ handle: g.handle, name: g.name || g.handle, apps: Number(g.apps) })).filter(g => g.apps > 0);
      data.words = SAYS.want ? { texts: SAYS.want.words.length, lists: SAYS.want.lists.length } : null;
      data.guide = aboutPage.guide(data, site);
    } catch (e) { console.error('[about] ' + e.message); }
    aboutMemo = { key, at: Date.now(), data };
    return data;
  },
  // The apps of the old platform, read from the ledger (the users under @apps), each with where it stands here.
  // Members see the ones that are live. The members in ADMINS see all of them: it is the list of what is left to bring over.
  async apps(site, me) {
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
    // Apps and connectors are apart (Shervin, 12 December 2026, 12:04 pm: "any kind of app that must be connected externally,
    // we would label that as a connector ... Let's keep it that way moving forward"). An app that needs a connection to
    // something outside Mench is a connector, and is in Connectors alone, not in the App Store: an AI app that speaks to an
    // outside service (ChatGPT, Claude, Gemini AI, Grok: Connectors lists them under AI Models), and any app placed in one of
    // Connectors' groups. What works on Mench itself (stats, sheets, messages, All AI Agents, which asks the member's own
    // connections) stays an app. Its page and its place on the ledger are as they were.
    const connector = r => r.connector === true || !!(talks.get(Number(r.id)) || {}).service;
    const fid = await born.idOf(q, 'FeaturedApps'), featured = new Map(fid ? (await q(`SELECT user_out FROM mench.links WHERE user_in = $1 AND type = $2 AND post_in IS NULL AND post_out IS NULL ORDER BY ${ledgerOrder.UNDER('')}`, [fid, pub.INCLUDE])).map((x, i) => [Number(x.user_out), i + 1]) : []);
    // an app with a page of its own opens that page, an AI app among them (All AI Agents asks for no post: Shervin, 8 December)
    const connectors = new Set(rows.filter(connector).map(r => Number(r.id)));
    const apps = rows.map(r => { const bot = talks.get(Number(r.id)), own = APP_STATE[r.born], paged = !!own && own[0] === 'live' && own[1] === 'self',
        st = paged ? own : bot && (bot.service || bot.all || bot.every || bot.makes) ? ['live', '', () => Sx('SayFollowItAndConnectYourOwnKeyItAnswersThePost0kc8', "Follow it and connect your own key: it answers the posts where you reference it")] : own || ['waiting', '', WAIT.new], power = (r.powers || [])[0] || '', powerBorn = (r.powerborn || [])[0] || '';      // the superpower it needs, by the name the ledger gives it today (and the handle it was born with)
      const to = st[1] === 'self' ? r.handle : String(st[1] || '').startsWith('@') ? (rows.find(x => x.born === st[1].slice(1).toLowerCase()) || {}).handle : '';      // a page's address is the handle of its app, as the ledger spells it today
      return { id: Number(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about, status: st[0], href: st[1] === '/' ? '/' : to ? '/' + to.toLowerCase() : bot && st[0] === 'live' ? '/@' + r.handle : '', note: st[2] ? st[2]() : '', power, powerBorn, ai: !!bot || undefined,
        hidden: r.groups.some(g => /^hiddenapps?$/.test(g)), featured: featured.get(Number(r.id)) || 0, scheduled: r.groups.includes('cronjobs'),      // featured: its place on @FeaturedApps, from 1
        inputs: INPUTS[(r.ids || []).map(Number).find(id => INPUTS[id] !== undefined)] || '',
        // where the app opens once it has what it asks for: an address with {post} or {user} in it, or what the page does with them
        open: st[0] !== 'live' || paged ? '' : bot ? 'ask:{post}' : APP_OPEN[r.born] || '' }; })
      .map(a => ({ ...a, inputs: a.open ? ['post', 'user'].filter(k => a.open.includes('{' + k + '}')).join(' ') : a.href ? '' : a.inputs }));      // what it is asked before it opens; an app that opens at its own address asks for nothing
    const real = apps.filter(a => a.status !== 'word' && !connectors.has(a.id)).map(({ powerBorn, ...a }) => ({ ...a, held: powerBorn === 'superpowerofideation' }));
    // An app under a superpower is an administrator's, but for the one superpower a member can hold today: Ideation, which
    // makes users (Shervin, 12 December), so New User is in the App Store of a member who holds it
    const ideation = !admin && !!me && real.some(a => a.held && a.power) ? await holds(me.id, 'SuperpowerOfIdeation').catch(() => false) : false;
    return { admin, apps: (admin ? real : real.filter(a => a.status === 'live' && (a.href || a.open) && !a.hidden && (!a.power || (ideation && a.held)))).map(({ held, ...a }) => a) };
  },
  // A look behind one of the numbers on a card or a row: the first eight of what it counts, with where the whole list is.
  // Each list keeps the rule of its full page: replies, followers, followings and a user's posts are for everyone;
  // who liked, saved or viewed a post is for its author and administrators, so anyone else is told the number alone.
  // What on Mench bears on a post, for an AI that answers it: the users and posts the post names, then those a search on
  // its words finds. Only what is open to everyone, so an answer never points into a post its readers may not open.
  async aiAround(site, me, text, postId) {
    const quiet = await quietIds(), users = new Map(), posts = new Map(), files = new Set();
    const named = await q(`SELECT u.id, u.handle, u.name, u.bio FROM mench.links l JOIN mench.users u ON u.id = l.user_in WHERE l.post_in = $1 AND l.user_out IS NULL AND l.post_out IS NULL ORDER BY l.id`, [postId]);
    for (const f of (await filesAmong(named.map(r => Number(r.id)))).keys()) files.add(f);
    for (const r of named) if (!quiet.has(Number(r.id)) && !files.has(Number(r.id))) users.set(r.handle.toLowerCase(), { handle: r.handle, name: r.name || r.handle, about: String(r.bio || '').split('\n')[0].slice(0, 140) });
    for (const r of await q(`SELECT p.hashtag, ${TITLE('p.body')} AS title FROM mench.links l JOIN mench.posts p ON p.id = l.post_out WHERE l.post_in = $1 AND l.user_in IS NULL AND l.user_out IS NULL AND ${OPEN.replace('$L', '$2')} ORDER BY l.id`, [postId, LIMITS]))
      posts.set(r.hashtag.toLowerCase(), { hashtag: r.hashtag, title: r.title || '#' + r.hashtag });
    const { words } = pub.intentTag(text, String(text).split('\n')[0]);
    for (let n = Math.min(words.length, 3); n >= 1 && (users.size < 15 || posts.size < 20); n--)
      for (let i = 0; i + n <= words.length && (users.size < 15 || posts.size < 20); i++) {
        const said = words.slice(i, i + n).join(' '), found = await api.search(site, said, null, true);
        for (const u of found.users) if (users.size < 15 && !quiet.has(Number(u.id)) && !users.has(u.handle.toLowerCase())) users.set(u.handle.toLowerCase(), { handle: u.handle, name: u.name || u.handle, about: String(u.bio || '').split('\n')[0].slice(0, 140) });
        for (const c of found.posts) if (posts.size < 20 && !c.limited && Number(c.id) !== Number(postId) && !engine.isCore(c.id) && !posts.has(c.hashtag.toLowerCase())) posts.set(c.hashtag.toLowerCase(), { hashtag: c.hashtag, title: (c.title || '#' + c.hashtag).slice(0, 140) });
      }
    return { users: [...users.values()], posts: [...posts.values()] };
  },
  // Who to follow. The AI apps come first, in the ledger's order, since following one is how a member connects it. After
  // them, people: active members rated by how many follow them and how much they write, and, for a member, by how close
  // they are to that member: followed by the people the member follows, and written by the authors of the posts the member
  // liked, saved, replied to or walked through. Never the reader, never someone they follow already.
  //   the list at the foot of the menu: ten, drawn by lot each time it is asked for, the better rated the more likely,
  //     so a member almost never sees the same people twice; whoever was shown twice and not followed gives way to the rest
  //   the page: the same people by rating, best first, fifty at a time as the reader scrolls, 250 at the most
  async tofollow(site, me, at) {
    const mine = me ? me.id : 0, IMP = social.TYPE.listedUser, POOL = 600, PAGE = 50, MOST = 250;
    const followed = new Set(mine ? (await q(`SELECT user_in FROM mench.links WHERE type = $1 AND user_out = $2 AND post_in IS NULL AND post_out IS NULL`, [social.TYPE.follow, mine])).map(r => Number(r.user_in)) : []);
    // followers are counted as a profile counts them: every kind of follow link that points at the user
    const FOLLOWERS = `(SELECT coalesce(sum((u.stats->>t::text)::bigint), 0) FROM unnest($3::bigint[]) t)`, kinds = await followTypes(false);
    if (!tofollowMemo.rows || Date.now() - tofollowMemo.at > 300000) tofollowMemo = { at: Date.now(), rows: await q(`SELECT u.id, u.handle, u.name, u.cover, split_part(coalesce(u.bio, ''), E'\n', 1) AS about,
        ${FOLLOWERS} AS followers, (SELECT count(*) FROM mench.posts p WHERE p.creator = u.id) AS posts FROM mench.users u
      WHERE EXISTS (SELECT 1 FROM mench.links a WHERE a.type = $1 AND a.user_in = ANY($2::bigint[]) AND a.user_out = u.id AND a.post_in IS NULL AND a.post_out IS NULL)
      ORDER BY 6 DESC, 7 DESC, u.id LIMIT ${POOL}`, [pub.INCLUDE, await members(), kinds]) };
    const pool = tofollowMemo.rows, near = new Map();
    if (mine) {
      // who the people I follow follow, and whose posts I have acted on: each counts toward someone's rating for me
      for (const r of await q(`SELECT f2.user_in AS id, count(*) AS n FROM mench.links f1 JOIN mench.links f2 ON f2.user_out = f1.user_in AND f2.type = $1 AND f2.post_in IS NULL AND f2.post_out IS NULL
          WHERE f1.type = $1 AND f1.user_out = $2 AND f1.post_in IS NULL AND f1.post_out IS NULL GROUP BY 1 ORDER BY 2 DESC LIMIT 400`, [social.TYPE.follow, mine])) near.set(Number(r.id), (near.get(Number(r.id)) || 0) + Math.min(Number(r.n), 10) * 3);
      for (const r of await q(`SELECT p.creator AS id, count(*) AS n FROM (SELECT post_in FROM mench.links WHERE user_in = $1 AND type = ANY($2) AND post_in IS NOT NULL ORDER BY id DESC LIMIT 2000) l JOIN mench.posts p ON p.id = l.post_in
          GROUP BY 1 ORDER BY 2 DESC LIMIT 400`, [mine, [T.agree, T.save, T.start, T.cont]])) near.set(Number(r.id), (near.get(Number(r.id)) || 0) + Math.min(Number(r.n), 10) * 2);
      for (const r of await q(`SELECT o.creator AS id, count(*) AS n FROM mench.posts p JOIN mench.links l ON l.post_in = p.id AND l.type = $2 AND l.post_out IS NOT NULL JOIN mench.posts o ON o.id = l.post_out
          WHERE p.creator = $1 GROUP BY 1 ORDER BY 2 DESC LIMIT 200`, [mine, T.reply])) near.set(Number(r.id), (near.get(Number(r.id)) || 0) + Math.min(Number(r.n), 10) * 2);
    }
    // people someone is close to who are not among the best known are read in as well, so closeness can bring them up
    const known = new Set(pool.map(r => Number(r.id))), extra = [...near.keys()].filter(id => !known.has(id)).slice(0, 300);
    const more = extra.length ? await q(`SELECT u.id, u.handle, u.name, u.cover, split_part(coalesce(u.bio, ''), E'\n', 1) AS about, ${FOLLOWERS.replace('$3', '$4')} AS followers, 0 AS posts FROM mench.users u
      WHERE u.id = ANY($1) AND EXISTS (SELECT 1 FROM mench.links a WHERE a.type = $2 AND a.user_in = ANY($3::bigint[]) AND a.user_out = u.id AND a.post_in IS NULL AND a.post_out IS NULL)`, [extra, pub.INCLUDE, await members(), kinds]) : [];
    // (an AI command is referenced in a post, beside an AI app: it is nobody to follow)
    const bots = (await ai.apps()).filter(a => !a.command && !a.beside && !followed.has(a.id)).map(a => ({ id: a.id, handle: a.handle, name: a.name, cover: a.cover, about: String(a.about || '').split('\n')[0], ai: true, connectable: !!a.service }));
    const botIds = new Set((await ai.apps()).map(a => a.id));
    const people = [...pool, ...more].filter(r => Number(r.id) !== mine && !followed.has(Number(r.id)) && !botIds.has(Number(r.id)))
      .map((r, i) => ({ id: Number(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover || '', about: r.about || '', followers: Number(r.followers), rate: (i < pool.length ? 1 - i / (pool.length + 1) : 0.05) + (near.get(Number(r.id)) || 0) / 10 }));
    // a real photo as a profile picture counts heavily (Shervin, 8 December): an icon or an emoji in its place does not
    const photo = c => /^https:\/\/\S+$/.test(String(c || '').trim()) || /^@[A-Za-z0-9]{1,55}$/.test(String(c || '').trim());
    for (const x of people) if (photo(x.cover)) x.rate = x.rate * 3 + 1;
    const lean = ({ id, rate, round, lot, ...x }) => x;
    if (at !== undefined) {                                  // the page: best first, in pages
      const skip = Math.max(0, Math.min(MOST, Number(at) || 0)), all = [...bots, ...people.sort((a, b) => b.rate - a.rate || a.id - b.id)].slice(0, MOST);
      return { users: all.slice(skip, skip + PAGE).map(lean), more: skip + PAGE < all.length, total: all.length, signed: !!me };
    }
    // the list in the menu: by lot, the better rated the more likely (Efraimidis and Spirakis: the largest of u^(1/w))
    for (const x of people) x.lot = Math.pow(Math.random(), 1 / (0.08 + x.rate * x.rate));
    people.sort((a, b) => b.lot - a.lot);
    // The AI apps are pinned at the top, three of them in the ledger's order, until the member follows one: following an
    // AI app is how it is connected with their key, and once they have, the list is for people. (An AI app can always be
    // found by search, and following it asks for its key.)
    const pinned = ![...followed].some(id => botIds.has(id)), top = pinned ? bots.slice(0, 3) : [];
    const rest = people.slice(0, 60);
    // A member who was shown someone twice and did not follow is not interested: those give way to the ones not shown
    // yet. When everyone has had two showings the round starts again, so the list keeps moving until a follow.
    if (mine && rest.length) {
      const times = new Map((await q(`SELECT user_in, count(*) AS n FROM mench.links WHERE type = $1 AND user_out = $2 AND user_in = ANY($3) AND post_in IS NULL AND post_out IS NULL GROUP BY 1`, [IMP, mine, rest.map(x => x.id)])).map(r => [Number(r.user_in), Number(r.n)]));
      rest.forEach((x, i) => { x.round = (times.get(x.id) || 0) >= 2 ? 1 : 0; x.at = i; });
      rest.sort((a, b) => a.round - b.round || a.at - b.at);
    }
    return { users: [...top, ...rest].slice(0, mine ? 12 : 40).map(({ at: place, ...x }) => lean(x)), pinned: top.length, signed: !!me };
  },
  // Before a new post is published: a hashtag that says what the post is for, free to take. It is made from the title with
  // simple rules and no AI (pub.titleTag; Shervin, 10 December: no tokens are spent naming a post). Until 15 December 2026
  // the posts already on the ledger that may say the same were looked up here too, by the words the post keeps coming back
  // to; Shervin, that day, 11:18 am: "we no longer want to search for similar posts, as I don't find that functionality
  // useful. Instead, we just need to go ahead and finalize the hashtag." A smarter hashtag is the member's own AI's to
  // suggest, where their AI feature @PostHashtagSuggestion is on (ai.js, tagDraft): the page asks for it beside this.
  async naming(site, body, me) {
    const text = pub.clean(String(body.text || '')).slice(0, 20000);
    if (!text.trim()) return { hashtag: '' };
    const parsed = await pub.parse(q, text);
    // a post with a limit on it is named at random when it is written, so its name says nothing about it
    if (pub.isLimited(parsed)) return { hashtag: '', limited: true };
    const { base } = pub.intentTag(text, parsed.title), hashtag = await pub.freeTag(q, base);
    return { hashtag, base, exact: hashtag.toLowerCase() !== base.toLowerCase() ? base : '' };
  },
  // The name server, asked: is this name taken? A handle names one user and a hashtag one post. Answers for both sides at
  // once (or one, when asked): the exact name if it is held, how many names contain what was typed, and the nearest of them.
  // A post behind a limit is named (its hashtag is taken all the same) but its title is kept back.
  async names(site, args, me) {
    const mine = me ? me.id : 0, admin = !!me && isAdmin(me), TOP = 30;
    const raw = String(args.q || '').trim().replace(/^[@#]\s*/, '').slice(0, 80), name = raw.replace(/[^A-Za-z0-9]/g, '').slice(0, 55), kind = ['users', 'posts'].includes(args.kind) ? args.kind : 'all';
    const why = !raw ? '' : raw.length > 55 ? Sx('SayANameIs55CharactersAtMost38h2', "A name is 55 characters at most.") : name !== raw ? Sx('SayANameIsLettersAndDigitsOnlyNoSpacesAndNoPunc9emi', "A name is letters and digits only: no spaces and no punctuation.") : !/[A-Za-z]/.test(name) ? Sx('SayANameNeedsAtLeastOneLetter4cni', "A name needs at least one letter.") : '';
    const out = { q: raw, name, kind, valid: !!raw && !why, why, users: null, posts: null };
    if (!name) { const [t] = await q(`SELECT (SELECT count(*) FROM mench.users) AS users, (SELECT count(*) FROM mench.posts) AS posts`); out.totals = { users: Number(t.users), posts: Number(t.posts) }; return out; }
    const low = name.toLowerCase(), order = col => `ORDER BY (lower(${col}) = $1) DESC, (lower(${col}) LIKE $1 || '%') DESC, length(${col}), lower(${col}) LIMIT ${TOP}`;
    if (kind !== 'posts') {
      const FILES = admin ? '' : ' AND ' + FILE_SEEN('u', mine);
      const [{ n }] = await q(`SELECT count(*) AS n FROM mench.users u WHERE lower(u.handle) LIKE '%' || $1 || '%'${FILES}`, [low]);
      const rows = await q(`SELECT u.handle, u.name, u.cover, EXISTS (SELECT 1 FROM mench.links a WHERE a.type = ${pub.INCLUDE} AND a.user_in = ${WORDS.apps} AND a.user_out = u.id AND a.post_in IS NULL AND a.post_out IS NULL) AS app FROM mench.users u WHERE lower(u.handle) LIKE '%' || $1 || '%'${FILES} ${order('u.handle')}`, [low]);
      const list = rows.map(r => ({ handle: r.handle, name: r.name || r.handle, cover: r.cover || '', app: r.app || undefined }));
      out.users = { count: Number(n), taken: list.find(r => r.handle.toLowerCase() === low) || null, rows: list };
    }
    if (kind !== 'users') {
      const [{ n }] = await q(`SELECT count(*) AS n FROM mench.posts p WHERE lower(p.hashtag) LIKE '%' || $1 || '%'`, [low]);
      const rows = await q(`SELECT p.id, p.hashtag, p.creator, ${TITLE('p.body')} AS title, (${OPEN.replace('$L', '$2')}) AS open, ${GRANTED('p', mine)} AS granted, u.handle AS by FROM mench.posts p JOIN mench.users u ON u.id = p.creator WHERE lower(p.hashtag) LIKE '%' || $1 || '%' AND $2::bigint[] IS NOT NULL ${order('p.hashtag')}`, [low, LIMITS]);
      const tn = await lookup(rows.map(r => r.title), []);
      const list = rows.map(r => { const may = r.open || r.granted || admin || Number(r.creator) === mine; return { hashtag: r.hashtag, title: may ? named(r.title || '', tn) : '', by: r.by, limited: !r.open || undefined }; });
      out.posts = { count: Number(n), taken: list.find(r => r.hashtag.toLowerCase() === low) || null, rows: list };
    }
    return out;
  },
  // A user or a post at a glance, for the card that opens when a reference is hovered: who or what it is, and the
  // numbers whose lists open from there. A post behind a limit says only that it is limited.
  async glance(site, args, me) {
    const mine = me ? me.id : 0, admin = !!me && isAdmin(me);
    if (args.user) {
      const [u] = await q(`SELECT id, handle, name, cover, bio FROM mench.users WHERE lower(handle) = lower($1)`, [String(args.user).replace(/^@/, '')]);
      if (!u || (/^(https?:\/)?\//.test(u.cover || '') && await fileShut(u.id, me))) return null;
      const bio = String(u.bio || '').trim();
      const groups = ((await api.user(site, u.handle, me, COUNTS_ONLY)) || { tabs: [] }).tabs.filter(t => t.count > 0).map(t => ({ key: t.key, name: t.name, cover: t.cover, count: t.count }));
      return { user: u.handle, name: u.name || u.handle, cover: u.cover || '', bio: bio.length > 280 ? bio.slice(0, 279).trimEnd() + '…' : bio, groups,
        counts: { ...((await countsOf([u.id], admin)).get(Number(u.id)) || { followers: 0, following: 0, posts: 0 }), mentions: Number((await q(`SELECT count(*) AS n ${api.mentionsOf(admin, mine)}`, [u.id, LIMITS]))[0].n) } };
    }
    if (!args.post) return null;
    const [r] = await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$2')}) AS open, ${GRANTED('p', mine)} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [String(args.post).replace(/^#/, ''), LIMITS]);
    if (!r) return null;
    if (!r.open && !r.granted && Number(r.creator) !== mine && !admin) return { post: r.hashtag, closed: true };
    const [c] = await present([r]), text = String(c.text || '');
    const groups = ((await api.post(site, r.hashtag, me, COUNTS_ONLY)) || { tabs: [] }).tabs.filter(t => t.count > 0).map(t => ({ key: t.key, name: t.name, cover: t.cover, count: t.count }));
    return { post: c.hashtag, id: c.id, groups, starts: c.starts, secret: c.secret, shut: c.closed, title: c.title || '#' + c.hashtag, text: cleanCut(text, 280), known: c.known, author: c.author, time: c.time, counts: c.counts, shape: c.shape, files: (c.files || []).slice(0, 1), own: Number(r.creator) === mine || admin };
  },
  async peek(site, args, me) {
    const mine = me ? me.id : 0, admin = !!me && isAdmin(me), what = String(args.what || ''), TOP = 8;
    const users = rows => rows.map(r => ({ user: r.handle, name: r.name || r.handle, cover: r.cover || '', time: r.time }));
    if (args.post) {
      const [p] = await q(`SELECT p.id, p.hashtag, p.creator, p.stats, (${OPEN.replace('$L', '$2')}) AS open, ${GRANTED('p', mine)} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [String(args.post), LIMITS]);
      if (!p || (!p.open && !p.granted && Number(p.creator) !== mine && !admin)) return null;
      const own = Number(p.creator) === mine || admin, st = p.stats || {};
      if (what === 'replies') {
        const rows = await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$3')}) AS open, ${GRANTED('p', mine)} AS granted FROM mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.post_out = $1 AND l.type = ANY($2) AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY l.id DESC LIMIT 40`, [p.id, social.PUBLIC_REPLIES, LIMITS]);
        const cards = (await present(rows.filter(r => r.open || r.granted || admin || Number(r.creator) === mine))).slice(0, TOP);
        return { count: social.PUBLIC_REPLIES.reduce((sum, t) => sum + Number(st[t] || 0), 0), rows: cards.map(c => ({ post: c.hashtag, title: c.title || '#' + c.hashtag, by: c.author.handle, cover: c.author.cover, name: c.author.name, time: c.time })) };
      }
      // who reposted it, and the posts that quote it (Shervin, 8 December): both public, as sharing is
      if (what === 'reposts' && social.TYPE.repost) {
        const rt = social.TYPE.repost, REPLY_TYPES = [T.reply, social.TYPE.notes, social.TYPE.privateReply];
        const who = users(await q(`SELECT u.handle, u.name, u.cover, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS time FROM mench.links l JOIN mench.users u ON u.id = l.user_in
          WHERE l.post_out = $1 AND l.type = $2 AND l.user_out IS NULL AND l.post_in IS NULL ORDER BY l.id DESC LIMIT ${TOP}`, [p.id, rt]));
        const qrows = await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$3')}) AS open, ${GRANTED('p', mine)} AS granted FROM mench.links l JOIN mench.posts p ON p.id = l.post_in
          WHERE l.post_out = $1 AND l.post_in <> l.post_out AND l.type <> ALL($2) AND p.creator <> $4 ORDER BY l.id DESC LIMIT 40`, [p.id, REPLY_TYPES, LIMITS, p.creator]);
        const quotes = (await present(qrows.filter(r => r.open || r.granted || admin || Number(r.creator) === mine))).slice(0, TOP);
        return { count: Number(st[rt] || 0) + quotes.length, rows: [...who, ...quotes.map(c => ({ post: c.hashtag, title: c.title || '#' + c.hashtag, by: c.author.handle, cover: c.author.cover, name: c.author.name, time: c.time }))] };
      }
      const types = what === 'likes' ? [T.agree] : what === 'saves' ? [T.save] : what === 'views' ? [T.start, T.cont, T.seen] : null;
      if (!types) return null;
      const count = types.reduce((sum, t) => sum + Number(st[t] || 0), 0);
      if (!own) return { count, rows: [], closed: true };
      return { count, rows: users(await q(`SELECT u.handle, u.name, u.cover, max(c.time) AS time FROM mench.links l JOIN mench.users u ON u.id = l.user_in JOIN mench.chains c ON c.id = l.id
        WHERE coalesce(l.post_in, l.post_out) = $1 AND l.type = ANY($2) AND l.user_in IS NOT NULL GROUP BY u.id ORDER BY max(l.id) DESC LIMIT ${TOP}`, [p.id, types])) };
    }
    if (args.user) {
      const [u] = await q(`SELECT id, handle FROM mench.users WHERE lower(handle) = lower($1)`, [String(args.user).replace(/^@/, '')]);
      if (!u) return null;
      if (what === 'followers' || what === 'following') {
        const [mineCol, theirs] = what === 'followers' ? ['user_in', 'user_out'] : ['user_out', 'user_in'];
        // the same links the number on the row counts (countsOf): the Follow type for everyone, and for an administrator
        // every type the ledger lists there. A number and what opens behind it must never be two different questions.
        const types = await followTypes(admin);
        const base = `FROM mench.links l JOIN mench.users u ON u.id = l.${theirs} WHERE l.${mineCol} = $1 AND l.type = ANY($2) AND l.post_in IS NULL AND l.post_out IS NULL`;
        const [{ n }] = await q(`SELECT count(*) AS n ${base}`, [u.id, types]);
        return { count: Number(n), rows: users(await q(`SELECT u.handle, u.name, u.cover, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS time ${base} ORDER BY l.id DESC LIMIT ${TOP}`, [u.id, types])) };
      }
      if (what === 'posts') {
        const seen = admin ? 'TRUE' : `(${OPEN.replace('$L', '$2')} OR p.creator = ${Number(mine)} OR ${GRANTED('p', mine)})`;
        const [{ n }] = await q(`SELECT count(*) AS n FROM mench.posts p WHERE p.creator = $1 AND ${seen} AND $2::bigint[] IS NOT NULL`, [u.id, LIMITS]);
        const cards = await present(await q(`SELECT ${CARD} FROM mench.posts p WHERE p.creator = $1 AND ${seen} AND $2::bigint[] IS NOT NULL ORDER BY p.id DESC LIMIT ${TOP}`, [u.id, LIMITS]));
        return { count: Number(n), rows: cards.map(c => ({ post: c.hashtag, title: c.title || '#' + c.hashtag, time: c.time })) };
      }
      if (what === 'mentions') {                             // the posts that mention this user, as this reader may open them: the count and the list are one question
        const base = api.mentionsOf(admin, mine);
        const [{ n }] = await q(`SELECT count(*) AS n ${base}`, [u.id, LIMITS]);
        const cards = await present(await q(`SELECT ${CARD} ${base} ORDER BY l.id DESC LIMIT ${TOP}`, [u.id, LIMITS]));
        return { count: Number(n), rows: cards.map(c => ({ post: c.hashtag, title: c.title || '#' + c.hashtag, by: c.author.handle, cover: c.author.cover, name: c.author.name, time: c.time })) };
      }
    }
    return null;
  },
  mentionsOf: (admin, mine) => `FROM mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.user_in = $1 AND l.type = ${T.mention} AND l.user_out IS NULL AND l.post_out IS NULL AND ${admin ? 'TRUE' : `(${OPEN.replace('$L', '$2')} OR p.creator = ${Number(mine)} OR ${GRANTED('p', mine)})`} AND $2::bigint[] IS NOT NULL`,
  // A post and everything it leads to, each post once, in reading order: the old "json" and "doc" apps.
  // A post the reader may not open is named but not shown, and nothing beyond it is followed.
  // The apps of the old platform that read what the ledger already holds, built on 7 December as one kind of page: a
  // table read live from the ledger, with the app's own name and description. Posts behind a limit are never listed.
  // { app, cols, rows: [[cell, ...]], note, input } where a cell is words, or { t, h } (words that lead to an address).
  async report(site, kind, { post, q: words } = {}, me) {
    const key = String(kind || '').toLowerCase(), at = h => ({ t: '@' + h, h: '/@' + h });
    // Authority (Shervin, 12 December, 1:46 and 3:48 pm): a report reads the whole ledger, so it is for an administrator or a
    // member who holds @SuperpowerOfIdeation, asked on the site. Until then the address answered anyone, signed in or not,
    // though the App Store listed these apps under a superpower. Nobody else is told a row, and an API key is not enough.
    if (REPORT_KINDS.has(key) && !(isAdmin(me) || (!!me && !me.viaKey && !me.viaLoop && await holds(me.id, 'SuperpowerOfIdeation').catch(() => false))))
      return { cols: [], rows: [], locked: true, note: Sx('SayThisReportReadsTheWholeLedgerItIsForMembersW02nf', "This report reads the whole ledger: it is for members who hold the superpower of Ideation") };
    const memo = report.memo.get(key + ':' + (post || '') + ':' + (words || ''));
    if (memo && memo.key === beat.v) return memo.data;
    let data = null;
    if (key === 'sourceduplicates') {                 // users with the same name
      const rows = await q(`SELECT lower(name) AS k, min(name) AS name, count(*)::int AS n, array_agg(handle ORDER BY id) AS handles FROM mench.users u
        WHERE length(coalesce(name, '')) >= 3 AND handle !~ '^(Image|Video)[0-9a-f]{12}$'${quietUsers('u', '')} GROUP BY 1 HAVING count(*) > 1 ORDER BY 3 DESC, 2 LIMIT 300`);
      data = { cols: [Sx('SayName', "Name"), Sx('SayUsers', "Users"), Sx('SayHandles', "Handles")], rows: rows.map(r => [r.name, r.n, r.handles.slice(0, 12).map(h => at(h))]), note: Sx('SayUsersThatShareANameLetterForLetterCaseAsideT7in2', "Users that share a name, letter for letter (case aside): the 300 most repeated. Photos, videos and the site's own texts (@Words) are left out.") };
    } else return null;
    report.memo.set(key + ':' + (post || '') + ':' + (words || ''), { key: beat.v, data });
    if (report.memo.size > 300) report.memo.clear();
    return data;
  },
  // Direct and group messages. A message is a post limited with ;@ (Includes Any) to the members of its chat, its author
  // among them, and to nobody else: no other limit on it. A chat is every such post that names the same members, in the
  // order they were written. The ;@ lines are the post's own, written on the ledger like any reference; the page does not
  // show them inside a message. Like every post with a limit, a message is kept to its readers: only its author, the members it
  // names and the site's administrators read its words (administrators since 10 December 2026, when nothing on the ledger
  // was encrypted any more), and its hashtag is made at random. An AI that a member of the chat asked keeps the chat's limits,
  // so its answer is in the chat too.
  // `among`: a question whose answers are the only posts asked about, so that not every message of a member is gathered to tell which of a few are one
  async messageSql(me, among = '') {
    const versions = await aiVersionIds();
    return { sql: `WITH mine AS (SELECT DISTINCT post_in AS id FROM mench.links WHERE type = ${NAMED} AND user_in = $1 AND post_in IS NOT NULL AND user_out IS NULL AND post_out IS NULL${among ? ` AND post_in IN (${among})` : ''}),
      sets AS (SELECT m.id, array_agg(DISTINCT x.user_in ORDER BY x.user_in) AS who FROM mine m JOIN mench.links x ON x.post_in = m.id AND x.type = ${NAMED} AND x.user_in IS NOT NULL AND x.user_out IS NULL AND x.post_out IS NULL GROUP BY m.id),
      msgs AS (SELECT s.id, s.who FROM sets s JOIN mench.posts p ON p.id = s.id WHERE cardinality(s.who) >= 2 AND (p.creator = ANY(s.who) OR p.creator = ANY($2::bigint[]))
        AND NOT EXISTS (SELECT 1 FROM mench.links o WHERE o.post_in = s.id AND o.type = ANY($3::bigint[])))`, args: [me.id, versions, LIMITS.filter(t => t !== NAMED)] };
  },
  async messageUsers(ids) {
    return new Map((ids.length ? await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = ANY($1)`, [ids]) : []).map(u => [Number(u.id), { id: Number(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '' }]));
  },
  // who a member takes messages from without being asked: the users they follow, and the ones they accepted
  async welcomeFrom(me) {
    const types = [social.TYPE.follow, ...(social.TYPE.acceptMessages ? [social.TYPE.acceptMessages] : [])];
    return new Set((await q(`SELECT user_in FROM mench.links WHERE type = ANY($1::bigint[]) AND user_out = $2 AND user_in IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [types, me.id])).map(r => Number(r.user_in)));
  },
  // A reaction in a chat (Shervin, 8 December): one emoji from a member on a message they can read. The same emoji again
  // takes it back; another replaces it. Its value is the emoji, then the random part a hidden link carries.
  async react(site, me, body) {
    const type = social.TYPE.reaction; if (!type) throw new pub.Say(Sx('SayReactionsAreNotSetUpOnThisLedgerYet', "Reactions are not set up on this ledger yet"));
    const emoji = String(body.emoji || '').trim();
    if (emoji && (emoji.length > 16 || !/\p{Extended_Pictographic}/u.test(emoji) || /[\u2063\s<>&"']/.test(emoji))) throw new pub.Say(Sx('SayAReactionIsOneEmoji', "A reaction is one emoji"));
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      const [p] = await run(`SELECT p.id, p.creator, (${OPEN.replace('$L', '$2')}) AS open, ${GRANTED('p', me.id)} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [String(body.post || '').replace(/^#/, ''), LIMITS]);
      if (!p || (!p.open && !p.granted && Number(p.creator) !== me.id)) throw new pub.Say(Sx('SayThatMessageIsNotOpenToYou', "That message is not open to you"));
      const had = await run(`SELECT id, value FROM mench.links WHERE type = $1 AND user_in = $2 AND post_out = $3 AND user_out IS NULL AND post_in IS NULL`, [type, me.id, p.id]);
      const same = emoji && had.some(h => String(h.value || '').split('\u2063')[0] === emoji);
      for (const h of had) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, LEDGER.voided, h.id]);
      if (emoji && !same) await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_out => $5, p_value => $6)`, [site.id, me.id, type, me.id, p.id, emoji + '\u2063' + crypto.randomBytes(16).toString('hex')]);
      await client.query('COMMIT'); beat.at = 0;
      return { ok: true, reactions: (await api.reactionsOf([p.id], me)).get(String(p.id)) || [] };
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  },
  async reactionsOf(ids, me) {
    const out = new Map(), type = social.TYPE.reaction;
    if (!type || !ids.length) return out;
    for (const r of await q(`SELECT post_out, user_in, value FROM mench.links WHERE type = $1 AND post_out = ANY($2::bigint[]) AND user_out IS NULL AND post_in IS NULL ORDER BY id`, [type, ids])) {
      const emoji = String(r.value || '').split('\u2063')[0]; if (!emoji) continue;
      const list = out.get(String(r.post_out)) || [], at = list.find(x => x.emoji === emoji) || (list.push({ emoji, count: 0, mine: false }), list[list.length - 1]);
      at.count++; if (Number(r.user_in) === me.id) at.mine = true;
      out.set(String(r.post_out), list);
    }
    return out;
  },
  // the member's chats, the latest first, each with its members and its latest message as it reads
  async conversations(site, me) {
    if (!me) return null;
    const m = await api.messageSql(me);
    const chats = await q(`${m.sql} SELECT s.who, max(s.id) AS last, count(*)::int AS n, bool_or(p.creator = $1) AS wrote, (array_agg(p.creator ORDER BY p.id))[1] AS starter
      FROM msgs s JOIN mench.posts p ON p.id = s.id GROUP BY s.who ORDER BY max(s.id) DESC LIMIT 200`, m.args);
    // a request (Shervin, 8 December): a chat someone the member does not follow began, that the member has not answered
    // and whose starter they have not accepted. It waits apart from the rest until they accept, answer, or follow.
    const welcome = await api.welcomeFrom(me);
    const asked = c => !c.wrote && Number(c.starter) !== me.id && !welcome.has(Number(c.starter));
    const people = await api.messageUsers([...new Set(chats.flatMap(c => c.who.map(Number)))]);
    const lasts = chats.length ? await q(`SELECT ${CARD} FROM mench.posts p WHERE p.id = ANY($1)`, [chats.map(c => c.last)]) : [];
    const cards = new Map((await present(lasts)).map(c => [String(c.id), c]));
    const aiApps = new Set((await api.aiSets()).map(x => x.app.id));
    return { ai: await api.aiThreads(me), chats: chats.filter(c => !(c.who.length === 2 && c.who.map(Number).some(id => aiApps.has(id)))).map(c => { const who = c.who.map(Number), last = cards.get(String(c.last)), others = who.filter(id => id !== me.id).map(id => people.get(id)).filter(Boolean);
      return { key: others.map(x => x.handle).sort((a, b) => a.localeCompare(b)).join('+'), with: others, count: c.n, request: asked(c) || undefined,
        last: last ? { hashtag: last.hashtag, by: last.author.handle, time: last.time, text: messageText(last), files: (last.files || []).length } : null }; }) };
  },
  // A member's conversation with an AI app (Shervin, 7 December): every post of theirs that asks it (references the app or
  // one of its versions, or replies to a post it wrote) and every answer it wrote to a post of theirs, private or public,
  // as one thread. A message that also names another person belongs to that chat instead. Translations are not talk.
  async aiSets() {
    if (aiSetMemo.key === beat.v) return aiSetMemo.sets;
    const sets = [];
    for (const a of await ai.apps()) if (a.service) sets.push({ app: { id: a.id, handle: a.handle, name: a.name, cover: a.cover || '' }, ids: [a.id, ...(await ai.versions(a)).map(v => v.id)] });
    aiSetMemo = { key: beat.v, sets };
    return sets;
  },
  // The posts of a member's talk with AI apps, with the AI user each is to or from: what they asked (a post of theirs that
  // references an app or a version, or answers a post one wrote) and what was answered them. Read from the links, by
  // index, for every app at once. A post that names another person with ;@ belongs to that chat instead; translations are not talk.
  aiPairsSql: `WITH asks AS (
        SELECT l.post_in AS id, l.user_in AS who FROM mench.links l JOIN mench.posts p ON p.id = l.post_in AND p.creator = $1
          WHERE l.user_in = ANY($2::bigint[]) AND l.user_out IS NULL AND l.post_out IS NULL
        UNION SELECT l.post_in, o.creator FROM mench.posts o JOIN mench.links l ON l.post_out = o.id AND l.type = ANY($3::bigint[]) AND l.user_in IS NULL JOIN mench.posts p ON p.id = l.post_in AND p.creator = $1
          WHERE o.creator = ANY($2::bigint[])),
      answers AS (SELECT r.id, r.creator AS who FROM mench.posts r JOIN mench.links l ON l.post_in = r.id AND l.type = ANY($3::bigint[]) AND l.user_in IS NULL JOIN mench.posts o ON o.id = l.post_out AND o.creator = $1
          WHERE r.creator = ANY($2::bigint[]) AND NOT EXISTS (SELECT 1 FROM mench.links t WHERE t.post_in = r.id AND t.user_in = $5 AND t.user_out IS NULL AND t.post_out IS NULL)),
      pairs AS (SELECT id, who FROM asks UNION SELECT id, who FROM answers)
    SELECT x.id, x.who FROM pairs x WHERE NOT EXISTS (SELECT 1 FROM mench.links n WHERE n.post_in = x.id AND n.type = $4 AND n.user_in <> $1 AND n.user_out IS NULL AND n.post_out IS NULL AND NOT (n.user_in = ANY($2::bigint[])))`,
  async aiPairs(me) {
    const sets = await api.aiSets(), all = sets.flatMap(x => x.ids), appOf = new Map();
    for (const x of sets) for (const id of x.ids) appOf.set(Number(id), x);
    if (!all.length) return { sets, byApp: new Map() };
    const rows = await q(api.aiPairsSql, [me.id, all, [31834, 42337, 1734047], NAMED, (await born.idOf(q, 'Translation')) || 0]);
    const byApp = new Map();
    for (const r of rows) { const set = appOf.get(Number(r.who)); if (!set) continue; if (!byApp.has(set.app.id)) byApp.set(set.app.id, new Set()); byApp.get(set.app.id).add(Number(r.id)); }
    return { sets, byApp };
  },
  async aiThreads(me) {
    const { sets, byApp } = await api.aiPairs(me), out = [];
    for (const set of sets) { const ids = byApp.get(set.app.id); if (ids && ids.size) out.push({ set, last: Math.max(...ids), n: ids.size }); }
    if (!out.length) return [];
    const cards = new Map((await present(await q(`SELECT ${CARD} FROM mench.posts p WHERE p.id = ANY($1)`, [out.map(x => x.last)]))).map(c => [String(c.id), c]));
    return out.map(x => { const c = cards.get(String(x.last)); return { app: x.set.app, count: x.n, last: c ? { hashtag: c.hashtag, by: c.author.handle, time: c.time, text: messageText(c), files: (c.files || []).length } : null }; });
  },
  async aiThread(site, me, handle, before) {
    if (!me) return null;
    const set = (await api.aiSets()).find(x => x.app.handle.toLowerCase() === String(handle || '').replace(/^@/, '').toLowerCase());
    if (!set) return { missing: [handle] };
    const PER = 40, at = /^\d{1,18}$/.test(before || '') ? before : null, mineIds = [...((await api.aiPairs(me)).byApp.get(set.app.id) || [])];
    const rows = await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$2')}) AS open FROM mench.posts p WHERE p.id = ANY($1::bigint[])${at ? ' AND p.id < $3' : ''} ORDER BY p.id DESC LIMIT ${PER + 1}`, [mineIds, LIMITS, ...(at ? [at] : [])]);
    const page = rows.slice(0, PER), open = new Map(page.map(r => [String(r.id), !!r.open])), cards = (await present(page)).reverse();
    const connected = !!(await ai.mine(me).catch(() => [])).find(a => Number(a.id) === set.app.id);
    return { app: set.app, me: me.id, connected,
      messages: cards.map(c => ({ id: c.id, hashtag: c.hashtag, time: c.time, by: c.author, title: c.title, text: c.text, known: c.known, files: c.files, closed: c.closed, mine: c.author.id === me.id, public: open.get(String(c.id)) })),
      older: rows.length > PER ? String(page[page.length - 1].id) : null };
  },
  // one chat: its members (the reader and the handles given), and its messages, oldest first, 40 at a time going back
  async conversation(site, me, key, before) {
    if (!me) return null;
    const handles = [...new Set(String(key || '').split('+').map(h => h.replace(/^@/, '').trim().toLowerCase()).filter(Boolean))].slice(0, 49);
    const found = handles.length ? await q(`SELECT id, handle FROM mench.users WHERE lower(handle) = ANY($1)`, [handles]) : [];
    if (!handles.length || found.length !== handles.length) return { missing: handles.filter(h => !found.some(f => f.handle.toLowerCase() === h)) };
    const who = [...new Set([me.id, ...found.map(f => Number(f.id))])].sort((a, b) => a - b);
    const alone = who.length === 2 ? (await api.aiSets()).find(x => who.includes(x.app.id)) : null;
    if (alone) return { aiThread: alone.app.handle };                                  // the member and an AI app: that is its conversation
    const m = await api.messageSql(me), PER = 40, at = /^\d{1,18}$/.test(before || '') ? before : null;
    const rows = await q(`${m.sql} SELECT ${CARD} FROM mench.posts p WHERE p.id IN (SELECT id FROM msgs WHERE who = $4::bigint[])${at ? ' AND p.id < $5' : ''} ORDER BY p.id DESC LIMIT ${PER + 1}`, [...m.args, who, ...(at ? [at] : [])]);
    const page = rows.slice(0, PER), cards = (await present(page)).reverse(), people = await api.messageUsers(who);
    const todo = await born.idOf(q, 'todo'), tasky = new Set(todo && page.length ? (await q(`SELECT DISTINCT post_in FROM mench.links WHERE post_in = ANY($1) AND user_in = $2 AND user_out IS NULL AND post_out IS NULL`, [page.map(r => r.id), todo])).map(r => String(r.post_in)) : []);      // a task sent to the chat: opened in the task app
    // read receipts: who else in the chat has seen the newest message, when it is the reader's own (each View Post of it)
    const last = !at && cards.length ? cards[cards.length - 1] : null;
    const seen = last && last.author.id === me.id ? (await q(`SELECT DISTINCT l.user_in FROM mench.links l WHERE l.type = $1 AND l.post_in = $2 AND l.user_in = ANY($3) AND l.user_out IS NULL AND l.post_out IS NULL`, [social.TYPE.seenPost, last.id, who.filter(id => id !== me.id)]))
      .map(r => people.get(Number(r.user_in))).filter(Boolean).map(u => u.handle).sort((a, b) => a.localeCompare(b)) : [];
    // is it a request? nothing of the member's in it, begun by someone they neither follow nor accepted
    const [edge] = await q(`${m.sql} SELECT bool_or(p.creator = $1) AS wrote, (array_agg(p.creator ORDER BY p.id))[1] AS starter FROM msgs s JOIN mench.posts p ON p.id = s.id WHERE s.who = $4::bigint[]`, [...m.args, who]);
    const starter = edge && edge.starter ? Number(edge.starter) : 0;
    const request = edge && !edge.wrote && starter && starter !== me.id && !(await api.welcomeFrom(me)).has(starter) ? { from: (people.get(starter) || {}).handle || '' } : undefined;
    const reacts = await api.reactionsOf(page.map(r => r.id), me);
    // what each message answers: a +# line that names another message of the chat, shown above it as a quote
    const answers = new Map();
    if (page.length) {
      const links = await q(`SELECT l.post_in, l.post_out FROM mench.links l WHERE l.post_in = ANY($1::bigint[]) AND l.type = $2 AND l.post_out IS NOT NULL AND l.user_in IS NULL`, [page.map(r => r.id), T.reply]);
      const inPage = new Map(cards.map(c => [String(c.id), c])), need = [...new Set(links.map(l => String(l.post_out)).filter(id => !inPage.has(id)))];
      const more = need.length ? await present(await q(`SELECT ${CARD} FROM mench.posts p WHERE p.id = ANY($1::bigint[]) AND ${GRANTED('p', me.id)}`, [need])) : [];
      for (const c of more) inPage.set(String(c.id), c);
      for (const l of links) { const c = inPage.get(String(l.post_out)); if (c && !c.closed) answers.set(String(l.post_in), { hashtag: c.hashtag, by: c.author.handle, name: c.author.name || c.author.handle, text: messageText(c).replace(/^[+]#[A-Za-z0-9]+\s*$/gm, '').replace(/\s+/g, ' ').trim().slice(0, 140) || ((c.files || []).length ? Sx('SayAPhotoOrAVideo', "A photo or a video") : '') }); }
    }
    return { key: who.filter(id => id !== me.id).map(id => people.get(id).handle).sort((a, b) => a.localeCompare(b)).join('+'), members: who.map(id => people.get(id)), me: me.id, seen, request,
      messages: cards.map(c => ({ id: c.id, hashtag: c.hashtag, time: c.time, by: c.author, title: c.title, text: c.text, known: c.known, files: c.files, closed: c.closed, mine: c.author.id === me.id, task: tasky.has(String(c.id)) || undefined,
        reactions: reacts.get(String(c.id)), answers: answers.get(String(c.id)) })),
      older: rows.length > PER ? String(page[page.length - 1].id) : null };
  },
  // a message: the words and files as typed, then a ;@ line for every member of the chat, the sender first. Published as
  // any post is (it carries a limit, so only its chat reads it), with no language added: a chat says nothing it need not say.
  async sendMessage(site, me, body) {
    const to = [...new Set((Array.isArray(body.to) ? body.to : String(body.to || '').split('+')).map(h => String(h).replace(/^@/, '').trim()).filter(Boolean).map(h => h.toLowerCase()))];
    if (!to.length) throw new pub.Say(Sx('SayChooseWhoTheMessageIsFor', "Choose who the message is for"));
    if (to.length > 49) throw new pub.Say(Sx('SayAChatHolds50MembersAtMost2xr0', "A chat holds 50 members at most"));
    const found = await q(`SELECT id, handle FROM mench.users WHERE lower(handle) = ANY($1)`, [to]);
    const missing = to.filter(h => !found.some(f => f.handle.toLowerCase() === h));
    if (missing.length) throw new pub.Say(Sx('SayIsNotOnMench6z7s', "@{} is not on Mench", (missing[0])));
    const away = await social.hidden(me);
    const shut = found.find(f => away.has(Number(f.id)));
    if (shut) throw new pub.Say(Sx('SayYouCannotMessageOneOfYouHasMutedOrBlockedThe3y9p', "You cannot message @{}: one of you has muted or blocked the other", shut.handle));
    const files = (Array.isArray(body.files) ? body.files : []).map(h => String(h).replace(/^@/, '')).filter(h => /^[A-Za-z0-9]{1,60}$/.test(h)).slice(0, 10);
    const words = pub.clean(String(body.text || '')).replace(/\s+$/, '');
    if (!words.trim() && !files.length) throw new pub.Say(Sx('SayWriteSomethingOrAddAPhotoOrAVideo61uw', "Write something, or add a photo or a video"));
    if (words.length > 8000) throw new pub.Say(Sx('SayThatIsTooLongForOneMessage8000CharactersAtMo8a6p', "That is too long for one message: 8,000 characters at most"));
    const members = [me.handle, ...found.filter(f => Number(f.id) !== me.id).map(f => f.handle)];
    // an answer to one message of this chat: a +# line naming it, which the chat shows as a quote above the answer
    let answer = '';
    const re = String(body.reply || '').replace(/^#/, '');
    if (/^[A-Za-z0-9]{1,55}$/.test(re)) { const [t] = await q(`SELECT p.hashtag FROM mench.posts p WHERE lower(p.hashtag) = lower($1) AND (p.creator = $2 OR ${GRANTED('p', me.id)})`, [re, me.id]); if (t) answer = '+#' + t.hashtag; }
    const text = [words.trim() ? words : '', ...files.map(h => '@' + h), answer, ...members.map(h => ';@' + h)].filter(Boolean).join('\n');
    await social.guard(me, text);
    const done = await pub.publish(pool, q, { site, me, text, language: 'en' });
    const others = found.filter(f => Number(f.id) !== me.id);
    if (others.length === 1) emailMessage(site, me, others[0], words, files.length).catch(e => console.error('[message] the email was not sent: ' + quiet(e)));      // a direct message also reaches the other member by email
    return done;
  },
  async tree(site, tag, me) {
    const mine = me ? me.id : 0, admin = !!me && isAdmin(me);
    const [root] = await q(`SELECT p.id, p.hashtag FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag]);
    if (!root) return null;
    // level by level, as deep as the tree goes: each post is taken once however many ways lead to it, so a tree that
    // folds back on itself ends, and the work grows with the posts and not with the ways through them. Up to TREE_MOST posts.
    const edges = [], met = new Set([String(root.id)]);
    let front = [String(root.id)], cut = false;
    for (let level = 0; front.length && !cut && level < 1000; level++) {
      const rows = await q(`SELECT l.post_in AS parent, l.post_out AS id, l.num FROM mench.links l WHERE l.type = $2 AND l.post_in = ANY($1) AND l.post_out IS NOT NULL AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY ${ledgerOrder.LEADS('l')}`, [front, T.next]);
      front = [];
      for (const r of rows) {
        const id = String(r.id);
        if (!met.has(id)) { if (met.size >= TREE_MOST) { cut = true; continue; } met.add(id); front.push(id); }
        edges.push({ id: r.id, parent: r.parent });
      }
    }
    const ids = [...met];
    const rows = await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$2')}) AS open, ${GRANTED('p', mine)} AS granted FROM mench.posts p WHERE p.id = ANY($1)`, [ids, LIMITS]);
    const cards = new Map((await present(rows)).map(c => [String(c.id), c])), kids = new Map(), granted = new Set(rows.filter(r => r.granted).map(r => String(r.id)));
    for (const e of edges) if (e.parent !== null) { const k = String(e.parent); if (!kids.has(k)) kids.set(k, []); if (!kids.get(k).includes(String(e.id))) kids.get(k).push(String(e.id)); }
    // what each post asks, and how long the rest of the tree is from it: on the whole tree, read as it stands
    const who = await choosers(), kinds = new Map(), kidsAll = new Map();
    if (who.size) for (const r of await q(`SELECT post_in, user_in FROM mench.links WHERE type = $1 AND post_in = ANY($2) AND user_in = ANY($3) AND post_out IS NULL AND user_out IS NULL ORDER BY id`, [T.mention, ids, [...who.keys()]]))
      if (!kinds.has(String(r.post_in))) kinds.set(String(r.post_in), { kind: who.get(Number(r.user_in)), by: Number(r.user_in) });
    for (const e of edges) if (e.parent !== null) { const k = String(e.parent); if (!kidsAll.has(k)) kidsAll.set(k, []); kidsAll.get(k).push(String(e.id)); }
    const sized = measure(String(root.id), kidsAll, new Map([...kinds].map(([k, v]) => [k, v.kind])), TREE_MOST).at;
    const chooser = new Map((await under(CHOOSE)).map(u => [u.id, u]));
    const sizeOf = id => { const r = sized.get(id); if (!r) return {}; const k = r.kind ? kinds.get(id) : null;
      return { steps: [r.min, r.max], choices: [r.dmin, r.dmax], choose: k ? { kind: k.kind, handle: chooser.get(k.by).handle, name: chooser.get(k.by).name, cover: chooser.get(k.by).cover } : undefined }; };
    const out = [], seen = new Set();
    const walk = (id, depth, parent) => {                    // depth first, in the order the author set; a post met again is listed once, under its first parent
      const c = cards.get(id);
      if (!c || seen.has(id)) return;
      seen.add(id);
      const may = !c.limited || granted.has(id) || c.author.id === mine || admin, next = may ? (kids.get(id) || []).filter(k => cards.has(k)) : [];
      out.push(may ? { ...sizeOf(id), id: c.id, hashtag: c.hashtag, depth, parent, title: c.title, text: c.text, known: c.known, files: c.files, time: c.time, author: { handle: c.author.handle, name: c.author.name, cover: c.author.cover || '' }, limited: c.limited, next: next.map(k => cards.get(k).hashtag) }
        : { id: c.id, hashtag: c.hashtag, depth, parent, limited: true, closed: true, next: [] });
      for (const k of next) walk(k, depth + 1, c.hashtag);
    };
    walk(String(root.id), 0, null);
    const top = sized.get(String(root.id)) || { min: 1, max: 1, dmin: 0, dmax: 0 };
    return { root: root.hashtag, count: out.length, more: cut, most: TREE_MOST, steps: [top.min, top.max], choices: [top.dmin, top.dmax], posts: out };
  },
  // A whole tree, ready to be walked one post at a time without asking again: every post this reader may open, what
  // each asks (a choice, words, a number, a date, an address, a file), what it leads to in the author's order, and what
  // this member has already left in it. A post behind a limit is left out, with everything only it leads to.
  async discover(site, tag, me) {
    const tree = await api.tree(site, tag, me);
    if (!tree || !tree.posts.length || tree.posts[0].closed) return null;
    const open = tree.posts.filter(p => !p.closed), by = new Map(open.map(p => [p.hashtag, p])), ids = open.map(p => String(p.id));
    const marks = await discover.marksOf(ids), mine = await discover.mine(me, tree.posts[0].id, ids), tagOf = new Map(open.map(p => [String(p.id), p.hashtag]));
    const posts = {};
    for (const p of open) {
      const m = marks.get(String(p.id)) || { input: null, required: false, pay: false }, next = p.next.filter(h => by.has(h));
      // (a post may ask several things at once: `inputs` lists them all where there is more than one, and `pick` says whether its choice is one or several)
      const kinds = m.inputs && m.inputs.length ? m.inputs : m.input ? [m.input] : [], pick = kinds.find(k => k === 'single' || k === 'multi') || null;
      posts[p.hashtag] = { id: String(p.id), hashtag: p.hashtag, title: p.title, text: p.text, known: p.known, files: p.files, author: p.author, input: m.input, inputs: kinds.length > 1 ? kinds : undefined, pick: pick || undefined, required: m.required, pay: m.pay || undefined, invoice: m.invoice || undefined,
        next, options: pick ? next.map(h => ({ hashtag: h, title: by.get(h).title || '#' + h })) : undefined, closed: p.next.length - next.length || undefined };
    }
    const done = {};
    for (const [id, d] of Object.entries(mine.done)) if (tagOf.has(id)) done[tagOf.get(id)] = { ...d, picks: d.picks ? d.picks.map(x => tagOf.get(x)).filter(Boolean) : undefined };
    const [st] = await q(`SELECT 1 FROM mench.links WHERE post_in = $1 AND type = $2 AND user_in = $3 AND user_out IS NULL AND post_out IS NULL LIMIT 1`, [tree.posts[0].id, T.mention, T.startUser]);      // a post that references @Start is where a form begins (Shervin, 12 December, 5:08 pm)
    return { root: tree.root, count: open.length, more: tree.more, signed: !!me, started: mine.started, form: !!st, done, posts };
  },
  // The home page of a site listed under @HomeTree: the posts its home opens on, and what each of those leads to, as a
  // visitor may read them. A post behind a limit is left out, and so is everything after it.
  async forest(site) {
    const key = site.id + '/' + await contentPulse();
    if (forestMemo.has(key)) return forestMemo.get(key);
    // the roots are the posts the site pins: that is how a site says what its home opens on. A site that pins none
    // starts from the first posts of its feed that lead somewhere.
    const open = (await homeFeed(site)).posts.filter(p => !p.limited), pins = open.filter(p => p.pinned);
    const feed = pins.length ? pins : open.filter(p => p.counts.next > 0), roots = [], posts = {};
    const brief = text => { const t = String(text || '').replace(/\s+/g, ' ').trim(); return t.length > 220 ? t.slice(0, 217).replace(/\s+\S*$/, '') + '\u2026' : t; };
    for (const lead of feed) {
      if (roots.length >= 8 || Object.keys(posts).length >= 160) break;
      if (posts[lead.hashtag]) continue;                                                // a post already met inside an earlier tree is not a root again
      const tree = await api.tree(site, lead.hashtag, null);
      if (!tree) continue;
      for (const p of tree.posts.slice(0, 60)) if (!p.closed && !posts[p.hashtag]) posts[p.hashtag] = { title: p.title || '#' + p.hashtag, text: brief(p.text), by: p.author.handle, next: p.next.slice(0, 12) };
      roots.push(lead.hashtag);
    }
    for (const p of Object.values(posts)) p.next = p.next.filter(t => posts[t]);
    const data = { roots, posts };
    forestMemo.clear(); forestMemo.set(key, data);
    return data;
  },
  // Search people and posts with PostgreSQL's own text indexes; nothing outside the database is asked.
  // Three passes for each, cheapest first: the name itself (exact, then starting with what was typed), the words in names and
  // titles, the words in the text. Every word typed may be the start of a longer one. "@" in front looks at people only, "#" at
  // posts only, and a number finds the user or the post with that id. When almost nothing is found, names spelled nearly the
  // same are offered (pg_trgm, where the database has it). Posts: candidates are chosen first and checked for access after.
  // Search. Words find what holds them all. Beyond words, a search is narrowed the way a post is limited:
  //   "two words"   the words exactly as written, side by side
  //   -word         nothing that holds this word (or -"these words")
  //   @… or #…      at the very start: people only, or posts only
  //   :@name ;@name ,@name .@name    only what belongs to all of these users, to any of them, to none of them, not to all of them
  //   :#name ;#name ,#name .#name    the same, by posts
  // The four marks are the ledger's own restrictors (Includes All, Includes Any, Excludes Any, Excludes All, and the
  // Viewed ones for posts), under the names the ledger gives them. What belongs to a user: the people under it, and the
  // posts that reference it or were written by it or by the people under it. What belongs to a post: the posts joined to
  // it (it leads to them, or they reply to it or reference it), and, for its author and administrators, the people who viewed it.
  // from (the search page only): how many people and posts it shows already, to read the next ones (Shervin, 16 December 2026,
  // 2:33 am: "auto-loads the results continuously ... until you hit the end of the results"). 'done' leaves that kind out.
  async search(site, text, me, full, from = {}) {
    const raw = String(text || '').trim().slice(0, 240);
    const admin = !!me && isAdmin(me), mine = me ? me.id : 0, nU = full ? 20 : 6, nP = full ? 30 : 6;
    const uDone = !!full && from.u === 'done', pDone = !!full && from.p === 'done';
    // how long each part took (Shervin, 16 December 2026, 12:10 pm: make search itself faster): a search slower than 1.2 seconds
    // says in the log where its time went, so the slowest part is the one made faster
    const clock = { t0: Date.now(), at: Date.now(), parts: [] }, lap = what => { const t = Date.now(); clock.parts.push(what + ' ' + (t - clock.at)); clock.at = t; };
    const uFrom = full && !uDone ? Math.max(0, Math.min(SEARCH_DEEP.u, Math.floor(Number(from.u) || 0))) : 0, pFrom = full && !pDone ? Math.max(0, Math.min(SEARCH_DEEP.p, Math.floor(Number(from.p) || 0))) : 0;
    const deep = uFrom + pFrom > 0 || uDone || pDone, capped = { u: false, p: false };
    let only = raw[0] === '@' ? 'users' : raw[0] === '#' ? 'posts' : '';
    if (uDone) only = only === 'users' ? 'none' : 'posts';
    if (pDone) only = only === 'posts' || only === 'none' ? 'none' : 'users';
    const noU = only === 'posts' || only === 'none', noP = only === 'users' || only === 'none';
    // what was typed, taken apart
    const rest = [], marks = [], phrases = [], minus = [];
    let left = raw.replace(/^[@#]\s*/, '');
    left = left.replace(/(^|\s)-"([^"]{1,80})"/g, (m, sp, x) => { minus.push(x.trim().toLowerCase()); return sp; });
    left = left.replace(/"([^"]{1,80})"/g, (m, x) => { if (x.trim()) phrases.push(x.trim().toLowerCase()); return ' '; });
    for (const tok of left.split(/\s+/).filter(Boolean)) {
      const m = /^([:;.,])([@#])([A-Za-z0-9]{1,55})$/.exec(tok), no = /^-([\p{L}\p{N}][\p{L}\p{N}'-]{0,60})$/u.exec(tok);
      if (m) marks.push({ mark: m[1], sign: m[2], name: m[3] }); else if (no) minus.push(no[1].toLowerCase()); else rest.push(tok);
    }
    const s = rest.join(' ').toLowerCase().trim(), words = ((s + ' ' + phrases.join(' ')).match(/[\p{L}\p{N}]+/gu) || []).slice(0, 10);
    const out = { q: raw, users: [], posts: [], fuzzy: false };
    // the users and posts the restrictors name, and what each restrictor is called on the ledger
    const tt = await pub.types(q), named = [];
    if (marks.length) {
      const us = await q(`SELECT id, handle, name FROM mench.users WHERE lower(handle) = ANY($1)`, [marks.filter(x => x.sign === '@').map(x => x.name.toLowerCase())]);
      const ps = await q(`SELECT id, hashtag, creator FROM mench.posts WHERE lower(hashtag) = ANY($1)`, [marks.filter(x => x.sign === '#').map(x => x.name.toLowerCase())]);
      for (const x of marks) {
        const hit = x.sign === '@' ? us.find(u => u.handle.toLowerCase() === x.name.toLowerCase()) : ps.find(p0 => p0.hashtag.toLowerCase() === x.name.toLowerCase());
        const type = (x.sign === '@' ? tt.ref['@'] : tt.ref['#']).get(x.mark);
        named.push({ ...x, id: hit ? Number(hit.id) : 0, as: hit ? hit.handle || hit.hashtag : x.name, type: type && LIMITS.includes(type.id) ? type.name : '', owner: hit && hit.creator ? Number(hit.creator) : 0 });
      }
    }
    out.terms = { words: rest, phrases, minus, marks: named.map(x => ({ mark: x.mark + x.sign, name: x.as, type: x.type, found: !!x.id })) };
    if (named.some(x => !x.id || !x.type)) return out;        // a restrictor that names nothing narrows to nothing
    if (!words.length && !named.length) return out;
    if (!named.length && !phrases.length && (s.length < 2 && !/^\d+$/.test(s))) return out;
    // The narrowing, written once for a user row (u) and once for a post row (p), and added to every query below.
    // Ids are numbers read from the ledger just above; words the reader typed go in as parameters.
    const follow = (await followTypes(admin)).join(',') || '0', seen = [T.seen, T.start, T.cont].join(',');
    // each is a list read once (the people under a user, the posts that reference it, the posts joined to a post), not a look-up for every row
    const under = x => `(SELECT m.user_out FROM mench.links m WHERE m.user_in = ${x} AND m.type = ANY(ARRAY[${follow}]::bigint[]) AND m.post_in IS NULL AND m.post_out IS NULL)`;
    const belongs = { u: x => x.sign === '@' ? `(u.id = ${x.id} OR u.id IN ${under(x.id)})`
        : (admin || (mine && x.owner === mine) ? `u.id IN (SELECT v.user_in FROM mench.links v WHERE v.post_in = ${x.id} AND v.user_in IS NOT NULL AND v.type = ANY(ARRAY[${seen}]::bigint[]))` : 'false'),      // who viewed a post is its author's to know
      p: x => x.sign === '@' ? `(p.creator = ${x.id} OR p.creator IN ${under(x.id)} OR p.id IN (SELECT r.post_in FROM mench.links r WHERE r.user_in = ${x.id} AND r.post_in IS NOT NULL AND r.user_out IS NULL AND r.post_out IS NULL))`
        : `(p.id = ${x.id} OR p.id IN (SELECT j.post_out FROM mench.links j WHERE j.post_in = ${x.id} AND j.post_out IS NOT NULL AND j.user_in IS NULL AND j.user_out IS NULL)
            OR p.id IN (SELECT j.post_in FROM mench.links j WHERE j.post_out = ${x.id} AND j.post_in IS NOT NULL AND j.user_in IS NULL AND j.user_out IS NULL))` };
    const hay = { u: `lower(u.handle || ' ' || coalesce(u.name, '') || ' ' || coalesce(u.bio, ''))`, p: `lower(p.hashtag || ' ' || coalesce(p.body, ''))` };
    const likeAny = x => '%' + x.replace(/[\\%_]/g, '\\$&') + '%';
    const narrow = (k, at, loose = false) => {                // k: 'u' or 'p'; at: the number of the next free parameter; loose: found by a value, which holds the quoted words itself
      const parts = [], args = [], set = m => named.filter(x => x.mark === m).map(belongs[k]);
      if (set(':').length) parts.push(set(':').join(' AND '));                            // all of these
      if (set(';').length) parts.push('(' + set(';').join(' OR ') + ')');                 // any of these
      if (set(',').length) parts.push('NOT (' + set(',').join(' OR ') + ')');             // none of these
      if (set('.').length) parts.push('NOT (' + set('.').join(' AND ') + ')');            // not all of these
      if (!loose) for (const ph of phrases) { parts.push(`${hay[k]} LIKE $${at + args.length}`); args.push(likeAny(ph)); }
      for (const no of minus) { parts.push(`${hay[k]} NOT LIKE $${at + args.length}`); args.push(likeAny(no)); }
      return { sql: parts.length ? ' AND ' + parts.map(x => '(' + x + ')').join(' AND ') : '', args };
    };
    const like = x => x.replace(/[\\%_]/g, '\\$&') + '%', compact = words.join(''), pre = like(s), cpre = like(compact);
    const tq = words.map(w => w + ':*').join(' & '), id = /^\d{1,15}$/.test(s) ? s : null, long = compact.length >= 3;
    const U = `u.id, u.handle, u.name, u.cover, left(coalesce(u.bio, ''), 160) AS bio, (SELECT count(*) FROM mench.posts c WHERE c.creator = u.id) AS posts`;
    const VIEWS = `coalesce((p.stats->>'${T.start}')::bigint, 0) + coalesce((p.stats->>'${T.cont}')::bigint, 0) + coalesce((p.stats->>'${T.seen}')::bigint, 0)`;
    // Each query is let give its own number on the first page; on a later one, enough to fill that page whole and one more.
    // One that gave all it was let give may have more (capped): the page says more is there.
    const users = async (where, tier, order, limit, args, loose) => { const n = narrow('u', args.length + 1, loose), L = deep ? uFrom + nU + 1 : limit;
      const rows = await q(`SELECT ${U}, ${tier} AS tier FROM mench.users u WHERE (${where})${n.sql}${quietUsers('u', raw, admin, mine)} ORDER BY ${order} LIMIT ${L}`, [...args, ...n.args]);
      if (rows.length >= L) capped.u = true;
      return rows; };
    const posts = async (where, tier, args, order = `tier DESC, ${VIEWS} DESC, p.id DESC`, limit = 60, loose = false) => { const n = narrow('p', 4 + args.length, loose), L = deep ? pFrom + nP + 1 : limit;
      const rows = await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$1')}) AS open, x.tier, lower(${TITLE('p.body')}) AS low, (${OPEN.replace('$L', '$1')} OR p.creator = $2 OR $3 OR ${GRANTED('p', '$2')}) AS may
      FROM (SELECT p.id, ${tier} AS tier FROM mench.posts p WHERE (${where})${n.sql} ORDER BY ${order} LIMIT ${L}) x JOIN mench.posts p ON p.id = x.id`, [LIMITS, mine, admin, ...args, ...n.args]);
      if (rows.length >= L) capped.p = true;                  // counted before the posts this reader may not open are left out
      return rows.filter(r => r.may); };
    if (!words.length) {                                      // restrictors alone: everything that belongs, the busiest first
      if (!noU) out.users = await users('true', '50', 'posts DESC, u.id', nU + 6, []);
      if (!noP) out.posts = await posts('true', '50', [], `${VIEWS} DESC, p.id DESC`);
    } else if (!searching.ready) {                            // the indexes are not there (yet): plain matching on names
      const any = '%' + pre;
      if (!noU) out.users = await users(`lower(u.handle) LIKE $1 OR lower(u.name) LIKE $1`, '60', 'posts DESC, u.id', nU, [any]);
      if (!noP) out.posts = await posts(`lower(p.hashtag) LIKE $4 OR lower(${TITLE('p.body')}) LIKE $4`, '60', [any]);
    } else {
      lap('setup');
      // the values on links are read while the names are (they need nothing the names find): the two longest parts side by side
      const vw = [...new Set([...rest.join(' ').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [], ...phrases])].filter(w => w.length >= 3).slice(0, 10);      // a quoted phrase is looked for whole
      const byValues = searching.values && (vw.length || /^[+\d\s().-]+$/.test(raw));      // words of three letters or more, or a phone number however it is typed
      const hitsSoon = byValues ? valueHits(vw, me, raw) : null;
      if (hitsSoon) hitsSoon.catch(() => {});                  // read below; a failure there is its own
      const [ua, ub, uc, pa, pb, pc] = await Promise.all([
        noU || !s ? [] : users(`lower(u.handle) LIKE $4 OR lower(u.handle) LIKE $3 OR lower(u.name) LIKE $3 OR u.id = $5`,
          `CASE WHEN u.id = $5 THEN 110 WHEN lower(u.handle) IN ($1, $2) THEN 100 WHEN lower(u.name) = $1 THEN 95 WHEN lower(u.handle) LIKE $4 THEN 80 ELSE 75 END`, 'tier DESC, posts DESC, length(u.handle), u.id', 12, [s, compact, pre, cpre, id]),
        noU ? [] : users(`${DOC(U_NAME('u.'))} @@ to_tsquery('simple', $1)`, '60', 'posts DESC, length(u.handle), u.id', nU + 6, [tq]),
        noU || !long ? [] : users(`${DOC(U_BIO('u.'))} @@ to_tsquery('simple', $1)`, '30', 'posts DESC, u.id', 12, [tq]),
        noP || !s ? [] : posts(`lower(p.hashtag) LIKE $5 OR p.id = $6`, `CASE WHEN p.id = $6 THEN 110 WHEN lower(p.hashtag) = $4 THEN 100 ELSE 80 END`, [compact, cpre, id], undefined, 40),
        noP ? [] : posts(`${DOC(P_NAME('p.'))} @@ to_tsquery('simple', $4)`, '60', [tq]),
        noP || !long ? [] : posts(`${DOC(P_TEXT('p.'))} @@ to_tsquery('simple', $4)`, '30', [tq])]);
      lap('names');
      for (const r of pb) if (r.low === s) r.tier = 95; else if (s && String(r.low || '').startsWith(s)) r.tier = 75;      // a title that is, or opens with, what was typed
      out.users = [...ua, ...ub, ...uc]; out.posts = [...pa, ...pb, ...pc];
      // the values on links (valueHits): what was found by a value is shown with it, a little below what was found by its name
      if (byValues) {
        // every word in one value first; finding nothing so, each word on its own, and what holds every word in its values or its
        // name is kept (a listing called "Listing" whose nickname is SL2, for "listing sl2")
        let hits = await hitsSoon, spread = null; lap('values');
        if (hits.length >= 600) { capped.u = true; capped.p = true; }      // valueHits reads 600 at most
        if (!hits.length && vw.length > 1 && vw.length <= 4 && !/^[+\d\s().-]+$/.test(raw)) { const each = await Promise.all(vw.map(w => valueHits([w], me))); hits = [...each].sort((a, b) => a.length - b.length).flat(); spread = each.map(hs => new Set(hs.map(h => String(h.post_in ?? h.post_out ?? 'u' + h.user_out)))); }
        const holds = (r, key, hay) => !spread || vw.every((w, i) => spread[i].has(key) || hay.includes(w));
        // a value in what the thing is called (a nickname, a title, a name) first, and among those the one that is what was typed,
        // then one that opens with it; then any other value, in the same order
        const E = await pms.engine.ids().catch(() => null), named$ = new Set(E ? ['Nickname', 'Title', 'FullName', 'ConfirmationCode', 'TaskTitle', 'GuestName'].map(k => Number(E.field.get(k))).filter(Boolean) : []);
        const whole = (s + ' ' + phrases.join(' ')).trim(), rank = h => { const low = String(h.value || '').replace(/\s+/g, ' ').trim().toLowerCase(); const at = low === whole ? 2 : whole && low.startsWith(whole) ? 1 : 0; return named$.has(Number(h.user_in)) ? [86, 89, 90][at] : [65, 75, 80][at]; };
        const byUser = new Map(), byPost = new Map(), keep = (m, id, h) => { const had = m.get(id); if (!had || rank(h) > rank(had)) m.set(id, h); };
        for (const h of hits) { if (minus.some(no => String(h.value || '').toLowerCase().includes(no))) continue; const pid = h.post_in ?? h.post_out; if (pid != null) keep(byPost, String(pid), h); else if (h.user_out != null) keep(byUser, String(h.user_out), h); }
        const [vu, vp] = await Promise.all([
          noU || !byUser.size ? [] : users(`u.id = ANY($1::bigint[])`, '65', 'posts DESC, u.id', 60, [[...byUser.keys()]], true),
          noP || !byPost.size ? [] : posts(`p.id = ANY($4::bigint[])`, '65', [[...byPost.keys()]], undefined, 60, true)]);
        lap('valued');
        const fields = [...new Set(hits.map(h => Number(h.user_in)).filter(Boolean))];
        const fname = new Map(fields.length ? (await q(`SELECT id, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = ANY($1::bigint[])`, [fields])).map(r => [Number(r.id), r.name]) : []);
        const said = h => ({ field: fname.get(Number(h.user_in)) || '', value: String(h.value || '').replace(/\s+/g, ' ').trim().slice(0, 160) });
        for (const r of vu) { const h = byUser.get(String(r.id)); r.tier = rank(h); r.matched = said(h); }
        for (const r of vp) { const h = byPost.get(String(r.id)); r.tier = rank(h); r.matched = said(h); }
        await importedNames(vu, me); lap('imported');
        out.users.push(...vu.filter(r => holds(r, 'u' + r.id, (r.handle + ' ' + (r.name || '') + ' ' + (r.title || '') + ' ' + (r.bio || '')).toLowerCase())));
        out.posts.push(...vp.filter(r => holds(r, String(r.id), (r.hashtag + ' ' + (r.body || '')).toLowerCase())));
      }
      if (searching.fuzzy && !deep && !named.length && !phrases.length && !minus.length && out.users.length + out.posts.length < 3 && compact.length >= 4) {      // almost nothing: names spelled nearly the same
        const G = searching.trgm, NEAR = `OPERATOR(${G}.%)`;
        const [fu, fp] = await Promise.all([
          noU ? [] : q(`SELECT ${U}, 20 AS tier FROM mench.users u WHERE (lower(u.handle) ${NEAR} $1 OR lower(coalesce(u.name, '')) ${NEAR} $2)${quietUsers('u', raw, admin, mine)}
            ORDER BY greatest(${G}.similarity(lower(u.handle), $1), ${G}.similarity(lower(coalesce(u.name, '')), $2)) DESC, u.id LIMIT 5`, [compact, s]),
          noP ? [] : posts(`lower(p.hashtag) ${NEAR} $4`, '20', [compact], `${G}.similarity(lower(p.hashtag), $4) DESC, p.id DESC`, 8)]);
        out.fuzzy = fu.length + fp.length > 0 && out.users.length + out.posts.length === 0;
        out.users.push(...fu); out.posts.push(...fp);
      }
    }
    // one row for each, in its best tier; within a tier the busiest and most viewed first
    const best = (rows, weight) => { const m = new Map(); for (const r of rows) { const k = String(r.id), had = m.get(k); if (!had || Number(r.tier) > Number(had.tier)) m.set(k, r); }
      return [...m.values()].sort((a, b) => Number(b.tier) - Number(a.tier) || weight(b) - weight(a) || Number(b.id) - Number(a.id)); };
    const views = r => Number((r.stats || {})[T.start] || 0) + Number((r.stats || {})[T.cont] || 0) + Number((r.stats || {})[T.seen] || 0);
    const served = full ? servedFor(deep ? String(from.sid || '') : '') : null;
    const rankedU = best(out.users, r => Number(r.posts)).filter(r => !served || !served.u.has(String(r.id))), topU = rankedU.slice(0, nU);
    if (served) for (const r of topU) served.u.add(String(r.id));
    lap('ranked');
    await importedNames(topU.filter(r => r.opens === undefined), me);      // an imported object found by its name too: its title, and its window
    lap('named');
    out.users = topU.map(u => ({ id: Number(u.id), handle: u.handle, name: u.title || u.name || '', cover: u.cover || '', bio: String(u.bio || '').split('\n')[0], posts: Number(u.posts), matched: u.matched, opens: u.opens || undefined }));
    lap('people');
    // the people's counts and the posts' cards, side by side
    const countsSoon = full ? countsOf(out.users.map(u => u.id), admin) : null;
    if (countsSoon) countsSoon.catch(() => {});
    const rankedP = best(out.posts, views).filter(r => !served || !served.p.has(String(r.id))), chosen = rankedP.slice(0, nP);
    if (served) for (const r of chosen) served.p.add(String(r.id));
    const byValue = new Map(chosen.filter(r => r.matched).map(r => [String(r.id), r.matched]));
    lap('counts');
    const cards = (await present(chosen, { embeds: full === 'page' })).map(c => byValue.has(String(c.id)) ? { ...c, matched: byValue.get(String(c.id)) } : c);
    if (full) { const cs = await countsSoon; out.users = out.users.map(u => ({ ...u, counts: cs.get(u.id) })); }      // on the search page a user shows its counts, as a post does
    lap('cards');
    const lit = [...new Set([...(s.match(/[\p{L}\p{N}]+/gu) || []), ...phrases.flatMap(x => x.match(/[\p{L}\p{N}]+/gu) || [])])];
    const snip = body => { const low = body.toLowerCase(); let at = -1; for (const w of lit) { const i = low.search(new RegExp('(^|[^\\p{L}\\p{N}])' + w, 'u')); if (i >= 0 && (at < 0 || i < at)) at = i; }
      return at < 0 ? '' : (at > 40 ? '…' : '') + body.slice(Math.max(0, at - 40), at + 90).replace(/\s+/g, ' ').trim() + (at + 90 < body.length ? '…' : ''); };
    out.posts = full ? cards : cards.map(c => ({ id: c.id, hashtag: c.hashtag, title: c.title, limited: c.limited, author: { handle: c.author.handle, name: c.author.name },
      snippet: lit.every(w => (c.title + ' ' + c.hashtag).toLowerCase().includes(w)) ? '' : snip(c.text) || (c.matched ? (c.matched.field ? c.matched.field + ': ' : '') + c.matched.value : '') }));
    // the apps whose name or handle holds every word (Shervin, 8 December): a third kind of result, which opens the app at
    // its address (/handle). The same user is listed among the users too (@handle), for its profile.
    const appWords = [...rest, ...phrases].map(w => w.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')).filter(Boolean);
    out.apps = [];
    // on the search page: where the next page starts, and whether there is one. A kind ends when it has no more ranked past
    // this page and no query of it was cut short (on a later page a query is let give past the page, so that is the same); the reading stops deep down (SEARCH_DEEP), and says so (out.deepest)
    if (full) {
      // rankedU and rankedP are what was not shown before this page; past this page, what is left of them, or a query cut short
      const more = (ranked, n, cut, done, size, deepest) => !done && (ranked.length > n || cut) && size < deepest;
      out.more = { u: more(rankedU, nU, capped.u, noU, served.u.size, SEARCH_DEEP.u), p: more(rankedP, nP, capped.p, noP, served.p.size, SEARCH_DEEP.p) };
      out.next = { u: out.more.u ? served.u.size : 'done', p: out.more.p ? served.p.size : 'done', sid: served.sid };
      out.deepest = (!noU && served.u.size >= SEARCH_DEEP.u && (rankedU.length > nU || capped.u)) || (!noP && served.p.size >= SEARCH_DEEP.p && (rankedP.length > nP || capped.p));
    }
    if (!deep && !noU && appWords.length && !named.length) {
      const hid = await born.idOf(q, 'HiddenApp').catch(() => 0), hidden = new Set(hid ? (await q(`SELECT user_out FROM mench.links WHERE user_in = $1 AND type = $2 AND post_in IS NULL AND post_out IS NULL`, [hid, pub.INCLUDE])).map(x => Number(x.user_out)) : []);
      const apps = await q(`SELECT u.id, u.handle, u.name, u.cover, u.bio FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL`, [APPS_HOME, pub.INCLUDE]);
      out.apps = apps.filter(u => !hidden.has(Number(u.id)) && appWords.every(w => (u.handle + ' ' + (u.name || '')).toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, '').includes(w)))
        .sort((x, y) => (x.handle.toLowerCase() === appWords.join('') ? 0 : 1) - (y.handle.toLowerCase() === appWords.join('') ? 0 : 1) || x.handle.length - y.handle.length).slice(0, 6)
        .map(u => ({ handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: String(u.bio || '').split('\n')[0].slice(0, 200), href: '/' + u.handle.toLowerCase() }));
    }
    lap('apps');
    if (Date.now() - clock.t0 > 1200 || process.env.MENCH_SEARCH_TIMES) console.log('[search] ' + (Date.now() - clock.t0) + ' ms' + (full ? ' (page' + (deep ? ', later' : '') + ')' : '') + ': ' + clock.parts.filter(x => !/ [0-9]$| [0-9]{2}$/.test(x)).join(', '));      // only the parts that took 100 ms or more
    return out;
  }
};

/* ---------- the About page as plain text ---------- */
// What /about.md and /llms.txt answer is the About app's own file (apps/3895523.js). It is handed what the About page
// shows, read live from the ledger as the page reads it.
const aboutPage = require('./apps/3895523')({ about: site => api.about(site), T });

/* ---------- search: what is indexed, and making sure the indexes are there ---------- */
// The words inside a name ("AtlasCamp2025" is "atlas camp 2025"), the name itself, and the title or the text beside them.
const U_NAME = a => `mench.words(${a}handle) || ' ' || lower(${a}handle) || ' ' || coalesce(${a}name, '')`, U_BIO = a => `coalesce(${a}bio, '')`;
const P_NAME = a => `mench.words(${a}hashtag) || ' ' || lower(${a}hashtag) || ' ' || coalesce(${pub.TITLE_INDEXED(a + 'body')}, '')`, P_TEXT = a => `coalesce(${a}body, '')`;
const DOC = text => `to_tsvector('simple', ${text})`;
const searching = { ready: false, fuzzy: false, trgm: '', values: false };   // trgm: the schema the pg_trgm extension lives in
// The values on links (Shervin, 11 December 2026, 11:30 pm: "it doesn't just search the main objects of the user and post,
// but it also searches all the link values of those users and posts"). Every word of three letters or more must be in one
// value, read through the index on the words inside values (chains_value_like; a link's id is the id of the chain that wrote
// it, so only live links answer). Which values a reader may find is said just below. A value finds the post it is on, or
// else the user it was written to (a listing by its nickname, say); a post is shown only to whoever may open it (search's own check).
// Who finds what by a value (Shervin, 13 December 2026, 12:19 pm: "As an administrator who is assigned to the superpower of
// ideation, I need to be able to search all emails, phone numbers, and any other data point on chain. For any other user,
// they should also be able to search for all the link values of all the users that they have access to as an admin."):
//   - a value any list shows: everyone, as before;
//   - a member's email or phone (the two contact fields): an administrator, for every user; anyone else, for themselves
//     and for the users they made, which is the authority over a user the rest of the code goes by;
//   - what a connection brought in (a guest's name, email, phone, a booking's code): an administrator, for every
//     connection; anyone else, for the connections they read in the project they are in, as before;
//   - a credential, a key, a draft, a vault entry, what a member keeps on their Follow of an app: nobody.
// The wider reading is for a person signed in on the site: an API key, a loop and an AI app search as a visitor would.
const valuesBusy = { said: 0, n: 0 };                         // when the log last said a search went without values, and how many did since
async function valueHits(words, me, raw = '') {
  await privateFields();
  const onSite = !!me && !me.viaKey && !me.viaLoop, admin = onSite && isAdmin(me), mine = onSite ? Number(me.id) : 0;
  const hidden = [...SECRET_FIELDS, ...privateValues.fields], imported = [...privateValues.imported], contacts = [EMAIL, PHONE];
  const never = [...new Set([...SECRET_FIELDS, ...privateValues.listed])].filter(f => f !== EMAIL && f !== PHONE);
  const keepers = me && imported.length && !admin ? await portfolio.keepersOf(me).catch(() => []) : [];
  // a phone number is found by its digits, however it was typed or kept (604-555-0123 finds +1 604 555 0123): looked for
  // among the phone fields alone, since a run of digits is in a great many other values
  const digits = /^[+\d\s().-]+$/.test(String(raw).trim()) ? String(raw).replace(/\D/g, '') : '';
  let phones = [];
  if (digits.length >= 5) { const E = await pms.engine.ids().catch(() => null); phones = [PHONE, ...(E ? ['Phone', 'OtherPhones'].map(k => Number(E.field.get(k))).filter(Boolean) : [])]; }
  // $1 the Follow type, $2 every hidden field, $3 what connections brought in, $4 the connections this reader reads,
  // $5 what nobody searches, $6 the contact fields, $7 an administrator, $8 the reader
  const MAY = `l.type <> $1 AND NOT (l.type = ANY($5::bigint[])) AND NOT (coalesce(l.user_in, 0) = ANY($5::bigint[])) AND (l.user_out IS NOT NULL OR l.post_in IS NOT NULL OR l.post_out IS NOT NULL)
        AND (NOT (coalesce(l.user_in, 0) = ANY($2::bigint[]))
          OR (l.user_in = ANY($3::bigint[]) AND ($7::boolean OR l.creator = ANY($4::bigint[])))
          OR (l.user_in = ANY($6::bigint[]) AND ($7::boolean OR ($8::bigint > 0 AND (l.user_out = $8 OR EXISTS (SELECT 1 FROM mench.users o WHERE o.id = l.user_out AND o.creator = $8))))))`;
  const args = [Number(social.TYPE.follow), hidden, imported, keepers, never, contacts, admin, mine];
  const SHOWN = `l.user_in, l.user_out, l.post_in, l.post_out, coalesce(l.user_in = ANY($3::bigint[]), false) AS imported, coalesce(l.user_in = ANY($6::bigint[]), false) AS contact`;
  // the ledger's own two connections (see slowPool): reading values never holds up the rest of the site. When both are
  // taken for longer than a reader waits (eight seconds), the search answers without what values would have found, as it
  // does when a statement runs out of time. It used to fail whole, and with it whatever had asked: on 15 December 2026 a
  // post asked of 44 models at once had 22 answers fail here, each one searching for what is around the post.
  let client = null;
  try { client = await (slowPool || pool).connect(); }
  catch (e) {
    if (Date.now() - valuesBusy.said > 60000) { console.error('[search] values: ' + e.message + ': left out of this search' + (valuesBusy.n ? ', and of ' + valuesBusy.n + ' more since this was last said' : '')); valuesBusy.said = Date.now(); valuesBusy.n = 0; }
    else valuesBusy.n++;
    return [];
  }
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL statement_timeout = 2500');      // a word in a great many values: the other passes answer without it
    const { rows } = !words.length ? { rows: [] } : await client.query(`SELECT ${SHOWN}, left(c.value, 300) AS value FROM mench.chains c JOIN mench.links l ON l.id = c.id
      WHERE c.value IS NOT NULL AND left(c.value, 6) <> 'enc:1:' AND ${words.map((w, i) => `lower(c.value) LIKE $${i + 9}`).join(' AND ')}
        AND ${MAY}
      LIMIT 600`, [...args, ...words.map(w => '%' + w.replace(/[\\%_]/g, '\\$&') + '%')]);
    const byDigits = !phones.length ? [] : (await client.query(`SELECT ${SHOWN}, left(l.value, 300) AS value FROM mench.links l
      WHERE l.user_in = ANY($9::bigint[]) AND l.value IS NOT NULL AND regexp_replace(l.value, '\\D', '', 'g') LIKE $10 AND ${MAY} LIMIT 200`, [...args, phones, '%' + digits + '%'])).rows;
    await client.query('COMMIT');
    // a word is found where a word starts (or where letters turn to digits, VAN2903), not in the middle of a number or a key;
    // and an email or a phone number written as some other value is not something to look people up by: it is found where
    // it is a contact this reader may search (above), or what a connection of theirs brought in, or by an administrator
    const seen = new Set(), one = r => { const k = [r.user_in, r.user_out, r.post_in, r.post_out, r.value].join(':'); if (seen.has(k)) return false; seen.add(k); return true; };
    return [...byDigits, ...rows.filter(r => words.every(w => startsIn(String(r.value || ''), w)) && (admin || r.imported || r.contact || !(contactish(String(r.value || '').trim()) || holdsEmail(String(r.value || '')))))].filter(one);
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    if (!/statement timeout|canceling statement/i.test(e.message)) console.error('[search] values: ' + e.message);
    return [];
  } finally { client.release(); }
}
const holdsEmail = v => /[^\s@<>"']+@[^\s@<>"']+\.[A-Za-z]{2,}/.test(v);      // an email anywhere in a longer value (an old list that kept one beside a note): not what a visitor looks people up by either
const contactish = v => /^\S+@\S+\.\S+$/.test(v) || (/^\+?[\d\s().-]+$/.test(v) && (v.match(/\d/g) || []).length >= 9 && !/^\d{4}-\d{2}-\d{2}/.test(v));      // an email, or a phone number (not a date)
function startsIn(value, w) {
  const low = value.toLowerCase(), L = /\p{L}/u, D = /\p{N}/u;
  for (let i = low.indexOf(w); i >= 0; i = low.indexOf(w, i + 1)) {
    const c = low[i - 1];
    if (i === 0 || !(L.test(c) || D.test(c)) || (L.test(c) && D.test(w[0])) || (D.test(c) && L.test(w[0]))) return true;
  }
  return false;
}
// What an imported object found by search is called (its title field, as the member's connections hold it), and which window
// opens it: a listing, a booking, a person
const PEOPLE_KINDS = ['Guests', 'TeamUsers', 'HomeOwners', 'Vendors', 'PhoneBook'], IMPORTED = /^S[0-9a-f]{14}$/;
async function importedNames(rows, me, admin = false) {
  const objs = rows.filter(r => IMPORTED.test(r.handle));
  if (!objs.length || !me) return;
  await privateFields();
  // an administrator signed in on the site reads every connection's (14 December 2026); anyone else, the connections they read
  const keepers = admin && !me.viaKey && !me.viaLoop ? (await q(`SELECT DISTINCT creator FROM mench.links WHERE user_out = ANY($1::bigint[]) AND post_in IS NULL AND post_out IS NULL`, [objs.map(r => Number(r.id))])).map(r => Number(r.creator)) : await portfolio.keepersOf(me).catch(() => []);
  if (!keepers.length) return;
  const E = await pms.engine.ids(), titles = ['Nickname', 'Title', 'FullName', 'ConfirmationCode', 'TaskTitle', 'GuestName'].map(k => Number(E.field.get(k))).filter(Boolean);
  const links = await q(`SELECT user_in, user_out, value FROM mench.links WHERE user_out = ANY($1::bigint[]) AND user_in = ANY($2::bigint[]) AND creator = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL`,
    [objs.map(r => Number(r.id)), [...titles, ...privateValues.kinds.keys()], keepers]);
  for (const r of objs) {
    const its = links.filter(l => Number(l.user_out) === Number(r.id));
    const t = titles.map(f => its.find(l => Number(l.user_in) === f && l.value)).find(Boolean), k = its.map(l => privateValues.kinds.get(Number(l.user_in))).find(Boolean) || '';
    if (t) r.title = String(t.value).replace(/\s+/g, ' ').trim().slice(0, 120);
    r.opens = k === 'Listings' ? 'listing' : k === 'Reservations' ? 'booking' : PEOPLE_KINDS.includes(k) ? 'person' : '';
  }
}
async function prepareSearch() {
  const run = async (sql, what) => { try { await q(sql); return true; } catch (e) { console.error('[search] ' + what + ': ' + e.message); return false; } };
  const t0 = Date.now();
  searching.ready = (await q(`SELECT bool_and(to_regclass('mench.' || i) IS NOT NULL) AS there FROM unnest('{users_name_search,users_bio_search,posts_name_search,posts_text_search}'::text[]) i`))[0].there;      // (db/schema.sql has them; db/keep.js makes what is missing)
  // names spelled nearly the same: an extension the database may or may not offer
  // (in the database's usual schema if this role may create there, otherwise beside the ledger)
  if (searching.ready) {
    await q(`CREATE EXTENSION IF NOT EXISTS pg_trgm`).catch(() => run(`CREATE EXTENSION IF NOT EXISTS pg_trgm SCHEMA mench`, 'near spellings are off (pg_trgm)'));
    const [x] = await q(`SELECT n.nspname AS at FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace WHERE e.extname = 'pg_trgm'`).catch(() => []);
    if (x && /^[a-z_][a-z0-9_]*$/.test(x.at)) {
      searching.trgm = x.at;
      searching.fuzzy = await run(`CREATE INDEX IF NOT EXISTS users_handle_like ON mench.users USING gin (lower(handle) ${x.at}.gin_trgm_ops)`, 'index for near handles')
        && await run(`CREATE INDEX IF NOT EXISTS users_name_like ON mench.users USING gin (lower(coalesce(name, '')) ${x.at}.gin_trgm_ops)`, 'index for near names')
        && await run(`CREATE INDEX IF NOT EXISTS posts_hashtag_like ON mench.posts USING gin (lower(hashtag) ${x.at}.gin_trgm_ops)`, 'index for near hashtags');
    }
  }
  console.log('[search] ' + (searching.ready ? 'text indexes ready' : 'plain matching only') + ', near spellings ' + (searching.fuzzy ? 'on' : 'off') + ', ' + (Date.now() - t0) + ' ms');
}

/* ---------- the ledger page: the indexes it reads the ledger by ---------- */
// The site's pages read the caches. One page reads mench.chains itself: the list of chains, newest first, narrowed by
// whatever its reader asks. Type, creator, domain and time each have an index that ends with the chain id, so a list
// narrowed by one of them is read from the index already in order, however rare or old its chains are. The four places
// where a chain names a user or a post have a plain index each: those chains are gathered first and put in order after.
// One more serves the order "longest values first". They are in db/schema.sql.
// A handle or a hashtag that changed keeps leading to its user or post (Shervin, 8 December): every chain that wrote the
// user or the post is still on the ledger under the name it had then. The newest chain written under an old name says
// whose it was; the answer is the name that user or post goes by today, or nothing if it is gone or nobody had it.
async function formerly(sign, name) {
  const key = (sign + String(name || '')).toLowerCase().slice(0, 130);
  if (!/^[@#][a-z0-9]{1,119}$/.test(key)) return null;
  const [c] = await q(`SELECT c.id, c.user_in, c.post_in FROM mench.chains c WHERE c.type ${sign === '@' ? '= 12274' : '= 12273'} AND c.type IN (12273, 12274)
    AND lower(left(split_part(c.value, E'\\n', 1), 130)) = $1`, [key]).then(rows => rows.sort((x, y) => Number(y.id) - Number(x.id)), () => []);      // no ORDER BY and LIMIT here: with them the planner walks every user chain backward instead of reading the index of names
  if (!c) return null;
  let id = sign === '@' ? (c.user_in || c.id) : (c.post_in || c.id);
  let [now] = sign === '@' ? await q(`SELECT handle AS name FROM mench.users WHERE id = $1`, [id]) : await q(`SELECT hashtag AS name FROM mench.posts WHERE id = $1`, [id]);
  if (!now && sign === '@') { const into = (await merging.mergedInto([id]).catch(() => new Map())).get(Number(id)); if (into) { id = into; [now] = await q(`SELECT handle AS name FROM mench.users WHERE id = $1`, [id]); } }      // a user merged into another: its old names lead to that one
  return now && now.name.toLowerCase() !== key.slice(1) ? now.name : null;
}
async function prepareLedger() {
  const t0 = Date.now(), made = [];
  const there = async name => (await q(`SELECT to_regclass($1) IS NOT NULL AS there`, ['mench.' + name]))[0].there;
  try {
    // the words inside values, found with the same extension that finds names spelled nearly the same. Its condition dates
    // from when some values were encrypted; it holds for every value now, and is kept so a ledger that has the index does not build it again
    if (searching.trgm && !(await there('chains_value_like'))) {
      await q(`CREATE INDEX IF NOT EXISTS chains_value_like ON mench.chains USING gin (lower(value) ${searching.trgm}.gin_trgm_ops) WHERE value IS NOT NULL AND left(value, 6) <> 'enc:1:'`);
      made.push('chains_value_like');
    }
    searching.values = !!searching.trgm && await there('chains_value_like');      // the values on links are searched once the index on them is there
    if (made.length) await q('VACUUM (ANALYZE) mench.chains');      // the planner learns the new indexes, and a count can be read from an index alone
    console.log('[ledger] indexes ready' + (made.length ? ': created ' + made.join(', ') : '') + ', ' + (Date.now() - t0) + ' ms');
  } catch (e) { console.error('[ledger] indexes: ' + e.message); }
}

/* ---------- messages: email through Amazon SES, texts through Twilio ---------- */
// Each goes through the connection the site uses (apps/3900164.siteuses.js; Shervin, 12 December 2026): an AWS connection for email, a
// Twilio connection for texts, made in Connectors by an administrator and followed by the site. A site that follows none
// uses the home site's. No setting of the server is read for either (Shervin, 13 December 2026: the AWS_* and TWILIO_*
// settings, kept one day as a way back in, are not read at all): where no connection serves a site, or one fails,
// nothing goes out and the reason is said. The ways back in are in the README, under "The connection a site uses".
// An email goes out from the address the site keeps for itself on the ledger, under @EmailUs (mail.js says how, and what
// happens when Amazon SES has not verified that address).
const mail = require('./mail');
// The key of the AWS connection a site uses, as Amazon's own SDK takes it: read from the ledger, where it is kept, and
// held here for a minute. Never logged. null where no connection serves the site.
const awsHeld = new Map();
async function awsOf(siteId) {
  if (!pool) return null;
  const via = await uses.of('AWS', siteId || HOME.id).catch(() => null);
  if (!via || !via.conn) return null;
  const had = awsHeld.get(via.conn.id);
  if (had && Date.now() - had.at < 60000) return had;
  try {
    const k = (await pms.clientFor(via.conn.id)).keys();
    if (!k.accessKeyId || !k.secretAccessKey || !k.region) return null;
    const got = { at: Date.now(), conn: via.conn, region: k.region, bucket: k.bucket || '', credentials: { accessKeyId: k.accessKeyId, secretAccessKey: k.secretAccessKey } };
    awsHeld.set(via.conn.id, got);
    return got;
  } catch (e) { console.error('[aws] the key of @' + via.conn.handle + ' could not be read: ' + quiet(e)); return null; }
}
// how email and texts last went out, said in the log when it changes: through which connection
const wentBy = {};
const went = (what, how) => { if (wentBy[what] !== how) { wentBy[what] = how; console.log('[' + what + '] ' + how); } };
const sesHeld = new Map();
function sesFor(via) {
  const { SESv2Client } = require('@aws-sdk/client-sesv2');
  const key = via.conn.id + '\n' + via.region + '\n' + via.credentials.accessKeyId;
  if (!sesHeld.has(key)) { if (sesHeld.size > 20) sesHeld.clear(); sesHeld.set(key, new SESv2Client({ region: via.region, credentials: via.credentials })); }
  return sesHeld.get(key);
}
async function sendEmail(to, subject, text, site, html) {
  const { SendEmailCommand } = require('@aws-sdk/client-sesv2');
  const via = await awsOf(site ? site.id : HOME.id);
  if (!via) throw new Error('no Amazon Web Services connection serves this site: connect one in Connectors and set the site to use it');
  const from = mail.sender(site, pool ? await under(LEDGER.emailUs).catch(() => []) : [], HOME.id);
  const out = await mail.send(async written => (await sesFor(via).send(new SendEmailCommand({ FromEmailAddress: written, Destination: { ToAddresses: [to] },
    Content: { Simple: { Subject: { Data: subject }, Body: { Text: { Data: text }, ...(html ? { Html: { Data: html } } : {}) } } } }))).MessageId, from);
  went('email', 'email goes out through the connection @' + via.conn.handle + ' (' + via.region + ')');
  if (out.refused) console.error('[email] Amazon SES has not verified the address site ' + (site ? site.id : '') + ' keeps under @EmailUs: sent from the default instead');
  return out.id;
}
// The number a site's texts go out from: what the site's follow of the connection says, else the account's first number that can text
const textsFrom = new Map();
async function numberOf(via, client) {
  if (via.value) return via.value;
  const had = textsFrom.get(via.conn.id);
  if (had && Date.now() - had.at < 600000) return had.from;
  const yes = v => v === true || v === 'true', n = (await client.numbers()).find(x => x && x.phone_number && x.capabilities && yes(x.capabilities.sms));
  const from = n ? String(n.phone_number) : '';
  textsFrom.set(via.conn.id, { at: Date.now(), from });
  return from;
}
async function sendText(to, body, site) {
  const via = pool ? await uses.of('twilio', site ? site.id : HOME.id).catch(() => null) : null;
  if (!via || !via.conn) throw new Error('no Twilio connection serves this site: connect one in Connectors and set the site to use it');
  if ((await pms.permOf(via.conn.id, 'PMSTexts')) !== 'write') throw new Error('the connection @' + via.conn.handle + ' has its Texts & Calls below Read and write, so nothing is sent through it');
  const client = await pms.clientFor(via.conn.id), from = await numberOf(via, client);
  if (!from) throw new Error('the account of the connection @' + via.conn.handle + ' has no number that can text');
  const sent = await client.send({ from, to, body });
  went('text', 'texts go out through the connection @' + via.conn.handle);
  return sent && sent.sid;
}
// A direct message, sent on to the member it is for at the email address they keep on the ledger. A member with no
// address gets none, and so does one who cannot be written to (the sender is refused before this, when either has muted
// or blocked the other). The words leave the ledger here: an email is read wherever the member reads their mail.
async function emailMessage(site, by, to, words, files) {
  const address = await contactOf(Number(to.id), EMAIL);
  if (!address) return;
  if (await quietNow(Number(to.id)).catch(() => false)) return console.log('[message] member ' + to.id + ' has notifications off: no email');      // snoozed or unsubscribed, in their own profile
  const n = mail.notice({ site: site.name, by, words, files, origin: 'https://' + site.host, messages: await pathOf('Messages') });
  if (DEV) return console.log('[dev] message email for member ' + to.id + ': ' + n.subject);
  await sendEmail(address, n.subject, n.text, site);
  console.log('[message] member ' + to.id + ' was sent the message by email');
}
/* ---------- the site key, and a member's email and phone number (see sitekey.js) ---------- */
// Nothing on the ledger is encrypted (Shervin, 10 December 2026): a member's email and phone are written as they read, under
// @EmailAddress and @Phone, and the database is private to whoever runs it. The site key signs sessions and codes.
const crypto = require('crypto');
const siteKey = require('./sitekey');
const { unseal, dropMemberKeys } = require('./db/unseal');
const { dropHash } = require('./db/nohash');
const { addApp } = require('./db/app');
const EMAIL = 3288, PHONE = 4783;                       // the fields a member's email and phone are stored under
let keyring = null;
// (a key is made only for a ledger with no member on it, a new Mench: where anyone has an email or a phone, a missing key
// is a lost one and is never replaced by a new one, see sitekey.js. MENCH_NEW_SITE_KEY=yes is for whoever means to.)
const newKeyAllowed = async () => process.env.MENCH_NEW_SITE_KEY === 'yes' || !(await q(`SELECT 1 FROM mench.links WHERE user_in = ANY($1::bigint[]) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL LIMIT 1`, [[EMAIL, PHONE]])).length;
// The site key lives in the setting MENCH_SITE_KEY (sitekey.js; Shervin, 12 December): until it is set, in mench.keyring,
// and the first start that has both drops the table once they match.
async function keys() { return keyring || (keyring = await siteKey.open(q, { given: process.env.MENCH_SITE_KEY, mayMake: newKeyAllowed, temporary: process.env.MENCH_DEV === '1' && !process.env.RENDER, log: line => console.log('[keys] ' + line) })); }
// the member keys that opened what was encrypted before 10 December: none left, and no table to hold them once the key is in the setting
const memberKeysLeft = async () => (await q(`SELECT to_regclass('mench.keyring') IS NOT NULL AS there`))[0].there ? Number((await q(`SELECT count(*) AS n FROM mench.keyring WHERE user_id <> 0`))[0].n) : 0;

/* ---------- limited posts: read only by who may read them ---------- */
// A post that carries any of the limits (publish.js) is read by its author and the members it names, with ;@ (Includes
// Any) or _@ (Admin User), by their own user, and by the members of the groups it names. Its words and the values on its
// links are on the ledger as they read; the server gives them to those readers and to nobody else. Administrators see
// that it is there, and who it names, but not what it says. Who is reading is known for the whole of a request (reader
// below), so every list that shows posts opens the ones this reader may read and no others.
const { AsyncLocalStorage } = require('async_hooks');
const reader = new AsyncLocalStorage(), readerNow = () => (reader.getStore() || {}).me || null;
// Which of these posts carry a limit
async function limitedOf(ids) {
  const list = [...new Set((ids || []).filter(Boolean).map(String))];
  if (!list.length) return new Set();
  return new Set((await q(`SELECT p.id FROM mench.posts p WHERE p.id = ANY($1::bigint[]) AND NOT (${OPEN.replace('$L', '$2')})`, [list, LIMITS])).map(r => String(r.id)));
}
// Which of these posts this member may open, by the post's own links: the ones they wrote, and the ones that name them.
async function mayOpen(rows, me) {
  const out = new Set();
  if (!me || !rows.length) return out;
  for (const r of rows) if (Number(r.creator) === me.id) out.add(String(r.id));
  const ids = rows.filter(r => !out.has(String(r.id))).map(r => r.id);
  if (ids.length) for (const r of await q(`SELECT p.id FROM mench.posts p WHERE p.id = ANY($1) AND ${GRANTED('p', '$2')}`, [ids, me.id])) out.add(String(r.id));
  return out;
}
// The words of posts for this reader: { bodies: row id → text (null for a limited post they may not open), limited, opened }
async function readFor(rows, me = readerNow()) {
  const limited = await limitedOf(rows.map(r => r.id)), opened = await mayOpen(rows.filter(r => limited.has(String(r.id))), me), bodies = new Map();
  for (const r of rows) bodies.set(String(r.id), !limited.has(String(r.id)) || opened.has(String(r.id)) ? r.body : null);
  return { bodies, limited, opened };
}
const bodiesFor = async (rows, me = readerNow()) => (await readFor(rows, me)).bodies;
// one post's words for the server's own use on a reader's behalf (an AI asked by them, the editor of its author)
const bodyFor = async (row, me) => (await bodiesFor([row], me)).get(String(row.id));
pub.limitWith({ limits: LIMITS });

/* ---------- values no list shows ---------- */
// A link's value is shown by every list of links, except these: a member's email and phone (by their field), what a
// member keeps on their Follow of an app (its key), and the value of any field placed under @PrivateValues on the ledger
// (a credential, a key, a draft: every field whose values were encrypted until 10 December), and every field
// and kind of the model a connection writes what it brings in by (apps/3900164.pmsmodel.js). The code that needs such a value reads it
// where it is; no list, page or download shows it.
const SECRET_FIELDS = new Set([EMAIL, PHONE, 30860, 30859, 44355, 44354]);      // the contacts, and four fields that once held service secrets
const privateValues = { fields: new Set(), imported: new Set(), listed: new Set(), kinds: new Map(), at: -1, id: 0 };      // listed: what is placed under @PrivateValues itself (credentials, keys, drafts): never searched by anyone
async function privateFields() {
  const v = await pulse().catch(() => 0);
  if (privateValues.at === v) return privateValues.fields;
  const id = privateValues.id || (privateValues.id = await born.idOf(q, 'PrivateValues').catch(() => 0));
  let model = [], fields = [], kinds = new Map();
  try { const E = await pms.engine.ids(); fields = [...E.field.values()].map(Number).filter(Boolean); kinds = new Map([...E.kind].map(([k, i]) => [Number(i), k]).filter(([i]) => i)); model = [...fields, ...kinds.keys()]; } catch (e) { model = []; }
  const listed = id ? (await q(`SELECT user_out FROM mench.links WHERE user_in = $1 AND type = $2 AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [id, pub.INCLUDE])).map(r => Number(r.user_out)) : [];
  // the fields an operator added in a PMS (the users a connection marks under @ListingCustomFields or @ReservationCustomFields):
  // what a connection brought in, as every other field of the model, though the unsealing of 10 December placed most of them
  // under @PrivateValues with the secrets (Shervin, 14 December 2026, 4:50 pm: their values should show to him, and be found)
  let custom = [];
  // a listing's license (its numbers, the holder's email and phone), kept under @PrivateValues too: data about a listing, read
  // as what a connection brought in is, never a secret
  for (const h of ['LicenseLocalNumber', 'LicenseLocalExpires', 'LicenseFederalNumber', 'LicenseFederalExpires', 'LicenseEmail', 'LicensePhone']) { const i = await born.idOf(q, h).catch(() => 0); if (i) custom.push(Number(i)); }
  try { const E = await pms.engine.ids(), lists = ['ListingCustomFields', 'ReservationCustomFields'].map(k => Number(E.kind.get(k))).filter(Boolean);
    if (lists.length) custom.push(...(await q(`SELECT DISTINCT user_out FROM mench.links WHERE user_in = ANY($1::bigint[]) AND type = $2 AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [lists, pub.INCLUDE])).map(r => Number(r.user_out))); } catch (e) { /* the model is not on the ledger yet */ }
  privateValues.fields = new Set([...listed, ...model, ...custom]);
  // what a connection brought in (its data fields): private, but read by the members of the workspaces it is shared with, so
  // search finds it for them (Shervin, 11 December, 11:30 pm). Never a value listed under @PrivateValues, nor a contact or a
  // secret field, nor an object's identity (a blind key)
  privateValues.imported = new Set([...fields.filter(f => !listed.includes(f)), ...custom].filter(f => !SECRET_FIELDS.has(f)));
  privateValues.kinds = kinds; privateValues.listed = new Set(listed.filter(f => !custom.includes(f)));
  privateValues.at = v;
  return privateValues.fields;
}
// whether a link's value is kept out of lists (call privateFields() once before, in the same request)
const hiddenValue = r => !!r && (Number(r.type) === social.TYPE.follow || SECRET_FIELDS.has(Number(r.user_in)) || privateValues.fields.has(Number(r.user_in)));
// Which of those values this reader may read where a list shows them (Shervin, 14 December 2026, 4:52 pm: "As the admin and
// the owner of that user, I should be able to see all the private values and also search for them"). The same rule as search:
//   - a member's email or phone: an administrator, for every user; anyone else, for themselves and the users they made;
//   - what a connection brought in (its fields, and the fields an operator added in the PMS): an administrator, for every
//     connection; anyone else, for the connections they read in the project they are in;
//   - a credential, a key, a draft, a vault entry, a connection's own state, what a member keeps on their Follow
//     of an app: nobody, administrators included. A secret is never shown again once it is sent.
// Only for a member signed in on the site: an API key, a loop and an AI app read lists as before. Rows need user_in, type,
// creator (who wrote the link), user_out and made (who made the user it is about). Call privateFields() first.
async function valueOpener(me) {
  const onSite = !!me && !me.viaKey && !me.viaLoop, admin = onSite && isAdmin(me), mine = onSite ? Number(me.id) : 0;
  if (!onSite) return () => false;
  const keepers = admin ? null : new Set((await portfolio.keepersOf(me).catch(() => [])).map(Number));
  return r => {
    if (!r || Number(r.type) === social.TYPE.follow) return false;
    const f = Number(r.user_in);
    if (f === EMAIL || f === PHONE) return admin || Number(r.user_out) === mine || Number(r.made) === mine;
    if (privateValues.imported.has(f)) return admin || keepers.has(Number(r.creator));
    return false;
  };
}

// Who signs in with this email or phone number, and where a member can be reached.
// A member's email or phone, by its one plain form under its field: the one who had it first, when several do.
// One phone number, however it is typed or kept (Shervin, 13 December 2026, 1:53 pm): "The +1 or 1 country code should not
// be required, and the + sign ... should not be required. And those should map to the same phone numbers." A number is
// looked up in its plain form first (+ and its digits), then as it may have been kept before that form was the rule:
// without the +, and a North American one without its 1; last, by its digits alone, for one kept with spaces or dashes.
const phoneForms = text => { const d = String(text || '').replace(/\D/g, ''); return !d ? [] : [...new Set(['+' + d, d, ...(d.length === 11 && d[0] === '1' ? [d.slice(1), '+' + d.slice(1)] : [])])]; };
async function memberBy(run, field, text) {
  if (![EMAIL, PHONE].includes(Number(field)) || !text) return null;
  const phone = Number(field) === PHONE, forms = phone ? phoneForms(text) : [String(text)];
  const [r] = await run(`SELECT l.user_out AS id FROM mench.links l JOIN mench.users u ON u.id = l.user_out
    WHERE l.user_in = ${Number(field)} AND l.value = ANY($1::text[]) AND l.user_out IS NOT NULL AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id LIMIT 1`, [forms]);      // the field written out, so the index of contacts (start) is used
  if (r) return Number(r.id);
  // not in any plain form: one kept as it was once typed (an email in capitals, a number with spaces, brackets or dashes)
  const [s] = await run(`SELECT l.user_out AS id FROM mench.links l JOIN mench.users u ON u.id = l.user_out
    WHERE l.user_in = ${Number(field)} AND l.value IS NOT NULL AND left(l.value, 4) <> 'enc:' AND ${phone ? `l.value ~ '[^0-9+]' AND regexp_replace(l.value, '\\D', '', 'g') = ANY($1::text[])` : `l.value <> lower(btrim(l.value)) AND lower(btrim(l.value)) = ANY($1::text[])`}
      AND l.user_out IS NOT NULL AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id LIMIT 1`, [phone ? forms.filter(f => f[0] !== '+') : forms]);
  return s ? Number(s.id) : null;
}
// a member's own values under one of the two fields, newest first
const contactsOf = async (field, id) => (await q(`SELECT value FROM mench.links WHERE user_in = $1 AND user_out = $2 AND post_in IS NULL AND post_out IS NULL AND value IS NOT NULL ORDER BY id DESC LIMIT 4`, [field, id])).map(r => String(r.value));
const tidyContact = field => field === EMAIL ? siteKey.email : siteKey.phone;
async function findMember(contact) {
  const email = siteKey.email(contact), phone = email ? null : siteKey.phone(contact), field = email ? EMAIL : phone ? PHONE : 0, text = email || phone;
  const id = field ? await memberBy(q, field, text) : null;
  return id ? { id, field, text } : null;
}
async function ownContact(id) {
  try {
    const list = async field => [...new Set((await contactsOf(field, id)).map(tidyContact(field)).filter(Boolean))];
    return { emails: await list(EMAIL), phones: await list(PHONE) };
  } catch (e) { console.error('[contact] ' + quiet(e)); return null; }
}
async function contactOf(id, field) {
  for (const text of await contactsOf(field, id)) { const ok = tidyContact(field)(text); if (ok) return ok; }
  return null;
}

/* ---------- signing in: a one-time code by email or text, then a signed cookie ---------- */
const DEV = process.env.MENCH_DEV === '1' && !process.env.RENDER;      // on a developer's machine the code is printed instead of sent
const sha = text => crypto.createHash('sha256').update(text).digest('hex');
const sign = async text => crypto.createHmac('sha256', (await keys()).session).update(text).digest('base64url');
// How long a sign-in lasts is the ledger's: the value on the link to @LoginCookieExpiryDays (377 days). Browsers keep a
// cookie for 400 days at the most, and without a number on the ledger it is 30.
async function cookieDays() {
  try {
    const id = await born.idOf(q, 'LoginCookieExpiryDays');
    const [r] = id ? await q(`SELECT value FROM mench.links WHERE user_out = $1 AND user_in IS NOT NULL AND post_in IS NULL AND post_out IS NULL AND value ~ '^[0-9]{1,4}$' ORDER BY id DESC LIMIT 1`, [id]) : [];
    const n = r ? Number(r.value) : 0;
    return n >= 1 ? Math.min(n, 400) : 30;
  } catch (e) { return 30; }
}
async function sessionCookie(userId) {
  const days = await cookieDays(), body = userId + '.' + (Date.now() + days * 86400000);
  return 'mench_session=' + body + '.' + await sign(body) + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' + days * 86400;
}
// ---- Login As (Shervin, 13 December 2026, 11:08 pm) ----
// "allows the super admins who have the superpower of ideation to log in on behalf of any other user (to be able to test
// the system on their behalf ...). It would confirm that they're going to be logged out of themselves, and instead they're
// going to be logged in as that particular user." Only a member who holds @SuperpowerOfIdeation, signed in on the site
// itself (never through an API key, a loop or the API's gateway), and only as a member: someone who can sign in themselves,
// with an address or a number of their own. Never as another member who holds the superpower: that would let one
// of them act as another, the owner of the ledger included. The session made is the other member's own, as signing in
// makes it; who took it over, and when, is told to the server's log, and nothing of it is written on the ledger.
const signsIn = async id => { const c = await ownContact(id); return !!c && (c.emails.length + c.phones.length > 0); };
async function loginAsMay(me) {
  if (!me || me.viaKey || me.viaLoop) throw new pub.Say(Sx('SaySignInOnTheSiteFirst', "Sign in on the site first"));
  if (!(await holds(me.id, 'SuperpowerOfIdeation').catch(() => false))) throw new pub.Say(Sx('SayLoginAsIsForMembersWhoHoldTheSuperpowerOfIde427v', "Login As is for members who hold the superpower of Ideation"));
}
const ideationIds = async () => { const power = await powerId('SuperpowerOfIdeation'); return new Set(power ? (await q(`SELECT user_out FROM mench.links WHERE user_in = $1 AND type = ANY($2::bigint[]) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [power, [pub.INCLUDE, social.TYPE.follow]])).map(r => Number(r.user_out)) : []); };
// The members one may sign in as, whose handle or name holds the search (at most 40), and how many there are in all
async function loginAsList(me, text) {
  await loginAsMay(me);
  const held = await ideationIds(), words = String(text || '').trim().replace(/^@/, '').toLowerCase().slice(0, 80);
  const members = `SELECT DISTINCT u.id, u.handle, u.name, u.cover FROM mench.users u JOIN mench.links c ON c.user_out = u.id AND c.user_in = ANY($1::bigint[]) AND c.value IS NOT NULL AND c.post_in IS NULL AND c.post_out IS NULL`;
  const all = await q(members, [[EMAIL, PHONE]]), may = all.filter(u => Number(u.id) !== me.id && !held.has(Number(u.id)) && !ADMINS.has(Number(u.id)));
  const fit = words ? may.filter(u => (u.handle + ' ' + (u.name || '')).toLowerCase().includes(words)) : may;
  fit.sort((a, b) => String(a.name || a.handle).localeCompare(String(b.name || b.handle), undefined, { sensitivity: 'base' }));
  return { ok: true, total: may.length, found: fit.length, rows: fit.slice(0, 40).map(u => ({ handle: u.handle, name: u.name || '', cover: u.cover || '' })) };
}
async function loginAs(site, me, body) {
  await loginAsMay(me);
  const ref = String(body.user ?? '').trim().replace(/^@/, '');
  const [u] = !ref ? [] : await q(/^\d{1,18}$/.test(ref) ? `SELECT id, handle FROM mench.users WHERE id = $1` : `SELECT id, handle FROM mench.users WHERE lower(handle) = lower($1) ORDER BY id LIMIT 1`, [ref]);
  if (!u) throw new pub.Say(Sx('SayThereIsNoSuchMember', "There is no such member"));
  const id = Number(u.id);
  if (id === me.id) throw new pub.Say(Sx('SayThatIsYouAlready', "That is you already"));
  if (ADMINS.has(id) || await holds(id, 'SuperpowerOfIdeation').catch(() => true)) throw new pub.Say(Sx('SayNotAsAnotherMemberWhoHoldsTheSuperpowerOfIde8oqr', "Not as another member who holds the superpower of Ideation"));
  if (!(await signsIn(id))) throw new pub.Say(Sx('SayIsNotAMemberWhoSignsInSoNobodyCanSignInAsThe7qll', "@{} is not a member who signs in, so nobody can sign in as them", u.handle));
  if (body.confirmed !== true) throw new pub.Say(Sx('SaySigningInAsAnotherMemberIsConfirmedFirst', "Signing in as another member is confirmed first"));
  console.log('[loginas] member ' + me.id + ' (@' + me.handle + ') signed in as member ' + id + ' (@' + u.handle + ') on ' + site.host);
  await loginAsRecord(site, me.id, id, 'in');
  return { ok: true, handle: u.handle, cookie: await sessionCookie(id), back: await backCookie(me.id, id) };
}
// Back to me, a banner, and a record of each takeover (Shervin, 16 December 2026, 12:10 pm, saying yes to "a banner while
// you're signed in as someone else, a back to me button, and a record of each takeover on the ledger"):
//   mench_back      a second cookie set with the other member's session: who took it over, as whom, until when, signed with
//                   the site key under a word of its own, so it is never a session. While it names the member signed in, the
//                   page shows a banner, and Back to me signs the first member in again, if they still hold the superpower.
//                   Signing out ends it too. Twelve hours at most.
//   @LoginAsTakeover a hidden type of link, from the member who signed in as another to that member, written by them: "in"
//                   when they signed in as them, "back" when they came back to themselves
const BACK_HOURS = 12;
async function backCookie(by, as) {
  const body = by + '.' + as + '.' + (Date.now() + BACK_HOURS * 3600000);
  return 'mench_back=' + body + '.' + await sign('loginas-back.' + body) + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' + BACK_HOURS * 3600;
}
const BACK_GONE = 'mench_back=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT';
async function backOf(req, me) {
  const m = /(?:^|;\s*)mench_back=(\d+)\.(\d+)\.(\d+)\.([A-Za-z0-9_-]+)/.exec(req.headers.cookie || '');
  if (!m || !me || Number(m[2]) !== me.id || Number(m[3]) < Date.now()) return null;
  try {
    const want = Buffer.from(await sign('loginas-back.' + m[1] + '.' + m[2] + '.' + m[3])), got = Buffer.from(m[4]);
    if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
    const [u] = await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = $1`, [m[1]]);
    return u ? { id: Number(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '' } : null;
  } catch (e) { return null; }
}
async function loginAsRecord(site, by, as, said) {
  const type = await born.idOf(q, 'LoginAsTakeover').catch(() => 0);
  if (!type || !pool) return;
  const client = await pool.connect();
  try {
    await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
    await client.query(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [site.id, by, type, by, as, said]);
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); console.error('[loginas] the takeover was not written on the ledger: ' + quiet(e)); } finally { client.release(); }
}
async function loginAsBack(site, req, me) {
  const back = await backOf(req, me);
  if (!back) throw new pub.Say(Sx('SayYouDidNotSignInAsThisMemberWithLoginAsOrItWa25ip', "You did not sign in as this member with Login As, or it was more than {} hours ago: sign out, and in as yourself", BACK_HOURS));
  if (!(await holds(back.id, 'SuperpowerOfIdeation').catch(() => false))) throw new pub.Say(Sx('SayNoLongerHoldsTheSuperpowerOfIdeationSignOutA0qbh', "@{} no longer holds the superpower of Ideation: sign out, and in as yourself", back.handle));
  console.log('[loginas] member ' + back.id + ' (@' + back.handle + ') came back from member ' + me.id + ' (@' + me.handle + ') on ' + site.host);
  await loginAsRecord(site, back.id, me.id, 'back');
  return { ok: true, handle: back.handle, cookie: await sessionCookie(back.id) };
}
async function whoIs(req) {
  const m = /(?:^|;\s*)mench_session=(\d+)\.(\d+)\.([A-Za-z0-9_-]+)/.exec(req.headers.cookie || '');
  if (!m || !pool || Number(m[2]) < Date.now()) return null;
  try {
    const want = Buffer.from(await sign(m[1] + '.' + m[2])), got = Buffer.from(m[3]);
    if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
    const [u] = await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = $1`, [m[1]]);
    return u ? { id: Number(u.id), handle: u.handle, name: u.name, cover: u.cover || '', admin: ADMINS.has(Number(u.id)) } : null;
  } catch (e) { console.error('[session] ' + e.message); return null; }
}
// Pending codes and recent sends are kept in memory: a restart only means asking for a new code.
const codes = new Map(), sends = new Map();
function mayAsk(target, ip, now) {                      // per member: 5 an hour, 45 seconds apart. Per address: 30 an hour. Everyone: 300 an hour.
  if (sends.size > 5000) for (const [k, v] of sends) if (now - v[v.length - 1] > 3600000) sends.delete(k);
  const recent = key => (sends.get(key) || []).filter(t => now - t < 3600000);
  const a = recent(target), b = recent('from ' + ip), c = recent('everyone');
  if (a.length >= 5 || (a.length && now - a[a.length - 1] < 45000) || b.length >= 30 || c.length >= 300) return false;
  sends.set(target, [...a, now]); sends.set('from ' + ip, [...b, now]); sends.set('everyone', [...c, now]);
  return true;
}
const quiet = e => ((e && e.name ? e.name + ': ' : '') + String((e && e.message) || e)).replace(/\S+@\S+/g, '[address]').replace(/\+?\d[\d\s().-]{6,}\d/g, '[number]').slice(0, 240);
// A code goes to whoever asks: to a member at the address on their account, and to someone new at the address they typed,
// which is how a new account begins. The answer is the same either way, so nobody can test which addresses are members.
// Codes for people who are not members yet are rationed more tightly. A text goes to a number in any country, but texts
// to numbers that are not members' are rationed by where they go (see mayText): a sign-up form that texts the whole world
// is what "SMS pumping" fraud runs up bills through, and it shows as a burst of texts to one country or one range.
async function loginStart(site, body, ip) {
  const typed = String(body.contact || '').trim().toLowerCase().slice(0, 254), who = await findMember(typed), now = Date.now();
  const fresh = who ? null : siteKey.email(typed) ? { field: EMAIL, text: siteKey.email(typed) } : siteKey.phone(typed) ? { field: PHONE, text: siteKey.phone(typed) } : null;
  if (!mayAsk(who ? 'member ' + who.id : fresh ? fresh.text : typed, ip, now)) return { ok: false, error: Sx('SayPleaseWaitALittleBeforeAskingForAnotherCode', "Please wait a little before asking for another code") };
  if (!who && !fresh) return { ok: true };              // not an address at all
  for (const [k, v] of codes) if (v.until < now) codes.delete(k);
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0'), valid = Math.round(((await legend()).codeSeconds || 600) / 60);
  const words = (await legend()).words, called = (words.logincode || {}).name || 'sign-in code';
  // The code's own message is said as the ledger has it, like every text of the server (say.js). Words that lost the code,
  // through a text renamed with no place left for it, would lock everyone out: then it is said as it is written here.
  const withCode = (said, written) => Sx.carrying(said, written, code);
  const line = withCode(Sx('SayIsYourForItExpiresInMinutes8dop', "{} is your {} for {}. It expires in {} minutes.", code, called, site.name, valid), code + ' is your ' + called + ' for ' + site.name + '. It expires in ' + valid + ' minutes.');
  let field, to;
  if (who) {
    const reach = async f => who.field === f ? who.text : contactOf(who.id, f);
    field = body.by === 'text' ? PHONE : EMAIL; to = await reach(field);
    if (!to) { field = field === PHONE ? EMAIL : PHONE; to = await reach(field); }
    codes.set(who.text, { hash: sha(code), user: who.id, until: now + valid * 60000, tries: 0 });
    if (DEV) console.log('[dev] sign-in code for member ' + who.id + ' by ' + (field === PHONE ? 'text' : 'email') + ': ' + code);
  } else {
    field = fresh.field; to = fresh.text;
    if (field === PHONE && !mayText(to, now)) { console.log('[sign-in] a text to a new number was held back: too many to its country or range this hour'); return { ok: true }; }
    if (!mayInvite(ip, field === PHONE, now)) return { ok: false, error: Sx('SayPleaseWaitALittleBeforeAskingForAnotherCode', "Please wait a little before asking for another code") };
    codes.set(to, { hash: sha(code), user: 0, field, until: now + valid * 60000, tries: 0 });
    if (DEV) console.log('[dev] sign-up code by ' + (field === PHONE ? 'text' : 'email') + ': ' + code);
  }
  if (!DEV) (field === PHONE ? sendText(to, line, site) : sendEmail(to, withCode(Sx('SayIsYourFor13ed', "{} is your {} for {}", code, called, site.name), code + ' is your ' + called + ' for ' + site.name), line + '\n\n' + Sx('SayIfYouDidNotAskForItYouCanIgnoreThisMessage29ga', "If you did not ask for it, you can ignore this message."), site))
    .then(() => console.log('[sign-in] a code went out by ' + (field === PHONE ? 'text' : 'email') + (who ? '' : ' to someone new')), e => console.error('[sign-in] the code was not sent by ' + (field === PHONE ? 'text' : 'email') + ': ' + quiet(e)));
  return { ok: true };
}
// Texts to numbers that are not members' yet, by where they go. Outside North America: 6 an hour to one country (the
// first three digits), 3 an hour to one range (the first six). North America: 30 and 6. SMS_COUNTRIES, when set, lists
// the only calling codes new numbers are texted at ("1,44,61"); SMS_BLOCK lists prefixes that are never texted.
const texted = new Map();
const codesIn = text => String(text || '').split(/[^0-9]+/).filter(Boolean);
const SMS_ONLY = codesIn(process.env.SMS_COUNTRIES), SMS_BLOCK = codesIn(process.env.SMS_BLOCK);
function mayText(to, now = Date.now()) {
  const d = String(to).replace(/\D/g, ''), home = d.startsWith('1');
  if (!/^\+\d{8,15}$/.test(to)) return false;
  if (SMS_ONLY.length && !SMS_ONLY.some(c => d.startsWith(c))) return false;
  if (SMS_BLOCK.some(c => d.startsWith(c))) return false;
  const keys = [['country ' + d.slice(0, home ? 1 : 3), home ? 30 : 6], ['range ' + d.slice(0, home ? 7 : 6), home ? 6 : 3]];
  const recent = k => (texted.get(k) || []).filter(t => now - t < 3600000);
  if (keys.some(([k, most]) => recent(k).length >= most)) return false;
  if (texted.size > 5000) texted.clear();
  for (const [k] of keys) texted.set(k, [...recent(k), now]);
  return true;
}
const invited = new Map();                                 // codes sent to people who are not members: 6 an hour from one address; 200 emails and 40 texts an hour in all
function mayInvite(ip, byText, now) {
  const recent = key => (invited.get(key) || []).filter(t => now - t < 3600000);
  const mine = recent('from ' + ip), all = recent(byText ? 'texts' : 'emails');
  if (mine.length >= 6 || all.length >= (byText ? 40 : 200)) return false;
  if (invited.size > 5000) for (const [k, v] of invited) if (now - v[v.length - 1] > 3600000) invited.delete(k);
  invited.set('from ' + ip, [...mine, now]); invited.set(byText ? 'texts' : 'emails', [...all, now]);
  return true;
}
async function loginVerify(body) {
  const key = siteKey.email(body.contact) || siteKey.phone(body.contact) || '', c = codes.get(key), wrong = { ok: false, error: Sx('SayThatCodeIsNotRightOrItHasExpiredYouCanAskFor9o5i', "That code is not right, or it has expired. You can ask for a new one") };
  if (!c || c.until < Date.now()) return wrong;
  if (++c.tries > 5) { codes.delete(key); return wrong; }
  if (sha(String(body.code || '').replace(/\D/g, '')) !== c.hash) return wrong;
  codes.delete(key);
  if (c.user) { await backAgain(Number(c.user)).catch(() => {}); await checkAdmin(c.user).catch(e => console.error('[admins] member ' + c.user + ' was not checked: ' + e.message)); return { ok: true, cookie: await sessionCookie(c.user) }; }
  // someone new has shown the address is theirs: they are handed a pass, good for half an hour, to finish the account with
  const until = Date.now() + 1800000, pass = c.field + '.' + Buffer.from(key).toString('base64url') + '.' + until;
  return { ok: true, fresh: true, ticket: pass + '.' + await sign('signup:' + pass), suggest: c.field === EMAIL ? key.split('@')[0].replace(/[._-]+/g, ' ').replace(/\d+$/, '').trim().slice(0, 60) : '' };
}

/* ---------- a new member ---------- */
// What the earlier platform wrote when someone joined, written the same way: the user, with a picture drawn from the
// ledger's own @AnimalIcons and a handle made from the name; the address they proved, under @EmailAddress or
// @Phone; their place under @ActiveUsers; and their place under the site they joined on. The user is created by @Guest,
// as before, and the links are the member's own.
const GUEST = 14068, ACTIVE = 4430, ANIMALS = 12279, USER_CHAIN = 12274, HUMANS = 30820;      // HUMANS: @ActiveSubscriber ("Active Humans"), the group that holds @ActiveUsers and @EmailOnlyNoSMS
// A member's notifications are in one of the states the ledger lists under @NotificationLevel: @ActiveUsers, where every
// member starts, or one they chose in their profile (email only, snoozed for some months, unsubscribed until they sign in
// again). So a member is a user placed under any of them, not only under @ActiveUsers.
const NOTIFY = 28904, SNOOZE = { 28906: 1, 28907: 3, 28908: 6 }, UNTIL_BACK = 26583;      // the months each snooze lasts; "Unsubscribe (until I log back in)"
const members = async () => [ACTIVE, ...(pool ? await under(NOTIFY).catch(() => []) : []).map(x => x.id).filter(id => id !== ACTIVE)];
// Whether a member has asked not to be written to just now: snoozed, and the months are not over, or unsubscribed.
async function quietNow(id) {
  const rows = await q(`SELECT l.user_in AS level, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS time FROM mench.links l
    WHERE l.user_out = $1 AND l.user_in = ANY($2::bigint[]) AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL`, [id, [...Object.keys(SNOOZE).map(Number), UNTIL_BACK], pub.INCLUDE]);
  return rows.some(r => Number(r.level) === UNTIL_BACK || Date.now() - new Date(r.time).getTime() < SNOOZE[Number(r.level)] * 30.44 * 86400000);
}
// Signing in again ends "Unsubscribe (until I log back in)": the member is placed back under @ActiveUsers, by themselves.
async function backAgain(id) {
  const rows = await q(`SELECT id FROM mench.links WHERE user_out = $1 AND user_in = $2 AND type = $3 AND post_in IS NULL AND post_out IS NULL`, [id, UNTIL_BACK, pub.INCLUDE]);
  if (!rows.length) return;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(64167)');
    for (const r of rows) await client.query(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [HOME.id, id, LEDGER.voided, r.id]);
    if (!(await client.query(`SELECT 1 FROM mench.links WHERE user_out = $1 AND user_in = $2 AND type = $3 AND post_in IS NULL AND post_out IS NULL`, [id, ACTIVE, pub.INCLUDE])).rows.length)
      await client.query(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [HOME.id, id, pub.INCLUDE, ACTIVE, id]);
    await client.query('COMMIT'); beat.at = 0;
    console.log('[sign-in] member ' + id + ' is back: notifications on again');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); console.error('[sign-in] ' + e.message); } finally { client.release(); }
}
const joined = new Map();
function mayJoin(ip, now) {                                // 5 new accounts an hour from one address, 120 in all
  const recent = key => (joined.get(key) || []).filter(t => now - t < 3600000), mine = recent(ip), all = recent('everyone');
  if (mine.length >= 5 || all.length >= 120) return false;
  if (joined.size > 5000) for (const [k, v] of joined) if (now - v[v.length - 1] > 3600000) joined.delete(k);
  joined.set(ip, [...mine, now]); joined.set('everyone', [...all, now]);
  return true;
}
const oneLine = (text, max) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
async function freeHandle(run, wanted) {                   // made from the name; the handle itself if nobody has it, otherwise with the next number, as before
  let base = String(wanted).normalize('NFKD').replace(/[^A-Za-z0-9]/g, '').slice(0, 50);
  if (!/[A-Za-z]/.test(base)) base = 'User' + base;         // a handle needs a letter
  const taken = new Set((await run(`SELECT lower(handle) AS h FROM mench.users WHERE lower(handle) = lower($1) OR lower(handle) ~ ('^' || lower($1) || '[0-9]{1,5}$')`, [base])).map(r => r.h));
  let name = base, n = 0;
  while (taken.has(name.toLowerCase())) name = base + (++n);
  return name;
}
async function signup(site, body, ip) {
  const say = error => ({ ok: false, error });
  const m = /^(\d+)\.([A-Za-z0-9_-]+)\.(\d+)\.([A-Za-z0-9_-]+)$/.exec(String(body.ticket || ''));
  if (!m || Number(m[3]) < Date.now()) return say(Sx('SayThatTookALittleLongAskForANewCodeToStartAgai14gw', "That took a little long. Ask for a new code to start again"));
  const want = Buffer.from(await sign('signup:' + m[1] + '.' + m[2] + '.' + m[3])), got = Buffer.from(m[4]);
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return say(Sx('SayThatTookALittleLongAskForANewCodeToStartAgai14gw', "That took a little long. Ask for a new code to start again"));
  const field = Number(m[1]), typed = Buffer.from(m[2], 'base64url').toString('utf8'), text = field === EMAIL ? siteKey.email(typed) : field === PHONE ? siteKey.phone(typed) : null;
  if (!text) return say(Sx('SayThatTookALittleLongAskForANewCodeToStartAgai14gw', "That took a little long. Ask for a new code to start again"));
  const set = await legend(), name = oneLine(body.name, set.nameMax || 233), bio = String(body.bio ?? '').replace(/\r/g, '').trim().slice(0, 2000);
  if (name.length < (set.nameMin || 2)) return say(Sx('SayEnterYourName', "Enter your name"));
  const asked = String(body.handle || '').trim().replace(/^@/, '');
  if (asked && (!/^[A-Za-z0-9]{1,55}$/.test(asked) || !/[A-Za-z]/.test(asked))) return say(Sx('SayAHandleIsLettersAndDigitsOnlyWithAtLeastOneL2crp', "A handle is letters and digits only, with at least one letter, 55 at most"));
  if (!mayJoin(ip, Date.now())) return say(Sx('SayTooManyNewAccountsFromHereJustNowTryAgainALi4wxw', "Too many new accounts from here just now. Try again a little later"));
  const client = await pool.connect();
  const run = async (sql, args) => (await client.query(sql, args)).rows;
  const add = async (creator, type, c) => Number((await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7) AS id`,
    [site.id, creator, type, c.user_in ?? null, c.user_out ?? null, c.num ?? null, c.value ?? null]))[0].id);
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(64167)');                       // the ledger's writer lock, so the checks below stay true until the commit
    // one account to an email, one to a phone number (Shervin, 13 December, 1:54 pm): said by what it is, with what to do
    if (await memberBy(run, field, text)) throw new pub.Say(field === PHONE ? Sx('SayThatPhoneNumberIsAlreadyRegisteredSignInWith84ur', "That phone number is already registered. Sign in with it instead") : Sx('SayThatEmailAddressIsAlreadyRegisteredSignInWit7upz', "That email address is already registered. Sign in with it instead"));
    if (asked && (await run(`SELECT 1 FROM mench.users WHERE lower(handle) = lower($1)`, [asked])).length) throw new pub.Say(Sx('SayIsTakenChooseAnotherHandle4oss', "@{} is taken. Choose another handle", asked));
    const handle = asked || await freeHandle(run, name);
    if (born.kept(handle)) throw new pub.Say(Sx('SayIsTakenChooseAnotherHandle4oss', "@{} is taken. Choose another handle", handle));
    const [pick] = await run(`SELECT u.cover FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL AND u.cover ~ '^fa' ORDER BY random() LIMIT 1`, [ANIMALS, pub.INCLUDE]);
    const id = await add(GUEST, USER_CHAIN, { value: '@' + handle + '\n' + (pick ? pick.cover : 'far fa-at') + '\n' + name + (bio ? '\n' + bio : '') });
    await add(id, pub.INCLUDE, { user_in: field, user_out: id, value: text });
    await add(id, pub.INCLUDE, { user_in: ACTIVE, user_out: id });
    if (!(await run(`SELECT 1 FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND post_in IS NULL AND post_out IS NULL`, [site.id, id, pub.INCLUDE])).length) await add(id, pub.INCLUDE, { user_in: site.id, user_out: id });
    // a new Mench (a fork, 12 December): the first member to join a ledger that has no other member and no administrator is
    // given the superpower of Ideation by the site, so it has its administrator. A ledger with members never does this.
    const power = await powerId('SuperpowerOfIdeation');
    if (power && !(await ledgerAdmins()).length && Number((await run(`SELECT count(*) AS n FROM mench.links WHERE user_in = $1 AND type = $2 AND post_in IS NULL AND post_out IS NULL`, [ACTIVE, pub.INCLUDE]))[0].n) === 1) {
      await add(site.id, pub.INCLUDE, { user_in: power, user_out: id });
      console.log('[admins] member ' + id + ' is the first to join this Mench: given the superpower of Ideation by the site');
    }
    // an invitation (Shervin, 8 December): whoever joins through a member's invite link is linked to them as @Invited, and
    // the two follow each other from the start. The inviter's follow is written as the inviter: sharing the link asked for it.
    const inv = String(body.invite || '').trim().replace(/^@/, ''), invited = /^[A-Za-z0-9]{1,55}$/.test(inv) ? await born.idOf(q, 'Invited').catch(() => 0) : 0;
    let invitedBy = '';
    if (invited) {
      const [host] = await run(`SELECT u.id, u.handle FROM mench.users u WHERE lower(u.handle) = lower($1) AND EXISTS (SELECT 1 FROM mench.links a WHERE a.user_in = ANY($2::bigint[]) AND a.user_out = u.id AND a.type = $3 AND a.post_in IS NULL AND a.post_out IS NULL)`, [inv, await members(), pub.INCLUDE]);
      if (host) {
        await add(id, invited, { user_in: Number(host.id), user_out: id });
        await add(id, social.TYPE.follow, { user_in: Number(host.id), user_out: id, num: await social.nextNum(run, Number(host.id)) });
        await add(Number(host.id), social.TYPE.follow, { user_in: id, user_out: Number(host.id), num: 0 });
        invitedBy = host.handle;
      }
    }
    await client.query('COMMIT');
    beat.at = 0;
    console.log('[sign-up] member ' + id + ' joined on site ' + site.id + ' by ' + (field === PHONE ? 'text' : 'email') + (invitedBy ? ', invited by @' + invitedBy : ''));
    await checkAdmin(id).catch(e => console.error('[admins] member ' + id + ' was not checked: ' + e.message));
    return { ok: true, handle, cookie: await sessionCookie(id) };
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    if (e instanceof pub.Say) return say(e.message);
    if (e.code === '23505') return say(Sx('SayThatHandleWasJustTakenChooseAnother0yju', "That handle was just taken. Choose another"));
    throw e;
  } finally { client.release(); }
}
// Managing users, posts and links by hand (manage.js). The users this code finds by id are kept from being removed there.
const HELD = new Set([...Object.values(LEDGER), ...Object.values(WORDS), ...CHAIN_FIELD.keys(), ...Object.values(pub.KIND), ...Object.values(T), ...LIMITS, HOME.id, GUEST, ACTIVE, ANIMALS, EMAIL, PHONE, NOTIFY, UNTIL_BACK, ...Object.keys(SNOOZE).map(Number), ...require('./profiles').IDS, APPS_HOME, pub.POST, pub.VOID, pub.INCLUDE].filter(Boolean));
const fonts = fontsOf({ q, pulse, log: line => console.log('[fonts] ' + line.slice(0, 1800)) });      // what each font and size draws, and what a member or a site chose
// Unique per User (13 December): the fields that follow @UniquePerUser hold values no two users share (unique.js)
const uniq = require('./unique')({ pool, q, registry, born, pulse, log: m => console.log('[unique] ' + m) });
const uniqueOr = (run, field, user, value) => uniq.refuse(run, field, user, value);
const profiles = require('./profiles')({ q, pub, under, unique: uniqueOr, contact: [EMAIL, PHONE], kept: [30860, 30859, 44355, 44354],
  reveal: async (id, field) => [...new Set((await contactsOf(field, id)).map(tidyContact(field)).filter(Boolean))],
  open: (me, id, links) => pms.profileOf(me, id, links), change: (run, site, me, u, list) => pms.record(run, site, me, Number(u.id), list),
  // a site's Default Left Menu, in its profile: every app a menu can show, checked when the site's menu shows it (leftmenu.js checklist; Shervin, 16 December 2026, 1:03 am)
  menu: { type: async () => born.idOf(q, leftmenu.MENU_TYPE),
    // the apps, and the widgets as this site has them (16 December, 1:35 am: "select the widgets that may or may not load by default for each website")
    options: async (run, me, u, site) => ({ apps: await leftmenu.checklist(run, Number(u.id), await menuOffer(site, { ...me, admin: true }), { follow: social.TYPE.follow, block: social.TYPE.block }),
      widgets: leftmenu.siteWidgets(await widgetsApp.list(), (await leftmenu.siteDefault(run, Number(u.id))).widgets) }),
    save: async (run, site, me, u, options, want, { order = null, widgets = [], widgetsOn = [] } = {}) => leftmenu.setChecklist(run, { domain: site.id, by: me.id, siteId: Number(u.id), siteName: u.name || u.handle, options, want, order, widgets, widgetsOn,
      follow: social.TYPE.follow, block: social.TYPE.block, voids: pub.VOID, freeHandle }) } });      // dynamic profiles: the fields the ledger asks of a user (a member's contact and the old service secrets are shown, never changed)
const manage = require('./manage')({ idsOf: born.idsOf, pool, q, pub, hidden: async l => { await privateFields(); return hiddenValue(l); }, limited: async id => id !== null && id !== undefined && (await limitedOf([id])).has(String(id)), under, legend, freeHandle, holds: id => HELD.has(id), owns: async (me, u) => (await tasks.ownsWorkspace(me, u)) || (await pms.runsTeam(me, u)), profiles, unique: uniqueOr,
  sourceOf: async id => { const [p] = await q(`SELECT id, body, creator FROM mench.posts WHERE id = $1`, [id]); if (!p) return ''; const text = await bodyFor(p, readerNow()); return text === null ? '' : named(text, await lookup([text])).replace(/^\n+/, ''); } });
const social = require('./social')({ pool, q, pub, LIMITS, OPEN, GRANTED, noise });      // like, save, follow, subscribe, mute, block, report
const readers = require('./readers')({ q, pub, LIMITS, OPEN, GRANTED, realPeople, isAdmin: me => isAdmin(me) });      // who reads a reply: whoever may read the note it answers, until its writer says otherwise
const newNote = require('./apps/44403')({ q, pool, idsOf: born.idsOf, isAdmin: me => isAdmin(me), VOID: pub.VOID, Say: pub.Say, Refuse: social.Refuse });      // New Note: who read a member's last new note, where their next one starts
// PMS Importer: a member's connections to the property management systems they use (apps/3900164.js), and the one it speaks to so far (apps/43017.js)
const standIn = name => process.env.RENDER ? undefined : process.env[name] || undefined;      // a test points Guesty's addresses at a stand-in; on Render they are never anything but Guesty's own
// A request for a connector that is not built yet, told to who decides and to who asked (Shervin, 12 December 2026, 4:28
// pm: "you need to send me an instant email to the admin, which is me ... so that I can approve that connection for you
// to develop it. The notification/communication step is critical ... it also gets emailed to me because I need to decide
// on it"). The task that carries the two choices is their notification (apps/3898351.js: a task given to a member); this is the
// email, sent as the task is written, to every administrator who keeps an address. It goes out whatever an
// administrator's own notification level is: a decision is waited for, and this is how they hear of it. No key or
// other answer is in it, only the names of the questions that were answered.
const hostOf = site => 'https://' + (/\./.test(String(site && site.host || '')) ? site.host : 'mench.com');
const connectorTell = {
  async requested(site, r) {
    const origin = hostOf(site);
    const lines = [Sx('SayAskedToConnectOnAsFor2oww', "@{} asked to connect {} on {}, as @{}, for @{}.", r.by.handle, r.app.name, site.name, r.connection, r.project),
      Sx('SayItIsTheFirstRequestForItsConnectorIsNotBuilt083l', "It is the first request for {}: its connector is not built yet, and nothing is read from it.", r.app.name), '',
      ...(r.app.about ? [Sx('SayWhatIs5ie6', "What {} is: {}", r.app.name, r.app.about), ''] : []),
      ...(r.need ? [Sx('SayWhatTheyNeed9vbd', "What they need: {}", r.need)] : []),
      r.gave.length ? Sx('SayWhatTheyEnteredEachIsKeptAsAPrivateValueOnTh13c5', "What they entered: {}. Each is kept as a private value on the connection and is not in this email.", r.gave.join(', ')) : Sx('SayTheyEnteredNothingToConnectWithYet6hlz', "They entered nothing to connect with yet."),
      ...(r.left.length ? [Sx('SayLeftEmpty3g4w', "Left empty: {}.", r.left.join(', '))] : []), '',
      Sx('SayTheDecisionIsATaskGivenToYouWithTwoChoices385x', "The decision is a task given to you, with two choices:"),
      '  ' + Sx('SayYesApproveItsConnectorIsBuiltAndThisConnecti0736', "Yes, approve: its connector is built, and this connection and the next ones start working."),
      '  ' + Sx('SayNoDeclineTheRequestIsClosedAndIsTold4cof', "No, decline: the request is closed, and @{} is told.", r.by.handle), '',
      Sx('SayOpenTheTaskAndChoose5o4q', "Open the task and choose: {}", origin + '/' + r.task),
      Sx('SayEveryTaskGivenToYou89sg', "Every task given to you: {}", origin + (await pathOf('tasks').catch(() => '/tasks')))];
    const subject = Sx('SayApproveTheConnectorForAskedForItOn5l0p', "Approve the connector for {}? @{} asked for it on {}", r.app.name, r.by.handle, site.name);
    let sent = 0;
    for (const a of r.admins) {
      const address = await contactOf(Number(a.id), EMAIL).catch(() => null);
      if (!address) { console.log('[pms] administrator ' + a.id + ' keeps no email address: not emailed the request for @' + r.app.handle); continue; }
      if (DEV) { console.log('[dev] connector request email for member ' + a.id + ': ' + subject + '\n' + lines.join('\n')); sent++; continue; }
      try { await sendEmail(address, subject, lines.join('\n'), site); sent++; } catch (e) { console.error('[pms] administrator ' + a.id + ' was not emailed the request for @' + r.app.handle + ': ' + quiet(e)); }
    }
    console.log('[pms] the request for @' + r.app.handle + ' was emailed to ' + sent + ' of ' + r.admins.length + ' administrators');
  },
  // what was decided, told to each member who asked (the administrator who chose is not written to about their own choice)
  async decided(site, d) {
    const origin = hostOf(site), yes = d.decision === 'approved', told = new Set();
    for (const a of d.asked) {
      if (Number(a.id) === Number(d.by.id) || told.has(Number(a.id))) continue;
      told.add(Number(a.id));
      const address = await contactOf(Number(a.id), EMAIL).catch(() => null);
      if (!address || await quietNow(Number(a.id)).catch(() => false)) continue;
      const subject = yes ? Sx('SayYourRequestWasApproved1rk7', "{}: your request was approved", d.app.name) : Sx('SayYourRequestWasDeclined8vfp', "{}: your request was declined", d.app.name), lines = [yes
        ? Sx('SayApprovedYourRequestToConnectOnItsConnectorIs1qu4', "@{} approved your request to connect {} on {}. Its connector is being built: your connection @{} starts working once it is, with nothing more to do.", d.by.handle, d.app.name, site.name, a.connection)
        : Sx('SayDeclinedYourRequestToConnectOnYourConnection29rt', "@{} declined your request to connect {} on {}. Your connection @{} stays as it is and reads nothing. You can ask again from Connectors.", d.by.handle, d.app.name, site.name, a.connection),
        '', Sx('SayYourConnections3sgj', "Your connections: {}", origin + (await pathOf('PMSImporter').catch(() => '/connectors')))];
      if (DEV) { console.log('[dev] connector decision email for member ' + a.id + ': ' + subject + '\n' + lines.join('\n')); continue; }
      try { await sendEmail(address, subject, lines.join('\n'), site); } catch (e) { console.error('[pms] member ' + a.id + ' was not emailed the decision on @' + d.app.handle + ': ' + quiet(e)); }
    }
  } };
const pms = require('./apps/3900164')({ pool, q, pub, sitekey: siteKey, keys, freeHandle, admins: ADMINS, isMember: async id => (await q(`SELECT 1 FROM mench.links WHERE type = $1 AND user_in = ANY($2::bigint[]) AND user_out = $3 AND post_in IS NULL AND post_out IS NULL LIMIT 1`, [pub.INCLUDE, await members(), Number(id)])).length > 0, task: (site, me, body, form) => tasks.create(site, me, body, form), tell: connectorTell, log: m => console.log(m), moved: () => { beat.at = 0; }, home: HOME.id, domains: T.domains, hookBase: standIn('PMS_HOOK_BASE') || 'https://mench.com', syncs: standIn('PMS_SYNC') !== 'off', every: Number(standIn('PMS_SCHEDULE_MS')) || undefined, speed: Number(standIn('PMS_SCHEDULE_SPEED')) || undefined,
  // a site by its user's id, as the ledger names it, with the address it answers at: PMS Importer says which site a connection belongs to
  siteOf: async id => { const s = (await loadSites()).find(x => Number(x.id) === Number(id)); return s ? { id: Number(s.id), handle: s.handle, name: s.name || s.handle, cover: s.cover || '', host: String(s.hosts || '').split(/[^a-z0-9.-]+/).filter(h => h.includes('.'))[0] || '' } : Number(id) === HOME.id ? { id: HOME.id, handle: HOME.handle, name: HOME.name, cover: '', host: 'mench.com' } : null; },
  adapters: [require('./apps/43017')({ base: standIn('PMS_BASE_GUESTY'), tokenUrl: standIn('PMS_TOKEN_GUESTY'), perMinute: Number(standIn('PMS_PER_MINUTE')) || undefined, note: m => console.log(m) }),
    // a pricing tool: it is read onto the listings a PMS brought in, and makes none of its own (apps/3904545.js; Shervin, 9 December)
    // a mailbox of a company's own Google Workspace: read as threads, a post an email (apps/3904529.js; Shervin, 9 December)
    require('./apps/3904529')({ base: standIn('PMS_BASE_GMAIL'), tokenUrl: standIn('PMS_TOKEN_GMAIL'), authUrl: standIn('PMS_AUTH_GMAIL') }),
    require('./apps/3904545')({ base: standIn('PMS_BASE_PRICELABS'), gap: standIn('PMS_GAP_PRICELABS') === undefined ? undefined : Number(standIn('PMS_GAP_PRICELABS')) }),
    // messaging apps: the numbers of a phone account and what is said through them, and a business's number on WhatsApp (apps/42935.js, apps/20382.js; Shervin, 9 December)
    require('./apps/42935')({ base: standIn('PMS_BASE_TWILIO') }), require('./apps/20382')({ base: standIn('PMS_BASE_WHATSAPP') }),
    // DevOps apps and coding apps: the services of a hosting account and the repositories of a code account, which an AI app a member asks reads and proposes changes through (apps/5700030.js, apps/3303.js; Shervin, 9 December, 11:03 pm)
    // a payment account: what Genie Billing charges its clients through (apps/20326.js, apps/5733853.js; Shervin, 11 December, 7:02 pm)
    require('./apps/20326')({ base: standIn('PMS_BASE_STRIPE') }),
    // the accounts a site's own email, files and payments go through (apps/19997.js, apps/6290.js; Shervin, 12 December 2026: they were settings of the server)
    require('./apps/19997')({ endpoint: standIn('PMS_BASE_AWS') ? () => standIn('PMS_BASE_AWS') : undefined }), require('./apps/6290')({ base: standIn('PMS_BASE_PAYPAL') }),
    require('./apps/5700030')({ base: standIn('PMS_BASE_RENDER') }), require('./apps/3303')({ base: standIn('PMS_BASE_GITHUB'), tokenUrl: standIn('PMS_TOKEN_GITHUB'), authUrl: standIn('PMS_AUTH_GITHUB') }),
    // AI tool apps: any MCP server a member connects by its address. Its tools are what an AI app a member asks calls through the connection (apps/5707023.js; Shervin, 10 December)
    require('./apps/5707023')({ standIn: standIn('PMS_BASE_MCP') || '', log: m => console.log(m) }),
    // and any A2A agent a member connects by its address: a post that names the connection is sent to it, and its answer is a post (apps/5707369.js, apps/5707369.a2aout.js; Shervin, 10 December)
    require('./apps/5707369')({ standIn: standIn('PMS_BASE_A2A') || '', log: m => console.log(m) })] });
// The connection a site uses (apps/3900164.siteuses.js; Shervin, 12 December 2026): a site's own texts, email and files go through a
// connection an administrator made in Connectors, which the site follows on the ledger. See the senders (sendEmail,
// sendText) and the file store (readFileStore).
const uses = require('./apps/3900164.siteuses')({ q, pool, pms, admins: ADMINS, home: HOME.id, version: () => pulse(), moved: () => { beat.at = 0; }, log: m => console.log(m) });
// Assigning a connection to the home project is how Shervin says the whole platform uses it (12 December 2026, 2:47 and
// 2:57 pm: "anything that's assigned to MENCH ... applicable to the entire website"). So when an administrator assigns a
// Twilio, Amazon Web Services or PayPal connection to @MENCH (apps/3900164.js tells), the home site is set to use it by the rule
// above; taken out of @MENCH, that is taken back. One the home site already uses is left as it is, with the number its
// texts go out from. Assigning to any other project changes nothing here.
// Invoices from a walk (apps/43758.js; Shervin, 12 December 2026, 3:52 and 4:28 pm). The PayPal account a site's invoices go
// out through: a PayPal connection an administrator made and assigned to the site's own project ("any project that's
// assigned to that connection can use" it), the newest of them; failing that, the one the site uses by the rule above,
// which is the home site's where the site follows none.
async function paypalFor(site) {
  const all = (await pms.ofApp('Paypal').catch(() => [])).filter(c => c.company && ADMINS.has(Number(c.creator)));
  const own = all.filter(c => (c.workspaces || []).includes(Number(site.id)) || Number(c.company) === Number(site.id)).sort((a, b) => b.id - a.id)[0];
  // A domain's PayPal is its own (Shervin, 13 December 2026, 1:37 pm): "the PayPal connection must be explicitly set to a
  // website, and it does not work like other connectors that, when applied to Mench, apply globally. Because every domain
  // has its own PayPal connection that they need to set up ... make sure that that connection is set to that specific
  // project, which would be the domain." So there is no falling back to the home site's connection: a domain with none of
  // its own has none, its PayPal forms are not offered, and an invoice part walked there is held back and says so.
  if (own) return own;
  // (a site that was itself set to use a PayPal connection has that one: set for the site, never the home site's by default)
  const via = await uses.of('Paypal', site.id).catch(() => null);
  return via && via.own && via.conn ? via.conn : null;
}
// Whether this domain has a PayPal connection of its own, which is what offers the PayPal forms there (read again when the ledger moves)
const paypalMemo = new Map(), PAYPAL_FORMS = [26560, 43758];      // @Ticket ("PayPal Pay") and @PayPalInvoice
async function paypalOn(site) {
  if (!site) return false;
  const v = await pulse().catch(() => 0), had = paypalMemo.get(Number(site.id));
  if (had && had.v === v && v) return had.on;
  const on = !!(await paypalFor(site).catch(() => null));
  paypalMemo.set(Number(site.id), { v, on });
  return on;
}
// a new post that references a PayPal form on a domain that has no PayPal connection of its own: said, and not published
async function paypalRefused(site, text) {
  if (await paypalOn(site)) return '';
  const names = (await q(`SELECT handle FROM mench.users WHERE id = ANY($1::bigint[])`, [PAYPAL_FORMS])).map(r => r.handle);
  if (!names.some(h => new RegExp('(^|[^A-Za-z0-9_@])@' + h + '(?![A-Za-z0-9_])', 'i').test(String(text || '')))) return '';
  return Sx('SayThePayPalFormsNeedAPayPalConnectionOfThisDom9oqt', "The PayPal forms need a PayPal connection of this domain's own. Connect PayPal and assign it to {} on the Teams page first", site.host || site.name || '');
}
const invoices = require('./apps/43758')({ q, pool, admins: ADMINS, connFor: paypalFor, clientFor: id => pms.clientFor(id), emailOf: id => contactOf(Number(id), EMAIL), log: m => console.log(m) });
pms.onHome(async (me, conn, on) => {
  const app = conn && conn.pms && conn.pms.adapter ? conn.pms.adapter.born : '';
  if (!Object.values(uses.USES).includes(app)) return;
  const now = await uses.of(app, HOME.id).catch(() => null), using = !!(now && now.own && now.conn && now.conn.id === conn.id);
  if (on === using) return;
  await uses.set(HOME, me, { connection: conn.handle, on });
});
// Where files are kept: the bucket of the AWS connection the home site uses, read at the start, then every minute and
// whenever a site is set to use another. media.js asks for it each time it keeps or reads a file.
let fileStore = null, fileStoreIs = null;
async function readFileStore(why) {
  const via = await awsOf(HOME.id).catch(() => null);
  const next = via && via.bucket ? { bucket: via.bucket, region: via.region, credentials: via.credentials, via: via.conn.handle } : null;
  const is = next ? next.via + '\n' + next.bucket + '\n' + next.region + '\n' + next.credentials.accessKeyId : '';
  fileStore = next;
  if (fileStoreIs !== null && is !== fileStoreIs) { console.log('[media] ' + why + ': files are kept ' + (next ? 'through the connection @' + next.via + ' now' : 'nowhere now: no connection with a bucket serves the site, so uploads are off')); media.check().catch(e => console.error('[media] the check did not run: ' + e.message)); }
  fileStoreIs = is;
}
// What a site's follow of a connection is for, as the page says it: by the app the connection is of
const USED_FOR = { twilio: ['texts'], AWS: ['email', 'files'], Paypal: ['payments'] };
// For the Connectors page: which of an administrator's connections a site could use, and which this site uses now
async function usesSaid(site, me) {
  if (!me || !ADMINS.has(Number(me.id))) return null;
  const out = {}, named = new Map((await loadSites().catch(() => [])).map(x => [Number(x.id), { handle: x.handle, name: x.name || x.handle }]));
  if (!named.has(HOME.id)) named.set(HOME.id, { handle: HOME.handle, name: HOME.name });
  for (const [app, what] of Object.entries(USED_FOR)) {
    const conns = await uses.offered(app).catch(() => []), said = conns.length ? await uses.said(app, [...named.keys()]).catch(() => new Map()) : new Map();
    const mine = conns.length ? await uses.of(app, site.id).catch(() => null) : null;
    for (const c of conns) {
      const sites = (said.get(c.id) || []).map(x => ({ ...(named.get(x.site) || { handle: '', name: '' }), id: x.site, from: x.value }));
      out[c.handle] = { what, here: sites.some(x => x.id === Number(site.id)), from: (sites.find(x => x.id === Number(site.id)) || {}).from || '',
        // this site follows none of its own, and the home site's serves it
        inherited: !!mine && !mine.own && !!mine.conn && mine.conn.id === c.id, others: sites.filter(x => x.id !== Number(site.id) && x.name).map(x => x.name) };
    }
  }
  return out;
}
// AI actions (Shervin, 9 December, 11:03 pm): an AI app a member asks in a post acts through the connections that post names. It reads
// at once, and what would change something waits on the answer for that member to approve it, signed in on the site (acts.js).
const acts = require('./acts')({ q, pms, pub, log: m => console.log(m) });
// This site as an agent other agents call, by the A2A protocol: a message is a post written as the member whose key came with it, and its task is that post (a2a.js; Shervin, 10 December).
const a2a = a2aOf({ q, pub, idsOf: born.idsOf, log: m => console.log(m) });
// The inbox (Shervin, 9 December): every conversation a connection brought in, read in Messages, pending until a person says it is done.
const inbox = require('./apps/3541686')({ q, pool, pub, engine: pms.engine, pms, genie: me => portfolio.genieLive(me), idsOf: born.idsOf, team: (me, wait) => portfolio.teamUsers(me, wait), aside: (...a) => ai.aside(...a), admins: ADMINS, log: m => console.log(m), moved: () => { beat.at = 0; } });      // Messages lists only what is about a property Genie is on for
// a conversation is done when a person says so: no post gains a reference to that tag through an API key
pub.guardWith(async user => { const id = await born.idOf(q, 'PMSConversationDone').catch(() => 0); return !!id && Number(user) === Number(id); });
// Test Cases (apps/3904955.js; Shervin, 9 December): everything that has to hold for the site and its chain to work, checked each
// time the app is opened. apps/3904955.js holds the cases; here is what each needs to know of this server. A case that asks for
// a page asks this same server, as a visitor would, with a word of its own so that it is not counted against any address's limit.
const STARTED = Date.now(), healthPass = new Set(), askedOutside = new Map();
const healthPassed = req => !!req.headers['x-mench-health'] && fromHere(req) && healthPass.delete(String(req.headers['x-mench-health']));
// What each page asks the server for once it is open, by the handle its app was born with. It is asked for as the
// administrator who opened Test Cases, since most pages are for members. null: the page reads nothing until its reader
// does something (the sign-in form; a report, which is worked out only when it is asked for), or reading it would write
// (Who to Follow notes what it showed). A page with no line here fails apps/3904955.test.js: a new app says what it reads.
const PAGE_DATA = { context: '/api/context', chromeextension: '/api/ext/browsers', payroll: '/api/payroll?view=mine', contexthub: '/api/contexthub', customagents: '/api/customagents', knowledgesources: '/api/knowledgesources', distill: '/api/distill', modelarena: '/api/modelarena', shareresults: '/api/shareresults', contextstore: '/api/contextstore', contextserver: '/api/contextserver', duplicatecontacts: '/api/duplicatecontacts', domains: '/api/domains', supplyorders: '/api/supplyorders', today: '/api/today', homeissues: '/api/homeissues', hostreports: '/api/hostreports', pricing: '/api/pricing', access: '/api/access', owners: '/api/owners', hostfinance: '/api/hostfinance', unassign: '/api/unassign', skill: '/api/skills', genieai: '/api/genieai', loginas: '/api/loginas', backgroundview: '/api/background', mydata: '/api/mydata', aichats: '/api/aichats', agreements: '/api/agreements', drive: '/api/drive', credentials: '/api/vault', recentlycreated: '/api/created', workspaces: '/api/teams', geniebilling: '/api/geniebilling', fork: '/api/fork', allmodels: '/api/allmodels', listings: '/api/listings', people: '/api/people', reservations: '/api/reservations', channels: '/api/channels', listingchannels: '/api/listingchannels', licenses: '/api/licenses', taskmapper: '/api/taskmapper', customfields: '/api/customfields', multicalendar: '/api/multicalendar', testcases: null, loops: '/api/loops', api: '/api/apidocs', allaiagents: '/api/agents', firststeps: '/api/firststeps', feed: '/api/timeline', aiusage: '/api/ai/usage?tz=UTC', pmsimporter: '/api/pms',
  whotofollow: null, login: null, logout: null, stats: '/api/stats', apps: '/api/apps', about: '/api/about', search: '/api/search?full=1&q=mench', saved: '/api/saved',
  moderation: '/api/reports', history: '/api/chains', sourceduplicates: null,
  messages: '/api/messages', tasks: '/api/tasks', notifications: '/api/notifications', calendar: () => { const d = new Date(), ymd = x => x.toISOString().slice(0, 10); return '/api/calendar?from=' + ymd(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))) + '&to=' + ymd(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0))); } };
function healthGet(path, { host, method = 'GET', body, api, me = null } = {}) {
  return new Promise(resolve => {
    const t = Date.now(), word = crypto.randomBytes(18).toString('base64url'), data = body === undefined ? null : Buffer.from(JSON.stringify(body));
    healthPass.add(word); setTimeout(() => healthPass.delete(word), 15000).unref();
    // what a page reads is asked for as the administrator who is looking: by a ticket, as the API asks the site's own addresses for a key's member
    const pass = me && path.startsWith('/api/') ? crypto.randomBytes(24).toString('base64url') : '';
    if (pass) tickets.set(pass, { me, until: Date.now() + 20000 });
    const headers = { ...(pass ? { 'x-mench-ticket': pass } : {}), host: host || 'mench.com', accept: api || /^\/(api\/|mcp|\.well-known\/|[a-z]+\.json)/.test(path) ? 'application/json' : 'text/html', 'x-mench-health': word, 'user-agent': 'Mench Test Cases' };
    if (data) { headers['content-type'] = 'application/json'; headers['content-length'] = data.length; }
    const r = http.request({ host: '127.0.0.1', port: process.env.PORT || 3000, method, path, headers }, res => {
      const parts = []; let size = 0;
      res.on('data', d => { size += d.length; if (size <= 4194304) parts.push(d); });      // 4 MB: what Connectors and Listings read is past a quarter of that already, and one cut short read as no answer at all
      res.on('end', () => {
        const text = Buffer.concat(parts).toString('utf8'), type = String(res.headers['content-type'] || ''); let said = null;
        if (/json/.test(type)) { try { said = JSON.parse(text); } catch (e) { said = null; } }
        resolve({ status: res.statusCode, type, bytes: size, ms: Date.now() - t, text: /html/.test(type) ? text : '', data: said, location: String(res.headers.location || '') });
      });
    });
    r.setTimeout(5000, () => r.destroy(new Error('no answer in five seconds')));
    r.on('error', e => resolve({ status: 0, error: e.message, ms: Date.now() - t }));
    if (data) r.write(data);
    r.end();
  });
}
// Who reads the cases: administrators, and every member once the ledger no longer keeps the app under a superpower. Everyone
// else is told how many pass, from a run that may be a few minutes old, so a stranger cannot make the server run it over and over.
let testCasesLogged = '';
// each run once in the log, with what failed and what it found (a case says what it found, never a private value), so a
// failure can be read from the logs too: whoever started the run, a reader or the clock (@JobTestCases)
function testCasesSay(r) {
  if (!r || !r.at || r.at === testCasesLogged) return;
  testCasesLogged = r.at;
  const bad = [], twice = [], all = []; for (const g of r.groups || []) for (const c of g.cases || []) { all.push(c); if (!c.ok) bad.push('@' + c.handle + ': ' + String(c.says || '').slice(0, 300)); else if (c.again) twice.push('@' + c.handle + ' (the first time: ' + String(c.first || '').slice(0, 160) + ')'); }
  // the three cases that took longest, each with its time (both askings, for one asked twice): a page that is slow is seen here before it fails
  const slow = all.filter(c => c.ms >= 1000).sort((a, b) => b.ms - a.ms).slice(0, 3).map(c => '@' + c.handle + ' ' + c.ms + ' ms');
  console.log('[testcases] ' + r.passed + ' of ' + r.total + ' pass, in ' + r.took + ' ms' + (twice.length ? '; passed at the second asking: ' + [...new Set(twice)].join(' | ') : '') + (bad.length ? '; failing: ' + [...new Set(bad)].join(' | ') : '') + (slow.length ? '; slowest: ' + slow.join(', ') : ''));
}
async function testCases(me, fresh) {
  const app = Number(await born.idOf(q, 'TestCases').catch(() => 0)) || 0, admin = isAdmin(me);
  const gated = !app || (await q(`SELECT 1 FROM mench.links x JOIN mench.users g ON g.id = x.user_in WHERE x.user_out = $1 AND x.type = $2 AND x.post_in IS NULL AND x.post_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%' LIMIT 1`, [app, pub.INCLUDE])).length > 0;
  if (admin || (me && !me.viaKey && !gated)) {
    const r = await health.run({ fresh: fresh && admin, me });
    testCasesSay(r);
    return { ...r, full: true };
  }
  const last = health.last();                              // nobody else starts a run: they are told what the last one found, in numbers
  return last ? { ...health.brief(last), locked: true } : { ok: true, locked: true, never: true };
}
// a service outside is asked at most once in five minutes, however often the app is opened
const outside = async (what, ask) => { const had = askedOutside.get(what); if (had && Date.now() - had.at < 300000) return had.said; const said = await ask(); askedOutside.set(what, { at: Date.now(), said }); return said; };
const health = require('./apps/3904955')({
  now: Date.now, started: STARTED, q, get state() { return state; }, keys: () => keys().catch(() => null), get: healthGet,
  // where the site key is read from: the setting, a keyring table a ledger still holds, or made for this run alone
  keyKept: async () => (await q(`SELECT to_regclass('mench.keyring') IS NOT NULL AS there`))[0].there ? 'table' : process.env.MENCH_SITE_KEY ? 'setting' : 'run', limits: LIMITS,
  room: () => ({ total: pagePool.totalCount, idle: pagePool.idleCount, waiting: pagePool.waitingCount, most: pagePool.options.max }),
  // the member keys still kept: they are deleted once nothing on the ledger is encrypted (db/unseal.js)
  sealedLeft: memberKeysLeft,
  privates: async () => { const f = await privateFields(); return { id: privateValues.id, fields: f.size }; },
  words: () => ({ want: SAYS.want ? SAYS.want.words.length : 0, held: SAYS.ids.size, lists: SAYS.want ? SAYS.want.lists.length : 0 }),
  skills: () => engine.health(), lacking: () => born.lacking(),
  icons: async () => { const w = (await legend()).words, want = registry.ICONS.map(([name]) => registry.iconHandle(name)); return { want: want.length, missing: want.filter(h => !w[h.toLowerCase()]) }; },
  names: async () => { const w = (await legend()).words, icons = new Set(registry.ICONS.map(([name]) => registry.iconHandle(name))), want = Object.keys(WORDS).filter(k => !icons.has(k)); return { want: want.length, missing: want.filter(k => !w[k.toLowerCase()]) }; },
  types: async () => { const want = [...new Set(Object.values(T).filter(v => Number.isInteger(v) && v > 0))], had = new Set((await q(`SELECT id FROM mench.users WHERE id = ANY($1::bigint[])`, [want])).map(r => Number(r.id))); return { want: want.length, missing: Object.entries(T).filter(([, v]) => Number.isInteger(v) && v > 0 && !had.has(v)).map(([k, v]) => k + ' (' + v + ')') }; },
  menu: () => leftmenu.list(q),
  importer: () => pms.health(),      // is the model whole, when were connections last looked at, does an import stand stopped
  // the pages this code can draw, each by the handle its app was born with: is there such a user under @apps
  pagesHeld: async () => {
    const want = Object.entries(APP_STATE).filter(([, st]) => st[0] === 'live' && st[1] === 'self').map(([b]) => b), at = await born.idsOf(q, want);
    const under = new Set((await q(`SELECT l.user_out FROM mench.links l WHERE l.user_in = $1 AND l.user_out = ANY($2::bigint[]) AND l.post_in IS NULL AND l.post_out IS NULL`, [T.apps, Object.values(at)])).map(r => Number(r.user_out)));
    return { want: want.length, missing: want.filter(b => !at[b] || !under.has(at[b])).map(b => '/' + b) };
  },
  site: async () => ({ id: HOME.id, handle: HOME.handle, name: HOME.name, host: 'mench.com' }),
  // the three lists whose users are cases themselves
  apps: async () => {
    const want = Object.entries(APP_STATE).filter(([b, st]) => st[0] === 'live' && st[1] === 'self' && b !== 'logout').map(([b]) => b), at = await born.idsOf(q, want), ids = Object.values(at);
    const rows = ids.length ? await q(`SELECT u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\n', 1) AS about FROM mench.users u WHERE u.id = ANY($1::bigint[]) ORDER BY u.id`, [ids]) : [];
    const bornOf = new Map(Object.entries(at).map(([b, id]) => [id, b]));
    return rows.map(r => { const b = bornOf.get(Number(r.id)), reads = PAGE_DATA[b]; return { handle: r.handle, name: r.name || r.handle, cover: r.cover, about: r.about, path: '/' + String(r.handle).toLowerCase(), data: typeof reads === 'function' ? reads() : reads || null }; });
  },
  endpoints: async () => { const named = await apiNames(); return apiv1.ENDPOINTS.map(e => { const u = named(e.key); return { handle: u.handle || e.key, name: u.name || e.name, cover: u.cover || e.cover, about: u.about || '', method: e.methods ? e.methods[0] : e.method,
    path: apiv1.BASE + (e.path === '/' ? '' : e.path) + (e.key === 'APISearch' ? '?q=mench' : ''), needs: e.needs }; }); },
  sites: async () => (await loadSites()).map(s => ({ handle: s.handle, name: s.name || s.handle, cover: s.cover || '', about: '', host: String(s.hosts || '').split(/[^a-z0-9.-]+/).filter(h => h.includes('.'))[0] || (Number(s.id) === HOME.id ? 'mench.com' : '') })),
  // the services outside: each is asked whether it is there, and nothing is sent through it
  email: () => outside('email', async () => {
    const via = await awsOf(HOME.id).catch(() => null), by = via ? via.conn.handle : '';
    if (!via) return { set: false };
    try {
      const { GetAccountCommand } = require('@aws-sdk/client-sesv2'), a = await sesFor(via).send(new GetAccountCommand({})), quota = a.SendQuota || {};
      return { set: true, via: by, sending: a.SendingEnabled !== false, sandbox: a.ProductionAccessEnabled === false, max: Number(quota.Max24HourSend) || 0, sent: Number(quota.SentLast24Hours) || 0 };
    } catch (e) { return /AccessDenied|not authorized/i.test(String(e && e.name) + ' ' + String(e && e.message)) ? { set: true, via: by, unasked: true } : { set: true, via: by, error: String((e && e.name) || 'Error') }; }
  }),
  texts: () => outside('texts', async () => {
    const via = pool ? await uses.of('twilio', HOME.id).catch(() => null) : null;
    if (via && via.conn) {                                     // the connection the home site uses: its account, its leave to send, and the number texts go out from
      try {
        if ((await pms.permOf(via.conn.id, 'PMSTexts')) !== 'write') return { set: true, via: via.conn.handle, error: Sx('SayItsTextsCallsAreNotSetToReadAndWriteSoNothin7g9b', "its Texts & Calls are not set to Read and write, so nothing is sent through it") };
        const client = await pms.clientFor(via.conn.id), from = await numberOf(via, client), me = await client.me();
        if (!from) return { set: true, via: via.conn.handle, error: Sx('SayItsAccountHasNoNumberThatCanText04r2', "its account has no number that can text") };
        return { set: true, via: via.conn.handle, from, status: String((me && me.status) || '') };
      } catch (e) { return { set: true, via: via.conn.handle, error: quiet(e) }; }
    }
    return { set: false };
  }),
  files: () => media.tried(), ffmpeg: () => media.hasFfmpeg(),
  loops: () => loopClock.looked(),
  // when the server finished its start, and when it took up the imports a restart cut short (0: not yet)
  whole: () => state.whole || 0, resumed: () => state.resumed || 0,
  // every background job as it stands, each under the name the ledger gives it (apps/6172865.js). A job another part keeps (the
  // connections, kept by Connectors) is left out: whether its clock looks, and whether an import stands stopped, are cases of their own
  jobs: async () => { const [list, paused, users] = await Promise.all([jobs.list(), jobsPaused().catch(() => new Map()), jobUsers().catch(() => ({}))]);
    return list.filter(j => !j.kept).map(j => { const p = j.can.pause ? paused.get(j.key) : null, u = users[j.key.toLowerCase()];
      return { key: j.key, handle: u ? u.handle : j.key, state: p ? 'paused' : j.state, by: p ? p.by : '', every: j.every, said: j.lastFail && j.state === 'failing' ? j.lastFail.said : j.state === 'failing' && j.last ? j.last.said : '' }; }); },
  loopsStand: () => loopsStand(),
  memory: () => vitals.memory(), lag: () => vitals.lag(), answers: () => vitals.answers(15),
  starts: () => serverStarts(12), code: () => BUILD.slice(0, 7),
  // the cases and groups as the ledger names them today, by the handles they were born with
  named: async handles => { const at = await born.idsOf(q, handles), rows = Object.keys(at).length ? await q(`SELECT id, handle, name, coalesce(cover, '') AS cover, split_part(coalesce(bio, ''), E'\n', 1) AS about FROM mench.users WHERE id = ANY($1::bigint[])`, [Object.values(at)]) : [];
    const byId = new Map(rows.map(r => [Number(r.id), r])); return Object.fromEntries(Object.entries(at).filter(([, id]) => byId.has(id)).map(([h, id]) => { const r = byId.get(id); return [h, { handle: r.handle, name: r.name || r.handle, cover: r.cover, about: r.about }]; })); }
});
const ai = require('./ai')({ pool, q, pub, LIMITS, OPEN, acts, pms, freeHandle, admins: () => [...ADMINS], log: m => console.log(m), writePool: answerPool, usersContext: o => contextApp.told(o),
  // a spend alert (AI Settings, @AISpendAlerts; Shervin, 15 December 2026): emailed to the member, from the site they asked on
  alert: async (site, me, rows) => {
    const address = await contactOf(me.id, EMAIL).catch(() => '');
    if (!address) return console.log('[ai] a spend alert for member ' + me.id + ' was not sent: no email address');
    const harness = require('./harness'), app = (await q(`SELECT u.handle, u.name FROM mench.users u WHERE ${born.IS('u', "'aiusage'")} LIMIT 1`).catch(() => []))[0] || { handle: 'AISettings', name: 'AI Settings' };
    const at = 'https://' + site.host + '/' + String(app.handle).toLowerCase(), subject = harness.alertTitle(rows);
    const text = rows.map(harness.alertLine).join('\n') + '\n\n' + at + '\n\n' + harness.alertFoot(app.name || app.handle, at);
    if (DEV) return console.log('[dev] spend alert for member ' + me.id + ': ' + subject + '\n' + text);
    await sendEmail(address, subject, text, site); console.log('[ai] a spend alert went to member ' + me.id + ': ' + rows.map(r => Math.round(r.share * 100) + '% of ' + r.which).join(', '));
  },
  // an answer, emailed to the member who asked (AI Settings, @AIAnswerEmail; Shervin chose it 13 December 2026, written 18 December):
  // who answered, the answer's title and its address. Not to a member whose notifications are snoozed. The log says who, never the words
  answered: async (site, me, x) => {
    const address = await contactOf(me.id, EMAIL).catch(() => '');
    if (!address) return console.log('[ai] an answer was not emailed to member ' + me.id + ': no email address');
    if (await quietNow(me.id).catch(() => false)) return console.log('[ai] an answer was not emailed to member ' + me.id + ': notifications are off');
    const harness = require('./harness'), app = (await q(`SELECT u.handle, u.name FROM mench.users u WHERE ${born.IS('u', "'aiusage'")} LIMIT 1`).catch(() => []))[0] || { handle: 'AISettings', name: 'AI Settings' };
    const field = (await q(`SELECT u.name FROM mench.users u WHERE ${born.IS('u', '$1')} LIMIT 1`, [harness.BORN.answerEmailField]).catch(() => []))[0] || { name: 'AI Answer Notifications' };
    const at = 'https://' + site.host + '/' + x.answer, settings = 'https://' + site.host + '/' + String(app.handle).toLowerCase(), subject = harness.answerMailTitle(x.by);
    const text = (x.title ? x.title + '\n\n' : '') + at + '\n\n' + harness.answerMailFoot(field.name, app.name || app.handle, settings);
    if (DEV) return console.log('[dev] answer email for member ' + me.id + ': ' + subject + ' | ' + at);
    await sendEmail(address, subject, text, site); console.log('[ai] member ' + me.id + ' was emailed that #' + x.answer + ' answers their post');
  },
  media: { read: (...a) => media.read(...a), shrink: (...a) => media.shrink(...a), frames: (...a) => media.frames(...a) },      // made further down: asked for when an answer is written
  // a picture an AI made: kept like a member's, and written as a file user by the AI version that made it
  keepFile: async (site, by, bytes, sealed) => { if (sealed) await keys(); const kept = await media.takeBytes(bytes, 'https://' + site.host + await pathOf('Media'), sealed ? { name: sha => siteKey.fileName(keyring, sha), key: name => siteKey.fileKey(keyring, name) } : null), as = await fileUser(site, { id: by.id }, kept); beat.at = 0; return { ...as, url: kept.url, kind: kept.kind }; },
  filesAmong: ids => filesAmong(ids),                         // which of these users are files, for a post still being written
  filesOf: async postId => {                                  // the photos and videos a post shows, in the order it references them
    const ids = [...new Set((await q(`SELECT user_in FROM mench.links WHERE post_in = $1 AND user_in IS NOT NULL AND user_out IS NULL AND post_out IS NULL ORDER BY id`, [postId])).map(r => Number(r.user_in)))];
    const files = await filesAmong(ids);
    return ids.filter(id => files.has(id)).map(id => files.get(id));
  },
  context: (site, me, text, postId) => aiContext(site, me, text, postId),
  // each version's score, as All Models adds it up from what the ledger holds (apps/3895802.js): what @Auto's rules read
  scores: async () => new Map((await models.index(null)).models.filter(x => x.score !== null && x.h).map(x => [String(x.h).toLowerCase(), x.score])),
  settings: async () => { const ids = new Set(await quietIds()), loop = Number(await born.idOf(q, 'Loops').catch(() => 0)); if (loop) ids.add(loop); return ids; },      // (and @Loops: a loop is made by its member, never by an answer's own words, 12 December)
  openBody: (row, me) => bodyFor(row, me) });      // a member's own connection to an AI app, and its answers
// Messaging apps (Shervin, 9 December): what is sent through a connected number, the calls its service makes to Mench, which
// numbers are answered here, and the AI assistant of a WhatsApp number, asked with its member's own key.
const messaging = require('./apps/3541686.messaging')({ q, pool, pub, sitekey: siteKey, keys, findMember: (field, text) => memberBy(q, field, text), pms, inbox, ai, admins: ADMINS, log: m => console.log(m), moved: () => { beat.at = 0; }, hookBase: standIn('PMS_HOOK_BASE') || 'https://mench.com', wait: Number(standIn('MSG_WAIT_MS')) || undefined, pace: Number(standIn('MSG_PACE')) || undefined });
for (const id of [...Object.values(social.TYPE), 10939]) HELD.add(id);     // the types those presses write are users the site reads by id, so they stay
const looked = new Map();                                  // searches and suggestions: 240 a minute from one address
function mayLook(ip, now = Date.now()) {
  if (looked.size > 5000) for (const [k, v] of looked) if (now - v.at > 60000) looked.delete(k);
  const l = looked.get(ip);
  if (!l || now - l.at > 60000) { looked.set(ip, { at: now, n: 1 }); return true; }
  return ++l.n <= 240;
}
const posted = new Map();
// Messages have a limit of their own: a conversation goes faster than posting. 300 an hour for one member.
const messaged = new Map();
function mayMessage(id, now = Date.now()) {
  const log = (messaged.get(id) || []).filter(t => now - t < 3600000);
  if (log.length >= 300) return false;
  if (messaged.size > 5000) messaged.clear();
  messaged.set(id, [...log, now]);
  return true;
}
function mayPost(id, now = Date.now()) {
  const log = (posted.get(id) || []).filter(t => now - t < 3600000);
  if (log.length >= 30) return false;
  posted.set(id, [...log, now]);
  return true;
}
const media = require('./media.js')({ log: line => console.log(line), store: () => fileStore });      // photos and videos: checked, cleaned, named by their hash, kept in S3
const sent = new Map();                                    // files a member sent: 40 an hour
function mayUpload(id, now = Date.now()) {
  const log = (sent.get(id) || []).filter(t => now - t < 3600000);
  if (log.length >= 40) return false;
  sent.set(id, [...log, now]);
  return true;
}
// Every photo and video is a user on the ledger. The user is listed under @Image or @Video, its cover is the file's
// address, and its description says what the file is, down to the SHA-256 of its bytes. A post shows a file by
// referencing that user, never by holding the file's address. The same bytes sent again, by anyone, are the same user:
// the file's name is its hash, so its address is the same, and the user with that cover is found instead of written.
const FILE_KIND = { photo: 4260, video: 4258, audio: 4259 };   // @Image, @Video and @Audio (a voice note)
const kindOfFile = k => Number(k) === FILE_KIND.video ? 'video' : Number(k) === FILE_KIND.audio ? 'audio' : 'photo';
// Agreements (apps/7660434.js; Shervin, 12 December, 4:13 pm): the form that asks for a signature, and the signatures a post collected, for who wrote it or administers it
const agreements = require('./apps/7660434')({ pool, q, pub, LIMITS, OPEN, GRANTED, TITLE, isAdmin: me => isAdmin(me), manages: async (me, p) => !!(await tasks.adminOf(me, p).catch(() => false)), walkOf: (site, tag, who) => api.discover(site, tag, who), drive: () => drive, log: m => console.log(m) });
// My Data (apps/7663199.js; Shervin, 13 December, 4:29 pm): what a member brings in from other AI services, written as posts only they open, and its file kept sealed
const myData = require('./apps/7663199')({ pool, q, pub, keys: async () => { await keys(); return keyring; }, ai: { apps: () => ai.apps(), mine: me => ai.mine(me), versions: a => ai.versions(a), get brief() { return ai.brief; } },
  admin: me => isAdmin(me), fresh: me => isFresh(me), moved: () => { beat.at = 0; }, log: m => console.log(m) });
// Knowledge Sources (apps/7694820.js): a file's words, or a page read from a web address, as a knowledge document in parts
const knowledge = require('./apps/7694820')({ pool, q, pub, manage, outbound: require('./outbound'), LIMITS, most: { docs: require('./brief').MOST.knowledge.roots, parts: require('./brief').MOST.knowledge.parts }, log: line => console.log('[knowledge] ' + line) });
// Distill (apps/7694817.js): one of a member's models reads what they point at and breaks it into pieces to keep. `ai` is made further down, so it is read when it is used
const distillApp = require('./apps/7694817')({ pool, q, pub, ai: { aside: (...a) => ai.aside(...a), readAs: (...a) => ai.readAs(...a), chainUp: (...a) => ai.chainUp(...a), offRecordAmong: (...a) => ai.offRecordAmong(...a), resolveModel: (...a) => ai.resolveModel(...a), modelChoices: (...a) => ai.modelChoices(...a) }, knowledge, LIMITS, log: line => console.log('[distill] ' + line) });
// AI Edit (aiedit.js): from a post's dropdown, one of a member's models writes a new version of the post, which the member publishes as their reply
const aiEdit = require('./aiedit')({ q, pub, under: id => under(id), ai: { aside: (...a) => ai.aside(...a), readAs: (...a) => ai.readAs(...a), resolveModel: (...a) => ai.resolveModel(...a), modelChoices: (...a) => ai.modelChoices(...a) }, log: line => console.log('[aiedit] ' + line) });
// Context (apps/7723776.js): any user's context, what an AI is told of it when a post names it, and Optimize Context (Shervin, 18 December 2026, 4:04 am)
const contextApp = require('./apps/7723776')({ pool, q, pub, under: id => under(id), LIMITS, site: () => HOME, projects: me => pms.projectsOf(me), hidden: me => social.hidden(me),
  ai: { aside: (...a) => ai.aside(...a), readAs: (...a) => ai.readAs(...a), resolveModel: (...a) => ai.resolveModel(...a), modelChoices: (...a) => ai.modelChoices(...a) }, log: line => console.log('[context] ' + line) });
// Model Arena (apps/7694832.js): the posts several models answered for a member, side by side. It reads what the ledger holds and asks no model
const arenaApp = require('./apps/7694832')({ q, pub, ai: { traces: (...a) => ai.traces(...a), readAs: (...a) => ai.readAs(...a) }, log: line => console.log('[arena] ' + line) });
// Share Results (apps/7694844.js): a copy of a chat, an answer or a run, limited to whom its member chooses. `ai` and `pms` are made further down, so they are read when they are used
const shareApp = require('./apps/7694844')({ pool, q, pub, manage, ai: { readAs: (...a) => ai.readAs(...a), chainUp: (...a) => ai.chainUp(...a), answeredFor: (...a) => ai.answeredFor(...a) }, projects: async me => (pms && pms.projectsOf ? pms.projectsOf(me) : []), LIMITS, log: line => console.log('[share] ' + line) });
// Context Store (apps/7694847.js): the open packs and skills, as a shelf. It reads what the ledger holds and writes nothing. `ai` and `social` are made further down, so they are read when they are used
const storeApp = require('./apps/7694847')({ q, pub, ai: { readAs: (...a) => ai.readAs(...a), get brief() { return ai.brief; } }, social: { hidden: (...a) => social.hidden(...a) }, LIMITS, log: line => console.log('[store] ' + line) });
// Context Server (apps/7694841.js): what an AI app connected from outside Mench is given of its member's context, kind by kind as they turned it on. `ai` is made further down, so it is read when it is used
const ctxServer = require('./apps/7694841')({ q, pool, pub, ai: { contextFor: (...a) => ai.contextFor(...a), connectionsFor: (...a) => ai.connectionsFor(...a), get brief() { return ai.brief; } }, log: line => console.log('[contextserver] ' + line) });
const dataKept = new Map();                                // the files of imports a member sent to be kept: five a day
function mayKeepData(id, kept = false, now = Date.now()) {      // kept: one was kept just now, and is counted
  const log = (dataKept.get(id) || []).filter(t => now - t < 86400000);
  if (kept) { if (dataKept.size > 5000) dataKept.clear(); dataKept.set(id, [...log, now]); return true; }
  return log.length < 5;
}
// Drive (apps/5990204.js; Shervin, 12 December, 4:08 pm): a member's files and the sheets, documents and presentations they opened of a post
const drive = require('./apps/5990204')({ pool, q, pub, LIMITS, OPEN, GRANTED, FILE_KIND, TITLE, credentials: async me => (await vaultList(me)).total, data: (me, before, n) => myData.files(me, before, n), agreements: (me, o) => agreements.folder(me, o), created: (me, before, n, only) => createdBy(me, before, n, { only, noFiles: true }), START: T.startUser, isAdmin: me => isAdmin(me), maySheet: async (me, p) => Number(p.creator) === me.id || isAdmin(me) || !!(await tasks.adminOf(me, p).catch(() => false)), log: m => console.log(m) });
const IS_FILE = `EXISTS (SELECT 1 FROM mench.links k WHERE k.user_in = ANY('{${Object.values(FILE_KIND).join(',')}}') AND k.user_out = u.id AND k.type = ${pub.INCLUDE} AND k.post_in IS NULL AND k.post_out IS NULL)`;
const discover = require('./apps/44328')({ pool, q, pub, LIMITS, OPEN, GRANTED, IS_FILE: () => IS_FILE, noise, perStart: () => born.idOf(q, 'ViewPerStart'), sign: () => agreements.formId(), signature: body => agreements.compose(body) });      // walking a tree: start, next, skip, choose; once, or once per start
// the task manager: tasks are posts that reference @todo, their states links of the four types under @TaskStatus (apps/3897375.js)
// AI Usage over a stretch of time (Shervin, 9 December): a member's own numbers, added up over the range the page asks
// for by their own clock. The choices are the ledger's (@TimeRange, ranges.js), and the page is answered with them, so
// it writes none of them itself. Asked with nothing, as the window of an AI app asks: everything, without the choices.
async function usageOf(me, asked) {
  try {
    if (!asked.range && !asked.from && !asked.to && !asked.tz) return await ai.spent(me);
    const at = await ranges.resolve(q, born, asked);
    if (!at.ok) return { ok: false, error: at.error, ranges: at.options };
    const { from, to, tz, ...range } = at.range;
    // with a stretch of time: each answer in it and how each model did (traces), beside the sums
    return { ...(await ai.spent(me, { from, to, tz })), ranges: at.options, range: { ...range, tz }, budget: await ai.budget(me).catch(() => null),
      traces: await ai.traces(me, { from, to }).catch(() => ({ answers: [], failed: [] })), standing: await ai.standing(me, { from, to }).catch(() => ({ picked: [], failed: [] })),
      split: await ai.split(me, { from, to }).catch(() => ({ billed: [], askers: [] })) };
  } catch (e) { return { ok: false, error: e instanceof pub.Say ? e.message : Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") }; }
}
const calendar = require('./apps/44349')({ q, pool, LIMITS, OPEN, GRANTED, CARD, present, born, mineOpen: (...a) => tasks.mineOpen(...a) });      // every date that bears on a member
const notify = require('./apps/3898351')({ q, pool, LIMITS, OPEN, GRANTED, CARD, present, social, born, noise, messageSql: (...a) => api.messageSql(...a), messageUsers: (...a) => api.messageUsers(...a), members: () => members(), ruleFrom: Number(standIn('TASKS_RULE_FROM')) || 0 });      // what others did that concerns a member
const tasks = require('./apps/3897375')({ pool, q, pub, LIMITS, OPEN, GRANTED, CARD, present, IS_FILE, readers, tree: (...a) => api.tree(...a), source: (...a) => api.source(...a), read: (...a) => api.sourceRead(...a), freeHandle,
  idsOf: born.idsOf, social, wake: (...a) => ai.wake(...a), ACTIVE, NOTIFY, members,
  superOf: me => (me && me.id && !me.viaKey ? holds(me.id, 'SuperpowerOfIdeation').catch(() => false) : false),      // a super admin: who holds the superpower of Ideation
  ruleFrom: Number(standIn('TASKS_RULE_FROM')) || 0 });      // (ruleFrom: a local check alone; on Render it is never set)
// Mass Edit Links (linkvalues.js; Shervin, 14 December 2026, 4:20 pm): on a user's page, the value of every line that gives
// it one in the posts that reference it, changed in one window and saved as an edit of each post, by whoever may change both
const linkValues = require('./linkvalues')({ pool, q, pub, Refuse: manage.Refuse, GRANT, TITLE_PLAIN: pub.TITLE_PLAIN, named, lookup, read: (rows, me) => readFor(rows, me),
  source: (...a) => api.source(...a), owns: (me, u) => tasks.ownsWorkspace(me, u), adminOf: (me, p) => tasks.adminOf(me, p), log: line => console.log('[mass edit links] ' + line) });
// Merge two users (merge.js; Shervin, 14 December 2026, 6:27 pm): from a user's dropdown, into another user that is typed in
// and confirmed. One chain on the ledger, which mench.project reads once db/merge.js has set it (mergeState)
const mergeState = { ready: false, late: false };
const merging = require('./merge')({ pool, q, pub, Refuse: manage.Refuse, born, USER: 12274, VOID: pub.VOID,
  isAdmin: async id => ADMINS.has(Number(id)) || await holds(Number(id), 'SuperpowerOfIdeation').catch(() => true),
  extraNames: () => registry.ICONS.map(([name]) => registry.iconHandle(name)), hasApp: () => applayer.isReady(), ready: () => mergeState.ready,
  uniqueFields: () => uniq.fields(),
  // who merges: a holder of the superpower of Ideation (Shervin, 18 December 2026, 5:32 am), apps and the users the code knows by name included
  superAdmin: me => holds(Number(me.id), 'SuperpowerOfIdeation'),
  // after a merge the site reads again which user each birth it knows is now, and every list and word it keeps
  after: async () => { await settleBirths(); lists.clear(); legendMemo = { key: '', data: null, busy: null, busyKey: '', built: legendMemo.built, at: 0 }; beat.at = 0; },
  log: line => console.log('[merge] ' + line) });
// Which live user answers to each birth the code knows (born.settle): an app merged into a user that is no app makes that
// user the app. Read at a start and after each merge.
async function settleBirths() {
  const keys = [...Object.keys(APP_STATE), ...Object.keys(WORDS)].map(k => String(k).toLowerCase());
  const heirs = await born.settle(q, { keys, apps: Object.keys(APP_STATE) });
  if (heirs.size) console.log('[merge] ' + [...heirs].map(([id, b]) => 'user ' + id + ' answers to @' + b).join(', '));
}
// An app's files are named by the id of its user (apps/README.md). Merged into another user, the app has that user's id
// now: tools/appid.js renames its files and the code that names its number (Shervin, 18 December 2026, 5:33 am)
async function appFilesFollowMerges() {
  const ids = [...new Set(require('fs').readdirSync(require('path').join(__dirname, 'apps')).map(f => (/^(\d+)\./.exec(f) || [])[1]).filter(Boolean).map(Number))];
  const into = await merging.mergedInto(ids);
  for (const [was, now] of into) console.log('[apps] the files apps/' + was + '.* are an app that was merged into user ' + now + ': run  node tools/appid.js ' + was + ' ' + now + '  and push');
}
// Duplicate Contacts (apps/7704966.js; Shervin, 16 December 2026, 4:07 am): the users that share an email address or a phone
// number, ten groups a page; an administrator looks each group over and presses Merge (merge.js, unique.js)
const dupes = require('./apps/7704966')({ q, pub, uniq, merging, Refuse: manage.Refuse, log: line => console.log('[duplicate contacts] ' + line) });
// Listings, People, Reservations and Channels (Shervin, 9 December, 9:35 and 10:28 pm): what a member's PMS connections brought in, opened for them
// A member's own left menu on a site (mymenu.js). What can be put in one: the entries the ledger lists under @LeftMenu
// that are pages of their own, then every app of @apps the member can open at an address of its own. An entry had by
// following that sits under a superpower is an administrator's alone, as in the menu itself.
async function menuOffer(site, me) {
  const out = new Map(), page = b => { const st = APP_STATE[b]; return !!st && st[0] === 'live' && st[1] === 'self'; };
  for (const e of await leftmenu.list(q).catch(() => [])) {
    if (e.says.profile || e.says.button || e.says.fold || e.says.foot || !page(e.born) || (e.says.follow && e.gated && !me.admin)) continue;
    out.set(e.id, { id: e.id, born: e.born, handle: e.handle, name: e.name, cover: e.cover, about: e.about || '', href: '/' + String(e.handle).toLowerCase() });
  }
  const apps = (await api.apps(site, me)).apps.filter(a => a.status === 'live' && a.href && !a.hidden && (!a.power || me.admin) && !out.has(a.id));
  const borns = new Map((apps.length ? await q(`SELECT u.id, ${born.BORN('u')} AS born FROM mench.users u WHERE u.id = ANY($1::bigint[])`, [apps.map(a => a.id)]) : []).map(r => [Number(r.id), r.born]));
  for (const a of apps) out.set(a.id, { id: a.id, born: borns.get(a.id) || String(a.handle).toLowerCase(), handle: a.handle, name: a.name, cover: a.cover, about: a.about || '', href: a.href, featured: a.featured || 0 });
  return [...out.values()];
}
const contextMap = require('./contextmap')({ pool, q, registry, pulse, log: m => console.log('[context] ' + m) });      // context management as one list on the ledger, read by the About page (15 December)
const widgetsApp = require('./widgets')({ pool, q, registry, pulse, log: m => console.log('[widgets] ' + m) });      // the widgets of the left menu, and its editor (13 December)
/* A site's own order and widgets, from its Default Left Menu (leftmenu.js siteDefault; Shervin, 16 December 2026, 1:35 am:
   "sort the apps and the widgets (the ones that I selected) so that it can store that order properly for everyone to load
   by default"), read once a beat for each site */
const siteMenuMemo = new Map();
async function siteDefaultOf(siteId) {
  if (!siteId || !pool) return { apps: [], widgets: new Map() };
  const key = await pulse(), m = siteMenuMemo.get(siteId);
  if (m && m.key === key) return m.data;
  const data = await leftmenu.siteDefault(q, siteId).catch(e => { console.error('[menu] a site\'s order was not read: ' + e.message); return { apps: [], widgets: new Map() }; });
  if (siteMenuMemo.size > 500) siteMenuMemo.clear();
  siteMenuMemo.set(siteId, { key, data });
  return data;
}
// the widgets as a site has them: everyone's list, with the site's choice of which are on and in what order
async function widgetsHere(site) { return leftmenu.siteWidgets(await widgetsApp.list(), site ? (await siteDefaultOf(Number(site.id))).widgets : new Map()); }
const mymenu = require('./mymenu')({ pool, q, pub, freeHandle, offer: menuOffer, pulse, moved: () => { beat.at = 0; }, log: m => console.log(m), widgets: site => widgetsHere(site), pins: pinsPlace });
// A member's menu as the page draws it: their apps and their pins in the one order they put them in. With no menu of
// their own they have the site's, and their pins come after it.
const pinEntry = p => ({ pin: p.kind, born: '', handle: p.kind === 'user' ? p.handle : '', hashtag: p.kind === 'post' ? p.hashtag : undefined, name: p.kind === 'user' ? p.name : '#' + p.hashtag, cover: p.cover || '', href: p.kind === 'user' ? '/@' + p.handle : '/' + p.hashtag, count: p.count });
/* Customizing the left menu is for holders of the superpower of Ideation, for now (Shervin, 16 December 2026, 1:03 am:
   "the menu customization should for now be restricted to super admins only, so that I can focus on setting the default
   menus for each website. Later on, if I want to expand that role, I'll do it. For now, whoever has the superpower of
   ideation can basically do it"). Anyone else sees the site's own menu: the cog is not drawn for them, the window that
   edits a menu, its pins and its widgets refuse them, and a menu, pins or widget choices they saved before stay on the
   ledger and are not applied while this holds. */
async function customizes(me) { return !!me && !me.viaKey && await holds(me.id, 'SuperpowerOfIdeation').catch(() => false); }
const customizeNot = async () => Sx('SayForNowOnlyMembersWhoHoldCustomizeTheLeftMenu6pkc', "For now, only members who hold {} customize the left menu", ((await q(`SELECT name FROM mench.users u WHERE ${born.IS('u', "'superpowerofideation'")} LIMIT 1`).catch(() => []))[0] || {}).name || 'Ideation');
async function menuWhole(site, me) {
  if (!(await customizes(me))) return { own: null, pins: [] };
  const own = await mymenu.own(site, me).catch(e => { console.error('[menu] ' + e.message); return null; });
  const pins = ((await pinsOf(me).catch(() => null)) || { pins: [] }).pins;
  if (!own) return { own: null, pins: pins.map(pinEntry) };
  const all = [...own.map((a, i) => ({ at: a.num ?? i + 1, e: a })), ...pins.map((p, i) => ({ at: p.num ?? 1e9 + i, e: pinEntry(p) }))].sort((x, y) => x.at - y.at);
  return { own: all.map(x => x.e), pins: [] };
}
/* What each widget shows a member, eight lines at the most: { href, title, sub, count, done }. The three the menu had
   before (AI Chats, Recently Created, Who to Follow) are drawn by the page as they were; these are the ones added on
   13 December. Each is read from the ledger as that member may read it. */
const trend = { at: 0, key: '', rows: [] };
const widgetRows = {
  // the posts open to everyone that the most members viewed among the latest views on the ledger
  trendingposts: async () => {
    if (Date.now() - trend.at < 300000) return trend.rows;
    const rows = await q(`WITH v AS (SELECT l.post_in, l.user_in FROM mench.links l WHERE l.id > (SELECT max(id) FROM mench.links) - 300000 AND l.type = ANY($1::bigint[]) AND l.post_in IS NOT NULL AND l.user_in IS NOT NULL AND l.user_out IS NULL),
        t AS (SELECT post_in, count(DISTINCT user_in)::int AS n FROM v GROUP BY 1 ORDER BY 2 DESC, 1 DESC LIMIT 40)
      SELECT p.hashtag, ${TITLE('p.body')} AS title, t.n FROM t JOIN mench.posts p ON p.id = t.post_in WHERE p.body IS NOT NULL AND ${OPEN.replace('$L', '$2')} ORDER BY t.n DESC, p.id DESC LIMIT 8`, [[T.seen, T.start, T.cont], LIMITS]);
    trend.at = Date.now(); trend.rows = rows.map(r => ({ href: '/' + r.hashtag, title: r.title || '#' + r.hashtag, count: r.n }));
    return trend.rows;
  },
  recentlyviewed: async (site, me) => (await q(`SELECT p.hashtag, ${TITLE('p.body')} AS title FROM (SELECT l.post_in, max(l.id) AS last FROM mench.links l WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NOT NULL AND l.user_out IS NULL GROUP BY 1 ORDER BY 2 DESC LIMIT 40) v
      JOIN mench.posts p ON p.id = v.post_in WHERE p.body IS NOT NULL AND ${OPEN.replace('$L', '$3')} ORDER BY v.last DESC LIMIT 8`, [me.id, T.seen, LIMITS])).map(r => ({ href: '/' + r.hashtag, title: r.title || '#' + r.hashtag })),
  saved: async (site, me) => (await q(`SELECT p.hashtag, ${TITLE('p.body')} AS title FROM mench.links l JOIN mench.posts p ON p.id = l.post_in
      WHERE l.type = $3 AND l.user_in = $1 AND l.user_out IS NULL AND p.body IS NOT NULL AND (${OPEN.replace('$L', '$2')} OR p.creator = $1 OR ${GRANTED('p', '$1')}) ORDER BY l.id DESC LIMIT 8`, [me.id, LIMITS, T.save])).map(r => ({ href: '/' + r.hashtag, title: r.title || '#' + r.hashtag })),
  // the member's open tasks that have a due date, the soonest first
  mytasksdue: async (site, me) => { const r = await tasks.list(site, me); const list = (r && r.tasks) || [];
    return list.filter(t => t.due && !/done|complete|archiv|cancel/i.test(String(t.state || ''))).sort((a, b) => String(a.due).localeCompare(String(b.due))).slice(0, 8)
      .map(t => ({ href: '/' + t.hashtag, title: t.title || '#' + t.hashtag, sub: String(t.due).slice(0, 10) })); },
  // the member's upcoming events as the Calendar has them (apps/44349.js): every date not over yet on a post that bears on
  // them in the next four months (the most a calendar reads at once), the soonest first. A post that says its @EventDate is one of them
  upcomingevents: async (site, me) => { const today = new Date().toISOString().slice(0, 10), to = new Date(Date.now() + 118 * 86400000).toISOString().slice(0, 10);
    const r = await calendar.range(site, me, today, to, 'upcoming', today);
    return ((r && r.items) || []).filter(x => x.kind === 'date' && x.post && x.date >= today).sort((x, y) => (x.date + ' ' + x.time).localeCompare(y.date + ' ' + y.time)).slice(0, 8)
      .map(x => ({ href: '/' + x.post.hashtag, title: x.post.title || '#' + x.post.hashtag, sub: x.date + (x.time ? ' ' + x.time : '') + (x.field && x.field.name ? ' · ' + x.field.name : '') })); },
  // what the answers this member's keys paid for cost today and this month (the days and months of UTC)
  aiusage: async (site, me, href = '/aiusage') => { const now = new Date(), day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())), month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const [d, m] = await Promise.all([ai.spent(me, { from: day.toISOString() }), ai.spent(me, { from: month.toISOString() })]);
    const money = r => ((r && r.currencies) || []).map(c => ((c.currency && c.currency.name) || c.name || '') + ' ' + (Math.round((r.total.cost[c.cost] || 0) * 100) / 100).toFixed(2)).join(', ') || '0.00';
    const line = (title, r) => ({ href, title, sub: Sx('SayAnswers0bff', "{} answers", ((r && r.total && r.total.answers) || 0).toLocaleString()), count: money(r) });
    return [line(Sx('SayToday', "Today"), d), line(Sx('SayThisMonth', "This month"), m)]; } };
const widgetMore = { saved: '/saved', aiusage: '/aiusage', mytasksdue: '/tasks', upcomingevents: '/calendar' };
async function widgetsFor(site, me) {
  if (!me || me.viaKey) return { ok: true, widgets: [] };
  // in the member's own order where they sorted them (the Left Menu Editor), else as the ledger lists them
  const mayChoose = await customizes(me);      // the widgets a member turned on or off, and where they put them, count while they may customize the menu
  const all = mymenu.inOrder(widgetsApp.forMember(await widgetsHere(site), mayChoose ? await mymenu.chosen(site, me).catch(() => new Map()) : new Map()), mayChoose ? await mymenu.placed(site, me).catch(() => new Map()) : new Map()), out = [];
  for (const w of all) { const key = String(w.born || w.handle).toLowerCase(), read = widgetRows[key];
    const href = key === 'aiusage' ? '/' + String(w.handle || 'aiusage').toLowerCase() : widgetMore[key];      // AI Settings: at the handle it goes by today
    out.push({ key, handle: w.handle, name: w.name, cover: w.cover, on: w.on, href: href || undefined, rows: w.on && read ? await read(site, me, href).catch(e => { console.error('[widgets] ' + key + ': ' + e.message); return []; }) : undefined }); }
  return { ok: true, widgets: out };
}
const livepages = require('./apps/3900252.livepages');
const portfolio = require('./portfolio')({ q, pool, engine: pms.engine, readable: pms.readable, admins: ADMINS, Say: pub.Say, Refuse: pms.Refuse, tasks, licensing: pms.licensing, listingPages: (...a) => pms.listingPages(...a), log: m => console.log(m) });
// The cleaning fields of every listing Genie is on for, to whoever may run the checkout cleaning sync
async function checkoutSetup(me) {
  if (!me || me.viaKey) return { signin: true };
  if (!(await holds(me.id, 'SuperpowerOfIdeation').catch(() => false))) return { ok: false, error: Sx('SayTheCheckoutCleaningSyncIsForMembersWhoHoldTh01z5', "The checkout cleaning sync is for members who hold the superpower of Ideation") };
  const got = await portfolio.cleaningSetup(me);
  if (!got) return { ok: false, error: Sx('SayYourReservationsAreStillBeingReadTryAgainInA5ht4', "Your reservations are still being read. Try again in a minute") };
  const l = got.listings;
  return { ok: true, genie: l.length, withTemplate: l.filter(x => x.template).length, listings: l };
}
// Every listing custom field of one listing (its handle), as the member's connections brought them in: each field its PMS
// has, with the value it holds for this listing or none (Shervin, 14 December 2026, 11:24 pm: "for unit 3305, what are all
// the custom fields you see on Guesty?")
async function listingCustom(site, me, handle) {
  if (!me || me.viaKey) return { signin: true };
  if (!(await holds(me.id, 'SuperpowerOfIdeation').catch(() => false))) return { ok: false, error: Sx('SayTheCheckoutCleaningSyncIsForMembersWhoHoldTh01z5', "The checkout cleaning sync is for members who hold the superpower of Ideation") };
  const [l] = await q(`SELECT id, handle FROM mench.users WHERE lower(handle) = lower($1)`, [String(handle || '').replace(/^@/, '').slice(0, 80)]);
  if (!l) return { ok: false, error: Sx('SayNotFound', "Not found") };
  const keepers = (await portfolio.keepersOf(me)).map(Number);
  const all = await pms.customFields(site, me, ''), kind = (all.kinds || []).find(k => k.born === 'ListingCustomFields');
  const users = kind ? kind.users : [], ids = users.map(u => Number(u.user.id)).filter(Boolean);
  const vals = new Map();
  if (ids.length && keepers.length) for (const r of await q(`SELECT l.user_in, l.value, l.creator FROM mench.links l WHERE l.user_out = $1 AND l.user_in = ANY($2::bigint[]) AND l.creator = ANY($3::bigint[]) AND l.type = $4 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id DESC`, [l.id, ids, keepers, pub.INCLUDE]))
    if (!vals.has(Number(r.user_in))) vals.set(Number(r.user_in), { value: String(r.value ?? ''), by: Number(r.creator) });
  return { ok: true, listing: l.handle, fields: users.map(u => ({ field: u.user.name || u.user.handle, handle: u.user.handle, value: (vals.get(Number(u.user.id)) || {}).value || '' })) };
}
// Checkout cleaning tasks kept in step with the reservations (checkout.js; Shervin, 14 December 2026, 10:42 pm), by a loop that references @CheckoutCleaningSync, or by hand
// Domains (apps/7763693.js; Shervin, 22 December 2026, 1:30 pm): a member's own domain, from typed to live with nobody in between
const domainLab = DEV && process.env.DOMAINS_STAND_IN ? require(process.env.DOMAINS_STAND_IN) : {};      // on a developer's machine: a stand-in for DNS, Render and the outside world
const domains = require('./apps/7763693')({ q, pool, pub, born, uses, pms, tasks, sites: loadSites, forget: () => { sites.at = 0; beat.at = 0; }, freeHandle, token: websiteToken, guard: (me, text) => social.guard(me, text), HOME, isAdmin, admins: ADMINS,
  choices: async (menu, key) => { await legend(); const t = (legendMemo.trees || {})[String(menu).toLowerCase()], e = t && [...t.kids, ...(t.off || [])].find(k => k.key === key); return e ? e.name : key; },
  email: async (id, subject, text) => { const to = await contactOf(Number(id), EMAIL).catch(() => ''); if (!to) return false; if (DEV) { console.log('[dev] email to member ' + id + ': ' + subject + '\n' + text); return true; } await sendEmail(to, subject, text, HOME); return true; },
  Resolver: require('dns').promises.Resolver, service: async () => process.env.RENDER_SERVICE_ID || '', target: { ...require('./apps/7763693').TARGET, ...(process.env.RENDER_EXTERNAL_HOSTNAME ? { host: process.env.RENDER_EXTERNAL_HOSTNAME.toLowerCase() } : {}) },
  answers: async (host, handle) => { const r = await require('./outbound').call('https://' + host + '/api/site', { ms: 9000, most: 400000 }); return r.status === 200 && !!r.data && String(r.data.handle || '').toLowerCase() === String(handle).toLowerCase(); },
  log: line => console.log('[domains] ' + line), ...domainLab });
// What a domain is, asked while it is typed: a few times a second at the most for one member, since each question goes out to name servers
async function domainLook(me, typed) { if (!mayLook('domain:' + me.id)) return { ok: false, bad: 'busy', say: Sx('SayTooManySearchesTryAgainInAMinute97oz', "Too many searches. Try again in a minute") }; return domains.look(me, String(typed).slice(0, 300)); }
// The left menu each kind of site starts with, for the preview: everyone's, then what that kind has beside it
async function domainMenus() {
  const everyone = ['Search', 'Notifications', 'Messages', 'tasks', 'apps'], M$ = require('./apps/7763693').MENU, all = [...new Set([...everyone, ...Object.values(M$).flat()])], at = await born.idsOf(q, all);
  const named = new Map((await q(`SELECT id, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [Object.values(at).map(Number).filter(Boolean)])).map(u => [Number(u.id), { name: u.name, cover: u.cover }]));
  return Object.fromEntries(Object.entries(M$).map(([k, more]) => [k, [...everyone.slice(0, 4), ...more, ...everyone.slice(4)].map(h => named.get(Number(at[h.toLowerCase()]))).filter(Boolean)]));
}
const checkout = require('./checkout')({ q, pool, pub, portfolio, tasks, present, CARD, idsOf: born.idsOf, read: (...a) => api.sourceRead(...a), admins: ADMINS, members, log: m => console.log(m) });
// The list of Projects, each with how many team users it has beside its members: one list of members in the app (Shervin, 15 December 2026, 8:25 am)
async function projectsList(me, find) {
  const r = await pms.workspaces(me, { find });
  if (!r || !r.ok || !Array.isArray(r.list)) return r;
  const counts = await payroll.teamCounts(me, r.list.filter(w => w.id).map(w => w.id)).catch(() => null);
  r.list = r.list.map(w => (w.id && counts ? { ...w, team: counts.get(Number(w.id)) || 0 } : w));      // (each keeps its id: the page knows a line of the tree by it, and which team stands under which)
  return r;
}
// Task Mapper: every checkout of the Genie listings beside its cleaning task, and the tasks that were cancelled or moved (apps/7691979.js; Shervin, 15 December 2026, 7:39 am)
const taskMapper = require('./apps/7691979')({ q, portfolio, tasks });
// Payroll (apps/7687070.js; Shervin, 14 December 2026, 4:37 and 4:44 pm): a project's payroll, period by period, from its people's tasks
const payroll = require('./apps/7687070')({ q, pool, pub, pms, portfolio, idsOf: born.idsOf, OPEN, LIMITS, GRANTED, present, admins: ADMINS, photoKind: FILE_KIND.photo, log: m => console.log(m) });
// Supply Orders (apps/7703601.js; Shervin, 16 December 2026, 12:56 am): a supply order for a Genie property, from the form #SupplyOrderForm
const supplyOrders = require('./apps/7703601')({ q, pool, pub, pms, portfolio, born, present, marksOf: ids => discover.marksOf(ids), CARD, log: m => console.log(m) });
// Unassign (apps/7703989.js; Shervin, 16 December 2026, 1:48 am): the reservations a PMS holds on a multi-unit itself, under
// @Unassigned, kept by a loop that references it, with a task for the administrators of each one's project
// Skills (Shervin, 16 December 2026, 1:44 am): a skill is a post that references @Skill; the app lists a project's skills and adds one
const skills = require('./apps/7704290')({ q, pool, pub, pms, portfolio, born, mayOpen: (rows, me) => mayOpen(rows, me), LIMITS, admins: ADMINS, log: m => console.log(m) });
// Genie AI (Shervin, 16 December 2026, 1:44 am): a guest's message read by the member's own AI, matched to a skill of the project and
// answered in a draft; its chat; and a guest's new message read as a connection writes it (the import says so)
const genie = require('./apps/7704294')({ q, pool, pub, pms, portfolio, skills, inbox, messaging, ai, born, admins: ADMINS, home: HOME.id, log: m => console.log(m), moved: () => { beat.at = 0; } });
pms.engine.onInbound(e => genie.heard(e));
const issues = require('./issues')({ q, pub, tasks, portfolio, skills, born, log: m => console.log(m) });      // Issues: what went wrong in a home, from the report to the fix (Shervin, 22 December 2026, 1:18 pm)
const todayApp = require('./today')({ portfolio, taskMapper, inbox, genie, issues });      // Today: one day of the homes Genie is on for (Shervin, 22 December 2026, 1:18 pm)
const unassign = require('./apps/7703989')({ q, pool, pub, pms, portfolio, tasks, born, admins: ADMINS, holds: id => holds(id, 'SuperpowerOfIdeation').catch(() => false), log: m => console.log(m) });
// What the connections brought in is kept in the server's memory, and every start empties it (portfolio.js, warm; Shervin,
// 13 December 2026, 4:26 pm: "when I click on the listings app, it takes so long to load"). It is read again for the
// administrators shortly after a start, so the first click on Listings, People or Reservations finds it there.
if (pool) { const t = setTimeout(() => { for (const id of ADMINS) portfolio.warm({ id, admin: true }).catch(e => console.error('[portfolio] not read ahead for member ' + id + ': ' + quiet(e))); }, 25000); if (t.unref) t.unref(); }
// bookings made at a PMS from the Reservations app: a new one, one like another, an owner's stay (apps/3900264.reserve.js; Shervin, 12 December 2026, 3:55 pm)
const reserve = require('./apps/3900264.reserve')({ pms, engine: pms.engine, portfolio, Say: pub.Say, Refuse: pms.Refuse, log: m => console.log(m) });
pms.onChange(id => portfolio.forget(id));      // a workspace switched, a connection shared or taken back: what each member reads is read again
// Ratings read for what lies behind them (apps/3900252.ratingsread.js): on the member's own key, as a run they start
const ratingsRead = require('./apps/3900252.ratingsread')({ pool, q, pub, ai, portfolio, log: m => console.log(m), moved: () => { beat.at = 0; } });
// Every rating that comes in is read (Shervin, 13 December 2026, 11:16 pm: "process every inbound rating or review and see
// what's the underlying pattern"): every 30 minutes, for each member who has read their ratings before, the ones not read
// yet are read, as a press on "Read them" would, on the member's own AI key (their budgets and rests hold). A member who
// has never read theirs is left to press it once: that is what says their key may be spent on it.
let carried = null;                                          // the carrying over at the start (apps/3900252.ratingsread.js, carry), once it has run
async function readNewRatings() {
  if (!carried) return; await carried;
  const K = await born.idsOf(q, ['RatingReason']); if (!K.ratingreason) return;
  const sites = await loadSites().catch(() => []);
  for (const r of await q(`SELECT DISTINCT ON (creator) creator, domain FROM mench.chains WHERE type = $1 ORDER BY creator, id DESC`, [Number(K.ratingreason)])) {
    try {
      const [u] = await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = $1`, [r.creator]); if (!u) continue;
      const me = { id: Number(u.id), handle: u.handle, name: u.name, cover: u.cover || '', admin: ADMINS.has(Number(u.id)) }, now = ratingsRead.status(me);
      if (now && now.state === 'running') continue;
      const got = await portfolio.ratingsToRead(me, 1); if (!got || !got.items.length) continue;
      const s = sites.find(x => Number(x.id) === Number(r.domain)), site = await siteFor({ headers: { host: (s && hostsOf(s)[0]) || '' } });
      await ratingsRead.start(site, me, {});
      console.log('[ratings] new ratings of member ' + me.id + ' are being read on their own');
    } catch (e) { if (!(e instanceof pub.Say)) console.error('[ratings] the new ratings of member ' + r.creator + ' were not read: ' + e.message); }
  }
}
if (pool) { const t = setTimeout(function again() { readNewRatings().catch(e => console.error('[ratings] ' + e.message)).finally(() => { const n = setTimeout(again, 30 * 60000); if (n.unref) n.unref(); }); }, 4 * 60000); if (t.unref) t.unref(); }
// Genie Billing (apps/5733853.js; Shervin, 11 December, 7:02 pm): what each company owes for its Genie listings, its cards at Stripe, its invoices
const genieBillingRates = require('./apps/5733853.billing');                 // how a rate written on the ledger ("2.5%") is read
const genieBilling = require('./apps/5733853')({ pool, q, pub, pms, portfolio, admins: ADMINS, log: m => console.log(m), moved: () => { beat.at = 0; } });
const numbers = require('./homenumbers')({ portfolio, payroll, billing: genieBilling });      // the numbers of the homes, month by month: Reports, Owners and Finance (Shervin, 22 December 2026, 1:18 pm)
const pricing = require('./pricing')({ portfolio, pms, log: m => console.log(m) });      // Pricing: what each home asks for a night and how booked it is (the same)
const access = require('./access')({ portfolio, genie, skills });      // Access: how each guest who arrives soon gets in (the same)
// All Models, the index of every model (Shervin, 9 December, 11:09 pm): what is known of each version, read daily from Artificial Analysis and Arena
const models = require('./apps/3895802')({ q, pool, ai, Say: pub.Say, Refuse: pms.Refuse, log: m => console.log(m) });
const sizeSaid = b => b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
async function fileUser(site, me, kept) {
  const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(64167)');                             // the ledger's writer lock: two people sending the same file at once still make one user
    const [had] = await run(`SELECT u.id, u.handle FROM mench.users u WHERE u.cover = $1 AND ${IS_FILE} ORDER BY u.id LIMIT 1`, [kept.url]);
    if (had) { await client.query('COMMIT'); return { id: Number(had.id), handle: had.handle, created: false }; }
    const [group] = await run(`SELECT handle, name FROM mench.users WHERE id = $1`, [FILE_KIND[kept.kind]]);
    if (!group) throw new Error('the ledger has no user ' + FILE_KIND[kept.kind]);
    let handle = '', len = 12;
    do { handle = group.handle + kept.sha.slice(0, len); len += 4; } while (len <= 64 && (await run(`SELECT 1 FROM mench.users WHERE lower(handle) = lower($1)`, [handle])).length);
    const about = kept.sealed ? kept.type + ', kept encrypted: it opens only for those who may read a post that shows it'
      : kept.type + (kept.wide ? ', ' + kept.wide + ' \u00d7 ' + kept.high : '') + ', ' + sizeSaid(kept.bytes) + '\nSHA-256 ' + kept.sha;
    const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [site.id, me.id, 12274, '@' + handle + '\n' + kept.url + '\n' + group.name + ' ' + kept.sha.slice(0, 8) + '\n' + about]);
    await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [site.id, me.id, pub.INCLUDE, FILE_KIND[kept.kind], id]);
    await client.query('COMMIT');
    return { id: Number(id), handle, created: true };
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
}
// The files among these users: id → { handle, url, kind }.
const INSIDE_ONLY = '\u0000inside';                         // api.post asked for the posts shown inside it alone: all of them, for a list's Show more
const COUNTS_ONLY = '\u0000counts';                         // api.user and api.post asked for their menu's counts alone (a glance)
const report = { memo: new Map() };                           // the pages of api.report, until the pulse moves
let tofollowMemo = { at: 0, rows: null };                      // the members most followed, the same for every reader, read again every five minutes
const aiContext = (...a) => api.aiAround(...a);
// What each of these posts leads on to, by title: an answer that was divided into its ideas shows them under it, so two
// answers to the same post can be read side by side without opening either. Only what this reader may open.
async function leadsOf(cards, mine, admin) {
  const ids = cards.filter(c => c.counts.next > 0).map(c => c.id);
  if (!ids.length) return cards;
  const rows = await q(`SELECT l.post_in AS at, p.hashtag, ${TITLE('p.body')} AS title FROM mench.links l JOIN mench.posts p ON p.id = l.post_out
    WHERE l.post_in = ANY($1) AND l.type = $2 AND l.user_in IS NULL AND l.user_out IS NULL AND (${OPEN.replace('$L', '$3')} OR p.creator = $4 OR $5 OR ${GRANTED('p', '$4')}) ORDER BY ${ledgerOrder.LEADS('l')}`, [ids, T.next, LIMITS, mine || 0, !!admin]);
  const names = await lookup(rows.map(r => r.title), []), by = new Map();
  for (const r of rows) { const k = String(r.at); if (!by.has(k)) by.set(k, []); if (by.get(k).length < 8) by.get(k).push({ hashtag: r.hashtag, title: named(r.title || '', names) || '#' + r.hashtag }); }
  return cards.map(c => by.has(String(c.id)) ? { ...c, leads: by.get(String(c.id)) } : c);
}
// A message's words as its chat shows them: the lines that only say who it is for (;@member) are left out.
const messageText = c => String(c.text || '') === '' && !c.title ? '' : [c.title, c.text].filter(x => x !== undefined && x !== null && x !== '').join('\n').split('\n').filter(l => !/^\s*;@[A-Za-z0-9_]+\s*$/.test(l)).join('\n').trim();
// The users that stand for AI versions, whose answers in a chat belong to it: read again when the ledger moves.
let aiVersionMemo = { key: '', ids: [] };
let aiSetMemo = { key: '', sets: [] };
async function aiVersionIds() {
  if (aiVersionMemo.key === beat.v) return aiVersionMemo.ids;
  const ids = [];
  for (const a of await ai.apps()) if (a.service) for (const v of await ai.versions(a)) ids.push(v.id);
  aiVersionMemo = { key: beat.v, ids };
  return ids;
}
// A file's address as a page reads it: an encrypted one (a file of a limited post) is read from the site the reader is on (its address on the ledger names
// the site it was sent from), so a member's own sign-in comes with the request.
const SEALED_FILE = /^https:\/\/[^/]+(\/[A-Za-z0-9_-]+\/s[0-9a-f]{64}\.(jpg|png|gif|webp|mp4|mov|webm|weba|m4a|ogg))$/;
const fileUrl = url => { const m = SEALED_FILE.exec(String(url || '')); return m ? m[1] : url; };
async function filesAmong(ids) {
  const out = new Map();
  if (!ids.length) return out;
  for (const r of await q(`SELECT u.id, u.handle, u.cover, (SELECT k.user_in FROM mench.links k WHERE k.user_in = ANY($2) AND k.user_out = u.id AND k.type = $3 AND k.post_in IS NULL AND k.post_out IS NULL ORDER BY k.id LIMIT 1) AS kind
    FROM mench.users u WHERE u.id = ANY($1) AND u.cover ~ '^https://'`, [ids, Object.values(FILE_KIND), pub.INCLUDE]))
    if (r.kind) out.set(Number(r.id), { handle: r.handle, url: fileUrl(r.cover), kind: kindOfFile(r.kind), sealed: SEALED_FILE.test(r.cover) || undefined });
  return out;
}
const edited = new Map();                                  // a member's own changes by hand (their profile, their posts removed): 30 an hour, as for posts
function mayEdit(id, now = Date.now()) {
  const log = (edited.get(id) || []).filter(t => now - t < 3600000);
  if (log.length >= 30) return false;
  edited.set(id, [...log, now]);
  return true;
}
const readRaw = req => new Promise((resolve, reject) => {        // a body as it was sent, for a call whose signature is over its exact bytes: 512 KB at most
  let size = 0; const parts = [];
  req.on('data', d => { size += d.length; if (size <= 512000) parts.push(d); });
  req.on('end', () => size > 512000 ? reject(Object.assign(new Error('Too large'), { status: 413 })) : resolve(Buffer.concat(parts).toString('utf8')));
  req.on('error', reject);
});
const readJson = (req, most = 120000) => new Promise((resolve, reject) => {       // a body past 120 KB (or what its address takes) is read to its end and refused, so the answer still reaches the sender
  let size = 0; const parts = [];
  req.on('data', d => { size += d.length; if (size <= most) parts.push(d); });
  req.on('end', () => {
    if (size > most) return reject(Object.assign(new Error('Too large'), { status: 413, say: Sx('SayThatIsTooLongToSend', "That is too long to send") }));
    try { resolve(JSON.parse(Buffer.concat(parts).toString('utf8') || '{}')); } catch (e) { reject(Object.assign(new Error('Not JSON'), { status: 400, say: Sx('SayThatWasNotReadable', "That was not readable") })); }
  });
  req.on('error', reject);
});

/* ---------- a start with a database: the site key, every value as it reads, the ledger's own lists ---------- */
// A reading view of the ledger. Ids are the names of things and never change, so they have gaps; position counts every
// chain from 1. Nothing is stored twice.
// (the app each chain was written through is its last column, once the ledger has it: see appColumn)
const ledgerView = () => `CREATE OR REPLACE VIEW mench.ledger AS
  SELECT row_number() OVER (ORDER BY id) AS position, id, time, domain, creator, type, user_in, user_out, post_in, post_out, num, voids, value${applayer.isReady() ? ', app' : ''}
    FROM mench.chains`;
// The app of a chain (db/app.js; Shervin, 12 December 2026): the column mench.chains.app, added once, and the write path as
// db/schema.sql has it, set at every start. A ledger that cannot be had now (its table is in use) is left exactly as it
// was and asked again each minute: until it has the column, chains are written as before, without their app, and nothing
// else waits for it. Once it has, every append the server sends names the app in hand (applayer.js).
const appLate = { was: false };
async function appColumn() {
  try {
    await applayer.as(0, () => addApp(pool, line => console.log('[start] ' + line)));      // as no app: these statements define mench.append itself, and leave as they are written
    applayer.ready(true);
    if (appLate.was) {                                        // it came after the start had gone on: the view and the index follow it
      appLate.was = false;
      await q(ledgerView()).catch(e => console.error('[start] the mench.ledger view was not created: ' + e.message));
      await bring();
      console.log('[start] the app column is there now: every chain says the app it was written through');
    }
  } catch (e) {
    applayer.ready(false); appLate.was = true;
    console.error('[start] the app column could not be added (' + String(e && e.message).slice(0, 160) + '): the ledger is as it was, and is asked again in a minute');
    const t = setTimeout(() => { appColumn().catch(() => {}); }, 60000); if (t.unref) t.unref();
  }
}
// Merging users (db/merge.js; Shervin, 14 December 2026): mench.project as db/schema.sql has it, set at every start. A ledger
// that cannot be had now is asked again in a minute, and until then nothing is merged; one that holds chains of the merge's
// shape from before is left as it is, and merging stays off.
const { installMerge } = require('./db/merge'), schema = require('./db/keep');
// the database's own functions and its indexes, as db/schema.sql has them (db/keep.js)
const bring = () => applayer.as(0, () => schema.keep(pool, line => console.log('[start] ' + line))).catch(e => console.error('[start] the database was not brought to db/schema.sql: ' + quiet(e)));
async function mergeColumn() {
  try {
    const r = await applayer.as(0, () => installMerge(pool, line => console.log('[start] ' + line)));
    mergeState.ready = !!r.set;
  } catch (e) {
    mergeState.ready = false;
    console.error('[start] the merging write path could not be set (' + String(e && e.message).slice(0, 160) + '): nothing is merged, and the ledger is asked again in a minute');
    const t = setTimeout(() => { mergeColumn().catch(() => {}); }, 60000); if (t.unref) t.unref();
  }
}
// Sign-in opens only once the site key is ready and every value on the ledger reads as it was written, so a half-prepared
// ledger never looks like a lost code.
const state = { ledger: false, ready: false, trouble: '', tries: 0, unsealed: null };
// Nothing on the ledger is encrypted (Shervin, 10 December 2026: "remove the entire seal logic by unsealing all the values
// you sealed and placing them back on chain"). A ledger that still holds values encrypted before then has them opened and
// written back as they read (db/unseal.js): at the first start, before sign-in opens, and again a few minutes later for
// whatever the server this one replaced wrote meanwhile. Once nothing is left, the member keys that opened them are
// deleted, and from then on a start does not look again. The fields whose values were encrypted are placed under
// @PrivateValues, as @Shervin, so no list shows them.
async function unsealAll(when) {
  if (!(await memberKeysLeft())) return { opened: 0, failed: 0, left: 0, fields: [] };      // no member key: nothing could still be encrypted
  const k = await keys(), r = await unseal(pool, k.root, line => console.log('[unseal] ' + line));
  state.unsealed = { opened: (state.unsealed ? state.unsealed.opened : 0) + r.opened, failed: r.failed, left: r.left, at: new Date().toISOString() };
  if (r.fields.length) state.unsealedFields = [...new Set([...(state.unsealedFields || []), ...r.fields])];
  if (!r.left) {
    const n = await dropMemberKeys(pool);
    console.log('[unseal] ' + when + ': nothing on the ledger is encrypted' + (n ? '; the ' + n + ' member keys, which opened nothing any more, are deleted' : ''));
  } else console.log('[unseal] ' + when + ': ' + r.left + ' values are still encrypted (named above); the member keys are kept for them');
  return r;
}
// The fields whose values were encrypted, placed under @PrivateValues as @Shervin: a member is never placed there, nor a field
// that is private already. Each one once.
async function keepPrivate() {
  const ids = state.unsealedFields || [];
  if (!ids.length) return;
  const list = await born.idOf(q, 'PrivateValues').catch(() => 0), [sh] = await q(`SELECT id FROM mench.users WHERE lower(handle) = 'shervin'`);
  if (!list || !sh) return console.log('[unseal] @PrivateValues or @Shervin is not on the ledger yet: ' + ids.length + ' fields wait to be placed under it');
  const have = await privateFields(), members = new Set((await q(`SELECT user_out FROM mench.links WHERE user_in = $1 AND user_out = ANY($2::bigint[]) AND post_in IS NULL AND post_out IS NULL`, [ACTIVE, ids])).map(r => Number(r.user_out)));
  const want = ids.filter(id => !have.has(id) && !SECRET_FIELDS.has(id) && !members.has(id));
  const placed = [];
  for (const id of want) {
    const [u] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [id]); if (!u) continue;
    await q(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [HOME.id, Number(sh.id), pub.INCLUDE, list, id]);
    placed.push('@' + u.handle);
  }
  state.unsealedFields = [];
  if (placed.length) { privateValues.at = -1; beat.at = 0; console.log('[unseal] placed under @PrivateValues, as @Shervin: ' + placed.join(', ')); }
}
// Settings that became ledger values (Shervin, 12 December 2026: "we want to move them to ... on-chain information"):
//   SITES        a site's tagline is the first line of its own description; its name, picture and background are its own
//   EMAIL_FROM   the home site's own address is the value of the link that places it under @EmailUs, as for every site
// What the settings held was written there once, as @Shervin, at the starts of that day; the settings are deleted and
// nothing reads them.
// (Until 12 December 2026 two settings, IMPORT_MEMBERS and IMPORT_MONDAY, brought a team and its Monday boards over at
// the start, once. Both ran, the settings are deleted, and that code is gone; what they wrote is on the ledger.)
// The workspaces imported from Monday (Shervin, 8 December): a name that begins with the emoji that is already its
// picture is written again without it, as @Shervin (user 1). Only the imported ones, which say "Monday board" in their
// description; a name already without it is left alone, so this writes nothing a second time.
async function trimImportedNames() {
  const [wsHome] = await q(`SELECT id FROM mench.users u WHERE ${born.IS('u', "'workspace'")} ORDER BY id LIMIT 1`);
  if (!wsHome) return;
  const rows = await q(`SELECT u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS bio, u.version FROM mench.users u
    JOIN mench.links l ON l.user_out = u.id AND l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL WHERE u.creator = 1 AND u.bio LIKE 'Monday board %'`, [wsHome.id, pub.INCLUDE]);
  const plain = x => String(x).replace(/[\uFE0F\u200D]/g, '');
  let n = 0;
  for (const u of rows) {
    const g = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(String(u.name || ''))][0];
    if (!g || !u.cover || plain(g.segment) !== plain(u.cover)) continue;
    const name = String(u.name).slice(g.segment.length).replace(/^[\s\uFE0F\u200D]+/, '').trim();
    if (!name) continue;
    const client = await pool.connect();
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      await client.query(`SELECT mench.append($1, 1, 12274, p_user_in => $2, p_voids => $3, p_value => $4)`, [HOME.id, u.id, u.version, '@' + u.handle + '\n' + u.cover + '\n' + name + (u.bio ? '\n' + u.bio : '')]);
      await client.query('COMMIT'); n++;
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); console.error('[monday] @' + u.handle + ' kept its name: ' + quiet(e)); } finally { client.release(); }
  }
  if (n) { beat.at = 0; console.log('[monday] ' + n + ' imported workspaces renamed without the emoji of their picture, as @Shervin'); }
}
/* ---------- background jobs (apps/6172865.js; Shervin, 12 December 2026, 4:47 pm) ---------- */
// "Enable logs for background jobs and perhaps create another app called Background View that allows visibility into
// background jobs for centralized monitoring and management." What the server does by itself is kept in one place: each
// job a user on the ledger, each turn counted and said in the log, the turns worth going back to written on the ledger
// as views of the job, and all of it shown and managed in Background View (/backgroundview, administrators).
const jobsOf = require('./apps/6172865');
const jobMemo = { users: null, usersAt: 0, paused: null, pausedAt: 0 };
// the app, its list, its buttons, its two types and its jobs as the ledger names them today, by the handles they were born with (in lower case)
async function jobUsers() {
  if (jobMemo.users && Date.now() - jobMemo.usersAt < 60000) return jobMemo.users;
  const at = await born.idsOf(q, jobsOf.HANDLES), ids = Object.values(at), out = {};
  const rows = ids.length ? await q(`SELECT id, handle, name, coalesce(cover, '') AS cover, split_part(coalesce(bio, ''), E'\n', 1) AS about FROM mench.users WHERE id = ANY($1::bigint[])`, [ids]) : [];
  const byId = new Map(rows.map(r => [Number(r.id), r]));
  for (const [h, id] of Object.entries(at)) { const r = byId.get(Number(id)); if (r) out[h.toLowerCase()] = { id: Number(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover, about: r.about }; }
  if (Object.keys(out).length) { jobMemo.users = out; jobMemo.usersAt = Date.now(); }
  return out;
}
// The jobs an administrator paused: { key → { link, by, at } }. A link of the hidden type @JobPaused at the job, read from
// the ledger at most every fifteen seconds: a job paused on one server is passed over on every one.
async function jobsPaused() {
  if (jobMemo.paused && Date.now() - jobMemo.pausedAt < 15000) return jobMemo.paused;
  const users = await jobUsers(), type = users.jobpaused, out = new Map(), keyOf = new Map(jobsOf.JOBS.map(j => [users[j[0].toLowerCase()] ? users[j[0].toLowerCase()].id : 0, j[0]]).filter(x => x[0]));
  if (type && keyOf.size) for (const r of await q(`SELECT l.id, l.user_in, c.time, u.handle FROM mench.links l JOIN mench.chains c ON c.id = l.id JOIN mench.users u ON u.id = l.creator
    WHERE l.type = $1 AND l.user_in = ANY($2::bigint[]) AND l.user_out IS NOT NULL AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id`, [type.id, [...keyOf.keys()]])) { const key = keyOf.get(Number(r.user_in)); if (key) out.set(key, { link: Number(r.id), by: r.handle, at: r.time }); }
  jobMemo.paused = out; jobMemo.pausedAt = Date.now();
  return out;
}
// A turn kept on the ledger: a view of the job (a link of the hidden type @JobRun: the job, and who it ran for), written
// by who started it: Background View when its time came, the member who ran it by hand. Its number is the minute it
// began in; its value is read as a loop's view is: words for what it did, "Not done: …" for why it could not.
async function jobRecord(j, e, by) {
  const users = await jobUsers(), type = users.jobrun, job = users[j.key.toLowerCase()], app = users.backgroundview;
  if (!type || !job || !state.ledger) return;
  const who = by && Number(by.id) > 0 ? Number(by.id) : 0;
  await asApp(jobsOf.APP.handle, () => q(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7)`, [HOME.id, who || (app ? app.id : HOME.id), type.id, job.id, who || HOME.id, Math.floor(e.at / 60000), e.state === 'failed' ? loops.NOT_DONE + e.said : e.said || null]));
  beat.at = 0;
}
// the turns of a job that were kept on the ledger, newest first
async function jobViews(job, limit = 8) {
  const users = await jobUsers(), type = users.jobrun, app = users.backgroundview ? users.backgroundview.id : 0; if (!type || !job) return [];
  return (await q(`SELECT l.id, l.value, l.creator, c.time, u.handle, u.name, coalesce(u.cover, '') AS cover FROM mench.links l JOIN mench.chains c ON c.id = l.id JOIN mench.users u ON u.id = l.creator
    WHERE l.type = $1 AND l.user_in = $2 AND l.user_out IS NOT NULL AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id DESC LIMIT $3`, [type.id, job, limit]))
    .map(r => { const v = loops.read(r.value); return { id: String(r.id), at: r.time, state: v.state, said: v.said, hand: Number(r.creator) !== app && Number(r.creator) !== HOME.id, by: { handle: r.handle, name: r.name || r.handle, cover: r.cover } }; });
}

// What this server can say of itself (Test Cases, Background View): the memory it uses against what it may, how long it
// was held up, and how many of its answers were errors. Kept in memory, a minute at a time; nothing of it is written.
const vitals = (() => {
  const os = require('os'), { monitorEventLoopDelay } = require('perf_hooks'), STEP = 20;
  const held = monitorEventLoopDelay({ resolution: STEP }), lags = [];      // how late the server came to its own work, in ten-second samples of the last minute
  held.enable();
  const peak = { max: 0, sum: 0, n: 0 };                     // the same, since the log last said it
  setInterval(() => { const one = { mean: Math.max(0, (held.mean || 0) / 1e6 - STEP), max: Math.max(0, (held.max || 0) / 1e6 - STEP) };
    lags.push(one); if (lags.length > 6) lags.shift(); peak.max = Math.max(peak.max, one.max); peak.sum += one.mean; peak.n++; held.reset(); }, 10000).unref();
  let limit = 0;
  const most = () => {                                       // what this server may use: its container's limit, or the machine's memory where it has none
    if (limit) return limit;
    for (const f of ['/sys/fs/cgroup/memory.max', '/sys/fs/cgroup/memory/memory.limit_in_bytes']) { try { const n = Number(String(fs.readFileSync(f, 'utf8')).trim()); if (n > 0 && n < 1e15) { limit = n; return limit; } } catch (e) { /* not this kind of container */ } }
    limit = os.totalmem(); return limit;
  };
  const minutes = new Map(), bad = [];                       // minute → { n, bad, early }; the last answers that were an error: { at, path, status }
  // Every answer is counted once it has gone out. An address is kept without what was asked of it (no words searched for,
  // no key). An error answered before sign-in opened is counted apart (early): a server that is still reading the ledger
  // says "not ready yet" to whoever asks, and that is its start, not a fault of the page asked for.
  function count(req, res) {
    res.on('finish', () => {
      const m = Math.floor(Date.now() / 60000); let b = minutes.get(m);
      if (!b) { b = { n: 0, bad: 0, early: 0 }; minutes.set(m, b); for (const k of minutes.keys()) if (k < m - 60) minutes.delete(k); }
      b.n++;
      if (res.statusCode < 500) return;
      if (!state.ready) { b.early++; return; }
      b.bad++; bad.unshift({ at: Date.now(), path: String(req.url || '').split('?')[0].slice(0, 80), status: res.statusCode }); if (bad.length > 8) bad.length = 8;
    });
  }
  const answers = (over = 15) => { const m = Math.floor(Date.now() / 60000); let n = 0, wrong = 0, early = 0; for (const [k, b] of minutes) if (k > m - over) { n += b.n; wrong += b.bad; early += b.early; }
    return { minutes: over, total: n, bad: wrong, early, last: bad.filter(x => Date.now() - x.at < over * 60000).slice(0, 3).map(x => ({ at: new Date(x.at).toISOString(), path: x.path, status: x.status })) }; };
  const memory = () => { const u = process.memoryUsage(); return { used: u.rss, heap: u.heapUsed, most: most() }; };
  const lag = () => ({ mean: lags.length ? Math.round(lags.reduce((t, l) => t + l.mean, 0) / lags.length) : 0, max: Math.round(Math.max(0, ...lags.map(l => l.max))), samples: lags.length });
  // what the log says of the while since it last said it → { max, mean }, and the count begins again
  const since = () => { const out = { max: Math.round(peak.max), mean: peak.n ? Math.round(peak.sum / peak.n) : 0 }; peak.max = 0; peak.sum = 0; peak.n = 0; return out; };
  return { count, answers, memory, lag, since };
})();
// the name of this server among the servers of the service: the last part of what Render calls it (a server started again
// where it stood keeps its name; one made for a deploy has a new one)
const SERVER = String(process.env.RENDER_INSTANCE_ID || '').split('-').pop().replace(/[^A-Za-z0-9]/g, '').slice(0, 12) || 'local';
// Once in ten minutes the log says how this server stands: the memory it uses, how long it was held up by its own work,
// its answers and how many were errors, its connections to the database. What Test Cases reads at the moment it is opened
// is in the log for the whole day.
setInterval(() => { try {
  const m = vitals.memory(), l = vitals.since(), a = vitals.answers(10), mb = n => Math.round(n / 1048576);
  console.log('[server] ' + SERVER + ' on code ' + BUILD.slice(0, 7) + ', in the last 10 min: memory ' + mb(m.used) + ' of ' + mb(m.most) + ' MB (' + mb(m.heap) + ' MB held by the code), held up at most ' + l.max + ' ms (' + l.mean + ' ms on average), '
    + a.total + ' answers of which ' + a.bad + ' errors' + (a.bad ? ' (' + a.last.map(e => e.status + ' at ' + e.path).join(', ') + ')' : '') + (a.early ? ' and ' + a.early + ' "not ready yet" while it started' : '') + (pool ? ', ' + [[pagePool, 'pages'], [pool, 'everything else']].map(([p, whose]) => (p.totalCount - p.idleCount) + ' of ' + p.options.max + ' connections for ' + whose + ' in use' + (p.waitingCount ? ' and ' + p.waitingCount + ' waited for' : '')).join(', ') : '') + ', ' + claims.mine().length + ' claims held' + aiTurnsSay());
} catch (e) { console.error('[server] ' + quiet(e)); } }, 600000).unref();
// what the ten-minute line says of AI answers taking turns (ai.js): only when one waited a second or more for its turn, or some are in line now
function aiTurnsSay() {
  try { const t = ai.turnsNow(), secs = ms => (Math.round(ms / 100) / 10) + ' s';
    return t.reading.longest >= 1000 || t.writing.longest >= 1000 || t.reading.waiting || t.writing.waiting
      ? '; AI answers took turns: the longest wait to read ' + secs(t.reading.longest) + ', to be written ' + secs(t.writing.longest) + (t.reading.waiting || t.writing.waiting ? ' (' + t.reading.waiting + ' wait to read and ' + t.writing.waiting + ' to be written now)' : '') : '';
  } catch (e) { return ''; }
}
// an administrator for work that reads as one and has no member behind it (the test cases checked by the clock)
async function anAdministrator() {
  const id = Math.min(...ADMINS); if (!Number.isFinite(id)) return null;
  const [u] = await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = $1`, [id]);
  return u ? { id: Number(u.id), handle: u.handle, name: u.name, cover: u.cover || '', admin: true } : null;
}
// Test Cases by the clock (@JobTestCases, every fifteen minutes): a case that fails is known, and said in the log, without
// anyone opening the page. A run a reader started in the last ten minutes will do. Kept on the ledger only when which cases
// fail has changed since the last turn that was kept, so a site that is whole writes nothing.
async function testCasesByClock() {
  if (!state.ready) return '';
  const me = await anAdministrator(); if (!me) return '';
  const r = await health.run({ old: 600000, me }); testCasesSay(r);
  const failing = []; for (const g of r.groups || []) for (const c of g.cases || []) if (!c.ok) failing.push('@' + c.handle);
  const said = r.passed + ' of ' + r.total + ' pass' + (failing.length ? '. Failing: ' + [...new Set(failing)].sort().join(' ') : '');
  const users = await jobUsers(), job = users.jobtestcases, [was] = job ? await jobViews(job.id, 1) : [];
  const before = was && was.said.includes('Failing: ') ? was.said.split('Failing: ')[1].trim() : '', now = failing.length ? [...new Set(failing)].sort().join(' ') : '';
  return { said, keep: before !== now };
}
// how the loops stand, for Background View and Test Cases: how many there are, are paused, are under way now, and which were
// cut off and are still waiting to be taken up (under way for two minutes and more with nobody holding their claim)
async function loopsStand() {
  const all = (await loopLinks()).filter(l => l.spec), posts = all.map(l => l.post), minute = Math.floor(Date.now() / 60000);
  const [last, paused] = await Promise.all([loopLast(posts), loopPaused(posts).catch(() => new Map())]);
  const open = all.filter(l => { const v = last.get(l.post); return !!v && loops.read(v.value).state === 'open' && minute - v.num <= LOOP_OPEN; });
  const taken = open.length ? await claimsOf.taken(q, open.map(l => loopKey(l.post))).catch(() => null) : new Set();
  // under way with nobody at it for two minutes and more: not held in the database, and not a run this server is still making
  const waiting = taken ? open.filter(l => !taken.has(loopKey(l.post)) && !claims.has(loopKey(l.post)) && !paused.has(l.post) && minute - last.get(l.post).num >= 2).map(l => l.hashtag) : [];
  // a run this server began more than half an hour ago and has not ended: what it asks (an AI, an email) takes minutes
  const mine = loopClock.runs().filter(r => r.began), long = mine.filter(r => Date.now() - r.began > 1800000).map(r => ({ hashtag: r.hashtag, minutes: Math.round((Date.now() - r.began) / 60000) }));
  return { loops: all.length, paused: all.filter(l => paused.has(l.post)).length, open: open.length, running: mine.length, waiting, long, ...loopClock.counts() };
}
// the last starts of a server, newest first: each a turn of @JobServerStart kept on the ledger → [{ at, code, server }]
async function serverStarts(limit = 12) {
  const users = await jobUsers(), job = users.jobserverstart; if (!job) return [];
  return (await jobViews(job.id, limit)).map(v => ({ at: v.at, code: (/code (\w+)/.exec(v.said) || [])[1] || '', server: (/server (\w+)/.exec(v.said) || [])[1] || '' }));
}
const BATCH_EVERY = Math.max(3, Number(process.env.AI_BATCH_SECONDS) || 60) * 1000;
const jobs = jobsOf({ log: line => console.log(line), claims, as: (app, work) => (app ? asApp(app, work) : work()), paused: jobsPaused, record: jobRecord });
// (work with no page behind it is the doing of its app: each job starts as the app it belongs to, see asApp)
jobs.add({ key: 'JobLoops', every: 20000, app: 'Loops', most: 1800000, run: () => loopsDue() });                                  // loops run when their minute comes; each run is claimed on its own
jobs.add({ key: 'JobAIBatches', every: BATCH_EVERY, app: 'AllAIAgents', single: true, run: () => batchesDue() });                   // a batch is answered when it comes back, by one server
jobs.add({ key: 'JobAgentTasks', every: BATCH_EVERY, app: 'AllAIAgents', single: true, run: () => agentsDue() });                   // an agent's task is answered when it ends, by one server
jobs.add({ key: 'JobAnswersAgain', every: 30000, app: 'AllAIAgents', single: true, run: () => answersDue() });                      // an answer a restart cut off is asked once more, by one server
jobs.add({ key: 'JobConnections', kept: 'Connectors', reads: async () => { const h = await pms.health();                             // Connectors keeps its own clock: how it stands is read from it
  return { every: h.every || 0, turned: h.looked || 0, busy: h.running > 0, said: h.connections + (h.connections === 1 ? ' connection' : ' connections') + (h.running ? ', ' + h.running + (h.running === 1 ? ' import' : ' imports') + ' under way' : ''),
    trouble: (h.troubled || []).filter(c => !c.cut || state.resumed).map(c => '@' + c.handle + ': ' + c.why).join('; ') }; } });
jobs.add({ key: 'JobGenieBilling', every: 3600000, first: 600000, app: 'GenieBilling', single: true, run: async () => { await genieBilling.tick({ id: HOME.id }); await genieCommission().catch(e => console.error('[genie] the commission posts were not kept in step: ' + quiet(e))); return ''; } });      // a month's Genie invoices, made once it is over
jobs.add({ key: 'JobGenieCatchUp', every: 600000, first: 120000, app: 'GenieAI', single: true, most: 1200000, run: async () => { const n = await genie.catchUp(); return n ? n + (n === 1 ? ' message read' : ' messages read') : ''; } });      // a guest's message nobody read: one that came just before a restart, or before reading was turned on (Shervin, 22 December 2026, 1:18 pm)
jobs.add({ key: 'JobDomains', every: 60000, first: 90000, app: 'Domains', single: true, most: 600000, run: () => domains.tick() });               // a domain on its way is looked at, by one server (apps/7763693.js)
jobs.add({ key: 'JobTestCases', every: 900000, first: 240000, app: 'TestCases', single: true, most: 300000, run: () => testCasesByClock() });
jobs.add({ key: 'JobAdministrators', every: 60000, fixed: true, run: async () => { await readAdmins('a minute on'); return ''; } });      // who is an administrator: the ledger says, and each server reads it
jobs.add({ key: 'JobFileStore', every: 60000, fixed: true, run: async () => { await readFileStore('a minute on'); return ''; } });        // the connection that keeps files
jobs.add({ key: 'JobHomePages', every: 4000, fixed: true, run: () => warmHomes() });
jobs.add({ key: 'JobServerStart', once: true });
jobs.start(['JobHomePages']);                                 // as it always did: from the moment the server is up
// Background View's own page: every job as it stands, for administrators. Everyone else is told that it is theirs to read.
async function backgroundOf(me) {
  if (!me) return { signin: true };
  const users = await jobUsers(), app = users.backgroundview || null;
  if (!isAdmin(me)) return { ok: true, locked: true, app };
  const [list, paused, stand] = await Promise.all([jobs.list(), jobsPaused().catch(() => new Map()), loopsStand().catch(() => null)]), out = [];
  for (const j of list) {
    const u = users[j.key.toLowerCase()] || { id: 0, handle: j.key, name: j.key, cover: '', about: '' }, p = j.can.pause ? paused.get(j.key) || null : null;
    out.push({ ...j, handle: u.handle, name: u.name, cover: u.cover, about: u.about, state: p ? 'paused' : j.state, paused: p ? { by: p.by, at: p.at } : null, views: u.id ? await jobViews(u.id, 8).catch(() => []) : [] });
  }
  const t = health.last();
  return { ok: true, app, jobs: out, loops: stand, server: { started: new Date(STARTED).toISOString(), whole: state.whole ? new Date(state.whole).toISOString() : null, code: BUILD.slice(0, 7), instance: SERVER,
    memory: vitals.memory(), lag: vitals.lag(), answers: vitals.answers(15), claims: claims.mine().length, tests: t ? { at: t.at, total: t.total, passed: t.passed, failed: t.failed } : null } };
}
// A job run once now, or paused, or set going again, by an administrator. body: { job: its handle, pause: true | false }
async function backgroundDo(site, me, body, what) {
  if (!isAdmin(me)) throw new pub.Say(Sx('SayBackgroundJobsAreManagedByAdministrators', "Background jobs are managed by administrators"));
  const users = await jobUsers(), want = String(body.job || '').replace(/^@/, '').toLowerCase(), key = jobsOf.JOBS.map(j => j[0]).find(k => users[k.toLowerCase()] && users[k.toLowerCase()].handle.toLowerCase() === want) || jobsOf.JOBS.map(j => j[0]).find(k => k.toLowerCase() === want);
  const j = key ? (await jobs.list()).find(x => x.key === key) : null, u = key ? users[key.toLowerCase()] : null;
  if (!j || !u) throw new pub.Say(Sx('SayThatJobWasNotFound', "That job was not found"));
  if (what === 'run') {
    if (!j.can.run) throw new pub.Say(Sx('SayThatJobIsNotRunFromHere', "That job is not run from here"));
    const e = await jobs.run(key, { id: me.id, handle: me.handle });
    return { ok: true, job: u.handle, run: e };
  }
  if (!j.can.pause) throw new pub.Say(Sx('SayThatJobIsNotPausedFromHere', "That job is not paused from here"));
  const type = users.jobpaused; if (!type) throw new pub.Say(Sx('SayAJobCannotBePausedHereYet', "A job cannot be paused here yet"));
  jobMemo.paused = null;
  const now = (await jobsPaused()).get(key), want$ = body.pause !== false;
  if (want$ && !now) await q(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $2)`, [site.id, me.id, type.id, u.id]);
  if (!want$ && now) await q(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, LEDGER.voided, now.link]);
  jobMemo.paused = null;
  if (want$ !== !!now) { beat.at = 0; console.log('[jobs] ' + key + ' was ' + (want$ ? 'paused' : 'set going again') + ' by member ' + me.id); }
  return { ok: true, job: u.handle, paused: want$ };
}

async function start() {
  if (!pool) return;
  try {
    if (!(await q(`SELECT to_regclass('mench.chains') IS NOT NULL AS there`))[0].there) throw new Error('the database is connected but holds no ledger yet');
    state.ledger = true;
    const [last] = await q(`SELECT id, (SELECT count(*) FROM mench.chains) AS chains FROM mench.chains ORDER BY id DESC LIMIT 1`);
    console.log('[start] ledger: ' + last.chains + ' chains, latest ' + last.id);
    await applayer.as(0, () => dropHash(pool, line => console.log('[start] ' + line)));      // once: no chain carries a hash (Shervin, 10 December). Not done: the start is tried again in a minute
    await appColumn();                                                 // every chain says the app it was written through (Shervin, 12 December): its column, once, and the write path
    const brought = mergeColumn().then(bring);                         // users can be merged (Shervin, 14 December), and the database is as db/schema.sql has it: set beside the start (the first check of a merge reads the ledger's voids)
    await q(ledgerView()).catch(e => console.error('[start] the mench.ledger view was not created: ' + e.message));
    await keys();
    console.log('[keys] the site key is ready');
    await unsealAll('at the start');
    await readAdmins('at the start').catch(e => console.error('[admins] not read at the start, tried again in a minute: ' + e.message));      // who is an administrator: the ledger says (see ADMINS)
    jobs.start(['JobAdministrators']);                         // and read again every minute, from now: a background job (apps/6172865.js)
    // every instruction the site works by, read once and kept in memory, and again every five minutes (skills.js; Shervin, 22 December 2026)
    await engine.start({ q, pub, admins: () => [...ADMINS, HOME.id], log: line => console.log('[skills] ' + line) }).then(r => console.log('[skills] ' + r.held + ' of the ' + r.of + ' skills the site works by are in memory, and ' + r.more + ' more' + (r.missing.length ? '; not on the ledger yet: ' + r.missing.map(k => '#' + k).join(', ') : '')), e => console.error('[skills] not read: ' + e.message));
    state.ready = true; state.trouble = '';
    console.log('[start] sign-in is open');
    // The projects that stand from the start (standProjects): before anything asks who belongs where, since belonging to
    // a project that is a site is read from these links alone.
    await standProjects().catch(e => console.error('[workspaces] the standing projects were not written: ' + e.message));
    // One name, one thing after the slash, and the app has it (Shervin, 9 December): a post that shares its name with an app
    // is renamed, as its own author, to that name with Post after it. Its words and its links stay as they are.
    (async () => {
      const rows = await q(`SELECT p.id, p.hashtag, p.creator, p.body FROM mench.posts p JOIN mench.users u ON lower(u.handle) = lower(p.hashtag) WHERE p.body IS NOT NULL
        AND EXISTS (SELECT 1 FROM mench.links l WHERE l.user_in = $1 AND l.user_out = u.id AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL) ORDER BY p.id LIMIT 50`, [T.apps, pub.INCLUDE]);
      const done = [];
      for (const r of rows) {
        try { const to = await pub.freeTag(q, r.hashtag + 'Post'); await pub.publish(pool, q, { site: HOME, me: { id: Number(r.creator), admin: true }, text: r.body, hashtag: to, edit: Number(r.id), language: 'en' }); done.push('#' + r.hashtag + ' is now #' + to); }
        catch (e) { console.error('[names] #' + r.hashtag + ' was not renamed: ' + e.message); }
      }
      console.log(done.length ? '[names] ' + done.length + ' posts had the name of an app and were renamed: ' + done.join(', ') : '[names] no post has the name of an app');
    })().catch(e => console.error('[names] ' + e.message));
    await brought;
    await prepareSearch();
    await prepareLedger();
    // the reasons and suggested tasks of the reviews the import wrote anew on 12 December, carried to the new posts (apps/3900252.ratingsread.js, carry)
    // (ratings are not read on their own before it has run: what it carries over is read already)
    carried = new Promise(done => setTimeout(async () => { try { const E = await pms.engine.ids(), K = await born.idsOf(q, ['RatingReason', 'RatingTask']); const out = await ratingsRead.carry({ kind: Number(E.kind.get('GuestReviews')), reason: Number(K.ratingreason), marker: Number(K.ratingtask) }); if (out.reasons || out.tasks) beat.at = 0; }
      catch (e) { console.error('[ratings] the reasons of the reviews written anew were not carried over: ' + e.message); } done(); }, 20000));
    api.timeline(HOME, null, () => null).catch(e => console.error('[feed] ' + e.message));      // read the feed's posts once now, so its first reader does not wait for it
    // one superpower (Shervin, 13 December 2026): the others are folded into Ideation and leave the ledger, before anything is placed under one
    await registry.fold(pool, { domain: HOME.id, creator: HOME.id, log: line => console.log('[registry] ' + line) })
      .then(made => { if (made.length) { beat.at = 0; menuMemo.clear(); } }, e => console.error('[registry] a superpower was not folded: ' + e.message));
    // which user each birth the code knows is now, merges followed (born.settle), before anything is looked for by its birth
    await settleBirths().catch(e => console.error('[merge] the births merged users answer to were not read: ' + quiet(e)));
    appFilesFollowMerges().catch(() => {});
    // the users the platform itself needs (registry.js): written once, by the site's own user, when the ledger has never held them
    await registry.seed(pool, { domain: HOME.id, creator: HOME.id, log: line => console.log('[registry] ' + line) })
      .then(made => { for (const m of made) console.log('[registry] wrote @' + m.handle + ' as user ' + m.id + (m.under.length ? ', under ' + m.under.map(g => '@' + g).join(', ') : '') + (m.holds && m.holds.length ? ', holding ' + m.holds.map(g => '@' + g).join(', ') : '')); if (made.length) beat.at = 0; },
        e => console.error('[registry] nothing was written: ' + e.message));
    await pms.teamsReady().catch(e => console.error('[teams] the type that puts a team under a team was not read: ' + quiet(e)));      // (apps/3900164.js: teamTree, read by GRANTED above)
    // every text the site writes in its own words (words.js): a user for each, written once like the rest
    await seedWords().catch(e => console.error('[words] nothing was written: ' + e.message));
    // what a PMS import writes into (apps/3900164.pmsmodel.js): its profiles, fields and options, written once like the rest
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec: require('./apps/3900164.pmsmodel').ledger(), log: line => console.log('[registry] ' + line) })
      .then(made => { if (made.users || made.links) { console.log('[registry] the PMS model: ' + made.users + ' users and ' + made.links + ' links written'); beat.at = 0; } }, e => console.error('[registry] the PMS model was not written: ' + e.message));
    // the menus apps draw from users the ledger holds, placed under each app's user in the order they start in (menus.js; Shervin, 13 December, 7:33 pm)
    // and the menus of several levels, each a tree of users written once as @Shervin (21 December 2026, 11:06 am): the bar of the New Note window first
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec: menuTrees.spec(), log: line => console.log('[menus] ' + line) })
      .then(made => { if (made.users || made.links) { console.log('[menus] menus placed on the ledger: ' + made.users + ' users and ' + made.links + ' links written'); beat.at = 0; } }, e => console.error('[menus] the menus were not placed: ' + e.message));
    // (the menus that stood under @Menus themselves stand in their app's group; and the names he said yes to on 22 December 2026)
    await registry.move(pool, { domain: HOME.id, creator: HOME.id, moves: menuTrees.MOVES, log: line => console.log('[menus] ' + line) }).then(made => { if (made.length) beat.at = 0; }, e => console.error('[menus] nothing was moved to its group: ' + e.message));
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, by: 'Shervin', spec: require('./apps/44403').SPEC, log: line => console.log('[newnote] ' + line) }).then(made => { if (made.links) { console.log('[newnote] who reads a new note is kept on the ledger: ' + made.links + ' links written'); beat.at = 0; } }, e => console.error('[newnote] nothing was written: ' + e.message));      // two entries of the menu are hidden kinds of link too
    await registry.rename(pool, { domain: HOME.id, creator: HOME.id, names: menuTrees.RENAMES, log: line => console.log('[menus] ' + line) }).then(made => { if (made.length) beat.at = 0; }, e => console.error('[menus] nothing was renamed: ' + e.message));
    await menuEntriesFound().catch(e => console.error('[menus] the entries were not found: ' + e.message));
    // what each PMS asks for when it is connected: the fields they share, and each PMS's own questions (registry.js)
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec: registry.pmsAsks(), log: line => console.log('[registry] ' + line) })
      .then(made => { if (made.users || made.links) { console.log('[registry] what the PMSs ask: ' + made.users + ' users and ' + made.links + ' links written'); beat.at = 0; } }, e => console.error('[registry] what the PMSs ask was not written: ' + e.message));
    // Connectors beyond PMSs (apps/3900164.connectors.js; Shervin, 9 December): the groups of apps, the email apps and the hospitality finance apps, written once as @Shervin.
    // A user the ledger holds already under an app's handle (@Gmail, @Quickbooks) is placed under its group as it is, and described if it says nothing of itself
    await (async () => {
      const connectors = require('./apps/3900164.connectors'), held = async handle => ((await q(`SELECT id FROM mench.users WHERE lower(handle) = lower($1) ORDER BY id LIMIT 1`, [handle]))[0] || {}).id || 0;
      // (a user found under a handle of the catalogue counts as this code's own where an administrator or the site wrote it; a guest or a member who happens to wear the handle is not the app)
      const ours = async id => { const [c] = await q(`SELECT creator FROM mench.users WHERE id = $1`, [id]); return !!c && (Number(c.creator) === HOME.id || ADMINS.has(Number(c.creator))); };
      const made = await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec: await connectors.spec(held, ours, line => console.log('[connectors] ' + line)), log: line => console.log('[connectors] ' + line) });
      if (made.users || made.links) { console.log('[connectors] the groups and their apps: ' + made.users + ' users and ' + made.links + ' links written'); beat.at = 0; }
      if (await connectors.dress(pool, { domain: HOME.id, creator: HOME.id, USER: 12274, log: line => console.log('[connectors] ' + line) })) beat.at = 0;
      // (and once more here, for a ledger whose @Workspaces was only just written: a second time writes nothing)
      await standProjects().catch(e => console.error('[workspaces] the standing projects were not written: ' + e.message));
      const said = await registry.describe(pool, { domain: HOME.id, creator: HOME.id, said: connectors.DESCRIBE, log: line => console.log('[connectors] ' + line) });
      if (said.length) beat.at = 0;
    })().catch(e => console.error('[connectors] the groups were not written: ' + e.message));
    // AI keys kept on follows until 10 December become connections of their own (ai.js; Shervin, 10 December, 2:40 pm), written as
    // each member; and once more a few minutes later, for what the server this one replaced wrote meanwhile
    await ai.moveKeys().catch(e => console.error('[ai] the keys on follows were not made connections: ' + e.message));
    { const t = setTimeout(() => ai.moveKeys().catch(e => console.error('[ai] the keys on follows were not made connections: ' + e.message)), 150000); if (t.unref) t.unref(); }
    // Test Cases (apps/3904955.js; Shervin, 9 December): the app, its groups and its cases, written once as @Shervin. Before the left menu is looked at, which lists every app that is a page
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec: require('./apps/3904955').spec(), log: line => console.log('[tests] ' + line) })
      .then(made => { if (made.users || made.links) { console.log('[tests] the test cases: ' + made.users + ' users and ' + made.links + ' links written'); beat.at = 0; } }, e => console.error('[tests] the test cases were not written: ' + e.message));
    // Background View (apps/6172865.js; Shervin, 12 December, 4:47 pm): the app, the list of its jobs, the two hidden types of link and its buttons, written once as @Shervin
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec: jobsOf.spec(), log: line => console.log('[jobs] ' + line) })
      .then(made => { if (made.users || made.links) { console.log('[jobs] Background View: ' + made.users + ' users and ' + made.links + ' links written'); beat.at = 0; jobMemo.users = null; } }, e => console.error('[jobs] Background View was not written: ' + e.message));
    // The harness (harness.js; Shervin, 10 December): @Auto, the profile @AIHarness with its fields and their options, written once as @Shervin
    // (who goes first in a ranking, @AIOrchestrator, offers a choice for each AI app that answers: a user of its own, under the field and under its app, written once for the apps the ledger lists today)
    const harnessSpec = require('./harness').spec();
    try { harnessSpec.users.push(...require('./harness').leadOptions((await ai.apps()).filter(a => a.service))); } catch (e) { console.error('[harness] the AI apps were not read: ' + e.message); }
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec: harnessSpec, log: line => console.log('[harness] ' + line) })
      .then(made => { if (made.users || made.links) { console.log('[harness] the harness: ' + made.users + ' users and ' + made.links + ' links written'); beat.at = 0; ai.reread(); } }, e => console.error('[harness] the harness was not written: ' + e.message));
    // The AI commands (Shervin, 13 December, 3:35 pm): @AIRanking and the four others a post references to change how its AIs
    // answer stood among the AI apps. Once each is under @AICommands (the harness, just above), it leaves the list of apps,
    // as him. Made once: one he places among the apps again later stays there (registry.move).
    await registry.move(pool, { domain: HOME.id, creator: HOME.id, moves: [['AIApps', require('./harness').COMMANDS.handle, require('./harness').COMMANDS_FIRST, 'Shervin']], log: line => console.log('[harness] ' + line) })
      .then(moved => { if (moved.length) { beat.at = 0; ai.reread(); } }, e => console.error('[harness] the AI commands were not moved: ' + e.message));
    // Agreements (apps/7660434.js; Shervin, 12 December): the app, and the form @AgreementSign listed with the other forms, written once as @Shervin
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec: require('./apps/7660434').SPEC, log: line => console.log('[agreements] ' + line) })
      .then(made => { if (made.users || made.links) { console.log('[agreements] Agreements: ' + made.users + ' users and ' + made.links + ' links written'); beat.at = 0; agreements.reread(); } }, e => console.error('[agreements] Agreements was not written: ' + e.message));
    await formTypesSetRight().catch(e => console.error('[forms] the form types were not set right: ' + e.message));
    // Unique per User (Shervin, 13 December, 1:57 pm): the user, followed by @EmailAddress and @Phone, written as him; then
    // how many users share a value today, in numbers only (who they are is read by an administrator, on the site)
    // the left menu's editor and its widgets (Shervin, 13 December, 1:44 to 2:17 pm), as him
    // context management: its five stages and their features, as him (Shervin, 15 December, 10:02 am)
    await contextMap.ensure({ domain: HOME.id, creator: HOME.id }).then(m => { if (m && (m.users || m.links)) { lists.clear(); beat.at = 0; console.log('[context] ' + m.users + ' users and ' + m.links + ' links written'); } }).catch(e => console.error('[context] not set up: ' + e.message));
    // Context Hub with Context Costs (apps/7694814.js): its two hidden types of link, the app placed among the apps, and both
    // taken off the list of what is still being built, now that they are live (Shervin greenlit them on 16 December 2026)
    // Points (points.js; Shervin, 22 December 2026): the list, and what a discovery earns each side as the values of its links
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, by: 'Shervin', spec: require('./points').SPEC, log: line => console.log('[points] ' + line) })
      .then(m => { if (m && (m.users || m.links)) { lists.clear(); beat.at = 0; console.log('[points] ' + m.users + ' users and ' + m.links + ' links written'); } }, e => console.error('[points] not set up: ' + e.message));
    // Send Preview (sendpreview.js; Shervin, 18 December 2026): the feature, under Assemble Context, and the hidden type that leaves a post of context out of one post
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, by: 'Shervin', spec: require('./sendpreview').SPEC, log: line => console.log('[sendpreview] ' + line) })
      .then(m => { if (m && (m.users || m.links)) { lists.clear(); beat.at = 0; console.log('[sendpreview] ' + m.users + ' users and ' + m.links + ' links written'); } }, e => console.error('[sendpreview] not set up: ' + e.message));
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, by: 'Shervin', spec: require('./apps/7694814').SPEC, log: line => console.log('[contexthub] ' + line) })
      .then(m => { if (m && (m.users || m.links)) { lists.clear(); beat.at = 0; console.log('[contexthub] ' + m.users + ' users and ' + m.links + ' links written'); } }, e => console.error('[contexthub] not set up: ' + e.message));
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, by: 'Shervin', spec: require('./apps/7694826').SPEC, log: line => console.log('[agents] ' + line) })      // Custom Agents: the type that says an agent's model, and the app placed among the apps
      .then(m => { if (m && (m.users || m.links)) { lists.clear(); beat.at = 0; console.log('[agents] ' + m.users + ' users and ' + m.links + ' links written'); } }, e => console.error('[agents] not set up: ' + e.message));
    await registry.reword(pool, { domain: HOME.id, creator: HOME.id, said: require('./apps/7694826').REWORD, log: line => console.log('[agents] ' + line) }).catch(e => console.error('[agents] not reworded: ' + e.message));      // what the two say of themselves, now that they are built
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, by: 'Shervin', spec: require('./apps/7694820').SPEC, log: line => console.log('[knowledge] ' + line) })      // Knowledge Sources: the app placed among the apps
      .then(m => { if (m && (m.users || m.links)) { lists.clear(); beat.at = 0; console.log('[knowledge] ' + m.users + ' users and ' + m.links + ' links written'); } }, e => console.error('[knowledge] not set up: ' + e.message));
    await registry.reword(pool, { domain: HOME.id, creator: HOME.id, said: require('./apps/7694820').REWORD, log: line => console.log('[knowledge] ' + line) }).catch(e => console.error('[knowledge] not reworded: ' + e.message));      // what it says of itself, now that it is built
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, by: 'Shervin', spec: require('./apps/7694817').SPEC, log: line => console.log('[distill] ' + line) })      // Distill: its hidden type of link, and the app placed among the apps
      .then(m => { if (m && (m.users || m.links)) { lists.clear(); beat.at = 0; console.log('[distill] ' + m.users + ' users and ' + m.links + ' links written'); } }, e => console.error('[distill] not set up: ' + e.message));
    await registry.reword(pool, { domain: HOME.id, creator: HOME.id, said: require('./apps/7694817').REWORD, log: line => console.log('[distill] ' + line) }).catch(e => console.error('[distill] not reworded: ' + e.message));      // what it says of itself, now that it is built
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, by: 'Shervin', spec: require('./aiedit').SPEC, log: line => console.log('[aiedit] ' + line) })      // AI Edit: the entry of a post's dropdown, and what can be asked with one press
      .then(m => { if (m && (m.users || m.links)) { lists.clear(); beat.at = 0; console.log('[aiedit] ' + m.users + ' users and ' + m.links + ' links written'); } }, e => console.error('[aiedit] not set up: ' + quiet(e)));
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, by: 'Shervin', spec: require('./apps/7723776').SPEC, log: line => console.log('[context] ' + line) })      // Context: placed among the apps, Optimize Context and what it can be asked, and the switch (Shervin, 18 December 2026)
      .then(m => { if (m && (m.users || m.links)) { lists.clear(); beat.at = 0; console.log('[context] ' + m.users + ' users and ' + m.links + ' links written'); } }, e => console.error('[context] not set up: ' + quiet(e)));
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, by: 'Shervin', spec: require('./apps/7694832').SPEC, log: line => console.log('[arena] ' + line) })      // Model Arena: its two commands under @AICommands, and the app placed among the apps
      .then(m => { if (m && (m.users || m.links)) { lists.clear(); beat.at = 0; console.log('[arena] ' + m.users + ' users and ' + m.links + ' links written'); } }, e => console.error('[arena] not set up: ' + e.message));
    await registry.reword(pool, { domain: HOME.id, creator: HOME.id, said: require('./apps/7694832').REWORD, log: line => console.log('[arena] ' + line) }).catch(e => console.error('[arena] not reworded: ' + e.message));      // what it says of itself, now that it is built
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, by: 'Shervin', spec: require('./apps/7694844').SPEC, log: line => console.log('[share] ' + line) })      // Share Results: its hidden type of link, and the app placed among the apps
      .then(m => { if (m && (m.users || m.links)) { lists.clear(); beat.at = 0; console.log('[share] ' + m.users + ' users and ' + m.links + ' links written'); } }, e => console.error('[share] not set up: ' + e.message));
    await registry.reword(pool, { domain: HOME.id, creator: HOME.id, said: require('./apps/7694844').REWORD, log: line => console.log('[share] ' + line) }).catch(e => console.error('[share] not reworded: ' + e.message));      // what it says of itself, now that it is built
    await shareApp.known().then(k => console.log('[share] @ShareResults is user ' + k.app + ' on this ledger (its files are apps/7694844.*)'), () => {});      // an app's files are named by its id on mench.com: said once at a start, so the name can be checked
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, by: 'Shervin', spec: require('./apps/7694847').SPEC, log: line => console.log('[store] ' + line) })      // Context Store: the app placed among the apps
      .then(m => { if (m && (m.users || m.links)) { lists.clear(); beat.at = 0; console.log('[store] ' + m.users + ' users and ' + m.links + ' links written'); } }, e => console.error('[store] not set up: ' + e.message));
    await registry.reword(pool, { domain: HOME.id, creator: HOME.id, said: require('./apps/7694847').REWORD, log: line => console.log('[store] ' + line) }).catch(e => console.error('[store] not reworded: ' + e.message));      // what it says of itself, now that it is built
    await storeApp.appId().then(id => console.log('[store] @ContextStore is user ' + id + ' on this ledger (its files are apps/7694847.*)'), () => {});      // an app's files are named by its id on mench.com: said once at a start, so the name can be checked
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, by: 'Shervin', spec: require('./apps/7694841').SPEC, log: line => console.log('[contextserver] ' + line) })      // Context Server: its hidden type of link, and the app placed among the apps
      .then(m => { if (m && (m.users || m.links)) { lists.clear(); beat.at = 0; console.log('[contextserver] ' + m.users + ' users and ' + m.links + ' links written'); } }, e => console.error('[contextserver] not set up: ' + e.message));
    await registry.reword(pool, { domain: HOME.id, creator: HOME.id, said: require('./apps/7694841').REWORD, log: line => console.log('[contextserver] ' + line) }).catch(e => console.error('[contextserver] not reworded: ' + e.message));      // what it says of itself, now that it is built
    await ctxServer.known().then(k => console.log('[contextserver] @ContextServer is user ' + k.app + ' on this ledger (its files are apps/7694841.*)'), () => {});      // an app's files are named by its id on mench.com: said once at a start, so the name can be checked
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, by: 'Shervin', spec: require('./threadmemory').SPEC, log: line => console.log('[threadmemory] ' + line) })      // Thread Memory: its two hidden types of link
      .then(m => { if (m && (m.users || m.links)) { beat.at = 0; console.log('[threadmemory] ' + m.users + ' users and ' + m.links + ' links written'); } }, e => console.error('[threadmemory] not set up: ' + e.message));
    await registry.unlist(pool, { domain: HOME.id, creator: HOME.id, lists: [['ContextBeingBuilt', ['Context', 'ContextHub', 'ContextCosts', 'ProjectContext', 'ThreadMemory', 'CustomAgents', 'AgentNotebooks', 'KnowledgeSources', 'Distill', 'ModelArena', 'ShareResults', 'ContextStore', 'ContextServer'], 'Shervin']], log: line => console.log('[contexthub] ' + line) })
      .then(() => { beat.at = 0; }, e => console.error('[contexthub] still listed as being built: ' + e.message));
    await widgetsApp.ensure({ domain: HOME.id, creator: HOME.id }).then(m => { if (m && (m.users || m.links)) { lists.clear(); beat.at = 0; console.log('[widgets] ' + m.users + ' users and ' + m.links + ' links written'); } }).catch(e => console.error('[widgets] not set up: ' + e.message));
    await uniq.ensure({ domain: HOME.id, creator: HOME.id }).then(async () => { const o = await uniq.overlaps(); console.log('[unique] ' + o.fields.length + ' fields are unique per user; ' + o.groups.length + ' groups of users share a value today (' + o.groups.reduce((n, g) => n + g.users.length, 0) + ' users): nothing is merged until it is approved'
      + (o.groups.length ? '; groups of 2: ' + o.groups.filter(g => g.users.length === 2).length + ', of 3: ' + o.groups.filter(g => g.users.length === 3).length + ', of 4 or more: ' + o.groups.filter(g => g.users.length >= 4).length + ' (the largest ' + o.groups[0].users.length + '); sharing an email: ' + o.groups.filter(g => g.share.some(x => /mail/i.test(x))).length + ', a phone: ' + o.groups.filter(g => g.share.some(x => /phone/i.test(x))).length : '')); })
      .catch(e => console.error('[unique] not set up: ' + e.message));
    // Drive (apps/5990204.js; Shervin, 12 December): the app, the hidden link that remembers a post opened as a sheet, a document or a presentation, and those three apps placed under it, written once as @Shervin
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec: require('./apps/5990204').SPEC, log: line => console.log('[drive] ' + line) })
      .then(made => { if (made.users || made.links) { console.log('[drive] Drive: ' + made.users + ' users and ' + made.links + ' links written'); beat.at = 0; drive.reread(); } }, e => console.error('[drive] Drive was not written: ' + e.message));
    // AI Features (apps/3895805.js; Shervin, 15 December 2026, 11:18 am): the list AI Settings shows, its features (each also a hidden type of link from a member to who does it for them) and what a feature turned off points to, written once as @Shervin
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec: require('./apps/3895805').SPEC, log: line => console.log('[aifeatures] ' + line) })
      .then(made => { if (made.users || made.links) { console.log('[aifeatures] AI Features: ' + made.users + ' users and ' + made.links + ' links written'); beat.at = 0; } }, e => console.error('[aifeatures] AI Features were not written: ' + e.message));
    // My Data (apps/7663199.js; Shervin, 13 December, 4:29 pm): the app, the list of imports and the list of the imports whose file is kept, written once as @Shervin
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec: require('./apps/7663199').SPEC, log: line => console.log('[mydata] ' + line) })
      .then(made => { if (made.users || made.links) { console.log('[mydata] My Data: ' + made.users + ' users and ' + made.links + ' links written'); beat.at = 0; myData.reread(); } }, e => console.error('[mydata] My Data was not written: ' + e.message));
    // the app the old ledger called Present, which had no page until now: named as Shervin names it, and said what it is. Only where it is still as it was: a name or a description given by hand since stays
    await registry.rename(pool, { domain: HOME.id, creator: HOME.id, names: [['presentation', 'Present', 'Presentation']], log: line => console.log('[drive] ' + line) }).catch(e => console.error('[drive] the presentation was not renamed: ' + e.message));
    await registry.describe(pool, { domain: HOME.id, creator: HOME.id, said: [['presentation', "A post's whole tree as slides, one post a slide, to step through with the arrow keys or a swipe.", 'Shervin']], log: line => console.log('[drive] ' + line) }).then(() => drive.reread(), e => console.error('[drive] the presentation was not described: ' + e.message));
    // "over what time" (ranges.js; Shervin, 9 December): the choices AI Usage offers, a list on the ledger, written once as @Shervin
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec: ranges.SPEC, log: line => console.log('[ranges] ' + line) })
      .then(made => { if (made.users || made.links) { console.log('[ranges] the ranges of time: ' + made.users + ' users and ' + made.links + ' links written'); beat.at = 0; } }, e => console.error('[ranges] the ranges of time were not written: ' + e.message));
    // How large each size of @FontSize draws the text (Shervin, 9 December): the earlier platform kept that in its stylesheet, so the list is written here once
    await (async () => {
      const spec = await fontsOf.spec(q);
      const made = spec ? await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec, log: line => console.log('[fonts] ' + line) }) : { users: 0, links: 0 };
      if (made.users || made.links) { console.log('[fonts] the sizes of text: ' + made.users + ' users and ' + made.links + ' links written'); beat.at = 0; }
      // a size he asked to be drawn otherwise (Small as it is, not smaller): changed once, as him, while the ledger still holds what this code wrote
      if ((await registry.revalue(pool, { domain: HOME.id, creator: HOME.id, said: fontsOf.REVALUE, log: line => console.log('[fonts] ' + line) })).length) beat.at = 0;
      await fonts.survey();
    })().catch(e => console.error('[fonts] the fonts were not read: ' + e.message));
    // The left menu (Shervin, 9 December): every entry and button of it is placed under @LeftMenu, once, as him. After that the list is the ledger's:
    // what he takes away stays away, and an app that becomes a page of its own later is added as an entry to follow
    await (async () => {
      const pages = Object.entries(APP_STATE).filter(([, st]) => st[0] === 'live' && st[1] === 'self').map(([b]) => b).filter(b => !['login', 'logout', 'home'].includes(b));
      const made = await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec: await leftmenu.spec(q, pages), log: line => console.log('[menu] ' + line) });
      // a site's Default Left Menu, a field of its profile (Website Settings), and its data type: written once, as him (16 December 2026)
      const field = await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec: leftmenu.SITE_SPEC, log: line => console.log('[menu] ' + line) });
      if (field.users || field.links) { console.log('[menu] the Default Left Menu of a site\'s profile: ' + field.users + ' users and ' + field.links + ' links written'); beat.at = 0; }
      if (made.users || made.links) { console.log('[menu] the left menu: ' + made.users + ' users and ' + made.links + ' links written'); beat.at = 0; }
      const now = await leftmenu.list(q);
      console.log('[menu] @LeftMenu holds ' + now.length + ' entries: ' + now.map(e => '@' + e.handle + (Object.keys(e.says).filter(k => e.says[k]).length ? ' (' + Object.keys(e.says).filter(k => e.says[k]).join(', ') + ')' : '')).join(', ').slice(0, 1500));
    })().catch(e => console.error('[menu] the left menu was not written: ' + e.message));
    // Who to Follow on four sites alone (Shervin, 10 December, 1:22 am): its entry is offered only on a site that follows it, and these four do, as him
    await (async () => {
      const changed = await registry.revalue(pool, { domain: HOME.id, creator: HOME.id, said: leftmenu.REVALUE, log: line => console.log('[menu] ' + line) });
      const at = [];
      for (const host of leftmenu.ADOPT.hosts) { const s = await siteFor({ headers: { host } }); if (s && s.id && (host === 'mench.com' || Number(s.id) !== HOME.id) && !at.some(x => x.id === Number(s.id))) at.push({ id: Number(s.id), host }); else console.log('[menu] ' + host + ' is no site of this ledger: it does not adopt @' + leftmenu.ADOPT.app); }
      const made = await leftmenu.adopt(pool, { domain: HOME.id, creator: HOME.id, sites: at, app: leftmenu.ADOPT.app, follow: social.TYPE.follow, log: line => console.log('[menu] ' + line) });
      if (changed.length || made) { beat.at = 0; menuMemo.clear(); }
    })().catch(e => console.error('[menu] Who to Follow was not given to its sites: ' + e.message));
    // A site's own menu (leftmenu.js SITE_MENUS; Shervin, 10 December, 3:10 pm): what a site follows is added to its menu, what it blocks is left out, each written once, as him
    await (async () => {
      let made = 0;
      for (const m of leftmenu.SITE_MENUS) {
        const s = await siteFor({ headers: { host: m.host } });
        if (!s || !s.id || Number(s.id) === HOME.id) { console.log('[menu] ' + m.host + ' is not a site of its own here: its menu is left as it is'); continue; }
        const sites = [{ id: Number(s.id), host: m.host }];
        for (const app of m.follow || []) made += await leftmenu.adopt(pool, { domain: HOME.id, creator: HOME.id, sites, app, follow: social.TYPE.follow, log: line => console.log('[menu] ' + line) });
        for (const app of m.block || []) made += await leftmenu.adopt(pool, { domain: HOME.id, creator: HOME.id, sites, app, follow: social.TYPE.block, log: line => console.log('[menu] ' + line.replace(' follows @', ' blocks @').replace(': it is offered there', ': it is left out of its menu')) });
      }
      if (made) { beat.at = 0; menuMemo.clear(); }
    })().catch(e => console.error('[menu] a site\'s own menu was not written: ' + e.message));
    await registry.retire(pool, { domain: HOME.id, creator: HOME.id, gone: [...registry.RETIRE, ...require('./apps/3904955').RETIRE], log: line => console.log('[registry] ' + line) }).catch(e => console.error('[registry] a removal was not written: ' + e.message));
    await registry.rename(pool, { domain: HOME.id, creator: HOME.id, log: line => console.log('[registry] ' + line) })
      // AI Usage becoming AI Settings (Shervin, 15 December 2026) brings it back among the apps: it was hidden on 13 December
      // as a widget of the left menu, and it is now where every AI setting is made, to be found on the App Store and added to
      // a menu. Done the once it is renamed, as him: hidden again by anyone afterwards, it stays hidden.
      .then(made => made.some(([h, was]) => String(h).toLowerCase() === 'aiusage' && was === 'AI Usage') ? registry.unlist(pool, { domain: HOME.id, creator: HOME.id, lists: [['HiddenApp', ['AIUsage'], 'Shervin']], log: line => console.log('[registry] ' + line) }).then(() => { beat.at = 0; menuMemo.clear(); }) : null)
      .catch(e => console.error('[registry] a rename was not written: ' + e.message));
    // The name an app is about to take is the app's (one name, one thing after the slash; Shervin, 9 December): a post that
    // holds it is renamed first, as its own author, to that name with Post after it, so the app can be given the handle.
    for (const [was, now] of registry.REHANDLE) {
      const [held] = await q(`SELECT p.id, p.hashtag, p.creator, p.body FROM mench.posts p WHERE lower(p.hashtag) = lower($1) AND p.body IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM mench.users t WHERE lower(t.handle) = lower($1))
        AND EXISTS (SELECT 1 FROM mench.users u JOIN mench.links l ON l.user_out = u.id AND l.user_in = $3 AND l.type = $4 AND l.post_in IS NULL AND l.post_out IS NULL WHERE u.handle = $2) LIMIT 1`, [now, was, T.apps, pub.INCLUDE]).catch(() => []);
      if (!held) continue;
      try { const to = await pub.freeTag(q, held.hashtag + 'Post'); await pub.publish(pool, q, { site: HOME, me: { id: Number(held.creator), admin: true }, text: held.body, hashtag: to, edit: Number(held.id), language: 'en' }); console.log('[names] #' + held.hashtag + ' is now #' + to + ': the app @' + was + ' takes the name ' + now); }
      catch (e) { console.error('[names] #' + held.hashtag + ' was not renamed, so @' + was + ' keeps its handle: ' + e.message); }
    }
    await registry.rehandle(pool, { domain: HOME.id, creator: HOME.id, log: line => console.log('[registry] ' + line) }).then(made => { if (made.length) { beat.at = 0; menuMemo.clear(); } }).catch(e => console.error('[registry] a handle was not given: ' + e.message));
    await registry.describe(pool, { domain: HOME.id, creator: HOME.id, log: line => console.log('[registry] ' + line) }).catch(e => console.error('[registry] a description was not written: ' + e.message));
    // descriptions the code wrote and has since changed (a review's ratings are from 1 to 10 now): brought up to date where nobody changed them on the ledger
    await registry.reword(pool, { domain: HOME.id, creator: HOME.id, said: [...registry.REWORD, ...require('./apps/3900164.pmsmodel').REWORD, ...require('./apps/3900164.connectors').REWORD, ...fontsOf.REWORD, ...require('./apps/3904955').REWORD, ...require('./harness').REWORD, ...require('./leftmenu').REWORD, ...require('./apps/3901682').REWORD], log: line => console.log('[registry] ' + line.slice(0, 300)) })
      .then(made => { if (made.length) beat.at = 0; }, e => console.error('[registry] a description was not brought up to date: ' + e.message));
    await registry.arrange(pool, { domain: HOME.id, creator: HOME.id, log: line => console.log('[registry] ' + line) }).catch(e => console.error('[registry] a list was not put in order: ' + e.message));
    await registry.join(pool, { domain: HOME.id, creator: HOME.id, log: line => console.log('[registry] ' + line) }).then(made => { if (made.length) beat.at = 0; }, e => console.error('[registry] the dropdowns were not added to: ' + e.message));
    await registry.place(pool, { domain: HOME.id, creator: HOME.id, log: line => console.log('[registry] ' + line) })
      .then(made => { for (const [g, u] of made) console.log('[registry] placed @' + u + ' under @' + g); }, e => console.error('[registry] nothing was placed: ' + e.message));
    await registry.move(pool, { domain: HOME.id, creator: HOME.id, moves: registry.MOVE, log: line => console.log('[registry] ' + line) })
      .then(made => { if (made.length) beat.at = 0; }, e => console.error('[registry] nothing was moved: ' + e.message));
    privateValues.at = -1;
    await keepPrivate().catch(e => console.error('[unseal] the fields were not placed under @PrivateValues: ' + e.message));
    // the server this one replaced may have written a value the old way while this one started: looked for again, twice
    for (const [ms, when] of [[DEV ? 5000 : 120000, 'two minutes after the start'], [DEV ? 10000 : 900000, 'a quarter of an hour after the start']])
      setTimeout(() => unsealAll(when).then(() => keepPrivate()).catch(e => console.error('[unseal] ' + when + ': ' + e.message)), ms).unref();
    await registry.link(pool, { domain: HOME.id, creator: HOME.id, log: line => console.log('[registry] ' + line) })
      .then(made => { for (const [k, from, to] of made) console.log('[registry] ' + k + ' from @' + from + ' to @' + to); }, e => console.error('[registry] no links were written: ' + e.message));
    await registry.unlist(pool, { domain: HOME.id, creator: HOME.id, log: line => console.log('[registry] ' + line) }).catch(e => console.error('[registry] a list was not cleared: ' + e.message));
    // All AI Agents (apps/3467947.js): where each agent sends a member back to, and the posts that say how to connect each one, written once as @Shervin
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec: agentsOf.MODEL, log: line => console.log('[registry] ' + line) })
      .then(made => { if (made.links) { console.log('[agents] where ' + made.links + ' agents return was written'); beat.at = 0; } }, e => console.error('[agents] where agents return was not written: ' + e.message));
    await agents.settle(HOME).then(done => { if (done) { console.log('[agents] the app asks for nothing when it opens: ' + done.voided + ' older links voided' + (done.said ? ', and it says what its page is' : '')); beat.at = 0; } }, e => console.error('[agents] the app was not settled: ' + e.message));
    await agents.write(HOME, await legend().then(l => { const m = String((l.words.publicreply || {}).cover || '').trim(); return /^[+\-!?:;.,|=_~^*]#$/.test(m) ? m : '+#'; }, () => '+#'))
      .then(made => { if (made) { console.log('[agents] ' + made + ' posts that say how to connect an agent were written'); beat.at = 0; } }, e => console.error('[agents] the posts that say how were not written: ' + e.message));
    // The studio cleaning template (cleaning.js; Shervin, 10 December): the terms of a task (@TaskTerms), then the template's
    // areas and items and the task that leads to them, in @CleanVancouver and given to him, written once as @Shervin, and
    // its areas and items made to-dos done again from every start
    await (async () => {
      const made = await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec: require('./cleaning').SPEC, log: line => console.log('[cleaning] ' + line) });
      if (made.users || made.links) { console.log('[cleaning] the terms of a task: ' + made.users + ' users and ' + made.links + ' links written'); beat.at = 0; }
      const cleaning = require('./cleaning')({ pool, q, pub, tasks, born, log: line => console.log('[cleaning] ' + line) });
      await cleaning.write(HOME).then(done => { if (done) { console.log('[cleaning] the studio cleaning template: ' + done.posts + ' posts written, and the task #' + done.task); beat.at = 0; } },
        e => console.error('[cleaning] the studio cleaning template was not written: ' + e.message));
      // its areas and items made to-dos done again from every start (@todo, @ViewPerStart), once, as @Shervin
      const up = await cleaning.upgrade(HOME);
      if (up) { console.log('[cleaning] the template brought in line as @Shervin: ' + up.edited + ' areas and items now reference @todo and @ViewPerStart' + (up.said ? ', and the task says areas check themselves off' : '')); beat.at = 0; }
    })().catch(e => console.error('[cleaning] the template was not brought in line: ' + e.message));
    // Cleaning templates by property type (cleantemplates.js; Shervin, 14 December, 2:44 and 3:15 pm): @MinFileCount, then the
    // shared guest reviews, steps and after photos, then each template, in @CleanVancouver, written once as @Shervin
    await (async () => {
      const made = await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec: require('./cleantemplates').SPEC, log: line => console.log('[cleaning] ' + line) });
      if (made.users || made.links) { console.log('[cleaning] @MinFileCount: ' + made.users + ' users and ' + made.links + ' links written'); beat.at = 0; }
      const done = await require('./cleantemplates')({ pool, q, pub, tasks, born, log: line => console.log('[cleaning] ' + line) }).write(HOME);
      if (done.posts) console.log('[cleaning] the shared guest reviews, steps and after photos: ' + done.posts + ' posts written as @Shervin');
      for (const d of done.tasks) console.log('[cleaning] the template "' + d.title + '" written: #' + d.task);
      if (done.renamed.length) console.log('[cleaning] renamed with their currency: ' + done.renamed.map(r => '#' + r.from + ' to #' + r.to).join(', '));
      if (done.parent && done.parent.written) console.log('[cleaning] the parent #' + done.parent.written + ' written, a plain post that leads to every template');
      if (done.parent && done.parent.listed) console.log('[cleaning] #CleaningTemplates lists ' + done.parent.listed + ' templates in order' + (done.parent.kept ? ', and keeps ' + done.parent.kept + ' other posts after them' : ''));
      if (done.posts || done.tasks.length || done.renamed.length || done.parent) beat.at = 0;
    })().catch(e => console.error('[cleaning] the cleaning templates were not written: ' + e.message));
    // their writer taken off them as their admin, once (a creator is its post's admin already: Shervin, 14 December, 3:03 pm)
    await require('./cleantemplates')({ pool, q, pub, tasks, born, log: line => console.log('[cleaning] ' + line) })
      .unselfAdmin(HOME, [require('./cleaning').TASK, ...require('./cleantemplates').TEMPLATES.map(t => t.task)])
      .then(done => { if (done.length) { console.log('[cleaning] the writer no longer named as an admin of their own task: #' + done.join(', #')); beat.at = 0; } },
        e => console.error('[cleaning] the writer was not taken off as admin: ' + e.message));
    // their limit to @CleanVancouver made a plain reference, once (Shervin, 14 December, 4:25 pm: "remove that restriction in
    // all the templates, both Canadian and USD"): each stays in the workspace and is open to everyone
    await require('./cleantemplates')({ pool, q, pub, tasks, born, log: line => console.log('[cleaning] ' + line) }).unlimit(HOME)
      .then(done => { if (done.length) { console.log('[cleaning] no longer limited to their workspace: #' + done.join(', #')); beat.at = 0; } },
        e => console.error('[cleaning] the templates were not opened: ' + e.message));
    // and their workspace taken off them entirely, once (Shervin, 14 December, 4:32 pm: "remove the Clean Vancouver reference
    // entirely, as it does not need to be referenced in any of these task templates")
    await require('./cleantemplates')({ pool, q, pub, tasks, born, log: line => console.log('[cleaning] ' + line) }).unworkspace(HOME)
      .then(done => { if (done.length) { console.log('[cleaning] @CleanVancouver taken off: #' + done.join(', #')); beat.at = 0; } },
        e => console.error('[cleaning] the workspace was not taken off the templates: ' + e.message));
    // what Domains keeps on the ledger: the sites on their way, the proof asked of some, and how many there may be (apps/7763693.js)
    await registry.model(pool, { domain: HOME.id, creator: HOME.id, spec: require('./apps/7763693').SPEC, log: line => console.log('[registry] ' + line) })
      .then(made => { if (made.users || made.links) { console.log('[domains] ' + made.users + ' users and ' + made.links + ' links written'); beat.at = 0; } }, e => console.error('[domains] what it keeps was not written: ' + e.message));
    // The form Supply Orders reads (apps/7703601.js; Shervin, 16 December 2026, 12:56 am): #SupplyOrderForm, written once as @Shervin in his words
    await supplyOrders.write(HOME)
      .then(done => { if (done) { console.log('[supply orders] #' + done.root + ': ' + done.posts + ' posts written as @Shervin'); beat.at = 0; } }, e => console.error('[supply orders] the form was not written: ' + e.message));
    await registry.order(pool, { domain: HOME.id, creator: HOME.id, log: line => console.log('[registry] ' + line) }).catch(e => console.error('[registry] the versions were not put in order: ' + e.message));
    // the types of link the presses of the thirty ideas write (Shervin, 8 December), found by the handles they were born with
    social.extend(Object.fromEntries(await Promise.all(Object.entries({ fewer: 'ShowFewer', repost: 'Reposted' }).map(async ([verb, h]) => [verb, await born.idOf(q, h).catch(() => 0)]))),
      { acceptMessages: await born.idOf(q, 'MessageAccepted').catch(() => 0) });
    social.TYPE.reaction = (await born.idOf(q, 'MessageReaction').catch(() => 0)) || 0;
    // first the calls the server before this one kept (a minute at the most), then the runs a restart cut short: a run under way holds calls back
    asApp('PMSImporter', () => pms.takeCalls()).catch(e => console.error('[pms] the calls kept by the server before were not taken up: ' + e.message)).then(() => asApp('PMSImporter', () => pms.resume())).catch(e => console.error('[pms] imports were not taken up again: ' + e.message)).finally(() => { state.resumed = Date.now(); })
      .then(() => asApp('PMSImporter', () => pms.freshCalls())).catch(e => console.error('[pms] the calls of the connections were not looked at: ' + e.message));      // and each app that calls is asked to call for all the site follows today
    // the skills a new part of the code works by, written once as @Shervin where the ledger never held them (skills.new.js), before anything asks an AI by itself
    await engine.write({ pool, q, pub, site: HOME, log: line => console.log('[skills] ' + line) })
      .then(async done => { if (done.written.length) { beat.at = 0; console.log('[skills] ' + done.written.length + ' skills written as @Shervin' + (done.led ? ', ' + done.led + ' of them led to by the one that gathers its like' : '')); } await engine.again(); }).catch(e => console.error('[skills] not written: ' + e.message));
    // What the server does by itself from here on is its background jobs (apps/6172865.js, and the list above start()): loops when
    // their minute comes, AI batches and agents' tasks as they come back, a month's Genie invoices once it is over, the
    // test cases by the clock. Each is set going here, counted, said in the log, and shown in Background View.
    jobs.start();
    asApp('ListingChannels', () => channelsWithoutPages()).catch(e => console.error('[channels] Hopper was not placed among the channels without pages: ' + quiet(e)));
    asApp('GenieBilling', () => genieCommission()).catch(e => console.error('[genie] the commission posts were not written: ' + quiet(e)));      // once, as Shervin, then kept in step with the rate (14 December)
    asApp('Loops', () => loopApps()).catch(e => console.error('[loops] the loops were not made to reference their apps: ' + quiet(e)));
    asApp('Loops', () => liveRatingsLoop()).catch(e => console.error('[channels] the loop that reads the live ratings was not written: ' + quiet(e)));
    primaryLanguages().catch(e => console.error('[inbox] the languages were not placed under @PrimaryLanguage: ' + quiet(e)));      // once, as Shervin (14 December 2026, 5:40 pm)
    asApp('Loops', () => payrollLoop()).catch(e => console.error('[payroll] the loop that adds the payroll periods was not written: ' + quiet(e)));
    asApp('Loops', () => unassignLoop()).catch(e => console.error('[unassign] the loop that finds unassigned reservations was not written: ' + quiet(e)));
    asApp('Payroll', () => foldExpenses()).catch(e => console.error('[payroll] the follows of Expenses were not moved to Payroll: ' + quiet(e)));      // once, as Shervin (16 December 2026, 4:29 am)      // once, as Shervin (16 December 2026, 1:48 am)      // once, as Shervin (14 December 2026, 4:37 pm)      // once, as Shervin, and run at once (13 December)
    asApp('Loops', () => newModelsRepair().then(() => newModelsLoop()).then(() => modelsFirst()).then(() => modelsReleased())).catch(e => console.error('[models] the loop that adds new AI models was not written or set right: ' + quiet(e)));      // once, as Shervin, and run at once (9 December)
    asApp('PMSImporter', () => pms.watch()).catch(() => {});                                        // and the connections a member set to update by themselves are looked at every few minutes
    trimImportedNames().catch(e => console.error('[monday] ' + quiet(e)));
    namesFollow().catch(e => console.error('[refs] names were not set to follow renames: ' + quiet(e)));      // every name kept as text follows a rename (refnames.js)
    profiles.survey().then(lines => lines.forEach(l => console.log('[profiles] ' + l.slice(0, 1800)))).catch(e => console.error('[profiles] the ledger\'s profiles were not read: ' + e.message));      // what the ledger holds of dynamic profiles, said once
    trending({ id: HOME.id }, new Set()).catch(() => {});      // not awaited: what is trending on the home site, worked out once before anyone asks
    await readFileStore('at the start').catch(e => console.error('[media] the connection that keeps files was not read: ' + e.message));      // the AWS connection the home site uses, if it uses one
    media.check().catch(e => console.error('[media] the check did not run: ' + e.message));      // can this server write to the bucket? said once in the log
    // the start is whole: said once, and kept on the ledger as a turn of @JobServerStart, so that a server which starts again and again on the same code is known
    if (!state.whole) { state.whole = Date.now(); namesQuiet().catch(() => {}); const m = vitals.memory();
      jobs.said('JobServerStart', 'started on code ' + BUILD.slice(0, 7) + ', server ' + SERVER + ', whole after ' + Math.round((state.whole - STARTED) / 1000) + ' s, using ' + Math.round(m.used / 1048576) + ' of ' + Math.round(m.most / 1048576) + ' MB', { ms: state.whole - STARTED }).catch(() => {}); }
  } catch (e) {
    console.error('[start] ' + e.message);
    if (state.ready) { jobs.start();                         // a start that stumbled after sign-in opened still does its work by itself, and says so where the jobs are read
      jobs.said('JobServerStart', 'started on code ' + BUILD.slice(0, 7) + ', server ' + SERVER + ', and stumbled after sign-in opened: ' + jobsOf.quiet(e), { failed: true, ms: Date.now() - STARTED }).catch(() => {}); }
    if (!state.ready) { state.trouble = e.message; keyring = null; setTimeout(start, ++state.tries < 30 ? 60000 : 300000).unref(); }   // try again each minute for half an hour, then every five minutes: a ledger that is put right opens by itself
  }
}

/* ---------- http ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Readers are told which platform a site runs on in one place only, its sign-in page. Programs are told on every answer:
// in this header, in the "generator" line and the opening comment of each page (web/index.html), and at the top of /robots.txt.
const PLATFORM = 'Mench (https://mench.com)';
// The page names its stylesheet and scripts with the version that is running, so a new deploy shows at the next page load
// and nobody keeps looking at the files of the one before. Render names the commit; elsewhere the start time stands in.
const packed = new Map();                                    // static files, compressed once per way of compressing
// The stylesheet is sent with every size of text multiplied by --fs (fonts.js, scaled), worked out once for each version of the file
const SHEET = path.join(WEB, 'styles.css'), sheets = new Map();
function sheetOf(data, stat) {
  const key = stat ? stat.size + ':' + stat.mtimeMs : String(data.length);
  if (!sheets.has(key)) { if (sheets.size > 8) sheets.clear(); sheets.set(key, Buffer.from(fontsOf.scaled(data.toString('utf8')))); }
  return sheets.get(key);
}
const BUILD = String(process.env.RENDER_GIT_COMMIT || Date.now().toString(36)).replace(/[^A-Za-z0-9]/g, '').slice(0, 12);
// A cover may be a reference to a user that stands for a photo ("@Image0ba0…"). Wherever an answer carries such a cover,
// it leaves with the picture's address in its place and the reference beside it (coverRef), so every page draws it as it
// draws any picture. Answers with no such cover, which is nearly all of them, are sent as they are.
const coverMemo = new Map();
function coversIn(x, found, depth = 0) {
  if (!x || typeof x !== 'object' || depth > 12) return found;
  if (Array.isArray(x)) { for (const v of x) coversIn(v, found, depth + 1); return found; }
  for (const k in x) { const v = x[k]; if (k === 'cover') { if (typeof v === 'string' && v.charCodeAt(0) === 64 && /^@[A-Za-z0-9]{1,55}$/.test(v)) found.push(x); } else if (v && typeof v === 'object') coversIn(v, found, depth + 1); }
  return found;
}
async function coverUrls(handles) {
  const now = Date.now(), ask = handles.filter(h => !(coverMemo.has(h) && now - coverMemo.get(h).at < 120000));
  if (ask.length) {
    const rows = await q(`SELECT lower(handle) AS h, cover FROM mench.users WHERE lower(handle) = ANY($1) AND cover ~* '^https://'`, [ask]);
    if (coverMemo.size > 5000) coverMemo.clear();
    for (const h of ask) coverMemo.set(h, { at: now, url: (rows.find(r => r.h === h) || {}).cover || '' });
  }
}
// Sent small (Shervin, 8 December): words go out compressed, brotli where the browser takes it, else gzip, from 1 KB up.
// An answer of the API carries a tag of what it holds, so a page that asks again for the same gets "not changed" and no body.
const zlib = require('zlib');
function squeeze(req, buf, quality) {
  const take = String((req && req.headers['accept-encoding']) || '');
  if (buf.length < 1024) return Promise.resolve([buf, '']);
  if (/\bbr\b/.test(take)) return new Promise(ok => zlib.brotliCompress(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: quality, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: buf.length } }, (e, out) => ok(e ? [buf, ''] : [out, 'br'])));
  if (/\bgzip\b/.test(take)) return new Promise(ok => zlib.gzip(buf, { level: quality > 6 ? 9 : 6 }, (e, out) => ok(e ? [buf, ''] : [out, 'gzip'])));
  return Promise.resolve([buf, '']);
}
const json = (res, code, body) => {
  const send = () => {
    const req = res.req, buf = Buffer.from(JSON.stringify(body)), head = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache', 'x-powered-by': PLATFORM, vary: 'Accept-Encoding, Cookie' };
    if (code === 200 && req && req.method === 'GET') {
      const tag = 'W/"' + crypto.createHash('sha1').update(buf).digest('base64url').slice(0, 22) + '"';
      head.etag = tag;
      if (req.headers['if-none-match'] === tag) { res.writeHead(304, head); return res.end(); }
    } else head['cache-control'] = 'no-store';
    squeeze(req, buf, 4).then(([out, enc]) => { if (enc) head['content-encoding'] = enc; head['content-length'] = out.length; res.writeHead(code, head); res.end(out); });
  };
  const held = code === 200 ? coversIn(body, []) : [];
  if (!held.length) return send();
  coverUrls([...new Set(held.map(o => o.cover.slice(1).toLowerCase()))]).then(() => { for (const o of held) { const url = (coverMemo.get(o.cover.slice(1).toLowerCase()) || {}).url; o.coverRef = o.cover; o.cover = url || ''; } }).catch(() => {}).then(send);
};

/* ---------- the API: a member's keys, and the gateway that answers /api/v1 ---------- */
// A key is 'mench_' and 43 random characters, shown to its member once. The ledger never holds it: what is written is a
// link that places the member under @APIKeys, as an email places them under @EmailAddress. Its number is a fingerprint
// of the key's digest, by which the server finds the link when the key is sent; its value, a private value, holds that
// digest, the name the member gave the key, what it may do, and its last four characters.
// Revoking a key voids the link. Written by the member, never logged, never sent to anyone again.
// A connection an agent signed in for (oauth.js) is such a key too, made the moment the member allowed it. Its value also
// holds the address it was made for (this site's /mcp: it opens nothing else) and where the agent sent the member back
// to, by which the ledger tells whose it is (@AgentReturns). It is listed on All AI Agents, apart from the keys made by hand.
const KEY_MAX = 10, API_LIMIT = { open: 30, key: 120 };     // keys a member may hold; requests a minute without a key (for each address) and with one
const keyMemo = new Map(), apiSeen = new Map();
const keyDigest = token => crypto.createHash('sha256').update(String(token)).digest('hex');
const keyField = async () => (await born.idsOf(q, ['apikeys'])).apikeys || 0;
const keyOpen = value => { try { const v = JSON.parse(value); return v && typeof v.d === 'string' ? v : null; } catch (e) { return null; } };
// when each key was last used, while this server runs: what Connectors says of an agent's connection (Shervin, 10 December)
const keyUsed = new Map();
async function keyOwner(token) {
  if (!/^mench_[A-Za-z0-9_-]{43}$/.test(String(token))) return null;
  const d = keyDigest(token), hit = keyMemo.get(d);
  if (hit && Date.now() - hit.at < 20000) { if (hit.member) { if (keyUsed.size > 20000) keyUsed.clear(); keyUsed.set(hit.link, Date.now()); } return hit.member ? hit : null; }      // remembered for twenty seconds: a key revoked here stops at once (keyDrop), one whose link was voided by hand within that time
  if (keyMemo.size > 5000) keyMemo.clear();
  const field = await keyField(), k = field ? await keys() : null;
  const rows = field ? await q(`SELECT l.id, l.user_out AS member, l.value FROM mench.links l WHERE l.user_in = $1 AND l.num = $2 AND l.type = $3 AND l.user_out IS NOT NULL AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id LIMIT 8`, [field, siteKey.blind(k, field, d), pub.INCLUDE]) : [];
  for (const r of rows) {
    const v = keyOpen(r.value);
    if (v && v.d.length === d.length && crypto.timingSafeEqual(Buffer.from(v.d), Buffer.from(d))) { const out = { member: Number(r.member), link: String(r.id), scope: ['read', 'write', 'admin'].includes(v.s) ? v.s : 'read', name: String(v.n || ''), aud: typeof v.a === 'string' ? v.a : '', at: Date.now() }; keyMemo.set(d, out); keyUsed.set(out.link, Date.now()); return out; }
  }
  keyMemo.set(d, { at: Date.now() });
  return null;
}
async function keyList(me) {
  const field = await keyField(), out = [];
  for (const r of field ? await q(`SELECT l.id, l.value, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.user_in = $1 AND l.user_out = $2 AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id DESC LIMIT 50`, [field, me.id, pub.INCLUDE]) : []) {
    const v = keyOpen(r.value);
    const back = v && v.a ? oauth.parseBack(v.r) : null;
    if (v) out.push({ id: String(r.id), name: String(v.n || ''), may: v.s, ends: String(v.t || ''), time: r.time, used: keyUsed.has(String(r.id)) ? new Date(keyUsed.get(String(r.id))).toISOString() : undefined, ...(v.a ? { via: 'agent', back: back ? (back.loop ? '' : back.host) : '', returns: back ? back.shown : '' } : {}) });
  }
  return { ok: true, keys: out, most: KEY_MAX, admin: !!me.admin, ready: !!field };
}
// via: for a connection an agent signed in for, { aud: the address it is for, back: where the agent sent the member back to }
async function keyMake(site, me, body, via) {
  const name = String(body.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 60), scope = String(body.may || 'read');
  if (!name) throw new pub.Say(Sx('SayGiveTheKeyANameSoYouCanTellYourKeysApart1ipt', "Give the key a name, so you can tell your keys apart"));
  if (!['read', 'write', 'admin'].includes(scope) || (scope === 'admin' && (!me.admin || via))) throw new pub.Say(Sx('SayAKeyMayReadOrReadAndWrite3xd6', "A key may read, or read and write"));
  const field = await keyField();
  if (!field) throw new pub.Say(Sx('SayKeysAreNotSetUpOnThisLedgerYet', "Keys are not set up on this ledger yet"));
  const held = (await keyList(me)).keys.filter(x => (x.via === 'agent') === !!via).length;
  if (via && held >= agentsOf.MOST) throw new pub.Say(Sx('SayYouHaveConnectionsTheMostAMemberHoldsEndOneF727m', "You have {} connections, the most a member holds. End one first", agentsOf.MOST));
  if (!via && held >= KEY_MAX) throw new pub.Say(Sx('SayYouHaveKeysTheMostAMemberHoldsRevokeOneFirst75e2', "You have {} keys, the most a member holds. Revoke one first", KEY_MAX));
  const k = await keys(), token = 'mench_' + crypto.randomBytes(32).toString('base64url'), d = keyDigest(token);
  const [{ id }] = await q(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7) AS id`,
    [site.id, me.id, pub.INCLUDE, field, me.id, siteKey.blind(k, field, d), JSON.stringify({ d, n: name, s: scope, t: token.slice(-4), ...(via ? { a: via.aud, r: via.back } : {}) })]);
  keyMemo.delete(d);
  console.log(via ? '[agents] member ' + me.id + ' connected an agent that may ' + scope + ' (link ' + id + ')' : '[api] member ' + me.id + ' made a key that may ' + scope + ' (link ' + id + ')');
  return { ok: true, key: token, id: String(id), name, may: scope, ends: token.slice(-4) };
}
// the member a key acts as, the way every endpoint is handed them
const keyMember = (usr, k) => ({ id: Number(usr.id), handle: usr.handle, name: usr.name || '', cover: usr.cover || '', admin: ADMINS.has(Number(usr.id)) && k.scope === 'admin' && !k.aud, viaKey: true, scope: k.scope === 'admin' && k.aud ? 'write' : k.scope, keyName: k.name, keyLink: k.link });
async function keyDrop(site, me, id) {
  const field = await keyField();
  const [l] = field && /^\d{1,18}$/.test(String(id)) ? await q(`SELECT id FROM mench.links WHERE id = $1 AND user_in = $2 AND user_out = $3 AND type = $4 AND post_in IS NULL AND post_out IS NULL`, [String(id), field, me.id, pub.INCLUDE]) : [];
  if (!l) throw new pub.Say(Sx('SayThatKeyIsAlreadyGone', "That key is already gone"));
  await q(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, pub.VOID, l.id]);
  for (const [d, v] of keyMemo) if (v.link === String(l.id)) keyMemo.delete(d);
  console.log('[api] member ' + me.id + ' revoked a key (link ' + l.id + ')');
  return { ok: true };
}
// How many requests an address or a key has made this minute.
function apiMay(who, most) {
  const now = Date.now(), minute = Math.floor(now / 60000);
  if (apiSeen.size > 20000) for (const [k, v] of apiSeen) if (v.m !== minute) apiSeen.delete(k);
  const seen = apiSeen.get(who);
  if (!seen || seen.m !== minute) { apiSeen.set(who, { m: minute, n: 1 }); return 0; }
  return ++seen.n > most ? 60 - Math.floor((now % 60000) / 1000) : 0;       // 0, or the seconds until the next minute
}
// The same question without counting: has this one already made as many as it may this minute?
const apiOver = (who, most) => { const now = Date.now(), seen = apiSeen.get(who); return seen && seen.m === Math.floor(now / 60000) && seen.n >= most ? 60 - Math.floor((now % 60000) / 1000) : 0; };
// The gateway calls the site's own addresses, on this same server, as the member a key belongs to. Who that is travels
// as a ticket: a random word kept here for a few seconds, taken once, and only from a request that came from this
// machine. So an endpoint can do exactly what its member can do on the site, and nothing the site would refuse.
const tickets = new Map();
const fromHere = req => /^(::1|::ffff:127\.0\.0\.1|127\.0\.0\.1)$/.test(req.socket.remoteAddress || '');
// The address a request came from, by which sign-in codes, invitations, new accounts and searches are counted. Cloudflare, which
// stands before the host, says it in a header of its own that a visitor cannot write. What a visitor sends as X-Forwarded-For
// is kept in front of it, so its first address is anybody's word: with a new one in each request no limit held (22 December 2026).
const callerOf = req => String(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
function ticketed(req) {                                // null: no ticket · false: one that does not hold · the member it stands for
  const word = req.headers['x-mench-ticket'];
  if (!word) return null;
  const t = fromHere(req) ? tickets.get(String(word)) : null;
  tickets.delete(String(word));
  if (t && t.until > Date.now()) req.menchApp = t.app || 0;      // the app of the door it came through (the API): kept with the ticket, never read from the request
  return t && t.until > Date.now() ? t.me : false;
}
function inner(req, me, method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? null : Buffer.from(JSON.stringify(body)), headers = { host: req.headers.host || 'mench.com', accept: 'application/json', 'x-forwarded-for': callerOf(req) };
    if (req.headers['x-forwarded-host']) headers['x-forwarded-host'] = req.headers['x-forwarded-host'];      // so the call is answered by the same site as the request (siteFor)
    if (me && path.startsWith('/api/')) { const word = crypto.randomBytes(24).toString('base64url'); tickets.set(word, { me, until: Date.now() + 20000, app: applayer.now() }); headers['x-mench-ticket'] = word; }      // only the site's own API reads a ticket
    if (tickets.size > 500) for (const [k, v] of tickets) if (v.until < Date.now()) tickets.delete(k);
    if (data) { headers['content-type'] = 'application/json'; headers['content-length'] = data.length; }
    const r = http.request({ host: '127.0.0.1', port: process.env.PORT || 3000, method, path, headers }, res => {
      const parts = []; res.on('data', d => parts.push(d));
      res.on('end', () => { let data = null; try { data = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch (e) { /* not JSON: the status says the rest */ } resolve({ status: res.statusCode, data }); });
    });
    r.setTimeout(30000, () => r.destroy(new Error('The site took too long to answer')));
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}
// The names the ledger gives everything the API shows: its endpoints, scopes, use cases and words, each found by the
// handle it was born with. Until the ledger holds one, it is called what apps/3901682.js would have it born as.
const apiNamed = { key: null, map: new Map() };
async function apiNames() {
  const key = await names();                                 // what the API's parts are called: users, so the second pulse
  if (apiNamed.key !== key) {
    const ids = await born.idsOf(q, apiv1.SEED.map(w => w.handle)), rows = Object.keys(ids).length ? await q(`SELECT id, handle, name, coalesce(cover, '') AS cover, coalesce(bio, '') AS bio FROM mench.users WHERE id = ANY($1)`, [Object.values(ids)]) : [];
    const byId = new Map(rows.map(r => [Number(r.id), r])), map = new Map();
    // where each one stands in its list: the ledger's order (the number on the link that places it), which the page, /api.md and the index follow
    const lists = ['apiendpoints', 'apiscopes', 'apiusecases'].map(h => ids[h]).filter(Boolean);
    const placed = lists.length ? await q(`SELECT l.user_out AS id, row_number() OVER (PARTITION BY l.user_in ORDER BY ${ledgerOrder.UNDER('l')}) AS at FROM mench.links l
      WHERE l.user_in = ANY($1) AND l.type = $2 AND l.user_out IS NOT NULL AND l.post_in IS NULL AND l.post_out IS NULL`, [lists, pub.INCLUDE]) : [];
    const at = new Map(); for (const r of placed) if (!at.has(Number(r.id))) at.set(Number(r.id), Number(r.at));
    for (const w of apiv1.SEED) { const r = byId.get(ids[w.handle.toLowerCase()]); map.set(w.handle, r ? { handle: r.handle, name: r.name || w.name, cover: r.cover, about: r.bio.trim(), on: true, at: at.get(Number(r.id)) } : { handle: w.handle, name: w.name, cover: w.cover || '', about: w.bio || '', on: false }); }
    apiNamed.key = key; apiNamed.map = map;
  }
  return k => apiNamed.map.get(k) || { handle: k, name: k, cover: '', about: '', on: false };
}
const whereOf = req => { const host = String(req.headers.host || '').toLowerCase().replace(/[^a-z0-9.:-]/g, '').slice(0, 80) || 'mench.com'; return (/^(localhost|127\.)/.test(host) ? 'http://' : 'https://') + host; };      // the address this site was asked at, as About works it out
// The address a member's browser is at: where an app's maker sends them back to after a sign-in there. Behind a site of
// its own in front of the server it is that site's host, as siteFor reads it, so the member comes back signed in.
const cameAt = req => { const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase().split(',')[0].trim().replace(/[^a-z0-9.:-]/g, '').slice(0, 80) || 'mench.com'; return (/^(localhost|127\.)/.test(host) ? 'http://' : 'https://') + host; };
// What the documentation is made from: the names, the marks the ledger knows, its numbers, and the AI apps by name.
async function apiDocs(req, site) {
  const [named, typed, ledger, page] = [await apiNames(), await pub.types(q), (await inner(req, null, 'GET', '/ledger.json')).data || {}, await pathOf('API')];
  return { where: whereOf(req), page, site, named, kinds: typed.kinds, ledger, limits: API_LIMIT, tools: mcp.TOOLS, agents: await pathOf('PMSImporter'), aiApps: (await ai.apps().catch(() => [])).filter(a => a.service).map(a => a.handle) };
}
// One endpoint of the API, carried out for a member: by a request to /api/v1 (the gateway below) or as a tool an agent
// calls at /mcp (connector). Either way it is the site's own addresses that are asked, as that member.
const apiRun = async (req, site, me, e, x) => e.run({ site, where: whereOf(req), page: await pathOf('API'), me, method: x.method, params: x.params, query: x.query, body: x.body, named: await apiNames(), types: () => pub.types(q),
  replyMark: async () => { const mark = String((((await legend()).words.publicreply) || {}).cover || '').trim(); return /^[+\-!?:;.,|=_~^*]#$/.test(mark) ? mark : '+#'; },
  inner: (method, path, data) => inner(req, me, method, path, data) });
async function gateway(req, res, u, site) {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS', 'access-control-max-age': '86400' };
  const send = (code, body, more) => { const buf = Buffer.from(JSON.stringify(body, null, 2) + '\n'); res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-powered-by': PLATFORM, 'content-length': buf.length, ...cors, ...(more || {}) }); res.end(buf); };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  if (!pool || !state.ledger) { req.resume(); return send(503, { error: Sx('SayTheLedgerIsNotReadyYetTryAgainInAMoment27fo', "The ledger is not ready yet. Try again in a moment") }); }
  const from = callerOf(req), where = whereOf(req), sent = /^Bearer\s+(\S+)\s*$/i.exec(req.headers.authorization || '');
  let me = null;
  if (req.headers.authorization && !sent) { req.resume(); return send(401, { error: Sx('SaySendTheKeyAsAuthorizationBearer8avz', "Send the key as \"Authorization: Bearer <key>\"") }); }
  if (sent) {
    const wait = apiOver('unknown ' + from, 20);         // an address that keeps sending keys nobody made is slowed down; a key that is known is never counted here
    if (wait) { req.resume(); return send(429, { error: Sx('SayTooManyKeysThatAreNotKnownHereTryAgainInSeco64k3', "Too many keys that are not known here. Try again in {} seconds", wait) }, { 'retry-after': String(wait) }); }
    const k = await keyOwner(sent[1]), [usr] = k ? await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = $1`, [k.member]) : [];
    if (!usr) { req.resume(); apiMay('unknown ' + from, 20); return send(401, { error: Sx('SayThatKeyIsNotKnownHereItMayHaveBeenRevokedKey3a2e', "That key is not known here. It may have been revoked. Keys are made at {}", '' + where + (await pathOf('API'))) }); }
    if (k.aud) { req.resume(); return send(401, { error: Sx('SayThatKeyIsAConnectionAnAgentSignedInForItOpen4hil', "That key is a connection an agent signed in for: it opens {} and nothing else. Keys for this API are made at {}", k.aud, '' + where + (await pathOf('API'))) }); }
    me = keyMember(usr, k);
  }
  const wait = !me && healthPassed(req) ? 0 : me ? apiMay('key ' + me.keyLink, API_LIMIT.key) : apiMay('open ' + from, API_LIMIT.open);      // a question this server asks itself for Test Cases is nobody's
  if (wait) { req.resume(); return send(429, { error: me ? Sx('SayThatIsRequestsInAMinuteTheMostAKeyMakesTryAg69qk', "That is {} requests in a minute, the most a key makes. Try again in {} seconds", API_LIMIT.key, wait) : Sx('SayThatIsRequestsInAMinuteTheMostAnAddressWitho9wzf', "That is {} requests in a minute, the most an address without a key makes. Try again in {} seconds", API_LIMIT.open, wait) }, { 'retry-after': String(wait) }); }
  const found = apiv1.find(req.method, u.pathname.slice(apiv1.BASE.length));
  if (!found) { req.resume(); return send(404, { error: Sx('SayThereIsNoSuchAddressEveryEndpointIsListedAtA3jwn', "There is no such address. Every endpoint is listed at {} and explained at {}/api.md", '' + where + apiv1.BASE, where) }); }
  if (found.allow) { req.resume(); return send(405, { error: Sx('SayThisAddressTakesNot0ev0', "This address takes {}, not {}", found.allow.join(' or '), req.method) }, { allow: found.allow.join(', ') }); }
  const e = found.endpoint, page = await pathOf('API');
  if (e.needs !== 'none' && !me) { req.resume(); return send(401, { error: Sx('SayThisNeedsAKeySendItAsAuthorizationBearerKeys6f9o', "This needs a key: send it as \"Authorization: Bearer <key>\". Keys are made at {}", '' + where + page) }, { 'www-authenticate': 'Bearer' }); }
  if ((e.needs === 'write' && me.scope === 'read') || (e.needs === 'admin' && !me.admin)) { req.resume(); return send(403, { error: e.needs === 'admin' ? Sx('SayThisIsForAdministratorsOfWithAKeyMadeAsAdmin9s6h', "This is for administrators of {}, with a key made as Administrator", site.name) : Sx('SayThisKeyMayReadAndNothingElseMakeOneThatMayWr21zu', "This key may read and nothing else. Make one that may write at {}", '' + where + page) }); }
  let body = {};
  if (req.method === 'POST' || req.method === 'PATCH' || req.method === 'PUT') {
    try { body = await readJson(req); } catch (err) { return send(err.status || 400, { error: err.status === 413 ? Sx('SayThatIsTooLongToSend', "That is too long to send") : Sx('SayTheBodyWasNotJSON4khj', "The body was not JSON") }); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return send(400, { error: Sx('SaySendAJSONObject358b', "Send a JSON object") });
  } else req.resume();
  try {
    const out = await apiRun(req, site, me, e, { method: req.method, params: found.params, query: u.searchParams, body });
    if (req.method !== 'GET') console.log('[api] member ' + me.id + ' ' + req.method + ' ' + apiv1.BASE + e.path);
    return send(e.status && req.method !== 'DELETE' ? e.status : 200, out);
  } catch (err) {
    if (err instanceof apiv1.Fail) return send(err.status, { error: err.message, ...(err.more || {}) });
    console.error('[api] ' + req.method + ' ' + apiv1.BASE + e.path + ': ' + quiet(err));
    return send(500, { error: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") });
  }
}

/* ---------- agents: signing one in (oauth.js), and /mcp, where it finds Mench among its tools (mcp.js) ---------- */
// The All AI Agents app (apps/3467947.js): what its page shows, and the posts that say how to connect each agent.
const agents = agentsOf({ pool, q, pub, ai, present, CARD, OPEN, LIMITS, mention: T.mention, admins: () => [...ADMINS], keyList, pulse, log: line => console.log('[agents] ' + line),
  scopes: async () => { const n = await apiNames(); return apiv1.SCOPES.filter(x => x[0] !== 'admin').map(([key, h]) => ({ key, handle: n(h).handle, name: n(h).name, about: n(h).about })); } });
const box = async () => oauth.boxer((await keys()).session);                    // the boxed values of a sign-in (oauth.js) are made from the site's own key
const OPEN_TO_ALL = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-max-age': '86400',
  'access-control-allow-headers': 'authorization, content-type, accept, mcp-protocol-version, mcp-method, mcp-name, mcp-session-id, last-event-id, a2a-version, a2a-extensions', 'access-control-expose-headers': 'www-authenticate' };
// what an agent posted as a form (the token and the revocation addresses), or as JSON: 20 KB at the most
const readForm = req => new Promise((resolve, reject) => {
  let size = 0; const parts = [];
  req.on('data', d => { size += d.length; if (size <= 20000) parts.push(d); });
  req.on('end', () => {
    if (size > 20000) return reject(Object.assign(new Error('Too large'), { status: 413 }));
    const text = Buffer.concat(parts).toString('utf8');
    if (/application\/json/i.test(req.headers['content-type'] || '')) { try { const o = JSON.parse(text || '{}'), f = new URLSearchParams(); for (const [k, v] of Object.entries(o && typeof o === 'object' ? o : {})) if (typeof v === 'string') f.set(k, v); return resolve(f); } catch (e) { return reject(Object.assign(new Error('Not JSON'), { status: 400 })); } }
    resolve(new URLSearchParams(text));
  });
  req.on('error', reject);
});
// The addresses of a sign-in: what the site says about itself, an agent's registration, the request a member is asked
// about, the code exchanged for a key, and a key given back.
async function signIn(req, res, u, site) {
  const where = whereOf(req), at = u.pathname, from = callerOf(req);
  const send = (code, body, more) => { const buf = Buffer.from(JSON.stringify(body)); res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', pragma: 'no-cache', 'x-powered-by': PLATFORM, 'content-length': buf.length, ...OPEN_TO_ALL, ...(more || {}) }); res.end(buf); };
  const refuse = e => send(e.status || 400, { error: e.code, error_description: e.say });
  if (req.method === 'OPTIONS') { req.resume(); res.writeHead(204, OPEN_TO_ALL); return res.end(); }
  if (at.startsWith(oauth.PATHS.resource) || at.startsWith(oauth.PATHS.server) || at === '/.well-known/openid-configuration') {
    req.resume();
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, { error: 'invalid_request', error_description: Sx('SayThisAddressIsReadWithGET5u79', "This address is read with GET") }, { allow: 'GET' });
    return send(200, at.startsWith(oauth.PATHS.resource) ? oauth.resourceMeta(where, site.name) : oauth.serverMeta(where), { 'cache-control': 'public, max-age=300' });
  }
  if (!pool || !state.ledger) { req.resume(); return send(503, { error: 'temporarily_unavailable', error_description: Sx('SayTheLedgerIsNotReadyYetTryAgainInAMoment27fo', "The ledger is not ready yet. Try again in a moment") }); }
  const b = await box();
  if (at === oauth.PATHS.authorize) {                                              // a member's browser, sent here by the agent they are connecting
    req.resume();
    const page = where + await pathOf('PMSImporter'), to = location => { res.writeHead(302, { location, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }); res.end(); };
    if (req.method !== 'GET') return send(405, { error: 'invalid_request', error_description: Sx('SayASignInBeginsWithGET5cio', "A sign-in begins with GET") }, { allow: 'GET' });
    // Whatever is wrong with a request is said to the person, on this site: nobody is passed on to an address a stranger
    // registered a moment ago until they have seen where it leads and pressed the button themselves.
    if (apiMay('signin ' + from, 120)) return send(429, { error: 'temporarily_unavailable', error_description: Sx('SayTooManyRequestsFromThisAddressTryAgainInAMin1ock', "Too many requests from this address. Try again in a minute") }, { 'retry-after': '60' });
    try {
      const r = await oauth.ask(b, u.searchParams, where, { log: line => console.log('[agents] ' + line) });
      console.log('[agents] ' + (r.ask ? 'asked to connect by "' + r.client.name + '" (' + (r.client.kind === 'document' ? 'known by a document at ' + r.client.host : 'registered here') + '), returning to ' + (r.returns.loop ? 'the device itself' : r.returns.host) : 'a request to connect was not one this site takes'));
      return to(page + (r.ask ? '?connect=' + r.ask : '?refused=request'));
    } catch (e) { if (e instanceof oauth.Refuse) { console.log('[agents] a request to connect was turned away: ' + e.say); return to(page + '?refused=' + (e.code === 'invalid_client' ? 'app' : 'address')); } throw e; }
  }
  if (req.method !== 'POST') { req.resume(); return send(405, { error: 'invalid_request', error_description: Sx('SayThisAddressTakesPOST36wp', "This address takes POST") }, { allow: 'POST' }); }
  if (apiMay('signin ' + from, 120)) { req.resume(); return send(429, { error: 'temporarily_unavailable', error_description: Sx('SayTooManyRequestsFromThisAddressTryAgainInAMin1ock', "Too many requests from this address. Try again in a minute") }, { 'retry-after': '60' }); }
  try {
    if (at === oauth.PATHS.register) return send(201, oauth.register(b, await readJson(req)));
    const form = await readForm(req);
    if (at === oauth.PATHS.token) {
      const basic = /^Basic\s+(\S+)$/i.exec(req.headers.authorization || '');      // an agent that names itself in the header, with no secret
      if (basic && !form.get('client_id')) { try { form.set('client_id', decodeURIComponent(Buffer.from(basic[1], 'base64').toString('utf8').split(':')[0])); } catch (e) { /* said below */ } }
      let got;
      try { got = oauth.redeem(b, form, where); }
      catch (e) { if (e.undo) { const [l] = await q(`SELECT user_out FROM mench.links WHERE id = $1`, [e.undo]); if (l) await keyDrop(site, { id: Number(l.user_out) }, e.undo).catch(() => {}); console.log('[agents] a code was sent twice: the connection made from it is ended (link ' + e.undo + ')'); } throw e; }
      const [usr] = await q(`SELECT id, handle FROM mench.users WHERE id = $1`, [got.member]);
      if (!usr) throw new oauth.Refuse('invalid_grant', Sx('SayTheMemberWhoAllowedThisIsNoLongerHere', "The member who allowed this is no longer here"));
      let made;
      try { made = await keyMake(site, { id: Number(usr.id), admin: false }, { name: got.name, may: got.may }, { aud: got.resource, back: got.back }); }
      catch (e) { if (e instanceof pub.Say) throw new oauth.Refuse('access_denied', e.message); throw e; }
      got.mark(made.id); beat.at = 0;
      return send(200, { access_token: made.key, token_type: 'Bearer', scope: got.scope });
    }
    if (at === oauth.PATHS.revoke) {                                               // an agent gives its key back: the connection ends, as when the member ends it
      const k = await keyOwner(form.get('token') || '');
      if (k && k.aud) await keyDrop(site, { id: k.member }, k.link).then(() => { beat.at = 0; }).catch(() => {});
      return send(200, {});
    }
    return send(404, { error: 'invalid_request', error_description: Sx('SayThereIsNoSuchAddress', "There is no such address") });
  } catch (e) {
    if (e instanceof oauth.Refuse) return refuse(e);
    if (e.status === 413 || e.status === 400) return send(e.status, { error: at === oauth.PATHS.register ? 'invalid_client_metadata' : 'invalid_request', error_description: e.status === 413 ? Sx('SayThatIsTooLongToSend', "That is too long to send") : Sx('SayThatWasNotReadable', "That was not readable") });
    console.error('[agents] ' + at + ': ' + quiet(e));
    return send(500, { error: 'server_error', error_description: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") });
  }
}
// The Agent Card (a2a.js; Shervin, 10 December): what another agent reads to learn that this site is an agent, where it is
// asked and what it can be asked. Public, and made from the ledger each time: the site's name and its AI apps.
async function agentCard(req, res, u, site) {
  req.resume();
  if (req.method === 'OPTIONS') { res.writeHead(204, OPEN_TO_ALL); return res.end(); }
  const send = (code, body, more) => { const buf = Buffer.from(body); res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'x-powered-by': PLATFORM, ...OPEN_TO_ALL, ...(more || {}), ...(code === 304 ? {} : { 'content-length': buf.length }) }); res.end(req.method === 'HEAD' || code === 304 ? undefined : buf); };
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, JSON.stringify({ error: Sx('SayThisAddressIsReadWithGET5u79', "This address is read with GET") }), { allow: 'GET, HEAD' });
  if (!pool || !state.ledger) return send(503, JSON.stringify({ error: Sx('SayTheLedgerIsNotReadyYetTryAgainInAMoment27fo', "The ledger is not ready yet. Try again in a moment") }), { 'cache-control': 'no-store' });
  const body = JSON.stringify(a2aOf.card({ name: site.name, where: whereOf(req), page: await pathOf('API'), version: require('./package.json').version, apps: await ai.apps().catch(() => []) }), null, 2);
  const tag = '"' + crypto.createHash('sha256').update(body).digest('base64url').slice(0, 27) + '"', caching = { 'cache-control': 'public, max-age=300', etag: tag };
  if (String(req.headers['if-none-match'] || '').split(',').map(x => x.trim()).includes(tag)) return send(304, '', caching);
  return send(200, body, caching);
}
// /a2a: this site as an agent, by the A2A protocol's JSON-RPC binding (a2a.js). A key of a member comes with every
// request, as at /mcp: the message it sends is a post written as that member, and the task it gets back is that post.
async function agentDoor(req, res, u, site) {
  const where = whereOf(req), from = callerOf(req);
  const send = (code, body, more) => { const buf = Buffer.from(JSON.stringify(body)); res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-powered-by': PLATFORM, 'content-length': buf.length, ...OPEN_TO_ALL, ...(more || {}) }); res.end(buf); };
  const rpc = (code, message) => ({ jsonrpc: '2.0', error: { code, message } });
  if (req.method === 'OPTIONS') { req.resume(); res.writeHead(204, OPEN_TO_ALL); return res.end(); }
  if (req.method !== 'POST') {
    req.resume();
    if (req.method === 'GET' && /text\/html/.test(req.headers.accept || '')) { res.writeHead(302, { location: await pathOf('API'), 'cache-control': 'no-store' }); return res.end(); }      // a person who opens the address is shown the page that says what it is for
    return send(405, rpc(a2aOf.CODE.request, Sx('SayThisAddressTakesPOSTOneJSONRPCMessageInEachR80cp', "This address takes POST: one JSON-RPC message in each request. Its card is at {}", where + a2aOf.CARD)), { allow: 'POST' });
  }
  if (!pool || !state.ledger) { req.resume(); return send(503, rpc(a2aOf.CODE.internal, Sx('SayTheLedgerIsNotReadyYetTryAgainInAMoment27fo', "The ledger is not ready yet. Try again in a moment"))); }
  const sent = /^Bearer\s+(\S+)\s*$/i.exec(req.headers.authorization || ''), page = await pathOf('API');
  const wall = say => { req.resume(); return send(401, rpc(a2aOf.CODE.request, say), { 'www-authenticate': 'Bearer realm="' + where + a2aOf.PATH + '"' }); };
  if (!sent) return wall(Sx('SaySendAnAPIKeyOfAMemberWithEachRequestAuthoriz727p', "Send an API key of a member with each request: Authorization: Bearer <key>. A member makes one at {}", where + page));
  const k = await keyOwner(sent[1]), [usr] = k && !k.aud ? await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = $1`, [k.member]) : [];      // a key a member made by hand: one an agent was given for /mcp opens that address alone
  if (!usr) { const slow = apiMay('unknown ' + from, 120); if (slow) { req.resume(); return send(429, rpc(a2aOf.CODE.request, Sx('SayTooManyKeysThatAreNotKnownHereTryAgainInSeco64k3', "Too many keys that are not known here. Try again in {} seconds", slow)), { 'retry-after': String(slow) }); }
    return wall(Sx('SayThatKeyIsNotKnownHereAMemberMakesOneAt0s8r', "That key is not known here. A member makes one at {}", where + page)); }
  const me = keyMember(usr, k), wait = apiMay('key ' + me.keyLink, API_LIMIT.key);
  if (wait) { req.resume(); return send(429, rpc(a2aOf.CODE.request, Sx('SayThatIsRequestsInAMinuteTheMostAConnectionMak5e0m', "That is {} requests in a minute, the most a connection makes. Try again in {} seconds", API_LIMIT.key, wait)), { 'retry-after': String(wait) }); }
  let msg;
  // a body that cannot be read is an error of the protocol, answered as its reference server answers it: HTTP 200 with the error in it
  try { msg = await readJson(req); } catch (e) { return send(200, e.status === 413 ? rpc(a2aOf.CODE.request, Sx('SayThatIsTooLongToSend', "That is too long to send")) : rpc(a2aOf.CODE.parse, Sx('SayTheBodyWasNotJSON4khj', "The body was not JSON"))); }
  try {
    const out = await a2a.handle(msg, req.headers['a2a-version'] ?? u.searchParams.get('A2A-Version') ?? '', { me, site: { id: site.id, name: site.name }, where, apps: await ai.apps().catch(() => []),
      publish: text => inner(req, me, 'POST', '/api/posts', { text }),
      replyMark: async () => { const mark = String((((await legend()).words.publicreply) || {}).cover || '').trim(); return /^[+\-!?:;.,|=_~^*]#$/.test(mark) ? mark : '+#'; } });
    return send(out.status, out.body);
  } catch (e) {
    console.error('[a2a] ' + quiet(e));
    return send(500, { jsonrpc: '2.0', ...(msg && (typeof msg.id === 'string' || Number.isInteger(msg.id)) ? { id: msg.id } : {}), error: { code: a2aOf.CODE.internal, message: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") } });
  }
}
// /mcp: one address, POST alone. A key comes with every request: one an agent was given when a member allowed it, or
// one the member made by hand on the API page. Without one the agent is told where to sign in.
async function connector(req, res, u, site) {
  const where = whereOf(req), from = callerOf(req);
  const send = (code, body, more) => { const buf = Buffer.from(JSON.stringify(body)); res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-powered-by': PLATFORM, 'content-length': buf.length, ...OPEN_TO_ALL, ...(more || {}) }); res.end(buf); };
  if (req.method === 'OPTIONS') { req.resume(); res.writeHead(204, OPEN_TO_ALL); return res.end(); }
  if (req.method !== 'POST') {
    req.resume();
    // a person who opens the address in a browser is shown the page that says what it is for
    if (req.method === 'GET' && /text\/html/.test(req.headers.accept || '')) { res.writeHead(302, { location: await pathOf('PMSImporter'), 'cache-control': 'no-store' }); return res.end(); }
    return send(405, { jsonrpc: '2.0', error: { code: mcp.CODE.request, message: Sx('SayThisAddressTakesPOSTOneJSONRPCMessageInEachR9w2g', "This address takes POST: one JSON-RPC message in each request") } }, { allow: 'POST' });
  }
  const origin = req.headers.origin;
  if (origin !== undefined && !/^(null|https?:\/\/[A-Za-z0-9.\-:\[\]]{1,255})$/.test(String(origin))) { req.resume(); return send(403, { jsonrpc: '2.0', error: { code: mcp.CODE.request, message: Sx('SayThatOriginIsNotOneThisAddressAnswers', "That origin is not one this address answers") } }); }
  if (!pool || !state.ledger) { req.resume(); return send(503, { error: Sx('SayTheLedgerIsNotReadyYetTryAgainInAMoment27fo', "The ledger is not ready yet. Try again in a moment") }); }
  const sent = /^Bearer\s+(\S+)\s*$/i.exec(req.headers.authorization || ''), page = await pathOf('PMSImporter');      // where agents are connected (Connectors, AI Models)
  const wall = (error, say) => { req.resume(); return send(401, { error: say }, { 'www-authenticate': oauth.challenge(where, error, error ? say : '') }); };
  if (!sent) return wall('', Sx('SaySignInToUseMenchHereAnAgentIsConnectedAt6kyg', "Sign in to use Mench here. An agent is connected at {}", '' + where + page));
  // agents reach this address from servers many members share, so a key that is known is never held up by the unknown ones the same address sent
  const k = await keyOwner(sent[1]), [usr] = k && (!k.aud || k.aud === oauth.resourceOf(where)) ? await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = $1`, [k.member]) : [];
  if (!usr) { const slow = apiMay('unknown ' + from, 120); if (slow) { req.resume(); return send(429, { error: Sx('SayTooManyKeysThatAreNotKnownHereTryAgainInSeco64k3', "Too many keys that are not known here. Try again in {} seconds", slow) }, { 'retry-after': String(slow) }); }
    return wall('invalid_token', Sx('SayThatKeyIsNotKnownHereTheConnectionMayHaveBee5et3', "That key is not known here. The connection may have been ended: connect again")); }
  const me = keyMember(usr, k), wait = apiMay('key ' + me.keyLink, API_LIMIT.key);
  if (wait) { req.resume(); return send(429, { error: Sx('SayThatIsRequestsInAMinuteTheMostAConnectionMak5e0m', "That is {} requests in a minute, the most a connection makes. Try again in {} seconds", API_LIMIT.key, wait) }, { 'retry-after': String(wait) }); }
  let msg;
  try { msg = await readJson(req); } catch (e) { return send(e.status === 413 ? 413 : 400, { jsonrpc: '2.0', error: { code: mcp.CODE.parse, message: e.status === 413 ? Sx('SayThatIsTooLongToSend', "That is too long to send") : Sx('SayTheBodyWasNotJSON4khj', "The body was not JSON") } }); }
  try {
    const info = { site: site.name, where, me, agents: page, aiApps: (await ai.apps().catch(() => [])).filter(a => a.service).map(a => a.handle) };
    const out = await mcp.handle(msg, req.headers, { me, info, named: await apiNames(), run: async (e, x) => { const r = await apiRun(req, site, me, e, x); if (e.group !== 'read') console.log('[mcp] member ' + me.id + ' ' + mcp.TOOLS[e.key]); return r; } });
    if (!out.body) { res.writeHead(out.status, OPEN_TO_ALL); return res.end(); }
    return send(out.status, out.body);
  } catch (e) {
    console.error('[mcp] ' + quiet(e));
    return send(500, { jsonrpc: '2.0', ...(msg && (typeof msg.id === 'string' || Number.isInteger(msg.id)) ? { id: msg.id } : {}), error: { code: mcp.CODE.internal, message: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") } });
  }
}
// What a member is asked when an agent sends them here: who is asking, where they will be sent back to, and what it may do.
async function connectAsk(req, site, me, word) {
  const a = oauth.asked(await box(), word, whereOf(req));
  if (!a) return { ok: false, gone: true };
  const mine = (await keyList(me)).keys.filter(k => k.via === 'agent').length, scopes = (await agents.scopes()).filter(s => a.scopes.includes(s.key));
  return { ok: true, name: a.client.name, known: a.client.document, agent: await agents.agentOf(a.back.uri), back: { host: a.back.host, local: a.back.loop }, scopes, left: a.left, address: oauth.resourceOf(whereOf(req)), full: mine >= agentsOf.MOST, most: agentsOf.MOST };
}
// Mench for Chrome (Shervin, 14 December 2026, 5:18 pm; apps/7722704.js, extension/): a browser connected by its member, the
// vault through it, and a page snapped to see what Mench holds that it speaks of
const browserExt = require('./apps/7722704')({ q, pool, pub, born, siteKey, reader, api, freeHandle, apiMay,
  keys: () => keys(),
  vault: { list: me => vaultList(me), act: (site, me, body) => vaultDo(site, me, body), entries: me => vaultEntries(me) },
  enterApp: async () => applayer.enter(await appDir.find('ChromeExtension').catch(() => 0)), said: () => saidNow(),
  log: m => console.log(m), moved: () => { beat.at = 0; } });
http.createServer(async (req, res) => {
  reading.enterWith(req.method === 'GET' || req.method === 'HEAD');
  vitals.count(req, res);                                    // how many answers, and how many of them errors: for Test Cases and Background View
  try {
    const u = new URL(req.url || '/', 'http://x'), url = decodeURIComponent(u.pathname);
    // Up once the start has done its work (Shervin, 18 December 2026, 5:28 am: "it takes a few seconds for the page to
    // load"): a new server spends two to four minutes on it after each deploy, and every page it answered meanwhile took
    // seconds, up to seventeen. With Render's health check on this address, the server before it answers until then.
    // Five minutes at the most, so a start that stumbles never keeps a deploy waiting, nor a server down.
    if (url === '/healthz') { const up = !pool || !!state.whole || Date.now() - STARTED > 300000; res.writeHead(up ? 200 : 503, { 'content-type': 'text/plain', 'cache-control': 'no-store' }); return res.end(up ? 'ok' : 'starting'); }
    const asset = /\.(js|css|png|svg|jpe?g|webp|gif|ico|mp4|webm|woff2?)$/i.test(url);
    if (!asset) await fresh();                                                     // a page or an answer: first see whether the ledger has moved
    // what an open page asks every few seconds: the pulse, and the mark of what the server remembers of the ledger's names
    // and lists (legend), so the page reads that again only when it holds another
    if (url === '/api/pulse') return json(res, 200, { v: beat.v, l: pool && state.ledger ? ((await legend().catch(() => null)) || {}).mark || '' : '' });
    const site = await siteFor(req);
    if (site && pool && state.ledger && !/\.(js|css|png|svg|jpe?g|webp|gif|ico|mp4|webm|woff2?)$/i.test(u.pathname)) site.menu = await menuOf(site.id).then(async m => { const own = await siteDefaultOf(Number(site.id)); return own.apps.length ? { ...m, order: own.apps.map(a => a.born) } : m; }).catch(() => site.menu || { hide: [], add: [] });      // what this site leaves out of the menu
    if (site && pool && state.ledger && !/\.(js|css|png|svg|jpe?g|webp|gif|ico|mp4|webm|woff2?)$/i.test(u.pathname)) site.design = await fonts.pieces(site.id).catch(() => null);                                 // the fonts and the size this site chose in its own profile
    if (url === '/manifest.webmanifest') {                                         // what a phone needs to keep this site as an app of its own
      res.writeHead(200, { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'public, max-age=600', 'x-powered-by': PLATFORM });
      return res.end(JSON.stringify(await sharecard.manifest(site)));
    }
    if (url === '/robots.txt') {                                                   // open to every crawler, and it says what the site runs on
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600', 'x-powered-by': PLATFORM });
      return res.end('# ' + String(site.name).replace(/\s+/g, ' ') + ' runs on Mench (https://mench.com), an open-source ledger for posts and the links between them.\n'
        + '# Source code: https://github.com/askmench/webapp\n# AI models and bots: /llms.txt lists what there is to read, and /api.md introduces the protocol and its API.\n\nUser-agent: *\nAllow: /\n');
    }
    // (what comes through any of these doors is the doing of the app @API: the gateway, an agent's tools, another agent's call, an agent signing in)
    if (pool && state.ledger && (u.pathname === apiv1.BASE || u.pathname.startsWith(apiv1.BASE + '/') || u.pathname === oauth.MCP || u.pathname === oauth.MCP + '/' || u.pathname === a2aOf.PATH || u.pathname === a2aOf.PATH + '/' || u.pathname.startsWith('/oauth/'))) applayer.enter(await appDir.find('API').catch(() => 0));
    if (u.pathname === apiv1.BASE || u.pathname.startsWith(apiv1.BASE + '/')) return await gateway(req, res, u, site);      // the API: a key, never a cookie
    if (u.pathname === oauth.MCP || u.pathname === oauth.MCP + '/') return await connector(req, res, u, site);              // the same API as tools inside an AI agent: a key as well
    if (u.pathname === a2aOf.CARD) return await agentCard(req, res, u, site);                                                 // this site as an agent other agents call: its card,
    if (u.pathname === a2aOf.PATH || u.pathname === a2aOf.PATH + '/') return await agentDoor(req, res, u, site);              // and where they send it a message, with a key of a member
    if (u.pathname.startsWith('/oauth/') || u.pathname.startsWith(oauth.PATHS.resource) || u.pathname.startsWith(oauth.PATHS.server) || u.pathname === '/.well-known/openid-configuration') return await signIn(req, res, u, site);      // an agent signing in
    if ((url === '/api.md' || url === '/protocol.md' || url === '/openapi.json') && pool && state.ledger) {      // the protocol and its API for a reader that is not a person, made from the same table the gateway answers from
      const d = await apiDocs(req, site), md = url !== '/openapi.json', text = md ? apiv1.markdown(d) : JSON.stringify(apiv1.openapi(d), null, 2);
      res.writeHead(200, { 'content-type': (md ? 'text/markdown' : 'application/json') + '; charset=utf-8', 'cache-control': 'public, max-age=300', 'access-control-allow-origin': '*', 'x-powered-by': PLATFORM });
      return res.end(text);
    }
    if (url === '/fork.sql' && pool && state.ledger) {                             // the basic Mench, to start one of your own from (apps/5705313.js): open to everyone
      try {
        const f = await forkOf().get();
        res.writeHead(200, { 'content-type': 'application/sql; charset=utf-8', 'content-disposition': 'attachment; filename="' + f.about.file + '"', 'cache-control': 'public, max-age=600', 'x-powered-by': PLATFORM });
        return res.end(f.sql);
      } catch (e) { console.error('[fork] the basic Mench was not made: ' + quiet(e)); return json(res, 503, { ok: false, error: Sx('SayTheBasicMenchCouldNotBeMadeJustNowTryAgainIn078t', "The basic Mench could not be made just now. Try again in a minute") }); }
    }
    // /relaunch.md was the briefing handed to an AI joining the work, until Relaunch left on 16 December 2026. About's plain
    // text says all of it now, so whoever still holds the old address is sent on to it.
    if (url === '/relaunch.md') { res.writeHead(301, { location: '/about.md', 'cache-control': 'public, max-age=86400', 'x-powered-by': PLATFORM }); return res.end(); }
    if (url === '/about.md' || url === '/llms.txt') {                              // the About page as plain text, for a reader that does not run pages: an AI, a crawler, a terminal
      const host = String(req.headers.host || '').toLowerCase().replace(/[^a-z0-9.:-]/g, '').slice(0, 80) || 'mench.com', where = (/^(localhost|127\.)/.test(host) ? 'http://' : 'https://') + host;
      const text = url === '/llms.txt' ? await aboutPage.index(site, where) : await aboutPage.text(site, where);
      res.writeHead(200, { 'content-type': (url === '/llms.txt' ? 'text/plain' : 'text/markdown') + '; charset=utf-8', 'cache-control': 'public, max-age=300', 'x-powered-by': PLATFORM });
      return res.end(text);
    }
    // an open note and every note it leads to, as Markdown, at its own address with .md after it: how a program reads a skill, or all of them (#RunMenchFromTheLedger)
    const asText = req.method === 'GET' && pool && state.ledger && /^\/([A-Za-z0-9]{1,55})\.md$/.exec(url), read = asText ? await api.tree(site, asText[1], null) : null;
    if (read && !read.posts[0].closed) {
      const REF = /^[ \t]*[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9_]+/, text = read.posts.filter(p => !p.closed).map(p => { const lines = String(p.text || '').split('\n'), says = lines.filter(l => !REF.test(l)).join('\n').trim(), refs = lines.filter(l => REF.test(l) && !p.next.includes(l.trim().slice(1))).map(l => l.trim());
        return '#'.repeat(Math.min(p.depth + 1, 6)) + ' ' + p.title + '\n\n' + [says, '#' + p.hashtag + ' ' + refs.join(' ')].filter(Boolean).join('\n\n'); }).join('\n\n');
      res.writeHead(200, { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=300', 'access-control-allow-origin': '*', 'x-powered-by': PLATFORM });
      return res.end(text + '\n');
    }
    if (url === await pathOf('logout')) {
      // Leaving: the session is removed here, on the server (the page cannot reach that cookie), and the reader is sent to the
      // home page of the site they are on. Whoever opens this address is signed out, however they came to it (Shervin, 7
      // December): typed, from a link on this site or another, or from the app on the Apps page. Nothing here is cached.
      // Logout is an app: the member who leaves through it has loaded it, written before the session goes (12 December).
      if (pool && /mench_session=/.test(req.headers.cookie || '')) await appSeen(site, await whoIs(req).catch(() => null), 'logout');
      res.writeHead(302, { location: '/', 'cache-control': 'no-store', 'set-cookie': ['mench_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT', BACK_GONE] });
      return res.end();
    }
    // A photo or a video kept in a bucket that does not hand its files out: the reader is passed on to it for an hour.
    // A file keeps the address it was given when it was kept (https://site/<the files app as it was called then>/<name>), and
    // the files app can be renamed like any user (it was @Media until 8 December, and is @Uploads since). So a file is
    // known by its name, a hash and its kind, under whichever one-word address it was kept.
    const mediaName = (/^\/[A-Za-z0-9_-]{1,60}\/(s?[0-9a-f]{64}\.[a-z0-9]{2,5})$/.exec(url) || [])[1] || '';
    if (mediaName && media.SEALED_NAME.test(mediaName) && (req.method === 'GET' || req.method === 'HEAD')) {
      // a sealed file: opened only for a member who sent it, or who may read a post that shows it
      const name = mediaName, me = pool && /mench_session=/.test(req.headers.cookie || '') ? await whoIs(req) : null;
      const no = (code, say) => { res.writeHead(code, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }); return res.end(say); };
      if (!me) return no(401, Sx('SaySignInToSeeThis', "Sign in to see this"));
      const [f] = await q(`SELECT u.id, u.creator FROM mench.users u WHERE u.cover LIKE '%/' || $1 AND ${IS_FILE} LIMIT 1`, [name]);
      const may = f && (Number(f.creator) === me.id || (await q(`SELECT 1 FROM mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.user_in = $1 AND l.user_out IS NULL AND l.post_out IS NULL
        AND (p.creator = $2 OR ${GRANTED('p', '$2')} OR ${OPEN.replace('$L', '$3')}) LIMIT 1`, [f.id, me.id, LIMITS])).length > 0);
      const kept = !may && /\.(zip|json)$/.test(name) && await myData.fileMay(me, name);      // the file of an import (apps/7663199.js): its member's alone
      if (!may && !kept) return no(404, Sx('SayNotFound', "Not found"));
      await keys();
      const got = await media.openSealedFile(name, req.headers.range, b => siteKey.fileKey(keyring, b)).catch(() => null);
      if (!got) return no(404, Sx('SayNotFound', "Not found"));
      if (got.bad) { res.writeHead(416, { 'content-range': 'bytes */' + got.size }); return res.end(); }
      const head = { 'content-type': got.type, 'content-length': got.end - got.start + 1, 'accept-ranges': 'bytes', 'cache-control': kept ? 'private, no-store' : 'private, max-age=3600', 'x-content-type-options': 'nosniff',
        ...(kept ? { 'content-disposition': 'attachment; filename="import-' + name.slice(1, 13) + name.slice(name.lastIndexOf('.')) + '"' } : {}) };
      if (got.ranged) head['content-range'] = 'bytes ' + got.start + '-' + got.end + '/' + got.size;
      res.writeHead(got.ranged ? 206 : 200, head);
      if (req.method === 'HEAD') { got.stream.destroy(); return res.end(); }
      got.stream.on('error', () => res.destroy());
      return got.stream.pipe(res);
    }
    if (mediaName && media.NAME.test(mediaName) && (req.method === 'GET' || req.method === 'HEAD')) {
      const at = await media.where(mediaName).catch(() => null);
      if (!at) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }); return res.end(Sx('SayNotFound', "Not found")); }
      if (at.to) { res.writeHead(302, { location: at.to, 'cache-control': 'public, max-age=' + at.age }); return res.end(); }
      const size = fs.statSync(at.file).size;
      res.writeHead(200, { 'content-type': at.type, 'content-length': size, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' });
      return req.method === 'HEAD' ? res.end() : fs.createReadStream(at.file).pipe(res);
    }
    // Mench for Chrome (apps/7722704.js): the extension as a zip, at its app's address, to install
    if (pool && req.method === 'GET' && url.toLowerCase() === (await pathOf('ChromeExtension')) + '/download') {
      const z = await browserExt.download(cameAt(req));
      res.writeHead(200, { 'content-type': 'application/zip', 'content-disposition': 'attachment; filename="' + z.name + '"', 'content-length': z.data.length, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
      return res.end(z.data);
    }
    const jsonAt = await pathOf('JSON') + '/';
    if (pool && url.startsWith(jsonAt) && /^[A-Za-z0-9]{1,55}$/.test(url.slice(jsonAt.length))) {      // the app @JSON: a post's sequence as JSON
      const reads = /mench_session=/.test(req.headers.cookie || '') ? await whoIs(req) : null, tree = await api.tree(site, url.slice(jsonAt.length), reads);
      if (tree && reads) await appSeen(site, reads, 'JSON', { post: url.slice(jsonAt.length) });      // the member read a post through the app JSON: a view of both
      return tree ? json(res, 200, tree) : json(res, 404, { error: Sx('SayNotFound', "Not found") });
    }
    if (url.startsWith('/api/') || url === '/ledger.json' || url === '/site.json' || url === '/status.json') {
      if (url === '/site.json' || url === '/api/site') return json(res, 200, { ...site, paypal: await paypalOn(site).catch(() => false) });      // (paypal: this domain has a PayPal connection of its own, so its PayPal forms are offered)
      // how things stand, in words that give nothing away: the detail is in the server's log
      if (url === '/status.json') return json(res, 200, { database: !pool ? 'not connected' : state.ledger ? 'ledger loaded' : 'connected, no ledger found yet',
        signIn: state.ready ? 'open' : state.trouble ? 'not available' : pool ? 'being prepared' : 'waiting for the database', unsealed: state.unsealed || undefined,
        // the names, menus and lists every page is sent (legend): how often they were read from the ledger since this server started, and when last.
        // They are read again when a user or a link between two users changed, and not when a post did (the second pulse)
        names: { read: legendMemo.built || 0, since: new Date(STARTED).toISOString(), last: legendMemo.at ? new Date(legendMemo.at).toISOString() : undefined, mark: (legendMemo.data || {}).mark || undefined } });
      if (!pool) return json(res, 503, { error: Sx('SayTheDatabaseIsNotConnectedYet', "The database is not connected yet") });
      const viaKey = ticketed(req);                                                  // a request the API's gateway makes for a key's member (see inner)
      if (viaKey === false) return json(res, 401, { error: Sx('SaySignInFirst', "Sign in first") });
      const me = viaKey || (/mench_session=/.test(req.headers.cookie || '') ? await whoIs(req) : null);
      reader.enterWith({ me });                                                       // who is reading, for every limited post this request opens
      // Which app this request is the doing of (applayer.js). A page says the app in front of its member (a window over a page
      // is the window's), or its address does; a request made with a key is the API's, or the app its ticket carries. It is
      // a note on what gets written, never a permission: what the member may do is decided below as it always was.
      applayer.enter(viaKey ? req.menchApp || await appDir.find('API').catch(() => 0) : await appDir.ofRequest(req, PAGE_APPS).catch(() => 0));
      if (url.startsWith('/api/ext/')) return browserExt.handle(req, res, site, me, url, u, { json, readJson });      // Mench for Chrome: a browser's own key, or the site's cookie on the app's page (apps/7722704.js)
      if (req.method === 'POST' && url === '/api/media') {                             // a photo or a video: the file itself is the body of the request
        const refuse = (code, error) => { req.resume(); return json(res, code, { ok: false, error }); };
        if (req.headers['x-mench'] !== 'upload' || req.headers['sec-fetch-site'] === 'cross-site') return refuse(400, Sx('SaySendTheFileFromThisSite', "Send the file from this site"));
        if (!me) return refuse(401, Sx('SaySignInFirst', "Sign in first"));
        if (!media.on) return refuse(503, Sx('SayUploadsAreNotSetUpOnThisServer', "Uploads are not set up on this server"));
        if (!mayUpload(me.id)) return refuse(429, Sx('SayThatIsALotOfFilesWaitAWhileAndTryAgain5s7x', "That is a lot of files. Wait a while and try again"));
        try {
          // ?sealed=1: a file sent in a message, kept sealed (see media.takeSealed)
          const at = 'https://' + site.host + await pathOf('Media'), sealing = u.searchParams.get('sealed') === '1' ? { name: sha => siteKey.fileName(keyring, sha), key: name => siteKey.fileKey(keyring, name) } : null;
          if (sealing) await keys();
          const voice = u.searchParams.get('voice') === '1';      // a recording made in the page: kept and served as sound
          const kept = sealing ? await media.takeSealed(req, at, sealing, voice) : await media.take(req, at, voice), as = await fileUser(site, me, kept);
          if (as.created) beat.at = 0;
          console.log('[media] member ' + me.id + ' sent a ' + kept.kind + ' of ' + kept.bytes + ' bytes: ' + kept.name + (as.created ? ', written as user ' + as.id : ', which is user ' + as.id + ' already'));
          return json(res, 200, { ok: true, handle: as.handle, created: as.created, url: fileUrl(kept.url), kind: kept.kind, bytes: kept.bytes, sealed: kept.sealed || undefined });
        } catch (e) { if (e instanceof media.Refuse) return json(res, e.status, { ok: false, error: e.say }); throw e; }
      }
      if (req.method === 'POST' && url === '/api/mydata/file') {                      // My Data: the file of an import, as the body of the request. Kept sealed, and opened for its member alone
        const refuse = (code, error) => { req.resume(); return json(res, code, { ok: false, error }); };
        if (req.headers['x-mench'] !== 'upload' || req.headers['sec-fetch-site'] === 'cross-site') return refuse(400, Sx('SaySendTheFileFromThisSite', "Send the file from this site"));
        if (!me || me.viaKey || me.viaLoop) return refuse(401, Sx('SaySignInFirst', "Sign in first"));
        if (!media.on) return refuse(503, Sx('SayUploadsAreNotSetUpOnThisServer', "Uploads are not set up on this server"));
        if (!(await myData.owns(me, u.searchParams.get('import')))) return refuse(400, Sx('SayThatImportIsNotYours', "That import is not yours"));
        if (!mayKeepData(me.id)) return refuse(429, Sx('SayFiveFilesADayAreKeptAtTheMostTryAgainTomorro8n6u', "Five files a day are kept at the most. Try again tomorrow"));
        try {
          await keys();
          const kept = await media.takeData(req, 'https://' + site.host + await pathOf('Media'), { name: sha => siteKey.fileName(keyring, sha), key: name => siteKey.fileKey(keyring, name) });
          const r = await myData.fileKept(site, me, u.searchParams.get('import'), kept);
          if (r.chains) { beat.at = 0; mayKeepData(me.id, true); }
          console.log('[mydata] member ' + me.id + ' kept the file of an import, sealed: ' + kept.bytes + ' bytes');
          return json(res, 200, { ok: true, bytes: kept.bytes });
        } catch (e) { if (e instanceof media.Refuse) return json(res, e.status, { ok: false, error: e.say }); if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
      }
      if (req.method === 'POST' && url === '/api/knowledgesources') {                // Knowledge Sources: a document's parts, read in the member's own browser; a web address to read; one read again or removed. A larger body than most
        if (!/application\/json/.test(req.headers['content-type'] || '')) { req.resume(); return json(res, 415, { error: Sx('SaySendJSON175d', "Send JSON") }); }
        if (!me || me.viaKey || me.viaLoop) { req.resume(); return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") }); }
        if (req.headers['sec-fetch-site'] === 'cross-site') { req.resume(); return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") }); }
        const body = await readJson(req, knowledge.MOST.body);
        try { res.setHeader('cache-control', 'no-store'); const done = await knowledge.act(site, me, body); if (done.ok && body.do !== 'read') { beat.at = 0; menuCount.forget(me); } return json(res, 200, done); }
        catch (e) { if (e instanceof manage.Refuse) return json(res, 403, { ok: false, error: e.message }); if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
      }
      if (req.method === 'POST' && url === '/api/mydata/bring') {                     // My Data: a few conversations of an import, read in the member's own browser and written here. A larger body than most
        if (!/application\/json/.test(req.headers['content-type'] || '')) { req.resume(); return json(res, 415, { error: Sx('SaySendJSON175d', "Send JSON") }); }
        if (!me || me.viaKey || me.viaLoop) { req.resume(); return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") }); }
        const body = await readJson(req, myData.MOST.body);
        try { res.setHeader('cache-control', 'no-store'); return json(res, 200, await myData.bring(site, me, body)); } catch (e) { if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
      }
      if (req.method === 'POST' && url.startsWith('/api/pms/hook/')) {              // a call from a PMS (Guesty's webhooks): its own address for one connection, signed with that address's key. Nobody is signed in
        applayer.enter(await appDir.find('PMSImporter').catch(() => 0));      // what a connection's app sends in is the doing of Connectors
        let raw = ''; try { raw = await readRaw(req); } catch (e) { return json(res, e.status || 400, { ok: false }); }
        let status = 500; try { status = await pms.hook(url.slice('/api/pms/hook/'.length), req.headers, raw); } catch (e) { console.error('[pms] a call was not taken: ' + quiet(e)); }
        return json(res, status, { ok: status === 200 });
      }
      if (req.method === 'POST' && url.startsWith('/api/msg/hook/')) {              // a call from a messaging service (Twilio, Meta for WhatsApp): its own address for one connection, signed by the service. Nobody is signed in
        applayer.enter(await appDir.find('PMSImporter').catch(() => 0));      // a text or a call that comes in through a connection: Connectors' doing too
        let raw = ''; try { raw = await readRaw(req); } catch (e) { res.writeHead(e.status || 400, { 'cache-control': 'no-store' }); return res.end(); }
        const [token, part = ''] = url.slice('/api/msg/hook/'.length).split('/');
        let out = { status: 500, type: 'text/plain; charset=utf-8', body: '' };
        try { out = await messaging.hooked(token, part, 'POST', req.headers, raw, {}); } catch (e) { console.error('[msg] a call was not taken: ' + quiet(e)); }
        res.writeHead(out.status, { 'content-type': out.type, 'cache-control': 'no-store' }); return res.end(out.body);
      }
      if (req.method === 'POST') {
        if (!/application\/json/.test(req.headers['content-type'] || '')) return json(res, 415, { error: Sx('SaySendJSON175d', "Send JSON") });
        const body = await readJson(req), from = callerOf(req);
        if (url === '/api/logout') { res.setHeader('set-cookie', ['mench_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0', BACK_GONE]); return json(res, 200, { ok: true }); }
        if (url === '/api/preview' || url === '/api/posts') {                         // writing: what a text would publish, and publishing it
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInToPost', "Sign in to post") });
          try {
            const edit = /^\d{1,18}$/.test(String(body.edit || '')) ? String(body.edit) : null;
            if (url === '/api/posts') { const no = await paypalRefused(site, body.text); if (no) return json(res, 400, { ok: false, error: no }); }      // a new post and an edit alike (Shervin, 13 December, 11:36 pm)
            if (url === '/api/preview') {
              const pv = await pub.preview(q, body.text, me, edit), files = await filesAmong(pv.refs.filter(x => x.sign === '@' && x.id).map(x => Number(x.id)));
              for (const x of pv.refs) { const f = x.sign === '@' && x.id ? files.get(Number(x.id)) : null; if (f) x.file = { url: f.url, kind: f.kind }; }      // a reference to a photo or a video: shown as one
              return json(res, 200, { ok: true, ...pv });
            }
            if (!mayPost(me.id)) return json(res, 429, { ok: false, error: Sx('SayThatIsALotOfPostsInOneHourTryAgainALittleLat5mlr', "That is a lot of posts in one hour. Try again a little later") });
            if (await isFresh(me)) {                                                 // a new account: fewer posts an hour, and fewer people named in each, written or edited
              if (namesIn(String(body.text || '')).size > 5) return json(res, 400, { ok: false, error: Sx('SayANewAccountNamesFiveUsersInAPostAtMostForIts3ixa', "A new account names five users in a post at most, for its first {} days", FRESH_DAYS) });
              if (!edit && !mayFresh(me.id, 'post', 8)) return json(res, 429, { ok: false, error: Sx('SayANewAccountPosts8TimesAnHourAtMostForItsFirs3mo0', "A new account posts 8 times an hour at most, for its first {} days. Try again a little later", FRESH_DAYS) });
            }
            await social.guard(me, body.text);                                       // nobody replies to, or references, the posts of someone who blocked them
            await loopCheck(me, body.text, !!edit);                                  // a loop says when it runs
            const options = Array.isArray(body.options) ? body.options.slice(0, 12).map(String) : undefined;
            // a reply that does not say who reads it is read by whoever may read the note it answers (readers.js), unless its writer made it public
            const kept = edit || body.public === true ? [] : await readers.due(body.text, me);
            const done = await pub.publish(pool, q, { site, me, text: kept.length ? String(body.text).replace(/\s+$/, '') + '\n' + kept.map(x => x.line).join('\n') : body.text, hashtag: body.hashtag, edit, options, multi: !!body.multi });
            if (kept.length) done.kept = kept.map(x => x.name);
            beat.at = 0;                                                             // the server's own write: read the pulse again for the very next answer
            console.log('[post] member ' + me.id + ' ' + (edit ? 'changed' : 'published') + ' #' + done.hashtag + ' in ' + done.chains + ' chains');
            // an AI app or agent the post references answers it, whether the post is new or edited (Shervin, 13 December, 11:36 pm:
            // "make sure that everything works consistently whether in creation or in editing"); an edit asks only the ones it
            // added (done.added), so a reference already there is not asked again
            // Send Preview: the posts of their context its writer left out for this one post, written before any AI is asked (sendpreview.js)
            if (Array.isArray(body.without) && body.without.length && !me.viaKey) { try { await ai.leaveOut(site, me, done, body.without); } catch (e) { console.error('[sendpreview] ' + quiet(e)); } }
            if (!edit || (done.added && (done.added.users.length || done.added.posts.length))) { try { done.asks = await ai.wake(site, me, done); if (done.asks.batched && done.asks.batched.length) done.batched = done.asks.batched; if (done.asks.stopped) done.stopped = done.asks.stopped; if (done.asks.held && done.asks.held.length) done.held = done.asks.held; } catch (e) { console.error('[ai] ' + quiet(e)); } }      // an AI app the author is connected to, referenced in the post, answers it; the reader does not wait
            return json(res, 200, { ok: true, ...done });
          } catch (e) {
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/messages') {                                               // a direct or group message: a post limited to the members of its chat
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          if (!mayMessage(me.id)) return json(res, 429, { ok: false, error: Sx('SayThatIsALotOfMessagesInOneHourTryAgainALittle403v', "That is a lot of messages in one hour. Try again a little later") });
          if (await isFresh(me) && !mayFresh(me.id, 'message', 12)) return json(res, 429, { ok: false, error: Sx('SayANewAccountSends12MessagesAnHourAtMostForIts8yy1', "A new account sends 12 messages an hour at most, for its first {} days. Try again a little later", FRESH_DAYS) });
          try {
            const done = await api.sendMessage(site, me, body);
            beat.at = 0;
            console.log('[message] member ' + me.id + ' sent #' + done.hashtag + ' in ' + done.chains + ' chains' + (done.limited ? ', limited' : ''));
            try { done.asks = await ai.wake(site, me, done); } catch (e) { console.error('[ai] ' + quiet(e)); }      // an AI a member of the chat is connected to, referenced in it, answers in the chat
            return json(res, 200, { ok: true, ...done });
          } catch (e) {
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/ai/read' || url === '/api/ai/things') {      // a post read before it is published, on its writer's own key: what it names; and what they chose of it, each a user to reference
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { const done = url === '/api/ai/read' ? await ai.readDraft(site, me, body) : await ai.draftThings(site, me, body); if (done.made) beat.at = 0; return json(res, 200, done); }
          catch (e) {
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            console.error('[ai] a draft was not read: ' + quiet(e)); return json(res, 200, { ok: true, none: 'error', things: [], posts: [] });
          }
        }
        if (url === '/api/ai/translate') {                                            // a post put into another language by the member's own AI
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { const done = await ai.translate(site, me, body); beat.at = 0; return json(res, 200, done); }
          catch (e) {
            if (e instanceof ai.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            console.error('[ai] ' + quiet(e)); return json(res, 500, { ok: false, error: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") });
          }
        }
        if (url === '/api/inbox/done') {                                                  // a conversation a connection brought in is done, or pending again: said by a person signed in, never through a key
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { const done = await inbox.mark(site, me, body); if (done.changed) menuCount.forget(me); return json(res, 200, done); }      // the left menu's number for Messages counts the pending ones
          catch (e) { if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); console.error('[inbox] ' + quiet(e)); return json(res, 500, { ok: false, error: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") }); }
        }
        if (url === '/api/inbox/act' || url === '/api/inbox/summary' || url === '/api/inbox/translate' || url === '/api/inbox/primary') {      // Messages (Shervin, 14 December 2026, 5:40 pm): read, priority, star, snooze, assign; a summary or a translation made with the member's own AI app; their primary language
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try {
            const done = url === '/api/inbox/act' ? await inbox.act(site, me, body) : url === '/api/inbox/summary' ? await inbox.summarize(site, me, body) : url === '/api/inbox/translate' ? await inbox.translate(site, me, body) : await inbox.setPrimary(site, me, body);
            if (done.changed) menuCount.forget(me);
            return json(res, 200, done);
          } catch (e) {
            if (e instanceof pub.Say || (ai.Refuse && e instanceof ai.Refuse)) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/msg/send' || url === '/api/msg/call' || url === '/api/msg/line') {      // a thread answered, a call placed, a number switched over or back: by a person signed in, never through a key
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { const done = url === '/api/msg/send' ? await messaging.send(site, me, body) : url === '/api/msg/call' ? await messaging.call(site, me, body) : await messaging.line(site, me, body);
            if (url === '/api/msg/send' && done && done.ok && body.thread) inbox.act(site, me, { thread: body.thread, do: 'read' }).catch(() => {});      // answered here: read
            return json(res, 200, done); }
          catch (e) {
            if (e instanceof messaging.Refuse || e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            console.error('[msg] ' + quiet(e)); return json(res, 500, { ok: false, error: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") });
          }
        }
        if (url === '/api/pms/serve') {      // an administrator sets the site they are on to use a connection for its own texts, email and files, or takes that back (apps/3900164.siteuses.js)
          if (!me || me.viaKey) return json(res, me ? 403 : 401, { ok: false, error: me ? Sx('SayWhichConnectionASiteUsesIsSetByAPersonSigned08eq', "Which connection a site uses is set by a person signed in on the site, never through a key") : Sx('SaySignInFirst', "Sign in first") });
          try {
            const done = await uses.set(site, me, { connection: body.connection, on: body.on !== false, from: body.from });
            awsHeld.clear(); textsFrom.clear(); await readFileStore('as an administrator said').catch(() => {});
            return json(res, 200, done);
          } catch (e) {
            if (e instanceof uses.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof uses.Say) return json(res, 400, { ok: false, error: e.message });
            console.error('[uses] ' + quiet(e)); return json(res, 500, { ok: false, error: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") });
          }
        }
        if (url === '/api/pms/act') {      // a member approves or declines what an AI app proposed through one of their connections: only a person signed in on the site, never a key or an agent
          if (!me || me.viaKey) return json(res, me ? 403 : 401, { ok: false, error: me ? Sx('SayAProposalIsApprovedByAPersonSignedInOnTheSit5ddv', "A proposal is approved by a person signed in on the site, never through a key") : Sx('SaySignInFirst', "Sign in first") });
          try { const done = await acts.decide(me, { post: Number(body.post), n: Number(body.n), approve: body.approve === true }); beat.at = 0; return json(res, 200, done); }
          catch (e) {
            if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            console.error('[acts] ' + quiet(e)); return json(res, 500, { ok: false, error: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") });
          }
        }
        if (url === '/api/pms/connect' || url === '/api/pms/preview' || url === '/api/pms/remove' || url === '/api/pms/import' || url === '/api/pms/stop' || url === '/api/pms/update' || url === '/api/pms/schedule' || url === '/api/pms/company' || url === '/api/pms/settings' || url === '/api/pms/live' || url === '/api/pms/signin' || url === '/api/pms/permit' || url === '/api/pms/mapcustom' || url === '/api/pms/customaudit') {      // a member's connection to a PMS: its pair tried and kept, what it holds counted, brought in, the connection removed
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { return json(res, 200, url === '/api/pms/connect' ? await pms.connect(site, me, { ...body, origin: cameAt(req) })      // (the address an app's maker sends the member back to is this site's own, never one the page names)
            : url === '/api/pms/signin' ? await pms.signin(site, me, { ...body, origin: cameAt(req) })
            : url === '/api/pms/preview' ? await pms.preview(site, me, body) : url === '/api/pms/import' ? await pms.importNow(site, me, body)
            : url === '/api/pms/stop' ? await pms.stop(site, me, body) : url === '/api/pms/update' ? await pms.update(site, me, body) : url === '/api/pms/schedule' ? await pms.schedule(site, me, body) : url === '/api/pms/company' ? await pms.setCompany(site, me, body)
            : url === '/api/pms/customaudit' ? await pms.auditCustom(site, me, body.listing, true)      // one listing read again from its PMS where the two differ (15 December 2026)
            : url === '/api/pms/mapcustom' ? await pms.mapCustom(site, me, body)      // a custom field mapped to another user, and its values moved with it (14 December 2026)
            : url === '/api/pms/permit' ? await pms.permit(site, me, body)      // what a connection does with each kind its app holds: none, read, or read and write (Shervin, 9 December)
            : url === '/api/pms/live' ? await pms.live(site, me, body)      // the PMS calls when something changes there: switched on and off by the connection's member
            : url === '/api/pms/settings' ? await pms.settings(site, me, body)      // a pricing tool's settings for one listing: asked for, shown old beside new, and sent once an administrator confirms
            : (await messaging.leaving(site, me, body.connection), await pms.remove(site, me, body))); }      // (a number still answered on Mench is given back first)
          catch (e) {
            if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            console.error('[pms] ' + quiet(e)); return json(res, 500, { ok: false, error: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") });
          }
        }
        if (url === '/api/ai/share') {      // a member shares a connection of theirs with a workspace, or stops: signed in on the site, never through a key
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { const done = await ai.share(site, me, body); beat.at = 0; return json(res, 200, done); }
          catch (e) {
            if (e instanceof ai.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            console.error('[ai] ' + quiet(e)); return json(res, 500, { ok: false, error: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") });
          }
        }
        if (url === '/api/ai/hashtag') {      // a hashtag the member's own AI suggests for the post about to be published, where their AI feature for it is on (ai.js, tagDraft)
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { return json(res, 200, await ai.tagDraft(site, me, body)); }
          catch (e) { console.error('[ai] a hashtag for a draft: ' + quiet(e)); return json(res, 200, { ok: true, none: 'answer' }); }      // the post is named from its title all the same
        }
        if (url === '/api/ai/feature') {      // AI Settings: a member's choice for one AI feature: who does it for them, or nobody (apps/3895805.js)
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { const done = await ai.setFeature(site, me, body); beat.at = 0; if (done.chains) console.log('[ai] member ' + me.id + ' chose who does @' + done.feature + ' for them');
            if (done.chains && /^genieguestreplies$/i.test(done.feature)) jobs.turn('JobGenieCatchUp').catch(e => console.error('[genie] the messages nobody read were not looked for: ' + quiet(e)));      // reading was turned on: what waits since yesterday is read now
            return json(res, 200, done); }
          catch (e) {
            if (e instanceof ai.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            console.error('[ai] ' + quiet(e)); return json(res, 500, { ok: false, error: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") });
          }
        }
        if (url === '/api/ai/limit') {      // AI Settings: a member's limit on one AI app or one model, set, changed or taken off (@AIAppBudget, @AIModelBudget)
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { const done = await ai.setLimit(site, me, body); beat.at = 0; if (done.chains) console.log('[ai] member ' + me.id + ' set their limit on @' + done.to + ' to ' + (done.value ? 'US$' + done.value : 'none')); return json(res, 200, done); }
          catch (e) {
            if (e instanceof ai.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            console.error('[ai] ' + quiet(e)); return json(res, 500, { ok: false, error: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") });
          }
        }
        if (url === '/api/ai/best') {      // the answer its asker picks as the best of those their post was given (@BestAnswer)
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { const done = await ai.pickBest(site, me, body); beat.at = 0; return json(res, 200, done); }
          catch (e) {
            if (e instanceof ai.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            console.error('[ai] ' + quiet(e)); return json(res, 500, { ok: false, error: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") });
          }
        }
        if (url === '/api/packs/copy') {      // a pack copied (brief.js): each post it bundles written again as this member's own, joined to its original with a Post Copy link, then the pack itself leading to the copies
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try {
            const t = (await pub.types(q)).byId.get(32247), mark = t && t.sign === '#' ? t.prefix + t.sign : '';
            if (!mark) return json(res, 400, { ok: false, error: Sx('SayThisLedgerHasNoLinkForACopyOfAPostSoAPackCan2op9', "This ledger has no link for a copy of a post, so a pack cannot be copied here") });
            const plan = await ai.brief.packCopy(me, body.post, mark);
            if (!plan) return json(res, 404, { ok: false, error: Sx('SayThatPackDoesNotExistOrIsNotOpenToYou6yn7', "That pack does not exist, or is not open to you") });
            if (plan.of.mine) return json(res, 400, { ok: false, error: Sx('SayThatPackIsYoursAlready', "That pack is yours already") });
            if (!plan.of.items.length) return json(res, 400, { ok: false, error: Sx('SayThatPackLeadsToNoInstructionsSkillsMemoriesO4ebm', "That pack leads to no instructions, skills, memories or documents you can read") });
            if (!mayPost(me.id)) return json(res, 429, { ok: false, error: Sx('SayThatIsALotOfPostsInOneHourTryAgainALittleLat5mlr', "That is a lot of posts in one hour. Try again a little later") });
            const tags = new Map(), wrote = [];
            for (const x of plan.posts) {
              await social.guard(me, x.text);
              const done = await pub.publish(pool, q, { site, me, text: x.text });
              tags.set(x.of, done.hashtag); wrote.push(done.hashtag);
            }
            // the pack itself, once: a copy this member made of it before is kept, and leads on to the new copies as well
            const [had] = await q(`SELECT p.id, p.hashtag FROM mench.links c JOIN mench.posts p ON p.id = c.post_in WHERE c.type = 32247 AND c.post_out = $1 AND p.creator = $2 AND c.user_in IS NULL AND c.user_out IS NULL ORDER BY c.id LIMIT 1`, [plan.of.id, me.id]);
            const text = plan.packText(tags);
            await social.guard(me, text);
            const mine = await pub.publish(pool, q, had ? { site, me, text, edit: String(had.id) } : { site, me, text });
            beat.at = 0; console.log('[post] member ' + me.id + ' copied the pack #' + plan.of.post + ' as #' + mine.hashtag + ': ' + wrote.length + ' posts written, ' + plan.kept.length + ' theirs already');
            return json(res, 200, { ok: true, hashtag: mine.hashtag, wrote: wrote.length, kept: plan.kept.length });
          } catch (e) {
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            console.error('[ai] ' + quiet(e)); return json(res, 500, { ok: false, error: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") });
          }
        }
        if (url === '/api/skills/import') {      // a SKILL.md somebody brings (brief.js): written as a post of theirs that mentions @AISkills, as if they had typed it
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try {
            const text = await ai.brief.skillPost(me, body.md, body.private === true);
            if (!text) return json(res, 400, { ok: false, error: Sx('SayThatDoesNotReadAsASKILLMdItNeedsANameInItsHe70cl', "That does not read as a SKILL.md: it needs a name, in its head or as its first heading") });
            if (!mayPost(me.id)) return json(res, 429, { ok: false, error: Sx('SayThatIsALotOfPostsInOneHourTryAgainALittleLat5mlr', "That is a lot of posts in one hour. Try again a little later") });
            await social.guard(me, text);
            const done = await pub.publish(pool, q, { site, me, text });
            beat.at = 0; console.log('[post] member ' + me.id + ' brought in the skill #' + done.hashtag);
            return json(res, 200, { ok: true, hashtag: done.hashtag, id: done.id });
          } catch (e) {
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            console.error('[ai] ' + quiet(e)); return json(res, 500, { ok: false, error: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") });
          }
        }
        if (url === '/api/ai/connect' || url === '/api/ai/model' || url === '/api/ai/disconnect') {      // a member's connection to an AI app: made with a key, given another, its model changed, removed
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try {
            const done = url === '/api/ai/connect' ? await ai.connect(site, me, body) : url === '/api/ai/model' ? await ai.setModel(site, me, body) : await ai.disconnect(site, me, body);
            beat.at = 0; return json(res, 200, done);
          } catch (e) {
            if (e instanceof ai.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            console.error('[ai] ' + quiet(e)); return json(res, 500, { ok: false, error: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") });
          }
        }
        if (url === '/api/naming') {                                                  // a hashtag for the post about to be published, made from its title
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          const named = await api.naming(site, body, me);
          // `by`: the AI app of theirs that will suggest a hashtag next, where their AI feature for it is on (the page asks /api/ai/hashtag)
          const by = named.hashtag && !named.limited ? await ai.tagger(me).catch(() => null) : null;
          return json(res, 200, { ok: true, ...named, ...(by ? { by } : {}) });
        }
        if (url === '/api/shown') {                                                   // suggestions of who to follow were listed to a member: written as List User
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          return json(res, 200, await social.listed(site, me, body));
        }
        if (url === '/api/agreements/remove') {                                       // a signature taken back, by the post's author, one of its administrators or the member who signed: voided
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { const done = await agreements.remove(site, me, body.id); beat.at = 0; return json(res, 200, done); }
          catch (e) { if (e instanceof agreements.Refuse) return json(res, 403, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/drive/remove') {                                            // a shortcut taken out of the member's Drive: their own link is voided
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { const done = await drive.remove(site, me, body.id); beat.at = 0; return json(res, 200, done); }
          catch (e) { if (e instanceof drive.Refuse) return json(res, 403, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/seen') {                                                    // a member opened a profile or a post: written as View User or View Post
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          // `load` (Shervin, 12 December): the page or the window arrived, which is a view of its app every time (View App).
          // What it opened on is a view by the rule of a visit, as before; each chain says the app in hand, the one it was seen in.
          const done = body.user || body.post || !body.load ? await social.seen(site, me, body) : { ok: true, chains: 0 };
          // a post opened as a sheet, a document or a presentation is kept in the member's Drive, and shows that shortcut under it from then on (apps/5990204.js).
          // Written through that app, and on its own: a view that cannot be written never keeps it from being remembered.
          if (body.load && body.post && drive.OPENS.includes(String(body.app || '').toLowerCase())) { const via = await appDir.find(body.app).catch(() => 0);
            done.chains += (await applayer.as(via || applayer.now(), () => drive.opened(site, me, body.post, String(body.app).toLowerCase())).catch(e => { console.error('[drive] a shortcut was not written: ' + quiet(e)); return { chains: 0 }; })).chains; }
          if (body.load) { const app = (await appDir.find(body.app).catch(() => 0)) || applayer.now(); if (app) done.chains += (await applayer.as(app, () => social.loaded(site, me, app))).chains; }
          if (done.chains) beat.at = 0;
          return json(res, 200, done);
        }
        if (url === '/api/website') {                                                 // proving a website is the member's own
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { return json(res, 200, await website(site, me, body)); }
          catch (e) { if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/allmodels/key' || url === '/api/allmodels/read') {           // the index's sources: an administrator connects Artificial Analysis, or has them read again now
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try {
            if (url === '/api/allmodels/key') { const done = await models.connect(site, me, body); if (done.ok && !body.remove) models.collect(site, me).catch(e => console.error('[models] ' + quiet(e))); beat.at = 0; return json(res, 200, done); }
            if (!me.admin) return json(res, 403, { ok: false, error: Sx('SayOnlyAnAdministratorHasTheSourcesReadAgain', "Only an administrator has the sources read again") });
            if (Date.now() - (models.readAt || 0) < 600000) return json(res, 400, { ok: false, error: Sx('SayTheyWereReadLessThanTenMinutesAgoTryAgainALi37kl', "They were read less than ten minutes ago. Try again a little later") });
            models.readAt = Date.now(); const done = await models.collect(site, me); beat.at = 0; return json(res, 200, { ok: !done.error, ...done });
          } catch (e) {
            if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/calendar/settings') {                                         // Calendar: a member's choice for one of its settings (apps/44349.js; Shervin, 14 December 2026, 4:55 pm)
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { return json(res, 200, await calendar.choose(site, me, body)); }
          catch (e) { return json(res, 400, { ok: false, error: e.message }); }
        }
        if (url === '/api/tasks/checkoutsync') {                                       // the checkout cleaning tasks synced now, by hand, as the member (checkout.js); `loop`: one of theirs that the tasks answer; `dry`: what it would do
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          // by the writer's authority (Shervin, 12 December, 1:46 pm: "everything needs to be restricted to the SuperpowerOfIdeation unless stated otherwise")
          if (!(await holds(me.id, 'SuperpowerOfIdeation').catch(() => false))) return json(res, 403, { ok: false, error: Sx('SayTheCheckoutCleaningSyncIsForMembersWhoHoldTh01z5', "The checkout cleaning sync is for members who hold the superpower of Ideation") });
          try {
            const tag = String(body.loop || '').replace(/^#/, '');
            if (tag && !(await q(`SELECT 1 FROM mench.posts WHERE lower(hashtag) = lower($1) AND creator = $2`, [tag, me.id])).length) return json(res, 403, { ok: false, error: Sx('SayOnlyALoopOfYourOwn', "Only a loop of your own") });
            return json(res, 200, await checkout.sync(site, me, { dry: body.dry === true, loop: tag, days: body.days }));
          } catch (e) { if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/genieai') {                                                   // Genie AI: a turn of its chat, an answer sent or set aside, a project's switch (apps/7704294.js; Shervin, 16 December 2026, 1:44 am)
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { const done = await genie.act(site, me, body); beat.at = 0; menuCount.forget(me); return json(res, 200, done); }
          catch (e) {
            if (e instanceof pms.Refuse || e instanceof ai.Refuse || e instanceof messaging.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/skills') {                                                    // Skills: one skill, written as the member, kept to its project (apps/7704290.js; Shervin, 16 December 2026, 1:44 am)
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { const done = await skills.add(site, me, body); beat.at = 0; menuCount.forget(me); return json(res, 200, done); }
          catch (e) {
            if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/homeissues') {                                                // Issues: one written down, or where one stands (issues.js; Shervin, 22 December 2026, 1:18 pm)
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { const done = await issues.act(site, me, body); beat.at = 0; menuCount.forget(me); return json(res, 200, done); }
          catch (e) {
            if (e instanceof tasks.Refuse || e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/unassign') {                                                  // Unassign: the check, run by hand (apps/7703989.js; Shervin, 16 December 2026, 1:48 am)
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { const done = await unassign.act(site, me, body); beat.at = 0; menuCount.forget(me); return json(res, 200, done); }
          catch (e) {
            if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/domains/make' || url === '/api/domains/check' || url === '/api/domains/close') {      // Domains: a member's own site under their own domain (apps/7763693.js; Shervin, 22 December 2026, 1:30 pm)
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { const verb = url.slice(13); if (verb === 'check' && !mayLook('domain:' + me.id)) throw new pub.Say(Sx('SayTooManySearchesTryAgainInAMinute97oz', "Too many searches. Try again in a minute"));
            const done = verb === 'check' ? await domains.check(me, body) : await domains[verb](site, me, body); beat.at = 0; menuCount.forget(me); return json(res, 200, done); }
          catch (e) { if (e instanceof domains.Refuse) return json(res, 403, { ok: false, error: e.message }); if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/supplyorders') {                                              // Supply Orders: one order, written as the member (apps/7703601.js; Shervin, 16 December 2026, 12:56 am)
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { const done = await supplyOrders.add(site, me, body); beat.at = 0; menuCount.forget(me); return json(res, 200, done); }
          catch (e) {
            if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/contextserver/remember') {                                    // Context Server: one memory sent back by an app outside Mench, through a key that may write (apps/7694841.js)
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { const done = await ctxServer.remember(site, me, body); beat.at = 0; menuCount.forget(me); return json(res, 200, done); }
          catch (e) { if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/contextserver') {                                             // Context Server: a kind turned on or off, what would be given for some words, the member's instructions and skills as a file. Only by the member signed in on the site
          if (!me || me.viaKey || me.viaLoop) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { const done = await ctxServer.act(site, me, body, whereOf(req)); if (done.ok && body.do === 'set') { beat.at = 0; menuCount.forget(me); } return json(res, 200, done); }
          catch (e) { if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/shareresults') {                                              // Share Results: what would be shared, a copy shared with whom its member chooses, one taken back (apps/7694844.js)
          if (!me || me.viaKey || me.viaLoop) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { const done = await shareApp.act(site, me, body); if (done.ok && body.do !== 'read') { beat.at = 0; menuCount.forget(me); } return json(res, 200, done); }
          catch (e) { if (e instanceof manage.Refuse) return json(res, 403, { ok: false, error: e.message }); if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/context') {                                                   // Context: a user's context switched on or off for the member's AIs, a post of theirs rewritten by their model, a new version kept (apps/7723776.js)
          if (!me || me.viaKey || me.viaLoop) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { const done = await contextApp.act(site, me, body); if (done.ok && (body.do === 'make' || done.chains)) beat.at = 0; return json(res, 200, done); }
          catch (e) { if (e instanceof ai.Refuse) return json(res, 403, { ok: false, error: e.message }); if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/aiedit') {                                                    // AI Edit: the window as it opens, and a new version asked of the member's own model (aiedit.js); the reply itself is published through /api/posts
          if (!me || me.viaKey || me.viaLoop) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { const done = await aiEdit.act(site, me, body); if (done.ok && body.do === 'make') beat.at = 0; return json(res, 200, done); }
          catch (e) { if (e instanceof ai.Refuse) return json(res, 403, { ok: false, error: e.message }); if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/distill') {                                                   // Distill: what would be read, a distillation asked of the member's own model, the pieces they tick kept, one taken off their list (apps/7694817.js)
          if (!me || me.viaKey || me.viaLoop) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { const done = await distillApp.act(site, me, body); if (done.ok && body.do !== 'read') { beat.at = 0; menuCount.forget(me); } return json(res, 200, done); }
          catch (e) { if (e instanceof ai.Refuse) return json(res, 403, { ok: false, error: e.message }); if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/customagents') {                                              // Custom Agents: a member makes an agent, chooses its model, turns its notebook on or rewrites it, removes it (apps/7694826.js)
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { const done = await ai.agents.act(site, me, body); beat.at = 0; return json(res, 200, done); }
          catch (e) { if (e instanceof ai.Refuse) return json(res, 403, { ok: false, error: e.message }); if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/contexthub') {                                                // Context Hub: a member switches one post of context off, or on again (apps/7694814.js; Shervin, 15 December 2026)
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { return json(res, 200, body && body.keep ? await ai.hub.keep(site, me, body.keep) : body && body.until ? await ai.hub.until(site, me, body) : body && body.add ? await ai.hub.add(site, me, { post: body.post, do: body.add, on: body.on }) : body && body.thread ? await ai.hub.threadSet(site, me, body) : await ai.hub.set(site, me, body)); }      // (with `add`: what can be done to make a post context, or a pin written; apps/7694814.js)
               // (with `thread`: their own words for a conversation's memory, or the posts pinned to it)
          catch (e) { if (e instanceof ai.Refuse) return json(res, 403, { ok: false, error: e.message }); if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/sendpreview') {                                               // Send Preview: what a draft would be answered with, before it is published (sendpreview.js; Shervin, 18 December 2026). No model is asked and nothing is written
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { return json(res, 200, await ai.previewDraft(site, me, { text: body && body.text, without: body && body.without })); }
          catch (e) { if (e instanceof ai.Refuse) return json(res, 403, { ok: false, error: e.message }); if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/duplicatecontacts') {                                         // Duplicate Contacts: the users an administrator chose are merged or set apart (apps/7704966.js; Shervin, 16 December 2026, 4:07 am)
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { return json(res, 200, await dupes.submit(site, me, body)); }
          catch (e) {
            if (e instanceof manage.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
          finally { beat.at = 0; profileCounts.clear(); pub.forget(); report.memo.clear(); menuCount.forget(me); }      // whatever was written before it stopped is read afresh, as after any merge
        }
        if (url === '/api/payroll') {                                                   // Payroll: its settings, a person's rate and rent, a period added, an expense or an adjustment (apps/7687070.js; Shervin, 14 December 2026, 4:37 pm)
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          // a reimbursement a member adds is theirs to add, whoever runs the project (apps/7687070.reimburse.js; until 16 December 2026, 4:29 am the app Expenses)
          try { const done = body && body.do === 'reimburse' ? await payroll.reimburse(site, me, body) : await payroll.act(site, me, body); beat.at = 0; payroll.forget(me); menuCount.forget(me); return json(res, 200, done); }
          catch (e) {
            if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/teams') {                                                 // Workspaces: switch, make one, ask to join, let in, share a connection or take it back
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          // a team user added to a project or taken out of it is Payroll's (apps/7687070.js), as the team is who a payroll pays
          try { return json(res, 200, body.do === 'team' ? await payroll.act(site, me, { do: 'team', project: body.workspace, person: body.person, on: body.on, confirmed: body.confirmed }) : await pms.workspaceDo(site, me, body)); }
          catch (e) {
            if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url.startsWith('/api/geniebilling/')) {                                     // Genie Billing: a card added, ordered or removed, an invoice paid, an administrator's switch
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          const host = String(req.headers.host || '').toLowerCase().replace(/[^a-z0-9.:-]/g, '').slice(0, 80) || 'mench.com', origin = (/^(localhost|127\.)/.test(host) ? 'http://' : 'https://') + host, what = url.slice(18);
          try {
            return json(res, 200, what === 'card/start' ? await genieBilling.cardStart(site, me, body, origin) : what === 'card/done' ? await genieBilling.cardDone(site, me, body) : what === 'card' ? await genieBilling.card(site, me, body)
              : what === 'pay' ? await genieBilling.pay(site, me, body) : what === 'admin' ? await genieBilling.admin(site, me, body) : { ok: false, error: Sx('SayThereIsNothingAtThatAddress', "There is nothing at that address") });
          } catch (e) {
            if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            if (e && e.kind) return json(res, 400, { ok: false, error: String(e.message || '').slice(0, 300) });      // what Stripe said, in its own words
            throw e;
          }
        }
        if (url === '/api/channels/read' || url === '/api/channels/task') {            // Ratings: read what lies behind them (a run on the member's own AI key), and what is done with a task it suggested
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { return json(res, 200, url === '/api/channels/task' ? await ratingsRead.task(site, me, body) : { ok: true, reading: body.stop ? ratingsRead.stop(me) : await ratingsRead.start(site, me, { most: body.most }) }); }
          catch (e) {
            if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/people/genie') {                                             // Genie on or off for team users, home owners and vendors (portfolio.js; Shervin, 13 December, 7:38 pm): by a member signed in on the site, never through a key
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { const done = await portfolio.setPeopleGenie(site, me, body); if (done.chains) beat.at = 0; return json(res, 200, done); }
          catch (e) {
            if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/licenses') {                                                 // Licenses: a license changed where its PMS takes the change, or every license synchronized with the PMS (portfolio.js setLicense, syncLicenses; Shervin, 14 December 2026, 2:29 am): by a member signed in on the site
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { const done = body.do === 'sync' ? await portfolio.syncLicenses(site, me) : await portfolio.setLicense(site, me, body); if (done.changed || (done.started && done.started.length)) { beat.at = 0; menuCount.forget(me); } return json(res, 200, done); }
          catch (e) {
            if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/listingchannels') {                                          // Channels: a channel activated for the project, or a cell set N/A or counted (portfolio.js setChannels; Shervin, 13 December 2026, 10:37 pm): by a member signed in on the site, never through a key
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { const done = await portfolio.setChannels(site, me, body); if (done.changed) { beat.at = 0; menuCount.forget(me); } return json(res, 200, done); }
          catch (e) {
            if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/listings/genie') {                                           // Genie on or off for listings (portfolio.js): by a member signed in on the site, never through a key
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { const done = await portfolio.setGenie(site, me, body); if (done.chains) beat.at = 0; return json(res, 200, done); }
          catch (e) {
            if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/background/run' || url === '/api/background/pause') {      // a background job run once now, paused or set going again, by an administrator (apps/6172865.js)
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { return json(res, 200, await backgroundDo(site, me, body, url.endsWith('/run') ? 'run' : 'pause')); }
          catch (e) { if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/loops/run') {                                               // a loop run once now, by its writer
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { return json(res, 200, await loopNow(me, body)); }
          catch (e) { if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/loops/pause') {                                             // a loop paused, or set going again, by its writer
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { return json(res, 200, await loopPause(site, me, body)); }
          catch (e) { if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/drafts') {                                                  // keeping a post for later, setting its time, or taking a draft back
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { return json(res, 200, await draftSave(site, me, body)); }
          catch (e) { if (e instanceof pub.Say || (e && e.name === 'Say')) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/react') {                                                   // an emoji on a message of a chat
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { return json(res, 200, await api.react(site, me, body)); }
          catch (e) { if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/menuwidth') {                                               // how wide the member keeps a second menu, kept on their profile
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { return json(res, 200, await widthSave(site, me, body)); }
          catch (e) { if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/newnote') {      // who reads the note being written, chosen: where the member's next new note starts, on every device (apps/44403.js)
          try { return json(res, 200, await newNote.choose(site, me, body.who)); }
          catch (e) { if (e instanceof social.Refuse) return json(res, 403, { ok: false, error: e.message }); if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/act' || url === '/api/report') {                            // one press: like, save, follow, subscribe, mute, block; and a report
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try {
            const done = url === '/api/act' ? await social.act(site, me, body) : await social.report(site, me, body);
            beat.at = 0;
            return json(res, 200, done);
          } catch (e) {
            if (e instanceof social.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/fork/make') {                                              // a fork inside this database, under a postfix (apps/5705313.js): an administrator's, signed in on the site
          if (!me || me.viaKey || me.viaLoop) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          if (!isAdmin(me)) return json(res, 403, { ok: false, error: Sx('SayAForkInsideThisDatabaseIsMadeByAnAdministrat1h0e', "A fork inside this database is made by an administrator") });
          const made = await forkOf().inside({ postfix: body.postfix, domain: body.domain, handle: body.handle, name: body.name, email: body.email, phone: body.phone });
          if (made.ok) console.log('[fork] made by member ' + me.id + ' under the postfix ' + made.postfix);
          res.setHeader('cache-control', 'no-store'); return json(res, made.ok ? 200 : 400, made);
        }
        if (url === '/api/mydata') {                                                 // My Data: an import begun, what the ledger holds of it already, or one taken back (asked once more)
          if (!me || me.viaKey || me.viaLoop) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { res.setHeader('cache-control', 'no-store');
            return json(res, 200, body.begin ? await myData.begin(site, me, body.begin) : body.have ? await myData.have(site, me, body.have) : body.remove ? await myData.remove(site, me, body.remove) : { ok: false, error: Sx('SayThatWasNotReadable', "That was not readable") });
          } catch (e) { if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/loginas') {                                                // Login As: sign out, and in as another member (Shervin, 13 December, 11:08 pm)
          if (!me || viaKey || me.viaKey || me.viaLoop || req.headers['x-mench-ticket']) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site' || !/^application\/json/i.test(String(req.headers['content-type'] || ''))) return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { res.setHeader('cache-control', 'no-store'); const r = await loginAs(site, me, body); res.setHeader('set-cookie', [r.cookie, r.back]); return json(res, 200, { ok: true, handle: r.handle }); }
          catch (e) { if (e instanceof pub.Say) return json(res, 403, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/loginas/back') {                                           // Back to me: the member who signed in as this one, signed in again as themselves
          if (!me || viaKey || me.viaKey || me.viaLoop || req.headers['x-mench-ticket']) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site' || !/^application\/json/i.test(String(req.headers['content-type'] || ''))) return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          try { res.setHeader('cache-control', 'no-store'); const r = await loginAsBack(site, req, me); res.setHeader('set-cookie', [r.cookie, BACK_GONE]); return json(res, 200, { ok: true, handle: r.handle }); }
          catch (e) { if (e instanceof pub.Say) return json(res, 403, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/vault') {                                                  // the member's own credentials: added, changed, removed, or one opened
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { res.setHeader('cache-control', 'no-store'); const done = await vaultDo(site, me, body);
            // a credential added, brought in, changed or removed: the number beside Credentials in the left menu is read again at once
            // (Shervin, 14 December 2026, 12:40 am: "the current 54 credentials loaded do not show in the credentials counter in the left menu")
            if (!body.reveal && typeof body.read !== 'string') { menuCount.forget(me); beat.at = 0; }
            return json(res, 200, done); } catch (e) { if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/pins') {                                                   // a user or a post pinned in the member's own left menu, or taken out of it
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          if (!(await customizes(me))) return json(res, 403, { ok: false, error: await customizeNot() });
          try { return json(res, 200, await pinSet(site, me, body)); } catch (e) { if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/mymenu') {                                                 // the member's own left menu on this site: saved, or given up for the site's
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          if (!(await customizes(me))) return json(res, 403, { ok: false, error: await customizeNot() });
          try { return json(res, 200, await mymenu.save(site, me, body)); } catch (e) { if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/order') {                                                  // put who follows a user in order, or reset it
          try { return json(res, 200, await orderSave(site, me, body)); } catch (e) { if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url === '/api/notifications/opened') {                                  // the member opened @Notifications: what it lists is no longer new
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          beat.at = 0; return json(res, 200, await notify.opened(site, me));
        }
        if (url === '/api/tasks' || url.startsWith('/api/tasks/')) {                 // the task manager: a new task, a state set, a comment, a workspace, a member of one
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          const verb = url.slice('/api/tasks'.length).replace(/^\//, '');
          try {
            const done = verb === '' ? await tasks.create(site, me, body) : verb === 'state' ? await tasks.setState(site, me, body) : verb === 'answer' ? await tasks.answer(site, me, body) : verb === 'comment' ? await tasks.comment(site, me, body)
              : verb === 'workspace' ? await tasks.newWorkspace(site, me, body) : verb.startsWith('workspace/') ? await tasks.workspaceDo(site, me, verb.slice(10), body) : verb === 'member' ? await tasks.member(site, me, body)
              : verb === 'edit' ? await tasks.edit(site, me, body) : verb === 'assign' ? await tasks.assign(site, me, body) : verb === 'archive' ? await tasks.archive(site, me, body) : verb === 'duplicate' ? await tasks.duplicate(site, me, body) : verb === 'time' ? (body.remove ? await tasks.removeTime(site, me, { entry: body.remove, confirm: body.confirm }) : await tasks.addTime(site, me, body)) : undefined;
            if (done === undefined) return json(res, 404, { error: Sx('SayNoSuchAddress', "No such address") });
            beat.at = 0;
            console.log('[tasks] member ' + me.id + ' ' + (verb || 'new task') + (done.hashtag ? ' #' + done.hashtag : done.handle ? ' @' + done.handle : '') + ' in ' + (done.chains || 0) + ' chains');
            return json(res, 200, done);
          } catch (e) {
            if (e instanceof tasks.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/reservations/new') {                                       // a booking made at the PMS: what would be made, and with `confirm` it is made (apps/3900264.reserve.js)
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { return json(res, 200, await reserve.make(site, me, body)); }
          catch (e) {
            if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/invoices') {                                               // a member's own invoices in a tree they walked: asked of PayPal again, so one paid there says so here
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try { return json(res, 200, { ok: true, invoices: await asApp('PayPalInvoice', () => invoices.mine(site, me, body.root)) }); }
          catch (e) { console.error('[invoice] not read for member ' + me.id + ': ' + quiet(e)); return json(res, 200, { ok: true, invoices: [] }); }
        }
        if (url === '/api/step') {                                                    // one step through a tree: went through, answered, picked or passed
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          try {
            const done = await discover.step(site, me, body); beat.at = 0;
            // an agreement this member signed, gone through to its end with this step, is whole from now: kept in their Drive and marked complete in Agreements (apps/7660434.js)
            if (await agreements.settle(site, me).catch(e => { console.error('[agreements] an agreement was not settled for member ' + me.id + ': ' + quiet(e)); return 0; })) done.agreement = true;
            // a part of the tree that makes a PayPal invoice, finished with this step: the invoice is made and sent (apps/43758.js).
            // What PayPal refuses is said to the member and never undoes the step, which is on the ledger already.
            const inv = await asApp('PayPalInvoice', () => invoices.after(site, me, body)).catch(e => { console.error('[invoice] not sent for member ' + me.id + ': ' + quiet(e)); return { held: Sx('SayYourInvoiceCouldNotBeSentJustNowYourAnswersA73cy', "Your invoice could not be sent just now: {}. Your answers are kept; go through this step again in a little while", String(e && e.message || e).slice(0, 200)) }; });
            if (inv) done.invoice = inv;
            // an administrator's choice in the task that reviews a request for a connector is their decision (pms.decide):
            // asked only of administrators, and of a post chosen in as a form is (the post is its own start)
            if (isAdmin(me) && !me.viaKey && String(body.root || '').toLowerCase() === String(body.post || '').toLowerCase() && Array.isArray(body.picks) && body.picks.length) {
              const decided = await asApp('PMSImporter', () => pms.decide(site, me, done.post)).catch(e => { console.error('[pms] a choice was not read as a decision: ' + quiet(e)); return null; });
              if (decided) {
                done.decided = { app: decided.app.name, decision: decided.decision };
                // the task is done once it is decided: finished by the administrator who chose, as any task they finish is
                await tasks.setState(site, me, { task: done.post, state: 'Finished' }).catch(e => console.error('[pms] the task #' + done.post + ' was decided but not set to Finished: ' + quiet(e)));
              }
            }
            return json(res, 200, done);
          }
          catch (e) {
            if (e instanceof discover.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url === '/api/connect') {                                                  // a member answers an agent that asked to connect: no, or what it may do
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 400, { ok: false, error: Sx('SayAnswerFromThisSite', "Answer from this site") });
          const may = body.may === 'write' ? 'write' : body.may === 'read' ? 'read' : '';
          try {
            if (may && (await keyList(me)).keys.filter(k => k.via === 'agent').length >= agentsOf.MOST) return json(res, 400, { ok: false, error: Sx('SayYouHaveConnectionsTheMostAMemberHoldsEndOneF727m', "You have {} connections, the most a member holds. End one first", agentsOf.MOST) });
            const to = oauth.answer(await box(), String(body.r || ''), whereOf(req), me.id, may);
            console.log('[agents] member ' + me.id + (may ? ' allowed an agent to ' + may : ' turned an agent down'));
            return json(res, 200, { ok: true, to });
          } catch (e) { if (e instanceof oauth.Refuse) return json(res, 400, { ok: false, gone: true, error: e.say }); throw e; }
        }
        if (url === '/api/keys' || /^\/api\/keys\/\d{1,18}\/remove$/.test(url)) {      // a member's own API keys: made and revoked here, signed in on the site, never with a key
          if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });
          if (!mayEdit(me.id)) return json(res, 429, { ok: false, error: Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later") });
          try {
            const done = url === '/api/keys' ? await keyMake(site, me, body) : await keyDrop(site, me, url.split('/')[3]), buf = Buffer.from(JSON.stringify(done));
            beat.at = 0;
            res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-powered-by': PLATFORM, 'content-length': buf.length });      // the one answer that carries a key: kept nowhere on the way
            return res.end(buf);
          }
          catch (e) { if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
        }
        if (url.startsWith('/api/manage/')) {                                         // changing the ledger by hand: users, posts, and the links between users
          if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
          const [, , , what, id, verb] = url.split('/');
          if (!me.admin && !mayEdit(me.id)) return json(res, 429, { ok: false, error: Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later") });
          if (what === 'user' && !id && await isFresh(me) && !mayFresh(me.id, 'source', 15)) return json(res, 429, { ok: false, error: Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later") });      // a new account: as with its notes, fewer than later
          try {
            const done = what === 'user' && !id ? await manage.createUser(site, { ...me, ideation: await holds(me.id, 'SuperpowerOfIdeation').catch(() => false), makesUsers: !(await underPower('NewSource')) }, body)      // every member makes users while the ledger keeps New User under no superpower (Shervin, 18 December 2026); placing one under another is still an administrator's
              : what === 'user' && id && !verb ? await manage.saveUser(site, me, id, body)
              : what === 'user' && verb === 'remove' ? await manage.removeUser(site, me, id, body)
              : what === 'post' && verb === 'remove' ? await manage.removePost(site, me, id, body)
              : what === 'bulk' && !id ? await manage.bulk(site, me, body)
              : what === 'link' && !id ? await manage.addLink(site, me, body)
              : what === 'link' && verb === 'remove' ? await manage.unlink(site, me, id)
              : what === 'linkvalues' && id && !verb ? await linkValues.save(site, me, decodeURIComponent(id), body)      // Mass Edit Links: each post edited once, as the member
              : what === 'merge' && id && !verb ? await merging.merge(site, me, decodeURIComponent(id), body)      // Merge: one user into another, confirmed
              : undefined;
            if (done === undefined) return json(res, 404, { error: Sx('SayNoSuchAddress', "No such address") });
            beat.at = 0;                                                             // the server's own write: read the pulse again for the very next answer
            if (what === 'user' && id && !verb && body && body.cover !== undefined) modelIcons().catch(() => {});      // an AI app's new icon is its models' too (it writes only where one differs)
            if (what === 'merge') { profileCounts.clear(); pub.forget(); report.memo.clear(); }
            if (what !== 'linkvalues' && what !== 'merge') console.log('[manage] member ' + me.id + ' ' + (what === 'bulk' ? 'bulk on ' + (Array.isArray(body.ids) ? body.ids.length : 0) + ' ' + String(body.on).replace(/[^a-z]/g, '') + ': ' + done.done + ' changed, ' + done.skipped.length + ' left,'
              : (verb || (what === 'link' ? 'linked' : 'saved')) + ' ' + what + ' ' + (id || done.link || '')) + ' in ' + done.chains + ' chains');
            return json(res, 200, done);
          } catch (e) {
            if (e instanceof manage.Refuse) return json(res, 403, { ok: false, error: e.message });
            if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
            throw e;
          }
        }
        if (url !== '/api/login/start' && url !== '/api/login/verify' && url !== '/api/signup') return json(res, 404, { error: Sx('SayNoSuchAddress', "No such address") });
        if (!state.ready) return json(res, 503, { ok: false, error: state.trouble ? Sx('SaySignInIsNotAvailableRightNowTryAgainInAFewMi2n3q', "Sign-in is not available right now. Try again in a few minutes") : Sx('SaySignInIsBeingPreparedTryAgainInAFewMinutes4cnb', "Sign-in is being prepared. Try again in a few minutes") });
        try {
          if (url === '/api/login/start') return json(res, 200, await loginStart(site, body, from));
          const r = url === '/api/signup' ? await signup(site, body, from) : await loginVerify(body);
          if (r.cookie) res.setHeader('set-cookie', r.cookie);
          return json(res, 200, { ok: r.ok, error: r.error, fresh: r.fresh, ticket: r.ticket, suggest: r.suggest, handle: r.handle });
        } catch (e) { console.error('[sign-in] ' + quiet(e)); return json(res, 503, { ok: false, error: Sx('SaySignInIsNotAvailableRightNowTryAgainInAFewMi2n3q', "Sign-in is not available right now. Try again in a few minutes") }); }
      }
      if (url === '/api/export.json' || url === '/api/export.md') {                    // a member's own data, to keep
        if (!me) return json(res, 401, { error: Sx('SaySignInFirst', "Sign in first") });
        return exportData(res, site, me, url.endsWith('.md') ? 'md' : 'json');
      }
      if (url === '/api/me') return json(res, 200, { user: me ? { ...me, loginAs: me.viaKey ? undefined : (await backOf(req, me).catch(() => null)) || undefined, aiApps: (await ai.mine(me).catch(() => [])).length, hides: await ai.hiddenCounts(me).catch(() => undefined), ideation: await holds(me.id, 'SuperpowerOfIdeation').catch(() => false), menu: { ...(await menuOf(me.id).catch(() => ({ hide: [], add: [] }))), ...(await menuWhole(site, me)) }, appearance: await appearanceOf(me.id).catch(() => ''), design: await fonts.pieces(me.id).catch(() => null), widths: await widthsOf(me.id).catch(() => ({})), writes: await newNote.who(me).catch(() => '') } : me });
      // (a page that was open since before 22 December 2026 asks without `menus`: it draws its menus from whole trees)
      if (url === '/api/legend') { const l = await legend(); return json(res, 200, new URLSearchParams(String(req.url).split('?')[1] || '').get('menus') ? l : { ...l, tree: legendMemo.trees || l.tree }); }
      if ((url === '/api/search' || url === '/api/suggest') && !mayLook(callerOf(req))) return json(res, 429, { error: Sx('SayTooManySearchesTryAgainInAMinute97oz', "Too many searches. Try again in a minute") });
      const [, , name, ...rest] = url.split('/'), arg = k => u.searchParams.get(k);
      if (name === 'manage') {                                                        // what an editor opens with, and what a removal would take with it
        if (!me) return json(res, 401, { error: Sx('SaySignInFirst', "Sign in first") });
        try {
          const got = rest[0] === 'user' && rest[1] ? await manage.userEditor(me, rest[1], arg('link'), site)
            : rest[0] === 'removal' && (arg('user') || arg('post')) ? await manage.removalOf(me, arg('user') ? 'user' : 'post', arg('user') || arg('post'))
            : rest[0] === 'linkvalues' && rest[1] ? await linkValues.list(site, me, decodeURIComponent(rest[1]), arg('before'))
            : rest[0] === 'merge' && arg('from') ? await merging.preview(site, me, arg('from'), arg('into')) : undefined;      // Merge: both users, and what a merge of one into the other would do      // Mass Edit Links: the posts that reference a user, and the value of each line
          return got === undefined ? json(res, 404, { error: Sx('SayNoSuchAddress', "No such address") }) : got === null ? json(res, 404, { error: Sx('SayNotFound', "Not found") }) : json(res, 200, got);
        } catch (e) {
          if (e instanceof manage.Refuse) return json(res, 403, { error: e.message });
          if (e instanceof pub.Say) return json(res, 400, { error: e.message });
          throw e;
        }
      }
      if (name === 'inbox' && rest[0] === 'languages') return json(res, 200, me ? await inbox.languages(me) : { signin: true });      // every language, and the member's primary one
      if (name === 'inbox' && rest[0] === 'translation') return json(res, 200, me ? await inbox.translationOf(me, { thread: arg('thread'), to: arg('to') }) : { signin: true });      // a thread's messages as they were translated already: no AI is asked
      if (name === 'inbox') return json(res, 200, me ? await inbox.list(site, me, { source: arg('source'), state: arg('state'), before: arg('before'), from: arg('from'), to: arg('to'), kind: arg('kind'), listing: arg('listing'), group: arg('group'), tz: arg('tz'), ids: arg('ids') === '1', mark: arg('mark'), assignee: arg('assignee') }) : { signin: true });      // the conversations the member's connections brought in, newest first
      if (name === 'msg' && rest[0] === 'hook') {                                     // Meta checks the address of a WhatsApp number before it calls it: answered with what it sent, when it names the word kept for it
        let out = { status: 404, type: 'text/plain; charset=utf-8', body: '' };
        try { out = await messaging.hooked(rest[1] || '', rest[2] || '', 'GET', req.headers, '', Object.fromEntries(u.searchParams)); } catch (e) { console.error('[msg] a call was not taken: ' + quiet(e)); }
        res.writeHead(out.status, { 'content-type': out.type, 'cache-control': 'no-store' }); return res.end(out.body);
      }
      if (name === 'msg') {                                                           // a messaging connection's numbers, what a thread can be answered with, and the numbers a new text can leave from
        if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
        try { const got = rest[0] === 'lines' ? await messaging.lines(site, me, arg('connection')) : rest[0] === 'thread' ? await messaging.about(site, me, arg('thread')) : rest[0] === 'froms' ? await messaging.froms(site, me) : undefined;
          return got === undefined ? json(res, 404, { error: Sx('SayNoSuchAddress', "No such address") }) : json(res, 200, got); }
        catch (e) {
          if (e instanceof messaging.Refuse || e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
          if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
          throw e;
        }
      }
      if (name === 'mymenu') {                                                        // what the window of the member's own menu opens with
        if (!me) return json(res, 401, { error: Sx('SaySignInFirst', "Sign in first") });
        if (!(await customizes(me))) return json(res, 200, { error: await customizeNot() });
        try { return json(res, 200, await mymenu.read(site, me)); } catch (e) { if (e instanceof pub.Say) return json(res, 200, { error: e.message }); throw e; }
      }
      if (name === 'menucounts') return json(res, 200, me && !me.viaKey ? await menuCount.read(site, me, arg('for'), arg('day')) : { counts: {} });      // the left menu's numbers, for the entries the page drew
      if (name === 'allmodels') return json(res, 200, await models.index(me));        // the index of every model: open to everyone, as its page is
      if (name === 'fork') {                                                          // what the basic Mench holds, and where the code is: open to everyone, as its page is
        // an administrator is also told the forks this database holds and the domains one can launch on (a fork inside this database, 13 December)
        try { const inside = isAdmin(me) && !me.viaKey ? { forks: await forkOf().forks(), domains: await forkOf().domains() } : {};
          return json(res, 200, { ok: true, ...(await forkOf().about()), ...inside, repo: 'https://github.com/askmench/webapp', download: '/fork.sql', home: HOME.id }); }
        catch (e) { console.error('[fork] the basic Mench was not made: ' + quiet(e)); return json(res, 503, { ok: false, error: Sx('SayTheBasicMenchCouldNotBeMadeJustNowTryAgainIn078t', "The basic Mench could not be made just now. Try again in a minute") }); }
      }
      if (name === 'customfields') {                                                  // Custom Fields: the Genie listings and the newest value of each custom field (portfolio.js customGrid; Shervin, 15 December 2026, 8:04 am)
        if (!me || me.viaKey) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the site first") });      // values a connection brought in (door codes among them) are read by a member signed in on the site, as search reads them
        try { return json(res, 200, await portfolio.customGrid(me)); }
        catch (e) {
          if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
          if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
          throw e;
        }
      }
      if (name === 'taskmapper') {                                                    // Task Mapper: the checkouts of the Genie listings and their cleaning tasks (apps/7691979.js; Shervin, 15 December 2026, 7:39 am)
        if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
        try { return json(res, 200, await taskMapper.page(site, me, { days: arg('days') })); }
        catch (e) {
          if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
          if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
          throw e;
        }
      }
      if (name === 'listings' || name === 'people' || name === 'reservations' || name === 'channels' || name === 'listingchannels' || name === 'multicalendar' || name === 'licenses') {     // the apps over what PMS connections brought in (portfolio.js)
        if (!me) return json(res, 401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") });
        try {
          const got = name === 'listings' ? (rest[0] === 'one' ? await portfolio.listing(me, arg('listing')) : await portfolio.listings(me))
            : name === 'people' ? (rest[0] === 'one' ? await portfolio.person(me, arg('person')) : await portfolio.people(me, { q: arg('q'), kind: arg('kind'), skip: arg('skip'), genie: arg('genie'), source: arg('source') }))
            : name === 'reservations' ? (rest[0] === 'new' ? await reserve.form(me, { from: arg('from'), listing: arg('listing') }) : rest[0] === 'one' ? await portfolio.reservation(me, arg('booking')) : await portfolio.reservations(me, Object.fromEntries(['view', 'in', 'out', 'stay', 'booked', 'nights', 'guests', 'min', 'max', 'per', 'status', 'channel', 'listing', 'q', 'sort', 'skip', 'from', 'days'].map(k => [k, arg(k)]))))
            : name === 'listingchannels' ? await portfolio.exposure(me, { day: arg('day') })
            : name === 'licenses' ? (rest[0] === 'holders' ? await portfolio.licenseHolders(me, { q: arg('q'), listing: arg('listing') }) : await portfolio.licenses(me, { day: arg('day') }))      // Licenses (Shervin, 14 December 2026, 12:30 am)
            : name === 'multicalendar' ? await portfolio.reservations(me, { view: 'calendar', status: 'booked', from: arg('from'), days: arg('days') })      // Multi Calendar: the Genie properties' calendars (Shervin, 13 December, 7:23 pm)
            : rest[0] === 'one' ? await portfolio.ratings(me, { rating: arg('rating'), window: arg('window') })
            : { ...(await portfolio.ratings(me, Object.fromEntries(['tab', 'channel', 'connection', 'listing', 'property', 'skip', 'window', 'min', 'max', 'below', 'pattern', 'feel', 'todo', 'inwindow'].map(k => [k, arg(k)])))), reading: ratingsRead.status(me) || undefined };
          if (got && got.about) { got.chats = await inbox.about(me, got.about).catch(() => []); delete got.about; }      // a reservation's window: its guest's conversations, to open in Messages (Shervin, 13 December, 7:23 pm)
          return json(res, 200, got);
        } catch (e) {
          if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
          if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
          throw e;
        }
      }
      if (name === 'pms' && rest[0] === 'oauth') {                                    // the member is back from signing in at an app's maker (a mailbox at Google): the code is exchanged, and they are sent on to Connectors
        // the maker sends everyone back to this server's one address; whoever started on another site of this server is sent
        // on to it once, with what the maker gave, and finishes there, where they are signed in. Only to a site this server serves.
        const from = arg('via') ? '' : await pms.startedAt(arg('state')).catch(() => ''), here = cameAt(req);
        if (from && from !== here) {
          const host = from.replace(/^https?:\/\//, '').split(':')[0].replace(/^www\./, ''), ours = /^(localhost|127\.)/.test(host) || (await loadSites().catch(() => [])).some(x => hostsOf(x).includes(host));
          if (ours) { res.writeHead(302, { location: from + '/api/pms/oauth?' + new URLSearchParams({ ...(arg('code') ? { code: arg('code') } : {}), ...(arg('error') ? { error: arg('error') } : {}), state: arg('state'), via: '1' }).toString(), 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }); return res.end(); }
        }
        const back = await pms.oauthBack(site, me, { code: arg('code'), state: arg('state'), error: arg('error') }).catch(e => { console.error('[pms] ' + quiet(e)); return { ok: false, say: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment"), connection: '' }; });
        res.writeHead(302, { location: (await pathOf('PMSImporter')) + '?signed=' + encodeURIComponent(String(back.connection || '').replace(/[^A-Za-z0-9_]/g, '').slice(0, 80)), 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });      // what came of it is said with the list of connections, not in the address
        return res.end();
      }
      if (name === 'pms') {                                                           // PMS Importer: the PMSs, a member's own connections, and a preview as far as it has come
        try { return json(res, 200, rest[0] === 'customaudit' ? await pms.auditCustom(site, me, arg('listing'), false)      // one listing's custom fields, the PMS beside Mench (15 December 2026)
          : rest[0] === 'customfields' ? await pms.customFields(site, me, arg('connection'))      // a connection's custom fields and the users they are mapped to (14 December 2026)
          : rest[0] === 'licensefields' ? await pms.licenseFields(site, me, arg('connection'))      // what the PMS's listings say of licensing, to an administrator (14 December 2026)
          : rest[0] === 'report' ? await pms.report(site, me, arg('connection')) : rest[0] === 'objects' ? await pms.objects(site, me, arg('connection'), arg('kind'), arg('skip')) : rest[0] === 'occupancy' ? await pms.occupancy(site, me, { tag: arg('tag'), syncing: arg('syncing'), fresh: arg('fresh') }) : rest[0] === 'companies' ? await pms.companies(site, me, arg('q')) : { ...(await pms.state(site, me)), where: cameAt(req), loops: me ? await loopsNaming(me).catch(() => ({})) : {}, uses: await usesSaid(site, me).catch(() => null) }); }
        catch (e) {
          if (e instanceof pms.Refuse) return json(res, 403, { ok: false, error: e.message });
          if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message });
          throw e;
        }
      }
      if (name === 'mine') return json(res, 200, await social.mine(me, String(arg('ids') || '').split(',')));
      if (name === 'reports') { try { return json(res, 200, await social.reports(me, lookup, named, TITLE, bodiesFor)); } catch (e) { if (e instanceof social.Refuse) return json(res, 403, { error: e.message }); throw e; } }
      if (name === 'saved' && !me) return json(res, 401, { error: Sx('SaySignInFirst', "Sign in first") });
      const out = url === '/ledger.json' ? await api.ledger()
        : name === 'saved' ? await api.saved(me, arg('before'))
        : name === 'timeline' ? await api.timeline(site, me, arg)
        : name === 'order' ? await orderRead(me, decodeURIComponent(rest[0] || '')).catch(e => ({ error: e.message }))
        : name === 'handle' ? { handle: String(arg('name') || '').trim() ? await freeHandle(q, String(arg('name')).slice(0, 233)) : '' }      // a handle made from a name, free on the ledger: what a new user or workspace is offered
        : name === 'tofollow' ? await api.tofollow(site, me, /^\d{1,3}$/.test(arg('at')) ? Number(arg('at')) : undefined) : name === 'ai' && rest[0] === 'shares' ? await ai.shares(me, arg('app')).catch(e => ({ ok: false, error: e instanceof pub.Say || e instanceof ai.Refuse ? e.message : Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") })) : name === 'ai' && rest[0] === 'models' ? await ai.models(me, arg('app')).catch(e => ({ ok: false, error: e instanceof pub.Say ? e.message : Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") })) : name === 'ai' && rest[0] === 'usage' ? await usageOf(me, { range: arg('range'), from: arg('from'), to: arg('to'), tz: arg('tz') })
        : name === 'skill' ? await ai.brief.skillMd(me, arg('post')).then(x => x ? { ok: true, ...x } : { ok: false, error: Sx('SayThereIsNoSuchSkillOrItIsNotOpenToYou7o1j', "There is no such skill, or it is not open to you") }) : name === 'names' ? await api.names(site, { q: arg('q'), kind: arg('kind') }, me) : name === 'glance' ? await api.glance(site, { post: arg('post'), user: arg('user') }, me) : name === 'peek' ? await api.peek(site, { post: arg('post'), user: arg('user'), what: arg('what') }, me) : name === 'feed' ? await homeFeed(site, arg('before')) : name === 'forest' ? await api.forest(site) : name === 'post' ? await api.post(site, rest.join('/'), me, arg('inside') === '1' ? INSIDE_ONLY : arg('links'), arg('before'), arg('type'))
        : name === 'source' ? await api.source(site, rest.join('/'), me)
        : name === 'readers' ? await readers.to(rest.join('/'), me)      // who a reply to this note starts with: the window of a reply says it before it is published
        : name === 'user' ? await api.user(site, rest.join('/'), me, arg('tab'), arg('before'), arg('type'))
        : name === 'messages' ? (me ? (rest[0] && /^ai:/i.test(decodeURIComponent(rest[0])) ? await api.aiThread(site, me, decodeURIComponent(rest[0]).slice(3), arg('before'))
            : rest[0] && /^in:/i.test(decodeURIComponent(rest[0])) ? await inbox.thread(site, me, decodeURIComponent(rest[0]).slice(3), arg('before')).then(async t => t && t.ok ? { ...t, genie: (await Promise.race([genie.ofThread(me, t.tag).catch(() => null), new Promise(r => setTimeout(() => r(null), 2500))])) || undefined } : t)      // a thread a connection brought in, with what Genie AI made of it (never waited for long: a conversation opens without it)
            : rest[0] ? await api.conversation(site, me, rest[0], arg('before')) : await api.conversations(site, me)) : { signin: true })
        : name === 'tasks' && rest[0] === 'checkoutsetup' ? (arg('listing') ? await listingCustom(site, me, arg('listing')) : await checkoutSetup(me))      // every Genie listing and its cleaning fields (checkout.js; Shervin, 14 December 2026, 11:04 pm)
        : name === 'tasks' ? (rest[0] ? await tasks.one(site, me, decodeURIComponent(rest[0])) : await tasks.list(site, me))
        : name === 'firststeps' ? (me ? await firstSteps(site, me) : { signin: true })
        : name === 'drafts' ? (me ? await drafts(me) : { signin: true })
        : name === 'loginas' ? (!me ? { signin: true } : await loginAsList(me, arg('q')).catch(e => { if (e instanceof pub.Say) return { ok: false, error: e.message }; throw e; }))      // Login As: the members one may sign in as
        : name === 'vault' ? (!me ? { signin: true } : await vaultList(me).catch(e => { if (e instanceof pub.Say) return { error: e.message }; throw e; }))
        : name === 'pins' ? (!me ? { signin: true } : await customizes(me) ? await pinsOf(me) : { pins: [] })
        : name === 'widgets' ? await widgetsFor(site, me)
        : name === 'agreements' ? (!me ? { signin: true } : rest.length ? await agreements.one(site, me, rest.join('/'), arg('by')) : await agreements.mine(site, me, { tab: arg('tab'), before: arg('before'), all: arg('all') === '1', n: arg('n') }))
        : name === 'drive' ? (!me ? { signin: true } : await drive.mine(me, { tab: arg('tab'), before: arg('before'), n: arg('n') }))
        : name === 'aichats' ? (!me ? { signin: true } : await aiChats(me, { before: arg('before'), n: arg('n') }))
        : name === 'mydata' ? (!me || me.viaKey ? { signin: true } : await (rest[0] === 'chats' ? myData.chats(me, { before: arg('before'), n: arg('n') }) : rest[0] === 'memory' ? myData.memory(site, me) : rest[0] === 'chat' ? myData.conversation(site, me, arg('post')) : myData.state(site, me)).catch(e => { if (e instanceof pub.Say) return { ok: false, error: e.message }; throw e; }))
        : name === 'created' ? (!me ? { signin: true } : await createdBy(me, arg('before'), arg('n')))
        : (name === 'teams' || name === 'workspaces') ? (!me ? { signin: true } : rest[0] === 'project' ? await payroll.projectView(me, arg('project')) : await projectsList(me, arg('find')))
        // Payroll opens on the member's own history and reimbursements (view=mine); its form's data (view=form); whoever runs a project, its payroll (Shervin, 16 December 2026, 4:29 am)
        : name === 'payroll' ? (!me ? { signin: true } : arg('view') === 'mine' ? await payroll.history(me, { project: arg('project'), page: arg('page') })
          : arg('view') === 'form' ? await payroll.reimburseForm(me, { project: arg('project') }) : await payroll.page(me, { project: arg('project'), start: arg('start'), end: arg('end') }))
 : name === 'contextserver' ? (!me ? { signin: true } : arg('give') ? await ctxServer.give(site, me, { for: arg('for') || '' }).catch(e => { if (e instanceof pub.Say) return { ok: false, error: e.message }; throw e; }) : me.viaKey ? { signin: true } : await ctxServer.page(site, me))      // Context Server: what a key of the member is given (give=1), or the member's own page (apps/7694841.js)
 : name === 'contextstore' ? (!me || me.viaKey ? { signin: true } : await storeApp.page(site, me))      // Context Store: the open packs and skills (apps/7694847.js)
 : name === 'shareresults' ? (!me || me.viaKey ? { signin: true } : await shareApp.page(site, me))      // Share Results: the copies a member shared (apps/7694844.js)
 : name === 'modelarena' ? (!me || me.viaKey ? { signin: true } : await arenaApp.page(site, me, arg('post')).catch(e => { if (e instanceof pub.Say) return { ok: false, error: e.message }; throw e; }))      // Model Arena: the posts several models answered, or one of them side by side (apps/7694832.js)
 : name === 'distill' ? (!me || me.viaKey ? { signin: true } : await distillApp.page(site, me, arg('post')).catch(e => { if (e instanceof pub.Say) return { ok: false, error: e.message }; throw e; }))      // Distill: a member's distillations, or one of them with its pieces (apps/7694817.js)
 : name === 'knowledgesources' ? (!me || me.viaKey ? { signin: true } : await knowledge.page(site, me))      // Knowledge Sources: the documents a member keeps as knowledge (apps/7694820.js)
 : name === 'customagents' ? (!me || me.viaKey ? { signin: true } : await ai.agents.page(site, me))      // Custom Agents: the agents a member made (apps/7694826.js)
        : name === 'context' ? await contextApp.page(site, me && !me.viaKey ? me : null, { user: rest[0] || arg('user') || '', before: arg('before') }).catch(e => { if (e instanceof pub.Say) return { ok: false, error: e.message }; throw e; })      // Context: any user's context (apps/7723776.js)
        : name === 'contexthub' ? (!me || me.viaKey ? { signin: true } : await (arg('sources') ? ai.hub.sources(site, me, arg('sources')) : arg('thread') ? ai.hub.thread(me, arg('thread')) : ai.hub.page(site, me)))      // Context Hub: everything a member's AIs are told, with what was told and what it cost (apps/7694814.js)
        : name === 'duplicatecontacts' ? (!me || me.viaKey ? { signin: true } : await dupes.page(site, me, { later: arg('later') }))      // Duplicate Contacts: ten groups of users that share an email or a phone number (apps/7704966.js)
        : name === 'domains' ? (!me || me.viaKey ? { signin: true } : arg('look') !== null ? await domainLook(me, arg('look')) : { ...(await domains.page(me)), menus: await domainMenus() })
        : name === 'supplyorders' ? (!me || me.viaKey ? { signin: true } : await supplyOrders.page(me, { project: arg('project') }))
        : name === 'genieai' ? (!me || me.viaKey ? { signin: true } : await (rest[0] === 'stays' ? genie.stays(me, { listing: arg('listing') }) : rest[0] === 'facts' ? genie.known(me, { listing: arg('listing'), stay: arg('stay') }) : rest[0] === 'tells' ? genie.tells(site, me, { project: arg('project') }) : genie.page(me, { project: arg('project'), chat: arg('chat') })).catch(e => { if (e instanceof pub.Say || e instanceof pms.Refuse) return { ok: false, error: e.message }; throw e; }))
        : name === 'skills' ? (!me || me.viaKey ? { signin: true } : await skills.page(me, { project: arg('project') }).catch(e => { if (e instanceof pub.Say || e instanceof pms.Refuse) return { ok: false, error: e.message }; throw e; }))
        : name === 'today' ? (!me || me.viaKey ? { signin: true } : await todayApp.page(site, me, { day: arg('day') }))
        : name === 'homeissues' ? (!me || me.viaKey ? { signin: true } : await issues.page(me))
        : name === 'hostreports' ? (!me || me.viaKey ? { signin: true } : await numbers.reports(me, { ym: arg('ym'), view: arg('view') }))
        : name === 'pricing' ? (!me || me.viaKey ? { signin: true } : await pricing.page(site, me, { fresh: arg('fresh') === '1' }))
        : name === 'access' ? (!me || me.viaKey ? { signin: true } : await access.page(me))
        : name === 'owners' ? (!me || me.viaKey ? { signin: true } : await numbers.owners(me, { ym: arg('ym'), owner: arg('owner') }))
        : name === 'hostfinance' ? (!me || me.viaKey ? { signin: true } : await numbers.finance(me, { ym: arg('ym') }))
        : name === 'unassign' ? (!me || me.viaKey ? { signin: true } : await unassign.page(me))
        : name === 'geniebilling' ? (!me ? { signin: true } : rest[0] === 'would' ? await genieBilling.would(site, me, { from: arg('from'), to: arg('to') }) : await genieBilling.overview(site, me, { company: arg('company') }))
        : name === 'loops' ? (!me ? { signin: true } : rest[0] === 'views' ? await loopViewsOf(me, arg('loop'), arg('only'), arg('before')) : rest[0] === 'of' ? await loopsOfApp(me, arg('app')) : await loopsOf(me))
        : name === 'testcases' ? await testCases(me, arg('fresh') === '1')
        : name === 'background' ? await backgroundOf(me)
        // (`multi`: Genie is on for a property this member reads, so Calendar offers Multi Calendar beside their own; Shervin, 18 December 2026, 5:55 am)
        // how many events are still to come on the member's day, of one kind only (only=tasks: the number beside Calendar at the
        // foot of Tasks' list, asked for after the list is drawn; Shervin, 18 December 2026, 11:11 am)
        : name === 'calendar' && rest[0] === 'count' ? (me ? { upcoming: (await calendar.counts(site, me, arg('today'), arg('only'))).upcoming } : { upcoming: 0 })
        : name === 'calendar' ? (me ? { ...(await calendar.range(site, me, arg('from'), arg('to'), arg('show'), arg('today'), arg('mark') === '1', arg('only')).catch(e => ({ error: e.message }))), multi: !me.viaKey && (await portfolio.counts(me, 'genie').catch(() => 0)) > 0 } : { signin: true })
        : name === 'notifications' ? (me ? (rest[0] === 'count' ? await notify.count(me) : await notify.list(site, me)) : { signin: true })
        : name === 'formsettings' ? await formSettings()
        : name === 'writemenu' ? await writeMenu()
        : name === 'fonts' ? await fonts.offered()
        : name === 'searchguide' ? await api.searchGuide(site)
        : name === 'points' ? await (async () => { const [u] = rest[0] ? await q(`SELECT id FROM mench.users WHERE lower(handle) = lower($1)`, [rest[0].replace(/^@/, '')]) : me ? [me] : [];      // (a person's alone: an AI model and a site write notes too)
            return (u && (await realPeople([u.id])).human.has(Number(u.id)) && await points.of(Number(u.id))) || { points: 0 }; })()
        : name === 'stats' ? await api.stats() : name === 'about' ? await api.about(site) : name === 'apps' ? await api.apps(site, me) : name === 'report' ? await api.report(site, rest[0], { post: arg('post'), q: arg('q') }, me) : name === 'tree' ? await api.tree(site, rest.join('/'), me) : name === 'discover' ? await api.discover(site, rest.join('/'), me)
        : name === 'chains' ? await api.chains(site, me, arg)
        : name === 'sheet' ? await api.sheet(site, rest.join('/'), me)
        : name === 'suggest' ? await pub.suggest(q, arg('sign') === '#' ? '#' : '@', arg('q'), me, OPEN, LIMITS, quietUsers('u', arg('q'), false, me ? me.id : 0))
        : name === 'keys' ? (me && !me.viaKey ? await keyList(me).then(r => ({ ...r, keys: r.keys.filter(k => !k.via) })) : { ok: true, keys: [], most: KEY_MAX, signin: true })      // the keys made by hand; an agent's connections are on All AI Agents
        : name === 'agents' ? await agents.list(me && !me.viaKey ? me : null, whereOf(req)).then(r => ({ ...r, signin: !me || !!me.viaKey || undefined }))
        : name === 'connect' ? (me && !me.viaKey ? await connectAsk(req, site, me, arg('r') || '') : { ok: false, signin: true })
        : name === 'apidocs' ? await (async () => { const d = await apiDocs(req, site), n = d.named, user = k => { const x = n(k); return { key: k, handle: x.handle, name: x.name, about: x.about, cover: x.cover }; };
            return { base: d.where + apiv1.BASE, md: d.where + '/api.md', openapi: d.where + '/openapi.json', limits: d.limits, words: Object.fromEntries(apiv1.WORDS.map(([k]) => [k, n(k).name])),
              app: user('API'), lists: { endpoints: user('APIEndpoints'), scopes: user('APIScopes'), cases: user('APIUseCases'), keys: user('APIKeys') },
              endpoints: apiv1.listing(d.where, n), needs: Object.fromEntries(Object.entries(apiv1.NEEDS).map(([k, w]) => [k, n(w).name])),
              scopes: apiv1.ordered(apiv1.SCOPES, n, x => x[1]).map(([key, h]) => ({ ...user(h), key })), cases: apiv1.ordered(apiv1.CASES, n, x => x[0]).map(([h]) => user(h)) }; })()
        : name === 'search' ? await api.search(site, arg('q'), me, arg('full') === '1' ? 'page' : false, { u: arg('uf'), p: arg('pf'), sid: arg('sid') }) : undefined;      // ('page': the search page, whose cards show the posts each leads on to)
      return out === undefined ? json(res, 404, { error: Sx('SayNoSuchAddress', "No such address") }) : out === null ? json(res, 404, { error: Sx('SayNotFound', "Not found") }) : json(res, 200, out);
    }
    // a visitor who opens an app that is for members goes straight to the sign-in page, which brings them back here after
    if (!asset && pool && state.ledger && req.method === 'GET' && !(/mench_session=/.test(req.headers.cookie || '') && await whoIs(req).catch(() => null))) {
      const first = (url.split('/')[1] || '').toLowerCase(), g = first && !first.includes('.') ? await gates().catch(() => null) : null;
      if (g && g.pages.has(first)) { res.writeHead(302, { location: g.login + '?next=' + encodeURIComponent(u.pathname + u.search), 'cache-control': 'no-store' }); return res.end(); }
    }
    let file = FILES[url] || path.join(WEB, path.normalize(url));
    if (!FILES[url] && !file.startsWith(WEB + path.sep) && file !== WEB) { res.writeHead(403); return res.end(); }
    // the page carries the ledger's words with it, so its menu is named from the first moment
    const words = !asset && pool && state.ledger ? await legend().catch(e => { console.error('[legend] ' + e.message); return null; }) : null;
    const joined = url === '/app.js';                                              // the page's code is no file: it is its parts, joined (pageparts.js)
    const readIt = joined ? (f, done) => { let code = null, bad = null; try { code = Buffer.from(pageparts.code(), 'utf8'); } catch (x) { bad = x; console.error('[page] ' + x.message); } done(bad, code); } : fs.readFile;
    fs.stat(file, (err, stat) => {
      if (!joined && (err || stat.isDirectory())) file = path.join(WEB, 'index.html');          // every other path is the app: /hashtag, /@handle, /login
      readIt(file, async (e, data) => {
        if (e) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end(Sx('SayNotFound', "Not found")); }
        const type = MIME[path.extname(file)] || 'application/octet-stream', html = type.startsWith('text/html'), wordy = /^(text\/|application\/(json|javascript)|image\/svg)/.test(type);
        const head = { 'content-type': type, 'cache-control': html ? 'no-cache' : u.searchParams.get('v') === BUILD ? 'public, max-age=31536000, immutable' : 'public, max-age=300', vary: 'Accept-Encoding', ...(html ? { 'x-powered-by': PLATFORM } : {}),
          // where a member answers an agent that asks to connect, the page is never drawn inside another page (the page itself refuses as well: the page's code, agentAsk)
          ...(html && u.searchParams.has('connect') ? { 'content-security-policy': "frame-ancestors 'none'", 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer' } : {}) };
        if (file === SHEET) data = sheetOf(data, stat);                              // the stylesheet as it is sent: every size of text it sets follows the size a reader chose
        if (!html && wordy) {                                                         // the same bytes for everyone: compressed once, at the best quality, and kept
          const enc = /\bbr\b/.test(req.headers['accept-encoding'] || '') ? 'br' : /\bgzip\b/.test(req.headers['accept-encoding'] || '') ? 'gzip' : '', key = file + '|' + enc + '|' + data.length;
          let out = packed.get(key);
          if (!out) { out = enc ? (await squeeze({ headers: { 'accept-encoding': enc } }, data, 11))[0] : data; packed.set(key, out); }
          if (enc && out !== data) head['content-encoding'] = enc;
          head['content-length'] = out.length; head.etag = '"' + BUILD + '-' + data.length + '"';
          if (req.headers['if-none-match'] === head.etag) { res.writeHead(304, head); return res.end(); }
          res.writeHead(200, head); return res.end(out);
        }
        if (html) {                                                                   // the page itself: filled for this site, then compressed
          // the fonts and the size the reader chose, or the site's own, are in the page from its first moment (Shervin, 9 December)
          const reader = pool && state.ledger && /mench_session=/.test(req.headers.cookie || '') ? await whoIs(req).catch(() => null) : null;
          const worn = fontsOf.head(fontsOf.resolve(site.design, reader ? await fonts.pieces(reader.id).catch(() => null) : null));
          // what a link to this page says where it is pasted (sharecard.js). A member's own page needs none of it: the page names itself once it is drawn
          const says = pool && state.ledger && !reader ? await linkSays(site, u, url).catch(e => { console.error('[link] what a link says was not read: ' + quiet(e)); return null; }) : null;
          const fillIn = { name: esc(site.name), title: esc(says && says.title !== site.name ? says.title + ' | ' + site.name : site.name), says: esc(says ? says.title : site.name), about: esc(says ? says.about : site.tagline || site.name), card: says ? sharecard.head(says, site, esc) : '',
            icon: esc(tabIcon(site)), touch: esc(isPicture(site.logo) ? sharecard.icon(site, 180) : '/apple-touch-icon.png'),
            site: JSON.stringify({ ...site, paypal: await paypalOn(site).catch(() => false) }).replace(/</g, '\\u003c'), words: words && words === legendMemo.data && legendMemo.inline ? legendMemo.inline : JSON.stringify(words || { words: {} }).replace(/</g, '\\u003c'), v: BUILD, design: worn };
          let page$ = data.toString('utf8').replace(/\{\{(name|title|says|about|card|icon|touch|site|words|v|design)\}\}/g, (all, key) => fillIn[key]);
          if (pool && state.ledger && decodeURIComponent(u.pathname).toLowerCase() === String(await pathOf('AllModels').catch(() => '')).toLowerCase()) page$ = await allModelsPage(page$, site).catch(e => { console.error('[models] the index page was not filled: ' + quiet(e)); return page$; });
          const [out, enc] = await squeeze(req, Buffer.from(page$), 5);
          if (enc) head['content-encoding'] = enc;
          head['content-length'] = out.length; res.writeHead(200, head); return res.end(out);
        }
        res.writeHead(200, head); res.end(data);                                      // a picture or a font: its bytes as they are
      });
    });
  } catch (e) {
    if (e.status) return json(res, e.status, { ok: false, error: e.say });
    if (e instanceof URIError || e.code === '22021') return json(res, 400, { error: Sx('SayThatAddressIsNotReadable', "That address is not readable") });       // a broken % in the address, or a byte the database cannot hold
    if (e.code === '57014' || /^timeout exceeded when trying to connect/.test(e.message)) return json(res, 503, { error: Sx('SayThatTookTooLongToReadNarrowItDownAndTryAgain0kfa', "That took too long to read. Narrow it down and try again") });      // the database stopped a page's question after thirty seconds, or a read of the ledger itself after five
    console.error(req.url, e.message);
    json(res, 500, { error: Sx('SaySomethingWentWrongOnTheServer', "Something went wrong on the server") });
  }
}).listen(process.env.PORT || 3000, () => { console.log('Mench is listening on port ' + (process.env.PORT || 3000) + (pool ? ', database connected' : ', no database')); start(); });
