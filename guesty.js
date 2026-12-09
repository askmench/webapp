// Guesty, the first PMS the PMS Importer speaks to (pms.js). This file knows how to ask Guesty, and how not to ask too
// often. It never touches the ledger and keeps nothing: the pair, and the token Guesty gives for it, are handed in and
// handed back, and pms.js keeps them sealed on the connection.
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

const BASE = 'https://open-api.guesty.com/v1', TOKEN_URL = 'https://open-api.guesty.com/oauth2/token';
const N = Number;

// What went wrong, in words a member can read. kind: 'pair' (the pair is not accepted), 'tokens' (no token left today),
// 'refused' (this account is not offered that list), 'missing', 'busy' (still limited after waiting), 'network', 'error'.
class PmsError extends Error { constructor(message, more = {}) { super(message); Object.assign(this, more); } }

// A channel's listing id can be a whole number of 19 digits, more than a JavaScript number holds: such numbers are kept
// exact, as text. What stands inside a string is left alone.
const parse = text => JSON.parse(String(text).replace(/"(?:[^"\\]|\\.)*"|(?<![\d.eE+\-])(\d{16,})(?![\d.eE])/g, (m, big) => big ? '"' + big + '"' : m));

// One account's lane: its requests start at least `gap` apart, at most `atOnce` are out at a time, and none starts
// before `until`, which Guesty's own answers push forward.
function laneOf({ perMinute, atOnce, sleep, now }) {
  const gap = Math.ceil(60000 / perMinute), waiting = [];
  const lane = { until: 0, next: 0, busy: 0, made: 0, limited: 0 };
  let door = Promise.resolve();
  lane.take = async () => { while (lane.busy >= atOnce) await new Promise(r => waiting.push(r)); lane.busy++; };
  lane.give = () => { lane.busy--; const r = waiting.shift(); if (r) r(); };
  // through the door one at a time, so the gaps are kept in the order the requests came
  lane.enter = () => { const mine = door.then(async () => { for (let at; (at = Math.max(lane.next, lane.until)) > now();) await sleep(at - now()); lane.next = now() + gap; lane.made++; }); door = mine.catch(() => {}); return mine; };
  return lane;
}

