// Test Cases (@TestCases; Shervin, 9 December 2026): an index of everything that has to hold for Mench and its chain to
// work, and a check of all of it each time the app is opened. When every case passes the site is whole; when one does
// not, the page says which, and what it found, in words that can be handed to whoever (a person or an AI) will put it right.
//
//   a case       one thing that has to be true ("Every chain follows the one before it"). It is a user on the ledger,
//                placed under its group, written once as @Shervin: its name is the statement, its description says
//                what is looked at. Rename it or reword it on the ledger and the page follows
//   a group      the cases of one part of the site, in the ledger's order, placed under @TestCases
//   the ledger's own lists as cases
//                three groups have no cases of their own making. Their cases are users the ledger already holds: every
//                app that is a page (its address must answer a visitor, or lead them to sign in, and what the page asks
//                the server for once it is open must be answered to the administrator who is looking), every endpoint
//                of the API (it must answer, or refuse a caller with no key), every site (its home page must answer
//                under its own address, as itself). A page added to @apps, an endpoint to @APIEndpoints or a site to
//                the ledger is a case from then on
//   a run        every case is checked when an administrator opens the app, a few at a time, each given a few seconds.
//                Nothing is written and nothing is sent: a case reads the database, asks this same server for a page
//                or for what a page reads, or asks a service whether it is there. A run is kept for twenty seconds,
//                so two readers do not run it twice; Run Again runs it afresh. Nobody else starts one
//   the chain    is checked in full when the server starts (every hash, against the one before). A run checks every
//                chain written since then the same way, so between them no chain goes unchecked, and none is
//                checked twice
//   who          the ledger says: the app sits under the Administration superpower, so administrators read the cases
//                and what each found. Everyone else is told how many pass, as /healthz tells whether the server is up
//
// This file holds the cases and how each is checked. What it needs to know of the server (the database, the keyring, a
// way to ask the server for a page) is handed in by server.js, so the cases can be tried without one (health.test.js).
'use strict';
const Sx = require('./say');                                  // what the server says in its own words: each text a user on the ledger
const crypto = require('crypto');

const APP = { handle: 'TestCases', name: 'Test Cases', cover: 'far fa-vial',
  bio: 'Everything that has to hold for Mench and its chain to work, checked each time this is opened: the chain, the database, what is sealed, the ledger\'s own lists, every page, every endpoint of the API, every site, the services outside and what runs by itself. When every case passes, the site is whole.' };
const AGAIN = { handle: 'TestRunAgain', name: 'Run Again', cover: 'far fa-rotate', bio: 'Checks every test case afresh, now, without waiting for the last run to grow old.' };
const COPY = { handle: 'TestCopyFailures', name: 'Copy What Failed', cover: 'far fa-copy', bio: 'Copies the cases that did not pass, each with what it found, as plain text: for whoever will put them right, a person or an AI.' };

