// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). What an app that is described on Mench can be told to do, and what it tells by itself. The rest of a description is 3900164.said.js.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Lines of a description that change something at its app, and lines of what comes from there. They stand among the others, and what is in double braces is filled in as theirs is.

   Under a list, after what its rows hold:

     @ConnectorOne /stays/{{id}} result       how one of them is asked for by its number, and where in the answer it lies. What a call tells of is read so, and what was changed is read back so. Without it, the first pages of the
                                              list are looked through for it
     @ConnectorSaves @PMSNickname, @PMSBasePrice PUT /homes/{{id}}      which fields of it are changed from here, and where that is sent: as JSON, each by the name it is read by. @ConnectorAsks under it says it otherwise, with
                                              "{{fields}}" where they go
     @ConnectorRowChanged written_at          when one of them was last changed: one that was not since all of them were read is not asked for again

   Under a list of @Conversations:

     @ConnectorMessages /talks/{{id}}/messages?page={{page}}      how what was said in one of them is asked for. @ConnectorRows, @ConnectorRowID and @ConnectorNext under it are of its messages, and so are:
     @ConnectorSays text                      its words
     @ConnectorSentAt at                      when it was sent
     @ConnectorByGuest sender guest           whether the guest wrote it: where that is said, and the words that say so
     @ConnectorBy name                        who wrote it
     @ConnectorVia channel                    which way it went
     @ConnectorFiles files.url                where its photos and files lie
     @ConnectorAnswer POST /talks/{{id}}/messages      how an answer goes out. @ConnectorAsks under it is what is sent, with {{words}}, and with {{way}} where there are several. @ConnectorRowID: what it calls the message it made
     @ConnectorWays channel: Booking site, email: Email      the ways an answer may go, each by the app's word for it

   Under a list of @GuestReviews: @ConnectorSays, @ConnectorSentAt and @ConnectorBy of the review itself, and
     @ConnectorReply answer                   what the host answered it with

   Under a list of @PMSBlocks, whose rows are the nights of one home ({{each}}), from {{first}} to {{last}}:

     @ConnectorShut status blocked, closed    where a night says that it is closed, and the words that say so. @PMSBlockedFrom is the day of a row, and @PMSBlockedBecause what was written of it
     @ConnectorTaken status reserved          ...and that somebody has it. @Reservations says which booking

   By themselves:

     @ConnectorChange @GuestReviews POST /reviews/{{@GuestReviews}}/answer Answer a review. words: what to say      a change it takes: of which kind of ours, how it is sent and where, and what it does, for whoever says
                                              yes to it. @ConnectorAsks under it is what is sent. A kind in double braces is one of ours, and goes as the number it has there
     @ConnectorChange @PMSBlocks PUT /homes/{{@Listings}}/calendar      nights closed by hand, and opened again: {{first}} and {{last}} night, {{free}} 0 or 1 ({{free:true}}: false or true) and {{why}}
     @ConnectorChange @Reservations @PMSReservationCanceled DELETE /stays/{{@Reservations}}      a booking called off, {{by}} guest or host
     @ConnectorChange @Reservations @PMSCheckInDate, @PMSCheckOutDate PUT /stays/{{@Reservations}}      a booking given other nights: {{arrives}} and {{leaves}}
     @ConnectorCalls POST /webhooks           where it is asked to call Mench when something happens there. @ConnectorAsks under it: {{address}} is what it calls, {{secret}} what nobody else knows. @ConnectorRowID: what it calls that
     @ConnectorCallsEnd DELETE /webhooks/{{id}}      where that ends
     @ConnectorCalls Open Settings, then Webhooks, and paste this address      ...or what whoever connects does themselves, where the app cannot be asked to
     @ConnectorSecret secret                  where its answer says what it signs its calls with, for an app that makes that secret itself
     @ConnectorSigned Authorization: Basic mench:{{secret}}      how a call is proven: a header, and what it says. {{sha256}} or {{sha256:base64}} in it is the call, signed with the secret, and {{time}} when that was
     @ConnectorSigned X-Signature: t={{time}},v1={{sha256}} of {{time}}.{{call}}      ...and what is signed, where that is more than the call. {{header:x-id}} is what another header says
     @ConnectorCall @Reservations data.id event: made, changed      what a call is about: which kind, where its number lies, and, where it calls about several things, what tells this one

   A change is never made by itself: it is proposed, and done once its member says yes (5699954.js), or is what a member pressed in the app it belongs to (a calendar, an editor, Messages), under the key actions of that. One that got
   no answer is not sent again. Of a call nothing is taken for true: it says what to read, and that is read with the key of its connection, as anything else is. */
const crypto = require('crypto');
const M = require('./3900164.pmsmodel'), { PmsError, spoken, WHY } = require('./43017');
const Sx = require('../say');
const N = Number, low = s => String(s ?? '').toLowerCase(), DAY = 86400000;
const PARTS = { connectorone: 'one', connectorsaves: 'saves', connectorrowchanged: 'changed', connectormessages: 'messages', connectorsays: 'says', connectorsentat: 'sent', connectorbyguest: 'guest', connectorby: 'by', connectorvia: 'via', connectorfiles: 'files', connectorreply: 'reply', connectoranswer: 'answer', connectorways: 'ways',
  connectorshut: 'shut', connectortaken: 'taken', connectorchange: 'change', connectorcalls: 'calls', connectorcallsend: 'callsend', connectorsigned: 'signed', connectorsecret: 'secret', connectorcall: 'call' };      // what a line says, by the handle its first entity was born with
