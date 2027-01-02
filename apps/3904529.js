// App 3904529 on mench.com: Google Workspace (@GoogleWorkspace). Gmail for a company on its own domain (Google Workspace): a
// mailbox read as threads.
//
// apps/3900164.js connects it and keeps what it needs as private values; this file asks Google; apps/3900164.pmsimport.js writes what it answers as
// threads of intents, one intent an email, each answering the one before it in its thread.
//
//   how it connects   through an application the company makes in its own Google Cloud (its consent screen set to
//                     Internal, so Google asks for no review): its client ID and secret are typed into Connectors, then
//                     the member signs in at Google as the mailbox. Google answers with a code, exchanged here for a
//                     token to read with and one to renew it with. No password of the mailbox is ever seen
//   what it may do    read the mailbox (gmail.readonly), and send from it (gmail.send): whoever may write through the connection
//                     answers a thread from Messages (`answers`), and an AI app the
//                     member asks proposes an email on its answer, and it is sent only once the member approves it there,
//                     signed in on the site (apps/5699954.js). Not label, not delete, not read drafts. A mailbox signed in to
//                     before sending was asked for is signed in to again to send: Google asks the member once more
//   how far back      the member says when connecting: a day, a week or a month. Threads with mail since then are read
//   new mail          asked for once a minute (apps/3900164.js): the threads with mail since the last look are read again, and
//                     only the emails Mench lacks are written
//   its files         the photos and files of an email are fetched as it is read and kept locked (apps/3541686.files.js): whoever may read the email sees them in
//                     Messages. What cannot be kept (too large, or of a kind no browser shows) stays a line that counts it, and is to be seen in the mailbox
//   an email          its sender is found on Mench by their address (apps/3900164.pmsimport.js): a guest a PMS connection brought
//                     in who writes to the mailbox is the same entity. What the mailbox itself sent is the connection's own
//                     intent, and names whom it was sent to. Drafts are not read; spam and the bin are not listed
//   quoted mail       an answer usually carries the whole thread under it. That part is left out: each email is an intent
//                     of its own, and the one it answers is the intent before it
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { PmsError } = require('./43017'), google = require('./12193'), { means } = require('../theirwords');      // signing in at Google, and asking it
const N = Number;
const BASE = 'https://gmail.googleapis.com/gmail/v1';
const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send';
const LONGEST = 20000;      // how many characters of an email's words are sent: what goes out is one plain message, and Google takes far more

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
// Plain words: from the line that says who wrote the mail before ("On … wrote:", in the words theirwords.js has for it) on, when quoted lines follow it, nothing is kept.
function unquoted(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const next = lines.slice(i + 1, i + 4).find(l => l.trim() !== '');
    if ((lines[i].length < 400 && means('quoted', lines[i].replace(/^[\s-]+/, ''), true) && (next === undefined || /^>/.test(next.trim()) || /^-{2,}/.test(lines[i].trim())))
      || (/^>/.test(lines[i]) && lines.slice(i).every(l => /^>/.test(l) || l.trim() === ''))) return lines.slice(0, i).join('\n');
  }
  return lines.join('\n');
}
const tidy = t => String(t || '').replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
// The words of a message: its plain part where it has one, otherwise its web page read as words; how many files it carries, and where each
// lies (`sent`): what Google calls it in its message, or its bytes where the message holds them itself; how large it says it is, and of what kind (its type, and how its name ends).
function wordsOf(m) {
  let plain = '', html = ''; const sent = [];
  const walk = p => { if (!p || typeof p !== 'object') return;
    if (p.filename) { const b = p.body || {}; sent.push({ ...(b.attachmentId ? { of: String((m && m.id) || ''), at: String(b.attachmentId) } : { data: String(b.data || '') }), size: N(b.size) || 0, type: String(p.mimeType || '').toLowerCase(), ext: ((/\.([a-z0-9]{1,5})$/i.exec(String(p.filename)) || [])[1] || '').toLowerCase() }); return; }
    const type = String(p.mimeType || '').toLowerCase(), data = p.body && p.body.data;
    if (data && type === 'text/plain' && !plain) plain = decode(data, charsetOf(p)); else if (data && type === 'text/html' && !html) html = decode(data, charsetOf(p));
    for (const x of Array.isArray(p.parts) ? p.parts : []) walk(x); };
  walk(m && m.payload);
  return { text: tidy(plain ? unquoted(plain) : fromHtml(html)) || tidy(String((m && m.snippet) || '')), files: sent.length, sent };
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
    return { id: m.id, at: N(m.internalDate) || undefined, side: out ? 'out' : 'in', files: w.sent, from: out || !from ? null : { email: from.email, name: from.name }, to: out ? to.slice(0, 8).map(a => ({ email: a.email, name: a.name })) : [],
      text: '[' + [stamped(m.internalDate), out ? (whom => to.length > 1 ? Sx('SayToAndMore6wot', "To {} and {} more", whom, to.length - 1) : Sx('SayTo4wrm', "To {}", whom))(said(to[0]) || Sx('SayNobodyNamed91m7', "nobody named")) : said(from) || Sx('SaySenderNotNamed', "Sender not named"), Sx('SayEmail', "Email")].filter(Boolean).join(' · ') + ']\n'
        + (w.text || Sx('SayNoWords4xjg', "(no words)")) + (!w.files ? '' : '\n' + (w.files === 1 ? Sx('Say1Attachment6c5g', "(1 attachment)") : Sx('SayAttachments4900', "({} attachments)", w.files))) };
  };
  const subject = headerOf(msgs[0], 'subject').replace(/\s+/g, ' ').trim();
  return { id: String(raw.id), title: subject || Sx('SayNoSubject57pd', "(no subject)"), msgs: msgs.map(one), lang: 'en', stamp: String(raw.historyId || msgs.length + ':' + msgs[msgs.length - 1].id), fields: { ConversationID: String(raw.id) }, options: {}, links: {} };      // (what the mailbox knows the thread by: an answer from Messages is sent there)
}