// [handle, name, cover, what it holds, its cases: [handle, name, cover, what is looked at]]. A group with `rows` takes
// its cases from a list the ledger already holds, after any cases of its own.
const GROUPS = [
  ['TestChain', 'The Chain', '⛓️', 'Whether the ledger itself holds: every chain built on the one before, and the pages reading what the chain says.', [
    ['TestChainFollows', 'Every chain follows the one before it', '🔗', 'Each chain\'s hash is made again from the hash before it and the chain\'s own fields. Every chain is checked when the server starts, and each one written since is checked here.'],
    ['TestChainRead', 'What the pages read is what the chain says', '📖', 'The newest users, posts and links the pages read are each looked up on the chain they were written by.'],
    ['TestChainWriter', 'The one way of writing to the ledger is in place and free', '✍️', 'The ledger is written through one function, one writer at a time. The function has to be there, and no writer may have held its turn for more than a minute.'],
    ['TestChainNewest', 'The newest chain is told to everyone as it is', '📣', 'What the site tells everyone about the ledger (how many chains, and the newest) is set beside the ledger itself.']]],
  ['TestDatabase', 'The Database', '🗄️', 'Whether the database the ledger is kept in answers, and has room for the pages that ask it.', [
    ['TestDatabaseAnswers', 'The database answers at once', '⚡', 'A question that needs no reading is asked, and timed.'],
    ['TestDatabaseRoom', 'No page is waiting for a connection', '🚪', 'The server keeps a few connections to the database. A page that has to wait for one means they are all taken.'],
    ['TestDatabaseIndexes', 'Every index of the ledger is whole', '📇', 'An index that was left half built is not used, and the pages that read by it grow slow.'],
    ['TestDatabaseQuick', 'No question has been running for long', '🐢', 'A question to the database that is still running after half a minute is holding a connection, and often a page.']]],
  ['TestSealed', 'Sealed Values', '🔐', 'Whether what is private is sealed on the ledger, and can still be opened by whom it belongs to.', [
    ['TestKeyringOpens', 'The keyring opens with the server\'s secret', '🗝️', 'Every member\'s key is kept locked with a secret only the server holds. Without it nothing sealed can be opened.'],
    ['TestSealHolds', 'What is sealed opens again, and only with its own key', '🧪', 'A value is sealed and opened again with a key made for this check, and another key is tried on it.'],
    ['TestContactsSealed', 'No email or phone number is readable on the ledger', '📵', 'Every value under the email and phone fields is counted: sealed, and readable.'],
    ['TestSecretsSealed', 'No credential, token or key is readable on the ledger', '🙈', 'What a member typed to connect a service, the tokens kept for those connections, the keys of AI apps and the marks of API keys are each looked at: none may be kept in the open.']]],
  ['TestLists', 'The Ledger\'s Own Lists', '🗂️', 'Whether the ledger holds every user this code reads its names, pictures and structure from.', [
    ['TestWordsHeld', 'Every text the page writes is a user on the ledger', '💬', 'Each label, heading and sentence of the page is a user under @Words. The texts in the code are counted against the users the ledger holds.'],
    ['TestIconsHeld', 'Every icon the page draws is a user on the ledger', '🎨', 'Each icon is the cover of a user born @Icon and its name. The icons the code names are looked up.'],
    ['TestNamesHeld', 'Every name the pages borrow is a user on the ledger', '🏷️', 'Buttons, titles and menu entries are named by users the code knows by id or by the handle they were born with. Each is looked up.'],
    ['TestTypesHeld', 'Every type the site writes is a user on the ledger', '🔣', 'A chain\'s type is a user. The types this code writes and reads are looked up.'],
    ['TestMenuHeld', 'The left menu is the ledger\'s list, with every part it needs', '☰', 'The users under @LeftMenu, and what the links that place them say: entries, the profile, the buttons.'],
    ['TestModelHeld', 'The model every import is written into is whole', '🧩', 'Every kind, profile, field and choice an import writes into has to be on the ledger before one starts.'],
    ['TestAppsHeld', 'Every page this code can draw is an app on the ledger', '🧭', 'A page has no address of its own making: each is a user under @apps. The pages the code holds are looked up there.']]],
  ['TestPages', 'Pages', '📄', 'Whether every page of the site answers a visitor who asks for it. Each case is an app the ledger lists.', [
    ['TestPageProfile', 'A user\'s profile opens', '👤', 'The profile of the site\'s own user is asked for as a visitor would.'],
    ['TestPagePost', 'A post opens', '📝', 'The newest post everyone may read is asked for by its hashtag.'],
    ['TestPageData', 'What the open pages ask for is answered', '📦', 'The lists and numbers a page asks the server for once it is open: the site, the words of the page, the apps, the ledger in numbers, a search.']], 'apps'],
  ['TestAPI', 'The API', '🔌', 'Whether the API answers. Each case is an endpoint the ledger lists: one that needs no key must answer, and one that needs a key must refuse a caller without one.', [
    ['TestAPIDocuments', 'The documents machines read are served', '📚', 'What an AI or a crawler reads instead of a page: the protocol, the API\'s description, the About page as text, and what crawlers may open.'],
    ['TestAPIAgents', 'An agent that comes to connect is answered', '🤖', 'The address an AI agent adds as a connector, and the two documents it reads to find out how to sign a member in.']], 'endpoints'],
  ['TestSites', 'Sites', '🌐', 'Whether each site answers under its own address, as itself. Each case is a site the ledger holds.', [], 'sites'],
  ['TestOutside', 'Services Outside', '📡', 'Whether the services Mench depends on and does not run are there: email, texts, the store of files.', [
    ['TestEmailGoes', 'Email can go out', '📧', 'Amazon SES is asked whether this account may send, and how much of the day\'s allowance is used. No message is sent.'],
    ['TestTextsGo', 'Texts can go out', '📱', 'Twilio is asked whether the account is active. No text is sent.'],
    ['TestFilesKept', 'Photos and videos can be kept', '🖼️', 'Whether this server could write to the store of files and read back from it when it last tried, at its start.'],
    ['TestVideoRead', 'A video can be read frame by frame', '🎞️', 'ffmpeg has to be on the server for a video to be measured, and shown to an AI that cannot watch one.']]],
  ['TestRunning', 'What Runs by Itself', '⏱️', 'Whether the server started whole, and whether what it does on its own keeps being done.', [
    ['TestStartedWhole', 'The server started whole and sign-in is open', '🟢', 'At its start the server reads the ledger, opens its keys and seals what must be sealed. Sign-in opens only when all of it went well.'],
    ['TestLoopsLooked', 'Loops are looked at every minute', '🔁', 'A loop runs when its minute comes, so the server has to have looked within the last minute and a half.'],
    ['TestUpdatesLooked', 'Connections set to update by themselves are looked at', '🔄', 'Every few minutes the server looks for connections whose update is due.'],
    ['TestImportsWhole', 'No import is stuck or stopped on an error', '📥', 'Every connection\'s last import: one that failed, or was cut short and not taken up again, is named.']]]
];

const N = Number;
const many = (n, one, more) => n + ' ' + (n === 1 ? one : more);
const ago = (t, now) => { const s = Math.max(0, Math.round((now - new Date(t).getTime()) / 1000)); return s < 90 ? s + ' seconds ago' : s < 5400 ? Math.round(s / 60) + ' minutes ago' : s < 129600 ? Math.round(s / 3600) + ' hours ago' : Math.round(s / 86400) + ' days ago'; };
const clip = (s, most = 300) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > most ? t.slice(0, most - 1) + '…' : t; };
const list = (items, most = 8) => items.slice(0, most).join(', ') + (items.length > most ? ' and ' + (items.length - most) + ' more' : '');
const pass = says => ({ ok: true, says: clip(says) }), fail = says => ({ ok: false, says: clip(says, 600) });
// A case is given a few seconds: one that does not come back is a failure of its own, said as one.
const within = (work, ms, list) => new Promise((done, stop) => { const t = setTimeout(() => stop(new Error(list ? Sx('SayTheLedgersListDidNotComeBackWithinSeconds69r4', "The ledger's list did not come back within {} seconds", Math.round(ms / 1000)) : Sx('SayItDidNotComeBackWithinSeconds5lzl', "It did not come back within {} seconds", Math.round(ms / 1000)))), ms); Promise.resolve().then(work).then(v => { clearTimeout(t); done(v); }, e => { clearTimeout(t); stop(e); }); });

// What registry.model() takes: the app, its two buttons, the groups and their cases. Written once, as @Shervin.
function spec() {
  const users = [{ ...APP, under: [['apps'], ['InputsNothing'], ['RequireMemberApps'], ['SuperpowerOfAdministration']] }, { ...AGAIN, under: [[APP.handle, 90]] }, { ...COPY, under: [[APP.handle, 91]] }];
  GROUPS.forEach(([handle, name, cover, bio, cases], i) => {
    users.push({ handle, name, cover, bio, under: [[APP.handle, i + 1]] });
    cases.forEach(([h, n, c, b], k) => users.push({ handle: h, name: n, cover: c, bio: b, under: [[handle, k + 1]] }));
  });
  return { users, place: [] };
}
const HANDLES = [APP.handle, AGAIN.handle, COPY.handle, ...GROUPS.flatMap(g => [g[0], ...g[4].map(c => c[0])])];