const WORDS = { listing: 'Listings', reservation: 'Reservations', guest: 'Guests', owner: 'HomeOwners', review: 'GuestReviews', conversation: 'Conversations', task: 'PMSTasks' }, wordOf = (/** @type {string} */ kind) => Object.keys(WORDS).find(w => WORDS[w] === kind) || '';      // a kind in double braces, as it is kept and as an AI model is asked for it
const OFF = 'pmsreservationcanceled', NIGHTS = ['pmscheckindate', 'pmscheckoutdate'], SENT = /^(POST|PUT|PATCH|DELETE)\s+(\/\S*)\s*([\s\S]*)$/i, before = d => new Date(Date.parse(d) - DAY).toISOString().slice(0, 10);
const namesIn$ = text => [...new Set([...String(text || '').matchAll(/\{\{=?([a-z0-9_]+\??)(?::[a-z0-9]+)?\}\}/gi)].map(m => m[1].toLowerCase()))];
/** From which night to which a calendar is read: whole months, so that one that did not change says the same each time @param {number} at */
const span = at => { const t = new Date(at), y = t.getUTCFullYear(), m = t.getUTCMonth(), iso = (...a) => new Date(Date.UTC(...a)).toISOString().slice(0, 10); return { first: iso(y, m - 1, 1), last: iso(y, m + 13, 0) }; };
/** What a change is, for the apps that make it with a press of their own: 'nights', 'end' or 'dates'; '' for one an AI model proposes by its own words */
const roleOf = x => (x.kind === 'PMSBlocks' ? 'nights' : x.kind !== 'Reservations' ? '' : x.of.includes(OFF) ? 'end' : NIGHTS.every(b => x.of.includes(b)) ? 'dates' : '');