module.exports = ({ fetch: ask = globalThis.fetch, base = BASE, tokenUrl = TOKEN_URL, perMinute = 60, atOnce = 2,
  sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now } = {}) => {
  const lanes = new Map();                                   // one lane for each account, for as long as the server runs
  const laneFor = key => { if (!lanes.has(key)) lanes.set(key, laneOf({ perMinute, atOnce, sleep, now })); return lanes.get(key); };

  // What a member is asked for, by the handles the fields were born with on the ledger.
  const asks = [{ key: 'clientId', born: 'ClientID' }, { key: 'clientSecret', born: 'ClientSecret', secret: true }];
  const looksRight = c => !/^[A-Za-z0-9]{8,80}$/.test(String(c.clientId || '')) ? 'That does not look like a Guesty client ID'
    : !/^[A-Za-z0-9_\-.~+/=]{20,300}$/.test(String(c.clientSecret || '')) ? 'That does not look like a Guesty client secret' : '';

  // The pair for a token. { token, until }: `until` is when to stop using it, an hour before Guesty ends it.
  async function issue(c) {
    let res, text = '';
    try {
      res = await ask(tokenUrl, { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'client_credentials', scope: 'open-api', client_id: String(c.clientId), client_secret: String(c.clientSecret) }).toString() });
      text = await res.text();
    } catch (e) { throw new PmsError('Guesty did not answer. Try again in a moment', { kind: 'network' }); }
    if (res.status === 429) {
      const s = N(res.headers.get('ratelimit-reset')) || N(res.headers.get('retry-after')) || 0, hours = Math.ceil(s / 3600);
      throw new PmsError('Guesty gives one pair five tokens a day, and this pair has had them' + (s > 0 ? '. The next one comes in about ' + (hours > 1 ? hours + ' hours' : 'an hour') : '') + '. A pair made only for Mench has five of its own', { kind: 'tokens', status: 429 });
    }
    if (res.status === 400 || res.status === 401 || res.status === 403) throw new PmsError('Guesty did not accept this client ID and secret', { kind: 'pair', status: res.status });
    if (res.status < 200 || res.status >= 300) throw new PmsError('Guesty answered ' + res.status + ' when asked for a token. Try again in a moment', { kind: 'error', status: res.status });
    let got = null; try { got = JSON.parse(text); } catch (e) { /* said below */ }
    if (!got || !got.access_token) throw new PmsError('Guesty gave no token. Try again in a moment', { kind: 'error' });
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
        try { await lane.enter(); res = await ask(url, { headers: { authorization: 'Bearer ' + token, accept: 'application/json' } }); text = await res.text(); }
        catch (e) { res = null; }
        finally { lane.give(); }
        if (!res) { if (attempt >= 4) throw new PmsError('Guesty did not answer', { kind: 'network', path }); await sleep(800 * attempt); continue; }
        note(res);
        if (res.status >= 200 && res.status < 300) { if (!text) return null; try { return parse(text); } catch (e) { throw new PmsError('Guesty answered with something that is not JSON', { kind: 'error', path, status: res.status }); } }
        if (res.status === 429) {                              // the whole lane stands still for as long as Guesty asks
          const s = N(res.headers.get('retry-after'));
          lane.limited++; lane.until = Math.max(lane.until, now() + Math.min(120, s > 0 ? s : 2 * attempt) * 1000 + 250);
          if (attempt >= 8) throw new PmsError('Guesty kept refusing for being asked too often', { kind: 'busy', path, status: 429 });
          continue;
        }
        if (res.status === 401 && renew && !renewed) { renewed = true; token = await renew(); continue; }
        if (res.status >= 500 && attempt < 4) { await sleep(900 * attempt); continue; }
        throw new PmsError('Guesty answered ' + res.status, { kind: res.status === 401 ? 'pair' : res.status === 403 ? 'refused' : res.status === 404 ? 'missing' : 'error', path, status: res.status });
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
    // Every page of a list that pages by cursor (conversations, and the posts of one).
    async function* cursor(path, query = {}, { size = 100, list, most = Infinity } = {}) {
      for (let after = '', n = 0; n < most; n++) {
        const answer = await get(path, { ...query, limit: size, cursorAfter: after || undefined }), data = (answer && answer.data) || {}, rows = list(data) || [];
        after = (data.cursor && data.cursor.after) || '';
        yield { rows, answer, last: !after || !rows.length };
        if (!after || !rows.length) return;
      }
    }
    return { get, pages, cursor, spent: () => ({ requests: lane.made, limited: lane.limited }) };
  }

  // Who the pair belongs to: the account's id and name.
  async function account(client) {
    const me = await client.get('/accounts/me');
    const id = me && (me._id || me.id || (me.account && me.account._id));
    if (!id) throw new PmsError('Guesty did not say which account this is', { kind: 'error' });
    return { id: String(id), name: String((me && (me.name || me.title || me.companyName)) || '').slice(0, 120), raw: me };
  }

  /* ---------- what an account holds, as a preview counts it ---------- */
  // Each kind is read its own way: Guesty's lists do not answer alike. A reader gives { total, exact, sample }: how many
  // there are (exact, or at least that many), and up to a page of them, from which only the names of the fields are kept.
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

  // A guest's passport and identity numbers are never asked for: nothing on Mench has a use for them.
  const GUEST_COLUMNS = 'id fullName firstName lastName guestEmail guestOtherEmails guestPhone guestOtherPhones guestHometown address nationality preferredLanguage birthday gender tags notes goodToKnowNotes allergies interests dietaryPreferences returningGuest lastCommunicationDate marketingConsent';
  const TASK_COLUMNS = 'id taskTitle status type listing reservation scheduledFor endTime canStartAfter mustFinishBefore assignee';
  const reviews = r => { const d = r && (r.data || r); return Array.isArray(d) ? d : (d && (d.reviews || d.results)) || []; };

  // [the kind, as the user that stands for it was born on the ledger; how it is read]. In the order a preview reads them.
  const kinds = [
    { born: 'PMSAccount', read: async (c, ctx) => ({ total: 1, exact: true, sample: [ctx.account.raw] }) },
    { born: 'Listings', read: async c => {
      // Guesty leaves inactive listings out unless asked: all of them are counted, the active ones and the others
      const all = await counted('/listings', {})(c), on = await counted('/listings', { active: true })(c), off = await counted('/listings', { active: false })(c);
      const total = Math.max(all.total, on.total + off.total);
      return { total, exact: all.exact && on.exact && off.exact, sample: all.sample.length >= on.sample.length ? all.sample : [...on.sample, ...off.sample].slice(0, 100), note: on.total + ' active, ' + Math.max(0, total - on.total) + ' not' };
    } },
    { born: 'ListingCustomFields', read: (c, ctx) => whole('/accounts/' + encodeURIComponent(ctx.account.id) + '/custom-fields')(c) },
    { born: 'ListingTags', read: whole('/listings/tags') },
    { born: 'Amenities', read: whole('/properties-api/amenities/supported') },
    { born: 'Complexes', read: whole('/properties-api/complexes') },
    { born: 'Channels', read: counted('/integrations', {}) },
    { born: 'HomeOwners', read: counted('/owners', { pagination: true }) },
    { born: 'TeamUsers', read: counted('/users', {}, { size: 200 }) },
    { born: 'PhoneBook', read: counted('/contacts', {}, { size: 200 }) },
    { born: 'Vendors', read: counted('/vendors', {}) },
    { born: 'Guests', read: async c => {
      try { return await counted('/guests-crud', { columns: GUEST_COLUMNS })(c); }
      catch (e) { if (e.status !== 400) throw e; return counted('/guests-crud', { columns: 'id fullName guestEmail guestPhone' })(c); }   // a column this account does not have
    } },
    { born: 'Reservations', read: walked('/reservations-v3/search', { sort: '_id' }, { most: 400 }) },
    { born: 'Conversations', read: async c => { const r = await c.get('/communication/conversations', { limit: 100 }), d = (r && r.data) || {}, rows = d.conversations || [];
      return { total: N(d.count) >= rows.length ? N(d.count) : rows.length, exact: N(d.count) >= 0, sample: rows }; } },
    { born: 'GuestReviews', read: walked('/reviews', {}, { list: reviews, most: 300 }) },
    { born: 'PMSTasks', read: walked('/tasks-open-api/tasks', { columns: TASK_COLUMNS }, { list: arr, most: 200 }) },
    { born: 'SavedReplies', read: counted('/saved-replies', {}) }
  ];

  return { born: 'Guesty', who: 'Guesty', asks, looksRight, issue, open, account, kinds, where: 'In Guesty: Integrations, then OAuth Applications. Make a new application for Mench and copy its client ID and client secret. The secret is shown once.' };
};
module.exports.PmsError = PmsError;
module.exports.parse = parse;