module.exports = ({ now = Date.now, base = BASE, ...given } = {}) => {
  const { asks, looksRight, signin, issue, line, does } = google({ ...given, now, base, scope: SCOPE, who: 'Gmail', api: 'Gmail API' });
  // A way to ask one mailbox. `lane` names it; `token` reads it; `renew` gives a new token when Google stops taking this one.
  function open(at) {
    const { ask: get, bytes, spent } = line(at);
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
    return { get, threadsSince, thread: id => get('/users/me/threads/' + encodeURIComponent(id), { format: 'full' }), profile: () => get('/users/me/profile'), spent,
      send: (raw, threadId) => get('/users/me/messages/send', {}, { raw, ...(threadId ? { threadId } : {}) }),
      messages: (words, most) => get('/users/me/messages', { q: words, maxResults: most }),
      // a file of a message, as bytes. Google hands it written out in letters, a third longer than it is: no more than that is read of one that may be `most` bytes
      file: async (message, id, most) => { const raw = await bytes('/users/me/messages/' + encodeURIComponent(message) + '/attachments/' + encodeURIComponent(id), {}, Math.ceil(most * 4 / 3) + 4096); let got = null;
        try { got = JSON.parse(raw.toString('utf8')); } catch (e) { /* not what Google hands a file as */ } return got && got.data ? Buffer.from(String(got.data), 'base64url') : null; },
    };
  }
  // Which mailbox the sign-in opens: its address is its id.
  async function account(client) {
    const p = await client.profile(), email = String((p && p.emailAddress) || '').trim().toLowerCase();
    if (!email) throw new PmsError(Sx('SayGoogleDidNotSayWhichMailboxThisIs', "{Google} did not say which mailbox this is"), { kind: 'error' });
    return { id: email, name: email, raw: { messagesTotal: N(p.messagesTotal) || 0, threadsTotal: N(p.threadsTotal) || 0 } };
  }
  const sinceOf = ctx => Math.floor((N(ctx && ctx.since) || now() - 86400000) / 1000);
  // Every thread with mail since the day the member chose. One Mench holds as Google's list still describes it is not asked for again.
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
  const poll = { every: 60000, mail: true, changed: async (c, second) => { const out = new Map(); for await (const page of c.threadsSince(second, 300)) for (const t of page.rows) out.set(String(t.id), String(t.historyId || '')); return [...out].map(([id, stamp]) => ({ id, stamp })); } };

  // The photos and files that came with emails, as bytes and in their order, for Messages to keep and show (apps/3541686.files.js). null for one larger than may be
  // kept (`most` bytes), and for one Google no longer gives: what a message calls its files holds for a while only, so they are asked for as the message is read
  const files = async (c, all, { most = Infinity } = {}) => { const out = [];
    for (const f of all || []) { let got = null;
      if (f && !(f.size > most)) try { got = f.at ? await c.file(f.of, f.at, most) : f.data ? Buffer.from(f.data, 'base64url') : null; } catch (e) { if (!(e instanceof PmsError) || (e.kind !== 'missing' && e.kind !== 'large')) throw e; }
      out.push(got && got.length && got.length <= most ? { bytes: got } : null); }
    return out; };

  // What an AI app may do through the mailbox (apps/5699954.js): find and read mail at once, and propose an email, which is sent only
  // once the member approves it on the answer. Read and write for emails is what lets one be proposed.
  const sends = { PMSEmails: true };
  const head1 = s => String(s || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  const list = v => (Array.isArray(v) ? v : String(v || '').split(/[,;]/)).map(x => String(x || '').trim()).filter(Boolean);
  const real = a => /^[^\s@<>",;]+@[^\s@<>",;]+\.[a-z]{2,}$/i.test(a.email), who = v => { const out = []; for (const x of list(v)) for (const a of addresses(x)) if (real(a)) out.push(a); return out; };
  const named = a => a.name ? '"' + a.name.replace(/["\\]/g, '') + '" <' + a.email + '>' : a.email;
  const enc = s => /^[\x20-\x7e]*$/.test(s) ? s : '=?UTF-8?B?' + Buffer.from(s, 'utf8').toString('base64') + '?=';
  const told = m => { const w = wordsOf(m); return { id: String(m.id), from: headerOf(m, 'from'), to: headerOf(m, 'to'), cc: headerOf(m, 'cc') || undefined, subject: headerOf(m, 'subject'), at: stamped(m.internalDate), text: w.text.slice(0, 6000), attachments: w.files || undefined }; };
  // An email as Google takes it: one plain message, its words in base64, its headers each on one line (so nothing typed into a subject adds a header)
  const whom = x => head1(x).replace(/^"([^"]*)" </, (all, name) => (/^[\x20-\x7e]*$/.test(name) ? all : enc(name) + ' <'));      // (a name that is not plain letters is written as a header takes it)
  const written = w => { const lines = ['To: ' + w.to.map(whom).join(', '), ...(w.cc && w.cc.length ? ['Cc: ' + w.cc.map(whom).join(', ')] : []), 'Subject: ' + enc(head1(w.subject)),
    ...(w.reply ? ['In-Reply-To: ' + head1(w.reply), 'References: ' + head1(w.refs)] : []), 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '',
    Buffer.from(String(w.body), 'utf8').toString('base64').replace(/(.{76})/g, '$1\r\n')];
    return Buffer.from(lines.join('\r\n'), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  // The emails of a thread as they were sent, oldest first, drafts left out; and how an answer to it is headed: under the thread's own subject, as an answer to its last email
  const sentIn = raw => (raw && Array.isArray(raw.messages) ? raw.messages : []).filter(m => m && !(Array.isArray(m.labelIds) && m.labelIds.includes('DRAFT'))).sort((x, y) => N(x.internalDate) - N(y.internalDate));
  const headed = msgs => { const last = msgs[msgs.length - 1], s = head1(headerOf(msgs[0], 'subject')), reply = headerOf(last, 'message-id'); return { subject: /^re:/i.test(s) ? s : 'Re: ' + s, reply, refs: [headerOf(last, 'references'), reply].filter(Boolean).join(' ').slice(-2000) }; };

  /* An email thread is answered from Messages (apps/3541686.messaging.js), by whoever may write through the connection: the answer goes out from the mailbox as one more email of the thread.
       whom       whoever wrote last, at the address they ask answers to be sent to (Reply-To) or else the one they wrote from. Nobody who was only copied. Where the mailbox alone wrote so far, whom its last email went to
       as what    plain words under the thread's own subject, as an answer to its last email, so every mail program shows it in the same thread
       once       a request that got no answer is not made again (apps/12193.js): nobody is written to twice */
  const answers = {
    born: 'PMSEmails', most: 5000,      // (as many characters as Messages keeps of one answer: apps/3541686.messaging.js)
    ways: () => [{ key: 'email', name: Sx('SayEmail', "Email") }],
    async send(c, id, { text: words }) {
      const msgs = sentIn(await c.thread(String(id))); if (!msgs.length) throw new PmsError(Sx('SayThereIsNoSuchThreadInThisMailbox', "There is no such thread in this mailbox"), { kind: 'missing' });
      const p = await c.profile(), own = String((p && p.emailAddress) || '').trim().toLowerCase(), ours = m => (Array.isArray(m.labelIds) && m.labelIds.includes('SENT')) || (addresses(headerOf(m, 'from'))[0] || {}).email === own;
      const came = [...msgs].reverse().find(m => !ours(m)), to = (came ? [...addresses(headerOf(came, 'reply-to')), ...addresses(headerOf(came, 'from'))] : addresses(headerOf(msgs[msgs.length - 1], 'to'))).filter(a => real(a) && a.email !== own).slice(0, 1);
      if (!to.length) throw new PmsError(Sx('SayNobodyInThisThreadGaveAnAddressAnAnswerCanGo7ogm', "Nobody in this thread gave an address an answer can go to"), { kind: 'asked' });
      const sent = await c.send(written({ to: to.map(named), ...headed(msgs), body: String(words).replace(/\r/g, '').trim() }), String(id));
      return { id: sent && sent.id ? String(sent.id) : '', at: new Date(now()).toISOString(), way: { key: 'email' }, to };
    },
    // The record of that one email, as the import reads a thread: added to the thread Mench holds, in the name of the member who sent it. `to`: whom it went to, as an entity on Mench, where one is known. What is not for the
    // other side is written the same way, and Messages says so in its first line
    said(id, sent, { text: words, entity, to }) {
      const at = Date.parse(sent.at) || now(), whom = (sent.to || [])[0];
      return { id: String(id), title: '', lang: 'en', fields: { ConversationID: String(id) }, options: {}, links: {}, msgs: [{ id: String(sent.id), at, side: 'out', files: [], from: entity ? { entity } : null, to: to ? [{ entity: to }] : (sent.to || []).map(a => ({ email: a.email, name: a.name })),
        text: '[' + [stamped(at), Sx('SayTo4wrm', "To {}", said(whom) || Sx('SayNobodyNamed91m7', "nobody named")), Sx('SayEmail', "Email")].join(' · ') + ']\n' + String(words) }] };
    }
  };

  const acts = require('../skills').actions([      // each is told by a skill of its own (`is`, the hashtag it was born with): what it does, and what each thing it is given means
    { key: 'search_mail', is: 'FindEmailsInAMailbox', takes: ['words', 'limit?'],
      run: async (client, given) => { const words = head1(given.words).slice(0, 300), most = Math.min(25, Math.max(1, Math.round(N(given.limit)) || 10));
        const got = await client.messages(words + ' -in:drafts', most), rows = got && Array.isArray(got.messages) ? got.messages : [];
        const out = []; for (const r of rows.slice(0, most)) { const m = await client.get('/users/me/messages/' + encodeURIComponent(r.id), { format: 'metadata' }); out.push({ id: String(m.id), thread: String(m.threadId), from: headerOf(m, 'from'), to: headerOf(m, 'to'), subject: headerOf(m, 'subject'), at: stamped(m.internalDate), first_words: String(m.snippet || '').slice(0, 300) }); }
        return { found: out.length, emails: out }; } },
    { key: 'read_thread', is: 'ReadEveryEmailOfAThread', takes: ['thread'], run: async (client, given) => { const raw = await client.thread(String(given.thread || '').trim()), msgs = (raw && Array.isArray(raw.messages) ? raw.messages : []).filter(m => !(Array.isArray(m.labelIds) && m.labelIds.includes('DRAFT')));
        return { thread: String(raw && raw.id || ''), subject: msgs[0] ? headerOf(msgs[0], 'subject') : '', emails: msgs.map(told) }; } },
    { key: 'send_email', is: 'SendAnEmailOnceApproved',
      takes: ['to', 'cc?', 'subject?', 'body', 'thread?'],
      plan: async (client, given) => {
        const to = who(given.to), cc = who(given.cc), body = String(given.body || given.text || '').replace(/\r/g, '').trim().slice(0, LONGEST);
        if (!to.length) throw new PmsError(Sx('SaySayWhomTheEmailGoesToByTheirAddress2pwi', "Say whom the email goes to, by their address"), { kind: 'asked' });
        if (to.length + cc.length > 20) throw new PmsError(Sx('SayThatIsMoreThan20PeopleForOneEmail808z', "That is more than 20 people for one email"), { kind: 'asked' });
        if (!body) throw new PmsError(Sx('SaySayWhatTheEmailSays', "Say what the email says"), { kind: 'asked' });
        let subject = head1(given.subject).slice(0, 250), thread = String(given.thread || '').trim(), refs = '', reply = '';
        if (thread) {
          const msgs = sentIn(await client.thread(thread));
          if (!msgs.length) throw new PmsError(Sx('SayThereIsNoSuchThreadInThisMailbox', "There is no such thread in this mailbox"), { kind: 'missing' });
          const h = headed(msgs); reply = h.reply; refs = h.refs; if (!subject) subject = h.subject;
        }
        if (!subject) throw new PmsError(Sx('SaySayTheEmailsSubject5fsw', "Say the email's subject"), { kind: 'asked' });
        const p = await client.profile(), from = String((p && p.emailAddress) || '');
        return { on: from, with: { to: to.map(named), cc: cc.map(named), subject, body, thread, reply, refs },
          says: Sx('SaySendAnEmailFromTo7mqg', "Send an email from {} to {}: {}", from, to.map(x => x.email).join(', ') + (cc.length ? Sx('SayCopied08v6', " (copied: {})", cc.map(x => x.email).join(', ')) : ''), subject),
          shows: [{ path: subject, what: thread ? 'reply' : 'new', lines: [Sx('SayTo4fg5', "To: {}", to.map(named).join(', ')), ...(cc.length ? [Sx('SayCopied3gcc', "Copied: {}", cc.map(named).join(', '))] : []), Sx('SaySubject55q4', "Subject: {}", subject), '', ...body.split('\n')] }] };
      },
      run: async (client, w) => {
        const sent = await client.send(written(w), w.thread || '');
        return { said: Sx('SayGmailSentItTo1cgq', "{Gmail} sent it to {}", w.to.map(x => head1(x).replace(/^.*<([^>]+)>$/, '$1')).join(', ')) + (sent && sent.id ? ' (' + String(sent.id) + ')' : '') };
      } }]);
  // what the model is told the connection holds: the mailbox it is
  const holds = async client => { const p = await client.profile(); return [Sx('SayTheMailbox0gq8', "the mailbox {}", String((p && p.emailAddress) || ''))]; };

  return { born: 'GoogleWorkspace', get who() { return Sx('SayGmail', "{Gmail}"); }, asks, looksRight, issue, signin, does, back: [1, 7, 30], open, account, kinds, one, poll, sends, answers, files, acts, holds,
    get steps() { return [Sx('SayInGoogleCloudInsideYourWorkspaceOrganization3t22', "In {Google} Cloud, inside your Workspace organization, make a project, switch the {Gmail} API on, and set the consent screen to Internal"), Sx('SayMakeAnOAuthClientOfTheTypeWebApplicationWith23vk', "Make an OAuth client of the type Web application with the return address below, and copy its client ID and client secret.")]; },
    get where() { return Sx('SayInGoogleCloudInsideYourWorkspaceOrganization30zf', "In {Google} Cloud, inside your Workspace organization: make a project, switch the {Gmail} API on, set the consent screen to Internal, and make an OAuth client of the type Web application with the return address shown below. Copy its client ID and client secret here. You then sign in at {Google} as the mailbox."); } };      // read when it is shown, so it follows Mench
};
module.exports.thread = thread;
module.exports.addresses = addresses;
module.exports.unquoted = unquoted;
module.exports.wordsOf = wordsOf;
