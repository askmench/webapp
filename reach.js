'use strict';
/* Whom a member may write to, who may still be written to, and what became of what was sent. What Mench is, in full: https://mench.com/about

   An address that bounces, or whose reader reports an email as spam, is recorded and left alone, and every email but a sign-in
   code can be stopped with one press. Of a sign-in text it is recorded whether it arrived, and STOP is respected.

   All of it is on the ledger, as hidden links whose values are private. Each has a type of its own:

     @EmailStopped    to the member who stopped it, from what they stopped: a kind of email (an entry of @EmailsYouGet), every
                      email (that list itself), or what is sent to one list (the list); or with the intent, for one loop. Voided
                      when they want it again
     @EmailBounced    the address takes no mail: Amazon tried, and it was refused for good
     @EmailReported   whoever reads the address reported an email of ours as spam. Both go to the member whose address it is
                      (to the site where it is nobody's), written by @AWS, who said so: num the address's fingerprint, value
                      the address
     @TextStopped     a phone answered STOP to a number of a connection: to that connection, num the phone's fingerprint,
                      value the phone. Voided when it sends START
     @SignInText      what became of a sign-in text: to the member (or the site), written by @twilio, num the phone's
                      fingerprint, value "delivered", or how it failed and the number Twilio gives that

   Nothing is sent from here. server.js asks before an email or a text goes out (held, never, textHeld), puts the way to stop it
   in every email (token), and tells what came back (returned, textFate, textStop). */
const Sx = require('./say');
const spaces = require('./spaces'), together = require('./together'), often = require('./often'), { means } = require('./theirwords');
const { VOID, EMAIL, PHONE } = require('./ids');
const N = Number;
const TYPES = ['EmailStopped', 'EmailBounced', 'EmailReported', 'TextStopped', 'SignInText'], LIST = 'EmailsYouGet';
const LIVE = 'l.intent_in IS NULL AND l.intent_out IS NULL';
// why one was not written to, as the log says it
const WHY = { off: 'their notifications are off', all: 'they stopped every email', kind: 'they stopped this kind of email', one: 'they stopped the emails of this sender', nomail: 'their address takes no mail, or reported an email of ours as spam', noaddress: 'they keep no email address' };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const HOUR = require('./numbers')({ turned: 'EmailChoicesAnHour' });
/* q, pool    the database.  keys, sitekey  the site's key and what is made with it.  sign(text)  signs with it
   born       born.js.  home  the id of the home site.  menu()  the kinds of email, as the menu of the ledger holds them
   memberBy(field, text)  whose address or phone it is.  as(app, work)  runs work as the doing of an app */
