// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). A connector with no program of its own: how its app is asked, and which of the app's names fills which field here,
// is said by an intent on Mench. What Mench is, in full: https://mench.com/about
'use strict';
/* An intent that references @ConnectorSpeaksTo, with an app on the same line, says how that app is asked. Each line of it that opens with an entity under @HowAConnectorWorks is a part of that,
   and the lines under a list belong to it:

     @ConnectorSpeaksTo @OwnerRez             the app: one that stands in Connectors
     @ConnectorSaidAt https://developers.x.com/reference      the page of its maker that says how it is asked: what proves whose address the next line is (3900164.proof.js)
     @ConnectorAddress https://api.x.com/v2   where everything is asked. The paths below begin with / and stand behind it. An app that gives each account an address of its own is asked at that:
                                              https://{{@PMSDomain}}.x.com/api, or https://{{@PMSDomain}} where the whole of it is theirs
     @ConnectorHeader X-Version: 2027-01-01   something every request says that is no secret. A line for each
     @ConnectorKey Authorization: Bearer {{@PMSAPIKey}}      how a key is sent: a header, or behind every path, ?api_key={{@PMSAPIKey}}. What stands in double braces is what whoever connects typed in that
                                              field. Basic {{@PMSUsername}}:{{@PMSPassword}} is written in the letters that header takes. A line for each, where there are several
     @ConnectorToken /oauth/token?grant_type=client_credentials&client_id={{@ClientID}}&client_secret={{@ClientSecret}}      where these are sent as a form to be given a token, which is sent from then on: as
                                              Authorization: Bearer, or as a line of @ConnectorKey with {{token}} in it says. JSON before the path sends them as JSON. Any other line of @ConnectorKey goes
                                              with the asking for a token
     @ConnectorSignIn https://x.com/authorize?scope=read      an app that is signed in to at its maker: the page a member is sent to. The code they come back with is taken to @ConnectorToken
     @ConnectorKeyBegins @PMSAPIKey sk_live_, sk_test_      what a key of this app begins with, where every one does: anything else is told apart before it is sent anywhere
     @ConnectorQuestion @ClientID User name: the email you sign in with      how a question is worded for this app: what it calls that, a colon, and where it is found
     @ConnectorTry /me                        what is asked to see whether a key works. The id and the name under it are the account's, and so are the fields under it. An account whose number was typed says so:
                                              @ConnectorRowID {{@PMSAccountID}}
     @ConnectorAMinute 60                     how many requests a minute it is asked at most
     @ConnectorList @Listings /properties?limit=100&offset={{from}}      what it lists, and which kind of ours each row is. {{from}}: how many rows were read before ({{from+1}} where its first row is 1); {{page}}: which page, from 1 ({{page-1}} where its first is 0); {{next}}: what
                                              the last answer said of the next page; {{values}}: what the listings here hold in the field of @ConnectorFinds, as many at a time as an address holds; {{today}}, {{today-30}},
                                              {{today+90}}: a day, as 2027-01-31, or as {{today-30:time}}, {{today-30:seconds}} and {{today-30:ms}} say it. What whoever connects typed can stand in a path too
     @ConnectorAsks { "size": 100, "start": "{{next?}}" }      what is sent with the question above it, as JSON: it is then asked with POST. Only a search, or a query of GraphQL
     @ConnectorEach /teams data id            for a list that is asked for one thing at a time: what is asked first, where its rows are (- where the answer is the rows), and what of each goes in {{each}} (- where each is
                                              nothing but that, as in a list of bare numbers). Or @ConnectorEach @AppBoards: the ids of a list above it. A number at the end: the first so many of them, and no more. Two such
                                              lines go one inside the other: {{each1}}, {{each2}}
     @ConnectorRows items                     where in the answer the rows are. Without it, the answer is the rows. A dot where the answer is one thing and no list, and items. where that one thing lies there
     @ConnectorRowID id                       what tells one row from another, and
     @ConnectorRowName name                   what it is called
     @ConnectorRowOf pms, id                  for an app that prices the listings of a booking system: what it calls that system, and the number the listing has there. Nothing new is made of such a row: it is
                                              written on the listing a connection to that system brought in
     @ConnectorNext next_page_url             where the answer says the next page: an address, or what goes in {{next}}. Link: in the header of that name
     @ConnectorEvery 60                       how many minutes lie between two readings
     @ConnectorFinds @PMSLicenseNumber number      for an app that has no listings of its own: a row is said of each listing that holds this in that field
     @ConnectorWhere @PMSCity Vancouver       and of these alone: the listings that hold this there
     @ConnectorUnknown @CityLicenseState Not on the list      what is said, in which field, of a listing it was asked about and has no row for
     @PMSCity address.city                    a field of ours, and what they call it. Several names with a comma between them are tried one after another, the first that says anything is taken. not 0 among
                                              them: a 0 says nothing. total/100: a hundredth of it, and stars/0.5 twice as much. first + last: both, and total - tax: what is left of it. custom.*: everything plain that lies in there, a line for each. stays.0.guests: a number is a place in a list,
                                              and -1 the last one there
     @ConnectorMeans not_suspended: Yes, suspended: No      of the field above it: a word of theirs, and what it is here. Any other word stands as it is
     @Listings property_id                    a kind of ours: the id of the listing a booking is of
     @ConnectorLookUp /invoices?status={{status?}} The invoices, in this state. status: draft, open or paid      what an AI model can look up there, in words for it. A ? says it may be left out
     @ConnectorStep Open Settings, then API   what whoever connects does to have a key, a line for each step

   All of these only read. The lines that say what an app can be told to do, how the messages of a conversation and the nights of a home are read, and how the app tells of something by itself are in 3900164.does.js. An address somebody wrote is asked as outbound.js asks one: https, a public host, no redirect followed. A key goes to the host of
   @ConnectorAddress (and of @ConnectorToken and @ConnectorSignIn) and to no other, whatever an answer says.

   Whose word counts: an intent whose maker and whose last writer may approve connectors (@MayApproveConnectors), or are the site itself. Nobody else says where a key is sent. Where a host changes,
   whoever gave a key before is asked for it again before it goes there (3900164.js, clientOf).

   What comes out is an adapter like those written by hand (3900164.js says what one is), so everything else goes on as with those. Where an app takes more than reading (a
   price that is changed, 3904545.js), its program is made on that adapter (`on`) and asks through it, so where it is asked, how its key is sent and what fills which field are said here alone. A program
   that stands by itself is asked as it is written, and a description of its app says nothing. */
const crypto = require('crypto');
const mench = require('../interactions'), Mench = require('../engine/mench.js'), born = require('../born'), lanes = require('./3900164.lanes'), outbound = require('../outbound'), M = require('./3900164.pmsmodel');
const Sx = require('../say');
const { PmsError } = require('./43017'), { INCLUDE, INTENT } = require('../ids'), { means, come } = require('../theirwords'), { made } = require('../memory'), { LINE } = require('../onebyone'), Does = require('./3900164.does');
const N = Number, LETTERS = 4000, ANSWER = 32 * 1024 * 1024;      // how long a key may be: some are a whole text of their own (a JWT). And how large an answer
const MOST = require('../numbers')({ pages: 'PagesOfADescribedList', values: 'ValuesAskedForAtOnce', each: 'ThingsAListIsAskedForOneAtATime', rows: 'RowsOfADescribedList', every: 'MinutesBetweenReadingsOfAList', minute: 'RequestsAMinuteToADescribedApp' });
const PARTS = { connectorspeaksto: 'app', connectorsaidat: 'page', connectoraddress: 'address', connectorheader: 'header', connectorkey: 'key', connectortoken: 'token', connectorsignin: 'signin', connectorkeybegins: 'begins', connectorquestion: 'question', connectortry: 'tries', connectorasks: 'asks', connectoreach: 'each', connectoraminute: 'minute', connectorlist: 'list', connectorrows: 'rows', connectorrowid: 'id',
  connectorrowname: 'name', connectorrowof: 'of', connectornext: 'next', connectorevery: 'every', connectorfinds: 'finds', connectorwhere: 'where', connectorunknown: 'unknown', connectormeans: 'means', connectorlookup: 'lookup', connectorstep: 'step' };      // what a line says, by the handle its first entity was born with

/* ---------- pure ---------- */
// what lies at a path: through a list, of each thing in it; and at *, everything plain that lies there, a line for each
const plain = v => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : '');
const inside = (v, path) => path.reduce((at, k) => (at === null || at === undefined ? undefined : k === '*' ? (typeof at !== 'object' ? undefined : Object.entries(at).map(([name, x]) => [name, Array.isArray(x) ? x.map(plain).filter(Boolean).join(', ') : plain(x)]).filter(x => x[1]).map(x => x.join(': ')).join('\n') || undefined)
  : Array.isArray(at) && /^-\d+$/.test(k) ? at[at.length + N(k)] : Array.isArray(at) && !/^\d+$/.test(k) ? at.map(x => (x && typeof x === 'object' ? x[k] : undefined)).filter(x => x !== undefined && x !== null) : at[k]), v);
// ...and of several names taken together, one word after another
const joined = (v, n) => { if (!n.and) return inside(v, n); const own = word(inside(v, n)); return own && [own, ...n.and.filter(p => !p.less).map(p => word(inside(v, p)))].filter(Boolean).join(' '); };
const first = (v, names) => { for (const n of names || []) { const x = joined(v, n); if (x !== undefined && x !== null && x !== '' && !(Array.isArray(x) && !x.length)) return x; } return undefined; };
const NOT = /^not\s+/i, parts = s => String(s || '').split(',').map(n => n.trim()).filter(Boolean), notIn = s => parts(s).filter(n => NOT.test(n)).map(n => n.replace(NOT, ''));
const pathOf = n => { const [own, ...more] = n.split(/\s+(?=[+-]\s+\S)/); if (more.length) return Object.assign(pathOf(own), { and: more.map(x => Object.assign(pathOf(x.slice(1).trim()), { less: x[0] === '-' })) });
  const [, name, by] = /^(.*?)\s*(?:\/\s*(\d+(?:\.\d+)?))?$/.exec(n), path = name.split('.'); return by > 0 ? Object.assign(path, { by: N(by) }) : path; }, pathSaid = p => p.join('.') + (p.by ? '/' + p.by : '') + (p.and || []).map(x => (x.less ? ' - ' : ' + ') + pathSaid(x)).join(''), namesIn = s => parts(s).filter(n => !NOT.test(n)).map(pathOf);