/** T: what 3900164.said.js reads a description with: { first, inside, namesIn, parts, word, AS, record, bodyOf, addressOf, kindOf, called(names): a path said again } */
module.exports = T => {
  const { first, inside, namesIn, parts, word, AS, kindOf } = T, one$ = v => word(Array.isArray(v) ? v[0] : v);
  // where something is said, and the words that say it: "status blocked, closed". With no words: anything but nothing, 0 and no
  const tells = rest => { const [, at, words = ''] = /^(\S+)\s*([\s\S]*)$/.exec(rest) || ['', '', '']; return { names: namesIn(at), words: parts(words).map(low) }; };
  const says = (row, x) => { if (!x) return false; const v = first(row, x.names), all = (Array.isArray(v) ? v : [v]).map(y => low(typeof y === 'boolean' ? y : word(y))); return x.words.length ? all.some(y => x.words.includes(y)) : all.some(y => y && !['0', 'false', 'no', 'null', 'undefined'].includes(y)); };

  /* One line, put where it belongs. s: { out: the description, list: the list it stands under, at: what the lines of rows are of, asked: what @ConnectorAsks is of }, which it moves on. Gives what cannot be meant, or '' */
  function take(s, part, named, rest) {
    const { out, list } = s, sent = SENT.exec(rest), under = Sx('SayThisBelongsUnderAList430e', "this belongs under a list"), how = Sx('SayItSaysHowItIsSentPOSTPUTPATCHOrDELETEAndTheP7sh8', "it says how it is sent, POST, PUT, PATCH or DELETE, and the path"), kind = named.map(x => kindOf(x.born)).find(Boolean) || '';
    if (part === 'change') { if (!sent) return how; if (!kind) return Sx('SayAChangeSaysWhichKindOfOursItChanges5h0p', "a change says which kind of ours it changes"); out.changes.push(s.at = s.asked = { kind, of: named.filter(x => !kindOf(x.born)).map(x => x.born), method: sent[1].toUpperCase(), path: sent[2], does: sent[3].trim() }); return ''; }
    if (part === 'calls') { const [, method = 'POST', path = ''] = sent || (/^\//.test(rest) ? ['', 'POST', rest] : []); out.calls = { about: [], ...(out.calls || {}), method: method.toUpperCase(), path, ...(path ? {} : { hand: rest }) }; s.at = s.asked = out.calls; return ''; }
    if (part === 'callsend' || part === 'signed' || part === 'secret' || part === 'call') {
      const c = out.calls = out.calls || { about: [], method: 'POST', path: '' };
      if (part === 'callsend') { if (!sent) return how; c.end = { method: sent[1].toUpperCase(), path: sent[2] }; return ''; }
      if (part === 'secret') { c.secret = namesIn(rest); return ''; }
      if (part === 'signed') { const [, name, v, of = ''] = /^([A-Za-z][A-Za-z0-9-]*)\s*:\s*(\S.*?)(?:\s+of\s+(\S*\{\{call\}\}\S*))?$/.exec(rest) || []; if (!name || !/\{\{(secret|sha256(:base64)?)\}\}/i.test(v)) return Sx('SayACallIsProvenByAHeaderItsNameAColonAndWhatIt9qzb', "a call is proven by a header: its name, a colon and what it says, with the secret in it"); c.signed = [name.toLowerCase(), v, of]; return ''; }
      const [, names, field, words] = /^(.*?)(?:\s+([A-Za-z0-9_.-]+):\s+(.+))?$/.exec(rest) || []; if (!kind || !names) return Sx('SayACallSaysWhichKindOfOursItIsAboutAndWhereIts7vo3', "a call says which kind of ours it is about, and where its number lies");
      c.about.push({ kind, names: namesIn(names), ...(field ? { when: { names: namesIn(field), words: parts(words) } } : {}) }); return '';
    }
    if (!list) return under;
    if (part === 'one') { const [path, lies = ''] = rest.split(/\s+/); list.one = { path, rows: namesIn(lies) }; return ''; }
    if (part === 'changed') { list.changed = namesIn(rest); return ''; }
    if (part === 'saves') { const fields = named.map(x => M.keyBorn(x.born)).filter(Boolean); if (!sent) return how; if (!fields.length) return Sx('SayItSaysWhichFieldsAreChangedFromHere2t98', "it says which fields are changed from here"); list.saves = s.asked = { fields, method: sent[1].toUpperCase(), path: sent[2] }; return ''; }
    if (part === 'shut' || part === 'taken') { list[part] = tells(rest); return ''; }
    if (part === 'messages') { list.messages = s.at = s.asked = { path: rest }; return ''; }
    if (part === 'answer') { if (!sent) return how; list.answer = s.at = s.asked = { method: sent[1].toUpperCase(), path: sent[2] }; return ''; }
    if (part === 'ways') { list.ways = rest.split(',').map(x => /^\s*(.+?)\s*:\s*(.+?)\s*$/.exec(x)).filter(Boolean).map(m => ({ key: m[1], name: m[2] })); return ''; }
    const on = list.messages || (list.kind === 'GuestReviews' ? (list.words = list.words || {}) : null); if (!on) return Sx('SayThisBelongsUnderHowMessagesAreAskedFor4xp7', "this belongs under how messages are asked for");
    on[part] = part === 'guest' ? tells(rest) : namesIn(rest); return '';
  }

  /** What in these lines cannot be meant. lacks(is it so?, what is said where it is not) */
  function wrong(d, lacks) {
    const begins = p => /^\//.test(p) && !/\/\.\.?(\/|$|\?)/.test(p), path = (x, ...names) => { lacks(begins(x.path), Sx('SayAPathBeginsWith633y', "a path begins with /: {}", x.path || '-')); for (const n of names) lacks(new RegExp('\\{\\{=?' + n + '\\??(:[a-z0-9]+)?\\}\\}', 'i').test(x.path + ' ' + (x.body || '')), Sx('SayIsMissingIn0p9q', "{} is missing in: {}", '{{' + n + '}}', x.path)); };
    const listed = new Set(d.lists.map(l => l.kind));
    for (const l of d.lists) {
      if (l.one) path(l.one, 'id'); if (l.saves) { path(l.saves, 'id'); for (const k of l.saves.fields) lacks(l.fields.some(f => f.key === k && !f.names[0].and), Sx('SayAFieldThatIsChangedFromHereIsReadInItsListFi8p1n', "a field that is changed from here is read in its list first: {}", k)); }
      if (l.messages) { path(l.messages, 'id'); lacks(l.kind === 'Conversations', Sx('SayMessagesAreOfAListOfConversations0nf1', "{messages} are of a list of {conversations}")); lacks(l.messages.says && l.messages.id && l.messages.sent, Sx('SayOfAMessageItSaysItsWordsWhenItWasSentAndWhat5tb1', "of {a message} it says its words, when it was sent and what tells it from others")); }
      if (l.kind === 'Conversations') lacks(l.messages, Sx('SayAListOfConversationsSaysHowTheirMessagesAreA03x5', "a list of {conversations} says how their {messages} are asked for"));
      if (l.kind === 'GuestReviews') lacks(l.words && l.words.says && l.words.sent, Sx('SayAListOfReviewsSaysTheirWordsAndWhenTheyWereW4mtz', "a list of {reviews} says their words, and when they were written"));
      if (l.answer) { path(l.answer, 'id', 'words'); lacks(l.messages, Sx('SayThisBelongsUnderHowMessagesAreAskedFor4xp7', "this belongs under how messages are asked for")); }
      if (l.shut || l.taken) lacks(l.kind === 'PMSBlocks' && (l.each || []).length === 1 && l.fields.some(f => f.key === 'BlockedFrom'), Sx('SayNightsAreAListOfCalendarBlocksOneHomeAtATime52z2', "nights are a list of calendar blocks, one home at a time, each row with its day"));
    }
    for (const x of d.changes) { path(x, ...(roleOf(x) === 'nights' ? ['listing', 'first', 'last', 'free'] : roleOf(x) ? ['reservation', ...(roleOf(x) === 'dates' ? ['arrives', 'leaves'] : [])] : [])); lacks(listed.has(x.kind) || roleOf(x) === 'nights', Sx('SayAChangeIsOfAKindItLists4icp', "a change is of a kind it lists: {}", x.path)); lacks(x.does || roleOf(x), Sx('SayAChangeSaysInAFewWordsWhatItDoes5f7j', "a change says in a few words what it does: {}", x.path)); }
    const c = d.calls; if (!c) return; if (c.path) path(c, 'address'); if (c.end) path(c.end, 'id');
    lacks(c.path || c.hand, Sx('SayItDoesNotSayWhereItIsAskedToCall07t4', "it does not say where it is asked to call")); lacks(c.about.length, Sx('SayItDoesNotSayWhatACallIsAbout5oxc', "it does not say what a call is about")); for (const a of c.about) lacks(listed.has(a.kind), Sx('SayACallIsAboutAKindItLists400z', "a call is about a kind it lists: {}", M.KINDS[a.kind].one()));
  }

  /** The same lines again, for who reads them: list(l) those under one list, rest(d) those by themselves. tools: { add, braces, names, words, A: an entity by its birth, field: one of ours by its key } */
  function again({ add, braces, names, words, A, field }) {
    const word$ = x => [names(x.names), x.words.join(', ')].filter(Boolean).join(' '), asks = x => { if (x.body) add('connectorasks', braces(x.body)); };
    return {
      list(l) {
        if (l.changed) add('connectorrowchanged', names(l.changed)); if (l.shut) add('connectorshut', word$(l.shut)); if (l.taken) add('connectortaken', word$(l.taken)); if (l.one) add('connectorone', braces(l.one.path), names(l.one.rows)); if (l.saves) { add('connectorsaves', l.saves.fields.map(field).join(', '), l.saves.method, braces(l.saves.path)); asks(l.saves); }
        const m = l.messages || l.words; if (!m) return; if (l.messages) { add('connectormessages', braces(m.path)); asks(m); if (m.rows && m.rows.length) add('connectorrows', names(m.rows)); add('connectorrowid', names(m.id)); if (m.next && m.next.length) add('connectornext', names(m.next)); }
        for (const [part, k] of [['connectorsays', 'says'], ['connectorsentat', 'sent'], ['connectorby', 'by'], ['connectorvia', 'via'], ['connectorfiles', 'files'], ['connectorreply', 'reply']]) if (m[k]) add(part, names(m[k])); if (m.guest) add('connectorbyguest', word$(m.guest));
        if (l.answer) { add('connectoranswer', l.answer.method, braces(l.answer.path)); asks(l.answer); if (l.answer.id) add('connectorrowid', names(l.answer.id)); } if (l.ways && l.ways.length) add('connectorways', words(l.ways.map(w => w.key + ': ' + w.name).join(', '), 300));
      },
      rest(d) {
        for (const x of d.changes.slice(0, 24)) { add('connectorchange', A(low(x.kind)), x.of.map(A).join(', '), x.method, braces(x.path), words(x.does, 300)); asks(x); if (x.id) add('connectorrowid', names(x.id)); }
        const c = d.calls; if (!c) return; add('connectorcalls', ...(c.path ? [c.method, braces(c.path)] : [words(c.hand, 240)])); asks(c); if (c.id) add('connectorrowid', names(c.id)); if (c.end) add('connectorcallsend', c.end.method, braces(c.end.path)); if (c.secret) add('connectorsecret', names(c.secret)); if (c.signed) add('connectorsigned', c.signed[0] + ': ' + c.signed[1] + (c.signed[2] ? ' of ' + c.signed[2] : ''));
        for (const a of c.about) add('connectorcall', A(low(a.kind)), names(a.names), ...(a.when ? [names(a.when.names) + ': ' + a.when.words.join(', ')] : []));
      }
    };
  }

  /* ---------- as parts of an adapter ---------- */
  /** What an adapter has of it: { kinds: by birth, what is read in a way of its own; one, there, writes, sends, answers, files, books, hooks, acts }. x: { who: the app's name, pages, turns: the rows of a question, eachOf, sample, now, MOST } */
  function make(d, { who, pages, turns, eachOf, now = Date.now, MOST }) {
    const listOf = kind => d.lists.find(l => l.kind === kind && !l.finds && !l.of), by = role => d.changes.find(c => roleOf(c) === role), wrongly = e => { if (!(e instanceof PmsError) || (e.status !== 404 && e.status !== 410)) throw e; return null; };
    // one change, sent once. `vals`: what fills its names. What came back
    const send = async (client, c, vals) => { const form = /^form\s/i.test(c.body || ''), sent = form ? Object.fromEntries([...new URLSearchParams(c.body.replace(/^form\s+/i, ''))].map(([k, v]) => [k, T.fill(v, vals)])) : c.body ? T.bodyOf(c.body, { ...vals, ' now': now() }) : undefined; return (await client.ask(c.method, c.path, vals, form ? undefined : sent, false, form ? { form: sent } : {})).data; };
    /* ---------- one of them, by its number ---------- */
    const lie = (data, x, l) => { const way = x.rows.length ? x.rows[0] : [], at = inside(data, way); return Array.isArray(at) ? at.find(r => one$(first(r, l.id)) !== '') : at && typeof at === 'object' ? at : null; };
    const row = async (client, l, id) => { if (l.one) { const r = await client.ask('GET', l.one.path, { id }).catch(wrongly), got = r && lie(r.data, l.one, l); return got && (!l.id || ['', String(id)].includes(one$(first(got, l.id)))) ? got : null; }
      if (l.each) return null; for await (const rows of pages(client, l, {}, 5)) { const got = rows.find(r => one$(first(r, l.id)) === String(id)); if (got) return got; } return null; };
    const asked = new Set([...((d.calls || {}).about || []).map(a => a.kind), ...d.changes.map(c => c.kind), ...d.lists.filter(l => l.saves || l.messages).map(l => l.kind)]);      // (of what it calls about and what is changed there)
    const one = {}, there = {}; for (const l of d.lists) if (l.id && !l.finds && !l.of && !one[l.kind] && (l.one || (!l.each && asked.has(l.kind)))) { one[l.kind] = async (c, ctx, id) => { const r = await row(c, l, id); return r && l.messages ? { ...r, _said: await said(c, l, id) } : r; }; if (l.one) there[l.kind] = async (c, id) => !!(await row(c, l, id)); }

    /* ---------- conversations ---------- */
    const said = async (client, l, id) => { const out = []; try { for await (const rows of turns(client, l.messages, { id })) out.push(...rows); } catch (e) { wrongly(e); } return out; };
    const prints = new Map(), print = raw => crypto.createHash('sha256').update(JSON.stringify(raw)).digest('base64url').slice(0, 16);
    // every conversation with its messages, which are asked for one at a time: only of one that Mench does not hold, or that was written in since all of them were read
    async function* talks(client, l, ctx = {}, most) {
      const since = (ctx.known && ((ctx.proven && ctx.proven('Conversations')) || ctx.began)) || 0;
      for await (const rows of pages(client, l, ctx, most)) {
        const out = []; for (const raw of rows) { const id = one$(first(raw, l.id)); if (!id) continue; const key = client.ring + ':' + id, as = print(raw), at = l.changed ? Math.max(0, ...l.changed.map(n => Date.parse(AS.time(inside(raw, n)) || '') || 0)) : 0;
          if (ctx.known && await ctx.known('Conversations', id) !== 'new' && (prints.get(key) === as || (at && since && at < since - 300000))) { out.push({ ...raw, _same: true }); continue; }
          out.push({ ...raw, _said: await said(client, l, id) }); if (prints.size > 50000) prints.clear(); prints.set(key, as); }
        if (out.length) yield out;
      }
    }
    const wayName = (l, v) => { const w = (l.ways || []).find(x => low(x.key) === low(v)); return w ? w.name : v ? v[0].toUpperCase() + v.slice(1) : ''; };
    function message(l, x, { guest = '', name = '' } = {}) {
      const m = l.messages, at = AS.time(first(x, m.sent)), theirs = says(x, m.guest), by = m.by ? one$(first(x, m.by)) : '', files = (m.files || []).flatMap(n => [inside(x, n)].flat()).map(one$).filter(f => /^https:\/\//i.test(f)), from = theirs ? name || by : by, body = String(first(x, m.says) ?? '').replace(/\r/g, '').trim();
      return { id: one$(first(x, m.id)), at, side: theirs ? 'in' : 'out', way: '', files: files.map(f => ({ at: f })), from: theirs && guest ? { kind: 'Guests', id: guest } : null, to: !theirs && guest ? [{ kind: 'Guests', id: guest }] : [],
        text: spoken(at, theirs ? (from ? Sx('SayGuest5l0v', "{Guest}, {}", from) : Sx('SayGuest', "{Guest}")) : from ? Sx('SayHost390a', "Host, {}", from) : Sx('SayHost', "Host"), wayName(l, m.via ? one$(first(x, m.via)) : ''), body, files.length) };
    }
    function talk(l, raw) {
      const id = one$(first(raw, l.id)); if (!id) return null; if (raw._same) return { id, unchanged: true };
      const rec = T.record(l, raw) || { links: {}, options: {} }, name = l.name ? one$(first(raw, l.name)) : '', guest = (rec.links.Guests || [])[0] || '';
      return { id, title: name ? Sx('SayConversationWith629m', "{Conversation} with {}", name) : Sx('SayConversationWithAGuest', "{Conversation} with {a guest}"), lang: 'en', msgs: (raw._said || []).map(x => message(l, x, { guest, name })).filter(x => x.id && x.at).sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0)), fields: { ConversationID: id }, options: { Channels: (rec.options.Channels || []).slice(0, 3) }, links: rec.links };
    }
    const chats = listOf('Conversations'), ways = l => (l.ways && l.ways.length && /\{\{=?way\??\}\}/i.test(l.answer.path + (l.answer.body || '')) ? l.ways : [{ key: '', name: who }]);
    // an answer from Messages goes out the way the guest wrote last, where the app is told one
    const answers = chats && chats.answer ? { born: 'Conversations', most: 5000,
      ways: list => { const all = ways(chats).map(w => ({ ...w })), last = [...(list || [])].reverse().find(m => m && m.way === 'in' && m.via), at = last ? all.find(w => w.name === last.via) : null; return at ? [at, ...all.filter(w => w !== at)] : all; },
      async send(client, id, { text, way }) { const r = await send(client, chats.answer, { id, words: String(text), way: (way && way.key) || '' }); return { id: (chats.answer.id && one$(first(r, chats.answer.id))) || crypto.randomUUID(), at: '', way: way || { key: '', name: '' } }; },
      said: (id, sent, { text, who: by, entity, to }) => { const at = new Date(now()).toISOString(); return { id, title: '', lang: 'en', fields: { ConversationID: String(id) }, options: {}, links: {}, msgs: [{ id: String(sent.id), at, side: 'out', way: '', files: [], from: entity ? { entity } : null, to: to ? [{ entity: to }] : [], text: spoken(at, by ? Sx('SayHost390a', "Host, {}", by) : Sx('SayHost', "Host"), sent.way && sent.way.key ? sent.way.name : '', String(text)) }] }; } } : null;

    // what a guest said of their stay, and what the host answered: two intents of one thread, as of every booking system
    const reviews = listOf('GuestReviews'); function review(raw) {
      const rec = T.record(reviews, raw); if (!rec) return null; const w = reviews.words, [words, answer] = [w.says, w.reply].map(names => (names ? String(first(raw, names) ?? '').replace(/\r/g, '').trim() : '')), n = rec.fields.ReviewRating, scored = n === undefined ? '' : Sx('SayOutOf101kvl', "{} out of 10", n); if (!words && !answer && !scored) return null;
      const at = AS.time(first(raw, w.sent)), ch = (rec.options.Channels || [])[0] || '', guest = (rec.links.Guests || [])[0] || '', by = w.by ? one$(first(raw, w.by)) : '', via = ch ? Sx('SayReview3h3e', "{} {review}", ch) : Sx('SayReview', "{Review}");
      return { id: rec.id, title: (scored ? scored + ' · ' : '') + (ch ? via : Sx('SayGuestReview', "{Guest} {review}")), fields: { ...rec.fields, ReviewID: rec.id }, options: rec.options, links: rec.links, msgs: [{ id: 'review', at, side: 'in', from: guest ? { kind: 'Guests', id: guest } : null, to: [], text: spoken(at, by ? Sx('SayGuest5l0v', "{Guest}, {}", by) : Sx('SayGuest', "{Guest}"), via, words || scored) },
        ...(answer ? [{ id: 'answer', at, side: 'out', from: null, to: guest ? [{ kind: 'Guests', id: guest }] : [], text: spoken(at, Sx('SayHost', "Host"), via, answer) }] : [])] };
    }

    /* ---------- the nights of a home ---------- */
    const calendar = d.lists.find(l => l.kind === 'PMSBlocks' && l.shut), dayIn = r => { const f = calendar.fields.find(x => x.key === 'BlockedFrom'); return String(AS.date(first(r, f.names)) || ''); }, noteIn = r => { const f = calendar.fields.find(x => x.key === 'BlockedBecause'); return f ? one$(first(r, f.names)).slice(0, 200) : ''; };
    const nightsOf = async (client, each, from, last) => { const out = []; for await (const rows of turns(client, calendar, { each, first: from, last }, 20)) out.push(...rows); return out.filter(r => dayIn(r) >= from && dayIn(r) <= last).sort((a, b) => (dayIn(a) < dayIn(b) ? -1 : 1)); };
    async function* calendars(client, l, ctx, most = MOST.each) { const { first: from, last } = span(now()); for (const { each } of await eachOf(client, l, most)) yield [{ _id: each, days: await nightsOf(client, each, from, last) }]; }
    if (calendar) one.PMSBlocks = async (client, ctx, id) => { const { first: from, last } = span(now()); return { _id: String(id), days: await nightsOf(client, id, from, last) }; };
    function closed(raw) {      // as spans, each under a number of its own: the day it begins on, and which of that day's it is
      if (!raw || !raw._id) return null; const runs = []; for (const r of raw.days) { if (!says(r, calendar.shut)) continue; const day = dayIn(r), note = noteIn(r), was = runs[runs.length - 1]; if (was && Date.parse(day) - Date.parse(was.to) === DAY && was.note === note) was.to = day; else runs.push({ from: day, to: day, note }); }
      const all = runs.slice(0, 400).map(x => ({ ...x, n: N(x.from.replace(/-/g, '')) * 100 + 1 })), each = of => ({ each: all.filter(of).map(x => ({ n: x.n, text: of(x) })) });
      return { id: String(raw._id), booked: raw.days.some(r => says(r, calendar.taken)), fields: { CalendarBlocks: each(() => WHY.hand), BlockedFrom: each(x => x.from), BlockedTo: each(x => x.to), BlockedReservation: each(() => ''), BlockedListing: each(() => ''), BlockedBecause: each(x => x.note) } };
    }

    /* ---------- bookings, and nights closed from here ---------- */
    const stays = listOf('Reservations'), [nights, end, dates] = ['nights', 'end', 'dates'].map(by), books = (nights && calendar) || ((end || dates) && stays && one.Reservations) ? { born: 'Reservations', statuses: [], changes: {
      ...(nights && calendar ? { nights: async (c, listing, w) => { await send(c, nights, { listing, first: w.from, last: before(w.to), free: w.open ? 1 : 0, why: w.why || '', reason: w.reason || '' }); } } : {}),
      ...(end ? { end: async (c, id, w) => { await send(c, end, { reservation: id, by: w.by === 'guest' ? 'guest' : 'host', why: w.why || '' }); } } : {}), ...(dates ? { dates: async (c, id, w) => { await send(c, dates, { reservation: id, arrives: w.in, leaves: w.out, why: w.why || '' }); return null; } } : {}),
      // a booking as the app holds it at this moment
      now: async (c, id) => { const raw = await one.Reservations(c, {}, id), r = raw && T.record(stays, raw); return r && { in: r.fields.CheckInDate || '', out: r.fields.CheckOutDate || '', listing: (r.links.Listings || [])[0] || '', status: ((r.options.ReservationStatus || [])[0]) || '', guests: N(r.fields.GuestsCount) || 1, party: {}, leaves: '', comes: '', money: null }; },
      // which of the nights from `from` to before `to` cannot be had there at this moment; null where no calendar is given
      taken: async (c, listing, from, to, own = '') => { if (!calendar) return []; const days = await nightsOf(c, listing, from, before(to)), tie = calendar.ties.find(t => t.kind === 'Reservations'), whose = r => (tie ? tie.names.flatMap(n => [inside(r, n)].flat()).map(one$).filter(Boolean) : []);
        return !days.length ? null : days.flatMap(r => { const has = says(r, calendar.taken), ids = whose(r); return has && own && ids.includes(String(own)) ? [] : has ? [{ day: dayIn(r), why: 'booked', booking: ids[0] || '', note: '' }] : says(r, calendar.shut) ? [{ day: dayIn(r), why: 'hand', booking: '', note: noteIn(r) }] : []; }); } } } : null;

    /* ---------- its fields, changed from here ---------- */
    const put = (o, way, v) => { let at = o; for (const k of way.slice(0, -1)) at = at[k] = at[k] && typeof at[k] === 'object' ? at[k] : {}; at[way[way.length - 1]] = v; }, isOf = key => ({ decimal: 'number', date: 'date' })[(M.fieldOf.get(key) || {}).type] || 'words';
    // a value as the app says it: by its own word for it, and as many times as large as it was read
    const theirs = (f, v) => { const [own] = Object.entries(f.means || {}).find(([, x]) => low(x) === low(v)) || [v]; return isOf(f.key) === 'number' && v !== '' ? Math.round(N(own) * (f.names[0].by || 1) * 1e6) / 1e6 : own; };
    const writes = Object.fromEntries(d.lists.filter(l => l.saves && one[l.kind]).map(l => [l.kind, { fields: l.saves.fields.map(key => ({ key, is: isOf(key) })), read: one[l.kind],
      send: async (client, id, set) => { const fields = {}; for (const [key, v] of Object.entries(set)) { const f = l.fields.find(x => x.key === key); if (f && l.saves.fields.includes(key)) put(fields, f.names[0], theirs(f, v)); }
        const body = l.saves.body ? JSON.parse(l.saves.body, (k, v) => (v === '{{fields}}' ? fields : v)) : fields; await client.ask(l.saves.method, l.saves.path, { id }, body, false); } }]));

    /* ---------- what an AI model may propose ---------- */
    const plain = (v, way = []) => (Array.isArray(v) ? v.flatMap((x, i) => plain(x, [...way, i])) : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => plain(x, [...way, k])) : [[way.join('.'), v === null || v === undefined ? '' : String(v)]]), line = s => String(s).replace(/\s+/g, ' ').trim().slice(0, 300);
    const acts = d.changes.filter(c => !roleOf(c)).map(c => { const takes = namesIn$(c.path + ' ' + (c.body || '')).filter(t => t !== 'today' && !d.needs.includes(t.replace('?', ''))), key = (c.method.toLowerCase() + '_' + c.path.split('?')[0].replace(/\{\{[^}]*\}\}/g, '').split('/').filter(Boolean).join('_').replace(/[^A-Za-z0-9_]/g, '')).toLowerCase().slice(0, 60);
      const does = c.does.split(/(?<=[.!?])\s+/)[0].replace(/[.]$/, ''), list = listOf(c.kind), own = takes.map(t => t.replace('?', '')).find(t => WORDS[t] === c.kind) || '';
      return { key, kind: c.kind, guests: true, tells: c.does, takes: Object.fromEntries(takes.map(t => [t, WORDS[t.replace('?', '')] ? Sx('SayWhichOneByItsAddressHereOrByItsName6y0t', "which one, by its address here or by its name") : ''])),
        // what would be sent, beside what stands there now, for whoever says yes to it
        plan: async (client, given = {}, { named = async () => null } = {}) => {
          const g = Object.fromEntries(Object.entries(given || {}).map(([k, v]) => [k.toLowerCase(), v])), vals = {}, called = {};
          for (const t of takes) { const k = t.replace('?', ''), v = g[k]; if (v === undefined || v === null || String(v).trim() === '') { if (!t.endsWith('?')) throw new PmsError(Sx('SaySayWhatIsMeantBy2fth', "Say what is meant by: {}", k), { kind: 'asked' }); continue; } const x = WORDS[k] ? await named(WORDS[k], String(v)) : null; vals[k] = x ? x.id : v; if (x) called[k] = x.name; }
          const body = c.body && !/^form\s/i.test(c.body) ? T.bodyOf(c.body, { ...vals, ' now': now() }) : c.body ? Object.fromEntries([...new URLSearchParams(c.body.replace(/^form\s+/i, ''))].map(([k, v]) => [k, T.fill(v, vals)])) : {}, was = own && list && one[c.kind] && vals[own] !== undefined ? await one[c.kind](client, {}, vals[own]).catch(() => null) : null;
          const lines = plain(body).flatMap(([at, v]) => { const old = was ? inside(was, at.split('.')) : undefined, had = old === undefined || old === null || typeof old === 'object' ? '' : String(old); return had === v ? [' ' + line(at + ': ' + v)] : [...(had ? ['-' + line(at + ': ' + had)] : []), '+' + line(at + ': ' + v)]; }), on = called[own] || Object.values(called)[0] || who;
          return { on, with: { vals, called }, says: on === who ? does : does + ': ' + on, shows: [{ path: c.method + ' ' + T.addressOf('', c.path, vals), what: 'change', lines }] };
        },
        run: async (client, w = {}) => { const vals = w.vals || {}, r = await send(client, c, vals), id = own && vals[own] !== undefined ? String(vals[own]) : c.id ? one$(first(r, c.id)) : ''; return { said: Sx('SayTookIt52ya', "{} took it", who), ...(id && one[c.kind] ? { read: { born: c.kind, id } } : {}) }; } }; });

    /* ---------- what it tells by itself ---------- */
    const c = d.calls, same = (a, b) => { const [x, y] = [a, b].map(v => crypto.createHash('sha256').update(String(v)).digest()); return crypto.timingSafeEqual(x, y); };
    // whether a header says what it should of this call: the secret itself, or what comes of signing the call with it. Of a signature with the time in it, one of more than five minutes ago says nothing any more
    const proven = (secret, headers, raw) => { const [name, v, of] = c.signed, has = String(headers[name] || ''); if (!/\{\{sha256/i.test(v)) { const [, user] = /^Basic\s+(.*:.*)$/i.exec(v) || [], full = s => s.replace(/\{\{secret\}\}/gi, () => secret); return same(has, user ? 'Basic ' + Buffer.from(full(user)).toString('base64') : full(v)); }
      const keys = [], form = new RegExp(v.split(/(\{\{[^}]*\}\})/).map(p => { const [, k] = /^\{\{(.*)\}\}$/.exec(p) || []; if (!k) return p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); keys.push(low(k)); return low(k) === 'time' ? '(\\d{9,13})' : low(k) === 'sha256' ? '([0-9a-fA-F]{64})' : '([A-Za-z0-9+/_-]{43}=?)'; }).join(''), 'g');
      for (const m of has.matchAll(form)) { const got = Object.fromEntries(keys.map((k, i) => [k, m[i + 1]])), t = N(got.time) > 1e11 ? N(got.time) / 1000 : N(got.time); if (got.time && Math.abs(now() / 1000 - t) > 300) continue; const text = (of || '{{call}}').replace(/\{\{(call|time|header:[a-z0-9-]+)\}\}/gi, (x, k) => (low(k) === 'call' ? raw : low(k) === 'time' ? got.time || '' : String(headers[low(k).slice(7)] || ''))), mac = crypto.createHmac('sha256', secret).update(text);
        if (got.sha256 ? same(low(got.sha256), mac.digest('hex')) : same(got['sha256:base64'], mac.digest('base64'))) return true; } return false; };
    // `press`: it is asked to call once its member says so. An app that keeps bookings is asked by itself, as they have to be right at any moment. `shared`: whoever sets it up by hand types the secret there too
    const hooks = !c ? null : { hand: c.path ? '' : c.hand || '', press: !c.path || !stays, shared: !c.path && !!c.signed, get events() { return c.about.flatMap(a => (a.when ? a.when.words : [a.kind])); },
      on: async (client, url) => { const secret = crypto.randomBytes(24).toString('hex'); if (!c.path) return { id: 'by hand', secret }; const r = await send(client, c, { address: url, secret }), its = c.secret ? one$(first(r, c.secret)) : ''; return { id: (c.id && one$(first(r, c.id))) || 'made', secret: its || secret }; },
      // is it held there still? Where it was made there, such apps list what they hold, and ours is told by its address, which is nobody else's
      again: async (client, id, url) => { if (!c.path) return true; const r = await client.ask('GET', c.path.split('?')[0], {}).catch(() => null), text = r && JSON.stringify(r.data); return !text || !/https?:/.test(text) || text.replace(/\\\//g, '/').includes(url); },
      off: async (client, id) => { if (c.end && id !== 'by hand' && id !== 'made') await send(client, c.end, { id }).catch(wrongly); },
      // whose call it is. Its address is known to its app alone; where its description says how a call is proven besides, that has to be right too. The same call a moment later is the same
      signed: (secret, headers, raw) => { if (c.signed && !proven(secret, headers, raw)) return null;
        return crypto.createHash('sha256').update(raw).digest('hex') + ':' + Math.floor(now() / 10000); },
      route: body => { const out = []; for (const a of c.about) { if (a.when && !a.when.words.some(w => [inside(body, a.when.names[0])].flat().map(x => low(word(x))).includes(low(w)))) continue; const id = one$(first(body, a.names)); if (!id) continue; if (!out.some(x => x.born === a.kind && x.id === id)) out.push({ born: a.kind, id, hint: {} }); } return out; } };

    return { one, there, ...(Object.keys(writes).length ? { writes } : {}), sends: Object.fromEntries([...d.changes.filter(x => !roleOf(x)).map(x => x.kind), ...(answers ? ['Conversations'] : []), ...(books ? ['Reservations'] : [])].map(k => [k, true])), ...(answers ? { answers } : {}), ...(books ? { books } : {}), ...(hooks ? { hooks } : {}), acts,
      ...(chats && chats.messages && chats.messages.files ? { files: async (client, all) => (all || []).map(f => (f && /^https:\/\//i.test(f.at || '') ? { url: f.at } : null)) } : {}),
      // the kinds that are read in a way of their own: conversations with their messages, and the nights of each home
      own: { ...(chats && chats.messages ? { Conversations: { pull: (client, ctx) => talks(client, chats, ctx), shape: raw => talk(chats, raw),
        read: async (client, ctx) => { for await (const rows of pages(client, chats, {}, 1)) { const some = []; for (const raw of rows.slice(0, 6)) some.push({ ...raw, _said: await said(client, chats, one$(first(raw, chats.id))) }); return { total: rows.length, exact: false, sample: [...some, ...rows.slice(6, 100)], weigh: some.length ? some : undefined }; } return { total: 0, exact: true, sample: [] }; } } } : {}),
      ...(reviews ? { GuestReviews: { shape: review } } : {}), ...(calendar ? { PMSBlocks: { pull: (client, ctx) => calendars(client, calendar, ctx), shape: closed, read: async client => { for await (const rows of calendars(client, calendar, {}, 3)) return { total: rows.length, exact: false, sample: rows }; return { total: 0, exact: true, sample: [] }; } } } : {}) } };
  }
  return { take, wrong, again, make, says, tells };
};
Object.assign(module.exports, { PARTS, WORDS, wordOf, roleOf, span, namesIn: namesIn$ });
