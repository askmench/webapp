// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). A connector with no program of its own: how its app is asked, and which of the app's names fills which field here,
// is said by an intent on Mench. What Mench is, in full: https://mench.com/about
'use strict';
/* An intent that references @ConnectorSpeaksTo, with an app on the same line, says how that app is asked. Each line of it that opens with an entity under @HowAConnectorWorks is a part of that,
   and the lines under a list belong to it:

     @ConnectorSpeaksTo @OwnerRez             the app: one that stands in Connectors
     @ConnectorAddress https://api.x.com/v2   where everything is asked. The paths below begin with / and stand behind it
     @ConnectorKey Authorization: Bearer {{@PMSAPIKey}}      how a key is sent: a header, or behind every path, ?api_key={{@PMSAPIKey}}. What stands in double braces is what whoever connects typed in that
                                              field. Basic {{@PMSUsername}}:{{@PMSPassword}} is written in the letters that header takes
     @ConnectorToken /oauth/token?grant_type=client_credentials&client_id={{@ClientID}}&client_secret={{@ClientSecret}}      where these are sent as a form to be given a token, which is sent from then on
     @ConnectorTry /me                        what is asked to see whether a key works. The id and the name under it are the account's
     @ConnectorAMinute 60                     how many requests a minute it is asked at most
     @ConnectorList @Listings /properties?limit=100&offset={{from}}      what it lists, and which kind of ours each row is. {{from}}: how many rows were read before; {{page}}: which page, from 1; {{next}}: what
                                              the last answer said of the next page; {{values}}: what the listings here hold in the field of @ConnectorFinds, as many at a time as an address holds
     @ConnectorRows items                     where in the answer the rows are. Without it, the answer is the rows
     @ConnectorRowID id                       what tells one row from another, and
     @ConnectorRowName name                   what it is called
     @ConnectorRowOf pms, id                  for an app that prices the listings of a booking system: what it calls that system, and the number the listing has there. Nothing new is made of such a row: it is
                                              written on the listing a connection to that system brought in
     @ConnectorNext next_page_url             where the answer says the next page: an address, or what goes in {{next}}
     @ConnectorEvery 60                       how many minutes lie between two readings
     @ConnectorFinds @PMSLicenseNumber number      for an app that has no listings of its own: a row is said of each listing that holds this in that field
     @ConnectorWhere @PMSCity Vancouver       and of these alone: the listings that hold this there
     @ConnectorUnknown @CityLicenseState Not on the list      what is said, in which field, of a listing it was asked about and has no row for
     @PMSCity address.city                    a field of ours, and what they call it. Several names with a comma between them are tried one after another, the first that says anything is taken. not 0 among
                                              them: a 0 says nothing
     @Listings property_id                    a kind of ours: the id of the listing a booking is of
     @ConnectorLookUp /invoices?status={{status?}} The invoices, in this state. status: draft, open or paid      what an AI model can look up there, in words for it. A ? says it may be left out
     @ConnectorStep Open Settings, then API   what whoever connects does to have a key, a line for each step

   It only reads: nothing it is told changes anything at an app. An address somebody wrote is asked as outbound.js asks one: https, a public host, no redirect followed. A key goes to the host of
   @ConnectorAddress (and of @ConnectorToken) and to no other, whatever an answer says.

   Whose word counts: an intent whose maker and whose last writer may approve connectors (@MayApproveConnectors), or are the site itself. Nobody else says where a key is sent. Where a host changes,
   whoever gave a key before is asked for it again before it goes there (3900164.js, clientOf).

   What comes out is an adapter like those written by hand (3900164.js says what one is), so everything else goes on as with those. Where an app takes more than reading (a
   price that is changed, 3904545.js), its program is made on that adapter (`on`) and asks through it, so where it is asked, how its key is sent and what fills which field are said here alone. A program
   that stands by itself is asked as it is written, and a description of its app says nothing. */
const crypto = require('crypto');
const mench = require('../ledger'), Mench = require('../engine/mench.js'), born = require('../born'), lanes = require('../lanes'), outbound = require('../outbound'), M = require('./3900164.pmsmodel');
const Sx = require('../say');
const { PmsError } = require('./43017'), { INCLUDE } = require('../ids');
const N = Number, KEPT = 15000;
const MOST = require('../numbers')({ pages: 'PagesOfADescribedList', values: 'ValuesAskedForAtOnce', every: 'MinutesBetweenReadingsOfAList', minute: 'RequestsAMinuteToADescribedApp' });
const PARTS = { connectorspeaksto: 'app', connectoraddress: 'address', connectorkey: 'key', connectortoken: 'token', connectortry: 'tries', connectoraminute: 'minute', connectorlist: 'list', connectorrows: 'rows', connectorrowid: 'id',
  connectorrowname: 'name', connectorrowof: 'of', connectornext: 'next', connectorevery: 'every', connectorfinds: 'finds', connectorwhere: 'where', connectorunknown: 'unknown', connectorlookup: 'lookup', connectorstep: 'step' };      // what a line says, by the handle its first entity was born with

