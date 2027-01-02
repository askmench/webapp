'use strict';
/* Whom a member may write to, who may still be written to, and what became of what was sent. What Mench is, in full: https://mench.com/about

   An address that bounces, or whose reader reports an email as spam, is recorded and left alone, and every email but a sign-in
   code can be stopped with one press. Of every text it is recorded whether it arrived, and STOP is respected.

   All of it is on Mench, as what five private values say (listed.js):

     @EmailStopped    of the member who stopped it. Its number is what they stopped: a kind of email (an entry of @EmailsYouGet),
                      every email (that list itself), or what is sent to one list (the list). For one loop its intent stands on
                      the list @EmailStopped, for the member. Taken back when they want it again
     @EmailBounced    the address takes no mail: Amazon tried, and it was refused for good
     @EmailReported   whoever reads the address reported an email of ours as spam. Both are said of the member whose address it is
                      (of the site where it is nobody's), by @AWS, who said so: num the address's fingerprint, value
                      the address
     @TextStopped     a phone answered STOP to a number of a connection: said of that connection, num the phone's fingerprint,
                      value the phone. Taken back when it sends START
     @SignInText      what became of a sign-in text: said of the member (or the site) by @twilio, num the phone's
                      fingerprint, value whether it arrived (@TextArrived, @TextDidNotArrive)
     @TwilioReason   beside one that did not: the same num, value the number Twilio gives the reason. What became of a
                      text to a list is kept with its sending (7817951.js)
     @Email, @SMS     one that went out: from whom it went to (the site, where it is nobody's yet) to which it was: a kind of email,
                      a sign-in code (@LoginCode), or the app that sent it. Written by the site. Never what it said, nor the address.
                      The privacy policy says that this much is kept (#PrivacyWhatWeKeep). What goes to a list is kept with its
                      sending (7817951.js)

   Nothing is sent from here. server.js asks before an email or a text goes out (held, never, textHeld), puts the way to stop it
   in every email (token), and tells what came back (returned, textFate, textStop). */
const mench = require('../interactions');
const Sx = require('../say');
const colors = require('./7888518');
const spaces = require('../spaces'), together = require('../together'), often = require('../often'), { means } = require('../theirwords'), { INCLUDE, LISTED_INTENT: LISTED } = require('../ids'), { onList, saysOf } = require('../listed');
const { REMOVAL, EMAIL, PHONE, SENT_EMAIL, SENT_SMS } = require('../ids');
const twilio = require('./42935');      // what became of a text, by Twilio's own words
const BECAME = require('../named')({ arrived: 'TextArrived', lost: 'TextDidNotArrive' });
const named = require('../named'), { births } = require('./7748583'), WAY = named(births('SendToListWays')), NOT = named(births('NotReached'));      // how an intent went to somebody of a list, and why it did not (apps/7817951.js)
const N = Number;
const SAYS = ['EmailStopped', 'EmailBounced', 'EmailReported', 'TextStopped', 'SignInText', 'TwilioReason', 'TextArrived'], LIST = 'EmailsYouGet';
const LIVE = 'l.intent_in IS NULL AND l.intent_out IS NULL';
// why one was not written to, as the log says it
const WHY = { off: 'their notifications are off', all: 'they stopped every email', kind: 'they stopped this kind of email', one: 'they stopped the emails of this sender', nomail: 'their address takes no mail, or reported an email of ours as spam', noaddress: 'they keep no email address', nophone: 'they keep no phone number', enough: 'they got as many texts today as one gets', stop: 'their phone answered STOP' };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const HOUR = require('../numbers')({ turned: 'EmailChoicesAnHour' }), COUNTS = require('../numbers')({ days: 'DaysOfSendingCounted' }), LATELY = (days = 0) => `c.time > now() - interval '24 hours' * ${N(days) > 0 ? N(days) : COUNTS.days}`;      // (over so many days, or as many as @DaysOfSendingCounted says)
/* q, pool    the database.  keys, sitekey  the site's key and what is made with it.  sign(text)  signs with it
   born       born.js.  home  the id of the home site.  menu()  the kinds of email, as the menu of Mench holds them
   memberBy(field, text)  whose address or phone it is.  as(app, work)  runs work as the doing of an app */
