// App 3904955 on mench.com: Mench Tests (@TestCases): everything that has to hold for Mench to work, each thing a test of its own,
// and a check of all of it every fifteen minutes, and whenever it is asked for. When every test passes the site is
// whole; when one does not, the page says which, and what it found, in words that can be handed to whoever (a person or an
// AI) will put it right.
//
//   a case       one thing that has to be true ("Every interaction follows the one before it"). It is an entity on Mench,
//                placed under its group: its name is the statement, its description says
//                what is looked at. Rename it or reword it on Mench and the page follows
//   a group      the cases of one part of the site, in Mench's order, placed under @TestCases
//   Mench's own lists as cases
//                three groups have no cases of their own making. Their cases are entities Mench already holds: every
//                app that is a page (its address must answer a visitor, or lead them to sign in, and what the page asks
//                the server for once it is open must be answered to the administrator who is looking), every endpoint
//                of the API (it must answer, or refuse a caller with no key), every site (its home page must answer
//                under its own address, as itself). A page added to @apps, an endpoint to @APIEndpoints or a site to
//                Mench is a case from then on
//   a run        every case is checked when an administrator opens the app, a few at a time, each given a few seconds.
//                Nothing is written and nothing is sent: a case reads the database, asks this same server for a page
//                or for what a page reads, or asks a service whether it is there. A run is kept for twenty seconds,
//                so two readers do not run it twice; Run Again runs it afresh. Nobody else starts one, but the server
//                itself, every fifteen minutes (@JobTestCases), so a failure is in the log without anyone looking
//   asked twice a case that fails is asked once
//                more, by itself, when the others are done. A run asks several things at once of a server that is
//                answering its readers too: a page can take longer than it is given, a connection can be waited for. A
//                case that passes when it is asked alone was held up, and is not broken; it says what it found the first
//                time. When more than a few fail nothing is asked again: that is no moment's hold-up
//   a start      for its first minutes a server reads Mench and writes what the code names. Loops are looked at,
//                the imports a restart cut short are taken up, and the run a deploy cut off is made again, as its
//                start ends. Until then the cases that wait for that say so and pass; a start that does not end within
//                ten minutes fails each of them
//   waits        what is found is nobody's fault and somebody's to do, a stay that has no home yet say: the case passes, says it, and is
//                marked as waiting for whoever runs the homes. Nobody is told of it by email, and it makes no task
//   could not look  what a case goes by is still being put together, as right after a start: it says that it was not looked at, and is
//                asked again when the others are done. An answer that did not come at all is something else: nobody
//                was shown anything, and nothing was kept from them either, so the case fails
//   last         a case that looks at what the others found, such as how long each page took, is asked once they are done
//   the root     what is checked is what stands under one entity: @TestCases for Mench itself, and @GenieTests for the homes, whose
//                cases are in a file of their own. Both are run by this file
//   the interaction    is kept by the database itself: a guard refuses to change or delete an interaction once it is written, and
//                one function writes, one interaction at a time. A run looks that both are in place
//   who          Mench says: the app sits under the Administration superpower, so administrators read the cases
//                and what each found. Everyone else is told how many pass, as /healthz tells whether the server is up
//
// This file holds the cases and how each is checked. What it needs to know of the server (the database, the site key, a
// way to ask the server for a page) is handed in by server.js, so the cases can be tried without one (apps/3904955.test.js).
'use strict';
const mench = require('../interactions');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const warns = require('./7949897');                            // what the rules on Mench call late, or say asks for a task
const { SLOWLY } = require('../db/measure');

// Three groups whose cases are a list Mench already holds, after any of their own: its pages, its endpoints, its sites
const LISTED = { testpages: 'apps', testapi: 'endpoints', testsites: 'sites' };

const N = Number;
const { clip, pass, fail, waits, ago, list, shell, Later } = require('./3904955.says');
const pause = (x, ms) => (x.wait ? x.wait(ms) : new Promise(done => setTimeout(done, ms)));      // (a test hands in a wait of its own)
const size = n => (n >= 1073741824 ? Sx('SayGB4jsp', "{} GB", (n / 1073741824).toFixed(1)) : Sx('SayMB2heh', "{} MB", Math.round(n / 1048576)));
const MOST = require('../numbers')({ chatDays: 'DaysOfWorkAChatIsHeldTo', chatHours: 'HoursAChatMayWorkBeforeWritingItDown' });
const LASTS = require('../numbers')({ start: ['MinutesAStartMayTake', 60000], tried: ['DaysWithoutAnIPhone', 86400000], stuck: 'SecondsOfAStuckQuestion', open: ['MinutesAWriteMayStandOpen', 60], taken: ['PercentOfConnectionsThatAreALot', 0.01],
  lost: 'TextsThatMayBeLost', memory: ['PercentOfMemoryThatIsALot', 0.01], held: 'MillisecondsAServerMayBeHeld', average: 'MillisecondsAServerMayBeHeldOnAverage', failed: 'FailedAnswersThatAreMany', share: ['PercentOfFailedAnswers', 0.01] });                                        // how long a server may take to start before what waits for its start is a failure
// the background jobs as they stand, read once in a run
const jobsOf = (x, m) => (m.jobs = m.jobs || Promise.resolve().then(() => (x.jobs ? x.jobs() : [])));
// A case is given a few seconds: one that does not come back is a failure of its own, said as one.
const within = (work, ms, list) => new Promise((done, stop) => { const t = setTimeout(() => stop(new Error(list ? Sx('SayMenchsListDidNotComeBackWithinSeconds56sw', "{Mench}'s list did not come back within {} seconds", Math.round(ms / 1000)) : Sx('SayItDidNotComeBackWithinSeconds5lzl', "It did not come back within {} seconds", Math.round(ms / 1000)))), ms); Promise.resolve().then(work).then(v => { clearTimeout(t); done(v); }, e => { clearTimeout(t); stop(e); }); });