/* ---------- pure ---------- */
const inside = (v, path) => path.reduce((at, k) => (at === null || at === undefined ? undefined : at[k]), v);
const first = (v, names) => { for (const n of names || []) { const x = inside(v, n); if (x !== undefined && x !== null && x !== '') return x; } return undefined; };
const NOT = /^not\s+/i, parts = s => String(s || '').split(',').map(n => n.trim()).filter(Boolean), namesIn = s => parts(s).filter(n => !NOT.test(n)).map(n => n.split('.')), notIn = s => parts(s).filter(n => NOT.test(n)).map(n => n.replace(NOT, ''));
const word = v => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '');
const time = v => { const s = typeof v === 'string' ? v.trim() : '', t = typeof v === 'number' ? (v < 1e11 ? v * 1000 : v) : Date.parse(/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(s) ? s.replace(' ', 'T') + 'Z' : s); return Number.isFinite(t) ? new Date(t).toISOString() : undefined; };      // (one that names no zone is the world's)
// what a field takes, by the type of its data: undefined where the app says nothing that can be it
const AS = {
  text: v => (Array.isArray(v) ? v.map(word).filter(Boolean).join(', ') : typeof v === 'boolean' || v === 'true' || v === 'false' ? (String(v) === 'true' ? 'Yes' : 'No') : typeof v === 'string' ? v.trim().slice(0, 4000) : word(v)) || undefined,
  phone: v => word(v) || undefined, email: v => word(v) || undefined,
  url: v => (/^https?:\/\/\S+$/i.test(word(v)) ? word(v) : undefined), decimal: v => { const n = typeof v === 'string' && v.trim() ? N(v.replace(/[,\s$]/g, '')) : v; return typeof n === 'number' && Number.isFinite(n) ? n : undefined; },
  time, date: v => (/^\d{4}-\d\d-\d\d/.exec(String(v)) || [String(time(v) || '').slice(0, 10) || undefined])[0]
};
const holder = v => String(AS.text(v) || '').replace(/^\(([^()]*)\)$/, '$1') || undefined;      // a person's name: a city writes one in brackets
const currency = v => (/^[a-z]{3}$/i.test(word(v)) ? word(v).toUpperCase() : undefined);      // by its three letters
const several = v => (Array.isArray(v) ? v : [v]).map(x => word(x && typeof x === 'object' ? x.name || x.title || x.label : x)).filter(Boolean);
const kindOf = b => Object.keys(M.KINDS).find(k => k.toLowerCase() === b) || '';
const bare = v => String(v ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');      // a number as two places write it: "25-123456" and "25 123456" are one

/** What an intent says of a connector. `who`: a name in it, as it is typed or by its number → { id, born }, or null. Gives { app, address, key, token, tries, lists, lookups, steps, needs: [the fields asked
    for, by birth], wrong: [what in it cannot be meant, a line for each] }
    @param {any} body @param {(name: string) => { id: number, born: string } | null | undefined} who */
function read(body, who) {
  const out = { app: 0, address: '', key: '', token: '', tries: null, minute: 0, lists: [], lookups: [], steps: [], needs: [], wrong: [] }; let at = /** @type {any} */ (null);
  const no = (ln, why) => out.wrong.push('"' + String(ln.raw).trim().slice(0, 80) + '": ' + why);
  for (const ln of Mench.tokenize(String(body || ''))) {
    const lead = ln.segs.find(s => s.ref || (s.text || '').trim()); if (!lead || !lead.ref || lead.sign !== '@' || lead.prefix) continue;
    const u = who(lead.name), part = u ? PARTS[u.born] : ''; let rest = ''; const named = [];
    for (const s of ln.segs.slice(ln.segs.indexOf(lead) + 1)) {
      if (!s.ref) { rest += s.text; continue; }
      const x = who(s.name); if (/\{$/.test(rest)) { if (!x) no(ln, Sx('SayMenchHoldsNoEntityOfThatName55xj', "{Mench} holds no {entity} of that name: {}", s.sign + s.name)); rest += x ? x.born : s.name; if (x && !out.needs.includes(x.born)) out.needs.push(x.born); }
      else if (x && !rest.replace(/[\s,]/g, '')) named.push(x); else rest += s.sign + s.name;
    }
    rest = rest.replace(/^[\s,]+/, '').trim();
    if (!u) { if (rest) no(ln, Sx('SayMenchHoldsNoEntityOfThatName55xj', "{Mench} holds no {entity} of that name: {}", '@' + lead.name)); continue; }
    if (part === 'app') { out.app = named.length ? named[0].id : 0; continue; }
    if (part === 'address') { out.address = outbound.endpoint(rest) || ''; if (!out.address) no(ln, Sx('SayAnAddressBeginsWithHttpsAndAPublicHost8nly', "an address begins with https:// and a public host")); continue; }
    if (part === 'key' || part === 'token') { out[part] = rest; continue; }
    if (part === 'step') { if (rest) out.steps.push(rest); continue; }
    if (part === 'minute') { out.minute = Math.max(0, N(rest) || 0); continue; }
    if (part === 'tries') { at = out.tries = { path: rest }; continue; }
    if (part === 'lookup') { const [, path, does] = /^(\S+)\s*([\s\S]*)$/.exec(rest) || ['', '', '']; at = null; out.lookups.push({ path, does }); continue; }
    if (part === 'list') { out.lists.push(at = { kind: named.length ? kindOf(named[0].born) : '', path: rest, fields: [], ties: [], every: 0, finds: null }); if (!at.kind || M.KINDS[at.kind].as !== 'object') no(ln, Sx('SayAListSaysAfterItsNameWhichKindOfOursItsRowsA7ed5', "a list says after its name which kind of ours its rows are, such as {Listings} or {Guests}")); continue; }
    const key = part ? '' : M.keyBorn(u.born), kind = part || key ? '' : kindOf(u.born);
    if (!part && !key && !kind) { if (rest) no(ln, Sx('SayThisIsNoPartOfAConnectorNoFieldAndNoKind53vu', "this is no part of {a connector}, no field and no kind")); continue; }
    if (!at) { no(ln, Sx('SayThisBelongsUnderAList430e', "this belongs under a list")); continue; }
    if (part === 'every') at.every = Math.max(0, Math.round(N(rest)) || 0); else if (part === 'finds') at.finds = { fields: named.map(x => M.keyBorn(x.born)).filter(Boolean), names: namesIn(rest) };
    else if (part === 'where' || part === 'unknown') { const field = named.length ? M.keyBorn(named[0].born) : ''; if (field && rest) at[part] = { field, says: rest }; else no(ln, Sx('SayItNamesOneOfOurFieldsAndWhatStandsThere64j1', "it names one of our fields, and what stands there")); }
    else if (part) at[part] = namesIn(rest); else if (!rest) no(ln, Sx('SayWhatTheAppCallsItIsMissing5ufk', "what the {app} calls it is missing")); else if (key) at.fields && at.fields.push({ key, names: namesIn(rest), ...(notIn(rest).length ? { not: notIn(rest) } : {}) }); else at.ties && at.ties.push({ kind, names: namesIn(rest) });
  }
  const lacks = (yes, why) => { if (!yes) out.wrong.push(why); };
  lacks(out.app, Sx('SayItDoesNotSayWhichAppItSpeaksTo26lo', "it does not say which {app} it speaks to")); lacks(out.address, Sx('SayItDoesNotSayAtWhichAddress1lta', "it does not say at which address"));
  lacks(out.lists.length || out.lookups.length, Sx('SayItNeitherListsAnythingNorLetsAnythingBeLooke50lp', "it neither lists anything nor lets anything be looked up"));
  for (const x of [out.tries, ...out.lists, ...out.lookups].filter(Boolean)) lacks(/^\//.test(x.path) && !/\/\.\.?(\/|$|\?)/.test(x.path), Sx('SayAPathBeginsWith633y', "a path begins with /: {}", x.path || '-'));
  for (const l of out.lists) { lacks(l.id || l.finds || (l.of && l.of.length > 1), Sx('SayAListSaysWhatTellsOneRowFromAnother3rfs', "a list says what tells one row from another: {}", l.path)); lacks(!l.finds || (l.finds.fields.length && l.finds.names.length), Sx('SayItDoesNotSayInWhichOfOurFieldsARowIsFoundAga48e9', "it does not say in which of our fields a row is found again: {}", l.path)); lacks(l.fields.length, Sx('SayAListSaysWhichOfOurFieldsItsRowsFill7u5y', "a list says which of our fields its rows fill: {}", l.path)); }
  lacks(!out.token || /^(\/|https:\/\/)/.test(out.token), Sx('SayAPathBeginsWith633y', "a path begins with /: {}", out.token)); lacks(!out.key || /^(\?\S+=|[A-Za-z][A-Za-z0-9-]*:\s*\S)/.test(out.key), Sx('SayAKeyIsSentInAHeaderNameValueOrBehindThePathN7dp3', "a key is sent in a header, Name: value, or behind the path, ?name=value"));
  return out;
}
/** The hosts a key goes to: that of its address, and of where a token is given */
const hostsOf = d => [...new Set([d.address, /^https:/.test(d.token) ? d.token.split('?')[0] : ''].filter(Boolean).map(a => new URL(a).host))];
/** What stands in double braces, filled in. "{{values}}" in quotes puts each of them in quotes; a name with a ? may be missing, and what holds it goes with it */
const fill = (s, vals) => String(s).replace(/"\{\{values\}\}"/g, () => (vals.values || []).map(v => '"' + String(v).replace(/["\\]/g, '') + '"').join(',')).replace(/\{\{([a-z0-9_]+)\??\}\}/gi, (m, k) => { const v = vals[k.toLowerCase()]; return v === undefined || v === null ? '' : Array.isArray(v) ? v.join(',') : String(v); });
/** An address from a path of a description, with what it is asked with. A part of the question that names something left out is left out whole */
function addressOf(base, path, vals = {}) {
  const [way, ask = ''] = String(path).split(/\?(.*)/s), lacks = p => [...p.matchAll(/\{\{([a-z0-9_]+)\?\}\}/gi)].some(([, k]) => [undefined, null, ''].includes(vals[k.toLowerCase()]));
  const parts = ask.split('&').filter(Boolean).filter(p => !lacks(p)).map(p => { const i = p.indexOf('='), k = i < 0 ? p : p.slice(0, i); return encodeURIComponent(k) + (i < 0 ? '' : '=' + encodeURIComponent(fill(p.slice(i + 1), vals))); });
  return base + way.split('/').map(p => (/\{\{/.test(p) ? encodeURIComponent(fill(p, vals)) : encodeURI(p))).join('/') + (parts.length ? '?' + parts.join('&') : '');
}
/** What each request carries: { headers, ask: what goes behind every path }. creds: what was typed, by field; token: what the app gave for it */
function sentWith(d, creds, token) {
  if (d.token) return { headers: { authorization: 'Bearer ' + token }, ask: '' }; if (!d.key) return { headers: {}, ask: '' };
  if (d.key[0] === '?') return { headers: {}, ask: d.key.slice(1).split('&').map(p => { const i = p.indexOf('='); return encodeURIComponent(p.slice(0, i)) + '=' + encodeURIComponent(fill(p.slice(i + 1), creds)); }).join('&') };
  const i = d.key.indexOf(':'), header = d.key.slice(0, i).trim().toLowerCase(), says = d.key.slice(i + 1).trim(), basic = /^Basic\s+(.*:.*)$/i.exec(says);
  return { headers: { [header]: basic ? 'Basic ' + Buffer.from(fill(basic[1], creds)).toString('base64') : fill(says, creds) }, ask: '' };
}
/** A row of a list as a record of ours (3900164.pmsmodel.js). `at`: the listing it is said of, where the app has none of its own */
function record(l, raw, at = null) {
  const fields = {}, options = {}, links = {}, says = v => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length);
  for (const { key, names, not = [] } of l.fields) {
    const c = M.choiceOf.get(key), to = c ? several : key === 'Currency' ? currency : key === 'CityLicenseHolder' ? holder : AS[(M.fieldOf.get(key) || {}).type] || AS.text, into = c ? options : fields; into[key] = c ? [] : undefined;
    for (const n of names) { const x = inside(raw, n), v = x === undefined || x === null || x === '' ? undefined : to(x); if (says(v) && !not.includes(String(v))) { into[key] = v; break; } }
  }
  for (const t of l.ties) links[t.kind] = t.names.flatMap(n => { const v = inside(raw, n); return (Array.isArray(v) ? v : [v]).map(x => word(x && typeof x === 'object' ? x.id : x)); }).filter(Boolean);
  if (l.of && !at) { at = { pms: word(inside(raw, l.of[0])), id: String(inside(raw, l.of[1]) ?? '').trim() }; if (!at.id || /\n/.test(at.id) || /\s/.test(at.pms)) return null; }      // (the number as it is given: a space in it counts)
  const id = at ? (at.pms || '-') + ' ' + at.id : word(first(raw, l.id)), people = (M.KINDS[l.kind] || {}).people; if (!id) return null;
  return { id, ...(at ? { at } : {}), name: word(first(raw, l.name)) || '', fields, options, links, ...(people ? { emails: [fields.Email].filter(Boolean), phones: [fields.Phone].filter(Boolean) } : {}) };
}
/** Which row is said of which listing: [{ raw, at }], one for each listing that holds a number a row has. Its fields are looked in in their order, and of several rows of one number the last counts. A
    listing with none is said to be unknown there, where the description says how (raw: null). held: [{ at: { pms, id }, values: { field: what it holds } }] */
function meet(l, rows, held) {
  const by = new Map(); for (const raw of rows) { const v = bare(first(raw, l.finds.names)); if (v) by.set(v, raw); }
  return held.map(h => { const raw = l.finds.fields.map(f => by.get(bare(h.values[f]))).find(Boolean); return raw ? { raw, at: h.at } : l.unknown ? { raw: null, at: h.at } : null; }).filter(Boolean);
}

/* ---------- a description, as an adapter ---------- */
/** @param {any} d what `read` gave @param {{ born: string, name: string, cover?: string }} app @param {{ call?: any, sleep?: any, now?: () => number, gap?: number }} [more] */
function adapter(d, app, { call = outbound.call, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now, gap = Math.ceil(60000 / (d.minute || MOST.minute)) } = {}) {
  const laneFor = lanes({ gap, sleep, now }), who = app.name, asks = d.needs.map(b => ({ key: b, born: b }));
  const markOf = (as, creds) => crypto.createHash('sha256').update(as + d.needs.map(b => String(creds[b] ?? '')).join('\n')).digest('hex'), ringOf = creds => markOf(app.born + '\n', creds).slice(0, 24);      // an account that does not say who it is is told apart by its key, which is not kept in it
  const looksRight = c => (d.needs.every(b => String(c[b] ?? '').trim()) ? '' : Sx('SayFillInEverythingItAsksForFirst', "Fill in everything it asks for first"));
  // what the app said went wrong, in its own few words: about what it was asked, and never a key, should it ever repeat one
  const saidBy = (b, creds) => { const e = b && typeof b === 'object' ? b.desc || (b.error && typeof b.error === 'object' ? b.error.message : b.error) || b.message : '', keys = Object.values(creds).map(String).filter(k => k.length > 3); return typeof e === 'string' ? keys.reduce((t, k) => t.split(k).join('…'), e.replace(/\s+/g, ' ').trim()).slice(0, 200) : ''; };
  const refused = (s, more = {}) => new PmsError(s === 401 || s === 403 ? (d.steps.length ? Sx('SayDidNotAcceptThisKey6njj', "{} did not accept this key. {}", who, d.steps[0]) : Sx('SayDidNotAcceptThisKey8mz7', "{} did not accept this key", who)) : s === 404 ? Sx('SayDoesNotHaveThat0ga6', "{} does not have that", who) : s === 429 ? Sx('SayKeptRefusingForBeingAskedTooOften8n0g', "{} kept refusing for being asked too often", who) : s ? Sx('SayAnswered2639', "{} answered {}", who, s) : Sx('SayDidNotAnswer50me', "{} did not answer", who), { kind: s === 401 || s === 403 ? 'pair' : s === 404 ? 'missing' : s === 429 ? 'busy' : s ? 'error' : 'network', status: s, ...more });
  async function issue(creds) {
    if (!d.token) return { token: ringOf(creds), until: now() + 3650 * 86400000 };
    const [at, form = ''] = d.token.split(/\?(.*)/s), r = await call(/^https:/.test(at) ? at : d.address + at, { method: 'POST', form: Object.fromEntries(form.split('&').filter(Boolean).map(p => { const i = p.indexOf('='); return [p.slice(0, i), fill(p.slice(i + 1), creds)]; })) });
    const got = r.status >= 200 && r.status < 300 && r.data ? r.data.access_token || r.data.token : ''; if (!got) throw r.status >= 200 && r.status < 300 ? new PmsError(Sx('SayGaveNoToken69up', "{} gave no token", who), { kind: 'pair' }) : refused(r.status === 400 ? 401 : r.status);
    return { token: String(got), until: now() + (N(r.data.expires_in) > 0 ? Math.max(60, N(r.data.expires_in) - 120) : 3000) * 1000 };
  }
  function open({ lane: key, token, renew = null, creds = {} }) {
    const lane = laneFor(String(key)), own = new URL(d.address).host; let held = token, renewed = false;
    // one request. What only reads is asked again where the app is away for a moment; a change that got no answer is not sent a second time, since the app may have taken it
    async function ask(method, path, vals = {}, body = undefined) {
      const read = method === 'GET';
      for (let n = 1; ; n++) {
        const s = sentWith(d, creds, held), full = /^https:/.test(path) ? path : addressOf(d.address, path, vals), url = s.ask ? full + (full.includes('?') ? '&' : '?') + s.ask : full;
        if (new URL(url).host !== own) throw new PmsError(Sx('SaySentUsOnToAnotherAddressAndAKeyGoesNowhereEl0y6t', "{} sent us on to another address, and a key goes nowhere else", who), { kind: 'error' });
        await lane.enter(); const r = await call(url, { method, headers: s.headers, ...(body === undefined ? {} : { body }), raw: true, ms: 60000 });
        if (r.status >= 200 && r.status < 300 && (!read || (r.data !== null && r.data !== undefined))) return r.data;
        if (r.status === 401 && d.token && renew && !renewed) { renewed = true; held = await renew(); continue; }
        if (r.status === 429) { lane.limited++; lane.until = Math.max(lane.until, now() + Math.min(120, N((r.headers || {})['retry-after']) || 5 * n) * 1000); if (n < 5) continue; }
        if (read && (r.status >= 500 || !r.status) && !r.refused && n < 3) { await sleep(800 * n); continue; }
        if (r.status >= 200 && r.status < 300) throw new PmsError(Sx('SayAnsweredWithSomethingThatIsNotJSON2k01', "{} answered with something that is not JSON", who), { kind: 'error', status: r.status, path: String(path).split('?')[0] });
        throw refused(r.status, { path: String(path).split('?')[0], said: saidBy(r.data, creds) });
      }
    }
    const get = (path, vals) => ask('GET', path, vals), send = (path, body, vals) => ask('POST', path, vals, body);
    return { get, send, spent: () => ({ requests: lane.made, limited: lane.limited }), ring: ringOf(creds), mark: as => markOf(as, creds) };
  }
  // the rows of a list, a page at a time. An app that gives the same page again has no other
  async function* pages(client, l, ctx = {}, most = MOST.pages) {
    const held = l.finds ? (await (ctx.holding || (async () => []))([...l.finds.fields, ...(l.where ? [l.where.field] : [])])).filter(h => l.finds.fields.some(f => h.values[f]) && (!l.where || bare(h.values[l.where.field]) === bare(l.where.says))) : null, wanted = held && /\{\{values\}\}/.test(l.path) ? [...new Set(held.flatMap(h => l.finds.fields.map(f => h.values[f])).filter(Boolean).map(v => String(v).trim()))] : null, all = [];
    for (let i = 0; i < (wanted ? wanted.length : 1); i += wanted ? MOST.values : 1) {
      const vals = { from: 0, page: 1, next: '', values: wanted ? wanted.slice(i, i + MOST.values) : [] }; let path = l.path, was = '';
      for (let n = 0; n < most; n++) {
        const data = await client.get(path, vals), rows = l.rows ? inside(data, l.rows[0]) : data;
        if (!Array.isArray(rows)) throw new PmsError(Sx('SayAnsweredWithNoListWhereItsDescriptionSaysOne48ff', "{} answered with no list where its description says one is", who), { kind: 'error' });
        const now$ = rows.length ? JSON.stringify(rows[0]).slice(0, 2000) : ''; if (!rows.length || now$ === was) break; was = now$;
        if (held) all.push(...rows); else yield rows;
        vals.from += rows.length; vals.page++; const next = l.next ? word(inside(data, l.next[0])) : '';
        if (l.next ? !next : !/\{\{(from|page)\}\}/.test(l.path)) break;
        if (/^https:/i.test(next)) path = next; else vals.next = next;
      }
    }
    if (held) yield meet(l, all, held);
  }
  async function account(client) {
    if (d.tries) { const data = await client.get(d.tries.path), id = word(first(data, d.tries.id)), name = word(first(data, d.tries.name)); return { id: id || client.ring, name: name || who, raw: { id: id || client.ring, name: name || who } }; }
    const l = d.lists.find(x => !x.finds); if (l && d.needs.length) for await (const _ of pages(client, l, {}, 1)) break;      // (a key is tried by asking for what it is for)
    const id = d.needs.length ? client.ring : 'everyone'; return { id, name: who, raw: { id, name: who } };
  }
  const listed = d.lists.map(l => ({ born: l.kind, pull: (client, ctx) => pages(client, l, ctx), shape: raw => (!l.finds ? record(l, raw) : raw.raw ? record(l, raw.raw, raw.at) : { ...record(l, {}, raw.at), fields: { [l.unknown.field]: l.unknown.says } }),
    read: async (client, ctx) => { for await (const rows of pages(client, l, ctx, 1)) { const more = l.next || /\{\{(from|page)\}\}/.test(l.path); return { total: rows.length, exact: !more || !!l.finds, sample: l.finds ? rows : rows.slice(0, 100) }; } return { total: 0, exact: true, sample: [] }; } }));
  const kinds = listed.length ? listed : [{ born: 'PMSAccount', read: async (c, ctx) => ({ total: 1, exact: true, sample: [ctx.account.raw] }), pull: async function* (c, ctx) { yield [ctx.account.raw]; }, shape: a => ({ id: a.id, fields: { AccountName: a.name } }) }];
  const acts = d.lookups.map(x => { const takes = [...x.path.matchAll(/\{\{([a-z0-9_]+\??)\}\}/gi)].map(m => m[1].toLowerCase()), key = ('look_up_' + x.path.split('?')[0].replace(/\{\{[^}]*\}\}/g, '').split('/').filter(Boolean).join('_').replace(/[^A-Za-z0-9_]/g, '')).toLowerCase().slice(0, 60);
    return { key, kind: kinds[0].born, guests: true, tells: x.does, takes: Object.fromEntries(takes.map(t => [t, ''])), run: async (client, given = {}) => ({ found: await client.get(x.path, Object.fromEntries(Object.entries(given).map(([k, v]) => [k.toLowerCase(), v]))) }) }; });
  // what this app calls a field of ours in the list of a kind: where a change of it is sent
  const calls = (kind, key) => { const l = d.lists.find(x => x.kind === kind), f = l && l.fields.find(x => x.key === key); return f && f.names.length ? f.names[0].join('.') : ''; };
  return { born: app.born, said: d.hashtag || '', calls, who, asks, looksRight, issue, keyed: !d.token, creds: true, keyless: !d.needs.length, adopts: d.lists.some(l => l.finds || l.of), hosts: hostsOf(d), steps: d.steps, where: '', open, account, kinds, ...(acts.length ? { acts } : {}),
    pace: Object.fromEntries((listed.length ? d.lists.map(l => [l.kind, l.every || MOST.every]) : [['PMSAccount', 1440]])) };
}

/* ---------- on Mench ---------- */
// on a developer's own machine every host is a stand-in of theirs: its name is the first part of the path there
const stoodIn = base => async (url, { method = 'GET', headers = {}, form, body } = {}) => {
  const u = new URL(url); try { const r = await fetch(base + '/' + u.host + u.pathname + u.search, { method, headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) }, ...(form ? { body: new URLSearchParams(form) } : body === undefined ? {} : { body: JSON.stringify(body) }) }); const text = await r.text(); let data = null; try { data = JSON.parse(text); } catch (e) { /* not JSON */ } return { status: r.status, data, text, headers: Object.fromEntries(r.headers.entries()) }; } catch (e) { return { status: 0, data: null }; }
};
/** approvers(): who may say where a key is sent. home(): the site itself */
module.exports = ({ q, home, approvers, base = '', log = () => {}, now = Date.now }) => {
  const call = base ? stoodIn(base) : outbound.call;
  let held = { at: -KEPT, stamp: '', by: new Map() }, asking = null, turn = 0;
  // who the names in a text are: by their numbers, or by the handles they go by today. A function that knows them
  async function whoIn(text) {
    const said = new Set(); for (const ln of Mench.tokenize(String(text || ''))) for (const s of ln.segs) if (s.ref && s.sign === '@') said.add(s.name);
    const ids = [...said].filter(n => /^\d+$/.test(n)).map(N), typed = [...said].filter(n => !/^\d+$/.test(n)), rows = [...(ids.length ? await mench.entities(q, { id: ids }, `u.id, u.handle, ${born.BORN('u')} AS born`) : []), ...(typed.length ? await mench.entities(q, { named: typed }, `u.id, u.handle, ${born.BORN('u')} AS born`) : [])];
    // (a handle somebody typed as it was before a rename is still the one it was born with)
    const births = typed.filter(t => !rows.some(r => r.handle.toLowerCase() === t.toLowerCase())), old = births.length ? await born.idsOf(q, births) : {};
    const by = new Map(rows.flatMap(r => [[String(r.id), r], [r.handle.toLowerCase(), r]]).map(([k, r]) => [k, { id: N(r.id), born: String(r.born).toLowerCase() }])); for (const [h, id] of Object.entries(old)) by.set(h, { id: N(id), born: h });
    return n => by.get(String(n).toLowerCase()) || null;
  }
  // Every connector described on Mench: the app's number → its description, with the intent it stands in. The newest counts where an app has several
  async function look() {
    const at = N(await born.idOf(q, 'ConnectorSpeaksTo')); if (!at) return { stamp: '', by: new Map() };
    const rows = await mench.intents(q, { with: { c: 'version' }, body: mench.SOME, if: `p.id IN (SELECT l.intent_in FROM mench.links l WHERE l.entity_in = :at AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL)`, given: { at } }, 'p.id, p.version, p.hashtag, p.body, p.creator, c.creator AS hand', 'p.id DESC');
    const may = new Set([N(home()), ...(await approvers()).map(N)]), by = new Map(); if (rows.length) await M.look(q);
    for (const r of rows) {
      if (!may.has(N(r.creator)) || !may.has(N(r.hand))) continue;
      const d = read(r.body, await whoIn(r.body)); if (!d.app || by.has(d.app)) continue;
      if (d.wrong.length) { log('[pms] #' + r.hashtag + ' describes a connector that cannot work: ' + d.wrong[0]); continue; }
      by.set(d.app, { ...d, intent: N(r.id), hashtag: r.hashtag, body: r.body });
    }
    return { stamp: rows.map(r => r.version).join('.') + '/' + [...by.keys()].join('.'), by };
  }
  /** What is described, kept for some seconds: { stamp: changes when any of it does, by: Map } */
  async function all() {
    if (now() - held.at < KEPT) return held;
    const mine = turn, one = asking = asking || look().then(got => { if (mine === turn) held = { at: now(), ...got }; }, e => { held = { ...held, at: now() }; log('[pms] the connectors described on Mench were not read: ' + String(e && e.message).slice(0, 160)); }).finally(() => { if (asking === one) asking = null; });
    await one; return mine === turn ? held : all();      // (one was written while they were read: what was read before it does not count)
  }
  const forget = () => { turn++; asking = null; held = { ...held, at: -KEPT }; }, made = new Map();
  /** The adapter of an app whose connector is described: kept while its description stands @param {any} d @param {any} app */
  const adapterOf = (d, app, on = null) => { const key = d.intent + ':' + JSON.stringify([d.body, app.name]), had = made.get(app.id); if (had && had.key === key) return had.adapter; const a = adapter(d, app, { call, now }), whole = on ? on(a, { now }) : a; made.set(app.id, { key, adapter: whole }); return whole; };      // (`on`: the program of an app that takes more than reading)
  /** a text that is to become a description, before it is one: what it says, and what in it cannot be meant */
  const check = async text => { await M.look(q); const d = read(text, await whoIn(text)), odd = d.needs.length ? await notTyped(d.needs) : []; for (const b of odd) d.wrong.push(Sx('SayNoKeyIsTypedInThisField4c38', "no key is typed in this field: {}", b)); return d; };
  // of these fields, by birth, the ones no key is typed in: what is typed in a field is kept as a credential only where the list @PMSCredentials has it
  const notTyped = async births => { const at = await born.idsOf(q, ['PMSCredentials', ...births]), list = N(at.pmscredentials), held = new Set((list ? await mench.links(q, { entity_in: list, type: INCLUDE, alone: true }, 'l.entity_out AS id') : []).map(r => N(r.id))); return births.filter(b => !held.has(N(at[b]))); };
  /** why an intent is not kept that says how an app is asked, and cannot work, or '': of somebody whose word counts. What anybody else writes of one describes nothing */
  async function refusal(run, { me, text, parsed }) {
    const at = N(await born.idOf(q, 'ConnectorSpeaksTo')); if (!at || !parsed.refs.some(r => r.sign === '@' && r.node && N(r.node.id) === at) || !(await approvers()).map(N).includes(N(me.id))) return '';
    const d = await check(text); return d.app && d.wrong.length ? Sx('SayThisConnectorCannotWorkYet0uwp', "This {connector} cannot work yet: {}", d.wrong[0]) : '';
  }
  // the listings of some connections, each with what it holds in these fields: what an app with no listings of its own is asked about. As { at: { pms, id }, values }
  async function holding(sources, E, keys) {
    const kind = N(E.kind.get('Listings')), fields = new Map(keys.map(k => [N(E.field.get(k)), k]).filter(([id]) => id)), by = new Map(sources.map(s => [N(s.id), s])), out = new Map(); if (!kind || !fields.size || !by.size) return [];
    for (const r of await mench.links(q, { entity_in: kind, creator: [...by.keys()], type: INCLUDE, entity_out: mench.SOME, num: mench.SOME, alone: true }, 'l.entity_out AS id, l.creator, l.value', 'l.id')) out.set(N(r.id), { at: { pms: by.get(N(r.creator)).names[0], id: String(r.value || '').split('\n')[0] }, values: {} });
    for (const l of out.size ? await mench.links(q, { entity_in: [...fields.keys()], entity_out: [...out.keys()], creator: [...by.keys()], type: INCLUDE, alone: true }, 'l.entity_in, l.entity_out, l.value', 'l.id') : []) out.get(N(l.entity_out)).values[fields.get(N(l.entity_in))] = String(l.value || '');
    return [...out.values()].filter(h => keys.some(k => h.values[k]));
  }
  return { all, adapterOf, check, refusal, forget, holding, notTyped, call };
};
// what says where a key goes: no API key adds one of these to an intent, or changes what it says there (publish.js, guardWith)
const KEYS = ['ConnectorSpeaksTo', 'ConnectorAddress', 'ConnectorKey', 'ConnectorToken'];
Object.assign(module.exports, { read, record, meet, addressOf, sentWith, hostsOf, adapter, kindOf, stoodIn, PARTS, KEYS });