module.exports = ({ q, pool, keys, sitekey, sign, born, home, menu, memberBy, as = (app, work) => work(), log = () => {}, now = Date.now }) => {
  const at = async () => { const ids = await born.idsOf(q, [...SAYS, LIST, 'AWS', 'twilio']); return Object.fromEntries([...SAYS, LIST, 'AWS', 'twilio'].map(h => [h, N(ids[h.toLowerCase()]) || 0])); };
  const printOf = async (field, text) => sitekey.blind(await keys(), field, String(text));
  // Written together or not at all, one writer at a time, as Mench asks. Each: [creator, type, what it holds]
  async function write(rows) {
    if (!rows.length) return;
    await together(pool, async run => { for (const [by, type, o] of rows) await mench.write(run, home, by, type, { entity_in: o.from, entity_out: o.to, intent_in: o.intent, num: o.num, value: o.value, replaces: o.replaces }); });
  }

  /* ---------- whom a member may write to ---------- */
  // Everyone in a space they run or on a list they made, themselves, and for an administrator anybody: whoever writes to
  // people has made or administers the list they are on. Gives what says it of one entity ({ id, creator })
  const mayWrite = async me => { const p = await spaces.now(), how = await spaces.of(me); return s => N(s.id) === N(me.id) || how.boss || (p.byId.has(N(s.id)) ? how.runs.has(N(s.id)) : N(s.creator) === N(me.id)); };

  /* ---------- what a member stopped ---------- */
  // what: 'all', a kind's key ('loops'), or one sender: 'i123' (an intent: a loop) or 'e456' (an entity: a list)
  const oneOf = what => { const m = /^([ie])(\d{1,18})$/.exec(String(what || '')); return m ? { [m[1] === 'i' ? 'intent' : 'from']: N(m[2]) } : null; };
  // of these members, what each stopped: { id, who, from (a kind, every email or a list), intent (a loop) }
  const stoppedBy = async (t, ids) => (t.EmailStopped && ids.length ? await q(`SELECT l.id, l.entity_out AS who, l.num AS what, NULL::bigint AS intent FROM mench.active_links l WHERE ${saysOf('l', '$2')} AND l.entity_out = ANY($1::bigint[])
    UNION ALL SELECT l.id, l.entity_in, NULL, l.intent_in FROM mench.active_links l WHERE ${onList('l', '$2')} AND l.entity_in = ANY($1::bigint[])`, [ids, t.EmailStopped]) : []).map(r => ({ id: N(r.id), who: N(r.who), from: N(r.what), intent: N(r.intent) }));
  async function stops(id) { const t = await at(), rows = await stoppedBy(t, [N(id)]); return { t, rows, all: rows.some(r => r.from === t[LIST]) }; }
  // Which emails a member gets: { all, kinds: [{ key, name, about, on }], one } (`one`: whether that one sender is stopped)
  async function chosen(id, one = '') {
    const s = await stops(id), o = oneOf(one), kinds = (await menu()).filter(k => k.key);
    return { all: s.all, kinds: kinds.map(k => ({ key: k.key, name: k.name, about: k.about, on: !s.all && !s.rows.some(r => r.from === k.id) })), one: !!o && s.rows.some(r => o.intent ? r.intent === o.intent : r.from === o.from) };
  }
  const turned = often(() => HOUR.turned, { now });                         // changes an hour for one member: a link in an email is no way to fill Mench
  async function choose(id, what, on) {
    if (!turned(N(id))) return;
    const s = await stops(id), o = oneOf(what), kinds = (await menu()).filter(k => k.key), k = kinds.find(x => x.key === what), rows = [];
    if (!s.t.EmailStopped || !(o || k || what === 'all')) return;
    const is = r => what === 'all' ? r.from === s.t[LIST] : o ? (o.intent ? r.intent === o.intent : r.from === o.from) : r.from === k.id, mine = s.rows.filter(is);
    const stop = x => rows.push(x.intent ? [N(id), LISTED, { from: N(id), to: s.t.EmailStopped, intent: x.intent }] : [N(id), INCLUDE, { from: s.t.EmailStopped, to: N(id), num: x.from }]), back = r => rows.push([N(id), REMOVAL, { replaces: r.id }]);
    if (!on) { if (!mine.length) stop(what === 'all' ? { from: s.t[LIST] } : o || { from: k.id }); }
    else {
      mine.forEach(back);
      if (what === 'all') s.rows.forEach(r => { if (!is(r)) back(r); });      // every email again: whatever else was stopped comes back with it
      else if (s.all) { s.rows.filter(r => r.from === s.t[LIST]).forEach(back); for (const x of kinds) if (!(k && x.id === k.id) && !s.rows.some(r => r.from === x.id)) stop({ from: x.id }); }      // one of them again: the others stay stopped
    }
    await as('Messages', () => write(rows));
    if (rows.length) log('[email] member ' + id + (on ? ' wants again: ' : ' stopped: ') + what);
  }

  /* ---------- the way to stop an email, in the email itself ---------- */
  // <member>.<kind>.<one sender, or 0>.<signature>: it opens nothing but these choices, and it never runs out
  const token = async (id, kind, one = '') => { const said = N(id) + '.' + kind + '.' + (one || '0'); return said + '.' + (await sign('stop-email:' + said)).slice(0, 24); };
  async function read(text) {
    const m = /^(\d{1,18})\.([a-z]{1,24})\.(0|[ie]\d{1,18})\.([A-Za-z0-9_-]{24})$/.exec(String(text || '')); if (!m) return null;
    return (await sign('stop-email:' + m[1] + '.' + m[2] + '.' + m[3])).slice(0, 24) === m[4] ? { id: N(m[1]), kind: m[2], one: m[3] === '0' ? '' : m[3] } : null;
  }
  // The page a person comes to from an email, or from Messages ('every': no one email is asked about). Opened, it stops that email by itself and says so, with the way back beside it.
  // It does that from the page and not when it is asked for: a mail service opens every link in an email to look at it.
  async function page(site, link, { fresh = false } = {}) {
    const c = await chosen(link.id, link.one), kind = c.kinds.find(k => k.key === link.kind), what = link.one || link.kind, off = c.all || (link.one ? c.one : kind && !kind.on);
    const who = link.one.startsWith('s') ? (await mench.entities(q, { id: N(link.one.slice(1)) }, 'handle, name'))[0] : link.one ? (await mench.intents(q, { id: N(link.one.slice(1)) }, 'hashtag'))[0] : null;
    const called = who ? (who.hashtag ? '#' + who.hashtag : who.name || '@' + who.handle) : (kind || { name: link.kind }).name, name = '<b>' + esc(called) + '</b>';
    const press = (says, on, w, cls = '') => '<form method="post"><input type="hidden" name="what" value="' + esc(w) + '"><button name="on" value="' + (on ? 1 : 0) + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(says) + '</button></form>';
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' + esc(Sx('SayEmailsFrom42fq', "Emails from {}", site.name)) + '</title><style>'
      + colors.css() + 'body{font:16px/1.5 system-ui,-apple-system,"Segoe UI",Arial,sans-serif;color-scheme:light dark;color:var(--ink);background:var(--bg);max-width:560px;margin:0 auto;padding:40px 20px 60px}h1{font-size:22px;margin:0 0 20px}form{margin:0}button{font-family:inherit;font-size:15px;font-weight:600;line-height:1;padding:11px 18px;border-radius:999px;border:1px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer}button.go{background:var(--ink);color:var(--bg);border-color:var(--ink)}'
      + '.say{padding:16px 18px;border-radius:14px;background:var(--soft);margin:0 0 28px}.say p{margin:0 0 12px}ul{list-style:none;margin:0 0 24px;padding:0}li{display:flex;gap:16px;align-items:center;justify-content:space-between;padding:12px 0;border-top:1px solid var(--line)}li small{display:block;color:var(--muted)}.off b{color:var(--muted)}p.dim{color:var(--muted);font-size:14px}'
      + '</style></head><body><h1>' + esc(Sx('SayEmailsFrom42fq', "Emails from {}", site.name)) + '</h1>' + (link.kind === 'every' ? '' : '<div class="say"><p>' + (off ? Sx('SayDoneYouWillGetNoMoreOfThese0dh9', "Done. You will get no more of these: {}", name) : Sx('SayYouGetThese79bv', "You get these: {}", name)) + '</p>' + (off ? press(Sx('SayGetThemAgain', "Get them again"), true, c.all ? link.kind : what) : press(Sx('SayStopThem', "Stop them"), false, what, 'go')) + '</div>')
      + '<ul>' + c.kinds.map(k => '<li' + (k.on ? '' : ' class="off"') + '><div><b>' + esc(k.name) + '</b><small>' + esc(k.about) + '</small></div>' + press(k.on ? Sx('SayStop', "Stop") : Sx('SayGet', "Get"), !k.on, k.key) + '</li>').join('') + '</ul>'
      + (c.all ? press(Sx('SayGetEveryEmailAgain', "Get every email again"), true, 'all') : press(Sx('SayStopEveryEmail', "Stop every email"), false, 'all')) + '<p class="dim">' + esc(Sx('SayASignInCodeStillComesWheneverYouAskForOne0e2j', "A sign-in code still comes whenever you ask for one.")) + '</p>'
      + (fresh && !off ? '<script>if(!navigator.webdriver)setTimeout(function(){document.querySelector("button.go").click()},400)</script>' : '') + '</body></html>';
  }

  /* ---------- what went out ---------- */
  // what: a kind of email, by its key, or the handle an entity was born with (@LoginCode). Nothing that is sent waits for this, or fails with it
  const which = async what => { const kind = (await menu()).find(k => k.key === what); return kind ? N(kind.id) : N(await born.idOf(q, what)) || 0; };
  const wentOut = async (id, by, what) => { try {
    const to = await which(what); if (to) await write([[home, by === 'text' ? SENT_SMS : SENT_EMAIL, { from: N(id) || home, to }]]);
  } catch (e) { log('[' + by + '] that it went out was not kept: ' + String(e && e.message).slice(0, 160)); } };
  // how many of this kind went to them within a day
  const wentToday = async (id, by, what) => { const to = await which(what), [r] = to ? await mench.interactions(q, { entity_type: by === 'text' ? SENT_SMS : SENT_EMAIL, entity_in: N(id), entity_out: to, if: `c.time > now() - interval '1 day'` }, 'count(*)::int AS n') : []; return r ? N(r.n) : 0; };

  /* ---------- an address that bounced or reported us ---------- */
  // 'bounced', 'reported', or '' for one that may be written to
  const never = async address => { const t = await at(), from = [t.EmailBounced, t.EmailReported].filter(Boolean);
    const r = from.length ? await mench.links(q, { entity_in: from, num: await printOf(EMAIL, address), entity_out: mench.SOME, alone: true }, 'l.entity_in') : [];
    return r.some(x => N(x.entity_in) === t.EmailReported) ? 'reported' : r.length ? 'bounced' : ''; };
  // Who of these does not want an email of this kind: Map(member → 'all' | 'kind' | 'one'). one: who sends it, where that can be stopped by itself
  async function heldOf(ids, kind, one = '') {
    const t = await at(), o = oneOf(one) || {}, k = (await menu()).find(x => x.key === kind) || {}, out = new Map(), rank = ['', 'one', 'kind', 'all'];
    for (const r of await stoppedBy(t, ids)) {
      const why = r.from === t[LIST] ? 'all' : k.id && r.from === N(k.id) ? 'kind' : (o.intent && r.intent === o.intent) || (o.from && r.from === o.from) ? 'one' : '';
      if (rank.indexOf(why) > rank.indexOf(out.get(r.who) || '')) out.set(r.who, why); }
    return out;
  }
  const held = async (id, kind, one = '') => (await heldOf([N(id)], kind, one)).get(N(id)) || '';
  // Every address nothing is sent to, and every phone that answered STOP to a connection's number
  const values = async (whats, to) => new Set((whats.length ? await mench.links(q, { entity_in: whats, entity_out: mench.SOME, alone: true, if: '(:to::bigint = 0 OR l.entity_out = :to)', given: { to } }, 'l.value') : []).map(r => String(r.value)));
  const gone = async () => { const t = await at(); return values([t.EmailBounced, t.EmailReported].filter(Boolean), 0); };
  const silent = async conn => { const t = await at(); return values([t.TextStopped].filter(Boolean), N(conn)); };
  // What Amazon holds of the addresses it was refused at: [{ address, why: 'bounced' | 'reported' }]. Gives how many were new
  async function returned(list) {
    const t = await at(), rows = [], out = { bounced: 0, reported: 0 };
    if (!t.EmailBounced || !t.EmailReported) return out;
    for (const x of list) {
      const address = sitekey.email(x.address), what = x.why === 'reported' ? t.EmailReported : t.EmailBounced; if (!address) continue;
      const num = await printOf(EMAIL, address);
      if (rows.some(r => r[2].from === what && r[2].num === num) || (await mench.links(q, { entity_in: what, num, entity_out: mench.SOME, alone: true }, '1', '', 1)).length) continue;
      rows.push([t.AWS || home, INCLUDE, { from: what, to: (await memberBy(EMAIL, address)) || home, num, value: address }]); out[x.why === 'reported' ? 'reported' : 'bounced']++;
    }
    for (let i = 0; i < rows.length; i += 200) await write(rows.slice(i, i + 200));
    return out;
  }
  // How many of each there are, and how many came in the last thirty days, or in as many as are asked for
  const lately = async (what, days) => what ? (await mench.links(q, { with: { c: 'id' }, entity_type: INCLUDE, entity_in: what, entity_out: mench.SOME, alone: true }, `count(*)::int AS n, count(*) FILTER (WHERE ${LATELY(days)})::int AS late`))[0] : { n: 0, late: 0 };
  async function tally(days = 0) { const t = await at(); return { bounced: await lately(t.EmailBounced, days), reported: await lately(t.EmailReported, days) }; }
  // How many emails and texts went out in so many days: those to one person each (what a member is told, a sign-in code, what an app sent) and those of the sendings to a list (apps/7817951.js), a text
  // that did not arrive among them. A text to a guest is no part of it: its own conversation says what became of it (apps/42935.js)
  async function went(days = 0) {
    const late = LATELY(days), one = async type => N((await mench.interactions(q, { entity_type: type, if: late }, 'count(*)::int AS n'))[0].n) || 0, list = N(await born.idOf(q, 'SentToMember').catch(() => 0));
    const rows = list ? await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: list, if: late, by: '1' }, 'l.value, count(*)::int AS n') : [], of = is => rows.filter(r => is(r.value)).reduce((a, r) => a + r.n, 0);
    return { emails: await one(SENT_EMAIL) + of(v => WAY.of(v) === 'email'), texts: await one(SENT_SMS) + of(v => WAY.of(v) === 'text' || NOT.of(v) === 'lost') };
  }

  /* ---------- texts ---------- */
  // What a person says to be written to no more is a line of #KnowWhatOtherServicesMean (theirwords.js); a word it lacks, Twilio answers itself, and is
  // heard from the text it then refuses (21610). To be texted again there are two words, and they are Twilio's own: no other opens a phone there
  const AGAIN = /^\W*(start|unstop)\W*$/i;
  const phoneStops = async (conn, phone) => { const t = await at(); return !t.TextStopped ? [] : mench.links(q, { entity_in: t.TextStopped, num: await printOf(PHONE, phone), entity_out: N(conn), alone: true }, 'l.id'); };
  const textHeld = async (conn, phone) => (await phoneStops(conn, phone)).length > 0;
  async function textStop(conn, phone, on = true) {
    const t = await at(), tel = sitekey.phone(phone), had = tel ? await phoneStops(conn, tel) : []; if (!tel || !t.TextStopped || on === had.length > 0) return;
    await write(on ? [[t.twilio || home, INCLUDE, { from: t.TextStopped, to: N(conn), num: await printOf(PHONE, tel), value: tel }]] : had.map(l => [t.twilio || home, REMOVAL, { replaces: N(l.id) }]));
    log('[text] a phone ' + (on ? 'answered STOP: no text goes to it' : 'sent START: it may be texted') + ' through connection ' + conn);
  }
  // A word that came in by text: STOP and START are heard, whatever else is done with it
  const textSaid = async (conn, phone, words) => { if (means('stop', words, true)) await textStop(conn, phone, true); else if (AGAIN.test(words)) await textStop(conn, phone, false); };
  // What became of a text, once it is settled. `code`: Twilio's own number for what went wrong. Gives 'arrived', 'lost', or '' while it is still on its way. `signin`: it held a sign-in code, and what became of it is kept here
  const told = new Set();
  async function textFate(conn, { sid, to, status, code = '', signin = false }) {
    const tel = sitekey.phone(to), how = twilio.means('arrived', status) ? 'arrived' : twilio.means('lost', status) ? 'lost' : '', why = how === 'lost' ? String(code || '').replace(/\D/g, '').slice(0, 6) : ''; if (!tel || !how || told.has(sid)) return '';
    if (told.size > 2000) told.clear(); told.add(sid);
    if (why === '21610') await textStop(conn, tel, true); if (how === 'lost') log('[text] ' + (signin ? 'a sign-in text' : 'a text') + ' did not arrive: ' + status + (why ? ' (Twilio ' + why + ')' : ''));
    const t = await at(), of = { to: (await memberBy(PHONE, tel)) || home, num: await printOf(PHONE, tel) };
    if (signin && t.SignInText) await write([[t.twilio || home, INCLUDE, { from: t.SignInText, ...of, value: BECAME[how] }], ...(why && t.TwilioReason ? [[t.twilio || home, INCLUDE, { from: t.TwilioReason, ...of, value: why }]] : [])]);
    return how;
  }
  const arrived = value => BECAME.of(value) === 'arrived' || twilio.means('arrived', value);      // (one from before these had an entity says it in Twilio's own word)
  // Is a phone one that sign-in texts do not reach? Its last one failed, within a month
  const textFails = async phone => { const t = await at(); const [r] = t.SignInText ? await mench.links(q, { with: { c: 'id' }, entity_in: t.SignInText, num: await printOf(PHONE, phone), alone: true, if: LATELY() }, 'l.value', 'l.id DESC', 1) : []; return !!r && !arrived(r.value); };
  // The texts of the last thirty days, sign-in codes and what went to lists: how many arrived, how many did not and what Twilio said most of those
  async function texts(days = 0) {
    const t = await at(), late = LATELY(days), of = (type, list, from) => (list ? mench.links(q, { with: { c: 'id' }, entity_type: type, [from]: list, if: late, by: '1' }, 'l.value, count(*)::int AS n') : []), sum = (rows, is) => rows.filter(r => is(r.value)).reduce((a, r) => a + r.n, 0);
    const [codes, came, why, lists] = await Promise.all([of(INCLUDE, t.SignInText, 'entity_in'), of(LISTED, t.TextArrived, 'entity_out'), of(INCLUDE, t.TwilioReason, 'entity_in'), of(LISTED, t.TwilioReason, 'entity_out')]);
    const most = new Map(); for (const r of [...why, ...lists]) most.set(r.value, (most.get(r.value) || 0) + r.n); const [[code] = ['']] = [...most].sort((a, b) => b[1] - a[1]);
    const s = await lately(t.TextStopped, days);
    return { arrived: sum(codes, arrived) + sum(came, () => true), lost: sum(codes, v => !arrived(v)) + sum(lists, () => true), why: code && [twilio.whyLost(code), Sx('SayTwilioError39ul', "{Twilio} error {}", code)].filter(Boolean).join(', '), stopped: s.n, stoppedLately: s.late };
  }
  return { mayWrite, standsFor: spaces.standsFor, chosen, choose, token, read, page, wentOut, wentToday, never, held, heldOf, gone, silent, returned, tally, went, textHeld, textStop, textSaid, textFate, textFails, texts, SAYS, LIST, WHY };
};
