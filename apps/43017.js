// App 43017 on mench.com: Guesty (@Guesty).
// Guesty, the first PMS the PMS Importer speaks to (apps/3900164.js). This file knows how to ask Guesty, and how not to ask too
// often. It never touches Mench and keeps nothing: the pair, and the token Guesty gives for it, are handed in and
// handed back, and apps/3900164.js keeps them on the connection as private values.
//
//   The pair     a client ID and a client secret, made in Guesty under Integrations. There is one scope, and it reads and
//                writes the whole account.
//   The token    the pair is exchanged for a token that lasts 24 hours. Guesty gives one pair five tokens a day at most,
//                so a token is asked for once and used until an hour before it ends. A server that restarts must not ask
//                again: that is why the token is handed back to be kept.
//   The limits   15 requests a second, 120 a minute and 5,000 an hour for the whole account, whoever asks, and more than
//                15 at once is refused at once. Other tools use the same account (a spreadsheet, for one). So every
//                request to one account goes through one lane here: one a second (half the minute's limit), two at once
//                at most, slower when Guesty says little is left, and still for as long as Guesty says after a 429.
'use strict';
const lanes = require('./3900164.lanes');
const crypto = require('crypto');
const TALKS = require('../numbers')({ after: ['DaysAConversationIsReadAfterAStay', 86400000], fresh: ['DaysANewConversationIsRead', 86400000], again: ['HoursBetweenReadsOfAConversation', 3600000] });      // how long a conversation is still asked for anew, and how often
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { AIRBNB, BOOKING, VRBO } = require('../ids'), M = require('./3900164.pmsmodel');
// What Guesty calls a thing, and what that is on Mench: the skill #KnowWhatGuestyMeans, a line for each (theirwords.js). A word that begins to be
// said otherwise is added there. No list of Guesty's words is typed here: only the names of its lines
const G = require('../theirwords').of('KnowWhatGuestyMeans', {
  which: { channel: 'booked through', built: 'a listing is', status: 'a reservation is', rated: 'a guest rates', closed: 'a night is closed by', shut: 'a night is closed for', state: 'a reservation is made as', ended: 'a reservation is ended by', call: 'a call is about' },
  means: { booked: 'a night is booked', itself: 'a night is closed by a rule', gone: 'a call says that it is gone', folio: 'a call is about money alone', refused: 'a call it may refuse to make', finished: 'a task is finished', off: 'a task is called off', working: 'a task is under way',
    guest: 'a message is from the guest', host: 'a message is from the host', alone: 'a message is for the host alone', log: 'a message is a line of the log',
    number: 'a field holds a number', date: 'a field holds a date', booking: 'a field belongs to a reservation',
    exempt: 'a license form asks for an exemption', first: 'a license form asks for the first name', last: 'a license form asks for the last name', reg: 'a license form asks for a registration',
    ends: 'a license form asks for its last day', address: 'a license form asks for an address', license: 'a license form asks for its number' },
  may: { yes: 'a field holds yes or no' } }, () => require('./43017.words.test.json'));
// Which name of Guesty's fills which field here: the skill #KnowWhichFieldOfGuestyIsWhich, a line for each (apps/3900164.theirfields.js). What is typed below is only what no name alone says
const F = require('./3900164.theirfields')('KnowWhichFieldOfGuestyIsWhich', { listing: 'a listing has', takes: 'a listing takes', reservation: 'a reservation has', person: 'somebody has', address: 'their address has', owner: 'an owner has', team: 'a colleague has', guest: 'a guest has', task: 'a task has', complex: 'a complex has', account: 'the account has' });
const PAGE_OF = { [AIRBNB]: 'airbnb', [BOOKING]: 'booking', [VRBO]: 'vrbo' };      // the booking sites whose page of a listing is known by its id there
const MENU = require('./3900264.menus');      // what a person chooses from when a booking is made or ended and a night is closed
/** What Guesty calls each choice of a menu, by the key the code has for it: only those that stand on a line of that kind @param {string} kind @param {Record<string, string>} menu @returns {Record<string, string>} */
const called = (kind, menu) => Object.fromEntries(Object.entries(menu).filter(([k]) => k !== '_').map(([k, born]) => [k, G.said(kind, born)]).filter(([, word]) => word));
const WHYS = require('./7664904.menus').MultiCalendarBlocks, CLOSED = Object.fromEntries(Object.entries(WHYS).filter(([k]) => k !== '_').map(([k, born]) => [String(born).toLowerCase(), k])), WHY = require('../named')(Object.fromEntries(Object.entries(WHYS).filter(([k]) => k !== '_')));      // why a night is closed, by the entity that says it, and as a link names it

const BASE = 'https://open-api.guesty.com/v1', TOKEN_URL = 'https://open-api.guesty.com/oauth2/token';
const waitAtMost = ms => typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;
const N = Number;

// What went wrong, in words a member can read. kind: 'pair' (the pair is not accepted), 'tokens' (no token left today),
// 'refused' (this account is not offered that list), 'missing', 'busy' (still limited after waiting), 'network', 'error'.
class PmsError extends Error { constructor(message, more = {}) { super(message); Object.assign(this, more); } }

// A channel's listing id can be a whole number of 19 digits, more than a JavaScript number holds: such numbers are kept
// exact, as text. What stands inside a string is left alone.
const parse = text => JSON.parse(String(text).replace(/"(?:[^"\\]|\\.)*"|(?<![\d.eE+\-])(\d{16,})(?![\d.eE])/g, (m, big) => big ? '"' + big + '"' : m));

// A message as its intent holds it, whichever app it came from: when it was sent, by whom and which way in its first line, then its words, and how many files came with it (3541686.js, read)
const spoken = (at, who, via, words, files = 0) => '[' + [at ? String(at).slice(0, 16).replace('T', ' ') + ' UTC' : '', who, via].filter(Boolean).join(' · ') + ']\n' + (words || Sx('SayNoWords4xjg', "(no words)")) + (!files ? '' : '\n' + (files === 1 ? Sx('Say1Attachment6c5g', "(1 attachment)") : Sx('SayAttachments4900', "({} attachments)", files)));