// The chains written after `from`, each checked against the one before it, as mench.verify() checks them all.
const TAIL = `SELECT count(*) AS chains, coalesce(max((s.c).id), $1) AS last, count(*) FILTER (WHERE (s.c).hash <> mench.chain_hash(s.before, s.c, coalesce(
      (SELECT left(r.value, 64) FROM mench.chains r WHERE (s.c).value IS NULL AND r.voids = (s.c).id AND r.value ~ '^[0-9a-f]{64}' AND num_nonnulls(r.user_in, r.user_out, r.post_in, r.post_out) = 0 ORDER BY r.id LIMIT 1),
      mench.value_hash((s.c).value)))) AS bad
  FROM (SELECT x AS c, lag(x.hash) OVER (ORDER BY x.id) AS before FROM mench.chains x WHERE x.id >= $1) s WHERE (s.c).id > $1`;

/* ---------- the cases, each as it is checked ---------- */
// x: what server.js hands in. m: what this run has already read, so two cases do not ask the same thing twice.
const RUN = {
  async TestChainFollows(x, m, kept) {
    const v = x.state.verified;
    // the full check starts half a minute after the server does and reads every chain: until it is through, that is said, and is no failure
    if (!v) return x.now() - x.started < 300000 ? pass(Sx('SayTheServerStartedAndIsCheckingEveryChainNowIt1hbl', "The server started {} and is checking every chain now: its count comes within a couple of minutes", (ago(x.started, x.now()))))
      : fail(Sx('SayTheWholeChainHasNotBeenCheckedSinceTheServer0vl5', "The whole chain has not been checked since the server started, {}: the check that runs at each start did not finish", (ago(x.started, x.now()))));
    if (v.bad) return fail(Sx('SayOfChainsDidNotFollowTheOneBeforeWhenTheServe6w60', "{} of {} chains did not follow the one before when the server started, {}", v.bad, v.chains, (ago(v.at, x.now()))));
    // from the newest chain the full check saw, onwards: found once by its time, then kept as far as each run has come
    if (!kept.tail) kept.tail = { from: N((await x.q(`SELECT coalesce(max(id), 0) AS id FROM mench.chains WHERE time <= $1`, [v.at]))[0].id), chains: 0, bad: 0 };
    const [t] = await x.q(TAIL, [kept.tail.from]);
    kept.tail = { from: N(t.last), chains: kept.tail.chains + N(t.chains), bad: kept.tail.bad + N(t.bad) };
    return kept.tail.bad ? fail(Sx('SayOfTheChainsWrittenSinceTheServerStartedDoNot10ng', "{} of the {} chains written since the server started do not follow the one before. The ledger page names each chain and checks its hash", kept.tail.bad, kept.tail.chains))
      : pass((kept.tail.chains === 1 ? Sx('SayChainsCheckedInFullAtTheLastStart1ChainWritt4a2a', "{} chains checked in full at the last start, {}; 1 chain written since, each checked", v.chains, ago(v.at, x.now())) : Sx('SayChainsCheckedInFullAtTheLastStartChainsWritt2e03', "{} chains checked in full at the last start, {}; {} chains written since, each checked", v.chains, ago(v.at, x.now()), kept.tail.chains)));
  },
  async TestChainRead(x) {
    const [r] = await x.q(`SELECT (SELECT count(*) FROM (SELECT id FROM mench.links ORDER BY id DESC LIMIT 3000) l WHERE NOT EXISTS (SELECT 1 FROM mench.chains c WHERE c.id = l.id)) AS links,
      (SELECT count(*) FROM (SELECT version FROM mench.users ORDER BY version DESC LIMIT 1000) u WHERE NOT EXISTS (SELECT 1 FROM mench.chains c WHERE c.id = u.version)) AS users,
      (SELECT count(*) FROM (SELECT version FROM mench.posts ORDER BY version DESC LIMIT 1000) p WHERE NOT EXISTS (SELECT 1 FROM mench.chains c WHERE c.id = p.version)) AS posts`);
    const lost = [N(r.links) && many(N(r.links), 'link', 'links'), N(r.users) && many(N(r.users), 'user', 'users'), N(r.posts) && many(N(r.posts), 'post', 'posts')].filter(Boolean);
    return lost.length ? fail(Sx('SayAmongTheNewestThePagesReadGoBackToNoChainWha0dik', "Among the newest the pages read, {} go back to no chain: what the pages show and what the ledger holds have come apart", lost.join(', '))) : pass(Sx('SayTheNewest3000Links1000UsersAnd1000PostsEachG8eik', "The newest 3,000 links, 1,000 users and 1,000 posts each go back to their chain"));
  },
  async TestChainWriter(x) {
    const [f] = await x.q(`SELECT (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'mench' AND p.proname = ANY($1)) AS there,
      (SELECT coalesce(max(extract(epoch FROM now() - a.xact_start)), 0) FROM pg_locks l JOIN pg_stat_activity a ON a.pid = l.pid WHERE l.locktype = 'advisory' AND l.objid = 64167 AND l.granted) AS held`, [['append', 'verify', 'chain_hash', 'value_hash']]);
    if (N(f.there) < 4) return fail(Sx('SayTheLedgersOwnFunctionsAreNotAllInTheDatabase10bb', "The ledger's own functions are not all in the database: {} of append, verify, chain_hash and value_hash were found", f.there));
    return N(f.held) > 60 ? fail(Sx('SayAWriterHasHeldTheLedgersOneTurnForSecondsNot4thc', "A writer has held the ledger's one turn for {} seconds. Nothing else can be written until it lets go", (Math.round(N(f.held))))) : pass(N(f.held) > 0 ? Sx('SayTheFunctionIsThereAndTheWriterAtWorkHasHeldI5aal', "The function is there, and the writer at work has held its turn for {} seconds", N(f.held).toFixed(1)) : Sx('SayTheFunctionIsThereAndNoWriterHoldsItsTurn4wi2', "The function is there, and no writer holds its turn"));
  },
  async TestChainNewest(x) {
    const [a] = await x.q(`SELECT id, time FROM mench.chains ORDER BY id DESC LIMIT 1`), got = await x.get('/api/stats'), last = got.data && got.data.last;
    if (got.status !== 200 || !last) return fail(Sx('SayTheLedgerInNumbersWasNotAnswered95tb', "The ledger in numbers was not answered: {}", (got.status || got.error)));
    // a chain written in the last few seconds may not be in the numbers yet: they are read again at most once a second
    return N(last.id) >= N(a.id) || x.now() - new Date(a.time).getTime() < 5000 ? pass(Sx('SayChainsTheNewestWritten56ol', "{} chains, the newest written {}", got.data.chains, (ago(last.time, x.now()))))
      : fail(Sx('SayEveryoneIsToldTheNewestChainIsAndTheLedgerHo9ozu', "Everyone is told the newest chain is {}, and the ledger holds {}, written {}: the pages are not being told when the ledger moves", last.id, a.id, (ago(a.time, x.now()))));
  },

  async TestDatabaseAnswers(x) {
    const t = x.now(); await x.q('SELECT 1'); const ms = x.now() - t;
    return ms > 400 ? fail(Sx('SayItTookMsToAnswerAQuestionThatReadsNothing6hzh', "It took {} ms to answer a question that reads nothing", ms)) : pass(Sx('SayInMs27r2', "In {} ms", ms));
  },
  async TestDatabaseRoom(x, m) {
    const p = m.room || x.room();
    return p.waiting > 0 && p.total >= p.most ? fail((p.waiting === 1 ? Sx('Say1PageIsWaitingForAConnectionAllAreTaken63m7', "1 page is waiting for a connection: all {} are taken", p.total) : Sx('SayPagesAreWaitingForAConnectionAllAreTaken26fk', "{} pages are waiting for a connection: all {} are taken", p.waiting, p.total))) : pass(Sx('SayOfConnectionsAreFreeOfAtMost08bq', "{} of {} connections are free, of {} at most", p.idle, p.total, p.most));
  },
  async TestDatabaseIndexes(x) {
    const rows = await x.q(`SELECT c.relname AS name FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND (NOT i.indisvalid OR NOT i.indisready) ORDER BY 1`);
    const [n] = await x.q(`SELECT count(*) AS n FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid JOIN pg_namespace ns ON ns.oid = c.relnamespace WHERE ns.nspname = 'mench'`);
    return rows.length ? fail((rows.length === 1 ? Sx('Say1IndexWasLeftHalfBuiltAndAreNotUsed4ldw', "1 index was left half built and are not used: {}", list(rows.map(r => r.name))) : Sx('SayIndexesWereLeftHalfBuiltAndAreNotUsed381r', "{} indexes were left half built and are not used: {}", rows.length, list(rows.map(r => r.name))))) : pass(Sx('SayIndexesEachWhole9grp', "{} indexes, each whole", n.n));
  },
  async TestDatabaseQuick(x) {
    const rows = await x.q(`SELECT round(extract(epoch FROM now() - query_start)) AS s, left(regexp_replace(query, '\\s+', ' ', 'g'), 80) AS asks FROM pg_stat_activity
      WHERE datname = current_database() AND usename = current_user AND state = 'active' AND pid <> pg_backend_pid() AND now() - query_start > interval '30 seconds' AND query NOT ILIKE '%mench.verify()%' ORDER BY query_start LIMIT 5`);      // but for the check of every chain at a start, which reads the whole ledger
    // only the opening words of a question are said: enough to find it, and it holds no value
    return rows.length ? fail((rows.length === 1 ? Sx('Say1QuestionHasBeenRunningForMoreThanHalfAMinut25sy', "1 question has been running for more than half a minute: {}", rows.map(r => r.s + ' s, "' + String(r.asks).replace(/'[^']*'/g, '\'…\'').slice(0, 60) + '…"').join('; ')) : Sx('SayQuestionsHaveBeenRunningForMoreThanHalfAMinu0voi', "{} questions have been running for more than half a minute: {}", rows.length, rows.map(r => r.s + ' s, "' + String(r.asks).replace(/'[^']*'/g, '\'…\'').slice(0, 60) + '…"').join('; ')))) : pass(Sx('SayNoneIsRunningForLong', "None is running for long"));
  },

  async TestKeyringOpens(x) {
    const k = await x.keys();
    return !k ? fail(Sx('SayTheKeyringCouldNotBeOpened', "The keyring could not be opened")) : !k.locked ? fail(Sx('SayTheKeyringIsNotLockedMENCHSECRETIsNotSetSoTh2diy', "The keyring is not locked: MENCH_SECRET is not set, so the keys of members are kept in the open")) : pass(Sx('SayItOpensAndIsLockedWithTheServersSecret4quy', "It opens, and is locked with the server's secret"));
  },
  async TestSealHolds(x) {
    const key = crypto.randomBytes(32), other = crypto.randomBytes(32), word = 'a value sealed at ' + x.now(), sealed = x.seal.seal(key, 1, 2, word);      // keys made for this check, and gone with it
    if (!x.seal.isSealed(sealed) || sealed.includes(word)) return fail(Sx('SayAValueThatWasSealedCanStillBeRead', "A value that was sealed can still be read"));
    if (x.seal.open(key, 1, 2, sealed) !== word) return fail(Sx('SayASealedValueDidNotOpenAgainAsItWas', "A sealed value did not open again as it was"));
    let opened = false; try { opened = x.seal.open(other, 1, 2, sealed) === word; } catch (e) { opened = false; }
    let moved = false; try { moved = x.seal.open(key, 1, 3, sealed) === word; } catch (e) { moved = false; }
    return opened ? fail(Sx('SayASealedValueOpenedWithAKeyThatIsNotItsOwn', "A sealed value opened with a key that is not its own")) : moved ? fail(Sx('SayASealedValueOpenedInAPlaceItWasNotSealedFor', "A sealed value opened in a place it was not sealed for")) : pass(Sx('SaySealedOpenedAgainUnchangedAndRefusedToAnothe3x00', "Sealed, opened again unchanged, and refused to another key and to another place"));
  },
  async TestContactsSealed(x) {
    const c = await x.contacts();
    return c.open ? fail((c.open === 1 ? Sx('Say1EmailOrPhoneValueIsReadableOnTheLedgerBesid9dkk', "1 email or phone value is readable on the ledger, beside {} sealed", c.sealed) : Sx('SayEmailOrPhoneValuesAreReadableOnTheLedgerBesi9xgt', "{} email or phone values are readable on the ledger, beside {} sealed", c.open, c.sealed))) : pass(Sx('SaySealedNoneReadable10f3', "{} sealed, none readable", c.sealed));
  },
  async TestSecretsSealed(x) {
    const r = await x.secrets(), open = Object.entries(r).filter(([, v]) => v.open > 0);
    const total = Object.values(r).reduce((n, v) => n + v.sealed, 0);
    return open.length ? fail(open.map(([what, v]) => many(v.open, what + ' is', what + 's are') + ' kept in the open').join('; ')) : pass(Sx('SayKeptEachSealed8zza', "{} kept, each sealed: {}", total, (Object.entries(r).map(([what, v]) => many(v.sealed, what, what + 's')).join(', '))));
  },

  async TestWordsHeld(x) {
    const w = x.words();
    return !w.want ? fail(Sx('SayTheTextsOfThePageHaveNotBeenReadYet', "The texts of the page have not been read yet")) : w.held < w.want ? fail(Sx('SayOfTheTextsThePageWritesAreNotUsersOnTheLedge2uza', "{} of the {} texts the page writes are not users on the ledger: they are shown as the code has them, and cannot be changed on the ledger", (w.want - w.held), w.want)) : pass(Sx('SayOfTextsInLists8vvl', "{} of {} texts, in {} lists", w.held, w.want, w.lists));
  },
  async TestIconsHeld(x) {
    const i = await x.icons();
    return i.missing.length ? fail((i.missing.length === 1 ? Sx('Say1IconHasNoUserOnTheLedger8ydh', "1 icon has no user on the ledger: {}", list(i.missing.map(h => '@' + h))) : Sx('SayIconsHaveNoUserOnTheLedger4s4a', "{} icons have no user on the ledger: {}", i.missing.length, list(i.missing.map(h => '@' + h))))) : pass(Sx('SayIconsEachAUser87kq', "{} icons, each a user", i.want));
  },
  async TestNamesHeld(x) {
    const n = await x.names();
    return n.missing.length ? fail((n.missing.length === 1 ? Sx('Say1NameThePagesBorrowHasNoUserOnTheLedgerSoThe5qk4', "1 name the pages borrow has no user on the ledger, so the page shows the handle instead: {}", list(n.missing.map(h => '@' + h))) : Sx('SayNamesThePagesBorrowHaveNoUserOnTheLedgerSoTh3u48', "{} names the pages borrow have no user on the ledger, so the page shows the handle instead: {}", n.missing.length, list(n.missing.map(h => '@' + h))))) : pass(Sx('SayNamesEachAUser28v4', "{} names, each a user", n.want));
  },
  async TestTypesHeld(x) {
    const t = await x.types();
    return t.missing.length ? fail((t.missing.length === 1 ? Sx('Say1TypeHasNoUserOnTheLedger3k2i', "1 type has no user on the ledger: {}", list(t.missing)) : Sx('SayTypesHaveNoUserOnTheLedger707f', "{} types have no user on the ledger: {}", t.missing.length, list(t.missing)))) : pass(Sx('SayTypesEachAUser117y', "{} types, each a user", t.want));
  },
  async TestMenuHeld(x) {
    const menu = await x.menu(), has = k => menu.filter(e => e.says && e.says[k]).length, plain = menu.filter(e => !e.says.profile && !e.says.button && !e.says.fold && !e.says.foot && !e.says.follow).length;
    const lacks = [!plain && 'an entry for everyone', !has('profile') && 'the member\'s own profile', !menu.some(e => e.says.button && !e.says.visitor && !e.says.admin) && 'the button for a member', !menu.some(e => e.says.button && e.says.visitor) && 'the button for a visitor'].filter(Boolean);
    return !menu.length ? fail(Sx('SayTheLedgerHoldsNoLeftMenuThePageFallsBackOnTh5cuf', "The ledger holds no @LeftMenu: the page falls back on the few entries the code keeps")) : lacks.length ? fail(Sx('SayTheLeftMenuLacks2z7m', "The left menu lacks {}", lacks.join(', '))) : pass(Sx('SayEntriesUnderLeftMenu5ne4', "{} entries under @LeftMenu", menu.length));
  },
  async TestModelHeld(x, m) {
    const i = await (m.importer = m.importer || x.importer());
    return i.ready ? pass(Sx('SayEveryKindProfileFieldAndChoiceIsOnTheLedger8hvt', "Every kind, profile, field and choice is on the ledger")) : fail((i.lacks.length === 1 ? Sx('SayTheLedgerLacks1UserOfTheModel0gxg', "The ledger lacks 1 user of the model: {}", list(i.lacks)) : Sx('SayTheLedgerLacksUsersOfTheModel8nz7', "The ledger lacks {} users of the model: {}", i.lacks.length, list(i.lacks))));
  },
  async TestAppsHeld(x) {
    const a = await x.pagesHeld();
    return a.missing.length ? fail((a.missing.length === 1 ? Sx('Say1PageHasNoAppOnTheLedgerSoNoAddress7h6p', "1 page has no app on the ledger, so no address: {}", list(a.missing)) : Sx('SayPagesHaveNoAppOnTheLedgerSoNoAddress1s69', "{} pages have no app on the ledger, so no address: {}", a.missing.length, list(a.missing)))) : pass(Sx('SayPagesEachAnAppUnderApps0dlx', "{} pages, each an app under @apps", a.want));
  },

  async TestPageProfile(x) {
    const site = await x.site(), got = await x.get('/@' + encodeURIComponent(site.handle));
    return shell(got, '/@' + site.handle);
  },
  async TestPagePost(x) {
    const [p] = await x.q(`SELECT p.hashtag FROM mench.posts p WHERE p.body IS NOT NULL AND p.body !~ '^enc:1:' AND p.hashtag ~ '^[A-Za-z0-9_]+$' ORDER BY p.id DESC LIMIT 1`);
    if (!p) return pass(Sx('SayTheLedgerHoldsNoPostEveryoneMayRead', "The ledger holds no post everyone may read"));
    return shell(await x.get('/' + encodeURIComponent(p.hashtag)), '/' + p.hashtag);
  },
  async TestPageData(x) {
    const asked = ['/site.json', '/api/legend', '/api/apps', '/api/stats', '/ledger.json', '/api/search?q=mench'], bad = [];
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
    return bad.length ? fail(bad.join('; ')) : pass(mcp.status === 401 ? Sx('SayMcpAsksAnAgentToSignAMemberInAndBothDocument01g3', "/mcp asks an agent to sign a member in, and both documents of {} are served", (site.host || Sx('SayThisSite8caw', "this site"))) : Sx('SayMcpAnswersAndBothDocumentsOfAreServed9m2h', "/mcp answers, and both documents of {} are served", (site.host || Sx('SayThisSite8caw', "this site"))));
  },

  async TestEmailGoes(x) {
    const e = await x.email();
    if (!e.set) return fail(Sx('SayNoAWSKeyIsSetOnTheServerSoNoSignInCodeAndNoM9ew0', "No AWS key is set on the server, so no sign-in code and no message can be emailed"));
    if (e.error) return fail(Sx('SayAmazonSESDidNotAnswer8q9c', "Amazon SES did not answer: {}", e.error));
    if (e.unasked) return pass(Sx('SayTheKeyIsSetItMaySendAndIsNotAllowedToSayHowT3gcd', "The key is set. It may send, and is not allowed to say how the account stands (ses:GetAccount)"));
    if (!e.sending) return fail(Sx('SayAmazonSESHasStoppedThisAccountFromSending8x6d', "Amazon SES has stopped this account from sending"));
    return e.max > 0 && e.sent >= e.max ? fail(Sx('SayTheDaysAllowanceOfEmailsIsUsedUp0408', "The day's allowance of {} emails is used up", e.max)) : pass(Sx('SayAmazonSESIsSending8m29', "Amazon SES is sending") + (e.max > 0 ? Sx('SayOfInTheLastDay2stu', ": {} of {} in the last day", Math.round(e.sent), Math.round(e.max)) : '') + (e.sandbox ? Sx('SayTheAccountIsStillInTheSandboxItReachesVerifi8cq1', ". The account is still in the sandbox: it reaches verified addresses only") : ''));
  },
  async TestTextsGo(x) {
    const t = await x.texts();
    if (!t.set) return fail(Sx('SayTwilioIsNotSetOnTheServerSoNoSignInCodeCanBe7yyj', "Twilio is not set on the server, so no sign-in code can be sent as a text"));
    if (t.error) return fail(Sx('SayTwilioDidNotAnswer7uww', "Twilio did not answer: {}", t.error));
    return t.status && t.status !== 'active' ? fail(Sx('SayTwilioSaysTheAccountIs9j9x', "Twilio says the account is {}", t.status)) : pass(Sx('SayTwiliosAccountIsActive6crk', "Twilio's account is active"));
  },
  async TestFilesKept(x) {
    const f = x.files();
    if (f.off) return fail(Sx('SayUploadsAreOff23e1', "Uploads are off: {}", f.off));
    if (f.ok === null) return pass(Sx('SayNotTriedYetSinceTheServerStarted', "Not tried yet since the server started"));
    return f.ok ? pass(Sx('SayWrittenToAndReadBack3zyr', "Written to {} and read back, {}", f.where, (ago(f.at, x.now())))) : fail(Sx('SayTheServerCouldNotWriteToWhenItTried64hz', "The server could not write to {} when it tried {}: {}", f.where, (ago(f.at, x.now())), f.why));
  },
  async TestVideoRead(x) {
    return (await x.ffmpeg()) ? pass(Sx('SayFfmpegIsOnTheServer9biq', "ffmpeg is on the server")) : fail(Sx('SayFfmpegIsNotOnTheServerAVideoIsKeptUnmeasured2l6v', "ffmpeg is not on the server: a video is kept unmeasured, and an AI that cannot watch one is only told it is there"));
  },

  async TestStartedWhole(x) {
    const s = x.state;
    return s.trouble ? fail(Sx('SayTheServerCouldNotStartWhole2esu', "The server could not start whole: {}", s.trouble)) : !s.ready ? fail(Sx('SayTheServerIsStillStartingSignInIsNotOpenYet1w9v', "The server is still starting: sign-in is not open yet")) : pass(Sx('SayStartedAndSignInIsOpen8hu4', "Started {}, and sign-in is open", (ago(x.started, x.now()))));
  },
  async TestLoopsLooked(x) {
    const at = x.loops();
    if (!at) return x.now() - x.started < 90000 ? pass(Sx('SayTheServerHasJustStartedTheFirstLookComesWith1m8g', "The server has just started: the first look comes within the minute")) : fail(Sx('SayLoopsHaveNotBeenLookedAtSinceTheServerStarte1e0k', "Loops have not been looked at since the server started, {}", (ago(x.started, x.now()))));
    return x.now() - at > 90000 ? fail(Sx('SayLoopsWereLastLookedAtALoopWhoseMinuteCameSin9k8y', "Loops were last looked at {}: a loop whose minute came since has not run", (ago(at, x.now())))) : pass(Sx('SayLastLookedAt6lve', "Last looked at {}", (ago(at, x.now()))));
  },
  async TestUpdatesLooked(x, m) {
    const c = await (m.importer = m.importer || x.importer()), at = c.looked, every = c.every || 300000;
    if (!at) return x.now() - x.started < every * 2 ? pass(Sx('SayNotDueYetTheServerLooksEveryMinutes61fa', "Not due yet: the server looks every {} minutes", (Math.round(every / 60000)))) : fail(Sx('SayConnectionsHaveNotBeenLookedAtSinceTheServer11hp', "Connections have not been looked at since the server started, {}", (ago(x.started, x.now()))));
    return x.now() - at > every * 2 + 60000 ? fail(Sx('SayConnectionsWereLastLookedAtAndAreLookedAtEve0ozf', "Connections were last looked at {}, and are looked at every {} minutes", (ago(at, x.now())), (Math.round(every / 60000)))) : pass(Sx('SayLastLookedAt6lve', "Last looked at {}", (ago(at, x.now()))));
  },
  async TestImportsWhole(x, m) {
    const i = await (m.importer = m.importer || x.importer());
    return i.troubled.length ? fail(i.troubled.map(c => '@' + c.handle + ': ' + c.why).join('; ')) : pass(Sx('SayConnectionsImportsUnderWayNoneStoppedOnAnErr40m6', "Connections: {}. Imports under way: {}. None stopped on an error", i.connections, i.running || 0));
  }
};
// A page asked for as a visitor: answered as a page, by the shell every page is drawn in.
function shell(got, path) {
  if (got.error) return fail(Sx('SayWasNotAnswered2a0y', "{} was not answered: {}", path, got.error));
  if ([301, 302, 303, 307, 308].includes(got.status)) return pass(Sx('SayLeadsOnToInMs5qhw', "Leads on to {}, in {} ms", (clip(got.location || Sx('SayAnotherAddress40gk', "another address"), 80)), got.ms));
  if (got.status !== 200) return fail(path + ' answered ' + got.status);
  if (!/text\/html/.test(got.type || '')) return fail(Sx('SayWasAnsweredAsNotAsAPage4hdh', "{} was answered as {}, not as a page", path, (got.type || Sx('SayNothing4bon', "nothing"))));
  if (!/<script[^>]+src="\/app\.js/.test(got.text || '')) return fail(Sx('SayWasAnsweredWithoutThePagesOwnScriptThePageWo5odv', "{} was answered without the page's own script: the page would stay empty", path));
  return pass(Sx('SayAnsweredInMs3zux', "Answered in {} ms", got.ms));
}

/* ---------- the groups whose cases are users the ledger already holds ---------- */
const ROWS = {
  // every app that is a page of its own: its address must answer
  // (most pages are for members, so what one reads is asked for as the administrator who opened Test Cases; a page that
  // reads nothing until its reader does something is checked by its address alone)
  async apps(x, m) {
    return (await x.apps()).map(a => ({ user: a, run: async () => {
      const page = shell(await x.get(a.path), a.path);
      if (!page.ok || !a.data) return page;
      const got = await x.get(a.data, { me: m.me }), at = a.data.split('?')[0];
      if (got.error) return fail(Sx('SayItsAddressAnswersButWhatThePageAsksForWasNot6bv0', "Its address answers, but what the page asks for ({}) was not answered: {}", at, got.error));
      if (got.status !== 200 || !got.data || got.data.error) return fail(Sx('SayItsAddressAnswersButAnswered4qxt', "Its address answers, but {} answered {}", at, '' + got.status + (got.data && got.data.error ? ': ' + got.data.error : '')));
      return pass(Sx('SayInMs1cky', "{}; {} in {} ms", page.says, at, got.ms));
    } }));
  },
  // every endpoint of the API: one that needs no key answers, one that needs a key refuses a caller without one
  // (an address with a post, a user or a list in it is asked for ones that are there: the first post the feed lists, the
  // site's own user, the first list that post or user names. Where there is none to ask for, that is said, and is no failure)
  async endpoints(x, m) {
    const site = await x.site();
    const tagOf = () => m.tag || (m.tag = x.get('/api/v1/feed', { api: true }).then(f => { const p = f.data && Array.isArray(f.data.posts) ? f.data.posts[0] : null; return p ? String(p.hashtag) : ''; }));
    return (await x.endpoints()).map(e => ({ user: e, run: async () => {
      let path = e.path.replace('{handle}', encodeURIComponent(site.handle)).replace('{id}', '1');
      if (e.needs !== 'none') path = path.replace('{hashtag}', 'x').replace('{list}', 'x');      // refused before the address is looked at
      if (path.includes('{hashtag}')) { const tag = await tagOf(); if (!tag) return pass(Sx('SayNothingToAskForTheFeedListsNoPost2q21', "Nothing to ask for: the feed lists no post")); path = path.replace('{hashtag}', encodeURIComponent(tag)); }
      if (path.includes('{list}')) {
        const of = path.slice(0, path.indexOf('/{list}')), up = await x.get(of, { api: true }), lists = (up.data && up.data.lists) || [];
        if (up.status !== 200) return fail(Sx('SayGETWhoseListsThisReadsAnswered6r5x', "GET {}, whose lists this reads, answered {}", of, (up.status || up.error)));
        if (!lists.length) return pass(Sx('SayNothingToAskForNamesNoList637i', "Nothing to ask for: {} names no list", of));
        // the list everyone reads of a user or a post, where it has one: who follows it, what answers it. Otherwise the first it names
        const one = lists.find(l => /^(followers|replies)$/i.test(String(l.list))) || lists.find(l => /^(followings|references)$/i.test(String(l.list))) || lists[0];
        path = path.replace('{list}', encodeURIComponent(one.list || one.name));
      }
      const got = await x.get(path, { method: e.method, body: e.method === 'GET' ? undefined : {}, api: true });
      if (got.error) return fail(e.method + ' ' + Sx('SayWasNotAnswered2a0y', "{} was not answered: {}", path, got.error));
      if (e.needs === 'none') return got.status === 200 && got.data ? pass(Sx('SayAnsweredInMs7t5h', "{} {} answered in {} ms", e.method, path, got.ms)) : fail(Sx('SayAnswered8t6j', "{} {} answered {}", e.method, path, got.status) + (got.data && got.data.error ? ': ' + got.data.error : ''));
      return got.status === 401 ? pass(e.method + ' ' + Sx('SayRefusesACallerWithNoKey47t3', "{} refuses a caller with no key", e.path)) : fail(e.method + ' ' + Sx('SayAnsweredToACallerWithNoKeyWhereItShouldRefus03ra', "{} answered {} to a caller with no key, where it should refuse", e.path, got.status));
    } }));
  },
  // every site: its home page answers under its own address, and says its own name
  async sites(x) {
    return (await x.sites()).map(s => ({ user: s, run: async () => {
      if (!s.host) return fail(Sx('SayTheLedgerGivesNoAddressToAnswerAt2qwx', "The ledger gives @{} no address to answer at", s.handle));
      const got = await x.get('/', { host: s.host }), ok = shell(got, 'https://' + s.host + '/');
      if (!ok.ok || got.status !== 200) return ok;
      const named = String(got.text || '').toLowerCase().includes(String(s.name || s.handle).toLowerCase().replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
      return named ? pass(Sx('SayAnsweredAsInMs1grt', "{} answered as {} in {} ms", s.host, s.name, got.ms)) : fail(Sx('SayAnsweredButNotUnderItsOwnNameAVisitorThereIs1vzv', "{} answered, but not under its own name, {}: a visitor there is shown another site", s.host, s.name));
    } }));
  }
};

/* ---------- a run ---------- */
module.exports = (x, { keep = 20000, each = 6000, atOnce = 5 } = {}) => {
  const kept = { run: null, tail: null };                    // the last run, and how far the chain has been checked since the start
  let under = null;                                          // a run that is going on: a second reader waits for it
  // the groups and cases as the ledger names them today, by the handles they were born with
  async function named() {
    const users = await x.named(HANDLES), u = h => users[h.toLowerCase()] || null;
    return { app: u(APP.handle), again: u(AGAIN.handle), copy: u(COPY.handle), of: u };
  }
  async function once(me) {
    const began = x.now(), m = { me, room: x.room() }, who = await named(), jobs = [], groups = [];
    for (const [handle, name, cover, about, cases, rows] of GROUPS) {
      const g = who.of(handle) || { handle, name, cover, about }, group = { handle: g.handle, name: g.name, cover: g.cover, about: g.about, cases: [] };
      for (const [h, n, c, b] of cases) {
        const u = who.of(h) || { handle: h, name: n, cover: c, about: b }, one = { handle: u.handle, name: u.name, cover: u.cover, about: u.about, ok: false, says: '', ms: 0 };
        group.cases.push(one); jobs.push({ one, what: n, run: () => RUN[h](x, m, kept) });
      }
      if (rows) {
        let list$ = [];
        try { list$ = await within(() => ROWS[rows](x, m), each, true); }
        catch (e) { group.cases.push({ handle: g.handle, name: g.name, cover: g.cover, about: g.about, ok: false, says: clip(Sx('SayItsCasesCouldNotBeReadFromTheLedger1npo', "Its cases could not be read from the ledger: {}", (e && e.message))), ms: 0 }); }
        for (const r of list$) { const one = { handle: r.user.handle, name: r.user.name, cover: r.user.cover, about: r.user.about || '', ok: false, says: '', ms: 0, listed: true }; group.cases.push(one); jobs.push({ one, what: r.user.name, run: r.run }); }
      }
      groups.push(group);
    }
    // a few at a time: each case is a question to the database or to this same server, and the pages of readers come first
    let next = 0;
    const worker = async () => { for (;;) { const job = jobs[next++]; if (!job) return; const t = x.now();
      try { const r = await within(job.run, each, false); job.one.ok = !!(r && r.ok); job.one.says = (r && r.says) || ''; }
      catch (e) { job.one.ok = false; job.one.says = clip(Sx('SayTheCheckItselfFailed8atd', "The check itself failed: {}", (e && e.message)), 400); }
      job.one.ms = x.now() - t; } };
    await Promise.all(Array.from({ length: Math.max(1, atOnce) }, worker));
    for (const g of groups) { g.passed = g.cases.filter(c => c.ok).length; g.failed = g.cases.length - g.passed; }
    const total = groups.reduce((n, g) => n + g.cases.length, 0), passed = groups.reduce((n, g) => n + g.passed, 0);
    return { ok: true, at: new Date(began).toISOString(), took: x.now() - began, total, passed, failed: total - passed, healthy: total ? Math.floor(passed * 1000 / total) / 10 : 0,
      app: who.app, again: who.again, copy: who.copy, groups };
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
  // What everyone is told: how many pass, and when that was looked at. No case, and nothing a case found.
  const brief = r => ({ ok: true, at: r.at, total: r.total, passed: r.passed, failed: r.failed, healthy: r.healthy, groups: r.groups.map(g => ({ handle: g.handle, name: g.name, cover: g.cover, passed: g.passed, failed: g.failed })) });
  return { run, last, brief };
};
Object.assign(module.exports, { APP, AGAIN, COPY, GROUPS, HANDLES, RUN, ROWS, spec, shell, within, TAIL });