const word = v => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '');
const time = v => { const s = typeof v === 'string' ? v.trim() : '', t = typeof v === 'number' ? (v < 1e11 ? v * 1000 : v) : Date.parse(/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(s) ? s.replace(' ', 'T') + 'Z' : s); return Number.isFinite(t) ? new Date(t).toISOString() : undefined; };      // (one that names no zone is the world's)
// what a field takes, by the type of its data: undefined where the app says nothing that can be it
const AS = {
  text: v => (Array.isArray(v) ? v.map(x => word(x && typeof x === 'object' ? x.name || x.title || x.label || x.value : x)).filter(Boolean).join(', ') : typeof v === 'boolean' || v === 'true' || v === 'false' ? (String(v) === 'true' ? 'Yes' : 'No') : typeof v === 'string' ? v.trim().slice(0, 4000) : word(v)) || undefined,
  phone: v => word(v) || undefined, email: v => word(v) || undefined,
  url: v => (/^https?:\/\/\S+$/i.test(word(v)) ? word(v) : undefined), decimal: v => { const n = typeof v === 'string' && v.trim() ? N(v.replace(/[,\s$%]/g, '')) : v; return typeof n === 'number' && Number.isFinite(n) ? n : undefined; },
  time, date: v => (/^\d{4}-\d\d-\d\d/.exec(String(v)) || [String(time(v) || '').slice(0, 10) || undefined])[0]
};
const holder = v => String(AS.text(v) || '').replace(/^\(([^()]*)\)$/, '$1') || undefined;      // a person's name: a city writes one in brackets
const currency = v => (/^[a-z]{3}$/i.test(word(v)) ? word(v).toUpperCase() : undefined);      // by its three letters
// where code is kept, by its owner and its name: never the whole address, which may carry a token
const repository = v => { const m = /^(?:https?:\/\/|ssh:\/\/|git@)?(?:[^/@\s]+@)?(?:github\.com|gitlab\.com|bitbucket\.org)[/:]([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/i.exec(word(v)); return m ? m[1] + '/' + m[2] : undefined; };
const hour = v => (/^(?:\d|1\d|2[0-3])$/.test(word(v)) ? word(v).padStart(2, '0') + ':00' : AS.text(v));      // a time of the day that is said as nothing but its hour
const OF = { CheckInTime: hour, CheckOutTime: hour, PlannedArrival: hour, PlannedDeparture: hour, Currency: currency, AccountCurrency: currency, CityLicenseHolder: holder, Repository: repository };      // the fields that take a value in a way of their own
const several = v => (Array.isArray(v) ? v : [v]).map(x => word(x && typeof x === 'object' ? x.name || x.title || x.label : x)).filter(Boolean);
const kindOf = b => Object.keys(M.KINDS).find(k => k.toLowerCase() === b) || '';
const bare = v => String(v ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');      // a number as two places write it: "25-123456" and "25 123456" are one

const does = Does({ first: (...a) => first(...a), inside: (...a) => inside(...a), namesIn: s => namesIn(s), parts: s => parts(s), word: v => word(v), AS, kindOf: b => kindOf(b), record: (...a) => record(...a), bodyOf: (...a) => bodyOf(...a), addressOf: (...a) => addressOf(...a), fill: (...a) => fill(...a) });      // the lines that change something at the app, and those of what it tells by itself

/** What an intent says of a connector. `who`: a name in it, as it is typed or by its number → { id, born }, or null. Gives { app, pages, address, headers, keys, token, json, signin, begins, questions, tries, lists, lookups, changes, calls, acts: whether it has a line of 3900164.does.js, steps, needs: [the
    fields asked for, by birth], wrong: [what in it cannot be meant, a line for each] }
    @param {any} body @param {(name: string) => { id: number, born: string } | null | undefined} who */
function read(body, who) {
  const out = { app: 0, pages: [], address: '', headers: [], key: '', keys: [], token: '', json: false, signin: '', begins: {}, questions: {}, tries: null, minute: 0, lists: [], lookups: [], changes: [], calls: null, acts: false, steps: [], needs: [], wrong: [] }; let at = /** @type {any} */ (null), asked = /** @type {any} */ (null), list = /** @type {any} */ (null);      // asked: the question whose body a line may say; list: the list a line stands under
  const no = (ln, why) => out.wrong.push('"' + String(ln.raw).trim().slice(0, 80) + '": ' + why);
  for (const ln of Mench.tokenize(String(body || ''))) {
    const lead = ln.segs.find(s => s.ref || (s.text || '').trim()); if (!lead || !lead.ref || lead.sign !== '@' || lead.prefix) continue;
    const u = who(lead.name), part = u ? PARTS[u.born] || Does.PARTS[u.born] : ''; let rest = ''; const named = [];
    for (const s of ln.segs.slice(ln.segs.indexOf(lead) + 1)) {
      if (!s.ref) { rest += s.text; continue; }
      const x = who(s.name); if (/\{$/.test(rest)) { if (!x) no(ln, Sx('SayMenchHoldsNoEntityOfThatName55xj', "{Mench} holds no {entity} of that name: {}", s.sign + s.name)); const ours = x && Does.wordOf(kindOf(x.born)); rest += ours || (x ? x.born : s.name); if (x && !ours && !out.needs.includes(x.born)) out.needs.push(x.born); }
      else if (x && !rest.replace(/[\s,]/g, '')) named.push(x); else rest += s.sign + s.name;
    }
    rest = rest.replace(/^[\s,]+/, '').trim();
    if (!u) { if (rest) no(ln, Sx('SayMenchHoldsNoEntityOfThatName55xj', "{Mench} holds no {entity} of that name: {}", '@' + lead.name)); continue; }
    if (Does.PARTS[u.born]) { out.acts = true; const s = { out, list, at, asked }, why = does.take(s, part, named, rest); ({ at, asked } = s); if (['change', 'calls', 'callsend', 'signed', 'secret', 'call'].includes(part)) list = null; if (why) no(ln, why); continue; }
    if (part === 'app') { out.app = named.length ? named[0].id : 0; continue; }
    if (part === 'page') { if (/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[^\s<>"]*)?$/i.test(rest) && rest.length <= 400) out.pages.push(rest); else no(ln, Sx('SayAnAddressBeginsWithHttpsAndAPublicHost8nly', "an address begins with https:// and a public host")); continue; }
    if (part === 'address') { out.address = place(rest); if (!out.address) no(ln, Sx('SayAnAddressBeginsWithHttpsAndAPublicHost8nly', "an address begins with https:// and a public host")); continue; }
    if (part === 'header') { const [, name, says] = /^([A-Za-z][A-Za-z0-9-]*)\s*:\s*(\S.*)$/.exec(rest) || []; if (name && !/\{\{/.test(says) && !NOHEADER.has(name.toLowerCase())) out.headers.push([name.toLowerCase(), says]); else no(ln, Sx('SayAHeaderIsItsNameAColonAndWhatItSaysAndHoldsN1gqh', "a header is its name, a colon and what it says, and holds no key")); continue; }
    if (part === 'key') { out.keys.push(rest); continue; }
    if (part === 'token') { out.json = /^json\s/i.test(rest); out.token = rest.replace(/^json\s+/i, ''); continue; }
    if (part === 'signin') { out.signin = rest; continue; }
    if (part === 'begins') { if (named.length && parts(rest).length) out.begins[named[0].born] = parts(rest); else no(ln, Sx('SayItNamesOneOfTheFieldsAKeyIsTypedInAndWhatAKe30xk', "it names one of the fields a key is typed in, and what a key begins with")); continue; }
    if (part === 'question') { const [, name, where] = /^([^:]{2,60}?)\s*(?::\s*([\s\S]*))?$/.exec(rest) || []; if (named.length && name) out.questions[named[0].born] = { name, about: String(where || '').slice(0, 240) }; else no(ln, Sx('SayAQuestionIsOneOfTheFieldsAKeyIsTypedInAndWha57sw', "a question is one of the fields a key is typed in, and what the {app} calls that")); continue; }
    if (part === 'step') { if (rest) out.steps.push(rest); continue; }
    if (part === 'minute') { out.minute = Math.max(0, N(rest) || 0); continue; }
    if (part === 'tries' || part === 'lookup') list = null;
    if (part === 'tries') { at = asked = out.tries = { path: rest, fields: [], ties: [] }; continue; }
    if (part === 'lookup') { const [, path, does] = /^(\S+)\s*([\s\S]*)$/.exec(rest) || ['', '', '']; at = null; out.lookups.push(asked = { path, does }); continue; }
    if (part === 'list') { out.lists.push(list = at = asked = { kind: named.length ? kindOf(named[0].born) : '', path: rest, fields: [], ties: [], every: 0, finds: null }); if (!at.kind || !listed(at.kind)) no(ln, Sx('SayAListSaysAfterItsNameWhichKindOfOursItsRowsA7ed5', "a list says after its name which kind of ours its rows are, such as {Listings} or {Guests}")); continue; }
    if (part === 'asks') { if (!asked) no(ln, Sx('SayThisBelongsUnderWhatIsAsked5f74', "this belongs under what is asked")); else if (!(asked.method && /^form\s+\S/i.test(rest)) && bodyOf(rest) === undefined) no(ln, Sx('SayWhatIsSentWithItIsWrittenAsJSON1kks', "what is sent with it is written as JSON")); else asked.body = rest; continue; }
    const key = part ? '' : M.keyBorn(u.born), kind = part || key ? '' : kindOf(u.born);
    if (!part && !key && !kind) { if (rest) no(ln, Sx('SayThisIsNoPartOfAConnectorNoFieldAndNoKind53vu', "this is no part of {a connector}, no field and no kind")); continue; }
    if (!at) { no(ln, Sx('SayThisBelongsUnderAList430e', "this belongs under a list")); continue; }
    if (part === 'each') { const [path, rows, id, many] = rest.split(/\s+/), most = Math.floor(N(named.length ? path : many)) || 0; (at.each = at.each || []).push({ ...(named.length ? { kind: kindOf(named[0].born) } : { path, rows: rows && id && rows !== '-' ? namesIn(rows) : null, id: namesIn(id || rows || '') }), ...(most > 0 ? { most } : {}) }); continue; }
    if ((part === 'means' || key || kind) && !at.fields) { no(ln, Sx('SayThisBelongsUnderTheListAboveHowItsMessagesAr8fzj', "this belongs under the list, above how its {messages} are asked for")); continue; }
    if (part === 'means') { const f = at.fields[at.fields.length - 1], said = Object.fromEntries(rest.split(',').map(x => /^\s*(.+?)\s*:\s*(.+?)\s*$/.exec(x)).filter(Boolean).map(m => [m[1], m[2]])); if (f && Object.keys(said).length) f.means = { ...f.means, ...said }; else no(ln, Sx('SayAWordOfTheirsStandsUnderAFieldWithAColonAndW5jm5', "a word of theirs stands under a field, with a colon and what it is here behind it")); continue; }
    if (part === 'every') at.every = Math.max(0, Math.round(N(rest)) || 0); else if (part === 'finds') at.finds = { fields: named.map(x => M.keyBorn(x.born)).filter(Boolean), names: namesIn(rest) };
    else if (part === 'where' || part === 'unknown') { const field = named.length ? M.keyBorn(named[0].born) : ''; if (field && rest) at[part] = { field, says: rest }; else no(ln, Sx('SayItNamesOneOfOurFieldsAndWhatStandsThere64j1', "it names one of our fields, and what stands there")); }
    else if (part) at[part] = namesIn(rest); else if (!rest) no(ln, Sx('SayWhatTheAppCallsItIsMissing5ufk', "what the {app} calls it is missing")); else if (key) at.fields && at.fields.push({ key, names: namesIn(rest), ...(notIn(rest).length ? { not: notIn(rest) } : {}) }); else at.ties && at.ties.push({ kind, names: namesIn(rest) });
  }
  out.key = out.keys[0] || '';
  const lacks = (yes, why) => { if (!yes) out.wrong.push(why); }, begins = p => /^\//.test(p) && !/\/\.\.?(\/|$|\?)/.test(p), says = p => Sx('SayAPathBeginsWith633y', "a path begins with /: {}", p || '-'), asks = [out.tries, ...out.lists, ...out.lists.map(l => l.messages), ...out.lookups].filter(Boolean);
  lacks(out.app, Sx('SayItDoesNotSayWhichAppItSpeaksTo26lo', "it does not say which {app} it speaks to")); lacks(out.address, Sx('SayItDoesNotSayAtWhichAddress1lta', "it does not say at which address"));
  lacks(out.lists.length || out.lookups.length || out.changes.length, Sx('SayItNeitherListsAnythingNorLetsAnythingBeLooke50lp', "it neither lists anything nor lets anything be looked up"));
  for (const x of asks) lacks(begins(x.path), says(x.path));
  // a name in a path that nothing here stands for: it would be sent empty
  const strange = (text, may = []) => [...String(text).matchAll(/\{\{([^{}]*)\}\}/g)].map(m => m[1].trim().toLowerCase().replace(/\?$/, '')).filter(n => ('{{' + n + '}}').replace(DAY, '') && !out.needs.includes(n) && !may.some(x => new RegExp('^' + x + '$').test(n)));
  for (const [x, may] of [...out.lists.map(l => [l, ['(from|page)([+-]\\d{1,3})?', 'next', 'values', 'each[12]?', ...(l.shut ? ['first', 'last'] : [])]]), ...(out.tries ? [[out.tries, []]] : [])]) for (const n of strange(x.path + (x.body || ''), may)) lacks(false, Sx('SayNothingStandsForIn3pdd', "nothing stands for {} in: {}", '{{' + n + '}}', x.path));
  // (nothing is changed at an app by a description: what is sent with a question may only look for something)
  for (const x of asks) lacks(!x.body || onlyAsks(x.path, x.body), Sx('SayItOnlyReadsAndThisMayChangeSomethingThere59h5', "it only reads, and this may change something there: {}", x.path));
  for (const l of out.lists) { lacks(l.id || l.finds || l.shut || (l.of && l.of.length > 1), Sx('SayAListSaysWhatTellsOneRowFromAnother3rfs', "a list says what tells one row from another: {}", l.path)); lacks(!l.finds || (l.finds.fields.length && l.finds.names.length), Sx('SayItDoesNotSayInWhichOfOurFieldsARowIsFoundAga48e9', "it does not say in which of our fields a row is found again: {}", l.path)); lacks(l.fields.length || l.messages || l.words, Sx('SayAListSaysWhichOfOurFieldsItsRowsFill7u5y', "a list says which of our fields its rows fill: {}", l.path));
    for (const e of l.each || []) lacks(e.kind ? out.lists.slice(0, out.lists.indexOf(l)).some(x => x.kind === e.kind && x.id) : begins(e.path) && e.id.length, Sx('SayWhatIsAskedForOneAtATimeIsSaidByAPathOrByALi2ajq', "what is asked for one at a time is said by a path, or by a list above it: {}", l.path)); lacks((l.each || []).length < 3, Sx('SayWhatIsAskedForOneAtATimeIsSaidByAPathOrByALi2ajq', "what is asked for one at a time is said by a path, or by a list above it: {}", l.path)); }
  does.wrong(out, lacks); lacks(!out.token || /^(\/|https:\/\/)/.test(out.token), says(out.token)); for (const k of out.keys) lacks(/^(\?\S+=|[A-Za-z][A-Za-z0-9-]*:\s*\S)/.test(k), Sx('SayAKeyIsSentInAHeaderNameValueOrBehindThePathN7dp3', "a key is sent in a header, Name: value, or behind the path, ?name=value"));
  lacks(!out.signin || (/^https:\/\//.test(out.signin) && place(out.signin.split('?')[0]) && out.token && out.needs.includes('clientid')), Sx('SayAnAppThatIsSignedInToSaysItsPageWhereTheCode30i3', "{an app} that is signed in to says its page, where the code is taken, and the client ID it goes by"));
  lacks(!/^https:/.test(out.token) || place(out.token.split('?')[0]), Sx('SayAnAddressBeginsWithHttpsAndAPublicHost8nly', "an address begins with https:// and a public host"));
  return out;
}
const NOHEADER = new Set(['authorization', 'cookie', 'host', 'content-length', 'content-type', 'transfer-encoding', 'connection', 'proxy-authorization']);      // what a request says of itself, or says a key in
// what a described list may hold: something with fields of its own, be it an entity or an intent, what is said of a listing beside its own fields, or a task
const listed = kind => ['object', 'part'].includes(M.KINDS[kind].as) || !!M.KINDS[kind].either || !!M.KINDS[kind].task || ['Conversations', 'GuestReviews'].includes(kind);
/* An address, as it is kept. One with a name in braces is of whoever connects: its host is the whole of what they typed, or begins with it, and what is not theirs of it is looked at as any other. '' where it is none */
const OWN = /\{\{([a-z0-9_]+)\}\}/gi;
function place(text) {
  const s = String(text || '').trim().replace(/\/+$/, ''); if (!s.includes('{{')) return outbound.endpoint(s) || ''; if (!/^https:\/\//i.test(s)) return '';
  const [host, ...way] = s.slice(8).split('/'), whole = !host.replace(OWN, ''); if (host.includes('{{') && !whole && !/^[a-z0-9-]*\{\{[a-z0-9_]+\}\}[a-z0-9-]*(\.[a-z0-9-]+){2,}$/i.test(host)) return '';
  return outbound.endpoint('https://' + (whole ? 'x0.com' : host.replace(OWN, 'x0')) + way.map(p => '/' + p.replace(OWN, 'x0')).join('')) ? s : '';
}
/** An address of a description for one connection: with what whoever connects typed of it. '' where that makes none @param {string} address @param {Record<string, any>} [creds] */
function placeOf(address, creds = {}) {
  if (!address.includes('{{')) return address;
  const [host, ...way] = address.slice(8).split('/'), tail = host.replace(/^[^{]*\{\{[^}]*\}\}[^.]*/, ''), whole = host.replace(OWN, '') === '';
  const typed = k => String(creds[k.toLowerCase()] ?? '').trim().replace(/^https?:\/\//i, '').replace(/[?#].*$/, '').replace(/\/+$/, '');      // (they may have pasted the whole of it)
  const at = host.replace(OWN, (m, k) => { const v = typed(k); if (whole) return v; const own = v.split('/')[0].toLowerCase(); return tail && own.endsWith(tail) ? own.slice(0, -tail.length) : own; });
  const made = 'https://' + at + way.map(p => '/' + p.replace(OWN, (m, k) => encodeURIComponent(String(creds[k.toLowerCase()] ?? '').trim()))).join('');
  return /\/\/|\/$/.test(made.slice(8)) || (!whole && !/^[a-z0-9-]+(\.[a-z0-9-]+)*$/.test(at)) ? '' : outbound.endpoint(made) || '';
}
/** The hosts a key goes to: that of its address, of where a token is given, and of where its member signs in. A star stands for what whoever connects types of one */
const hostsOf = d => [...new Set([d.address, d.token, d.signin].filter(a => /^https:/.test(a || '')).map(a => a.slice(8).split(/[/?#]/)[0].toLowerCase().replace(OWN, '*')))];
/** What stands in double braces, filled in. "{{values}}" in quotes puts each of them in quotes; a name with a ? may be missing, and what holds it goes with it */
const DAY = /\{\{today(?:([+-])(\d{1,4}))?(?::(time|seconds|ms))?\}\}/gi, dayOf = (at, sign, n, as = '') => { const t = (Math.floor(at / 864e5) + (sign === '-' ? -1 : 1) * (N(n) || 0)) * 864e5, day = new Date(t).toISOString(); return as === 'seconds' ? String(t / 1000) : as === 'ms' ? String(t) : as === 'time' ? day.slice(0, 19) + 'Z' : day.slice(0, 10); };      // a day so many before or after this one
// where an app counts otherwise: {{from+1}}, {{page-1}}
const COUNT = /\{\{(from|page)([+-]\d{1,3})\}\}/gi, counted = (k, by, vals) => N(vals[k.toLowerCase()]) + Number(by), COUNTS = /\{\{(?:from|page)(?:[+-]\d{1,3})?\??\}\}/i;
const fill = (s, vals) => String(s).replace(COUNT, (m, k, by) => String(counted(k, by, vals))).replace(DAY, (m, sign, n, as) => dayOf(vals[' now'] || Date.now(), sign, n, (as || '').toLowerCase())).replace(/"\{\{values\}\}"/g, () => (vals.values || []).map(v => '"' + String(v).replace(/["\\]/g, '') + '"').join(',')).replace(/\{\{([a-z0-9_]+)\??\}\}/gi, (m, k) => { const v = vals[k.toLowerCase()]; return v === undefined || v === null ? '' : Array.isArray(v) ? v.join(',') : String(v); });
/** An address from a path of a description, with what it is asked with. A part of the question that names something left out is left out whole */
function addressOf(base, path, vals = {}) {
  const [way, ask = ''] = String(path).split(/\?(.*)/s), lacks = p => [...p.matchAll(/\{\{([a-z0-9_]+)\?\}\}/gi)].some(([, k]) => [undefined, null, ''].includes(vals[k.toLowerCase()]));
  const parts = ask.split('&').filter(Boolean).filter(p => !lacks(p)).map(p => { const i = p.indexOf('='), k = i < 0 ? p : p.slice(0, i); return encodeURIComponent(k) + (i < 0 ? '' : '=' + encodeURIComponent(fill(p.slice(i + 1), vals))); });
  return base + way.split('/').map(p => (/\{\{/.test(p) ? encodeURIComponent(fill(p, vals)) : encodeURI(p))).join('/') + (parts.length ? '?' + parts.join('&') : '');
}
/** What is sent with a question, made of its line: a name that stands alone there is a number where it holds one, and what names something left out (a ? after it) goes with what it stands under. undefined where the
    line is no JSON @param {string} line @param {Record<string, any>} [vals] @returns {any} */
function bodyOf(line, vals = {}) {
  let made; try { made = JSON.parse(String(line).replace(/([:[,]\s*)\{\{([a-z0-9_:+-]+\??)\}\}(?=\s*[,}\]])/gi, '$1"{{=$2}}"')); } catch (e) { return undefined; }
  const GONE = {}, walk = v => {
    if (typeof v === 'string') { const [, on] = /^\{\{=?([a-z0-9_]+):true\}\}$/i.exec(v) || []; if (on) return !['', '0', 'false', 'no'].includes(String(vals[on.toLowerCase()] ?? '').toLowerCase()); const day = v.replace('{{=', '{{'); if (day.replace(DAY, '') === '' && day) { const x = fill(day, vals); return day !== v && /^\d+$/.test(x) ? N(x) : x; } const [, plain$, k$, by] = /^\{\{(=?)(from|page)([+-]\d{1,3})\}\}$/i.exec(v) || []; if (k$) return plain$ ? counted(k$, by, vals) : String(counted(k$, by, vals)); const [, bare, k, may] = /^\{\{(=?)([a-z0-9_]+)(\??)\}\}$/i.exec(v) || []; if (!k) return fill(v, vals); const x = vals[k.toLowerCase()]; if (x === undefined || x === null || x === '') return may ? GONE : bare ? null : ''; return bare && /^-?\d+(\.\d+)?$/.test(String(x)) ? N(x) : Array.isArray(x) ? x.map(String) : String(x); }
    if (Array.isArray(v)) return v.map(walk).filter(x => x !== GONE); if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]).filter(([, x]) => x !== GONE)); return v; };
  return made && typeof made === 'object' ? walk(made) : undefined;
}
/** Whether what is sent with a question only looks for something: a query of GraphQL, or a question to an address that says it is one (theirwords.js) @param {string} path @param {string} line */
function onlyAsks(path, line) {
  const b = bodyOf(line); if (b && typeof b.query === 'string' && b.query.includes('{')) return /^\s*(query\b|\{)/.test(b.query) && !/\b(mutation|subscription)\b/.test(b.query);
  return String(path).split('?')[0].split('/').slice(-2).some(p => means('looks', p.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_.:]+/g, ' ')));
}
/** What each request carries: { headers, ask: what goes behind every path }. creds: what was typed, by field; token: what the app gave for it; `first`: it is the asking for that token */
function sentWith(d, creds, token, first = false) {
  const lines = d.keys && d.keys.length ? d.keys : d.key ? [d.key] : [], holds = k => /\{\{token\}\}/i.test(k), vals = { ...creds, token }, headers = Object.fromEntries(d.headers || []), asks = [];
  if (d.token && !first && !lines.some(holds)) headers.authorization = 'Bearer ' + token;
  for (const k of !d.token ? lines : first ? lines.filter(x => !holds(x)) : lines.filter(x => holds(x) || !/^authorization\s*:/i.test(x))) {
    if (k[0] === '?') { asks.push(...k.slice(1).split('&').map(p => { const i = p.indexOf('='); return encodeURIComponent(p.slice(0, i)) + '=' + encodeURIComponent(fill(p.slice(i + 1), vals)); })); continue; }
    const i = k.indexOf(':'), says = k.slice(i + 1).trim(), basic = /^Basic\s+(.*:.*)$/i.exec(says); headers[k.slice(0, i).trim().toLowerCase()] = basic ? 'Basic ' + Buffer.from(fill(basic[1], vals)).toString('base64') : fill(says, vals);
  }
  return { headers, ask: asks.join('&') };
}
// where in an answer a token stands: the first word under a name that says it is one
const TOKENS = ['access_token', 'accesstoken', 'token', 'id_token', 'jwt', 'auth_token', 'authtoken', 'api_token', 'bearer', 'session_id', 'sessionid', 'session_token'];
const tokenIn = (v, deep = 0) => { if (typeof v === 'string' && !deep) return v; if (!v || typeof v !== 'object' || deep > 3) return ''; for (const t of TOKENS) for (const [k, x] of Object.entries(v)) if (k.toLowerCase() === t && typeof x === 'string' && x) return x; for (const x of Object.values(v)) { const t = tokenIn(x, deep + 1); if (t) return t; } return ''; };
/** What an answer is made of, and nothing of what it says: the name of each thing in it and what sort of thing it is, for whoever writes a description @param {any} data @param {number} [most] */
function shapeOf(data, most = 160) {
  const out = new Map(), sort = v => (v === null || v === undefined ? 'nothing' : typeof v === 'number' ? 'a number' : typeof v === 'boolean' ? 'yes or no' : /^\d{4}-\d\d-\d\d/.test(v) ? 'a day or a time' : /^https?:\/\//.test(v) ? 'an address' : v === '' ? 'nothing' : /^-?\d+(\.\d+)?$/.test(v) ? 'a number, as text' : 'text');
  const key = k => (/^\d+$|^[0-9a-f-]{16,}$/i.test(k) || /[@\s]/.test(k) ? '(an id)' : String(k).slice(0, 60)), walk = (v, path, deep) => { if (out.size >= most || deep > 6) return; if (Array.isArray(v)) { if (!v.length) { if (!out.has(path)) out.set(path || 'the answer', 'an empty list'); return; } if (!path) out.set('the answer', 'a list'); for (const x of v.slice(0, 5)) walk(x, path + '[]', deep + 1); return; }
    if (v && typeof v === 'object') { for (const [k, x] of Object.entries(v).slice(0, 80)) walk(x, path ? path + '.' + key(k) : key(k), deep + 1); return; } if (!out.has(path) || out.get(path) === 'nothing') out.set(path || 'the answer', sort(v)); };
  walk(data, '', 0); return [...out].map(([path, what]) => path + ': ' + what);
}
/** What the lines of fields under a question find in one row: { fields, options }, by the keys the model calls them (3900164.pmsmodel.js) */
function valuesOf(lines, raw) {
  const fields = {}, options = {}, says = v => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length);
  // of several names taken together, where the field is a number: what they come to. Without the first there is none
  const number = n => { const x = AS.decimal(inside(raw, n)); return x === undefined ? undefined : n.by ? x / n.by : x; }, whole = (n, sum) => { const own = n.and && sum ? number(n) : undefined; return !n.and || !sum ? joined(raw, n) : own === undefined ? undefined : Math.round(n.and.reduce((t, p) => t + (p.less ? -1 : 1) * (number(p) || 0), own) * 1e6) / 1e6; };
  for (const { key, names, not = [], means: said = null } of lines) {
    const f = M.fieldOf.get(key) || {}, c = M.choiceOf.get(key), to = c ? several : OF[key] || AS[f.type] || AS.text, into = c ? options : fields; into[key] = c ? [] : undefined;
    for (const n of names) { const all = whole(n, !c && f.type === 'decimal'), own = Array.isArray(all) && f.several && f.by === LINE ? all.map(AS.text).filter(Boolean).join('\n') : all, x = said && Object.hasOwn(said, String(own)) ? said[String(own)] : own, v = x === undefined || x === null || x === '' ? undefined : n.by && !n.and ? (y => (y === undefined ? undefined : to(y / n.by)))(AS.decimal(x)) : to(x); if (says(v) && !not.includes(String(v))) { into[key] = v; break; } }
  }
  return { fields, options };
}
/** A row of a list as a record of ours. `at`: the listing it is said of, where the app has none of its own */
function record(l, raw, at = null) {
  const { fields, options } = valuesOf(l.fields, raw), links = {}, k = M.KINDS[l.kind] || {};
  for (const t of l.ties) links[t.kind] = t.names.flatMap(n => { const v = inside(raw, n); return (Array.isArray(v) ? v : [v]).map(x => word(x && typeof x === 'object' ? x.id : x)); }).filter(Boolean);
  if (l.of && !at) { at = { pms: word(inside(raw, l.of[0])), id: String(inside(raw, l.of[1]) ?? '').trim() }; if (!at.id || /\n/.test(at.id) || /\s/.test(at.pms)) return null; }      // (the number as it is given: a space in it counts)
  const id = at ? (at.pms || '-') + ' ' + at.id : word(first(raw, l.id)), name = word(String(first(raw, l.name) ?? '').split('\n')[0]).slice(0, 300) || ''; if (!id) return null;
  // a task is a task here: what is written about it is its text, and where it stands is said by the words of its app (theirwords.js)
  if (k.task) { const { About: text = '', ...rest } = fields, stands = rest.TaskStatus || '', day = v => (/T00:00:00\.000Z$/.test(v || '') ? v.slice(0, 10) : v); return { id, title: rest.TaskTitle || name, text, lang: 'en', state: stands === 'Yes' || means('finished', stands) ? 'Finished' : means('dropped', stands) ? 'Cancelled' : means('begun', stands) ? 'Working' : 'Pending', due: day(rest.MustFinishBefore || rest.ScheduledFor), start: day(rest.CanStartAfter), fields: rest, links }; }
  return { id, ...(at ? { at } : {}), name, fields, options, links, ...(k.people ? { emails: [fields.Email].filter(Boolean), phones: [fields.Phone].filter(Boolean) } : {}) };
}
/** Which row is said of which listing: [{ raw, at }], one for each listing that holds a number a row has. Its fields are looked in in their order, and of several rows of one number the last counts. A
    listing with none is said to be unknown there, where the description says how (raw: null). held: [{ at: { pms, id }, values: { field: what it holds } }] */
function meet(l, rows, held) {
  const by = new Map(); for (const raw of rows) { const v = bare(first(raw, l.finds.names)); if (v) by.set(v, raw); }
  return held.map(h => { const raw = l.finds.fields.map(f => by.get(bare(h.values[f]))).find(Boolean); return raw ? { raw, at: h.at } : l.unknown ? { raw: null, at: h.at } : null; }).filter(Boolean);
}

/** A description said again from what `read` understood of it, a line for each thing and nothing besides: what somebody else wrote is published in no other words. at(born): what an entity is called by today, as its handle
    @param {any} d @param {(born: string) => string} at @param {string} app its handle @param {{ of?: (address: string) => boolean }} [ours] which addresses may stand in its words */
function lines(d, at, app, { of = () => false } = {}) {
  const A = b => '@' + at(b), P = b => A(b), braces = t => String(t).replace(/\{\{([a-z0-9_]+)(\??)\}\}/gi, (m, k, may) => { const b = d.needs.includes(k.toLowerCase()) ? k.toLowerCase() : (Does.WORDS[k.toLowerCase()] || '').toLowerCase(); return b ? '{{' + A(b) + may + '}}' : m; }), out = [], add = (part, ...says) => out.push([P(part), ...says.filter(x => x !== '' && x !== undefined)].join(' '));
  const names = (ns, not = []) => [...(ns || []).map(pathSaid), ...not.map(n => 'not ' + n)].join(', '), field = k => (M.fieldOf.get(k) || M.choiceOf.get(k) || { handle: k }).handle.toLowerCase();
  // words of whoever wrote it: on one line, naming nobody, with no address but one of the app's own maker
  const words = (t, most) => String(t || '').replace(/https?:\/\/[^\s<>"')]+/gi, u => (of(u) ? u : '')).replace(/[@#]|\{\{|\}\}/g, '').replace(/\s+/g, ' ').trim().slice(0, most);
  add('connectorspeaksto', '@' + app); for (const u of d.pages.slice(0, 4)) add('connectorsaidat', u); add('connectoraddress', braces(d.address)); for (const [n, v] of d.headers) add('connectorheader', n + ': ' + v); for (const k of d.keys) add('connectorkey', braces(k));
  if (d.token) add('connectortoken', d.json ? 'JSON' : '', braces(d.token)); if (d.signin) add('connectorsignin', braces(d.signin)); if (d.minute) add('connectoraminute', d.minute);
  for (const b of d.needs) if (d.questions[b]) add('connectorquestion', A(b), words(d.questions[b].name.replace(/:/g, ''), 60) + (d.questions[b].about ? ': ' + words(d.questions[b].about, 240) : ''));
  for (const [b, says] of Object.entries(d.begins)) if (d.needs.includes(b)) add('connectorkeybegins', A(b), words(says.join(', '), 120));
  const more = does.again({ add, braces, names, words, A, field: k => '@' + at(field(k)) }), asked = x => { if (x.body) add('connectorasks', braces(x.body)); }, holds = f => { out.push('@' + at(field(f.key)) + ' ' + names(f.names, f.not)); if (f.means) add('connectormeans', words(Object.entries(f.means).map(m => m.join(': ')).join(', '), 600)); };
  if (d.tries) { add('connectortry', braces(d.tries.path)); asked(d.tries); if (d.tries.id) add('connectorrowid', braces(names(d.tries.id))); if (d.tries.name) add('connectorrowname', braces(names(d.tries.name))); d.tries.fields.forEach(holds); }
  for (const l of d.lists) {
    add('connectorlist', A(l.kind.toLowerCase()), braces(l.path)); asked(l); for (const e of l.each || []) add('connectoreach', ...(e.kind ? [A(e.kind.toLowerCase())] : [braces(e.path), e.rows ? names(e.rows) : '-', names(e.id)]), e.most);
    if (l.rows && l.rows.length) add('connectorrows', names(l.rows)); if (l.id) add('connectorrowid', names(l.id)); if (l.name) add('connectorrowname', names(l.name)); if (l.of) add('connectorrowof', names(l.of)); if (l.next && l.next.length) add('connectornext', names(l.next)); if (l.every) add('connectorevery', l.every);
    if (l.finds) add('connectorfinds', ...l.finds.fields.map(k => '@' + at(field(k))), names(l.finds.names)); if (l.where) add('connectorwhere', '@' + at(field(l.where.field)), words(l.where.says, 200)); if (l.unknown) add('connectorunknown', '@' + at(field(l.unknown.field)), words(l.unknown.says, 200));
    l.fields.forEach(holds); for (const t of l.ties) out.push('@' + at(t.kind.toLowerCase()) + ' ' + names(t.names)); more.list(l);
  }
  for (const x of d.lookups.slice(0, 12)) { add('connectorlookup', braces(x.path), words(x.does, 200)); asked(x); } more.rest(d); for (const s of d.steps.slice(0, 8)) add('connectorstep', words(s, 240));
  return out.join('\n');
}

/* ---------- a description, as an adapter ---------- */
/** @param {any} d what `read` gave @param {{ born: string, name: string, cover?: string }} app @param {{ call?: any, sleep?: any, now?: () => number, gap?: number }} [more] */
function adapter(d, app, { call = outbound.call, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now, gap = Math.ceil(60000 / (d.minute || MOST.minute)) } = {}) {
  const laneFor = lanes({ gap, sleep, now }), who = app.name, asks = d.needs.map(b => ({ key: b, born: b, most: LETTERS, ...((d.questions || {})[b] || {}) }));
  const markOf = (as, creds) => crypto.createHash('sha256').update(as + d.needs.map(b => String(creds[b] ?? '')).join('\n')).digest('hex'), ringOf = creds => markOf(app.born + '\n', creds).slice(0, 24);      // an account that does not say who it is is told apart by its key, which is not kept in it
  const odd = c => Object.entries(d.begins || {}).find(([b, says]) => d.needs.includes(b) && !says.some(x => String(c[b] ?? '').trim().startsWith(x)));
  const looksRight = c => (!d.needs.every(b => String(c[b] ?? '').trim()) ? Sx('SayFillInEverythingItAsksForFirst', "Fill in everything it asks for first") : odd(c) ? Sx('SayThatDoesNotLookLikeAKeyOfOneBeginsWith3b8r', "That does not look like a key of {}: one begins with {}", who, odd(c)[1].join(', ')) : !placeOf(d.address, c) ? Sx('SayThatIsNoAddressOfYourAccountAt1vvt', "That is no address of your account at {}", who) : '');
  // what the app said went wrong, in its own few words: about what it was asked, and never a key, should it ever repeat one
  const saidBy = (b, creds) => { const e = b && typeof b === 'object' ? b.desc || (b.error && typeof b.error === 'object' ? b.error.message : b.error) || b.message || b.detail || b.error_description || (Array.isArray(b.errors) && b.errors[0] && (b.errors[0].message || b.errors[0].detail || b.errors[0])) : '', keys = Object.values(creds).map(String).filter(k => k.length > 3); return typeof e === 'string' ? keys.reduce((t, k) => t.split(k).join('…'), e.replace(/\s+/g, ' ').trim()).slice(0, 200) : ''; };
  const refused = (s, more = {}) => new PmsError(d.signin && (s === 401 || s === 403) ? Sx('SayNoLongerTakesThisSignInSignInThereAgain0wlm', "{} no longer takes this sign-in. Sign in there again", who) : s === 401 || s === 403 ? (d.steps.length ? Sx('SayDidNotAcceptThisKey6njj', "{} did not accept this key. {}", who, d.steps[0]) : Sx('SayDidNotAcceptThisKey8mz7', "{} did not accept this key", who)) : s === 404 ? Sx('SayDoesNotHaveThat0ga6', "{} does not have that", who) : s === 429 ? Sx('SayKeptRefusingForBeingAskedTooOften8n0g', "{} kept refusing for being asked too often", who) : s ? Sx('SayAnswered2639', "{} answered {}", who, s) : Sx('SayDidNotAnswer50me', "{} did not answer", who), { kind: s === 401 || s === 403 ? 'pair' : s === 404 ? 'missing' : s === 429 ? 'busy' : s ? 'error' : 'network', status: s, ...more });
  // it keeps the answer itself for a program that reads more in it, out of sight of whatever prints an error
  const wrong = (s, path, data, creds, e = refused(s, { path: String(path).split('?')[0], said: saidBy(data, creds) })) => Object.defineProperty(e, 'data', { value: data, enumerable: false });
  // why no token was given, by the app's own short word for it (theirwords.js)
  const untaken = no => (means('stranger', no) ? Sx('SayDidNotAcceptThisClientIDAndSecret8p8a', "{} did not accept this client ID and secret", who) : means('back', no) ? Sx('SayDoesNotKnowThisReturnAddressGiveTheApplicati9ytv', "{} does not know this return address: give the application the one shown here as its callback", who) : means('over', no) ? Sx('SayNoLongerTakesThisSignInSignInThereAgain0wlm', "{} no longer takes this sign-in. Sign in there again", who) : '');
  const base = creds => placeOf(d.address, creds), behind = (url, ask) => (ask ? url + (url.includes('?') ? '&' : '?') + ask : url);
  // a token for what was typed. `more`: what the sign-in of a member, or the renewing of one, sends besides
  async function tokenFor(creds, more = {}) {
    const [at, form = ''] = d.token.split(/\?(.*)/s), how = sentWith(d, creds, '', true), sent = { ...Object.fromEntries(form.split('&').filter(Boolean).map(p => { const i = p.indexOf('='); return [p.slice(0, i), fill(p.slice(i + 1), creds)]; })), ...more };
    const r = await call(behind(/^https:/.test(at) ? placeOf(at, creds) : base(creds) + at, how.ask), { method: 'POST', raw: true, ...(Object.keys(how.headers).length ? { headers: how.headers } : {}), ...(d.json ? { body: sent } : { form: sent }) });
    const fine = r.status >= 200 && r.status < 300, no = saidBy(r.data, creds), got = fine ? tokenIn(r.data) : ''; if (!got) throw fine && !no ? new PmsError(Sx('SayGaveNoToken69up', "{} gave no token", who), { kind: 'pair' }) : untaken(no) ? new PmsError(untaken(no), { kind: 'pair', status: r.status, said: no }) : refused(fine || r.status === 400 ? 401 : r.status, { said: no });      // (some say yes, and then what is wrong)
    const lasts = N(first(r.data, [['expires_in'], ['expiresIn'], ['data', 'expires_in']])); return { token: String(got), until: now() + (lasts > 0 ? Math.max(60, lasts - 120) : d.signin ? 3650 * 86400 : 3000) * 1000, ...(r.data && r.data.refresh_token ? { refresh: String(r.data.refresh_token) } : {}) };
  }
  async function issue(creds, had = null) {
    if (!d.token) return { token: ringOf(creds), until: now() + 3650 * 86400000 };
    if (!d.signin) { const got = await tokenFor(creds); await sleep(1000); return got; }      // (some take a token only a moment after they gave it)
    if (!had || !had.r) throw new PmsError(Sx('SayThisAccountIsNotSignedInAtSignInThereToFinis24lq', "This account is not signed in at {}. Sign in there to finish connecting it", who), { kind: 'pair' });
    return tokenFor(creds, { grant_type: 'refresh_token', refresh_token: String(had.r) });
  }
  // an app its member signs in to: the page they are sent to, with the ID of the application they made there, and the code they come back with taken for a token
  const signin = d.signin ? { lasts: true,
    url: (creds, back, state) => { const [at, ask = ''] = d.signin.split(/\?(.*)/s), u = new URL(placeOf(at, creds)); for (const p of ask.split('&').filter(Boolean)) { const i = p.indexOf('='); u.searchParams.set(i < 0 ? p : p.slice(0, i), i < 0 ? '' : fill(p.slice(i + 1), creds)); } if (!u.searchParams.has('response_type')) u.searchParams.set('response_type', 'code'); u.searchParams.set('client_id', String(creds.clientid || '').trim()); u.searchParams.set('redirect_uri', back); u.searchParams.set('state', state); return u.toString(); },
    exchange: (creds, code, back) => tokenFor(creds, { grant_type: 'authorization_code', code: String(code), redirect_uri: back }) } : null;
  // `wait`: how many seconds it waits at most where the app says it is asked too often
  const anew = new Map();                                     // by connection: when it was last given a new token for a 403
  function open({ lane: key, token, renew = null, creds = {}, wait: most = 480 }) {
    const root = base(creds); if (!root) throw new PmsError(looksRight(creds) || Sx('SayThatIsNoAddressOfYourAccountAt1vvt', "That is no address of your account at {}", who), { kind: 'pair' });
    const lane = laneFor(String(key)), own = new URL(root).host; let held = token, renewed = false, known = null;
    // when an app that says it is asked too often may be asked again, in seconds: so many from now, or the moment itself
    const later = h => { const n = N(h['retry-after'] || h['x-ratelimit-retry-after'] || h['ratelimit-reset'] || h['x-ratelimit-reset']), at = n > 1e11 ? n / 1000 : n; return at > 1e9 ? Math.max(1, Math.ceil(at - now() / 1000) + 1) : at > 0 ? at : 0; };
    /* One request: to a path, whose names in braces are filled in, or to a whole address of the app. What only reads is asked again where the app is away for a moment. A change that got no answer is not sent a second time,
       since the app may have taken it, unless it is one the app takes once by a key of its own (`read` says so). For a program: `headers` this request says besides, `form` instead of JSON, `wait` as above */
    async function ask(method, path, vals = {}, body = undefined, read = method === 'GET', { headers = {}, form = undefined, wait = most } = {}) {
      for (let n = 1; ; n++) {
        const s = sentWith(d, creds, held), url = behind(/^https:/.test(path) ? path : addressOf(root, path, { ...creds, ...vals, ' now': now() }), s.ask);
        if (new URL(url).host !== own) throw new PmsError(Sx('SaySentUsOnToAnotherAddressAndAKeyGoesNowhereEl0y6t', "{} sent us on to another address, and a key goes nowhere else", who), { kind: 'error' });
        await lane.enter(); const r = await call(url, { method, headers: { ...s.headers, ...headers }, ...(form ? { form } : body === undefined ? {} : { body }), raw: true, ms: 60000, most: ANSWER }), h = r.headers || {};
        // (some say 200 and, in the answer, that it is not so: { ok: false, error })
        if (r.status >= 200 && r.status < 300 && r.data && r.data.ok === false && typeof r.data.error === 'string') throw wrong(means('stranger', r.data.error) ? 401 : 400, path, r.data, creds);
        if (r.status >= 200 && r.status < 300 && (!read || (r.data !== null && r.data !== undefined) || String(r.text || '').trim() === 'null')) return r;      // (some say null of what is gone)
        // asked too often: some say it as they say that something is not allowed, beside how long that lasts. And a token that has run out: some say that so too, so a new one is asked for, twice a day at the most, as it may be the other after all
        const often = r.status === 429 || (r.status === 403 && (N(h['retry-after']) > 0 || h['x-ratelimit-remaining'] === '0' || means('busy', saidBy(r.data, creds)))), over = r.status === 401 || (r.status === 403 && !often && !d.signin && now() - (anew.get(key) || 0) > 43200000);
        if (over && d.token && renew && !renewed) { if (r.status === 403) anew.set(key, now()); renewed = true; held = await renew(); continue; }
        if (often) {
          const left = later(h) || 5 * n; lane.limited++; if (n < 5 && left <= wait) { lane.until = Math.max(lane.until, now() + Math.min(120, left) * 1000); continue; } throw wrong(429, path, r.data, creds); }
        if (read && (r.status >= 500 || !r.status) && !r.refused && n < 3) { await sleep(800 * n); continue; }
        if (r.status >= 200 && r.status < 300) throw new PmsError(Sx('SayAnsweredWithSomethingThatIsNotJSON2k01', "{} answered with something that is not JSON", who), { kind: 'error', status: r.status, path: String(path).split('?')[0] });
        // a key that is taken where the app says whose it is may not do this one thing
        if (r.status === 403 && d.tries && path !== d.tries.path && (await (known = known || seek(d.tries).then(() => true, () => false)))) throw new PmsError(Sx('SayDoesNotLetThisConnectionDoThat63ph', "{} does not let this {connection} do that", who), { kind: 'refused', status: 403, path: String(path).split('?')[0], said: saidBy(r.data, creds) });
        throw wrong(r.status, path, r.data, creds);
      }
    }
    const get = async (path, vals) => (await ask('GET', path, vals)).data, send = async (path, body, vals) => (await ask('POST', path, vals, body)).data;
    // a question of a description: with what is sent with it, where its line says so
    const seek = (x, vals = {}, path = x.path) => (x.body ? ask('POST', path, vals, bodyOf(x.body, { ...creds, ...vals, ' now': now() }), true) : ask('GET', path, vals));
    return { get, send, seek, ask, root, had: new Map(), spent: () => ({ requests: lane.made, limited: lane.limited }), ring: ringOf(creds), mark: as => markOf(as, creds), typed: text => { const [, k] = /^\{\{([a-z0-9_]+)\}\}$/i.exec(text) || []; return k ? word(String(creds[k.toLowerCase()] ?? '')) : ''; } };
  }
  const nextLink = h => (/<([^>]+)>\s*;[^,]*\brel="?next"?/i.exec(String((h || {}).link || '')) || ['', ''])[1];
  // the rows of one question, a page at a time. An app that gives the same page again has no other
  async function* turnsOf(client, l, given = {}, most = MOST.pages) {
    const vals = { from: 0, page: 1, next: '', ...(l.shut ? Does.span(now()) : {}), ...given }, linked = l.next && l.next[0].length === 1 && l.next[0][0].toLowerCase() === 'link', counts = COUNTS.test(l.path + (l.body || '')); let path = l.path, was = '';
    for (let n = 0; n < most; n++) {
      const r = await client.seek(l, vals, path), way = l.rows ? l.rows[0] : [], one = way.length > 1 && !way[way.length - 1], at = inside(r.data, one ? way.filter(Boolean) : way), rows = Array.isArray(at) ? at : one && at && typeof at === 'object' ? [at] : at && typeof at === 'object' && l.rows && Object.values(at).length && Object.values(at).every(x => x && typeof x === 'object' && !Array.isArray(x)) ? Object.entries(at).map(([k, x]) => ({ _key: k, ...x })) : at === null || (at === undefined && n > 0) ? [] : at;
      if (!Array.isArray(rows)) throw new PmsError(Sx('SayAnsweredWithNoListWhereItsDescriptionSaysOne48ff', "{} answered with no list where its description says one is", who), { kind: 'error', path: String(l.path).split('?')[0], shape: shapeOf(r.data, 60) });
      const now$ = rows.length ? JSON.stringify(rows[0]).slice(0, 2000) : ''; if (!rows.length || now$ === was) return; was = now$;
      yield given.each === undefined ? rows : rows.map(x => (x && typeof x === 'object' ? { ...x, _each: given.each } : x));
      vals.from += rows.length; vals.page++; const to = !l.next ? '' : linked ? nextLink(r.headers) : inside(r.data, l.next[0]), next = to === true ? 'true' : word(to);
      // (asked for one thing at a time, fewer than ten of it are all there are: no app has pages that short, and a second question for each would take twice as long)
      if (l.next ? !next : !counts || ((given.each !== undefined || given.id !== undefined) && rows.length < 10)) return;
      // (an address, or what goes behind the app's own: some give the next page as a path of theirs)
      if (/^https?:\/\//i.test(next)) path = next.replace(/^http:/i, 'https:'); else if (/^[/?]/.test(next) && !/\{\{next\??\}\}/i.test(l.path + (l.body || ''))) path = new URL(next, client.root + l.path.split('?')[0]).href; else vals.next = next;
    }
  }
  // what a list is asked for one at a time: what goes in {{each}}, and in {{each1}} and {{each2}} where one stands inside the other. `cut`: there are more than it is asked for
  async function eachOf(client, l, many) {
    let all = [{}]; const most = many + 1;
    for (const [i, e] of (l.each || []).entries()) {
      const next = []; for (const had of all) { if (next.length >= most) break; const from = e.kind ? d.lists.find(x => x.kind === e.kind) : e, cap = Math.min(most, e.most || most), key = (e.kind ? 'list ' + e.kind : e.path + '\n' + JSON.stringify(had)) + '\n' + cap;
        if (!client.had.has(key)) { const ids = [], far = many <= 3 ? 1 : MOST.pages; for await (const rows of e.kind ? pages(client, from, {}, far) : turnsOf(client, from, had, far)) { for (const r of rows) { const id = word(r && typeof r === 'object' ? first(r, from.id) : r); if (id && !ids.includes(id)) ids.push(id); } if (ids.length >= cap) break; } client.had.set(key, ids.slice(0, cap)); }
        for (const id of client.had.get(key)) { next.push({ ...had, each: id, ['each' + (i + 1)]: id }); if (next.length >= most) break; } }
      all = next;
    }
    return Object.assign(all.slice(0, many), { cut: all.length > many });
  }
  async function* pages(client, l, ctx = {}, most = MOST.pages) {
    const held = l.finds ? (await (ctx.holding || (async () => []))([...l.finds.fields, ...(l.where ? [l.where.field] : [])])).filter(h => l.finds.fields.some(f => h.values[f]) && (!l.where || bare(h.values[l.where.field]) === bare(l.where.says))) : null, wanted = held && /\{\{values\}\}/.test(l.path + (l.body || '')) ? [...new Set(held.flatMap(h => l.finds.fields.map(f => h.values[f])).filter(Boolean).map(v => String(v).trim()))] : null, all = [];
    const asks = wanted ? wanted.flatMap((v, i) => (i % MOST.values ? [] : [{ values: wanted.slice(i, i + MOST.values) }])) : l.each ? await eachOf(client, l, most === 1 ? 3 : MOST.each) : [{}]; let read = 0, far = 0, shut = null;
    for (const vals of asks) {
      try { for await (const rows of turnsOf(client, l, vals, most)) { if (held) { all.push(...rows); continue; } yield rows; if ((far += rows.length) >= MOST.rows) { if (ctx.cut) ctx.cut(l.kind, far); return; } } read++; }
      catch (e) { if (!(l.each && e instanceof PmsError && [403, 404].includes(e.status))) throw e; shut = e; }      // (one of them that may not be read, or is gone since, is passed over)
    }
    if (shut && !read) throw shut;
    if (asks.cut && ctx.cut && most > 1) ctx.cut(l.kind, far);
    if (held) yield meet(l, all, held);
  }
  async function account(client) {
    if (d.tries) { const { data } = await client.seek(d.tries), says = ns => word(first(data, ns)) || (ns || []).map(n => client.typed(n.join('.'))).find(Boolean) || '', id = says(d.tries.id) || client.ring, name = says(d.tries.name) || who; return { id, name, raw: { id, name, ...(d.tries.fields.length ? { fields: valuesOf(d.tries.fields, data).fields } : {}) } }; }
    const l = d.lists.find(x => !x.finds); if (l && d.needs.length) for await (const _ of pages(client, l, {}, 1)) break;      // (a key is tried by asking for what it is for)
    const id = d.needs.length ? client.ring : 'everyone'; return { id, name: who, raw: { id, name: who } };
  }
  const shapeAs = (l, raw) => (!l.finds ? record(l, raw) : raw.raw ? record(l, raw.raw, raw.at) : { ...record(l, {}, raw.at), fields: { [l.unknown.field]: l.unknown.says } });
  const sampleOf = async (l, client, ctx) => { for await (const rows of pages(client, l, ctx, 1)) { const more = l.next || l.each || COUNTS.test(l.path + (l.body || '')); return { total: rows.length, exact: !more || !!l.finds, sample: l.finds ? rows : rows.slice(0, 100) }; } return { total: 0, exact: true, sample: [] }; };
  // each kind once, whichever lists it is read from: a row of the second one on says which, so that two that count from 1 are not taken for one
  const byKind = new Map(); for (const l of d.lists) byKind.set(l.kind, [...(byKind.get(l.kind) || []), l]);
  const mine = [...byKind].map(([born, ls]) => (ls.length === 1 ? { born, pull: (client, ctx) => pages(client, ls[0], ctx), shape: raw => shapeAs(ls[0], raw), read: (client, ctx) => sampleOf(ls[0], client, ctx) }
    : { born, pull: async function* (client, ctx) { for (const [i, l] of ls.entries()) for await (const rows of pages(client, l, ctx)) yield rows.map(raw => ({ i, raw })); }, shape: x => { const r = shapeAs(ls[x.i], x.raw); return r && x.i ? { ...r, id: (x.i + 1) + ':' + r.id } : r; },
      read: async (client, ctx) => { const all = []; for (const [i, l] of ls.entries()) { const s = await sampleOf(l, client, ctx); all.push({ ...s, sample: s.sample.map(raw => ({ i, raw })) }); } return { total: all.reduce((t, s) => t + s.total, 0), exact: all.every(s => s.exact), sample: all.flatMap(s => s.sample) }; } }));
  // what it can be told to do, and what it tells by itself: with what is read in a way of its own, conversations and nights
  const { own, acts: changes, ...doing } = does.make(d, { who, pages, turns: turnsOf, eachOf, now, MOST });
  for (const k of mine) { if (own[k.born]) Object.assign(k, own[k.born]); const ls = byKind.get(k.born), read$ = doing.one[k.born]; if (read$ && ls.length > 1 && !own[k.born]) { const i = Math.max(0, ls.findIndex(l => l.one)); doing.one[k.born] = async (c, ctx, id, ...a) => { const raw = await read$(c, ctx, String(id).replace(/^\d+:/, ''), ...a); return raw && { i, raw }; }; } }
  // the account itself: where nothing else is listed, or something is said of it
  const its = { born: 'PMSAccount', read: async (c, ctx) => ({ total: 1, exact: true, sample: [ctx.account.raw] }), pull: async function* (c, ctx) { yield [ctx.account.raw]; }, shape: a => ({ id: a.id, fields: { AccountName: a.name, ...a.fields } }) }, kinds = !mine.length ? [its] : d.tries && d.tries.fields.length ? [...mine, its] : mine;
  const acts = d.lookups.map(x => { const takes = [...new Set([...(x.path + (x.body || '')).matchAll(/\{\{([a-z0-9_]+\??)\}\}/gi)].map(m => m[1].toLowerCase()))].filter(t => t !== 'today' && !d.needs.includes(t.replace('?', ''))), key = ('look_up_' + x.path.split('?')[0].replace(/\{\{[^}]*\}\}/g, '').split('/').filter(Boolean).join('_').replace(/[^A-Za-z0-9_]/g, '')).toLowerCase().slice(0, 60);
    return { key, kind: kinds[0].born, guests: true, tells: x.does, takes: Object.fromEntries(takes.map(t => [t, ''])), run: async (client, given = {}) => ({ found: (await client.seek(x, Object.fromEntries(Object.entries(given).map(([k, v]) => [k.toLowerCase(), v])))).data }) }; }).concat(changes);
  // what this app calls a field of ours in the list of a kind: where a change of it is sent
  const calls = (kind, key) => { const l = d.lists.find(x => x.kind === kind), f = l && l.fields.find(x => x.key === key); return f && f.names.length ? f.names[0].join('.') : ''; };
  return { born: app.born, said: d.hashtag || '', calls, who, asks, looksRight, issue, keyed: !d.token, creds: true, keyless: !d.needs.length, adopts: d.lists.some(l => l.finds || l.of), hosts: hostsOf(d), steps: d.steps, where: '', open, account, kinds, ...(signin ? { signin } : {}), ...doing, ...(acts.length ? { acts } : {}),
    // the choices its lists fill (the channel of a booking, what a home offers), by the kind they come with: whoever lets that kind in lets these in with it
    along: Object.fromEntries([...byKind].map(([k, ls]) => [k, [...new Set(ls.flatMap(l => l.fields.map(f => f.key)).filter(x => M.choiceOf.has(x) && M.KINDS[x]))]])), pace: Object.fromEntries(kinds.map(k => [k.born, k === its ? 1440 : Math.min(...byKind.get(k.born).map(l => l.every || MOST.every))])), sample: sampleOf, shaped: shapeAs };
}

/* ---------- on Mench ---------- */
// on a developer's own machine every host is a stand-in of theirs: its name is the first part of the path there
const stoodIn = base => async (url, { method = 'GET', headers = {}, form, body } = {}) => {
  const u = new URL(url); try { const r = await fetch(base + '/' + u.host + u.pathname + u.search, { method, headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) }, ...(form ? { body: new URLSearchParams(form) } : body === undefined ? {} : { body: JSON.stringify(body) }) }); const text = await r.text(); let data = null; try { data = JSON.parse(text); } catch (e) { /* not JSON */ } return { status: r.status, data, text, headers: Object.fromEntries(r.headers.entries()) }; } catch (e) { return { status: 0, data: null }; }
};
/** approvers(): who may say where a key is sent. home(): the site itself. programs(born): the lists a program made on the description of that app reads */
module.exports = ({ q, home, approvers, programs = () => [], base = '', log = () => {}, now = Date.now }) => {
  const call = base ? stoodIn(base) : outbound.call;
  // who the names in a text are: by their numbers, or by the handles they go by today. A function that knows them
  async function whoIn(text) {
    const said = new Set(); for (const ln of Mench.tokenize(String(text || ''))) for (const s of ln.segs) if (s.ref && s.sign === '@') said.add(s.name);
    const ids = [...said].filter(n => /^\d+$/.test(n)).map(N), typed = [...said].filter(n => !/^\d+$/.test(n)), rows = [...(ids.length ? await mench.entities(q, { id: ids }, `u.id, u.handle, ${born.BORN('u')} AS born`) : []), ...(typed.length ? await mench.entities(q, { named: typed }, `u.id, u.handle, ${born.BORN('u')} AS born`) : [])];
    // (a handle somebody typed as it was before a rename is still the one it was born with)
    const births = typed.filter(t => !rows.some(r => r.handle.toLowerCase() === t.toLowerCase())), old = births.length ? await born.idsOf(q, births) : {};
    const by = new Map(rows.flatMap(r => [[String(r.id), r], [r.handle.toLowerCase(), r]]).map(([k, r]) => [k, { id: N(r.id), born: String(r.born).toLowerCase() }])); for (const [h, id] of Object.entries(old)) by.set(h, { id: N(id), born: h });
    return n => by.get(String(n).toLowerCase()) || null;
  }
  // The newest version of a description that can work, where the one of today cannot, such as while a server of yesterday reads words it does not know yet (as skills.js reads a skill). Only by a hand that counts
  async function before(r, app, may) {
    for (const v of await mench.interactions(q, { intent_in: N(r.id), entity_type: INTENT, entity_in: mench.NONE, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME, id: { under: N(r.version) } }, 'id, value, entity_creator AS hand', 'id DESC', 20)) {
      if (!may.has(N(v.hand))) continue; const body = String(v.value).split('\n').slice(1).join('\n'), d = read(body, await whoIn(body)); if (d.app === app && !d.wrong.length) return { d, body };
    }
    return null;
  }
  const odd = new Map();      // what is wrong with one, said in the log once
  // Every connector described on Mench: the app's number → its description, with the intent it stands in. The newest counts where an app has several
  async function look() {
    const at = N(await born.idOf(q, 'ConnectorSpeaksTo')); if (!at) return { stamp: '', by: new Map() };
    const rows = await mench.intents(q, { with: { c: 'version' }, body: mench.SOME, if: `p.id IN (SELECT l.intent_in FROM mench.active_links l WHERE l.entity_in = :at AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL)`, given: { at } }, 'p.id, p.version, p.hashtag, p.body, p.entity_creator AS creator, c.entity_creator AS hand', 'p.id DESC');
    const may = new Set([N(home()), ...(await approvers()).map(N)]), by = new Map(); if (rows.length) await M.look(q);
    if (rows.length) await come();                             // the words that tell a question from a change
    for (const r of rows) {
      if (!may.has(N(r.creator)) || !may.has(N(r.hand))) continue;
      const d = read(r.body, await whoIn(r.body)); if (!d.app || by.has(d.app)) continue;
      const why = d.wrong[0] || '', as = why ? await before(r, d.app, may) : { d, body: r.body };
      if (why && odd.get(N(r.id)) !== why) log('[pms] #' + r.hashtag + ' describes a connector that cannot work: ' + why + (as ? '. It is read as it was before its last change' : '')); odd.set(N(r.id), why);
      if (as) by.set(d.app, { ...as.d, intent: N(r.id), hashtag: r.hashtag, body: as.body });
    }
    return { stamp: rows.map(r => r.version).join('.') + '/' + [...by.keys()].join('.'), by };
  }
  /** What is described: { stamp: changes when any of it does, by: Map } */
  const all = () => made('the connectors that are described on Mench', look, { of: [] }), adapters = new Map();
  /** The adapter of an app whose connector is described: kept while its description stands @param {any} d @param {any} app */
  const adapterOf = (d, app, on = null) => { const key = d.intent + ':' + JSON.stringify([d.body, app.name]), had = adapters.get(app.id); if (had && had.key === key) return had.adapter; const a = adapter(d, app, { call, now }), whole = on ? on(a, { now }) : a; adapters.set(app.id, { key, adapter: whole }); return whole; };      // (`on`: the program of an app that takes more than reading)
  /** a text that is to become a description, before it is one: what it says, and what in it cannot be meant */
  const check = async text => { await M.look(q); const who = await whoIn(text), d = read(text, who), odd = d.needs.length ? await notTyped(d.needs) : [], app = d.app ? who(String(d.app)) : null; for (const b of odd) d.wrong.push(Sx('SayNoKeyIsTypedInThisField4c38', "no key is typed in this field: {}", b));
    for (const k of app ? programs(app.born) : []) if (!d.lists.some(l => l.kind === k)) d.wrong.push(Sx('SayAProgramHereReadsThisListAndNothingSaysItAny12vy', "a program here reads this list, and nothing says it any more: {}", M.KINDS[k].one())); return d; };
  // of these fields, by birth, the ones no key is typed in: what is typed in a field is kept as a credential only where the list @PMSCredentials has it
  const notTyped = async births => { const at = await born.idsOf(q, ['PMSCredentials', ...births]), list = N(at.pmscredentials), held = new Set((list ? await mench.links(q, { entity_in: list, entity_type: INCLUDE, alone: true }, 'l.entity_out AS id') : []).map(r => N(r.id))); return births.filter(b => !held.has(N(at[b]))); };
  /** why an intent is not kept that says how an app is asked, and cannot work, or '': of somebody whose word counts. What anybody else writes of one describes nothing */
  async function refusal(run, { me, text, parsed }) {
    const at = N(await born.idOf(q, 'ConnectorSpeaksTo')); if (!at || !parsed.refs.some(r => r.sign === '@' && r.node && N(r.node.id) === at) || !(await approvers()).map(N).includes(N(me.id))) return '';
    const d = await check(text); return d.app && d.wrong.length ? Sx('SayThisConnectorCannotWorkYet0uwp', "This {connector} cannot work yet: {}", d.wrong[0]) : '';
  }
  // the listings of some connections, each with what it holds in these fields: what an app with no listings of its own is asked about. As { at: { pms, id }, values }
  async function holding(sources, E, keys) {
    const kind = N(E.kind.get('Listings')), fields = new Map(keys.map(k => [N(E.field.get(k)), k]).filter(([id]) => id)), by = new Map(sources.map(s => [N(s.id), s])), out = new Map(); if (!kind || !fields.size || !by.size) return [];
    for (const r of await mench.links(q, { entity_in: kind, entity_creator: [...by.keys()], entity_type: INCLUDE, entity_out: mench.SOME, num: mench.SOME, alone: true }, 'l.entity_out AS id, l.entity_creator AS creator, l.value', 'l.id')) out.set(N(r.id), { at: { pms: by.get(N(r.creator)).names[0], id: String(r.value || '').split('\n')[0] }, values: {} });
    for (const l of out.size ? await mench.links(q, { entity_in: [...fields.keys()], entity_out: [...out.keys()], entity_creator: [...by.keys()], entity_type: INCLUDE, alone: true }, 'l.entity_in, l.entity_out, l.value', 'l.id') : []) out.get(N(l.entity_out)).values[fields.get(N(l.entity_in))] = String(l.value || '');
    return [...out.values()].filter(h => keys.some(k => h.values[k]));
  }
  return { all, adapterOf, check, refusal, holding, notTyped, call };
};
// what says where a key goes, and what is changed at an app with it: no API key adds one of these to an intent, or changes what it says there (publish.js, guardWith)
const KEYS = ['ConnectorSpeaksTo', 'ConnectorAddress', 'ConnectorKey', 'ConnectorToken', 'ConnectorSignIn', 'ConnectorSaidAt', 'ConnectorChange', 'ConnectorSaves', 'ConnectorAnswer', 'ConnectorCalls', 'ConnectorCallsEnd'];
Object.assign(module.exports, { read, record, meet, addressOf, bodyOf, onlyAsks, place, placeOf, sentWith, hostsOf, shapeOf, lines, adapter, kindOf, stoodIn, listed, PARTS, KEYS, LETTERS, COUNTS });