module.exports = ({ fetch: ask = globalThis.fetch, base = BASE, tokenUrl = TOKEN_URL, perMinute = 60, atOnce = 2,
  sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now, note = () => {} } = {}) => {
  const laneFor = lanes({ gap: Math.ceil(60000 / perMinute), atOnce, sleep, now });      // one for each account (apps/3900164.lanes.js)

  // What a member is asked for, by the handles the fields were born with on Mench.
  const asks = [{ key: 'clientId', born: 'ClientID' }, { key: 'clientSecret', born: 'ClientSecret', secret: true }];
  const looksRight = c => !/^[A-Za-z0-9]{8,80}$/.test(String(c.clientId || '')) ? Sx('SayThatDoesNotLookLikeAGuestyClientID87gm', "That does not look like {a Guesty} client ID")
    : !/^[A-Za-z0-9_\-.~+/=]{20,300}$/.test(String(c.clientSecret || '')) ? Sx('SayThatDoesNotLookLikeAGuestyClientSecret9t1a', "That does not look like {a Guesty} client secret") : '';

  // The pair for a token. { token, until }: `until` is when to stop using it, an hour before Guesty ends it.
  async function issue(c) {
    let res, text = '';
    try {
      res = await ask(tokenUrl, { method: 'POST', signal: waitAtMost(30000), headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'client_credentials', scope: 'open-api', client_id: String(c.clientId), client_secret: String(c.clientSecret) }).toString() });
      text = await res.text();
    } catch (e) { throw new PmsError(Sx('SayGuestyDidNotAnswerTryAgainInAMoment9vy1', "{Guesty} did not answer. Try again in a moment"), { kind: 'network' }); }
    if (res.status === 429) {
      const s = N(res.headers.get('ratelimit-reset')) || N(res.headers.get('retry-after')) || 0, hours = Math.ceil(s / 3600);
      throw new PmsError(s <= 0 ? Sx('SayGuestyGivesOnePairFiveTokensADayAndThisPairH2dvp', "{Guesty} gives one pair five tokens a day, and this pair has had them. A pair made only for {Mench} has five of its own")
        : hours > 1 ? Sx('SayGuestyGivesOnePairFiveTokensADayAndThisPairH40rl', "{Guesty} gives one pair five tokens a day, and this pair has had them. The next one comes in about {} hours. A pair made only for {Mench} has five of its own", hours)
        : Sx('SayGuestyGivesOnePairFiveTokensADayAndThisPairH0e9d', "{Guesty} gives one pair five tokens a day, and this pair has had them. The next one comes in about an hour. A pair made only for {Mench} has five of its own"), { kind: 'tokens', status: 429 });
    }
    if (res.status === 400 || res.status === 401 || res.status === 403) throw new PmsError(Sx('SayGuestyDidNotAcceptThisClientIDAndSecret3n2j', "{Guesty} did not accept this client ID and secret"), { kind: 'pair', status: res.status });
    if (res.status < 200 || res.status >= 300) throw new PmsError(Sx('SayGuestyAnsweredWhenAskedForATokenTryAgainInAM9cl1', "{Guesty} answered {} when asked for a token. Try again in a moment", res.status), { kind: 'error', status: res.status });
    let got = null; try { got = JSON.parse(text); } catch (e) { /* said below */ }
    if (!got || !got.access_token) throw new PmsError(Sx('SayGuestyGaveNoTokenTryAgainInAMoment810l', "{Guesty} gave no token. Try again in a moment"), { kind: 'error' });
    const life = Math.max(600, (N(got.expires_in) || 86400) - 3600);
    return { token: String(got.access_token), until: now() + life * 1000 };
  }

  // A way to ask one account. `lane` names the account (its connection), `renew` is asked for a new token when Guesty
  // stops taking this one, once: a pair has few tokens a day.
  function open({ lane: laneKey, token, renew = null }) {
    const lane = laneFor(String(laneKey));
    let renewed = false;
    const note = res => {                                    // what Guesty says is left: with little left, the whole lane waits for some to come back
      const left = n => { const v = res.headers.get('x-ratelimit-remaining-' + n); return v === null || v === '' || isNaN(N(v)) ? null : N(v); };
      const m = left('minute'), h = left('hour');
      if (m !== null && m < 12) lane.until = Math.max(lane.until, now() + 5000);
      if (h !== null && h < 120) lane.until = Math.max(lane.until, now() + 60000);
    };
    async function get(path, query = {}) {
      const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)])).toString();
      const url = base + path + (qs ? '?' + qs : '');
      for (let attempt = 1; ; attempt++) {
        let res, text = '';
        await lane.take();
        try { await lane.enter(); res = await ask(url, { headers: { authorization: 'Bearer ' + token, accept: 'application/json' }, signal: waitAtMost(90000) }); text = await res.text(); }      // an answer that never comes is given up on, and asked for again
        catch (e) { res = null; }
        finally { lane.give(); }
        if (!res) { if (attempt >= 4) throw new PmsError(Sx('SayGuestyDidNotAnswer', "{Guesty} did not answer"), { kind: 'network', path }); await sleep(800 * attempt); continue; }
        note(res);
        if (res.status >= 200 && res.status < 300) { if (!text) return null; try { return parse(text); } catch (e) { throw new PmsError(Sx('SayGuestyAnsweredWithSomethingThatIsNotJSON36vj', "{Guesty} answered with something that is not JSON"), { kind: 'error', path, status: res.status }); } }
        if (res.status === 429) {                              // the whole lane stands still for as long as Guesty asks
          const s = N(res.headers.get('retry-after'));
          lane.limited++; lane.until = Math.max(lane.until, now() + Math.min(120, s > 0 ? s : 2 * attempt) * 1000 + 250);
          if (attempt >= 8) throw new PmsError(Sx('SayGuestyKeptRefusingForBeingAskedTooOften', "{Guesty} kept refusing for being asked too often"), { kind: 'busy', path, status: 429 });
          continue;
        }
        if (res.status === 401 && renew && !renewed) { renewed = true; token = await renew(); continue; }
        if (res.status >= 500 && attempt < 4) { await sleep(900 * attempt); continue; }
        throw new PmsError(Sx('SayGuestyAnswered36cc', "{Guesty} answered {}", res.status), { kind: res.status === 401 ? 'pair' : res.status === 403 ? 'refused' : res.status === 404 ? 'missing' : 'error', path, status: res.status });
      }
    }
    // Every page of a list that pages by skip and limit. `list` finds the rows in an answer.
    async function* pages(path, query = {}, { size = 100, list = r => (r && r.results) || (Array.isArray(r) ? r : []), most = Infinity } = {}) {
      for (let skip = 0, n = 0; n < most; n++, skip += size) {
        const answer = await get(path, { ...query, limit: size, skip }), rows = list(answer) || [];
        yield { rows, answer, last: rows.length < size || !!(answer && answer.pagination && answer.pagination.hasMore === false) };
        if (rows.length < size || (answer && answer.pagination && answer.pagination.hasMore === false)) return;
      }
    }
    // Every page of a list that pages by cursor (conversations, and the intents of one).
    async function* cursor(path, query = {}, { size = 100, list, most = Infinity } = {}) {
      for (let after = '', n = 0; n < most; n++) {
        const answer = await get(path, { ...query, limit: size || undefined, cursorAfter: after || undefined }), data = (answer && answer.data) || {}, rows = list(data) || [];      // size 0: a list that names no page size is asked without one
        after = (data.cursor && data.cursor.after) || '';
        yield { rows, answer, last: !after || !rows.length };
        if (!after || !rows.length) return;
      }
    }
    // A request that changes something at Guesty (a value of a listing, a subscription of its calls): paced like every other.
    // Asked again only where that cannot do a thing twice: when Guesty asked to wait, and a PUT that got no answer (it says the
    // same thing each time). What Guesty says of a refusal is kept on the error as `said`, for the member, and never logged.
    // `plain401`: a 401 here is Guesty's answer to what was asked (it declines a booking on taken dates that way), so no
    // new token is asked for: a pair has five a day. `once`: not even a PUT is sent again (a booking that is changed: what
    // Guesty tells its guest of a change it tells each time).
    async function send(method, path, body, { plain401 = false, once = false } = {}) {
      const url = base + path;
      for (let attempt = 1; ; attempt++) {
        let res, text = '';
        await lane.take();
        try { await lane.enter(); res = await ask(url, { method, headers: { authorization: 'Bearer ' + token, accept: 'application/json', ...(body === undefined ? {} : { 'content-type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body), signal: waitAtMost(60000) }); text = await res.text(); }
        catch (e) { res = null; }
        finally { lane.give(); }
        if (!res) { if (method === 'PUT' && !once && attempt < 3) { await sleep(800 * attempt); continue; } throw new PmsError(Sx('SayGuestyDidNotAnswer', "{Guesty} did not answer"), { kind: 'network', path }); }
        note(res);
        if (res.status >= 200 && res.status < 300) { if (!text) return null; try { return parse(text); } catch (e) { return null; } }
        if (res.status === 429 && attempt < 6) { const w = N(res.headers.get('retry-after')); lane.limited++; lane.until = Math.max(lane.until, now() + Math.min(120, w > 0 ? w : 2 * attempt) * 1000 + 250); continue; }
        if (res.status === 401 && renew && !renewed && !plain401) { renewed = true; token = await renew(); continue; }
        let said = ''; try { const j = JSON.parse(text), m = j && (j.message || (j.error && (j.error.message || j.error))); said = typeof m === 'string' ? m.replace(/\s+/g, ' ').trim().slice(0, 200) : ''; } catch (e) { said = ''; }
        throw new PmsError(Sx('SayGuestyAnswered36cc', "{Guesty} answered {}", res.status), { kind: res.status === 401 && !plain401 ? 'pair' : res.status === 403 ? 'refused' : res.status === 404 ? 'missing' : res.status === 429 ? 'busy' : 'error', path, status: res.status, said });
      }
    }
    return { get, send, pages, cursor, spent: () => ({ requests: lane.made, limited: lane.limited }) };
  }

  // Who the pair belongs to: the account's id and name.
  async function account(client) {
    const me = await client.get('/accounts/me');
    const id = me && (me._id || me.id || (me.account && me.account._id));
    if (!id) throw new PmsError(Sx('SayGuestyDidNotSayWhichAccountThisIs', "{Guesty} did not say which account this is"), { kind: 'error' });
    return { id: String(id), name: String((me && (me.name || me.title || me.companyName)) || '').slice(0, 120), raw: me };
  }

  /* ---------- what an account holds: counted for a preview, and read whole for an import ---------- */
  // Each kind is read its own way: Guesty's lists do not answer alike.
  //   read    for a preview: { total, exact, sample }: how many there are (exact, or at least that many) and up to a page of them
  //   pull    for an import: every one of them, a page at a time, as Guesty gives them
  //   shape   one of them as a record of the one shape every PMS is brought into (apps/3900164.pmsmodel.js). A kind with no shape is
  //           counted and not imported yet
  const arr = r => Array.isArray(r) ? r : (r && (r.results || r.data || r.customFields || r.tags)) || [];
  const counted = (path, query, { list = r => (r && r.results) || [], total = r => r && (r.count ?? r.total ?? r.totalCount), size = 100 } = {}) => async c => {
    const r = await c.get(path, { ...query, limit: size, skip: 0 }), rows = list(r) || [], n = N(total(r));
    return { total: n >= 0 ? Math.max(n, rows.length) : rows.length, exact: n >= 0 || rows.length < size, sample: rows };
  };
  const walked = (path, query, { list, size = 100, most = 300 } = {}) => async c => {
    let total = 0, sample = [], ended = false;
    for await (const page of c.pages(path, query, { size, list, most })) { if (!sample.length) sample = page.rows; total += page.rows.length; ended = page.last; }
    return { total, exact: ended, sample };
  };
  const whole = (path, list = arr) => async c => { const rows = list(await c.get(path)) || []; return { total: rows.length, exact: true, sample: rows.slice(0, 100) }; };
  const all = (path, query, more) => async function* (c) { for await (const page of c.pages(path, query, more)) yield page.rows; };
  const once = (path, list = arr) => async function* (c) { yield list(await c.get(path)) || []; };

  // A guest's passport and identity numbers are never asked for: nothing on Mench has a use for them.
  const GUEST_COLUMNS = 'id fullName firstName lastName guestEmail guestOtherEmails guestPhone guestOtherPhones guestHometown address nationality preferredLanguage birthday gender tags notes goodToKnowNotes allergies interests dietaryPreferences returningGuest lastCommunicationDate marketingConsent';
  const TASK_COLUMNS = 'id taskTitle status type listing reservation scheduledFor endTime canStartAfter mustFinishBefore assignee';
  const CHANNEL_FIELDS = '_id platform', channelOnly = i => i && typeof i === 'object' ? { _id: i._id, id: i.id, platform: i.platform } : i;      // of a connection to a booking site, only which site it is
  const LISTING_FIELDS = () => [...new Set(['_id', 'accountId', 'type', 'tags', 'propertyType', 'roomType', 'picture', 'pictures', 'amenities', 'integrations', 'owners', 'mtl', 'customFields', 'checkInInstructions', ...F.asks('listing')])].join(' ');
  const reviews = r => { const d = r && (r.data || r); return Array.isArray(d) ? d : (d && (d.reviews || d.results)) || []; };

  /* ---------- Guesty's answers, in the one shape ---------- */
  const first = (...vs) => vs.find(v => v !== undefined && v !== null && v !== '');
  const pick = (o, ...path) => path.reduce((v, k) => (v === null || v === undefined ? undefined : v[k]), o);
  const list = v => Array.isArray(v) ? v : v === undefined || v === null || v === '' ? [] : [v];
  const idOf = v => v && typeof v === 'object' ? first(v._id, v.id) : v;
  const ids = (...vs) => [...new Set(vs.map(idOf).filter(v => v !== undefined && v !== null && v !== '').map(String))];      // every id named, each once, in the order they came
  const words = v => list(v).flat().filter(x => typeof x === 'string' && x.trim()).map(x => x.trim());
  const picture = p => typeof p === 'string' ? p : p && typeof p === 'object' ? first(p.large, p.regular, p.original, p.thumbnail) : undefined;
  const val = v => v && typeof v === 'object' && !Array.isArray(v) ? first(v.children, v.status, v.type, v.date, v.value, v.title, v.name) : v;      // a column of the task list comes wrapped, as the first previews of real accounts showed: { children }, { status }, { type }, { date }. What it wraps is the value
  // the booking site or the way a booking came, by the name Mench knows it by; one it has no line for, by Guesty's own word
  const channel = s => (G.which('channel', s) || { name: String(s || '').trim().slice(0, 60) }).name;
  const title = s => String(s || '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b[a-z]/g, m => m.toUpperCase()).slice(0, 60);
  const statusOf = s => (G.which('status', s) || { name: title(s) }).name;      // (the option it stands for is found by every name it was ever called: apps/3900164.pmsimport.js)
  const isOff = s => (G.which('status', s) || {}).born === 'pmsreservationcanceled';
  // The other addresses or numbers of somebody, where there really is another: Guesty gives the first one again among them, now and then written another way
  const others = (all, plain) => { const seen = new Set([plain(all[0] || '')]); return all.slice(1).filter(x => { const k = plain(x); return k && !seen.has(k) && !!seen.add(k); }); };
  const digits = x => { const d = String(x).replace(/\D/g, ''); return d.length === 10 ? '1' + d : d; };
  // Someone, whatever part they have in the account. `name`, `emails` and `phones` are what the same person is found again by.
  function person(o, kind, as = {}) {
    const emails = words([o.email, o.guestEmail, o.emails, o.guestOtherEmails]), phones = words([o.phone, o.guestPhone, o.phones, o.guestOtherPhones]);
    const full = first(o.fullName, [o.firstName, o.lastName].filter(x => typeof x === 'string' && x.trim()).join(' ').trim(), typeof o.name === 'string' ? o.name : undefined);
    const a = [o.address, o.personalAddress].find(x => x && typeof x === 'object') || {}, line = [o.address, o.personalAddress].find(x => typeof x === 'string' && x.trim());
    const { ReturningGuest, LastCommunication, ...said } = { ...F.read('person', o), ...F.read('address', a), ...F.read(kind, o, as) };      // (these two are what the bookings and the messages say already: apps/3900164.pmsimport.js, print)
    return { id: first(o._id, o.id), name: full || '', emails, phones, resting: { OtherEmails: [...new Set(emails.slice(1))], OtherPhones: [...new Set(phones.slice(1))], ...(kind === 'guest' ? { ReturningGuest, LastCommunication } : {}) },
      fields: { FullName: full, Email: emails[0], OtherEmails: others(emails, x => String(x).trim().toLowerCase()), Phone: phones[0], OtherPhones: others(phones, digits),
      Address: first(line, a.full, a.fullAddress, [a.street, said.City, said.State, said.PostalCode, said.Country].filter(Boolean).join(', ')), Picture: picture(o.picture), ...said } };
  }
  const owner = o => person(o, 'owner', { BusinessType: val }), teamUser = o => person(o, 'team'), guest = g => person(g, 'guest', { Language: v => words(v).join(', ') });
  // A listing's page on each booking site, from its connections to them. Airbnb's and Vrbo's are made from the listing's id
  // there when Guesty keeps no address; Booking.com's cannot be, so its id stands in.
  // What Guesty says of a listing's connection to a booking site, by the names of its fields alone, never a value: told
  // once for each shape met, so the state a channel is in there can be read once it is known which field says it (the
  // Channels app). A name that is not plain letters and digits is left out.
  const shapes = new Set(), fieldNames = o => Object.keys(o).filter(k => /^[A-Za-z0-9_]{1,40}$/.test(k)).sort().slice(0, 40);
  function shapeSeen(ig) {
    if (shapes.size >= 12) return;
    const inner = typeof ig.platform === 'string' && ig[ig.platform] && typeof ig[ig.platform] === 'object' ? fieldNames(ig[ig.platform]) : [];
    const shape = (channel(ig.platform) || 'a channel') + ': ' + fieldNames(ig).join(', ') + (inner.length ? '; inside its own part: ' + inner.join(', ') : '');
    if (!shapes.has(shape)) { shapes.add(shape); note('[guesty] a listing\'s connection to a booking site carries these fields (names only): ' + shape); }
  }
  function channelLinks(l) {
    const out = {};
    for (const ig of list(l.integrations)) {
      if (!ig || typeof ig !== 'object') continue;
      shapeSeen(ig);
      const key = PAGE_OF[(G.which('channel', ig.platform) || {}).id];
      if (!key || out[key]) continue;
      const direct = first(ig.listingUrl, ig.externalUrl, ig.url, pick(ig, 'airbnb2', 'listingUrl'), pick(ig, 'airbnb2', 'url'), pick(ig, 'homeaway2', 'listingUrl'), pick(ig, 'homeaway2', 'url'), pick(ig, 'bookingCom', 'listingUrl'), pick(ig, 'bookingCom', 'url'));
      const ext = first(ig.externalId, ig.id, ig.listingId, pick(ig, 'airbnb2', 'id'), pick(ig, 'airbnb2', 'listingId'), pick(ig, 'homeaway2', 'id'), pick(ig, 'homeaway2', 'listingId'), pick(ig, 'homeaway2', 'unitId'), pick(ig, 'bookingCom', 'id'), pick(ig, 'bookingCom', 'hotelId'), pick(ig, 'bookingCom', 'roomId'));
      out[key] = typeof direct === 'string' && /^https?:\/\//i.test(direct) ? direct : ext && key === 'airbnb' ? 'https://www.airbnb.com/rooms/' + ext : ext && key === 'vrbo' ? 'https://www.vrbo.com/' + ext : ext ? Sx('SayID2u98', "ID: {}", ext) : undefined;
    }
    return out;
  }
  // Where a listing stands on each booking site, in Guesty's own word for it: the `status` of the part a connection keeps
  // for its site (hopper.status, airbnb2.status, bookingCom.status, homeaway2.status ...; Airbnb's approvalStatus where it
  // has no status). One line a site: "hopper: COMPLETED". A listing can hold two connections to one site (Airbnb's old and
  // new, airbnb and airbnb2): each word is kept, "Airbnb: NOT_STARTED, COMPLETED", and the Channels app reads the best of
  // them. The words are a short list Guesty keeps, never a guest's or a key: each pair is told once to the log, so the
  // Channels app can be checked against what Guesty says (COMPLETED, IN_PROGRESS, NOT_STARTED, FAILED, DISCONNECTED ...).
  const statesSeen = new Set();
  function channelStates(l) {
    const by = new Map();
    for (const ig of list(l.integrations)) {
      if (!ig || typeof ig !== 'object') continue;
      const name = channel(ig.platform), own = typeof ig.platform === 'string' && ig[ig.platform] && typeof ig[ig.platform] === 'object' ? ig[ig.platform] : {};
      const ok = v => typeof v === 'string' && /^[A-Za-z0-9 _.-]{1,40}$/.test(v.trim());
      const word = [own.status, ig.status, own.approvalStatus].find(ok);
      if (!name || !word) continue;
      // Airbnb's approval as well as its status: both words are kept, and Channels reads the best of them
      const words = [word.trim(), ...((G.which('channel', ig.platform) || {}).id === AIRBNB && ok(own.approvalStatus) && own.approvalStatus.trim() !== word.trim() ? [own.approvalStatus.trim()] : [])];
      for (const w of words) {
        const pair = name + ': ' + w;
        if (!by.has(name)) by.set(name, []);
        if (!by.get(name).includes(w)) by.get(name).push(w);
        if (!statesSeen.has(pair) && statesSeen.size < 60) { statesSeen.add(pair); note('[guesty] a booking site\'s state, as Guesty words it: ' + pair); }
      }
    }
    return [...by].map(([name, words]) => name + ': ' + words.join(', ')).join('\n');
  }
  // A listing's licensing, as Guesty keeps it:
  //   propertyLicenseNumber, license.licenseNumber    the License number of its Owner & license page
  //   integrations[bookingCom].bookingCom.license      what Booking.com was given: information.contentData [{ name, value }], the
  //                                                    names its region's own (BC: Number, reg_num, F_Name, L_Name, Unit_Num ...;
  //                                                    Los Angeles: home_sharing_number ...; San Francisco: number, expiration_date;
  //                                                    an exemption: exempt_reg)
  //   integrations[airbnb2].airbnb2.permits             Airbnb's regulations, { regulatoryBody, regulationType, status }: no numbers
  // A field of an address (street, unit, postal code) is not a license number, nor is an approval.
  function licenseOf(l) {
    const out = {}, own = first(l.propertyLicenseNumber, pick(l, 'license', 'licenseNumber'));
    if (typeof own === 'string' && own.trim()) out.number = own.trim().slice(0, 120);
    for (const ig of list(l.integrations)) {
      if (!ig || typeof ig !== 'object') continue;
      const b = pick(ig, 'bookingCom', 'license'), p = pick(ig, 'airbnb2', 'permits');
      if (b && typeof b === 'object' && !out.booking) {
        out.booking = true;
        for (const d of list(pick(b, 'information', 'contentData'))) {
          if (!d || typeof d.name !== 'string') continue;
          const v = typeof d.value === 'string' ? d.value.trim() : d.value === undefined || d.value === null || typeof d.value === 'object' ? '' : String(d.value); if (!v) continue;
          const asks = ['exempt', 'first', 'last', 'reg', 'ends', 'address', 'license'].find(k => G.means(k, d.name));
          if (asks === 'exempt') out.exempt = v.slice(0, 120);
          else if (asks === 'first' || asks === 'last') out[asks] = v.slice(0, 60);
          else if (asks === 'reg') out.reg = v.slice(0, 120);
          else if (asks === 'ends') out.expires = /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : undefined;
          else if (asks === 'license' && !out.bnumber) out.bnumber = v.slice(0, 120);
        }
      }
      if (p && typeof p === 'object' && Array.isArray(p.regulations) && out.airbnb === undefined)
        out.airbnb = p.regulations.filter(r => r && typeof r.regulatoryBody === 'string').map(r => [r.regulatoryBody, r.regulationType, r.status].filter(x => typeof x === 'string' && x).join(' ').slice(0, 120)).join('\n');
    }
    return out;
  }
  // The values of the fields an operator added: Guesty cuts a long text short in `value` and gives it whole in `fullText`.
  const customValues = rows => list(rows).filter(x => x && typeof x === 'object').map(x => ({ id: first(x.fieldId, pick(x, 'customField', '_id'), pick(x, 'customField', 'id'), x._id, x.id), value: val(first(x.fullText, x.value)) })).filter(x => x.id);
  // A listing's license as its fields (PMSLicenses: a part of Listings, read by itself)
  function licenseRec(l) {
    if (!l || !l._id) return null;
    const lic = licenseOf(l);
    return { id: String(l._id), fields: { LicenseNumber: lic.number, BookingLicenseNumber: lic.bnumber, BookingRegistration: lic.reg, BookingLicenseExpires: lic.expires,
      BookingLicenseHolder: [lic.first, lic.last].filter(Boolean).join(' ') || undefined, BookingLicenseExempt: lic.exempt, AirbnbRegistration: lic.airbnb || undefined } };
  }
  function listing(l) {
    if (l.unchanged) return { id: l._id, unchanged: true };
    const at = channelLinks(l), ci = l.checkInInstructions || {};
    const built = G.which('built', l.type), parent = (built || {}).born === 'pmslistingtypesub' || l.mtl ? first(pick(l, 'mtl', 'p'), pick(l, 'mtl', 'parent'), pick(l, 'mtl', 'parentId'), l.parentId) : undefined;
    const told = v => typeof v === 'string' ? v : v && typeof v === 'object' ? first(v.instructions, v.text, v.description, v.type) : undefined;
    return { id: first(l._id, l.id), fields: { ...F.read('listing', l), CheckInInstructions: [told(ci.primaryCheckIn), told(ci.alternativeCheckIn), told(ci.notes)].filter(x => typeof x === 'string' && x.trim()).join('\n\n'),
      Picture: picture(l.picture), Pictures: list(l.pictures).map(picture).filter(x => typeof x === 'string').slice(0, 80).join('\n'), AirbnbLink: at.airbnb, BookingLink: at.booking, VrboLink: at.vrbo, ChannelStatus: channelStates(l) || undefined },
      options: { ListingType: [built ? built.name : title(l.type)], PropertyType: [title(l.propertyType)], RoomType: [title(l.roomType)], ListingTags: words(l.tags), Amenities: words(l.amenities), Channels: list(l.integrations).map(i => channel(i && i.platform)) },
      links: { HomeOwners: list(l.owners).map(idOf), Listings: [parent] }, custom: customValues(l.customFieldValues || l.customFields) };
  }
  function reservation(r) {
    const g = r.guest || {}, st = (Array.isArray(r.stay) && r.stay[0]) || {}, text = v => typeof v === 'string' ? v : undefined, some = v => N(v) || undefined;      // (no children, no infants and no pets are not written on every booking)
    const { FullyPaid, ...said } = F.read('reservation', r, { Children: some, Infants: some, Pets: some });
    return { id: first(r.reservationId, r._id, r.id), resting: { FullyPaid }, fields: { ...said, GuestName: first(g.fullName, [g.firstName, g.lastName].filter(Boolean).join(' ').trim()) },
      options: { ReservationStatus: [statusOf(r.status)], Channels: [channel(first(pick(r, 'integration', 'platform'), text(r.channel), text(r.source)))] },
      // every listing the booking names: the one it was made on, the unit it was given and, of a multi-unit, the listing that unit belongs to. Guesty names them
      // differently from list to list (listingId, unitId, unitTypeId, on the booking or on each part of its stay), so each is taken where it is found;
      // the import ties the booking to the ones it holds, and to a unit's multi-unit whether Guesty named it or not (apps/3900164.pmsimport.js, settle)
      links: { Listings: ids(r.listingId, st.listingId, pick(r, 'listing', '_id'), r.unitId, r.unitTypeId, r.lastStayListingId, ...list(r.stay).flatMap(x => x && typeof x === 'object' ? [x.listingId, x.unitId, x.unitTypeId] : []), pick(r, 'listing', 'mtl', 'p')),
        Guests: [first(r.guestId, g._id)] }, custom: customValues(r.customFields) };
  }
  /* ---------- what is brought in as an intent: a saved reply, a guest's review, a conversation ---------- */
  const text = v => typeof v === 'string' && v.trim() ? v : undefined;
  // Words that came as a web page (an email's body): its line breaks kept, its tags dropped.
  const plain = v => { let t = typeof v === 'string' ? v : ''; if (/<[a-z!\/][^>]*>/i.test(t)) t = t.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|tr|li|h[1-6])>/gi, '\n').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#0?39;|&apos;/gi, "'"); return t.replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(); };
  const tongue = v => { const m = /^[a-z]{2,3}(?=$|[-_])/i.exec(String(v || '').trim()); return m ? m[0].toLowerCase() : undefined; };
  // a time as Guesty or a booking site gives it. One written with no zone is read as UTC, wherever the server runs
  const when = v => { if (v === undefined || v === null || v === '') return undefined; const t = typeof v === 'string' && /^\d{4}-\d\d-\d\d[ T]\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(v.trim()) ? v.trim().replace(' ', 'T') + 'Z' : v;
    const d = new Date(typeof t === 'number' && t < 1e11 ? t * 1000 : t); return isNaN(d) ? undefined : d.toISOString(); };
  const num = v => { const n = typeof v === 'string' && v.trim() !== '' ? N(v) : v; return typeof n === 'number' && Number.isFinite(n) ? n : undefined; };
  const named = v => typeof v === 'string' ? text(v) : v && typeof v === 'object' ? text(first(v.name, v.title, v.label)) : undefined;
  // every id found among what a saved reply is kept for (its filters, its listings). One that is no listing of this account ties to nothing; the listings it leaves out are not named
  const idsIn = (v, out = [], depth = 0) => { if (depth > 6 || out.length >= 400) return out; if (typeof v === 'string') { if (/^[a-f0-9]{24}$/i.test(v) && !out.includes(v)) out.push(v); } else if (Array.isArray(v)) for (const x of v) idsIn(x, out, depth + 1);
    else if (v && typeof v === 'object') for (const x of Object.values(v)) idsIn(x, out, depth + 1); return out; };
  const savedReply = r => {
    return { id: first(r._id, r.id), title: first(text(r.question), text(r.title), text(r.name), Sx('SaySavedReply', "Saved {reply}")), text: plain(first(r.answer, r.body, r.text, r.message)), lang: tongue(r.language),
      fields: { ReplyFolder: named(r.folder), ReplyType: title(text(r.type)) || undefined, Language: text(r.language) }, links: { Listings: idsIn([r.filters, r.listingIds, r.listings, r.listingId]) } };
  };
  // A review reads its own way on each booking site. Airbnb: overall_rating out of 5, public_review, private_feedback and
  // category_ratings. Booking.com: scoring out of 10 and content (headline, positive, negative). Vrbo and Expedia:
  // starRatingOverall out of 5, starRatings, title and body. One with neither a rating nor a word is not brought in.
  // Every rating is brought to one scale, 1 to 10, whatever the site: five stars are doubled, a rating out of 10 stays as it
  // is. The site's own scale is kept beside it (RatingOutOf), so what the guest gave is not lost.
  // It says two days: when the guest wrote it, and when Guesty got it from the site (createdAtGuesty), which on Airbnb is once both sides wrote theirs, or two weeks later.
  const rated = name => M.keyBorn((G.which('rated', name) || {}).born);      // the field a rating belongs to
  // What a guest ticked beside their scores, as Airbnb names it (GUEST_REVIEW_HOST_POSITIVE_LOOKED_LIKE_PHOTOS): whether it pleased them, and what it says, in words
  const ticks = raw => { const out = { POSITIVE: [], NEGATIVE: [] }; for (const t of [raw.review_category_tags, ...list(raw.category_ratings).map(c => c && c.review_category_tags)].flatMap(list)) { const m = /^GUEST_REVIEW_HOST_(POSITIVE|NEGATIVE)_([A-Z0-9_]{2,60})$/.exec(String(t).trim()), says = m ? m[2].toLowerCase().replace(/_+/g, ' ').trim() : '';
    if (says) out[m[1]].push(says[0].toUpperCase() + says.slice(1)); } return out; };
  function review(v) {
    const raw = (v && v.rawReview && typeof v.rawReview === 'object' ? v.rawReview : {}), ch = channel(v.channelId), sc = raw.scoring && typeof raw.scoring === 'object' ? raw.scoring : null, fields = {}, said = [], { POSITIVE: liked, NEGATIVE: disliked } = ticks(raw);
    const marks = [], rate = (name, n) => { const key = rated(name), val = num(n); if (key && val !== undefined && fields[key] === undefined) { fields[key] = val; marks.push(key); } };
    for (const c of list(raw.category_ratings)) if (c && typeof c === 'object') { rate(c.category, c.rating); const note = text(c.comment); if (note) said.push(title(c.category) + ': ' + plain(note)); }
    for (const [k, n] of Object.entries(raw)) if (/^category_ratings_[a-z_]+$/.test(k) && !/_comment$/.test(k)) rate(k.slice(17), n);
    if (sc) for (const [k, n] of Object.entries(sc)) if (k !== 'review_score') rate(k, n);
    for (const c of list(raw.starRatings)) if (c && typeof c === 'object') rate(c.category, c.value);
    const overall = num(first(raw.overall_rating, sc && sc.review_score, raw.starRatingOverall, raw.rating)), headline = first(text(pick(raw, 'content', 'headline')), text(pick(raw, 'title', 'value')), text(raw.title));
    const shown = first(text(raw.public_review), text(pick(raw, 'body', 'value')), text(raw.body), text(raw.comments), text(raw.review)), good = text(pick(raw, 'content', 'positive')), bad = text(pick(raw, 'content', 'negative'));
    const hidden = text(raw.private_feedback), answer = first(text(raw.reviewee_response), text(pick(raw, 'response', 'body')), text(pick(raw, 'reply', 'body')), text(raw.reply));
    const lines = [headline && plain(headline), shown && plain(shown), good && Sx('SayLiked2vb3', "Liked: {}", plain(good)), bad && Sx('SayDisliked0tm9', "Disliked: {}", plain(bad)), ...said, hidden && Sx('SayPrivateFeedback9ikc', "Private feedback: {}", plain(hidden))].filter(Boolean);
    if (overall === undefined && !lines.length && !answer) return null;
    // the scale the site gave them on: Booking.com's is 10, a rating above 5 can only be out of 10, every other is out of 5
    const outOf = sc || [overall, ...marks.map(k => fields[k])].some(n => n > 5) ? 10 : 5, ten = n => n === undefined ? undefined : Math.round(Math.min(10, Math.max(0, n * 10 / outOf)) * 10) / 10;
    for (const k of marks) fields[k] = ten(fields[k]);
    const rating = ten(overall), at = when(first(raw.submitted_at, raw.created_timestamp, raw.createdDateTime, v.createdAt)), guest = first(v.guestId, idOf(v.guest));
    // A review is a thread: what the guest wrote, in the guest's name, and then the host's answer, each an intent of its own.
    const said$ = who => '[' + [String(at || '').slice(0, 16).replace('T', ' ') + (at ? ' UTC' : ''), who, ch ? Sx('SayReview3h3e', "{} {review}", ch) : Sx('SayReview', "{Review}")].filter(Boolean).join(' · ') + ']', scored = rating === undefined ? '' : Sx('SayOutOf101kvl', "{} out of 10", rating);
    const msgs = [{ id: 'review', at, side: 'in', from: guest ? { kind: 'Guests', id: guest } : null, to: [], text: said$(Sx('SayGuest', "{Guest}")) + '\n' + (lines.join('\n\n') || scored || Sx('SayNoWords4xjg', "(no words)")) },
      ...(answer ? [{ id: 'answer', at: when(first(raw.reviewee_response_at, pick(raw, 'response', 'created_timestamp'), pick(raw, 'reply', 'createdDateTime'))) || at, side: 'out', from: null, to: guest ? [{ kind: 'Guests', id: guest }] : [], text: said$(Sx('SayHost', "Host")) + '\n' + plain(answer) }] : [])];
    return { id: first(v._id, v.id), title: (scored ? scored + ' · ' : '') + (ch ? Sx('SayReview3h3e', "{} {review}", ch) : Sx('SayGuestReview', "{Guest} {review}")), msgs, lang: tongue(first(pick(raw, 'content', 'language_code'), pick(raw, 'body', 'locale'), pick(raw, 'title', 'locale'))),
      fields: { ReviewRating: rating, RatingOutOf: rating === undefined && !marks.length ? undefined : outOf, ReviewedAt: at, ReviewPublishedAt: when(v.createdAtGuesty), ...fields, Language: first(pick(raw, 'content', 'language_code'), pick(raw, 'body', 'locale')) },
      options: { Channels: [ch], ...(liked.length ? { ReviewLiked: liked } : {}), ...(disliked.length ? { ReviewDisliked: disliked } : {}) }, links: { Reservations: [v.reservationId], Listings: [v.listingId], Guests: [guest] } };
  }
  // Still in play: a booking of its guest is ahead, under way, or ended lately; or it began lately (TALKS).
  const convLive = (cv, at) => list(pick(cv, 'meta', 'reservations')).some(r => r && r.checkOut && new Date(r.checkOut).getTime() > at - TALKS.after && !isOff(r.status)) || (cv.createdAt && new Date(cv.createdAt).getTime() > at - TALKS.fresh);
  // The ways a message goes that are no booking site, as Guesty's API names each; and how any way is called: a booking site by its entity
  const OWN_WAYS = { email: () => Sx('SayEmail', "Email"), sms: () => Sx('SaySMS85nh', "SMS"), whatsapp: () => Sx('SayWhatsApp7zy8', "{WhatsApp}") };
  const squeezed = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, ''), wayOf = v => { const s = squeezed(v); return Object.keys(OWN_WAYS).find(k => k === s || squeezed(OWN_WAYS[k]()) === s) || ''; };
  const viaOf = v => { const own = wayOf(v); return own ? OWN_WAYS[own]() : G.means('alone', v) || G.means('log', v) ? '' : (G.which('channel', v) || { name: title(v) }).name; };
  // A file that came with a message, as its post says where it lies: an address, or the key Guesty keeps it under
  const fileIn = a => { const at = text(typeof a === 'string' ? a : first(pick(a, 'attachmentUrl'), pick(a, 'attachmentURL'), pick(a, 'url'), pick(a, 'key'))); return at ? { at } : null; };
  // Where such files can be fetched: [{ url }], one for each in their order, and null for one Guesty gives no address of. It makes one of a key, good for an hour (GET …/get-attachments?keys[]=…), wherever in its answer that stands
  const linkIn = x => (typeof x === 'string' ? (/^https:\/\//i.test(x) ? x : '') : x && typeof x === 'object' ? Object.values(x).map(linkIn).find(Boolean) || '' : '');
  const filesAt = async (c, all) => { const out = []; for (const f of list(all)) { const at = String((f && f.at) || ''), url = /^https?:\/\//i.test(at) ? at.replace(/^http:/i, 'https:') : at ? linkIn(await c.get('/communication/conversations/get-attachments?' + new URLSearchParams([['keys[]', at]]))) : ''; out.push(url ? { url } : null); } return out; };
  // A conversation is a thread: each message an intent of its own, in the name of whoever sent it. A message from the
  // guest is the guest's; one a team member sent is theirs, where Guesty says who; one Guesty sent by itself (a
  // scheduled message, a line of its log) and one whose sender it does not name are the connection's own.
  function conversation(cv) {
    if (cv.unchanged) return { id: cv._id, unchanged: true };
    const g = pick(cv, 'meta', 'guest') || {}, rs = list(pick(cv, 'meta', 'reservations')).filter(r => r && typeof r === 'object'), guest = first(g._id, cv.guestId);
    const msgs = list(cv.posts).filter(m => m && typeof m === 'object').sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
    const one = m => {
      const via = String(pick(m, 'module', 'type') || ''), by = String(m.sentBy || pick(m, 'from', 'type') || ''), noted = G.means('alone', via), logged = G.means('log', via) || G.means('log', by), asked = G.means('guest', by), who = text(pick(m, 'from', 'fullName'));
      const guests = first(who, text(g.fullName)), said = noted ? (who ? Sx('SayIntentBy6fib', "{Intent} by {}", who) : Sx('SayIntent', "{Intent}")) : logged ? Sx('SayLog', "Log") : asked ? (guests ? Sx('SayGuest5l0v', "{Guest}, {}", guests) : Sx('SayGuest', "{Guest}"))
        : G.means('host', by) ? (who ? Sx('SayHost390a', "Host, {}", who) : Sx('SayHost', "Host")) : who || title(by) || Sx('SayMessage', "{Message}");
      const sent = list(m.attachments), files = sent.length, body = plain(first(m.body, m.plainTextBody, m.text));
      const own = m.isAutomatic === true || logged, side = noted || logged ? 'note' : asked ? 'in' : 'out';      // a note and a line of Guesty's log are for the team alone
      const member = side === 'in' || own ? undefined : first(idOf(m.from), text(m.sentById), idOf(m.user), text(m.userId), idOf(m.createdBy));
      return { id: first(m._id, m.id), at: when(m.createdAt), side, way: side === 'in' ? wayOf(via) : '', files: sent.map(fileIn).filter(Boolean), from: side === 'in' ? (guest ? { kind: 'Guests', id: guest } : null) : member ? { kind: 'TeamUsers', id: member } : null, to: side === 'out' && guest ? [{ kind: 'Guests', id: guest }] : [],
        text: spoken(when(m.createdAt), said, viaOf(via), body, files) };
    };
    return { id: first(cv._id, cv.id), title: text(g.fullName) ? Sx('SayConversationWith629m', "{Conversation} with {}", text(g.fullName)) : Sx('SayConversationWithAGuest', "{Conversation} with {a guest}"), msgs: msgs.map(one), lang: 'en',      // its words are in as many languages as its guests and templates: none is named for it
      fields: { ConversationID: String(first(cv._id, cv.id) || '') },      // what Guesty knows it by: what an answer from Messages is sent to
      options: { Channels: [...new Set(rs.map(r => channel(r.source)).filter(Boolean))].slice(0, 3) },
      // what it is about: its guest, its bookings, the listing of each and the listing it names itself. The import adds each booking's own listing and guest, and a unit's multi-unit (apps/3900164.pmsimport.js, settle)
      links: { Guests: ids(guest), Reservations: ids(...rs.map(r => first(r._id, r.id))), Listings: ids(...rs.flatMap(r => [r.listing, r.listingId, r.unitId]), pick(cv, 'meta', 'listing'), cv.listingId) } };
  }
  /* ---------- answering a conversation from Messages ---------- */
  // "If I respond via the messages app, it should be sent via the Guesty API to the guest." Guesty sends a message into a
  // conversation by the way it is told: POST /communication/conversations/{id}/send-message { module: { type }, body },
  // where type is the booking channel (airbnb2 for Airbnb, platform for any other), email, sms or whatsapp. It answers
  // with the message as it keeps it. A request that got no answer is not sent again: a guest is never written to twice.
  const answers = {
    born: 'Conversations', most: 5000,
    // The ways this conversation can be answered, the one to offer first: [{ key, name, channel? }]. `said`: what its
    // messages say of themselves, oldest first ({ way: 'in' | 'out' | 'note', via }). The booking channel is offered only
    // where a message went through one, and the way the guest last wrote comes first.
    ways(said) {
      const real = list(said).filter(m => m && m.way !== 'note' && m.via), chan = [...real].reverse().map(m => m.via).find(v => !wayOf(v)) || '';
      const all = [...(chan ? [{ key: 'channel', name: chan, channel: chan }] : []), ...Object.keys(OWN_WAYS).map(k => ({ key: k, name: OWN_WAYS[k]() }))];
      const last = [...real].reverse().find(m => m.way === 'in') || real[real.length - 1], pickd = (last && all.find(w => w.name === last.via || (!w.channel && w.key === wayOf(last.via)))) || all[0];
      return [pickd, ...all.filter(w => w !== pickd)];
    },
    // Send it. Gives { id, at, way } as Guesty kept it.
    async send(c, id, { text: words, way }) {
      const type = way && way.key === 'channel' ? ((G.which('channel', way.channel) || {}).id === AIRBNB ? 'airbnb2' : 'platform') : way && OWN_WAYS[way.key] ? way.key : '';
      if (!id || !type) throw new PmsError(Sx('SayGuestyWasNotToldHowToSendIt', "{Guesty} was not told how to send it"), { kind: 'error' });
      const r = await c.send('POST', '/communication/conversations/' + encodeURIComponent(id) + '/send-message', { module: { type }, body: String(words) });
      const d = (r && typeof r.data === 'object' && r.data) || (r && typeof r === 'object' ? r : {}) || {};
      return { id: first(d._id, d.id), at: d.createdAt || '', way };
    },
    // The record of that one message, as the import reads a conversation: it is added to the thread Mench holds, in
    // the name of the member who sent it. `to`: whom it went to, as an entity on Mench.
    said(id, sent, { text: words, who, entity, to }) {
      const rec = conversation({ _id: id, posts: [{ _id: sent.id, createdAt: sent.at || new Date(now()).toISOString(), module: { type: sent.way.key === 'channel' ? sent.way.channel : sent.way.key }, sentBy: 'host', from: { fullName: who || '' }, body: String(words) }] });
      rec.title = '';
      rec.options = {}; rec.links = {};
      for (const m of rec.msgs) { m.from = entity ? { entity } : null; m.to = to ? [{ entity: to }] : []; }
      return rec;
    },
  };

  // Every message of a conversation: Guesty gives them a page at a time, newest first.
  async function messagesOf(c, id) {
    const out = [];
    for await (const page of c.cursor('/communication/conversations/' + encodeURIComponent(id) + '/posts', {}, { size: 0, list: d => d.posts || [], most: 400 })) out.push(...page.rows);
    return out;
  }
  // Every conversation with its messages. Guesty gives those one conversation at a time, so they are asked for only where something may be
  // missing: Mench does not hold the conversation, or Guesty says it changed since all of them were last read whole and compared
  // (`ctx.proven`), and it was not asked for since that change. Where none of it was read whole yet: since this import began (`ctx.began`), when
  // a restart cut it short and what Mench holds is its own; else two weeks back. (To ask for each that is unread there took thirteen
  // thousand requests, most of a day.) Where its list names no times: those still in play (convLive), once in so many hours (TALKS.again). (A message that
  // is sent now comes by itself: Guesty calls)
  const asked = new Map(), TWO_WEEKS = 14 * 864e5;
  async function* allConversations(c, ctx) {
    for (const [key, at] of asked) if (at < now() - TWO_WEEKS) asked.delete(key);
    const held = ctx && ctx.known, account = ctx && ctx.account ? ctx.account.id : '', from = new Date(((held && ((ctx.proven && ctx.proven('Conversations')) || ctx.began)) || now() - TWO_WEEKS) - 300000).toISOString();
    const told = held ? changedSince(await talksSince(c, from), from, v => ({ id: text(v._id) })) : null, moved = told && new Map(told.map(x => [x.id, new Date(x.at).getTime()]));
    for await (const page of c.cursor('/communication/conversations', {}, { size: 100, list: d => d.conversations || [] })) {
      const rows = [], read = [];
      for (const cv of page.rows) {
        if (!cv || !cv._id) continue;
        const key = account + ':' + cv._id, before = asked.get(key) || 0, t = now();
        if (held && await ctx.known('Conversations', cv._id) !== 'new' && !(moved ? moved.get(String(cv._id)) > before - 2000 : !ctx.began && convLive(cv, t) && before < t - TALKS.again)) { rows.push({ _id: cv._id, unchanged: true }); continue; }
        try { cv.posts = await messagesOf(c, cv._id); }
        catch (e) { if (!(e instanceof PmsError) || e.kind !== 'missing') throw e; cv.posts = []; }      // Guesty answers 404 for a conversation with no message
        read.push([key, t]); rows.push(cv);
      }
      if (rows.length) yield rows;
      for (const [key, t] of read) asked.set(key, t);      // (once they are written: what a server read and did not write any more is read again)
    }
  }

  // A task, brought in as a task: its title, where it stands, when it is due. Times are written as the account's clock shows them.
  const stateOf = s => (G.means('finished', s) && 'Finished') || (G.means('off', s) && 'Cancelled') || (G.means('working', s) && 'Working') || 'Pending';      // the states of a task, by the handles they were born with (M.TASK)
  const localTime = (v, zone) => { const iso = when(v); if (!iso) return undefined; try { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: zone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso)).map(x => [x.type, x.value])); return p.year + '-' + p.month + '-' + p.day + ' ' + p.hour + ':' + p.minute; } catch (e) { return iso.slice(0, 16).replace('T', ' '); } };
  const task = (t, ctx) => { const zone = ctx && ctx.account && ctx.account.raw && typeof ctx.account.raw.timezone === 'string' ? ctx.account.raw.timezone : 'UTC', status = val(t.status);
    const fields = F.read('task', t, { any: v => { const x = val(v); return x && typeof x === 'object' ? undefined : x; } }), { CanStartAfter: from, MustFinishBefore: by, ScheduledFor: at } = fields;
    return { id: first(t.id, t._id), title: first(text(fields.TaskTitle), Sx('SayTask', "{Task}")), text: plain(first(val(t.description), val(t.notes))), lang: 'en', state: stateOf(status), due: localTime(first(by, at), zone), start: localTime(from, zone),
      fields,
      links: { Listings: [first(pick(t, 'listing', 'listingId'), pick(t, 'listing', '_id'), typeof t.listing === 'string' ? t.listing : undefined, typeof t.listingId === 'string' ? t.listingId : undefined)],
        Reservations: [first(pick(t, 'reservation', 'reservationId'), pick(t, 'reservation', '_id'), typeof t.reservation === 'string' ? t.reservation : undefined, typeof t.reservationId === 'string' ? t.reservationId : undefined)],
        TeamUsers: [first(pick(t, 'assignee', 'assigneeId'), pick(t, 'assignee', '_id'))] } }; };
  const accountOf = me => ({ id: first(me._id, me.id, 'account'), fields: F.read('account', me) });
  const customField = f => ({ id: first(f.fieldId, f._id, f.id), name: first(f.key, f.displayName, f.name, f.label), object: objectOf(f), type: G.means('number', f.type || f.fieldType) ? 'decimal' : G.means('date', f.type || f.fieldType) ? 'date' : 'text' });
  // The account's custom fields are of two kinds: Guesty says which in `object`, listing or reservation (read from its
  // reference). One it does not say is a listing's, as all were taken before.
  const objectOf = f => G.means('booking', f && (f.object || f.objectType)) ? 'reservation' : 'listing';
  const fieldsOf = object => r => arr(r).filter(f => f && typeof f === 'object' && objectOf(f) === object);

  /* ---------- reading every one of a kind ---------- */
  // Guesty leaves inactive and unlisted listings out unless asked: each way is asked for, and a listing is given once.
  // Every listing's licensing alone, a hundred at a time: what a listing pull asks for, without the rest (a few requests for all of them)
  const LICENSE_FIELDS = '_id license propertyLicenseNumber integrations';
  async function* allLicenses(c) {
    const seen = new Set();
    for (const more of [{}, { active: false }, { listed: false }, { pmsActive: false }])
      for await (const page of c.pages('/listings', { ...more, fields: LICENSE_FIELDS, sort: '_id' })) {
        const rows = page.rows.filter(l => l && l._id && !seen.has(String(l._id)));
        for (const l of rows) seen.add(String(l._id));
        if (rows.length) yield rows;
      }
  }
  async function* allListings(c, ctx) {
    const seen = new Set();
    for (const more of [{}, { active: false }, { listed: false }, { pmsActive: false }]) {
      for await (const page of c.pages('/listings', { ...more, fields: LISTING_FIELDS(), sort: '_id' })) {
        const rows = page.rows.filter(l => l && l._id && !seen.has(String(l._id)));
        for (let n = 0; n < rows.length; n++) {
          const l = rows[n];
          seen.add(String(l._id));
          // a run taken up after a restart does not ask again for a listing it had already written: each costs a request of its own
          if (ctx && ctx.resumed && ctx.held && await ctx.held('Listings', l._id)) { rows[n] = { _id: l._id, unchanged: true }; continue; }
          // the values of the fields the operator added, whole: one request for each listing
          if (ctx && ctx.custom) try { l.customFieldValues = arr(await c.get('/properties-api/custom-fields/' + encodeURIComponent(l._id))); } catch (e) { if (!(e instanceof PmsError) || e.kind === 'pair' || e.kind === 'busy') throw e; }
        }
        if (rows.length) yield rows;
      }
    }
  }
  // Every booking, with its money and its guest's name, a hundred at a time, oldest first. Guesty's lists stop answering
  // far down a long list, so past nine thousand the walk starts again from the last booking's date, and what was given is not given twice.
  async function* allReservations(c) {
    let path = '/reservations-reports/reservations/search';
    const seen = new Set();
    for (let since = '', turns = 0; turns < 200; turns++) {
      let n = 0, last = '', ended = false;
      const query = { sort: 'createdAt', ...(since ? { 'filter[createdAt][gte]': since } : {}) };
      try {
        for await (const page of c.pages(path, query, { most: 90 })) {
          n += page.rows.length; ended = page.last;
          const rows = page.rows.filter(r => { const id = String(first(r.reservationId, r._id, r.id) || ''); if (!id || seen.has(id)) return false; seen.add(id); return true; });
          if (page.rows.length) last = String(page.rows[page.rows.length - 1].createdAt || last);
          if (rows.length) yield rows;
        }
      } catch (e) {
        // an account that is not given the list with money gets the plain one: the bookings without what they are worth
        if (e instanceof PmsError && !seen.size && path !== '/reservations-v3/search' && ['refused', 'missing', 'error'].includes(e.kind)) { path = '/reservations-v3/search'; turns--; continue; }
        throw e;
      }
      if (ended || !last || last === since) return;
      since = last;
    }
  }
  /* ---------- the nights a listing is blocked ---------- */
  // A listing's calendar at Guesty says which nights cannot be booked there, and why. The nights of its own bookings (b, r) are
  // those bookings, brought in as they are. The rest are blocks: a smart calendar rule that carries a booking of one listing over
  // to another (two listings of one home), a block set by hand, the time kept free around a stay, an owner's stay, a calendar
  // brought in from elsewhere, a yearly limit, a calendar closed unless opened. What Guesty works out from the day it is asked on
  // (an: too soon, bw: too far ahead) and from a multi-unit's units (a) is nobody's block, and changes by itself: left out.
  const closedBy = word => CLOSED[(G.which('closed', word) || {}).born];
  // Whole months, from the first day of the last one to the end of the twelfth from now: the span moves once a month, so a
  // calendar that did not change says the same each time it is read
  const calendarSpan = () => { const d = new Date(now()), y = d.getUTCFullYear(), m = d.getUTCMonth(), iso = (...a) => new Date(Date.UTC(...a)).toISOString().slice(0, 10); return { startDate: iso(y, m - 1, 1), endDate: iso(y, m + 13, 0) }; };
  const calendarOf = async (c, id) => ({ _id: String(id), calendar: await c.get('/availability-pricing/api/calendar/listings/minified/' + encodeURIComponent(id), { ...calendarSpan(), view: 'full' }) });
  // Every active listing's calendar, one request each; one that is not active has no nights to block, and what was known of it is taken back
  async function* allBlocks(c) {
    const seen = new Set(); let refused = 0;
    for (const more of [{}, { active: false }, { listed: false }, { pmsActive: false }])
      for await (const page of c.pages('/listings', { ...more, fields: '_id active', sort: '_id' })) {
        const rows = page.rows.filter(l => l && l._id && !seen.has(String(l._id))); let out = [];
        for (const l of rows) {
          seen.add(String(l._id));
          if (l.active === false) { out.push({ _id: String(l._id), calendar: null }); continue; }
          // a listing whose calendar Guesty does not give keeps what is known of it; five in a row, and the account is not given calendars
          try { out.push(await calendarOf(c, l._id)); refused = 0; } catch (e) { if (!(e instanceof PmsError) || ['pair', 'busy', 'network', 'refused'].includes(e.kind) || ++refused >= 5) throw e; }
          if (out.length >= 25) { yield out; out = []; }
        }
        if (out.length) yield out;
      }
  }
  // One listing's blocks. What is known of each is in a field for each part of it, under one number (3900164.several.js): why (@PMSCalendarBlocks), its first and its last blocked night, the ids Guesty gives the
  // booking and the other listing it comes from, and what somebody wrote of a block set by hand. An end that lies beyond what was asked for is not said. The number is the day a block begins on, and then which of that day's it
  // is, 2026122401: it stays the same while the block grows longer or another is added
  const BLOCK = { CalendarBlocks: b => WHY[b.why], BlockedFrom: b => b.from, BlockedTo: b => b.to, BlockedReservation: b => b.booking, BlockedListing: b => b.listing, BlockedBecause: b => b.note };
  function blocksRec(v) {
    if (!v || !v._id) return null;
    if (!v.calendar) return { id: String(v._id), fields: { CalendarBlocks: undefined } };
    const r = v.calendar, at = [r, r.days, r.data, r.data && r.data.days].find(x => x && Array.isArray(x.calendar)); if (!at) return null;
    const days = at.calendar.filter(x => x && typeof x.date === 'string').sort((a, b) => a.date.localeCompare(b.date)), held = at.blocks && typeof at.blocks === 'object' ? at.blocks : {}, runs = new Map(), all = [];
    const whyOf = id => { const b = held[id]; return b && typeof b === 'object' ? closedBy(b.type) : undefined; };
    days.forEach((x, i) => {
      const own = list(x.blockIds).map(String).filter(whyOf), why = new Set(own.map(whyOf));
      const bare = Object.entries(x.blocks || {}).filter(([k, on]) => on === true && closedBy(k) && !why.has(closedBy(k))).map(([k]) => ':' + closedBy(k));      // a night said to be blocked with no block named
      for (const key of new Set([...own, ...bare])) { const run = runs.get(key); if (run && run.z === i - 1) run.z = i; else { const next = { key, a: i, z: i }; runs.set(key, next); all.push(next); } }
    });
    const day = t => /^\d{4}-\d{2}-\d{2}/.test(String(t || '')) ? String(t).slice(0, 10) : '';
    const blocks = all.map(({ key, a, z }) => {
      const b = held[key] || {}, w = b.reservation && typeof b.reservation === 'object' ? b.reservation : {}, why = whyOf(key) || key.slice(1), of = why === 'linked' || why === 'owner';
      const from = a > 0 ? days[a].date : held[key] && day(b.startDate) && day(b.startDate) <= days[a].date ? day(b.startDate) : '', to = z < days.length - 1 ? days[z].date : held[key] && day(b.endDate) && day(b.endDate) >= days[z].date ? day(b.endDate) : '';
      const booking = of ? text(first(b.reservationId, w._id, w.id)) : undefined, listing = why === 'linked' ? text(first(w.listingId, pick(w, 'listing', '_id'), w.unitId, pick(b, 'scr', 'sourceListingId'))) : undefined;      // (a rule may carry over a block set by hand: no booking, only the listing it was set on)
      return { from, to, why, booking: booking || '', listing: listing && listing !== String(v._id) ? listing : '', note: why === 'hand' && text(b.note) ? b.note.replace(/\s+/g, ' ').trim().slice(0, 200) : '' };
    }), one = b => [b.from, b.why, b.booking, b.listing, b.to, b.note].join(' '), its = [...new Map(blocks.map(b => [one(b), b])).entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, b]) => b).slice(0, 400), nth = new Map();
    for (const b of its) { const d = N(b.from.replace(/-/g, '')) * 100, k = (nth.get(d) || 0) + 1; nth.set(d, k); b.n = d + k; }
    // the smart calendar rules that close this listing: Guesty lists no rule, but each block a rule makes names the listing the rule begins with
    const kinds = Object.values(held).filter(b => b && typeof b === 'object');
    const leads = kinds.filter(b => closedBy(b.type) === 'linked').map(b => text(first(pick(b, 'scr', 'sourceListingId'), pick(b, 'reservation', 'listingId')))).filter(id => id && id !== String(v._id));
    return { id: String(v._id), ties: { CalendarSync: [...new Set(leads)] }, booked: kinds.some(b => G.means('booked', b.type)), fields: Object.fromEntries(Object.entries(BLOCK).map(([key, of]) => [key, { each: its.filter(of).map(b => ({ n: b.n, text: of(b) })) }])) };
  }
  const shaped = (path, query, more) => ({ pull: all(path, query, more) });
  // A look at every listing between syncs (apps/3900164.js, glance): the same list, a few requests, with each listing's own copy of its custom values
  const glance = { Listings: (c, ctx) => allListings(c, { ...ctx, custom: false, resumed: false }),
    // The values a listing holds of its own, whole. That copy in the list can lag behind them: four rooms kept showing values
    // that neither they nor their multi-unit still held, and each look took it for a change
    custom: async (c, id) => customValues(arr(await c.get('/properties-api/custom-fields/' + encodeURIComponent(id)))) };

  /* ---------- what changed since ---------- */
  // Guesty calls when something changes, and a call can be lost. So once a minute it is asked what changed since a moment (apps/3900164.js,
  // look): a few small requests, and none of the records themselves. Each gives [{ id, at, hint }], the oldest change first, `at` when Guesty
  // says it changed; a review comes whole (`raw`), as its list gives it. Null where the answer names no times: that kind goes on being read whole on its clock.
  const changedAt = x => when(first(x.lastUpdatedAt, x.modifiedAt, x.updatedAt, x.lastModifiedAt));
  const changedSince = (rows, since, of) => { const seen = rows.filter(x => x && typeof x === 'object'); if (seen.length && !seen.some(changedAt)) return null;
    return seen.map(x => ({ ...of(x), at: changedAt(x) })).filter(x => x.id && x.at && x.at >= since).sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0)); };
  const guestIn = cv => text(first(cv.guestId, idOf(pick(cv, 'meta', 'guest')))), bookedIn = cv => list(pick(cv, 'meta', 'reservations')).filter(r => r && typeof r === 'object' && first(r._id, r.id));
  // what a call or a list says of a conversation, kept small: who it is with and what it is about, for when Guesty gives it no other way
  const briefly = cv => ({ createdAt: text(cv.createdAt), meta: { guest: { _id: guestIn(cv), fullName: text(first(pick(cv, 'meta', 'guestName'), pick(cv, 'meta', 'guest', 'fullName'))) }, reservations: bookedIn(cv).slice(0, 5).map(r => ({ _id: String(first(r._id, r.id)), confirmationCode: text(r.confirmationCode), checkIn: r.checkIn, checkOut: r.checkOut, status: text(r.status) })) } });
  // the calendars a booking changes: of the listings it is on (a unit and its multi-unit), and with them those of the listings its nights block, once Guesty has had the time to block them
  const calendarsOf = (...of) => ids(...of.flatMap(x => [x.listingId, x.listing, x.unitId, x.unitTypeId, x.lastStayListingId, ...list(x.stay).flatMap(y => y && typeof y === 'object' ? [y.unitId, y.unitTypeId] : [])])).map(id => ({ born: 'PMSBlocks', id, beside: true, wait: 60000 }));
  // the conversations, the newest change first, as far back as is asked. (`fields` has to name what the list is sorted by, or Guesty gives no next page)
  const talksSince = async (c, since, most) => { const rows = []; for await (const page of c.cursor('/communication/conversations', { fields: 'modifiedAt createdAt meta', sort: '-modifiedAt' }, { size: 100, list: d => d.conversations || [], most })) { rows.push(...page.rows); const last = page.rows[page.rows.length - 1], at = last && changedAt(last); if (!at || at < since) break; } return rows; };
  const looks = {
    Reservations: async (c, since) => { const rows = []; for await (const page of c.pages('/reservations-v3/search', { 'filter[lastUpdatedAt][gte]': since, sort: 'lastUpdatedAt' }, { most: 5 })) rows.push(...page.rows);
      return changedSince(rows, since, r => ({ id: text(first(r.reservationId, r._id, r.id)), hint: { code: text(r.confirmationCode), createdAt: text(r.createdAt) }, also: calendarsOf(r) })); },
    Conversations: async (c, since) => changedSince(await talksSince(c, since, 5), since, v => { const b = bookedIn(v)[0]; return { id: text(v._id), hint: { reservation: b ? String(first(b._id, b.id)) : '', guest: guestIn(v), said: briefly(v) } }; }),
    GuestReviews: async (c, since) => { const rows = []; for await (const page of c.pages('/reviews', { startDate: since }, { list: reviews, most: 5 })) rows.push(...page.rows);
      return rows.filter(v => v && typeof v === 'object' && first(v._id, v.id)).map(v => ({ id: String(first(v._id, v.id)), at: changedAt(v) || since, raw: v })).sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0)); },
    Listings: async (c, since) => { const rows = []; for await (const page of c.pages('/listings', { fields: '_id lastUpdatedAt', sort: '_id' }, { most: 10 })) rows.push(...page.rows);
      return changedSince(rows, since, l => ({ id: text(l._id) })); }
  };

  /* ---------- both ways: what Mench changes at Guesty, and what Guesty tells Mench ---------- */
  // What may be changed at Guesty from Mench is what a listing takes there: a line for each field in #KnowWhichFieldOfGuestyIsWhich, with what it has to hold (F.takes). Where it sits in Guesty's listing is where it is read
  /* An address is changed by itself, since Guesty keeps it with its place on the map and takes neither without the other. It is asked where the new words are, so the pin follows them, and what else the address says (the unit, the
     floor) stays. What is shown of it before a booking follows where it was the same address, and stays where it was another */
  async function moves(c, id, full) {
    const at = '/address/' + encodeURIComponent(id), was = await c.get(at) || {}, found = (await c.send('POST', '/address/geocode', { address: { full }, publishedAddress: { full } }) || {}).address, on = a => !!(a && a.location && Number.isFinite(a.location.lat) && Number.isFinite(a.location.lng));
    if (!on(was.address) || !on(found)) throw new PmsError(Sx('SayGuestyDoesNotFindThatAddressOnTheMap', "{Guesty} does not find that address on the map"), { kind: 'error', status: 400 });
    const said = Object.fromEntries(Object.entries(found).filter(([, v]) => v !== null && v !== '')), next = { ...was.address, ...said, full, ...(was.address.searchable ? { searchable: full } : {}) }, shown = was.publishedAddress, other = on(shown) && shown.full !== was.address.full;
    await c.send('PUT', at + '/update', { address: next, publishedAddress: other ? shown : { ...shown, ...next }, isPublishedAddressEnabled: !!was.isPublishedAddressEnabled });
  }
  const put = (o, path, v) => { const ks = path.split('.'); let at = o; for (const k of ks.slice(0, -1)) at = at[k] = at[k] || {}; at[ks[ks.length - 1]] = v; };
  const oneListing = async (c, ctx, id) => {                   // one listing, with what a whole import reads of it: the same fields, and its custom fields when they are brought in
    const l = await c.get('/listings/' + encodeURIComponent(id), { fields: LISTING_FIELDS() });
    if (!l || !l._id) return null;
    if (ctx && ctx.custom) try { l.customFieldValues = arr(await c.get('/properties-api/custom-fields/' + encodeURIComponent(l._id))); } catch (e) { if (!(e instanceof PmsError) || e.kind === 'pair' || e.kind === 'busy') throw e; }
    return l;
  };
  // Several of them in one answer, by their ids: id → the listing. One that is not in the answer (Guesty leaves the inactive ones out) is left to be asked for by itself
  const someListings = async (c, ctx, ids) => {
    const want = new Set(ids.map(String)), out = new Map(arr(await c.get('/listings', { ids: [...want].join(','), fields: LISTING_FIELDS(), limit: 100 })).filter(l => l && want.has(String(l._id))).map(l => [String(l._id), l]));
    if (ctx && ctx.custom) for (const l of out.values()) try { l.customFieldValues = arr(await c.get('/properties-api/custom-fields/' + encodeURIComponent(l._id))); } catch (e) { if (!(e instanceof PmsError) || e.kind === 'pair' || e.kind === 'busy') throw e; }
    return out;
  };
  const writes = { Listings: {
    get fields() { return F.takes('takes'); },
    // set: { a field's key → its new value, as text }; an empty description is taken back. What Guesty holds afterwards is read again (`read`), never assumed
    send: async (c, id, { Address, ...set }) => {
      const body = {}, takes = new Map(F.takes('takes').map(f => [f.key, f.is]));
      if (Address) await moves(c, id, Address);      // (first: where Guesty finds no such place, nothing of the change is sent)
      for (const [key, v] of Object.entries(set)) { const is = takes.get(key), at = is && F.name('listing', key); if (at) put(body, at, is === 'words' || is === 'time' ? String(v) : N(v)); }
      if (Object.keys(body).length) await c.send('PUT', '/listings/' + encodeURIComponent(id), body);
    },
    read: oneListing, reads: someListings },
    /* What a listing carries beside its own fields, each with a None, Read, or Read and write of its own (`on`: the kind it stands on, whose record is read back). `set`:
         its custom fields   { a field's id: what it holds now }, and one that is emptied is taken off
         its tags, its amenities   { add: [names], drop: [names] }, each every name the entity was ever called. They are put in and taken out of what Guesty holds at that moment (`now`, the
                             listing as it was read just before), so nothing somebody added there meanwhile is lost. A unit has no amenities of its own: they are its multi-unit's */
    ListingCustomFields: { on: 'Listings', read: oneListing, send: async (c, id, set, ctx) => {
      const at = '/properties-api/custom-fields/' + encodeURIComponent(id), now = Object.entries(set), full = now.filter(([, v]) => v !== '');
      if (full.length) { const holds = await heldIn(c, ctx, full.map(([f]) => f)); await c.send('PUT', at, { customFields: full.map(([fieldId, v]) => ({ fieldId, value: holds(fieldId, v) })) }); }
      for (const [f] of now.filter(([, v]) => v === '')) await c.send('DELETE', at + '/' + encodeURIComponent(f));
    } },
    ListingTags: { on: 'Listings', read: oneListing, send: async (c, id, set, ctx, now) => { const tags = turned(await carried(c, id, 'tags', now), set); if (tags) await c.send('PUT', '/listings/' + encodeURIComponent(id), { tags }); } },
    Amenities: { on: 'Listings', read: oneListing, send: async (c, id, set, ctx, now) => {
      const amenities = turned(await carried(c, id, 'amenities', now), set, set.add.length ? await offers(c) : null);
      if (amenities) await c.send('PUT', '/properties-api/amenities/' + encodeURIComponent(id), { amenities });
    } } };
  // what a listing carries under one of these names at this moment
  const carried = async (c, id, what, now) => words((now || await c.get('/listings/' + encodeURIComponent(id), { fields: what }) || {})[what]);
  // every amenity Guesty has a word for, the same for every account: asked once an hour
  let offered = { at: 0, list: [] };
  const offers = async c => { if (now() - offered.at > 3600000) offered = { at: now(), list: arr(await c.get('/properties-api/amenities/supported')).map(a => typeof a === 'string' ? a : a && a.name).filter(Boolean) }; return offered.list; };
  // that list with these in and those out, or null where nothing of it changes. `offered`: the words Guesty takes, where it takes no other
  function turned(has, { add, drop }, offered = null) {
    const is = (names, word) => names.some(n => n.toLowerCase() === String(word).toLowerCase()), out = has.filter(w => !drop.some(names => is(names, w)));
    for (const names of add) { if (out.some(w => is(names, w))) continue;
      const word = offered ? offered.find(w => is(names, w)) : names[0]; if (!word) throw new PmsError(Sx('SayGuestyOffersNoAmenityCalled037s', "{Guesty} offers no amenity called {}", names[0]), { kind: 'error', status: 400 }); out.push(word); }
    return out.length === has.length && out.every((w, i) => w === has[i]) ? null : out;
  }
  // What a custom field holds, a number, yes or no, or words, is said by its account: asked once, and again for a field it did not name then. Gives a value as that field takes it
  const kindsHeld = new Map();
  async function heldIn(c, ctx, ids) {
    if (ids.some(id => !kindsHeld.has(id))) for (const f of arr(await c.get('/accounts/' + encodeURIComponent(ctx.account.id) + '/custom-fields'))) if (f) kindsHeld.set(String(first(f.fieldId, f._id, f.id)), first(f.type, f.fieldType) || '');
    return (id, v) => G.means('number', kindsHeld.get(id)) && Number.isFinite(N(v)) ? N(v) : G.means('yes', kindsHeld.get(id)) ? /^(yes|true|1)$/i.test(v) : v;
  }
  // One record read on its own, as the list a whole import reads would give it (so it is written the same): asked after a
  // call from Guesty says it changed. `hint` is what the call itself said. Null when Guesty does not give it this way.
  const one = {
    Listings: oneListing,
    PMSLicenses: async (c, ctx, id) => { const l = await c.get('/listings/' + encodeURIComponent(id), { fields: LICENSE_FIELDS }); return l && l._id ? l : null; },
    PMSBlocks: async (c, ctx, id) => calendarOf(c, id),
    // The list with each booking's money takes no id: it is narrowed by the booking's code, or started at the moment the booking
    // was made. A call about an inquiry says neither (Guesty calls for a new booking only once it is requested or booked; an
    // inquiry is told by its first message and its folio): it is looked for among the newest bookings, and then asked for by its
    // id, which gives its code. (else a new guest's question would wait for the next whole read)
    Reservations: async (c, ctx, id, hint = {}) => {
      const from = async query => { const r = await c.get('/reservations-reports/reservations/search', { ...query, limit: 100 }); return arr(r && r.results).find(x => x && String(first(x.reservationId, x._id, x.id)) === String(id)); };
      const tried = hint.tried = [];
      if (hint.code) { tried.push('code'); const row = await from({ 'filter[confirmationCode]': hint.code }); if (row) return row; }
      if (hint.createdAt) { tried.push('made'); const row = await from({ sort: 'createdAt', 'filter[createdAt][gte]': hint.createdAt }); if (row) return row; }
      if (!hint.code && !hint.createdAt) { tried.push('newest'); const row = await from({ sort: '-createdAt' }); if (row) return row; }
      tried.push('id');
      const plain$ = await c.get('/reservations-v3/search', { 'filter[reservationId]': id, limit: 1 }), got = arr(plain$ && plain$.results).find(x => x && String(first(x.reservationId, x._id, x.id)) === String(id));
      if (!got) return null;
      if (got.confirmationCode && got.confirmationCode !== hint.code) { tried.push('code-of-id'); const row = await from({ 'filter[confirmationCode]': got.confirmationCode }); if (row) return row; }
      return got;                                                // the list with money does not hold it: the booking as the plain list gives it
    },
    Guests: async (c, ctx, id) => { const g = await c.get('/guests-crud/' + encodeURIComponent(id), { columns: GUEST_COLUMNS }); return g && first(g._id, g.id) ? g : null; },
    // The inbox list, narrowed to the booking the call named: the row a whole import reads, then its messages. Where the list has no such
    // row (a new guest's question: Guesty names no booking for it yet), the conversation by its own id, then the list by the guest, and
    // the last time it is asked for, what the call itself said of it.
    Conversations: async (c, ctx, id, hint = {}) => {
      const tried = hint.tried = [], from = async (field, value) => { const r = await c.get('/communication/conversations', { filters: JSON.stringify([{ field, operator: '$eq', value }]), limit: 100 }), rows = arr(r && r.data && r.data.conversations); return id ? rows.find(x => x && String(x._id) === String(id)) : rows[0]; };
      let cv = null;
      if (hint.reservation) { tried.push('booking'); cv = await from('reservation._id', hint.reservation); }
      if (!cv && id) { tried.push('id'); try { const r = await c.get('/communication/conversations/' + encodeURIComponent(id)), d = r && r.data && typeof r.data === 'object' ? r.data : r; if (d && String(d._id) === String(id)) cv = d; } catch (e) { if (!(e instanceof PmsError) || (e.kind !== 'missing' && e.kind !== 'error')) throw e; } }
      // (a call that names a booking and no conversation: the booking itself may say which one it is in)
      if (!cv && !id && hint.reservation) { tried.push('booking-says'); const r = await c.get('/reservations-v3', { reservationIds: hint.reservation }).catch(e => { if (!(e instanceof PmsError) || e.kind === 'pair' || e.kind === 'busy') throw e; return null; }), of = text(pick(arr(r), 0, 'conversationId')); if (of) { const d = await c.get('/communication/conversations/' + encodeURIComponent(of)); if (d && d.data && String(d.data._id) === of) cv = d.data; } }
      if (!cv && hint.guest) { tried.push('guest'); cv = await from('guest._id', hint.guest); }
      if (!cv && id && hint.last && hint.said) { tried.push('call-said'); cv = { _id: String(id), ...hint.said }; }
      if (!cv || !cv._id) return null;
      // who it is with, where the answer names them by their id alone: the call said their name
      if (hint.said && hint.said.meta) { const g = pick(cv, 'meta', 'guest') || {}, w = hint.said.meta.guest || {}; if (!text(g.fullName) && text(w.fullName) && (!g._id || !w._id || String(g._id) === String(w._id))) cv.meta = { ...(cv.meta || {}), guest: { ...w, ...g, fullName: w.fullName } }; }
      // ...or whoever asked did not know it: it is read of the guest. Without it a conversation would be called after nobody, and no longer by its guest's name
      { const g = pick(cv, 'meta', 'guest') || {}; if (g._id && !text(g.fullName)) { const who = await c.get('/guests-crud/' + encodeURIComponent(g._id), { columns: 'id fullName' }).catch(e => { if (!(e instanceof PmsError) || (e.kind !== 'missing' && e.kind !== 'error')) throw e; return null; }); if (who && text(who.fullName)) cv.meta = { ...(cv.meta || {}), guest: { ...g, fullName: text(who.fullName) } }; } }
      try { cv.posts = await messagesOf(c, cv._id); } catch (e) { if (!(e instanceof PmsError) || e.kind !== 'missing') throw e; cv.posts = []; }
      return cv;
    },
    PMSTasks: async (c, ctx, id) => { const t = await c.get('/tasks-open-api/tasks/' + encodeURIComponent(id), { columns: TASK_COLUMNS }), x = t && t.data && !t._id && !t.id ? t.data : t; return x && first(x._id, x.id) ? x : null; }
  };
  // Does Guesty still hold this record? Asked by its id: false only where Guesty itself says it has none, true where it gives it,
  // and undefined where the answer says neither. A list that leaves a record out is never taken for an answer.
  const askedById = path => async (c, id) => { try { const r = await c.get(path[0] + encodeURIComponent(id), path[1] || {}), d = r && r.data && typeof r.data === 'object' && !Array.isArray(r.data) ? r.data : r; return d && first(d._id, d.id) ? String(first(d._id, d.id)) === String(id) || undefined : undefined; }
    catch (e) { if (e instanceof PmsError && e.kind === 'missing') return false; throw e; } };
  const there = { Listings: askedById(['/listings/', { fields: '_id' }]), Guests: askedById(['/guests-crud/', { columns: 'id fullName' }]), Conversations: askedById(['/communication/conversations/']), PMSTasks: askedById(['/tasks-open-api/tasks/', { columns: 'id taskTitle' }]),
    // a booking is never taken for deleted on one answer: both of the ways Guesty finds one by its id have to have none
    Reservations: async (c, id) => {
      const r = await c.get('/reservations-v3/search', { 'filter[reservationId]': id, limit: 1 }); if (!Array.isArray(r && r.results)) return undefined;
      if (r.results.some(x => x && String(first(x.reservationId, x._id, x.id)) === String(id))) return true;
      const again = await c.get('/reservations-v3', { reservationIds: id }); return Array.isArray(again) ? again.some(x => x && String(first(x._id, x.reservationId, x.id)) === String(id)) : undefined;
    } };
  /* ---------- making a booking ---------- */
  // "See if there is an option to create a reservation, basically giving it read and write power ... This would be useful
  // for duplicating reservations or creating homeowner reservations." Guesty makes one in a single request (read from
  // open-api-docs.guesty.com):
  //   POST /reservations-v3                    a guest's booking without a quote: listingId, the two days as the property
  //                                            counts them, status (inquiry, awaiting_payment, reserved or confirmed),
  //                                            guestsCount and source; a guest Guesty holds (guestId) or a new one
  //                                            (first and last name, phones, email: all four); optionally a fare and a
  //                                            cleaning fee in place of its own price, and whether the calendar and the
  //                                            listing's terms may be passed over
  //   POST /reservations-v3/owner/confirmed    an owner's stay, confirmed at once: source `owner`, or `owner-guest` for
  //                                            their friends and family, and who made it (creationInfo.owner._id)
  // Both answer with reservationId, confirmationCode and status. Guesty declines dates that are taken, or a stay its terms
  // do not allow, with a 401: that is its answer and not a token that ran out, so no new token is asked for. A request
  // that got no answer is never sent again: a booking is not made twice.
  const DAY = /^\d{4}-\d{2}-\d{2}$/, count = v => { const n = N(v); return Number.isInteger(n) && n >= 0 ? n : 0; };
  const guestOf = g => ({ firstName: String(g.first).trim(), lastName: String(g.last).trim(), phones: [String(g.phone).trim()], email: String(g.email).trim() });
  const madeOf = r => { const d = (r && typeof r === 'object' && r) || {}; return { id: String(first(d.reservationId, d._id, d.id) || ''), code: String(d.confirmationCode || ''), status: String(d.status || '') }; };
  const stayOf = w => {
    if (!w || !w.listing || !DAY.test(String(w.in)) || !DAY.test(String(w.out)) || String(w.out) <= String(w.in)) throw new PmsError(Sx('SayGuestyWasNotToldWhichListingAndWhichNights', "{Guesty} was not told which {listing} and which nights"), { kind: 'error' });
    const adults = Math.max(1, count(w.adults)), children = count(w.children), infants = count(w.infants), pets = count(w.pets);
    return { listingId: String(w.listing), checkInDateLocalized: String(w.in), checkOutDateLocalized: String(w.out), guestsCount: adults + children,
      numberOfGuests: { numberOfAdults: adults, ...(children ? { numberOfChildren: children } : {}), ...(infants ? { numberOfInfants: infants } : {}), ...(pets ? { numberOfPets: pets } : {}) },
      ...(w.guestId ? { guestId: String(w.guestId) } : w.guest ? { guest: guestOf(w.guest) } : {}) };
  };
  const books = {
    born: 'Reservations', get statuses() { return Object.keys(called('state', MENU.NewReservationStates)); }, owners: 'HomeOwners', guests: 'Guests',
    // A guest's booking. want: { listing, in, out, status, adults, children, infants, pets, guestId | guest: { first, last, email, phone },
    // fare, cleaning, skip: { calendar, terms }, source }. Gives { id, code, status } as Guesty made it.
    async make(c, want) {
      const body = stayOf(want);
      if (!body.guestId && !body.guest) throw new PmsError(Sx('SayGuestyWasNotToldWhoTheGuestIs', "{Guesty} was not told who the {guest} is"), { kind: 'error' });
      if (!books.statuses.includes(want.status)) throw new PmsError(Sx('SayGuestyDoesNotMakeAReservationInThatState', "{Guesty} does not make {a reservation} in that state"), { kind: 'error' });
      const fare = want.fare === undefined || want.fare === null || want.fare === '' ? null : N(want.fare), cleaning = want.cleaning === undefined || want.cleaning === null || want.cleaning === '' ? null : N(want.cleaning), skip = want.skip || {};
      return madeOf(await c.send('POST', '/reservations-v3', { ...body, status: called('state', MENU.NewReservationStates)[want.status], source: String(want.source || 'Mench').slice(0, 50),
        ...(fare !== null && fare >= 0 ? { accommodationFare: fare } : {}), ...(cleaning !== null && cleaning >= 0 ? { cleaningFee: cleaning } : {}),
        ...(skip.calendar ? { ignoreCalendar: true } : {}), ...(skip.terms ? { ignoreTerms: true, ignoreBlocks: true } : {}) }, { plain401: true }));
    },
    // An owner's stay, confirmed at once. want: { listing, in, out, owner: { id, name, email, phone }, family, adults..., guestId | guest, note }.
    // `family`: friends or family of the owner stay, not the owner.
    async owner(c, want) {
      const body = stayOf(want), o = want.owner || {};
      if (!o.id) throw new PmsError(Sx('SayGuestyWasNotToldWhichOwnerItIsFor', "{Guesty} was not told which owner it is for"), { kind: 'error' });
      const note = String(want.note || '').trim().slice(0, 2000);
      return madeOf(await c.send('POST', '/reservations-v3/owner/confirmed', { ...body, source: want.family ? 'owner-guest' : 'owner',
        creationInfo: { owner: { _id: String(o.id), ...(o.name ? { fullName: String(o.name) } : {}), ...(o.email ? { email: String(o.email) } : {}), ...(o.phone ? { phone: String(o.phone) } : {}) } },
        ...(note ? { notes: { other: note } } : {}) }, { plain401: true }));
    },
  };
  // and one of one's own given other nights or another home, ended or charged for more, and nights closed by hand (apps/43017.change.js). `reasons`: what Guesty calls each reason a night is closed for
  books.changes = require('./43017.change')({ one: one.Reservations, status: statusOf, closed: closedBy, booked: letter => G.means('booked', letter), itself: letter => G.means('itself', letter), enders: () => called('ended', MENU.ReservationChangeBy) });
  Object.defineProperty(books, 'reasons', { enumerable: true, get: () => called('shut', MENU.BlockReasons) });
  // What Guesty holds in one listing's custom fields at this moment, by each of its two routes, and the fields its account
  // defines (a value set in Guesty did not reach Mench; the audit reads Guesty as an import does and says where each value
  // is). A route that does not answer is named with why, never passed over.
  const audit = { Listings: async (c, ctx, id) => {
    const tried = async f => { try { return { got: await f() }; } catch (e) { if (!(e instanceof PmsError)) throw e; return { error: [e.kind, e.status].filter(Boolean).join(' ') || 'error' }; } };
    const item = x => ({ id: String(first(x.fieldId, pick(x, 'customField', '_id'), pick(x, 'customField', 'id'), x._id, x.id) || ''), name: text(first(x.displayName, x.key)) || '', value: val(first(x.fullText, x.value)) });
    const a = await tried(() => c.get('/properties-api/custom-fields/' + encodeURIComponent(id)));
    const l = await tried(() => c.get('/listings/' + encodeURIComponent(id), { fields: LISTING_FIELDS() }));
    const d = await tried(() => c.get('/accounts/' + encodeURIComponent(ctx.account.id) + '/custom-fields'));
    const doc = l.got && typeof l.got === 'object' ? l.got : {};
    // `raw`: the listing as an import would read it now (its own fields, and its custom values by their own route), for every field to be compared
    return { id: String(id), raw: l.error || !doc._id ? null : { ...doc, ...(a.error ? {} : { customFieldValues: arr(a.got) }) }, nickname: text(doc.nickname) || '', title: text(doc.title) || '', type: text(doc.type) || '', parent: text(first(pick(doc, 'mtl', 'p'), pick(doc, 'mtl', 'parent'), pick(doc, 'mtl', 'parentId'))) || '',
      api: a.error ? { error: a.error } : { shape: Array.isArray(a.got) ? 'list' : a.got && typeof a.got === 'object' ? Object.keys(a.got).slice(0, 12).join(', ') : typeof a.got, rows: arr(a.got).filter(x => x && typeof x === 'object').map(item) },
      doc: l.error ? { error: l.error } : { rows: list(doc.customFields).filter(x => x && typeof x === 'object').map(item) },
      defs: d.error ? { error: d.error } : { rows: arr(d.got).filter(x => x && typeof x === 'object').map(customField) } };
  } };
  // Guesty's calls (webhooks). Subscribed through its API for one address, signed with a key of that address's own
  // (Guesty sends them through Svix: the id, the time and the body, signed with HMAC-SHA256 under the key after "whsec_").
  // Which it is asked for, and what each is about, are lines of #KnowWhatGuestyMeans. It has begun to end one of them (the calendar's): an account that is refused it is subscribed to the others, and its
  // blocked nights go on being read every hour
  const eventsOf = l => l.words.split(',').map(w => w.trim()).filter(Boolean), events = () => G.all('call').flatMap(eventsOf), aboutOf = e => (G.all('call').find(l => eventsOf(l).includes(e)) || { born: '' }).born;      // (named there as Guesty writes them)
  const subscribe = async (c, method, path, url) => { try { return await c.send(method, path, { url, events: events() }); } catch (e) { if (!(e instanceof PmsError) || (e.status !== 400 && e.status !== 422)) throw e; return c.send(method, path, { url, events: events().filter(x => !G.means('refused', x)) }); } };
  const hooks = {
    get events() { return events(); },
    // subscribe an address: a subscription it already has is kept and given these events. Gives its id and the key its calls are signed with
    on: async (c, url) => {
      const had = arr(await c.get('/webhooks')).find(w => w && w.url === url);
      const got = had ? await subscribe(c, 'PUT', '/webhooks/' + encodeURIComponent(first(had._id, had.id)), url) : await subscribe(c, 'POST', '/webhooks', url);
      const id = first(got && got._id, got && got.id, had && had._id, had && had.id), k = await c.get('/webhooks-v2/secret', { url });
      const secret = text(typeof k === 'string' ? k : first(k && k.secret, k && k.key, k && k.signingSecret, k && k.data && k.data.secret, k && k.data && k.data.key));
      if (!id || !secret) throw new PmsError(Sx('SayGuestyDidNotGiveTheKeyItsCallsAreSignedWith', "{Guesty} did not give the key its calls are signed with"), { kind: 'error' });
      return { id: String(id), secret };
    },
    // does Guesty still hold the subscription? false where it has none by that id, null where it has one for another address. `same`: nothing new
    // is asked for; else the subscription is given the events asked for now
    again: async (c, id, url, same) => {
      const had = arr(await c.get('/webhooks')).find(w => w && String(first(w._id, w.id)) === String(id));
      if (!had || had.url !== url) return had ? null : false;
      if (!same && !events().every(e => list(had.events).includes(e))) await subscribe(c, 'PUT', '/webhooks/' + encodeURIComponent(id), url);
      return true;
    },
    off: async (c, id) => { try { await c.send('DELETE', '/webhooks/' + encodeURIComponent(id)); } catch (e) { if (!(e instanceof PmsError) || e.kind !== 'missing') throw e; } },
    // is this call Guesty's: signed under the address's key, and sent within five minutes of now. `id`: what tells one call from the same call sent again
    signed: (secret, headers, raw) => {
      const id = String(headers['svix-id'] || ''), stamp = String(headers['svix-timestamp'] || ''), given = String(headers['svix-signature'] || '');
      if (!id || !/^\d{9,11}$/.test(stamp) || Math.abs(now() / 1000 - N(stamp)) > 300 || !secret) return null;
      const want = crypto.createHmac('sha256', Buffer.from(String(secret).replace(/^whsec_/, ''), 'base64')).update(id + '.' + stamp + '.' + raw).digest();
      const ok = given.split(' ').some(part => { const [v, sig] = part.split(','); if (v !== 'v1' || !sig) return false; const got = Buffer.from(sig, 'base64'); return got.length === want.length && crypto.timingSafeEqual(got, want); });
      return ok ? id : null;
    },
    // What a call is about: the records to read again, [{ born, id, hint }], or `gone: true` for one that was deleted there. A call that
    // names nothing readable gives none, and says `why` in a word where that is as it should be.
    route: b => {
      const e = String((b && b.event) || ''), d = (b && b.data && typeof b.data === 'object' ? b.data : {}), rv = (b && b.reservation && typeof b.reservation === 'object' ? b.reservation : {}), out = [];
      const of = (o, ...more) => first(o && typeof o === 'object' ? first(o._id, o.id) : text(o), ...more), about = aboutOf(e), gone = G.means('gone', e) ? { gone: true } : {};
      if (about === 'reservations') { const res = first(d.reservationId, b && b.reservationId, rv._id, rv.id); if (res) out.push({ born: 'Reservations', id: String(res), hint: { code: text(first(d.confirmationCode, rv.confirmationCode)), createdAt: text(first(d.createdAt, rv.createdAt)) } });
        if (res && !G.means('folio', e)) out.push(...calendarsOf(d, rv)); }
      else if (about === 'conversations') {
        // the owners' inbox calls by the same name as the guests' (Guesty's guide): what is said with an owner is not brought in
        const cv = (b && b.conversation && typeof b.conversation === 'object' ? b.conversation : {}), id = first(cv._id, cv.id), booked = bookedIn(cv), guest = guestIn(cv);
        if (/owner/i.test(String(cv.conversationWith || ''))) { out.why = 'owner'; return out; }
        const res = first(b && b.reservationId, d.reservationId, rv._id, rv.id, pick(b, 'message', 'reservationId'), booked[0] && first(booked[0]._id, booked[0].id));
        if (id || res) out.push({ born: 'Conversations', id: id ? String(id) : '', hint: { reservation: res ? String(res) : '', guest, ...(id ? { said: briefly(cv) } : {}) } });
      }
      else if (about === 'guests') { const id = of(b.guest, d.guestId, d._id, b.guestId); if (id) out.push({ born: 'Guests', id: String(id), ...gone }); }
      // nights opened, closed or priced anew by hand or by a pricing tool: many in a row for one listing, so its calendar is read once they have passed
      else if (about === 'pmsblocks') { for (const l of ids(...list(b.calendar).map(x => x && first(x.listingId, idOf(x.listing))), idOf(b.listing), d.listingId).slice(0, 20)) out.push({ born: 'PMSBlocks', id: l, wait: 20000 }); }
      else if (about === 'listings') { const id = of(b.listing, d.listingId, d._id, b.listingId); if (id) out.push({ born: 'Listings', id: String(id), ...gone }, ...(gone.gone ? [] : [{ born: 'PMSLicenses', id: String(id) }])); }
      else if (about === 'pmstasks') { const id = of(b.task, d.taskId, d._id, b.taskId); if (id) out.push({ born: 'PMSTasks', id: String(id), ...gone }); }
      return out;
    }
  };

  // [the kind, as the entity that stands for it was born on Mench; how it is counted, read whole, and shaped]. In the order a preview reads them.
  const kinds = [
    { born: 'PMSAccount', read: async (c, ctx) => ({ total: 1, exact: true, sample: [ctx.account.raw] }), pull: async function* (c, ctx) { yield [ctx.account.raw]; }, shape: accountOf },
    { born: 'Listings', read: async c => {
      // Guesty leaves inactive listings out unless asked: all of them are counted, the active ones and the others
      const all = await counted('/listings', {})(c), on = await counted('/listings', { active: true })(c), off = await counted('/listings', { active: false })(c);
      const total = Math.max(all.total, on.total + off.total);
      return { total, exact: all.exact && on.exact && off.exact, sample: all.sample.length >= on.sample.length ? all.sample : [...on.sample, ...off.sample].slice(0, 100), note: Sx('SayActiveNot8fvw', "{} active, {} not", on.total, (Math.max(0, total - on.total))) };
    }, pull: allListings, shape: listing },
    { born: 'PMSLicenses', read: counted('/listings', { fields: LICENSE_FIELDS }), pull: allLicenses, shape: licenseRec },
    { born: 'PMSBlocks', read: async c => ({ ...(await counted('/listings', { active: true, fields: '_id' })(c)), sample: [], note: Sx('SayTheBlockedNightsOfEveryActiveListingOneReque44c1', "The blocked nights of every active {listing}: one request to {Guesty} for each") }), pull: allBlocks, shape: blocksRec },
    { born: 'ListingCustomFields', read: (c, ctx) => whole('/accounts/' + encodeURIComponent(ctx.account.id) + '/custom-fields', fieldsOf('listing'))(c), pull: (c, ctx) => once('/accounts/' + encodeURIComponent(ctx.account.id) + '/custom-fields', fieldsOf('listing'))(c), shape: customField },
    { born: 'ReservationCustomFields', read: (c, ctx) => whole('/accounts/' + encodeURIComponent(ctx.account.id) + '/custom-fields', fieldsOf('reservation'))(c), pull: (c, ctx) => once('/accounts/' + encodeURIComponent(ctx.account.id) + '/custom-fields', fieldsOf('reservation'))(c), shape: customField },
    { born: 'ListingTags', read: whole('/listings/tags'), pull: once('/listings/tags'), shape: t => (typeof t === 'string' && t.trim() ? { id: t.trim(), name: t.trim() } : null) },
    { born: 'Amenities', read: whole('/properties-api/amenities/supported'), pull: once('/properties-api/amenities/supported'),
      shape: a => { const name = typeof a === 'string' ? a : a && a.name; return name ? { id: name, name, about: a && a.group ? Sx('SaySomethingAListingOffersItsGuestsInTheGroup9oqn', "Something {a listing} offers its {guests}, in the group {}.", String(a.group).slice(0, 60)) : '' } : null; } },
    { born: 'Complexes', read: whole('/properties-api/complexes'), pull: once('/properties-api/complexes'), shape: x => ({ id: first(x.id, x._id), fields: F.read('complex', x), links: { Listings: list(x.propertyIds).map(idOf) } }) },
    // only what names a channel is asked for: Guesty's whole answer carries each booking site's own sign-in tokens, which nothing here has a use for.
    // An account that refuses the shorter question is asked the whole one; either way the platform's name is all that is read.
    { born: 'Channels', read: async c => { let got; try { got = await counted('/integrations', { fields: CHANNEL_FIELDS })(c); } catch (e) { if (e.status !== 400) throw e; got = await counted('/integrations', {})(c); } return { ...got, sample: (got.sample || []).map(channelOnly) }; },
      pull: async function* (c) {
        let query = { fields: CHANNEL_FIELDS }, any = false;
        for (;;) {
          try { for await (const page of c.pages('/integrations', query)) { any = true; yield page.rows.map(channelOnly); } return; }
          catch (e) { if (any || e.status !== 400 || !query.fields) throw e; query = {}; }
        }
      }, shape: i => { const name = channel(i && i.platform); return name ? { id: first(i._id, i.id, name), name } : null; } },
    { born: 'HomeOwners', read: counted('/owners', { pagination: true }), ...shaped('/owners', { pagination: true }), shape: owner },
    { born: 'TeamUsers', read: counted('/users', {}, { size: 200 }), ...shaped('/users', {}, { size: 200 }), shape: teamUser },
    { born: 'Guests', read: async c => {
      try { return await counted('/guests-crud', { columns: GUEST_COLUMNS })(c); }
      catch (e) { if (e.status !== 400) throw e; return counted('/guests-crud', { columns: 'id fullName guestEmail guestPhone' })(c); }   // a column this account does not have
    }, pull: async function* (c) {
      let columns = GUEST_COLUMNS, any = false;
      for (;;) {
        try { for await (const page of c.pages('/guests-crud', { columns })) { any = true; yield page.rows; } return; }
        catch (e) { if (any || e.status !== 400 || columns !== GUEST_COLUMNS) throw e; columns = 'id fullName guestEmail guestPhone'; }
      }
    }, shape: guest },
    { born: 'Reservations', read: async c => {
      // counted on the plain list; what one holds is read from the list that carries its money, where the account is given it
      const n = await walked('/reservations-v3/search', { sort: '_id' }, { most: 400 })(c);
      try { const rich = (await c.get('/reservations-reports/reservations/search', { limit: 100, skip: 0, sort: 'createdAt' })) || {}; if (Array.isArray(rich.results) && rich.results.length) n.sample = rich.results; }
      catch (e) { if (!(e instanceof PmsError) || e.kind === 'pair' || e.kind === 'busy') throw e; n.note = Sx('SayWithoutWhatEachReservationIsWorthThisAccount8slb', "Without what each {reservation} is worth: this account is not given that list"); }
      return n;
    }, pull: allReservations, shape: reservation },
    // a preview reads the messages of a few conversations too, so it can say about how many intents their words come to
    { born: 'Conversations', read: async c => { const r = await c.get('/communication/conversations', { limit: 100 }), d = (r && r.data) || {}, rows = d.conversations || [], weigh = [];
      for (const cv of rows.slice(0, 6)) { try { weigh.push({ ...cv, posts: await messagesOf(c, cv._id) }); } catch (e) { if (!(e instanceof PmsError) || e.kind === 'pair' || e.kind === 'busy') throw e; } }
      return { total: N(d.count) >= rows.length ? N(d.count) : rows.length, exact: N(d.count) >= 0, sample: [...weigh, ...rows.slice(weigh.length)], weigh: weigh.length ? weigh : undefined,
        note: Sx('SayEachWithItsMessagesOneMoreRequestToGuestyFor03v9', "Each with its {messages}: one more request to {Guesty} for every {conversation}, so the first import of these takes about an hour for every 3,000") }; }, pull: allConversations, shape: conversation },
    { born: 'GuestReviews', read: walked('/reviews', {}, { list: reviews, most: 300 }), ...shaped('/reviews', {}, { list: reviews }), shape: review },
    { born: 'PMSTasks', read: walked('/tasks-open-api/tasks', { columns: TASK_COLUMNS }, { list: arr, most: 200 }), ...shaped('/tasks-open-api/tasks', { columns: TASK_COLUMNS }, { list: arr }), shape: task },
    { born: 'SavedReplies', read: counted('/saved-replies', {}), ...shaped('/saved-replies', {}), shape: savedReply }
  ];

  // where a member changes a record at Guesty: a listing's page (its ID is what follows /properties/ in Guesty's own address
  // bar), and its Owner & license page, where its license is edited
  // Where a record is at Guesty, for a member to open it there: a listing; its license; its custom fields, under Details & Layout
  const pages = { Listings: id => 'https://app.guesty.com/properties/' + encodeURIComponent(id), PMSLicenses: id => 'https://app.guesty.com/properties/' + encodeURIComponent(id) + '/owners-and-license',
    ListingCustomFields: id => 'https://app.guesty.com/properties/' + encodeURIComponent(id) + '/custom-fields',
    Reservations: id => 'https://app.guesty.com/reservations/' + encodeURIComponent(id) + '/summary' };
  return { born: 'Guesty', get who() { return Sx('SayGuesty', "{Guesty}"); }, get steps() { return [Sx('SayOpenIntegrationsThenDeveloperToolsThenOAuthA5uto', "Open Integrations, then Developer tools, then OAuth applications"), Sx('SayPressNewApplicationNameItMenchAndSaveItGuest3ufq', "Press New application, name it {Mench} and save it. {Guesty} then shows two codes, the client secret only this once.")]; }, asks, looksRight, issue, open, account, kinds, writes, sends: { Conversations: true, Reservations: true }, answers, files: filesAt, books, one, there, audit, glance, looks, hooks, pages, before: [new URL(BASE).host], get where() { return Sx('SayInGuestyIntegrationsThenOAuthApplicationsMak3u29', "In {Guesty}: Integrations, then OAuth Applications. Make a new application for {Mench} and copy its client ID and client secret. The secret is shown once."); } };      // read when it is shown, so it follows Mench
};
module.exports.PmsError = PmsError;
module.exports.parse = parse;
Object.assign(module.exports, { spoken, WHY });
