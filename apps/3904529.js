// App 3904529 on mench.com: Google Workspace (@GoogleWorkspace), as it was named on 15 December 2026. Until then this file was gmail.js.
// Gmail for a company on its own domain (Google Workspace): a mailbox read as threads (Shervin, 9 December 2026).
//
// apps/3900164.js connects it and keeps what it needs as private values; this file asks Google; apps/3900164.pmsimport.js writes what it answers as
// threads of posts, one post an email, each answering the one before it in its thread.
//
//   how it connects   through an application the company makes in its own Google Cloud (its consent screen set to
//                     Internal, so Google asks for no review): its client ID and secret are typed into Connectors, then
//                     the member signs in at Google as the mailbox. Google answers with a code, exchanged here for a
//                     token to read with and one to renew it with. No password of the mailbox is ever seen
//   what it may do    read the mailbox (gmail.readonly), and send from it (gmail.send, Shervin, 10 December): an AI app the
//                     member asks proposes an email on its answer, and it is sent only once the member approves it there,
//                     signed in on the site (acts.js). Not label, not delete, not read drafts. A mailbox signed in to
//                     before sending was asked for is signed in to again to send: Google asks the member once more
//   how far back      the member says when connecting: a day, a week or a month. Threads with mail since then are read
//   new mail          asked for once a minute (apps/3900164.js): the threads with mail since the last look are read again, and
//                     only the emails the ledger lacks are written
//   an email          its sender is found on the ledger by their address (apps/3900164.pmsimport.js): a guest a PMS connection brought
//                     in who writes to the mailbox is the same user. What the mailbox itself sent is the connection's own
//                     post, and names whom it was sent to. Drafts are not read; spam and the bin are not listed
//   quoted mail       an answer usually carries the whole thread under it. That part is left out: each email is a post
//                     of its own, and the one it answers is the post before it
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const { PmsError } = require('./43017');
const N = Number;
const BASE = 'https://gmail.googleapis.com/gmail/v1', TOKEN_URL = 'https://oauth2.googleapis.com/token', AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send';
const waitAtMost = ms => (typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);

/* ---------- reading an email ---------- */
// A part's words: its bytes read in the character set the part itself names (mail from older programs is often not UTF-8).
const decode = (data, charset = '') => { try { const bytes = Buffer.from(String(data || '').replace(/-/g, '+').replace(/_/g, '/'), 'base64'), cs = String(charset || '').trim().toLowerCase();
  if (cs && cs !== 'utf-8' && cs !== 'utf8' && cs !== 'us-ascii') { try { return new TextDecoder(cs).decode(bytes); } catch (e) { /* a set this server does not know: read as UTF-8 */ } }
  return bytes.toString('utf8'); } catch (e) { return ''; } };
const charsetOf = p => { const h = (Array.isArray(p && p.headers) ? p.headers : []).find(x => x && String(x.name || '').toLowerCase() === 'content-type'); const m = h && /charset\s*=\s*"?([^";\s]+)/i.exec(String(h.value || '')); return m ? m[1] : ''; };
const NAMED = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…', copy: '©', reg: '®', trade: '™', euro: '€', pound: '£', deg: '°', middot: '·', bull: '•', laquo: '«', raquo: '»',
  eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', ucirc: 'û', ugrave: 'ù', iuml: 'ï', icirc: 'î', ntilde: 'ñ', aacute: 'á', iacute: 'í', oacute: 'ó', uacute: 'ú', uuml: 'ü', ouml: 'ö', auml: 'ä', szlig: 'ß', Eacute: 'É' };
const entities = s => String(s).replace(/&(#x[0-9a-f]{1,6}|#[0-9]{1,7}|[a-z]{2,8});/gi, (all, e) => { if (e[0] !== '#') return Object.prototype.hasOwnProperty.call(NAMED, e) ? NAMED[e] : Object.prototype.hasOwnProperty.call(NAMED, e.toLowerCase()) ? NAMED[e.toLowerCase()] : all;
  const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); try { return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : ''; } catch (err) { return ''; } });