/* ---------- the cases, each as it is checked ---------- */
// x: what server.js hands in. m: what this run has already read, so two cases do not ask the same thing twice.
// What GitHub tries every night. A night on which nothing could be tried, as where the iPhone did not answer, is no fault of what is tried, and neither is GitHub where it is not heard; that nothing was tried for days is one
const nightly = async (x, ask, wrong, still) => {
  let n = null; try { n = await ask(); } catch (e) { return pass(Sx('SayGitHubDidNotSayHowTheLastNightWent6dy8', "{GitHub} did not say how the last night went: {}", (e && e.message))); }
  if (!n) return pass(Sx('SayTriedEveryNightWhereTheCodeOfMenchIsKeptAndT1bui', "Tried every night where the code of {Mench} is kept, and this {site} runs its own"));
  const { last } = n, day = t => new Date(t).toISOString().slice(0, 10), from = last ? last.at : n.since; if (!from) return pass(Sx('SayNoNightHasTriedItYet', "No night has tried it yet"));
  if (last && !last.ok) return fail(wrong(day(from), last.says, last.page)); if (x.now() - new Date(from).getTime() > LASTS.tried) return fail(still(day(from), n.page));
  return pass(last ? Sx('SayTriedOn01w3', "Tried on {}: {}", day(from), last.says) : Sx('SayNoNightHasTriedItYet', "No night has tried it yet"));
};
const RUN = {
  async TestInteractionsKept(x) {
    const [g] = await x.q(`SELECT t.tgenabled AS on FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND c.relname = 'interactions' AND t.tgname = 'interactions_guard'`);
    return !g ? fail(Sx('SayTheGuardThatKeepsAWrittenInteractionFromBein76fg', "The guard that keeps a written {interaction} from being changed or deleted is not in the database")) : g.on === 'D' ? fail(Sx('SayTheGuardThatKeepsAWrittenInteractionFromBein7ep3', "The guard that keeps a written {interaction} from being changed or deleted is switched off"))
      : pass(Sx('SayTheGuardIsOnAnInteractionOnceWrittenIsNeverC36je', "The guard is on: {an interaction}, once written, is never changed or deleted"));
  },
  async TestInteractionsRead(x) {
    const [r] = await x.q(`SELECT (SELECT count(*) FROM (SELECT id FROM mench.active_links ORDER BY id DESC LIMIT 3000) l WHERE NOT EXISTS (SELECT 1 FROM mench.interactions c WHERE c.id = l.id)) AS links,
      (SELECT count(*) FROM (SELECT version FROM mench.active_entities ORDER BY version DESC LIMIT 1000) u WHERE NOT EXISTS (SELECT 1 FROM mench.interactions c WHERE c.id = u.version)) AS entities,
      (SELECT count(*) FROM (SELECT version FROM mench.active_intents ORDER BY version DESC LIMIT 1000) p WHERE NOT EXISTS (SELECT 1 FROM mench.interactions c WHERE c.id = p.version)) AS intents`);
    const lost = [N(r.links) && (N(r.links) === 1 ? Sx('Say1Link0ilm', "1 {link}") : Sx('SayLinks0a8w', "{} {links}", N(r.links))), N(r.entities) && (N(r.entities) === 1 ? Sx('Say1Entity3xke', "1 {entity}") : Sx('SayEntities8fr6', "{} {entities}", N(r.entities))), N(r.intents) && (N(r.intents) === 1 ? Sx('Say1Intent2zao', "1 {intent}") : Sx('SayIntents0htp', "{} {intents}", N(r.intents)))].filter(Boolean);
    return lost.length ? fail(Sx('SayAmongTheNewestThePagesReadGoBackToNoInteract06kl', "Among the newest the pages read, {} go back to no {interaction}: what the pages show and what {Mench} holds have come apart", lost.join(', '))) : pass(Sx('SayTheNewest3000Links1000EntitiesAnd1000Intents0cka', "The newest 3,000 {links}, 1,000 {entities} and 1,000 {intents} each go back to their {interaction}"));
  },
  // every interaction says through which app it was written (apps/6287.layer.js)
  async TestInteractionsNameTheirApp(x) {
    const [r] = await mench.interactions(x.q, { if: "c.time > now() - interval '1 hour'" }, 'count(*) AS n, count(*) FILTER (WHERE c.entity_app = 0) AS none, max(c.id) FILTER (WHERE c.entity_app = 0) AS last');
    return N(r.none) ? fail(Sx('SayOfTheInteractionsOfTheLastHourDoNotSayThroug193t', "{} of the {} {interactions} of the last hour do not say through which {app} they were made. The last is {}", N(r.none), N(r.n), String(r.last))) : pass(Sx('SayEachOfTheInteractionsOfTheLastHourSaysThroug7b1v', "Each of the {} {interactions} of the last hour says through which {app} it was made", N(r.n)));
  },
  async TestInteractionWriter(x) {
    const [f] = await x.q(`SELECT (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'mench' AND p.proname = ANY($1)) AS there,
      (SELECT coalesce(max(extract(epoch FROM now() - a.xact_start)), 0) FROM pg_locks l JOIN pg_stat_activity a ON a.pid = l.pid WHERE l.locktype = 'advisory' AND l.objid = 64167 AND l.granted) AS held`, [['append', 'takedown', 'interactions_guard']]);
    if (N(f.there) < 3) return fail(Sx('SayMenchsOwnFunctionsAreNotAllInTheDatabaseOfAp3fh7', "{Mench}'s own functions are not all in the database: {} of append, takedown and interactions_guard were found", f.there));
    return N(f.held) > 60 ? fail(Sx('SaySomethingHasBeenWritingOnMenchForSecondsNoth29r3', "Something has been writing on {Mench} for {} seconds. Nothing else can be written until it is done", (Math.round(N(f.held))))) : pass(N(f.held) > 0 ? Sx('SayTheFunctionIsThereAndTheWriterAtWorkHasHeldI5aal', "The function is there, and the writer at work has held its turn for {} seconds", N(f.held).toFixed(1)) : Sx('SayTheFunctionIsThereAndNoWriterHoldsItsTurn4wi2', "The function is there, and no writer holds its turn"));
  },
  async TestNewestInteraction(x) {
    const [a] = await mench.interactions(x.q, {}, 'id, time', 'id DESC', 1), read = async () => { const got = await x.get('/api/stats'); return [got, got.data && got.data.last]; }; let [got, last] = await read();
    if (last && N(last.id) < N(a.id)) { await pause(x, 1500); [got, last] = await read(); }      // the count it has is given at once, while a new one is made (apps/33292.js): what comes a moment later is the new one
    if (got.status !== 200 || !last) return fail(Sx('SayMenchInNumbersWasNotAnswered6wb6', "{Mench} in numbers was not answered: {}", (got.status || got.error)));
    // an interaction written in the last few seconds may not be in the numbers yet: they are read again at most once a second
    return N(last.id) >= N(a.id) || x.now() - new Date(a.time).getTime() < 5000 ? pass(Sx('SayInteractionsTheNewestWritten8tsd', "{} {interactions}, the newest written {}", N((got.data.total || {}).count).toLocaleString('en-US'), (ago(last.time, x.now()))))
      : fail(Sx('SayEveryoneIsToldTheNewestInteractionIsAndMench439s', "Everyone is told the newest {interaction} is {}, and {Mench} holds {}, written {}: the pages are not being told when something is written", last.id, a.id, (ago(a.time, x.now()))));
  },
  // Every number the site decides by is an entity on Mench with a number on it (numbers.js). One that is not goes on as it last was, and is said here; and so is one that nothing goes by any more
  async TestNumbersThatDecide(x) {
    const n = await x.numbers(), off = [...n.lost, ...n.missing];
    return off.length ? fail(off.length === 1 ? Sx('SayHasNoNumberOnItsListTheSiteGoesOnWithTheLast2py3', "@{} has no number on its list. The {site} goes on with the last it had", off[0]) : Sx('SayHaveNoNumberOnTheirListsTheSiteGoesOnWithThe85v9', "{} have no number on their lists: {}. The {site} goes on with the last they had", off.length, list(off.map(h => '@' + h))))
      : n.idle && n.idle.length ? fail(Sx('SayOnTheListsOfNumbersAndNothingGoesByThemAnyMo1ztp', "On the lists of numbers, and nothing goes by them any more: {}", list(n.idle.map(h => '@' + h))))
      : pass(Sx('SayAllNumbersTheSiteDecidesByAreOnMench0k6f', "All {} numbers the {site} decides by are on {Mench}", n.asked));
  },
  // What tells one link from another is said by an entity it names (named.js). One that is gone leaves the links that say it unread
  async TestWhatLinksSay(x) {
    const n = await x.linksSay(); return n.missing.length ? fail(Sx('SayOfTheEntitiesThatLinksSaySomethingByAreNotOn382i', "{} of the {} {entities} that {links} say something by are not on {Mench}: {}", n.missing.length, n.asked, list(n.missing.map(h => '@' + h)))) : pass(Sx('SayAllEntitiesThatLinksSaySomethingByAreOnMench7dpv', "All {} {entities} that {links} say something by are on {Mench}", n.asked));
  },
  // What a loop or an agent works with is named by its intent, so that whoever reads one sees it, and each app shows what works on it (apps/3904406.run.js, apps/7694826.store.js)
  async TestWhatWorksIsTied(x) {
    const { loops, agents } = await x.untied(), off = [...loops.bare, ...agents.bare];
    return off.length ? fail(Sx('SayIntentsOfLoopsAndAgentsNameNothingOfWhatThey29i0', "{} {intents} of {loops} and {agents} name nothing of what they work with: {}. Name there the {app}, the {connector} or the {agent} each needs, with what for", off.length, list(off.map(h => '#' + h))))
      : pass(Sx('SayAllLoopsMenchKeepsAndAllIntentsOfTheAgentsNa1ls4', "All {} {loops} {Mench} keeps and all {} {intents} of the {agents} name what they work with", loops.n, agents.n));
  },
  // The locked copy of all of Mench, made every night (apps/7880109.js): it is there, was read back, and is no older than a night
  async TestInteractionsCopied(x, m) {
    const c = await (m.copy = m.copy || x.copy()), n = c.night; if (!c.on) return pass(Sx('SayThisSiteKeepsNoFilesSoItKeepsNoCopyEither6r61', "This {site} keeps no files, so it keeps no copy either"));
    if (!n) return x.now() - x.started < 3 * 3600000 ? pass(Sx('SayTheFirstCopyIsOnItsWay', "The first copy is on its way")) : fail(Sx('SayThereIsNoCopyOfMenchInTheBucket1v62', "There is no copy of {Mench} in the bucket"));
    const said = Sx('SayInteractionsLieLockedInFilesMadeAndReadBack6fcj', "{} {interactions} lie locked in {} files ({}), made {} and read back", n.interactions.toLocaleString('en'), n.blocks.length, size(n.blocks.reduce((a, b) => a + b.bytes, 0)), ago(n.at, x.now()));
    return x.now() - Date.parse(n.at) > 30 * 3600000 ? fail(said + '. ' + Sx('SayACopyIsMadeEveryNightSoOneIsMissing542u', "A copy is made every night, so one is missing")) : pass(said);
  },
  // ...and that night, everything the pages read was made again from every interaction and compared, line by line (mench.compare)
  async TestInteractionCaches(x, m) {
    const c = await (m.copy = m.copy || x.copy()), k = c.night && c.night.caches; if (!k) return pass(Sx('SayNothingWasComparedYet', "Nothing was compared yet"));
    const off = k.rows.filter(r => N(r.held) !== N(r.same) || N(r.lacks) || N(r.extra) || N(r.differ)), held = name => N((k.rows.find(r => r.cache === name) || {}).held).toLocaleString('en');
    return off.length ? fail(Sx('SayWhatThePagesReadAndWhatWasWrittenHaveComeApa7rsr', "What the pages read and what was written have come apart, {}: {}", ago(k.at, x.now()), list(off.map(r => r.cache + ' ' + N(r.same).toLocaleString('en') + ' / ' + N(r.held).toLocaleString('en')))))
      : pass(Sx('SayEntitiesIntentsAndLinksSaidWhatTheInteractio3hgp', "{} {entities}, {} {intents} and {} {links} said what the {interactions} say, {}", held('entities'), held('intents'), held('links'), ago(k.at, x.now())));
  },
  // ...and no intent stands open that is for somebody who is gone: a deletion leaves it closed (readers.js, opened)
  async TestClosedStays(x, m) {
    const c = await (m.copy = m.copy || x.copy()), k = c.night && c.night.caches; if (!k || !k.open) return pass(Sx('SayNothingWasComparedYet', "Nothing was compared yet"));
    return k.open.length ? fail(Sx('SayOpenToEveryoneThoughWhomTheyWereForIsGoneNam7gmz', "Open to everyone, though whom they were for is gone. Name who reads each instead: {}", list(k.open.map(h => '#' + h), 20))) : pass(Sx('SayNoIntentWasOpenedByADeletion0mdz', "No {intent} was opened by a deletion, {}", ago(k.at, x.now())));
  },

  async TestDatabaseAnswers(x) {
    const t = x.now(); await x.q('SELECT 1'); const ms = x.now() - t;
    return ms > 400 ? fail(Sx('SayItTookMsToAnswerAQuestionThatReadsNothing6hzh', "It took {} ms to answer a question that reads nothing", ms)) : pass(Sx('SayInMs27r2', "In {} ms", ms));
  },
  async TestDatabaseRoom(x, m) {
    // One look can fall in the moment a few pages asked at once. The first look is the one taken before this run asked
    // anything itself; a page is waiting only if one still is at the next look, and the one after: three looks, a second apart.
    let p = m.room || x.room();
    for (let i = 0; i < 2 && p.waiting > 0 && p.total >= p.most; i++) { await pause(x, 900); p = x.room(); }
    return p.waiting > 0 && p.total >= p.most ? fail((p.waiting === 1 ? Sx('Say1PageIsWaitingForAConnectionAllAreTaken63m7', "1 page is waiting for a connection: all {} are taken", p.total) : Sx('SayPagesAreWaitingForAConnectionAllAreTaken26fk', "{} pages are waiting for a connection: all {} are taken", p.waiting, p.total))) : pass(Sx('SayOfConnectionsAreFreeOfAtMost08bq', "{} of {} connections are free, of {} at most", p.idle, p.total, p.most));
  },
  async TestDatabaseIndexes(x) {
    const rows = await x.q(`SELECT c.relname AS name FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND (NOT i.indisvalid OR NOT i.indisready) AND NOT EXISTS (SELECT 1 FROM pg_stat_progress_create_index w WHERE w.relid = i.indrelid) ORDER BY 1`);
    const [n] = await x.q(`SELECT count(*) AS n FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid JOIN pg_namespace ns ON ns.oid = c.relnamespace WHERE ns.nspname = 'mench'`);
    return rows.length ? fail((rows.length === 1 ? Sx('Say1IndexWasLeftHalfBuiltAndAreNotUsed4ldw', "1 index was left half built and are not used: {}", list(rows.map(r => r.name))) : Sx('SayIndexesWereLeftHalfBuiltAndAreNotUsed381r', "{} indexes were left half built and are not used: {}", rows.length, list(rows.map(r => r.name))))) : pass(Sx('SayIndexesEachWhole9grp', "{} indexes, each whole", n.n));
  },
  async TestDatabaseQuick(x) {
    const rows = await x.q(`SELECT round(extract(epoch FROM now() - query_start)) AS s, left(regexp_replace(query, '\\s+', ' ', 'g'), 80) AS asks FROM pg_stat_activity
      WHERE datname = current_database() AND usename = current_user AND state = 'active' AND pid <> pg_backend_pid() AND application_name <> $1 AND now() - query_start > make_interval(secs => $2) ORDER BY query_start LIMIT 5`, [SLOWLY, LASTS.stuck]);      // but for a reading of all of Mench, which takes its time and says so
    // only the opening words of a question are said: enough to find it, and it holds no value
    return rows.length ? fail((rows.length === 1 ? Sx('Say1QuestionHasBeenRunningForMoreThanSeconds920s', "1 question has been running for more than {} seconds: {}", LASTS.stuck, rows.map(r => r.s + ' s, "' + String(r.asks).replace(/'[^']*'/g, '\'…\'').slice(0, 60) + '…"').join('; ')) : Sx('SayQuestionsHaveBeenRunningForMoreThanSeconds3zfw', "{} questions have been running for more than {} seconds: {}", rows.length, LASTS.stuck, rows.map(r => r.s + ' s, "' + String(r.asks).replace(/'[^']*'/g, '\'…\'').slice(0, 60) + '…"').join('; ')))) : pass(Sx('SayNoneIsRunningForLong', "None is running for long"));
  },

  async TestDatabaseConnections(x) {
    const [r] = await x.q(`SELECT (SELECT count(*) FROM pg_stat_activity WHERE datid IS NOT NULL) AS used, (SELECT count(*) FROM pg_stat_activity WHERE datname = current_database() AND usename = current_user) AS own,
      current_setting('max_connections')::int - coalesce(nullif(current_setting('superuser_reserved_connections', true), '')::int, 0) AS most, pg_database_size(current_database()) AS size`);
    const used = N(r.used), most = N(r.most), own = N(r.own), holds = size(N(r.size));
    if (!most) return pass(Sx('SayConnectionsAreInUseTheDatabaseDoesNotSayHowM16e0', "{} connections are in use; the database does not say how many it takes. It holds {}", used, holds));
    return used > most * LASTS.taken
      ? fail(Sx('SayOfTheConnectionsTheDatabaseTakesAreInUseOfTh1wso', "{} of the {} connections the database takes are in use, {} of them this {site}'s: once all are taken, nothing new can connect, and that includes a new server at the next deploy", used, most, own))
      : pass(Sx('SayOfConnectionsAreInUseOfThemThisSitesTheDatab34wf', "{} of {} connections are in use, {} of them this {site}'s. The database holds {}", used, most, own, holds));
  },
  async TestDatabaseTransactions(x) {
    const rows = await x.q(`SELECT round(extract(epoch FROM now() - xact_start) / 60) AS min, coalesce(nullif(application_name, ''), '') AS by FROM pg_stat_activity
      WHERE datname = current_database() AND state IN ('idle in transaction', 'idle in transaction (aborted)') AND now() - xact_start > make_interval(secs => $1) AND pid <> pg_backend_pid() ORDER BY xact_start LIMIT 5`, [LASTS.open]);
    return rows.length ? fail((rows.length === 1 ? Sx('Say1ChangeToTheDatabaseWasLeftHalfMade3kl2', "1 change to the database was left half made: {}", rows.map(r => Sx('SayMinutesAgoBy0you', "{} minutes ago, by {}", r.min, r.by ? clip(r.by, 40) : Sx('SayAConnectionWithNoName4x3z', "{a connection} with no name"))).join('; ')) : Sx('SayChangesToTheDatabaseWereLeftHalfMade1850', "{} changes to the database were left half made: {}", rows.length, rows.map(r => Sx('SayMinutesAgoBy0you', "{} minutes ago, by {}", r.min, r.by ? clip(r.by, 40) : Sx('SayAConnectionWithNoName4x3z', "{a connection} with no name"))).join('; '))))
      : pass(Sx('SayNoneIsLeftOpen', "None is left open"));
  },

  async TestNothingSealed(x) {
    const n = await x.bareKeys();
    return n ? fail(n === 1 ? Sx('Say1KeyOrTokenOfAConnectionIsNotLocked2iiy', "1 key or token of {a connection} is not locked") : Sx('SayKeysAndTokensOfConnectionsAreNotLocked1lbh', "{} keys and tokens of {connections} are not locked", n)) : pass(Sx('SayEveryKeyPasswordAndTokenOfAConnectionLiesLoc466t', "Every key, password and token of {a connection} lies locked, older ones too"));
  },
  async TestSiteKeyReady(x) {
    const k = await x.keys();
    if (!k) return fail(Sx('SayTheSiteKeyCouldNotBeReadTheSettingMENCHSITEK99n8', "The {site} key could not be read: the setting MENCH_SITE_KEY holds none"));
    // where it is read from
    return pass(await x.keyKept() === 'setting' ? Sx('SayReadFromTheSettingMENCHSITEKEYAndKeptNowhere863c', "Read from the setting MENCH_SITE_KEY and kept nowhere in the database: sessions, sign-in codes and fingerprints are made from it, and the keys of {connections} are locked with it")
      : Sx('SayAKeyForThisRunOnlyEverySignInEndsWhenTheServ67ze', "A key for this run only: every sign-in ends when the server stops"));
  },
  async TestPrivateListed(x) {
    const p = await x.privates();
    return !p.id ? fail(Sx('SayPrivateValuesIsNotOnMenchYetNothingBeyondThe3u0g', "{@PrivateValues} is not on {Mench} yet: nothing beyond the contacts and the old service secrets is kept from lists"))
      : pass(Sx('SayPrivateValuesListsFieldsEmailsPhoneNumbersAn98a9', "{@PrivateValues} lists {} fields; emails, phone numbers and the old service secrets are kept the same way", p.fields));
  },

  // whoever signs in by an email or a phone is one person: nobody else holds it (apps/7660794.js)
  async TestNobodyStandsTwice(x) {
    const { groups, apart } = await x.shared(), who = g => g.entities.slice(0, 4).map(u => '@' + u.handle).join(' = ') + (g.entities.length > 4 ? ' …' : '');
    return groups.length ? fail(Sx('SayShareAnEmailAddressOrAPhoneNumberWithNobodyS5d3n', "Share an email address or {a phone number} with nobody saying that they are different people: {}. Merge each into one, in the menu of its page, or block {@UniquePerUser} as the one", list(groups.map(who), 6)))
      : pass(Sx('SayNobodySharesAnEmailAddressOrAPhoneNumberWith58eb', "Nobody shares an email address or {a phone number} with somebody else, but for {} {entities} said to be different people", apart));
  },

  async TestWordsHeld(x) {
    const w = x.words();
    return !w.want ? fail(Sx('SayTheTextsOfThePageHaveNotBeenReadYet', "The texts of the page have not been read yet")) : w.held < w.want ? fail(Sx('SayOfTheTextsThePageWritesAreNotEntitiesOnMench7shg', "{} of the {} texts the page writes are not {entities} on {Mench}: they are shown as the code has them, and cannot be changed there", (w.want - w.held), w.want)) : pass(Sx('SayOfTextsInLists8vvl', "{} of {} texts, in {} lists", w.held, w.want, w.lists));
  },
  async TestIconsHeld(x) {
    const i = await x.icons();
    return i.missing.length ? fail((i.missing.length === 1 ? Sx('Say1IconHasNoEntityOnMench7rhh', "1 icon has no {entity} on {Mench}: {}", list(i.missing.map(h => '@' + h))) : Sx('SayIconsHaveNoEntityOnMench3jp6', "{} icons have no {entity} on {Mench}: {}", i.missing.length, list(i.missing.map(h => '@' + h))))) : pass(Sx('SayIconsEachAnEntity819e', "{} icons, each {an entity}", i.want));
  },
  async TestNamesHeld(x) {
    const n = await x.names();
    return n.missing.length ? fail((n.missing.length === 1 ? Sx('Say1NameThePagesBorrowHasNoEntityOnMenchSoThePa2j0y', "1 name the pages borrow has no {entity} on {Mench}, so the page shows the {handle} instead: {}", list(n.missing.map(h => '@' + h))) : Sx('SayNamesThePagesBorrowHaveNoEntityOnMenchSoTheP8z7y', "{} names the pages borrow have no {entity} on {Mench}, so the page shows the {handle} instead: {}", n.missing.length, list(n.missing.map(h => '@' + h)))))
      // what the texts call a thing by its entity (apps/7780728.js): one that has none is said as the code has it, and nobody can rename it
      : n.bare.length ? fail(Sx('SaySaidByTheTextsAndNoEntityOnMenchSoRenamingCh8cd1', "Said by the texts and no {entity} on {Mench}, so renaming changes nothing: {}", list(n.bare.map(h => '@' + h))))
      : pass(Sx('SayNamesAndTermsEachAnEntity2as5', "{} names and {} terms, each {an entity}", n.want, n.terms));
  },
  async TestTypesHeld(x) {
    const t = await x.types();
    return t.loose.length ? fail(Sx('SayLinksStandOfATypeUnderNoneOfTheFourKindsOfLi26h9', "{Links} stand of a type under none of the four kinds of {link}: {}", list(t.loose))) : t.missing.length ? fail((t.missing.length === 1 ? Sx('Say1TypeHasNoEntityOnMench6ty4', "1 type has no {entity} on {Mench}: {}", list(t.missing)) : Sx('SayTypesHaveNoEntityOnMench85o6', "{} types have no {entity} on {Mench}: {}", t.missing.length, list(t.missing)))) : pass(Sx('SayTypesEachAnEntityAndEveryLinkThatStandsIsOfA6mpj', "{} types, each {an entity}, and every {link} that stands is of a type under one of the four kinds", t.want));
  },
  async TestMenuHeld(x) {
    const menu = await x.menu(), has = k => menu.filter(e => e.says && e.says[k]).length, plain = menu.filter(e => !e.says.profile && !e.says.button && !e.says.fold && !e.says.foot).length;
    const lacks = [!plain && Sx('SayAnEntryForEveryone6ydm', "an entry for everyone"), !has('profile') && Sx('SayTheMembersOwnProfile3yyd', "the {member}'s own {profile}"), !menu.some(e => e.says.button && !e.says.visitor && !e.says.admin) && Sx('SayTheButtonForAMember2b4m', "the button for {a member}"), !menu.some(e => e.says.button && e.says.visitor) && Sx('SayTheButtonForAVisitor2qju', "the button for a visitor")].filter(Boolean);
    return !menu.length ? fail(Sx('SayMenchHoldsNoLeftMenuThePageFallsBackOnTheFew27q2', "{Mench} holds no {@LeftMenu}: the page falls back on the few entries the code keeps")) : lacks.length ? fail(Sx('SayTheLeftMenuLacks2z7m', "The {left menu} lacks {}", lacks.join(', '))) : pass(Sx('SayEntriesUnderLeftMenu5ne4', "{} entries under {@LeftMenu}", menu.length));
  },
  // Each number of the left menu is one this server can count, and each app with a page stands under one or among the apps without (apps/7950527.js)
  async TestMenuNumbers(x) {
    const n = await x.menuNumbers(); if (!n.counts) return fail(Sx('SayMenchHoldsNothingTheLeftMenuCouldCount', "{Mench} holds nothing the {left menu} could count"));
    return n.unknown.length ? fail(Sx('SayAmongTheNumbersOfTheLeftMenuAndNothingTheSer3ivv', "Among the numbers of the {left menu}, and nothing the server can count: {}", list(n.unknown.map(h => '@' + h))))
      : n.silent.length ? fail(Sx('SayUnderNoNumberOfTheLeftMenuNorAmongTheAppsWit1y2l', "Under no number of the {left menu}, nor among the {apps} without one: {}", list(n.silent.map(b => '@' + b)))) : pass(Sx('SayNumbersEachCountedAndNoAppLeftOut47jm', "{} numbers, each counted, and no {app} left out", n.counts));
  },
  async TestModelHeld(x, m) {
    const i = await (m.importer = m.importer || x.importer());
    return i.ready ? pass(Sx('SayEveryKindProfileFieldAndChoiceIsOnMench7bqp', "Every kind, {profile}, field and choice is on {Mench}")) : fail((i.lacks.length === 1 ? Sx('SayMenchLacks1EntityOfTheModel3hch', "{Mench} lacks 1 {entity} of the model: {}", list(i.lacks)) : Sx('SayMenchLacksEntitiesOfTheModel0urn', "{Mench} lacks {} {entities} of the model: {}", i.lacks.length, list(i.lacks))));
  },
  async TestAppsHeld(x) {
    const a = await x.pagesHeld();
    return a.missing.length ? fail((a.missing.length === 1 ? Sx('Say1PageHasNoAppOnMenchSoNoAddress4skm', "1 page has no {app} on {Mench}, so no address: {}", list(a.missing)) : Sx('SayPagesHaveNoAppOnMenchSoNoAddress8blf', "{} pages have no {app} on {Mench}, so no address: {}", a.missing.length, list(a.missing)))) : pass(Sx('SayPagesEachAnAppUnderApps0dlx', "{} pages, each {an app} under {@apps}", a.want));
  },

  async TestSkillsHeld(x) {
    const s = x.skills(), said = [...s.missing.map(k => '#' + k), ...s.troubles.map(t => '#' + t.skill + ' (' + t.why + ')')];
    return said.length ? fail(Sx('SayTheSiteIsWithoutTheseSkillsOrReadsThemAsThey2n4g', "The {site} is without these {skills}, or reads them as they were before their last change: {}", list(said))) : pass(Sx('SaySkillsEachAnIntentReadAgain1ium', "{} {skills}, each {an intent}, read again {}", s.of, ago(s.at, x.now())));
  },
  // Both ways between the code and Mench: each file is of an entity in force, by the number in its name or in its first lines, and each app this code draws has a file of its own (apps/6287.code.js)
  async TestCodeMapped(x) {
    const c = await x.whose();
    return c.strange.length ? fail(Sx('SayTheseFilesSayTheNumberOfNoEntityOnMench962k', "These files say the number of no {entity} on {Mench}: {}", list(c.strange))) : c.bare.length ? fail(Sx('SayTheCodeDrawsTheseAppsAndNoFileOfItSaysTheirN89zv', "The code draws these {apps}, and no file of it says their number: {}", list(c.bare.map(b => '@' + b))))
      : pass(Sx('SayFilesEachOfOneOfEntitiesAndEveryAppTheCodeDr8v3i', "{} files, each of one of {} {entities}, and every {app} the code draws has its own", c.files, c.entities));
  },
  async TestSourcesHeld(x) {
    const gone = x.lacking();
    return gone.length ? fail(Sx('SayTheCodeLookedForTheseAndMenchHoldsNoEntityBo66ie', "The code looked for these and {Mench} holds no {entity} born so: {}", list(gone.map(h => '@' + h)))) : pass(Sx('SayEveryOneItLookedForIsThere', "Every one it looked for is there"));
  },

  async TestPageProfile(x) {
    const site = await x.site(), got = await x.get('/@' + encodeURIComponent(site.handle));
    return shell(got, '/@' + site.handle);
  },
  async TestPagePost(x) {
    const [p] = await mench.intents(x.q, { body: mench.SOME, hashtag: { match: '^[A-Za-z0-9_]+$' }, if: 'NOT EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_type = ANY(:x::bigint[]))', given: { x: x.limits || [] } }, 'p.hashtag', 'p.id DESC', 1);
    if (!p) return pass(Sx('SayMenchHoldsNoIntentEveryoneMayRead', "{Mench} holds no {intent} everyone may read"));
    return shell(await x.get('/' + encodeURIComponent(p.hashtag)), '/' + p.hashtag);
  },
  async TestPageData(x) {
    const asked = ['/site.json', '/api/legend', '/api/apps', '/api/stats', '/numbers.json', '/api/search?q=mench'], bad = [];
    let slow = 0;
    for (const path of asked) { const got = await x.get(path); slow = Math.max(slow, got.ms || 0); if (got.status !== 200 || !got.data) bad.push(Sx('SayAnswered2639', "{} answered {}", path, (got.status || got.error))); }
    return bad.length ? fail(bad.join('; ')) : pass(Sx('SayAnsweredTheSlowestInMs54tx', "{} answered, the slowest in {} ms", asked.length, slow));
  },

  async TestAPIDocuments(x) {
    const asked = [['/api.md', 'text/markdown'], ['/openapi.json', 'json'], ['/about.md', 'text/markdown'], ['/llms.txt', 'text/plain'], ['/robots.txt', 'text/plain'], ['/healthz', 'text/plain']], bad = [];
    for (const [path, type] of asked) { const got = await x.get(path); if (got.status !== 200 || !String(got.type).includes(type) || !(got.bytes > 1)) bad.push(got.status === 200 ? Sx('SayAnsweredAs22zn', "{} answered {} as {}", path, got.status, (got.type || Sx('SayNothing4bon', "nothing"))) : Sx('SayAnswered2639', "{} answered {}", path, (got.status || got.error))); }
    return bad.length ? fail(bad.join('; ')) : pass(asked.map(a => a[0]).join(', '));
  },
  async TestAPIAgents(x) {
    const bad = [], site = await x.site();
    for (const path of ['/.well-known/oauth-protected-resource/mcp', '/.well-known/oauth-authorization-server']) { const got = await x.get(path); if (got.status !== 200 || !got.data) bad.push(Sx('SayAnswered2639', "{} answered {}", path, (got.status || got.error))); }
    // an agent that has not signed anyone in is told where to: that refusal is the answer looked for
    const mcp = await x.get('/mcp', { method: 'POST', body: { jsonrpc: '2.0', id: 1, method: 'tools/list' } });
    if (![200, 401].includes(mcp.status)) bad.push(Sx('SayAnswered2639', "{} answered {}", '/mcp', (mcp.status || mcp.error)));
    return bad.length ? fail(bad.join('; ')) : pass(mcp.status === 401 ? Sx('SayMcpAsksAnAgentToSignAMemberInAndBothDocument01g3', "/mcp asks {an agent} to sign {a member} in, and both documents of {} are served", (site.host || Sx('SayThisSite8caw', "this {site}"))) : Sx('SayMcpAnswersAndBothDocumentsOfAreServed9m2h', "/mcp answers, and both documents of {} are served", (site.host || Sx('SayThisSite8caw', "this {site}"))));
  },

  // Pressed through by GitHub every night (tools/iphone.js), and every superpower tried (tools/superpowers.js)
  TestMenuOnAnIPhone: x => nightly(x, x.iphone, (day, says, page) => Sx('SayOnItDidNotDoAsItShouldWhatTheIPhoneShowed8jej', "On {} it did not do as it should: {}. What the iPhone showed: {}", day, says, page), (day, page) => Sx('SayItWasNotTriedSinceAsTheIPhoneDidNotAnswer6d0y', "It was not tried since {}, as the iPhone did not answer: {}", day, page)),
  TestEverySuperpower: x => nightly(x, x.superpowers, (day, says, page) => Sx('SayOnADoorStoodOpenThatShouldBeShutOrWasShutTha1g4h', "On {} a door stood open that should be shut, or was shut that should be open: {}. All of it: {}", day, says, page), (day, page) => Sx('SayItWasNotTriedSince67nd', "It was not tried since {}: {}", day, page)),
  async TestEmailGoes(x) {
    const e = await x.email();
    if (!e.set) return fail(Sx('SayNoAmazonWebServicesConnectionServesThisSiteS0gd9', "No {Amazon Web Services} {connection} serves this {site}, so no sign-in code and no {message} can be emailed: connect one in {Connectors} and set the {site} to use it"));
    const by = Sx('SayThroughTheConnection3h4e', ", through the {connection} @{}", e.via);
    if (e.error) return fail(Sx('SayAmazonSESDidNotAnswer8q9c', "Amazon SES did not answer: {}", e.error));
    if (e.unasked) return pass(Sx('SayTheKeyIsSetItMaySendAndIsNotAllowedToSayHowT3gcd', "The key is set. It may send, and is not allowed to say how the account stands (ses:GetAccount)") + by);
    if (!e.sending) return fail(Sx('SayAmazonSESHasStoppedThisAccountFromSending8x6d', "Amazon SES has stopped this account from sending"));
    return e.max > 0 && e.sent >= e.max ? fail(Sx('SayTheDaysAllowanceOfEmailsIsUsedUp0408', "The day's allowance of {} emails is used up", e.max)) : pass(Sx('SayAmazonSESIsSending8m29', "Amazon SES is sending") + by + (e.max > 0 ? Sx('SayOfInTheLastDay2stu', ": {} of {} in the last day", Math.round(e.sent), Math.round(e.max)) : '') + (e.sandbox ? Sx('SayTheAccountIsStillInTheSandboxItReachesVerifi8cq1', ". The account is still in the sandbox: it reaches verified addresses only") : '')
      + (e.back ? Sx('SayIn30DaysAddressesTookNoMailAndPeopleReported7obl', ". In 30 days {} addresses took no mail and {} people reported an email as spam: nothing more is sent to them", e.back.bounced.late, e.back.reported.late) : '') + (e.kept === false ? Sx('SayAmazonDoesNotKeepTheAddressesThatTakeNoMailO8dvp', ". Amazon does not keep the addresses that take no mail or report one: turn that on, on the connection's line in {Connectors}") : ''));
  },
  async TestTextsGo(x) {
    const t = await x.texts();
    if (!t.set) return fail(Sx('SayNoTwilioConnectionServesThisSiteSoNoSignInCo8d15', "No {Twilio} {connection} serves this {site}, so no sign-in code can be sent as a text: connect one in {Connectors} and set the {site} to use it"));
    if (t.error) return fail(t.via ? Sx('SayTheConnectionCannotSendAText1aj0', "The {connection} @{} cannot send a text: {}", t.via, t.error) : Sx('SayTwilioDidNotAnswer7uww', "{Twilio} did not answer: {}", t.error));
    const f = t.fates, lost = f ? f.lost : 0;
    if (lost > LASTS.lost && lost > f.arrived) return fail(Sx('SayMostTextsDoNotArriveOfTheLastIn30DaysWhatTwi77gj', "Most texts do not arrive: {} of the last {} in 30 days. What {Twilio} says most: {}", lost, lost + f.arrived, f.why || '?'));
    return t.status && t.status !== 'active' ? fail(Sx('SayTwilioSaysTheAccountIs9j9x', "{Twilio} says the account is {}", t.status))
      : pass(Sx('SayTwiliosAccountIsActive6crk', "{Twilio}'s account is active") + Sx('SayThroughTheConnectionAndTextsGoOutFrom21ss', ", through the {connection} @{}, and texts go out from {}", t.via, t.from)
        + (f && f.arrived + lost ? Sx('SayIn30DaysTextsArrivedAndDidNot8iyf', ". In 30 days {} texts arrived and {} did not", f.arrived, lost) : '') + (f && f.stopped ? Sx('SayPhonesAnsweredSTOPAndGetNoText6k3a', ". {} phones answered STOP and get no text", f.stopped) : ''));
  },
  async TestFilesKept(x) {
    const f = x.files();
    if (f.off) return fail(Sx('SayUploadsAreOff23e1', "Uploads are off: {}", f.off));
    if (f.ok === null) return pass(Sx('SayNotTriedYetSinceTheServerStarted', "Not tried yet since the server started"));
    if (f.ok && f.keeps) return fail(f.keeps);
    return f.ok ? pass(Sx('SayWrittenToAndReadBack3zyr', "Written to {} and read back, {}", f.where, (ago(f.at, x.now())))) : fail(Sx('SayTheServerCouldNotWriteToWhenItTried64hz', "The server could not write to {} when it tried {}: {}", f.where, (ago(f.at, x.now())), f.why));
  },
  async TestVideoRead(x) {
    return (await x.ffmpeg()) ? pass(Sx('SayFfmpegIsOnTheServer9biq', "ffmpeg is on the server")) : fail(Sx('SayFfmpegIsNotOnTheServerAVideoIsKeptUnmeasured3ip2', "ffmpeg is not on the server: a video is kept unmeasured, and {an AI model} that cannot watch one is only told it is there"));
  },

  async TestStartedWhole(x) {
    const s = x.state;
    return s.trouble ? fail(Sx('SayTheServerCouldNotStartWhole2esu', "The server could not start whole: {}", s.trouble)) : !s.ready ? fail(Sx('SayTheServerIsStillStartingSignInIsNotOpenYet1w9v', "The server is still starting: sign-in is not open yet")) : pass(Sx('SayStartedAndSignInIsOpen8hu4', "Started {}, and sign-in is open", (ago(x.started, x.now()))));
  },
  async TestLoopsLooked(x, m) {
    const at = x.loops(), now = x.now(), whole = x.whole ? x.whole() : x.started, job = (await jobsOf(x, m)).find(j => j.key === 'JobLoops');
    // paused from Background View: no loop runs by the clock, which is what this case is there to say
    if (job && job.state === 'paused') return fail(job.by ? Sx('SayPausedLoopsInBackgroundViewNoLoopRunsByTheCl586u', "@{} paused {loops} in {Background View}: no {loop} runs by the clock until they are set going again", job.by) : Sx('SayLoopsArePausedInBackgroundViewNoLoopRunsByTh1lni', "{Loops} are paused in {Background View}: no {loop} runs by the clock until they are set going again"));
    if (!at) {
      // loops are looked at from the end of a server's start. A run whose minute came meanwhile is made up then
      if (!whole) return now - x.started < LASTS.start ? pass(Sx('SayTheServerIsStillStartingItBeganLoopsAreLooke2bqq', "The server is still starting (it began {}): {loops} are looked at once it has, and a run whose minute came meanwhile is made up then", ago(x.started, now)))
        : fail(Sx('SayTheServerHasNotFinishedStartingItBeganNoLoop2muf', "The server has not finished starting (it began {}): no {loop} is looked at until it has", ago(x.started, now)));
      return now - whole < 90000 ? pass(Sx('SayTheServerHasJustStartedTheFirstLookComesWith1m8g', "The server has just started: the first look comes within the minute")) : fail(Sx('SayLoopsHaveNotBeenLookedAtSinceTheServerStarte1e0k', "{Loops} have not been looked at since the server started, {}", (ago(x.started, now))));
    }
    return now - at > 90000 ? fail(Sx('SayLoopsWereLastLookedAtALoopWhoseMinuteCameSin9k8y', "{Loops} were last looked at {}: {a loop} whose minute came since has not run", (ago(at, now)))) : pass(Sx('SayLastLookedAt6lve', "Last looked at {}", (ago(at, now))));
  },
  async TestUpdatesLooked(x, m) {
    const c = await (m.importer = m.importer || x.importer()), at = c.looked, every = c.every || 300000;
    if (!at) return x.now() - x.started < every * 2 ? pass(Sx('SayNotDueYetTheServerLooksEveryMinutes61fa', "Not due yet: the server looks every {} minutes", (Math.round(every / 60000)))) : fail(Sx('SayConnectionsHaveNotBeenLookedAtSinceTheServer11hp', "{Connections} have not been looked at since the server started, {}", (ago(x.started, x.now()))));
    return warns.of('BackgroundJobs').says({ turns: Math.max(0, x.now() - at - 60000) / every }).includes('late') ? fail(Sx('SayConnectionsWereLastLookedAtAndAreLookedAtEve0ozf', "{Connections} were last looked at {}, and are looked at every {} minutes", (ago(at, x.now())), (Math.round(every / 60000)))) : pass(Sx('SayLastLookedAt6lve', "Last looked at {}", (ago(at, x.now()))));
  },
  async TestImportsWhole(x, m) {
    const i = await (m.importer = m.importer || x.importer()), now = x.now();
    // An import a restart cut short is taken up again as the last thing a server does at its start. Until this server has
    // come to that, one that waits is no failure: it is said, and it is one if the start does not end.
    const starting = x.resumed ? !x.resumed() && now - x.started < LASTS.start : false;
    const waits = starting ? i.troubled.filter(c => c.cut) : [], bad = i.troubled.filter(c => !waits.includes(c));
    if (bad.length) return fail(bad.map(c => '@' + c.handle + ': ' + c.why).join('; '));
    return pass(Sx('SayConnectionsImportsUnderWayNoneStoppedOnAnErr40m6', "{Connections}: {}. Imports under way: {}. None stopped on an error", i.connections, i.running || 0)
      + (waits.length ? Sx('SayCutShortByTheRestartAndTakenUpAgainAsTheServ0py3', ". Cut short by the restart, and taken up again as the server finishes starting: {}", list(waits.map(c => '@' + c.handle))) : ''));
  },
  async TestJobsRun(x, m) {
    const jobs = await jobsOf(x, m), now = x.now(), whole = x.whole ? x.whole() : x.started;
    const WHY = { late: Sx('SayHasNotHadItsTurnThoughItsTimeCame46a2', "has not had its turn though its time came"), stuck: Sx('SayHasBeenAtOneTurnForFarTooLong3v98', "has been at one turn for far too long"), failing: Sx('SayFailedItsLastTurns61ps', "failed its last turns") };
    const bad = jobs.filter(j => WHY[j.state]), paused = jobs.filter(j => j.state === 'paused'), waiting = jobs.filter(j => j.state === 'waiting');
    if (bad.length) return fail(bad.map(j => j.called + ' ' + WHY[j.state] + (j.said ? ' (' + clip(j.said, 140) + ')' : '')).join('; '));
    // a job is set going at the end of a server's start: one that still waits after that was never set going
    if (waiting.length && (whole || now - x.started >= LASTS.start)) return fail(Sx('SayWereNeverSetGoingThoughTheServerStarted8qh2', "{} were never set going, though the server started {}", list(waiting.map(j => j.called)), ago(x.started, now)));
    if (!jobs.length) return fail(Sx('SayTheServerNamesNoBackgroundJob', "The server names no {background job}"));
    return pass(Sx('SayJobsEachHadItsTurnWhenItWasDue6i3a', "{} jobs, each had its turn when it was due", jobs.length - paused.length - waiting.length)
      + (paused.length ? Sx('SayPausedInBackgroundView3e72', ". Paused in {Background View}: {}", list(paused.map(j => j.called))) : '')
      + (waiting.length ? Sx('SayWaitForTheServerToFinishStarting9shq', ". {} wait for the server to finish starting", waiting.length) : ''));
  },
  async TestLoopsWhole(x) {
    const s = await x.loopsStand(), long = s.long || [];
    // a run this server began long ago and has not ended holds its loop, and every loop after it in its round
    if (long.length) { const which = long.map(r => Sx('SayMinutes256q', "#{} ({} minutes)", r.hashtag, r.minutes)).join(', ');
      return fail(long.length === 1 ? Sx('Say1RunHasBeenGoingFarLongerThanARunTakes4ddd', "1 run has been going far longer than a run takes: {}", which) : Sx('SayRunsHaveBeenGoingFarLongerThanARunTakes2rs8', "{} runs have been going far longer than a run takes: {}", long.length, which)); }
    // A run the server before this one left unfinished is taken up at this server's first look at its loops, which comes
    // as its start ends. Until then, and for two minutes after, one that waits is said and is no failure.
    const now = x.now(), whole = x.whole ? x.whole() : x.started, starting = whole ? now - whole < 120000 : now - x.started < LASTS.start, which = list(s.waiting.map(h => '#' + h));
    if (s.waiting.length && !starting) return fail(s.waiting.length === 1 ? Sx('Say1RunWasCutOffAndHasNotBeenRunAgain06d7', "1 run was cut off and has not been run again: {}", which) : Sx('SayRunsWereCutOffAndHaveNotBeenRunAgain82jz', "{} runs were cut off and have not been run again: {}", s.waiting.length, which));
    return pass(Sx('SayLoopsPausedRunningNowSinceThisServerStartedR6lld', "{} {loops}, {} paused, {} running now. Since this server started: {} run again after being cut off, {} made up after a restart", s.loops, s.paused, s.open, s.cut, s.madeUp)
      + (s.waiting.length ? Sx('SayCutOffByTheRestartAndRunAgainAsTheServerFini2tsc', ". Cut off by the restart, and run again as the server finishes starting: {}", which) : ''));
  },

  async TestMemoryRoom(x) {
    const u = x.memory(), mb = n => Math.round(n / 1048576), part = u.most ? u.used / u.most : 0;
    return part > LASTS.memory ? fail(Sx('SayTheServerUsesOfTheMBItMayUseTheNextLargePage3rsa', "The server uses {} of the {} MB it may use ({} %): the next large page or import may stop it", mb(u.used), mb(u.most), Math.round(part * 100)))
      : pass(Sx('SayOfMBInUseMBOfItWhatTheCodeItselfHolds52ux', "{} of {} MB in use ({} %), {} MB of it what the code itself holds", mb(u.used), mb(u.most), Math.round(part * 100), mb(u.heap)));
  },
  async TestServerPrompt(x) {
    const l = x.lag(), now = x.now(), whole = x.whole ? x.whole() : x.started;
    if (!l.samples) return pass(Sx('SayNotMeasuredYetTheFirstMeasureComesTenSeconds5f4a', "Not measured yet: the first measure comes ten seconds after a start"));
    const said = Sx('SayAtMostMsLateInTheLastMinuteMsOnAverage7oqx', "at most {} ms late in the last minute, {} ms on average", l.max, l.mean);
    // a start reads all of Mench and writes what the code names: the server is held up by it, and that ends with the start
    if ((!whole || now - whole < 60000) && now - x.started < LASTS.start) return pass(Sx('SayTheServerIsStartingWhichHoldsItUp6v4s', "The server is starting, which holds it up: {}", said));
    return l.max > LASTS.held || l.mean > LASTS.average ? fail(Sx('SayTheServerWasHeldUpByItsOwnWorkAndEveryPageWa91ig', "The server was held up by its own work, and every page waited meanwhile: {}", said)) : pass(said.charAt(0).toUpperCase() + said.slice(1));
  },
  async TestAnswersWhole(x) {
    const a = x.answers();
    return a.bad >= LASTS.failed && a.bad > a.total * LASTS.share
      ? fail(Sx('SayOfTheAnswersOfTheLastMinutesWereAnErrorOfThe35xp', "{} of the {} answers of the last {} minutes were an error of the server. The last: {}", a.bad, a.total, a.minutes, a.last.map(e => e.status + ' ' + e.path).join(', ')))
      : pass(Sx('SayAnswersInTheLastMinutesOfThemAnErrorOfTheSer2vpg', "{} answers in the last {} minutes, {} of them an error of the server", a.total, a.minutes, a.bad) + (a.bad ? ' (' + a.last.map(e => e.status + ' ' + e.path).join(', ') + ')' : '')
        + (a.early ? Sx('SayWereToldTheServerWasNotReadyYetWhileItStarte1y19', ". {} were told the server was not ready yet, while it started", a.early) : ''));
  },
  // an error that comes back again and again, whatever it is: the log alone would be the only one to know (3904955.errors.js)
  async TestErrorsQuiet(x) {
    const again = await x.errors();      // (of a page, 3904955.broke.js: what the apps it broke in and the kinds of devices are called)
    return again.length ? fail(again.map(e => (e.on ? Sx('SayBrokeTimesWithinADayOn5f5q', "{} broke {} times within a day, on {}: {}", e.app.join(', ') || Sx('SayAPage', "A page"), e.times, e.on.join(', '), e.kind) : Sx('SayTimesWithinADay9oig', "{} times within a day: {}", e.times, e.kind))).join('; ')) : pass(Sx('SayNoErrorCameAgainAndAgainWithinTheLastDay', "No error came again and again within the last day"));
  },
  // A chat that builds Mench keeps what it knows on Mench, so that another one goes on where it stopped (https://mench.com/KeepWhatYourChatKnowsOnMench). One that worked lately and wrote none of it down since is named here.
  // It is nobody's fault and that chat's to do: the case waits, and fails nothing
  async TestChatsKeepTheirMemory(x) {
    const all = await x.chats(), now = x.now(), DAY = 86400000, since = (/** @type {any} */ t) => (t ? now - new Date(t).getTime() : Infinity);
    const worked = all.filter(c => since(c.active) < MOST.chatDays * DAY), behind = worked.filter(c => !c.knows || new Date(c.active).getTime() - new Date(c.knows).getTime() > MOST.chatHours * 3600000);
    return behind.length ? waits(Sx('SayOfTheChatsThatWorkedInTheLastDaysDidNotWrite4uuq', "{} of the {} chats that worked in the last {} days did not write down what they know since: {}", behind.length, worked.length, MOST.chatDays, list(behind.map(c => c.name))))
      : pass(Sx('SayAllChatsThatWorkedInTheLastDaysWroteDownWhat764b', "All {} chats that worked in the last {} days wrote down what they know", worked.length, MOST.chatDays));
  },
  async TestServerSteady(x) {
    const starts = await x.starts(), now = x.now(), code = x.code(), HOUR = 3600000;
    const hour = starts.filter(s => now - new Date(s.at).getTime() < HOUR), same = hour.filter(s => s.code === code);
    // a server that starts twice under one name was stopped and started again where it stood: it stopped by itself
    const names = new Map(); for (const s of hour) if (s.server) names.set(s.server, (names.get(s.server) || 0) + 1);
    const twice = [...names].filter(([, n]) => n > 1);
    if (twice.length) return fail(Sx('SayAServerStoppedByItselfAndWasStartedAgainInTh31us', "A server stopped by itself and was started again, in the last hour: {}. Its log says why", twice.map(([name, n]) => Sx('SayTimes9ga0', "{} {} times", name, n)).join(', ')));
    if (same.length >= 6) return fail(Sx('SayThisCodeWasStartedTimesInTheLastHourASetting5xoe', "This code ({}) was started {} times in the last hour. A setting changed on {Render}, or a restart asked for there, starts it once each; otherwise the server is stopping by itself, and its log says why", code, same.length));
    if (!starts.length) return pass(Sx('SayNoStartIsKeptOnMenchYetThisOneIsOnceItEnds64i7', "No start is kept on {Mench} yet: this one is, once it ends"));
    return pass(Sx('SayLastStartedOnCodeStartsInTheLastHourOfThemOn08ht', "Last started {}, on code {}. Starts in the last hour: {}, {} of them on the code running now", ago(starts[0].at, now), starts[0].code || '?', hour.length, same.length));
  }
};
/* ---------- the groups whose cases are entities Mench already holds ---------- */
const ROWS = {
  // every app that is a page of its own: its address must answer
  // (most pages are for members, so what one reads is asked for as the administrator who opened Mench Tests; a page that
  // reads nothing until its reader does something is checked by its address alone)
  async apps(x, m) {
    return (await x.apps()).map(a => ({ entity: a, run: async () => {
      const page = shell(await x.get(a.path), a.path);
      if (!page.ok || !a.data) return page;
      const got = await x.get(a.data, { me: m.me }), at = a.data.split('?')[0];
      if (got.error) return fail(Sx('SayItsAddressAnswersButWhatThePageAsksForWasNot6bv0', "Its address answers, but what the page asks for ({}) was not answered: {}", at, got.error));
      if (got.status !== 200 || !got.data || got.data.error) return fail(Sx('SayItsAddressAnswersButAnswered4qxt', "Its address answers, but {} answered {}", at, '' + got.status + (got.data && got.data.error ? ': ' + got.data.error : '')));
      return pass(Sx('SayInMs1cky', "{}; {} in {} ms", page.says, at, got.ms));
    } }));
  },
  // every endpoint of the API: one that needs no key answers, one that needs a key refuses a caller without one
  // (an address with an intent, an entity or a list in it is asked for ones that are there: the first intent the feed lists, the
  // site's own entity, the first list that intent or entity names. Where there is none to ask for, that is said, and is no failure)
  async endpoints(x, m) {
    const site = await x.site();
    const tagOf = () => m.tag || (m.tag = x.get('/api/v1/feed', { api: true }).then(f => { const p = f.data && Array.isArray(f.data.intents) ? f.data.intents[0] : null; return p ? String(p.hashtag) : ''; }));
    return (await x.endpoints()).map(e => ({ entity: e, run: async () => {
      let path = e.path.replace('{handle}', encodeURIComponent(site.handle)).replace('{id}', '1');
      if (e.needs !== 'none') path = path.replace('{hashtag}', 'x').replace('{list}', 'x');      // refused before the address is looked at
      if (path.includes('{hashtag}')) { const tag = await tagOf(); if (!tag) return pass(Sx('SayNothingToAskForTheFeedListsNoIntent24cr', "Nothing to ask for: the {feed} lists no {intent}")); path = path.replace('{hashtag}', encodeURIComponent(tag)); }
      if (path.includes('{list}')) {
        const of = path.slice(0, path.indexOf('/{list}')), up = await x.get(of, { api: true }), lists = (up.data && up.data.lists) || [];
        if (up.status !== 200) return fail(Sx('SayGETWhoseListsThisReadsAnswered6r5x', "GET {}, whose lists this reads, answered {}", of, (up.status || up.error)));
        if (!lists.length) return pass(Sx('SayNothingToAskForNamesNoList637i', "Nothing to ask for: {} names no list", of));
        const one = lists.find(l => l.count > 0) || lists[0];      // the first that holds something
        path = path.replace('{list}', encodeURIComponent(one.list || one.name));
      }
      const got = await x.get(path, { method: e.method, body: e.method === 'GET' ? undefined : {}, api: true });
      if (got.error) return fail(e.method + ' ' + Sx('SayWasNotAnswered2a0y', "{} was not answered: {}", path, got.error));
      if (e.needs === 'none') return got.status === 200 && got.data ? pass(Sx('SayAnsweredInMs7t5h', "{} {} answered in {} ms", e.method, path, got.ms)) : fail(Sx('SayAnswered8t6j', "{} {} answered {}", e.method, path, got.status) + (got.data && got.data.error ? ': ' + got.data.error : ''));
      return got.status === 401 ? pass(e.method + ' ' + Sx('SayRefusesACallerWithNoKey47t3', "{} refuses a caller with no key", e.path)) : fail(e.method + ' ' + Sx('SayAnsweredToACallerWithNoKeyWhereItShouldRefus03ra', "{} answered {} to a caller with no key, where it should refuse", e.path, got.status));
    } }));
  }
};

