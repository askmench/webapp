// App 3541686 on mench.com: Messages (@Messages). The photos and files that came with a message of somebody a connection talks to: a guest at Guesty, whoever texts a number, whoever writes to a mailbox.
// What Mench is, in full: https://mench.com/about
'use strict';
/* The app a message came by says where its files lie, some for an hour and no longer; a mailbox hands them over itself, as bytes (apps/3904529.js). So they are fetched as the message comes in, and each is kept as any file of a limited intent is: locked (apps/12524.js), an entity of its own, which the
   intent of that message references on a line. There is no more to it: whoever may open the conversation sees them, as they see what a member sends, and nobody else does; an AI model that reads the message is shown them; and a message that is
   taken away takes them out of sight.

     brought(e)     what an import wrote or met again (onFiles, apps/3900164.pmsimport.js): { conn, site, head: the conversation, msgs: [{ intent, at: its second, files }] }. Fetched behind it, one conversation after another, and only for a
                    message that shows none yet and is no older than @DaysOfFilesBroughtIn: a whole account brings in years of them, and what is older comes once somebody opens its conversation
     shown(t)       a conversation as its reader is told it (thread, apps/3541686.js), each message with its files: { handle, url, kind }, and without the line that counted them. One that came in before this has its files fetched as somebody opens it
     of(ids)        the files the intents of some messages show: Map(intent → [{ handle, url, kind }])

   What cannot be kept (too large, or of a kind no browser shows) stays the line it was, "(1 attachment)", and is to be seen in the app it came by. Where some of a message's files show and some do not, the line says how many more there are */
const mench = require('../interactions'), outbound = require('../outbound');
const Sx = require('../say');
const MAY = require('../numbers')({ files: 'FilesOfOneMessage', size: ['LargestFileOfAMessageInMB', 1048576], again: ['MinutesUntilFilesAreAskedForAgain', 60000], days: 'DaysOfFilesBroughtIn' });
const { MENTION } = require('../ids'), N = Number, low = s => String(s || '').toLowerCase();