module.exports = ({ q, pool, keys, sitekey, sign, born, home, menu, memberBy, as = (app, work) => work(), log = () => {}, now = Date.now }) => {
  const at = async () => { const ids = await born.idsOf(q, [...TYPES, LIST, 'AWS', 'twilio']); return Object.fromEntries([...TYPES, LIST, 'AWS', 'twilio'].map(h => [h, N(ids[h.toLowerCase()]) || 0])); };
  const printOf = async (field, text) => sitekey.blind(await keys(), field, String(text));
  // Written together or not at all, one writer at a time, as the ledger asks. Each: [creator, type, what it holds]
  async function write(rows) {
    if (!rows.length) return;
    await together(pool, async run => { for (const [by, type, o] of rows) await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_num => $7, p_value => $8, p_voids => $9)`, [home, by, type, o.from ?? null, o.to ?? null, o.intent ?? null, o.num ?? null, o.value ?? null, o.voids ?? null]); });
  }

  /* ---------- whom a member may write to ---------- */
  // Everyone in a space they run or on a list they made, themselves, and for an administrator anybody: whoever writes to
  // people has made or administers the list they are on. Gives what says it of one entity ({ id, creator })
  const mayWrite = async me => { const p = await spaces.now(), how = await spaces.of(me); return s => N(s.id) === N(me.id) || how.boss || (p.byId.has(N(s.id)) ? how.runs.has(N(s.id)) : N(s.creator) === N(me.id)); };
  // Who an entity stands for: a space, the people it lists, its own and those of the spaces under it (the spaces above may open the intent, and
  // are not written to); any other entity, itself and who is placed under it
  const standsFor = async (id, only = false) => (await spaces.now()).byId.has(N(id)) ? new Set([...await spaces.readers([id], { only })].filter(([, how]) => how !== 'above').map(([x]) => x))
    : new Set([N(id), ...(await q(`SELECT entity_out FROM mench.links WHERE type = $2 AND entity_in = $1 AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL`, [id, spaces.IN])).map(r => N(r.entity_out))]);

  /* ---------- what a member stopped ---------- */
  // what: 'all', a kind's key ('loops'), or one sender: 'i123' (an intent: a loop) or 'e456' (an entity: a list)
  const oneOf = what => { const m = /^([ie])(\d{1,18})$/.exec(String(what || '')); return m ? { [m[1] === 'i' ? 'intent' : 'from']: N(m[2]) } : null; };
  async function stops(id) {
    const t = await at(), rows = t.EmailStopped ? await q(`SELECT l.id, l.entity_in, l.intent_in FROM mench.links l WHERE l.entity_out = $1 AND l.type = $2`, [N(id), t.EmailStopped]) : [];
    return { t, rows: rows.map(r => ({ id: N(r.id), from: N(r.entity_in), intent: N(r.intent_in) })), all: rows.some(r => N(r.entity_in) === t[LIST]) };
  }
  // Which emails a member gets: { all, kinds: [{ key, name, about, on }], one } (`one`: whether that one sender is stopped)
  async function chosen(id, one = '') {
    const s = await stops(id), o = oneOf(one), kinds = (await menu()).filter(k => k.key);
    return { all: s.all, kinds: kinds.map(k => ({ key: k.key, name: k.name, about: k.about, on: !s.all && !s.rows.some(r => r.from === k.id) })), one: !!o && s.rows.some(r => o.intent ? r.intent === o.intent : r.from === o.from) };
  }
  const turned = often(() => HOUR.turned, { now });                         // changes an hour for one member: a link in an email is no way to fill the ledger
  async function choose(id, what, on) {
    if (!turned(N(id))) return;
    const s = await stops(id), o = oneOf(what), kinds = (await menu()).filter(k => k.key), k = kinds.find(x => x.key === what), rows = [];
    if (!s.t.EmailStopped || !(o || k || what === 'all')) return;
    const is = r => what === 'all' ? r.from === s.t[LIST] : o ? (o.intent ? r.intent === o.intent : r.from === o.from) : r.from === k.id, mine = s.rows.filter(is);
    const stop = x => rows.push([N(id), s.t.EmailStopped, { to: N(id), ...x }]), back = r => rows.push([N(id), VOID, { voids: r.id }]);
    if (!on) { if (!mine.length) stop(what === 'all' ? { from: s.t[LIST] } : o || { from: k.id }); }
    else {
      mine.forEach(back);
      if (what === 'all') s.rows.forEach(r => { if (!is(r)) back(r); });      // every email again: whatever else was stopped comes back with it
      else if (s.all) { s.rows.filter(r => r.from === s.t[LIST]).forEach(back); for (const x of kinds) if (!(k && x.id === k.id) && !s.rows.some(r => r.from === x.id)) stop({ from: x.id }); }      // one of them again: the others stay stopped
    }
    await as('Notifications', () => write(rows));
    if (rows.length) log('[email] member ' + id + (on ? ' wants again: ' : ' stopped: ') + what);
  }

  /* ---------- the way to stop an email, in the email itself ---------- */
  // <member>.<kind>.<one sender, or 0>.<signature>: it opens nothing but these choices, and it never runs out
  const token = async (id, kind, one = '') => { const said = N(id) + '.' + kind + '.' + (one || '0'); return said + '.' + (await sign('stop-email:' + said)).slice(0, 24); };
  async function read(text) {
    const m = /^(\d{1,18})\.([a-z]{1,24})\.(0|[ie]\d{1,18})\.([A-Za-z0-9_-]{24})$/.exec(String(text || '')); if (!m) return null;
    return (await sign('stop-email:' + m[1] + '.' + m[2] + '.' + m[3])).slice(0, 24) === m[4] ? { id: N(m[1]), kind: m[2], one: m[3] === '0' ? '' : m[3] } : null;
  }
  // The page a person comes to from an email, or from Notifications ('every': no one email is asked about). Opened, it stops that email by itself and says so, with the way back beside it.
  // It does that from the page and not when it is asked for: a mail service opens every link in an email to look at it.
  async function page(site, link, { fresh = false } = {}) {
    const c = await chosen(link.id, link.one), kind = c.kinds.find(k => k.key === link.kind), what = link.one || link.kind, off = c.all || (link.one ? c.one : kind && !kind.on);
    const who = link.one.startsWith('s') ? (await q(`SELECT handle, name FROM mench.entities WHERE id = $1`, [N(link.one.slice(1))]))[0] : link.one ? (await q(`SELECT hashtag FROM mench.intents WHERE id = $1`, [N(link.one.slice(1))]))[0] : null;
    const called = who ? (who.hashtag ? '#' + who.hashtag : who.name || '@' + who.handle) : (kind || { name: link.kind }).name, name = '<b>' + esc(called) + '</b>';
    const press = (says, on, w, cls = '') => '<form method="post"><input type="hidden" name="what" value="' + esc(w) + '"><button name="on" value="' + (on ? 1 : 0) + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(says) + '</button></form>';
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' + esc(Sx('SayEmailsFrom42fq', "Emails from {}", site.name)) + '</title><style>'
      + 'body{font:16px/1.5 system-ui,-apple-system,"Segoe UI",Arial,sans-serif;color:#111;background:#fff;max-width:560px;margin:0 auto;padding:40px 20px 60px}h1{font-size:22px;margin:0 0 20px}form{margin:0}button{font-family:inherit;font-size:15px;font-weight:600;line-height:1;padding:11px 18px;border-radius:999px;border:1px solid #cfd3d8;background:#fff;color:#111;cursor:pointer}button.go{background:#111;color:#fff;border-color:#111}'
      + '.say{padding:16px 18px;border-radius:14px;background:#f1f3f5;margin:0 0 28px}.say p{margin:0 0 12px}ul{list-style:none;margin:0 0 24px;padding:0}li{display:flex;gap:16px;align-items:center;justify-content:space-between;padding:12px 0;border-top:1px solid #e6e8ea}li small{display:block;color:#5b6470}.off b{color:#8a929c}p.dim{color:#5b6470;font-size:14px}@media(prefers-color-scheme:dark){body{background:#111;color:#eee}.say{background:#1d2024}button{background:#111;color:#eee;border-color:#444}button.go{background:#eee;color:#111}li{border-color:#2a2e33}li small,p.dim{color:#9aa3ad}}'
      + '</style></head><body><h1>' + esc(Sx('SayEmailsFrom42fq', "Emails from {}", site.name)) + '</h1>' + (link.kind === 'every' ? '' : '<div class="say"><p>' + (off ? Sx('SayDoneYouWillGetNoMoreOfThese0dh9', "Done. You will get no more of these: {}", name) : Sx('SayYouGetThese79bv', "You get these: {}", name)) + '</p>' + (off ? press(Sx('SayGetThemAgain', "Get them again"), true, c.all ? link.kind : what) : press(Sx('SayStopThem', "Stop them"), false, what, 'go')) + '</div>')
      + '<ul>' + c.kinds.map(k => '<li' + (k.on ? '' : ' class="off"') + '><div><b>' + esc(k.name) + '</b><small>' + esc(k.about) + '</small></div>' + press(k.on ? Sx('SayStop', "Stop") : Sx('SayGet', "Get"), !k.on, k.key) + '</li>').join('') + '</ul>'
      + (c.all ? press(Sx('SayGetEveryEmailAgain', "Get every email again"), true, 'all') : press(Sx('SayStopEveryEmail', "Stop every email"), false, 'all')) + '<p class="dim">' + esc(Sx('SayASignInCodeStillComesWheneverYouAskForOne0e2j', "A sign-in code still comes whenever you ask for one.")) + '</p>'
      + (fresh && !off ? '<script>if(!navigator.webdriver)setTimeout(function(){document.querySelector("button.go").click()},400)</script>' : '') + '</body></html>';
  }

  /* ---------- an address that bounced or reported us ---------- */
  // 'bounced', 'reported', or '' for one that may be written to
  const never = async address => { const t = await at(), from = [t.EmailBounced, t.EmailReported].filter(Boolean);
    const r = from.length ? await q(`SELECT l.entity_in FROM mench.links l WHERE l.entity_in = ANY($1::bigint[]) AND l.num = $2 AND l.entity_out IS NOT NULL AND ${LIVE}`, [from, await printOf(EMAIL, address)]) : [];
    return r.some(x => N(x.entity_in) === t.EmailReported) ? 'reported' : r.length ? 'bounced' : ''; };
  // Who of these does not want an email of this kind: Map(member → 'all' | 'kind' | 'one'). one: who sends it, where that can be stopped by itself
  async function heldOf(ids, kind, one = '') {
    const t = await at(), o = oneOf(one) || {}, k = (await menu()).find(x => x.key === kind) || {}, out = new Map(), rank = ['', 'one', 'kind', 'all'];
    for (const r of t.EmailStopped && ids.length ? await q(`SELECT l.entity_out, l.entity_in, l.intent_in FROM mench.links l WHERE l.entity_out = ANY($1::bigint[]) AND l.type = $2`, [ids, t.EmailStopped]) : []) {
      const why = N(r.entity_in) === t[LIST] ? 'all' : k.id && N(r.entity_in) === N(k.id) ? 'kind' : (o.intent && N(r.intent_in) === o.intent) || (o.from && N(r.entity_in) === o.from) ? 'one' : '', id = N(r.entity_out);
      if (rank.indexOf(why) > rank.indexOf(out.get(id) || '')) out.set(id, why); }
    return out;
  }
  const held = async (id, kind, one = '') => (await heldOf([N(id)], kind, one)).get(N(id)) || '';
  // Every address nothing is sent to, and every phone that answered STOP to a connection's number
  const values = async (types, to) => new Set((types.length ? await q(`SELECT l.value FROM mench.links l WHERE l.entity_in = ANY($1::bigint[]) AND l.entity_out IS NOT NULL AND ($2::bigint = 0 OR l.entity_out = $2) AND ${LIVE}`, [types, to]) : []).map(r => String(r.value)));
  const gone = async () => { const t = await at(); return values([t.EmailBounced, t.EmailReported].filter(Boolean), 0); };
  const silent = async conn => { const t = await at(); return values([t.TextStopped].filter(Boolean), N(conn)); };
  // What Amazon holds of the addresses it was refused at: [{ address, why: 'bounced' | 'reported' }]. Gives how many were new
  async function returned(list) {
    const t = await at(), rows = [], out = { bounced: 0, reported: 0 };
    if (!t.EmailBounced || !t.EmailReported) return out;
    for (const x of list) {
      const address = sitekey.email(x.address), type = x.why === 'reported' ? t.EmailReported : t.EmailBounced; if (!address) continue;
      const num = await printOf(EMAIL, address);
      if (rows.some(r => r[1] === type && r[2].num === num) || (await q(`SELECT 1 FROM mench.links l WHERE l.entity_in = $1 AND l.num = $2 AND l.entity_out IS NOT NULL AND ${LIVE} LIMIT 1`, [type, num])).length) continue;
      rows.push([t.AWS || home, type, { from: type, to: (await memberBy(EMAIL, address)) || home, num, value: address }]); out[x.why === 'reported' ? 'reported' : 'bounced']++;
    }
    for (let i = 0; i < rows.length; i += 200) await write(rows.slice(i, i + 200));
    return out;
  }
  // How many of each there are, and how many came in the last thirty days
  async function tally() {
    const t = await at(), one = async type => type ? (await q(`SELECT count(*)::int AS n, count(*) FILTER (WHERE c.time > now() - interval '30 days')::int AS late FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.entity_in = $1 AND l.type = $1 AND l.entity_out IS NOT NULL AND ${LIVE}`, [type]))[0] : { n: 0, late: 0 };
    return { bounced: await one(t.EmailBounced), reported: await one(t.EmailReported) };
  }

  /* ---------- texts ---------- */
  // What a person says to be written to no more is a line of #KnowWhatOtherServicesMean (theirwords.js); a word it lacks, Twilio answers itself, and is
  // heard from the text it then refuses (21610). To be texted again there are two words, and they are Twilio's own: no other opens a phone there
  const AGAIN = /^\W*(start|unstop)\W*$/i;
  const phoneStops = async (conn, phone) => { const t = await at(); return !t.TextStopped ? [] : q(`SELECT l.id FROM mench.links l WHERE l.entity_in = $1 AND l.num = $2 AND l.entity_out = $3 AND ${LIVE}`, [t.TextStopped, await printOf(PHONE, phone), N(conn)]); };
  const textHeld = async (conn, phone) => (await phoneStops(conn, phone)).length > 0;
  async function textStop(conn, phone, on = true) {
    const t = await at(), tel = sitekey.phone(phone), had = tel ? await phoneStops(conn, tel) : []; if (!tel || !t.TextStopped || on === had.length > 0) return;
    await write(on ? [[t.twilio || home, t.TextStopped, { from: t.TextStopped, to: N(conn), num: await printOf(PHONE, tel), value: tel }]] : had.map(l => [t.twilio || home, VOID, { voids: N(l.id) }]));
    log('[text] a phone ' + (on ? 'answered STOP: no text goes to it' : 'sent START: it may be texted') + ' through connection ' + conn);
  }
  // A word that came in by text: STOP and START are heard, whatever else is done with it
  const textSaid = async (conn, phone, words) => { if (means('stop', words, true)) await textStop(conn, phone, true); else if (AGAIN.test(words)) await textStop(conn, phone, false); };
  // What became of a sign-in text, once it is settled. `code`: Twilio's own number for what went wrong
  const told = new Set();
  async function textFate(conn, { sid, to, status, code = '' }) {
    const tel = sitekey.phone(to), t = await at(); if (!tel || !['delivered', 'undelivered', 'failed'].includes(status) || told.has(sid)) return;
    if (told.size > 2000) told.clear(); told.add(sid);
    if (String(code) === '21610') await textStop(conn, tel, true);
    if (t.SignInText) await write([[t.twilio || home, t.SignInText, { from: t.SignInText, to: (await memberBy(PHONE, tel)) || home, num: await printOf(PHONE, tel), value: status + (code ? ' ' + String(code).replace(/\D/g, '').slice(0, 6) : '') }]]);
    if (status !== 'delivered') log('[text] a sign-in text did not arrive: ' + status + (code ? ' (Twilio ' + code + ')' : ''));
  }
  const arrived = value => String(value || '').split(' ')[0] === 'delivered';      // (as textFate writes it)
  // Is a phone one that sign-in texts do not reach? Its last one failed, within a month
  const textFails = async phone => { const t = await at(); const [r] = t.SignInText ? await q(`SELECT l.value FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.entity_in = $1 AND l.num = $2 AND c.time > now() - interval '30 days' AND ${LIVE} ORDER BY l.id DESC LIMIT 1`, [t.SignInText, await printOf(PHONE, phone)]) : []; return !!r && !arrived(r.value); };
  // The sign-in texts of the last thirty days: how many arrived, how many did not, and what Twilio said of those
  async function texts() {
    const t = await at(), rows = t.SignInText ? await q(`SELECT l.value, count(*)::int AS n FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.entity_in = $1 AND l.type = $1 AND c.time > now() - interval '30 days' AND ${LIVE} GROUP BY 1`, [t.SignInText]) : [];
    const [s] = t.TextStopped ? await q(`SELECT count(*)::int AS n FROM mench.links l WHERE l.entity_in = $1 AND l.type = $1 AND ${LIVE}`, [t.TextStopped]) : [{ n: 0 }];
    return { arrived: rows.filter(r => arrived(r.value)).reduce((a, r) => a + r.n, 0), lost: rows.filter(r => !arrived(r.value)).map(r => ({ said: r.value, n: r.n })), stopped: s.n };
  }
  return { mayWrite, standsFor, chosen, choose, token, read, page, never, held, heldOf, gone, silent, returned, tally, textHeld, textStop, textSaid, textFate, textFails, texts, TYPES, LIST, WHY };
};