/* ---------- a run ---------- */
const journeys = require('./3904955.journeys');               // what people come here to do, gone through from end to end
Object.assign(RUN, journeys.RUN, require('./3904955.protocol').RUN, require('./3904955.access').RUN, require('./3904955.domains').RUN);
Object.assign(ROWS, require('./3904955.domains').ROWS);
// atOnce: how many are looked at side by side. each: how long one may take, in milliseconds: a page has five seconds to answer (healthGet, server.js), and what is asked of the database itself takes one processor of it alone, so it is given longer.
// again: how many cases that did not pass are asked a second time (more than that failing is no moment's hold-up, and none
// is asked again). within: how long the second asking of all of them may take. under: the entity whose groups and cases are
// checked, by the handle it was born with; cases: how each of them is checked.
module.exports = (x, { keep = 20000, each = 15000, atOnce = 3, again = 10, within: second = 45000, under: top = 'TestCases', cases = RUN } = {}) => {
  const CHECK = new Map(Object.entries(cases).map(([born, check]) => [born.toLowerCase(), check]));
  const kept = { run: null, tail: null };                    // the last run, and how far the interaction has been checked since the start
  let under = null;                                          // a run that is going on: a second reader waits for it
  // What is checked is what stands under @TestCases on Mench: its groups, and under each its cases, in the order and
  // under the names they have there. The code holds how each is checked (RUN), by the handle the case was born with.
  async function once(me) {
    const began = x.now(), m = { me, room: x.room() }, root = await x.tree(top, 2), kids = (root && root.kids) || [], of = h => kids.find(k => k.born === h) || null, jobs = [], after = [], groups = []; const goesBy = new Set(['me', 'seen']);
    if (x.prepare) { const had = new Set(Object.keys(m)); await within(() => x.prepare(m), each, true); for (const k of Object.keys(m)) if (!had.has(k)) goesBy.add(k); }      // (what every case of this run goes by)
    for (const g of kids) {
      const rows = LISTED[g.born], mine = (g.kids || []).filter(c => CHECK.has(c.born)); if (!rows && !mine.length) continue;
      const group = { handle: g.handle, name: g.name, cover: g.cover, about: g.about, cases: [] };
      for (const c of mine) { const one = { handle: c.handle, name: c.name, cover: c.cover, about: c.about, ok: false, says: '', ms: 0 }; group.cases.push(one); const check = CHECK.get(c.born); (check.last ? after : jobs).push({ one, what: c.name, run: () => check(x, m, kept) }); }
      if (rows) {
        let list$ = [];
        try { list$ = await within(() => ROWS[rows](x, m), each, true); }
        catch (e) { group.cases.push({ handle: g.handle, name: g.name, cover: g.cover, about: g.about, ok: false, says: clip(Sx('SayItsCasesCouldNotBeReadFromMench4ch0', "Its cases could not be read from {Mench}: {}", (e && e.message))), ms: 0 }); }
        for (const r of list$) { const one = { handle: r.entity.handle, name: r.entity.name, cover: r.entity.cover, about: r.entity.about || '', ok: false, says: '', ms: 0, listed: true }; group.cases.push(one); jobs.push({ one, what: r.entity.name, run: r.run }); }
      }
      groups.push(group);
    }
    // a few at a time: each case is a question to the database or to this same server, and the pages of readers come first
    let next = 0;
    const found = (one, r) => { one.ok = !!(r && r.ok); one.says = (r && r.says) || ''; one.waits = !!(r && r.ok && r.waits) || undefined; one.unseen = !!(r && r.unseen) || undefined; if (r && r.figure) one.figure = r.figure; };
    const look = async job => { const t = x.now();
      try { found(job.one, await within(job.run, each, false)); }
      catch (e) { found(job.one, e instanceof Later ? { ok: true, unseen: true, says: clip(e.message) } : { ok: false, says: clip(Sx('SayTheCheckItselfFailed8atd', "The check itself failed: {}", (e && e.message)), 400) }); }
      job.one.ms = x.now() - t; };
    const worker = async () => { for (;;) { const job = jobs[next++]; if (!job) return; await look(job); } };
    await Promise.all(Array.from({ length: Math.max(1, atOnce) }, worker));
    m.seen = jobs.map(j => j.one); for (const job of after) await look(job); jobs.push(...after);      // and the ones that look at what the others found
    // A case that did not pass is asked once more, by itself, when the others are done. A run asks several things at once
    // of a server that is answering its readers too, so a page can take longer than it is given, and a connection can be
    // waited for: a case that passes when it is asked alone was held up, and is not broken. What it found the first time
    // stays said with it. Nothing a run has read is used twice: the second asking reads afresh.
    // A case that could not look is asked again the same way, and found nothing the first time that could be said.
    const missed = jobs.filter(j => !j.one.ok), later = jobs.filter(j => j.one.unseen);
    let twice = 0;
    if (missed.length + later.length && missed.length <= again) {
      for (const k of Object.keys(m)) if (!goesBy.has(k)) delete m[k];
      const until = x.now() + second;
      for (const job of [...missed, ...later]) {
        if (x.now() >= until) break;
        if (job.one.unseen) { await look(job); continue; }
        const t = x.now(), first = job.one.says;
        try { const r = await within(job.run, each, false); if (r && r.figure) job.one.figure = r.figure; if (r && r.ok) { job.one.ok = true; job.one.waits = !!r.waits || undefined; job.one.again = true; job.one.first = first; twice++; job.one.says = clip((r.says || '') + Sx('SayAskedTwiceTheFirstTime7ybn', ". Asked twice: the first time, {}", first), 600); } else if (r && r.says) job.one.says = r.says; }
        catch (e) { /* it stands as it was found the first time */ }
        job.one.ms += x.now() - t;
      }
    }
    for (const g of groups) { g.passed = g.cases.filter(c => c.ok).length; g.failed = g.cases.length - g.passed; g.waits = g.cases.filter(c => c.waits).length || undefined; }
    const total = groups.reduce((n, g) => n + g.cases.length, 0), passed = groups.reduce((n, g) => n + g.passed, 0), waits = groups.reduce((n, g) => n + (g.waits || 0), 0);
    return { ok: true, at: new Date(began).toISOString(), took: x.now() - began, total, passed, failed: total - passed, waits: waits || undefined, twice, healthy: total ? Math.floor(passed * 1000 / total) / 10 : 0,
      app: root, again: of('testrunagain'), copy: of('testcopyfailures'), groups };
  }
  // The latest run: the one kept while it is fresh, otherwise a new one. `fresh` asks for a new one, at most every three
  // seconds; `old` is how old a kept run may be for this reader (a reader who is only told the numbers is given an older one).
  async function run({ fresh = false, old = keep, me = null } = {}) {
    const age = kept.run ? x.now() - new Date(kept.run.at).getTime() - kept.run.took : Infinity;
    if (kept.run && age < (fresh ? 3000 : old)) return kept.run;
    if (!under) under = once(me).then(r => { kept.run = r; return r; }).finally(() => { under = null; });
    return under;
  }
  // The last run there was, however old, or null: for a reader who may not start one.
  const last = () => kept.run;
  // The run that goes on right now, or null: for a page that waits for it.
  const going = () => under;
  // What everyone is told: how many pass, and when that was looked at. No case, and nothing a case found.
  const brief = r => ({ ok: true, at: r.at, total: r.total, passed: r.passed, failed: r.failed, healthy: r.healthy, groups: r.groups.map(g => ({ handle: g.handle, name: g.name, cover: g.cover, passed: g.passed, failed: g.failed })) });
  return { run, last, going, brief };
};
// the nightly runs of GitHub that press through the left menu and try every superpower (.github/workflows), each with the tool that says how it went
const IPHONE = { file: 'iphone.yml', tool: 'tools/iphone.js' }, SUPERPOWERS = { file: 'superpowers.yml', tool: 'tools/superpowers.js', events: ['schedule', 'push'] };      // (every superpower is tried after every push as well)
Object.assign(module.exports, { RUN, ROWS, IPHONE, SUPERPOWERS, shell, within, pass, fail, waits, list, ago, trial: journeys.trial });