/** The line under a message that says how many files came with it, as each app's own code writes it: how many, or 0 @param {string} text */
function counted(text) {
  const last = String(text || '').trimEnd().split('\n').pop().trim(), n = N((/^\((\d{1,3}) /.exec(last) || [])[1]) || 0;
  return n && [Sx('Say1Attachment6c5g', "(1 attachment)"), Sx('SayAttachments4900', "({} attachments)", n), Sx('Say1PictureOrFile8qwm', "(1 picture or file)"), Sx('SayPicturesOrFiles3e86', "({} pictures or files)", n)].includes(last) ? n : 0;
}
/** A message without that line, and without the one that says it has no words @param {string} text */
const bare = text => { const l = String(text || '').trimEnd().split('\n').slice(0, -1).join('\n').trim(); return l === Sx('SayNoWords4xjg', "(no words)") ? '' : l; };

/* pms          the connections (apps/3900164.js): reach and ask one, have a record read anew (readSoon), and add files to the intent of a message (engine.attach)
   keep(site, by, bytes)   keeps a file locked and gives its entity: { id, handle } (server.js, keepFile)        among(ids)   which files some intents show, as a page reads them (filesOn)
   kept(file)   whether a file that says what it is ({ type, ext }, as a mailbox does) is of a kind that is kept at all (apps/12524.js, saysKept): one that is not is never asked for
   call         a request to an address that is none of ours (outbound.js) */
module.exports = ({ q, pms, keep, among, siteOf, kept = () => true, call = outbound.call, log = () => {}, moved = () => {}, now = Date.now }) => {
  const tried = new Map(), opened = new Set();      // tried: a message, or a conversation → when its files were last asked for. opened: the conversations somebody opened that lack some
  const late = key => now() - (tried.get(key) || 0) > MAY.again, asks = key => { if (tried.size > 5000) tried.clear(); tried.set(key, now()); };
  const shows = async intent => N((await mench.links(q, { intent_in: intent, entity_type: MENTION, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.entity_in')).length) ? ((await among([intent])).get(N(intent)) || []).length : 0;

  /** The bytes at an address an app gave. Where it only sends on to where they are, that is asked without what the first one was asked with @param {{ url: string, headers?: any }} at */
  async function bytesAt(at) {
    const ask = (url, headers) => call(url, { headers: { accept: '*/*', ...headers }, bytes: true, ms: 60000, most: MAY.size }); let r = await ask(at.url, at.headers || {});
    for (let n = 0; n < 2 && r && r.status >= 300 && r.status < 400 && r.headers && r.headers.location; n++) { const to = new URL(String(r.headers.location), at.url); r = await ask(to.href, to.host === new URL(at.url).host ? at.headers || {} : {}); }
    return r && r.status === 200 && r.bytes && r.bytes.length ? r.bytes : null;
  }
  const line = []; let busy = false;
  async function fetched(e) {
    const r = await pms.reach(N(e.conn)), adapter = r && r.conn && pms.adapterOf(r.conn); if (!adapter || !adapter.files) return 0;
    let n = 0, client = null; const site = await siteOf(N(e.site));
    for (const m of e.msgs) {
      const key = 'm' + N(m.intent), sent = m.files.filter(f => (!f.type && !f.ext) || kept(f)); if (!sent.length || !late(key) || await shows(N(m.intent)) >= Math.min(sent.length, MAY.files)) continue; asks(key);
      try {
        client = client || await pms.clientFor(N(e.conn)); const ids = []; let lost = 0;
        for (const at of (await adapter.files(client, sent.slice(0, MAY.files), { most: MAY.size })).slice(0, MAY.files)) {
          const bytes = at && at.bytes ? (at.bytes.length <= MAY.size ? at.bytes : null) : at && at.url ? await bytesAt(at) : null; if (!bytes) { lost++; continue; }
          try { const f = await keep(site, { id: N(e.conn) }, bytes); ids.push(N(f.id)); } catch (x) { lost++; }      // (of a kind that is not kept)
        }
        if (ids.length) { await pms.engine.attach(N(e.site), N(e.conn), N(m.intent), ids); n += ids.length; }
        if (lost) log('[files] ' + lost + ' of the files of message ' + m.intent + ' of connection ' + e.conn + ' could not be brought in');
      } catch (x) { log('[files] the files of message ' + m.intent + ' of connection ' + e.conn + ' were not brought in: ' + String(x && x.message).slice(0, 160)); }
    }
    if (n) { moved(); log('[files] ' + n + ' files of connection ' + e.conn + ' were brought in, for ' + e.msgs.length + ' messages'); } return n;
  }
  // one conversation after another: a whole reading of an account tells of hundreds at once
  async function go() { if (busy) return; busy = true; try { while (line.length) { const e = line.shift(); await fetched(e.what).then(e.done, () => e.done(0)); } } finally { busy = false; } }
  const brought = e => new Promise(done => { const since = now() / 1000 - MAY.days * 86400, msgs = ((e && e.msgs) || []).filter(m => m.at >= since || opened.has(N(e.head))); if (!msgs.length) return done(0); line.push({ what: { ...e, msgs }, done }); go(); });

  /* A conversation that came in before its files were, or whose files could not be had: its app is asked for it again, and what came with its messages is told (brought). Only one that is known there by a number of its own */
  async function again(t) {
    const [head] = await mench.intents(q, { named: t.tag }, 'id'), field = N((await pms.engine.ids()).field.get('ConversationID')); if (!head || !field) return; if (opened.size > 5000) opened.clear(); opened.add(N(head.id));
    const [l] = await mench.links(q, { intent_in: N(head.id), entity_in: field, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME }, 'l.entity_creator AS conn, l.value', 'l.id DESC', 1); if (l) pms.readSoon(N(l.conn), t.kind || 'Conversations', String(l.value), {}, 'opened for its files');      // (a conversation of a PMS, or a thread of a mailbox: both say in the same field what their app knows them by)
  }
  const of = async ids => (ids.length ? among(ids) : new Map());
  async function shown(t) {
    if (!t || !t.ok || !Array.isArray(t.items)) return t; const msgs = t.items.filter(x => x.type === 'msg' && N(x.no)); if (!msgs.length) return t;
    const have = await of(msgs.map(x => N(x.no))), lacks = [];
    const items = t.items.map(x => {
      const n = x.type === 'msg' ? counted(x.text) : 0, its = x.type === 'msg' ? have.get(N(x.no)) || [] : []; if (!its.length) { if (n) lacks.push(x); return x; } const mine = new Set(its.map(f => low(f.handle)));
      const rest = n - its.length, less = n && rest > 0 && its.length < MAY.files ? (rest === 1 ? Sx('Say1MoreThatIsNotShownHere1l8c', "(1 more that is not shown here)") : Sx('SayMoreThatAreNotShownHere6e5s', "({} more that are not shown here)", rest)) : '';      // (some could not be kept: how many are still to be seen in the app it came by)
      return { ...x, ...(n ? { text: [bare(x.text), less].filter(Boolean).join('\n') } : {}), files: its.map(f => ({ handle: f.handle, url: f.url, kind: f.kind })), to: (x.to || []).filter(u => u && !mine.has(low(u.handle))) };
    });
    const key = 't' + low(t.tag); if (lacks.length && late(key)) { asks(key); Promise.resolve(again(t)).catch(e => log('[files] the conversation #' + t.tag + ' was not read again for its files: ' + String(e && e.message).slice(0, 160))); }
    return { ...t, items };
  }
  return { brought, shown, of };
};
Object.assign(module.exports, { counted, bare });
