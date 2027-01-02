// https://mench.com/@2738 MENCH
// Mench web server: the web app, the protocol engine, sign-in, and a read API over Mench's caches.
// One server answers for many domains. Each domain is an entity on Mench (mench.com is @MENCH),
// and the request's host name decides whose home page loads.
const mench = require('./interactions');
const often = require('./often'), once = require('./once');
const ID = require('./ids'), { GRANT, INCLUDES_ANY: NAMED, FORM_SETTINGS, DATA_TYPES, APPS: APPS_HOME, CHOOSE, EMAIL, PHONE, GUEST, ACTIVE, ANIMALS, ENTITY: ENTITY_KIND, HUMANS, NOTIFY, UNTIL_BACK, LISTED_INTENT: LISTED } = ID;
const together = require('./together');
const { onTop } = require('./merge');               // two changes of one thing that began from the same words
const http = require('http');
const fs = require('fs');
const path = require('path');
const applayer = require('./apps/6287.layer');                      // the app layer: which app the work in hand belongs to, said on every interaction
const listOrder = require('./listorder');      // the one order of a list on Mench, as its followers are shown
const menuTrees = require('./apps/7748583');              // the menus Mench holds: a list under an app's entity, and the trees of several levels

const WEB = path.join(__dirname, 'web');
const pageparts = require('./pageparts');                   // the page's code: its parts (page/, apps/<id>.page.js), joined in the order page/order.json lists them
const FILES = { '/engine/mench.js': path.join(__dirname, 'engine', 'mench.js') };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon' };

// Whatever is said as an error in the log is heard by Mench Tests as well: what comes again and again is known without anyone reading the log (apps/3904955.errors.js)
const errorsOf = require('./apps/3904955.errors'), errors = errorsOf(), sayError = console.error;
console.error = (...said) => { sayError.apply(console, said); errors.heard(...said); };

/* ---------- the database ---------- */
let pool = null, firstPool = null, pagePool = null, ownPool = null, workPool = null, behindPool = null, countPool = null, slowPool = null, answerPool = null;
const COUNT_MOST = 4000;                                     // how long a count on a page may take, in milliseconds
const reading = new (require('node:async_hooks').AsyncLocalStorage)();      // what the work in hand answers, where it only reads (GET): 'first', 'page' or 'own' (laneOf, below), 'behind' for what nobody waits for, and '' where it is no such thing
if (process.env.DATABASE_URL) {
  const { Pool } = require('pg');
  const url = process.env.DATABASE_URL, ssl = /render\.com/.test(url) ? { rejectUnauthorized: false } : false;
  // PostgreSQL compiles a question it takes for a costly one before it runs it (jit). The site's questions are long and their
  // answers short: gathering a member's notifications took 0.3 seconds and compiling the question 3.9.
  // And where a server stops with its whole machine, as one does at each update, the database is not told: what it was asked went on, and the answer waited a quarter of an hour for
  // somebody to take it. So PostgreSQL looks every ten seconds whether whoever asked is there, and lets go of a connection nobody has answered on for a minute or two.
  const options = '-c jit=off -c client_connection_check_interval=10000 -c tcp_user_timeout=60000 -c tcp_keepalives_idle=60 -c tcp_keepalives_interval=20 -c tcp_keepalives_count=3';
  // To a question that reads much PostgreSQL gives two helpers of its own, and two such questions at once take every processor the database has: whoever opened a page then waited four seconds for what takes a fifth of one.
  // So what nobody waits for is answered with no helpers: each question of it takes one processor, and the others are there for the pages.
  const alone = options + ' -c max_parallel_workers_per_gather=0';
  // No question runs without a limit. What is written, and what works by itself, has five minutes: the longest there was took ten
  // seconds. And a change that was begun and is left open for two lets go of what it holds, Mench's one writer first. What
  // needs longer says so itself (making an index, db/keep.js; reading all of Mench, apps/3445693.js; a fork,
  // apps/5705313.js). server.test.js holds this.
  const open = { idle_in_transaction_session_timeout: 120000 };
  // (Nor does anybody wait for a connection for ever.)
  // A connection the database ends says so, also one that is in use. Where nobody hears it, the whole server ends with it.
  const heard = p => { p.on('error', () => {}); p.on('connect', c => c.on('error', e => console.error('database', e.message))); return p; };
  pool = heard(new Pool({ connectionString: url, max: 8, ssl, options, ...open, statement_timeout: 300000, connectionTimeoutMillis: 120000 }));
  // Everything this pool sends, itself or through a connection taken from it, carries the app the work in hand belongs to:
  // each mench.append leaves as mench.append_via(app, ...), so every interaction says the app it was written through (apps/6287.layer.js).
  applayer.track(pool, { wrote, stood: () => { beat.at = 0; openPages.moved(); } });
  // What a page reads goes through six connections of its own, and the database stops a question there after thirty seconds.
  // Else a few counts that run for hours could hold every connection there is, and the site would answer nobody. What is
  // written, and what works by itself, never waits for a page's question now, and no page waits longer than that for
  // another's.
  pagePool = heard(new Pool({ connectionString: url, max: 6, ssl, options, ...open, statement_timeout: 30000, connectionTimeoutMillis: 30000 }));
  applayer.track(pagePool);
  // What a page waits for before it can draw anything has three of its own: the page itself, who is reading it, the site, what things are called and the pulse, each a few short questions.
  // In the minute after an update of the site every open page asks for all it shows at once. Who was reading stood in line behind that, and a page stayed black for twenty seconds.
  firstPool = heard(new Pool({ connectionString: url, max: 3, ssl, options, ...open, statement_timeout: 30000, connectionTimeoutMillis: 30000 }));
  applayer.track(firstPool);
  // And what this server asks itself, once it is started, has four: Mench Tests opens two hundred pages in half a minute, right after every update, and nobody is to wait behind that.
  ownPool = heard(new Pool({ connectionString: url, max: 4, ssl, options: alone, ...open, statement_timeout: 30000, connectionTimeoutMillis: 30000 }));
  applayer.track(ownPool);
  // What is read by whoever writes, and by what works by itself, has six more. All who write wait for Mench's one writer lock and hold a connection meanwhile. Where
  // the one who has the lock (together.js) then asked for something through those same connections, it waited for the others and they for it, until the database
  // ended it two minutes later, and nobody could write meanwhile. So no question waits behind who writes.
  workPool = heard(new Pool({ connectionString: url, max: 6, ssl, options: alone, ...open, statement_timeout: 300000, connectionTimeoutMillis: 120000 }));
  applayer.track(workPool);
  // What is made again behind whoever asked (memory.js, `behind`), and what takes long and is asked for seldom, such as the file of the app Fork, has two: they are handed out as they were meanwhile, so nobody waits for them
  behindPool = heard(new Pool({ connectionString: url, max: 2, ssl, options: alone, ...open, statement_timeout: 120000, connectionTimeoutMillis: 120000 }));
  applayer.track(behindPool);
  // and its counts through four more, each stopped after four seconds (counted, below)
  countPool = heard(new Pool({ connectionString: url, max: 4, ssl, options, statement_timeout: COUNT_MOST, connectionTimeoutMillis: 30000 }));
  // One page reads Mench itself, the one large table, narrowed however its reader asks (see interactions, below). It does so
  // through two connections of its own, each stopped by the database after five seconds, so it cannot slow the rest of the site.
  slowPool = heard(new Pool({ connectionString: url, max: 2, ssl, options, statement_timeout: 5000, connectionTimeoutMillis: 8000 }));
  // The intents AI answers write go through three connections of their own. An intent asked of every model version writes a
  // hundred intents and more within a minute, and every one waits for the writer lock holding a connection.
  // Through the pages' own they would leave none to read with, while a loop writes forty answers. Two are written at a
  // time (apps/3467924.js, writing), and each interaction still says its app.
  answerPool = heard(new Pool({ connectionString: url, max: 3, ssl, options, ...open, statement_timeout: 300000 }));
  applayer.track(answerPool);
}
const asking = (sql, args) => { const { took } = reader.getStore() || {}; return took ? took.asks(sql, args) : () => {}; };      // one more question of a page whose time was asked for (apps/6172865.timed.js)
const STEPS = require('./numbers')({ aside: ['SecondsWhatIsBroughtInStepsAside', 1000] }), bringing = new (require('node:async_hooks').AsyncLocalStorage)();                     // true while an address that brings a great deal in is carried out: what it writes lets people go first (together.js)
const BRINGS = new Set(['entities/many', 'entities/tie', 'law/many', 'pms/apps', 'pms/skills', 'mydata/bring']);
together.polite({ late: () => reading.getStore() === 'behind' || !!bringing.getStore(), aside: () => STEPS.aside });
const behind = work => reading.run('behind', work);          // work nobody waits for: what it reads goes through two connections of its own
const asOne = a => (Array.isArray(a) && a.length > 50 && a.every(Number.isSafeInteger) ? '{' + a.join(',') + '}' : a);      // (a long list of numbers as the database reads it: left to its driver each is quoted by itself, and some lists have thirty thousand)
const ask = async (sql, args = []) => { const at = Date.now(), via = applayer.writes(sql) ? pool : { first: firstPool, page: pagePool, own: ownPool, behind: behindPool }[reading.getStore()] || workPool, line = via.idleCount || via.totalCount < via.options.max ? 0 : via.waitingCount + 1;
  const had = asking(sql, args);
  try { return (await via.query(sql, args.map(asOne))).rows; } finally { had(); if (Date.now() - at > 3000) slow(sql, Date.now() - at, line); } };      // the database itself; line: its place among the questions that waited for a connection
// A count on a page. Nothing on a page needs it to be read, and on an entity with a great deal under it one can take minutes:
// each has four seconds, after which the database stops it (countPool). Gives the rows, or null where it was stopped; that
// same count is then not tried again for ten minutes, so the next reader does not wait for it either.
const tooLong = new Map();
async function counted(sql, args = []) {
  const key = crypto.createHash('sha256').update(sql + '\n' + JSON.stringify(args)).digest('hex');
  if (Date.now() - (tooLong.get(key) || 0) < 600000) return null;
  const had = asking(sql, args);
  try { return (await (countPool || pool).query(sql, args)).rows; }
  catch (e) { if (e.code !== '57014') throw e;                 // (57014: stopped by the limit)
    if (tooLong.size > 2000) tooLong.clear();
    tooLong.set(key, Date.now()); slow(sql, COUNT_MOST); return null; } finally { had(); }
}
const countOf = async (sql, args) => { const rows = await counted(sql, args); return rows ? Number(rows[0].n) : null; };      // how many, or null where it is not known
// A question that took more than three seconds is named in the log, so it is found there and not by whoever waits for it: the
// question as the code asks it, never what it was asked about, and the same one once in ten minutes.
const slowSaid = new Map();
function slow(sql, ms, waited = 0) {
  const line = String(sql).replace(/'[^']*'/g, "'…'").replace(/\d{4,}/g, '#').replace(/\s+/g, ' ').trim(), k = line.slice(0, 120);
  if (Date.now() - (slowSaid.get(k) || 0) < 600000) return;
  if (slowSaid.size > 500) slowSaid.clear();
  slowSaid.set(k, Date.now());
  console.warn('[slow] ' + (ms / 1000).toFixed(1) + ' s' + (waited ? ', having waited for a connection as number ' + waited : '') + ': ' + line.slice(0, 260));
}
// What the server has read of Mench, kept (memory.js): what is made of it (made: the menus, the words, the apps, the conversations of a member, what they paid) is made
// once, and again when an interaction changes what it was made of, which it is told before it hands anything out. Whatever is asked while something is being made of Mench's
// entities is kept too; anything else is asked afresh.
const numbers = require('./numbers');                         // every number the site decides by, as Mench has it
const linksSay = require('./named');                          // what a link says by naming an entity, in place of a word typed in the code
const harness = require('./apps/5705434');               // the harness as Mench has it: budgets, routing, what one intent may set
const colors = require('./apps/7888518');                           // the colors it is drawn in, the same way
const firstPictures = require('./apps/3898679.pictures');           // what something new looks like where nobody chose a picture
const warns = require('./apps/7949897');                             // what is late, what ends soon and what asks to be looked at, by rules on Mench
const memory = require('./memory'), kept = memory.use(memory({ q: ask, told: () => settled(applayer.mine()), aside: behind, log: line => console.log('[memory] ' + line) })), { made } = memory, q = kept.asks;
const emoji = require('./apps/7755079')({ q, pool });      // every emoji, an entity under its group
const { iconFor } = require('./apps/3898679.iconfor');           // an icon for a thing by its name, where no emoji is called that
// Claims (apps/6172865.claims.js): what this server is doing that no other may do meanwhile (a loop being run, a background job that is
// one server's at a time). Each is a lock held on one connection this server keeps for that alone, so no page waits for
// it, and every claim is free the moment the server stops: that is how a run its server left unfinished is known.
const claimsOf = require('./apps/6172865.claims');
const claims = claimsOf({ log: line => console.log('[claims] ' + line), open: async () => {
  const { Client } = require('pg'), url = process.env.DATABASE_URL; if (!url) throw new Error('there is no database');
  const c = new Client({ connectionString: url, ssl: /render\.com/.test(url) ? { rejectUnauthorized: false } : false, connectionTimeoutMillis: 8000, keepAlive: true, application_name: 'mench claims' });
  await c.connect(); return c; } });
const pub = require('./publish');
const engine = require('./skills'), core = engine.reads({ AnswerALoopWithTrueNumbers: { needs: 'email', may: 'loops', lists: { numbers: 'name, now, before?, growth?' } } });      // skills.js: every instruction the site works by is a skill on Mench, kept in memory. What a loop's agent is told is one
pub.editWith({ check: (id, parsed) => engine.refusal(id, parsed), changed: id => engine.changed(id).catch(e => console.error('[skills] not read again: ' + e.message)) });      // a change of one that loses what the code needs is not taken; one that is taken is followed at once
const registry = require('./registry'), tray = require('./tray'), oneByOne = require('./onebyone');      // what the code needs and Mench does not hold yet, and the one writer of it
const entities = require('./entities');                      // what Mench says of an entity and of what stands under it
const whoseCode = require('./apps/6287.code');               // whose each file of the code is, and where the code is open
const { keepText } = require('./apps/7722704.keep');         // the intent that would keep a page saved from the browser
const fieldLines = require('./apps/4592');                  // the fields of an intent: its lines that give one a value, and the change of one where it stands
const born = require('./born'); born.keep.lacks = true;                              // an entity the code knows by name is found by the handle it was born with: every handle can change
const wording = require('./apps/3901966');                           // the texts the site writes in its own words, each an entity on Mench
const terms = require('./apps/7780728');                             // ...and the terms they say by their entities: {space} is what @Spaces is called
const Sx = require('./say');                                  // ...and the server's own among them: what it answers, as Mench has it today
const apiv1 = require('./apps/3901682');                           // the API: one table of endpoints, read by the gateway, the API app's page, /api.md and /openapi.json
const oauth = require('./apps/7694841.oauth');                           // signing an AI agent in to this site: OAuth 2.1, as the Model Context Protocol asks for it
const mcp = require('./apps/7694841.mcp');                               // /mcp: the same endpoints as tools inside an agent
const OUTSIDE = 'MayUseOutsideAgents';                            // the key action of whoever has an agent outside Mench read and write for them, by /mcp and by /a2a (rights.js)
const a2aOf = require('./apps/5707369.a2a');                             // /a2a and its Agent Card: this site as an agent other agents call
const leftmenu = require('./apps/3904759');                    // the left menu: the entities Mench places under @LeftMenu, in its order
const fontsOf = require('./apps/42582.fonts');                          // the header font, the body font and the size of the text, as Mench says
const ranges = require('./apps/3904641');                          // "over what time": the choices Mench lists under @TimeRange, and the stretch a page asks for
const agentsOf = require('./apps/3467947');                       // All AI Agents: its entities, the intents that say how to connect each agent, and what its page shows
// Administrators, as Mench says. An administrator is a member who holds @SuperpowerOfIdeation (placed under it or
// following it) and is an active human: placed under @ActiveMembers, or under another list @ActiveHumans ("Active
// Humans") holds. There is no setting for it. This one set, shared by every module, is filled from Mench before
// sign-in opens and read again every minute, and a member is checked afresh as they sign in or join, so their session is
// given what the interaction says they are (readAdmins, checkAdmin below).
const ADMINS = new Set();
// An administrator signed in on the site, or acting through an API key that was made as Administrator. A key made for less
// carries none of its member's administrator rights, whatever it asks for (apps/3901682.js).
const { may } = require('./rights'), opensAny = me => may(me, 'MayOpenLimitedIntents'), readsPrivate = me => may(me, 'MayReadPrivateValues');      // what is asked wherever a reader stands: a key action of Mench, and never whether somebody is an administrator (rights.js)

// Type ids are entities on Mench. These are the ones the read side needs to know by name.
const T = { seen: ID.SEEN_INTENT, next: ID.NEXT, mention: ID.MENTION, pin: ID.PIN, start: ID.START, startEntity: ID.START, cont: ID.WENT, choose: CHOOSE, agree: ID.LIKE, save: ID.SAVE, reply: ID.REPLY,
  domains: ID.INTERACTION_DOMAIN, background: ID.BACKGROUND, single: ID.SINGLE, multi: ID.MULTI, text: ID.TEXT, required: ID.REQUIRED,
  // groups the sheet of an intent reads: the types that mean a member went through an intent, the kinds of number a column adds up,
  // the references that make an intent or an entity a column, and the apps (an app is not a column)
  interactions: ID.INTENT_FORMS, adds: ID.ADD_UP, sheetIntents: ID.SHEET_INTENTS, sheetEntities: ID.SHEET_ENTITIES, apps: ID.APPS,
  blackFont: ID.BLACK_FONT };                                        // @HomeBlackFont: a site listed under it has a bright home picture, so its menu and name are written in black
const limits = require('./limits'), { LIMITS } = limits;      // the types of link that close an intent, and what each does, as Mench says it: any of these on an intent closes it to visitors who are not signed in
// Whether an intent is open, and whom a closed one opens to, are asked of the intents a list shows, one by one, from the index of what each
// references: OFFSET 0 has the database do that. Without it the database gathers every limit on Mench first wherever it expects
// many intents, a third of a second to show thirty of them.
const OPEN = `NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type = ANY($L) OFFSET 0)`;
// Who may open an intent behind a limit, besides its author and whoever may open them all: the one rule, as limits.js says it in words. "In" an entity is whoever is placed under it, by an Include link that only the
// group's own side writes, never a member's press, and that entity itself. An entity an intent is kept to may be a space, and then the intent also opens to the spaces above and under it: who is in which, and what that
// opens, is spaces.js. `who` is a member's id, or a value of the question by its name or its number (':me', '$4'). No limit lets a visitor in, so nothing is asked for one.
// Whom it keeps out (LEFT_OUT), and who has not yet viewed what comes first, or has viewed what ends it (NOT_YET), are each asked once for a question: few intents say either, and those have an index of their own
// (active_links_left_out, active_links_viewed). What is quickest to say of a row is asked first. `ever`: whether it is for them at all, whatever they have viewed.
const { SEEN_ENTITY: SEEN } = require('./ids'), { onList, isRef } = require('./listed');      // what a link says without a type of its own
const spaces = require('./spaces'), zones = require('./zones'), given = require('./given');      // and whom its work is given to (given.js), who reads it unless it leaves them out
const ONE = /** @type {const} */ ({ by: 'entity', out: false, all: false }), EACH = /** @type {const} */ ({ by: 'entity', out: false, all: true });      // what lets in who is in one of the entities it names, and what asks for all of them
const LEFT_OUT = (w, id) => { const at = `(${[`gx.entity_in = ${w}`, spaces.among('gx.entity_in', w, id, 'within')].filter(Boolean).join(' OR ')})`, of = all => `SELECT gx.intent_in FROM mench.active_links gx WHERE ${limits.is('gx.entity_type', { by: 'entity', out: true, all })} AND gx.intent_in IS NOT NULL AND gx.entity_in IS NOT NULL AND gx.entity_out IS NULL AND gx.intent_out IS NULL`;
  return `ARRAY(${of(false)} AND ${at} UNION ALL ${of(true)} GROUP BY gx.intent_in, gx.entity_type HAVING bool_and(${at}))`; };
const NOT_YET = w => { const its = (out, all) => limits.is('gy.type', { by: 'intent', out, all });
  return `ARRAY(SELECT gy.intent FROM (SELECT gl.intent_in AS intent, gl.entity_type AS type, EXISTS (SELECT 1 FROM mench.active_links gv WHERE gv.entity_in = ${w} AND gv.intent_in = gl.intent_out AND gv.entity_type IN (${limits.viewed()})) AS has
    FROM mench.active_links gl WHERE ${limits.is('gl.entity_type', { by: 'intent' })} AND gl.intent_in IS NOT NULL AND gl.intent_out IS NOT NULL AND gl.entity_in IS NULL AND gl.entity_out IS NULL OFFSET 0) gy
    GROUP BY gy.intent, gy.type HAVING (${its(false, false)} AND NOT bool_or(gy.has)) OR (${its(false, true)} AND NOT bool_and(gy.has)) OR (${its(true, false)} AND bool_or(gy.has)) OR (${its(true, true)} AND bool_and(gy.has)))`; };
const KEPT_OUT = (alias, w, id = Number(w)) => `(${alias}.id = ANY(${LEFT_OUT(w, id)}) OR ${alias}.id = ANY(${NOT_YET(w)}))`;      // whoever it is for, not this one; or not now
const GRANTED = (alias, who, id = Number(who), ever = false) => { const w = typeof who === 'string' && /^[$:]\w/.test(who) ? who : Number(who) || 0; if (!w) return 'false';
  const its = a => `${a}.intent_in = ${alias}.id AND ${a}.entity_out IS NULL AND ${a}.intent_out IS NULL`;
  return `EXISTS (SELECT 1 FROM mench.active_links gr WHERE gr.intent_in = ${alias}.id AND gr.entity_out IS NULL AND ((gr.entity_type = ${given.RUNS} AND gr.entity_in = ${w} AND gr.intent_out IS NULL) OR ((
    (gr.entity_type = ${given.WORK} AND gr.entity_in = ${w} AND gr.intent_out IS NULL) OR ((
      (${limits.is('gr.entity_type', ONE)} AND gr.intent_out IS NULL AND (gr.entity_in = ${w} OR ${spaces.READS('gr.entity_in', alias, w, id)}))
      OR (${limits.is('gr.entity_type', EACH)} AND gr.intent_out IS NULL AND NOT EXISTS (SELECT 1 FROM mench.active_links ga WHERE ${its('ga')} AND ga.entity_type = gr.entity_type AND ga.entity_in IS NOT NULL AND ga.entity_in <> ${w} AND NOT ${spaces.READS('ga.entity_in', alias, w, id)}))
      OR ((${limits.is('gr.entity_type', { by: 'entity', out: true })} OR ${limits.is('gr.entity_type', { by: 'intent' })}) AND NOT EXISTS (SELECT 1 FROM mench.active_links gf WHERE ${its('gf')} AND gf.entity_in IS NOT NULL AND ${limits.is('gf.entity_type', { by: 'entity', out: false })}))
    )${ever ? '' : ` AND ${alias}.id <> ALL(${NOT_YET(w)})`})) AND ${alias}.id <> ALL(${LEFT_OUT(w, id)}))) OFFSET 0)`; };
/** Whether a reader may read an intent, as SQL over its row `a`: it is open, it is theirs, or it opens to them. A list asks this, and never whether they may open any (readFor, below) */
const READABLE = (me, a = 'p') => `(${OPEN.replace('p.id', a + '.id').replace('$L', `'{${LIMITS}}'::bigint[]`)}${me && me.id ? ` OR ${a}.entity_creator = ${Number(me.id)} OR ${GRANTED(a, me.id)}` : ''})`;

// Who may see a file. A photo, a video or a voice note is an entity of its own, and open to everyone it would be listed under
// @Image and found by a search, a photo sent in a private task or a message too. A file is read by whoever may open an intent
// that shows it, by who sent it, and by whoever may open any limited intent. One that no intent shows is its sender's alone. SQL over an entity
// named `a`; `mine` is the reader's id, 0 for a visitor. A page of the web an AI model looked up is seen by the same rule (apps/7722709.js).
const webPages = require('./apps/7722709')({ q, born, freeHandle });
const FILE_SEEN = (a, mine) => { const w = Number(mine) || 0, lim = `'{${LIMITS.join(',')}}'::bigint[]`;
  const shown = `EXISTS (SELECT 1 FROM mench.active_links fs JOIN mench.active_intents p ON p.id = fs.intent_in WHERE fs.entity_in = ${a}.id AND fs.entity_out IS NULL AND fs.intent_out IS NULL AND (${OPEN.replace('$L', lim)}${w ? ` OR p.entity_creator = ${w} OR ${GRANTED('p', w)}` : ''}) OFFSET 0)`;
  return `((coalesce(${a}.cover, '') !~ '^(https?:/)?/' OR ${a}.entity_creator = ${w} OR NOT ${IS_FILE().replace(/\bu\.id\b/g, a + '.id')}
    OR ${shown}) AND ${webPages.SEEN(a, w, shown)})`; };
const fileShut = async (id, me) => !opensAny(me) && !(await mench.entities(q, { id, if: FILE_SEEN('u', me ? me.id : 0) }, '1')).length;      // a file, or a page an AI model looked up, that this reader may not see
const mayBeShut = u => /^(https?:\/)?\//.test(u.cover || '') || /^https?:\/\//.test(u.bio || '');      // whether an entity can be one of those: every other is seen by everybody

/* ---------- the pulse: how the server and every open page know Mench has changed ---------- */
// It moves with every interaction (apps/4341.pulse.js): what a page lists of intents is read again when it moves. What the new interactions are
// about is told to the memory, which drops what they touch.
const { beat, pulse, told: settled } = require('./apps/4341.pulse')({ q: ask, on: () => !!pool, naming: (names, ask) => refs.naming(names, ask), touched: (names, wrote) => { kept.touched(names, wrote); menuCount.touched(names && [...names, ...wrote]); engine.touched(names); }, saw: ids => kept.saw(ids), changed: about => { born.told(about); kept.changed(about); limits.look(q).catch(e => console.error('[limits] what a type of link does was not read again: ' + quiet(e))); colors.look(q).catch(e => console.error('[colors] not read again: ' + e.message)); numbers.look(q).catch(e => console.error('[numbers] not read again: ' + quiet(e))); linksSay.look(q).catch(e => console.error('[named] what links say was not read again: ' + quiet(e))); menuNumbers.look(q).catch(e => console.error('[menu] what its numbers count was not read again: ' + quiet(e))); harness.look(q).catch(e => console.error('[ai] what one intent may set was not read again: ' + quiet(e))); lookApps().catch(e => console.error('[apps] not read again: ' + quiet(e))); follow(); } });
// An open page that says what it shows asks once, and waits until something of that is another (apps/4341.live.js)
const openPages = require('./apps/4341.live')({ pulse, stopping: () => !!stopping.at });
// What is read without anybody waiting for it: who is an administrator, where files are kept, which sites are spaces. Each is made of entities and the links between them, so looking at it again
// costs nothing where none of its own changed. A request that comes with a change waits for it (fresh)
let following = Promise.resolve();
function follow() { if (state.mench) following = Promise.all([readAdmins('changed on Mench'), readFileStore('changed on Mench'), state.whole ? standSpaces() : null]).then(() => {}, e => console.error('[mench] who may do what was not read again: ' + quiet(e))); }
// Called before a page or an API answer is prepared: when the pulse has moved, forget what was remembered of intents.
async function fresh() {
  const v = await pulse(); await following;
  if (v !== beat.seen) { beat.seen = v; shapeMemo.clear(); }
  if (pool) { await Promise.all([saidApps.look().catch(e => console.error('[apps] the ones said on Mench were not read: ' + quiet(e))), warns.look().catch(e => console.error('[rules] what is late was not read: ' + quiet(e)))]);      // the apps that are said on Mench, and the rules that say what is late (apps/7938657.js, apps/7949897.js): asked at once wherever a page is put together
    await spaces.now().catch(e => console.error('[spaces] the spaces were not read: ' + quiet(e))); await webPages.list(); }      // who may read an intent kept to a space is asked with these (GRANTED), and who sees a page (FILE_SEEN)
  return v;
}

/* ---------- Mench's own words ---------- */
// Nothing the site calls a thing is typed in this code. A part of the interface that stands for an entity on Mench (an
// app, an entry of a menu, a kind of link, a button) shows that entity's name, cover and description, read from Mench
// and read again when the pulse moves: rename one on Mench and the site follows. The lists are Mench's too,
// in its order: the number on the link that lists an entity, and among equal numbers the newest link first.
// These ids are the names of the entities the code has to find; what they are called is theirs to say.
const LEGEND = { stats: ID.STATS, nodes: ID.NODES, links: ID.LINKS, removal: ID.REMOVAL, interactions: ID.INTERACTIONS, entities: ID.ENTITY, intents: ID.INTENT,
  forms: ID.FORMS, groups: ID.ENTITY_GROUPS, byMembers: ID.BY_MEMBERS,          // what the stats page lists under intents and under entities, and the groups counted through their members
  mentionOf: ID.MENTION_OF, placedBy: ID.PLACED_BY,                          // the types that count as "an intent of this form" and "an entity of this group"
  orgTypes: ID.ORGANIZATIONS,                                             // @OrganizationTypes: the kinds of organisation (For-Profit Incorporations, LLCs, Non-Profit Organizations and so on)
  defaults: ID.SETTINGS, perPage: ID.PER_PAGE, codeSeconds: ID.CODE_SECONDS, nameMin: ID.NAME_MIN,   // @PlatformDefault holds settings as the values of its links: items a page, how long a code lasts, how short a name may be
  emailUs: ID.EMAIL_US,                                             // each site's own address is the value of the link that places it under @EmailUs
  entityMenu: ID.ENTITY_MENU, intentMenu: ID.INTENT_MENU, entityOrder: ID.ENTITY_ORDER, intentOrder: ID.INTENT_ORDER,      // the two menus, and which of their entries opens first
  evenEmpty: ID.EVEN_EMPTY,                                           // @ShowEvenifEmpty: entries offered with nothing in them, to whoever can add to them
  followings: ID.FOLLOWINGS, followers: ID.FOLLOWERS }; // entries of the first that are lists of types in their own right
// The entities whose names the interface borrows. Each is kept by its id on Mench, so that a renamed handle is followed like a
// renamed name; the key is only what this code calls it. An id of 0 is an entity this code writes itself (registry.js), found by its handle.
const WORDS = { ...ID.WORDS, Terminology: 0, Story: 0, SavedViews: 0, AsItWas: 0, DayByDay: 0, NumbersThatDecide: 0, OffTheRecord: 0, HoldsUntil: 0, CheckAgainOn: 0, FactCheck: 0, FactsChecked: 0, AskAPage: 0, AgentPrice: 0, AIAgentBudget: 0, LinkMap: 0, EverySide: 0, WrittenTogether: 0, WentLiveWith: 0, PictureOfASpace: 0, YouCouldAsk: 0, Leads: 0, Join: 0, Earn: 0, GuestList: 0, NewNotePublic: 0, NewNoteJustMe: 0, ArchivedInteractions: 0, KeyActions: 0, LinedUp: 0, PayPalInvoice: 0, SendToList: 0, ChromeExtension: 0, Context: 0, Goals: 0, RulesThatAreSkills: 0, BusinessModel: 0, Domains: 0, presentation: 0, slide: 0, tree: 0, AISources: 0, CheckAnswer: 0, PhonesToTell: 0, AtWork: 0, YourDay: 0, AIJob: 0, WorkflowRun: 0, MakeATask: 0, SendAMessage: 0, ChangeAValue: 0, WaitForAYes: 0, MassEditLinks: 0, NextIntents: 0, DefaultMenu: 0, AppMenu: 0, CustomizeMenu: 0, MergeUsers: 0, GenieUserActivated: 0, BackgroundJobs: 0, Batch: 0, SecondMenuWidth: 0, AIAskedBy: 0, AIQuietHours: 0, OnlyThisTeam: 0, Points: 0, SendPreview: 0, AIConnectionsLine: 0, CalendarShow: 0, CalendarKinds: 0, LoopViewKinds: 0, DisputeTasks: 0, DoneAboutAPayout: 0, StatementFiles: 0, CashFlow: 0, CashInTheBank: 0, PlannedAmount: 0, BillDays: 0, Stripe: 0, UpsellOwn: 0, FoundLeadsComeIn: 0, Landlords: 0, LicenseHolders: 0, TaskDueGroups: 0, AIBudgetWeekly: 0, AIAppBudget: 0, AIModelBudget: 0, BackgroundView: 0, AIRanking: 0, AIWorkflow: 0, AIBilledTo: 0, AITeam: 0, AINeverSend: 0, AIBudgetAnswer: 0, AILoopEvery: 0, BestAnswer: 0, FailedAnswer: 0, CachedInputTokens: 0, Auto: 0, AIRouting: 0, RouteBalanced: 0, RouteLowestCost: 0, RouteBestQuality: 0, RouteMyPicks: 0, AIFallback: 0, FallbackOn: 0, FallbackOff: 0, AIBudgetDaily: 0, AIBudgetMonthly: 0, AIBudgetSpent: 0, BudgetStop: 0, BudgetCheapest: 0,
  ConnectorRequestScope: 0, SupplyOrders: 0, SupplyShops: 0, LeftMenu: 0, AIChats: 0, MyData: 0, MultiCalendar: 0, Licenses: 0, TaskMapper: 0, DayPlan: 0, Today: 0, HomeFile: 0, HomeCodes: 0, TaskRules: 0, Workload: 0, DaysOff: 0, InPlaceOf: 0, ListingStudio: 0, GenieScorecard: 0, GenieLaw: 0, YourStay: 0, Upsells: 0, GuestCare: 0, Access: 0, Owners: 0, Alerts: 0, Slack: 0, CustomFields: 0, DirectRentals: 0, Mapping: 0, ListingEditor: 0, ListingsByTag: 0, ExchangeRates: 0, GuestWants: 0, SkillFacts: 0, GenieRules: 0, GenieAnsweredFromFacts: 0, GenieWaitsForAPerson: 0, GenieAsksForATask: 0, Expenses: 0, CustomAgents: 0, KnowledgeSources: 0, Distill: 0, ModelArena: 0, ShareResults: 0, ContextServer: 0, AIReview: 0, AIConsensus: 0, AgentNotebooks: 0, DefaultAI: 0, Operations: 0, Financials: 0, GenieHome: 0, HostReports: 0, PaceReport: 0, OccupancyGoal: 0, Reconciliation: 0, AutomaticBilling: 0, ForksOfMench: 0, BillingDetails: 0, Inventory: 0, InventoryReport: 0, Unassign: 0, Unassigned: 0, MessagesSnoozed: 0, MessagesConversationMenu: 0, MessagesSnooze: 0, MessagesPriority: 0, MessagesStar: 0, MessagesSummarize: 0, MessagesTranslate: 0, MessagesAssignTo: 0, MessagesShow: 0, ConversationSummary: 0, CalendarViews: 0, CalendarSettings: 0, Payroll: 0, GenieCommissionRate: 0, LoginAs: 0, Forms: 0, Drive: 0, Agreements: 0, AgreementSign: 0, InSync: 0, LastSyncedOrUsed: 0, fork: 0, PMSActions: 0, ArtificialAnalysis: 0, ReleasedOn: 0, RetiredOn: 0, InputPrice: 0, OutputPrice: 0, Listings: 0, People: 0, Reservations: 0, Channels: 0, ListingChannels: 0, Guests: 0, TeamUsers: 0, SavedReplies: 0, HomeOwners: 0, TestCases: 0, GenieTests: 0, TestRunAgain: 0, TestCopyFailures: 0, API: 0, PMSImporter: 0, ConnectorPermissions: 0, PMSConnections: 0, PMSConnect: 0, PMSPreview: 0, PMSRemove: 0, PMSImport: 0, PMSStop: 0, PMSUpdate: 0, PMSUpdateSchedule: 0, PMSCompanyOf: 0, PMSChangePrices: 0, PMSPriceChanges: 0, PMSOccupancy: 0, PMSChanges: 0, PMSProofs: 0, CallsOfConnections: 0, PMSLines: 0, PMSAssistant: 0, PMSSendMessage: 0, PMSCall: 0, PMSNewThread: 0, PhoneNumbers: 0, PMSTexts: 0, ArchivedTasks: 0, UnassignedTasks: 0, TaskCalendar: 0, Notifications: 0, calendar: 0, tasks: 0, StartAfter: 0, TimeTracking: 0, PendingTasks: 0, MyTasks: 0, CompletedTasks: 0, todo: 0, workspace: 0, DueDate: 0, TaskStatus: 0, Pending: 0, Working: 0, Finished: 0, Cancelled: 0, HiddenLinks: 0, feed: 0, ForYou: 0, Following: 0, Trending: 0, ShowFewer: 0, WhyThisPost: 0, CopyHandle: 0, CopyHashtag: 0, Invited: 0, InviteLink: 0, FirstSteps: 0, VerifiedWebsite: 0, VerifyWebsite: 0, MessageRequests: 0, MessagesStatus: 0, MessagesPending: 0, MessagesDone: 0, MessagesDates: 0, MessagesToday: 0, MessagesYesterday: 0, MessagesLast7Days: 0, MessagesLast30Days: 0, MessagesGroupBy: 0, DownloadMyData: 0, Reposted: 0, QuotePost: 0, Poll: 0, Draft: 0, Drafts: 0, Loops: 0, LoopRun: 0, NewLoop: 0, RunLoopNow: 0, PauseLoop: 0, ResumeLoop: 0, GenieBilling: 0, Skill: 0, GenieAI: 0, Workspaces: 0, Post: 0, Profile: 0, RecentlyCreated: 0, Credentials: 0, saved: 0, WhoToFollow: 0, AIUsage: 0, AllModels: 0, InputTokens: 0, OutputTokens: 0, ImagesMade: 0, VideoSeconds: 0, SourceDuplicates: 0, HomeTree: 0, LearnMore: 0 };
// The fields of an interaction. Mench lists them under @Interactions, each an entity with its own name and icon; this says which
// column of an interaction each of those entities stands for. History shows the fields Mench lists, in Mench's order.
const INTERACTION_FIELD = new Map([[ID.INTERACTION_ID, 'id'], [ID.REMOVAL, 'replaces'], [ID.INTERACTION_TIME, 'time'], [ID.INTERACTION_TYPE, 'type'], [ID.INTERACTION_DOMAIN, 'site'], [ID.INTERACTION_CREATOR, 'by'], [ID.INTERACTION_UP, 'ui'], [ID.INTERACTION_DOWN, 'uo'], [ID.INTERACTION_LEFT, 'pi'], [ID.INTERACTION_RIGHT, 'po'], [ID.INTERACTION_NUMBER, 'num'], [ID.INTERACTION_VALUE, 'value']]);
const asWord = u => ({ id: Number(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: String(u.bio || '').split('\n')[0] });
// what stands under an entity, in Mench's order
const under = async id => (await mench.links(kept, { with: { u: 'entity_out' }, entity_in: Number(id), entity_type: pub.INCLUDE, alone: true }, 'u.id, u.handle, u.name, u.cover, u.bio, l.value', listOrder.UNDER('l'))).map(r => ({ ...asWord(r), value: r.value || '' }));
// Which link types are hidden: the entities Mench places under @HiddenLinks. Every other type is public: whoever
// can open the entity or intent on each end of a link may read it. A hidden link is read by the member who made it, the
// entity or intent on its other end, and whoever may read private values. Where Mench does not say it, nothing is shown.
const hiddenTypes = async () => { const h = await born.idOf(q, 'HiddenLinks'); if (!h) throw new Error('Mench does not say which links are hidden'); return new Set((await under(h)).map(x => x.id)); };
// The values written before stay where they are, and are kept off every page (NOISE).
const NOISE = /^\u2063[0-9a-f]{32}$/;
const noise = async () => null;
const forestMemo = new Map();                                // the tree a home page opens on, until what it shows changes
// What a home page shows changes only when Mench's content does: an interaction of a type that is not hidden (a view, a
// listing, a walk's step are hidden, and come by the hundred). The newest such interaction is the "content pulse": the home
// pages (their intents and the tree they open on) are kept until it moves, then made again, by a warmer that runs every
// few seconds for the sites read lately, so a visitor nearly never waits for them.
let cp = '';
const contentPulse = async () => (cp = !pool ? '' : await made('the newest interaction that changes a home page', async () => { const hide = [...await hiddenTypes()];
  const [r] = await mench.interactions(q, { if: 'NOT (entity_type = ANY(:x::bigint[]))', given: { x: hide.length ? hide : [0] } }, 'id', 'id DESC', 1); return String(r ? r.id : 0); }, { of: null }).catch(() => cp));      // (a database that is away: the last reading)
const homeMemo = new Map();                                   // site id -> { cp, feed, at }; the first batch of a home page's intents
const homeRead = new Map();                                   // site id -> the site, and when its home was last read
const visitorsFeed = site => reader.run({ me: null }, () => api.feed(site));      // what is kept of it goes to whoever comes next, so it is what a visitor may read, whoever asked first
async function homeFeed(site, before) {
  if (/^\d{1,18}$/.test(before || '')) return api.feed(site, before);          // the batches after the first are read as asked
  const cp = await contentPulse(), h = homeMemo.get(site.id);
  homeRead.set(site.id, { site, at: Date.now() });
  if (h && h.cp === cp) return h.feed;
  const feed = await visitorsFeed(site);
  homeMemo.set(site.id, { cp, feed, at: Date.now() });
  return feed;
}
// The warmer: a home page read in the last hour is made again as soon as its content changes. A background job
// (@JobHomePages, every four seconds): what it makes is not said, turn by turn, and a turn that fails is.
async function warmHomes() {
  if (!pool || !state.mench) return '';
  const cp = await contentPulse();
  for (const [id, r] of homeRead) {
    if (Date.now() - r.at > 3600000) { homeRead.delete(id); continue; }
    const h = homeMemo.get(id);
    if (h && h.cp === cp) continue;
    const feed = await visitorsFeed(r.site); homeMemo.set(id, { cp, feed, at: Date.now() });
    if (r.site.homeKind === 'tree') await api.forest(r.site).catch(() => {}); if (r.site.homeKind === 'genie') await genieHome.page(r.site).catch(() => {}); if (r.site.covers) await covers.of(r.site).catch(() => {});
  }
  return '';
}
// A list of Mench with what the composer needs to offer each entry: its handle to reference, its name, cover and first line.
// The AI apps as the composer offers them: each app, and under it its versions, newest first, to reference one by one.
async function aiList() {
  const l = await listUnder(ID.AI_APPS);
  // what each is, for the menu that marks and sorts out what an intent references: an app that answers (agent), @AllAIAgents (all),
  // or the one that asks every model of every app (every); the others add to how an intent is answered
  const kinds = l ? new Map((await ai.apps()).map(a => [a.id, a.all ? 'all' : a.every ? 'every' : a.dflt ? 'default' : a.service ? 'agent' : ''])) : new Map();
  // The AI commands (apps/5705434.js). The list @AIApps holds is no entry to reference: it is given apart, by its own name, with
  // the commands under it in its own order, and the writing window lists them under the AI apps. What an intent references to
  // change how its AIs answer is one of those entities, and nothing else.
  const cid = l ? await ai.commandsId().catch(() => 0) : 0;
  if (cid && l.items.some(u => Number(u.id) === cid)) { l.items = l.items.filter(u => Number(u.id) !== cid); l.commands = await listUnder(cid); }
  if (l) for (const u of l.items) { u.role = kinds.get(Number(u.id)) || undefined; const vs = await ai.versions(u); if (!vs.length) continue;
    // each with the day it came out, the most recently released first; one with no day keeps its place after them
    const out = await models.released(vs.map(v => v.id)).catch(() => new Map());
    u.versions = vs.map((v, i) => ({ handle: v.handle, name: v.name, cover: v.cover, model: v.model, released: out.get(v.id) || undefined, i }))
      .sort((a, b) => String(b.released || '').localeCompare(String(a.released || '')) || a.i - b.i).map(({ i, ...v }) => v); }
  // before them the agents that answer whoever asks with an AI model they were given (given): nobody needs one connected for those (apps/7694826.js)
  if (l) l.items.unshift(...(await ai.agents.answering().catch(e => { console.error('[agents] ' + e.message); return []; })).map(a => ({ ...a, role: 'given' })));
  return l;
}
// The settings of each form, read from Mench: an entity placed under a form (an entity under @HumanReplies) that is also placed
// under @FormSettings (entity 42179) is a setting of that form, in the order the form lists them. What a setting takes is the
// data type it is placed under (an entity under @DataTypes): a number, a date, a time, words. A setting under none is a switch,
// on when it is referenced. The composer's guide shows a form's settings once that form is chosen.
// How many intents an intent leads to on a line of their own (ON_A_LINE), itself included: each intent is visited once, however many paths lead to it, so intents
// that lead back together cost no more than any others (following every path instead grows twice over at each such fork).
const REACH = `WITH RECURSIVE t(id) AS (SELECT $1::bigint UNION SELECT l.intent_out FROM t JOIN mench.active_links l ON l.intent_in = t.id AND l.entity_type = ANY (ARRAY[$2]::bigint[]) AND l.intent_out IS NOT NULL JOIN mench.active_intents p ON p.id = t.id AND (chr(10) || p.body || chr(10)) ~ (chr(10) || '[[:blank:]]*#' || l.intent_out || '[[:blank:]]*' || chr(10))) SELECT count(*) AS n FROM t`;
// Everything the writing window's menus hold that the legend does not, in one light read: the marks of the @ and # menus
// (read from the type tree, where /api/stats counted all of Mench to give them, but for those their entry of the menu leaves out: listed.js), every form's settings, and what each
// entry of every menu is, as its information button says it: the forms, the AI apps, their versions, the AI commands, the
// marks and the settings. Read again when Mench moves; the page keeps it, and reads it at its start.
const tipOf = bio => { const b = String(bio || '').trim(); return b.length > 280 ? b.slice(0, 279).trimEnd() + '…' : b; };      // as a glance says it
const writeMenu = () => made('the menus of the writing window', async () => {
  const t = await pub.types(q), fs = await formSettings(), L = (await legend()).lists || {};
  const [toEntity, toIntent] = await Promise.all(['NewNoteToSource', 'NewNoteToNote'].map(h => born.idOf(q, h).then(Number, () => 0))), at = { mentions: toEntity, ideas: toIntent }, out = await entities.blocked(q, [toEntity, toIntent]);
  const kinds = t.kinds.filter(k => at[k.key] !== undefined).map(k => ({ key: k.key, types: k.types.filter(x => x.prefix !== null && !out.get(at[k.key]).has(x.id)).map(x => ({ mark: x.prefix + x.sign, name: x.name, handle: x.handle })) }));
  const handles = new Set(), add = h => { if (h) handles.add(String(h).toLowerCase()); };
  for (const k of kinds) for (const x of k.types) add(x.handle);
  for (const list of Object.values(fs.forms || {})) for (const x of list) add(x.handle);
  for (const l of [L.forms, L.ai, L.ai && L.ai.commands]) if (l) { add(l.handle); for (const u of l.items || []) { add(u.handle); for (const v of u.versions || []) add(v.handle); } }
  { const walk = n => { add(n.handle); (n.kids || []).forEach(walk); }; Object.values((await legend()).tree || {}).filter(n => n.kids).forEach(walk); }      // every entry of the bar, as Mench holds its tree (apps/7748583.js)
  const tips = {};
  if (handles.size) for (const u of await mench.entities(q, { named: [...handles] }, 'handle, name, bio')) tips[u.handle.toLowerCase()] = [u.name || u.handle, tipOf(u.bio)];
  return { at: Date.now(), kinds, fs, tips };
});
// A member holds a superpower when they are placed under it or follow it. @SuperpowerOfIdeation is who may make new
// entities: the New Entity button under the left menu is theirs, and only theirs.
async function holds(uid, power) {
  if (!uid) return false;
  const id = await born.idOf(q, power).catch(() => 0);
  if (!id) return false;
  return (await mench.links(kept, { entity_in: id, entity_out: uid, entity_type: [pub.INCLUDE, social.TYPE.follow], alone: true }, '1', '', 1)).length > 0;
}
// An intent's words cut short for a glance, never inside a reference to an entity or an intent, nor an address: the cut moves to just
// before it, or just after when before would leave too little, then to the end of a word near it
function cleanCut(text, most) {
  const t = String(text || '');
  if (t.length <= most) return t;
  let at = most - 1;
  const spans = [];
  for (const m of t.matchAll(/(^|[\s(\[{"'])((?:\*{2,3}|_{2,3}|~~|[+\-!?:;.,|=_~^*])?[@#][A-Za-z0-9][A-Za-z0-9._]{0,80})/g)) spans.push([m.index + m[1].length, m.index + m[0].length]);
  for (const m of t.matchAll(/https?:\/\/\S+/g)) spans.push([m.index, m.index + m[0].length]);
  for (const [from, to] of spans) if (at > from && at < to) { at = from >= most * 0.6 ? from : to; break; }
  if (at >= t.length) return t;
  const space = Math.max(t.lastIndexOf(' ', at), t.lastIndexOf('\n', at));
  if (space > at * 0.85) at = space;
  for (const [from, to] of spans) if (at > from && at < to) at = from;
  return t.slice(0, at).trimEnd() + '…';
}
// Putting in order who follows an entity. A list of 55 or fewer can be sorted by hand by the entity itself, whoever made it, or whoever
// may place any entity: each link gets the num of its place, 1, 2, 3 ... (a link is changed by writing it again with the new num,
// replacing the old one, oldest first). Reset writes every num back to 0, the order of a list never sorted, in which the newest
// come first. A list whose links carry private values (an AI key) is not sorted, since writing them again would copy a member's
// private value into an interaction someone else wrote.
async function orderOf(me, handle) {
  if (!me) throw new pub.Say(Sx('SaySignInFirst', "Sign in first"));
  const [u] = await mench.entities(q, { named: String(handle || '').replace(/^@/, '') }, 'id, handle, name, entity_creator AS creator');
  if (!u) throw new pub.Say(Sx('SayNoEntityIsCalled2wx3', "No {entity} is called @{}", handle));
  // (whoever first saved the menu of a site or a space made the entity that keeps it, which gives them no say over it later)
  const madeIt = Number(u.creator) === me.id && !(await leftmenu.entities(q, [leftmenu.KINDS.site, leftmenu.KINDS.space])).has(Number(u.id));
  if (!(may(me, 'MayPlaceEntities') || me.id === Number(u.id) || madeIt)) throw new pub.Say(Sx('SayOnlyWhoeverMadeItOrWhoeverMayPlaceAnyEntityP84m8', "Only @{}, whoever made it, or whoever may place any {entity} puts its list in order", u.handle));
  const types = await followTypes(true);
  const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: u.id, entity_type: types, alone: true }, `l.id, l.entity_type AS type, l.num, l.entity_out, l.value, u.handle, u.name, coalesce(u.cover, '') AS cover, (SELECT c.time FROM mench.interactions c WHERE c.id = (SELECT min(f.id) FROM mench.interactions f WHERE f.entity_type = l.entity_type AND f.entity_in = l.entity_in AND f.entity_out = l.entity_out AND f.intent_in IS NULL AND f.intent_out IS NULL)) AS since`, listOrder.UNDER('l'), SHOWS.order + 1);
  return { u, rows };
}
async function orderRead(me, handle) {
  const { u, rows } = await orderOf(me, handle);
  await privateFields();
  return { entity: { handle: u.handle, name: u.name || u.handle }, most: SHOWS.order, too: rows.length > SHOWS.order, sorted: rows.some(r => Number(r.num) > 0), hidden: rows.some(r => r.value && hiddenValue({ type: r.type, entity_in: u.id, value: r.value })),
    rows: rows.slice(0, SHOWS.order).map(r => ({ link: String(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover, num: Number(r.num) || 0, since: r.since, kind: (viaOf(Number(r.type)) || {}).name || '' })) };
}
async function orderSave(site, me, body) {
  const { u, rows } = await orderOf(me, body.entity);
  if (rows.length > SHOWS.order) throw new pub.Say(Sx('SayThisListHoldsMoreThanTooManyToPutInOrderByHa7oae', "This list holds more than {}, too many to put in order by hand", SHOWS.order));
  await privateFields();
  if (rows.some(r => r.value && hiddenValue({ type: r.type, entity_in: u.id, value: r.value }))) throw new pub.Say(Sx('SayThisListHoldsPrivateValuesSoItIsNotPutInOrde2ctk', "This list holds {private values}, so it is not put in order by hand"));
  const byId = new Map(rows.map(r => [String(r.id), r]));
  let want;
  if (body.reset) want = rows.filter(r => Number(r.num) > 0).sort((a, b) => new Date(a.since) - new Date(b.since)).map(r => [r, 0]);      // oldest first, so the newest stay first
  else {
    const ids = Array.isArray(body.links) ? body.links.map(String) : [];
    if (ids.length !== rows.length || new Set(ids).size !== ids.length || ids.some(id => !byId.has(id))) throw new pub.Say(Sx('SayTheListChangedWhileItWasBeingSortedOpenItAga6yun', "The list changed while it was being sorted. Open it again"));
    want = ids.map((id, i) => [byId.get(id), i + 1]).filter(([r, n]) => Number(r.num) !== n);
  }
  if (!want.length) return { ok: true, interactions: 0 };
  await together(pool, async run => {
    for (const [r, n] of want) await mench.write(run, site.id, me.id, Number(r.type), { entity_in: u.id, entity_out: Number(r.entity_out), num: n, value: r.value, replaces: Number(r.id) });
  });
  beat.at = 0;
  console.log('[order] @' + u.handle + ': ' + (body.reset ? 'order reset' : 'put in order') + ' by @' + me.handle + ', ' + want.length + ' links written again');
  return { ok: true, interactions: want.length };
}
// Loops. A loop is an intent that references @Loops on a line of its own, followed by when to run as the five fields of a cron
// expression, read in UTC ("@Loops 0 9 * * *"). That line is an ordinary reference: the rest of the line is the value of the
// link, as for any @ that opens a line. Twice a minute the server looks at every such link, and for each whose time has come
// it does what publishing the intent did: the AI apps the intent references answer it afresh, shown the whole tree it starts, on
// the writer's own keys.
//
// Every run stands on a list (apps/3904406.js, listed.js): the loop's intent on @LoopRun, or on the list of what came of the run, with the minute
// as its number. Who wrote it is who started that run: the Loops app when its time came, the member who ran it by hand. A run
// that found nothing to add or change is a blank view; one that added or changed something carries what, as its value; one
// that could not do its work says why ("Not done: …"). A loop its member paused (its intent stands on
// @LoopPaused until it is resumed) is passed over when its time comes.
const loops = require('./apps/3904406');
const { vaultList, vaultDo, sealed, sealedDo } = require('./apps/5840354.keep')({ beat, can: (...a) => rights.can(...a), keys, pool, q, told: (...x) => toldOfSafety(...x) });      // Credentials: kept as their member locked them
// The number of a pin in the left menu: of an entity, the intents it wrote; of an intent, the intents in the tree it leads to, itself counted
// What is new under a pin of a left menu since its member last opened it, written by somebody else, of what they may read: the intents that reference a pinned entity, and those that answer a pinned intent or that it leads to.
// Nothing before they opened it once: what was there when it was pinned is not new
const pinCount = async (kind, id, me) => { const entity = kind === 'entity', [at] = await q(entity ? `SELECT max(l.id) AS id FROM mench.active_links l WHERE l.entity_type = $1 AND l.entity_in = $2 AND l.entity_out = $3 AND l.intent_in IS NULL` : `SELECT max(l.id) AS id FROM mench.active_links l WHERE l.entity_type = $1 AND l.intent_in = $2 AND l.entity_in = $3`, [entity ? SEEN : T.seen, id, me.id]), since = Number(at && at.id) || 0; if (!since) return 0;
  const under = entity ? `EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_in = $1 AND l.entity_type = ${T.mention} AND l.entity_out IS NULL AND l.intent_out IS NULL)` : `(EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = p.id AND l.intent_out = $1 AND l.entity_type = ${T.reply}) OR EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = $1 AND l.intent_out = p.id AND l.entity_type = ${T.next}))`;
  return Number((await q(`SELECT count(*) AS n FROM mench.active_intents p WHERE p.id > $2 AND p.entity_creator <> $3 AND p.body IS NOT NULL AND ${under} AND ${READABLE(me)}`, [id, since, me.id]))[0].n); };
// the words an intent's writer wrote: its lines that do not open with a reference
const ownWords = body => String(body || '').replace(/\u200b/g, '').split('\n').filter(l => !/^[ \t]*[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]/.test(l)).join('\n').trim();
// Genie's commission on talktogenie.ai's home. The intents that say it are his, on Mench, in his words. Each says the
// rates its figures were worked out with on lines of their own (@GenieCommissionRate 2.5%), and once a rate on Mench
// is another one, the figures of the intent are worked out again with it (apps/5733853.billing.js, restated) and nothing else
// in it changes.
async function genieCommission() {
  const [sh, rate, typical] = await Promise.all([born.OWNER, 'GenieCommissionRate', 'TypicalPropertyManagerFee'].map(h => born.idOf(q, h).catch(() => 0)));
  if (!sh || !rate || !typical) return;
  // each rate: the newest link that places it with a value, and the site it is placed under (Talk To Genie, whatever it is called today)
  const placed = async id => { const [r] = await mench.links(q, { entity_out: id, entity_type: pub.INCLUDE, alone: true, if: `coalesce(value, '') <> ''` }, 'entity_in, value', 'id + 0 DESC', 1); return r ? { site: Number(r.entity_in), pct: genieBillingRates.percentOf(r.value) } : null; };
  const rp = await placed(rate), tp = await placed(typical), r = rp && rp.pct, t = tp && tp.pct, site = rp && rp.site;
  if (!r || !t || !site) return;
  const me = { id: Number(sh) };
  // (an intent's words are kept with the id of what they reference, "@3914552 2.5%", never its handle)
  const said = (body, id) => { const m = new RegExp('^@' + Number(id) + '(?![A-Za-z0-9])[ \\t]+(.+)$', 'mi').exec(String(body || '')); return m ? genieBillingRates.percentOf(m[1]) : null; };
  for (const p of await mench.links(q, { with: { p: 'intent_in' }, entity_type: T.mention, entity_in: rate, 'p.entity_creator': sh }, 'DISTINCT p.id, p.hashtag, p.body', 'p.id')) {
    const was = [said(p.body, rate), said(p.body, typical) || t]; if (!was[0] || (was[0] === r && was[1] === t)) continue;
    const text = genieBillingRates.restated(named(p.body, await lookup([p.body])), was, [r, t]);
    await pub.publish(pool, q, { site: { ...HOME, id: Number(site) }, me, text, edit: Number(p.id), language: 'en' });
    beat.at = 0; console.log('[genie] #' + p.hashtag + ' says the rates on Mench: ' + r + '% and ' + t + '%');
  }
}
// The number beside each entry of the left menu (apps/7950527.js): how each thing it can count is counted, under the handle its entity was born with. Which app shows which is
// said on Mench (@MenuNumbers), and what each counts stands in its name and its description there. Nothing here is kept for longer than a few seconds: how long
// a number stands, and what makes it be counted again, is said there once for all of them
const menuNumbers = require('./apps/7950527'), { share, dollars, seen: withSeen, soon: toDo } = menuNumbers;      // `share`: a share of a hundred, shown in percent; `dollars`: a sum in US dollars; `seen`: one that a message seen changes; `soon`: what somebody has to do, which an open page follows
const menuCount = menuNumbers({
  CountConversationsWaiting: withSeen(async (site, me) => inbox.pending(me)), CountWhatWaitsForYou: async (site, me, { day }) => atWork.waiting(site, me, day),
  CountTestCasesFailed: async (site, me) => { const r = health.last(); return rights.may(me, 'MayRunTestCases') && r ? r.failed : null; }, CountGenieTestsFailed: async (site, me) => { const r = genieHealth.last(); return rights.may(me, 'MayRunTestCases') && r ? r.failed : null; },
  CountEntitiesAndIntents: async () => { const l = await api.numbers(); return Number(l.entities || 0) + Number(l.intents || 0); }, CountInteractions: async () => { const l = await api.numbers(); return l.entities + l.intents + l.links; },
  CountIntentsSaved: async (site, me) => Number((await mench.links(q, { with: { p: 'intent_in' }, entity_type: T.save, entity_in: me.id, entity_out: mench.NONE, if: `(${OPEN.replace('$L', ':limits')} OR p.entity_creator = :me OR :x OR ${GRANTED('p', ':me', me.id)})`, given: { limits: LIMITS, me: me.id, x: opensAny(me) } }, 'count(*)::int AS n'))[0].n),
  CountTasksOpen: toDo(async (site, me) => { const r = await tasks.list(site, me); if (!r || !Array.isArray(r.tasks)) return null;      // (done: a status @CompletedTasks lists, apps/3897375.js)
    const away = new Set((r.spaces || []).filter(w => w.archived).map(w => w.handle.toLowerCase())); return r.tasks.filter(t => t.forMe && !t.archived && !(t.space && away.has(t.space.handle.toLowerCase())) && !t.done).length; }),
  CountApps: async (site, me) => appStore.count(site, me),
  CountAgentsConnected: async (site, me) => { const r = await agents.list(me, ''); return (r && r.agents ? r.agents : []).filter(a => (a.key && a.key.on) || (a.connections && a.connections.length)).length; },
  CountIntentsWritten: async (site, me) => Number((await mench.intents(q, { entity_creator: me.id }, 'count(*)::int AS n'))[0].n),
  CountConnections: async (site, me) => { const r = await pms.state(site, me, '*'), a = await agents.list(me, '');      // as the page of Connectors lists them
    return ((r && r.connections) || []).length + (a && a.agents ? a.agents.reduce((t, x) => t + (x.key && x.key.conn ? 1 : 0) + x.connections.length, 0) + a.connections.length : 0); },
  CountListings: async (site, me) => portfolio.counts(me, 'listings'), CountCustomFields: async (site, me) => (me.viaKey ? null : saidApps.full(me, 'customfields')),
  CountPeople: async (site, me) => { const r = await portfolio.people(me, {}); return r && !r.loading && Number.isFinite(r.total) ? r.total : null; },
  CountReservationsUpcoming: async (site, me, { day }) => portfolio.counts(me, 'reservations', { day }), CountGuestsStaying: async (site, me, { day } = {}) => portfolio.counts(me, 'staying', { day }),      // (the member's own day)
  CountChannelsLive: share(async (site, me) => portfolio.counts(me, 'exposure')), CountLicensed: share(async (site, me) => portfolio.counts(me, 'licenses')),
  CountRatings: share(async (site, me) => { const of10 = (await portfolio.keepersOf(me)).length ? await portfolio.counts(me, 'ratings') : await cleaned.average(me); return of10 === null ? null : of10 * 10; }),      // (for whoever reads no connection: of the stays they cleaned for)
  CountPayoutsReconciled: async (site, me) => reconcile.count(me), CountUpcomingIncome: dollars(async (site, me, { day } = {}) => financials.value(me, { day })),
  CountCredentials: async (site, me) => (await vaultList(me).catch(() => ({ total: 0 }))).total, CountMembersToSignInAs: async (site, me) => (await loginAsList(me, '').catch(() => ({ total: null }))).total,
  CountBrowsersConnected: async (site, me) => (await browserExt.list(me)).total, CountKeyActions: async () => (await rights.actions()).length,
  CountAgreements: async (site, me) => agreements.total(site, me), CountInvoicesNotPaid: async (site, me) => invoices.unpaid(me), CountGenieInvoices: async (site, me) => genieBilling.unpaid(me),
  CountFiles: async (site, me) => drive.total(me), CountEventsUpcoming: async (site, me, { day } = {}) => (await calendar.counts(site, me, day)).upcoming, CountTasksUpcoming: async (site, me, { day } = {}) => (await calendar.counts(site, me, day, 'tasks')).upcoming,
  CountConversationsBroughtIn: async (site, me) => myData.total(me), CountConversationsWithAI: async (site, me) => (await aiChats(me, { n: 1 })).total, CountEverythingCreated: async (site, me) => (await createdBy(me, 0, 1)).total,
  CountSpaces: async (site, me) => spacesApp.count(me), CountDomains: async (site, me) => domains.count(me),
  CountCheckoutsToLookAt: async (site, me) => taskMapper.count(site, me), CountWhatNeedsYouToday: async (site, me) => todayApp.count(site, me), CountGoalsBehind: async (site, me) => (await goals.count(me)) || null, CountReservationsWithoutAUnit: async (site, me) => (await unassign.count(me)) || null, CountMappings: async (site, me) => mapping.count(me), CountListingChanges: async (site, me) => listingEditor.count(me), CountListingTags: async (site, me) => portfolio.counts(me, 'tags'), CountWhatIsKnownOfHomes: share(async (site, me) => homeFile.count(me)), CountHowGoodListingsAre: share(async (site, me) => studio.count(me)), CountHowOftenGenieIsRight: share(async (site, me) => scorecard.count(me)), CountGuestsWithStepsLeft: async (site, me) => guestStay.count(me), CountUpsellsThatWait: async (site, me) => upsells.count(me), CountGuestsWhoNeedCare: async (site, me) => guestCare.count(me), CountGuestsWithNoWayIn: async (site, me) => access.count(me), CountHomeOwners: async (site, me) => owners.count(me),
  CountFactsProposed: async (site, me) => (await factCheck.count(me)) || null, CountLinesWaiting: async (site, me) => ctxServer.count(me), CountCopiesShared: async (site, me) => shareApp.count(me), CountIntentsInTheArena: async (site, me) => arenaApp.count(me), CountDistillations: async (site, me) => distillApp.count(me), CountTreesBegun: async (site, me) => treeDrafts.count(me),
  CountDocumentsKnown: async (site, me) => knowledge.count(me), CountCustomAgents: async (site, me) => ai.agents.count(me),
  CountReportsOpen: toDo(async (site, me) => (await Promise.all([saidApps.count(me, 'fix'), saidApps.count(me, 'supplyorders'), expenses.open(me), inventory.open(me), payroll.open(me)])).reduce((a, n) => a + (n || 0), 0)),      // (what its tabs say, together)
  CountExpenses: async (site, me) => expenses.open(me), CountPeopleOnPayroll: async (site, me) => payroll.open(me), CountItemsInStock: async (site, me) => inventory.count(me), CountListingsRented: async (site, me) => directRentals.count(me), CountPriceChanges: async (site, me) => pace.count(me),
  CountGenieAnswers: async (site, me) => Promise.race([genie.count(me), new Promise(r => setTimeout(() => r(null), 3000))]),      // no number rather than a menu that waits, while the properties are still being read after a start
  CountSkillsInForce: async (site, me) => appStore.knows(site, me), CountLoops: async (site, me) => (await loopLinks(rights.may(me, 'MayManageLoops') ? null : me.id)).length,
  CountAIModels: async (site, me) => { const r = await models.index(me); return r && Array.isArray(r.models) ? r.models.length : null; },
  CountBackgroundJobs: async (site, me) => (rights.may(me, 'MayRunBackgroundJobs') ? jobs.keys().length : null),      // (one that is late, stuck or failing fails a test)
  said: { keys: () => [...saidApps.now().keys()], count: (me, key) => saidApps.count(me, key) },      // an app whose page is said on Mench: how many it lists
  pin: async (site, me, { of }) => { const kind = of[0] === '@' ? 'entity' : 'intent', x = await findFor(kind, of.replace('@', ''), me); return x && pinCount(kind, Number(x.id), me); },      // a pin of the member's menu, where they may read it
}, { pulse: () => beat.v });
// The fork (apps/5705313.js): one file with the schema and the basic entities, for anyone to start a Mench of their own from. Made
// from Mench when it is asked for, and given out again for half an hour; nothing of anyone is in it.
let forkApp = null;
const forkOf = () => forkApp || (forkApp = require('./apps/5705313')({ q, pool, behind, GUEST, ENTITY: ENTITY_KIND, sites: loadSites, email: siteKey.email, phone: siteKey.phone, born, HOME: HOME.id, INCLUDE: pub.INCLUDE, FOLLOW: social.TYPE.follow, ACTIVE, NOTIFY, CONTACTS: [EMAIL, PHONE],
  SECRET: [...SECRET_FIELDS], KINDS: [...Object.values(pub.KIND), ID.LINKS], LIMITS, DOMAINS: T.domains, privateFields, hiddenTypes, skills: async () => [...engine.all(), ...(await ownLoops.all()).map(x => x.intent)], makers: () => byWhom(),
  build: process.env.RENDER_GIT_COMMIT ? BUILD.slice(0, 7) : '', log: line => console.log('[fork] ' + line) }));
// The forks there are, and what this Mench says of itself where it is one (apps/5705313.forks.js)
const forksApp = require('./apps/5705313.forks'); let forksNow = null;
const forksOf = () => forksNow || (forksNow = forksApp({ q, pool, pub, home: HOME, sites: loadSites, began: () => forkOf().keeps(), build: () => (process.env.RENDER_GIT_COMMIT ? BUILD.slice(0, 7) : ''), tests: () => health.last(), freeHandle,
  may: me => rights.may(me, 'MayMakeForks'), edits: async (me, id) => !!me.admin || (await mench.entities(q, { id, entity_creator: me.id }, 'id')).length > 0, moved: () => { beat.at = 0; }, log: line => console.log('[fork] ' + line) }));
// Whom a description names is kept by number, so a rename is one interaction and every name follows by itself (apps/31912.refnames.js). At each start the ones written before that, or before anybody
// went by the name in them, are given the number: the site's own upkeep, written in its own name.
const refs = require('./apps/31912.refnames')({ q, pool, log: line => console.log(line) });
async function namesByNumber() {
  if (!pool) return;
  const r = await refs.sweep({ domain: HOME.id, by: HOME.id });
  if (r.written) beat.at = 0;
}
// An intent whose words name who may read it, while no link does, is read by everybody: each is said in the log by its number, to be put right by an edit. The words of every intent are read for it, so it is asked
// once a night, with what else is held against all of Mench (copies, below)
async function openByTheirWords(run) {
  const marks = [...(await pub.types(q)).byId.values()].filter(x => LIMITS.includes(x.id) && x.sign === '@' && x.prefix).map(x => '\\' + x.prefix).join('');
  const open = marks ? await mench.intents(run, { body: { match: '(^|\n)[ \t]*[' + marks + ']@[A-Za-z]' }, if: 'NOT EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_type = ANY(:limits::bigint[]))', given: { limits: LIMITS } }, 'p.id', 'p.id', 100) : [];
  if (open.length) console.log('[refs] read by everybody, though their words name who may read them: intents ' + open.map(x => x.id).join(', '));
}
// A model wears the icon of its AI app (apps/3900164.aimodels.js, icons): set right at each start and when an administrator saves an AI
// app, as the owner. Nothing is written when every model has it.
async function modelIcons() {
  const sh = await born.idOf(q, born.OWNER).catch(() => 0); if (!sh) return 0;
  const done = await ai.icons(await siteFor({ headers: { host: HOME.host } }), { id: Number(sh) }).catch(e => { console.error('[ai] the models were not given the icon of their AI app: ' + quiet(e)); return []; });
  if (done.length) beat.at = 0;
  return done.length;
}
// A deploy stops the old server once the new one answers (see below): from then on this server begins nothing.
const stopping = { at: 0 };
// A deploy stops the old server once the new one answers: it is asked to stop (SIGTERM) and given thirty seconds. It used
// to stop at once, in the middle of whatever it was doing. Now no job has another turn and no run is begun, the loop runs
// under way are given twenty seconds to end, and then it goes. A run that is still not done by then is cut off: its view
// says it is under way, nobody holds its claim once this server is gone, and the next server finds it so and runs it again.
process.on('SIGTERM', () => {
  if (stopping.at) return; stopping.at = Date.now();
  const under = () => loopClock.runs().filter(r => r.began);
  // (the AI answers under way are waited for too, twenty-two seconds at the most: apps/3467924.js, underWay. One still not back by
  // then is noted at its intent as not answered, so nothing asked goes missing without a word)
  const answers = () => { try { return ai.underWay(); } catch (e) { return 0; } };
  console.log('[stop] asked to stop' + (under().length ? ': ' + under().map(r => '#' + r.hashtag).join(', ') + (under().length === 1 ? ' is' : ' are') + ' given twenty seconds to end' : ', with no loop running')
    + (answers() ? '; ' + answers() + ' AI answers under way are given twenty-two seconds to come' : ''));
  try { jobs.stop(); } catch (e) { /* not set up yet */ }
  // the calls a PMS made that still wait to be read are kept on Mench for the server that follows (apps/3900164.js, keepCalls), and so is what this server counted of the pages visitors opened
  // (apps/44328.opened.js): five seconds at the most, and the one is kept where the other could not be
  let kept = false; const keeps = (what, does) => Promise.resolve().then(does).catch(e => console.error('[stop] ' + what + ' not kept: ' + quiet(e)));
  Promise.all([keeps('the calls that waited were', () => pms.keepCalls()), keeps('what visitors opened was', () => pagesOpened.keep())]).finally(() => { kept = true; });
  const wait = setInterval(() => {
    let left = []; try { left = under(); } catch (e) { /* it goes all the same */ }
    if (!kept && Date.now() - stopping.at < 5000) return;
    if ((left.length || loopStarts.busy() || happening.busy()) && Date.now() - stopping.at < 20000) return;
    if (answers() && Date.now() - stopping.at < 22000) return;
    clearInterval(wait);
    if (left.length) console.log('[stop] stopped with ' + left.map(r => '#' + r.hashtag).join(', ') + ' still running: cut off, and run again by the next server');
    if (!answers()) return process.exit(0);
    // (the answers of a loop whose run is cut off here are asked by that run when the next server makes it again; every
    // other answer still out is asked again by the next server itself: apps/3467924.js, cutShort, and answersDue below)
    Promise.race([ai.cutShort({ loops: left.map(r => r.intent) }), new Promise(done => setTimeout(() => done(-1), 4000))])
      .then(n => console.log('[stop] stopped with AI answers still to come: ' + (n < 0 ? 'not all could be noted in time' : n + ' noted at their intents as not answered')), () => {})
      .finally(() => process.exit(0));
  }, 200);
});
// a member as a request of theirs would have them, or null where there is no such entity
async function memberAs(id) {
  const [u] = await mench.entities(q, { id }, 'id, handle, name, cover');
  return u && await byLink.stands(u.id) ? { id: Number(u.id), handle: u.handle, name: u.name, cover: u.cover || '', admin: ADMINS.has(Number(u.id)) } : null;
}
// the same with what they were given: whoever an answer, a loop or an agent works for comes without it. Through an API key it stays less
const wholeMember = async me => { if (!me || me.viaKey) return me; const u = await memberAs(me.id); return u && { ...u, ...(await rights.of(u.id)) }; };
// The handles these entities go by today, by the ones they were born with: { born in small letters: handle }
const namesNow = async (...borns) => { const at = await born.idsOf(q, borns), rows = await mench.entities(q, { id: Object.values(at).map(Number).filter(Boolean) }, 'id, handle'); return Object.fromEntries(Object.entries(at).map(([b, id]) => [b.toLowerCase(), (rows.find(u => Number(u.id) === Number(id)) || {}).handle])); };
/* What the server does by itself in a member's name: `work` is handed the site it is done on and the member as a request of theirs
   would have them, and whatever it reads meanwhile it reads as them (readFor). Else an intent kept to a space would read as closed to
   the loop of the very member who wrote it. Gives what `work` gives, or null for no such member. */
async function inNameOf(member, siteId, work) {
  const me = await memberAs(member); if (!me) return null;
  const site = await siteBy(siteId); return reader.run({ me }, () => work(site, me));
}
// a site by its number, as a request to it finds it
async function siteBy(id) { const home = (await loadSites().catch(() => [])).find(x => Number(x.id) === Number(id)); return siteFor({ headers: { host: (home && hostsOf(home)[0]) || HOME.host } }); }
// @Batch (apps/3467924.js): an intent that can wait is with its maker's batch service, and stands on the list @BatchRun meanwhile. Once a
// minute whatever stands there is looked at: the maker is asked, with its member's own key, whether the batch has come back
// (no tokens), and when it has the answer is written.
const batchState = { busy: false };
async function batchesDue() {
  if (!state.ready || batchState.busy) return '';
  batchState.busy = true; let n = 0;
  try {
    for (const run of await ai.batchRuns()) {
      const did = await inNameOf(run.member, run.site, (site, me) => ai.batchLook(site, me, run)).catch(e => { console.error('[ai] a batch of member ' + run.member + ' was not looked at: ' + quiet(e)); return ''; });
      if (did) { beat.at = 0; n++; }
    }
  } finally { batchState.busy = false; }
  return !n ? '' : n === 1 ? Sx('Say1BatchCameBackAndWasAnswered8zak', "1 {batch} came back and was answered") : Sx('SayBatchesCameBackAndWereAnswered95my', "{} {batches} came back and were answered", n);
}
// An AI answer a restart cut off is asked once more (apps/3467924.js: cutShort, cutRuns, askAgain). The server that stops notes each
// answer still with its maker at its intent. Twice a minute the server that follows looks for those intents and asks each answer
// again, with its member's own key. One server does it (the job is one server's at a time), and each intent is taken back
// before its answer is asked, so none is asked twice.
// A loop's answers too, where the loop's run had ended; a run that was itself cut off is made again whole (loopClock).
// So are the jobs that were under way (apps/7888390.js), and what somebody wrote to an assistant on WhatsApp.
const againState = { busy: false };
async function answersDue() {
  if (!state.ready || againState.busy) return '';
  againState.busy = true; let asked = 0, left = 0, chats = 0;
  try {
    for (const run of await ai.cutRuns()) {
      const did = await inNameOf(run.member, run.site, async (site, me) => {
        // An answer a loop asked for is asked as that loop's run asked it: by Loops, told what its writer may read, and
        // answering the loop (loopRun). A loop paused since, or an intent that is no longer a loop, asks nothing.
        let who = me, leave = '', as = work => work();
        if (run.loop) {
          const loop = (await loopLinks(me.id).catch(() => [])).find(l => l.intent === run.intent);
          if (!loop) leave = Sx('SayItsIntentIsNoLongerALoop2o3g', "its {intent} is no longer {a loop}");
          else if ((await loopPaused([loop.intent]).catch(() => new Map())).has(loop.intent)) leave = Sx('SayItsLoopIsPaused9sj5', "its {loop} is paused");
          else { const brief = await loopBrief(me, loop).catch(e => { console.error('[loops] #' + loop.hashtag + ' was not briefed: ' + quiet(e)); return { told: '' }; });
            who = { ...me, viaLoop: true, loopTold: brief.told, loopTag: loop.hashtag }; as = work => asApp('Loops', work); }
        }
        return as(() => ai.askAgain(site, who, run, { leave }));
      }).catch(e => { console.error('[ai] the answers of member ' + run.member + ' that a restart cut off were not asked again: ' + quiet(e)); return null; });
      if (did) { asked += did.asked; left += did.left; beat.at = 0; }
    }
    for (const run of await ai.job.due()) await inNameOf(run.member, run.site, (site, me) => { ai.job.begin(site, me, run.plan); }).catch(e => console.error('[ai] the job ' + run.plan + ' was not taken up: ' + quiet(e)));      // one that another server runs is left to it (apps/6172865.claims.js)
    for (const run of await ai.flow.due()) await inNameOf(run.member, run.site, (site, me) => { ai.flow.begin(site, me, run.run); }).catch(e => console.error('[ai] the run ' + run.run + ' of a workflow was not taken up: ' + quiet(e)));      // and a workflow (apps/5706747.js), once the task it waits for is done
    chats = await messaging.missed().catch(e => { console.error('[msg] the chats nobody answered were not looked for: ' + quiet(e)); return 0; });      // what somebody wrote or texted as the site was updated (apps/3541686.assistant.js)
  } finally { againState.busy = false; }
  return [!asked ? '' : asked === 1 ? Sx('Say1AnswerARestartCutOffWasAskedAgain0azb', "1 answer a restart cut off was asked again") : Sx('SayAnswersARestartCutOffWereAskedAgain2q2n', "{} answers a restart cut off were asked again", asked), !left ? '' : left === 1 ? Sx('Say1WasLeftAsNotAnswered0h2l', "1 was left as not answered") : Sx('SayWereLeftAsNotAnswered9b95', "{} were left as not answered", left), !chats ? '' : chats === 1 ? Sx('Say1MessageThatCameWhileTheSiteWasUpdatedWasAns3kwi', "1 {message} that came while the {site} was updated was answered") : Sx('SayMessagesThatCameWhileTheSiteWasUpdatedWereAn1yt2', "{} {messages} that came while the {site} was updated were answered", chats)].filter(Boolean).join('; ');
}
// A2A agents (apps/5707369.a2aout.js): the intent that asked an agent still at work stands on the list @A2AAsked. Once a minute
// whatever stands there is looked at: the agent is asked where its task stands (no tokens), and when it has ended its answer is
// written. So a task that takes an hour, or outlives a deploy, is still answered.
const agentState = { busy: false };
async function agentsDue() {
  if (!state.ready || agentState.busy) return '';
  agentState.busy = true; let n = 0;
  try {
    for (const run of await ai.agentRuns()) {
      const did = await inNameOf(run.member, run.site, (site, me) => ai.agentLook(site, me, run)).catch(e => { console.error('[a2a] a task an agent works at for member ' + run.member + ' was not looked at: ' + quiet(e)); return ''; });
      if (did) { beat.at = 0; n++; }
    }
  } finally { agentState.busy = false; }
  return n ? (n === 1 ? Sx('Say1TaskOfAnAgentEndedAndWasAnswered5zwl', "1 {task} of {an agent} ended and was answered") : Sx('SayTasksOfAgentsEndedAndWereAnswered1dbd', "{} {tasks} of {agents} ended and were answered", n)) : '';
}
const MAY = require('./numbers')({ intents: 'IntentsAnHour', messages: 'MessagesAnHour', files: 'FilesAnHour', changes: 'ChangesByHandAnHour', fields: 'FieldChangesAnHour', freshDays: 'DaysAnAccountIsNew',
  freshIntents: 'IntentsAnHourOfANewAccount', freshMessages: 'MessagesAnHourOfANewAccount', freshEntities: 'EntitiesAnHourOfANewAccount',
  freshNamed: 'EntitiesANewAccountNames', keys: 'KeysAMemberHolds', looks: 'SearchesAMinuteFromOneAddress' });
// The numbers a page goes by, how long what somebody types may be above all, so that a field takes no more than is kept: each by the handle a part of the page writes it with (longest, page/start.js). One Mench lacks is told to no page: Mench Tests names it
const PAGED = require('./numbers')(Object.fromEntries(pageparts.measures().map(h => [h.toLowerCase(), h]))), paged = () => Object.fromEntries(Object.keys(PAGED).flatMap(k => { try { return [[k, PAGED[k]]]; } catch (e) { return []; } }));
// New accounts: for its first three days an account intents, messages and names people less in an hour than it may
// later, so a new account cannot be used to flood the site. Whoever may go past the limits is not held to it.
const joinedAt = new Map(), freshDid = often(Infinity, { of: [{ type: ID.INTENT, not: ['Messages'], anew: false, as: id => id + ':intent' }, { type: ID.INTENT, app: 'Messages', anew: false, as: id => id + ':message' }, { type: ID.ENTITY, anew: false, as: id => id + ':entity' }] });
async function isFresh(me) {
  if (!me || may(me, 'MayGoPastLimits')) return false;
  if (await byLink.has(me.id)) return true;                  // a made-up account that a link opens is always a new one: whoever has the link writes as it
  let t = joinedAt.get(me.id);
  if (t === undefined) { const [r] = await mench.interactions(q, { id: me.id }, 'extract(epoch FROM time) AS t'); t = r ? Number(r.t) * 1000 : 0; if (joinedAt.size > 5000) joinedAt.clear(); joinedAt.set(me.id, t); }
  return Date.now() - t < MAY.freshDays * 86400000;
}
function mayFresh(id, what, most) {
  return freshDid(id + ':' + what, most);
}
// Light, dark, or as the device is set (''): what a member chose in their profile, else what holds where nothing was chosen (entities.js, usual)
async function appearanceOf(uid) {
  const at = await born.idsOf(q, ['AppearanceLight', 'AppearanceDark', 'AppearanceDevice']), [r] = await mench.links(q, { entity_in: Object.values(at), entity_out: uid, entity_type: [pub.INCLUDE, ID.PIN_ENTITY], alone: true }, 'entity_in', 'id DESC', 1), holds = r ? new Set([Number(r.entity_in)]) : await entities.usual(q), is = born => holds.has(Number(at[born]));
  return is('appearancelight') ? 'light' : is('appearancedark') ? 'dark' : '';
}
// Whether Mench keeps an app (by the handle it was born with) under a superpower: then only its holders open it.
// An app Mench does not hold counts as kept, so nothing opens by default.
async function underPower(app) {
  const id = Number(await born.idOf(q, app).catch(() => 0)) || 0;
  return !id || (await mench.links(q, { with: { u: 'entity_in' }, entity_out: id, entity_type: pub.INCLUDE, alone: true, if: `${born.BORN('u')} LIKE 'superpowerof%'` }, '1', '', 1)).length > 0;
}
const gates = () => made('the pages for members', async () => {
  const need = await born.idOf(q, 'RequireMemberApps').catch(() => 0);
  const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: APPS_HOME, entity_type: pub.INCLUDE, alone: true, given: { x: Number(need) || 0, include: pub.INCLUDE } }, `u.handle, ${born.BORN('u')} AS born, EXISTS (SELECT 1 FROM mench.active_links m WHERE m.entity_in = :x AND m.entity_out = u.id AND m.entity_type = :include AND m.intent_in IS NULL AND m.intent_out IS NULL) AS members`);
  const login = rows.find(r => r.born === 'login');
  const data = { login: '/' + String(login ? login.handle : 'login').toLowerCase(), pages: new Set(rows.filter(r => r.members && hasPage(r.born)).map(r => String(r.handle).toLowerCase())) };
  return data;
});

const formSettings = () => made('the settings of forms', async () => {
  const rows = await mench.links(q, { with: { l2: { on: { entity_in: 'entity_out' }, entity_type: pub.INCLUDE, alone: true }, u: 'l2.entity_out' }, entity_in: ID.FORMS, entity_type: pub.INCLUDE, alone: true, if: 'EXISTS (SELECT 1 FROM mench.active_links x WHERE x.entity_in = :form_settings AND x.entity_out = u.id AND x.entity_type = :include AND x.intent_in IS NULL AND x.intent_out IS NULL)', given: { form_settings: FORM_SETTINGS, include: pub.INCLUDE, data_types: DATA_TYPES } }, `l.entity_out AS form, u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\n', 1) AS about, l2.value AS says, (SELECT dl.entity_in FROM mench.active_links dl JOIN mench.active_links dd ON dd.entity_in = :data_types AND dd.entity_out = dl.entity_in AND dd.entity_type = :include AND dd.intent_in IS NULL AND dd.intent_out IS NULL WHERE dl.entity_out = u.id AND dl.entity_type = :include AND dl.intent_in IS NULL AND dl.intent_out IS NULL ORDER BY ${listOrder.UNDER('dd')} LIMIT 1) AS kind`, `l.entity_out, ${listOrder.UNDER('l2')}`);
  const kinds = new Map((await mench.links(q, { with: { u: 'entity_out' }, entity_in: DATA_TYPES, entity_type: pub.INCLUDE, alone: true }, 'u.id, u.handle, u.name, l.value AS sample')).map(d => [Number(d.id), { k: fieldLines.KIND[Number(d.id)] || 'text', handle: d.handle, name: d.name, sample: d.sample || '' }]));
  const forms = {};
  for (const r of rows) {
    const list = forms[String(r.form)] || (forms[String(r.form)] = []);
    if (list.some(x => x.handle === r.handle)) continue;
    const k = r.kind ? kinds.get(Number(r.kind)) : null;
    list.push({ handle: r.handle, name: r.name || r.handle, cover: r.cover, about: r.about || '', says: r.says ? String(r.says).slice(0, 200) : undefined,
      kind: k ? { k: k.k, handle: k.handle, name: k.name, sample: k.sample } : undefined });
  }
  // The options of an AI reply. They are the entities Mench places under @AICommands, in its order, each read as a form's
  // setting is: one placed under a data type takes a value of that type, one under none is a switch, on when it is
  // referenced. The writing window offers them once an intent asks an AI app.
  const cid = await ai.commandsId().catch(() => 0);
  const cmds = cid ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: cid, entity_type: pub.INCLUDE, alone: true, given: { data_types: DATA_TYPES, include: pub.INCLUDE } }, `u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\n', 1) AS about, (SELECT dl.entity_in FROM mench.active_links dl JOIN mench.active_links dd ON dd.entity_in = :data_types AND dd.entity_out = dl.entity_in AND dd.entity_type = :include AND dd.intent_in IS NULL AND dd.intent_out IS NULL WHERE dl.entity_out = u.id AND dl.entity_type = :include AND dl.intent_in IS NULL AND dl.intent_out IS NULL ORDER BY ${listOrder.UNDER('dd')} LIMIT 1) AS kind, (SELECT dl.value FROM mench.active_links dl JOIN mench.active_links dd ON dd.entity_in = :data_types AND dd.entity_out = dl.entity_in AND dd.entity_type = :include AND dd.intent_in IS NULL AND dd.intent_out IS NULL WHERE dl.entity_out = u.id AND dl.entity_type = :include AND dl.intent_in IS NULL AND dl.intent_out IS NULL ORDER BY ${listOrder.UNDER('dd')} LIMIT 1) AS hint`, listOrder.UNDER('l')) : [];
  const asked = [], known = new Map((await ai.apps().catch(() => [])).filter(a => a.command).map(a => [a.id, a]));      // `of`: the list one of holds at a time; `k`: the handle it was born with
  for (const r of cmds) { if (asked.some(x => x.handle === r.handle)) continue; const k = r.kind ? kinds.get(Number(r.kind)) : null;
    asked.push({ handle: r.handle, name: r.name || r.handle, cover: r.cover, about: r.about || '', k: (known.get(Number(r.id)) || {}).born || '', of: (known.get(Number(r.id)) || {}).of, kind: k ? { k: k.k, handle: k.handle, name: k.name, sample: String(r.hint || '').slice(0, 80) || k.sample } : undefined }); }
  return { forms, ai: asked };
});
async function listUnder(id) {
  const [head] = await mench.entities(q, { id }, `id, handle, name, cover, split_part(coalesce(bio, ''), E'\n', 1) AS about`);
  if (!head) return null;
  const items = await mench.links(q, { with: { u: 'entity_out' }, entity_in: id, entity_type: pub.INCLUDE, alone: true }, `u.id, u.handle, u.name, u.cover, split_part(coalesce(u.bio, ''), E'\n', 1) AS about`, listOrder.UNDER('l'));
  return { id: Number(head.id), handle: head.handle, name: head.name, cover: head.cover || '', about: head.about || '', items: items.map(u => ({ id: Number(u.id), handle: u.handle, name: u.name, cover: u.cover || '', about: u.about || '' })) };
}
// The address of a page that is an app: "/" and the handle of its entity on Mench, as @URLStructure lays it down for
// @apps. The code knows an app by its id (WORDS); what it is called and where it lives are read from Mench, so a
// renamed handle moves the address with it. Before Mench is read, the handle the app had when this was written.
async function pathOf(key, on = '') {
  const w = pool ? (await legend().catch(() => null)) : null;
  return placeOf(key.toLowerCase(), b => (w && w.words[b] || {}).handle || (b === key.toLowerCase() ? key : b), on);      // (a tab is at the address of the app it stands in, with what it is opened on behind that: apps/6287.js)
}
// ...and of a tab that is a part of its app, or of what else its address says by an entity (`by`), by the handles both were born with
async function partPath(app, part, by = 'tab') { const id = await born.idOf(q, part), [u] = id ? await mench.entities(q, { id }, 'handle') : [], to = await pathOf(app); return to + (u ? (to.includes('?') ? '&' : '?') + by + '=' + u.handle.toLowerCase() : ''); }
// where a member's connections stand, to every app and from every agent: a page of Marketplace (cnEvery, apps/3900164.page.js)
const connectionsPage = async () => (await pathOf('apps')) + '/@' + (await pathOf('PMSConnections')).slice(1);
// What the site says in its own words (apps/3901966.js). Each text the page or the server writes itself is an entity on
// Mench, born with the text as its name, written by the site and listed under @Words by the part of the site it stands
// in. They are written once, at the start, from the calls found in the sources. The page is then told only what has
// changed: the texts whose entity says something else today. The server's own texts (say.js) are told the same, whenever
// Mench moves.
const SAYS = { want: null, keys: [], ids: new Map(), under: [], emoji: [] };
// The entities of the site's own texts are kept out of what people search and choose from: a search for "task" is for the
// task app and for people, not for forty sentences that mention a task. They are found when what is typed asks for them
// by their own handles (@Say…, @Words…), and they stay open at their addresses, under @Words, and behind Alt and a click.
// The same for every emoji (apps/7755079.js), which is chosen where one is written: a search for a house is not for five pictures of one
const quietEntities = (alias, typed, me = null) => (lists => !lists.length ? '' : ` AND NOT EXISTS (SELECT 1 FROM mench.active_links wl WHERE wl.entity_out = ${alias}.id AND wl.entity_in IN (${lists.join(',')}))`)(
    [...(/^@?\s*(say|words)/i.test(String(typed || '').trim()) ? [] : SAYS.under), ...(/^@?\s*emoji/i.test(String(typed || '').trim()) ? [] : SAYS.emoji)])
  // The entries of the menus the same (apps/7748583.js: a tab, a column, a state, each an entity of its own): kept out of what an intent
  // references and of a member's search, and found by whoever changes them: who may place any entity, or a menu's own handle
  + (may(me, 'MayPlaceEntities') || !MENU_ENTRIES.ids.length || MENU_ENTRIES.asked(typed) ? '' : ` AND NOT (${alias}.id = ANY('{${MENU_ENTRIES.ids.join(',')}}'::bigint[]))`)
  // what a member pinned and sorted in their left menu stands under an entity of theirs, which says nothing to anybody else (apps/3904759.js)
  + (/^@?\s*left ?menu/i.test(String(typed || '').trim()) ? '' : leftmenu.unlisted(MENU_ENTRIES.own).entity(alias + '.id'))
  + (opensAny(me) ? '' : ` AND ${FILE_SEEN(alias, me ? me.id : 0)}`);      // and the photos of intents this reader may not open
const MENU_ENTRIES = { ids: [], own: 0, asked: typed => { const t = String(typed || '').trim().replace(/^@/, '').toLowerCase(); return t.length > 4 && menuTrees.ROOTS.some(m => t.startsWith(m.toLowerCase())); } };
async function menuEntriesFound() { MENU_ENTRIES.own = Number(await born.idOf(q, leftmenu.KINDS.own)) || 0; const ids = await born.idsOf(q, menuTrees.entries()); MENU_ENTRIES.ids = [...new Set(Object.values(ids).map(Number).filter(Boolean))]; SAYS.emoji = (await emoji.groups()).map(g => g.id); }
const saySources = () => wording.sources(__dirname);       // the page, then every source of the server
async function seedWords() {
  const want = wording.want(saySources()), all = [want.root, ...want.lists, ...want.words];
  const made = (await registry.write(pool, { domain: HOME.id, creator: HOME.id, by: tray.by, entities: all, again: true, log: line => console.log('[words] ' + line) })).entities;
  if (made) { console.log('[words] ' + made + ' texts of the site written on Mench'); beat.at = 0; }
  // the entities of the texts, found once by the handles they were born with. An entity Mench held under such a handle
  // before @Words itself was written is somebody else's, and is left alone.
  const ids = await born.idsOf(q, all.map(w => w.handle)), root = ids[want.root.handle.toLowerCase()] || 0;
  SAYS.ids = new Map(root ? want.words.map(w => [w.handle, ids[w.handle.toLowerCase()] || 0]).filter(([, id]) => id > root) : []);
  SAYS.under = root ? [want.root, ...want.lists].map(w => ids[w.handle.toLowerCase()] || 0).filter(id => id >= root) : [];
  SAYS.want = want; SAYS.keys = [...new Set(want.words.flatMap(w => terms.keysIn(w.text)))]; kept.forget('the texts renamed');
  // a text Mench holds as it was before a word of it was said by its entity is written there with the word in braces
  { const had = new Map((await mench.entities(q, { id: [...SAYS.ids.values()] }, 'id, name, bio')).map(r => [Number(r.id), r]));
    const anew = want.words.filter(w => SAYS.ids.has(w.handle) && had.has(SAYS.ids.get(w.handle)) && wording.bare(w, had.get(SAYS.ids.get(w.handle)))).map(w => ({ id: SAYS.ids.get(w.handle), name: w.name, bio: w.bio }));
    const n = anew.length ? await registry.say(pool, { domain: HOME.id, creator: HOME.id, by: tray.by, texts: anew }).catch(e => { console.error('[words] the terms of ' + anew.length + ' texts were not written on Mench: ' + e.message); return 0; }) : 0;
    if (n) { console.log('[words] ' + n + ' texts say a term by its entity on Mench now'); beat.at = 0; } }
  // a text the site says no more leaves Mench, and so does a list left with none; but only when every text it does say was
  // found. Said again one day, it is written again (`again`, above)
  if (SAYS.ids.size && SAYS.ids.size === want.words.length) await pub.types(q).then(t => registry.leave(pool, { domain: HOME.id, creator: HOME.id, named: '^(Say|Words)[A-Z0-9]', root, keep: [...SAYS.under, ...SAYS.ids.values()],
    views: t.kinds.find(k => k.key === 'views').types.map(x => x.id) })).then(n => { if (n) { console.log('[words] ' + n + ' texts the site no longer says left Mench'); beat.at = 0; } }, e => console.error('[words] no text left Mench: ' + e.message));
  const said = await saidNow();
  console.log('[words] ' + SAYS.ids.size + ' of ' + want.words.length + ' texts of the site are on Mench, in ' + want.lists.length + ' lists under @' + want.root.handle + (Object.keys(said).length ? '; ' + Object.keys(said).length + ' say something else there than in the code, and are said as Mench has them' : ''));
}
// The texts whose entity says something else today than the code: { handle: text }. Read once for each state of
// Mench, and handed to say.js as it is read, so the server answers in Mench's words as the page does.
const saidNow = () => made('the texts renamed', async () => {
  if (!SAYS.want || !SAYS.ids.size) return {};
  const byId = new Map((await mench.entities(q, { id: [...SAYS.ids.values()] }, 'id, name, bio')).map(r => [Number(r.id), r])), out = {};
  for (const w of SAYS.want.words) { const u = byId.get(SAYS.ids.get(w.handle)), now = u && wording.saidNow(w, u); if (now) out[w.handle] = now; }
  Sx.told(out);
  return out;
});

// What the terms of the texts are called today (apps/7780728.js), where that is not how the texts are written: { space: 'project',
// 'a space': 'a project' }. Every page is sent it with the texts, and say.js is told, so that renaming one entity changes every text
// that says it, with nothing else written. A text renamed on Mench may say terms of its own.
const meantNow = () => made('the terms', async () => { const out = await meant([...(SAYS.keys || []), ...Object.values(await saidNow()).flatMap(terms.keysIn)]); Sx.meant(out); return out; });
async function meant(said) {
  const keys = [...new Set(said)], ids = await born.idsOf(q, [...new Set(keys.map(terms.bornOf).filter(Boolean))]);
  const byId = new Map((await mench.entities(q, { id: [...new Set(Object.values(ids))].sort((a, b) => a - b) }, 'id, handle, name')).map(r => [Number(r.id), r])), of = h => byId.get(Number(ids[String(h).toLowerCase()])) || {}, out = {};
  for (const key of keys) { const now = terms.say(key, h => of(h).name, h => of(h).handle); if (now !== terms.reads(key)) out[key] = now; }
  return out;
}

// The organisations: every entity placed under one of the kinds @OrganizationTypes lists (a company, an LLC, a partnership,
// a non-profit, a government body...). The page draws their pictures square and everyone else's round, so the same
// profile and the same lists serve both. A kind placed under @OrganizationTypes counts at once; placing an entity under a
// kind makes it one. Lower-case handles, so the page can tell any entity it is handed by its handle.
async function orgHandles() {
  return (await mench.links(q, { with: { l2: { on: { entity_in: 'entity_out' } }, u: 'l2.entity_out' }, entity_in: LEGEND.orgTypes, entity_type: [ID.INCLUDE, ID.PIN_ENTITY], entity_out: mench.SOME, alone: true, 'l2.entity_type': [ID.INCLUDE, ID.PIN_ENTITY], 'l2.alone': true }, 'DISTINCT lower(u.handle) AS h', '1')).map(r => r.h);      // placed: Include or Pin
}
// The server's main cache: everything a page names and lists, made of what the memory holds of Mench (memory.js), so drawing a menu
// asks the server nothing. It carries a mark of its own, `mark`, which a page is told as it is sent: /api/pulse repeats it, so an open page
// reads all of it again (/api/legend) only once it is another one.
const legendHeld = { data: null, trees: null, read: 0, at: 0 };
const legend = () => made('the legend', legendRead);
// What a page is sent of it: what every page is told, as /words.js, and what one app's own parts alone name, at the beginning of that app's code (pageparts.js, told).
// Each has a version of its own, so after a rename a browser takes anew only what says that name. `parts`: what the page is told of the apps (page/bring.js), these versions among it
let toldHeld = { of: null, by: null, every: { v: '', text: Buffer.alloc(0) }, own: new Map(), parts: '' };
async function toldNow() {
  const l = await legend(), by = pageparts.said(); if (toldHeld.of === l && toldHeld.by === by) return toldHeld;
  const as = (text, long) => ({ v: pageparts.version(text).slice(0, long), text: Buffer.from(text) }), { every, own } = pageparts.told(l, [...Object.values(l.tabs.rows), ...l.saidApps.filter(x => !x.law).map(x => x.born)]), its = new Map([...own].map(([id, x]) => [id, as(pageparts.asCode.own(x), 6)]));
  return (toldHeld = { of: l, by, every: as(pageparts.asCode.every(every), 10), own: its, parts: JSON.stringify({ ...by, t: Object.fromEntries([...its].map(([id, x]) => [id, x.v])) }) });
}
const codeAt = (id, told) => pageparts.address(id) + (told && told.own.has(id) ? '-' + told.own.get(id).v : '');      // where a page asks for the code of an app: by its version, and that of what it is told
async function legendRead() {
  const words = {};
  // a word with no id is an entity this code wrote (registry.js), found by the handle it was born with, so renaming it moves nothing
  const keys = Object.keys(WORDS), bornIds = await born.idsOf(q, keys.filter(k => !WORDS[k])), idOfWord = k => WORDS[k] || bornIds[k.toLowerCase()] || 0;
  const unborn = keys.filter(k => !idOfWord(k)).map(k => k.toLowerCase());      // one written by hand, under the handle it has today
  if (unborn.length) for (const r of await mench.entities(q, { named: unborn, by: '1' }, 'lower(handle) AS h, min(id) AS id')) bornIds[r.h] = Number(r.id);
  const sayings = [...saidApps.now()], found = await mench.entities(q, { id: [...keys.map(idOfWord).filter(Boolean), ...sayings.map(([, d]) => d.app.id)] }, 'id, handle, name, cover, bio');
  const byId = new Map(found.map(r => [Number(r.id), r]));
  for (const k of keys) { const r = byId.get(idOfWord(k)); if (r) words[k.toLowerCase()] = asWord(r); }
  for (const [b, d] of sayings) if (byId.has(d.app.id)) words[b] = asWord(byId.get(d.app.id));      // (an app whose page is said on Mench is named like the others)
  // the icons: every entity under @Interface that was born @Icon and an icon's name
  for (const r of await mench.links(q, { with: { u: 'entity_out' }, entity_in: await born.idOf(q, 'Interface') || 0, entity_type: pub.INCLUDE, alone: true }, `u.id, u.handle, u.name, u.cover, u.bio, ${born.BORN('u')} AS born`)) if (/^icon[a-z0-9]/.test(r.born || '')) words[r.born] = asWord(r);
  const keyById = new Map(keys.filter(k => idOfWord(k)).map(k => [idOfWord(k), k.toLowerCase()]));      // an entity by the name this code has for it
  const set = await under(LEGEND.defaults), num = (id, low, high, or) => { const v = Number((set.find(x => x.id === id) || {}).value); return v >= low && v <= high ? v : or; };
  let trees = null; await colors.look(q); await numbers.look(q); await firstPictures.look(q); await lookApps();      // (read here too, so that a color or the width of a page that changes makes this reading anew)
  const data = { words, said: await saidNow().catch(e => { console.error('[words] ' + e.message); return {}; }), terms: await meantNow().catch(e => { console.error('[words] ' + e.message); return {}; }), statsEvery: num(LEGEND.stats, 2000, 600000, 8000), perPage: num(LEGEND.perPage, 5, 200, 34),
    codeSeconds: num(LEGEND.codeSeconds, 60, 3600, 600), nameMin: num(LEGEND.nameMin, 1, 20, 2), most: paged(),
    menus: await manage.menus(),
    pics: media.home() || undefined,      // where a picture whose address an intent holds is loaded from by itself (page/renderers.js, picOurs)
    // the left menu, as Mench lists it under @LeftMenu (apps/3904759.js). `key`: what this code calls the entry, where it has a name for it; `page`: it has a view of its own, so that a menu can lead to it
    ids: { INCLUDE: ID.INCLUDE, SINGLE: ID.SINGLE, MULTI: ID.MULTI, pays: PAYPAL_FORMS },      // the few entities the page itself tells apart (ids.js)
    leftMenu: (await leftmenu.list(q).catch(e => { console.error('[menu] ' + e.message); return []; })).map(e => ({ born: e.born, key: keyById.get(e.id) || '', handle: e.handle, name: e.name, cover: e.cover, about: e.about, href: '/' + String(e.handle).toLowerCase(),
      says: e.says, members: e.members || undefined, gated: e.gated || undefined, page: (hasView(e.born) && !saidApps.kept(e.born)) || undefined })),      // (one kept to some stands in no list that is everybody's: apps/3904759.js ofMine)
    phoneBar: await leftmenu.bar(q).catch(e => { console.error('[menu] ' + e.message); return []; }),      // what stands in the bar of a phone, in its order
    // what an intent can reference to become something more: the forms of @HumanReplies, and the AI apps of @AIApps, as Mench lists them
    // (spaces: the Spaces app itself, for the button of the writing window that lists a member's own spaces; who they are is asked as the member, /api/spaces)
    lists: { forms: await listUnder(ID.FORMS), ai: await aiList(), spaces: await born.idOf(q, 'Workspaces').then(id => id ? listUnder(id) : null).then(l => l ? { ...l, items: [] } : null).catch(() => null) },
    appsOnIntent: await appsOnIntent().catch(e => { console.error('[apps] ' + e.message); return {}; }),      // a reference to one of these apps leads to it with the intent (appsOnIntent)
    about: await explained().catch(() => ''),                                         // the intent that says what Mench is, for the button of the home page that leads to it
    asks: await forms.words().catch(e => { console.error('[forms] ' + e.message); return (legendHeld.data || {}).asks; }),      // what the windows of the apps ask, in the words of the forms they are on Mench (asForm, page/asks.js)
    limits: await pub.types(q).then(t => Object.fromEntries(['@', '#'].flatMap(sign => [...t.ref[sign]].filter(([, x]) => LIMITS.includes(x.id)).map(([prefix, x]) => [prefix + sign, limits.does(x.id)])))),      // the signs that say who may read an intent, each by what it asks (limitSay, page/intents.js)
    look: sheet().v,                                                                    // the stylesheet of now: a page that is open takes it when a color changed (page/shell.js, designOwn)
    // every menu, each a tree of entities on Mench read whole: the page draws a menu from its tree and types nothing of it
    // (apps/7748583.js), and finds a menu's own name there too. Where Mench cannot be read, as apps/7748583.js has them. A menu of one
    // level is sent in as few words as say it (wire)
    tree: menuTrees.wire(trees = await menuTrees.tree(q, { idsOf: born.idsOf, include: pub.INCLUDE, apps: new Map(sayings.map(([b, d]) => [d.app.id, b])), tabs: await born.idsOf(q, drawn()).then(ids => new Map(Object.entries(ids).map(([b, id]) => [Number(id), b]))) })),
    saidApps: sayings.map(([b, d]) => (d.law >= 0 ? { born: b, law: true } : { born: b })),      // the apps that have no code of their own (apps/7938657.js)
    keys: (await openingKeys.of(q)).map(({ handle, ...x }) => ({ ...x, to: windowOf(x.born) || (hasPage(x.born) ? placeOf(x.born, b => (b === x.born ? handle : (words[b] || {}).handle || b)) : '/@' + handle) })),      // the keys of a keyboard that open something (apps/3898679.keys.js): `to`, an address, or the window it is
    tabs: tabsNow(),                                                                  // the rows of tabs of the apps, and which of those are more, or less, than a tab (apps/6287.js)
    late: warns.of('tasks').first('late', 'past'),                                    // from which day past its own a task is late (apps/7949897.js)
    orgs: await orgHandles() };                                                       // the organisations, drawn square (see orgHandles)
  // its mark: what it holds, in twelve characters. The same reading has the same mark, so a page that holds it is not sent it again
  const text = JSON.stringify(data);
  data.mark = crypto.createHash('sha256').update(text).digest('base64url').slice(0, 12);
  if (legendHeld.data && legendHeld.data.mark === data.mark) { legendHeld.trees = trees; return legendHeld.data; }      // nothing a page is told of changed. (What only the server goes by may have: apps/7748583.js, server)
  Object.assign(legendHeld, { data, trees, read: legendHeld.read + 1, at: Date.now() });
  return data;
}

/* ---------- sites: one per domain ---------- */
// What a domain is called, its tagline, picture and background are Mench's to say: the site's own entity, its links
// under @Domains and @Background.
const hostsOf = s => require('./apps/7763693').hostsIn(s.hosts);      // the hosts a site holds, each whole: brand.com is no part of mybrand.com
const homeAddress = () => { if (!homeIs.host) throw new Error('Mench does not say yet where this site is at'); return homeIs.host; };      // for what another service is told to call: never a guess
const homeIs = { host: '', ip: '', logo: '' };      // of Mench's own site, as Mench says it (loadSites): the first address it is at, the number a domain points to (@AddressOfTheServer), and its logo
const HOME = { id: ID.MENCH, handle: 'MENCH', get name() { return Sx('SayMench', "{Mench}"); }, get host() { return homeIs.host || 'localhost'; }, tagline: '', cover: '', background: '' };
const loadSites = async () => pool ? made('the sites', async () => {
  const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: T.domains, alone: true, value: { match: '[.]' }, given: { background: T.background, blackFont: T.blackFont, logo: (await born.idOf(q, 'WebsiteLogo')) || 0, x: (await born.idOf(q, 'HomeTree')) || 0, y: (await born.idOf(q, 'GenieHome')) || 0, z: (await born.idOf(q, 'HomeCovers')) || 0, include: pub.INCLUDE } }, `l.entity_out AS id, u.handle, u.name, u.cover, u.bio AS tagline, lower(l.value) AS hosts, (SELECT b.value FROM mench.active_links b WHERE b.entity_in = :background AND b.entity_out = l.entity_out AND b.intent_in IS NULL AND b.intent_out IS NULL AND b.value ~ '^https://' ORDER BY b.id DESC LIMIT 1) AS background, (SELECT g.value FROM mench.active_links g WHERE g.entity_in = :logo AND g.entity_out = l.entity_out AND g.intent_in IS NULL AND g.intent_out IS NULL AND g.value ~ '^https://' ORDER BY g.id DESC LIMIT 1) AS logo, EXISTS (SELECT 1 FROM mench.active_links k WHERE k.entity_in = :blackFont AND k.entity_out = l.entity_out AND k.intent_in IS NULL AND k.intent_out IS NULL) AS dark, EXISTS (SELECT 1 FROM mench.active_links k WHERE k.entity_in = :x AND k.entity_out = l.entity_out AND k.entity_type = :include AND k.intent_in IS NULL AND k.intent_out IS NULL) AS tree, EXISTS (SELECT 1 FROM mench.active_links k WHERE k.entity_in = :y AND k.entity_out = l.entity_out AND k.entity_type = :include AND k.intent_in IS NULL AND k.intent_out IS NULL) AS genie, EXISTS (SELECT 1 FROM mench.active_links k WHERE k.entity_in = :z AND k.entity_out = l.entity_out AND k.entity_type = :include AND k.intent_in IS NULL AND k.intent_out IS NULL) AS covers`);
  const home = rows.find(r => Number(r.id) === HOME.id) || {}, server = await born.idOf(q, 'AddressOfTheServer'), [at] = server ? await mench.links(q, { entity_out: server, entity_type: pub.INCLUDE, alone: true, value: mench.SOME }, 'value', 'id DESC', 1) : [];
  Object.assign(homeIs, { host: hostsOf(home)[0] || homeIs.host, ip: String((at && at.value) || homeIs.ip).trim(), logo: [home.logo, home.cover].find(isPicture) || homeIs.logo });
  return rows;
}) : [];
// Every site Mench gives a domain is a space, and the owner belongs to each: each is placed under @Spaces and he is
// placed under each, as him (pms.stand). Looked at when the server starts, whenever an entity or a link between two changes and every minute, and written only
// for a domain that is new. A domain taken away leaves its space standing: taking one back is a person's to do.
let stood = '';                                              // the sites the spaces were last stood for
async function standSpaces() {
  const ids = (await loadSites()).map(s => Number(s.id)).sort((a, b) => a - b), now = ids.join(',');
  if (now === stood) return;
  const owner = Number(await born.idOf(q, born.OWNER)) || 0;
  await asApp('Workspaces', () => pms.stand(HOME, { spaces: [HOME.id, ...ids.filter(id => id !== HOME.id)], members: owner ? [owner] : [], by: owner }));
  stood = now;
}
// What a site's home states under its name: each entity placed under @HomeFacts that the site holds with a value (placed
// under the site's own entity, the value on that link), its newest value, in @HomeFacts' order, leading to the first intent
// pinned on the site that references it.
const factsOf = siteId => made('what the home of site ' + siteId + ' states', async () => {
  const facts = [], hf = await born.idOf(q, 'HomeFacts');
  if (hf) {
    const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: siteId, entity_type: pub.INCLUDE, alone: true, if: `coalesce(l.value, '') <> '' AND EXISTS (SELECT 1 FROM mench.active_links f WHERE f.entity_in = :hf AND f.entity_out = l.entity_out AND f.entity_type = :include AND f.intent_in IS NULL AND f.intent_out IS NULL)`, given: { hf, include: pub.INCLUDE } }, `DISTINCT ON (l.entity_out) l.entity_out AS id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, l.value, (SELECT f.num FROM mench.active_links f WHERE f.entity_in = :hf AND f.entity_out = l.entity_out AND f.entity_type = :include AND f.intent_in IS NULL AND f.intent_out IS NULL ORDER BY f.id DESC LIMIT 1) AS place`, 'l.entity_out, l.id DESC');
    for (const r of rows.sort((a, b) => (Number(a.place) || 0) - (Number(b.place) || 0) || Number(a.id) - Number(b.id))) {
      const [p] = await mench.links(q, { with: { p: 'intent_out' }, entity_type: T.pin, entity_in: siteId, if: 'EXISTS (SELECT 1 FROM mench.active_links m WHERE m.intent_in = p.id AND m.entity_type = :mention AND m.entity_in = :r)', given: { mention: T.mention, r: r.id } }, 'p.id, p.hashtag', 'l.id', 1);
      facts.push({ handle: r.handle, name: r.name, value: String(r.value).split('\n')[0].trim().slice(0, 60), intent: p ? p.hashtag : '' });
    }
  }
  return facts;
}, { of: [siteId] }).catch(e => { console.error('[sites] what the home of site ' + siteId + ' states was not read: ' + e.message); return []; });
async function siteFor(req) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase().split(':')[0].replace(/^www\./, '');
  let found = null;
  try { found = (await loadSites()).find(s => host && hostsOf(s).includes(host)) || null; } catch (e) { console.error('sites', e.message); }
  // a host no site names (the server's own address at its host, a new domain not yet on Mench) is the home site, as Mench describes it
  if (!found) { try { found = (await loadSites()).find(x => Number(x.id) === HOME.id) || null; } catch (e) { found = null; } }
  const s = { ...HOME, ...(found || {}), host };
  // every site wears its own name and logo: the picture of its entity, or the one @WebsiteLogo has for it
  return { id: Number(s.id), handle: s.handle, name: s.name, tagline: (s.tagline || '').split('\n')[0], cover: s.cover || '',
    logo: s.logo || s.cover || '', background: s.background || '', ink: s.dark || s.ink === 'dark' ? 'dark' : 'light', host,
    home: Number(s.id) === HOME.id,
    uploads: media.on ? { photo: media.LIMIT.photo, video: media.LIMIT.video } : null,      // whether members can send photos and videos here, and how large
    homeKind: s.genie ? 'genie' : s.tree ? 'tree' : '',            // which home page Mench gives this site: listed under @GenieHome, what Genie does (apps/7970506.js); under @HomeTree, its intents as a tree to walk
    covers: !!s.covers,                                           // and under @HomeCovers, the trees it pins as covers, before anything else (apps/14565.covers.js)
    facts: await factsOf(Number(s.id)) };
}
// The icon a browser tab shows for a site: its picture, its emoji, or its first letter.
const isPicture = c => /^https:\/\/\S+$/.test(c || '');
const ASKED_FOR_ITSELF = new Set(['/favicon.ico', '/favicon.png', '/apple-touch-icon.png', '/apple-touch-icon-precomposed.png', '/logo.svg']);      // where a browser, a phone or an old link looks for it, whatever the page says
function tabIcon(site) {
  if (isPicture(site.logo)) return site.logo;
  const c = String(site.logo || '').trim(), emoji = c && c.length <= 16 && !/[\w<>&\s]/.test(c);
  const letter = String(site.name || '?').trim().slice(0, 1).toUpperCase().replace(/[<>&]/g, '');
  return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' + (emoji
    ? '<text x="50" y="78" font-size="78" text-anchor="middle">' + c + '</text>'
    : '<circle cx="50" cy="50" r="50"/><text x="50" y="70" font-size="58" font-weight="700" font-family="Georgia,serif" text-anchor="middle" fill="#fff">' + letter + '</text>') + '</svg>');
}

// Which of these entities are real people, and which of them the reader follows already (a list of entities offers Follow beside
// each real person the reader does not follow yet). A real person is a member of the group Mench calls
// @ActiveHumans ("Active Humans"): placed under one of the lists it holds (@ActiveMembers, @EmailOnlyNoSMS). The lists
// themselves are not people. On a Mench without that group, an entity placed under @ActiveMembers.
async function realPeople(ids, reader) {
  const list = [...new Set(ids.map(Number).filter(Boolean))], out = { human: new Set(), followed: new Set() };
  if (!list.length) return out;
  const group = HUMANS, placed = [pub.INCLUDE, ID.PIN_ENTITY];
  for (const r of await mench.links(q, { entity_out: list, entity_type: placed, alone: true, if: '(l.entity_in = :active OR EXISTS (SELECT 1 FROM mench.active_links g WHERE g.entity_in = :group AND g.entity_out = l.entity_in AND g.entity_type = ANY(:placed) AND g.intent_in IS NULL AND g.intent_out IS NULL))', given: { active: ACTIVE, group, placed } }, 'DISTINCT l.entity_out AS id')) out.human.add(Number(r.id));
  if (reader) for (const r of await mench.links(q, { entity_out: reader, entity_in: list, entity_type: social.TYPE.follow, alone: true }, 'l.entity_in AS id')) out.followed.add(Number(r.id));
  return out;
}

// The administrators Mench names (see ADMINS): who holds @SuperpowerOfIdeation and is an active human. `only` asks
// about one member.
async function adminsOnMench(only) {
  const power = await born.idOf(q, 'SuperpowerOfIdeation');
  if (!power) return [];
  return (await q(`SELECT DISTINCT p.entity_out AS id FROM mench.active_links p WHERE p.entity_in = $1 AND p.entity_type = ANY($2::bigint[]) AND p.entity_out IS NOT NULL AND p.intent_in IS NULL AND p.intent_out IS NULL
      ${only ? 'AND p.entity_out = $6' : ''}
      AND EXISTS (SELECT 1 FROM mench.active_links m WHERE m.entity_out = p.entity_out AND m.entity_type = ANY($3::bigint[]) AND m.intent_in IS NULL AND m.intent_out IS NULL
        AND (m.entity_in = $4 OR EXISTS (SELECT 1 FROM mench.active_links g WHERE g.entity_in = $5 AND g.entity_out = m.entity_in AND g.entity_type = ANY($3::bigint[]) AND g.intent_in IS NULL AND g.intent_out IS NULL)))`,
    [power, [pub.INCLUDE, social.TYPE.follow], [pub.INCLUDE, ID.PIN_ENTITY], ACTIVE, HUMANS, ...(only ? [Number(only)] : [])])).map(r => Number(r.id));
}
// the set, read again from Mench; a change is said in the log. `whole`: asked of the database itself, whatever is remembered
async function readAdmins(why, whole = false) {
  const ids = await (whole ? adminsOnMench() : made('the administrators', () => adminsOnMench())), was = [...ADMINS].sort((a, b) => a - b).join(',');
  ADMINS.clear(); for (const id of ids) ADMINS.add(id);
  const now = [...ADMINS].sort((a, b) => a - b).join(',');
  if (now !== was) console.log('[admins] the administrators, as Mench names them (' + why + '): ' + (now ? ids.map(id => 'member ' + id).join(', ') : 'none'));
}

/* ---------- reading intents ---------- */
// Mench stores references as ids. These two put the names back: lookup() finds them, named() writes them in.
const { named, TITLE } = pub, lookup = (texts, entityIds) => pub.lookup(q, texts, entityIds);
// What an intent's body shows: the intent as it was written, with names put back and the title split from the text. A line
// that opens with a reference is shown like any other, so a reader sees what the intent refers to. Only a line that is one
// reference and nothing else is left out, and only where the page already shows the same thing another way:
//   an intent (#): the page lists what an intent leads to, and walks it
//   a file: the page shows the photo or the video itself
//   a setting: what the intent asks or how it behaves (the entities under @HumanReplies, @Required, the old unlock marks)
//   a language: the intent says beside its time which language it is in
const QUIET_UNDER = [ID.FORMS, ID.OLD_POWERS, pub.LANGUAGES], QUIET_ALSO = [ID.REQUIRED];      // a language (an entity under @Languages) is shown beside the intent's time instead
const quietIds = () => made('what an intent leaves unsaid', async () => {
  const ids = new Set([...QUIET_UNDER, ...QUIET_ALSO]);
  for (const r of await mench.links(q, { entity_in: QUIET_UNDER, entity_type: pub.INCLUDE, alone: true }, 'entity_out')) ids.add(Number(r.entity_out));
  return ids;
});
// The parts of the site itself: what stands under @Interface, and the groups of @Words, @Menus and @TestCases with what stands under each
const innerIds = () => made('the parts of the site itself', async () => {
  const at = await born.idsOf(q, ['Interface', 'Words', 'Menus', 'TestCases']), under = async list => (list.length ? await mench.links(q, { entity_in: list, entity_type: pub.INCLUDE, entity_out: mench.SOME, alone: true }, 'DISTINCT entity_out AS id') : []).map(r => Number(r.id));
  const groups = await under([at.words, at.menus, at.testcases].filter(Boolean));
  return new Set([...await under([at.interface].filter(Boolean)), ...groups, ...await under(groups)]);
});
// An intent as it reads: every line as it is written, each reference by its name, nothing left out, so the Mench protocol is
// seen as it is used. A line that references a photo or video is where the page shows it.
function readable(body, names, known) {
  const shown = String(body || '').split('\n').map(l => named(l, names, known)), first = shown.findIndex(l => l.trim());
  if (first >= 0 && pub.PICTURE.test(shown[first].trim())) return { title: '', text: shown.slice(first).join('\n').trim() };      // an intent that begins with one has no title: a GIF is shown, and not its address
  const head = first < 0 ? '' : shown[first].trim(), title = pub.bare(head); return { title, head: head === title ? undefined : head, text: first < 0 ? '' : shown.slice(first + 1).join('\n').trim() };      // head: the title as it was typed, where that says more
}
// Of which kind an intent is and what it names (apps/7880038.js), read from its words as Mench keeps them: what its page and its card show before its
// title, and as a list in the place of those lines. `names`: what lookup() read of them; `its`: in SQL, the words of an intent that says a kind, and of no other
const standard = require('./apps/7880038');
const kindReader = async () => { const kinds = new Map((await standard.kindsOf(q)).map(k => [k.id, k])), ids = new Set(kinds.keys()), of = { quiet: ids.size ? await ai.quietOfAnswers() : new Set(), says: require('./apps/3895805.tally').SAYS };
  return Object.assign((words, names) => { const p = ids.size ? standard.partsOf(words, ids, of) : null, k = p && kinds.get(p.kind); if (!k) return undefined;
    const face = x => { const u = x.id ? names.un.get(x.id) : null; return x.id && !u ? null : { handle: u ? u.handle : '', name: u ? u.name || u.handle : x.name, cover: (u && u.cover) || '', says: x.says || undefined }; };
    return { id: k.id, handle: k.handle, name: k.name, cover: k.cover, ranked: k.ranked || undefined, bare: p.bare || undefined, about: p.about ? face(p.about) || undefined : undefined, named: p.about || !p.named.length ? undefined : p.named.map(face).filter(Boolean) }; },
    { its: col => ids.size ? `CASE WHEN ${col} ~ '\\n[ \\t]*@(${[...ids].join('|')})[ \\t\\r]*(\\n|$)' THEN ${col} END` : 'NULL' }); };
async function present(rows, { embeds = '', deep = 0, lean = false } = {}) {      // embeds: where they are read, for the views that show the intents an intent leads on to inside it (apps/7766231.js): 'page', 'only', 'else'. lean: only what it says and shows and who wrote it, which is all that a tree of a thousand of them has use for
  await typesNow(); await quietIds();
  // a limited intent's words, for this reader where they may read them; an intent they may not open shows its hashtag alone
  const { bodies, limited, opened, quiet } = await readFor(rows);
  const textOf = r => bodies.get(String(r.id)) ?? '';
  const valueOf = async (intentId, v) => !v ? '' : !limited.has(String(intentId)) || opened.has(String(intentId)) ? (quiet.has(String(intentId)) ? guestWords.hush(v) : v) : '';
  const names = await lookup(rows.map(textOf), rows.map(r => r.creator));
  // an intent that wears a code in place of a hashtag (S and fourteen signs: publish.js) is named in the words of another by what it says first, to whoever may
  // read it. Not on a line of its own, where it is led on to and shows as itself
  const coded = [...new Set(rows.flatMap(r => textOf(r).split('\n').filter(l => !/^\s*#\d+\s*$/.test(l)).flatMap(l => [...l.matchAll(/#(\d+)(?![A-Za-z0-9])/g)].map(m => Number(m[1])))))].filter(id => /^S[0-9a-f]{14}$/.test(names.pn.get(id) || '')), titled = new Map();
  if (coded.length) { const heads = await mench.intents(q, { id: coded }, `p.id, p.hashtag, p.entity_creator AS creator, ${pub.TITLE_PLAIN('p.body')} AS body`), { bodies: firsts } = await readFor(heads), call = await lookup([...firsts.values()].filter(Boolean));
    for (const h of heads) titled.set('#' + h.hashtag, named(String(firsts.get(String(h.id)) || ''), call).trim()); }
  // the photos and videos an intent shows: the entities it references that stand for a file, in the order it names them. And the pages of the web
  // it names, each with its address (apps/7722709.js)
  const shows = new Map(), fileIds = new Set(), sites = new Map(), pagesUnder = await webPages.list(), told = id => !limited.has(id) || opened.has(id);
  if (rows.length) for (const f of await mench.links(q, { with: { u: 'entity_in' }, intent_in: rows.map(r => r.id), entity_out: mench.NONE, intent_out: mench.NONE, entity_type: T.mention, if: `(u.cover ~ '^https://' OR u.bio ~ '^https?://')`, given: { x: [...Object.values(FILE_KIND), pagesUnder], include: pub.INCLUDE } }, `l.intent_in, u.id AS uid, u.handle, u.cover, split_part(u.bio, E'\\n', 1) AS at, l.value, (SELECT k.entity_in FROM mench.active_links k WHERE k.entity_in = ANY(:x) AND k.entity_out = u.id AND k.entity_type = :include AND k.intent_in IS NULL AND k.intent_out IS NULL ORDER BY k.id LIMIT 1) AS kind, ${await photoLines.line('u')} AS line`, 'l.id'))
    if (!f.kind || !told(String(f.intent_in))) continue;
    else if (Number(f.kind) === pagesUnder) sites.set(String(f.intent_in), { ...sites.get(String(f.intent_in)), [f.handle]: f.at });
    else if (/^https:/.test(f.cover) && fileIds.add(Number(f.uid)))
      shows.set(String(f.intent_in), [...(shows.get(String(f.intent_in)) || []), { handle: f.handle, url: fileUrl(f.cover), kind: kindOfFile(f.kind), says: await valueOf(f.intent_in, f.value), shows: f.line || undefined }]);
  const F = await fields.known(), card = (r, may$ = false) => {
    const known = new Set(), id = String(r.id), { title, head, text } = readable(textOf(r), names, known), a = names.un.get(Number(r.creator)) || {}, secret = limited.has(id), holds = new Map([...fieldLines.told(F, textOf(r), may$)].map(([f, says]) => ['@' + (names.un.get(f) || {}).handle, ':' + says]));
    return { id: Number(r.id), hashtag: r.hashtag, title, head, text,
      known: [...known].map(k => { const says = k[0] === '@' ? (sites.get(id) || {})[k.slice(1)] || holds.get(k) : titled.get(k); return says ? k + ' ' + says : k; }),      // the references in the text that exist, so the page links those and nothing else; after the name of a page of the web, its address, after a field what it holds, and after a code what its intent says first
      files: shows.get(id) || [], time: r.time, author: { id: Number(r.creator), handle: a.handle || '', name: a.name || '', cover: a.cover || '' }, limited: r.open === false, granted: r.granted === true || undefined, secret: secret || undefined, closed: secret && !opened.has(id) ? true : undefined };
  };
  if (lean) return rows.map(r => card(r));
  // the intents that are a starting point: they reference @start, and only they offer to be walked from the top; and what each says of the intents inside it
  const marked = await inside.marks(rows.map(r => r.id)), { starts } = marked;
  const saids = new Map(); for (const r of rows) if (r.said) saids.set(String(r.id) + ':' + r.link, await valueOf(r.id, r.said));
  const shaped = await shapes(rows.filter(r => Number(r.follows || 0) > 0).map(r => r.id));
  // reposts and quotes: a repost is a member's own pin of it (apps/3453406.js); a quote is an intent by someone else that references this one, not as a reply
  const ids = rows.map(r => r.id), REPLY_TYPES = ANSWERS, quoted = new Map(), reposted = new Map();
  if (ids.length) for (const r of await q(`SELECT l.intent_out, true AS quote, count(*) AS n FROM mench.active_links l JOIN mench.active_intents x ON x.id = l.intent_in JOIN mench.active_intents o ON o.id = l.intent_out
      WHERE l.intent_out = ANY($1) AND l.intent_in <> l.intent_out AND l.entity_in IS NULL AND l.entity_out IS NULL AND l.entity_type <> ALL($2) AND x.entity_creator <> o.entity_creator GROUP BY 1
    UNION ALL SELECT l.intent_out, false, count(*) FROM mench.active_links l WHERE l.intent_out = ANY($1) AND ${social.REPOSTED('l')} GROUP BY 1`, [ids, REPLY_TYPES])) (r.quote ? quoted : reposted).set(String(r.intent_out), Number(r.n));
  const polls = await pollsOf(ids);
  // what an AI app proposed, on the answer that carries it (apps/5699954.js): through a connection it is shown to the member who made that connection, and of Mench itself to whoever asked, an app of their own connected or not;
  // signed in on the site, and to nobody else
  const asker = readerNow(), asks = asker && !asker.viaKey && ids.length ? await acts.asked(asker, ids).catch(() => new Map()) : new Map();
  // which of these are answers an AI wrote for the reader: such an intent's dropdown offers what it was told (apps/7723776.js)
  const forReader = asker && asker.id && !asker.viaKey && ids.length ? await ai.answeredFor(asker, ids.map(Number)).catch(() => new Set()) : new Set();
  // whom an answer to the reader found, as leads that wait for their yes (apps/5699101.found.js), or what changed in the law (apps/9347229.found.js): theirs to see, and nobody else's
  const founds = new Map(!forReader.size ? [] : (await Promise.all([leads.found.shown(asker, [...forReader]), lawFound.shown(asker, [...forReader])].map(x => x.catch(() => new Map())))).flatMap(x => [...x]));
  // which of these offer the reader a new version of an intent of theirs (apps/7723500.js)
  const offered = asker && asker.id && !asker.viaKey && ids.length ? await aiEdit.offers(asker, ids.map(Number)).catch(() => new Map()) : new Map();
  // and which propose something, for an intent or for an agent, with how that stands (apps/7775451.offers.js)
  const proposed = asker && asker.id && !asker.viaKey && ids.length ? await proposals.among(asker, ids).catch(() => new Map()) : new Map();
  // and which wait for somebody's yes: a superpower that is asked for, or what its writer may do only with one (apps/10957.asks.js)
  const waits = asker && asker.id && !asker.viaKey && ids.length ? await yeses.among(asker, ids).catch(() => new Map()) : new Map();
  // the intents by others each one quotes: referenced on a line of their own (it leads on to them), shown beneath its words to whoever may read them
  const quoting = new Map();
  if (ids.length) for (const x of await q(`SELECT l.intent_in, p.hashtag, ${pub.TITLE_PLAIN('p.body')} AS title, u.handle, u.name, u.cover FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_out
      JOIN mench.active_intents o ON o.id = l.intent_in JOIN mench.active_entities u ON u.id = p.entity_creator
      WHERE l.intent_in = ANY($1) AND l.entity_type = $2 AND p.entity_creator <> o.entity_creator AND ${READABLE(asker)} ORDER BY l.intent_in, ${listOrder.LEADS('l')}`, [ids, T.next])) {
    const k = String(x.intent_in), l = quoting.get(k) || [];
    if (l.length < 2) l.push({ hashtag: x.hashtag, title: x.title || '#' + x.hashtag, author: { handle: x.handle, name: x.name || '', cover: x.cover || '' } });
    quoting.set(k, l);
  }
  // the intents each one leads on to, inside it (apps/7766231.js): only where its reader may read its words, and never a poll's options, which are the poll
  const within = embeds ? await inside.of(rows.filter(r => bodies.get(String(r.id)) !== null && !polls.get(String(r.id))), embeds, marked, deep) : new Map();
  const isOf = await kindReader(), bareWords = await leftmenu.viewlessWords(q);
  // the lines that give a field its value, each told as what it is, and which of these intents their reader may change those of, where they stand (apps/4592.js)
  const ran = await fields.run(asker, rows, textOf), edits = await fields.theirs(asker, rows, textOf, limited, ran);
  const tongues = await pub.languages(q), langOf = body => { for (const m of String(body || '').matchAll(/(^|[\s(\[{"'])@(\d+)(?![A-Za-z0-9])/g)) { const l = tongues.byId.get(Number(m[2])); if (l) return { handle: l.handle, name: l.name, code: l.code }; } return undefined; };
  // the steps and the questions an AI model left to the reader, and what became of each (apps/7880038.left.js): of these and of the intents inside them
  const kinds$ = new Map(rows.map(r => [Number(r.id), isOf(textOf(r), names)])), its = [...within.values()].flatMap(x => x.list || []), some = asker && asker.id && !asker.viaKey ? [...[...kinds$].filter(([, k]) => k).map(([id, k]) => ({ id, is: k })), ...its.filter(x => x.is && !x.left)] : [];
  const lefts = some.length ? await leftOver.of(asker, some.map(x => x.id)).catch(e => { console.error('[left] what an answer left to its reader was not read: ' + String((e && e.message) || e).slice(0, 160)); return new Map(); }) : new Map(); for (const x of its) if (lefts.has(x.id)) x.left = lefts.get(x.id);
  for (const [id, x] of await yesOrNo.of(asker, rows.map(r => ({ id: Number(r.id), text: textOf(r) }))).catch(e => { console.error('[yes or no] what is asked of its reader was not read: ' + String((e && e.message) || e).slice(0, 160)); return []; })) lefts.set(id, x);      // and what asks them for a yes or a no (apps/7756197.js)
  return rows.map(r => {
    const id = String(r.id), said = r.said ? saids.get(id + ':' + r.link) : undefined, s = r.stats || {}, n = k => Number(s[k] || 0), ins = within.get(id) || {}, may$ = edits.has(id);
    return { ...card(r, may$), is: kinds$.get(Number(r.id)), left: lefts.get(Number(r.id)), edits: may$ || undefined, runs: ran.has(id) || undefined,
      counts: { views: n(T.start) + n(T.cont) + n(T.seen), next: Number(r.follows || 0), likes: n(T.agree), saves: n(T.save), replies: n(T.reply), reposts: reposted.get(id) || 0, quotes: quoted.get(id) || 0 }, poll: polls.get(id), asked: asks.get(Number(r.id)), found: founds.get(Number(r.id)), quoting: quoting.get(id), shape: shaped.has(id) ? shapeOut(shaped.get(id)) : undefined, lang: langOf(r.body), pinned: !!r.pinned,
      via: r.via ? viaOf(r.via) : undefined,
      link: r.said !== undefined && r.link ? String(r.link) : undefined,                                    // the link this card is listed by, where it can carry a value
      said: said ? String(said) : undefined, hidden: r.said && !said ? true : undefined, starts: starts.has(id) || undefined,
      answered: forReader.has(Number(r.id)) || undefined, offers: offered.get(Number(r.id)), proposes: proposed.get(Number(r.id)), waits: bodies.get(id) === null ? undefined : waits.get(Number(r.id)), edited: (r.version && Number(r.version) !== Number(r.id)) || undefined, view: bareWords(r.body) ? false : undefined,      // view: false, a skill or a loop, which stands in no left menu
      embeds: ins.list, opens: ins.how, more: ins.more || undefined, steps: ins.steps || undefined };
  });
}
const shapeOut = x => x && { min: x.min, max: x.max, dmin: x.dmin, dmax: x.dmax, more: x.more };
// The polls among these intents: an intent that references @Poll. Its options are the intents it leads on to, in order; a vote is a
// Choose link from the voter at the poll to the option, as an answer in a walk is, and stays hidden. Only how many chose
// each option is given, and how many voted.
async function pollsOf(ids) {
  const pid = await born.idOf(q, 'Poll');
  if (!pid || !ids.length) return new Map();
  const polls = (await mench.links(q, { intent_in: ids, entity_type: T.mention, entity_in: pid, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT intent_in')).map(r => String(r.intent_in));
  if (!polls.length) return new Map();
  const [opts, votes, multi, voters] = await Promise.all([
    mench.links(q, { with: { p: 'intent_out' }, intent_in: polls, entity_type: T.next }, 'l.intent_in, p.id, p.hashtag, p.entity_creator AS creator, p.body', `l.intent_in, ${listOrder.LEADS('l')}`),
    mench.links(q, { intent_in: polls, entity_type: T.choose, intent_out: mench.SOME, by: '1, 2' }, 'intent_in, intent_out, count(DISTINCT entity_in) AS n'),
    mench.links(q, { intent_in: polls, entity_type: T.mention, entity_in: T.multi }, 'DISTINCT intent_in'),
    mench.links(q, { intent_in: polls, entity_type: T.choose, intent_out: mench.SOME, if: 'coalesce(num, 0) = 0', by: '1' }, 'intent_in, count(DISTINCT entity_in) AS n')]);      // (one with a number is what its writer chose for a new version of it: apps/7775451.js)
  const out = new Map(polls.map(id => [id, { options: [], voters: 0, multi: multi.some(m => String(m.intent_in) === id) || undefined }]));
  const { bodies } = await readFor(opts), names = await lookup(opts.map(o => bodies.get(String(o.id)) || ''));
  const tally = new Map(votes.map(v => [String(v.intent_in) + ':' + v.intent_out, Number(v.n)]));
  for (const o of opts) out.get(String(o.intent_in)).options.push({ hashtag: o.hashtag, title: readable(bodies.get(String(o.id)) || '', names, new Set()).title || o.hashtag, votes: tally.get(String(o.intent_in) + ':' + o.id) || 0 });
  for (const v of voters) out.get(String(v.intent_in)).voters = Number(v.n);
  return out;
}
let typeTree = null;                                         // the last type tree read, for labelling a link without another round trip
const typesNow = async () => (typeTree = await pub.types(q));
const viaOf = id => { const t = typeTree && typeTree.byId.get(Number(id)); return t ? { name: t.name, mark: t.prefix === null ? '' : t.prefix + t.sign } : undefined; };
const CARD = `p.id, p.version, p.hashtag, p.body, p.entity_creator AS creator, p.stats, (SELECT c.time FROM mench.interactions c WHERE c.id = p.id) AS time,
  (SELECT count(*) FROM mench.active_links f WHERE f.intent_in = p.id AND f.entity_type = ${T.next}) AS follows`;
// The apps as Mench lists them (apps/6287.layer.js): found by the handle each was born with, the one it has today, or the
// page a request came from. PAGE_APPS: the three pages whose address is not their app's handle, by the handles the apps
// were born with: the home page, a profile (/@handle) and an intent (/hashtag).
const PAGE_APPS = { home: 'Home', profile: 'Profile', intent: 'Post' };
const appDir = applayer.directory({ q: (sql, args) => q(sql, args), home: ID.APPS, include: ID.INCLUDE });
// How a site shows itself outside its own pages: what a pasted link says, and the site kept on a phone as an app (apps/7763693.sharecard.js). It reads as a visitor does
const points = require('./apps/7764008')({ q, idsOf: born.idsOf });              // what a member earned by discovering intents, and by writing intents others discover
// The site an intent or an entity is at home on: the one it was written on, while that has an address, else Mench's own
const atHome = async id => { const [r] = await mench.interactions(q, { id: Number(id) }, 'c.entity_domain AS site'), s = r && (await loadSites()).find(x => Number(x.id) === Number(r.site)); return hostOf({ host: s ? hostsOf(s)[0] : '' }); };
const sharecard = require('./apps/7763693.sharecard')({ q, pathOf, home: atHome, shut: id => fileShut(id, null), appOf: word => appDir.find(word, true).catch(() => 0), intent: async tag => {
  const [p] = await mench.intents(q, { named: tag, given: { limits: LIMITS } }, `${CARD}, (${OPEN.replace('$L', ':limits')}) AS open`);
  return p && p.open ? (await present([p]))[0] : null; } });
// (a visitor sent to the sign-in page by an app for members is told what the app is; and a page never waits for this longer than a second and a half)
async function linkSays(site, u, url) {
  const next = u.searchParams.get('next') || '', to = /^\/[^/\\]/.test(next) && url.toLowerCase() === (await gates()).login ? decodeURIComponent(new URL(next, 'http://x').pathname) : url;
  const pitch = site.homeKind === 'genie' && !to.split('/').some(Boolean) ? await genieHome.pitch(site).catch(() => null) : null;      // (the home page of a site that shows what Genie does says its pitch)
  const page = pitch ? null : await leadPages.pitch(site, to).catch(() => null);      // (and a page a space has for whoever has no account, its own: apps/5699101.pages.js)
  const soon = (work, ms) => Promise.race([work, new Promise(done => setTimeout(done, ms, null))]), its = to === url ? soon(plainLaw.of(url), 1000).catch(e => { console.error('[law] a page was sent without its words: ' + quiet(e)); return null; }) : null;      // (and a page of the law its words: apps/9347229.plain.js)
  return soon(Promise.all([sharecard.link(site, to, hostOf(site)), its]).then(([l, law]) => ({ ...l, ...(pitch || page || law || {}), ...(to === url ? {} : { one: '' }) })), 1500);
}
// Work with no page behind it (a loop's minute, a connection's update, the month's invoices) is the doing of its app
// (a run of a loop is Loops' whoever pressed it, and also where an app does that for its member)
const asApp = async (born, work) => applayer.as(pool ? await appDir.find(born).catch(() => 0) : 0, work, born === 'Loops');
// A page the server draws itself (Logout, JSON) is an app like the rest: a member who opens it has loaded it, which
// is a view of the app, and of the intent it was opened on. Never in the way of the page: a view that cannot be written is
// left out, and the log says so.
const appSeen = async (site, me, born, on) => {
  if (!me || !pool || !state.mench) return;
  try {
    const app = await appDir.find(born); if (!app) return;
    let interactions = 0;
    await applayer.as(app, async () => { if (on) interactions += (await social.seen(site, me, on)).interactions; interactions += (await social.loaded(site, me, app)).interactions; });
    if (interactions) beat.at = 0;
  } catch (e) { console.error('[apps] a view of @' + born + ' was not written: ' + quiet(e)); }
};
// What a row about an entity shows under the name, as an intent shows its counts: how many follow it, how many it follows, and
// how many intents it wrote. Everyone is told the Follow type; whoever may read private values, who sees the whole of those two lists on a
// profile, is told all of them (the types Mench lists there, without the ones that mean "see less of").
/* The kinds of link an entity's page lists above it and under it: what Mench lists under @Followings and @Followers, and
   every other kind of link between two entities (@Follows) that it does not hide, so that none is on Mench with no page that
   says so. An impression is no place under anybody: View Entity and List Entity stay out. */
const sideTypes = async id => {
  const [own, tree, hide] = await Promise.all([under(id), pub.types(q), hiddenTypes()]);
  return [...new Set([...own.map(x => x.id), ...tree.kinds.find(k => k.key === 'follows').types.map(t => t.id).filter(t => !hide.has(t))])].filter(t => t !== social.TYPE.seenEntity && t !== social.TYPE.listedEntity); };
const followTypes = async full => full ? (await sideTypes(LEGEND.followers)).filter(t => t !== social.TYPE.mute && t !== social.TYPE.block) : [social.TYPE.follow];
async function countsOf(ids, full) {
  const list = [...new Set(ids.map(Number).filter(Boolean))], out = new Map();
  if (!list.length) return out;
  const types = await followTypes(full), shut = [...await listedPrivate()], kin = full ? [] : await social.kin();      // (kin: what is named after another follows it, and is no follower)
  const named = new Map(kin.length ? (await mench.links(q, { entity_in: list, entity_type: social.TYPE.follow, value: kin, alone: true, by: '1' }, 'entity_in, count(*) AS n')).map(r => [Number(r.entity_in), Number(r.n)]) : []);
  for (const r of await mench.entities(q, { id: list, given: { types, shut, kin } }, 'u.id, u.stats, (SELECT count(*) FROM mench.active_links l WHERE l.entity_out = u.id AND l.entity_type = ANY(:types) AND l.entity_in <> ALL(:shut::bigint[]) AND l.intent_in IS NULL AND l.intent_out IS NULL AND coalesce(l.value, \'\') <> ALL(:kin::text[])) AS following, (SELECT count(*) FROM mench.active_intents p WHERE p.entity_creator = u.id) AS intents'))
    out.set(Number(r.id), { followers: types.reduce((n, t) => n + Number((r.stats || {})[t] || 0), 0) - (named.get(Number(r.id)) || 0), following: Number(r.following), intents: Number(r.intents) });
  return out;
}
const SHOWS = require('./numbers')({ tree: 'IntentsInOneTree', order: 'EntitiesSortedByHand', names: 'NamesFoundAtOnce', glance: 'RowsAtAGlance' });                                     // the most intents one tree is read to: its map, its document, its JSON
// the intent `p` leads on by the link `l` on a line of its own, with no words beside it (a body keeps its references by number)
const ON_A_LINE = (l, p) => `(E'\\n' || ${p}.body || E'\\n') ~ (E'\\n[ \\t]*#' || ${l}.intent_out || E'[ \\t]*\\n')`;
// How long each tree is to walk (apps/44328.shape.js): the fewest and the most intents, and choices, from an intent to the end of its
// tree. An intent asks a choice when it mentions an entity Mench lists under @Choose; @MultipleChoice lets the reader take
// any or all, every other one (@SingleChoice) one. An intent leads on to those on a line of their own, and not to one it names in a sentence: a walk, a document and
// the steps that are told of a tree all go by that. Remembered per intent until the pulse moves.
const shapeMemo = new Map();
async function choosers() {
  const asks = discover.ASKS;
  return new Map((await under(CHOOSE)).map(u => [u.id, asks[u.id] === 'multi' ? 'multi' : 'single']));
}
async function shapes(roots) {
  const want = [...new Set(roots.map(String))].filter(id => !shapeMemo.has(id));
  if (want.length) {
    const kids = new Map(), met = new Set(want);
    let front = want;
    for (let level = 0; front.length && level < 1000 && met.size < SHOWS.tree * 10; level++) {
      const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_type: T.next, intent_in: front, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE, if: ON_A_LINE('l', 'p') }, 'l.intent_in AS parent, l.intent_out AS id', listOrder.LEADS('l'));
      front = [];
      for (const r of rows) {
        const p = String(r.parent), id = String(r.id);
        if (!kids.has(p)) kids.set(p, []);
        kids.get(p).push(id);
        if (!met.has(id)) { met.add(id); front.push(id); }
      }
    }
    const who = await choosers(), kinds = new Map();
    if (who.size) for (const r of await mench.links(q, { entity_type: T.mention, intent_in: [...met], entity_in: [...who.keys()], intent_out: mench.NONE, entity_out: mench.NONE }, 'intent_in, entity_in', 'id'))
      if (!kinds.has(String(r.intent_in))) kinds.set(String(r.intent_in), who.get(Number(r.entity_in)));
    for (const id of want) {
      const { at, cut } = measure(id, kids, kinds, SHOWS.tree), r = at.get(id);
      shapeMemo.set(id, { min: r.min, max: r.max, dmin: r.dmin, dmax: r.dmax, kind: r.kind || undefined, more: cut || undefined });
    }
  }
  return new Map(roots.map(id => [String(id), shapeMemo.get(String(id))]));
}
const { measure } = require('./apps/44328.shape');
// the emoji of a like on a message: what its value says, and a heart where a like says none
const emojiOf = v => String(v || '') || '❤️';
const api = {
  async site(site) { return site; },
  // The totals. Counting every row takes most of a second, so that is done every five minutes, behind whoever asks, and the interactions written since are added
  async numbers() {
    const all = await made('how much there is in all', async () => (await q(`SELECT (SELECT max(id) FROM mench.interactions) AS upto, (SELECT count(*) FROM mench.interactions) AS interactions, (SELECT count(*) FROM mench.active_entities) AS entities, (SELECT count(*) FROM mench.active_intents) AS intents, (SELECT count(*) FROM mench.active_links) AS links`))[0], { of: [] });
    // (an entity or an intent made since is written under its own number; one that went away is an interaction that removes it and writes no other version of it)
    const gone = k => `count(*) FILTER (WHERE v.${k} IS NOT NULL AND num_nonnulls(v.entity_in, v.entity_out, v.intent_in, v.intent_out) = 1 AND (n.${k} IS DISTINCT FROM v.${k} OR num_nonnulls(n.entity_in, n.entity_out, n.intent_in, n.intent_out) > 1))`;
    const [{ since, entities, intents, ...last }] = await q(`SELECT c.id, c.time, n.since, n.entities, n.intents FROM (SELECT id, time FROM mench.interactions ORDER BY id DESC LIMIT 1) c,
      (SELECT count(*) AS since, count(*) FILTER (WHERE n.entity_in = n.id) - ${gone('entity_in')} AS entities, count(*) FILTER (WHERE n.intent_in = n.id) - ${gone('intent_in')} AS intents
        FROM mench.interactions n LEFT JOIN mench.interactions v ON v.id = n.replaces WHERE n.id > $1) n`, [all.upto]);
    return { interactions: Number(all.interactions) + Number(since), entities: Number(all.entities) + Number(entities), intents: Number(all.intents) + Number(intents), links: Number(all.links), last };
  },
  // What its author typed, with names: the text to edit, and the interaction it stands in, which whoever changes it says they began from (writeIntent)
  // `at`: as they were at that moment, or in that interaction: what somebody who began to change it then began from (apps/44403.page.drafts.js)
  async source(site, tag, me, at = '') {
    if (!me) return null;
    const [p] = await mench.intents(q, { named: tag }, 'id, version, hashtag, body, entity_creator AS creator');
    if (!p || (Number(p.creator) !== me.id && !rights.may(me, 'MayChangeIntents') && !(await tasks.runs(me, p)))) return null;      // its author, whoever may change any, whoever it names as its admin (_@), or (a task) whoever runs its space
    const when = /^\d{1,18}$/.test(String(at || '')) ? { id: { upto: Number(at) } } : Date.parse(String(at || '')) ? { 'c.time': { upto: new Date(at) } } : null, [then] = when ? await mench.interactions(q, { intent_in: p.id, entity_type: ID.INTENT, entity_in: mench.NONE, intent_out: mench.NONE, ...when }, 'c.id, c.value', 'c.id DESC', 1) : [];
    if (then && then.value) Object.assign(p, { version: then.id, body: String(then.value).slice(String(then.value).indexOf('\n') + 1) });
    const text = await bodyFor(p, me);
    if (text === null) return null;                                                // limited, and not this reader's to open: whoever may change any intent changes no limited one that is not theirs
    const limits = await readers.still(p.id, text);                                // who may read it, where a link alone says so: it stands in what is changed, so that saving it opens nothing
    return { id: Number(p.id), v: Number(p.version), hashtag: p.hashtag, text: [named(text, { ...await lookup([text]), was: null }).replace(/^\n+/, ''), ...limits].join('\n') };
  },
  // The same text for whoever may read the intent. Not an answer to any request: the task engine asks, after it has settled
  // what this member may change of a task (their own line on one nobody has taken, when one given to them is due).
  async sourceRead(site, tag, me) {
    if (!me) return null;
    const [p] = await mench.intents(q, { named: tag, given: { limits: LIMITS, me: me.id } }, `p.id, p.hashtag, p.body, p.entity_creator AS creator, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', ':me', me.id)} AS granted`);
    if (!p || !(p.open || p.granted || Number(p.creator) === me.id)) return null;
    const text = await bodyFor(p, me);
    if (text === null) return null;
    return { id: Number(p.id), hashtag: p.hashtag, text: named(text, { ...await lookup([text]), was: null }).replace(/^\n+/, '') };
  },
  // A look behind one of the numbers on a card or a row: the first eight of what it counts, with where the whole list is.
  // Each list keeps the rule of its full page: replies, followers, followings and an entity's intents are for everyone;
  // who liked, saved or viewed an intent is for its author and whoever may read private values, so anyone else is told the number alone.
  // Before a new intent is published: a hashtag that says what the intent is for, free to take. It is made from the title with
  // simple rules and no AI (pub.titleTag; no tokens are spent naming an intent). A smarter hashtag is the member's own AI's
  // to suggest, where their AI feature @IntentHashtagSuggestion is on (apps/44403.ai.js, tagDraft): the page asks for it beside this.
  async naming(site, body, me) {
    const text = pub.clean(String(body.text || '')).slice(0, 20000);
    if (!text.trim()) return { hashtag: '' };
    const parsed = await pub.parse(q, text);
    // an intent with a limit on it is named at random when it is written, so its name says nothing about it
    if (pub.isLimited(parsed)) return { hashtag: '', limited: true };
    const { base } = pub.intentTag(text, parsed.title), hashtag = await pub.freeTag(q, base);
    return { hashtag, base, exact: hashtag.toLowerCase() !== base.toLowerCase() ? base : '' };
  },
  // The name server, asked: is this name taken? A handle names one entity and a hashtag one intent. Answers for both sides at
  // once (or one, when asked): the exact name if it is held, how many names contain what was typed, and the nearest of them.
  // An intent behind a limit is named (its hashtag is taken all the same) but its title is kept back.
  async names(site, args, me) {
    const mine = me ? me.id : 0, any = opensAny(me);
    const raw = String(args.q || '').trim().replace(/^[@#]\s*/, '').slice(0, 80), name = raw.replace(/[^A-Za-z0-9]/g, '').slice(0, 55), kind = ['entities', 'intents'].includes(args.kind) ? args.kind : 'all';
    const why = !raw ? '' : raw.length > 55 ? Sx('SayANameIs55CharactersAtMost38h2', "A name is 55 characters at most.") : name !== raw ? Sx('SayANameIsLettersAndDigitsOnlyNoSpacesAndNoPunc9emi', "A name is letters and digits only: no {spaces} and no punctuation.") : !/[A-Za-z]/.test(name) ? Sx('SayANameNeedsAtLeastOneLetter4cni', "A name needs at least one letter.") : '';
    const out = { q: raw, name, kind, valid: !!raw && !why, why, entities: null, intents: null };
    if (!name) { const [t] = await q(`SELECT (SELECT count(*) FROM mench.active_entities) AS entities, (SELECT count(*) FROM mench.active_intents) AS intents`); out.totals = { entities: Number(t.entities), intents: Number(t.intents) }; return out; }
    const low = name.toLowerCase(), order = col => `ORDER BY (lower(${col}) = $1) DESC, (lower(${col}) LIKE $1 || '%') DESC, length(${col}), lower(${col}) LIMIT ${SHOWS.names}`;
    if (kind !== 'intents') {
      const FILES = any ? '' : ' AND ' + FILE_SEEN('u', mine);
      const [{ n }] = await mench.entities(q, { if: `lower(u.handle) LIKE '%' || :low || '%'${FILES}`, given: { low } }, 'count(*) AS n');
      const rows = await q(`SELECT u.handle, u.name, u.cover, EXISTS (SELECT 1 FROM mench.active_links a WHERE a.entity_type = ${pub.INCLUDE} AND a.entity_in = ${WORDS.apps} AND a.entity_out = u.id AND a.intent_in IS NULL AND a.intent_out IS NULL) AS app FROM mench.active_entities u WHERE lower(u.handle) LIKE '%' || $1 || '%'${FILES} ${order('u.handle')}`, [low]);
      const list = rows.map(r => ({ handle: r.handle, name: r.name || r.handle, cover: r.cover || '', app: r.app || undefined }));
      out.entities = { count: Number(n), taken: list.find(r => r.handle.toLowerCase() === low) || null, rows: list };
    }
    if (kind !== 'entities') {
      const [{ n }] = await mench.intents(q, { if: `lower(p.hashtag) LIKE '%' || :low || '%'`, given: { low } }, 'count(*) AS n');
      const rows = await q(`SELECT p.id, p.hashtag, ${TITLE('p.body', me)} AS title, (${OPEN.replace('$L', '$2')}) AS open, u.handle AS by FROM mench.active_intents p JOIN mench.active_entities u ON u.id = p.entity_creator WHERE lower(p.hashtag) LIKE '%' || $1 || '%' ${order('p.hashtag')}`, [low, LIMITS]);
      const tn = await lookup(rows.map(r => r.title), []);
      const list = rows.map(r => ({ hashtag: r.hashtag, title: pub.bare(named(r.title || '', tn)), by: r.by, limited: !r.open || undefined }));
      out.intents = { count: Number(n), taken: list.find(r => r.hashtag.toLowerCase() === low) || null, rows: list };
    }
    return out;
  },
  // An entity or an intent at a glance, for the card that opens when a reference is hovered: who or what it is, and the
  // numbers whose lists open from there. An intent behind a limit says only that it is limited.
  async glance(site, args, me) {
    const mine = me ? me.id : 0, any = opensAny(me), private$ = readsPrivate(me);
    if (args.entity) {
      const [u] = await mench.entities(q, { named: String(args.entity).replace(/^@/, '') }, 'id, handle, name, cover, bio');
      if (!u || (mayBeShut(u) && await fileShut(u.id, me))) return null;
      const bio = String(u.bio || '').trim();
      const groups = ((await api.entity(site, u.handle, me, COUNTS_ONLY)) || { tabs: [] }).tabs.filter(t => t.count > 0).map(t => ({ key: t.key, name: t.name, cover: t.cover, count: t.count }));
      return { entity: u.handle, name: u.name || u.handle, cover: u.cover || '', bio: bio.length > 280 ? bio.slice(0, 279).trimEnd() + '…' : bio, groups,
        counts: { ...((await countsOf([u.id], private$)).get(Number(u.id)) || { followers: 0, following: 0, intents: 0 }), mentions: await countOf(`SELECT count(*) AS n ${api.mentionsOf(any, mine, await social.unheard(me))}`, [u.id, LIMITS]) } };
    }
    if (!args.intent) return null;
    const [r] = await mench.intents(q, { named: String(args.intent).replace(/^#/, ''), given: { limits: LIMITS } }, `${CARD}, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', mine)} AS granted`);
    if (!r) return null;
    if (!r.open && !r.granted && Number(r.creator) !== mine && !any) return { intent: r.hashtag, closed: true };
    const [c] = await present([r]), text = String(c.text || '');
    const groups = ((await api.intent(site, r.hashtag, me, COUNTS_ONLY)) || { tabs: [] }).tabs.filter(t => t.count > 0).map(t => ({ key: t.key, name: t.name, cover: t.cover, count: t.count }));
    return { intent: c.hashtag, id: c.id, groups, starts: c.starts, secret: c.secret, shut: c.closed, title: c.title || '#' + c.hashtag, text: cleanCut(text, 280), known: c.known, author: c.author, time: c.time, counts: c.counts, shape: c.shape, files: (c.files || []).slice(0, 1), own: Number(r.creator) === mine || private$ };
  },
  async peek(site, args, me) {
    const mine = me ? me.id : 0, any = opensAny(me), private$ = readsPrivate(me), what = String(args.what || '');
    const entities = rows => rows.map(r => ({ entity: r.handle, name: r.name || r.handle, cover: r.cover || '', time: r.time }));
    if (args.intent) {
      const [p] = await mench.intents(q, { named: String(args.intent), given: { limits: LIMITS } }, `p.id, p.hashtag, p.entity_creator AS creator, p.stats, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', mine)} AS granted`);
      if (!p || (!p.open && !p.granted && Number(p.creator) !== mine && !any)) return null;
      const own = Number(p.creator) === mine || private$, st = p.stats || {};
      if (what === 'replies') {
        const rows = await mench.links(q, { with: { p: 'intent_in' }, intent_out: p.id, entity_type: social.PUBLIC_REPLIES, entity_in: mench.NONE, entity_out: mench.NONE, given: { limits: LIMITS } }, `${CARD}, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', mine)} AS granted`, 'l.id DESC', 40);
        const cards = (await present(rows.filter(r => r.open || r.granted || any || Number(r.creator) === mine))).slice(0, SHOWS.glance);
        return { count: social.PUBLIC_REPLIES.reduce((sum, t) => sum + Number(st[t] || 0), 0), rows: cards.map(c => ({ intent: c.hashtag, title: c.title || '#' + c.hashtag, by: c.author.handle, cover: c.author.cover, name: c.author.name, time: c.time })) };
      }
      // who reposted it, and the intents that quote it: both public, as sharing is
      if (what === 'reposts') {
        const REPLY_TYPES = ANSWERS;
        const pins = await mench.links(q, { with: { u: 'entity_in' }, intent_out: p.id, if: social.REPOSTED('l') }, 'u.handle, u.name, u.cover, (SELECT c.time FROM mench.interactions c WHERE c.id = l.id) AS time, count(*) OVER () AS of', 'l.id DESC', SHOWS.glance), who = entities(pins);
        const qrows = await mench.links(q, { with: { p: 'intent_in' }, intent_out: p.id, entity_in: mench.NONE, entity_out: mench.NONE, entity_type: { not: REPLY_TYPES }, 'p.entity_creator': { not: p.creator }, if: 'l.intent_in <> l.intent_out', given: { limits: LIMITS } }, `${CARD}, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', mine)} AS granted`, 'l.id DESC', 40);
        const quotes = (await present(qrows.filter(r => r.open || r.granted || any || Number(r.creator) === mine))).slice(0, SHOWS.glance);
        return { count: Number((pins[0] || {}).of || 0) + quotes.length, rows: [...who, ...quotes.map(c => ({ intent: c.hashtag, title: c.title || '#' + c.hashtag, by: c.author.handle, cover: c.author.cover, name: c.author.name, time: c.time }))] };
      }
      const types = what === 'likes' ? [T.agree] : what === 'saves' ? [T.save] : what === 'views' ? [T.start, T.cont, T.seen] : null;
      if (!types) return null;
      const count = types.reduce((sum, t) => sum + Number(st[t] || 0), 0);
      if (!own) return { count, rows: [], closed: true };
      return { count, rows: entities(await mench.links(q, { with: { u: 'entity_in', c: 'id' }, entity_type: types, entity_in: mench.SOME, if: 'coalesce(l.intent_in, l.intent_out) = :p', by: 'u.id', given: { p: p.id } }, 'u.handle, u.name, u.cover, max(c.time) AS time', 'max(l.id) DESC', SHOWS.glance)) };
    }
    if (args.entity) {
      const [u] = await mench.entities(q, { named: String(args.entity).replace(/^@/, '') }, 'id, handle');
      if (!u) return null;
      if (what === 'followers' || what === 'following') {
        const [mineCol, theirs] = what === 'followers' ? ['entity_in', 'entity_out'] : ['entity_out', 'entity_in'];
        // the same links the number on the row counts (countsOf): the Follow type for everyone, and for whoever may read what is
        // private every type Mench lists there. A number and what opens behind it must never be two different questions.
        const types = await followTypes(private$);
        const base = `FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.${theirs} WHERE l.${mineCol} = $1 AND l.entity_type = ANY($2) AND l.intent_in IS NULL AND l.intent_out IS NULL`;
        const [{ n }] = await q(`SELECT count(*) AS n ${base}`, [u.id, types]);
        return { count: Number(n), rows: entities(await q(`SELECT u.handle, u.name, u.cover, (SELECT c.time FROM mench.interactions c WHERE c.id = l.id) AS time ${base} ORDER BY l.id DESC LIMIT ${SHOWS.glance}`, [u.id, types])) };
      }
      if (what === 'intents') {
        const seen = any ? 'TRUE' : `(${OPEN.replace('$L', '$2')} OR p.entity_creator = ${Number(mine)} OR ${GRANTED('p', mine)})`;
        const [{ n }] = await q(`SELECT count(*) AS n FROM mench.active_intents p WHERE p.entity_creator = $1 AND ${seen} AND $2::bigint[] IS NOT NULL`, [u.id, LIMITS]);
        const cards = await present(await q(`SELECT ${CARD} FROM mench.active_intents p WHERE p.entity_creator = $1 AND ${seen} AND $2::bigint[] IS NOT NULL ORDER BY p.id DESC LIMIT ${SHOWS.glance}`, [u.id, LIMITS]));
        return { count: Number(n), rows: cards.map(c => ({ intent: c.hashtag, title: c.title || '#' + c.hashtag, time: c.time })) };
      }
      if (what === 'mentions') {                             // the intents that mention this entity, as this reader may open them: the count and the list are one question
        const base = api.mentionsOf(any, mine, await social.unheard(me));
        const [{ n }] = await q(`SELECT count(*) AS n ${base}`, [u.id, LIMITS]);
        const cards = await present(await q(`SELECT ${CARD} ${base} ORDER BY l.id DESC LIMIT ${SHOWS.glance}`, [u.id, LIMITS]));
        return { count: Number(n), rows: cards.map(c => ({ intent: c.hashtag, title: c.title || '#' + c.hashtag, by: c.author.handle, cover: c.author.cover, name: c.author.name, time: c.time })) };
      }
    }
    return null;
  },
  mentionsOf: (any, mine, but = '') => `FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in WHERE l.entity_in = $1 AND l.entity_type = ${T.mention} AND l.entity_out IS NULL AND l.intent_out IS NULL AND ${any ? 'TRUE' : `(${OPEN.replace('$L', '$2')} OR p.entity_creator = ${Number(mine)} OR ${GRANTED('p', mine)})`} AND $2::bigint[] IS NOT NULL${but}`,
  // who a member takes messages from without being asked: the entities they follow, and the ones they accepted
  welcomeFrom: me => social.welcome(me),
  // A reaction in a chat: a like (Vote Up) from a member on a message they can read, whose value is an emoji. The same emoji
  // again takes it back; another replaces it. `on`: it is theirs from now on, and said twice it still is (a page that did not hear the answer says it again).
  async react(site, me, body) {
    const type = T.agree, emoji = String(body.emoji || '').trim();
    if (emoji && (emoji.length > 16 || !/\p{Extended_Pictographic}/u.test(emoji) || /[\u2063\s<>&"']/.test(emoji))) throw new pub.Say(Sx('SayAReactionIsOneEmoji', "A reaction is one emoji"));
    const p = await together(pool, async run => {
      const [p] = await mench.intents(run, { named: String(body.intent || '').replace(/^#/, ''), given: { limits: LIMITS } }, `p.id, p.entity_creator AS creator, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', me.id)} AS granted`);
      if (!p || (!p.open && !p.granted && Number(p.creator) !== me.id)) throw new pub.Say(Sx('SayThatMessageIsNotOpenToYou', "That {message} is not open to you"));
      const had = await mench.links(run, { entity_type: type, entity_in: me.id, intent_out: p.id, entity_out: mench.NONE, intent_in: mench.NONE }, 'id, value');
      const same = emoji && had.some(h => emojiOf(h.value) === emoji); if (same && body.on && had.length === 1) return p;
      for (const h of had) await mench.takeBack(run, site.id, me.id, h.id);
      if (emoji && !same) await mench.write(run, site.id, me.id, type, { entity_in: me.id, intent_out: p.id, value: emoji });
      return p;
    });
    beat.at = 0;
      return { ok: true, reactions: (await api.reactionsOf([p.id], me)).get(String(p.id)) || [] };
  },
  async reactionsOf(ids, me) {
    const out = new Map(), type = T.agree;
    if (!ids.length) return out;
    for (const r of await mench.links(q, { entity_type: type, intent_out: ids, entity_out: mench.NONE, intent_in: mench.NONE }, 'intent_out, entity_in, value', 'id')) {
      const emoji = emojiOf(r.value);
      const list = out.get(String(r.intent_out)) || [], at = list.find(x => x.emoji === emoji) || (list.push({ emoji, count: 0, mine: false }), list[list.length - 1]);
      at.count++; if (Number(r.entity_in) === me.id) at.mine = true;
      out.set(String(r.intent_out), list);
    }
    return out;
  },
  // An intent and everything it leads to, each intent once, in reading order. One the reader may not open is named but not shown, and
  // nothing beyond it is followed. own: only the intents led to by a #hashtag on a line of its own, as a document has them
  // (apps/44348.js) and a walk goes through them; one named inside a sentence is not followed
  async tree(site, tag, me, { own = false } = {}) {
    const mine = me ? me.id : 0, any = opensAny(me);
    const [root] = await mench.intents(q, { named: tag }, 'p.id, p.hashtag');
    if (!root) return null;
    // level by level, as deep as the tree goes: each intent is taken once however many ways lead to it, so a tree that
    // folds back on itself ends, and the work grows with the intents and not with the ways through them. Up to SHOWS.tree intents.
    const edges = [], met = new Set([String(root.id)]);
    let front = [String(root.id)], cut = false;
    for (let level = 0; front.length && !cut && level < 1000; level++) {
      const rows = await q(`SELECT l.intent_in AS parent, l.intent_out AS id, l.num FROM mench.active_links l${own ? ' JOIN mench.active_intents p ON p.id = l.intent_in' : ''} WHERE l.entity_type = $2 AND l.intent_in = ANY($1) AND l.intent_out IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL${own ? ' AND ' + ON_A_LINE('l', 'p') : ''} ORDER BY ${listOrder.LEADS('l')}`, [front, T.next]);
      front = [];
      for (const r of rows) {
        const id = String(r.id);
        if (!met.has(id)) { if (met.size >= SHOWS.tree) { cut = true; continue; } met.add(id); front.push(id); }
        edges.push({ id: r.id, parent: r.parent });
      }
    }
    const ids = [...met];
    const rows = await mench.intents(q, { id: ids, given: { limits: LIMITS } }, `${CARD}, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', mine)} AS granted`);
    const cards = new Map((await present(rows, { lean: true })).map(c => [String(c.id), c])), kids = new Map(), granted = new Set(rows.filter(r => r.granted).map(r => String(r.id)));
    for (const e of edges) if (e.parent !== null) { const k = String(e.parent); if (!kids.has(k)) kids.set(k, []); if (!kids.get(k).includes(String(e.id))) kids.get(k).push(String(e.id)); }
    // what each intent asks, and how long the rest of the tree is from it: on the whole tree, read as it stands
    const who = await choosers(), kinds = new Map(), kidsAll = new Map();
    if (who.size) for (const r of await mench.links(q, { entity_type: T.mention, intent_in: ids, entity_in: [...who.keys()], intent_out: mench.NONE, entity_out: mench.NONE }, 'intent_in, entity_in', 'id'))
      if (!kinds.has(String(r.intent_in))) kinds.set(String(r.intent_in), { kind: who.get(Number(r.entity_in)), by: Number(r.entity_in) });
    for (const e of edges) if (e.parent !== null) { const k = String(e.parent); if (!kidsAll.has(k)) kidsAll.set(k, []); kidsAll.get(k).push(String(e.id)); }
    const sized = measure(String(root.id), kidsAll, new Map([...kinds].map(([k, v]) => [k, v.kind])), SHOWS.tree).at;
    const chooser = new Map((await under(CHOOSE)).map(u => [u.id, u]));
    const sizeOf = id => { const r = sized.get(id); if (!r) return {}; const k = r.kind ? kinds.get(id) : null;
      return { steps: [r.min, r.max], choices: [r.dmin, r.dmax], choose: k ? { kind: k.kind, handle: chooser.get(k.by).handle, name: chooser.get(k.by).name, cover: chooser.get(k.by).cover } : undefined }; };
    const out = [], seen = new Set();
    const walk = (id, depth, parent) => {                    // depth first, in the order the author set; an intent met again is listed once, under its first parent
      const c = cards.get(id);
      if (!c || seen.has(id)) return;
      seen.add(id);
      const reads = !c.limited || granted.has(id) || c.author.id === mine || any, next = reads ? (kids.get(id) || []).filter(k => cards.has(k)) : [];
      out.push(reads ? { ...sizeOf(id), id: c.id, hashtag: c.hashtag, depth, parent, title: c.title, text: c.text, known: c.known, files: c.files, time: c.time, author: { handle: c.author.handle, name: c.author.name, cover: c.author.cover || '' }, limited: c.limited, closed: c.closed, next: next.map(k => cards.get(k).hashtag) }
        : { id: c.id, hashtag: c.hashtag, depth, parent, limited: true, closed: true, next: [] });
      for (const k of next) walk(k, depth + 1, c.hashtag);
    };
    walk(String(root.id), 0, null);
    const top = sized.get(String(root.id)) || { min: 1, max: 1, dmin: 0, dmax: 0 };
    return { root: root.hashtag, count: out.length, more: cut, most: SHOWS.tree, steps: [top.min, top.max], choices: [top.dmin, top.dmax], intents: out };
  },
  // A whole tree, ready to be walked one intent at a time without asking again: every intent this reader may open, what
  // each asks (a choice, words, a number, a date, an address, a file), what it leads to in the author's order, and what
  // this member has already left in it. An intent behind a limit is left out, with everything only it leads to.
  // What a visitor is given is the same for every visitor: made once, and again when something in the tree changed
  discover: (site, tag, me) => me ? walkable(site, tag, me) : made('the walk of #' + String(tag).toLowerCase() + ' on ' + site.id, () => walkable(site, tag, null), { of: d => d && Object.values(d.intents).map(p => p.id) }),
  // The home page of a site listed under @HomeTree: the intents its home opens on, and what each of those leads to, as a
  // visitor may read them. An intent behind a limit is left out, and so is everything after it.
  async forest(site) {
    const key = site.id + '/' + await contentPulse();
    if (forestMemo.has(key)) return forestMemo.get(key);
    // the roots are the intents the site pins: that is how a site says what its home opens on. A site that pins none
    // starts from the first intents of its feed that lead somewhere.
    const open = (await homeFeed(site)).intents.filter(p => !p.limited), pins = open.filter(p => p.pinned);
    const feed = pins.length ? pins : open.filter(p => p.counts.next > 0), roots = [], intents = {};
    const brief = text => { const t = String(text || '').replace(/\s+/g, ' ').trim(); return t.length > 220 ? t.slice(0, 217).replace(/\s+\S*$/, '') + '\u2026' : t; };
    for (const lead of feed) {
      if (roots.length >= 8 || Object.keys(intents).length >= 160) break;
      if (intents[lead.hashtag]) continue;                                                // an intent already met inside an earlier tree is not a root again
      const tree = await api.tree(site, lead.hashtag, null);
      if (!tree) continue;
      for (const p of tree.intents.slice(0, 60)) if (!p.closed && !intents[p.hashtag]) intents[p.hashtag] = { title: p.title || '#' + p.hashtag, text: brief(p.text), by: p.author.handle, next: p.next.slice(0, 12) };
      roots.push(lead.hashtag);
    }
    for (const p of Object.values(intents)) p.next = p.next.filter(t => intents[t]);
    const data = { roots, intents };
    forestMemo.clear(); forestMemo.set(key, data);
    return data;
  },
};

// ---- a tree, to be walked (GET /api/discover/Hashtag; what of a walk is written: apps/44328.js)
async function walkable(site, tag, me) {
  const tree = await api.tree(site, tag, me, { own: true });
  if (!tree || !tree.intents.length || tree.intents[0].closed) return null;
  const root = tree.intents[0].id, open = tree.intents.filter(p => !p.closed), by = new Map(open.map(p => [p.hashtag, p])), ids = open.map(p => String(p.id)), tagOf = new Map(open.map(p => [String(p.id), p.hashtag])), lost = (what, had) => e => { console.error('[walk] ' + what + ': ' + quiet(e)); return had; };
  const [marks, mine, wait, told, [st]] = await Promise.all([discover.marksOf(ids), discover.mine(me, root, ids),
    invoices.waiting(site, me, root).catch(lost('what waits for a payment was not read', new Map())),      // the intents that open once the invoice before them is paid
    invoices.told(root, site).catch(lost('what a tree asks to be paid was not read', { on: new Map(), words: t => t })),      // each price, said before it is chosen
    mench.links(q, { intent_in: root, entity_type: T.mention, entity_in: T.startEntity, entity_out: mench.NONE, intent_out: mench.NONE }, '1', '', 1)]);      // an intent that references @Start is where a form begins
  // a ticket is on sale where a part that makes an invoice leads to it (apps/43758.js); how many are left, where it says how many there are
  const sale = new Set(), reach$ = h => { if (sale.has(h) || !by.has(h)) return; sale.add(h); by.get(h).next.forEach(reach$); }; for (const p of open) if ((marks.get(String(p.id)) || {}).invoice) reach$(p.hashtag);
  const gone = [...marks.values()].some(m => m.stock !== undefined) ? await invoices.takenOf().catch(() => new Map()) : new Map(), intents = {};
  for (const p of open) {
    const m = marks.get(String(p.id)) || { input: null, required: false, pay: false }, next = p.next.filter(h => by.has(h));
    // (an intent may ask several things at once: `inputs` lists them all where there is more than one, and `pick` says whether its choice is one or several)
    const kinds = m.inputs && m.inputs.length ? m.inputs : m.input ? [m.input] : [], pick = kinds.find(k => k === 'single' || k === 'multi') || null;
    intents[p.hashtag] = { id: String(p.id), hashtag: p.hashtag, title: p.title, text: told.words(p.text), money: told.on.get(String(p.id)), known: p.known, files: p.files, input: m.input, inputs: kinds.length > 1 ? kinds : undefined, pick: pick || undefined, required: m.required, unsold: m.pay && !sale.has(p.hashtag) ? (me && (may(me, 'MayManageBilling') || p.author.handle === me.handle) ? 'mine' : true) : undefined, most: m.most, least: m.least, left: m.stock === undefined ? undefined : Math.max(0, m.stock - (gone.get(String(p.id)) || 0)), invoice: m.invoice || undefined, wait: wait.get(String(p.id)),
      next, options: pick ? next.map(h => ({ hashtag: h, title: by.get(h).title || '#' + h, money: told.on.get(String(by.get(h).id)) })) : undefined, closed: p.next.length - next.length || undefined };
  }
  const done = {};
  for (const [id, d] of Object.entries(mine.done)) if (tagOf.has(id)) done[tagOf.get(id)] = { ...d, picks: d.picks ? d.picks.map(x => tagOf.get(x)).filter(Boolean) : undefined };
  // a form of an app is sent to it at its end (apps/6016312.trees.js), by a member: a visitor signs in before they fill it in (`sends`)
  const app = st && me ? await forms.walk(me, root).catch(e => { console.error('[forms] what #' + tree.root + ' is a form of was not read: ' + quiet(e)); throw new pub.Say(Sx('SayThatCouldNotBeReadJustNowTryAgain8lfy', "That could not be read just now. Try again.")); }) : null;
  return { root: tree.root, count: open.length, more: tree.more, signed: !!me, started: mine.started, form: !!st, app: app || undefined, sends: (st && !me && (await forms.look().catch(() => new Map())).has(Number(root))) || undefined, mine: (me && tree.intents[0].author.handle === me.handle) || undefined, done, intents };
}

/* ---------- documents: an intent and all it leads to, as one page and as plain text ---------- */
// The app @Documents (apps/44348.js). About is one of them: the intent born #about, which an entry of the left menu opens
// (apps/3904759.js), which /llms.txt is the index of, and which every file of the code points to
const documents = require('./apps/44348')({ q, tree: (site, tag, me, o) => api.tree(site, tag, me, o), idsOf: born.idsOf, apps: async (site, me) => (await api.apps(site, me)).apps, include: pub.INCLUDE, order: listOrder.UNDER('l'), leads: T.next, line: ON_A_LINE, seen: FILE_SEEN, pulse: contentPulse,
  cards: async (ids, me) => present(await mench.intents(q, { id: ids, given: { limits: LIMITS } }, `${CARD}, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', me ? me.id : 0)} AS granted`)) });
// Genie Home (apps/7970506.js): what Genie does, as the home page of a site: a tree of intents, with what can be connected today and what it costs
const genieHome = require('./apps/7970506')({ q, read: documents.read, shelf: () => pms.shelf(), models: () => agents.tiles(null), percent: require('./apps/5733853.billing').percentOf, esc: s => esc(s) });
const explained = () => born.tagOf(q, 'about');

// A handle or a hashtag that changed keeps leading to its entity or intent: every interaction that wrote the entity or the intent is
// still on Mench under the name it had then. The newest interaction written under an old name says whose it was; the
// answer is the name that entity or intent goes by today, or nothing if it is gone or nobody had it.
async function formerly(sign, name) {
  const key = (sign + String(name || '')).toLowerCase(), id = (await require('./apps/31912.refnames').whoHad(q, [key]).catch(() => new Map())).get(key); if (!id) return null;
  const [now] = sign === '@' ? await mench.entities(q, { id }, 'handle AS name') : await mench.intents(q, { id }, 'hashtag AS name');
  return now && now.name.toLowerCase() !== key.slice(1) ? now.name : null;
}
// The text of an entity or an intent asked for by a name it had before is at the name it has now, as its page is: where that is, or ''
const textNow = async url => { const m = /^\/(@?)([A-Za-z0-9]{1,119})\.md$/.exec(url), now = m ? await formerly(m[1] || '#', m[2]).catch(() => null) : null; return now ? '/' + m[1] + now + '.md' : ''; };
/* ---------- messages: email through Amazon SES, texts through Twilio ---------- */
// Each goes through the connection the site uses (apps/3900164.siteuses.js): an AWS connection for email, a Twilio connection for
// texts, made in Connectors by an administrator and followed by the site. A site that follows none uses the home site's. No
// setting of the server is read for either: where no connection serves a site, or one fails, nothing goes out and the reason is
// said. The ways back in are in apps/3900164.md.
// An email goes out from the address the site keeps for itself on Mench, under @EmailUs (apps/7817864.js says how, and what
// happens when Amazon SES has not verified that address).
const mail = require('./apps/7817864');
// The key of the AWS connection a site uses, as Amazon's own SDK takes it: read from Mench, where it is kept, and
// held here while the connection stands as it does. Never logged. null where no connection serves the site.
async function awsOf(siteId, what = 'email') {
  if (!pool) return null;
  const via = await uses.through(what, siteId || HOME.id).catch(() => null);
  if (!via || !via.conn) return null;
  try {
    const k = await made('the key of the AWS connection ' + via.conn.id, async () => (await pms.clientFor(via.conn.id)).keys(), { of: [via.conn.id] });
    return k.accessKeyId && k.secretAccessKey && k.region ? { conn: via.conn, region: k.region, bucket: k.bucket || '', credentials: { accessKeyId: k.accessKeyId, secretAccessKey: k.secretAccessKey } } : null;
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
// Whoever sends is found first and handed back, so that an email can also be sent when nothing can be read any more (Mench Tests, watch below)
async function sendEmail(to, subject, text, site, html, headers) { return (await emailFor(site))(to, subject, text, html, headers); }
async function emailFor(site) {
  const { SendEmailCommand } = require('@aws-sdk/client-sesv2');
  const via = await awsOf(site ? site.id : HOME.id);
  if (!via) throw new Error('no Amazon Web Services connection serves this site: connect one in Connectors and set the site to use it');
  const from = mail.sender(site, pool ? await under(LEGEND.emailUs).catch(() => []) : [], HOME.id);
  return async (to, subject, text, html, headers) => {
    const out = await mail.send(async written => (await sesFor(via).send(new SendEmailCommand({ FromEmailAddress: written, Destination: { ToAddresses: [to] },
      Content: { Simple: { Subject: { Data: subject }, Body: { Text: { Data: text }, ...(html ? { Html: { Data: html } } : {}) }, ...(headers ? { Headers: headers } : {}) } } }))).MessageId, from);
    went('email', 'email goes out through the connection @' + via.conn.handle + ' (' + via.region + ')');
    if (out.refused) console.error('[email] Amazon SES has not verified the address site ' + (site ? site.id : '') + ' keeps under @EmailUs: sent from the default instead');
    return out.id;
  };
}
// Whose address bounced, and who reported an email as spam: Amazon keeps a list of both where the account lets it, and it is
// read every ten minutes, from a day before the last look on. What is new goes on Mench, and nothing more is sent there
// (apps/7817864.reach.js). `mailBack` is how it stands for each connection: { on: which of the two Amazon keeps, unread: the key may not ask }
const mailBack = new Map();
async function emailReturns() {
  const { GetAccountCommand, ListSuppressedDestinationsCommand } = require('@aws-sdk/client-sesv2'), done = new Map(), said = [];
  for (const s of await loadSites()) { const via = await awsOf(Number(s.id)); if (via) done.set(via.conn.id, via); }
  for (const via of done.values()) {
    const had = mailBack.get(via.conn.id) || { since: 0 }, start = Date.now();
    try {
      const a = await sesFor(via).send(new GetAccountCommand({})), on = (a.SuppressionAttributes || {}).SuppressedReasons || [], list = [];
      if (on.length) for (let next; ;) {
        const r = await sesFor(via).send(new ListSuppressedDestinationsCommand({ PageSize: 1000, ...(had.since ? { StartDate: new Date(had.since - 86400000) } : {}), ...(next ? { NextToken: next } : {}) }));
        for (const x of r.SuppressedDestinationSummaries || []) list.push({ address: x.EmailAddress, why: x.Reason === 'COMPLAINT' ? 'reported' : 'bounced' });
        next = r.NextToken; if (!next || list.length >= 50000) break;
      }
      const n = await reach.returned(list);
      mailBack.set(via.conn.id, { on, since: on.length ? start : 0, at: start });
      if (n.bounced || n.reported) said.push(Sx('SayAddressesBouncedAndReportedAnEmailAsSpamNoth2te7', "@{}: {} addresses bounced and {} reported an email as spam: nothing more is sent to them", via.conn.handle, n.bounced, n.reported));
    } catch (e) {
      if (!/AccessDenied|not authorized/i.test(String(e && e.name) + ' ' + String(e && e.message))) throw e;
      if (!had.unread) console.log('[email] the key of @' + via.conn.handle + ' may not ask Amazon whose address bounced: it lacks ses:GetAccount or ses:ListSuppressedDestinations');
      mailBack.set(via.conn.id, { on: [], unread: true, since: 0, at: start });
    }
  }
  return said.length ? { said: said.join('; '), keep: true } : '';
}
// What a connection's own line in Connectors says of it, for whoever made the connection, and Amazon asked to keep that list
async function mailBackOf(me, handle, turnOn) {
  const { conn } = await pms.mine(me, handle), via = await awsOf(HOME.id), here = via && via.conn.id === conn.id ? via : null;
  if (!here) return { ok: true, none: true };
  if (turnOn) {
    const { PutAccountSuppressionAttributesCommand } = require('@aws-sdk/client-sesv2');
    try { await sesFor(here).send(new PutAccountSuppressionAttributesCommand({ SuppressedReasons: ['BOUNCE', 'COMPLAINT'] })); }
    catch (e) { throw new pub.Say(/AccessDenied|not authorized/i.test(String(e && e.name) + ' ' + String(e && e.message)) ? Sx('SayThisConnectionsKeyMayNotChangeThatAtAmazonIn3w6d', "This connection's key may not change that at Amazon. In the AWS Console, under IAM, give its user ses:PutAccountSuppressionAttributes, ses:GetAccount and ses:ListSuppressedDestinations, or turn the suppression list on in Amazon SES yourself") : Sx('SayAmazonDidNotTakeThat30dc', "Amazon did not take that: {}", String((e && e.name) || 'Error'))); }
    console.log('[email] member ' + me.id + ' had Amazon keep the addresses that bounce or report an email, for @' + conn.handle);
  }
  if (turnOn || !mailBack.has(conn.id)) await emailReturns().catch(e => console.error('[email] what came back was not read: ' + quiet(e)));
  const st = mailBack.get(conn.id) || {}, n = await reach.tally();
  return { ok: true, on: (st.on || []).length === 2, unread: !!st.unread, bounced: n.bounced.n, reported: n.reported.n };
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
// The connection a site's texts go out through, with the number they come from where it is known already, or null
const textsVia = async site => { const via = pool ? await uses.through('texts', site ? site.id : HOME.id).catch(() => null) : null; return via && via.conn ? { ...via, from: (textsFrom.get(via.conn.id) || {}).from || '' } : null; };
// A text of the site itself. `of` says what it is to whoever hears from Twilio whether it arrived (apps/3541686.messaging.js, became): a sign-in code, or an intent sent to a list and to whom
async function sendText(to, body, site, of = { code: 1 }) {
  const via = await textsVia(site);
  if (!via || !via.conn) throw new Error('no Twilio connection serves this site: connect one in Connectors and set the site to use it');
  if ((await pms.permOf(via.conn.id, 'PMSTexts')) !== 'write') throw new Error('the connection @' + via.conn.handle + ' has its Texts & Calls below Read and write, so nothing is sent through it');
  const client = await pms.clientFor(via.conn.id), from = await numberOf(via, client);
  if (!from) throw new Error('the account of the connection @' + via.conn.handle + ' has no number that can text');
  if (await messaging.heldBack(via.conn.id, from, to)) throw Object.assign(new Error('the phone answered STOP'), { silent: true });
  const callback = await messaging.fateAt(via.conn.id, of).catch(() => '');      // where Twilio says what became of it
  const sent = await client.send({ from, to, body, callback }).catch(e => { if (Number(e && e.code) === 21610) { e.silent = true; reach.textStop(via.conn.id, to).catch(() => {}); } throw e; });      // 21610: it answered STOP, and Twilio lets nothing through
  await reach.textStop(via.conn.id, to, false).catch(() => {});      // it went: a STOP noted before is over
  went('text', 'texts go out through the connection @' + via.conn.handle);
  return sent && sent.sid;
}
// Which of these names an entity goes by today that this reader may see: a page asks it of the handles it shows (page/handles.js), and an email of those it says
const goesBy = async (named, me) => (named.length ? (await mench.entities(q, { named, ...(opensAny(me) ? {} : { if: FILE_SEEN('u', me ? me.id : 0) }) }, 'lower(u.handle) AS h')).map(u => u.h) : []);
// Every email to a member but a sign-in code goes out here, and each can be stopped with one press. `kind`: which of @EmailsYouGet it is; `one`: who
// sends it, where that can be stopped by itself (apps/7817864.reach.js). It says at its foot how to stop it, and in its headers how a
// mail service's own Unsubscribe does. Gives '' when it was sent, else why it was not, in a word (reach.WHY): they keep no address,
// their notifications are off (snoozed or unsubscribed, in their profile), they stopped it, or their address bounced or reported us.
async function writeTo(id, { kind, one = '', subject, text, html = '', site = HOME }) {
  const no = await quietNow(Number(id)).catch(() => false) ? 'off' : await reach.held(Number(id), kind, one); if (no) return no;
  const all = (await contactsOf(EMAIL, Number(id))).map(siteKey.email).filter(Boolean); let to = '';
  for (const a of all) if (!(await reach.never(a))) { to = a; break; }      // the newest of theirs that takes mail
  if (!to) return all.length ? 'nomail' : 'noaddress';
  await mailOut(to, { subject, text, html, link: hostOf(site) + '/api/stop/' + await reach.token(Number(id), kind, one), site }, 'member ' + id + ' (' + kind + ')', Number(id));
  if (kind !== 'newsletters') await reach.wentOut(id, 'email', kind);      // (who got one of a list, its sending says: apps/7817951.js)
  return '';
}
// Every text to a member but a sign-in code goes out here. It is of a kind of email they get, and who stopped that kind gets no text of it either. `most`: how many of the kind one gets within a day. Gives '' when it
// was sent, else why it was not, in a word (reach.WHY)
async function textTo(id, { kind, words, site = HOME, most = 0 }) {
  const no = await quietNow(Number(id)).catch(() => false) ? 'off' : await reach.held(Number(id), kind); if (no) return no;
  const to = await contactOf(Number(id), PHONE).catch(() => ''); if (!to) return 'nophone'; if (most && await reach.wentToday(id, 'text', kind) >= most) return 'enough';
  if (DEV) { console.log('[dev] text for member ' + id + ': ' + words); return ''; }
  try { await sendText(to, words, site, {}); } catch (e) { if (e && e.silent) return 'stop'; throw e; }
  await reach.wentOut(id, 'text', kind); return '';
}
// ...with the way to stop it: `link`, under the words and in the headers. Where that opens a page that asks for the address (`asks`), no mail service is told that it can press it by itself. `who`: for the log of a copy, where nothing is sent
// (`reader`: the member it goes to. A handle in it that an entity goes by, and that they may see, leads there)
async function mailOut(to, { subject, text, html = '', link, asks = false, site = HOME }, who, reader = 0) {
  const said = mail.names(html || text), m = mail.stoppable({ ...mail.leads({ text, html }, new Set(said.length ? await goesBy(said, { id: reader }).catch(() => []) : []), hostOf(site || HOME)), link }); if (asks) m.headers.length = 1; if (DEV) return console.log('[dev] email for ' + who + ': ' + subject + '\n' + m.text);
  await sendEmail(to, subject, m.text, site || HOME, m.html, m.headers);
}
/* ---------- the site key, and a member's email and phone number (see sitekey.js) ---------- */
// Nothing on Mench is encrypted: a member's email and phone are written as they read, under @EmailAddress and @Phone,
// and the database is private to whoever runs it. The site key signs sessions and codes.
const crypto = require('crypto');
const siteKey = require('./sitekey');
let keyring = null;
// (a key is made only for a Mench with no member on it, a new Mench: where anyone has an email or a phone, a missing key
// is a lost one and is never replaced by a new one, see sitekey.js. MENCH_NEW_SITE_KEY=yes is for whoever means to.)
const newKeyAllowed = async () => process.env.MENCH_NEW_SITE_KEY === 'yes' || !(await mench.links(q, { entity_in: [EMAIL, PHONE], entity_out: mench.SOME, alone: true }, '1', '', 1)).length;
// The site key lives in the setting MENCH_SITE_KEY (sitekey.js)
async function keys() { return keyring || (keyring = await siteKey.open({ given: process.env.MENCH_SITE_KEY, mayMake: newKeyAllowed, temporary: process.env.MENCH_DEV === '1' && !process.env.RENDER, log: line => console.log('[keys] ' + line) })); }

/* ---------- limited intents: read only by who may read them ---------- */
// An intent that carries any of the limits (publish.js) is read by its author and the members it names, with ;@ (Includes
// Any) or _@ (Admin Entity, whatever its limits say), by their own entity, and by the members of the groups it names. Its words and the values on its
// links are on Mench as they read; the server gives them to those readers and to nobody else. Whoever may read
// private values sees that it is there, and who it names, but not what it says. Who is reading is known for the whole of a request (reader
// below), so every list that shows intents opens the ones this reader may read and no others.
const { AsyncLocalStorage } = require('async_hooks');
const reader = new AsyncLocalStorage(), readerNow = () => (reader.getStore() || {}).me || null;
// something was written: what its request had asked once, and whom its reader was found to stand with, are asked again from here on
function wrote() { kept.wrote(); const r = reader.getStore(); if (r && r.lists) r.lists.clear(); }
// Which of these intents carry a limit
async function limitedOf(ids) {
  const list = [...new Set((ids || []).filter(Boolean).map(String))];
  if (!list.length) return new Set();
  return new Set((await mench.intents(q, { id: list, if: `NOT (${OPEN.replace('$L', ':limits')})`, given: { limits: LIMITS } }, 'p.id')).map(r => String(r.id)));
}
// Which of these intents this member may open, by the intent's own links: the ones they wrote, and the ones that name them.
async function mayOpen(rows, me) {
  const out = new Set();
  if (!me || !rows.length) return out;
  for (const r of rows) if (Number(r.creator) === me.id) out.add(String(r.id));
  const ids = rows.filter(r => !out.has(String(r.id))).map(r => r.id);
  if (ids.length) for (const r of await mench.intents(q, { id: ids, if: GRANTED('p', ':me', me.id), given: { me: me.id } }, 'p.id')) out.add(String(r.id));
  return out;
}
const guestWords = require('./apps/3541686');                // (its pure part: what a text or a call says of how its guest is reached)
// The words of intents for this reader: { bodies: row id → text (null for a limited intent they may not open), limited, opened, quiet: the ones whose guest they are not told how to reach }
// Whoever may open any limited intent, and opens a page of the site, signed in there, opens it on it. Nothing else does that for them: not what is read for
// somebody handed in (`me`: an AI they ask, the text they would edit), nor a press, a key or a loop. No list goes and fetches what is not theirs.
async function readFor(rows, me) {
  const limited = await limitedOf(rows.map(r => r.id)), shut = rows.filter(r => limited.has(String(r.id))), bodies = new Map();
  const opened = me === undefined && (reader.getStore() || {}).all ? new Set(shut.map(r => String(r.id))) : await mayOpen(shut, me === undefined ? readerNow() : me);
  for (const r of rows) bodies.set(String(r.id), !limited.has(String(r.id)) || opened.has(String(r.id)) ? r.body : null);
  // what a connection brought in says how its guest is reached to whoever is told that alone (apps/3541686.js, hushed)
  const numbered = shut.filter(r => opened.has(String(r.id)) && guestWords.hushed(r.body) !== r.body), who = me === undefined ? readerNow() : me, quiet = new Set(), far = numbered.length && who && !(reader.getStore() || {}).all ? (await portfolio.valuesOf(who).catch(() => ({ far: [] }))).far : [];
  if (far.length) for (const l of await mench.links(q, { intent_in: numbered.map(r => r.id), entity_type: ID.INCLUDES_ANY, entity_in: far, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT intent_in')) { const id = String(l.intent_in); quiet.add(id); bodies.set(id, guestWords.hushed(bodies.get(id))); }
  return { bodies, limited, opened, quiet };
}
const bodiesFor = async (rows, me) => (await readFor(rows, me)).bodies;
// one intent's words for the server's own use on a reader's behalf (an AI asked by them, the editor of its author)
const bodyFor = async (row, me) => (await bodiesFor([row], me)).get(String(row.id));
pub.limitWith({ limits: LIMITS, reads: READABLE });

/* ---------- values no list shows ---------- */
// A link's value is shown by every list of links, except these: a member's email and phone (by their field), what a member keeps
// on their Follow of an app (its key), and the value of any field or type of link placed under @PrivateValues on Mench (a credential, a key,
// a draft), and every field and kind of the model a connection writes what it brings in by (apps/3900164.pmsmodel.js). The code
// that needs such a value reads it where it is; no list, page or download shows it.
const SECRET_FIELDS = new Set([EMAIL, PHONE, ID.OLD_TWILIO_TOKEN, ID.OLD_TWILIO_SID, ID.OLD_PAYPAL_SECRET, ID.OLD_PAYPAL_ID]);      // the contacts, and four fields that once held service secrets
const privateValues = { fields: new Set(), imported: new Set(), listed: new Set(), kinds: new Map(), things: new Set(), connections: new Set() };      // listed: what is placed under @PrivateValues itself (credentials, keys, drafts): never searched by anyone. things: the kinds that are things of a connection, such as a home
const privateFields = async () => Object.assign(privateValues, await made('the values no list shows', async () => {
  const id = await born.idOf(q, 'PrivateValues').catch(() => 0);
  let model = [], fields = [], kinds = new Map(), things = [], connections = [];
  try { const E = await pms.engine.ids(), { KINDS } = require('./apps/3900164.pmsmodel'); fields = [...E.field.values()].map(Number).filter(Boolean); kinds = new Map([...E.kind].map(([k, i]) => [Number(i), k]).filter(([i]) => i)); model = [...fields, ...kinds.keys()];
    things = [...kinds].filter(([, k]) => (KINDS[k] || {}).as === 'object').map(([i]) => i); if (E.connections) connections = (await mench.links(q, { entity_in: E.connections, entity_type: pub.INCLUDE, entity_out: mench.SOME, alone: true }, 'DISTINCT entity_out')).map(r => Number(r.entity_out)); } catch (e) { model = []; }
  const listed = id ? (await mench.links(q, { entity_in: id, entity_type: pub.INCLUDE, entity_out: mench.SOME, alone: true }, 'entity_out')).map(r => Number(r.entity_out)) : [];
  // the fields an operator added in a PMS (the entities a connection marks under @ListingCustomFields or @ReservationCustomFields):
  // what a connection brought in, as every other field of the model, though most of them stand under @PrivateValues with the
  // secrets
  let custom = [];
  // a listing's license (its numbers, the holder's email and phone), kept under @PrivateValues too: data about a listing, read
  // as what a connection brought in is, never a secret. And what somebody changed here of what it brought in (apps/3900164.changes.js)
  for (const h of ['LicenseLocalNumber', 'LicenseLocalExpires', 'LicenseFederalNumber', 'LicenseFederalExpires', 'LicenseEmail', 'LicensePhone', ...require('./apps/3900164.changes').LISTS]) { const i = await born.idOf(q, h).catch(() => 0); if (i) custom.push(Number(i)); }
  try { const E = await pms.engine.ids(), lists = ['ListingCustomFields', 'ReservationCustomFields'].map(k => Number(E.kind.get(k))).filter(Boolean);
    if (lists.length) custom.push(...(await mench.links(q, { entity_in: lists, entity_type: pub.INCLUDE, entity_out: mench.SOME, alone: true }, 'DISTINCT entity_out')).map(r => Number(r.entity_out))); } catch (e) { /* the model is not on Mench yet */ }
  // what a connection brought in (its data fields): private, but read by the members of the spaces it is shared with, and by
  // whoever wrote the link, so search finds it for them. Never a value listed under @PrivateValues, nor a contact or a secret field, nor an object's
  // identity (a blind key)
  return { fields: new Set([...listed, ...model, ...custom]), imported: new Set([...fields.filter(f => !listed.includes(f)), ...custom].filter(f => !SECRET_FIELDS.has(f))),
    kinds, things: new Set(things), connections: new Set(connections), listed: new Set(listed.filter(f => !custom.includes(f))) };
})).fields;
const { isMark, MARK } = require('./apps/3541686.marks');
// whether a link's value is kept out of lists (call privateFields() once before, in the same request): a Follow's, but where it only names what the
// Follow is for, what a private field says of somebody, and what is noted beside an intent on a private list (listed.js). A member's own mark on a conversation (done, starred,
// snoozed) is among them: whoever it is with is not told
const hiddenValue = r => !!r && ((Number(r.type) === social.TYPE.follow && !isRef(r.value)) || isMark(r.value) || SECRET_FIELDS.has(Number(r.entity_in)) || privateValues.fields.has(Number(r.entity_in)) || (Number(r.type) === LISTED && privateValues.fields.has(Number(r.entity_out))));
// The same in SQL, of the link `a`, once privateFields() was read: what no search through the values of a list may find (apps/3898679.listbar.js)
const HIDDEN_VALUE = (a = 'l') => { const own = `'{${[...SECRET_FIELDS, ...privateValues.fields]}}'::bigint[]`; return `((${a}.entity_type = ${Number(social.TYPE.follow)} AND coalesce(${a}.value, '') !~ '^@[0-9]+$') OR coalesce(${MARK(a + '.value')}, false) OR coalesce(${a}.entity_in, 0) = ANY(${own}) OR (${a}.entity_type = ${LISTED} AND coalesce(${a}.entity_out, 0) = ANY(${own})))`; };
// The fields placed under @PrivateValues themselves. What one says of somebody (their Default AI, what an email was stopped for, the rate they
// are paid) is no place they stand under: no list of what is above or under an entity shows it
const listedPrivate = async () => { await privateFields(); return privateValues.listed; };

// Whose email or phone it is, however it is typed ("The +1 or 1 country code should not be required, and the + sign ... should not be
// required"): both are kept in the one plain form sitekey.js gives them. The one who had it first, when several do
async function memberBy(run, field, text) {
  const plain = [EMAIL, PHONE].includes(Number(field)) && tidyContact(Number(field))(text); if (!plain) return null;
  const [r] = await mench.links(run, { with: { u: 'entity_out' }, entity_in: Number(field), value: plain, entity_out: mench.SOME, alone: true }, 'l.entity_out AS id', 'l.id', 1);
  return r ? Number(r.id) : null;
}
// a member's own values under one of the two fields, newest first
const contactsOf = async (field, id) => (await mench.links(q, { entity_in: field, entity_out: id, alone: true, value: mench.SOME }, 'value', 'id DESC', 4)).map(r => String(r.value));
const tidyContact = field => field === EMAIL ? siteKey.email : siteKey.phone;
const { exportData } = require('./apps/7663199.export')({ EMAIL, NOISE, PHONE, contactsOf, hiddenValue, limitedOf, lookup,
  named, privateFields, q, tidyContact });      // My Data: everything of a member, to take along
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
const sign = async text => crypto.createHmac('sha256', (await keys()).session).update(text).digest('base64url');
// Who may still be written to, and what became of what was sent (apps/7817864.reach.js)
const reach = require('./apps/7817864.reach')({ q, pool, keys, sitekey: siteKey, sign, born, home: HOME.id, menu: async () => { await legend(); return ((legendHeld.trees || {}).emailsyouget || { kids: [] }).kids; },
  memberBy: (field, text) => memberBy(q, field, text), as: (app, work) => asApp(app, work), log: line => console.log(line) });
const keptOut = require('./apps/7763693.shut')({ q, made, idsOf: born.idsOf });      // the addresses that are closed, and the robots kept out
const { websiteToken, websiteOf, website } = require('./apps/7763693.website')({ DEV, LEGEND, beat, pool, q, sign });      // Domains: a domain somebody connects by hand
// Who is signed in: the cookie of a sign-in, on one site, and signing out of that site everywhere (apps/4269.session.js)
const rights = require('./rights')({ q, admins: ADMINS, realPeople, lent: id => byLink.has(id) });      // who may take a key action of the site, as Mench says it
const byWhom = async () => [HOME.id, ...(await rights.who('MayChangeIntents'))], bosses = () => rights.who('MayRunEverySpace');      // whose intents the site works by (its rules, its skills, what an app with no code shows): its own, and those of whoever may change any intent
const byRules = async () => [...new Set([...(await byWhom()), ...(await rights.who('MayChangeRules'))])];      // ...and, of its rules and its skills alone, those of whoever was given these
// A rule or a skill the site works by is changed by whoever was given these as by whoever wrote it. (Whoever may change any intent is asked nothing here)
const changesRules = async (run, me, p) => !may(me, 'MayChangeIntents') && may(me, 'MayChangeRules') && skills.ofTheSite(run, p);
pub.editWith({ takes: async (run, p) => (await skills.ofTheSite(run, p).catch(() => false) ? ['MayChangeRules', 'MayChangeIntents'] : ['MayChangeIntents']) });      // (what somebody lacks who may not change an intent: rights.js, shut)
// ...and whom everything else is open to (apps/10957.js): what each address does (DOORS) and gives (READS), and the app it is the doing of
const whoMay = require('./apps/10957'), openTo = whoMay({ q, pool, home: () => HOME.id, admins: ADMINS, Say: pub.Say, Refuse: pub.Refuse, appOf: at => appAt(at), log: line => console.log('[rights] ' + line),
  things: () => [...[...DOORS].map(([at, d]) => ({ kind: 'Do', at, most: d.who })), ...[...READS].map(([at, r]) => ({ kind: 'See', at, most: r.who === 'known' ? 'member' : r.who })),
    ...[...saidApps.now().keys()].flatMap(b => [{ kind: 'Do', at: 'app/' + b, most: DOORS.get('app').who }, { kind: 'See', at: 'app/' + b, most: READS.get('app').who }])] });      // (each app whose page is said on Mench, by its own name)
const session = require('./apps/4269.session')({ admins: ADMINS, given: rights.of, kept, pool, q, sign, letIn: async (id, begun) => await byLink.stands(id, begun) && demo.lets(id) });
const quiet = e => ((e && e.name ? e.name + ': ' : '') + String((e && e.message) || e)).replace(/\S+@\S+/g, '[address]').replace(/\+?\d[\d\s().-]{6,}\d/g, '[number]').slice(0, 240);
Object.assign(api, require('./apps/33292')({ LEGEND, asWord, legend, q, typesNow, under }));      // Stats
const { drafts, draftSave, draftUnread } = require('./apps/44403.drafts')({ pool, q, quiet });      // New: what a member began to write

/* ---------- a new member ---------- */
// What the earlier platform wrote when someone joined, written the same way: the entity, with a picture drawn from
// Mench's own @AnimalIcons and a handle made from the name; the address they proved, under @EmailAddress or
// @Phone; their place under @ActiveMembers; and their place under the site they joined on. The entity is created by @Guest,
// as before, and the links are the member's own.
// A member's notifications are in one of the states Mench lists under @NotificationLevel: @ActiveMembers, where every
// member starts, or one they chose in their profile (email only, snoozed for some months, unsubscribed until they sign in
// again). So a member is an entity placed under any of them, not only under @ActiveMembers.
const SNOOZE = require('./numbers').choices('NotificationLevel'), snoozes = () => new Map(SNOOZE().map(x => [x.id, x.n]));      // the months each snooze lasts, by the entity of it
const members = async () => [ACTIVE, ...(pool ? await under(NOTIFY).catch(() => []) : []).map(x => x.id).filter(id => id !== ACTIVE)];
// Spaces: who is in one, and what that opens (spaces.js), told where to ask
spaces.use({ q: (sql, args) => q(sql, args), idsOf: born.idsOf, admins: ADMINS, bosses, holders: async act => [...await rights.who(act), ...(await rights.everyone(act) ? [0] : [])], local: (...a) => rights.local(...a), members: () => members(), domains: T.domains, pulse: () => pulse(), keep: kept, here: () => (reader.getStore() || {}).lists });      // (lists: what the readers of one request are in, spaces.js ready)
const isMember = async id => (await mench.links(q, { entity_type: pub.INCLUDE, entity_in: await members(), entity_out: Number(id), alone: true }, '1', '', 1)).length > 0;      // has this entity an account?
// Whether a member has asked not to be written to just now: snoozed, and the months are not over, or unsubscribed.
async function quietNow(id) {
  const months = snoozes();
  const rows = await mench.links(q, { entity_out: id, entity_in: [...months.keys(), UNTIL_BACK], entity_type: pub.INCLUDE, alone: true }, 'l.entity_in AS level, (SELECT c.time FROM mench.interactions c WHERE c.id = l.id) AS time');
  return rows.some(r => Number(r.level) === UNTIL_BACK || Date.now() - new Date(r.time).getTime() < (months.get(Number(r.level)) || 0) * 30.44 * 86400000);
}
const oneLine = (text, max) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
async function freeHandle(run, wanted) {                   // made from the name; the handle itself if nobody has it, otherwise with the next number, as before
  let base = String(wanted).normalize('NFKD').replace(/[^A-Za-z0-9]/g, '').slice(0, 50);
  if (!/[A-Za-z]/.test(base)) base = (Sx('SayEntity', "{Entity}").replace(/[^A-Za-z0-9]/g, '') || 'Entity') + base;       // a handle needs a letter
  const taken = new Set((await mench.entities(run, { if: `(lower(handle) = lower(:base) OR lower(handle) ~ ('^' || lower(:base) || '[0-9]{1,5}$'))`, given: { base } }, 'lower(handle) AS h')).map(r => r.h));
  let name = base, n = 0;
  while (taken.has(name.toLowerCase())) name = base + (++n);
  return name;
}
// Managing entities, intents and links by hand (apps/31912.js). The entities this code finds by id are kept from being removed there.
const HELD = new Set(ID.all);
const fonts = fontsOf({ q });      // what each font and size draws, and what a member or a site chose
const fontFiles = require('./apps/42582.fontfiles')({ offered: async () => { const all = await fonts.catalog(); return [...all.head, ...all.body].map(f => f.href).filter(Boolean); }, log: line => console.error('[fonts] ' + line) });      // the fonts themselves, sent from here
const iconFiles = require('./apps/3898679.iconfiles')({ log: line => console.error('[icons] ' + line) });      // and the icons
const homePage = require('./apps/14565')({ q, title: pub.TITLE_PLAIN('p.body'), open: OPEN.replace('$L', ':limits'), limits: LIMITS, esc: s => esc(s) });      // what stands under the left menu of Mench's own home page
const covers = require('./apps/14565.covers')({ q, pool, walk: (site, tag) => api.discover(site, tag, null), look: (site, me, typed) => listBar.look(me, { of: '@' + site.handle, list: ID.VIEWS, type: ID.PIN, q: typed }), reads: OPEN.replace('$L', ':limits'), limits: LIMITS, home: () => HOME.id, named: async h => { const s = (await loadSites()).find(x => String(x.handle).toLowerCase() === h); return s ? siteBy(s.id) : null; }, Say: pub.Say, log: line => console.log('[home] ' + line),
  cards: ids => reader.run({ me: null }, async () => present(await mench.intents(q, { id: ids, if: OPEN.replace('$L', ':limits'), given: { limits: LIMITS } }, CARD))) });      // the trees a site opens on, as covers
const discoveryApps = require('./apps/7989085')({ q, closed: b => !!appShut(null, b) });      // which app a tree opens in, as a member or a site chose
// Unique per Entity: the fields that follow @UniquePerEntity hold values no two entities share (apps/7660794.js)
const uniq = require('./apps/7660794')({ q, born });
const uniqueOr = (run, field, entity, value) => uniq.refuse(run, field, entity, value);
const profiles = require('./apps/42145')({ q, pub, under, unique: uniqueOr, contact: [EMAIL, PHONE], kept: [ID.OLD_TWILIO_TOKEN, ID.OLD_TWILIO_SID, ID.OLD_PAYPAL_SECRET, ID.OLD_PAYPAL_ID],
  reveal: async (id, field) => [...new Set((await contactsOf(field, id)).map(tidyContact(field)).filter(Boolean))],
  open: (me, id, links) => pms.profileOf(me, id, links), change: (run, site, me, u, list) => pms.record(run, site, me, Number(u.id), list), fixed: (me, u) => spacesApp.fixed(me, u), holds: (me, u) => spacesApp.unsaid(me, u),
  wrong: async (field, value, name, u) => field === Number(await born.idOf(q, harness.BORN.quiet)) ? harness.quietWrong(value, name) : u ? spacesApp.wrong(u, field) : '',      // a value its field cannot be read by, beyond its type, or what this entity cannot say now
  // a site's left menu, in its profile: whether the reader may change it, and what it holds. It is changed in the Left Menu window (apps/3904759.js), not here
  // and the menu every page of an entity, or of an intent, has where nobody chose one for it, in the profile of @Entities and of @Intents (apps/31916.js)
  menus: [{ type: () => born.idOf(q, 'DataMenuApps'), of: (run, me, u) => siteMenuSaid(me, u) }, { type: () => born.idOf(q, 'DataPageMenu'), of: (run, me, u) => pageMenu.said(me, u) }, { type: () => born.idOf(q, 'DataAppMenu'), of: (run, me, u) => pageMenu.saidOfPhone(me, u) }] });      // dynamic profiles: the fields Mench asks of an entity (a member's contact and the old service secrets are shown, never changed)
// Who changes an entity, besides the entity itself and whoever may change any: whoever made it, for as long as it does nothing by itself (somebody who has signed in
// since changes their own name), and whoever runs the space it is
const changesEntity = async (me, u) => (await ai.agents.crew.makes(me, u.id)) || (Number(u.creator) === Number(me.id) && !(await mench.interactions(q, { entity_creator: u.id, id: { not: u.id } }, '1', '', 1)).length) || spacesApp.runsSpace(me, u);
const manage = require('./apps/31912')({ powered: rights.kept, gives: async (run, me, power, whom, by) => (await rights.mayGive(me, power)) && (by ? by === me.id : (await isMember(whom)) && (await realPeople([whom])).human.has(whom)),      // (a superpower, to a member: rights.js)
  leftMenus: { entities: run => leftmenu.entities(run), copy: (run, o) => leftmenu.copy(run, { ...o, freeHandle }) },      // the entities that keep a left menu, and a copied site's own
  idsOf: born.idsOf, pool, q, pub, limits: LIMITS, hidden: async l => { await privateFields(); return hiddenValue(l); }, limited: async id => id !== null && id !== undefined && (await limitedOf([id])).has(String(id)), under, legend, freeHandle, holds: id => HELD.has(id), owns: changesEntity, names: (me, u) => spacesApp.changes(me, u), after: (...a) => sets.after(...a), profiles, unique: uniqueOr,
  sourceOf: async id => { const [p] = await mench.intents(q, { id }, 'id, body, entity_creator AS creator'); if (!p) return ''; const text = await bodyFor(p, readerNow()); return text === null ? '' : named(text, await lookup([text])).replace(/^\n+/, ''); } });
const social = require('./apps/3453406')({ powered: rights.held, asks: async id => ((await rights.powers()).some(p => p.id === Number(id) && p.born !== require('./rights').IDEATION) ? Number(id) : 0), ways: rights.ways, pool, q, pub, LIMITS, OPEN, GRANTED, FILE_SEEN, noise });      // like, save, follow, subscribe, mute, block, report
Object.assign(api, require('./apps/3445693')({ INTERACTION_FIELD, LEGEND, LIMITS, SECRET_FIELDS, api, beat, hiddenValue,
  legend, limitedOf, loadSites, lookup, pool, privateFields, q, quiet, readable, slowPool, social, typesNow, under }));      // History: Mench, one interaction after another
const { trending, ...feedApp } = require('./apps/3897349')({ CARD, HOME, LIMITS, OPEN, T, TITLE, legend, present, q, social, covers, people: ids => accounts(ids),
  under }); Object.assign(api, feedApp);      // Feed
const { loginAsList, loginAs, backOf, loginAsBack } = require('./apps/27238')({ ADMINS, EMAIL, PHONE, can: rights.can, given: rights.given, holds, kept, ownContact,
  pool, q, quiet, session, sign, social });      // Login As
const byLink = require('./apps/27238.link')({ admins: ADMINS, pool, q, session, sign, freeHandle, moved: () => { beat.at = 0; }, log: line => console.log(line) });      // a made-up account that a link opens, until a day
const demo = require('./apps/7970506.demo')({ pool, q, pub, session, sign, freeHandle, site: id => siteBy(id), as: (...a) => inNameOf(...a), member: id => wholeMember({ id }), act: (...a) => spacesApp.act(...a), connect: (...a) => pms.connect(...a), permit: (...a) => pms.permit(...a), pms: async (site, me) => { const s = await pms.state(site, me, (await namesNow('Guesty')).guesty); return { kinds: (s.pmss[0] || {}).kinds || [], connections: s.connections || [] }; }, homes: async (site, me) => (await portfolio.listings(me)).listings || [], genie: (...a) => portfolio.setGenie(...a), cleanings: (site, me) => checkout.sync(site, me), tasks: async (site, me) => (await tasks.list(site, me)).tasks || [], finish: (site, me, task) => tasks.settle({ ...me, site: site.id }, { task, state: 'Finished' }), take: (site, me, task) => tasks.assign(site, me, { task, take: true }), reviews: async (site, me) => ((await inbox.list(site, me, { state: 'pending' })).threads || []).filter(t => t.last && t.last.act && t.last.act.kind === 'review').map(t => ({ tag: t.tag, at: Date.parse(t.time) })), read: (site, me, threads) => inbox.mark(site, me, { threads, done: true }), log: line => console.log(line) });      // Genie in homes that are made up: /demo
const signedOut = async req => (pool && /mench_own=/.test(req.headers.cookie || '') && await demo.leaves(req)) || session.out;      // (out of the demo somebody is themselves again)
const firstHere = require('./apps/5705313.first')({ q, home: HOME.id, active: ACTIVE, admins: () => adminsOnMench(), server: () => process.env.RENDER_EXTERNAL_HOSTNAME || '', log: line => console.log(line) });      // a new Mench, and whoever joins it first
const signInWith = other => require('./apps/4269')({ ACTIVE, ADMINS, ANIMALS, DEV, EMAIL, GUEST, HOME, LEGEND,
  PHONE, UNTIL_BACK, ENTITY_KIND, beat, contactOf, findMember, freeHandle, adminsOnMench, legend, memberBy, members, oneLine,
  pool, q, quiet, reach, sendEmail, sendText, session, sign, social, textsVia, first: firstHere, ...other });      // Login / Register. (other: what a trial of it is handed instead, apps/3904955.journeys.js)
const { loginStart, loginVerify, signup, account, newcomer, leaveEverywhere, opensOn: opensAfter } = signInWith({});
const commandRules = require('./apps/7661794');      // AI commands: what an intent references beside its AI to say how it is answered
const { CHOICE, ANSWERS } = require('./readers'), readers = require('./readers')({ q, pub, LIMITS, OPEN, GRANTED, KEPT_OUT, realPeople, openers: () => rights.who('MayOpenLimitedIntents'), opens: me => rights.asks(me, 'MayOpenLimitedIntents') });      // who reads a reply: whoever may read the intent it answers, until its writer says otherwise
pub.editWith({ within: readers.within });                     // and who reads what is written inside an intent: the choices of a question, and the intent a new #hashtag starts
const inside = require('./apps/7766231')({ q, pub, legend, idsOf: born.idsOf, T, LIMITS, OPEN, CARD, present, readFor, kinds: () => kindReader(), reader: readerNow });      // which of the intents an intent leads on to show with it, and how open
const keeps = require('./apps/5736774.keeps')({ q, pool, idsOf: born.idsOf, tidy: v => siteKey.phone(v) || '', own: id => contactOf(id, PHONE), emoji, Say: pub.Say, Refuse: pub.Refuse });      // what a member keeps for themselves, on every device
const newIntent = require('./apps/44403')({ q, pool, idsOf: born.idsOf, REMOVAL: pub.REMOVAL, Say: pub.Say, Refuse: pub.Refuse });      // New: who read a member's last new intent, where their next one starts
// PMS Importer: a member's connections to the property management systems they use (apps/3900164.js), and the one it speaks to so far (apps/43017.js)
const standIn = name => process.env.RENDER ? undefined : process.env[name] || undefined;      // a test points Guesty's addresses at a stand-in; on Render they are never anything but Guesty's own
const hostOf = site => 'https://' + (/\./.test(String(site && site.host || '')) ? site.host : HOME.host);
// Somebody connects an app before anybody else had (apps/3900164.builds.js): whoever may approve connectors is told at once, by email and by text, and each who waited for it what came of it. No key is in it, and
// nothing an app answered but why it did not work
const connectorTell = {
  asked: r => (r.who ? Sx('SayAskedForAndItIsBeingBuilt53ni', "@{} asked for {}, and it is being built", r.by.handle, r.app.name) : Sx('SayAskedForAndNobodyCanBuildItYet3323', "@{} asked for {}, and nobody can build it yet", r.by.handle, r.app.name)),
  at: async (site, handle) => hostOf(site) + (await pathOf('apps').catch(() => '/apps')) + '/@' + handle,
  async requested(site, r) {
    const { who } = r, app = r.app.name, lines = [Sx('SayAskedToConnectAsItHasNoConnectorYet3alr', "@{} asked to connect {}, as @{}. It has no {connector} yet.", r.by.handle, app, r.connection),
      !who ? Sx('SayItWaitsHasConnectedNoAIModelThatLooksThingsU74go', "It waits: @{} has connected no {AI model} that looks things up, and Claude Code is not connected. Connect Claude Code once, and this one and every later one is built by itself: {}", r.by.handle, await connectorTell.at(site, 'ClaudeCode'))
        : who.code ? Sx('SayClaudeCodeIsWorkingOutHowItIsAskedThroughThe2jy0', "Claude Code is working out how it is asked, through the {connection} to it on this {site}.") : Sx('SayIsWorkingOutHowItIsAskedOnTheKeyOfForDollars8n2m', "{} is working out how it is asked, on the key of @{}, for {} dollars at the most.", who.name, who.by || r.by.handle, who.most),
      ...(who ? [Sx('SayOnceItWorksIsConnectedByItselfAndWhatHoldsIs9fz5', "Once it works, @{} is connected by itself, and what {} holds is kept on {Mench} from then on. There is nothing you have to do.", r.by.handle, app)] : []), '',
      ...(r.app.about ? [Sx('SayWhatIs5ie6', "What {} is: {}", app, r.app.about)] : []), ...(r.need ? [Sx('SayWhatTheyNeed9vbd', "What they need: {}", r.need)] : []), '', Sx('SayHowItStands1dtg', "How it stands: {}", await connectorTell.at(site, r.app.handle))];
    for (const id of await rights.who('MayApproveConnectors')) try { const no = await writeTo(id, { kind: 'requests', subject: connectorTell.asked(r), text: lines.join('\n'), site }); if (no) console.log('[pms] member ' + id + ' was not emailed that @' + r.app.handle + ' was asked for: ' + reach.WHY[no]); } catch (e) { console.error('[pms] member ' + id + ' was not emailed that @' + r.app.handle + ' was asked for: ' + quiet(e)); }
  },
  async texted(site, r) {
    const words = connectorTell.asked(r) + '. ' + await connectorTell.at(site, r.app.handle);
    for (const id of await rights.who('MayApproveConnectors')) try { await textTo(id, { kind: 'requests', words, site }); } catch (e) { console.error('[pms] member ' + id + ' was not texted that @' + r.app.handle + ' was asked for: ' + quiet(e)); }
  },
  async built(site, b) {
    const origin = hostOf(site), at = origin + (await pathOf('apps').catch(() => '/apps')) + '/@' + b.app.handle, app = b.app.name, told = new Set();
    for (const c of b.conns || []) {
      const id = Number(c.creator || c.id), as = c.connection || c.handle, key = id + ':' + (c.how || ''); if (!id || told.has(key)) continue; told.add(key);
      const why = String(c.why || b.why || '').trim(), how = b.how === 'built' ? c.how : b.how;
      const [subject, ...lines] = how === 'connected' ? [Sx('SayIsConnected6l97', "{} is connected", app), b.lists === 0 ? Sx('SayIsConnectedAsAnAIModelYouAskInAnIntentThatNa0wrp', "{} is connected, as @{}. {An AI model} you ask in {an intent} that names it looks things up there.", app, as) : Sx('SayIsConnectedAsWhatItHoldsIsBeingBroughtInNowA9coq', "{} is connected, as @{}. What it holds is being brought in now, and stays up to date by itself.", app, as)]
        : how === 'signin' ? [Sx('SaySignInAtToFinish6jsn', "Sign in at {} to finish", app), Sx('SayIsReadyOpenItAndPressSignInOnYourConnection38qj', "{} is ready. Open it, and press Sign in on your {connection} @{}.", app, as)]
        : how === 'failed' ? [Sx('SayCouldNotBeConnected96r8', "{} could not be connected", app), why, Sx('SayOpenItToTryAgainOrToTakeYourConnectionAway6dae', "Open it to try again, or to take your {connection} @{} away.", as)]
        : [Sx('SayNeedsOneMoreThingFromYou6kdt', "{} needs one more thing from you", app), why, Sx('SayOpenItAndTypeItThereYourConnectionIs7sfl', "Open it and type it there. Your {connection} is @{}.", as)];
      try { await writeTo(id, { kind: 'requests', subject, text: [...lines.filter(Boolean), '', at].join('\n'), site }); } catch (e) { console.error('[pms] member ' + id + ' was not told how @' + b.app.handle + ' stands: ' + quiet(e)); }
    }
  } };
// a site by its entity's id, as Mench names it, with the address it answers at: which site a connection belongs to, and where the people of a space log in
const siteOf = async id => { const s = (await loadSites()).find(x => Number(x.id) === Number(id)); return s ? { id: Number(s.id), handle: s.handle, name: s.name || s.handle, cover: s.cover || '', host: hostsOf(s)[0] || '' } : Number(id) === HOME.id ? { id: HOME.id, handle: HOME.handle, name: HOME.name, cover: '', host: HOME.host } : null; };
const mcpServer = require('./apps/5707023')({ standIn: standIn('PMS_BASE_MCP') || '', log: m => console.log(m) });
const pms = require('./apps/3900164')({ errands: { create: (site, me, body, form) => tasks.create(site, me, body, form), finish: (site, me, tag, text) => tasks.settle({ ...me, site: site.id }, { task: tag, state: 'Finished', text }), as: work => inNameOf(HOME.id, HOME.id, work), stand: async id => ((await tasks.states([id])).get(id) || { state: 'Cancelled' }).state,
    whom: async ids => (ids.length ? await mench.entities(q, { id: ids }, 'handle', 'id') : []).map(u => u.handle) }, letsIn: (...a) => appServers.heard(...a), everyone: rights.everyone, claims, pool, q, pub, spaceOrder: me => spacesApp.order(me), sitekey: siteKey, keys, freeHandle, asks: rights.asks, who: rights.who, limits: LIMITS, task: (site, me, body, form) => tasks.create(site, me, body, form), reads: { who: (me, how) => ai.lookerOf(me, how), write: (me, x) => ai.lookedUp(HOME, me, x), others: born => ai.featureOnFor(born) }, settled: (site, me, tag) => tasks.setState(site, me, { task: tag, state: 'Finished' }), tell: { requested: (site, request) => sets.after('WhenAConnectorIsRequested', { site, request }), built: built => sets.after('WhenAConnectorIsBuilt', { site: HOME, built }), read: (site, me, born) => { if (born.has('PMSTransactions')) sets.after('WhenTransactionsAreRead', { site, me }); } }, told: (conn, x) => asApp('PayPalInvoice', () => invoices.changed(conn, x.invoice)), log: m => console.log(m), moved: () => { beat.at = 0; }, home: HOME.id, hookBase: Sx.late(() => standIn('PMS_HOOK_BASE') || 'https://' + homeAddress()), saidBase: standIn('PMS_BASE_SAID') || '', repo: process.env.RENDER_GIT_REPO_SLUG || 'askmench/webapp', syncs: standIn('PMS_SYNC') !== 'off', every: Number(standIn('PMS_SCHEDULE_MS')) || undefined, speed: Number(standIn('PMS_SCHEDULE_SPEED')) || undefined,
  siteOf, lends: siteId => uses.lends(siteId), keeps: id => ai.agents.paidInto(id),
  madeUp: id => demo.is(id),
  adapters: [require('./apps/43017')({ fetch: (...a) => demo.fetch(...a), base: standIn('PMS_BASE_GUESTY'), tokenUrl: standIn('PMS_TOKEN_GUESTY'), perMinute: Number(standIn('PMS_PER_MINUTE')) || undefined, note: m => console.log(m) }),
    // a pricing tool: it is read onto the listings a PMS brought in, and makes none of its own (apps/3904545.js) a mailbox of a
    // company's own Google Workspace: read as threads, an intent an email (apps/3904529.js)
    require('./apps/3904529')({ base: standIn('PMS_BASE_GMAIL'), tokenUrl: standIn('PMS_TOKEN_GMAIL'), authUrl: standIn('PMS_AUTH_GMAIL') }),
    // a Google Calendar: its events are intents kept to the connection, shown in Calendar, and changed from there (apps/5711512.js, apps/44349.events.js)
    require('./apps/5711512')({ base: standIn('PMS_BASE_GCAL'), tokenUrl: standIn('PMS_TOKEN_GMAIL'), authUrl: standIn('PMS_AUTH_GMAIL') }),
    // where bank transactions come from, for Payout Monitor: a spreadsheet at Google Drive, which holds a folder for Knowledge too, and a bank through Plaid (apps/20144.js, apps/7930792.js)
    require('./apps/20144')({ base: standIn('PMS_BASE_GSHEETS'), files: standIn('PMS_BASE_GDRIVE'), tokenUrl: standIn('PMS_TOKEN_GMAIL'), authUrl: standIn('PMS_AUTH_GMAIL') }), require('./apps/7930792')({ base: standIn('PMS_BASE_PLAID') }), require('./apps/7930782.file').adapter(),      // (and the files somebody drops in)
    require('./apps/3904545'),
    // a letter, printed and mailed once its member read it (apps/7994493.js)
    require('./apps/7994493'),
    // where a team talks: what waits for a yes is asked there (apps/20307.js)
    require('./apps/20307'),
    // messaging apps: the numbers of a phone account and what is said through them, and a business's number on WhatsApp
    // (apps/42935.js, apps/20382.js)
    require('./apps/42935')({ base: standIn('PMS_BASE_TWILIO') }), require('./apps/20382')({ base: standIn('PMS_BASE_WHATSAPP') }),
    // DevOps apps and coding apps: the services of a hosting account and the repositories of a code account, which an AI app a
    // member asks reads and proposes changes through (apps/5700030.js, apps/3303.js) a payment account: what Genie Billing
    // charges its clients through (apps/20326.js, apps/5733853.js)
    require('./apps/20326'),
    // the accounts a site's own email, files and payments go through (apps/19997.js, apps/6290.js)
    require('./apps/19997')({ endpoint: standIn('PMS_BASE_AWS') ? () => standIn('PMS_BASE_AWS') : undefined }), require('./apps/6290')({ base: standIn('PMS_BASE_PAYPAL'), sandbox: standIn('PMS_BASE_PAYPAL_SANDBOX') }),
    require('./apps/7964246')({ base: standIn('PMS_BASE_SAID') }),      // Claude Code, which writes down how an app is asked that somebody connects first (apps/7964246.js, apps/3900164.builds.js)
    require('./apps/5700030'), require('./apps/3303'),
    // AI tool apps: any MCP server a member connects by its address. Its tools are what an AI app a member asks calls through the
    // connection (apps/5707023.js)
    mcpServer,
    // and any A2A agent a member connects by its address: an intent that names the connection is sent to it, and its answer is an
    // intent (apps/5707369.js, apps/5707369.a2aout.js)
    require('./apps/5707369')({ standIn: standIn('PMS_BASE_A2A') || '', log: m => console.log(m) })] });
// the apps that have a server of their own for AI models, and how a member gets in (apps/5707023.servers.js)
const appServers = require('./apps/5707023.servers')({ q, adapter: mcpServer, write: fn => together(pool, fn), home: () => HOME.id, listOf: () => born.idOf(q, 'AppServers'), moved: () => { beat.at = 0; }, log: m => console.log(m) });
// Spaces (apps/5734145.js): the spaces a member opens, and everything that is changed about one
const spacesApp = require('./apps/5734145')({ tell: (id, what) => phone.tell(id, what), pool, q, pub, profiles: () => profiles, Refuse: pub.Refuse, idsOf: born.idsOf, freeHandle, bosses, openers: () => rights.who('MayOpenLimitedIntents'), isMember, connections: me => pms.readable(me), staff: (me, ids) => payroll.staffIn(me, ids), paying: ids => payroll.paying(ids), login: () => ({ newcomer, account }), lead: { whom: (...a) => leads.whom(...a), joined: (...a) => leads.joined(...a) }, siteOf,
  begins: site => site.homeKind === 'genie', moved: () => { beat.at = 0; }, home: HOME.id, log: m => console.log(m) });
// The connection a site uses (apps/3900164.siteuses.js): a site's own texts, email and files go through a connection an
// administrator made in Connectors, which the site follows on Mench. See the senders (sendEmail, sendText) and the file
// store (readFileStore).
const uses = require('./apps/3900164.siteuses')({ q, pool, pub, pms, asks: rights.asks, who: () => rights.who('MayChooseSiteConnections'), home: HOME.id, moved: () => { beat.at = 0; }, fresh: () => { beat.at = 0; return fresh(); }, log: m => console.log(m) });
// Assigning a connection to the home space says that the whole platform uses it. So when an administrator assigns a Twilio,
// Amazon Web Services or PayPal connection to @MENCH (apps/3900164.js tells), the home site is set to use it by the rule above;
// taken out of @MENCH, that is taken back. One the home site already uses is left as it is, with the number its texts go out
// from. Assigning to any other space changes nothing here.
// Invoices from a walk (apps/43758.js). The PayPal account a site's invoices go out through: a PayPal connection an
// administrator made and assigned to the site's own space ("any project that's assigned to that connection can use" it), the
// newest of them; failing that, the one the site uses by the rule above, which is the home site's where the site follows none.
async function paypalFor(site) {
  const all = await uses.appOf('payments').then(app => uses.offered(app)).catch(() => []);
  const own = all.filter(c => (c.spaces || []).includes(Number(site.id)) || Number(c.company) === Number(site.id)).sort((a, b) => b.id - a.id)[0];
  // A domain's PayPal is its own: "the PayPal connection must be explicitly set to a website, and it does not work like
  // other connectors that, when applied to Mench, apply globally. Because every domain has its own PayPal connection that
  // they need to set up ... make sure that that connection is set to that specific project, which would be the domain."
  // So there is no falling back to the home site's connection: a domain with none of its own has none, its PayPal forms
  // are not offered, and an invoice part walked there is held back and says so.
  if (own) return own;
  // (a site that was itself set to use a PayPal connection has that one: set for the site, never the home site's by default)
  const via = await uses.through('payments', site.id).catch(() => null);
  return via && via.own && via.conn ? via.conn : null;
}
// Whether this domain has a PayPal connection of its own, which is what offers the PayPal forms there
const PAYPAL_FORMS = [ID.TICKET, ID.INVOICE];      // @Ticket ("PayPal Pay") and @PayPalInvoice
const paypalOn = async site => !!site && made('whether site ' + Number(site.id) + ' has a PayPal connection', async () => !!(await paypalFor(site).catch(() => null)));
// a new intent that references a PayPal form on a domain that has no PayPal connection of its own: said, and not published
async function paypalRefused(site, text) {
  if (await paypalOn(site)) return '';
  const names = (await mench.entities(q, { id: PAYPAL_FORMS }, 'handle')).map(r => r.handle);
  if (!names.some(h => new RegExp('(^|[^A-Za-z0-9_@])@' + h + '(?![A-Za-z0-9_])', 'i').test(String(text || '')))) return '';
  return noPayPal(site);
}
const noPayPal = site => Sx('SayThePayPalFormsNeedAPayPalConnectionOfThisDom2lu1', "The {PayPal} forms need {a PayPal} connection of this {domain}'s own. Connect {PayPal} and assign it to {} on the {Spaces} page first", site.host || site.name || '');
const invoices = require('./apps/43758')({ q, pool, bills: () => rights.who('MayManageBilling'), connFor: paypalFor, clientFor: id => pms.clientFor(id), emailOf: id => contactOf(Number(id), EMAIL), claim: claims, log: m => console.log(m) });
/* In the home site's space a connection is read by the people of that space, as in any other. That every site uses it too is said by itself, in a step that says what follows (`pms/serve`): here only
   what it could be used for is given, where it is not yet. Taken out of that space, its use ends. A site's payments go through a connection of its own space (paypalFor), so that is never asked */
pms.onHome(async (me, conn, on) => {
  const app = conn && conn.pms && conn.pms.adapter ? conn.pms.adapter.born : '', what = (await uses.byApp()).get(app);
  if (!what) return on ? '' : false;
  const now = await uses.of(app, HOME.id).catch(() => null), using = !!(now && now.own && now.conn && now.conn.id === conn.id);
  if (on === false && using) await uses.set(HOME, me, { connection: conn.handle, on });
  return on === undefined ? using : on && !using && what[0] !== 'payments' ? what[0] : '';
});
// Where files are kept: the bucket of the AWS connection the home site uses, read at the start, whenever an entity or a link between two changes (follow), and
// every minute. apps/12524.js asks for it each time it keeps or reads a file.
let fileStore = null, fileStoreIs = null;
async function readFileStore(why) {
  const via = await awsOf(HOME.id, 'files').catch(() => null);
  const next = via && via.bucket ? { bucket: via.bucket, region: via.region, credentials: via.credentials, via: via.conn.handle } : null;
  const is = next ? next.via + '\n' + next.bucket + '\n' + next.region + '\n' + next.credentials.accessKeyId : '';
  fileStore = next;
  if (fileStoreIs !== null && is !== fileStoreIs) { console.log('[media] ' + why + ': files are kept ' + (next ? 'through the connection @' + next.via + ' now' : 'nowhere now: no connection with a bucket serves the site, so uploads are off')); media.check().catch(e => console.error('[media] the check did not run: ' + e.message)); }
  fileStoreIs = is;
}
// the site as a page is told it: with what a connection of its own, or the home site's, lets an intent hold (paypal: this domain has a PayPal connection of its own, so its PayPal forms are offered), and the app it opens as somebody signs in (opens)
const siteSaid = async site => ({ ...site, discovers: await discoveryApps.on(site.id, HOME.id).catch(() => ''), opens: await opensAfter(site).then(b => (b && !appShut(null, b) ? b : ''), () => ''), paypal: await paypalOn(site).catch(() => false) });
// What a member connected, as the page of an app and the list of every connection draw it; `only`: to one app alone
const connectionsAt = async (site, me, req, only = '') => ({ ...(await pms.state(site, me, only)), where: cameAt(req), loops: me ? await loopsNaming(me).catch(() => ({})) : {}, uses: await usesSaid(site, me).catch(() => null) });
// ...with which connections a site could use, for whoever may choose one, and which this site uses now
async function usesSaid(site, me) {
  if (!may(me, 'MayChooseSiteConnections')) return null;
  const out = {}, named = new Map((await loadSites().catch(() => [])).map(x => [Number(x.id), { handle: x.handle, name: x.name || x.handle }]));
  if (!named.has(HOME.id)) named.set(HOME.id, { handle: HOME.handle, name: HOME.name });
  for (const [app, what] of await uses.byApp()) {
    const conns = await uses.offered(app).catch(() => []), said = conns.length ? await uses.said(app, [...named.keys()]).catch(() => new Map()) : new Map();
    const mine = conns.length ? await uses.of(app, site.id).catch(() => null) : null;
    // (what is sold on a site is paid into a connection of that site's own space)
    if (what[0] === 'payments') { const paid = new Map(); for (const [id, s] of conns.length ? named : []) { const c = await paypalFor({ id }).catch(() => null); if (c) paid.set(c.id, [...(paid.get(c.id) || []), s.name]); } for (const c of conns) out[c.handle] = { what, sites: paid.get(c.id) || [] }; continue; }
    for (const c of conns) {
      const sites = (said.get(c.id) || []).map(x => ({ ...(named.get(x.site) || { handle: '', name: '' }), id: x.site, from: x.value }));
      out[c.handle] = { what, home: Number(site.id) === HOME.id, here: sites.some(x => x.id === Number(site.id)), from: (sites.find(x => x.id === Number(site.id)) || {}).from || '',
        // this site follows none of its own, and the home site's serves it
        inherited: !!mine && !mine.own && !!mine.conn && mine.conn.id === c.id, others: sites.filter(x => x.id !== Number(site.id) && x.name).map(x => x.name) };
    }
  }
  return out;
}
// What a project decided and what is still open in it: kept by one press on an intent, and told first to an AI model that is asked about the project (apps/7880042.js)
const decisions = require('./apps/7880042')({ past: () => until.past(), until: (...a) => until.line(...a), q, pub, born, brings: () => context.known(), readers, bodies: (rows, me) => bodiesFor(rows, me), message: (...a) => saidTasks.message(...a), isMember, write: (site, me, text) => writeIntent(site, me, { text }, { asksNobody: true, saysWho: true }), Say: pub.Say, Refuse: pub.Refuse });
// What a model may mean by a name: the projects, the people, the tasks, the homes and the agents of whoever asks (apps/5699954.named.js)
const theirOwn = { tasks: { list: (...a) => tasks.list(...a) }, agents: { named: (me, words) => ai.agents.named(me, words) }, homes: { of: me => homes.of(me), offered: (me, got) => homes.offered(me, got) } }, theyMean = require('./apps/5699954.named')({ q, ...theirOwn });
// What happened: who did what and when, read from the interactions themselves, and all that happened to a home, a guest or a booking, in order (apps/3445693.told.js, apps/12850005.js)
const whatHappened = require('./apps/3445693.told')({ q, pub, readers, named: theyMean, bodies: (rows, me) => bodiesFor(rows, me), about: () => context.known(), numbers: () => tasks.known(), all: me => rights.may(me, 'MayReadHistory'),
  hidden: async () => { await privateFields(); return hiddenValue; }, imported: h => IMPORTED.test(h), titles: (rows, me) => importedNames(rows, me), people: async ids => (await realPeople(ids)).human });
const story = require('./apps/12850005')({ q, Say: pub.Say, portfolio: { lineage: (...a) => portfolio.lineage(...a) }, inbox: { index: (...a) => inbox.index(...a), thread: (...a) => inbox.thread(...a) }, happened: (...a) => whatHappened.happened(...a), looked: () => privateFields(), hidden: r => hiddenValue(r), opener: me => api.valueOpener(me),
  named: async texts => { const names = await lookup(texts); return texts.map(t => named(t, names).replace(/\u2060/g, '')); }, photos: ids => sentFiles.of(ids), people: async ids => (await realPeople(ids)).human, robots: async () => new Set((await api.aiSets()).flatMap(s => s.ids.map(Number))) });
// AI actions: an AI app a member asks in an intent acts through the connections that intent names. It reads at once, and what would
// change something waits on the answer for that member to approve it, signed in on the site (apps/5699954.js).
// What a member said no to, told to every AI model they ask (apps/5699954.declined.js): a change a connection would have made, and a step or a question an answer left them that they called not needed (apps/7880038.left.js).
// The steps that are tasks already are told beside it
const saidNo = require('./apps/5699954.kept')({ q, pool }), noTo = require('./apps/5699954.declined')({ declined: async id => [...await saidNo.declined(id), ...await leftOver.refused(id)].sort((a, b) => b.at - a.at), dayOf: async ms => zones.dayIn((await zones.now(q)).site, ms) });
const declined = { before: noTo.before, told: async (me, about) => [await noTo.told(me, about), await leftOver.told(me, about)].filter(Boolean).join('\n\n') };
const acts = require('./apps/5699954')({ q, pool, pms, pub, claim: claims, declined, clock: () => zones.tell(q), log: m => console.log(m),
  beside: require('./apps/5699954.hosts')({ q, pms, Say: pub.Say, Refuse: pub.Refuse, portfolio: { forBooking: (...a) => portfolio.forBooking(...a), reservations: (...a) => portfolio.reservations(...a), reservation: (...a) => portfolio.reservation(...a), people: (...a) => portfolio.people(...a) },      // what it may propose at Guesty, PriceLabs and Twilio
    rebook: { change: (...a) => rebook.change(...a), nights: (...a) => rebook.nights(...a), held: (...a) => rebook.held(...a), form: (...a) => rebook.form(...a), may: (...a) => rebook.may(...a) }, reserve: { make: (...a) => reserve.make(...a) }, editor: { act: (...a) => listingEditor.act(...a) }, inbox: { about: (...a) => inbox.about(...a) }, messaging: { send: (...a) => messaging.send(...a), about: (...a) => messaging.about(...a), froms: (...a) => messaging.froms(...a) } }),
  ours: require('./apps/5699954.lookin')({ cleans: { today: (...a) => wayIn.today(...a) }, portfolio: { reservations: (...a) => portfolio.reservations(...a), listings: (...a) => portfolio.listings(...a), people: (...a) => portfolio.people(...a), keepersOf: (...a) => portfolio.keepersOf(...a) },
    tasks: { list: (...a) => tasks.list(...a) }, calendar: { range: (...a) => calendar.range(...a) }, earns: { table: me => earns.table(me) }, today: () => zones.today(q, 0),
    // what the page of an app says, asked at the address that page itself is made of; and what may be proposed there, carried out as the member's own press is
    more: [...require('./apps/5699954.pages')({ page: async (me, site, path, args) => (path === 'search' ? api.search(site, args.q || '', me, 'page') : (await readAt(path, site, me, k => (args[k] === undefined ? null : String(args[k])), { headers: {}, socket: {} }))[1]),
      entity: async (me, site, handle) => { const u = await contextApp.find(handle, me), got = u && await context.entity(u, { me, them: { who: [Number(me.id)] }, alone: (await context.parts([u.id])).has(u.id) }); return got && { text: got.text }; },
      intent: async (me, site, tag) => { const read = await documents.read(site, tag, me); if (!read || read.intents[0].closed) return null;
        return { text: [documents.markdown(read, 'https://' + HOME.host), await context.belongs(read.intents.filter(p => !p.closed).map(p => Number(p.id)), { me, them: { who: [Number(me.id)] } }), await context.overOf(read.intents.filter(p => !p.closed))].filter(Boolean).join('\n'), open: read.intents.every(p => p.closed || !p.limited) }; },
      about: (me, ids) => tied.aboutThese(me, ids), ways: (me, ids) => tied.ways(me, ids), past: () => until.past(),
      before: (me, tag) => ai.saidBefore(me, tag),
      skills: async (me, site, { words, app }) => { const at = app ? Number((await mench.entities(q, { named: app }, 'id'))[0]?.id) || 0 : 0, r = await skills.some({ words, of: app ? [at] : null }); return r.rows.map(s => ({ tag: s.tag, name: s.name, about: [s.when, s.how].filter(Boolean).join(' '), app: s.apps[0] })); },
      agents: me => ai.agents.shelf(me) }),
    ...whatHappened.acts(), ...story.acts(theyMean),      // what happened, and the story of a home, a guest or a booking
    ...decisions.acts(theyMean),      // what their projects decided, and what is still open in them
    // who is in a project, where it stands, and a new one, once its member says yes
    ...require('./apps/5734145.doing')({ q, named: theyMean, act: (...a) => spacesApp.act(...a), isMember, Say: pub.Say, Refuse: pub.Refuse }),
    ...require('./apps/3904759.told')({ Say: pub.Say, Refuse: pub.Refuse, site: (site, on) => menuSite({}, on || site.id), mine: async (site, me) => leftMenus.mine(site, await wholeMember(me)), open: async (site, me, body) => leftMenus.open(site, await wholeMember(me), body), save: async (site, me, body) => leftMenus.save(site, await wholeMember(me), body),
      numbers: async (site, me, keys) => menuCount.read(site, me, keys.join(','), await zones.today(q, 0), { whole: true }) }),      // the left menu of its member: what stands in it and what waits there, and what it may propose to change of one
    ...require('./apps/7686812.acts')({ Say: pub.Say, Refuse: pub.Refuse, values: { work: (...a) => linkValues.work(...a), save: (...a) => linkValues.save(...a) } }),      // many values of one entity changed by one sentence, each listed before the yes
    ...require('./apps/3898679.views').acts({ Say: pub.Say, views: { of: me => savedViews.of(me) }, inbox: me => inboxViews.of(me), looks: () => acts.looks() }),      // what a search somebody kept under a name shows at this moment
    ...require('./apps/12759919.acts')({ Say: pub.Say, Refuse: pub.Refuse, named: theyMean, page: { told: (...a) => asItWas.told(...a) } }),      // what something said on a day, and what is different today
    ...require('./apps/12775756.acts')({ told: async (site, me, on, where, span) => dayByDay.told(site, await wholeMember(me), on, where, span), where: site => hostOf(site) }),      // what a day held for whoever asks
    ...require('./apps/7256.acts')({ Say: pub.Say, links: { ask: (...a) => byLinks.ask(...a) } }),      // which of a list say these things: the countries where Spanish is official, the guests of this week from there
    ...require('./apps/12518957.acts')({ Say: pub.Say, Refuse: pub.Refuse, facts: { named: (...a) => factCheck.named(...a), fieldOf: (...a) => factCheck.fieldOf(...a), offers: () => factCheck.offers(), typed: (...a) => factCheck.typed(...a), shown: (...a) => factCheck.shown(...a), sayOf: (...a) => factCheck.sayOf(...a), act: (...a) => factCheck.act(...a) } }),      // what it learned of an entity, kept there once the member says yes
    ...require('./apps/3900164.teaches')({ q, Say: pub.Say, Refuse: pub.Refuse, described: require('./apps/3900164.said')({ q, home: () => HOME.id, approvers: () => rights.who('MayApproveConnectors'), log: m => console.log(m) }), approvers: () => rights.who('MayApproveConnectors'),
      reads: { write: (me, x) => ai.lookedUp(HOME, me, x) }, source: (site, tag, me) => api.source(site, tag, me), publish: (site, me, x) => writeIntent(site, me, x), log: m => console.log(m) }),      // how an app is told one more thing, found out by a model of theirs that looks things up, and kept once they say yes
    ...require('./apps/5699954.doing')({ q, Say: pub.Say, Refuse: pub.Refuse, ...theirOwn, names: (...a) => namesNow(...a),
      doors: { task: (...a) => tasks.create(...a), state: (...a) => tasks.setState(...a), assign: (...a) => tasks.assign(...a), edit: (...a) => tasks.edit(...a), comment: (...a) => tasks.comment(...a), message: (...a) => sendMessage(...a), lead: (...a) => leads.act(...a), plan: async (site, me, w) => ({ hashtag: (await cashflow.act(site, me, { ...w, do: 'plan' })).intent }), report: (site, me, w) => saidApps.report(site, me, w.what, { home: w.home, words: w.words, later: w.later }), publish: (...a) => writeIntent(...a), known: (...a) => learned.write(...a), work: (...a) => agentTasks.start(...a), goal: (...a) => goals.act(...a), adopt: (...a) => ai.agents.act(...a), take: (...a) => skills.take(...a) } })] }) });      // what an AI model may look up on Mench itself, as its member, and what it may propose there
// the answer that is there already, as somebody asks an AI model the same once more (apps/3467924.before.js)
const answeredBefore = require('./apps/3467924.before')({ q, pub, bodies: (rows, me) => bodiesFor(rows, me), quiet: () => ai.quietOfAnswers(), says: require('./apps/3895805.tally').SAYS, models: () => ai.apps(), tells: (them, ids) => readers.tells(them, ids), gone: () => tied.gone(), past: () => until.past(),
  ids: async () => { const at = await born.idsOf(q, ['OffTheRecord', 'ActionRounds']); return { off: at.offtherecord, rounds: at.actionrounds }; } });
// What somebody said to an AI model that is worth remembering: the model names it, they say for how long, and every AI model they ask knows it (apps/7723776.learned.js)
const learned = require('./apps/7723776.learned')({ q, pool, pub, acts, declined: id => saidNo.declined(id), subject: (...a) => theyMean.subjectOf(...a), person: async (me, name) => theyMean.personOf(await theyMean.peopleOf(me), name), names: (...a) => namesNow(...a), list: () => born.idOf(q, 'RememberedFrom'), today: () => zones.today(q, 0), guard: (...a) => social.guard(...a), log: m => console.log(m) });
// This site as an agent other agents call, by the A2A protocol: a message is an intent written as the member whose key came with it,
// and its task is that intent (apps/5707369.a2a.js).
const a2a = a2aOf({ q, pub, idsOf: born.idsOf, log: m => console.log(m) });
// The inbox: every conversation a connection brought in, read in Messages, pending until a person says it is done.
const inbox = require('./apps/3541686')({ q, pool, pub, engine: pms.engine, pms, genie: me => portfolio.genieLive(me), idsOf: born.idsOf, staff: (me, wait) => portfolio.teamUsers(me, wait), aside: (...a) => ai.aside(...a), own: () => talks, chats: () => api, actions: () => did, menu: name => treeOf(name), reads: me => READABLE(me), remove: (site, me, v) => manage.removeIntent(site, me, v.id, { confirm: v.tag }), log: m => console.log(m), moved: () => { beat.at = 0; } });      // Messages lists only what is about a property Genie is on for
// What somebody narrowed the page of an app to, kept under a name as an intent, and read by an AI model that is told of it (apps/3898679.views.js)
const viewOf$ = { q, pool, pub, idsOf: born.idsOf, Say: pub.Say, reads: me => READABLE(me), remove: (site, me, v) => manage.removeIntent(site, me, v.id, { confirm: v.tag }) }, savedViews = require('./apps/3898679.views')(viewOf$), inboxViews = require('./apps/3541686.views')(viewOf$);
// a conversation is done when a person says so, and where a key is sent is said by a person too: no intent gains a reference to one of these through an API key
const teaches = async (id, places) => { const how = await spaces.of({ id }); for (const p of places) if (how.runs.has(p) || (how.opens.has(p) && (await rights.who('MayTeachGenie', p)).includes(Number(id)))) return true; return false; };      // whether somebody says in one of these projects what Genie tells there
const becomes = require('./apps/10957.made')({ q, born, kinds: () => guides.kinds(), can: (id, action) => rights.can(id, action), people: async ids => (await realPeople(ids)).human, teaches });      // a skill, a loop or a form is written by whoever was given that
pub.editWith({ words: async (run, x) => await becomes.refusal(run, x) || pms.refusal(run, x) });
pub.guardWith(async entity => Object.values(await born.idsOf(q, ['PMSConversationDone', ...pms.keysGo]).catch(() => ({}))).map(Number).includes(Number(entity)));
// Mench Tests (apps/3904955.js): everything that has to hold for the site and Mench to work, checked every fifteen minutes and whenever it is
// asked for. apps/3904955.js holds the cases; here is what each needs to know of this server. A case that asks for a page asks this
// same server, as a visitor would, with a word of its own so that it is not counted against any address's limit.
const STARTED = Date.now(), PORT = process.env.PORT || 3000, healthPass = new Set(), askedOutside = new Map();
// What each page asks the server for once it is open: what Mench says of its app (@AppPageReads), else the address that is called as the app was born, where there is one. It is asked for as the
// administrator who opened Mench Tests, since most pages are for members. null: the page reads nothing until its reader does something (the sign-in form; a report, which is worked out only when it is
// asked for), or reading it would write (Who to Follow notes what it showed), and Mench Tests does not ask itself. A page of none of these fails apps/3904955.test.js: a new app says what it reads.
const pageReads = b => { const said = appStore.readsOf(b); return said ? '/api/' + said : b === 'testcases' || b === 'genietests' ? null : READS.has(b) ? '/api/' + b : saidApps.now().has(b) ? '/api/app/' + b : null; };
// The apps whose page has nothing for whoever is not signed in: what it reads first is given to members alone, as the code and Mench say it (openTo). So no list has to say it of an app, and one that is opened to everyone is found by everyone
const shutToStrangers = () => made('the apps with nothing for a stranger', async () => { const out = new Set();
  for (const b of drawn()) { const at = (pageReads(b) || '').slice(5).split('?')[0], [first, ...rest] = at.split('/'), r = at && (READS.get(at) || READS.get(first)); if (r && (r.who !== 'anyone' || (await openTo.of('See', READS.has(at) ? at : ownName(first, rest), r.who)).who !== 'anyone')) out.add(b); }
  return out; });
function healthGet(path, { host, method = 'GET', body, api, me = null, port = PORT, take = '', cookie = '' } = {}) {
  return new Promise(resolve => {
    const t = Date.now(), word = crypto.randomBytes(18).toString('base64url'), data = body === undefined ? null : Buffer.from(JSON.stringify(body));
    healthPass.add(word); setTimeout(() => healthPass.delete(word), 15000).unref();
    // what a page reads is asked for as the administrator who is looking: by a ticket, as the API asks the site's own addresses for a key's member
    const pass = me && path.startsWith('/api/') ? crypto.randomBytes(24).toString('base64url') : '';
    if (pass) tickets.set(pass, { me, until: Date.now() + 20000 });
    const headers = { ...(pass ? { 'x-mench-ticket': pass } : {}), host: host || HOME.host, accept: api || /^\/(api\/|mcp|\.well-known\/|[a-z]+\.json)/.test(path) ? 'application/json' : 'text/html', 'x-mench-health': word, 'user-agent': 'Mench Tests', ...(take ? { 'accept-encoding': take } : {}), ...(cookie ? { cookie } : {}) };
    if (data) { headers['content-type'] = 'application/json'; headers['content-length'] = data.length; }
    const r = http.request({ host: '127.0.0.1', port, method, path, headers }, res => {
      const parts = []; let size = 0;
      res.on('data', d => { size += d.length; if (size <= 4194304) parts.push(d); });      // 4 MB: what Connectors and Listings read is past a quarter of that already, and one cut short read as no answer at all
      res.on('end', () => {
        const text = Buffer.concat(parts).toString('utf8'), type = String(res.headers['content-type'] || ''); let said = null;
        if (/json/.test(type)) { try { said = JSON.parse(text); } catch (e) { said = null; } }
        resolve({ status: res.statusCode, type, bytes: size, ms: Date.now() - t, text: /html/.test(type) ? text : '', data: said, location: String(res.headers.location || '') });
      });
    });
    r.setTimeout(5000, () => r.destroy(new Error(Sx('SayNoAnswerInFiveSeconds0gv2', "no answer in five seconds"))));
    r.on('error', e => resolve({ status: 0, error: e.message, ms: Date.now() - t }));
    if (data) r.write(data);
    r.end();
  });
}
// Who reads the cases: administrators, and every member once Mench no longer keeps the app under a superpower. Everyone
// else is told how many pass, from a run that may be a few minutes old, so a stranger cannot make the server run it over and over.
const testsLogged = {};
// each run once in the log, with what failed and what it found (a case says what it found, never a private value), so a
// failure can be read from the logs too: whoever started the run, a reader or the clock (@JobTestCases)
function testCasesSay(r, of = 'testcases') {
  if (!r || !r.at || r.at === testsLogged[of]) return;
  testsLogged[of] = r.at;
  const bad = [], twice = [], all = []; for (const g of r.groups || []) for (const c of g.cases || []) { all.push(c); if (!c.ok) bad.push('@' + c.handle + ': ' + String(c.says || '').slice(0, 300)); else if (c.again) twice.push('@' + c.handle + ' (' + String(c.first || '').slice(0, 160) + ')'); }
  // the three cases that took longest, each with its time (both askings, for one asked twice): a page that is slow is seen here before it fails
  const slow = all.filter(c => c.ms >= 1000).sort((a, b) => b.ms - a.ms).slice(0, 3).map(c => '@' + c.handle + ' ' + c.ms + ' ms');
  console.log('[' + of + '] ' + r.passed + ' of ' + r.total + ' pass, in ' + r.took + ' ms' + (twice.length ? '; passed at the second asking, and the first time: ' + [...new Set(twice)].join(' | ') : '') + (bad.length ? '; failing: ' + [...new Set(bad)].join(' | ') : '') + (slow.length ? '; slowest: ' + slow.join(', ') : ''));
}
// The last two weeks, as the turns kept on Mench tell them (a turn is kept when which cases fail has changed): [[when, how many failed, of how many]], oldest first
async function testTurns(job = 'JobTestCases', days = 15) {
  return (await ownLoops.runs(job, 5000, days)).reverse().map(r => { const m = /^(\d+)\D+(\d+)/.exec(r.said); return m ? [new Date(r.at).getTime(), Number(m[2]) - Number(m[1]), Number(m[2])] : null; }).filter(Boolean);
}
const shutTests = async me => { const app = Number(await born.idOf(q, 'TestCases').catch(() => 0)) || 0, admin = rights.may(me, 'MayRunTestCases');
  const gated = !app || (await mench.links(q, { with: { u: 'entity_in' }, entity_out: app, entity_type: pub.INCLUDE, alone: true, if: `${born.BORN('u')} LIKE 'superpowerof%'` }, '1', '', 1)).length > 0;
  return { admin, reads: admin || !!(me && !me.viaKey && !gated) }; };
const toldOfTests = (run, r) => (r ? { ...run.brief(r), locked: true } : { ok: true, locked: true, never: true });      // nobody else starts a run: they are told what the last one found, in numbers
// A run takes half a minute, and no page waits for that with nothing to show: it is given the last run where that is not old, and within a moment the word that they are running, and asks again (`going`) until they are done
const runOf = (of, old, me, fresh, going) => (going && of.going()) || of.run({ fresh, old: going ? Infinity : old, me }), inAMoment = runs => Promise.race([Promise.all(runs), new Promise(done => { const t = setTimeout(done, 1500, null); if (t.unref) t.unref(); })]);
async function testCases(me, fresh, going) {
  const { admin, reads } = await shutTests(me); if (!reads) return toldOfTests(health, health.last());
  const [r] = await inAMoment([runOf(health, 1200000, me, fresh && admin, going)]) || []; if (!r) return { ok: true, running: true };
  testCasesSay(r);
  return { ...r, full: true, told: watch.open(), turns: await testTurns().catch(() => []) };
}
// Genie Tests (apps/11550558.js): those of the homes Genie looks after, and below them all of Mench Tests, as its last run found them. Both are run anew where somebody asks for it
async function genieTests(me, fresh, going) {
  const { admin, reads } = await shutTests(me); if (!reads) return { ok: true, locked: true, never: !genieHealth.last() || undefined, at: (genieHealth.last() || {}).at, genie: toldOfTests(genieHealth, genieHealth.last()), mench: toldOfTests(health, health.last()) };
  const [genie, whole] = await inAMoment([runOf(genieHealth, 3900000, me, fresh && admin, going), runOf(health, 1200000, me, fresh && admin, going)]) || []; if (!genie) return { ok: true, running: true }; testCasesSay(whole); testCasesSay(genie, 'genietests');
  return { ok: true, full: true, at: genie.at, genie: { ...genie, turns: await testTurns('JobGenieTests').catch(() => []) }, mench: whole };
}
// a service outside is asked at most once in five minutes, however often the app is opened
const outside = async (what, ask) => { const had = askedOutside.get(what); if (had && Date.now() - had.at < 300000) return had.said; const said = await ask(); askedOutside.set(what, { at: Date.now(), said }); return said; };
const lastNight = (what, of) => (process.env.RENDER_GIT_REPO_SLUG === updates.REPO ? outside(what, () => updates.nights(of.file, of.tool, undefined, of.events)) : null);      // what GitHub tried, where the code of Mench is kept and nowhere else
// what waits for somebody's word before it is written on Mench (`waits`, tray.js) is missing on purpose, and no test counts it
const onPurpose = new Set(Object.keys(tray.waits).map(w => w.toLowerCase()));
const healthOf = require('./apps/3904955'), testWorld = {
  now: Date.now, started: STARTED, q, get state() { return state; }, keys: () => keys().catch(() => null), get: healthGet,
  // where the site key is read from: the setting, or made for this run alone
  keyKept: () => process.env.MENCH_SITE_KEY ? 'setting' : 'run', limits: LIMITS,
  room: () => ({ total: pagePool.totalCount, idle: pagePool.idleCount, waiting: pagePool.waitingCount, most: pagePool.options.max }),
  bareKeys: async () => (await pms.bare(q)).length,      // what connections hold and does not lie locked
  shared: async () => ({ groups: (await uniq.overlaps()).groups, apart: (await uniq.apart()).size }),      // who shares an email or a phone with somebody else
  privates: async () => ({ id: await born.idOf(q, 'PrivateValues').catch(() => 0), fields: (await privateFields()).size }),
  words: () => ({ want: SAYS.want ? SAYS.want.words.length : 0, held: SAYS.ids.size, lists: SAYS.want ? SAYS.want.lists.length : 0 }),
  skills: () => engine.health(), lacking: () => born.lacking().filter(h => !whoMay.optional(h) && !onPurpose.has(h)),
  // (an icon is the cover of the entity born @Icon and its name; the magnifying glass alone was born @IconMagnifier, as page/icons.js has it)
  icons: async () => { const born = name => name === 'search' ? 'IconMagnifier' : 'Icon' + name.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('');
    const w = (await legend()).words, want = pageparts.icons().map(born); return { want: want.length, missing: want.filter(h => !w[h.toLowerCase()]) }; },
  names: async () => { const w = (await legend()).words, want = Object.keys(WORDS), said = [...new Set(SAYS.keys.map(terms.bornOf).filter(Boolean))], held = await born.idsOf(q, said);
    return { want: want.length, missing: want.filter(k => !w[k.toLowerCase()] && !onPurpose.has(k.toLowerCase())), terms: said.length, bare: said.filter(h => !held[h.toLowerCase()]) }; },      // terms: the entities the texts say their words by (apps/7780728.js)
  types: async () => { const want = [...new Set(Object.values(T).filter(v => Number.isInteger(v) && v > 0))], had = new Set((await mench.entities(q, { id: want }, 'id')).map(r => Number(r.id))); return { want: want.length, missing: Object.entries(T).filter(([, v]) => Number.isInteger(v) && v > 0 && !had.has(v)).map(([k, v]) => k + ' (' + v + ')'),
    loose: (await q(`SELECT t.type, u.handle FROM mench.types_carried() t LEFT JOIN mench.active_entities u ON u.id = t.type WHERE NOT t.ok`)).map(r => (r.handle ? '@' + r.handle : Sx('SayType9p9h', "type {}", r.type))) }; },
  menu: () => leftmenu.list(q), menuNumbers: () => menuCount.lacks(drawn().filter(b => hasPage(b))),
  numbers: async () => { for (const load of Object.values(require('./apps/3901682.pages').PARTS)) load(); return numbers.look(q); },      // the numbers the site decides by: how many Mench holds, and which it holds no more (numbers.js). A page of a phone app is loaded once a phone asks for it, and goes by numbers too
  whose: () => whoseCode.both(q, appStore.screens()),           // whose each file of the code is, and which app has none (apps/6287.code.js)
  opened: () => slowOpenings.how(),                           // how the apps opened in the last days for whoever used them, as their browsers say it
  chats: async () => require('./apps/7723776.chat').kept(q),      // each chat that builds Mench: when it last did something, and when it last wrote down what it knows
  linksSay: async () => linksSay.look(q),                     // what links say by naming an entity: how many the code names, and which Mench does not hold (named.js)
  copy: async () => ({ on: media.apart.on(), night: await copies.last() }),      // the copy of the last night, and what came of comparing what the pages read with Mench (apps/7880109.js)
  importer: () => pms.health(),      // is the model whole, when were connections last looked at, does an import stand stopped
  // the pages this code can draw, each by the handle its app was born with: is there such an entity under @apps
  pagesHeld: async () => {
    const want = drawn().filter(b => hasPage(b)), at = await born.idsOf(q, want);
    const under = new Set((await mench.links(q, { entity_in: T.apps, entity_out: Object.values(at), alone: true }, 'l.entity_out')).map(r => Number(r.entity_out)));
    return { want: want.length, missing: want.filter(b => !at[b] || !under.has(at[b])).map(b => '/' + b) };
  },
  site: async () => ({ id: HOME.id, handle: HOME.handle, name: HOME.name, host: HOME.host }),
  // the journeys (apps/3904955.journeys.js): the way in and the Tasks app made a second time for a trial, the change it is made in, and what is counted of the last day
  pub, trial: work => healthOf.trial(pool, work), reach, signIn: other => signInWith(other), desk: other => tasksWith({ ...other, pub: { ...pub, editWith: null }, after: async () => ({}), asking: () => '' }), contact: id => contactOf(Number(id), EMAIL),
  app: async () => { const id = await born.idOf(q, 'TestCases'), [u] = await mench.entities(q, { id }, 'handle'); return { id: Number(id), handle: u.handle }; },
  answered: hours => ai.lately(hours), guests: async () => { const E = await pms.engine.ids(); return { at: Number(E.field.get('MessageAt')) || 0, list: Number(E.kind.get('Guests')) || 0 }; },
  // the three lists whose entities are cases themselves
  apps: async () => {
    const want = drawn().filter(b => hasPage(b) && b !== 'logout'), at = await born.idsOf(q, want), ids = Object.values(at);
    const rows = ids.length ? await mench.entities(q, { id: ids }, `u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\n', 1) AS about`, 'u.id') : [];
    const bornOf = new Map(Object.entries(at).map(([b, id]) => [id, b]));
    return rows.map(r => { return { handle: r.handle, name: r.name || r.handle, cover: r.cover, about: r.about, path: '/' + String(r.handle).toLowerCase(), data: pageReads(bornOf.get(Number(r.id))) }; });
  },
  endpoints: async () => { const named = await apiNames(); return apiv1.ENDPOINTS.map(e => { const u = named(e.key); return { handle: u.handle || e.key, name: u.name, cover: u.cover || e.cover, about: u.about || '', method: e.methods ? e.methods[0] : e.method,
    path: apiv1.BASE + (e.path === '/' ? '' : e.path) + (e.key === 'APISearch' ? '?q=mench' : ''), needs: e.needs }; }); },
  sites: async () => (await loadSites()).map(s => ({ handle: s.handle, name: s.name || s.handle, cover: s.cover || '', about: '', id: Number(s.id), host: hostsOf(s)[0], hosts: hostsOf(s) })),
  // every address there is, and for whom at the most: what a stranger is turned away from (apps/3904955.access.js); and what is asked of the world outside (apps/3904955.asks.js)
  doors: () => ({ reads: [...READS].map(([at, r]) => ({ at, who: r.who })), doors: [...DOORS].map(([at, d]) => ({ at, who: d.who })) }),
  ...require('./apps/3904955.asks')({ q, ids: list => born.idsOf(q, list), members: () => members(), ways: id => ownContact(id), spaces: me => spaces.of(me), as: id => memberAs(id), repo: whoseCode.REPO.replace('https://github.com/', '') }),
  // the services outside: each is asked whether it is there, and nothing is sent through it
  iphone: () => lastNight('how the left menu did on an iPhone', healthOf.IPHONE), superpowers: () => lastNight('how every superpower did', healthOf.SUPERPOWERS),
  email: () => outside('email', async () => {
    const via = await awsOf(HOME.id).catch(() => null), by = via ? via.conn.handle : '';
    if (!via) return { set: false };
    try {
      const { GetAccountCommand } = require('@aws-sdk/client-sesv2'), a = await sesFor(via).send(new GetAccountCommand({})), quota = a.SendQuota || {};
      return { set: true, via: by, sending: a.SendingEnabled !== false, sandbox: a.ProductionAccessEnabled === false, max: Number(quota.Max24HourSend) || 0, sent: Number(quota.SentLast24Hours) || 0,
        kept: ((a.SuppressionAttributes || {}).SuppressedReasons || []).length === 2, back: await reach.tally().catch(() => null) };
    } catch (e) { return /AccessDenied|not authorized/i.test(String(e && e.name) + ' ' + String(e && e.message)) ? { set: true, via: by, unasked: true } : { set: true, via: by, error: String((e && e.name) || 'Error') }; }
  }),
  texts: () => outside('texts', async () => {
    const via = pool ? await uses.through('texts', HOME.id).catch(() => null) : null;
    if (via && via.conn) {                                     // the connection the home site uses: its account, its leave to send, and the number texts go out from
      try {
        if ((await pms.permOf(via.conn.id, 'PMSTexts')) !== 'write') return { set: true, via: via.conn.handle, error: Sx('SayItsTextsCallsAreNotSetToReadAndWriteSoNothin7g9b', "its {Texts & Calls} are not set to {Read and write}, so nothing is sent through it") };
        const client = await pms.clientFor(via.conn.id), from = await numberOf(via, client), me = await client.me();
        if (!from) return { set: true, via: via.conn.handle, error: Sx('SayItsAccountHasNoNumberThatCanText04r2', "its account has no number that can text") };
        return { set: true, via: via.conn.handle, from, status: String((me && me.status) || ''), fates: await reach.texts().catch(() => null) };
      } catch (e) { return { set: true, via: via.conn.handle, error: quiet(e) }; }
    }
    return { set: false };
  }),
  files: () => media.tried(), ffmpeg: () => media.hasFfmpeg(),
  loops: () => loopClock.looked(),
  // when the server finished its start, and when it took up the imports a restart cut short (0: not yet)
  whole: () => state.whole || 0, resumed: () => state.resumed || 0,
  // every background job as it stands, each under the name Mench gives it (apps/6172865.js). A job another part keeps (the
  // connections, kept by Connectors) is left out: whether its clock looks, and whether an import stands stopped, are cases of their own
  jobs: async () => (await ownLoops.list()).filter(j => !j.kept).map(j => ({ key: j.key, called: j.hashtag ? '#' + j.hashtag : '@' + j.handle, state: j.state, by: j.paused ? j.paused.by : '', said: j.state === 'failing' ? (j.lastFail || j.last || {}).said || '' : '' })),
  untied: async () => ({ loops: await loopsUntied(), agents: await ai.agents.store.bare() }),      // the loops of Mench and the intents of the agents that name nothing of what they work with
  loopsStand: () => loopsStand(),
  errors: async () => { const list = await repairs.notFine(errors.again()), ids = list.flatMap(e => e.app || []), names = new Map((ids.length ? await mench.entities(q, { id: ids }, 'u.id, u.name, u.handle') : []).map(u => [Number(u.id), u.name || u.handle])); return list.map(e => (e.on ? { ...e, on: e.on.map(k => errorsOf.ON.name(k)), app: e.app.map(id => names.get(id)).filter(Boolean) } : e)); },
  memory: () => vitals.memory(), lag: () => vitals.lag(), answers: () => vitals.answers(15),
  starts: () => serverStarts(12), code: () => BUILD.slice(0, 7),
  // the cases and groups as Mench names them today, by the handles they were born with
  tree: (handle, deep) => entities.tree(kept, handle, deep)
}, health = healthOf(testWorld);
// The context of an intent (apps/7723776.context.js): what an AI model is told of the entities and the intents it references. The one rule: every answer, what is shown
// of it before, the Context of every entity and intent and what an app outside Mench is given are read through it
// The rules an answer keeps to whatever else it is told (apps/10430366.js)
// what a person or a project took on of what others share (apps/7704290.taken.js)
const taken = require('./apps/7704290.taken')({ q, born, ours: () => byRules() });
const rules = require('./apps/10430366')({ q, pub, born, taken: who => taken.of(who), ours: () => byRules(), tells: (them, ids) => readers.tells(them, ids), gone: () => tied.gone(), past: () => until.past(), rank: (...a) => require('./apps/7723776.context').rank(...a) });
const until = require('./apps/7723776.until')({ q, born, change: (...a) => fields.change(...a), Say: pub.Say });      // until when an intent holds, by what it says itself: no AI model goes by one whose day is over, and who wrote one that was to be checked is asked in At Work
const tied = require('./apps/3904406.tied')({ q, born, readable: id => READABLE(id ? { id } : null), past: () => until.past(), owns: async (me, id) => { const [p] = await mench.intents(q, { id }, 'id, hashtag, body, version, entity_creator AS creator'); return !!p && writesIntent(p, me); } });      // what one thing on Mench has to do with another, as links say it: read for a page and for an AI model, and taken off where it is not right
// ...and the skills that come with the superpowers of whoever asks it (apps/10957.skills.js)
const powerSkills = require('./apps/10957.skills')({ q, pub, rights, by: () => byRules(), tells: (them, ids) => readers.tells(them, ids), gone: () => tied.gone(), past: () => until.past(), rank: (...a) => require('./apps/7723776.context').rank(...a) });
const context = require('./apps/7723776.context')({ q, pub, tied, lately: (me, u) => story.lately(me, HOME, '@' + u.handle), past: () => until.past(), lasts: () => until.lasts(), taken: who => taken.of(who), works: async ids => new Map([...await yesOrNo.told(ids), ...await agentTasks.told(ids)]), idsOf: born.idsOf, readers, LIMITS, bodies: (rows, me) => bodiesFor(rows, me), files: ids => filesOn(ids), isFile: async ids => new Set((await filesAmong(ids)).keys()), values: valuesFor, imported: h => IMPORTED.test(h), broughtIn: async () => { await privateFields(); return BROUGHT_IN; }, titles: (rows, me) => importedNames(rows, me), chosen: id => pms.engine.chosen(id),
  plans: async (id, at) => [...(spaces.held().byId.has(Number(id)) ? await canvas.told(id, at.tells) : []), ...await goals.told(id, at)], rules, powers: powerSkills, settled: (...a) => decisions.of(...a, true), pressedAway: (...a) => goingBy.away(...a), saidAway: x => goingBy.read(x),
  seen: FILE_SEEN, hidden: me => social.hidden(me), privates: () => listedPrivate(), quiet: () => ai.quietOfAnswers(), says: require('./apps/3895805.tally').SAYS, aside: () => updates.LINE.all(), log: line => console.log('[context] ' + line) });
// what whoever asks pressed away or added over the box of a conversation with an AI model (apps/7723776.goesby.js)
const goingBy = require('./apps/7723776.goesby')({ q, born, up: id => require('./apps/7723776.conversation').up(q, id), about: async () => (await context.known()).about, namedBy: ids => context.namedBy(ids) });
// What guides an AI model where an entity is concerned: its goals, rules, skills and loops, for its page and for that of an agent (apps/7723776.guides.js)
const guides = require('./apps/7723776.guides')({ q, pub, born, taken: who => taken.of(who), bodies: (rows, me) => bodiesFor(rows, me), goals: me => goals.read(me) });
// the entity behind a name: what an AI model names in an answer or a ranking, and what Distill read about (apps/7880057.js)
const things = require('./apps/7880057')({ q, quiet: (alias, me) => quietEntities(alias, '', me && { id: me.id }) + webPages.NOT_A_THING(alias), page: webPages.INNER, imported: h => IMPORTED.test(h), parts: ids => context.parts(ids), files: async ids => new Set((await filesAmong(ids)).keys()), freeHandle });
// The emails about AI models: what a member spends came near the most they set (AI Settings, @AISpendAlerts), from the site they asked on, and an answer
const aiMails = {
  async alert(site, me, rows) {
    const { aiusage: app } = await entities.named(kept, ['AIUsage']);
    const at = 'https://' + site.host + '/' + app.handle.toLowerCase(), subject = harness.alertTitle(rows);
    const text = rows.map(harness.alertLine).join('\n') + '\n\n' + at + '\n\n' + harness.alertFoot(app.name, at);
    const no = await writeTo(me.id, { kind: 'alerts', subject, text, site }); console.log('[ai] a spend alert ' + (no ? 'was not sent (' + reach.WHY[no] + ')' : 'went') + ' to member ' + me.id + ': ' + rows.map(r => Math.round(r.share * 100) + '% of ' + r.which).join(', '));
  },
  // an answer, emailed to the member who asked (AI Settings, @AIAnswerNotifications): who answered, the answer's title and its address.
  // Not to a member whose notifications are snoozed. The log says who, never the words
  async answered(site, me, x) {
    const key = harness.BORN.answerEmailField, of = await entities.named(kept, ['AIUsage', key]), app = of.aiusage, field = of[key.toLowerCase()];
    const at = 'https://' + site.host + '/' + x.answer, settings = 'https://' + site.host + '/' + app.handle.toLowerCase(), subject = harness.answerMailTitle(x.by);
    const text = (x.title ? x.title + '\n\n' : '') + at + '\n\n' + harness.answerMailFoot(field.name, app.name, settings);
    const no = await writeTo(me.id, { kind: 'answers', subject, text, site }); console.log('[ai] member ' + me.id + (no ? ' was not emailed (' + reach.WHY[no] + ')' : ' was emailed') + ' that #' + x.answer + ' answers their intent');
  }
};
// What a change sets off (apps/7931624.js): the works this code can do, each by the handle it was born with. When each is done is the list's to say (@WhatAChangeSetsOff)
const sets = require('./apps/7931624')({ q, made, also: (what, x) => { setImmediate(() => happening.happened(what, x)); }, works: {
  // an AI model or agent it names, or replies to, answers it; an edit asks only what it added (done.added). `sure`: its writer has seen what it costs to ask so many
  AskTheAIItNames: { needs: ['site', 'me', 'done'], does: async ({ site, me, done, sure, asksNobody }) => (asksNobody || done.added && !done.added.entities.length && !done.added.intents.length ? undefined : ai.wake(site, me, done, sure ? { sure: true } : {})) },
  // an intent that is kept to some from now on keeps what AI models answered to them too (apps/3467924.edits.js)
  LimitItsAnswersToo: { needs: ['site', 'me', 'done'], does: ({ site, me, done }) => (done.limited && done.added ? ai.follow(site, me, done.id) : undefined) },      // (waited for: nobody else reads them once it says that it is saved)
  EmailWhoItIsFor: { needs: ['site', 'me', 'to', 'words'], does: x => { api.emailMessage(x.site, x.me, x.to, x.words, x.files || 0).catch(e => console.error('[message] the email was not sent: ' + quiet(e))); } },      // (never waited for)
  ReconcileWhatArrived: { needs: ['site', 'me'], does: x => { asApp('Reconciliation', () => reconcile.matchAll(x.site, x.me)).catch(e => console.error('[reconcile] what arrived was not matched for member ' + x.me.id + ': ' + quiet(e))); } },      // (never waited for)
  ReadItWithGenie: { needs: ['heard'], does: x => genie.heard(x.heard) },
  TellTheirPhone: { needs: ['me', 'what'], does: x => phone.tell(x.me.id, x.what) },
  EmailWhoAsked: { needs: ['site', 'me', 'answer'], does: x => aiMails.answered(x.site, x.me, x.answer) },
  EmailTheSpendAlert: { needs: ['site', 'me', 'rows'], does: x => aiMails.alert(x.site, x.me, x.rows) },
  EmailTheAdministrators: { needs: ['site', 'request'], does: x => connectorTell.requested(x.site, x.request) },
  TextTheAdministrators: { needs: ['site', 'request'], does: x => connectorTell.texted(x.site, x.request) },
  EmailWhoCanConnectItNow: { needs: ['site', 'built'], does: x => connectorTell.built(x.site, x.built) },
  EmailTheLead: { needs: ['me', 'lead'], does: x => writeTo(x.me.id, { kind: 'leads', subject: x.lead.subject, text: Sx('SayTheyStandFirstInLeadsWithHowToReachThem7x5a', "They stand first in {Leads}, with how to reach them: {}", hostOf(x.lead.site || HOME) + x.lead.path), site: x.lead.site || HOME }) },
  EmailWhoRunsTheirSpaces: { needs: ['erasing'], does: x => erasing.emailRunners(x.erasing) },
  BringThePayrollUpToDate: { needs: ['site', 'me', 'done'], does: x => payroll.follows(x.site, x.me, Number(x.done.id)) },      // (waited for: what a payroll paid is finished by the time it says that it was paid)
  EmailWhoMayErase: { needs: ['waits'], does: x => erasing.emailWhoMay(x.waits) },
  MakeTheNextTask: { needs: ['site', 'done', 'closed'], does: x => tasks.again(x) },      // (waited for: whoever finished it is told when it comes again)
  HaveItsAgentGoOn: { needs: ['done', 'closed'], does: x => { agentTasks.goOn(x.done.id).catch(e => console.error('[tasks] what comes after task ' + x.done.id + ' was not begun: ' + quiet(e))); } },      // (never waited for)
  WelcomeWhoComesIn: { needs: ['site', 'me'], does: x => greet.come(x.site, x.me) },
  TellWhoHasIt: { needs: ['site', 'me', 'task', 'head', 'words'], does: x => { freeTasks.changed(x).catch(e => console.error('[tasks] nobody was told that task ' + x.task.id + ' changed: ' + quiet(e))); } },      // (never waited for)
  TellWhoCouldTakeIt: { needs: ['me', 'task'], does: x => { freeTasks.stepped(x.me, x.task).catch(e => console.error('[tasks] nobody was told that task ' + x.task + ' is free: ' + quiet(e))); } }      // (never waited for)
} });
const ai = require('./apps/3467924')({ pool, q, keys, made, claims, pub, things, LIMITS, OPEN, GRANTED, readers, context, guides, acts, pms, byWhom, apart: me => social.apart(me),
  // what a step of a workflow does in its member's name, each as they would by hand (apps/5706747.js)
  works: { task: (site, me, body) => tasks.create(site, me, body), message: (site, me, body) => sendMessage(site, me, body), value: (site, me, id, key, to) => { if (to !== undefined && !may(me, 'MayGoPastLimits') && !mayEdit(me.id)) throw manyChanges(); return manage.field(site, me, id, key, to); }, states: async ids => new Map([...await tasks.states(ids)].map(([id, s]) => [id, s.state])) },
  freeHandle, webPages, home: () => HOME, log: m => console.log(m), writePool: answerPool, bodies: (rows, me) => bodiesFor(rows, me), files: ids => filesOn(ids),
  tell: (me, what) => sets.after('WhenAnAIModelIsDone', { me, what }),               // whoever asked, on the phone or computer they chose
  alert: (site, me, rows) => sets.after('WhenASpendAlertIsDue', { site, me, rows }),
  answered: (site, me, answer) => sets.after('WhenAnAIModelIsDone', { site, me, answer }),
  media: { read: (url, most) => readKept(url, most), shrink: (...a) => media.shrink(...a), frames: (...a) => media.frames(...a) },      // made further down: asked for when an answer is written
  // a picture an AI made: kept like a member's, and written as a file entity by the AI version that made it
  keepFile: (site, by, bytes, sealed) => keepBytes(site, by, bytes, sealed),
  leadsFound: { told: (...a) => leads.found.told(...a), keep: (...a) => leads.found.keep(...a) },      // whom an answer found, for whoever asked (apps/5699101.found.js)
  talksBefore: (...a) => api.earlierTalks(...a),      // the talks a member had with a model or an agent before the one that asks it now (apps/3541686.chats.js)
  declined, learned,      // what they said no to before, and what they say that is worth remembering (apps/5699954.declined.js, apps/7723776.learned.js)
  handed: { waits: (...a) => agentTasks.waits(...a), of: (...a) => agentTasks.of(...a), answered: (...a) => agentTasks.answered(...a) },      // the tasks given to agents (apps/3897375.agents.js)
  lawFound: { told: (...a) => lawFound.told(...a), keep: (...a) => lawFound.keep(...a) },      // what an answer found that changed in the law (apps/9347229.found.js)
  // who makes an agent with whoever made it (apps/7694826.makers.js), and what others propose for one (apps/7775451.offers.js)
  crewed: { real: async ids => (await realPeople(ids)).human, away: me => social.hidden(me), offered: (...a) => proposals.ofAgent(...a), states: ids => tasks.states(ids),
    stripes: { of: async id => (await pms.ofApp('Stripe').catch(() => [])).filter(c => Number(c.creator) === Number(id)), client: id => pms.clientFor(id), currencies: async () => (await spacesApp.currencies()).map(c => c.code) },      // what an agent costs is paid into the Stripe account of whoever made it (apps/7694826.price.js)
    named: (id, agent, me) => { phone.tell(id, { title: Sx('SayNamedYouAMakerOf7l0c', "{} named you a maker of {}", me.name || me.handle, agent.name), body: Sx('SayYouCanChangeWhatGuidesItAndSayYesOrNoToWhatO924t', "You can change what guides it, and say yes or no to what others propose"), to: '/marketplace/@' + agent.handle, tag: 'maker' + agent.id }).catch(e => console.error('[agents] ' + quiet(e))); } },
  filesAmong: ids => filesAmong(ids),                         // which of these entities are files, for an intent still being written
  filesOf: async id => (await filesOn([id])).get(Number(id)) || [],      // the photos and videos an intent shows, in the order it references them
  // each version's score, as All Models adds it up from what Mench holds (apps/3895802.js): what @Auto's rules read
  scores: async () => new Map((await models.index(null)).models.filter(x => x.score !== null && x.h).map(x => [String(x.h).toLowerCase(), x.score])),
  settings: async () => { const ids = new Set(await quietIds()), loop = Number(await born.idOf(q, 'Loops').catch(() => 0)); if (loop) ids.add(loop); return ids; },      // (and @Loops: a loop is made by its member, never by an answer's own words)
  suggested: text => skills.suggested(text),                  // the line that makes an answer that says when to run a suggestion (apps/7704290.js)
  openBody: (row, me) => bodyFor(row, me) });      // a member's own connection to an AI app, and its answers
const openingKeys = require('./apps/3898679.keys');
// what each update of this code changed, as an intent on Mench (apps/6287.updates.js)
const updates = require('./apps/6287.updates')({ q, pool, pub, home: () => HOME.id, bosses: () => bosses(), client: id => pms.clientFor(id), models: ids => ai.modelsAmong(ids), log: line => console.log('[updates] ' + line) });
const numbersOfApps = require('./apps/7885069.apps')({ q, born });      // which numbers each app goes by, read from its code as it is written
const { appsOnIntent, opensOn, drawn, hasPage, windowOf, overOf, placeOf, hadAddress, shutTo: appShut, lookApps, tabsNow, views: appViews, ...appStore } = require('./apps/6287')({ APPS_HOME, EMAIL, PHONE, ai, q, shuts: () => shutToStrangers(), said: { now: () => saidApps.now(), opens: (b, me) => saidApps.opens(b, me) },
  parts: { services: (me, only) => pms.catalog(me, only), models: me => agents.tiles(me), linked: async me => new Set([...await pms.linked(me), ...(await agents.tiles(me)).filter(a => a.n).map(a => a.id)]), skills: me => skills.list(me, 1200), some: asked => skills.some(asked), counts: () => skills.counts(), inPlay: (me, ids) => skills.inPlay(me, ids), numbers: ids => numbersOfApps.of(ids), loops: (me, app) => loopTiles(me, app), goals: me => goals.tiles(me), rules: me => rules.tiles(me), aims: (me, ids) => goals.aims(me, ids),
    agents: me => ai.agents.shelf(me), agent: (me, id, clock, whose) => ai.agents.one(me, id, clock, whose), working: (...ids) => ai.agents.store.working(...ids), holding: id => ai.agents.store.holding(id), listed: ids => ai.agents.store.listed(ids), shelved: (me, names) => ai.agents.shelved(me, names), waits: me => adds.shown(me), updates: id => updates.of(id),
    shutOn: site => leadPages.shutOn(site), connections: (site, me, handle, req) => connectionsAt(site, me, req, handle), model: (me, req, handle) => agents.list(me, whereOf(req), handle), acts: adapter => acts.listOf(adapter),
    reads: async id => { const rows = await mench.intents(q, { id, if: OPEN.replace('$L', ':limits'), given: { limits: LIMITS } }, CARD); return (await present(rows))[0] || null; } } }); Object.assign(api, { apps: appStore.apps });      // the App Store
// An app has a view where it has a page of its own to open, the home page among them: only such an app stands in a left menu, and one without is not pinned as the entity or the intent it is either (apps/3904759.js)
const hasView = b => b === 'home' || hasPage(b, true), viewless = (kind, ids) => leftmenu.viewless(q, kind, ids, hasView);
// The agent that welcomes whoever signs in on a site for the first time, with a message (apps/7694826.greet.js). `welcomed`: whoever asks who they are is spoken to, where they have to be, and told where that stands
const greet = require('./apps/7694826.greet')({ q, pool, pub, LIMITS, makers: byWhom, agents: { store: ai.agents.store, doer: (me, a) => ai.agentDoer(me, a, false) }, tasks: async (site, me) => { const r = await tasks.list(site, me); return (r && r.tasks) || []; },
  today: async site => zones.today(q, Number(site.id)), dayOf: d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }), log: line => console.log('[agents] ' + line) });
async function welcomed(site, me) {
  if (!(await greet.due(site, me).catch(() => false))) return undefined;
  const { WelcomeWhoComesIn: by } = await Promise.race([sets.after('WhenSomebodyComesIn', { site, me }), new Promise(done => setTimeout(done, 2500, {}))]); return by ? await pathOf('Messages') + '/@' + by.agent.handle : undefined;      // (one that takes longer is written all the same, and waits in Messages)
}
// People and agents in one conversation: which of the agents there answers a message (apps/3541686.rooms.js)
const rooms = require('./apps/3541686.rooms')({ q, areAgents: ids => ai.agents.among(ids), usable: me => ai.agents.usable(me), sql: me => api.messageSql(me), work: async (me, a) => { const g = await guides.of({ id: a.id }, me); return [...g.skill, ...g.goal, ...g.rule].flatMap(x => [x.title, x.about]).filter(Boolean); } });
Object.assign(api, require('./apps/3541686.chats')({ CARD, GRANTED, goes: goingBy, greet: () => greet, rooms, names: () => namesMeant, LIMITS, NAMED, OPEN, T, ai, api,
  after: (...a) => sets.after(...a), made, pathOf, pool, present, q, quiet, reach, social, writeTo }));      // Messages: the chats of members
const { firstSteps, hostSteps } = require('./apps/3901319')({ ai, api, q, social, trending, readable: me => pms.readable(me) });      // First Steps, a host's too
// Messaging apps: what is sent through a connected number, the calls its service makes to Mench, which numbers are answered
// here, and the AI assistant of a WhatsApp number, asked with its member's own key.
const messaging = require('./apps/3541686.messaging')({ q, pool, pub, sentFrom: (...a) => savedReplies.tie(...a), sitekey: siteKey, keys, findMember: (field, text) => memberBy(q, field, text), pms, inbox, ai, reach, ofList: x => toList.became(x), log: m => console.log(m), moved: () => { beat.at = 0; }, hookBase: pms.hookBase, wait: Number(standIn('MSG_WAIT_MS')) || undefined, pace: Number(standIn('MSG_PACE')) || undefined,
  tell: (id, what) => phone.tell(id, what), homes: () => ({ portfolio, genie, skills, page: async tag => await pathOf('Messages') + (tag ? '/' + tag : '') }) });      // (homes: what the assistant of a number knows of the homes and the stays of its space, made further down)
const looked = new Map();                                  // searches and suggestions, so many a minute from one address
function mayLook(ip, now = Date.now()) {
  if (looked.size > 5000) for (const [k, v] of looked) if (now - v.at > 60000) looked.delete(k);
  const l = looked.get(ip);
  if (!l || now - l.at > 60000) { looked.set(ip, { at: now, n: 1 }); return true; }
  return ++l.n <= MAY.looks;
}
// Intents an hour for one member. Messages have a limit of their own: a conversation goes faster than writing intents. So have the fields of an intent, each of which is changed with a press or two
const ELSEWHERE = ['Messages', 'tasks', 'People', 'Goals', 'BusinessModel', 'Loops', 'BackgroundView', 'ClaudeCode'], mayIntent = often(() => MAY.intents, { of: { type: ID.INTENT, not: ELSEWHERE, anew: false } }), mayMessage = often(() => MAY.messages, { of: { type: ID.INTENT, app: 'Messages', anew: false } }), mayField = often(() => MAY.fields, { of: { type: ID.INTENT, not: ELSEWHERE, anew: true } });      // (ELSEWHERE: the apps whose intents have a count of their own, or are nobody's own hand)
const media = require('./apps/12524.js')({ log: line => console.log(line), store: () => fileStore });      // photos and videos: checked, cleaned, named by their hash, kept in S3
const copies = require('./apps/7880109')({ pool, store: media.apart, keys, compare: async run => { await openByTheirWords(run).catch(e => console.error('[refs] who may read what was not looked through: ' + quiet(e))); return { ...await require('./db/measure').compare(run), open: await readers.opened(run).catch(e => { console.error('[copies] what a deletion opened was not looked for: ' + quiet(e)); }) }; }, log: line => console.log(line), code: () => BUILD });      // a locked copy of all of Mench, every night, in that bucket
const mayUpload = often(() => MAY.files);                               // files a member sends in an hour
// Every photo and video is an entity on Mench. The entity is listed under @Image or @Video, its cover is the file's
// address, and links from the fields Mench has for it say what the file is, down to the SHA-256 of its bytes (apps/12524.facts.js). An intent shows a file by
// referencing that entity, never by holding the file's address. The same bytes sent again, by anyone, are the same entity:
// the file's name is its hash, so its address is the same, and the entity with that cover is found instead of written.
const FILE_KIND = { photo: ID.IMAGE, video: ID.VIDEO, audio: ID.AUDIO };   // @Image, @Video and @Audio (a voice note), and `document`, a PDF (@PDFDocument), found by the handle it was born with
const knowFiles = async () => { const id = Number(await born.idOf(q, 'PDFDocument').catch(() => 0)); if (id) FILE_KIND.document = id; };
const kindOfFile = k => (Object.entries(FILE_KIND).find(([, id]) => id === Number(k)) || ['photo'])[0];
// Agreements (apps/7660434.js): the form that asks for a signature, and the signatures an intent collected, for who wrote it or
// administers it
const agreements = require('./apps/7660434')({ pool, q, pub, LIMITS, OPEN, GRANTED, TITLE, manages: async (me, p) => !!(await tasks.adminOf(me, p).catch(() => false)), walkOf: (site, tag, who) => api.discover(site, tag, who), drive: () => drive, log: m => console.log(m) });
// My Data (apps/7663199.js): what a member brings in from other AI services, written as intents only they open, and its file kept
// sealed
const myData = require('./apps/7663199')({ pool, q, pub, reads: (rows, me) => readFor(rows, me), keys: async () => { await keys(); return keyring; }, ai: { apps: () => ai.apps(), mine: me => ai.mine(me), listedOn: a => ai.listedOn(a) }, context,
  fresh: me => isFresh(me), moved: () => { beat.at = 0; }, log: m => console.log(m), spaces: me => spaces.told(me) });
// ...and whoever asks for it erased
const erasing = require('./apps/7663199.erase')({ pool, q, after: (...a) => sets.after(...a), home: HOME.id, sites: async () => [HOME, ...(await loadSites()).filter(s => Number(s.id) !== HOME.id)], session, admins: ADMINS, powered: async id => !!(await rights.given(id)).powers, holds: id => HELD.has(id), mayErase: () => rights.who('MayEraseEntities'), lent: id => byLink.has(id), realPeople, limits: LIMITS, models: async () => (await api.aiSets()).flatMap(x => x.ids),
  connections: { remove: (me, handle) => pms.remove({ id: HOME.id }, me, { connection: handle, confirmed: true }) }, files: media, reached: async id => (await contactsOf(EMAIL, id)).length > 0, tell: (id, { subject, text, site = HOME }) => writeTo(id, { kind: 'safety', subject, text, site }),
  moved: () => { beat.at = 0; }, log: m => console.log(m) });
const { aiChats } = require('./apps/5992479')({ ai, api, myData, q });      // AI Chats
// Knowledge (apps/7694820.js): a file's words, or a page read from a web address, as a knowledge document in parts
const knowledge = require('./apps/7694820')({ pool, q, pub, manage, outbound: require('./outbound'), LIMITS, pms: () => pms, claims, context, about: { list: (...a) => contextApp.abouts(...a), id: (...a) => contextApp.aboutId(...a) }, log: line => console.log('[knowledge] ' + line) });
// Who makes an entity of a name they ticked, and how many an hour: as by hand (managing)
// who makes an entity by hand: whoever was given the key action @MayMakeEntities (rights.js), by themselves or through what acts for them; and while New Entity stands under a superpower, only who opens that.
// (An entity that something else brings along, an account, a photo, a lead, what a connection imports, is asked where that is done)
const mayMakeEntities = { make: async me => !!me && await rights.can(me.id, 'MayMakeEntities') && (!(await underPower('NewSource')) || rights.canOpen(me.id, 'NewSource')), once: async me => may(me, 'MayGoPastLimits') || (mayEdit(me.id) && (!(await isFresh(me)) || mayFresh(me.id, 'entity', MAY.freshEntities))) };
// Distill (apps/7694817.js): one of a member's models reads what they point at and breaks it into pieces to keep. `ai` is made further down, so it is read when it is used
const distillApp = require('./apps/7694817')({ pool, q, pub, ai: { aside: (...a) => ai.aside(...a), readAs: (...a) => ai.readAs(...a), pathUp: (...a) => ai.pathUp(...a), resolveModel: (...a) => ai.resolveModel(...a), modelChoices: (...a) => ai.modelChoices(...a), listener: (...a) => ai.listener(...a), hear: (...a) => ai.hear(...a) }, task: (site, me, text) => tasks.create(site, me, { text }),
  // the recordings of a member: one they sent themselves, by the entity it is; its bytes; and these in pieces an AI can be sent
  sounds: { file: async (me, handle) => { const [u] = await mench.entities(q, { named: handle, entity_creator: me.id }, 'id'), f = u && (await filesAmong([Number(u.id)])).get(Number(u.id)); return f && f.kind === 'audio' ? { ...f, id: Number(u.id) } : null; }, read: url => readKept(url, media.LIMIT.audio), pieces: (...a) => media.pieces(...a) },
  knowledge, about: { list: (...a) => contextApp.abouts(...a), id: (...a) => contextApp.aboutId(...a) }, LIMITS, things, freeHandle,
  entities: mayMakeEntities, webPages, log: line => console.log('[distill] ' + line) });
// Send to a List (apps/7817951.js): from the dropdown of an intent, its writer sends it by email or by text to a space they run or a list they made
const toList = require('./apps/7817951')({ q, pool, born, spaces, reach, Say: pub.Say, home: HOME.id, letter: mail.letter, members, as: asApp, log: m => console.log(m), stopping: () => !!stopping.at, wait: Number(standIn('LIST_WAIT_MS')) || undefined, pace: standIn('LIST_PACE_MS') ? { email: Number(standIn('LIST_PACE_MS')), text: Number(standIn('LIST_PACE_MS')) } : undefined,
  audience: async (me, id) => { const [n] = await mench.entities(q, { id }, 'id, entity_creator AS creator'); return n && (await reach.mayWrite(me))(n) ? [...await reach.standsFor(n.id)].filter(x => x !== Number(n.id)) : null; },
  intentOf: (me, id) => reader.run({ me }, async () => { const [r] = await mench.intents(q, { id }, 'id, hashtag, body, entity_creator AS creator'), [c] = await present([r], { embeds: 'page' }), plain = t => String(t || '').replace(/\u200b/g, '');
    return { hashtag: c.hashtag, title: plain(c.title), words: ownWords(plain(c.text)), photos: c.files.filter(f => f.kind === 'photo' && /^https:/.test(f.url)).slice(0, 12).map(f => f.url), on: (c.embeds || []).filter(x => !x.closed && x.title).slice(0, 40).map(x => ({ title: plain(x.title), hashtag: x.hashtag })), limited: !!c.secret }; }),
  quiet: () => Object.fromEntries([[UNTIL_BACK, 0], ...[...snoozes()].map(([id, months]) => [id, months * 30.44])]), tidy: (field, v) => field === PHONE ? siteKey.phone(v) : siteKey.email(v), whose: (field, v) => memberBy(q, field, v),
  me: memberAs,
  site: async id => { const s = (await loadSites().catch(() => [])).find(x => Number(x.id) === Number(id)); return s ? siteFor({ headers: { host: hostsOf(s)[0] } }) : null; },
  email: (id, m, list, site) => writeTo(id, { kind: 'newsletters', one: 'e' + list, subject: m.subject, text: m.text, html: m.html, site }), text: (phone, words, site, of) => sendText(phone, words, site, of),
  way: async site => { const via = await uses.through('texts', site.id).catch(() => null), conn = via && via.conn, aws = await awsOf(site.id).catch(() => null), back = aws && mailBack.get(aws.conn.id);
    return { conn: conn ? conn.id : 0, keeps: !back ? null : !!back.on && back.on.includes('BOUNCE'), text: !conn ? Sx('SayHasNoTwilioConnectionToTextThroughConnectOne9my5', "{} has no {Twilio} connection to text through. Connect one in {Connectors}, and set this site to use it", site.name) : (await pms.permOf(conn.id, 'PMSTexts')) !== 'write' ? Sx('SayMayNotSendItsTextsCallsAreBelowReadAndWriteI89ju', "@{} may not send: its Texts & Calls are below Read and write in {Connectors}", conn.handle) : '' }; } });
// The versions of an intent (apps/7775451.js): a new one saved, the ones before read and brought back, by whoever wrote the intent. What the site itself wrote is for whoever may change any intent
const writesIntent = async (p, me) => !!me && (Number(p.creator) === me.id || (Number(p.creator) === HOME.id && may(me, 'MayChangeIntents')) || !!(await tasks.adminOf(me, p).catch(() => false)) || !!(await ai.agents.crew.part(q, me, p).catch(() => false)) || !!(await changesRules(q, me, p).catch(() => false)));
const versions = require('./apps/7775451')({ q, pub, readAs: (...a) => ai.readAs(...a), owns: writesIntent,
  write: (site, me, body) => writeIntent(site, me, body), still: (id, text) => readers.still(id, text), limits: LIMITS, log: line => console.log('[versions] ' + line) });
// What others propose, for an intent or for an agent, and the yes or the no of whoever may change it (apps/7775451.offers.js)
// an article that many write together, and its parts (apps/44348.articles.js)
const articles = require('./apps/44348.articles')({ q, pub, writes: (me, row) => fields.writes(me, row), add: (...a) => fields.add(...a), write: (site, me, body) => writeIntent(site, me, body), propose: (site, me, b) => proposals.act(site, me, { do: 'propose', ...b }), waiting: (me, id) => proposals.openAt(id), readable: me => READABLE(me), person: async id => (await realPeople([id])).human.has(Number(id)) });
const proposals = require('./apps/7775451.offers')({ q, pool, pub, versions, parts: articles, readAs: (...a) => ai.readAs(...a), write: (site, me, body) => writeIntent(site, me, body), kinds: () => guides.kinds(), tell: (id, what) => phone.tell(id, what).catch(e => console.error('[proposals] ' + quiet(e))), log: line => console.log('[proposals] ' + line),
  agents: { every: () => ai.agents.every(), named: async (me, h) => { const want = String(h || '').replace(/^@/, '').trim().toLowerCase(); return (await ai.agents.usable(me)).find(a => a.handle.toLowerCase() === want) || null; }, speaks: (me, id) => ai.agents.speaks(me, id), makers: id => ai.agents.speaksOf(id) },
  editors: async p => [...new Set([...(Number(p.creator) === HOME.id ? await rights.who('MayChangeIntents') : [Number(p.creator)]), ...((await skills.ofTheSite(q, p).catch(() => false)) ? await rights.who('MayChangeRules') : [])])] });
// A skill as the file other AI agents read, SKILL.md (apps/7704290.files.js): taken out at an address of its own, and brought in by whoever read it first, for themselves, a space they run or an agent they make
const skillFiles = require('./apps/7704290.files')({ q, pub, born, guides, read: (site, tag, me) => documents.read(site, tag, me), write: (site, me, body) => writeIntent(site, me, body), log: line => console.log('[skills] ' + line),
  places: async me => { const p = await spaces.now(), { runs } = spaces.stand(p, me.id), makes = []; for (const a of await ai.agents.usable(me)) if (await ai.agents.speaks(me, a.id)) makes.push(a);
    return [{ handle: me.handle, name: me.name || me.handle, you: true, mark: [], reads: ';@' + me.handle }, ...spaces.order(p).filter(id => runs.has(id) && !p.byId.get(id).archived).map(id => p.byId.get(id)).map(s => ({ handle: s.handle, name: s.name, mark: [], reads: ';@' + s.handle })), ...makes.map(a => ({ handle: a.handle, name: a.name, agent: true, mark: ['@' + a.handle], reads: '' }))]; } });
// AI Edit (apps/7723500.js): from an intent's dropdown, a member's models write new versions of it, and of the intents inside it
const aiEdit = require('./apps/7723500')({ q, pub, versions, offers: proposals, readers, under: id => under(id), tree: (site, tag, me) => api.tree(site, tag, me, { own: true }), ai: { aside: (...a) => ai.aside(...a), readAs: (...a) => ai.readAs(...a), resolveModel: (...a) => ai.resolveModel(...a), modelChoices: (...a) => ai.modelChoices(...a) }, log: line => console.log('[aiedit] ' + line) });
// Of these links ({ type, entity_in, entity_out, creator, value }), the ones whose value everybody of `them` (readers.js, everyone) may read, as
// they read. As on the page of an entity: a value is for whoever may read private values, the member it is about and whoever wrote it; what a
// connection brought in is read by whoever reads that connection, signed in on the site, and what somebody changed of it by them. What no list shows is told to nobody.
async function valuesFor(rows, them, me) {
  if (!rows.length || them.open || them.far || them.who.length > 12) return [];
  await privateFields();
  const onSite = !!me && !me.viaKey && !me.viaLoop, others = []; for (const id of them.who.map(Number)) if (!(me && Number(me.id) === id ? readsPrivate(me) : await rights.can(id, 'MayReadPrivateValues'))) others.push(id);
  const brought = r => privateValues.imported.has(Number(r.entity_in));
  const keep = onSite && rows.some(brought) ? await Promise.all(others.map(async id => { const reads = await portfolio.valuesOf({ id, ...(await rights.of(id)) }).catch(() => null), of = new Set(((reads || {}).keepers || []).map(Number)); return r => of.has(Number(r.creator)) && reads.told(r.entity_in, r.creator, r.entity_out); })) : null;
  return rows.filter(r => !NOISE.test(r.value || '') && (brought(r) ? !!keep && keep.every((k, i) => k(r) || others[i] === Number(r.creator)) : !hiddenValue(r) && others.every(id => id === Number(r.entity_out) || id === Number(r.creator)))).map(r => ({ ...r, value: String(r.value) }));
}
// Context (apps/7723776.js): the context of any entity and any intent, as an AI is told it, and Optimize Context
const contextApp = require('./apps/7723776')({ pool, q, pub, context, past: () => until.past(), guides, manage, readers, under: id => under(id), theirSpaces: async me => (await spaces.told(me)).filter(t => t.opens),
  app: { makers: () => byRules(), reads: (rows, me) => bodiesFor(rows, me), names: async texts => { const at = await lookup(texts); return t => named(t, at); }, saidOf: id => appStore.saidOf(id), undone: (ids, me) => tasks.undone(ids, me), standing: (ids, me) => tasks.standing(ids, me), comesTo: (ids, me) => tasks.comesTo(ids, me), updates: (id, how) => updates.of(id, how),
    addresses: b => { const its = m => [...m.keys()].filter(p => String(appAt(p)).toLowerCase() === b.toLowerCase()).sort(); return { reads: its(READS), doors: its(DOORS) }; } },
  ai: { aside: (...a) => ai.aside(...a), readAs: (...a) => ai.readAs(...a), depthOf: (...a) => ai.depthOf(...a), toldOf: (...a) => ai.toldOf(...a), answeredFor: (...a) => ai.answeredFor(...a), resolveModel: (...a) => ai.resolveModel(...a), modelChoices: (...a) => ai.modelChoices(...a) }, log: line => console.log('[context] ' + line) });
// Model Arena (apps/7694832.js): the intents several models answered for a member, side by side. It reads what Mench holds and asks no model
const arenaApp = require('./apps/7694832')({ q, pub, ai: { traces: (...a) => ai.traces(...a), readAs: (...a) => ai.readAs(...a) }, log: line => console.log('[arena] ' + line) });
// Share Results (apps/7694844.js): a copy of a chat, an answer or a run, limited to whom its member chooses. `ai` and `pms` are made further down, so they are read when they are used
const shareApp = require('./apps/7694844')({ pool, q, pub, manage, ai: { readAs: (...a) => ai.readAs(...a), pathUp: (...a) => ai.pathUp(...a), answeredFor: (...a) => ai.answeredFor(...a) }, spaces: async me => (await spaces.told(me)).filter(t => t.opens), LIMITS, sign, files: { among: ids => filesAmong(ids), read: (url, most) => readKept(url, most), shrink: (...a) => media.shrink(...a), send: (...a) => sendSealed(...a) }, log: line => console.log('[share] ' + line) });
// Context Server (apps/7694841.js): what an AI app a member connected from outside Mench is given, and the lines it sends, which wait for them
const ctxServer = require('./apps/7694841')({ q, pool, pub, brings: me => agents.brings(me), limitsOf: ids => readers.limitsOf(ids), context, depth: me => ai.depthOf(me), connections: me => ai.connectionsFor(me), guard: me => ai.guardFor(me), spaces: me => spaces.told(me), keys: async me => (await keyList(me)).keys, partsOf: (id, me, only) => contextApp.partsOf(id, me, 'https://' + HOME.host, only),
  remove: (site, me, w) => manage.removeIntent(site, { id: me.id, admin: false }, String(w.id), { confirm: '#' + w.intent }), log: line => console.log('[contextserver] ' + line) });
const dataKept = new Map(), DATA = require('./numbers')({ kept: 'ImportedFilesKeptADay' });      // the files of imports a member sent to be kept, and how many of them in a day
function mayKeepData(id, kept = false, now = Date.now()) {      // kept: one was kept just now, and is counted
  const log = (dataKept.get(id) || []).filter(t => now - t < 86400000);
  if (kept) { if (dataKept.size > 5000) dataKept.clear(); dataKept.set(id, [...log, now]); return true; }
  return log.length < DATA.kept;
}
// Drive (apps/5990204.js): a member's files and the sheets, documents and presentations they opened of an intent
const maySheet = async (me, p) => !!me && !!p && (Number(p.creator) === me.id || readsPrivate(me) || !!(await tasks.adminOf(me, p).catch(() => false)));      // whose sheet a member may open: of an intent they wrote or administer, and any for whoever may read private values
const drive = require('./apps/5990204')({ pool, q, pub, LIMITS, OPEN, GRANTED, FILE_KIND, TITLE, credentials: async me => (await vaultList(me)).total, data: (me, before, n) => myData.files(me, before, n), agreements: (me, o) => agreements.folder(me, o), created: (me, before, n, only) => createdBy(me, before, n, { only, noFiles: true }), START: T.startEntity, maySheet, said: ids => fileFacts.about(ids), log: m => console.log(m) });
const IS_FILE = () => `EXISTS (SELECT 1 FROM mench.active_links k WHERE k.entity_in = ANY('{${Object.values(FILE_KIND).join(',')}}') AND k.entity_out = u.id AND k.entity_type = ${pub.INCLUDE} AND k.intent_in IS NULL AND k.intent_out IS NULL)`;
const { createdBy } = require('./apps/5736954')({ IS_FILE, ownWords, q });      // Recently Created
const discover = require('./apps/44328')({ pool, q, pub, LIMITS, OPEN, GRANTED, IS_FILE, noise, perStart: () => born.idOf(q, 'ViewPerStart'), sign: () => agreements.formId(), signature: body => agreements.compose(body), onSale: (run, root, id) => invoices.onSale(run, root, id) });      // walking a tree: start, next, skip, choose; once, or once per start
// ...and how often each page of a tree was opened by people who are not signed in: counted here, and written on Mench by the site itself (apps/44328.opened.js)
const pagesOpened = require('./apps/44328.opened')({ q, write: change => together(pool, change), walk: (site, tag) => api.discover(site, tag, null), list: () => born.idOf(q, 'OpenedByVisitors').catch(() => 0), log: line => console.log(line) });
const brokenPages = require('./apps/3904955.broke')({ came: errors.came, app: h => appDir.find(h) });      // what breaks on a page, on anybody's phone or computer
const slowOpenings = require('./apps/3904955.slow')({ q, write: change => together(pool, change), site: () => HOME.id, app: h => appDir.find(h), byAgent: agent => appDir.looks(agent), as: work => asApp('TestCases', work) });      // how long the apps take to open for whoever uses them
const slides = require('./apps/44172')({ q, home: () => HOME.id, page: (...a) => api.entity(...a), readable: me => READABLE(me), viewless: (kind, ids) => viewless(kind, ids), covers: async site => (site.covers ? covers.of(site) : []), imported: h => IMPORTED.test(h),      // Slide: what stands under an entity, gone through one at a time
  cards: async (ids, me) => present(await mench.intents(q, { id: ids, given: { limits: LIMITS } }, `${CARD}, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', me ? me.id : 0)} AS granted`), { lean: true }) });
const treeBuild = require('./apps/44335')({ q, pub, idsOf: born.idsOf, tree: (...a) => api.tree(...a), source: (...a) => api.source(...a), bodiesFor, forms: async () => ((await listUnder(ID.FORMS)) || { items: [] }).items, asks: discover.ASKS, within: (...a) => readers.within(...a), write: writeTogether, opened: (root, ids) => pagesOpened.of(root, ids) });      // a tree read with what each intent asks, and a draft of it written as one
const treeDrafts = require('./apps/44335.drafts')({ pool, q, forms: () => treeBuild.known(), page: (...a) => treeBuild.page(...a), begin: () => treeBuild.begin() });      // ...and what somebody built and has not published, which waits on Mench
const treeAI = require('./apps/44335.ai')({ ai: { aside: (...a) => ai.aside(...a), resolveModel: (...a) => ai.resolveModel(...a) }, source: (me, typed) => distillApp.sourceOf(me, typed), forms: async () => { const all = (await listUnder(ID.FORMS) || { items: [] }).items, known = (await treeBuild.known()).list; return known.map(f => ({ ...f, about: (all.find(x => x.handle === f.handle) || {}).about })); },
  drafts: treeDrafts, app: async () => ((await mench.entities(q, { id: ID.TREE_MAP }, 'handle'))[0] || { handle: 'TreeMap' }).handle, log: line => console.log('[tree] ' + line) });      // an AI model of a member's drafts a tree
// the task manager: tasks are intents that reference @todo, their states links of the four types under @TaskStatus
// (apps/3897375.js) AI Usage over a stretch of time: a member's own numbers, added up over the range the page asks for by their
// own clock. The choices are Mench's (@TimeRange, apps/3904641.js), and the page is answered with them, so it writes none of them
// itself. Asked with nothing, as the window of an AI app asks: everything, without the choices.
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
const calEvents = require('./apps/44349.events')({ q, pms, born, GRANTED, Say: pub.Say, log: m => console.log(m) });      // the events of the calendars a member connected
const treeOf = async name => { await legend(); return (legendHeld.trees || {})[name.toLowerCase()] || null; };      // a menu as Mench lists it (apps/7748583.js), for what the server decides by one
const calendar = require('./apps/44349')({ q, pool, LIMITS, OPEN, GRANTED, CARD, present, born, menu: treeOf, mineOpen: (...a) => tasks.mineOpen(...a), events: calEvents });      // every date that bears on a member
// Messages: what others did that concerns a member, and what they did that concerns others (apps/3541686.actions.js), beside what was said between them, each in its own conversation (apps/3541686.own.js)
const did = require('./apps/3541686.actions')({ q, LIMITS, OPEN, GRANTED, CARD, present, people: ids => api.messageEntities(ids), social, menu: treeOf, aiSets: () => api.aiSets(), stops: me => ai.stops(me), runs: (me, since) => loopsDid(me, since) });
const talks = require('./apps/3541686.own')({ q, pool, pub, api, actions: did, social, present, CARD, LIMITS, T, stops: me => ai.stops(me), loopStates: ids => loopsEnd(ids), waiting: me => atWork.asks(me), order: me => spacesApp.order(me), agents: me => ai.agents.shelf(me), log: m => console.log(m) });
const phone = require('./apps/3541686.phone')({ keeps, seed: async () => (await keys()).phones, home: Sx.late(() => 'https://' + HOME.host), Say: pub.Say, Refuse: pub.Refuse, log: m => console.log(m) });      // the phones and computers a member is told on
// What waits for somebody's yes (apps/10957.asks.js): a superpower that is asked for, and what somebody does who holds one with a yes first. Once it is said, it is done as they would have done it, by the same address
const yeses = require('./apps/10957.asks')({ q, pool, pub, rights, person: async id => (await isMember(id)) && (await realPeople([id])).human.has(Number(id)), send: (site, me, body) => sendMessage(site, me, body), settled: (site, me, key, id) => talks.act(site, me, key, 'done', { upTo: id }), log: m => console.log('[superpowers] ' + m),
  titles: async (me, tags) => { const rows = await mench.intents(q, { named: tags }, `p.id, p.hashtag, p.entity_creator AS creator, ${pub.TITLE_PLAIN('p.body')} AS body`), says = await bodiesFor(rows, me); return new Map(rows.map(r => [r.hashtag.toLowerCase(), says.get(String(r.id)) || ''])); },
  called: (rows, me) => importedNames(rows, me), as: id => wholeMember({ id }),
  run: async (on, as, path, body) => { const door = doorOf(path), site = await siteBy(on); if (!door) throw new pub.Say(Sx('SayNoSuchAddress', "No such address")); const doer = await appDir.find(doerOf(path)).catch(() => 0);
    return reader.run({ me: as }, () => applayer.as(doer, async () => { const r = await door.run(site, as, body, { req: { headers: {} }, res: { setHeader() {} }, rest: door.rest, from: '' }); beat.at = 0; countAnew(as); return r; })); } });
// what somebody saw as they pressed, in the words of their page (pressed, page/start.js): said beside a press that may have to wait for a yes
const seenAs = req => { try { return decodeURIComponent(String(req.headers['x-mench-saw'] || '')).slice(0, 2000); } catch (e) { return ''; } };
const atWork = require('./apps/7887041')({ q, CARD, present, names: ids => api.messageEntities(ids), ai: { workOf: (...a) => ai.workOf(...a) }, acts, spaces, agreements, offers: me => proposals.waiting(me), lefts: me => leftOver.waits(me), clashes: me => clashes.waits(me), checks: me => until.waits(me), questions: me => yesOrNo.waits(me), skills: async (me, counted) => { const [waits, worth] = await Promise.all([skills.waiting(me), counted ? 0 : keptSkills.offered(me)]); return { waits, worth, to: await partPath('Skill', 'PendingSkills', 'status') }; }, loops: me => loopsWork(me), underWay: me => pms.underWayOf(me), counts: (site, me, which, day) => menuCount.read(site, me, which, day, { whole: true }), log: m => console.log(m) });      // At Work: what is being done for a member, and what waits for their word
const tasksWith = other => require('./apps/3897375')({ doneByLoops: async me => ({ emailtasks: await emails.kept(me) }), pool, q, pub, LIMITS, OPEN, GRANTED, CARD, present, IS_FILE, readers, tree: (...a) => api.tree(...a), source: (...a) => api.source(...a), read: (...a) => api.sourceRead(...a), freeHandle,
  idsOf: born.idsOf, social, after: (...a) => sets.after(...a), ACTIVE, NOTIFY, members,
  asked: () => saidApps.asked(),              // the steps of the forms that write tasks: none of them is a step to check off (apps/7938657.js)
  asking: me => { const r = reader.getStore(); return !r || !r.me || r.me.id !== me.id || me.viaKey ? '' : r.all ? 'all' : 'own'; },      // that they ask for their own, on the site, and open any limited intent there, or those that are theirs to open
  spaceOrder: me => spacesApp.order(me),      // the spaces at the top of a member's list, in the order they gave them in Spaces
  besides: async (run, me, intent) => (await ai.agents.crew.part(run, me, intent)) || changesRules(run, me, intent),      // what guides an agent is changed by whoever makes that with its writer, and what the site works by by whoever was given that
  reports: (me, refs) => reportsOf(me, refs),      // what can be reported of the home it names
  buys: refs => supplies.buys(refs),      // whether it is an order of supplies, which a shop can be opened with
  comes: (me, refs, day) => homes.comes(me, refs, day),      // who comes next to that home
  called: (me, rows) => calledFor(me, rows),      // what that home is called to them
  learned: (me, ids) => keptSkills.at(me, ids), keptOf: (me, rows) => keptSkills.told(me, rows),      // what is known there, and which updates were kept as a skill
  as: (...a) => inNameOf(...a),               // the next of a task that repeats is written as whoever wrote the task
  ruledBy: () => byRules(), remove: (...a) => manage.removeIntent(...a),      // whose rules every task goes by, and how a space takes one of its own away
  agents: { among: (...a) => ai.agents.among(...a), named: async (me, handles) => { const want = new Set(handles.map(h => String(h).replace(/^@/, '').toLowerCase())); return (await ai.agents.usable(me)).filter(a => want.has(a.handle.toLowerCase())); }, near: me => ai.agents.close(me) },      // whom a task can be given to besides people
  ...other });      // (other: what a trial of it is handed instead)
const tasks = tasksWith({});
// A task given to an agent is begun by it in its time, and finished once it says so (apps/3897375.agents.js)
const agentTasks = require('./apps/3897375.agents')({ q, tasks, among: (...a) => ai.agents.among(...a), every: () => ai.agents.every(), ask: (...a) => ai.wake(...a), as: (...a) => inNameOf(...a), after: (...a) => sets.after(...a), publish: (...a) => writeIntent(...a), loopText: require('./apps/5699954.doing').loopText, names: (...a) => namesNow(...a),
  waiting: async (me, answers) => { const all = [...(await acts.asked(me, [answers].flat())).values()].flat(), n = state => all.filter(a => a.state === state && !a.keep).length; return { waits: n('waiting'), done: n('done'), over: n('over') }; }, log: line => console.log('[tasks] ' + line) });
// A task nobody has: everybody in its space is told by the agent of their site, as somebody leaves it and when it starts soon. One that changed by itself: whoever has it is told (apps/3897375.free.js)
const freeTasks = require('./apps/3897375.free')({ q, pool, idsOf: born.idsOf, tasks, agentOn: site => greet.on(site), siteOf: async id => { const s = (await loadSites()).find(x => Number(x.id) === Number(id)); return s && hostsOf(s)[0] ? siteFor({ headers: { host: hostsOf(s)[0] } }) : null; },
  email: (id, m) => writeTo(id, m), text: (id, { words, site, most }) => textTo(id, { kind: 'free', words, site, most }), tell: (id, what) => phone.tell(id, what), called: (me, rows) => calledFor(me, rows), as: (id, work) => reader.run({ me: { id, admin: false } }, work), at: async tag => await pathOf('tasks') + (tag ? '/' + tag : ''), log: line => console.log('[tasks] ' + line) });
const openSheets = require('./apps/13790.live')({ stopping: () => !!stopping.at }), left = req => () => !!(req.socket && req.socket.destroyed);      // a sheet that is open follows Mench: that of an intent, and the Editor of Listings. left: whether whoever asked is gone
Object.assign(api, require('./apps/13790')({ LIMITS, T, TITLE, agreements, hiddenValue, limitedOf, lookup, named, live: openSheets,
  privateFields, q, tasks, typesNow, asks: ids => discover.marksOf(ids), edits: { pool, manage, asks: ids => discover.marksOf(ids) } }));      // Sheet
// Mass Edit Links (apps/7686812.js): on an entity's page, the value of every line that gives it one in the intents that reference
// it, changed in one window and saved as an edit of each intent, by whoever may change both
const linkValues = require('./apps/7686812')({ pool, q, pub, Refuse: pub.Refuse, GRANT, TITLE_PLAIN: pub.TITLE_PLAIN, named, lookup, read: (rows, me) => readFor(rows, me),
  source: (...a) => api.source(...a), owns: changesEntity, adminOf: (me, p) => tasks.adminOf(me, p), ai: { smallest: (...a) => ai.smallest(...a), aside: (...a) => ai.aside(...a) }, log: line => console.log('[mass edit links] ' + line) });
// The fields of an intent (apps/4592.js): what each of its lines holds, and the change of one where it stands, as an edit of the intent
const fields = fieldLines({ q, pub, made, idsOf: born.idsOf, source: (...a) => api.source(...a), runs: (me, rows) => tasks.runsOf(me, rows), leads: (me, ids) => { const { runs } = spaces.stand(spaces.held(), me.id); return ids.some(id => runs.has(id)); }, limited: async id => (await limitedOf([id])).has(String(id)), opened: (rows, me) => mayOpen(rows, me), models: async () => new Set((await api.aiSets()).flatMap(x => x.ids.map(Number))),
  write: async (site, me, body, how) => { if (!mayField(me.id)) throw manyChanges(); return writeIntent(site, me, body, how); },
  again: async id => { const [c] = await present(await mench.intents(q, { id, given: { limits: LIMITS } }, `${CARD}, (${OPEN.replace('$L', ':limits')}) AS open`)); return c ? { now: { title: c.title, text: c.text, known: c.known, edits: c.edits } } : {}; } });
const merging = require('./apps/7688806')({ pool, q, pub, Refuse: pub.Refuse, born, ENTITY: ID.ENTITY, REMOVAL: pub.REMOVAL,
  holdsAll: async id => ADMINS.has(Number(id)) || (await holds(Number(id), 'SuperpowerOfIdeation').catch(() => true) && await isMember(Number(id)).catch(() => true)),      // (an app that stands under it is shut to whoever has it not, and holds nothing)
  extraNames: async () => Object.keys((await legend()).words).filter(k => /^icon/.test(k)),
  uniqueFields: () => uniq.fields(), lent: id => byLink.has(id),
  // who merges: whoever may take that key action, apps and the entities the code knows by name included
  superAdmin: async me => rights.may(me, 'MayMergeEntities'), powered: async id => await rights.kept(q, id) || !!(await rights.given(id)).powers,
  // after a merge the site reads again which entity each birth it knows is now, and every list and word it keeps
  after: async () => { await settleBirths(); kept.forget(); beat.at = 0; },
  log: line => console.log('[merge] ' + line) });
// Which live entity answers to each birth the code knows (born.settle): an app merged into an entity that is no app makes that
// entity the app. Read at a start and after each merge.
async function settleBirths() {
  const keys = [...drawn(), ...Object.keys(WORDS), ...menuTrees.entries()].map(k => String(k).toLowerCase());
  const heirs = await born.settle(q, { keys, apps: drawn() });
  if (heirs.size) console.log('[merge] ' + [...heirs].map(([id, b]) => 'entity ' + id + ' answers to @' + b).join(', '));
}
/* The left menus (apps/3904759.js): everyone's, a site's, a space's, and what a member pinned and sorted themselves. What can stand in one: the entries of everyone's,
   and every app of @apps, where it has a view of its own. Read once for everybody, as entities are; who is shown which is asked of `members` and `gated`. An app
   that is hidden from Apps stays in the menus that have it, and is offered where everyone's menu or a kind of the window (@AppKinds) holds it. The page where one signs in is none. */
const menuOffer = async () => { const all = await menuHolds(), kept = a => saidApps.kept(a.born); return all.some(kept) ? all.map(a => (kept(a) ? { ...a, kept: true } : a)) : all; };      // (one whose page is said in an intent kept to some, or that waits for a yes: apps/7938657.js)
const menuHolds = () => made('what a left menu can hold', async () => {
  const [list, apps, listed, kind] = [await leftmenu.list(q), new Map((await appViews()).map(a => [a.id, a])), await leftmenu.listed(q), await born.idOf(q, 'AppKinds').catch(() => 0)], out = [], seen = new Set(); let place = 0;
  const kinds = new Set((kind ? await mench.links(q, { entity_in: (await mench.links(q, { entity_in: kind, entity_type: pub.INCLUDE, alone: true }, 'entity_out')).map(r => r.entity_out), entity_type: pub.INCLUDE, alone: true }, 'entity_out') : []).map(r => Number(r.entity_out)));
  const put = (e, more) => { const a = apps.get(e.id) || {}, b = e.born || (listed.get(e.id) || {}).born; if (seen.has(e.id) || !hasView(b) || b === 'login') return; seen.add(e.id);
    out.push({ id: e.id, born: b, handle: e.handle, name: e.name, cover: e.cover, about: e.about || '', href: b === 'home' ? '/' : '/' + String(e.handle).toLowerCase(), members: !!(e.members || a.members), hidden: !!a.hidden, featured: a.featured || 0, ...more }); };
  for (const e of list) if (!Object.keys(e.says).length) put(e, { gated: '', everyone: ++place, offered: true });
  for (const a of apps.values()) if (a.status === 'live') put(a, { gated: a.power ? a.born : '', everyone: 0, offered: !a.hidden || kinds.has(a.id) });
  return out;
});
// The apps that are tabs of another, each with the one that stands for it: whoever had Payroll in their menu has Operations in its place
const menuTabs = () => made('the apps that stand for their tabs', async () => { const tabs = drawn().filter(overOf), ids = await born.idsOf(q, [...new Set([...tabs, ...tabs.map(overOf)])]); return new Map(tabs.map(b => [Number(ids[b]) || 0, Number(ids[overOf(b)]) || 0])); });
// an intent has no picture of its own: a hashtag, or the picture of the AI model it references
const { calledBy } = require('./apps/7697939');      // an intent by its hashtag, or by its title where that says nothing
const menuCover = `(SELECT coalesce(a.cover, '') FROM mench.active_links m JOIN mench.active_links i ON i.entity_in = ${ai.AI_APPS} AND i.entity_out = m.entity_in AND i.entity_type = ${pub.INCLUDE} AND i.intent_in IS NULL AND i.intent_out IS NULL
    JOIN mench.active_entities a ON a.id = m.entity_in WHERE m.entity_type = ${T.mention} AND m.intent_in = p.id AND m.entity_out IS NULL AND m.intent_out IS NULL ORDER BY m.id LIMIT 1) AS cover`;
// The views of a member as a left menu draws one that is pinned: a search of an app kept under a name (apps/3898679.views.js), and a tab of Messages (apps/3541686.views.js), each under the picture of its app
const menuViews = async me => { const [kept, tabs] = await Promise.all([savedViews.of(me), inboxViews.of(me)]), inbox = tabs.length ? Number(await born.idOf(q, 'Messages').catch(() => 0)) || 0 : 0, apps = new Map((await mench.entities(q, { id: [...new Set([...kept.map(v => v.appId), inbox].filter(Boolean))] }, `u.id, u.cover, ${born.BORN('u')} AS born`)).map(u => [Number(u.id), u])), of = id => apps.get(Number(id)) || {};
  return [...kept.map(v => ({ id: v.no, name: v.name, app: v.app, cover: of(v.appId).cover || '', on: v.on, more: v.more, typed: v.typed })), ...(inbox ? tabs.map(v => ({ id: v.id, name: v.name, app: of(inbox).born || 'messages', cover: of(inbox).cover || '', on: [], more: { view: String(v.id) }, typed: {} })) : [])]; };
const leftMenus = leftmenu({ q, pool, pub, freeHandle, views: menuViews, offer: menuOffer, stands: menuTabs, opens: rights.opens, openTo: (a, me) => saidApps.opens(a.born, me), boss: me => rights.may(me, leftmenu.STEPS.any), may: (step, me) => rights.may(me, leftmenu.STEPS[step]),
  runs: (me, site) => spacesApp.runsSpace(me, site).catch(() => false), as: id => wholeMember({ id }), bare: viewless, moved: () => { beat.at = 0; }, log: m => console.log(m),
  // the intents in these menus that this reader may open, asked each time: who reads an intent is never kept
  intents: (menus, me, eyes = me) => mench.links(q, { with: { p: 'intent_out' }, entity_in: menus, if: leftmenu.INTENTS('l') + ' AND ' + READABLE(me) }, `l.id, l.entity_type AS type, l.entity_in AS menu, l.intent_out, l.num, l.value, p.hashtag, ${TITLE('p.body', eyes)} AS title, ${menuCover}`, listOrder.LEADS('l')),
  placed: require('./apps/7661211').placed({ q, READABLE, TITLE, hands: byWhom, cover: menuCover }),      // and those that are widgets
  able: w => widgets.able(w),
  intentOf: async (tag, me) => (await mench.intents(q, { named: tag, if: READABLE(me), given: { limits: LIMITS } }, `p.id, p.hashtag, ${pub.TITLE_PLAIN('p.body')} AS title, ${OPEN.replace('$L', ':limits')} AS open, ${menuCover}`))[0] || null,
  // what an intent or an entity in a menu opens on, itself or an app (apps/3904759.pins.js)
  pins: require('./apps/3904759.pins')({ opensOn, led: ids => merging.mergedInto(ids), bare: viewless,
    entities: ids => made('the entities in left menus ' + ids.join(), async () => new Map((await mench.entities(q, { id: ids }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`)).map(u => [Number(u.id), u]))),
    // whether an app has something to show of one (apps/6287.js opensOn): a task for Tasks, a form for Forms, a sheet the reader may open, a space of theirs, a member to write to
    fit: async (a, kind, id, me) => kind === 'entity' ? (a.only === 'space' ? !!me && (await spaces.of(me)).in.has(id) : a.only === 'person' ? !!me && id !== me.id && await isMember(id) : true)
      : (!a.needs || (await mench.links(q, { intent_in: id, entity_in: a.needs, entity_type: T.mention }, '1', '', 1)).length > 0) && (a.only !== 'sheet' || await maySheet(me, (await mench.intents(q, { id }, 'id, entity_creator AS creator'))[0])) }) });
// one a pin in a menu leads to, by its name, where whoever asks may read it: { id }, or null
async function findFor(kind, name, me) { return (await (kind === 'intent' ? mench.intents(q, { named: name, if: READABLE(me) }, 'p.id') : mench.entities(q, { named: name }, 'id')))[0] || null; }
// what the profile of a site says of its left menu: { site, may, on, apps, widgets }, how many it holds. Null for an entity that is no site
async function siteMenuSaid(me, u) {
  const site = (await loadSites()).find(x => Number(x.id) === Number(u.id)); if (!site) return null;
  const at = { ...site, id: Number(site.id), host: hostsOf(site)[0] || '' }, h = await leftMenus.has(at, { me: 'all' });
  const apps = h.rows.filter(r => r.what === 'app').length; return { site: site.handle, may: (await leftMenus.rights(at, me)).site, on: apps > 0, apps, widgets: h.widgets.filter(w => w.on).length };
}
// the apps of a site's left menu, in its order, as everybody there has it: what its phone app holds too, where that is the same (apps/31916.js)
async function siteApps(id) {
  const site = (await loadSites()).find(x => Number(x.id) === Number(id)); if (!site) return [];
  const all = new Map((await menuOffer()).map(a => [a.id, a])); return (await leftMenus.has({ ...site, id: Number(site.id) }, { me: 'all', short: true })).rows.filter(r => r.what === 'app' && all.has(r.of)).map(r => ({ id: r.of, name: all.get(r.of).name }));
}
// What there is to go to by its name, of what a search finds: the people, the spaces, and the listings, guests and reservations of the
// booking systems its reader connected; then intents. The other entities (the site's own words, types of link, fields) stay with
// Search, and with whoever types a leading "@".
async function placesNamed(site, me, text) {
  const r = await api.search(site, text, me, true), every = String(text).trim()[0] === '@', p = await spaces.now(), real = (await realPeople(r.entities.map(u => u.id))).human, space = u => p.byId.get(Number(u.id));
  return { apps: r.apps || [], intents: r.intents.filter(x => x.hashtag), every, space, entities: r.entities.filter(u => every || u.opens || real.has(Number(u.id)) || space(u)) };
}
// What the search of the Left Menu window finds beside apps: people, spaces and intents; and any entity at all once it starts with @. `view` false: an app with nothing to open, which stands in no menu
async function menuFind(site, me, text) {
  const r = await placesNamed(site, me, text), found = { entity: r.entities.filter(u => r.every || !u.opens).slice(0, 8), intent: r.intents.slice(0, 6) }, bare = { entity: await viewless('entity', found.entity.map(u => u.id)), intent: await viewless('intent', found.intent.map(x => x.id)) };
  return { ok: true, found: [...found.entity.map(u => ({ key: '@' + u.handle, name: u.name || u.handle, cover: u.cover || '', pin: 'entity', space: r.space(u) ? r.space(u).people.size : undefined, view: bare.entity.has(Number(u.id)) ? false : undefined })),
    ...found.intent.map(x => ({ key: '#' + x.hashtag, name: calledBy(x.hashtag, x.title), pin: 'intent', about: x.title || '', view: bare.intent.has(Number(x.id)) ? false : undefined }))] };
}
// Close at hand, to pin with nothing typed: the spaces the member is in, and the intents they opened last
async function menuNear(site, me) {
  const how = await spaces.of(me), p = await spaces.now(), mine = [...how.in.keys()].map(id => p.byId.get(id)).filter(t => t && !t.archived).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 12);
  const seen = await q(`SELECT p.id, p.hashtag, ${pub.TITLE_PLAIN('p.body')} AS title FROM (SELECT l.intent_in, max(l.id) AS last FROM mench.active_links l WHERE l.entity_in = $1 AND l.entity_type = $2 AND l.intent_in IS NOT NULL AND l.entity_out IS NULL GROUP BY 1 ORDER BY 2 DESC LIMIT 60) v
      JOIN mench.active_intents p ON p.id = v.intent_in WHERE p.body IS NOT NULL AND ${READABLE(me)} ORDER BY v.last DESC LIMIT 18`, [me.id, T.seen]), bare = await viewless('intent', seen.map(x => x.id));
  return { ok: true, found: [...mine.map(t => ({ key: '@' + t.handle, name: t.name, cover: t.cover || '', pin: 'entity', space: t.people.size })), ...seen.filter(x => x.title && !bare.has(Number(x.id))).slice(0, 12).map(x => ({ key: '#' + x.hashtag, name: calledBy(x.hashtag, x.title), pin: 'intent', about: x.title }))] };
}
// What the field of the menu that pulls up on a phone finds (page/wholemenu.js): apps, then people, spaces and listings, then intents
async function menuGo(site, me, text) {
  const r = await placesNamed(site, me, text);
  return { apps: r.apps.slice(0, 5).map(a => ({ handle: a.handle, name: a.name, cover: a.cover, href: a.href })), entities: r.entities.slice(0, 6).map(u => ({ id: u.id, handle: u.handle, name: u.name || u.handle, cover: u.cover || '', opens: u.opens })), intents: r.intents.slice(0, 4).map(x => ({ hashtag: x.hashtag, title: x.title || '' })) };
}
// The site whose menu is meant: the one asked for by its handle, its name, its address or its number, or the one the member is on
async function menuSite(site, named) {
  const h = String(named || '').replace(/^@/, '').trim().toLowerCase(); if (!h || h === String(site.handle).toLowerCase()) return site;
  const all = await loadSites(), is = of => all.find(x => of(x).some(v => String(v || '').toLowerCase() === h)), found = is(x => [x.handle, x.id, ...hostsOf(x)]) || is(x => [x.name]); if (!found) throw new pub.Say(Sx('SayIsNotASite4dx1', "@{} is not {a site}", String(named).replace(/^@/, '')));
  return { id: Number(found.id), handle: found.handle, name: found.name, host: hostsOf(found)[0] || '', logo: Number(found.id) === HOME.id ? '/logo.svg' : found.cover || '' };
}
const entityTwins = require('./apps/7268')({ pulse: () => beat.v, q, quietEntities });      // Duplicate Entities: the entities that share a name
// what is near each home, and how far (apps/11256405.js)
const nearHomes = require('./apps/11256405')({ q, pool, site: () => HOME.id, freeHandle, moved: () => { beat.at = 0; }, log: line => console.log('[near] ' + line) });
const portfolio = require('./apps/3900176')({ q, pool, engine: pms.engine, readable: pms.readable, Say: pub.Say, Refuse: pub.Refuse, nearby: (...a) => nearHomes.told(...a), tasks, newSpace: (site, me, body) => spacesApp.act(site, me, { ...body, do: 'new' }), mates: (me, list) => spacesApp.mates(me, list), won: me => leads.won(me), tied: me => leads.tied(me), licensing: pms.licensing, cleaned: x => cleaned.of(x), log: m => console.log(m) });
const { IMPORTED, BROUGHT_IN, importedNames, importedBy, searchReady, ...searchApp } = require('./apps/7256')({ APPS_HOME, CARD, EMAIL, GRANTED,
  LIMITS, OPEN, PHONE, SECRET_FIELDS, T, TITLE, countsOf, followTypes, homeFeed, pms, pool, portfolio, present,
  privateFields, privateValues, q, quietEntities, slowPool, social, viewless, photoLines: { holds: (...a) => photoLines.holds(...a), told: (...a) => photoLines.told(...a) }, picture: c => fileUrl(c) }); Object.assign(api, searchApp);      // Search
// what is asked by the links: every one of a list of which these things are said, the homes and the guests of a member too (apps/7256.links.js)
const byLinks = require('./apps/7256.links')({ q, slow: async (sql, args) => (await (slowPool || pool).query(sql, args)).rows, portfolio: { listings: (...a) => portfolio.listings(...a), reservations: (...a) => portfolio.reservations(...a) }, apps: () => Number(APPS_HOME), Say: pub.Say, today: () => zones.today(q, 0) });
async function asksByLinks(me, asked) { let o = null; if (asked) { try { o = JSON.parse(asked); } catch (e) { o = 0; } } if (o === null) return { ok: true, ...(await byLinks.offers(me)) }; if (!o || typeof o !== 'object') throw new pub.Say(Sx('SayThatWasNotReadable', "That was not readable")); return { ok: true, ...(await byLinks.ask(me, o)) }; }
// The names that begin as was typed, for whoever may be offered them. among: SQL that keeps to some of them
const suggested = async (sign, typed, me, among = '') => pub.suggest(q, sign, typed, me, { reads: READABLE(me), names: [...given.TYPES(), NAMED], among: among + (sign === '#' ? await social.unheard(me) : await social.unmet(me, 'u', typed)), skip: quietEntities('u', typed, me && { id: me.id }), last: await things.unused('u', require('./apps/3895805.tally').SAYS),
  rank: sign === '@' ? await require('./apps/5736774.facts').rank(q, 'u') : undefined, also: sign === '@' ? await require('./apps/5736774.facts').called(q, [typed], { begins: true }) : undefined, after: sign === '#' ? require('./apps/7256').BROUGHT(await born.idOf(q, 'Skill')) : undefined });      // (whom they blocked, and who blocked them, is not among them; after: a skill of an app, behind what people wrote)
// The line over each list on the page of an entity and of an intent: what its words find there, and what it adds (apps/3898679.listbar.js)
const listBar = require('./apps/3898679.listbar')({ q, pub, idsOf: born.idsOf, parts: kind => pageMenu.parts(kind), runs: changesEntity, led: me => [...spaces.stand(spaces.held(), me.id).runs], makes: me => mayMakeEntities.make(me), once: async me => { if (!may(me, 'MayGoPastLimits') && await isFresh(me) && !mayFresh(me.id, 'entity', MAY.freshEntities)) throw manyChanges(); },
  sites: async () => (await loadSites()).map(s => Number(s.id)), manage, social, fields, write: (...a) => writeIntent(...a), importedBy, reads: me => READABLE(me), suggest: suggested, as: asApp });
// The cleaning fields of every listing Genie is on for, to whoever may run the checkout cleaning sync
async function checkoutSetup(me) {
  if (!me || me.viaKey) return { signin: true };
  if (!rights.may(me, 'MaySyncCleanings')) return { ok: false, error: rights.refused() };
  const got = await portfolio.cleaningSetup(me);
  if (!got) return { ok: false, error: Sx('SayYourReservationsAreStillBeingReadTryAgainInA5ht4', "Your {reservations} are still being read. Try again in a minute") };
  const l = got.listings;
  return { ok: true, genie: l.length, withTemplate: l.filter(x => x.template).length, listings: l };
}
// Every listing custom field of one listing (its handle), as the member's connections brought them in: each field its PMS
// has, with the value it holds for this listing or none
async function listingCustom(site, me, handle) {
  if (!me || me.viaKey) return { signin: true };
  if (!rights.may(me, 'MaySyncCleanings')) return { ok: false, error: rights.refused() };
  const [l] = await mench.entities(q, { named: String(handle || '').replace(/^@/, '').slice(0, 80) }, 'id, handle');
  if (!l) return { ok: false, error: Sx('SayNotFound', "Not found") };
  const keepers = (await portfolio.keepersOf(me)).map(Number);
  const all = await pms.customFields(site, me, ''), kind = (all.kinds || []).find(k => k.born === 'ListingCustomFields');
  const entities = kind ? kind.entities : [], ids = entities.map(u => Number(u.entity.id)).filter(Boolean);
  const vals = new Map();
  if (ids.length && keepers.length) for (const r of await mench.links(q, { entity_out: l.id, entity_in: ids, entity_creator: keepers, entity_type: pub.INCLUDE, alone: true }, 'l.entity_in, l.value, l.entity_creator AS creator', 'l.id DESC'))
    if (!vals.has(Number(r.entity_in))) vals.set(Number(r.entity_in), { value: String(r.value ?? ''), by: Number(r.creator) });
  return { ok: true, listing: l.handle, fields: entities.map(u => ({ field: u.entity.name || u.entity.handle, handle: u.entity.handle, value: (vals.get(Number(u.entity.id)) || {}).value || '' })) };
}
// Checkout cleaning tasks kept in step with the reservations (apps/7691979.checkout.js), by a loop that references @CheckoutCleaningSync, or
// by hand Domains (apps/7763693.js): a member's own domain, from typed to live with nobody in between
const domainLab = DEV && process.env.DOMAINS_STAND_IN ? require(process.env.DOMAINS_STAND_IN) : {};      // on a developer's machine: a stand-in for DNS, Render and the outside world
const domains = require('./apps/7763693')({ q, pool, pub, born, uses, pms, tasks, sites: loadSites, forget: () => { kept.forget('the sites'); beat.at = 0; }, freeHandle, menu: (run, o) => leftMenus.begin(run, o), token: websiteToken, guard: (me, text) => social.guard(me, text), person: async id => (await realPeople([id])).human.has(Number(id)), HOME, who: rights.who,
  email: async (id, subject, text) => !(await writeTo(id, { kind: 'domains', subject, text })),
  Resolver: require('dns').promises.Resolver, service: async () => process.env.RENDER_SERVICE_ID || '', target: { get host() { return (process.env.RENDER_EXTERNAL_HOSTNAME || HOME.host).toLowerCase(); }, get ip() { return homeIs.ip; } },
  answers: async (host, handle) => { const r = await require('./outbound').call('https://' + host + '/api/site', { ms: 9000, most: 400000 }); return r.status === 200 && !!r.data && String(r.data.handle || '').toLowerCase() === String(handle).toLowerCase(); },
  log: line => console.log('[domains] ' + line), ...domainLab });
// What a domain is, asked while it is typed: a few times a second at the most for one member, since each question goes out to name servers
async function domainLook(me, typed) { if (!mayLook('domain:' + me.id)) return { ok: false, bad: 'busy', say: Sx('SayTooManySearchesTryAgainInAMinute97oz', "Too many searches. Try again in a minute") }; return domains.look(me, String(typed).slice(0, 300)); }
// What a site can be for, each with the left menu it is given when it is made (apps/3904759.js begin), as the site will draw it
async function domainKinds() {
  return Promise.all((await domains.kinds()).map(async ({ apps, out, ...k }) => ({ ...k, menu: (await leftMenus.first(apps.map(a => a.id), out)).map(({ name, cover }) => ({ name, cover })) })));
}
const checkout = require('./apps/7691979.checkout')({ q, pool, pub, portfolio, tasks, present, CARD, idsOf: born.idsOf, read: (...a) => api.sourceRead(...a), members, speaks: space => freeTasks.speaks(space), after: (...a) => sets.after(...a), duty: (...a) => workload.duty(...a), says: (me, loop) => loopSaysOf(me, 'CheckoutCleaningSync', loop), log: m => console.log(m) });
// Workload, a tab of Tasks: who has how much to do this week, and who is off, which the loops that give cleanings ask (apps/11662710.js)
const workload = require('./apps/11662710')({ q, pub, tasks, idsOf: born.idsOf, accounts: async ids => (await realPeople(ids)).human, publish: (site, me, text) => pub.publish(pool, q, { site, me, text }), remove: (site, me, id, tag) => manage.removeIntent(site, me, id, { confirm: '#' + tag }), log: m => console.log(m) });
// and what else follows a stay, by a loop that references one of the works under @WorkThatFollowsAStay (apps/7691979.follows.js)
const follows = require('./apps/7691979.follows')({ q, pub, portfolio, tasks, idsOf: born.idsOf, checkout, reads: me => READABLE(me), tagOf: tag => born.tagOf(q, tag), accounts: async ids => (await realPeople(ids)).human, says: me => loopSaysOf(me, 'CheckoutCleaningSync'), log: m => console.log(m) });
// Task Mapper: every checkout of the Genie listings beside its cleaning task, and the tasks that were cancelled or moved
// (apps/7691979.js)
const taskMapper = require('./apps/7691979')({ q, portfolio, tasks, says: me => loopSaysOf(me, 'CheckoutCleaningSync') });
const wayIn = require('./apps/7691979.wayin')({ q, born, portfolio, tasks, memberAs });      // the way into a home, for whoever cleans it today
// Payroll (apps/7687070.js): the payrolls of a company, from what its people did and what was logged and approved. `accounts`: which of some entities have an account
const accounts = async ids => new Set(ids.length ? (await mench.links(q, { entity_type: pub.INCLUDE, entity_in: await members(), entity_out: ids, alone: true }, 'DISTINCT entity_out AS id')).map(r => Number(r.id)) : []);      // which of some entities are members
const payroll = require('./apps/7687070')({ q, pool, pub, spacesApp, portfolio, idsOf: born.idsOf, OPEN, LIMITS, GRANTED, present, tasks, read: (...a) => api.sourceRead(...a), accounts, log: m => console.log(m) });
// Leads, a tab of People: whom a member wants to win (apps/5699101.leads.js)
const earns = require('./apps/5699101.earns')({ q, born, paces: (...a) => portfolio.paces(...a) });      // what homes of a kind earned: what an estimate rests on
// What a space wants to reach, each goal a task with its key results (apps/9884069.js); and how it makes its living, on the nine blocks of a canvas (apps/9884071.js)
const goals = require('./apps/9884069')({ q, pool, pub, tasks, reads: me => READABLE(me), source: (...a) => api.sourceRead(...a), guard: (me, text) => social.guard(me, text), changed: () => { beat.at = 0; }, log: line => console.log('[goals] ' + line), as: id => memberAs(id),
  // what a key result takes by itself: the homes and stays of Monthly Report, and the ratings of Reviews (apps/9884069.numbers.js)
  numbers: require('./apps/9884069.numbers')({ q, read: (me, wait) => reports.read(me, wait), ratings: (me, how) => portfolio.ratings(me, how), conns: me => pms.readable(me), direct: channels => reconcile.direct(channels), key: ch => require('./apps/3900264.bookings').siteOf(ch), answered: (me, how) => guestCare.answered(me, how), quick: async me => (await rights.can(me.id, 'MayRunTestCases') ? slowOpenings.how() : null), emails: (me, how) => emails.inTime(me, how) }),
  // the skills, open to everybody, that people and spaces go by: what they wrote and what they took on; and each of them as one member reads it, and whether they took it on
  goes: async who => { const out = new Map(); for (const id of who) { const g = await guides.of({ id }, null); out.set(id, [...g.skill, ...g.rule].filter(x => !x.limited).map(x => x.id)); } return out; },
  skills: async (ids, me) => { const on = await guides.skillsAmong(ids), rows = on.size ? await mench.intents(q, { id: [...on], if: READABLE(me) }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator') : [], words = rows.length ? await bodiesFor(rows, me) : new Map(), took = new Set(me ? (await taken.of([me.id])).map(x => x.id) : []);
    return rows.map(r => { const text = words.get(String(r.id)); return text ? { id: Number(r.id), tag: r.hashtag, title: text.split('\n')[0].replace(/\u2060/g, '').trim(), took: took.has(Number(r.id)) || undefined, mine: (me && Number(r.creator) === me.id) || undefined } : null; }).filter(Boolean); } });
const canvas = require('./apps/9884071')({ q, pool, pub, reads: me => READABLE(me), LIMITS, source: (...a) => api.sourceRead(...a), archive: (site, me, id, tag) => manage.removeIntent(site, me, id, { confirm: '#' + tag }), changed: () => { beat.at = 0; }, log: line => console.log('[business model] ' + line) });
const leads = require('./apps/5699101.leads')({ q, pool, pub, born, mine: me => spacesApp.brief(me), homes: async me => ((await homes.of(me)) || {}).rows || [], called: { Landlords: me => directRentals.named(me), LicenseHolders: me => portfolio.heldBy(me) }, crew: { held: () => ai.agents.store.held(), linked: (...a) => ai.agents.store.linked(...a), short: a => ai.agents.store.short(a), uses: (me, a) => ai.agents.usesOf(a, me) }, tell: what => sets.after('WhenALeadComesIn', what), pathOf, siteOf, said: lead => leadPages.said(lead), answers: async (me, a) => { const m = await ai.agents.modelOf(me, a); return m ? { h: m.handle, name: m.name } : null; }, reads: me => ({ sql: `(p.entity_creator = :me OR ${GRANTED('p', ':me', me.id)})`, given: { me: me.id } }),
  remove: (...a) => manage.removeIntent(...a), log: m => console.log(m) });
const homes = require('./apps/3900242.homes')({ q, around: me => pms.around(me), choices: (...a) => portfolio.genieChoices(...a), stays: me => portfolio.stays(me, { wait: 2500 }) });      // the homes a report may be of
// one intent a member may open, as a card, or null
const cardFor = async (me, tag) => { const rows = await mench.intents(q, { named: tag, if: READABLE(me), given: { limits: LIMITS } }, `${CARD}, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', me.id)} AS granted`); return rows.length ? (await present(rows))[0] : null; };
// A message that becomes a task, in one press (apps/3897375.said.js), and the task each message of a conversation became
const saidTasks = require('./apps/3897375.said')({ q, Say: pub.Say, Refuse: pub.Refuse, tasks, thread: async (...a) => sentFiles.shown(await inbox.thread(...a)), fixes: (site, me, about) => saidApps.report(site, me, 'fix', about), homes, todo: () => born.idOf(q, 'todo'), again: async () => Object.values(await born.idsOf(q, Object.values(require('./apps/3897375.repeats').WAYS))).map(Number).filter(Boolean), titled: rows => pub.titled(q, rows), TITLE: pub.TITLE_PLAIN('p.body'), bookings: () => born.idOf(q, 'Reservations'), loops: () => born.idOf(q, 'loops'), conns: me => pms.readable(me), opens: me => READABLE(me), card: (...a) => cardFor(...a) });
// what a loop, an agent or somebody else asks a member, to be answered with yes or no (apps/7756197.js)
const yesOrNo = require('./apps/7756197')({ q, pool, born, Say: pub.Say, Refuse: pub.Refuse, said: (...a) => olderWords.heard(...a) });
// the names that still say what something was called before: a loop finds them, and a yes changes them as whoever said it (apps/7780728.older.js)
const olderWords = require('./apps/7780728.older')({ q, born, asks: yesOrNo, save: (site, me, id, body) => manage.saveEntity(site, me, id, body), can: (id, action) => rights.can(id, action),
  unask: (site, by, x) => manage.removeIntent(site, { id: by, admin: false }, String(x.id), { confirm: '#' + x.tag }), log: line => console.log(line) });
// what an answer of an AI model leaves to whoever asked: a step that becomes a task by one press, a question to be answered, and what is not needed (apps/7880038.left.js)
const leftOver = require('./apps/7880038.left')({ q, born, Say: pub.Say, Refuse: pub.Refuse, answeredFor: (...a) => ai.answeredFor(...a), tasksOf: (...a) => saidTasks.of(...a), readable: id => READABLE(id ? { id } : null), titled: rows => pub.titled(q, rows), TITLE: pub.TITLE_PLAIN('p.body') });
// A message that AI models and agents remember, in one press (apps/3541686.remember.js)
const namesOfTheirs = require('./apps/3541686.names')({ homes, people: me => theyMean.peopleOf(me), projects: me => theyMean.theirs(me), away: me => social.hidden(me) });      // the names offered as somebody writes in Messages
const remembers = require('./apps/3541686.remember')({ q, pool, pub, Say: pub.Say, Refuse: pub.Refuse, thread: (...a) => inbox.thread(...a), card: (...a) => cardFor(...a), homes, called: (...a) => calledFor(...a), own: async text => api.apart(await api.ofItself(), text).text, robots: async () => new Set((await api.aiSets()).flatMap(s => s.ids.map(Number))), bookings: () => born.idOf(q, 'Reservations'),
  list: () => born.idOf(q, 'RememberedFrom'), opens: me => READABLE(me), guard: (...a) => social.guard(...a), remove: (site, me, x) => manage.removeIntent(site, me, x.id, { confirm: '#' + x.tag }) });
// Why a member declined what an AI model proposed, and the rule that is made of it (apps/5699954.why.js)
const whyNot = require('./apps/5699954.why')({ q, pool, pub, Say: pub.Say, acts, sets: () => api.aiSets(), spokenBy: ids => api.spokenBy(ids), may: me => rights.may(me, 'MayWriteSkills'), opens: me => READABLE(me), guard: (...a) => social.guard(...a) });
// The pages a space has for whoever has no account, which send it leads (apps/5699101.pages.js)
const leadPages = require('./apps/5699101.pages')({ q, pool, pub, born, leads, earns, forms: { anybody: key => forms.anybody(key) }, homes: async me => ((await homes.of(me)) || {}).rows || [], memberAs, siteOf, pathOf, as: asApp, tell: what => sets.after('WhenALeadComesIn', what), sign, agents: ai.agents, converse: (...a) => ai.converse(...a), portfolio, log: m => console.log(m),
  mail: async (to, x) => { if (await reach.never(to)) return; await mailOut(to, { ...x, asks: true }, 'a guest'); await reach.wentOut(await memberBy(q, EMAIL, to), 'email', 'GuestList'); } });
const madeFrom = require('./apps/7938657.from')({ q, born, opens: me => READABLE(me) });      // the task a report of a home is sent from, and the cleaning of a stay
const expenses = require('./apps/7703504')({ q, pub, payroll, homes, from: madeFrom, asks: me => forms.says(me, 'Expenses'), kinds: async () => [FILE_KIND.photo, FILE_KIND.document].filter(Boolean), files: ids => filesAmong(ids), log: m => console.log(m) });      // Expenses
const directRentals = require('./apps/7816010')({ q, pool, pub, portfolio, born, people: me => leads.tied(me) });      // Arbitrage
// what each currency is worth in US dollars, read once every few hours (apps/7970176.js, @JobExchangeRates), and Financials, which adds up by it
const ratesOf = require('./apps/7970176'), rates = ratesOf({ q, pool, site: () => HOME.id, by: () => born.idOf(q, 'Financials'), moved: () => { beat.at = 0; return pulse(); }, turn: () => jobs.turn('JobExchangeRates'), ...(process.env.RATES_BASE ? { ask: require('./apps/3900164.said').stoodIn(process.env.RATES_BASE) } : {}) });
const financials = require('./apps/7930776')({ pub, portfolio, rates });
const reconcile = require('./apps/7930782')({ q, pool, pub, pms, portfolio, rates, born, byWhom: byRules, tasks, change: fields.change, writes: fields.writes, file: require('./apps/7930782.file')({ q, pub, pms, log: m => console.log(m) }), disputed: me => disputes.kept(me), log: m => console.log(m),      // Payout Monitor, and the tasks that ask for what is overdue
  notes: require('./apps/7930782.notes')({ q, pub, born, spaces, readable: id => READABLE({ id }), says: (rows, me) => bodiesFor(rows, me), write: (site, me, text) => writeIntent(site, me, { text }, { formed: true, saysWho: true, asksNobody: true }) }),
  asking: { OPEN, LIMITS, GRANTED, read: (...a) => api.sourceRead(...a), accounts, all: async (site, channel) => { const at = await pathOf('Reconciliation'); return hostOf(site) + at + (at.includes('?') ? '&' : '?') + 'owed=late&by=' + channel; } } });
const disputes = require('./apps/20326.disputes')({ q, pool, pub, pms, tasks, born, read: (...a) => api.sourceRead(...a), accounts, paidFor: (me, list) => reconcile.paidFor(me, list), OPEN, LIMITS, GRANTED, log: m => console.log(m) });      // a task for each payment somebody disputes at their bank
const emails = require('./apps/3904529.tasks')({ q, tasks, inbox, engine: pms.engine, ai: { aside: (...a) => ai.aside(...a) }, born, accounts, reads: me => READABLE(me), log: m => console.log(m) });      // a task of each email that wants something done by a day
const cashflow = require('./apps/12779729')({ q, pool, pub, born, payouts: reconcile, rents: directRentals, payroll, rates, currencies: () => spacesApp.currencies(), readable: id => READABLE({ id }), write: (site, me, text) => writeIntent(site, me, { text }, { formed: true, saysWho: true, asksNobody: true }), remove: (...a) => manage.removeIntent(...a), change: fields.change, byWhom: byRules, weekStart: async me => (await calendar.settings(me)).weekStart, log: m => console.log(m) });      // Cash Flow: what comes in and goes out, week by week
const pace = require('./apps/7930787')({ q, pool, pub, pms, portfolio, born, byWhom: byRules, log: m => console.log(m) });      // Pace Report
const reports = require('./apps/7966592')({ q, pool, born, pub, portfolio, goals: pace, rates, payouts: reconcile, payroll, billing: { feesIn: (...a) => genieBilling.feesIn(...a) }, log: line => console.log(line) });      // Monthly Report: a month of the homes, beside their goals, and what became of its payouts
const mapping = require('./apps/3900242')({ q, pool, pub, portfolio, born });      // Mappings, a tab of Listings: what ties listings to one another, and where it comes from
const listingEditor = require('./apps/3900242.editor')({ q, pub, pms, portfolio, born, live: openSheets });      // Editor, a tab of Listings: many listings changed at once, at their PMS
// The apps that have no code of their own: what each shows is said by an intent on Mench (apps/7938657.js), Order Supply and Request Fix among them. An intent written with one is written as any other: what it sets off follows
const genieAt = async () => { const s = (await loadSites()).find(x => x.genie); return s ? { name: s.name, url: hostOf({ host: hostsOf(s)[0] }) } : null; };      // the site that shows what Genie does
const genieLaw = require('./apps/9347229')({ q, born, byWhom, ai, pub, genie: genieAt, log: m => console.log(m) }), plainLaw = require('./apps/9347229.plain')({ law: genieLaw, home: atHome, genie: genieAt, esc: s => esc(s) }), manyLaws = require('./apps/9347229.many')({ q, pool, pub, born, log: m => console.log(m) });      // Genie Law: the law of short-term rentals, place by place
const lawCheck = require('./apps/9347229.check')({ q, born, law: genieLaw, log: m => console.log(m) }), lawFound = require('./apps/9347229.found')({ q, pool, pub, born, law: genieLaw, check: lawCheck, homes: me => homes.of(me), agents: () => ai.agents, can: rights.can,
  write: (site, me, body) => writeIntent(site, me, body, { formed: true }), loops: me => loopsOfApp(me, 'GenieLaw'), log: m => console.log(m) }), lawSecond = require('./apps/9347229.second')({ q, born, law: genieLaw, check: lawCheck, found: lawFound, ai, log: m => console.log(m) });      // whether its official pages changed, what is to be said otherwise once somebody says yes, and its rules read a second time by an AI model
const ties = require('./apps/3904406.ties')({ q, pool, born, ai, things, engine: pms.engine, portfolio, tasks, tied, home: () => HOME, readable: id => READABLE(id ? { id } : null), limits: LIMITS, stopping: () => !!stopping.at, log: m => console.log(m) });      // the links that say what one thing on Mench has to do with another: a loop's work
const photoLines = require('./apps/3904406.shows')({ q, pool, born, ai, kinds: () => [FILE_KIND.photo, FILE_KIND.video], files: ids => filesAmong(ids), seen: (a, who) => FILE_SEEN(a, who), stopping: () => !!stopping.at, log: m => console.log(m) });      // what a photo or a video shows, in words: a loop's work, read by whoever may see the photo
const clashes = require('./apps/3904406.holds')({ q, pool, born, ai, home: () => HOME, readable: id => READABLE(id ? { id } : null), can: (id, action) => rights.can(id, action), gone: () => tied.gone(), past: () => until.past(), people: async ids => (await realPeople(ids)).human, runs: (me, rows) => fields.run(me, rows, r => r.body), versions, stopping: () => !!stopping.at, log: m => console.log(m) });      // which of two holds that cannot both: a loop finds them, and their writer says it in At Work
const homeTables = require('./apps/7938657.homes')({ q, born, engine: pms.engine, portfolio, editor: listingEditor, pages: (...a) => pms.listingPages(...a), Say: pub.Say, Refuse: pub.Refuse });      // an app whose page is a table of homes
const listedApps = require('./apps/7938657.list')({ homes: homeTables, q, Say: pub.Say, Refuse: pub.Refuse, seen: (a, mine) => FILE_SEEN(a, mine), brought: a => BROUGHT_IN(a), secret: async () => { await privateFields(); const shut = new Set([EMAIL, PHONE, ...privateValues.listed]); return l => hiddenValue(l) || shut.has(Number(l.entity_in)); },
  links: { add: (...a) => manage.addLink(...a), set: (...a) => manage.setLink(...a), out: (...a) => manage.unlink(...a) }, propose: (...a) => factCheck.act(...a) });      // an app whose page is a list of what stands on Mench
const saidApps = require('./apps/7938657')({ listed: listedApps, from: madeFrom, laws: genieLaw, comesTo: (ids, me) => tasks.comesTo(ids, me), q, pool, home: () => HOME.id, born, pub, spacesApp, homes, present, marksOf: ids => discover.marksOf(ids), CARD, LIMITS, OPEN, GRANTED, seen: (a, mine) => FILE_SEEN(a, mine), reads: (row, me) => bodyFor(row, me), write: (site, me, text, guest) => (guest ? writeAsGuest(site, me, text) : writeIntent(site, me, { text }, { formed: true })),
  change: (site, me, id, text) => pub.publish(pool, q, { site, me, text, edit: id, trusted: true }), source: (...a) => api.sourceRead(...a), files: ids => filesAmong(ids), IS_FILE,
  created: createdBy, keeper: id => visits.keeper(id), perPage: async () => (await legend()).perPage, placeOf: (b, handle) => (hasPage(b) ? placeOf(b, x => (x === b ? handle : ((legendHeld.data || {}).words || {})[x] ? legendHeld.data.words[x].handle : x)) : ''), apps: APPS_HOME, byWhom, offer: { kinds: () => adds.groupsOf('view'), yes: me => adds.mayAnswer(me, 'view'), put: (...a) => adds.offer(...a) }, moved: first => { if (!first) kept.forget('the legend'); kept.forget('whom each thing of the site is open to'); }, log: m => console.log(m) });
const howThere = require('./apps/5709957.how')({ q, LIMITS });      // how a home gets on each channel, for what is missing in Channels
const supplies = require('./apps/7703601')({ q, pool, pub, tasks, homes, reads: me => READABLE(me), moneyOf: async code => ((await rates.of([])).get(code) || { id: 0 }).id, log: m => console.log(m) });      // Order Supply: an order at a shop, with everything in its cart
const dayPlan = require('./apps/11663436')({ q, pool, tasks, portfolio, homes, memberAs, offs: () => workload.offs(), log: m => console.log(m) });      // Day Plan: who goes where on a day, and in which order
/* What a member can report from a task that names a home, such as its cleaning: the home as the forms know it (apps/3900242.homes.js), and those of the apps under @TaskReports that take a report of it from them (Inventory, where something is
   set there). Nothing where the task names none of the homes they look after, or none of these apps is theirs, as in a company that does not work with them */
const REPORTS = { fix: (me, home) => saidApps.takes(me, 'fix', home), supplyorders: (me, home) => saidApps.takes(me, 'supplyorders', home), expenses: (me, home) => expenses.takes(me, home), inventory: (me, home) => inventory.takes(me, home) };
async function reportsOf(me, refs) {
  const home = await homes.among(me, refs), may = home ? (await Promise.all(Object.entries(REPORTS).map(async ([key, takes]) => (await takes(me, home).catch(() => false)) && key))).filter(Boolean) : [];
  return may.length ? { home: homes.shown(home), may } : undefined;
}
// What those of some entities that a connection brought in are called to a member: every one to whoever reads that connection, a home also to whoever looks after it (apps/3900242.homes.js), and '' is one they are not told the name of. entity → name
async function calledFor(me, rows) {
  const brought = rows.filter(r => IMPORTED.test(r.handle)).map(({ id, handle }) => ({ id: Number(id), handle, title: '' })); if (brought.length) await importedNames(brought, me);
  const rest = brought.filter(r => !r.title).map(r => r.id), theirs = rest.length ? await homes.called(me, rest) : new Map(); return new Map(brought.map(r => [r.id, r.title || theirs.get(r.id) || '']));
}
// The forms of all apps, each a tree of intents: filled in on the page of its app, or walked on Mench and sent at its end (apps/6016312.trees.js)
const forms = require('./apps/6016312.trees')({ q, born, said: saidApps, byWhom, ...require('./apps/6016312.lists')({ q, mench, spacesApp, payroll, inventory: { page: me => inventory.page(me), forms: me => inventory.forms(me) }, reserve: { form: me => reserve.form(me) }, rebook: { mine: me => rebook.mine(me) }, calEvents, models: async me => (await ai.agents.page(HOME, me)).choices || [], tasks: me => tasks.list(HOME, me), portfolio }), wordOf: b => ((((legendHeld.data || {}).words || {})[b.toLowerCase()]) || { name: b }).name, placeOf: b => (hasPage(b.toLowerCase()) ? placeOf(b.toLowerCase(), x => (((legendHeld.data || {}).words || {})[x] || { handle: x }).handle) : '') });
// One of them opened by a link that says what it is about, such as the home a guest stays in, and what is sent by it with no account
const visits = require('./apps/6016312.visits')({ q, born, pub, pms, portfolio, homes, forms, said: saidApps, work: madeFrom, formerly: (...a) => formerly(...a), log: m => console.log(m) });
// Skills: a skill is an intent that references @Skill; the app lists a space's skills, adds one, and asks whoever runs the space about one somebody else wrote
const skills = require('./apps/7704290')({ q, pool, pub, pms, spacesApp, portfolio, born, mayOpen: (rows, me) => mayOpen(rows, me), LIMITS, byWhom: byRules, models: ids => ai.modelsAmong(ids), askable: async ids => [...await ai.modelsAmong(ids), ...(await ai.apps()).filter(a => !a.command && ids.includes(Number(a.id)))].map(a => a.handle), agents: ids => ai.agents.among(ids), powers: async ids => { const all = new Set((await rights.powers()).map(p => p.id)); return new Set(ids.map(Number).filter(id => all.has(id))); }, bareOf: async body => require('./apps/7723776.conversation').own(body, { quiet: await ai.quietOfAnswers(), says: require('./apps/3895805.tally').SAYS }), over: () => menuTabs(), worksOn: words => tied.worksOn(words), gone: () => tied.gone(), past: () => until.past(), wants: p => genie.wants.tree(p), facts: () => genie.wants.names(), tell: (id, what) => Promise.resolve(phone.tell(id, what)).catch(() => {}), decided: () => engine.again(), page: () => partPath('Skill', 'PendingSkills', 'status'), log: m => console.log(m) });
// What somebody learned at a home, kept as a skill in one press, and what people wrote that may be worth it (apps/7704290.keep.js)
const keptSkills = require('./apps/7704290.keep')({ q, pool, pub, born, Say: pub.Say, Refuse: pub.Refuse, said: (...a) => remembers.message(...a), made: (list, me, ids) => remembers.made(me, ids, list), homes, brings: () => context.known(), parts: ids => context.parts(ids), people: async ids => (await realPeople(ids)).human, robots: async () => new Set((await api.aiSets()).flatMap(s => s.ids.map(Number))), imported: h => IMPORTED.test(h), called: (...a) => calledFor(...a), readers,
  may: async (me, at) => (await rights.can(me.id, 'MayWriteSkills')) || teaches(me.id, at), place: (...a) => skills.placeAt(...a), decides: (...a) => skills.decides(...a), approvers: p => skills.approvers(p), ofHome: (...a) => skills.ofHome(...a), until: (...a) => until.line(...a), opens: me => READABLE(me), guard: (...a) => social.guard(...a), bodies: (rows, me) => bodiesFor(rows, me), remove: (site, me, x) => manage.removeIntent(site, me, x.id, { confirm: '#' + x.tag }), tell: (id, what) => Promise.resolve(phone.tell(id, what)).catch(() => {}), page: () => partPath('Skill', 'PendingSkills', 'status') });
// Genie AI: a guest's message read by the member's own AI, matched to a skill of the space and answered in a draft; its chat;
// and a guest's new message read as a connection writes it (the import says so)
const genie = require('./apps/7704294')({ laws: genieLaw, tell: (id, what) => Promise.resolve(phone.tell(id, what)).catch(() => {}), to: () => partPath('GenieAI', 'GenieAITabsWaitingForYou'), makes: (...a) => saidTasks.makeOf(...a), mail: (id, m) => writeTo(id, { kind: 'told', subject: m.title, text: [m.body, '', 'https://' + (m.site.host || HOME.host) + m.to].join('\n'), site: m.site }), offs: () => workload.offs(), chatAt: async tag => await pathOf('Messages') + '/' + encodeURIComponent(tag), q, pool, pub, pms, portfolio, skills, inbox, messaging, ai: demo.asks(ai), context, born, byWhom: byRules, comes: (me, action, space) => powerSkills.giving(me, action, space), past: () => until.past(), sent: ids => sentFiles.of(ids), log: m => console.log(m), moved: () => { beat.at = 0; } });
const savedReplies = require('./apps/3541686.replies')({ q, pub, pms, inbox, skills, genie, portfolio, born, log: m => console.log(m) });      // the saved replies offered where somebody answers a guest
// Today: one day of the homes Genie is on for, from what the apps above and beside it keep
const todayApp = require('./apps/7970729')({ portfolio, cleanings: taskMapper, inbox, genie, fixes: { app: 'fix', open: me => saidApps.open(me, 'fix'), written: (me, day, zone) => saidApps.written(me, 'fix', day, day, zone), closed: (me, day, zone) => saidApps.closed(me, 'fix', day, day, zone) }, spent: (me, day) => expenses.spent(me, day), zone: async () => (await zones.now(q)).site, payouts: reconcile, stays: { hours: async (me, who) => { const out = await upsells.hours(me); for (const [id, at] of await guestStay.arrivals(who)) out.set(id, { ...out.get(id), in: at }); return out; }, asks: me => upsells.count(me) }, people: { due: (me, most) => leads.due(me, most) } });      // (what a guest said themselves stands before what was agreed)
// Home File: everything that is known of a home, and what is not
const upsells = require('./apps/7970737')({ q, pool, pub, pms, portfolio, write: (site, who, text) => writeAsGuest(site, who, text), direct: channels => reconcile.direct(channels), remove: (...a) => manage.removeIntent(...a), changes: { may: (me, h) => rebook.may(me, h), change: (site, me, body) => rebook.change(site, me, body) }, log: m => console.log(m), moved: () => { beat.at = 0; } }); genie.withAdds(upsells);      // Upsells: what a guest can add to their stay
const access = require('./apps/7966591')({ q, pub, portfolio, genie, skills });      // Access: how each guest who arrives soon gets in
const owners = require('./apps/7966593')({ reports });      // Owners: every homeowner with a month of theirs, stay by stay
const guestStay = require('./apps/7966811')({ q, pool, pub, sign, pms, portfolio, genie, skills, ai, context, nearby: () => nearHomes.kinds(), extras: upsells, fixes: { report: (site, me, about, writer) => saidApps.report(site, me, 'fix', about, writer), open: me => saidApps.open(me, 'fix') }, files: { remove: name => media.drop(name) }, direct: channels => reconcile.direct(channels), log: m => console.log(m), moved: () => { beat.at = 0; } }); genie.withPages(guestStay); upsells.withStays(guestStay);      // Guest Stay: the page of one stay
// QR Codes: the code on the wall of each home, the page it opens, and where the codes are printed
const homeCodes = require('./apps/11542291')({ q, pool, pub, sign, visits, homes, portfolio, genie, ai, stays: guestStay, tasks, reports: (me, refs) => reportsOf(me, refs), siteOf, host: () => HOME.host, path: async () => '/' + String(((await legend()).words.homecodes || {}).handle || 'HomeCodes').toLowerCase(), log: m => console.log(m), moved: () => { beat.at = 0; } });
// Guest Care: who of the guests needs somebody now, whom to call, whose review is missing, and a report of each month (apps/11211337.js)
const guestCare = require('./apps/11211337')({ q, pool, pub, portfolio, inbox, genie, stays: { minds: me => guestStay.minds(me) }, fixes: { open: me => saidApps.open(me, 'fix'), closed: (me, from, to, zone) => saidApps.closed(me, 'fix', from, to, zone), report: (site, me, about) => saidApps.report(site, me, 'fix', about) }, send: (site, me, body) => messaging.send(site, me, body), say: (site, me, body) => sendMessage(site, me, body),
  write: (site, me, text) => writeIntent(site, me, { text }, { formed: true }), direct: channels => reconcile.direct(channels), at: async site => 'https://' + (site.host || HOME.host) + await pathOf('GuestCare'), log: m => console.log(m), moved: () => { beat.at = 0; } });
// Alerts: who hears of what happens in the homes of a space, and how; and a question that comes with one, answered in Slack (apps/11267321.js)
const alertsApp = require('./apps/11267321')({ q, pub, minds: me => guestStay.minds(me), lates: (me, wait) => reconcile.lates(me, wait), care: async (site, me) => { const r = await guestCare.page(site, me); return !r.ok || r.loading ? null : r.care || []; },
  ratings: async me => { const r = await portfolio.ratings(me, { tab: 'listings' }); return !r || r.loading ? null : (r.rows || []).filter(x => x.active && x.rating !== null).map(x => ({ h: x.h, t: x.t, rating: x.rating, of: x.ratings })); },
  inbox, waiting: (me, p) => genie.waitingFor(me, p), urgent: since => madeFrom.urgent(since), reply: (site, me, body) => genie.act(site, me, body), reading: async tag => { const [i] = await mench.intents(q, { named: tag }, 'id'), k = i && (await genie.readingsOf([Number(i.id)])).get(Number(i.id)); return (k && k.reply) || ''; },
  end: { may: async (me, h) => !!((await rebook.may(me, h)).does || {}).end, now: async (site, me, h, why) => { const seen = (await rebook.change(site, me, { booking: h, do: 'end', why })).preview.seen; return rebook.change(site, me, { booking: h, do: 'end', why, seen, confirm: true }); } },
  connections: () => pms.ofApp('Slack'), client: id => pms.clientFor(id), mail: (id, m) => writeTo(id, m), tell: (id, what) => phone.tell(id, what), text: (to, words, site) => sendText(to, words, site, {}), texts: async site => !!(await textsVia(site)), phoneOf: async id => (await contactsOf(PHONE, id)).map(siteKey.phone).find(Boolean) || '',
  memberOf: email => memberBy(q, EMAIL, email), member: async id => { const [u] = await mench.entities(q, { id }, 'id, handle, name'); return u ? { id: Number(u.id), handle: u.handle, name: u.name || u.handle, admin: false } : null; }, as: (me, work) => reader.run({ me: { id: me.id, admin: false } }, work),
  // the site the people of a space are on: that of the space, or of the nearest one above it that is a site
  siteOf: async id => { const all = await loadSites(), map = await spaces.now(); for (let t = map.byId.get(id); t; t = map.byId.get(t.up)) { const s = all.find(x => Number(x.id) === t.id); if (s && s.host) return s; } return HOME; },
  at: async (site, what, x) => { const to = { stay: 'Reservations', rating: 'Channels', care: 'GuestCare', waits: 'Messages', person: 'Messages', draft: 'GenieAI', fix: 'Fix', unpaid: 'Reconciliation', late: 'Reconciliation', alerts: 'Alerts' }[what]; if (what === 'fix' && x && x.tag) return 'https://' + (site.host || HOME.host) + '/' + encodeURIComponent(x.tag); return 'https://' + (site.host || HOME.host) + await pathOf(to) + (what === 'stay' ? '?q=' + encodeURIComponent(x.code || '') : what === 'rating' && x ? '?listing=' + encodeURIComponent(x.h) : what === 'waits' && x ? '/' + encodeURIComponent(x.tag) : ''); },
  write: (site, me, text, had) => writeIntent(site, me, { text, ...(had ? { edit: String(had.id) } : {}) }, { formed: true }), remove: (site, me, a) => manage.removeIntent(site, me, a.id, { confirm: '#' + a.tag }), log: m => console.log(m), moved: () => { beat.at = 0; } });
const scorecard = require('./apps/7970735')({ q, pub, genie, skills });
const homeFile = require('./apps/7970731')({ q, pool, pub, portfolio, editor: listingEditor, genie, skills, fixes: { open: me => saidApps.open(me, 'fix') }, born });
// Listing Studio: how good each listing is on each channel, by the rules on Mench
const studio = require('./apps/7970733')({ q, pub, portfolio, editor: listingEditor, born, byWhom: byRules, tasks, spaces, readable: id => READABLE({ id }), as: id => memberAs(id), past: me => may(me, 'MayGoPastLimits'), log: line => console.log(line) });
pms.engine.onInbound(e => { sets.after('WhenAGuestWrites', { heard: e }); });
// What a connected app brings in that is new, and what it changes: a loop may wait for it (apps/3904406.news.js)
const appNews = require('./apps/3904406.news')({ q, engine: pms.engine, readBy: id => pms.readBy(id), looked: () => privateFields(), hidden: r => hiddenValue(r) });
pms.engine.onNews(e => { for (const x of appNews.split(e)) if (x.made) sets.after('WhenAnAppBringsSomethingNew', { news: x }); else sets.after('WhenAnAppChangesSomething', { news: x }); });
// The photos and files that come with the messages of a connection (apps/3541686.files.js)
const sentFiles = require('./apps/3541686.files')({ q, pms, among: ids => filesOn(ids), keep: (site, by, bytes) => keepBytes(site, by, bytes, true, true), kept: f => media.saysKept(f.type, f.ext, true), siteOf: async id => (await loadSites()).find(s => Number(s.id) === id) || HOME, log: line => console.log(line), moved: () => { beat.at = 0; } }); pms.engine.onFiles(e => { sentFiles.brought(e); });
// Unassign (apps/7703989.js): the reservations a PMS holds on a multi-unit itself, under @Unassigned, kept by a loop that
// references it, with a task for the administrators of each one's space
const inventory = require('./apps/7929284')({ q, pool, pub, portfolio, homes, tasks, born, freeHandle, iconFor, write: (site, me, text) => writeIntent(site, me, { text }, { formed: true }), asks: me => forms.says(me, 'InventoryReport'), log: m => console.log(m) });      // Inventory
const unassign = require('./apps/7703989')({ q, pool, pub, pms, spacesApp, portfolio, tasks, born, bosses, can: id => rights.can(id, 'MayUnassignReservations').catch(() => false), log: m => console.log(m) });
/* A deploy that nobody notices (there were 59 of them). Render sends every reader to a new server the moment its port is open.
   The first to come waited 3.3 seconds for the page's code, compressed while they waited, a second for a page, and longer for
   Listings, People and Reservations, whose bookings each start reads from Mench again. So a server asks itself for all of
   that first, through a door of its own that nobody else can reach, and opens its port after (openDoors): until then the server
   before it answers everybody. */
const WARM = 25000, DOORS_BY = 45000;                          // the longest this may take, and when the port opens whatever happened
// who had an app open since this time yesterday: each load of one is a link (View App, apps/3453406.js)
async function openLately(app) {
  const at = Number(await born.idOf(q, app)) || 0, [cut] = await mench.interactions(q, { if: `time > now() - interval '1 day'` }, 'id', 'time, id', 1);
  return at && cut ? (await mench.links(q, { entity_type: ID.SEEN_APP, entity_in: at, entity_out: mench.SOME, if: 'l.id >= :cut', given: { cut: Number(cut.id) } }, 'DISTINCT l.entity_out AS id')).map(r => Number(r.id)) : [];
}
async function warmUp() {
  const lent = Promise.all([fontFiles.begin(), iconFiles.begin()]).then(([f, i]) => console.log('[fonts] the fonts are ' + (f ? 'here' : 'not here') + ', and the icons are ' + (i ? 'here' : 'not here'))); await Promise.race([lent, new Promise(r => setTimeout(r, 4000))]);      // (the first page has its fonts and its icons from here, where Google and Font Awesome answer by then)
  const inner = http.createServer(answer); await new Promise((done, fail) => { inner.once('error', fail); inner.listen(0, '127.0.0.1', done); });
  const port = inner.address().port, admins = [...ADMINS].map(id => ({ id, admin: true }));
  const work = [
    ...admins.map(me => portfolio.warm(me, WARM).catch(e => console.error('[portfolio] not read ahead for member ' + me.id + ': ' + quiet(e)))),
    forms.look().catch(e => console.error('[forms] not read ahead: ' + quiet(e))),      // which intents the forms of the apps are: found among everything ever written, once
    // the tasks of everybody who works with them: put together here, their list is there in a few thousandths of a second from then on (apps/3897375.js)
    (async () => { for (const id of await openLately('tasks')) { const me = await wholeMember({ id }); if (me) await healthGet('/api/tasks', { me, port }); } })().catch(e => console.error('[tasks] not read ahead: ' + quiet(e))),
    (async () => {                                             // what every page asks for, one after the other: the page of each site, its code in both ways of compressing it, what it reads first, and at the end each app's code and styles, as nearly every browser takes them
      for (const s of await loadSites().catch(() => [])) await healthGet('/', { host: hostsOf(s)[0], port });
      for (const take of ['br', 'gzip']) for (const file of ['/app.js?v=' + pageparts.shared(), '/words.js?v=' + (await toldNow()).every.v, '/styles.css?v=' + sheet().v, '/icons.js?v=' + iconsV(), '/icons.css']) await healthGet(file, { port, take });
      for (const { id } of admins) { const me = await memberAs(id); for (const path of ['/api/me', '/api/inbox', '/api/forest', '/api/apps', '/api/skills', '/api/today']) await healthGet(path, { me, port }); }
      const its = [...Object.keys(pageparts.said().v).map(id => codeAt(id, toldHeld)), ...pageparts.said().css.map(sheetAt)]; await Promise.all([0, 1, 2].map(async () => { while (its.length) await healthGet(its.pop(), { port, take: 'br' }); }));
    })()];
  await Promise.race([Promise.all(work), new Promise(done => setTimeout(done, WARM))]).catch(e => console.error('[start] ' + quiet(e)));
  inner.close(); if (inner.closeAllConnections) inner.closeAllConnections();
  state.warm = Date.now(); console.log('[start] warm after ' + ((state.warm - STARTED) / 1000).toFixed(1) + ' s: whoever comes now waits for nothing the start left unread');
  namesMeant.usage();                                      // how each word is written on Mench, read behind everybody (apps/44403.names.js)
}
// bookings made at a PMS from the Reservations app: a new one, one like another, an owner's stay (apps/3900264.reserve.js)
const reserve = require('./apps/3900264.reserve')({ pms, engine: pms.engine, portfolio, Say: pub.Say, Refuse: pub.Refuse, log: m => console.log(m) });
// and one of one's own changed there, and nights closed by hand (apps/3900264.change.js)
const rebook = require('./apps/3900264.change')({ q, pms, engine: pms.engine, portfolio, Say: pub.Say, Refuse: pub.Refuse, log: m => console.log(m) });
// Ratings read for what lies behind them (apps/3900252.ratingsread.js): on the member's own key, as a run they start
const cleaned = require('./apps/3900252.cleaned')({ q, pool, portfolio, members, born, engine: pms.engine, called: (me, rows) => calledFor(me, rows), opens: me => READABLE(me), log: m => console.log(m) });      // whose cleaning each review is of
const ratingsRead = require('./apps/3900252.ratingsread')({ pool, q, pub, ai, portfolio, log: m => console.log(m), moved: () => { beat.at = 0; }, goesTo: me => tasks.makers.of('Channels', me) });      // (Reviews, by the handle it was born with)
// Every rating that comes in is read (@JobNewRatings): for each member who has read their ratings before, the ones not
// read yet are read, as a press on "Read them" would, on the member's own AI key (their budgets and rests hold). A member
// who has never read theirs is left to press it once: that is what says their key may be spent on it.
async function readNewRatings() {
  const reasons = await born.idOf(q, 'RatingReason'); if (!reasons) return '';
  const sites = await loadSites().catch(() => []); let n = 0;
  for (const r of await mench.interactions(q, { entity_type: LISTED, entity_out: reasons }, 'DISTINCT ON (entity_creator) entity_creator AS creator, entity_domain AS domain', 'entity_creator, id DESC')) {
    try {
      const me = await memberAs(r.creator); if (!me) continue; const now = ratingsRead.status(me);
      if (now && now.state === 'running') continue;
      const got = await portfolio.ratingsToRead(me, 1); if (!got || !got.items.length) continue;
      const s = sites.find(x => Number(x.id) === Number(r.domain)), site = await siteFor({ headers: { host: (s && hostsOf(s)[0]) || '' } });
      await ratingsRead.start(site, me, {}); n++;
    } catch (e) { if (!(e instanceof pub.Say)) console.error('[ratings] the new ratings of member ' + r.creator + ' were not read: ' + e.message); }
  }
  return !n ? '' : n === 1 ? Sx('SayTheNewRatingsOf1MemberAreBeingRead5h1n', "the new {ratings} of 1 {member} are being read") : Sx('SayTheNewRatingsOfMembersAreBeingRead1tvf', "the new {ratings} of {} {members} are being read", n);
}
// Genie Billing (apps/5733853.js): what each company owes for its Genie listings, its cards at Stripe, its invoices
const genieBillingRates = require('./apps/5733853.billing');                 // how a rate written on Mench ("2.5%") is read
const genieBilling = require('./apps/5733853')({ pool, q, pub, pms, portfolio, can: id => rights.can(id, 'MayManageBilling'), unbilled: id => demo.is(id), log: m => console.log(m), moved: () => { beat.at = 0; } });
// All Models, the index of every model: what is known of each version, read daily from Artificial Analysis and Arena
const models = require('./apps/3895802')({ q, pool, keys, ai, Say: pub.Say, log: m => console.log(m) });
// What is known of a file is said by facts of its own, each a link from the field Mench has for it: its format, bytes, width and height, length, and the SHA-256 of its bytes (apps/12524.facts.js)
const fileFacts = require('./apps/12524.facts')({ q, write: change => together(pool, change), idsOf: born.idsOf, under: entities.under, kinds: () => Object.values(FILE_KIND), weighs: name => media.weighs(name), log: line => console.log(line) });
async function fileEntity(site, me, kept) {
  return together(pool, async run => {                       // (two people who send the same file at once still make one entity)
    const [had] = await mench.entities(run, { cover: kept.url, if: IS_FILE() }, 'u.id, u.handle', 'u.id', 1);
    if (had) return { id: Number(had.id), handle: had.handle, created: false };
    const [group] = await mench.entities(run, { id: FILE_KIND[kept.kind] }, 'handle, name');
    if (!group) throw new Error('Mench has no entity ' + FILE_KIND[kept.kind]);
    let handle = '', len = 12;
    do { handle = group.handle + kept.sha.slice(0, len); len += 4; } while (len <= 64 && (await mench.entities(run, { named: handle }, '1')).length);
    // (a locked file says that it is locked, and nothing of its bytes; any other leaves its description free, and says what is known of it by facts)
    const about = kept.sealed ? '\n' + Sx('SayKeptEncryptedItOpensOnlyForThoseWhoMayReadAn37k4', "{}, kept encrypted: it opens only for those who may read {an intent} that shows it", kept.type) : '';
    const id = await mench.write(run, site.id, me.id, ID.ENTITY, { value: '@' + handle + '\n' + kept.url + '\n' + group.name + ' ' + kept.sha.slice(0, 8) + about });
    await mench.write(run, site.id, me.id, pub.INCLUDE, { entity_in: FILE_KIND[kept.kind], entity_out: id });
    if (!kept.sealed) await mench.writeAll(run, site.id, me.id, await fileFacts.lines(Number(id), kept));
    return { id: Number(id), handle, created: true };
  });
}
// A file the server has as bytes (a picture an AI made, a photo a guest sent), kept and written as an entity by `by`. `sealed`: locked, for whoever may read an intent that shows it; then it may be a PDF as well, where `paper` says so
async function keepBytes(site, by, bytes, sealed, paper = false) {
  if (sealed) await keys(); const kept = await media.takeBytes(bytes, 'https://' + site.host + await pathOf('Media'), sealed ? { name: sha => siteKey.fileName(keyring, sha), key: name => siteKey.fileKey(keyring, name) } : null, paper), as = await fileEntity(site, { id: by.id }, kept); beat.at = 0; return { ...as, url: kept.url, kind: kept.kind };
}
// The files among these entities: id → { handle, url, kind }.
const INSIDE_LINES = '\u0000lines', INSIDE_ALL = '\u0000all';      // api.intent asked for one intent to open where it stands, with the intents inside it (apps/7766231.js)
const COUNTS_ONLY = '\u0000counts', EVERY_LIST = '\u0000every';                         // api.entity and api.intent asked for their menu's counts alone (a glance); and for every list their page could show
// which lists the page of an entity and of an intent shows, and who says so (apps/31916.js)
const pageMenu = require('./apps/31916')({ q, pool, under, types: pub.types, owns: changesEntity, website: siteApps, Say: pub.Say, Refuse: pub.Refuse, moved: () => { beat.at = 0; }, log: line => console.log(line),
  said: async me => { const all = [...(await saidApps.look()).values()], on = await Promise.all(all.map(d => (me ? saidApps.opens(d.app.born, me) : true))); const its = all.filter((d, i) => on[i]), about = new Map((its.length ? await mench.entities(q, { id: its.map(d => d.app.id) }, `id, split_part(coalesce(bio, ''), E'\\n', 1) AS about`) : []).map(u => [Number(u.id), u.about])); return its.map(({ app }) => ({ id: app.id, handle: app.handle, name: app.name, cover: app.cover, about: about.get(app.id) || '' })); },
  pages: { entity: (site, me, name) => api.entity(site, name, me, EVERY_LIST), intent: (site, me, name) => api.intent(site, name, me, EVERY_LIST),
    // (a site, or a company that is on one with many of them, whose people see its own menu there)
    phone: async (site, me, name) => { const h = String(name).replace(/^@/, '').toLowerCase(), s = (await loadSites()).find(x => String(x.handle).toLowerCase() === h); if (s) return { id: Number(s.id), name: s.name || '@' + s.handle, customizes: (await leftMenus.rights({ ...s, id: Number(s.id) }, me)).site };
      const t = [...(await spaces.now()).byId.values()].find(x => !x.up && !x.archived && String(x.handle).toLowerCase() === h); return t ? { id: t.id, name: t.name, company: true, customizes: (await spaces.of(me)).runs.has(t.id) } : null; } } });
/** The company somebody works for, where a site is there for many of them (Talk To Genie): their project that stands under no other, or right under the site's. Its name, picture, colors and App Menu are those of their phone app. null on any other
    site, for whoever is in none, and for the people of the site itself */
async function companyOn(site, me) {
  if (!me || site.homeKind !== 'genie') return null; const p = await spaces.now(), how = await spaces.of(me), own = Number(site.id); if (how.in.has(own)) return null;
  const tops = [...how.in].map(([id, role]) => { const up = [id, ...spaces.above(p, id)], at = up.indexOf(own); return { t: p.byId.get(at < 0 ? up[up.length - 1] : up[at - 1]), role }; }).filter(x => x.t && !x.t.archived); return (tops.find(x => x.role === 'admin') || tops[0] || { t: null }).t;
}
// what a phone app holds of Mench, and what was done on a phone without signal (apps/3901682.phone.js)
const phoneOf = require('./apps/3901682.phone'), phones = phoneOf({ q, pub, born, readable: READABLE, hidden: async a => { await privateFields(); return HIDDEN_VALUE(a); }, under, tasks, talks, said: saidApps, expenses, homes, called: calledFor, members, files: ids => filesAmong(ids), address: cover => fileUrl(cover), menu: async (site, me) => { const w = await companyOn(site, me), own = w && await pageMenu.of('phone', w.id); const { entries } = own && own.own ? own : await pageMenu.of('phone', site.id), may = await Promise.all(entries.map(async e => { const d = me && (await saidApps.of(e.handle)); return !d || saidApps.opens(d.app.born, me); })); return entries.filter((e, i) => may[i]); },
  face: async (site, me) => { const w = await companyOn(site, me); return { host: site.host, handle: site.handle, name: w ? w.name : site.name, logo: (w && fileUrl(w.cover)) || site.logo, colors: { ...await colors.on(q, site.id), ...(w ? await colors.wears(q, w.id) : {}) }, policy: await born.tagOf(q, 'PrivacyPolicy'), joins: site.homeKind === 'genie' || undefined, company: w ? w.handle : undefined }; }, message: (site, me, body) => sendMessage(site, me, body), messages: me => api.messageSql(me), seen: (site, me, body) => social.seen(site, me, body), act: (site, me, body) => social.act(site, me, body), step: (site, me, body) => stepOn(site, me, body), log: line => console.log(line),
  pages: () => phonePages, guests: guestsOnPhone, answer: answerOnPhone, sayYes: (site, me, body) => yesOrNo.say(site, me, body), settle: (site, me, body) => inbox.mark(site, me, body) });
const stores = require('./apps/3901682.stores')({ q, born, byWhom, files: ids => filesAmong(ids) });
// and the pages it shows of every other app, each made of what that app answers the site's own pages (apps/3901682.pages.js)
const phonePages = require('./apps/3901682.pages')({ pub, log: line => console.error(line), more: { inventory: me => inventory.forms(me), lead: (site, body, from) => leadPages.send(site, body, from),
  ...require('./apps/3541686.onphone').asks({ q, pub, talks, called: calledFor, readable: READABLE, welcomes: site => greet.on(site), answers: (me, id) => api.connectedTo(me, id), agreed: async me => !!(await keeps.value(me.id, 'phoneAI')), address: cover => fileUrl(cover) }), ...require('./apps/44172.onphone').asks({ q, readable: READABLE }), ...require('./apps/7938657.onphone').asks({ q, pub, apps: saidApps }),
  ...require('./apps/7756197.onphone').asks({ q, asked: me => yesOrNo.asked(me), since: () => phoneOf.MAY.said * 86400000, titled: async ids => pub.titled(q, await mench.intents(q, { id: ids }, `p.id, ${pub.TITLE_PLAIN('p.body')} AS title`)) }) },
  // (whoever has no account is known by the address they ask from, as on the site itself: some things are asked only so often)
  read: async (path, site, me, args, from = '') => { const [is, out] = await readAt(path, site, me, k => (args[k] === undefined || args[k] === null ? null : String(args[k])), { headers: { host: site.host || '', 'x-forwarded-for': from }, socket: {}, url: '/api/' + path }); return is === 200 ? out : { ok: false, error: (out && out.error) || '' }; },
  menu: async list => ((await treeOf(list)) || { kids: [] }).kids.filter(e => e.key !== undefined).map(e => ({ key: e.key, id: e.id, name: e.name, cover: e.cover, about: e.about })), called: async h => { const id = Number(h) || Number(await born.idOf(q, h).catch(() => 0)), [u] = id ? await mench.entities(q, { id }, `id, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []; return u ? { id, name: u.name, cover: u.cover } : { id: 0, name: '', cover: '' }; },
  numberOf: async tag => { const [p] = await mench.intents(q, { named: String(tag || '').replace(/^#/, '') }, 'id'); return p ? Number(p.id) : 0; }, numbersOf: async tags => new Map(tags.length ? (await mench.intents(q, { named: tags }, 'id, hashtag')).map(p => [p.hashtag, Number(p.id)]) : []) });
/** The guests whose conversations a member reads: how many wait, and the pages of those a phone reads ahead, each with a mark of how it stands. null for whoever reads none */
async function guestsOnPhone(site, me) {
  const r = await inbox.list(site, me, { kind: 'Conversations', state: 'pending' }); if (!r || !r.ok || !(r.pending + r.done + r.snoozed)) return null; const mark = x => crypto.createHash('sha1').update(JSON.stringify(x)).digest('base64url').slice(0, 10), rows = r.threads.map(t => [t.tag, mark([t.time, t.read, t.done, t.priority])]);
  return { n: r.pending, holds: [['', mark(rows)], ...rows] };
}
/** An answer to a guest that was written on a phone at `moment`, perhaps without a signal: it goes out as one from the site does, with what Genie AI wrote where that was sent. Where something was said there since, it does not, and whoever wrote it is told */
async function answerOnPhone(site, me, { tag, text, moment }) {
  const t = await inbox.thread(site, me, tag), since = ((t && t.items) || []).filter(x => x.type === 'msg' && x.way !== 'note' && x.sec * 1000 > moment + 1000);
  if (since.length) return { ok: false, later: true, error: Sx('SaySomethingWasSaidInThisConversationAfterYouWr1zyf', "Something was said in this {conversation} after you wrote this. Read it, and send yours again if it still fits") };
  const g = await genie.ofThread(me, tag).catch(() => null), done = g && g.state === 'read' && g.current ? await genie.act(site, me, { do: 'send', reading: g.reading, text }) : await messaging.send(site, me, { thread: tag, text });
  if (done && done.ok) inbox.act(site, me, { thread: tag, do: 'read' }).catch(() => {}); return done;      // (answering a conversation has read it)
}
// what several models answered to one intent, side by side, and lined up by one press (apps/7880240.js)
const agree = require('./apps/7880240')({ q, pool, pub, bodies: (rows, me) => bodiesFor(rows, me), ai: { quiet: () => ai.quietOfAnswers(), says: require('./apps/3895805.tally').SAYS, smallest: (...a) => ai.smallest(...a), aside: (...a) => ai.aside(...a), keeps: (...a) => ai.keeps(...a) }, log: line => console.log(line) });
// a question with every view on it, who holds which and why (apps/11716751.js)
const everySide = require('./apps/11716751')({ q, pool, pub, readable: me => READABLE(me), unheard: (...a) => social.unheard(...a), cards: async ids => present(await mench.intents(q, { id: ids, given: { limits: LIMITS } }, `${CARD}, (${OPEN.replace('$L', ':limits')}) AS open`), { embeds: 'else' }), write: (site, me, body) => writeIntent(site, me, body), guard: (me, text) => social.guard(me, text), log: line => console.log('[sides] ' + line) });
Object.assign(api, require('./apps/5736771')({ context: contextApp, listBar, fields, pageMenu, EVERY_LIST, agree, tied, story: { mark: () => browserExt.story.mark(), of: (...a) => browserExt.story.of(...a) }, sides: everySide, guides: { skillsAmong: ids => guides.skillsAmong(ids) }, hadAddress, CARD, COUNTS_ONLY, GRANTED, INSIDE_ALL, INSIDE_LINES, INVOICE: invoices.INVOICE, LEGEND, LIMITS,
  NOISE, OPEN, REACH, T, TITLE, agreements, ai, countOf, counted, drive, formerly, hiddenTypes, legend, lookup, named,
  opens: () => !!(reader.getStore() || {}).all, READABLE, present, q, quiet, readers, social, typesNow, under, viaOf }));      // Intent: the page of an intent
// what is proposed for entities, how complete each list is, and the facts held against their source every week (apps/12518957.js)
const factCheck = require('./apps/12518957')({ q, pool, Say: pub.Say, Refuse: pub.Refuse, owns: changesEntity, settle: (...a) => things.settle(...a), tell: (id, what) => phone.tell(id, what).catch(e => console.error('[facts] ' + quiet(e))), moved: () => { beat.at = 0; }, log: line => console.log('[facts] ' + line) });
const factFill = require('./apps/12518957.fill')({ q, pool, Say: pub.Say, Refuse: pub.Refuse, facts: factCheck, apps: () => Number(APPS_HOME), ai: { lookerOf: (...a) => ai.lookerOf(...a), aside: (...a) => ai.aside(...a) }, found: (...a) => things.found(...a), moved: () => { beat.at = 0; }, log: line => console.log('[facts] ' + line) });
const factsHeld = require('./apps/12518957.check')({ q, pool, site: () => HOME.id, propose: (...a) => factCheck.propose(...a), moved: () => { beat.at = 0; }, log: line => console.log('[facts] ' + line) });
async function factPage(me, arg) {
  const view = arg('view'), low = h => String(h || '').replace(/^@/, '').toLowerCase(); if (view === 'fields') return { ok: true, fields: await factCheck.offers(), itself: arg('of') ? await factCheck.itself(arg('of')) : undefined };
  if (view === 'lists' || arg('list')) return { ok: true, ...(await factFill.complete(me, arg('list') || '')) };
  const [lists, fields] = await Promise.all([factFill.lists(), require('./apps/5736774.facts').fields(q)]), of = (all, h) => (h ? (all.find(x => low(x.handle) === low(h)) || { id: -1 }).id : 0);
  const [got, far] = await Promise.all([factCheck.waiting(me, { list: of(lists, arg('of')), field: of(fields, arg('field')), after: arg('after') }), factsHeld.far()]); return { ok: true, ...got, far, choices: lists.map(l => ({ handle: l.handle, name: l.name })) };
}
Object.assign(api, require('./apps/5736774')({ past: (me, u) => asItWas.opens(me, u), articleOf: id => articles.about(id), slides: id => slides.leads(id), factCheck: { at: (...a) => factCheck.at(...a), on: id => factsHeld.on(id) }, listBar, pageMenu, opensAll: () => !!(reader.getStore() || {}).all, HIDDEN_VALUE, READABLE, EVERY_LIST, CARD, COUNTS_ONLY, EMAIL, FILE_SEEN, GRANTED, BROUGHT_IN, IMPORTED, LEGEND, LIMITS, NOISE,
  OPEN, PHONE, T, TITLE, ai, countOf, counted, countsOf, fileShut, mayBeShut, filesAmong, formerly, hiddenTypes, hiddenValue,
  importedNames, legend, linkValues, listedPrivate, lookup, merging, named, ownContact, pms, portfolio, present, privateFields,
  privateValues, q, realPeople, sideTypes, social, spacesApp, typesNow, under, viaOf, viewless, websiteOf, erasable: id => erasing.isPerson(id) }));      // Profile: the page of an entity
// a page for each day, read from the interactions of that day (apps/12775756.js)
const dayByDay = require('./apps/12775756')({ q, born, home: () => HOME.id, bodies: (rows, me) => bodiesFor(rows, me), loops: (...a) => loopsBetween(...a), work: (site, me) => atWork.of(site, me), reads: async me => rights.may(await wholeMember({ id: me.id }), 'MayReadHistory'), weekStart: async me => (await calendar.settings(me)).weekStart, log: line => console.log(line) });
// a page as it was on a day, read from the interactions themselves (apps/12759919.js)
const asItWas = require('./apps/12759919')({ q, BROUGHT_IN, owns: async (me, u) => may(me, 'MayChangeEntities') || me.id === Number(u.id) || !!(await changesEntity(me, u).catch(() => false)), writes: (me, p) => writesIntent(p, me), reads: me => portfolio.keepersOf(me), looked: privateFields, hidden: hiddenValue, opener: me => api.valueOpener(me), shut: () => privateValues.listed,
  called: (rows, me) => importedNames(rows, me), became: ids => merging.mergedInto(ids), formerly, named: async texts => { const names = await lookup(texts); return texts.map(t => named(t, names).replace(/\u2060/g, '')); } });
// Left Menu Widgets: what each widget under a left menu shows (apps/7661211.js)
const linkMap = require('./apps/11716750')({ q, counts: COUNTS_ONLY, inside: INSIDE_LINES, read: { entity: (...a) => api.entity(...a), intent: (...a) => api.intent(...a) }, tied: (...a) => api.tied(...a), listed: async () => under(await born.idOf(q, 'ListsOfALinkMap')) });
const { linesOr } = require('./apps/7661211'), widgets = require('./apps/7661211')({ q, T, LIMITS, OPEN, GRANTED, READABLE, TITLE, COUNTS: COUNTS_ONLY, opensAny, widgetsOf: (site, me) => leftMenus.widgetsOf(site, me), lists: { entity: (...a) => api.entity(...a), intent: (...a) => api.intent(...a) }, said: { has: b => saidApps.now().has(b), latest: (...a) => saidApps.latest(...a) },
  apps: { says: b => appStore.listsOf(b), read: async (path, site, me, n) => { const u = new URL(path, 'http://x/'), [status, out] = await readAt(u.pathname.slice(1), site, me, k => (k === 'n' ? String(n) : u.searchParams.get(k)), { headers: {}, socket: {} }); return status === 200 ? out : null; } },
  placeOf: async b => (b && hasPage(b) ? pathOf(b) : ''), tasks, calendar, zones, spent: (me, o) => ai.spent(me, o) });
Object.assign(api, require('./apps/3895642')({ T, ai, followTypes, members, q, social, lines: () => widgets.lines('whotofollow') }));      // Who to Follow
// A file's address as a page reads it: an encrypted one (a file of a limited intent) is read from the site the reader is on (its address on Mench names
// the site it was sent from), so a member's own sign-in comes with the request.
const SEALED_FILE = /^https:\/\/[^/]+(\/[A-Za-z0-9_-]+\/s[0-9a-f]{64}\.(jpg|png|gif|webp|mp4|mov|webm|weba|m4a|ogg|pdf))$/;
const fileUrl = url => { const m = SEALED_FILE.exec(String(url || '')); return m ? m[1] : url; };
async function filesAmong(ids) {
  const out = new Map();
  if (!ids.length) return out;
  for (const r of await mench.entities(q, { id: ids, cover: { match: '^https://' }, given: { x: Object.values(FILE_KIND), include: pub.INCLUDE } }, 'u.id, u.handle, u.cover, (SELECT k.entity_in FROM mench.active_links k WHERE k.entity_in = ANY(:x) AND k.entity_out = u.id AND k.entity_type = :include AND k.intent_in IS NULL AND k.intent_out IS NULL ORDER BY k.id LIMIT 1) AS kind, ' + await photoLines.line('u') + ' AS line'))
    if (r.kind) out.set(Number(r.id), { handle: r.handle, url: fileUrl(r.cover), kind: kindOfFile(r.kind), shows: r.line || undefined, sealed: SEALED_FILE.test(r.cover) || undefined });
  return out;
}
// the photos and videos each of these intents shows, in the order it references them: Map(intent → [file])
async function filesOn(ids) {
  const rows = ids.length ? await mench.links(q, { intent_in: ids.map(Number), entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, entity_in', 'id') : [], files = await filesAmong([...new Set(rows.map(r => Number(r.entity_in)))]), out = new Map();
  for (const r of rows) { const f = files.get(Number(r.entity_in)), id = Number(r.intent_in), had = out.get(id) || []; if (f && !had.includes(f)) out.set(id, [...had, f]); }
  return out;
}
// a sealed file as bytes, for a model shown the intent it is in (apps/3467924.js): as media.read hands over one that is not sealed
async function readSealed(name, most) {
  await keys();
  const got = await media.openSealedFile(name, '', b => siteKey.fileKey(keyring, b)).catch(() => null); if (!got) return null;
  if (got.size > most) { got.stream.destroy(); return { big: true, size: got.size, type: got.type }; }
  const parts = []; for await (const chunk of got.stream) parts.push(chunk);
  return { bytes: Buffer.concat(parts), type: got.type, ext: name.split('.').pop() };
}
// a kept file as bytes, sealed or not, by its address
const readKept = (url, most) => { const name = String(url).split('/').pop(); return media.SEALED_NAME.test(name) ? readSealed(name, most) : media.read(url, most); };
// a sealed file sent to a reader who may see it, whole or the part of it a player asks for. own: the file of an import, its member's alone to keep; or 'shown', one that is looked at and that no browser keeps
async function sendSealed(req, res, name, own = false) {
  const no = (code, say) => { res.writeHead(code, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }); return res.end(say); };
  await keys();
  const got = await media.openSealedFile(name, req.headers.range, b => siteKey.fileKey(keyring, b)).catch(() => null);
  if (!got) return no(404, Sx('SayNotFound', "Not found"));
  if (got.bad) { res.writeHead(416, { 'content-range': 'bytes */' + got.size }); return res.end(); }
  const head = { 'content-type': got.type, 'content-length': got.end - got.start + 1, 'accept-ranges': 'bytes', 'cache-control': own ? 'private, no-store' : 'private, max-age=3600', 'x-content-type-options': 'nosniff',
    ...(own === true ? { 'content-disposition': 'attachment; filename="import-' + name.slice(1, 13) + name.slice(name.lastIndexOf('.')) + '"' } : {}) };
  if (got.ranged) head['content-range'] = 'bytes ' + got.start + '-' + got.end + '/' + got.size;
  res.writeHead(got.ranged ? 206 : 200, head);
  if (req.method === 'HEAD') { got.stream.destroy(); return res.end(); }
  got.stream.on('error', () => res.destroy());
  return got.stream.pipe(res);
}
const mayEdit = often(() => MAY.changes, { of: { type: ID.ENTITY, anew: true } });                                 // a member's own changes by hand in an hour (their profile, their intents removed), as for intents
const readRaw = (req, most = 512000) => new Promise((resolve, reject) => {        // a body as it was sent, for a call whose signature is over its exact bytes: 512 KB at most, or what its address takes
  if (req.destroyed) return reject(new Error('Cut off'));
  let size = 0; const parts = [];
  req.on('data', d => { size += d.length; if (size <= most) parts.push(d); });
  req.on('end', () => size > most ? reject(Object.assign(new Error('Too large'), { status: 413 })) : resolve(Buffer.concat(parts).toString('utf8')));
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

/* ---------- a start with a database: the site key, every value as it reads, Mench's own lists ---------- */
// Sign-in opens only once the site key is ready and every value on Mench reads as it was written, so a half-prepared
// Mench never looks like a lost code.
const state = { mench: false, ready: false, trouble: '', tries: 0 };
// what of the tray Mench holds by now: asked as a start lays it, and nothing is written (apps/3904406.trayout.js)
const trayOut = require('./apps/3904406.trayout')({ q, born, own: async () => ({ raw: tray, laid: terms.through(tray, await meant(terms.keysIn(JSON.stringify(tray))).catch(() => ({}))) }), lays: what => registry.write(pool, { domain: HOME.id, creator: HOME.id, by: tray.by, ...what, dry: true }), says: changes => engine.sayAnew({ pool, q, pub, site: HOME, changes, dry: true }) });
const { loopLinks, loopsWork, loopsBetween, loopsDid, loopsEnd, loopPaused, loopBrief, loopTiles, loopsOfApp, leadChoices, loopClock, loopsDue, loopsNaming, loopsOf, loopViewsOf,
  loopNow, loopSays, saysOf: loopSaysOf, loopPause, loopLimit, loopNotebook, loopCheck, loopsStand, loopsUntied, loopRead, runStates, viewOf, oursOf, starts: loopStarts, codeDue, repairs, happening, canHappen, loopOfDay } = require('./apps/3904406.run')({ DEV, HOME, news: appNews, steps: (me, ids) => tasks.under(me, ids), goals: me => goals.read(me),
  LEGEND, LIMITS, NAMED, READABLE, acts, ai, asApp, beat, bodiesFor, bodyFor, can: rights.can, checkout, follows, claims, core, documents, emoji, holds, inNameOf, isFresh,
  lookup, made, mayIntent, named, newModelsRun: (...a) => newModelsRun(...a), ownWords, payroll, pms, pool, portfolio, q, quiet, reach,
  realPeople, social, source: (...a) => api.source(...a), state, stopping, tell: (me, what) => phone.tell(me.id, what), pace, unassign, payouts: reconcile, disputes, emails, writeTo, ours: () => ownLoops, lawCheck, lawSecond, ties, clashes, photoLines, olderWords, past: () => until.past(),
  readers, who: act => rights.who(act), spent: r => JSON.stringify({ spent: Number(r.spent).toFixed(2) + ' USD', of: Number(r.cap).toFixed(2) + ' USD' }), asks: yesOrNo,
  trayOut,
  failing: async () => { const r = await health.run({ old: 240000, me: await anAdministrator() }); return [...new Map((r.groups || []).flatMap(g => g.cases || []).filter(c => !c.ok && watch.state.found.has(c.handle)).map(c => [c.handle, c])).values()]; },      // the tests that fail, and failed before (apps/3904406.repair.js)
  day: {                                                                  // the email of somebody's day: what each part of it is read from (apps/3904406.day.js)
    reads: { waits: (site, me) => atWork.of(site, me), messages: (site, me) => inbox.list(site, me, { state: 'pending', order: 'oldest' }), tasks: (site, me) => tasks.list(site, me), homes: (site, me) => todayApp.page(site, me), news: (site, me) => api.timeline(site, me, k => (k === 'tab' ? 'following' : '')) },
    menu: async h => { await legend(); return ((legendHeld.trees || {})[h.toLowerCase()] || { kids: [] }).kids; }, today: site => zones.today(q, Number(site.id)),
    at: async site => { const to = Object.fromEntries(await Promise.all(['AtWork', 'messages', 'tasks', 'Today', 'feed', 'DayByDay'].map(async a => [a.toLowerCase(), await pathOf(a)]))), host = hostOf(site); return (app, on = '') => host + (to[app] || '') + (on ? (on[0] === '?' ? '' : '/') + on : ''); } } });      // Loops: how one runs
// Settings that became Mench values:
//   SITES        a site's tagline is the first line of its own description; its name, picture and background are its own
//   EMAIL_FROM   the home site's own address is the value of the link that places it under @EmailUs, as for every site
/* ---------- what the server does by itself (apps/6172865.js) ---------- */
// Each of its jobs is a loop Mench keeps for itself: an intent says how often, each turn is counted and said in the log, the turns worth
// going back to are kept as its runs, and all of it is shown and managed as a loop is, and in Background View (/backgroundview)
const jobsOf = require('./apps/6172865');
const ownLoops = require('./apps/6172865.kept')({ q, home: () => HOME.id, made, jobs: () => jobs, loops: () => ({ loopPaused, loopRead, runStates, viewOf }) });

// What this server can say of itself (Mench Tests, Background View): the memory it uses against what it may, how long it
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
  // no key). An error answered before sign-in opened is counted apart (early): a server that is still reading Mench
  // says "not ready yet" to whoever asks, and that is its start, not a fault of the page asked for.
  const asked = require('./apps/6172865.asked')();          // which kinds of addresses are asked most, and by what
  function count(req, res) {
    asked.count(req); res.on('finish', () => {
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
  return { count, answers, memory, lag, since, asked: asked.says };
})();
// the name of this server among the servers of the service: the last part of what Render calls it (a server started again
// where it stood keeps its name; one made for a deploy has a new one)
const SERVER = String(process.env.RENDER_INSTANCE_ID || '').split('-').pop().replace(/[^A-Za-z0-9]/g, '').slice(0, 12) || 'local';
// Once in ten minutes the log says how this server stands: the memory it uses, how long it was held up by its own work,
// its answers and how many were errors, its connections to the database. What Mench Tests reads at the moment it is opened
// is in the log for the whole day.
setInterval(() => { try {
  const m = vitals.memory(), l = vitals.since(), a = vitals.answers(10), often = vitals.asked(), mb = n => Math.round(n / 1048576);
  console.log('[server] ' + SERVER + ' on code ' + BUILD.slice(0, 7) + ', in the last 10 min: memory ' + mb(m.used) + ' of ' + mb(m.most) + ' MB (' + mb(m.heap) + ' MB held by the code), held up at most ' + l.max + ' ms (' + l.mean + ' ms on average), '
    + a.total + ' answers of which ' + a.bad + ' errors' + (a.bad ? ' (' + a.last.map(e => e.status + ' at ' + e.path).join(', ') + ')' : '') + (a.early ? ' and ' + a.early + ' "not ready yet" while it started' : '') + (pool ? ', ' + [[pagePool, 'pages'], [pool, 'everything else']].map(([p, whose]) => (p.totalCount - p.idleCount) + ' of ' + p.options.max + ' connections for ' + whose + ' in use' + (p.waitingCount ? ' and ' + p.waitingCount + ' waited for' : '')).join(', ') : '') + ', ' + claims.mine().length + ' claims held' + aiTurnsSay() + (often ? '; asked more than once a second: ' + often : ''));
} catch (e) { console.error('[server] ' + quiet(e)); } }, 600000).unref();
// what the ten-minute line says of AI answers taking turns (apps/3467924.js): only when one waited a second or more for its turn, or some are in line now
function aiTurnsSay() {
  try { const t = ai.turnsNow(), secs = ms => (Math.round(ms / 100) / 10) + ' s';
    return t.reading.longest >= 1000 || t.writing.longest >= 1000 || t.reading.waiting || t.writing.waiting
      ? '; AI answers took turns: the longest wait to read ' + secs(t.reading.longest) + ', to be written ' + secs(t.writing.longest) + (t.reading.waiting || t.writing.waiting ? ' (' + t.reading.waiting + ' wait to read and ' + t.writing.waiting + ' to be written now)' : '') : '';
  } catch (e) { return ''; }
}
// an administrator for work that reads as one and has no member behind it (the tests checked by the clock)
async function anAdministrator() { const id = Math.min(...ADMINS); return Number.isFinite(id) ? memberAs(id) : null; }
// Mench Tests by the clock (@JobTestCases, every fifteen minutes): a case that fails is known, and said in the log, without
// anyone opening the page. A run a reader started in the last four minutes will do. Kept on Mench only when which cases
// fail has changed since the last turn that was kept, so a site that is whole writes nothing.
async function testCasesByClock() {
  if (!state.ready) return '';
  const me = await anAdministrator(); if (!me) return '';
  const r = await health.run({ old: 240000, me }); testCasesSay(r); const found = await watch.after(r);
  if (found) await inNameOf(HOME.id, HOME.id, (site, mench$) => failed.after(site, mench$, (r.groups || []).flatMap(g => g.cases || []).filter(c => !c.ok), found.cases.map(c => ({ ...c, since: watch.state.found.get(c.handle) })))).catch(e => console.error('[testcases] the tasks of what fails were not kept: ' + quiet(e)));
  const failing = []; for (const g of r.groups || []) for (const c of g.cases || []) if (!c.ok) failing.push('@' + c.handle);
  const which = [...new Set(failing)].sort().join(' '), said = which ? Sx('SayOfPassFailing1nxk', "{} of {} pass. Failing: {}", r.passed, r.total, which) : Sx('SayOfPass55n3', "{} of {} pass", r.passed, r.total);
  const [was] = await ownLoops.runs('JobTestCases', 1), before = ((was && was.said.match(/@[A-Za-z0-9]+/g)) || []).join(' ');      // (the cases that failed then: the entities it names)
  return { said, keep: before !== which };
}
// Genie Tests (apps/11550558.js): what has to hold for the homes Genie looks after. A case of it asks the booking systems and the site as a dozen people, so it is given longer, and a run is kept for an hour: the server looks
// every hour (@JobGenieTests), and whoever opens the page reads what that came to, or has it looked at anew
const genieHealth = healthOf(require('./apps/11550558.asks')({ q, ids: list => born.idsOf(q, list), ...testWorld, portfolio, cleanings: taskMapper, tasks, inbox, stay: guestStay, pms, spaces, agents: ai.agents.store, as: id => memberAs(id), ways: id => ownContact(id), context }),
  { under: 'GenieTests', cases: require('./apps/11550558').RUN, keep: 3600000, each: 25000, atOnce: 3, again: 6, within: 60000 });
async function genieTestsByClock() {
  if (!state.ready) return ''; const me = await anAdministrator(); if (!me) return '';
  const r = await genieHealth.run({ old: 1500000, me }); testCasesSay(r, 'genietests'); const which = r.groups.flatMap(g => g.cases).filter(c => !c.ok).map(c => '@' + c.handle).sort().join(' ');
  const [was] = await ownLoops.runs('JobGenieTests', 1), before = ((was && was.said.match(/@[A-Za-z0-9]+/g)) || []).join(' ');
  return { said: which ? Sx('SayOfPassFailing1nxk', "{} of {} pass. Failing: {}", r.passed, r.total, which) : Sx('SayOfPass55n3', "{} of {} pass", r.passed, r.total), keep: before !== which };
}
// Who is told when one fails for sure, and when all is well again (apps/3904955.watch.js), and what was told, on Mench (apps/3904955.told.js)
const toldOf = require('./apps/3904955.told')({ q, home: () => HOME.id });
let testsAt = '/testcases';                                     // the address they have today, known also while the database cannot be asked
const watch = require('./apps/3904955.watch')({ site: Sx.late(() => HOME.name), link: Sx.late(() => 'https://' + HOME.host + testsAt), log: line => console.log(line), soon: ms => { const t = setTimeout(() => { if (!stopping.at) jobs.turn('JobTestCases').catch(() => {}); }, ms); if (t.unref) t.unref(); },
  read: () => toldOf.read(), keep: open => toldOf.keep(open, [...watch.state.found.keys()]),
  // whoever may run them, keeps an email address and has not muted @TestCases, with the sender ready in memory
  ready: async () => { testsAt = await pathOf('TestCases').catch(() => testsAt); const app = await born.idOf(q, 'TestCases'), runners = await rights.who('MayRunTestCases'), muted = new Set((await mench.links(q, { entity_type: social.TYPE.mute, entity_in: app, entity_out: runners, alone: true }, 'entity_out')).map(r => Number(r.entity_out))), to = [];
    for (const id of runners) if (!muted.has(Number(id)) && !(await reach.held(Number(id), 'checks', 'e' + app))) { const address = await contactOf(Number(id), EMAIL).catch(() => null);
      if (address && !(await reach.never(address))) to.push({ id, address, stop: hostOf(HOME) + '/api/stop/' + await reach.token(Number(id), 'checks', 'e' + app) }); }      // (one of them can stop it from the email itself: apps/7817864.reach.js)
    const email = DEV ? async (to$, subject, text) => console.log('[dev] an email to an administrator: ' + subject + '\n' + text) : to.length ? await emailFor(HOME) : null;
    return { to: to.length, send: async (subject, text) => { for (const x of to) { const m = mail.stoppable({ text, link: x.stop }); await email(x.address, subject, m.text, m.html, m.headers); reach.wentOut(x.id, 'email', 'TestCases'); } } }; } });
const failed = require('./apps/3904955.tasks')({ q, tasks, app: async () => (await entities.named(q, ['TestCases'])).testcases, log: line => console.log(line),      // what fails is a task of whoever may run them
  who: async () => (await mench.entities(q, { id: await rights.who('MayRunTestCases') }, 'handle', 'id')).map(u => u.handle), gaveUp: handle => repairs.gaveUp(handle) });
setInterval(() => { if (!stopping.at) watch.silence().catch(e => console.error('[testcases] ' + quiet(e))); }, 60000).unref();
const drawnFilms = require('./apps/12853345')({ q, tasks, list: async () => (await entities.named(q, ['DrawnFilms'])).drawnfilms, log: line => console.log(line) });      // a film the code draws whose intent was changed since is a task of whoever sent it
// the last starts of a server, newest first: each a turn of @JobServerStart kept on Mench → [{ at, code, server }]
async function serverStarts(limit = 12) {
  // (which code and which server stand in brackets, whatever words stand around them)
  return (await ownLoops.runs('JobServerStart', limit)).map(v => { const [, code = '', server = ''] = /\((\w{4,12}), (\w+)\)/.exec(v.said) || []; return { at: v.at, code, server }; });
}
const locking = require('./apps/12524.lock')({ q, pool, media, kinds: Object.values(FILE_KIND), limits: LIMITS, sealing: async () => { await keys(); return { name: sha => siteKey.fileName(keyring, sha), key: name => siteKey.fileKey(keyring, name) }; }, base: async site => 'https://' + site.host + await pathOf('Media'), Refuse: pub.Refuse, Say: pub.Say, log: line => console.log(line) });      // the older photos that limited intents alone show
const pictures = require('./apps/7937350')({ pool, q, media, site: HOME.id, base: async () => hostOf(HOME) + await pathOf('Media'), log: line => console.log(line) });
const manyEntities = require('./apps/31912.many')({ q, pool, log: line => console.log(line), changed: () => { beat.at = 0; } });      // many entities, each with where it belongs and what is said of it, from a list
const catalogue = require('./apps/3900164.catalogue')({ q, pool, home: () => HOME.id, asks: rights.asks, freeHandle, media, base: async () => hostOf(HOME) + await pathOf('Media'), log: line => console.log(line), changed: () => { beat.at = 0; } });      // many apps, and many skills of them, from a list
// What members add in Marketplace, written from their own words, and what of it waits for a yes (apps/6287.adds.js). Whoever says yes is told, by email and on the phone or computer they chose
const adds = require('./apps/6287.adds')({ q, pool, pub, asks: rights.asks, once: me => mayMakeEntities.once(me), ai: { resolve: me => ai.resolveModel(me, ''), aside: (...a) => ai.aside(...a) }, catalogue, call: require('./outbound').call, media, LIMITS, tell: (id, what) => phone.tell(id, what),
  tellAll: async (what, does) => { for (const id of await rights.who(does === 'connector' ? 'MayApproveConnectors' : 'MayPlaceEntities')) { phone.tell(Number(id), what); await writeTo(id, { kind: 'requests', subject: what.title, text: what.body + '\n\n' + hostOf(HOME) + what.to }); } },
  at: () => pathOf('apps'), changed: () => { beat.at = 0; }, log: line => console.log('[adds] ' + line) });
// What the server keeps for the night, and how many days lie between two times of it: both as Mench has them (@HourNightWorkBegins, @HoursOfNightWork and a number of days for each work)
const NIGHT = require('./numbers')({ from: 'HourNightWorkBegins', hours: 'HoursOfNightWork', weigh: 'DaysBetweenWeighingTheDatabase', tidy: 'DaysBetweenTidyingTheIndexes' });
const nightly = async (key, days) => { const [was] = await ownLoops.runs(key, 1); return (new Date().getUTCHours() - NIGHT.from + 24) % 24 < NIGHT.hours && !(was && Date.now() - new Date(was.at).getTime() < (days - 0.5) * 86400000); };
// The indexes of the database, made again one by one: every so many days, at night, or now
async function tidyIndexes(asked) {
  const MB = n => Math.round(n / 1048576).toLocaleString('en');
  if (!asked && !await nightly('JobTidyIndexes', NIGHT.tidy)) return '';
  const r = await require('./db/keep').tidy(pool, line => console.log('[jobs] ' + line));
  return { said: Sx('SayIndexesWereMadeAgainMBInPlaceOfMB0rz9', "{} indexes were made again: {} MB in place of {} MB", r.n, MB(r.after), MB(r.before)), keep: true };
}
// What the database weighs and how fast it grows, said once a week in the small hours, or now: so that it is seen long before it is too much for one database (db/measure.js)
async function weighDatabase(asked) {
  const MB = n => Math.round(n / 1048576).toLocaleString('en'), many = n => Number(n).toLocaleString('en');
  if (!asked && !await nightly('JobMeasureDatabase', NIGHT.weigh)) return '';
  const measures = require('./db/measure'), w = await measures.slowly(pool, measures.weigh);
  return { said: Sx('SayTheDatabaseWeighsMBMBOfItInteractionsAndWhat9by3', "The database weighs {} MB: {} MB of it {interactions} and what stands of them, {} MB their indexes. It keeps {} MB in memory. {} {interactions} in all, {} of them in the last seven days.", MB(w.bytes), MB(w.tables), MB(w.indexes), MB(w.memory), many(w.interactions), many(w.week))
    + (w.slow === null ? '' : ' ' + (w.slow ? Sx('SayQuestionsToItTakeMoreThanASecondEachTimeTheS53pq', "{} questions to it take more than a second each time, the slowest {} seconds.", many(w.slow), (w.worst / 1000).toFixed(1)) : Sx('SayNoQuestionToItTakesMoreThanASecondEachTime5s1p', "No question to it takes more than a second each time.")) + (w.since ? ' ' + Sx('SayCountedSinceAndAnewFromNow3e1g', "Counted since {}, and anew from now.", w.since) : '')), keep: true };
}
const jobs = jobsOf({ log: line => console.log(line), claims, as: (app, work) => (app ? asApp(app, work) : work()), paused: ownLoops.paused, pace: ownLoops.pace, record: (j, e, by) => (state.mench ? asApp('Loops', () => ownLoops.record(j, e, by)) : undefined) });
// (work with no page behind it is the doing of its app: each job starts as the app it belongs to, see asApp)
jobs.add({ key: 'JobLoops', app: 'Loops', run: () => loopsDue() });                                  // loops run when their minute comes; each run is claimed on its own
jobs.add({ key: 'JobAIBatches', app: 'AllAIAgents', single: true, run: () => batchesDue() });                   // a batch is answered when it comes back, by one server
jobs.add({ key: 'JobAgentTasks', app: 'AllAIAgents', single: true, run: () => agentsDue() });                   // an agent's task is answered when it ends, by one server
jobs.add({ key: 'JobTasksOfAgents', app: 'tasks', single: true, run: async () => { const n = await agentTasks.due(); await agentTasks.over(); return n; } });                      // a task given to an agent whose day has come, or that a server left as it stopped, is begun (apps/3897375.agents.js)
jobs.add({ key: 'JobAnswersAgain', app: 'AllAIAgents', single: true, run: () => answersDue() });                      // an answer a restart cut off is asked once more, by one server
jobs.add({ key: 'JobConnections', kept: 'Connectors', paced: ms => { asApp('PMSImporter', () => pms.pace(ms)).catch(() => {}); }, reads: async () => { const h = await pms.health();                             // Connectors keeps its own clock: how it stands is read from it, and what it does is the app's wherever the clock was set
  return { every: h.every || 0, turned: h.looked || 0, busy: h.running > 0, said: (h.connections === 1 ? Sx('Say1Connection6h2b', "1 {connection}") : Sx('SayConnections8lre', "{} {connections}", h.connections)) + (h.running ? Sx('SayImportsUnderWay4bzf', ", {} imports under way", h.running) : ''),
    trouble: (h.troubled || []).filter(c => !c.cut || state.resumed).map(c => '@' + c.handle + ': ' + c.why).join('; ') }; } });
jobs.add({ key: 'JobGenieBilling', app: 'GenieBilling', single: true, run: async () => { await genieBilling.tick({ id: HOME.id }); await genieCommission().catch(e => console.error('[genie] the commission intents were not kept in step: ' + quiet(e))); return ''; } });      // a month's Genie invoices, made once it is over
jobs.add({ key: 'JobSendToLists', app: 'SendToList', single: true, run: async () => { const n = await toList.go(); return n ? n + (n === 1 ? ' intent' : ' intents') + ' on the way to a list' : ''; } });      // what is on its way, a stretch further
jobs.add({ key: 'JobInvoices', app: 'PayPalInvoice', single: true, run: () => invoices.look() });      // the invoices still open, asked of PayPal, should a call have been missed
jobs.add({ key: 'JobEmailReturns', app: 'Messages', single: true, run: () => emailReturns() });      // whose address bounced, and who reported an email as spam
jobs.add({ key: 'JobDomains', app: 'Domains', single: true, run: () => domains.tick() });               // a domain on its way is looked at, by one server (apps/7763693.js)
jobs.add({ key: 'JobKnowledge', app: 'KnowledgeSources', single: true, run: () => knowledge.follow({ id: HOME.id }) });      // a repository somebody added to their knowledge is asked whether it moved, by one server (apps/7694820.step.js)
jobs.add({ key: 'JobNightlyCopy', app: 'BackgroundView', single: true, run: ({ by }) => copies.turn(!!by) });      // once a night, by one server; at once where an administrator asks for it (apps/7880109.js)
jobs.add({ key: 'JobErase', app: 'MyData', single: true, run: () => erasing.due() });      // whoever asked to be erased, once their day has come (apps/7663199.erase.js)
jobs.add({ key: 'JobPictures', app: 'BackgroundView', single: true, run: () => pictures.turn() });      // the pictures other companies serve, copied here (apps/7937350.js)
jobs.add({ key: 'JobPagesOpened', app: 'tree', run: async () => { const n = await pagesOpened.keep(); return n ? n + (n === 1 ? ' page' : ' pages') + ' that visitors opened, counted' : ''; } });      // what each server counted since it last wrote: each adds its own (apps/44328.opened.js)
jobs.add({ key: 'JobDrawnFilms', app: 'tasks', single: true, run: async () => { const d = await inNameOf(HOME.id, HOME.id, (site, me) => drawnFilms.look(site, me)); return d && d.made + d.again + d.done ? [[d.made, 'to see again'], [d.again, 'set going again'], [d.done, 'finished']].filter(x => x[0]).map(x => x[0] + ' ' + x[1]).join(', ') + ', of ' + d.films + ' films the code draws' : ''; } });      // a film whose intent was changed since it was drawn is a task, by one server (apps/12853345.js)
jobs.add({ key: 'JobMeasureDatabase', app: 'BackgroundView', single: true, run: ({ by }) => weighDatabase(!!by) });      // once a week, at night; at once where an administrator asks for it (db/measure.js)
jobs.add({ key: 'JobTidyIndexes', app: 'BackgroundView', single: true, run: ({ by }) => tidyIndexes(!!by) });      // once a month, at night; at once where an administrator asks for it (db/keep.js)
jobs.add({ key: 'JobAppServers', app: 'Connectors', single: true, run: ({ by }) => appServers.look({ all: !!by }) });      // the apps with a server of their own are asked how a member gets in
jobs.add({ key: 'JobConnectorBuilds', app: 'Connectors', single: true, run: () => pms.builds() });      // an app somebody connected that has no connector yet is given one (apps/3900164.builds.js)
jobs.add({ key: 'JobAlerts', app: 'Alerts', single: true, run: () => alertsApp.look() });      // what happened in the homes of a space, to whoever its alerts name (apps/11267321.js)
jobs.add({ key: 'JobGuestReports', app: 'GuestCare', single: true, run: () => guestCare.look({ id: HOME.id, host: HOME.host }) });      // the report of a month that is over, to the spaces whose runner asked for it (apps/11211337.js)
jobs.add({ key: 'JobUpsellHolds', app: 'Upsells', single: true, run: async () => [await upsells.look({ id: HOME.id }), await guestStay.look({ id: HOME.id })].filter(Boolean).join('. ') });      // what guests did on Stripe's page and did not come back from: the cards held for what they asked for (apps/7970737.js), and those left for a deposit (apps/7966811.js)
jobs.add({ key: 'JobErasePhotoIDs', app: 'YourStay', single: true, run: () => guestStay.tidy({ id: HOME.id }) });      // the photo IDs of guests who left are deleted, and their cards taken off (apps/7966811.js)
jobs.add({ key: 'JobNextCheckouts', app: 'Operations', single: true, run: () => saidApps.schedule({ id: HOME.id }) });      // what was ordered for a home's next checkout gets its day once there is one (apps/7938657.js)
jobs.add({ key: 'JobExchangeRates', app: 'Financials', single: true, run: () => rates.read() });      // what each currency money is in is worth in US dollars (apps/7970176.js)
jobs.add({ key: 'JobNearHomes', app: 'Listings', single: true, run: () => nearHomes.turn() });      // what is near each home that is in use, some of them at each turn (apps/11256405.js)
jobs.add({ key: 'JobCheckFacts', app: 'FactCheck', single: true, run: o => factsHeld.turn(o) });      // the facts of the world, held against Wikidata, some of them at each turn (apps/12518957.check.js)
jobs.add({ key: 'JobGoalNumbers', app: 'Goals', single: true, run: () => goals.turn({ id: HOME.id }) });      // the key results that take their number from the bookings, the ratings and the homes, once a day each (apps/9884069.js)
jobs.add({ key: 'JobListingTasks', app: 'ListingStudio', single: true, run: () => studio.look({ id: HOME.id }) });      // what a rule asked of a listing is finished once the listing does it (apps/7970733.tasks.js)
jobs.add({ key: 'JobMessagesWays', app: 'Connectors', single: true, run: () => pms.wentBack() });      // a message brought in before says by a link which way it went, some conversations at each turn (apps/3900164.went.js)
jobs.add({ key: 'JobReadBeside', app: 'Connectors', single: true, run: ({ by }) => pms.beside({ all: !!by }) });      // the description of an app is read beside its program, once a day for each connection (apps/3900164.beside.js)
jobs.add({ key: 'JobGenieCatchUp', app: 'GenieAI', single: true, run: () => genie.missed({ id: HOME.id }) });      // a guest's message that nobody read as it came (apps/7704294.js, missed)
jobs.add({ key: 'JobGenieLearns', app: 'GenieAI', single: true, run: () => genie.learn({ id: HOME.id }) });      // what a person answered in place of Genie AI, held against the skills, and the topics that may go out alone (apps/7704294.learns.js)
jobs.add({ key: 'JobGenieDemo', app: 'GenieHome', single: true, run: () => demo.keep() });      // the homes that are made up go on: Genie is on for them, and their cleanings are made and done (apps/7970506.demo.js)
jobs.add({ key: 'JobFreeTasks', app: 'tasks', single: true, run: () => freeTasks.look() });      // the tasks that start soon and that nobody took (apps/3897375.free.js)
jobs.add({ key: 'JobCodeOnItsWay', app: 'Loops', single: true, run: () => codeDue() });      // what the daily check of the code changed goes live once every test passes (apps/3904406.codecheck.js)
jobs.add({ key: 'JobSiteUpdates', app: 'apps', single: true, run: () => updates.look(process.env.RENDER_GIT_COMMIT || '') });      // what this update of the code changed, written on Mench (apps/6287.updates.js)
jobs.add({ key: 'JobWebsitesAgain', app: 'ChromeExtension', single: true, run: () => browserExt.websites.look({ id: HOME.id }) });      // the websites a member reads page by page, looked at for new pages (apps/7722704.sites.js)
jobs.add({ key: 'JobForks', app: 'fork', single: true, run: () => forksOf().look() });      // each fork is asked how it is doing (apps/5705313.forks.js)
jobs.add({ key: 'JobTestCases', app: 'TestCases', single: true, run: () => testCasesByClock() });
jobs.add({ key: 'JobGenieTests', app: 'GenieTests', single: true, run: () => genieTestsByClock() });
jobs.add({ key: 'JobNewRatings', app: 'Channels', single: true, run: () => readNewRatings() });
jobs.add({ key: 'JobReviewsToCleaners', app: 'Channels', single: true, run: async () => { const did = await cleaned.look({ id: HOME.id }, memberAs); if (did) beat.at = 0; return did; } });      // each cleaning that is done is tied to whoever did it and to the guest who came next (apps/3900252.cleaned.js)
jobs.add({ key: 'JobAdministrators', fixed: true, run: async () => { await readAdmins('a minute on', true); if (state.whole) await standSpaces(); return ''; } });      // who is an administrator, and which sites are spaces: Mench says, and each server reads it
jobs.add({ key: 'JobFileStore', fixed: true, run: async () => { await readFileStore('a minute on'); return ''; } });        // the connection that keeps files
jobs.add({ key: 'JobHomePages', fixed: true, run: () => warmHomes() });
jobs.add({ key: 'JobServerStart', once: true });
jobs.start(['JobHomePages']);                                 // as it always did: from the moment the server is up
// Background View's own page: every job as it stands, for whoever may take the key action @MayRunBackgroundJobs. Everyone else is told that it is not theirs to read.
async function backgroundOf(me) {
  if (!me) return { signin: true };
  if (!rights.may(me, 'MayRunBackgroundJobs')) return { ok: true, locked: true };
  const [list, stand] = await Promise.all([oursOf(me), loopsStand().catch(() => null)]), t = health.last();
  return { ok: true, jobs: list, loops: stand, server: { started: new Date(STARTED).toISOString(), whole: state.whole ? new Date(state.whole).toISOString() : null, code: BUILD.slice(0, 7), instance: SERVER,
    memory: vitals.memory(), lag: vitals.lag(), answers: vitals.answers(15), claims: claims.mine().length, tests: t ? { at: t.at, total: t.total, passed: t.passed, failed: t.failed } : null } };
}

async function start() {
  if (!pool) return;
  const failed = (what, more = '') => e => console.error('[' + what + '] ' + more + quiet(e));
  try {
    if (!(await q(`SELECT to_regclass('mench.interactions') IS NOT NULL AS there`))[0].there) throw new Error('the database is connected but holds no Mench yet: node tools/begin.js fills it');
    state.mench = true;
    const [last] = await mench.interactions(q, {}, 'id', 'id DESC', 1);
    console.log('[start] Mench: latest interaction ' + last.id);
    await pulse();                                           // from here on every interaction is told to what the server remembers, those this start writes too
    applayer.stands(await appDir.find('BackgroundView').catch(() => 0));      // what no app started is the server's own doing, and says so
    applayer.as(null, () => require('./db/keep').keep(pool, line => console.log('[start] ' + line))).then(done => (done.indexes.length ? searchReady() : null)).catch(failed('start', 'the database was not brought to db/schema.sql: '));      // its own functions and its indexes (db/keep.js), beside the start: nothing waits for it
    await keys();
    await loadSites().catch(failed('sites', 'where the site is at was not read: '));      // before anything hands its address on (HOME.host)
    const ruled = () => warns.start({ q, by: byRules, changed: () => kept.forget('the legend') }).then(all => console.log('[rules] ' + all.length + ' rules say what is late or asks to be looked at' + (all.some(r => r.odd.length) ? '; one that says something they do not know holds nowhere: ' + all.filter(r => r.odd.length).map(r => '#' + r.h).join(', ') : ''))).catch(failed('rules', 'what is late was not read: '));
    await readAdmins('at the start').catch(failed('admins', 'not read at the start, tried again in a minute: '));      // who is an administrator: Mench says (see ADMINS)
    await colors.look(q).catch(failed('colors', 'the colors of the site were not read: '));
    await firstPictures.look(q).catch(failed('pictures', 'the pictures of new things were not read: '));
    await numbers.look(q).then(n => console.log('[numbers] ' + n.held + ' of the ' + n.asked + ' numbers the site decides by are read' + (n.lost.length ? '; as they last were: @' + n.lost.join(', @') : '') + (n.missing.length ? '; not on Mench: @' + n.missing.join(', @') : '')));      // numbers.js: before anything asks for one
    await ruled();
    await harness.look(q).catch(failed('ai', 'what one intent may set was not read: '));      // before any intent is asked for it (apps/5705434.js)
    await lookApps();                                            // which apps are open (apps/6287.js)
    await saidApps.look().catch(e => console.error('[apps] the ones said on Mench were not read: ' + quiet(e)));      // and what the ones with no code of their own show (apps/7938657.js)
    await require('./apps/3900164.pmsmodel').look(q).catch(failed('pms', 'the fields a connection brings in were not read: '));      // before any of them is asked for
    await jobs.paced();                                          // how often each has its turn
    jobs.start(['JobAdministrators']);                         // and read again every minute, from now: a background job (apps/6172865.js)
    // every instruction the site works by, read once and kept in memory, and again every five minutes (skills.js)
    await engine.start({ q, pub, by: byRules, log: line => console.log('[skills] ' + line) }).then(r => console.log('[skills] ' + r.held + ' of the ' + r.of + ' skills the site works by are in memory, and ' + r.more + ' more' + (r.missing.length ? '; not on Mench yet: ' + r.missing.map(k => '#' + k).join(', ') : '')), failed('skills', 'not read: '));
    await settleBirths().catch(failed('merge', 'the births merged entities answer to were not read: '));      // which entity each birth the code knows is now, merges followed, before anything is looked for by its birth
    await knowFiles();                                         // which entity a PDF stands under, before anybody is shown one
    // what the code needs and Mench never held (tray.js), written once: the entities, then the texts, then the skills, which reference them
    // What gets a new name has it before anything else is laid: a term in the tray is said as its entity is called that day, so whatever names it says the new one
    let laid = null; const lay = async () => { const said = async () => terms.through(tray, await meant(terms.keysIn(JSON.stringify(tray))).catch(() => ({}))), put = what => registry.write(pool, { domain: HOME.id, creator: HOME.id, by: tray.by, ...what, log: line => console.log('[registry] ' + line) }).catch(failed('registry', 'nothing was written: ')), told = made => { if (made && (made.entities || made.links || made.changes)) { console.log('[registry] ' + made.entities + ' entities and ' + made.links + ' links written, moved or taken apart, and ' + made.changes + ' descriptions said anew'); kept.forget('the sites'); beat.at = 0; } return made; };
      laid = await said(); const free = laid.changes.filter(c => c.intent && c.to && !c.was), names = laid.changes.filter(c => c.handle && c.to); if (free.length) await engine.sayAnew({ pool, q, pub, site: HOME, changes: free, log: line => console.log('[intents] ' + line) }).catch(failed('intents', 'not said anew: '));      // (an intent that leaves its address to an app goes first)
      const had = names.length ? told(await put({ changes: names })) : null; if (had && had.changes) { kept.forget(); laid = await said(); }
      told(await put({ entities: laid.entities, links: laid.links, changes: laid.changes.filter(c => c.handle), named: laid.named, blocked: laid.blocked, apart: laid.apart, moved: laid.moved, merged: laid.merged })); await knowFiles(); };
    // what a link says by naming an entity (named.js): held before anybody can write one, and where Mench lacks one, what is laid is written first
    await linksSay.look(q).catch(failed('named', 'what links say was not read: ')); if (linksSay.state().missing.length) { await lay(); kept.forget(); await linksSay.look(q).catch(failed('named', 'what links say was not read: ')); }
    { const n = linksSay.state(); console.log('[named] ' + n.held + ' of the ' + n.asked + ' entities links say something by are read' + (n.missing.length ? '; not on Mench: @' + n.missing.join(', @') : '')); }
    { const n = await limits.look(q); console.log('[limits] ' + n.closes + ' types of link close an intent, as Mench says: ' + n.out + ' keep out and ' + (n.closes - n.out) + ' let in, ' + n.all + ' ask for all they name'); }      // before anybody is shown an intent (limits.js)
    state.ready = true; state.trouble = '';
    console.log('[start] sign-in is open');
    await searchReady().catch(failed('search'));
    if (!laid) await lay();
    await registry.join(q, laid.merged, async (from, into) => merging.into(HOME, { id: Number(await born.idOf(q, born.OWNER)), admin: true }, from, into), line => console.error('[registry] ' + line)).catch(failed('registry', 'two were not made one: '));
    await menuNumbers.look(q).catch(failed('menu', 'what its numbers count was not read: '));
    // what everybody did within the hour, by which it is said how often they may do it again (often.js), and once more for what was still written by the server before this one
    for (const ms of [0, 120000]) setTimeout(() => often.look(q, born.idsOf).then(n => { if (n) console.log('[often] what ' + n + ' did within the hour is known from Mench'); }).catch(failed('often', 'what was done within the hour was not read: ')), ms);
    // whom a lead is about is an entity of their own (apps/5699101.who.js): written now for the ones that have none yet, and once more for what the server before this one wrote meanwhile
    for (const ms of [0, 120000]) setTimeout(() => asApp('People', () => leads.settle(HOME)).then(r => { if (r && (r.written || r.gone)) { beat.at = 0; console.log('[leads] ' + r.written + ' of them are about somebody now, and ' + r.gone + ' whom no lead is about are gone'); } }).catch(failed('leads', 'whom they are about was not written: ')), ms);
    // what one link said several of, in a list that says each by itself (onebyone.js). Once more for what the server before this one wrote meanwhile
    // the files that said what they are in a sentence of their description say it by facts, some at each start, until none is left (apps/12524.facts.js)
    for (const ms of [0, 120000]) setTimeout(() => asApp('BackgroundView', () => fileFacts.sweep({ site: HOME.id })).then(n => { if (n) { beat.at = 0; console.log('[media] ' + n + ' files say what they are by facts now'); } }).catch(failed('media', 'what is known of the files was left in their descriptions: ')), ms);
    for (const ms of [0, 120000]) setTimeout(() => asApp('BackgroundView', () => oneByOne.sweep({ q, pool, site: HOME.id })).then(n => { if (n) { beat.at = 0; kept.forget(); console.log('[links] ' + n + ' that said several things say each by itself now'); } }).catch(failed('links', 'what said several things was left as it was: ')), ms);
    await seedWords().catch(failed('words', 'nothing was written: '));
    await registry.write(pool, { domain: HOME.id, creator: HOME.id, links: laid.his, log: line => console.log('[registry] ' + line) }).then(made => { if (made.links) { console.log('[registry] ' + made.links + ' links written as the owner'); beat.at = 0; } }).catch(failed('registry', 'what he said yes to was not written: '));
    await engine.write({ pool, q, pub, site: HOME, by: '', all: laid.skills, log: line => console.log('[skills] ' + line) }).then(async done => { if (done.written.length) { beat.at = 0; console.log('[skills] ' + done.written.length + ' skills written'); await engine.again(); } }).catch(failed('skills', 'not written: '));
    // the intents Mench is still to be given (tray.js, intents): the ones About leads to, when something new is to be said there
    await engine.write({ pool, q, pub, site: HOME, all: laid.intents, of: [], log: line => console.log('[intents] ' + line) }).then(async done => { if (done.written.length || done.led) { await ruled(); beat.at = 0; kept.forget(); documents.forget(); console.log('[intents] ' + done.written.length + ' intents written as ' + (tray.by ? 'the owner' : 'the site itself')); } }).catch(failed('intents', 'not written: '));
    await engine.sayAnew({ pool, q, pub, site: HOME, changes: laid.changes.filter(c => c.intent), log: line => console.log('[intents] ' + line) }).then(async n => { if (n) { beat.at = 0; documents.forget(); console.log('[intents] ' + n + ' intents of the site said anew'); await engine.again(); } }).catch(failed('intents', 'not said anew: '));      // (a skill among them says more now, such as which app it is of)
    // what is looked up once and used all the time
    await standSpaces().catch(failed('spaces', 'the standing spaces were not written: '));
    await spaces.now().catch(failed('spaces', 'the spaces were not read: '));      // (spaces.js, read by GRANTED above)
    await tasks.known().catch(failed('tasks', 'the mark that gives a task was not read: '));      // (given.js, read by GRANTED above)
    await menuEntriesFound().catch(failed('menus', 'the entries were not found: '));
    await leadChoices().catch(failed('ai', 'the choices of who goes first were not read: '));
    social.found({ accepted: await born.idOf(q, 'MessageAccepted').catch(() => 0) });
    // first the calls the server before this one kept (a minute at the most), then the runs a restart cut short: a run under way holds calls back
    asApp('PMSImporter', () => pms.takeCalls()).catch(failed('pms', 'the calls kept by the server before were not taken up: ')).then(() => asApp('PMSImporter', () => pms.resume())).catch(failed('pms', 'imports were not taken up again: ')).finally(() => { state.resumed = Date.now(); })
      .then(() => asApp('PMSImporter', () => pms.freshCalls())).catch(failed('pms', 'the calls of the connections were not looked at: '))      // and each app that calls is asked to call for all the site follows today
      .then(() => asApp('PMSImporter', () => pms.settled())).catch(failed('pms', 'what the connections brought in was not given its place: '));      // and what they brought in stands under what it names, now that Mench holds it
    // What the server does by itself from here on is its background jobs (apps/6172865.js, and the list above start()): loops when
    // their minute comes, AI batches and agents' tasks as they come back, a month's Genie invoices once it is over, the
    // tests by the clock. Each is set going here, counted, said in the log, and shown in Background View.
    // what went wrong on the servers of the last day, and from here on every time something does (apps/3904955.errors.js)
    born.idsOf(q, ['ErrorsThatCame', 'TestCases']).then(at => errors.keep({ q, pool, site: HOME.id, list: Number(at.errorsthatcame) || 0, app: Number(at.testcases) || 0, as: work => asApp('TestCases', work), loop: repairs.log })).then(n => { if (n) console.log('[errors] ' + n + ' of the last day are known here'); }).catch(failed('errors', 'what went wrong before was not read: '));
    slowOpenings.tidy().catch(failed('errors', 'the openings that are long over were not taken back: '));
    jobs.start();
    asApp('PMSImporter', () => pms.watch()).catch(() => {});      // and the connections a member set to update by themselves are looked at every few minutes
    emoji.json().then(has => has.length > 2 ? [] : emoji.look({ site: HOME, by: tray.by, log: line => console.log('[emoji] ' + line) })).then(list => { if (list.length) { beat.at = 0; console.log('[emoji] ' + list.length + ' emoji written on Mench, each under its group'); } }).catch(failed('emoji', 'the emoji were not brought in: '));      // a Mench that holds none yet: from then on a loop looks for new ones
    namesByNumber().catch(failed('refs', 'whom descriptions name was not looked through: '));      // (apps/31912.refnames.js)
    api.timeline(HOME, null, () => null).catch(failed('feed'));      // the feed and what is trending are read once now, so their first reader does not wait
    trending({ id: HOME.id }, new Set()).catch(() => {});
    await readFileStore('at the start').catch(failed('media', 'the connection that keeps files was not read: '));      // the AWS connection the home site uses, if it uses one
    media.check().catch(failed('media', 'the check did not run: '));      // can this server write to the bucket? said once in the log
    // what started a loop just before the last server stopped is taken up, once that one is gone for sure (3904406.happens.js)
    setTimeout(() => { happening.resume().then(n => { if (n) console.log('[loops] ' + n + ' runs that a server before this one had begun are made'); }).catch(failed('loops', 'what had begun was not taken up: ')); }, 30000).unref();
    // the start is whole: said once, and kept on Mench as a turn of @JobServerStart, so that a server which starts again and again on the same code is known
    if (!state.whole) { state.whole = Date.now(); const m = vitals.memory();
      jobs.said('JobServerStart', Sx('SayStartedWholeAfterSUsingOfMB3w1h', "started, whole after {} s, using {} of {} MB ({}, {})", Math.round((state.whole - STARTED) / 1000), Math.round(m.used / 1048576), Math.round(m.most / 1048576), BUILD.slice(0, 7), SERVER), { ms: state.whole - STARTED }).catch(() => {}); }
    if (!state.warm) await warmUp().catch(failed('start', 'what everybody asks for was not read ahead: '));
  } catch (e) {
    console.error('[start] ' + e.message);
    if (state.ready) { jobs.start();                         // a start that stumbled after sign-in opened still does its work by itself, and says so where the jobs are read
      jobs.said('JobServerStart', Sx('SayStartedAndStumbledAfterSignInOpened8u46', "started ({}, {}), and stumbled after sign-in opened: {}", BUILD.slice(0, 7), SERVER, jobsOf.quiet(e)), { failed: true, ms: Date.now() - STARTED }).catch(() => {}); }
    if (!state.ready) { state.trouble = e.message; keyring = null; setTimeout(start, ++state.tries < 30 ? 60000 : 300000).unref(); }   // try again each minute for half an hour, then every five minutes: a Mench that is put right opens by itself
  }
}

/* ---------- http ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const { newModelsRun, allModelsPage } = require('./apps/3895802.news')({ ai, esc, hostOf, models, pathOf, quiet, reach,
  writeTo });      // All Models: the new ones, found and told
// Readers are told which platform a site runs on in one place only, its sign-in page. Programs are told on every answer:
// in this header, in the "generator" line and the opening comment of each page (web/index.html), and at the top of /robots.txt.
const PLATFORM = 'Mench (https://mench.com)';
// The page names what it is drawn with by the version of what each says: its code (pageparts.js), the words (legend), the stylesheet and
// the icons. So an update shows at the next page load, and a browser takes anew only what the update changed.
const packed = new Map();                                    // static files, compressed once per way of compressing: the last of each
// The stylesheet is sent with the fonts it names (apps/42582.fontfiles.js), the colors of Mench (apps/7888518.js) and its sizes (apps/3898679.sizes.js), with every size of text multiplied by --fs (apps/42582.fonts.js, scaled) and without its comments, worked out once until one of
// them changes. Its version says both, `<the sheet>-<the colors and the sizes>`, so an open page can tell what changed on Mench from an update of the site, and takes it (page/shell.js, designOwn)
const sizes = require('./apps/3898679.sizes');
const SHEET = path.join(WEB, 'styles.css'), ICONS = path.join(WEB, 'icons.js'), stamp = file => (process.env.MENCH_DEV ? fs.statSync(file).mtimeMs : 0), sheets = new Map(); let iconsHeld = { key: -1, v: '' };
// `id`: of which app; '' for what every page shares
function sheet(id = '') {
  const faces = fontFiles.faces(), file = path.join(__dirname, pageparts.sheetOf(id)), looks = colors.mark() + sizes.mark() + fontFiles.mark(), key = looks + ':' + stamp(file), had = sheets.get(id); if (had && had.key === key) return had;
  const plain = fs.readFileSync(file, 'utf8'), as = css => pageparts.bareCss(fontsOf.scaled(css)), text = Buffer.from((id ? '' : faces) + as(sizes.dress(colors.dress(plain))));
  const now = { key, text, v: (id ? pageparts.said().v[id] : pageparts.version(as(plain))) + '-' + looks }; sheets.set(id, now); return now;
}
const sheetAt = id => pageparts.address(id, 'css') + sheet(id).v.replace(/^[^-]*/, '');      // where a page asks for the styles of an app: by its version, and that of the colors
const iconsV = () => { const key = stamp(ICONS); if (iconsHeld.key !== key) iconsHeld = { key, v: pageparts.version(fs.readFileSync(ICONS)) }; return iconsHeld.v; };
// The code of the app an address opens is on its way with the page, and its styles are there before anything is drawn (page/bring.js asks for it by the same address): the home page's, an entity's, an intent's, or an app's, by its own handle and by that
// of the tab it is opened on; an app that is nothing but its tabs opens on the first of them, and one that is said on Mench has no code to send (apps/7938657.page.js draws it)
let byHandle = { of: null, at: new Map() };
const viewNamed = (h, legend) => {      // which app's page is at an address that begins with this, by the handle the app has now
  const of = (legend && legend.words) || {}; if (byHandle.of !== of) { const said = new Set(((legend && legend.saidApps) || []).map(a => a.born)); byHandle = { of, at: new Map(Object.keys(of).map(b => [of[b].handle.toLowerCase(), pageparts.viewOf(b) || (said.has(b) ? b : '')])) }; }
  return byHandle.at.get(String(h || '').toLowerCase());
};
const partsOf = u => { try { return decodeURIComponent(u.pathname).split('/').slice(1); } catch (e) { return ['']; } };      // (a broken % names nothing)
/* What a page opens on is asked for before anything else, while the code that shows it is on its way, and the page takes it from there (`early`, page/start.js): a tree, where the address opens one (/slide/Hashtag, or what its form is about behind
   that, /slide/Hashtag/@Home), and the covers of a home page that opens on them (apps/14565.covers.js) */
const askedFirst = path => '<script>window.MENCH_WALK = { path: "' + path + '", answer: fetch("' + path + '", { headers: { accept: "application/json" } }).then(async r => ({ status: r.status, ok: r.ok, text: await r.text() })).catch(() => null) };</script>\n';
const earlyOf = (u, told, site) => { const [app, name = '', ...on] = partsOf(u), tag = name.toLowerCase(), path = '/api/discover/' + tag + (on.length ? '?on=' + on.join(',') : ''); if (!app && u.pathname === '/') return site && site.covers ? askedFirst('/api/covers') : '';
  if (!on.length && /^@[a-z0-9]{1,80}$/.test(tag) && viewNamed(app, told && told.of) === 'slide') return askedFirst('/api/slide/' + tag);
  return on.every(h => /^@[A-Za-z0-9]{1,80}$/.test(h)) && on.length < 3 && /^[a-z0-9]{1,55}$/.test(tag) && ['slide', 'discover'].includes(viewNamed(app, told && told.of)) ? askedFirst(path) : ''; };
function codeOf(u, told, site) {
  const { views, v, needs } = pageparts.said(), legend = told && told.of, all = new Set(), add = id => { if (id && v[id] && !all.has(id)) { all.add(id); (needs[id] || []).forEach(add); } }, [first] = partsOf(u), view = h => viewNamed(h, legend);
  const app = view(first), row = app && !views[app] && legend.tabs && legend.tree && legend.tree[String((legend.tabs.rows || {})[app]).toLowerCase()], tab = view(u.searchParams.get('tab')) || (row && row.s && row.s[0] && (pageparts.viewOf(row.s[0][0]) || row.s[0][0]));
  if (!first && site && site.homeKind === 'genie') add(views.geniehome);
  add(views[!first ? 'home' : first[0] === '@' ? 'entity' : !app ? 'intent' : views[tab] ? tab : app]);
  return [...all].map(x => (pageparts.said().css.includes(x) ? '<link rel="stylesheet" href="' + esc(sheetAt(x)) + '">\n' : '') + '<link rel="preload" as="script" href="' + esc(codeAt(x, told)) + '">\n').join('');
}
const BUILD = String(process.env.RENDER_GIT_COMMIT || Date.now().toString(36)).replace(/[^A-Za-z0-9]/g, '').slice(0, 12);
// A cover may be a reference to an entity that stands for a photo ("@Image0ba0…"). Wherever an answer carries such a cover,
// it leaves with the picture's address in its place and the reference beside it (coverRef), so every page draws it as it
// draws any picture. Answers with no such cover, which is nearly all of them, are sent as they are. Whoever stands in an answer several times, such as
// somebody in three spaces, is one object there, and may be in another answer at that very moment: so each is kept with the reference it was found with.
const coverMemo = new Map();
function coversIn(x, found, depth = 0) {
  if (!x || typeof x !== 'object' || depth > 12) return found;
  if (Array.isArray(x)) { for (const v of x) coversIn(v, found, depth + 1); return found; }
  for (const k in x) { const v = x[k]; if (k === 'cover') { if (typeof v === 'string' && v.charCodeAt(0) === 64 && /^@[A-Za-z0-9]{1,55}$/.test(v)) found.push([x, v]); } else if (v && typeof v === 'object') coversIn(v, found, depth + 1); }
  return found;
}
async function coverUrls(handles) {
  const now = Date.now(), ask = handles.filter(h => !(coverMemo.has(h) && now - coverMemo.get(h).at < 120000));
  if (ask.length) {
    const rows = await mench.entities(q, { named: ask, if: `cover ~* '^https://'` }, 'lower(handle) AS h, cover');
    if (coverMemo.size > 5000) coverMemo.clear();
    for (const h of ask) coverMemo.set(h, { at: now, url: (rows.find(r => r.h === h) || {}).cover || '' });
  }
}
// Sent small: words go out compressed, brotli where the browser takes it, else gzip, from 1 KB up.
// An answer of the API carries a tag of what it holds, so a page that asks again for the same gets "not changed" and no body.
const zlib = require('zlib');
function squeeze(req, buf, quality) {
  const take = String((req && req.headers['accept-encoding']) || '');
  if (buf.length < 1024) return Promise.resolve([buf, '']);
  if (/\bbr\b/.test(take)) return new Promise(ok => zlib.brotliCompress(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: quality, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: buf.length } }, (e, out) => ok(e ? [buf, ''] : [out, 'br'])));
  if (/\bgzip\b/.test(take)) return new Promise(ok => zlib.gzip(buf, { level: quality > 6 ? 9 : 6 }, (e, out) => ok(e ? [buf, ''] : [out, 'gzip'])));
  return Promise.resolve([buf, '']);
}
const tagOf = buf => 'W/"' + crypto.createHash('sha1').update(buf).digest('base64url').slice(0, 22) + '"';
// what an answer says where it wears such pictures: null where it wears none, which is nearly always
const covered = body => { const held = coversIn(body, []); return !held.length ? null : coverUrls([...new Set(held.map(([, ref]) => ref.slice(1).toLowerCase()))]).then(() => { for (const [o, ref] of held) { o.coverRef = ref; o.cover = (coverMemo.get(ref.slice(1).toLowerCase()) || {}).url || ''; } }).catch(() => {}); };
const json = (res, code, body) => {
  const send = () => {
    const req = res.req, buf = Buffer.from(JSON.stringify(body)), head = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache', 'x-powered-by': PLATFORM, vary: 'Accept-Encoding, Cookie' }, took = (reader.getStore() || {}).took;
    if (took) { const say = line => console.log(line); head['server-timing'] = took.says(); if (req.headers['x-timing'] === 'plan') took.plan(ask, say); took.code(say).catch(e => console.error('[code] ' + quiet(e))); }
    if (code === 200 && req && req.method === 'GET' && !req.headers['x-asked']) {      // (an answer to typed words is kept by no browser)
      const tag = tagOf(buf);
      head.etag = tag;
      if (req.headers['if-none-match'] === tag) { res.writeHead(304, head); return res.end(); }
    } else head['cache-control'] = 'no-store';
    squeeze(req, buf, 4).then(([out, enc]) => { if (enc) head['content-encoding'] = enc; head['content-length'] = out.length; res.writeHead(code, head); res.end(out); });
  };
  const wears = code === 200 ? covered(body) : null; return wears ? void wears.then(send) : send();
};
// The gateway calls the site's own addresses, on this same server, as the member a key belongs to. Who that is travels
// as a ticket: a random word kept here for a few seconds, taken once, and only from a request that came from this
// machine. So an endpoint can do exactly what its member can do on the site, and nothing the site would refuse.
const tickets = new Map();
const fromHere = req => /^(::1|::ffff:127\.0\.0\.1|127\.0\.0\.1)$/.test(req.socket.remoteAddress || '');
// The address a request came from, by which sign-in codes, invitations, new accounts and searches are counted. Cloudflare, which
// stands before the host, says it in a header of its own that a visitor cannot write. What a visitor sends as X-Forwarded-For is
// kept in front of it, so its first address is anybody's word: with a new one in each request no limit held.
const callerOf = req => String(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
function ticketed(req) {                                // null: no ticket · false: one that does not hold · the member it stands for
  const word = req.headers['x-mench-ticket'];
  if (!word) return null;
  const t = fromHere(req) ? tickets.get(String(word)) : null;
  tickets.delete(String(word));
  if (t && t.until > Date.now()) req.menchApp = t.app || 0;      // the app of the door it came through (the API): kept with the ticket, never read from the request
  return t && t.until > Date.now() ? t.me : false;
}
const { LIMIT: PER_MINUTE, keyOwner, keyList, keyMake, keyMember, keyDrop, apiMay, inner, apiNames, whereOf, cameAt, apiDocs, apiPage,
  apiRun, gateway, keysDo } = require('./apps/3901682.keys')({ ADMINS, byWhom, HOME, LEGEND, LIMITS, OPEN, PLATFORM, ai, callerOf, fromHere, healthPass, keys,
  legend, letIn: (...a) => byLink.stands(...a), made, mayEdit, pathOf, connectionsPage, pool, q, quiet, readJson, state, tell: (...a) => tell(...a), tickets });      // the API: keys, and the gateway that answers /api/v1

/* ---------- agents: signing one in (apps/7694841.oauth.js), and /mcp, where it finds Mench among its tools (apps/7694841.mcp.js) ---------- */
// The All AI Agents app (apps/3467947.js): what its page shows, and the intents that say how to connect each agent.
const agents = agentsOf({ pool, q, pub, ai, present, CARD, OPEN, LIMITS, mention: T.mention, byWhom, keyList, pulse, log: line => console.log('[agents] ' + line),
  scopes: async () => { const n = await apiNames(); return apiv1.SCOPES.filter(x => x[0] !== 'admin').map(([key, h]) => ({ key, handle: n(h).handle, name: n(h).name, about: n(h).about })); } });
const box = async () => oauth.boxer((await keys()).session);                    // the boxed values of a sign-in (apps/7694841.oauth.js) are made from the site's own key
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
  if (!pool || !state.mench) { req.resume(); return send(503, { error: 'temporarily_unavailable', error_description: Sx('SayMenchIsNotReadyYetTryAgainInAMoment7frg', "{Mench} is not ready yet. Try again in a moment") }); }
  const b = await box();
  if (at === oauth.PATHS.authorize) {                                              // a member's browser, sent here by the agent they are connecting
    req.resume();
    const page = await pathOf('PMSImporter'), asked = say => where + page + (page.includes('?') ? '&' : '?') + say, to = location => { res.writeHead(302, { location, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }); res.end(); };
    if (req.method !== 'GET') return send(405, { error: 'invalid_request', error_description: Sx('SayASignInBeginsWithGET5cio', "A sign-in begins with GET") }, { allow: 'GET' });
    // Whatever is wrong with a request is said to the person, on this site: nobody is passed on to an address a stranger
    // registered a moment ago until they have seen where it leads and pressed the button themselves.
    if (apiMay('signin ' + from, 120)) return send(429, { error: 'temporarily_unavailable', error_description: Sx('SayTooManyRequestsFromThisAddressTryAgainInAMin1ock', "Too many requests from this address. Try again in a minute") }, { 'retry-after': '60' });
    try {
      const r = await oauth.ask(b, u.searchParams, where, { log: line => console.log('[agents] ' + line) });
      console.log('[agents] ' + (r.ask ? 'asked to connect by "' + r.client.name + '" (' + (r.client.kind === 'document' ? 'known by a document at ' + r.client.host : 'registered here') + '), returning to ' + (r.returns.loop ? 'the device itself' : r.returns.host) : 'a request to connect was not one this site takes'));
      return to(asked(r.ask ? 'connect=' + r.ask : 'refused=request'));
    } catch (e) { if (e instanceof oauth.Refuse) { console.log('[agents] a request to connect was turned away: ' + e.say); return to(asked('refused=' + (e.code === 'invalid_client' ? 'app' : 'address'))); } throw e; }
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
      catch (e) { if (e.undo) { const [l] = await mench.links(q, { id: e.undo }, 'entity_out'); if (l) await keyDrop(site, { id: Number(l.entity_out) }, e.undo).catch(() => {}); console.log('[agents] a code was sent twice: the connection made from it is ended (link ' + e.undo + ')'); } throw e; }
      const [usr] = await mench.entities(q, { id: got.member }, 'id, handle');
      if (!usr) throw new oauth.Refuse('invalid_grant', Sx('SayTheMemberWhoAllowedThisIsNoLongerHere', "The {member} who allowed this is no longer here"));
      if (!(await rights.can(Number(usr.id), OUTSIDE))) throw new oauth.Refuse('access_denied', rights.refused());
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
// The Agent Card (apps/5707369.a2a.js): what another agent reads to learn that this site is an agent, where it is asked and what it can
// be asked. Public, and made from Mench each time: the site's name and its AI apps.
async function agentCard(req, res, u, site) {
  req.resume();
  if (req.method === 'OPTIONS') { res.writeHead(204, OPEN_TO_ALL); return res.end(); }
  const send = (code, body, more) => { const buf = Buffer.from(body); res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'x-powered-by': PLATFORM, ...OPEN_TO_ALL, ...(more || {}), ...(code === 304 ? {} : { 'content-length': buf.length }) }); res.end(req.method === 'HEAD' || code === 304 ? undefined : buf); };
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, JSON.stringify({ error: Sx('SayThisAddressIsReadWithGET5u79', "This address is read with GET") }), { allow: 'GET, HEAD' });
  if (!pool || !state.mench) return send(503, JSON.stringify({ error: Sx('SayMenchIsNotReadyYetTryAgainInAMoment7frg', "{Mench} is not ready yet. Try again in a moment") }), { 'cache-control': 'no-store' });
  const body = JSON.stringify(a2aOf.card({ name: site.name, where: whereOf(req), page: await pathOf('API'), version: require('./package.json').version, apps: await ai.apps().catch(() => []) }), null, 2);
  const tag = '"' + crypto.createHash('sha256').update(body).digest('base64url').slice(0, 27) + '"', caching = { 'cache-control': 'public, max-age=300', etag: tag };
  if (String(req.headers['if-none-match'] || '').split(',').map(x => x.trim()).includes(tag)) return send(304, '', caching);
  return send(200, body, caching);
}
// /a2a: this site as an agent, by the A2A protocol's JSON-RPC binding (apps/5707369.a2a.js). A key of a member comes with every
// request, as at /mcp: the message it sends is an intent written as that member, and the task it gets back is that intent.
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
  if (!pool || !state.mench) { req.resume(); return send(503, rpc(a2aOf.CODE.internal, Sx('SayMenchIsNotReadyYetTryAgainInAMoment7frg', "{Mench} is not ready yet. Try again in a moment"))); }
  const sent = /^Bearer\s+(\S+)\s*$/i.exec(req.headers.authorization || ''), page = await pathOf('API');
  const wall = say => { req.resume(); return send(401, rpc(a2aOf.CODE.request, say), { 'www-authenticate': 'Bearer realm="' + where + a2aOf.PATH + '"' }); };
  if (!sent) return wall(Sx('SaySendAnAPIKeyOfAMemberWithEachRequestAuthoriz727p', "Send an API key of {a member} with each request: Authorization: Bearer <key>. {A member} makes one at {}", where + page));
  const k = await keyOwner(sent[1]), [usr] = k && !k.aud ? await mench.entities(q, { id: k.member }, 'id, handle, name, cover') : [];      // a key a member made by hand: one an agent was given for /mcp opens that address alone
  if (!usr) { const slow = apiMay('unknown ' + from, 120); if (slow) { req.resume(); return send(429, rpc(a2aOf.CODE.request, Sx('SayTooManyKeysThatAreNotKnownHereTryAgainInSeco64k3', "Too many keys that are not known here. Try again in {} seconds", slow)), { 'retry-after': String(slow) }); }
    return wall(Sx('SayThatKeyIsNotKnownHereAMemberMakesOneAt0s8r', "That key is not known here. {A member} makes one at {}", where + page)); }
  if (!(await rights.can(Number(usr.id), OUTSIDE))) { req.resume(); return send(403, rpc(a2aOf.CODE.request, rights.refused())); }
  const me = keyMember(usr, k), wait = apiMay('key ' + me.keyLink, PER_MINUTE.key);
  if (wait) { req.resume(); return send(429, rpc(a2aOf.CODE.request, Sx('SayThatIsRequestsInAMinuteTheMostAConnectionMak5e0m', "That is {} requests in a minute, the most {a connection} makes. Try again in {} seconds", PER_MINUTE.key, wait)), { 'retry-after': String(wait) }); }
  let msg;
  // a body that cannot be read is an error of the protocol, answered as its reference server answers it: HTTP 200 with the error in it
  try { msg = await readJson(req); } catch (e) { return send(200, e.status === 413 ? rpc(a2aOf.CODE.request, Sx('SayThatIsTooLongToSend', "That is too long to send")) : rpc(a2aOf.CODE.parse, Sx('SayTheBodyWasNotJSON4khj', "The body was not JSON"))); }
  try {
    const out = await a2a.handle(msg, req.headers['a2a-version'] ?? u.searchParams.get('A2A-Version') ?? '', { me, site: { id: site.id, name: site.name }, where, apps: await ai.apps().catch(() => []),
      publish: text => inner(req, me, 'POST', '/api/intents', { text }),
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
    if (req.method === 'GET' && /text\/html/.test(req.headers.accept || '')) { res.writeHead(302, { location: await connectionsPage(), 'cache-control': 'no-store' }); return res.end(); }
    return send(405, { jsonrpc: '2.0', error: { code: mcp.CODE.request, message: Sx('SayThisAddressTakesPOSTOneJSONRPCMessageInEachR9w2g', "This address takes POST: one JSON-RPC message in each request") } }, { allow: 'POST' });
  }
  const origin = req.headers.origin;
  if (origin !== undefined && !/^(null|https?:\/\/[A-Za-z0-9.\-:\[\]]{1,255})$/.test(String(origin))) { req.resume(); return send(403, { jsonrpc: '2.0', error: { code: mcp.CODE.request, message: Sx('SayThatOriginIsNotOneThisAddressAnswers', "That origin is not one this address answers") } }); }
  if (!pool || !state.mench) { req.resume(); return send(503, { error: Sx('SayMenchIsNotReadyYetTryAgainInAMoment7frg', "{Mench} is not ready yet. Try again in a moment") }); }
  const sent = /^Bearer\s+(\S+)\s*$/i.exec(req.headers.authorization || ''), page = await connectionsPage();      // where agents are connected
  const wall = (error, say) => { req.resume(); return send(401, { error: say }, { 'www-authenticate': oauth.challenge(where, error, error ? say : '') }); };
  if (!sent) return wall('', Sx('SaySignInToUseMenchHereAnAgentIsConnectedAt6kyg', "Sign in to use {Mench} here. {An agent} is connected at {}", '' + where + page));
  // agents reach this address from servers many members share, so a key that is known is never held up by the unknown ones the same address sent
  const k = await keyOwner(sent[1]), [usr] = k && (!k.aud || k.aud === oauth.resourceOf(where)) ? await mench.entities(q, { id: k.member }, 'id, handle, name, cover') : [];
  if (!usr) { const slow = apiMay('unknown ' + from, 120); if (slow) { req.resume(); return send(429, { error: Sx('SayTooManyKeysThatAreNotKnownHereTryAgainInSeco64k3', "Too many keys that are not known here. Try again in {} seconds", slow) }, { 'retry-after': String(slow) }); }
    return wall('invalid_token', Sx('SayThatKeyIsNotKnownHereTheConnectionMayHaveBee5et3', "That key is not known here. The {connection} may have been ended: connect again")); }
  if (!(await rights.can(Number(usr.id), OUTSIDE))) { req.resume(); return send(403, { error: rights.refused() }); }
  const me = keyMember(usr, k), wait = apiMay('key ' + me.keyLink, PER_MINUTE.key);
  if (wait) { req.resume(); return send(429, { error: Sx('SayThatIsRequestsInAMinuteTheMostAConnectionMak5e0m', "That is {} requests in a minute, the most {a connection} makes. Try again in {} seconds", PER_MINUTE.key, wait) }, { 'retry-after': String(wait) }); }
  let msg;
  try { msg = await readJson(req); } catch (e) { return send(e.status === 413 ? 413 : 400, { jsonrpc: '2.0', error: { code: mcp.CODE.parse, message: e.status === 413 ? Sx('SayThatIsTooLongToSend', "That is too long to send") : Sx('SayTheBodyWasNotJSON4khj', "The body was not JSON") } }); }
  try {
    const info = { site: site.name, where, me, agents: page, aiApps: (await ai.apps().catch(() => [])).filter(a => a.service).map(a => a.handle) };
    const out = await mcp.handle(msg, req.headers, { me, info, named: await apiNames(), run: async (e, x) => { const r = await apiRun(req, site, me, e, x); ctxServer.heard(site, me).catch(err => console.error('[contextserver] that an app asked was not noted: ' + quiet(err))); if (e.group !== 'read') console.log('[mcp] member ' + me.id + ' ' + mcp.TOOLS[e.key]); return r; } });
    if (!out.body) { res.writeHead(out.status, OPEN_TO_ALL); return res.end(); }
    return send(out.status, out.body);
  } catch (e) {
    console.error('[mcp] ' + quiet(e));
    return send(500, { jsonrpc: '2.0', ...(msg && (typeof msg.id === 'string' || Number.isInteger(msg.id)) ? { id: msg.id } : {}), error: { code: mcp.CODE.internal, message: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") } });
  }
}
// What a member is asked when an agent sends them here: who is asking, where they will be sent back to, and what it may do. (shut: they were not given that an agent outside Mench reads and writes for them, and none does)
async function connectAsk(req, site, me, word) {
  const a = oauth.asked(await box(), word, whereOf(req));
  if (!a) return { ok: false, gone: true };
  const mine = (await keyList(me)).keys.filter(k => k.via === 'agent').length, scopes = (await agents.scopes()).filter(s => a.scopes.includes(s.key));
  return { ok: true, shut: !rights.may(me, OUTSIDE) || undefined, name: a.client.name, known: a.client.document, agent: await agents.agentOf(a.back.uri), back: { host: a.back.host, local: a.back.loop }, scopes, left: a.left, address: oauth.resourceOf(whereOf(req)), full: mine >= agentsOf.MOST, most: agentsOf.MOST };
}
// Mench for Chrome (apps/7722704.js, extension/): a browser connected by its member, the vault through it, and a page
// snapped to see what Mench holds that it speaks of
const browserExt = require('./apps/7722704')({ q, pool, pub, born, reader, api, webPages, shut: fileShut, apiMay,
  snap: { things, spaces, manage, keeps, may: mayMakeEntities, fresh: isFresh, bodies: (rows, me) => bodiesFor(rows, me), opens: me => newIntent.who(me), ai: { smallest: (...a) => ai.smallest(...a), aside: (...a) => ai.aside(...a) } },
  keys: () => keys(), can: (...a) => rights.can(...a), agents: async me => (await keyList(me)).keys.filter(k => k.may !== 'read').length,
  letIn: (...a) => byLink.stands(...a), vault: { list: me => sealed(me), act: (site, me, body) => sealedDo(site, me, body) }, told: (...x) => toldOfSafety(...x),
  enterApp: async () => applayer.enter(await appDir.find('ChromeExtension').catch(() => 0)), said: () => saidNow(),
  log: m => console.log(m), moved: () => { beat.at = 0; } });
// What might be somebody else's doing in a member's name is told to them by email the moment it happens
function toldOfSafety(site, me, what, name, space) {
  (async () => { const m = require('./apps/7722704').letterOf(what, { name, space, link: hostOf(site) + await pathOf('ChromeExtension') }), no = m && await writeTo(me.id, { kind: 'safety', ...m, site }); if (no) console.log('[browser] member ' + me.id + ' was not emailed (' + what + '): ' + reach.WHY[no]); })()
    .catch(e => console.error('[browser] member ' + me.id + ' was not emailed (' + what + '): ' + quiet(e)));
}
/* ---------- the doors: what is written through each address (POST), and who may go through it ----------
   Who may is on Mench, where an administrator changes it (apps/10957.js, the app Superpowers). Here is how wide each was made to open, which is as wide as Mench can open it:
     anyone    whoever asks: what stands behind it sees for itself who that is
     member    whoever is signed in, a program with a member's key, and a member's loop
     here      whoever is signed in on the site itself, asking from its own pages
     person    the same, and no loop
   A door is an address after /api/ and what it does with (site, me, body, x), x being { req, res, from, rest }. What it gives back is the
   answer. What it has to tell the member in its place it throws: pub.Say is answered as 400 or as the status it carries,
   pub.Refuse as 403 (the end of serve). */
const tell = (status, words) => Object.assign(new pub.Say(words), { status });
const tooMany = () => tell(429, Sx('SayThatIsALotOfIntentsInOneHourTryAgainALittleL5oah', "That is a lot of {intents} in one hour. Try again a little later"));
const manyChanges = () => tell(429, Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
const DOORS = new Map(Object.entries({
  anyone: {
    logout: async (site, me, body, x) => { x.res.setHeader('set-cookie', await signedOut(x.req)); return { ok: true }; },
    'login/start': (site, me, body, x) => signingIn(() => loginStart(site, body, x.from, x.req)),
    'login/verify': (site, me, body, x) => signingIn(() => loginVerify(site, body, x.from, x.req), x.res),
    signup: (site, me, body, x) => signingIn(() => signup(site, body, x.from), x.res),
    'login/link': (site, me, body, x) => (body.go === true ? signingIn(() => byLink.enter(site, body), x.res) : byLink.look(site, body)),      // a link to a made-up account: whom it opens, and once that is pressed, signed in as them
    new: (site, me, body) => newIntent.choose(site, me, body.who),      // who may read their last new intent: where the next one begins
    order: (site, me, body) => orderSave(site, me, body),                 // an administrator puts the entities under one in an order
    'phone/page': (site, me, body, x) => phonePages.pages(site, me, body, x.from),      // what a phone app shows of an app it has no part of its own for (apps/3901682.pages.js)
    leadpage: (site, me, body, x) => leadPages.send(site, body, x.from),      // what somebody with no account sends a space through one of its pages
    forms: (site, me, body, x) => visits.send(site, me, body, x.from),      // a form that is opened by the link of a home, and needs no account (apps/6016312.visits.js)
    gueststay: (site, me, body, x) => guestStay.guest(site, body, x.from, async () => whereAsked(x.req) + '/' + String(((await legend()).words.yourstay || {}).handle || 'GuestStay').toLowerCase()),      // the page of one stay, by the word in its guest's link
    homecodes: (site, me, body, x) => homeCodes.guest(site, me, body, x.from),      // the page of a home, by the word in the code on its wall (apps/11542291.js)
    opened: (site, me, body, x) => pagesOpened.opened(site, me, body, x.from),      // the pages of a tree that somebody who is not signed in has just opened: counted, and nothing of who they are (apps/44328.opened.js)
    broke: (site, me, body, x) => brokenPages.told(body, { from: x.from, agent: x.req.headers['user-agent'] }),      // something broke on a page: where in the code, in which app and on what kind of device, and nothing of who it was (apps/3904955.broke.js)
    slow: (site, me, body, x) => slowOpenings.told(body, { from: x.from, agent: x.req.headers['user-agent'] })      // an app took long to open: which, how long and on what kind of device, and nothing of who waited (apps/3904955.slow.js)
  },
  member: {
    // intents
    preview: previewIntent, intents: writeIntent, messages: sendMessage, seen, drafts: (site, me, body) => draftSave(site, me, body),
    naming: async (site, me, body) => ({ ok: true, ...(await api.naming(site, body, me)) }),      // a hashtag for the intent about to be published, made from its title
    shown: (site, me, body) => social.listed(site, me, body),             // suggestions of who to follow were listed to a member: written as List Entity
    act: (site, me, body) => social.act(site, me, body), report: (site, me, body) => social.report(site, me, body), react: (site, me, body) => api.react(site, me, body),
    ties: (site, me, body) => (body && body.take ? clashes.take(site, me, body) : tied.off(site, me, body)),      // a link between two things that is not right, taken off for good (apps/3904406.tied.js); of two that cannot both hold, the sentence that was suggested taken (apps/3904406.holds.js)
    step: stepOn, website: (site, me, body) => website(site, me, body),
    'agreements/remove': (site, me, body) => agreements.remove(site, me, body.id), 'drive/remove': (site, me, body) => drive.remove(site, me, body.id),
    invoices: (site, me, body) => asApp('PayPalInvoice', () => invoices.mine(site, me, body.root)).catch(e => { console.error('[invoice] not read for member ' + me.id + ': ' + quiet(e)); return []; }).then(list => ({ ok: true, invoices: list })),
    phone: (site, me, body) => phone.set(site, me, { ...body, origin: hostOf(site) }), keep: (site, me, body) => keeps.keep(site, me, String(body.what || ''), body.value),      // a width, the emoji used last ...: what a member keeps for themselves
    manage: managing,                                                     // changing Mench by hand: manage/entity/<id>, manage/link/<id>/remove ...
    // tasks, loops and what the server does by itself
    tasks: (site, me, body) => tasks.create(site, me, body), 'tasks/state': (site, me, body) => tasks.setState(site, me, body), 'tasks/answer': (site, me, body) => tasks.answer(site, me, body), 'tasks/comment': (site, me, body) => tasks.comment(site, me, body),
    'tasks/edit': (site, me, body) => tasks.edit(site, me, body), 'tasks/assign': (site, me, body) => tasks.assign(site, me, body), 'tasks/archive': (site, me, body) => tasks.archive(site, me, body), 'tasks/rules': (site, me, body) => tasks.goes.say(site, me, body), 'tasks/makers': (site, me, body) => tasks.makers.say(site, me, body), 'tasks/duplicate': (site, me, body) => tasks.duplicate(site, me, body), dayplan: (site, me, body) => dayPlan.plan(site, me, body),
    'tasks/message': (site, me, body) => saidTasks.make(site, me, body), 'tasks/time': (site, me, body) => tasks[body.remove ? 'removeTime' : body.entry ? 'changeTime' : 'addTime'](site, me, body.remove ? { ...body, entry: body.remove } : body),
    'loops/run': (site, me, body) => loopNow(me, body), 'loops/says': (site, me, body) => loopSays(site, me, body), 'loops/pause': (site, me, body) => loopPause(site, me, body), 'loops/limit': (site, me, body) => loopLimit(site, me, body), 'loops/notebook': (site, me, body) => loopNotebook(site, me, body),
    // AI models, on the member's own connection
    'ai/connect': (site, me, body) => ai.connect(site, me, body), 'ai/model': (site, me, body) => ai.setModel(site, me, body), 'ai/disconnect': (site, me, body) => ai.disconnect(site, me, body), 'ai/share': (site, me, body) => ai.share(site, me, body),
    'ai/feature': async (site, me, body) => ({ ...(await ai.setFeature(site, me, body)), autos: await ai.writingFeatures(me).catch(() => undefined) }), 'ai/limit': (site, me, body) => ai.setLimit(site, me, body), 'ai/best': (site, me, body) => ai.pickBest(site, me, body), 'ai/translate': (site, me, body) => ai.translate(site, me, body),
    // (what an AI makes of a draft is a help while writing: where it could not be read, the draft goes on without it)
    'ai/read': (site, me, body) => ai.readDraft(site, me, body).catch(draftUnread), 'ai/things': (site, me, body) => ai.draftThings(site, me, body).catch(draftUnread),
    'ai/hashtag': (site, me, body) => ai.tagDraft(site, me, body).catch(e => { console.error('[ai] a hashtag for a draft: ' + quiet(e)); return { ok: true, none: 'answer' }; }),
    'ai/before': async (site, me, body) => ({ ok: true, before: await answeredBefore.of(me, { text: String(body.text || ''), not: Number(body.not) || 0 }) }),      // (asked as a question is sent: nothing is written, and no AI model is asked)
    'genieai/guest': (site, me, body) => genie.guest(site, me, body),      // what a guest wrote in an app of somebody else's, asked with a key (APIGuestMessage)
    'contextserver/remember': (site, me, body) => ctxServer.remember(site, me, body), signin: (site, me, body) => browserExt.asks.ask(me, body),      // (an AI model that works in its member's browser asks to sign in: apps/7722704.asks.js)
    // connections, and what comes in through them
    'pms/connect': (site, me, body, x) => pms.connect(site, me, { ...body, origin: cameAt(x.req) }), 'pms/signin': (site, me, body, x) => pms.signin(site, me, { ...body, origin: cameAt(x.req) }),      // (the address an app's maker sends the member back to is this site's own, never one the page names)
    'pms/preview': (site, me, body) => pms.preview(site, me, body), 'pms/import': (site, me, body) => pms.importNow(site, me, body), 'pms/stop': (site, me, body) => pms.stop(site, me, body), 'pms/update': (site, me, body) => pms.update(site, me, body),
    'pms/again': (site, me, body) => pms.again(site, me, body), 'pms/schedule': (site, me, body) => pms.schedule(site, me, body), 'pms/live': (site, me, body) => pms.live(site, me, body), 'pms/company': (site, me, body) => pms.setCompany(site, me, body), 'pms/permit': (site, me, body) => pms.permit(site, me, body), 'pms/drop': (site, me, body) => pms.drop(site, me, body),
    'pms/mapcustom': (site, me, body) => pms.mapCustom(site, me, body), 'pms/customaudit': (site, me, body) => pms.auditCustom(site, me, body.listing, true), 'pms/settings': (site, me, body) => pms.settings(site, me, body),
    'pms/remove': async (site, me, body) => { await messaging.leaving(site, me, body.connection); return pms.remove(site, me, body); },      // (a number still answered on Mench is given back first)
    'reservations/new': (site, me, body) => reserve.make(site, me, body), 'reservations/change': (site, me, body) => rebook.change(site, me, body), 'reservations/nights': (site, me, body) => rebook.nights(site, me, body), 'inbox/done': (site, me, body) => inbox.mark(site, me, body), 'inbox/begun': (site, me, body) => inbox.begin(site, me, body),
    'msg/send': async (site, me, body) => { const done = await messaging.send(site, me, body); if (done && done.ok && body.thread) inbox.act(site, me, { thread: body.thread, do: 'read' }).catch(() => {}); return done; },      // answering a conversation has read it
    'msg/team': (site, me, body) => messaging.teamOnly(site, me, body),      // what is for the team alone, in a guest's conversation
    'msg/call': async (site, me, body) => { const done = await messaging.call(site, me, body); if (done && done.ok) await keeps.keep(site, me, 'phone', body.my).catch(e => console.error('[msg] the phone for calls was not kept: ' + quiet(e))); return done; }, 'msg/line': (site, me, body) => messaging.line(site, me, body)
  },
  here: {
    'treemap/publish': (site, me, body) => asApp('TreeMap', async () => { const done = await treeBuild.publish(site, me, body); if (Number(body.draft)) await treeDrafts.drop(site, me, body.draft).catch(e => console.error('[tree] a published draft was not put away: ' + quiet(e))); return done; }),      // a tree built in Tree Map, its draft written as one
    'treemap/keep': (site, me, body) => treeDrafts.keep(site, me, body), 'treemap/drop': (site, me, body) => treeDrafts.drop(site, me, body.id), 'treemap/ai': (site, me, body) => treeAI.draft(site, me, body),      // what is drafted there waits on Mench, and an AI model writes the first of it
    keys: keysDo, connect: agentAnswered, pins: (site, me, body) => leftMenus.pin(site, me, body),      // an intent, an entity or an app, pinned in the member's own left menu or unpinned
    leftmenu: async (site, me, body) => { const at = await menuSite(site, body.site); return body.as ? leftMenus.seen(at, me, body) : leftMenus.save(at, me, body); },      // a left menu, saved or reset: a member's own, a space's or a site's; or, with `as`, what somebody would have with it
    'media/lock': (site, me, body) => locking.lock(site, me, body.mark),
    'intents/field': (site, me, body) => asApp('IdeaEditor', () => fields.change(site, me, body)),      // one line of an intent changed where it stands: a day, a number, a choice, a setting on or off (apps/4592.js)
    vault: (site, me, body) => vaultDo(site, me, body),
    'spaces/decided': (site, me, body) => decisions.keep(site, me, body),      // what a project decided, or what is still open in it, said by one press (apps/7880042.js)
    spaces: async (site, me, body) => {                                    // a space made, renamed, deleted, joined, left; who is in it; its place in the tree; a connection shared with it (pms); the space a person works in (payroll)
      const r = body.do === 'staff' ? await payroll.act(site, me, { do: 'staff', space: body.space, person: body.person, on: body.on, confirmed: body.confirmed }) : ['share', 'unshare', 'place'].includes(body.do) ? await pms.shareWith(site, me, body) : await spacesApp.act(site, me, body);
      return body.list === true && r && r.ok ? { ...r, now: await spacesApp.list(me) } : r; },      // (Spaces asks for the list with the answer, and draws one)
    'phone/read': (site, me, body) => phones.read(site, me, body), 'phone/write': (site, me, body) => phones.write(site, me, body),      // what a phone app holds, and what was done in it (apps/3901682.phone.js)
    'domains/make': (site, me, body) => domains.make(site, me, body), 'domains/close': (site, me, body) => domains.close(site, me, body),
    'domains/check': (site, me, body) => { if (!mayLook('domain:' + me.id)) throw new pub.Say(Sx('SayTooManySearchesTryAgainInAMinute97oz', "Too many searches. Try again in a minute")); return domains.check(me, body); },
    'calendar/settings': (site, me, body) => calendar.choose(site, me, body), 'tasks/checkoutsync': checkoutSync,
    'calendar/event': (site, me, body) => asApp('calendar', () => (body.do === 'remove' ? calEvents.remove(me, body) : calEvents.save(me, body))),      // an event added, changed or removed in a connected calendar (apps/44349.events.js)
    'invoices/sell': async (site, me, body) => { if (!(await paypalOn(site))) throw new pub.Say(noPayPal(site)); return asApp('PayPalInvoice', () => invoices.sellAgain(site, me, body.intent)); },      // a sale of the earlier platform that is closed, opened again by whoever wrote the intent or an administrator
    'pms/mailback': (site, me, body) => mailBackOf(me, body.connection, true),      // Amazon asked to keep the addresses that bounce or report an email
    payroll: (site, me, body) => payroll.act(site, me, body),
    // an administrator's own
    superpowers: (site, me, body) => (body.do ? yeses.act(site, me, body) : openTo.set(site, me, body)),          // whom something is open to, changed (apps/10957.js); a superpower given, asked for, and what waits for a yes (apps/10957.asks.js)
    covers: (site, me, body) => covers.choose(site, me, body),            // the trees a site opens on, and in which order (apps/14565.covers.js)
    'pms/why': (site, me, body) => whyNot.keep(site, me, { ...body, intent: Number(body.intent), n: Number(body.n) }),
    'pms/act': async (site, me, body) => { const did = await acts.decide(me, { intent: Number(body.intent), n: Number(body.n), approve: body.approve === true, late: body.late === true, holds: ['week', 'day'].includes(body.holds) ? body.holds : '', site }); await agentTasks.decided(site, me, Number(body.intent)).catch(e => console.error('[tasks] what a yes means for a task was not written: ' + quiet(e))); return did; },
    'pms/try': (site, me, body) => pms.tryKeys(site, me, body), 'pms/take': (site, me, body, x) => pms.takeOver(site, me, { ...body, origin: cameAt(x.req) }),      // keys tried as they are pasted; and a connection nobody keeps, taken over
    'pms/serve': async (site, me, body) => { const done = await uses.set(body.every ? HOME : site, me, { connection: body.connection, on: body.on !== false, from: body.from }); textsFrom.clear(); await readFileStore('as an administrator said').catch(() => {}); return done; },      // the site uses a connection for its own texts, email and files: held from now, not a minute from now
    'allmodels/key': async (site, me, body) => { const done = await models.connect(site, me, body); if (done.ok && !body.remove) models.collect(site, me).catch(e => console.error('[models] ' + quiet(e))); return done; }, 'allmodels/read': modelsAgain,
    // AI, in windows of the site
    // a page saved from the browser: the intent that would keep it, for its writer to read first (apps/7722704.keep.js)
    'chromeextension/keep': async (site, me, body) => { const made = keepText({ ...body, me: me.handle }); if (!made) throw new pub.Say(Sx('SayThereIsNothingToSaveFromThatPageItNeedsAWebA6a95', "There is nothing to save from that page: it needs a web address and either a title or something selected")); return { ok: true, ...made }; },
    firsttree: (site, me, body) => firstTree(site, me, body),      // a question, two answers and what follows each, as a member's first tree (apps/44403.first.js)
    'ai/again': (site, me, body) => ai.askOnceMore(site, me, body.intent, body.sure), 'ai/check': (site, me, body) => ai.checkAnswer(site, me, body.intent), 'ai/half': (site, me, body) => ai.settleHalf(site, me, body.intent, body.publish === true), 'ai/job': (site, me, body) => ai.job.act(site, me, body), 'ai/left': (site, me, body) => leftOver.act(site, me, body), 'ai/flow': (site, me, body) => ai.flow.act(site, me, body), 'ai/lineup': (site, me, body) => agree.lineUp(site, me, body.intent, id => ai.rankingFor(me, id)), customagents: (site, me, body, x) => stripe(ai.agents.act(site, me, body, async (handle, whose) => whereAsked(x.req) + await pathOf('apps', '/@' + handle) + (whose ? '?for=' + encodeURIComponent(String(whose).replace(/^@/, '')) : ''))), sendpreview: async (site, me, body) => { const d = body.to ? await api.drafted(me, body) : body; return d ? ai.previewDraft(site, me, body.to ? { text: d.text, goes: body.goes || d.goes } : body) : { ok: true, none: true }; },
    genieai: (site, me, body) => genie.act(site, me, body), 'gueststay/set': (site, me, body) => guestStay.set(site, me, body), 'homecodes/set': (site, me, body) => homeCodes.set(site, me, body), workload: (site, me, body) => workload.set(site, me, body), upsells: (site, me, body) => upsells.act(site, me, body), guestcare: (site, me, body) => guestCare.act(site, me, body), alerts: (site, me, body) => alertsApp.act(site, me, body), skills: (site, me, body) => skills.add(site, me, body), 'skills/keep': (site, me, body) => keptSkills.keep(site, me, body), 'skills/decide': (site, me, body) => skills.decide(site, me, body), 'skills/take': (site, me, body) => skills.take(site, me, body), 'skills/file': (site, me, body) => skillFiles.act(site, me, body),
    'inbox/remember': async (site, me, body) => { if (!body.forget && !mayMessage(me.id)) throw tooManyMessages(); return remembers.keep(site, me, body); },
    'inbox/speaks': (site, me, body) => api.speaks(me, body), 'inbox/act': async (site, me, body) => { const done = await inbox.act(site, me, body); if (done && done.ok && body.do === 'back') messaging.givenBack(site, me, [body.threads || body.thread].flat().slice(0, 100)).catch(e => console.error('[msg] what waits in a conversation that was given back was not answered: ' + quiet(e))); return done; }, 'inbox/view': (site, me, body) => inbox.view(site, me, body), savedviews: (site, me, body) => savedViews.act(site, me, body), 'inbox/summary': (site, me, body) => inbox.summarize(site, me, body), 'inbox/translate': (site, me, body) => inbox.translate(site, me, body), 'inbox/primary': (site, me, body) => inbox.setPrimary(site, me, body),
    // rentals
    'listings/genie': (site, me, body) => portfolio.setGenie(site, me, body), 'listings/mapping': (site, me, body) => mapping.act(site, me, body), 'listings/editor': (site, me, body) => listingEditor.act(site, me, body), supplyorders: (site, me, body) => supplies.act(site, me, body), sheet: (site, me, body) => { if (!may(me, 'MayGoPastLimits') && !mayEdit(me.id)) throw manyChanges(); return api.sheetEdit(site, String(body.intent || '').replace(/^#/, ''), me, body); }, 'people/genie': (site, me, body) => portfolio.setPeopleGenie(site, me, body), 'people/leads': (site, me, body) => leads.act(site, me, body), 'people/pages': (site, me, body) => leadPages.set(site, me, body), listingchannels: (site, me, body) => portfolio.setChannels(site, me, body),
    listingstudio: (site, me, body) => studio.act(site, me, body), licenses: (site, me, body) => (body.do === 'sync' ? portfolio.syncLicenses(site, me) : portfolio.setLicense(site, me, body)), unassign: (site, me, body) => unassign.act(site, me, body), app: (site, me, body, x) => (x.rest.length === 1 ? saidApps.add(site, me, x.rest[0], body) : !x.rest.length && body.make ? saidApps.make(site, me, body.make) : undefined), inventory: (site, me, body) => inventory.act(site, me, body), reconciliation: (site, me, body) => reconcile.act(site, me, body), cashflow: (site, me, body) => cashflow.act(site, me, body), homefile: (site, me, body) => homeFile.act(site, me, body), pacereport: (site, me, body) => pace.act(site, me, body), hostreports: (site, me, body) => reports.act(site, me, body), expenses: (site, me, body) => expenses.act(site, me, body), directrentals: (site, me, body) => directRentals.act(site, me, body),
    'channels/read': async (site, me, body) => ({ ok: true, reading: body.stop ? ratingsRead.stop(me) : await ratingsRead.start(site, me, { most: body.most }) }), 'channels/task': (site, me, body) => ratingsRead.task(site, me, body),
    'geniebilling/card/start': async (site, me, body, x) => stripe(genieBilling.cardStart(site, me, body, async space => whereAsked(x.req) + await pathOf('GenieBilling', '/@' + space))), 'geniebilling/card/done': (site, me, body) => stripe(genieBilling.cardDone(site, me, body)), 'geniebilling/card': (site, me, body) => stripe(genieBilling.card(site, me, body)),
    'geniebilling/automatic': (site, me, body) => stripe(genieBilling.automatic(site, me, body)), 'geniebilling/details': (site, me, body) => genieBilling.details(site, me, body), 'geniebilling/pay': (site, me, body) => stripe(genieBilling.pay(site, me, body)), 'geniebilling/admin': (site, me, body) => stripe(genieBilling.admin(site, me, body))
  },
  person: {
    names: (site, me, body) => namesMeant.act(site, me, body),      // the names with no @ in what is being written, and the words that stay words (apps/44403.names.js)
    contextserver: (site, me, body, x) => ctxServer.act(site, me, body, whereOf(x.req)), shareresults: (site, me, body) => shareApp.act(site, me, body), context: (site, me, body) => contextApp.act(site, me, body),
    yesorno: (site, me, body) => yesOrNo.say(site, me, body),      // a yes or a no to what a loop, an agent or somebody else asks them, with words of their own (apps/7756197.js)
    'context/holds': (site, me, body) => until.say(site, me, body),      // whether what somebody wrote still holds, on the day they wanted to look at it again (apps/7723776.until.js)
    aiedit: (site, me, body) => aiEdit.act(site, me, body), versions: (site, me, body) => versions.act(site, me, body), offers: (site, me, body) => proposals.act(site, me, body), articles: (site, me, body) => articles.act(site, me, body), everyside: (site, me, body) => everySide.act(site, me, body), distill: (site, me, body) => distillApp.act(site, me, body), knowledgesources: (site, me, body) => knowledge.act(site, me, body),
    mydata: (site, me, body) => (body.begin ? myData.begin(site, me, body.begin) : body.have ? myData.have(site, me, body.have) : body.remove ? myData.remove(site, me, body.remove) : { ok: false, error: Sx('SayThatWasNotReadable', "That was not readable") }),
    'law/many': (site, me, body) => manyLaws(site, me, body),      // many intents of the law at once, by an administrator (apps/9347229.many.js)
    'law/decide': (site, me, body) => asApp('GenieLaw', () => lawFound.decide(site, me, body)),      // yes or no to what an agent found that changed in the law
    'entities/many': (site, me, body) => manyEntities.many(site, me, body),      // many entities at once, from a list, by an administrator
    'entities/tie': (site, me, body) => manyEntities.tie(site, me, body),      // what a field says of many in words, as links to the entities it names
    factcheck: (site, me, body) => asApp('FactCheck', async () => { const r = body.do === 'look' ? await factFill.look(site, me, body) : await factCheck.act(site, me, body); if (r.taken) factFill.anew(); return r; }),      // what an entity should say, a yes or a no to it, and what a list lacks looked up (apps/12518957.js)
    goals: (site, me, body) => asApp('Goals', () => goals.act(site, me, body)),      // a goal with its key results, one more of those, or where one stands (apps/9884069.js)
    businessmodel: (site, me, body) => asApp('BusinessModel', () => canvas.act(site, me, body)),      // what stands in the blocks of a space, in which place, and what is brought in from another (apps/9884071.js)
    'apps/add': (site, me, body) => adds.act(site, me, body),             // something a member adds in Marketplace: written from their own words, a connector, what they offer to everybody, and a yes or a no to that (apps/6287.adds.js)
    'pms/apps': (site, me, body) => catalogue.apps(site, me, body), 'pms/skills': (site, me, body) => catalogue.skills(site, me, body),      // many apps, or many skills of apps, by whoever may place the one and write the other
    'mydata/bring': (site, me, body) => myData.bring(site, me, body),     // a few conversations of an import, read in the member's own browser and written here
    'mydata/erase': async (site, me, body, x) => { if (await backOf(site, x.req, me)) throw new pub.Refuse(Sx('SayYouAreSignedInAsSomebodyElseGoBackToYourself3v1b', "You are signed in as somebody else. Go back to yourself first")); return asApp('MyData', () => (body.back ? erasing.back(site, me, body) : erasing.ask(site, me, body))); },      // somebody asks to be erased, or takes it back; whoever may says yes, or no (Login As asks for nobody)
    'fork/make': makeFork, 'fork/add': (site, me, body) => forksOf().add(site, me, body), 'fork/drop': (site, me, body) => forksOf().drop(site, me, body), 'fork/tells': (site, me, body) => forksOf().tell(site, me, body),
    tolist: (site, me, body) => asApp('SendToList', () => toList.act(site, me, body)),      // Send to a List: whom an intent could go to, who would get it, and sending it (apps/7817951.js)
    'logout/everywhere': async (site, me, body, x) => { const r = await asApp('logout', () => leaveEverywhere(site, me, body)); x.res.setHeader('set-cookie', session.out); return r; },      // on every device, on this site alone
    loginas: async (site, me, body, x) => { const r = await loginAs(site, me, body); x.res.setHeader('set-cookie', [r.cookie, r.back]); return { ok: true, handle: r.handle }; },
    geniehome: (site, me, body) => asApp('GenieHome', () => demo.begin(me, body, async h => { const s = (await loadSites()).find(x => x.handle.toLowerCase() === h.toLowerCase().replace(/^@/, '')); return s ? siteBy(s.id) : null; })),      // the demo of Genie is made, and Genie turned on for its homes (apps/7970506.demo.js)
    'loginas/link': (site, me, body) => asApp('LoginAs', () => (body.close ? byLink.close(site, me, body) : byLink.make(site, me, body))),
    'loginas/back': async (site, me, body, x) => { const r = await loginAsBack(site, x.req, me); x.res.setHeader('set-cookie', [r.cookie, session.out[1]]); return { ok: true, handle: r.handle }; }
  }
}).flatMap(([who, list]) => Object.entries(list).map(([name, run]) => [name, { name, who, run }])));
/* The app an address is the doing of, by the handle it was born with: an app that is closed, or kept to whoever was given it, is so with all it does and gives (appShut, apps/6287.js).
   An address is the app's that was born with its first word, and Mench says which others are (@AppAddresses; callOf, apps/6287.js). One that is neither is no single app's: writing, reading and changing intents and
   entities, signing in, a choice of who an intent is for. Or it says for itself who may, by what a connection was given (pms, which the rental apps read) */
const appAt = path => (path.startsWith('app/') ? saidApps.bornOf(path.slice(4)) : appStore.callOf(path));      // (an app whose page is said on Mench goes by its own name behind /api/app)
// ...and what a request with no page behind it, a script's, is the doing of: that app, or the editor a change by hand would have been made in
const doerOf = path => appAt(path) || (path === 'intents' || path.startsWith('manage/intent') ? ID.INTENT_EDITOR : path.startsWith('manage/') || path === 'entities/many' || path === 'entities/tie' ? ID.ENTITY_EDITOR : '');
const MORE = new Set(['manage', 'keys', 'app']);                    // the doors whose address goes on: x.rest
const BODY = { knowledgesources: () => knowledge.MOST.body, 'mydata/bring': () => myData.MOST.body, 'listings/editor': () => listingEditor.MOST.body, 'entities/many': () => 3000000, 'entities/tie': () => 3000000, 'law/many': () => 3000000, 'pms/apps': () => 6000000, 'pms/skills': () => 3000000, 'phone/read': () => 2000000, 'phone/write': () => 2000000, reconciliation: () => 3000000 };      // the ones that take more than most
const UNSAID = new Set(['seen', 'shown', 'drafts', 'treemap/keep', 'inbox/begun', 'opened']);         // written all day long: the log does not say each
const STILL = new Set([...UNSAID, 'broke', 'slow', 'phone/read', 'preview', 'sendpreview', 'naming', 'names', 'keep', 'invoices', 'ai/read', 'ai/things', 'ai/hashtag', 'ai/before']);      // ...and what is only asked for while writing: these change no number of the left menu
const MANY = new Set(['entities/many', 'entities/tie', 'law/many', 'pms/apps', 'pms/skills']);      // an import, sent in parts: a thousand things in a row, heard with the pulse (apps/4341.pulse.js) as a program's are
// A press that only shows what would be done and changes nothing: the first step of a window of two, or what it opens with. Whoever may do it with a yes first is answered these as well, and what waits for that yes is the step that does it (rights.js, looking)
const unsure = body => body.confirmed !== true, FIRST_STEP = new Map(Object.entries({ 'reservations/new': b => !b.confirm, 'reservations/change': b => !b.confirm, 'reservations/nights': b => !b.confirm, 'pms/settings': unsure, pacereport: b => b.do === 'nights' && unsure(b), 'listings/editor': b => b.do !== 'let' && unsure(b),
  upsells: b => b.do === 'look', tolist: b => ['open', 'look', 'first'].includes(b.do) }));      // (the first of a letter goes to nobody but whoever sends it)
// A member wrote something here: the numbers of their left menu are counted anew the next time they are asked for (apps/7950527.js), and so is what they
// are read from. (What a program writes with a key of theirs, or a loop, is heard with the pulse: it may be a thousand things in a row)
function countAnew(me) { if (me.viaKey || me.viaLoop) return; menuCount.wrote(me); }
const doorOf = path => { if (DOORS.has(path)) return { ...DOORS.get(path), rest: [] }; const [first, ...rest] = path.split('/'); return MORE.has(first) ? { ...DOORS.get(first), rest } : null; };
// Why a door stays shut for whoever asks: [status, words], or null
function shut(who, me, req) {
  if (who === 'anyone') return null;
  const here = who !== 'member';
  if (!me || (here && me.viaKey) || (who === 'person' && me.viaLoop)) return [401, here ? Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first") : Sx('SaySignInFirst', "Sign in first")];
  return here && req.headers['sec-fetch-site'] === 'cross-site' ? [400, Sx('SayAnswerFromThisSite', "Answer from this {site}")] : null;
}
// ...and why what an address does or gives is shut to whoever asks, as Mench says it: what was made for fewer than it says there stays theirs
async function closed(kind, at, most, me, req) {
  const no = shut(most, me, req); if (no) return no;
  const { who, name } = await openTo.of(kind, at, most); if (who !== 'given') return who === most ? null : shut(who, me, req);
  return !me ? [401, Sx('SaySignInFirst', "Sign in first")] : rights.may(me, name) ? null : [403, rights.refused()];
}
// (an app whose page is said on Mench goes by its own name behind /api/app, and is opened and closed by it)
const ownName = (first, rest) => (first === 'app' && rest.length ? 'app/' + saidApps.bornOf(rest[0]) : first);
async function through(door, req, res, site, me) {
  const why = await closed('Do', ownName(door.name, door.rest), door.who, me, req), json415 = !why && !/application\/json/.test(req.headers['content-type'] || '');
  if (why || json415) { req.resume(); return json(res, why ? why[0] : 415, { ok: false, error: why ? why[1] : Sx('SaySendJSON175d', "Send JSON") }); }
  const no = appShut(me, appAt([door.name, ...door.rest].join('/'))); if (no) { req.resume(); return json(res, 403, { ok: false, error: no, lacks: await yeses.lacking(me) }); }
  if (STILL.has(door.name)) res.setHeader('x-mench-still', '1');      // (its page need not ask for the numbers of the left menu again: post, page/start.js)
  const body = await readJson(req, BODY[door.name] ? BODY[door.name]() : undefined), at = [door.name, ...door.rest].join('/'), carry = () => Promise.resolve(door.run(site, me, body && typeof body === 'object' ? body : {}, { req, res, rest: door.rest, from: callerOf(req) })), run = () => (BRINGS.has(door.name) ? bringing.run(true, carry) : carry());
  if (me && FIRST_STEP.has(at)) rights.looking(me, FIRST_STEP.get(at)(body && typeof body === 'object' ? body : {}));
  // what was refused for lack of a superpower: where they hold it with a yes first it waits for that, and else the answer says which one is missing, so that it can be asked for (apps/10957.asks.js)
  const does = async () => {
    let r = null, no = null; try { r = await run(); } catch (e) { if (!(e instanceof pub.Say)) throw e; no = e; } const why = no ? no.message : r && r.ok === false ? r.error : '';
    if (why && me && me.lacks && rights.isNo(why)) { const held = await yeses.hold(site, me, at, body, seenAs(req)); if (held) return held; if (r) r = { ...r, lacks: await yeses.lacking(me) }; }
    if (no) throw no; return r; };
  const done = await (STILL.has(door.name) ? run() : once(me ? me.id : callerOf(req), req.headers['x-mench-once'], does, () => !res.hasHeader('set-cookie')));      // (sent again because no answer came: done once, once.js. An answer that came with a cookie, as whoever signs in gets one, is given to nobody a second time)
  if (done === undefined) return json(res, 404, { error: Sx('SayNoSuchAddress', "No such address") });
  beat.at = 0;                                               // the server's own write: the pulse is read again for the very next answer
  if (me && door.name === 'seen') { if (done.shut || (done.interactions && body && body.pin)) menuCount.saw(me); } else if (me && !STILL.has(door.name) && !MANY.has(door.name) && !(done && done.interactions === 0)) countAnew(me);
  if (done && done.interactions && !UNSAID.has(door.name)) console.log('[' + door.name + '] member ' + me.id + (door.rest.length ? ' ' + door.rest.join(' ') : '') + (done.hashtag ? ' #' + done.hashtag : done.handle ? ' @' + done.handle : '') + ' in ' + done.interactions + ' interactions');
  return json(res, 200, done);
}
/* ---------- the reads: what each address gives (GET), and whom it answers ----------
   Whom it answers at the most (Mench says whom it does, as with the doors):
     anyone    whoever asks, signed in or not
     member    whoever is signed in, a program with a member's key, and a loop. Anybody else is told to sign in, and a page shows its sign-in
     here      whoever is signed in on the site itself; anybody else as above
     known     as member, but anybody else is refused
   A read is an address after /api/ and what it gives for (site, me, arg, rest, req): arg(k) is what the address says after ?, rest
   what it says after its name. null is "Not found", undefined "No such address". What it has to say in place of an answer it
   throws, as a door does, or gives with the answer (told), where its page shows the words in their place. */
const told = work => Promise.resolve(work).catch(e => { if (e instanceof pub.Say) return { ok: false, error: e.message }; throw e; });
const toldAnyhow = work => Promise.resolve(work).catch(e => ({ ok: false, error: e instanceof pub.Say ? e.message : Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") }));      // (an AI's maker that does not answer is no trouble of this server)
const some = (arg, ...keys) => Object.fromEntries(keys.map(k => [k, arg(k)]));
const onSite = me => me && !me.viaKey ? me : null;
const listAsked = (arg, req) => { if (arg('find')) looks(req); return { find: String(arg('find') || ''), alone: arg('alone') === '1', first: /^\d{1,18}$/.test(arg('first') || '') ? arg('first') : '', soon: arg('soon') === '1', numbers: arg('numbers') === '1' }; };
const looks = req => { if (!mayLook(callerOf(req))) throw tell(429, Sx('SayTooManySearchesTryAgainInAMinute97oz', "Too many searches. Try again in a minute")); };
const READS = new Map(Object.entries({
  anyone: {
    // the site, and who is reading it
    me: async (site, me, arg, rest, req) => { if (!me) return { entity: me }; const loginAs = me.viaKey ? undefined : (await backOf(site, req, me).catch(() => null)) || undefined;
      const said = { demo: demo.is(me.id).then(is => is || undefined), welcomed: loginAs ? undefined : welcomed(site, me), places: spaces.of(me).then(h => (h.runs.size ? 2 : h.opens.size ? 1 : 0), () => 0), aiApps: ai.mine(me).then(l => l.length, () => 0), hides: ai.hiddenCounts(me).catch(() => undefined), menu: leftMenus.ofMine(site, me).catch(e => { console.error('[menu] ' + quiet(e)); return {}; }), appearance: appearanceOf(me.id).catch(() => ''),
        design: fonts.pieces(me.id).catch(() => null), discovers: discoveryApps.of(me.id).catch(() => ''), kept: keeps.of(me).catch(() => ({})), writes: newIntent.who(me).catch(() => ''), autos: me.viaKey ? [] : ai.writingFeatures(me).catch(() => []) };
      const at = Object.keys(said), got = await Promise.all(Object.values(said)); return { entity: { ...me, loginAs, ...Object.fromEntries(at.map((k, i) => [k, got[i]])) } }; },      // (all asked at once: every page waits for it)
    app: (site, me, arg, rest) => rest.length === 1 ? saidApps.page(onSite(me), decodeURIComponent(rest[0]), some(arg, 'space', 'before', 'for', 'form', 'done', 'on', 'q', 'only', 'sort')) : rest.length ? undefined : saidApps.offers(onSite(me), arg('list')),      // an app whose page is said on Mench (apps/7938657.js); with no name behind it, what the window that makes one needs
    'tray/held': () => trayOut.held(),      // which lines of the tray this server started with Mench holds, by their sums: GitHub asks before a loop takes one out (tools/trial.js)
    'phone/site': site => phones.about(site),      // what a phone app is made with, and shows before anybody signs in (apps/3901682.phone.js)
    'phone/store': site => stores(site),      // what the App Store and Google Play say of it, as an administrator read it (apps/3901682.stores.js)
    law: (site, me, arg) => (arg('updates') ? lawFound.updates(onSite(me), arg('place')) : genieLaw.get(site, onSite(me), arg)),      // how each place settles a question, two places side by side, the rules that hold some words (apps/9347229.js)
    legend: async (site, me, arg) => { const l = await legend(); return arg('menus') ? l : { ...l, tree: legendHeld.trees || l.tree }; },      // (a page that asks without `menus` draws its menus from whole trees)
    leadpage: (site, me, arg) => leadPages.page(site, some(arg, 'of', 'space')),      // a page of a space for whoever has no account (apps/5699101.pages.js)
    numbers: () => api.numbers(), stats: () => api.stats(), interactions: (site, me, arg) => api.interactions(site, me, arg), apps: (site, me, arg, rest, req) => rest.length ? appStore.one(site, me, decodeURIComponent(rest[0]), req) : appStore.store(site, me), forest: site => api.forest(site), covers: async site => { homeRead.set(site.id, { site, at: Date.now() }); return { ok: true, covers: await covers.of(site) }; }, geniehome: site => { homeRead.set(site.id, { site, at: Date.now() }); return genieHome.page(site); },
    menucounts: async (site, me, arg) => onSite(me) ? menuCount.read(site, me, arg('for'), arg('day'), { said: arg('said') || '' }) : { counts: {} },      // the left menu's numbers, for the entries the page drew
    widgets: (site, me) => widgets.of(site, me), fonts: () => fonts.offered(), testcases: (site, me, arg) => testCases(me, arg('fresh') === '1', arg('going') === '1'), genietests: (site, me, arg) => genieTests(me, arg('fresh') === '1', arg('going') === '1'), background: (site, me) => backgroundOf(me),
    fork: async (site, me) => {                                           // what the basic Mench holds, and where the code is. Whoever may make a fork inside this database is also told the forks it holds and the domains one can launch on
      const inside = rights.may(me, 'MayMakeForks') && !me.viaKey ? { forks: await forkOf().forks(), domains: await forkOf().domains() } : {};
      return { ok: true, ...(await forkOf().about()), ...(await forksOf().page(me)), ...inside, repo: whoseCode.REPO, download: '/fork.sql', home: HOME.id };
    },
    // entities and intents
    timeline: (site, me, arg) => api.timeline(site, me, arg), feed: (site, me, arg) => homeFeed(site, arg('before')), tofollow: (site, me, arg) => api.tofollow(site, me, /^\d{1,3}$/.test(arg('at')) ? Number(arg('at')) : undefined),
    // (find: what is looked for in the list that is asked for; alone: that list and nothing beside it; first: the link that stands first in it, which was added just now; soon: without the numbers that
    // take long to count, which numbers asks for by themselves)
    intent: (site, me, arg, rest, req) => api.intent(site, rest.join('/'), me, arg('inside') === 'lines' ? INSIDE_LINES : arg('inside') === 'all' ? INSIDE_ALL : arg('links'), arg('before'), arg('type'), listAsked(arg, req)),
    entity: (site, me, arg, rest, req) => api.entity(site, rest.join('/'), me, arg('tab'), arg('before'), arg('type'), listAsked(arg, req)), source: (site, me, arg, rest) => api.source(site, rest.join('/'), me, arg('at')),
    // (what stands under an entity, as Slide goes through it; what to begin after what was gone through; what there is to go through at all)
    slide: (site, me, arg, rest) => rest.length ? slides.open(site, me, rest.join('/'), some(arg, 'from', 'at')) : arg('of') ? slides.others(site, me, arg('of')) : slides.home(site),
    linkmap: (site, me, arg) => linkMap.around(site, me, String(arg('of') || '').slice(0, 90), String(arg('list') || '').slice(0, 80)),
    tree: (site, me, arg, rest) => api.tree(site, rest.join('/'), me), discover: async (site, me, arg, rest) => { const tag = rest.join('/'), tree = await api.discover(site, tag, me); return arg('on') ? visits.opened(onSite(me), tag, arg('on'), tree) : tree; }, document: async (site, me, arg, rest) => { const d = await documents.read(site, rest.join('/'), me); return d && { ...d, article: (await articles.of(d, me)) || undefined }; }, sheet: (site, me, arg, rest, req) => api.sheetOpen(site, rest.join('/'), me, { ...some(arg, 'since', 'wait'), gone: left(req) }),
    // (which of these names an entity goes by today that this reader may see: a handle that a page shows leads there, page/handles.js)
    handles: async (site, me, arg) => ({ ok: true, handles: await goesBy(String(arg('name') || '').toLowerCase().split(',').filter(h => /^[a-z0-9_]{1,55}$/.test(h)).slice(0, 100), me) }),
    names: (site, me, arg) => api.names(site, some(arg, 'q', 'kind'), me), glance: (site, me, arg) => api.glance(site, some(arg, 'intent', 'entity'), me), peek: (site, me, arg) => api.peek(site, some(arg, 'intent', 'entity', 'what'), me),
    mine: (site, me, arg) => social.mine(me, String(arg('ids') || '').split(',')), order: (site, me, arg, rest) => told(orderRead(me, decodeURIComponent(rest[0] || ''))),
    points: async (site, me, arg, rest) => { const [u] = rest[0] ? await mench.entities(q, { named: rest[0].replace(/^@/, '') }, 'id') : me ? [me] : [];      // (a person's alone: an AI model and a site write intents too)
      return (u && (await realPeople([u.id])).human.has(Number(u.id)) && await points.of(Number(u.id))) || { points: 0 }; },
    duplicateentities: (site, me) => entityTwins.read(me),
    // looking for something
    // ('page': the search page, whose cards show the intents each leads on to; `go`: the field of the whole menu of a phone)
    search: (site, me, arg, rest, req) => { looks(req); return arg('go') === '1' ? menuGo(site, me, arg('q')) : api.search(site, arg('q'), me, arg('full') === '1' ? 'page' : false, { u: arg('uf'), p: arg('pf'), sid: arg('sid') }); },
    searchguide: site => api.searchGuide(site),
    // (of=members: who has an account; of=mine: what this member made that is nobody's account, anything of the kind for whoever may change any entity; own=1: with the people, the projects and the homes of theirs before the rest, apps/3541686.names.js)
    suggest: async (site, me, arg, rest, req) => { looks(req); const of = arg('of');
      const among = !['members', 'mine'].includes(of) ? '' : ` AND ${of === 'mine' ? 'NOT ' : ''}EXISTS (SELECT 1 FROM mench.active_links ml WHERE ml.entity_out = u.id AND ml.entity_in IN (${(await members()).map(Number).concat(0).join(',')}) AND ml.entity_type = ${pub.INCLUDE} AND ml.intent_in IS NULL AND ml.intent_out IS NULL)`
        + (of === 'mine' && !may(me, 'MayChangeEntities') ? ` AND u.entity_creator = ${me ? Number(me.id) : 0}` : '');
      const sign = arg('sign') === '#' ? '#' : '@', names = suggested(sign, arg('q'), me, sign === '#' ? '' : among); return sign === '@' && arg('own') === '1' ? namesOfTheirs(me, await names, arg('q')) : names; },
    // writing
    handle: async (site, me, arg) => ({ handle: String(arg('name') || '').trim() ? await freeHandle(q, String(arg('name')).slice(0, 233)) : '', ...iconFor(String(arg('name') || '').slice(0, 233)) }),      // a handle made from a name, free on Mench, and an icon its words ask for: what a new entity is offered
    formsettings: () => formSettings(), writemenu: () => writeMenu(),
    readers: async (site, me, arg, rest) => { const r = await readers.to(rest.join('/'), me);      // who reads a reply to this intent, and which AI answers it: its window says both before it is published
      return { ok: true, lines: r.lines, names: r.names, n: r.n, stop: r.stop, ai: r.id ? (await ai.whoHears(me, r.id).catch(e => { console.error('[ai] who hears a reply was not read: ' + quiet(e)); return null; })) || undefined : undefined }; },
    tasks: (site, me, arg, rest) => !rest[0] ? (arg('rules') ? tasks.goes.page(me, arg('rules')) : arg('makers') ? tasks.makers.list(me, arg('makers'), site) : tasks.list(site, me)) : rest[1] === 'history' ? tasks.history(site, me, decodeURIComponent(rest[0])) : tasks.one(site, me, decodeURIComponent(rest[0])).then(t => saidTasks.from(me, t)).then(t => saidTasks.kin(me, t)).then(t => workload.beside(me, t)),
    'tasks/checkoutsetup': (site, me, arg) => arg('listing') ? listingCustom(site, me, arg('listing')) : checkoutSetup(me),      // every Genie listing and its cleaning fields (apps/7691979.checkout.js)
    // AI models
    allmodels: (site, me) => models.index(me), 'ai/shares': (site, me, arg) => toldAnyhow(ai.shares(me, arg('app'))), 'ai/models': (site, me, arg) => toldAnyhow(ai.models(me, arg('app'))), 'ai/usage': (site, me, arg) => usageOf(me, some(arg, 'range', 'from', 'to', 'tz')),
    context: (site, me, arg, rest) => told(arg('answer') ? contextApp.answered(me, arg('answer')) : contextApp.page(site, onSite(me), { of: rest[0] || arg('of') || '', asked: arg('asked') || '', all: arg('all') === '1' })),
    agents: async (site, me, arg, rest, req) => ({ ...(await agents.list(onSite(me), whereOf(req))), signin: !onSite(me) || undefined }), connect: async (site, me, arg, rest, req) => onSite(me) ? connectAsk(req, site, me, arg('r') || '') : { ok: false, signin: true },
    keys: async (site, me) => { if (!onSite(me)) return { ok: true, keys: [], most: MAY.keys, signin: true }; const r = await keyList(me); return { ...r, keys: r.keys.filter(k => !k.via) }; },      // the keys made by hand; an agent's connections are on All AI Agents
    apidocs: (site, me, arg, rest, req) => apiPage(req, site),
    // connections (apps/3900164.js)
    pms: (site, me, arg, rest, req) => connectionsAt(site, me, req, /^[A-Za-z0-9_]{1,60}$/.test(arg('app') || '') ? arg('app') : '*'),      // one app, by its handle, or the connections and the apps they are to: every app there is stands in what Apps reads
    'pms/customaudit': (site, me, arg) => pms.auditCustom(site, me, arg('listing'), false), 'pms/customfields': (site, me, arg) => pms.customFields(site, me, arg('connection')),
    'pms/report': (site, me, arg) => pms.report(site, me, arg('connection')), 'pms/beside': (site, me, arg) => pms.standsBeside(site, me, arg('connection')), 'pms/objects': (site, me, arg) => pms.objects(site, me, arg('connection'), arg('kind'), arg('skip')), 'pms/occupancy': (site, me, arg) => pms.occupancy(site, me, some(arg, 'tag', 'syncing', 'fresh', 'only')),
    'pms/companies': (site, me, arg) => pms.companies(site, me, arg('q'))
  },
  member: {
    dayplan: (site, me, arg) => dayPlan.page(site, me, arg('day') || ''),      // who goes where on a day (apps/11663436.js)
    superpowers: async (site, me) => { const [all, more, its, open] = await Promise.all([rights.list(me), yeses.page(me), powerSkills.listed(me), openTo.list()]); return { ok: true, ...all, powers: all.powers.map(p => (its.has(p.id) ? { ...p, skills: its.get(p.id) } : p)), ...more, open }; },      // who holds each superpower, who may take each key action (rights.js), the skills that come with them (apps/10957.skills.js), and whom everything else is open to (apps/10957.js)
    'intents/choices': (site, me, arg) => fields.options(arg('of')),      // what a setting that is a choice can be: the currencies
    'media/open': async (site, me) => { const files = await locking.which(me); return { ok: true, mark: require('./apps/12524.lock').markOf(files), files: files.map(f => ({ of: f.of.map(u => u.handle), shows: f.shows })) }; },      // the photos and videos limited intents alone show, that are kept open (apps/12524.lock.js)
    'intents/lacks': (site, me, arg) => told(fields.lacks(site, me, arg('of'))),      // the fields an intent does not have yet, for whoever may give it one (apps/4592.js)
    messages: (site, me, arg, rest) => { const who = decodeURIComponent(rest[0] || ''), way = some(arg, 'before', 'only');      // one conversation: a thread a connection brought in by its hashtag, and the member's own by who is in it ("@Ana+@Bo"); with neither, the chats and the talk with AI models as they were before one list held both
      return !who ? api.conversations(site, me) : /^in:/i.test(who) ? threadIn(site, me, who.slice(3), way.before, way.only) : talks.open(site, me, who.replace(/^ai:/i, ''), way).then(r => saidTasks.told(me, r, 'hashtag')).then(r => remembers.told(me, r, 'hashtag')); },
    'inbox/remember': (site, me, arg) => remembers.form(site, me, some(arg, 'message', 'thread', 'before')), 'pms/why': (site, me, arg) => whyNot.form(me, { intent: Number(arg('intent')), n: Number(arg('n')) }),
    'inbox/waiting': async (site, me, arg) => ({ ok: true, ...((await inbox.waiting(me, linesOr(arg('n')))) || { loading: true, rows: [] }) }), 'reservations/next': async (site, me, arg) => ({ ok: true, ...((await portfolio.nextStays(me, linesOr(arg('n')))) || { loading: true, rows: [] }) }),      // (what three apps list as a widget of a left menu: @AppWidgetReads)
    'channels/newest': async (site, me, arg) => { const n = linesOr(arg('n')), r = await portfolio.newestReviews(me, n), own = r && r.none ? await cleaned.mine(site, me, {}) : null; return { ok: true, ...(own ? { rows: (own.rows || []).slice(0, n).map(x => ({ line: 1, title: x.listing.t, at: x.at || undefined, count: x.rating })) } : r || { loading: true, rows: [] }) }; },      // (for whoever reads no connection: of the stays they cleaned for)
    inbox: (site, me, arg) => inbox.list(site, me, { ...some(arg, 'source', 'state', 'before', 'from', 'to', 'kind', 'listing', 'group', 'tz', 'mark', 'assignee', 'space', 'who', 'by', 'date', 'order', 'view', 'words', 'first'), ids: arg('ids') === '1' }), 'inbox/people': (site, me) => talks.near(me), 'inbox/choices': (site, me) => inbox.choices(me), savedviews: (site, me) => savedViews.page(me),      // the conversations the member's connections brought in, newest first
    'inbox/languages': (site, me) => inbox.languages(me), 'inbox/translation': (site, me, arg) => inbox.translationOf(me, some(arg, 'thread', 'to')),      // (a thread's messages as they were translated already: no AI is asked)
    'ai/writing': (site, me, arg) => ai.writingOf(me, arg('intent')),      // the answers being written at this moment, as far as each has come
    work: async (site, me, arg) => { const [r, day] = await Promise.all([atWork.of(site, me, arg('day')), loopOfDay(me).catch(() => null)]); return r && { ...r, day }; },      // (day: the loop that emails them their day)
    phone: (site, me) => phone.devices(me),
    drafts: async (site, me) => ({ ...await drafts(me), trees: await treeDrafts.mine(me) }), firststeps: (site, me) => site.homeKind === 'genie' ? hostSteps(me) : firstSteps(site, me), loginas: (site, me, arg) => told(loginAsList(me, arg('q'))), 'loginas/links': (site, me) => told(byLink.list(site, me)),
    vault: (site, me) => told(vaultList(me)), created: async (site, me, arg) => createdBy(me, arg('before'), arg('n') || await widgets.lines('recentlycreated')), drive: (site, me, arg) => drive.mine(me, some(arg, 'tab', 'before', 'n')),
    agreements: (site, me, arg, rest) => rest.length ? agreements.one(site, me, rest.join('/'), arg('by')) : agreements.mine(site, me, { ...some(arg, 'tab', 'before', 'n'), all: arg('all') === '1' }), aichats: async (site, me, arg) => aiChats(me, { ...some(arg, 'before', 'n'), ...(arg('n') ? {} : { n: await widgets.lines('aichats') }) }),
    calendar: (site, me, arg) => told(calendar.range(site, me, arg('from'), arg('to'), arg('show'), arg('today'), arg('mark') === '1', arg('only'))),
    'calendar/event': (site, me, arg) => calEvents.open(me, arg('event')),      // an event of a connected calendar, whole; without one, the calendars a new one can go to (apps/44349.events.js)
    paypalinvoice: (site, me, arg) => invoices.list(me, some(arg, 'tab', 'before')),      // what the member owes and is owed (apps/43758.js)
    spaces: (site, me, arg) => told(spacesApp.list(me, { find: arg('find'), reads: arg('reads') === '1' })), 'spaces/one': (site, me, arg) => told(payroll.spaceView(me, arg('space')).then(async r => (r && r.ok ? { ...r, settled: await decisions.shown(me, r.space.id) } : r))), 'spaces/reach': (site, me, arg) => told(spacesApp.reach(me, String(arg('to') || '').split(','), { only: arg('only') === '1' })),
    // Payroll: a project's, for whoever runs it, and a member's own (view=mine)
    payroll: (site, me, arg) => arg('view') === 'mine' ? payroll.history(me, some(arg, 'space', 'page', 'done')) : arg('view') === 'person' ? payroll.ofPerson(me, some(arg, 'person')) : arg('view') === 'all' ? payroll.overview(me, some(arg, 'done', 'page')) : payroll.page(me, some(arg, 'space', 'start')),
    geniebilling: (site, me, arg) => genieBilling.overview(site, me, some(arg, 'company')), 'geniebilling/would': (site, me, arg) => genieBilling.would(site, me, some(arg, 'from', 'to')), 'geniebilling/pdf': (site, me, arg) => genieBilling.file(site, me, some(arg, 'company', 'invoice')),
    loops: (site, me, arg) => loopsOf(me, arg('of') || ''), 'loops/views': (site, me, arg) => loopViewsOf(me, arg('loop'), arg('only'), arg('before')), 'loops/starts': async () => ({ ok: true, starts: [...(await canHappen()).values()] }),
    contextserver: async (site, me, arg) => arg('give') ? told(ctxServer.give(site, me, { for: arg('for') || '', about: arg('about') || '', key: arg('key') || '' })) : me.viaKey ? { signin: true } : arg('works') ? ctxServer.works(me) : ctxServer.page(site, me, { key: arg('key') || 0 })      // what a key of the member is given (give=1), or the member's own page
  },
  here: {
    'treemap/build': (site, me, arg) => told(treeDrafts.builder(site, me, some(arg, 'intent', 'draft'))),      // a tree as its builder has it, with what its reader drafted of it (apps/44335.js, apps/44335.drafts.js)
    'treemap/drafts': (site, me) => told((async () => { const [list, choices, d] = await Promise.all([treeDrafts.mine(me), ai.modelChoices(me).catch(() => []), ai.resolveModel(me, '').catch(() => null)]); return { ok: true, list, connected: !!d, choices, dflt: d ? { handle: d.handle, name: d.name } : null, most: { about: treeAI.MOST.about, paste: distillApp.MOST.paste, file: require('./apps/7694820.browser').MOST.file } }; })()),
    mydata: (site, me) => told(myData.state(site, me)), 'mydata/chats': (site, me, arg) => told(myData.chats(me, some(arg, 'before', 'n'))), 'mydata/memory': (site, me) => told(myData.memory(site, me)), 'mydata/erase': (site, me, arg) => told(erasing.preview(me, arg('entity'))), 'mydata/chat': (site, me, arg) => told(myData.conversation(site, me, arg('intent'))),
    factcheck: (site, me, arg) => told(factPage(me, arg)),
    daybyday: (site, me, arg) => told((arg('told') ? dayByDay.told(site, me, arg('on'), hostOf(site), String(arg('span') || '').slice(0, 10)) : dayByDay.page(site, me, String(arg('on') || '').slice(0, 40), String(arg('span') || '').slice(0, 10)))),      // (what a day, a week or a month held, for whoever asks: apps/12775756.js. `told`: in short, for an agent of theirs)
    story: (site, me, arg) => told(story.page(me, site, some(arg, 'of', 'before', 'kind'))),      // (all that happened to a home, a guest or a booking)
    asitwas: (site, me, arg) => told(asItWas.see(me, String(arg('of') || '').slice(0, 130), String(arg('on') || '').slice(0, 40))),      // (a page as it was on a day)
    asklinks: (site, me, arg) => told(asksByLinks(me, arg('find'))),      // a question by the links, and what it may ask of
    goals: (site, me, arg) => told(goals.page(me, some(arg, 'space', 'who', 'add', 'like', 'join', 'numbers', 'of'))), businessmodel: (site, me, arg) => told(canvas.page(me, some(arg, 'space', 'from'))),
    shareresults: (site, me) => shareApp.page(site, me),
    modelarena: (site, me, arg) => told(arenaApp.page(site, me, arg('intent'))), offers: (site, me, arg) => told(proposals.begin(onSite(me), arg('intent') || '')), distill: (site, me, arg) => told(distillApp.page(site, me, arg('intent') || '', arg('of') || '')), knowledgesources: (site, me, arg) => told(knowledge.page(site, me, some(arg, 'of'))), customagents: (site, me, arg) => (arg('part') ? told(ai.agents.partOf(me, some(arg, 'agent', 'part', 'whose', 'own'))) : ai.agents.page(site, me)),
    domains: async (site, me, arg) => arg('look') !== null ? domainLook(me, arg('look')) : { ...(await domains.page(me)), kinds: await domainKinds() }, inventory: (site, me, arg) => arg('report') ? inventory.asked(me, arg('report')) : arg('home') ? inventory.ofHome(me, arg('home')) : inventory.page(me),
    expenses: (site, me, arg) => arg('view') === 'for' ? expenses.where(me, some(arg, 'listing', 'space')) : expenses.page(me, some(arg, 'view', 'done')), forms: (site, me) => forms.all(me), homes: async (site, me, arg) => homes.page(me, { ...some(arg, 'find', 'next', 'is'), only: arg('of') === 'inventory' ? await inventory.sets(me) : undefined }), directrentals: (site, me, arg) => directRentals.page(me, some(arg, 'day')), financials: (site, me, arg) => financials.page(me, some(arg, 'day', 'channel', 'currency', 'q', 'skip')), reconciliation: (site, me, arg) => arg('course') ? reconcile.course(me, some(arg, ...reconcile.OVER)) : arg('news') ? reconcile.changes(me, some(arg, 'since', 'rows', ...reconcile.OVER)) : arg('took') ? reconcile.took(me) : reconcile.page(me, some(arg, 'view', 'genie', 'pms', 'channel', 'month', 'state', 'q', 'order', 'skip', 'only', 'board', 'owed', ...reconcile.OVER)), cashflow: (site, me, arg) => cashflow.page(me, some(arg, 'cur', 'booked')), 'reconciliation/owed': (site, me, arg) => reconcile.owes(me, some(arg, 'stay', 'listing')), 'reconciliation/one': (site, me, arg) => reconcile.one(me, some(arg, 'stay', 'pay', 'q')),
    alerts: (site, me, arg) => alertsApp.page(site, me, some(arg, 'space')), homecodes: (site, me, arg) => homeCodes.page(me, arg('home') || ''), workload: (site, me, arg) => workload.page(site, me, some(arg, 'from')), guestcare: (site, me, arg) => told(guestCare.page(site, me, some(arg, 'view', 'month', 'space', 'days'))), upsells: (site, me, arg) => told(upsells.page(me, some(arg, 'space'))), access: (site, me) => told(access.page(me)), owners: (site, me, arg) => told(owners.page(me, some(arg, 'month', 'owner'))), gueststay: (site, me, arg) => told(arg('stay') ? guestStay.link(me, String(arg('stay'))) : arg('preview') ? guestStay.preview(me, String(arg('preview'))) : guestStay.page(me, some(arg, 'space'))), geniescorecard: (site, me, arg) => scorecard.page(me, some(arg, 'space', 'days', 'topic')), listingstudio: (site, me, arg) => studio.page(me, some(arg, 'listing')), homefile: (site, me, arg) => homeFile.page(me, some(arg, 'home')), hostreports: (site, me, arg) => reports.page(me, some(arg, 'month', 'view', 'city', 'owner')), pacereport: (site, me, arg) => pace.page(me, some(arg, 'only')), 'pacereport/nights': (site, me, arg) => pace.nights(me, some(arg, 'listing')), 'listings/mapping': (site, me) => mapping.page(me), 'listings/editor': (site, me, arg, rest, req) => listingEditor.open(me, { ...some(arg, 'part', 'genie', 'active', 'since', 'wait'), gone: left(req) }), 'listings/editor/waits': (site, me) => listingEditor.waiting(me),
    skills: (site, me, arg) => { const x = some(arg, 'app', 'category', 'q', 'from'); return x.app || x.category || x.q ? appStore.skillsOf(site, me, { app: x.app, category: x.category, words: x.q, from: x.from }) : Promise.all([appStore.known(site, me), keptSkills.worth(me).catch(() => [])]).then(([r, worth]) => (worth.length ? { ...r, worth } : r)); }, 'skills/take': (site, me, arg) => told(skills.takes(me, arg('part') || '')), 'skills/of': (site, me, arg) => appStore.inPlay(site, me, some(arg, 'at', 'list')), unassign: (site, me) => unassign.page(me), genieai: (site, me, arg) => told(genie.page(me, some(arg, 'space', 'chat'))), 'genieai/stays': (site, me, arg) => told(genie.stays(me, some(arg, 'listing'))),
    'pms/mailback': (site, me, arg) => mailBackOf(me, arg('connection')),      // whether Amazon keeps the addresses that bounce, on the line of the connection email goes through
    'genieai/facts': (site, me, arg) => told(genie.known(me, some(arg, 'listing', 'stay'))), 'genieai/tells': (site, me, arg) => told(genie.tells(site, me, some(arg, 'space'))), 'genieai/wants': (site, me, arg) => told(genie.wants.page(me, some(arg, 'space'))), 'genieai/learned': (site, me, arg) => told(genie.behind(site, me, some(arg, 'space', 'skill'))),
    'genieai/fits': (site, me, arg) => told(genie.wants.fits(me, some(arg, 'space', 'want')))
  },
  known: {
    // what the window that changes a left menu opens with; what its search finds; and which apps can open an intent or an entity
    leftmenu: (site, me, arg) => told((async () => arg('find') ? menuFind(site, me, arg('find')) : arg('near') ? menuNear(site, me) : arg('fits') ? { ok: true, fits: await leftMenus.fits(me, arg('fits')) } : leftMenus.open(await menuSite(site, arg('site')), me, { of: arg('of') || '', space: arg('space') || '' }))()),
    // what an editor opens with, and what a removal or a merge would do
    'manage/removal': (site, me, arg) => arg('entity') || arg('intent') ? manage.removalOf(me, arg('entity') ? 'entity' : 'intent', arg('entity') || arg('intent')) : undefined, 'manage/add': (site, me, arg, rest, req) => { looks(req); return told(listBar.look(onSite(me), some(arg, 'of', 'list', 'type', 'q'))); },      // what there is to add to a list, as it is typed in the line over it (apps/3898679.listbar.js)
    'covers/find': (site, me, arg, rest, req) => { looks(req); return covers.find(site, me, arg('q')); },      // and to the covers a site opens on (apps/14565.covers.js)
    'manage/merge': (site, me, arg) => arg('from') ? merging.preview(site, me, arg('from'), arg('into')) : undefined,
    manage: (site, me, arg, rest) => rest[0] === 'entity' && rest[1] ? manage.entityEditor(me, rest[1], arg('link'), site) : rest[0] === 'linkvalues' && rest[1] ? linkValues.list(site, me, decodeURIComponent(rest[1]), arg('before')) : rest[0] === 'menu' && rest[1] ? pageMenu.state(site, me, rest[1], decodeURIComponent(rest[2] || '')) : undefined,
    // a messaging connection's numbers, what a thread can be answered with, the numbers a new text can leave from, and the phone their calls ring on
    'msg/lines': (site, me, arg) => messaging.lines(site, me, arg('connection')), 'msg/thread': (site, me, arg) => messaging.about(site, me, arg('thread')), 'msg/replies': (site, me, arg) => savedReplies.offered(site, me, arg('thread')), 'msg/froms': (site, me) => messaging.froms(site, me), 'msg/phone': (site, me) => keeps.phone(me),
    // what the connections brought in (apps/3900176.js)
    listings: (site, me) => portfolio.listings(me), 'listings/one': (site, me, arg) => portfolio.listing(me, arg('listing')), people: async (site, me, arg) => { const [r, open] = await Promise.all([portfolio.people(me, some(arg, 'q', 'kind', 'skip', 'upto', 'genie', 'views', 'source')), leads.count(me, arg('q') || '').catch(e => { console.error('[leads] not counted: ' + quiet(e)); return null; })]); if (r.kinds && open !== null) r.kinds.push({ kind: 'Leads', n: open }); return r; }, 'people/leads': (site, me, arg) => leads.page(me, some(arg, 'q', 'kind', 'stage', 'skip', 'view', 'lead', 'agent', 'found')), 'people/pages': (site, me, arg) => (arg('list') ? leadPages.list(site, me, arg('space')) : leadPages.mine(site, me, arg('space'))), 'people/one': (site, me, arg) => portfolio.person(me, arg('person')),
    reservations: (site, me, arg) => portfolio.reservations(me, some(arg, 'view', 'in', 'out', 'stay', 'booked', 'nights', 'guests', 'min', 'max', 'per', 'status', 'channel', 'listing', 'q', 'sort', 'skip', 'from', 'days')), 'reservations/new': (site, me, arg) => reserve.form(me, some(arg, 'from', 'listing')),
    'reservations/change': (site, me, arg) => rebook.form(me, some(arg, 'booking')),
    'reservations/one': async (site, me, arg) => { const { about, ...got } = await portfolio.reservation(me, arg('booking')); return about ? { ...got, chats: await inbox.about(me, about).catch(() => []), change: await rebook.may(me, arg('booking')).catch(() => undefined) } : got; },      // with its guest's conversations, to open in Messages
    channels: async (site, me, arg) => { const asked = some(arg, 'tab', 'tag', 'status', 'listing', 'property', 'channel', 'connection', 'cleaner', 'by', 'window', 'range', 'from', 'to', 'tz', 'each', 'unit', 'min', 'max', 'below', 'pattern', 'feel', 'todo', 'sort', 'turn', 'inwindow', 'skip'), r = await portfolio.ratings(me, asked), own = r.none || r.empty ? await cleaned.mine(site, me, asked) : null; return own && (r.none || (own.rolling || {}).total) ? own : { ...r, reading: ratingsRead.status(me) || undefined }; }, 'channels/one': (site, me, arg) => portfolio.ratings(me, some(arg, 'rating', 'window')),
    supplyorders: (site, me, arg) => supplies.page(me, arg('order')), listingchannels: async (site, me, arg) => { const r = await portfolio.exposure(me, some(arg, 'day')); return r && r.ok && r.rows ? { ...r, how: await howThere() } : r; }, licenses: (site, me, arg) => portfolio.licenses(me, some(arg, 'day')), 'licenses/holders': (site, me, arg) => portfolio.licenseHolders(me, some(arg, 'q', 'listing')),
    multicalendar: (site, me, arg) => portfolio.reservations(me, { view: 'calendar', status: 'booked', every: true, ...some(arg, 'from', 'days') }), taskmapper: async (site, me, arg) => (!me || !arg('more') ? taskMapper.page(site, me, some(arg, 'days')) : { ok: true, works: await follows.look(site, me) }), today: (site, me, arg) => todayApp.page(site, me, some(arg, 'day')),
  }
}).flatMap(([who, list]) => Object.entries(list).map(([name, run]) => [name, { who, run }])));
// A thread a connection brought in, with what Genie AI made of it (never waited for long: a conversation opens without it)
async function threadIn(site, me, tag, before, only) {
  const t = await remembers.told(me, await saidTasks.told(me, await sentFiles.shown(await inbox.thread(site, me, tag, before, only)), 'tag'), 'tag'); if (t && t.ok) await keptSkills.told(me, t.items.filter(x => x.type === 'msg'), 'tag');
  return t && t.ok ? { ...t, genie: (await Promise.race([genie.ofThread(me, t.tag).catch(() => null), new Promise(r => setTimeout(() => r(null), 2500))])) || undefined } : t;
}
// what an address reads: [status, the answer]
async function readAt(path, site, me, arg, req) {
  const [first, ...rest] = path.split('/'), exact = READS.get(path), read = exact || READS.get(first), none = [404, { error: Sx('SayNoSuchAddress', "No such address") }];
  if (!read) return none;
  if (read.who === 'known' && !me) return [401, { ok: false, error: Sx('SaySignInFirst', "Sign in first") }];
  if ((read.who === 'member' && !me) || (read.who === 'here' && !onSite(me))) return [200, { signin: true }];
  const kept = await closed('See', exact ? path : ownName(first, rest), read.who === 'known' ? 'member' : read.who, me, { headers: {} }); if (kept) return kept[0] === 401 && read.who !== 'known' ? [200, { signin: true }] : [kept[0], { ok: false, error: kept[1] }];
  const no = appShut(me, appAt(path)); if (no) return [403, { ok: false, error: no, lacks: await yeses.lacking(me) }];
  const out = await read.run(site, me, arg, exact ? [] : rest, req);
  return out === undefined ? none : out === null ? [404, { error: Sx('SayNotFound', "Not found") }] : [200, out];
}
/* The mark of what an address answers this member now, as json() gives it with the answer: for an open page that waits until it is another (apps/4341.live.js). Worked out once, and again only after something it was made of was
   written, by them or about them, or about anything it names (memory.js). It goes through the connections of a page that is read, and never through those every page waits for. */
const seesAt = (site, me, path) => made('what ' + [me.id, site.id, (me.powers || []).length, path].join(' ') + ' says', async () => {
  const u = new URL(path, 'http://x/'), [status, out] = await reading.run('page', () => readAt(u.pathname.slice(5), site, me, k => u.searchParams.get(k), { headers: {}, socket: {}, url: path })).catch(() => [0, null]);
  if (status !== 200 || !out || out.file) return ''; await covered(out); return tagOf(Buffer.from(JSON.stringify(out)));
}, { of: [me.id] });
const stripe = work => Promise.resolve(work).catch(e => { throw e && e.kind ? new pub.Say(String(e.message || '').slice(0, 300)) : e; });      // what Stripe said, in its own words
const whereAsked = req => { const host = String(req.headers.host || '').toLowerCase().replace(/[^a-z0-9.:-]/g, '').slice(0, 80) || HOME.host; return (/^(localhost|127\.)/.test(host) ? 'http://' : 'https://') + host; };
async function signingIn(work, res) {
  const off = () => tell(503, Sx('SaySignInIsNotAvailableRightNowTryAgainInAFewMi2n3q', "Sign-in is not available right now. Try again in a few minutes"));
  if (!state.ready) throw state.trouble ? off() : tell(503, Sx('SaySignInIsBeingPreparedTryAgainInAFewMinutes4cnb', "Sign-in is being prepared. Try again in a few minutes"));
  const r = await work().catch(e => { console.error('[sign-in] ' + quiet(e)); throw off(); });
  if (!res) return r;
  if (r.cookie) res.setHeader('set-cookie', r.cookie);
  return { ok: r.ok, error: r.error, fresh: r.fresh, ticket: r.ticket, suggest: r.suggest, handle: r.handle };
}
const editOf = body => (/^\d{1,18}$/.test(String(body.edit || '')) ? String(body.edit) : null);
// the names in an intent that have no @ before them, found while it is written, by a rule (apps/44403.names.js)
const namesMeant = require('./apps/44403.names')({ q, pool, pub, behind, homes: async me => ((await homes.of(me)) || { rows: [] }).rows, room: async me => ((await isFresh(me)) ? MAY.freshNamed : Infinity), things, parts: async ids => { const [of, inner] = await Promise.all([context.parts(ids), innerIds()]); return new Set(ids.filter(id => of.has(id) || inner.has(id))); }, people: async ids => (await realPeople(ids)).human, languages: async () => (await pub.languages(q)).ids, connections: async () => privateValues.connections, idsOf: born.idsOf, log: m => console.log(m) });
// what a text would publish
async function previewIntent(site, me, body) {
  const edit = editOf(body), pv = await pub.preview(q, body.text, me, edit), no = await social.shut(me, body.text, edit);
  if (no.length) { const ids = new Set(no.map(x => x.id)); pv.refs = pv.refs.filter(x => !ids.has(Number(x.id))); pv.problems = [...(pv.problems || []), ...no.map(x => x.why)]; }      // an intent or a photo that is not open to its writer: said, and nothing of it shown
  if (await becomes.near(pv.refs)) { const why = await becomes.refusal(q, { me, parsed: await pub.parse(q, String(body.text || '')), edit }); if (why && me && me.lacks && me.lacks.waits) pv.waits = true; else if (why) pv.problems = [...(pv.problems || []), why]; }      // (waits: they write such a one with a yes first)
  const files = await filesAmong(pv.refs.filter(x => x.sign === '@' && x.id).map(x => Number(x.id)));
  for (const x of pv.refs) { const f = x.sign === '@' && x.id ? files.get(Number(x.id)) : null; if (f) x.file = { url: f.url, kind: f.kind }; }      // a reference to a photo or a video: shown as one
  pv.problems = [...(pv.problems || []), ...commandRules.missing(pv.refs, (await formSettings().catch(() => ({ ai: [] }))).ai || [])];      // an AI command that takes a value and has none
  if (body.names === true) pv.names = await namesMeant.found(me, String(body.text || ''), pv.refs.filter(x => x.sign === '@' && x.id).map(x => Number(x.id)), pv.refs.filter(x => x.sign === '@' && x.id && limits.lets().includes(x.as)).map(x => Number(x.id))).catch(e => { console.log('[new] the names in an intent were not looked up: ' + quiet(e)); return []; });
  return { ok: true, ...pv };
}
// an intent published, or changed (body.edit). `how.formed`: a form of the site put its lines together, and nobody typed whom it names (apps/7938657.js). `how.only`: one line of it alone was changed, which speaks of these entities (apps/4592.js): it names nobody anew, and has a limit of its own. `how.settled`: who may make this change was settled by whoever asks
// An intent written for somebody who is no member and signed in nowhere: the guest of a stay, from the page of that stay (apps/7966811.js). Its text was made here, with their words in it as words alone
async function writeAsGuest(site, who, text) {
  const done = await pub.publish(pool, q, { site, me: who, text, trusted: true }); beat.at = 0;
  await sets.after('WhenAnIntentIsWritten', { site, me: who, done, sure: false }); return { ok: true, ...done };
}
// Whoever changes one says which interaction they began from (`from`), and its words (`was`) and its hashtag (`tag`) then. What somebody else changed of it since stands beside what they change; where both changed the same lines nothing is written before they say which stands (merge.js, page/newer.js)
async function writeIntent(site, me, body, how = {}) {
  const edit = editOf(body), words = x => ({ text: pub.clean(String(x || '')) }), low = x => String(x || '').replace(/^#/, '').toLowerCase(); if (!edit || !body.from) return writeWords(site, me, body, how);
  for (let n = 0; ; n++) {
    let is = null; const on = await onTop(q, me, edit, { ...body, was: words(body.was) }, async () => { const [p] = await mench.intents(q, { id: edit }, 'hashtag'); is = p ? await api.source(site, p.hashtag, me) : null; return is && { v: is.v, ...words(is.text) }; }, words(body.text));
    if (on.newer) return { ok: false, error: Sx('SayItWasChangedMeanwhileThisIsHowItStandsNow93i7', "It was changed meanwhile. This is how it stands now"), newer: on.newer };
    try { return await writeWords(site, me, { ...body, begins: on.v, ...on.texts, ...(is && low(body.hashtag) === low(body.tag) ? { hashtag: is.hashtag } : {}) }, how); } catch (e) { if (!(e instanceof pub.Moved) || n > 4) throw e; }      // (changed once more in that very moment)
  }
}
async function writeWords(site, me, body, how = {}) {
  const one = !!how.only && !how.only.adds;                  // a value changed on a line it has: nothing new is named by it (apps/4592.js)
  const edit = editOf(body), no = one ? '' : await paypalRefused(site, body.text); if (no) throw new pub.Say(no);
  if (!how.only && !mayIntent(me.id)) throw tooMany();
  if (await isFresh(me)) {                                   // a new account: fewer intents an hour, and fewer people named in each, written or edited
    if (!how.formed && !one && pub.namesIn(body.text, '@').size > MAY.freshNamed) throw new pub.Say(Sx('SayANewAccountNamesEntitiesInAnIntentAtMostForI2the', "A new account names {} {entities} in {an intent} at most, for its first {} days", MAY.freshNamed, MAY.freshDays));
    if (!edit && !mayFresh(me.id, 'intent', MAY.freshIntents)) throw tell(429, Sx('SayANewAccountWritesIntentsAnHourAtMostForItsFi55r6', "A new account writes {} {intents} an hour at most, for its first {} days. Try again a little later", MAY.freshIntents, MAY.freshDays));
  }
  if (!one) await social.guard(me, body.text, edit);    // nobody replies to, or references, an intent that is not open to them, or one of somebody who blocked them
  await loopCheck(me, body.text, edit);                    // a loop says when it runs
  const options = Array.isArray(body.options) ? body.options.slice(0, 12).map(String) : undefined;
  // a reply that does not say who reads it is read by whoever may read the intent it answers (readers.js), unless its writer made it public.
  // What a program writes with a member's key waits for that member, unless it says public or names who reads it
  // (saysWho: whoever wrote it was asked who reads it: what a project decided, apps/7880042.js)
  const kept = body.public === true || how.saysWho === true ? [] : me.viaKey ? await readers.held(body.text, me, edit) : !edit ? await readers.due(body.text, me) : [];
  if (!kept) throw tell(403, Sx('SayThisIntentIsOpenToEveryoneSoItsNewWordsWould3spg', "This {intent} is open to everyone, so its new words would be out at once. Send \"public\": true to change it"));
  const done = await pub.publish(pool, q, { site, me, text: kept.length ? String(body.text).replace(/\s+$/, '') + '\n' + kept.map(x => x.line).join('\n') : body.text, hashtag: body.hashtag, edit, options, multi: !!body.multi, trusted: how.settled === true, only: how.only, first: how.first, begins: body.begins });
  const whom = kept.filter(x => limits.lets().includes(x.type)).map(x => x.name); if (whom.length) done.kept = whom;      // (whom it is for, and not whom it leaves out)
  beat.at = 0;
  if (body.goes) await goingBy.keep(site, me, done.id, body.goes);      // (before an AI model is asked: what it is to be told nothing of)
  // what follows (apps/7931624.js): an AI model or agent it names answers it. The reader does not wait for the answer
  const { AskTheAIItNames: asks } = await sets.after(edit ? 'WhenAnIntentIsChanged' : 'WhenAnIntentIsWritten', { site, me, done, sure: body.sure === true && !me.viaKey, asksNobody: how.asksNobody === true });      // (asksNobody: what is kept of an answer is no question to whoever gave it, apps/7880042.js)
  if (asks) {
    done.asks = asks;
    if (asks.waits) done.waits = asks.waits;
    if (asks.toJob) done.toJob = true;      // told to the next step of a job that is under way (apps/7888390.js)
    if (asks.batched && asks.batched.length) done.batched = asks.batched;
    if (asks.stopped) done.stopped = asks.stopped;
    if (asks.held && asks.held.length) done.held = asks.held;
  }
  return { ok: true, ...done };
}
const firstTree = require('./apps/44403.first')({ q, write: writeIntent, one: pub.writeOne, Say: pub.Say });
/* Several intents of one member written as one, or none of them (the tree builder, apps/44335.js), each by the rules of one written
   alone. `checks` are their words as they will be, with the number of the one each changes: what is asked of them is asked first,
   and the hour has room for all of them or none is written. `work(write, run)` writes each with write(text, { edit, hashtag }) in
   one transaction, and what follows each is done once all of them stand */
async function writeTogether(site, me, checks, work) {
  const fresh = await isFresh(me);
  for (const { text, edit } of checks) {
    const no = await paypalRefused(site, text); if (no) throw new pub.Say(no);
    if (fresh && pub.namesIn(text, '@').size > MAY.freshNamed) throw new pub.Say(Sx('SayANewAccountNamesEntitiesInAnIntentAtMostForI2the', "A new account names {} {entities} in {an intent} at most, for its first {} days", MAY.freshNamed, MAY.freshDays));
    await social.guard(me, text, edit);
    await loopCheck(me, text, edit);
  }
  const news = checks.filter(c => !c.edit).length;
  if (!may(me, 'MayGoPastLimits') && !mayIntent(me.id, MAY.intents - checks.length + 1, checks.length)) throw tell(429, Sx('SayThisWritesIntentsAndAnHourHoldsAtMostPublish8wg8', "This writes {} {intents}, and an hour holds {} at most. Publish some of it first, or try again a little later", checks.length, MAY.intents));
  if (fresh && news && !freshDid(me.id + ':intent', MAY.freshIntents - news + 1, news)) throw tell(429, Sx('SayANewAccountWritesIntentsAnHourAtMostForItsFi55r6', "A new account writes {} {intents} an hour at most, for its first {} days. Try again a little later", MAY.freshIntents, MAY.freshDays));
  /** @type {any[]} */ let written = [];
  const out = await pub.publishTogether(pool, (one, run) => {
    written = [];
    return work(async (text, { edit = null, hashtag } = {}) => {
      const kept = edit ? [] : await readers.due(text, me, run);      // a reply that does not say who reads it, as with one written alone
      const r = await one({ site, me, text: kept.length ? text.replace(/\s+$/, '') + '\n' + kept.map(x => x.line).join('\n') : text, hashtag, edit });
      written.push({ ...r, edit });
      return { ...r, edit };
    }, run);
  });
  beat.at = 0;
  for (const done of written) await sets.after(done.edit ? 'WhenAnIntentIsChanged' : 'WhenAnIntentIsWritten', { site, me, done, sure: false });
  return out;
}
const tooManyMessages = () => tell(429, Sx('SayThatIsALotOfMessagesInOneHourTryAgainALittle403v', "That is a lot of {messages} in one hour. Try again a little later"));
// a direct message to one or more members: an intent limited to them and its writer
async function sendMessage(site, me, body) {
  if (!mayMessage(me.id)) throw tooManyMessages();
  if (await isFresh(me) && !mayFresh(me.id, 'message', MAY.freshMessages)) throw tell(429, Sx('SayANewAccountSendsMessagesAnHourAtMostForItsFi7foj', "A new account sends {} {messages} an hour at most, for its first {} days. Try again a little later", MAY.freshMessages, MAY.freshDays));
  const done = await api.sendMessage(site, me, body); beat.at = 0;      // (what follows is said there: an AI it names answers, one member is emailed)
  return { ok: true, ...done };
}
// a member opened a profile or an intent: written as View Entity or View Intent. `load`: the page or the window arrived, which is a view of its app
// every time (View App); what it opened on is a view by the rule of a visit. Each interaction says the app in hand, the one it was seen in
async function seen(site, me, body, x) {
  if (x && await appDir.looks(x.req.headers['user-agent'])) return { ok: true, interactions: 0 };      // (an AI agent opened it in a browser of its own, and not the member)
  const done = body.entity || body.intent || !body.load ? await social.seen(site, me, body) : { ok: true, interactions: 0 };
  // an intent opened as a sheet, a document or a presentation is kept in the member's Drive, and shows that shortcut under it from then on (apps/5990204.js).
  // Written through that app, and on its own: a view that cannot be written never keeps it from being remembered.
  if (body.load && body.intent && drive.OPENS.includes(String(body.app || '').toLowerCase())) { const via = await appDir.find(body.app).catch(() => 0);
    const { interactions } = await applayer.as(via || applayer.now(), () => drive.opened(site, me, body.intent, String(body.app).toLowerCase())).catch(e => { console.error('[drive] a shortcut was not written: ' + quiet(e)); return { interactions: 0 }; });
    done.interactions += interactions; if (interactions) countAnew(me); }
  if (body.load) { const app = (await appDir.find(body.app).catch(() => 0)) || applayer.now(); if (app) done.interactions += (await applayer.as(app, () => social.loaded(site, me, app))).interactions; }
  return done;
}
// one step through a tree: went through, answered, picked or passed
async function stepOn(site, me, body) {
  const hold = await invoices.holds(site, me, body); if (hold) throw new pub.Say(hold);      // it waits for the payment of the invoice before it (apps/43758.js)
  const done = await discover.step(site, me, body); beat.at = 0;
  // an agreement this member signed, gone through to its end with this step, is whole from now: kept in their Drive and marked complete in Agreements (apps/7660434.js)
  if (await agreements.settle(site, me).catch(e => { console.error('[agreements] an agreement was not settled for member ' + me.id + ': ' + quiet(e)); return 0; })) done.agreement = true;
  // a part of the tree that makes a PayPal invoice, finished with this step: the invoice is made and sent (apps/43758.js).
  // What PayPal refuses is said to the member and never undoes the step, which is on Mench already.
  const inv = await asApp('PayPalInvoice', () => invoices.after(site, me, body)).catch(e => { console.error('[invoice] not sent for member ' + me.id + ': ' + quiet(e)); return { held: Sx('SayYourInvoiceCouldNotBeSentJustNowYourAnswersA73cy', "Your {invoice} could not be sent just now: {}. Your answers are kept; go through this step again in a little while", String(e && e.message || e).slice(0, 200)) }; });
  if (inv) done.invoice = inv;
  // changed here and at the PMS too: their choice in the task that asks which of the two stands is followed (pms.whichStands)
  if (!me.viaKey && String(body.root || '').toLowerCase() === String(body.intent || '').toLowerCase() && Array.isArray(body.picks) && body.picks.length) {
    const kept = await asApp('PMSImporter', () => pms.whichStands(site, me, done.intent)).catch(e => { console.error('[pms] a choice was not read as which value stands: ' + quiet(e)); return null; });
    if (kept) { done.stands = kept; await tasks.setState(site, me, { task: done.intent, state: 'Finished' }).catch(e => console.error('[pms] the task #' + done.intent + ' was answered but not set to Finished: ' + quiet(e))); }
  }
  // the choice of somebody who may approve connectors in the task about an address its keys would go to is their decision (pms.decide): asked only
  // of them, and of an intent chosen in as a form is (the intent is its own start)
  if (rights.may(me, 'MayApproveConnectors') && !me.viaKey && String(body.root || '').toLowerCase() === String(body.intent || '').toLowerCase() && Array.isArray(body.picks) && body.picks.length) {
    const decided = await asApp('PMSImporter', () => pms.decide(site, me, done.intent)).catch(e => { console.error('[pms] a choice was not read as a decision: ' + quiet(e)); return null; });
    if (decided) {
      done.decided = { app: decided.app.name, decision: decided.decision };
      await tasks.setState(site, me, { task: done.intent, state: 'Finished' }).catch(e => console.error('[pms] the task #' + done.intent + ' was decided but not set to Finished: ' + quiet(e)));      // finished by the administrator who chose, as any task they finish is
    }
  }
  return done;
}
// changing Mench by hand (apps/31912.js): entities, intents, and the links between entities
async function managing(site, me, body, { rest: [what, id, verb] }) {
  const often = manyChanges;
  if (!may(me, 'MayGoPastLimits') && !mayEdit(me.id)) throw often();
  if (what === 'menu') return pageMenu.save(site, me, String(id || ''), decodeURIComponent(verb || ''), body);      // the menu of one page, or the one every page has (apps/31916.js)
  if (what === 'add' && !id) return listBar.add(site, onSite(me), body);      // one more in a list, from the line over it (apps/3898679.listbar.js)
  if (what === 'entity' && !id) {
    if (await isFresh(me) && !mayFresh(me.id, 'entity', MAY.freshEntities)) throw often();      // a new account: as with its intents, fewer than later
    return manage.createEntity(site, Object.assign(me, { makes: await mayMakeEntities.make(me) }), body);      // (the session itself: what is missing is said on it)
  }
  if (what === 'entity' && !verb) { const done = await manage.saveEntity(site, me, id, body); if (body.cover !== undefined) modelIcons().catch(() => {}); return done; }      // an AI app's new icon is its models' too (it writes only where one differs)
  if (verb === 'remove') return what === 'entity' ? manage.removeEntity(site, me, id, body) : what === 'intent' ? manage.removeIntent(site, me, id, body) : what === 'link' ? manage.unlink(site, me, id) : undefined;
  if (!id) return what === 'bulk' ? manage.bulk(site, me, body) : what === 'link' ? manage.addLink(site, me, body) : undefined;
  if (verb) return undefined;
  if (what === 'linkvalues') return body.says !== undefined ? linkValues.work(site, me, decodeURIComponent(id), { says: body.says, kind: body.kind }) : linkValues.save(site, me, decodeURIComponent(id), body);      // Mass Edit Links: what a sentence makes of the values, which saves nothing; and each intent edited once, as the member
  if (what === 'merge') { const done = await merging.merge(site, me, decodeURIComponent(id), body); entityTwins.forget(); return done; }      // Merge: one entity into another, confirmed
  return undefined;
}
// a member answers an agent that asks to be let in (apps/7694841.oauth.js): it is sent back with what they said
async function agentAnswered(site, me, body, { req }) {
  const may = body.may === 'write' ? 'write' : body.may === 'read' ? 'read' : ''; if (may) rights.needs(me, OUTSIDE);
  if (may && (await keyList(me)).keys.filter(k => k.via === 'agent').length >= agentsOf.MOST) throw new pub.Say(Sx('SayYouHaveConnectionsTheMostAMemberHoldsEndOneF727m', "You have {} {connections}, the most {a member} holds. End one first", agentsOf.MOST));
  try {
    const to = oauth.answer(await box(), String(body.r || ''), whereOf(req), me.id, may);
    console.log('[connect] member ' + me.id + (may ? ' allowed an agent to ' + may : ' turned an agent down'));
    return { ok: true, to };
  } catch (e) { if (e instanceof oauth.Refuse) return { ok: false, gone: true, error: e.say }; throw e; }
}
// the checkouts of the Genie listings and their cleaning tasks brought in step (apps/7691979.checkout.js): `dry` says what it would do; `loop` a loop of the member's own that asked for it
async function checkoutSync(site, me, body) {
  if (!rights.may(me, 'MaySyncCleanings') && !(me.viaLoop && await rights.can(me.id, 'MaySyncCleanings'))) throw new pub.Refuse(rights.refused());
  const tag = String(body.loop || '').replace(/^#/, '');
  if (tag && !(await mench.intents(q, { named: tag, entity_creator: me.id }, '1')).length) throw new pub.Refuse(Sx('SayOnlyALoopOfYourOwn', "Only {a loop} of your own"));
  return asApp('Loops', () => checkout.sync(site, me, { dry: body.dry === true, loop: tag, days: body.days }));      // (the doing of the loop that asks for it, pressed by hand)
}
// the sources of All Models read again now
async function modelsAgain(site, me) {
  rights.needs(me, 'MayImportFacts');
  if (Date.now() - (models.readAt || 0) < 600000) throw new pub.Say(Sx('SayTheyWereReadLessThanTenMinutesAgoTryAgainALi37kl', "They were read less than ten minutes ago. Try again a little later"));
  models.readAt = Date.now(); const done = await models.collect(site, me); return { ok: !done.error, ...done };
}
// a fork inside this database, for a domain that is not a site here yet
async function makeFork(site, me, body) {
  rights.needs(me, 'MayMakeForks');
  const made = await forkOf().inside({ postfix: body.postfix, domain: body.domain, handle: body.handle, name: body.name, email: body.email, phone: body.phone });
  if (made.ok) console.log('[fork/make] made by member ' + me.id + ' under the postfix ' + made.postfix);
  return made;
}

const serve = async (req, res) => {
  vitals.count(req, res);                                    // how many answers, and how many of them errors: for Mench Tests and Background View
  try {
    // Typed words come in a header and not in the address, which the host's log keeps (page/start.js, question): put back here,
    // where they are read as ever. Whatever this server logs of an address leaves out all that follows its ?
    const typed = req.method === 'GET' && !String(req.url).includes('?') ? String(req.headers['x-asked'] || '') : '';
    if (typed && /^[\x21-\x7e]{1,6000}$/.test(typed)) req.url += '?' + typed;
    const u = new URL(req.url || '/', 'http://x'), url = decodeURIComponent(u.pathname);
    // Up once the start has done its work: a new server spends two to four minutes on it after each deploy, and every
    // page it answered meanwhile took seconds, up to seventeen. With Render's health check on this address, the server
    // before it answers until then. Five minutes at the most, so a start that stumbles never keeps a deploy waiting, nor
    // a server down.
    if (url === '/healthz') { const up = !pool || !!state.warm || Date.now() - STARTED > 300000; res.writeHead(up ? 200 : 503, { 'content-type': 'text/plain', 'cache-control': 'no-store', 'x-build': BUILD, 'x-branch': encodeURI(process.env.RENDER_GIT_BRANCH || '') }); return res.end(up ? 'ok' : 'starting'); }
    // an address that is closed answers nothing any more, and a robot that is kept out is told so in /robots.txt and nowhere else (apps/7763693.shut.js)
    const away = pool && state.mench ? await keptOut.turnedAway(req).catch(() => '') : '';
    if (away === 'closed' || (away === 'robot' && url !== '/robots.txt')) { res.writeHead(away === 'closed' ? 410 : 403, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' }); return res.end(away === 'closed' ? Sx('SayThisAddressIsClosed', "This address is closed") : Sx('SayRobotsOfThisNameAreNotAnsweredHereSeeRobotsT9774', "Robots of this name are not answered here. See /robots.txt")); }
    const asset = /\.(js|css|png|svg|jpe?g|webp|gif|ico|mp4|webm|woff2?)$/i.test(url);
    if (!asset || url === '/words.js') await fresh();                              // a page or an answer, or the words of one: first see whether Mench has moved
    // what an open page asks every few seconds: the pulse, the mark of what the server remembers of Mench's names
    // and lists (legend), so the page reads that again only when it holds another, and when the member last did something, here or
    // on another device (apps/7950527.js), so the numbers of their left menu follow everywhere
    if (url === '/api/pulse') { const me = pool && /mench_session=/.test(req.headers.cookie || '') ? await session.who(req, await siteFor(req)) : null;
      const named = async () => (pool && state.mench ? ((await legend().catch(() => null)) || {}).mark || '' : ''), shows = me && state.mench ? openPages.asked(req.headers['x-mench-shows']) : null; if (!shows) return json(res, 200, { v: beat.v, l: await named(), n: me ? menuCount.mark(me.id) : 0 });
      // (one that says what it shows is answered once some of it is another: apps/4341.live.js. Each look at it is a page of its own, or it would be told what it was told before)
      const site = await siteFor(req); me.looks = true; await spaces.ready(me.id).catch(() => {});
      return json(res, 200, await reader.run({ me, lists: null, all: rights.may(me, 'MayOpenLimitedIntents') }, () => openPages.open(shows, { wait: u.searchParams.get('wait'), gone: left(req), mark: () => menuCount.mark(me.id), named, reads: path => kept.page(() => seesAt(site, me, path)), counts: (nums, day) => menuCount.others(site, me, nums, day) }))); }
    const site = await siteFor(req);
    if (site && pool && state.mench && !/\.(js|css|png|svg|jpe?g|webp|gif|ico|mp4|webm|woff2?)$/i.test(u.pathname)) site.menu = await leftMenus.ofSite(site).catch(e => { console.error('[menu] ' + quiet(e)); return {}; });      // the left menu of this site, where it has one of its own
    if (site && pool && state.mench && !/\.(js|css|png|svg|jpe?g|webp|gif|ico|mp4|webm|woff2?)$/i.test(u.pathname)) site.design = await fonts.pieces(site.id).then(async d => ({ ...d, colors: await made('the colors of ' + site.id, () => colors.own(q, site.id)) })).catch(() => null);                                 // the fonts and the size this site chose in its own profile
    if (url === '/emoji.json' && pool && state.mench) { const list = await emoji.json(); res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600', 'x-powered-by': PLATFORM }); return res.end(list); }      // what an emoji is chosen from (apps/7755079.js)
    if (url === '/manifest.webmanifest') {                                         // what a phone needs to keep this site as an app of its own
      res.writeHead(200, { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'public, max-age=600', 'x-powered-by': PLATFORM });
      return res.end(JSON.stringify(await sharecard.manifest(site)));
    }
    if (ASKED_FOR_ITSELF.has(url) && pool && state.mench) {                       // the logo of the site
      const at = isPicture(site.logo) ? site.logo : homeIs.logo; res.writeHead(at ? 302 : 404, { ...(at ? { location: at } : {}), 'cache-control': 'public, max-age=3600', 'x-powered-by': PLATFORM }); return res.end();
    }
    if (url === '/sitemap.xml' && pool && state.mench) {                           // the pages a search engine is to find, at the one site they are at home on (apps/9347229.plain.js)
      const list = await plainLaw.map(hostOf(site)); res.writeHead(list ? 200 : 404, { 'content-type': (list ? 'application/xml' : 'text/plain') + '; charset=utf-8', 'cache-control': 'public, max-age=3600', 'x-powered-by': PLATFORM }); return res.end(list || Sx('SayNotFound', "Not found"));
    }
    if (url === '/robots.txt') {                                                   // open to every crawler, and it says what the site runs on
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600', 'x-powered-by': PLATFORM });
      return res.end('# ' + Sx('SayRunsOnMenchAnOpenSourceProtocolOfEntitiesInt7mql', "{} runs on {Mench} ({}), an open-source protocol of {entities}, {intents} and the {links} between them.", String(site.name).replace(/\s+/g, ' '), 'https://mench.com') + '\n# ' + Sx('SaySourceCode1pg5', "Source code: {}", 'https://github.com/askmench/webapp') + '\n# '
        + Sx('SayAIModelsAndBotsListsWhatThereIsToReadAndIntr3pco', "{AI models} and bots: {} lists what there is to read, and {} introduces the protocol and its API.", '/llms.txt', '/api.md') + '\n\n' + (pool && state.mench ? await keptOut.robotsTxt().then(t => t && t + '\n').catch(() => '') : '') + 'User-agent: *\nAllow: /\n' + (pool && state.mench && await plainLaw.here(hostOf(site)).catch(() => false) ? '\nSitemap: ' + hostOf(site) + '/sitemap.xml\n' : ''));
    }
    // (what comes through any of these doors is the doing of the app @API: the gateway, an agent's tools, another agent's call, an agent signing in)
    if (pool && state.mench && (u.pathname === apiv1.BASE || u.pathname.startsWith(apiv1.BASE + '/') || u.pathname === oauth.MCP || u.pathname === oauth.MCP + '/' || u.pathname === a2aOf.PATH || u.pathname === a2aOf.PATH + '/' || u.pathname.startsWith('/oauth/'))) applayer.enter(await appDir.find('API').catch(() => 0));
    if (u.pathname === apiv1.BASE || u.pathname.startsWith(apiv1.BASE + '/')) return await gateway(req, res, u, site);      // the API: a key, never a cookie
    if (u.pathname === oauth.MCP || u.pathname === oauth.MCP + '/') return await connector(req, res, u, site);              // the same API as tools inside an AI agent: a key as well
    if (u.pathname === a2aOf.CARD) return await agentCard(req, res, u, site);                                                 // this site as an agent other agents call: its card,
    if (u.pathname === a2aOf.PATH || u.pathname === a2aOf.PATH + '/') return await agentDoor(req, res, u, site);              // and where they send it a message, with a key of a member
    if (u.pathname.startsWith('/oauth/') || u.pathname.startsWith(oauth.PATHS.resource) || u.pathname.startsWith(oauth.PATHS.server) || u.pathname === '/.well-known/openid-configuration') return await signIn(req, res, u, site);      // an agent signing in
    if (phoneOf.FILES.some(f => url === '/.well-known/' + f) && pool && state.mench) {      // whether a link to this site opens an app of its own, as Apple and Google ask (apps/3901682.phone.js)
      const said = await phones.opens(site, url.slice(13)); return json(res, said ? 200 : 404, said || { error: Sx('SayNotFound', "Not found") });
    }
    if ((url === '/api.md' || url === '/protocol.md' || url === '/openapi.json') && pool && state.mench) {      // the protocol and its API for a reader that is not a person, made from the same table the gateway answers from
      const d = await apiDocs(req, site), md = url !== '/openapi.json', text = md ? apiv1.markdown(d) : JSON.stringify(apiv1.openapi(d), null, 2);
      res.writeHead(200, { 'content-type': (md ? 'text/markdown' : 'application/json') + '; charset=utf-8', 'cache-control': 'public, max-age=300', 'access-control-allow-origin': '*', 'x-powered-by': PLATFORM });
      return res.end(text);
    }
    if (/^\/fonts\/(css2?$|s\/)|^\/icons\/\d/.test(url) && (req.method === 'GET' || req.method === 'HEAD')) {      // the fonts a page is drawn in, and its icons, from here (apps/42582.fontfiles.js, apps/3898679.iconfiles.js)
      const css = /^\/fonts\/css/.test(url), got = css ? await fontFiles.sheet(url.slice(6) + u.search) : await (url.startsWith('/icons/') ? iconFiles : fontFiles).file(url.slice(6)); if (!got) { res.writeHead(404, { 'content-type': 'text/plain', 'cache-control': 'no-store' }); return res.end(Sx('SayNotFound', "Not found")); }
      const [out, enc] = css ? await squeeze(req, Buffer.from(got), 9) : [got, '']; res.writeHead(200, { 'content-type': css ? 'text/css; charset=utf-8' : 'font/woff2', 'cache-control': css ? 'public, max-age=86400' : 'public, max-age=31536000, immutable', 'access-control-allow-origin': '*', ...(css ? { vary: 'Accept-Encoding' } : {}), ...(enc ? { 'content-encoding': enc } : {}), 'content-length': out.length, 'x-powered-by': PLATFORM });
      return res.end(req.method === 'HEAD' ? undefined : out);
    }
    if (url === '/fork.sql' && pool && state.mench) {                             // the basic Mench, to start one of your own from (apps/5705313.js): open to everyone
      try {
        const f = await forkOf().get(new URL(req.url, 'http://x').searchParams.get('site') || ''); if (!f) return json(res, 404, { ok: false, error: Sx('SayNoSiteOfThisMenchHasThatName3sd5', "No {site} of this {Mench} has that name") });
        res.writeHead(200, { 'content-type': 'application/sql; charset=utf-8', 'content-disposition': 'attachment; filename="' + f.about.file + '"', 'cache-control': 'public, max-age=600', 'content-length': f.sql.length, 'x-powered-by': PLATFORM });
        return res.end(f.sql);
      } catch (e) { console.error('[fork] the basic Mench was not made: ' + quiet(e)); return json(res, 503, { ok: false, error: Sx('SayTheBasicMenchCouldNotBeMadeJustNowTryAgainIn078t', "The basic {Mench} could not be made just now. Try again in a minute") }); }
    }
    if (url === '/fork.json' && pool && state.mench) {                            // what a fork says of itself where it began, where whoever runs it lets it (apps/5705313.forks.js)
      const f = await forksOf().says().catch(e => { console.error('[fork] what this Mench says of itself could not be said: ' + quiet(e)); return null; }); return json(res, f ? 200 : 404, f || { ok: false, error: Sx('SayThisMenchSaysNothingOfItselfHere36fa', "This {Mench} says nothing of itself here") });
    }
    // /relaunch.md was once the briefing handed to an AI joining the work. About's plain text says all of it now, so whoever
    // still holds the old address is sent on to it.
    if (url === '/relaunch.md') { res.writeHead(301, { location: '/about.md', 'cache-control': 'public, max-age=86400', 'x-powered-by': PLATFORM }); return res.end(); }
    // The context of an entity, as an AI is told it, at the address of its page with .md after it (apps/7723776.js): what everyone may read of it, and of an app all there is to know, as far as whoever asks may read it
    const ofOne = req.method === 'GET' && pool && state.mench ? /^\/@([A-Za-z0-9_.]{1,120}?)\.md$/.exec(url) : null, asks = ofOne && /mench_session=/.test(req.headers.cookie || '') ? await session.who(req, site) : null, asEntity = ofOne ? await contextApp.asText(ofOne[1], whereOf(req), asks).catch(e => { console.error('[context] an entity was not read as text: ' + quiet(e)); return null; }) : null;
    if (asEntity) {
      res.writeHead(200, { 'content-type': 'text/markdown; charset=utf-8', ...(asks ? { 'cache-control': 'private, no-store' } : { 'cache-control': 'public, max-age=300', 'access-control-allow-origin': '*' }), vary: 'Cookie', 'x-powered-by': PLATFORM });
      return res.end(asEntity.text);
    }
    // A copy a member shared by its link (Share Results, apps/7694844.outside.js): for whoever has the address, with no account, as a page or, with .docx after it, as a Word file
    const shared = (req.method === 'GET' || req.method === 'HEAD') && pool && state.mench ? /^\/shared\/([^/]{1,80}?)(?:(\.docx)|\/(s[0-9a-f]{64}\.[a-z0-9]{2,5}))?\/?$/.exec(u.pathname) : null;
    if (shared) { res.setHeader('x-powered-by', PLATFORM); return await shareApp.byLink(req, res, site, shared[1], { as: shared[2] ? 'word' : '', file: shared[3] || '', tz: u.searchParams.get('tz'), where: whereOf(req) }); }
    // A skill as the folder other AI agents read, at its own address: /Hashtag/SKILL.md for a program, /Hashtag/SKILL.zip for a person (apps/7704290.files.js)
    const aSkill = req.method === 'GET' && pool && state.mench ? /^\/([A-Za-z0-9]{1,119})\/SKILL\.(md|zip)$/.exec(u.pathname) : null;
    if (aSkill) {
      const reads = /mench_session=/.test(req.headers.cookie || '') ? await session.who(req, site) : null, s = await skillFiles.out(site, aSkill[1], reads, whereOf(req)), as = { 'cache-control': reads ? 'private, no-store' : 'public, max-age=300', 'access-control-allow-origin': '*', 'x-powered-by': PLATFORM }; if (!s) return json(res, 404, { ok: false, error: Sx('SayThereIsNoSuchSkill', "There is no such {skill}") });
      if (aSkill[2] === 'md') { res.writeHead(200, { ...as, 'content-type': 'text/markdown; charset=utf-8' }); return res.end(s.files[0].text); }
      res.writeHead(200, { ...as, 'content-type': 'application/zip', 'content-disposition': 'attachment; filename="' + s.name + '.zip"' }); return res.end(skillFiles.packed(s));
    }
    // An open intent and every intent it leads to, as Markdown, at its own address with .md after it: how a program reads About
    // (/about.md), a skill, or all the rules (#RunMenchFromItsOwnIntents). /llms.txt is the index of About: each part, and where its text is
    const asText = req.method === 'GET' && pool && state.mench ? url === '/llms.txt' ? ['', await explained()] : /^\/([A-Za-z0-9]{1,55})\.md$/.exec(url) : null, read = asText && asText[1] ? await documents.read(site, asText[1], null) : null;
    if (read && !read.intents[0].closed) {
      const beside = url === '/llms.txt' ? '' : await context.belongs([Number(read.intents[0].id)], { me: null, them: { open: true } }).catch(e => { console.error('[ties] what an intent belongs with was not written out: ' + quiet(e)); return ''; });
      const text = url === '/llms.txt' ? documents.index(read, site.name, whereOf(req)) : documents.markdown(read, whereOf(req)) + (beside ? '\n' + beside + '\n' : '');
      const one = url === '/llms.txt' ? '' : await atHome(read.intents[0].id).catch(() => '');      // (the page this is the text of, at the one address it has: a search engine reads such a header as it reads that line in a page)
      res.writeHead(200, { 'content-type': (url === '/llms.txt' ? 'text/plain' : 'text/markdown') + '; charset=utf-8', 'cache-control': 'public, max-age=300', 'access-control-allow-origin': '*', 'x-powered-by': PLATFORM, ...(one ? { link: '<' + one + '/' + read.intents[0].hashtag + '>; rel="canonical"' } : {}) });
      return res.end(text);
    }
    const moved = req.method === 'GET' && pool && state.mench && !read ? await textNow(url) : '';
    if (moved) { res.writeHead(302, { location: moved, 'cache-control': 'no-cache', 'access-control-allow-origin': '*', 'x-powered-by': PLATFORM }); return res.end(); }
    if (req.method === 'GET' && pool && url === '/api/stop') {                      // the same page for whoever is signed in, from Messages
      const me = await session.who(req, site); res.writeHead(302, { location: me ? '/api/stop/' + await reach.token(me.id, 'every') + '?done' : await pathOf('login'), 'cache-control': 'no-store' }); return res.end();
    }
    if (req.method === 'GET' && pool && url.startsWith('/api/stop/')) {              // the page an email's own link opens: that email is stopped, and the others can be chosen (apps/7817864.reach.js)
      const link = await reach.read(url.slice('/api/stop/'.length)); if (!link) return json(res, 404, { ok: false, error: Sx('SayThisAddressStopsNothing', "This address stops nothing") });
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY', 'x-powered-by': PLATFORM });
      return res.end(await reach.page(site, link, { fresh: !u.searchParams.has('done') }));
    }
    if (req.method === 'GET' && pool && state.mench && (url === '/demo' || url === '/demo/leave')) {      // Genie in homes that are made up (apps/7970506.demo.js): whoever opens it sees every app as the account of the demo does, until they leave
      const to = url === '/demo' ? await demo.opens(req, site) : null;
      res.writeHead(302, { location: to ? await pathOf('Today') : u.searchParams.has('join') ? '/#signup' : '/', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...(to || url === '/demo/leave' ? { 'set-cookie': to || await demo.leaves(req) || [] } : {}) }); return res.end();
    }
    if (url === await pathOf('logout')) {
      // Leaving: the session is removed here, on the server (the page cannot reach that cookie), and the reader is sent to the
      // home page of the site they are on. Whoever opens this address is signed out, however they came to it: typed, from a
      // link on this site or another, or from the app in Marketplace. Nothing here is cached. Logout is an app: the member
      // who leaves through it has loaded it, written before the session goes.
      if (pool && /mench_session=/.test(req.headers.cookie || '')) await appSeen(site, await session.who(req, site).catch(() => null), 'logout');
      res.writeHead(302, { location: '/', 'cache-control': 'no-store', 'set-cookie': await signedOut(req) });
      return res.end();
    }
    // A photo or a video kept in a bucket that does not hand its files out: the reader is passed on to it for an hour.
    // A file keeps the address it was given when it was kept (https://site/<the files app as it was called then>/<name>), and
    // the files app can be renamed like any entity. So a file is known by its name, a hash and its kind, under whichever
    // one-word address it was kept.
    const mediaName = (/^\/[A-Za-z0-9_-]{1,60}\/(s?[0-9a-f]{64}\.[a-z0-9]{2,5})$/.exec(url) || [])[1] || '';
    if (mediaName && media.SEALED_NAME.test(mediaName) && (req.method === 'GET' || req.method === 'HEAD')) {
      // a sealed file: opened for who sent it, and for whoever may read an intent that shows it or an entity that wears it as its picture
      const name = mediaName, me = pool && /mench_session=/.test(req.headers.cookie || '') ? await session.who(req, site) : null, mine = me ? me.id : 0;
      const no = (code, say) => { res.writeHead(code, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }); return res.end(say); };
      const [f] = await mench.entities(q, { if: `u.cover LIKE '%/' || :name AND ${IS_FILE()}`, given: { name } }, 'u.id, u.handle, u.entity_creator AS creator', '', 1);
      const may = f && ((mine && Number(f.creator) === mine) || (await mench.links(q, { with: { p: 'intent_in' }, entity_in: f.id, entity_out: mench.NONE, intent_out: mench.NONE, if: `(${OPEN.replace('$L', ':limits')} OR (:mine > 0 AND (p.entity_creator = :mine OR ${GRANTED('p', ':mine', mine)})))`, given: { limits: LIMITS, mine } }, '1', '', 1)).length > 0 || (await mench.entities(q, { if: 'lower(cover) = lower(:handle)', given: { handle: '@' + f.handle } }, '1', '', 1)).length > 0);
      const kept = !may && !!me && /\.(zip|json)$/.test(name) && await myData.fileMay(me, name);      // the file of an import (apps/7663199.js): its member's alone
      if (!may && !kept) return me ? no(404, Sx('SayNotFound', "Not found")) : no(401, Sx('SaySignInToSeeThis', "Sign in to see this"));
      return await sendSealed(req, res, name, kept);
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
      const z = await browserExt.download(cameAt(req), new URL(req.url, 'http://x').searchParams.has('store'), site && site.id);      // (?store: the package the Chrome Web Store takes)
      res.writeHead(200, { 'content-type': 'application/zip', 'content-disposition': 'attachment; filename="' + z.name + '"', 'content-length': z.data.length, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
      return res.end(z.data);
    }
    const jsonAt = await pathOf('JSON') + '/';
    if (pool && url.startsWith(jsonAt) && /^[A-Za-z0-9]{1,55}$/.test(url.slice(jsonAt.length))) {      // the app @JSON: an intent's sequence as JSON
      const reads = /mench_session=/.test(req.headers.cookie || '') ? await session.who(req, site) : null, tree = await api.tree(site, url.slice(jsonAt.length), reads);
      if (tree && reads) await appSeen(site, reads, 'JSON', { intent: url.slice(jsonAt.length) });      // the member read an intent through the app JSON: a view of both
      return tree ? json(res, 200, tree) : json(res, 404, { error: Sx('SayNotFound', "Not found") });
    }
    if (url.startsWith('/api/') || url === '/numbers.json' || url === '/site.json' || url === '/status.json') {
      if (url === '/site.json' || url === '/api/site') return json(res, 200, await siteSaid(site));
      // how things stand, in words that give nothing away: the detail is in the server's log
      if (url === '/status.json') return json(res, 200, { database: !pool ? Sx('SayNotConnected3fnt', "not connected") : state.mench ? Sx('SayMenchIsLoaded', "{Mench} is loaded") : Sx('SayConnectedAndNoMenchInItYet9euq', "connected, and no {Mench} in it yet"),
        signIn: state.ready ? Sx('SayOpen7qst', "open") : state.trouble ? Sx('SayNotAvailable9bji', "not available") : pool ? Sx('SayBeingPrepared72fb', "being prepared") : Sx('SayWaitingForTheDatabase1h04', "waiting for the database"),
        // the names, menus and lists every page is sent (legend): how often they were read from Mench since this server started, and when last.
        // They are read again when an entity or a link between two entities changed, and not when an intent did (the second pulse)
        names: { read: legendHeld.read, since: new Date(STARTED).toISOString(), last: legendHeld.at ? new Date(legendHeld.at).toISOString() : undefined, mark: (legendHeld.data || {}).mark || undefined, memory: kept.counts() } });
      if (!pool) return json(res, 503, { error: Sx('SayTheDatabaseIsNotConnectedYet', "The database is not connected yet") });
      const viaKey = ticketed(req);                                                  // a request the API's gateway makes for a key's member (see inner)
      if (viaKey === false) return json(res, 401, { error: Sx('SaySignInFirst', "Sign in first") });
      const me = viaKey || (/mench_session=/.test(req.headers.cookie || '') ? await session.who(req, site) : null); if (me && req.method === 'GET') me.looks = true;      // (a page offers what takes a yes first as it does to whoever needs none: rights.js)
      reader.enterWith({ me, lists: req.method === 'GET' ? new Map() : null, all: req.method === 'GET' && !!me && !me.viaKey && rights.may(me, 'MayOpenLimitedIntents'), took: req.headers['x-timing'] && may(me, 'MayRunBackgroundJobs') ? require('./apps/6172865.timed')(Date.now, req.headers['x-timing']) : undefined });      // who is reading, for every limited intent this request opens; and what took the time (apps/6172865.timed.js)
      const no = me && await demo.shut(me, url, req.method !== 'GET' && req.method !== 'HEAD'); if (no) return json(res, 200, { ok: false, error: no });      // (the demo of Genie is only looked at)
      if (me) await spaces.ready(me.id).catch(() => {});      // whom they stand with, for every question of who may read; where it is not known each question asks it
      // Which app this request is the doing of (apps/6287.layer.js). A page says the app in front of its member (a window over a page
      // is the window's), or its address does; a request made with a key is the API's, or the app its ticket carries. It is
      // an intent on what gets written, never a permission: what the member may do is decided below as it always was.
      // One that acts for its member (Claude Code, in the member's own browser) is named by all that its request does.
      const doer = viaKey ? req.menchApp || await appDir.find('API').catch(() => 0) : await appDir.ofRequest(req, PAGE_APPS).catch(() => 0) || await appDir.find(doerOf(url.slice(5).split('?')[0])).catch(() => 0);
      res.once('close', applayer.enter(doer, !viaKey && await appDir.acts(doer).catch(() => false)));
      if (url.startsWith('/api/ext/')) return await browserExt.handle(req, res, site, me, url, u, { json, readJson });      // Mench for Chrome: a browser's own key, or the site's cookie on the app's page (apps/7722704.js)
      if (req.method === 'POST' && url === '/api/media') {                             // a photo or a video: the file itself is the body of the request
        const refuse = (code, error) => { req.resume(); return json(res, code, { ok: false, error }); };
        if (req.headers['x-mench'] !== 'upload' || req.headers['sec-fetch-site'] === 'cross-site') return refuse(400, Sx('SaySendTheFileFromThisSite', "Send the file from this {site}"));
        if (!me) return refuse(401, Sx('SaySignInFirst', "Sign in first"));
        if (!media.on) return refuse(503, Sx('SayUploadsAreNotSetUpOnThisServer', "Uploads are not set up on this server"));
        if (!mayUpload(me.id)) return refuse(429, Sx('SayThatIsALotOfFilesWaitAWhileAndTryAgain5s7x', "That is a lot of files. Wait a while and try again"));
        try {
          // ?sealed=1: a file sent in a message, kept sealed (see media.takeSealed)
          const at = 'https://' + site.host + await pathOf('Media'), sealing = u.searchParams.get('sealed') === '1' ? { name: sha => siteKey.fileName(keyring, sha), key: name => siteKey.fileKey(keyring, name) } : null;
          if (sealing) await keys();
          const voice = u.searchParams.get('voice') === '1', paper = !!FILE_KIND.document && u.searchParams.get('paper') === '1', call = sealing && voice && u.searchParams.get('call') === '1';      // (call: a recording of a call, of which only what is said is kept, apps/7694817.calls.js) a recording made in the page: kept and served as sound; and a receipt, which may be a PDF: only ever sealed
          const kept = sealing ? await media.takeSealed(req, at, sealing, voice, paper, false, call) : await media.take(req, at, voice), as = await fileEntity(site, me, kept);
          if (as.created) { beat.at = 0; countAnew(me); }
          console.log('[media] member ' + me.id + ' sent a ' + kept.kind + ' of ' + kept.bytes + ' bytes: ' + kept.name + (as.created ? ', written as entity ' + as.id : ', which is entity ' + as.id + ' already'));
          return json(res, 200, { ok: true, id: as.id, handle: as.handle, created: as.created, url: fileUrl(kept.url), kind: kept.kind, bytes: kept.bytes, sealed: kept.sealed || undefined });
        } catch (e) { if (e instanceof media.Refuse) return json(res, e.status, { ok: false, error: e.say }); throw e; }
      }
      const byLinkOf = req.method === 'POST' && { '/api/gueststay/photo': 'yourstay', '/api/forms/photo': 'forms' }[url];
      if (byLinkOf) {                                                                  // a photo somebody with no account sends, as the body of the request: the guest of a stay from its page (Guest Stay), or whoever fills in a form they have the link of (Forms). Kept sealed. Whose it is, their link says, in a header
        const refuse = (code, error) => { req.resume(); return json(res, code, { ok: false, error }); };
        if (req.headers['x-mench'] !== 'upload' || req.headers['sec-fetch-site'] === 'cross-site') return refuse(400, Sx('SaySendTheFileFromThisSite', "Send the file from this {site}"));
        if (!media.on) return refuse(503, Sx('SayUploadsAreNotSetUpOnThisServer', "Uploads are not set up on this server"));
        const no = appShut(me, byLinkOf); if (no) return refuse(403, no); const [stay, word] = String(req.headers['x-stay'] || '').split('.'), [form, ...on] = String(req.headers['x-form'] || '').split('/');
        try {
          const keep = async (who, alone) => {
            await keys(); const kept = await media.takeSealed(req, 'https://' + site.host + await pathOf('Media'), { name: sha => siteKey.fileName(keyring, sha), key: name => siteKey.fileKey(keyring, name) }), as = alone ? null : await fileEntity(site, { id: who }, kept); return { name: kept.name, kind: kept.kind, handle: as ? as.handle : '' }; };      // (alone: a photo ID is no entity anybody could find)
          return json(res, 200, await (byLinkOf === 'forms' ? visits.photo({ form, on }, callerOf(req), keep) : guestStay.photo(site, { stay, word, of: u.searchParams.get('of') }, callerOf(req), keep)));
        } catch (e) { if (e instanceof media.Refuse) return json(res, e.status, { ok: false, error: e.say }); if (e instanceof pub.Say) { if (!req.readableEnded) req.resume(); return json(res, e.status || 400, { ok: false, error: e.message }); } throw e; }
      }
      if (req.method === 'GET' && url === '/api/gueststay/id') {                       // the photo ID of a guest, for whoever runs the space that looks after their stay
        const no = appShut(me, 'yourstay'); if (no) return json(res, 403, { ok: false, error: no });
        try { const name = await guestStay.idOf(me, String(u.searchParams.get('stay') || '')); return name ? await sendSealed(req, res, name, 'shown') : json(res, 404, { ok: false, error: Sx('SayNotFound', "Not found") }); }
        catch (e) { if (e instanceof pub.Say || e instanceof pub.Refuse) return json(res, e.status || 403, { ok: false, error: e.message }); throw e; }
      }
      if (req.method === 'POST' && url === '/api/mydata/file') {                      // My Data: the file of an import, as the body of the request. Kept sealed, and opened for its member alone
        const refuse = (code, error) => { req.resume(); return json(res, code, { ok: false, error }); };
        if (req.headers['x-mench'] !== 'upload' || req.headers['sec-fetch-site'] === 'cross-site') return refuse(400, Sx('SaySendTheFileFromThisSite', "Send the file from this {site}"));
        if (!me || me.viaKey || me.viaLoop) return refuse(401, Sx('SaySignInFirst', "Sign in first"));
        if (!media.on) return refuse(503, Sx('SayUploadsAreNotSetUpOnThisServer', "Uploads are not set up on this server"));
        if (!(await myData.owns(me, u.searchParams.get('import')))) return refuse(400, Sx('SayThatImportIsNotYours', "That import is not yours"));
        if (!mayKeepData(me.id)) return refuse(429, Sx('SayFilesADayAreKeptAtTheMostTryAgainTomorrow0y1u', "{} files a day are kept at the most. Try again tomorrow", DATA.kept));
        try {
          await keys();
          const kept = await media.takeData(req, 'https://' + site.host + await pathOf('Media'), { name: sha => siteKey.fileName(keyring, sha), key: name => siteKey.fileKey(keyring, name) });
          const r = await myData.fileKept(site, me, u.searchParams.get('import'), kept);
          if (r.interactions) { beat.at = 0; countAnew(me); mayKeepData(me.id, true); }
          console.log('[mydata] member ' + me.id + ' kept the file of an import, sealed: ' + kept.bytes + ' bytes');
          return json(res, 200, { ok: true, bytes: kept.bytes });
        } catch (e) { if (e instanceof media.Refuse) return json(res, e.status, { ok: false, error: e.say }); if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
      }
      if (req.method === 'POST' && url.startsWith('/api/stop/')) {                  // an email stopped, or wanted again: by the button of a mail service (RFC 8058), or on the page its link opens. Nobody is signed in: the address says whose it is, and is signed
        const link = await reach.read(url.slice('/api/stop/'.length)), raw = await readRaw(req).catch(() => ''), said = new URLSearchParams(raw), what = said.get('what') || (link && (link.one || link.kind));
        if (!link) return json(res, 404, { ok: false, error: Sx('SayThisAddressStopsNothing', "This address stops nothing") });
        await reach.choose(link.id, String(what).slice(0, 40), said.get('on') === '1');
        if (said.has('List-Unsubscribe')) return json(res, 200, { ok: true });
        res.writeHead(303, { location: url + '?done', 'cache-control': 'no-store' }); return res.end();
      }
      if (req.method === 'POST' && url.startsWith('/api/pms/hook/')) {              // a call from a PMS (Guesty's webhooks): its own address for one connection, signed with that address's key. Nobody is signed in
        applayer.enter(await appDir.find('PMSImporter').catch(() => 0));      // what a connection's app sends in is the doing of Connectors
        let status = 500; try { status = await pms.hook(url.slice('/api/pms/hook/'.length), req.headers, most => readRaw(req, most)); } catch (e) { console.error('[pms] a call was not taken: ' + quiet(e)); }
        return json(res, status, { ok: status === 200 });
      }
      if (req.method === 'POST' && url === '/api/slack') {                          // a press in Slack, or a window that was sent there, signed with the secret of the team's own app (apps/11267321.js, pressed). Nobody is signed in
        applayer.enter(await appDir.find('Alerts').catch(() => 0));
        let status = 500; try { ({ status } = await alertsApp.pressed(req.headers, await readRaw(req))); } catch (e) { status = e.status || 500; console.error('[alerts] a call from Slack was not taken: ' + quiet(e)); }
        res.writeHead(status, { 'cache-control': 'no-store' }); return res.end();
      }
      if (req.method === 'POST' && url.startsWith('/api/msg/hook/')) {              // a call from a messaging service (Twilio, Meta for WhatsApp): its own address for one connection, signed by the service. Nobody is signed in
        applayer.enter(await appDir.find('PMSImporter').catch(() => 0));      // a text or a call that comes in through a connection: Connectors' doing too
        let raw = ''; try { raw = await readRaw(req); } catch (e) { res.writeHead(e.status || 400, { 'cache-control': 'no-store' }); return res.end(); }
        const [token, part = ''] = url.slice('/api/msg/hook/'.length).split('/');
        let out = { status: 500, type: 'text/plain; charset=utf-8', body: '' };
        try { out = await messaging.hooked(token, part, 'POST', req.headers, raw, Object.fromEntries(u.searchParams), u.search); } catch (e) { console.error('[msg] a call was not taken: ' + quiet(e)); }
        res.writeHead(out.status, { 'content-type': out.type, 'cache-control': 'no-store' }); return res.end(out.body);
      }
      if (req.method === 'POST') { const door = doorOf(url.slice(5)); return door ? await through(door, req, res, site, me) : json(res, 404, { error: Sx('SayNoSuchAddress', "No such address") }); }      // (see DOORS)
      if (url === '/api/export.json' || url === '/api/export.md') {                    // a member's own data, to keep
        if (!me) return json(res, 401, { error: Sx('SaySignInFirst', "Sign in first") });
        return await exportData(res, site, me, url.endsWith('.md') ? 'md' : 'json');
      }
      const arg = k => u.searchParams.get(k);
      if (url === '/api/shareresults/copy') {                                         // what a member shared, or would, as a Word file or as a page that prints (Share Results): their own, to keep
        if (!me) return json(res, 401, { error: Sx('SaySignInFirst', "Sign in first") });
        try { return await shareApp.file(res, site, me, arg, whereOf(req)); } catch (e) { if (e instanceof pub.Say) return json(res, 400, { ok: false, error: e.message }); throw e; }
      }
      if (url === '/api/slack/new') { res.writeHead(302, { location: require('./apps/20307').newApp(HOME.name || 'Mench', hostOf(HOME) + '/api/slack'), 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }); return res.end(); }      // the page at Slack where a team makes its own app, everything filled in
      if (url.startsWith('/api/msg/hook/')) {                                         // Meta checks the address of a WhatsApp number before it calls it: answered with what it sent, when it names the word kept for it
        const [token, part = ''] = url.slice('/api/msg/hook/'.length).split('/');
        let out = { status: 404, type: 'text/plain; charset=utf-8', body: '' };
        try { out = await messaging.hooked(token, part, 'GET', req.headers, '', Object.fromEntries(u.searchParams)); } catch (e) { console.error('[msg] a call was not taken: ' + quiet(e)); }
        res.writeHead(out.status, { 'content-type': out.type, 'cache-control': 'no-store' }); return res.end(out.body);
      }
      if (url === '/api/pms/client.json') { const about = await pms.clientDocument(); res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600' }); return res.end(JSON.stringify(about)); }      // who this site is, for a server that signs its members in to it (apps/5707023.signin.js)
      if (url === '/api/pms/oauth') {                                                 // the member is back from signing in at an app's maker (a mailbox at Google): the code is exchanged, and they are sent on to Connectors
        // the maker sends everyone back to this server's one address; whoever started on another site of this server is sent
        // on to it once, with what the maker gave, and finishes there, where they are signed in. Only to a site this server serves.
        const from = arg('via') ? '' : await pms.startedAt(arg('state')).catch(() => ''), here = cameAt(req);
        if (from && from !== here) {
          const host = from.replace(/^https?:\/\//, '').split(':')[0].replace(/^www\./, ''), ours = /^(localhost|127\.)/.test(host) || (await loadSites().catch(() => [])).some(x => hostsOf(x).includes(host));
          if (ours) { res.writeHead(302, { location: from + '/api/pms/oauth?' + new URLSearchParams({ ...(arg('code') ? { code: arg('code') } : {}), ...(arg('error') ? { error: arg('error') } : {}), ...(arg('iss') ? { iss: arg('iss') } : {}), state: arg('state'), via: '1' }).toString(), 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }); return res.end(); }
        }
        const back = await pms.oauthBack(site, me, { code: arg('code'), state: arg('state'), error: arg('error'), iss: arg('iss') }).catch(e => { console.error('[pms] ' + quiet(e)); return { ok: false, say: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment"), connection: '' }; });
        const plainly = h => String(h || '').replace(/[^A-Za-z0-9_]/g, '').slice(0, 80);
        res.writeHead(302, { location: await pathOf('apps') + '/@' + (plainly(back.app) || (await pathOf('PMSConnections')).slice(1)) + '?signed=' + plainly(back.connection), 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });      // to the page of the app it is to, where what came of it is said, and not in the address
        return res.end();
      }
      const [status, out] = await readAt(url === '/numbers.json' ? 'numbers' : url.slice(5), site, me, arg, req);      // (see READS)
      if (!out || !Buffer.isBuffer(out.file)) return json(res, status, out);
      res.writeHead(status, { 'content-type': out.type, 'content-disposition': 'attachment; filename="' + out.name + '"', 'content-length': out.file.length, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); return res.end(out.file);      // a read that gives a file: { file, type, name }
    }
    // a visitor who opens an app that is for members goes straight to the sign-in page, which brings them back here after
    if (!asset && pool && state.mench && req.method === 'GET' && !(/mench_session=/.test(req.headers.cookie || '') && await session.who(req, site).catch(() => null))) {
      const first = (url.split('/')[1] || '').toLowerCase(), g = first && !first.includes('.') ? await gates().catch(() => null) : null;
      if (g && g.pages.has(first)) { res.writeHead(302, { location: g.login + '?next=' + require('./apps/7763693.sharecard').plainly((u.pathname + u.search).replace(/%40/g, '@')), 'cache-control': 'no-store' }); return res.end(); }
    }
    let file = FILES[url] || path.join(WEB, path.normalize(url));
    if (!FILES[url] && !file.startsWith(WEB + path.sep) && file !== WEB) { res.writeHead(403); return res.end(); }
    // some of what a page is drawn with is no file as it lies: its code is its parts, joined (pageparts.js), what every page shares or one app's own; the stylesheet is in the colors of now.
    // A page that knows an app as it was before an update is told so, and loads itself anew (page/bring.js)
    const code = /^\/app(?:\.(\d{1,18}(?:\.browser)?))?\.js$/.exec(url), its = code && (code[1] ? pageparts.said().v[code[1]] : pageparts.shared()), styles = (/^\/app\.(\d{1,18})\.css$/.exec(url) || [])[1], dressed = file === SHEET ? sheet() : styles && pageparts.said().css.includes(styles) ? sheet(styles) : iconFiles.sheet(url);
    // what Mench says comes with it, so a menu is named from the first moment: to every page as /words.js, and what one app alone names with that app's code (toldNow)
    const told = (!asset || url === '/words.js' || (code && code[1])) && pool && state.mench ? await toldNow().catch(e => { console.error('[legend] ' + e.message); return null; }) : null, asked = u.searchParams.get('v') || '', say = its && told && (!asked || asked.includes('-')) ? told.own.get(code[1]) : null;      // (a page open since before an app was told anything asks for its code alone)
    const joined = its ? { v: its + (say ? '-' + say.v : ''), text: () => pageparts.sent(code[1], say && say.text) } : url === '/words.js' ? { v: told ? told.every.v : '', text: () => told ? told.every.text : Buffer.alloc(0) } : dressed ? { v: dressed.v, text: () => dressed.text } : null;
    if (its && code[1] && asked && asked.split('-')[0] !== its) { res.writeHead(409, { 'content-type': 'text/plain', 'cache-control': 'no-store' }); return res.end('Another version'); }
    const readIt = joined ? (f, done) => { let text = null, bad = null; try { text = joined.text(); } catch (x) { bad = x; console.error('[page] ' + x.message); } done(bad, text); } : fs.readFile;
    fs.stat(file, (err, stat) => {
      if ((code || styles || /^\/icons(\.more)?\.css$/.test(url)) && !joined) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end(Sx('SayNotFound', "Not found")); }
      if (!joined && (err || stat.isDirectory())) file = path.join(WEB, 'index.html');          // every other path is the app: /hashtag, /@handle, /login
      readIt(file, async (e, data) => {
        if (e) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end(Sx('SayNotFound', "Not found")); }
        const type = MIME[path.extname(file)] || 'application/octet-stream', html = type.startsWith('text/html'), wordy = /^(text\/|application\/(json|javascript)|image\/svg)/.test(type), worn = joined ? joined.v : file === ICONS ? iconsV() : BUILD;
        const head = { 'content-type': type, 'cache-control': html ? 'no-cache' : u.searchParams.get('v') === worn ? 'public, max-age=31536000, immutable' : u.searchParams.get('v') ? 'no-cache' : 'public, max-age=300', vary: 'Accept-Encoding',      // (while an update goes live, a page of the new one may be answered by the old: what it gets then is asked for again, and not kept)
          ...(html ? { 'x-powered-by': PLATFORM } : {}),
          // where a member answers an agent that asks to connect, the page is never drawn inside another page (the page itself refuses as well: the page's code, agentAsk)
          ...(html && u.searchParams.has('connect') ? { 'content-security-policy': "frame-ancestors 'none'", 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer' } : {}) };
        if (!html && wordy) {                                                         // the same bytes for everyone: compressed once, at the best quality (the words, which change more often, at the next), and kept
          const enc = /\bbr\b/.test(req.headers['accept-encoding'] || '') ? 'br' : /\bgzip\b/.test(req.headers['accept-encoding'] || '') ? 'gzip' : '', key = file + '|' + enc, of = worn + '|' + data.length, had = packed.get(key), [out, by] = had && had.of === of ? had.got : enc ? await squeeze({ headers: { 'accept-encoding': enc } }, data, url === '/words.js' ? 9 : 11) : [data, ''];
          packed.set(key, { of, got: [out, by] });
          if (by) head['content-encoding'] = by;      // (what is very short is sent as it is)
          head['content-length'] = out.length; head.etag = '"' + worn + '-' + data.length + '"';
          if (req.headers['if-none-match'] === head.etag) { res.writeHead(304, head); return res.end(); }
          res.writeHead(200, head); return res.end(out);
        }
        if (html) {                                                                   // the page itself: filled for this site, then compressed
          // the fonts and the size the reader chose, or the site's own, are in the page from its first moment
          const known = pool && state.mench && (/mench_session=/.test(req.headers.cookie || '') ? await session.who(req, site).then(me => ({ me }), () => null) : { me: null }), reader = known ? known.me : null;      // (null: it could not be asked)
          const worn$ = fontsOf.resolve(site.design, reader ? await fonts.pieces(reader.id).catch(() => null) : null), looks = fontsOf.head(worn$), font = worn$.body && worn$.body.href ? fontFiles.first(worn$.body.href) : fontFiles.first();
          // what a link to this page says where it is pasted (apps/7763693.sharecard.js). A member's own page needs none of it: the page names itself once it is drawn
          const says = pool && state.mench && !reader ? await linkSays(site, u, url).catch(e => { console.error('[link] what a link says was not read: ' + quiet(e)); return null; }) : null;
          const fillIn = { early: earlyOf(u, told, site), who: reader ? session.mark(req) : known ? 'nobody' : '', name: esc(site.name), title: esc(says && says.title !== site.name ? says.title + ' | ' + site.name : site.name), says: esc(says ? says.title : site.name), about: esc(says ? says.about : site.tagline || site.name), card: says ? sharecard.head(says, site, esc) : '',
            icon: esc(tabIcon(site)), touch: esc(isPicture(site.logo) ? sharecard.icon(site, 180) : homeIs.logo),
            site: JSON.stringify(await siteSaid(site)).replace(/</g, '\\u003c'), legend: told ? '<script src="/words.js?v=' + told.every.v + '"></script>\n' : '', mark: told ? told.of.mark : '', v: iconsV(), sheet: sheet().v, bg: colors.of('bg'), bgdark: colors.of('bg', true), font: font ? '<link rel="preload" href="' + esc(font) + '" as="font" type="font/woff2" crossorigin>\n' : '', kit: iconFiles.tag(), design: looks, pulse: beat.v, code: pageparts.shared(), parts: told ? told.parts : JSON.stringify(pageparts.said()), first: codeOf(u, told, site), law: pool && state.mench ? await homePage.law(site).catch(e => { console.error('[home] the links to the policy and the terms were not read: ' + quiet(e)); return ''; }) : '', home: esc(Sx('SayHome', "Home")), menu: esc(Sx('SayMainMenu', "Main menu")) };
          let page$ = data.toString('utf8').replace(/\{\{([a-z]+)\}\}/g, (all, key) => key in fillIn ? fillIn[key] : all);
          if (pool && state.mench && decodeURIComponent(u.pathname).toLowerCase() === String(await pathOf('AllModels').catch(() => '')).toLowerCase()) page$ = await allModelsPage(page$, site).catch(e => { console.error('[models] the index page was not filled: ' + quiet(e)); return page$; });
          if (says && says.body) page$ = page$.replace('</head>', () => says.head + '</head>').replace('<main id="main"></main>', () => '<main id="main">' + says.body + '</main>');
          if (pool && state.mench && u.pathname === '/' && site.homeKind === 'genie') page$ = await genieHome.filled(page$, site).catch(e => { console.error('[home] what Genie does was not sent with the page: ' + quiet(e)); return page$; });
          const [out, enc] = await squeeze(req, Buffer.from(page$), 5);
          if (enc) head['content-encoding'] = enc;
          head['content-length'] = out.length; res.writeHead(200, head); return res.end(out);
        }
        res.writeHead(200, head); res.end(data);                                      // a picture or a font: its bytes as they are
      });
    });
  } catch (e) {
    if (e instanceof pub.Say) { const asker = rights.isNo(e.message) ? readerNow() : null; return json(res, e.status || (e instanceof pub.Refuse ? 403 : 400), { ok: false, error: e.message, lacks: asker ? await yeses.lacking(asker).catch(() => undefined) : undefined }); }      // what is told in place of an answer; and, where somebody lacks a superpower for it, which one, to ask for it
    if (e.status) return json(res, e.status, { ok: false, error: e.say });
    if (e instanceof URIError || e.code === '22021' || e.code === 'ERR_INVALID_URL') return json(res, 400, { error: Sx('SayThatAddressIsNotReadable', "That address is not readable") });       // a broken % in the address, or a byte the database cannot hold
    if (e.code === '57014' || /^timeout exceeded when trying to connect/.test(e.message)) return json(res, 503, { error: Sx('SayThatTookTooLongToReadNarrowItDownAndTryAgain0kfa', "That took too long to read. Narrow it down and try again") });      // the database stopped a page's question after thirty seconds, or a read of Mench itself after five
    console.error(String(req.url).split('?')[0], e.message);
    json(res, 500, req.method === 'POST' ? { ok: false, error: Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment") } : { error: Sx('SaySomethingWentWrongOnTheServer', "Something went wrong on the server") });
  }
};
// The passkey of a member's vault belongs to the address vault.<this site> (apps/5840354.md): no page is ever shown there, since one that was could ask for it
const atVault = req => String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase().startsWith('vault.');
// Which connections what a request reads goes through (the pools, at the top): 'first' for what every page waits for, which is the page itself and what it asks before it draws anything, 'own' for what this server
// asks itself once it is started, 'page' for the rest. What changes something reads as work does
const BEFORE = new Set(['/api/me', '/api/pulse', '/api/legend', '/site.json', '/words.js']);
const laneOf = req => { if (req.method !== 'GET' && req.method !== 'HEAD') return ''; const path = String(req.url || '').split('?')[0];
  return state.warm && healthPass.has(String(req.headers['x-mench-health'] || '')) ? 'own' : BEFORE.has(path) || !/^\/api\/|\.[a-z0-9]{2,11}$/i.test(path) ? 'first' : 'page'; };
const answer = (req, res) => atVault(req) ? void res.writeHead(404).end() : reading.run(laneOf(req), () => req.method === 'GET' ? kept.page(() => serve(req, res)) : serve(req, res));
// Its port is opened once, and last: when the start is done and what everybody asks for is in memory (warmUp), when a start could not be
// done (it says so, and is tried again), or after three quarters of a minute whatever happened
let doors = null;
function openDoors() { if (!doors) doors = http.createServer(answer).listen(PORT, () => console.log('Mench is listening on port ' + PORT + (pool ? ', database connected' : ', no database'))); }
if (pool) { setTimeout(openDoors, DOORS_BY); start().finally(openDoors); } else openDoors();