const headerOf = (m, name) => { const h = ((m && m.payload && m.payload.headers) || []).find(x => x && String(x.name || '').toLowerCase() === name); return h ? String(h.value || '') : ''; };
// "Ann Guest <ann@stays.test>, bob@x.com" as [{ name, email }], each address once.
function addresses(value) {
  const out = [], seen = new Set();
  for (const part of String(value || '').split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)) {
    const m = /<([^<>\s]+@[^<>\s]+)>/.exec(part) || /([^\s<>"',;]+@[^\s<>"',;]+)/.exec(part);
    if (!m) continue;
    const email = m[1].trim().toLowerCase(), name = part.replace(m[0], '').replace(/["<>]/g, '').replace(/\s+/g, ' ').trim();
    if (!seen.has(email)) { seen.add(email); out.push({ email, name: name && name.toLowerCase() !== email ? name.slice(0, 80) : '' }); }
  }
  return out;
}
// Words that came as a web page: what an answer quotes of the mail before it is dropped, its line breaks kept, its tags dropped.
const fromHtml = html => String(html || '').replace(/<(script|style|head)[\s\S]*?<\/\1>/gi, '').replace(/<(div|blockquote)[^>]*class="[^"]*gmail_(quote|attr)[^"]*"[\s\S]*$/i, '').replace(/<blockquote[\s\S]*$/i, '')
  .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|tr|li|h[1-6])>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&[#a-z0-9]{2,8};/gi, entities);
// Plain words: from the line that says who wrote the mail before ("On … wrote:") on, when quoted lines follow it, nothing is kept.
function unquoted(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const next = lines.slice(i + 1, i + 4).find(l => l.trim() !== '');
    if ((/^(On\b.{6,300}\bwrote:|Le\b.{6,300}\ba écrit\s*:|El\b.{6,300}\bescribió:|-{2,}\s*(Original Message|Forwarded message)\s*-{2,})\s*$/i.test(lines[i].trim()) && (next === undefined || /^>/.test(next.trim()) || /^-{2,}/.test(lines[i].trim())))
      || (/^>/.test(lines[i]) && lines.slice(i).every(l => /^>/.test(l) || l.trim() === ''))) return lines.slice(0, i).join('\n');
  }
  return lines.join('\n');
}
const tidy = t => String(t || '').replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
// The words of a message: its plain part where it has one, otherwise its web page read as words; and how many files it carries.
function wordsOf(m) {
  let plain = '', html = '', files = 0;
  const walk = p => { if (!p || typeof p !== 'object') return;
    if (p.filename) { files++; return; }
    const type = String(p.mimeType || '').toLowerCase(), data = p.body && p.body.data;
    if (data && type === 'text/plain' && !plain) plain = decode(data, charsetOf(p)); else if (data && type === 'text/html' && !html) html = decode(data, charsetOf(p));
    for (const x of Array.isArray(p.parts) ? p.parts : []) walk(x); };
  walk(m && m.payload);
  return { text: tidy(plain ? unquoted(plain) : fromHtml(html)) || tidy(String((m && m.snippet) || '')), files };
}
const stamped = ms => { const d = new Date(N(ms)); return isNaN(d) ? '' : d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; };
const said = a => a ? (a.name ? a.name + ' <' + a.email + '>' : a.email) : '';
// A thread as Google gives it, in the one shape a thread is written from. `mailbox`: the address the connection signed in as.
function thread(raw, mailbox) {
  const own = String(mailbox || '').toLowerCase(), msgs = (Array.isArray(raw && raw.messages) ? raw.messages : []).filter(m => m && m.id && !(Array.isArray(m.labelIds) && m.labelIds.includes('DRAFT')))
    .sort((a, b) => N(a.internalDate) - N(b.internalDate));
  if (!raw || !raw.id || !msgs.length) return null;
  const one = m => {
    const from = addresses(headerOf(m, 'from'))[0] || null, to = [...addresses(headerOf(m, 'to')), ...addresses(headerOf(m, 'cc'))].filter(a => a.email !== own);
    const out = (Array.isArray(m.labelIds) && m.labelIds.includes('SENT')) || (!!from && from.email === own), w = wordsOf(m);
    return { id: m.id, at: N(m.internalDate) || undefined, side: out ? 'out' : 'in', from: out || !from ? null : { email: from.email, name: from.name }, to: out ? to.slice(0, 8).map(a => ({ email: a.email, name: a.name })) : [],
      text: '[' + [stamped(m.internalDate), out ? 'To ' + (said(to[0]) || 'nobody named') + (to.length > 1 ? ' and ' + (to.length - 1) + ' more' : '') : said(from) || 'Sender not named', 'Email'].filter(Boolean).join(' · ') + ']\n'
        + (w.text || '(no words)') + (w.files ? '\n(' + w.files + (w.files === 1 ? ' attachment)' : ' attachments)') : '') };
  };
  const subject = headerOf(msgs[0], 'subject').replace(/\s+/g, ' ').trim();
  return { id: String(raw.id), title: subject || '(no subject)', msgs: msgs.map(one), lang: 'en', stamp: String(raw.historyId || msgs.length + ':' + msgs[msgs.length - 1].id), fields: {}, options: {}, links: {} };
}

module.exports = ({ fetch: ask = globalThis.fetch, base = BASE, tokenUrl = TOKEN_URL, authUrl = AUTH_URL, gap = 60, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now } = {}) => {
  const lanes = new Map();                                   // one lane for each mailbox, for as long as the server runs: its requests start `gap` apart
  const laneFor = key => {
    if (!lanes.has(key)) { const lane = { next: 0, until: 0, made: 0, limited: 0 }; let door = Promise.resolve();
      lane.enter = () => { const mine = door.then(async () => { for (let at; (at = Math.max(lane.next, lane.until)) > now();) await sleep(at - now()); lane.next = now() + gap; lane.made++; }); door = mine.catch(() => {}); return mine; };
      if (lanes.size > 2000) lanes.clear();
      lanes.set(key, lane); }
    return lanes.get(key);
  };
  // What a member is asked for, by the handle the field was born with on the ledger.
  const asks = [{ key: 'clientId', born: 'ClientID' }, { key: 'clientSecret', born: 'ClientSecret', secret: true }];
  const looksRight = c => !/^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/i.test(String(c.clientId || '').trim()) ? Sx('SayThatDoesNotLookLikeAGoogleClientIDItEndsInAp29hd', "That does not look like a Google client ID: it ends in .apps.googleusercontent.com")
    : !/^[\x21-\x7e]{10,200}$/.test(String(c.clientSecret || '').trim()) ? Sx('SayThatDoesNotLookLikeAGoogleClientSecret1ozi', "That does not look like a Google client secret") : '';
  // Google's answer to a request for a token, or why it gave none: in its own short word, never the secret or the code.
  async function token(form) {
    let res, got = null;
    try { res = await ask(tokenUrl, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' }, body: new URLSearchParams(form).toString(), signal: waitAtMost(30000) }); got = await res.json().catch(() => null); }
    catch (e) { throw new PmsError(Sx('SayGoogleDidNotAnswer', "Google did not answer"), { kind: 'network' }); }
    if (!res.ok || !got || !got.access_token) {
      const why = got && typeof got.error === 'string' ? got.error.replace(/[^a-z_]/gi, '').slice(0, 40) : '';
      throw new PmsError(why === 'invalid_grant' ? Sx('SayGoogleNoLongerTakesThisSignInSignInWithGoogl8a09', "Google no longer takes this sign-in. Sign in with Google again") : why === 'invalid_client' ? Sx('SayGoogleDidNotAcceptThisClientIDAndSecret3npj', "Google did not accept this client ID and secret") : Sx('SayGoogleGaveNoToken48xl', "Google gave no token ({})", why || res.status), { kind: why === 'invalid_grant' || why === 'invalid_client' ? 'pair' : 'error', status: res.status });
    }
    return { token: String(got.access_token), until: now() + Math.max(60, (N(got.expires_in) || 3600) - 120) * 1000, refresh: got.refresh_token ? String(got.refresh_token) : '' };
  }
  // Signing in at Google: where the member is sent, and the code Google sends them back with exchanged for tokens.
  const signin = {
    scope: SCOPE,
    url: (c, redirect, state, hint = '') => authUrl + '?' + new URLSearchParams({ client_id: String(c.clientId).trim(), redirect_uri: redirect, response_type: 'code', scope: SCOPE, access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', state, ...(hint ? { login_hint: hint } : {}) }).toString(),
    exchange: (c, code, redirect) => token({ grant_type: 'authorization_code', code: String(code), client_id: String(c.clientId).trim(), client_secret: String(c.clientSecret).trim(), redirect_uri: redirect })
  };
  // A new token to read with, for the one kept to renew it with (`had.r`). Without that one the member signs in again.
  const issue = async (c, had) => {
    if (!had || !had.r) throw new PmsError(Sx('SayThisMailboxIsNotSignedInYetSignInWithGoogleT3jkq', "This mailbox is not signed in yet. Sign in with Google to finish connecting it"), { kind: 'pair' });
    return token({ grant_type: 'refresh_token', refresh_token: String(had.r), client_id: String(c.clientId).trim(), client_secret: String(c.clientSecret).trim() });
  };

  // A way to ask one mailbox. `lane` names it; `token` reads it; `renew` gives a new token when Google stops taking this one.
  function open({ lane: laneKey, token: first, renew = null }) {
    const lane = laneFor(String(laneKey));
    let tok = String(first || '');
    // a request that sends (`body`) is made once: one that got no answer may have been taken, and is not made again
    async function get(path, query = {}, body) {
      const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString(), sending = body !== undefined;
      for (let attempt = 1, renewed = false; ; attempt++) {
        let res, got = '';
        try { await lane.enter(); res = await ask(base + path + (qs ? '?' + qs : ''), { method: sending ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + tok, accept: 'application/json', ...(sending ? { 'content-type': 'application/json' } : {}) }, ...(sending ? { body: JSON.stringify(body) } : {}), signal: waitAtMost(60000) }); got = await res.text(); }
        catch (e) { res = null; }
        if (!res) { if (attempt >= 3 || sending) throw new PmsError(Sx('SayGmailDidNotAnswer', "Gmail did not answer"), { kind: 'network', path }); await sleep(800 * attempt); continue; }
        if (res.status === 403 && /insufficient|ACCESS_TOKEN_SCOPE/i.test(got)) throw new PmsError(Sx('SayGoogleHasNotLetMenchSendFromThisMailboxYetIn4yem', "Google has not let Mench send from this mailbox yet. In Connectors, open the mailbox and sign in with Google again: Google asks once whether Mench may send"), { kind: 'refused', path, status: 403 });
        if (res.status >= 200 && res.status < 300) { try { return got ? JSON.parse(got) : null; } catch (e) { throw new PmsError(Sx('SayGmailAnsweredWithSomethingThatIsNotJSON4tws', "Gmail answered with something that is not JSON"), { kind: 'error', path, status: res.status }); } }
        if (res.status === 401 && renew && !renewed) { renewed = true; tok = String(await renew()); continue; }
        if (res.status === 429 || (res.status === 403 && /rateLimitExceeded|userRateLimitExceeded/.test(got))) {
          lane.limited++; lane.until = Math.max(lane.until, now() + Math.min(60, 2 * attempt) * 1000);
          if (attempt >= 6) throw new PmsError(Sx('SayGmailKeptRefusingForBeingAskedTooOften', "Gmail kept refusing for being asked too often"), { kind: 'busy', path, status: res.status });
          continue;
        }
        if (res.status >= 500 && attempt < 3 && !sending) { await sleep(900 * attempt); continue; }
        if (res.status === 401 || res.status === 403) throw new PmsError(res.status === 401 ? Sx('SayGoogleNoLongerTakesThisSignInSignInWithGoogl8a09', "Google no longer takes this sign-in. Sign in with Google again") : Sx('SayGoogleDoesNotLetThisApplicationReadTheMailbo9erd', "Google does not let this application read the mailbox: the Gmail API has to be switched on for it"), { kind: res.status === 401 ? 'pair' : 'refused', path, status: res.status });
        throw new PmsError(Sx('SayGmailAnswered4klc', "Gmail answered {}", res.status), { kind: res.status === 404 ? 'missing' : 'error', path, status: res.status });
      }
    }
    // every thread with mail since a second, a page at a time: [{ id, historyId }]
    async function* threadsSince(second, most = Infinity) {
      let page = '', n = 0;
      do {
        const r = await get('/users/me/threads', { q: 'after:' + Math.max(0, Math.floor(second)) + ' -in:drafts', maxResults: 100, pageToken: page });
        const rows = (r && Array.isArray(r.threads) ? r.threads : []).filter(t => t && t.id);
        n += rows.length; page = (r && r.nextPageToken) || '';
        if (rows.length) yield { rows, estimate: N(r.resultSizeEstimate) || 0, more: !!page };
      } while (page && n < most);
    }
    return { get, threadsSince, thread: id => get('/users/me/threads/' + encodeURIComponent(id), { format: 'full' }), profile: () => get('/users/me/profile'), spent: () => ({ requests: lane.made, limited: lane.limited }),
      send: (raw, threadId) => get('/users/me/messages/send', {}, { raw, ...(threadId ? { threadId } : {}) }),
      messages: (words, most) => get('/users/me/messages', { q: words, maxResults: most }),
    };
  }
  // Which mailbox the sign-in opens: its address is its id.
  async function account(client) {
    const p = await client.profile(), email = String((p && p.emailAddress) || '').trim().toLowerCase();
    if (!email) throw new PmsError(Sx('SayGoogleDidNotSayWhichMailboxThisIs', "Google did not say which mailbox this is"), { kind: 'error' });
    return { id: email, name: email, raw: { messagesTotal: N(p.messagesTotal) || 0, threadsTotal: N(p.threadsTotal) || 0 } };
  }
  const sinceOf = ctx => Math.floor((N(ctx && ctx.since) || now() - 86400000) / 1000);
  // Every thread with mail since the day the member chose. One the ledger holds as Google's list still describes it is not asked for again.
  async function* allThreads(c, ctx) {
    for await (const page of c.threadsSince(sinceOf(ctx))) {
      const rows = [];
      for (const t of page.rows) {
        if (ctx && ctx.known && String(t.historyId || '') && await ctx.known('PMSEmails', t.id, String(t.historyId)) === 'same') { rows.push({ id: t.id, unchanged: true }); continue; }
        try { rows.push(await c.thread(t.id)); } catch (e) { if (!(e instanceof PmsError) || e.kind !== 'missing') throw e; }      // deleted between the list and the read
      }
      if (rows.length) yield rows;
    }
  }
  const shape = (raw, ctx) => raw && raw.unchanged ? { id: String(raw.id), unchanged: true } : thread(raw, ctx && ctx.account ? ctx.account.id : '');
  const kinds = [{ born: 'PMSEmails',
    // a preview: how many threads hold mail since then (Google's own estimate past the first hundred), and a few of them read, to weigh
    read: async (c, ctx) => { let total = 0, exact = true; const first = [];
      let guess = 0;
      for await (const page of c.threadsSince(sinceOf(ctx), 100)) { total += page.rows.length; if (!first.length) first.push(...page.rows.slice(0, 5)); exact = !page.more; guess = page.estimate; }
      if (!exact) total = Math.max(total, guess);            // more than was listed: Google's own estimate of how many
      const sample = []; for (const t of first) { try { sample.push(await c.thread(t.id)); } catch (e) { if (!(e instanceof PmsError) || e.kind !== 'missing') throw e; } }
      return { total, exact, sample, weigh: sample }; },
    pull: allThreads, shape }];
  // One thread read on its own, when new mail is seen in it.
  const one = { PMSEmails: async (c, ctx, id) => c.thread(id) };
  // New mail: the threads with a message since a second. Asked once a minute for a mailbox that is live.
  // Each with the stamp Google's list gives it, so one that reads as it did at the last look is not asked for again.
  const poll = { every: 60000, changed: async (c, second) => { const out = new Map(); for await (const page of c.threadsSince(second, 300)) for (const t of page.rows) out.set(String(t.id), String(t.historyId || '')); return [...out].map(([id, stamp]) => ({ id, stamp })); } };

  // What an AI app may do through the mailbox (acts.js; Shervin, 10 December): find and read mail at once, and propose an
  // email, which is sent only once the member approves it on the answer. Read and write for emails is what lets one be proposed.
  const sends = { PMSEmails: true };
  const head1 = s => String(s || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  const list = v => (Array.isArray(v) ? v : String(v || '').split(/[,;]/)).map(x => String(x || '').trim()).filter(Boolean);
  const who = v => { const out = []; for (const x of list(v)) for (const a of addresses(x)) if (/^[^\s@<>",;]+@[^\s@<>",;]+\.[a-z]{2,}$/i.test(a.email)) out.push(a); return out; };
  const named = a => a.name ? '"' + a.name.replace(/["\\]/g, '') + '" <' + a.email + '>' : a.email;
  const enc = s => /^[\x20-\x7e]*$/.test(s) ? s : '=?UTF-8?B?' + Buffer.from(s, 'utf8').toString('base64') + '?=';
  const told = m => { const w = wordsOf(m); return { id: String(m.id), from: headerOf(m, 'from'), to: headerOf(m, 'to'), cc: headerOf(m, 'cc') || undefined, subject: headerOf(m, 'subject'), at: stamped(m.internalDate), text: w.text.slice(0, 6000), attachments: w.files || undefined }; };
  const acts = [
    { key: 'search_mail', kind: 'PMSEmails', takes: { words: 'what to look for, as in Gmail\'s own search box: from:ann@x.com, subject:keys, is:unread, newer_than:7d, or plain words', 'limit?': 'how many, newest first: 10 unless said, 25 at most' },
      tells: 'The emails of the mailbox that match, newest first: each with its thread, who sent it, to whom, its subject, when, and its first words.',
      run: async (client, given) => { const words = head1(given.words).slice(0, 300), most = Math.min(25, Math.max(1, Math.round(N(given.limit)) || 10));
        const got = await client.messages(words + ' -in:drafts', most), rows = got && Array.isArray(got.messages) ? got.messages : [];
        const out = []; for (const r of rows.slice(0, most)) { const m = await client.get('/users/me/messages/' + encodeURIComponent(r.id), { format: 'metadata' }); out.push({ id: String(m.id), thread: String(m.threadId), from: headerOf(m, 'from'), to: headerOf(m, 'to'), subject: headerOf(m, 'subject'), at: stamped(m.internalDate), first_words: String(m.snippet || '').slice(0, 300) }); }
        return { found: out.length, emails: out }; } },
    { key: 'read_thread', kind: 'PMSEmails', takes: { thread: 'the id of a thread, as search_mail gives it' }, tells: 'Every email of a thread, oldest first, with what each says (the part it quotes left out).',
      run: async (client, given) => { const raw = await client.thread(String(given.thread || '').trim()), msgs = (raw && Array.isArray(raw.messages) ? raw.messages : []).filter(m => !(Array.isArray(m.labelIds) && m.labelIds.includes('DRAFT')));
        return { thread: String(raw && raw.id || ''), subject: msgs[0] ? headerOf(msgs[0], 'subject') : '', emails: msgs.map(told) }; } },
    { key: 'send_email', kind: 'PMSEmails', changes: true,
      takes: { to: 'who it goes to: one address or a list', 'cc?': 'who is copied', 'subject?': 'its subject: for a reply, the thread\'s own unless said', body: 'what it says, as plain text, signed as the mailbox\'s owner would sign it', 'thread?': 'to answer a thread: its id, as search_mail gives it' },
      tells: 'Propose an email from this mailbox. It is NOT sent: it waits on your answer until the member approves it. Read the thread first when you answer one.',
      plan: async (client, given) => {
        const to = who(given.to), cc = who(given.cc), body = String(given.body || given.text || '').replace(/\r/g, '').trim().slice(0, 20000);
        if (!to.length) throw new PmsError(Sx('SaySayWhomTheEmailGoesToByTheirAddress2pwi', "Say whom the email goes to, by their address"), { kind: 'asked' });
        if (to.length + cc.length > 20) throw new PmsError(Sx('SayThatIsMoreThan20PeopleForOneEmail808z', "That is more than 20 people for one email"), { kind: 'asked' });
        if (!body) throw new PmsError(Sx('SaySayWhatTheEmailSays', "Say what the email says"), { kind: 'asked' });
        let subject = head1(given.subject).slice(0, 250), thread = String(given.thread || '').trim(), refs = '', reply = '';
        if (thread) {
          const raw = await client.thread(thread), msgs = (raw && Array.isArray(raw.messages) ? raw.messages : []).filter(m => !(Array.isArray(m.labelIds) && m.labelIds.includes('DRAFT'))).sort((x, y) => N(x.internalDate) - N(y.internalDate)), last = msgs[msgs.length - 1];
          if (!last) throw new PmsError(Sx('SayThereIsNoSuchThreadInThisMailbox', "There is no such thread in this mailbox"), { kind: 'missing' });
          reply = headerOf(last, 'message-id'); refs = [headerOf(last, 'references'), reply].filter(Boolean).join(' ').slice(-2000);
          if (!subject) { const s = head1(headerOf(msgs[0], 'subject')); subject = /^re:/i.test(s) ? s : 'Re: ' + s; }
        }
        if (!subject) throw new PmsError(Sx('SaySayTheEmailsSubject5fsw', "Say the email's subject"), { kind: 'asked' });
        const p = await client.profile(), from = String((p && p.emailAddress) || '');
        return { on: from, with: { to: to.map(named), cc: cc.map(named), subject, body, thread, reply, refs },
          says: Sx('SaySendAnEmailFromTo7mqg', "Send an email from {} to {}: {}", from, to.map(x => x.email).join(', ') + (cc.length ? ' (copied: ' + cc.map(x => x.email).join(', ') + ')' : ''), subject),
          shows: [{ path: subject, what: thread ? 'reply' : 'new', lines: ['To: ' + to.map(named).join(', '), ...(cc.length ? ['Cc: ' + cc.map(named).join(', ')] : []), 'Subject: ' + subject, '', ...body.split('\n')] }] };
      },
      run: async (client, w) => {
        const lines = ['To: ' + w.to.map(head1).join(', '), ...(w.cc && w.cc.length ? ['Cc: ' + w.cc.map(head1).join(', ')] : []), 'Subject: ' + enc(head1(w.subject)),
          ...(w.reply ? ['In-Reply-To: ' + head1(w.reply), 'References: ' + head1(w.refs)] : []), 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '',
          Buffer.from(String(w.body), 'utf8').toString('base64').replace(/(.{76})/g, '$1\r\n')];
        const raw = Buffer.from(lines.join('\r\n'), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        const sent = await client.send(raw, w.thread || '');
        return { said: Sx('SayGmailSentItTo1cgq', "Gmail sent it to {}", w.to.map(x => head1(x).replace(/^.*<([^>]+)>$/, '$1')).join(', ')) + (sent && sent.id ? ' (' + String(sent.id) + ')' : '') };
      } }];
  // what the model is told the connection holds: the mailbox it is
  const holds = async client => { const p = await client.profile(); return ['the mailbox ' + String((p && p.emailAddress) || '')]; };

  return { born: 'GoogleWorkspace', who: 'Gmail', asks, looksRight, issue, signin, back: [1, 7, 30], open, account, kinds, one, poll, sends, acts, holds,
    get where() { return Sx('SayInGoogleCloudInsideYourWorkspaceOrganization30zf', "In Google Cloud, inside your Workspace organization: make a project, switch the Gmail API on, set the consent screen to Internal, and make an OAuth client of the type Web application with the return address shown below. Copy its client ID and client secret here. You then sign in at Google as the mailbox."); } };      // read when it is shown, so it follows the ledger
};
module.exports.thread = thread;
module.exports.addresses = addresses;
module.exports.unquoted = unquoted;
module.exports.wordsOf = wordsOf;
