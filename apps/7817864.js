// @ts-check
// Who an email is from. Each site says so itself, on Mench: the value of the link that places the site under
// @EmailUs is its address (such as "support@" and its own domain). A message sent on a site's behalf goes out from that address, under
// the site's name. Amazon SES sends only from addresses it has verified, so when it refuses a site's address the message
// goes out from the default instead (the home site's own address on Mench, or EMAIL_FROM), and that site's address
// is not tried again for an hour. Verify an address in SES and it is used from the next message on: nothing to configure.
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const colors = require('./7888518');                          // an email knows no stylesheet: its colors are written into it
const { means } = require('../theirwords');

const ADDRESS = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const refused = new Map();                                   // address -> when SES last said it is not verified

// listed: the entities under @EmailUs with the value of each link, as [{ id, value }]. home: the id of the site whose address is the default.
function sender(site, listed, home, fallback) {
  const of = id => { const row = (listed || []).find(x => Number(x.id) === Number(id)), v = String((row || {}).value || '').trim().toLowerCase(); return ADDRESS.test(v) && v.length <= 254 ? v : ''; };
  const standard = of(home) || String(fallback || '').trim(), own = site ? of(site.id) : '';
  const name = site && /^[\x20-\x7e]{1,60}$/.test(site.name || '') ? String(site.name).replace(/["\\<>]/g, '') : '';      // a name in plain letters is written before the address
  return { address: own || standard, standard, name };
}
const written = (name, address) => name ? '"' + name + '" <' + address + '>' : address;

// deliver(from) sends the message and resolves to its id. It is tried from the site's address, then from the default.
// When SES refuses a message it names the addresses it has not verified. The site's address is set aside for an hour only
// when it is one of them: an account still in the SES sandbox gives the same answer about a recipient it does not know,
// and that says nothing about the sender.
async function send(deliver, from, now = Date.now()) {
  const tryOwn = from.address && from.address !== from.standard && !(now - (refused.get(from.address) || 0) < 3600000);
  if (!tryOwn) return { id: await deliver(written(from.name, from.standard)), from: from.standard };
  try { return { id: await deliver(written(from.name, from.address)), from: from.address }; }
  catch (e) {
    const said = String(e && e.name) + ' ' + String(e && e.message);
    if (!means('unproven', said)) throw e;
    const own = said.toLowerCase().includes(from.address);
    if (own) refused.set(from.address, now);
    return { id: await deliver(written(from.name, from.standard)), from: from.standard, refused: own ? from.address : '' };
  }
}

// The email a member gets when another member writes to them directly: the message as it was written, where to answer it,
// and how to stop hearing from that member. by: { handle, name }. origin: the site's address, such as https://mench.com.
function notice({ site, by, words, files, origin, messages }) {
  const line = t => String(t || '').replace(/[\r\n\t]+/g, ' ').trim(), handle = line(by.handle), name = line(by.name).slice(0, 80), who = name && name.toLowerCase() !== handle.toLowerCase() ? name + ' (@' + handle + ')' : '@' + handle;
  const n = Number(files) || 0, sent = String(words || '').trim(), where = line(site) || Sx('SayMench', "{Mench}");
  const body = [Sx('SaySentYouAMessageOn32s7', "{} sent you {a message} on {}:", who, where), sent, n === 1 ? Sx('Say1PhotoOrVideoOpenTheChatToSeeIt885m', "[1 photo or video: open the chat to see it]") : n ? Sx('SayPhotosOrVideosOpenTheChatToSeeThem6cl3', "[{} photos or videos: open the chat to see them]", n) : '',
    Sx('SayReplyHere3s1v', "Reply here: {}", origin + messages + '/@' + encodeURIComponent(handle)),
    Sx('SayYouGetThisEmailBecauseAMemberWroteToYouOnToS554o', "You get this email because {a member} wrote to you on {}. To stop {messages} from @{}, mute them on their {profile}: {}", where, handle, origin + '/@' + encodeURIComponent(handle))];
  return { subject: Sx('SaySentYouAMessageOn1lvo', "{} sent you {a message} on {}", who, where).slice(0, 200), text: body.filter(Boolean).join('\n\n') };
}

// How an email is stopped, with one press: the last line of it says where, and two headers
// tell the reader's mail service, whose own Unsubscribe button then does it with nothing opened (RFC 8058).
const stoppable = ({ text, html, link }) => ({ text: text + '\n\n' + Sx('SayStopTheseEmails9w04', "Stop these emails: {}", link),
  html: html ? html + '<p style="max-width:640px;margin:18px auto 0;font:12px/1.5 Arial,sans-serif"><a href="' + esc(link) + '" style="color:' + colors.of('muted') + '">' + esc(Sx('SayStopTheseEmails', "Stop these emails")) + '</a></p>' : '',
  headers: [{ Name: 'List-Unsubscribe', Value: '<' + link + '>' }, { Name: 'List-Unsubscribe-Post', Value: 'List-Unsubscribe=One-Click' }] });

// The email a loop sends: the answer its agent wrote, and under it Mench's numbers as Mench read them, drawn as bars. The
// chart is a table, so it shows in every mail reader with no picture to load, and the plain text says the same in lines. rows: [{
// name, now, before, growth }] (growth in percent, or null when there was nothing before). why: the line that says why the reader
// got it and how to stop it.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = n => Number(n || 0).toLocaleString('en-US');
const pct = g => g === null || g === undefined || !Number.isFinite(Number(g)) ? 'n/a' : (g > 0 ? '+' : '') + (Math.abs(g) >= 10 ? Number(g).toFixed(0) : Number(g).toFixed(1)) + '%';
function report({ site, title, words, rows, since, link, why }) {
  const line = t => String(t || '').replace(/[\r\n\t]+/g, ' ').trim(), where = line(site) || Sx('SayMench', "{Mench}"), subject = line(title).slice(0, 180) || Sx('SayALoopRan7vz7', "{}: {a loop} ran", where);
  const list = Array.isArray(rows) ? rows.filter(r => r && r.name) : [], top = Math.max(1, ...list.map(r => Math.abs(Number(r.growth) || 0)));
  const text = [String(words || '').trim(),
    list.length ? [(since || Sx('SayMenchNowAndSevenDaysAgo8umr', "{Mench}, now and seven days ago")) + ':', ...list.map(r => Sx('SayNowBefore02fn', "{}: {} now, {} before, {}", r.name, num(r.now), num(r.before), pct(r.growth)))].join('\n') : '',
    link ? Sx('SayOpenItOn9uzk', "Open it on {}", where) + ': ' + link : '', line(why)].filter(Boolean).join('\n\n');
  const bar = r => { const g = Number(r.growth) || 0, w = Math.max(2, Math.round(Math.abs(g) / top * 100));
    return '<tr><td style="padding:6px 10px 6px 0;font:600 14px Arial,sans-serif;white-space:nowrap">' + esc(r.name) + '</td>'
      + '<td style="padding:6px 0;width:60%"><table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr><td width="' + w + '%" style="background:' + (g < 0 ? colors.of('red') : colors.of('blue')) + ';height:18px;border-radius:3px;font-size:0;line-height:0">&nbsp;</td><td style="font-size:0;line-height:0">&nbsp;</td></tr></table></td>'
      + '<td style="padding:6px 0 6px 10px;font:600 14px Arial,sans-serif;white-space:nowrap;text-align:right">' + esc(pct(r.growth)) + '</td>'
      + '<td style="padding:6px 0 6px 14px;font:13px Arial,sans-serif;color:' + colors.of('muted') + ';white-space:nowrap;text-align:right">' + esc(num(r.now)) + ' <span style="color:' + colors.of('muted') + '">' + esc(Sx('SayFrom372w', "from {}", num(r.before))) + '</span></td></tr>'; };
  const html = '<div style="max-width:640px;margin:0 auto;font:15px/1.5 Arial,sans-serif;color:' + colors.of('ink') + '">'
    + '<h1 style="font:700 20px Arial,sans-serif;margin:0 0 12px">' + esc(subject) + '</h1>'
    + String(words || '').trim().split(/\n{2,}/).filter(Boolean).map(p => '<p style="margin:0 0 12px">' + esc(p).replace(/\n/g, '<br>') + '</p>').join('')
    + (list.length ? '<h2 style="font:700 15px Arial,sans-serif;margin:18px 0 6px">' + esc(since || Sx('SayMenchNowAndSevenDaysAgo8umr', "{Mench}, now and seven days ago")) + '</h2><table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse">' + list.map(bar).join('') + '</table>' : '')
    + (link ? '<p style="margin:18px 0 0"><a href="' + esc(link) + '" style="color:' + colors.of('blue') + '">' + esc(Sx('SayOpenItOn9uzk', "Open it on {}", where)) + '</a></p>' : '')
    + (why ? '<p style="margin:18px 0 0;font-size:12px;color:' + colors.of('muted') + '">' + esc(line(why)) + '</p>' : '') + '</div>';
  return { subject, text, html };
}

// An intent sent to a list (apps/7817951.js): its words as they read, an address in them a link, its photos, and the
// intents it leads on to. photos: [url]. on: [{ title, link }]. link: where it stands, or '' to name no place. why, address: who sent it to whom, and where they are, at the foot
const linked = t => esc(t).replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"]/g, u => '<a href="' + u + '" style="color:' + colors.of('blue') + '">' + u + '</a>');
function letter({ site, title, words, photos = [], on = [], link, why, address }) {
  const line = t => String(t || '').replace(/[\r\n\t]+/g, ' ').trim(), open = Sx('SayOpenItOn9uzk', "Open it on {}", line(site) || 'Mench'), foot = [line(why), line(address)].filter(Boolean);
  const text = [String(words || '').trim(), on.map(x => line(x.title) + ': ' + x.link).join('\n'), link ? open + ': ' + link : '', foot.join('\n')].filter(Boolean).join('\n\n');
  const html = '<div style="max-width:640px;margin:0 auto;font:16px/1.55 Arial,sans-serif;color:' + colors.of('ink') + '"><h1 style="font:700 24px/1.25 Arial,sans-serif;margin:0 0 16px">' + esc(line(title)) + '</h1>'
    + String(words || '').trim().split(/\n{2,}/).filter(Boolean).map(p => '<p style="margin:0 0 14px">' + linked(p).replace(/\n/g, '<br>') + '</p>').join('')
    + photos.map(u => '<p style="margin:0 0 14px"><img src="' + esc(u) + '" alt="" width="640" style="display:block;width:100%;max-width:640px;height:auto;border:0;border-radius:12px"></p>').join('')
    + on.map(x => '<p style="margin:0 0 10px"><a href="' + esc(x.link) + '" style="color:' + colors.of('blue') + ';font-weight:700">' + esc(line(x.title)) + '</a></p>').join('')
    + (link ? '<p style="margin:20px 0 0"><a href="' + esc(link) + '" style="color:' + colors.of('blue') + '">' + esc(open) + '</a></p>' : '')
    + foot.map(x => '<p style="margin:18px 0 0;font-size:12px;color:' + colors.of('muted') + '">' + esc(x) + '</p>').join('') + '</div>';
  return { subject: line(title).slice(0, 180), text, html };
}

// A handle in an email leads to its entity, as on every page (page/handles.js). names(text): those it says, in lower case. leads: the same email with each that an entity goes by today (`known`) made a link. A plain
// text that names one goes out in a written form as well, and one that names nobody as the plain text it is. What stands in an address (ana@example.com, https://…/@Ana) is no handle
const HANDLE = /(^|[^A-Za-z0-9_@#/.:=&?%+-]|(?:^|\s)[+\-!?:;.,|=_~^*])@([A-Za-z0-9]{1,55})(?![A-Za-z0-9_]|[.@][A-Za-z0-9])/g;
const names = t => [...new Set([...String(t || '').matchAll(HANDLE)].map(m => m[2].toLowerCase()))].slice(0, 100);
/** @param {{ text: string, html?: string }} m @param {Set<string>} known @param {string} origin the address of the site */
function leads({ text, html = '' }, known, origin) {
  if (!known.size) return { text, html };
  const written = html || '<div style="max-width:640px;margin:0 auto;font:15px/1.5 Arial,sans-serif;color:' + colors.of('ink') + '">' + String(text).trim().split(/\n{2,}/).map(p => '<p style="margin:0 0 12px">' + linked(p).replace(/\n/g, '<br>') + '</p>').join('') + '</div>';
  return { text, html: written.replace(/<a\b[^>]*>[\s\S]*?<\/a>|<[^>]+>|[^<]+/g, part => (part[0] === '<' ? part : part.replace(HANDLE, (all, before, h) => (known.has(h.toLowerCase()) ? before + '<a href="' + esc(origin + '/@' + h) + '" style="color:' + colors.of('blue') + '">@' + h + '</a>' : all)))) };
}

module.exports = { sender, send, written, refused, notice, report, letter, stoppable, names, leads, pct };
