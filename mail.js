// Who an email is from. Each site says so itself, on the ledger: the value of the link that places the site under
// @EmailUs is its address (such as "support@" and its own domain). A message sent on a site's behalf goes out from that address, under
// the site's name. Amazon SES sends only from addresses it has verified, so when it refuses a site's address the message
// goes out from the default instead (the home site's own address on the ledger, or EMAIL_FROM), and that site's address
// is not tried again for an hour. Verify an address in SES and it is used from the next message on: nothing to configure.
'use strict';
const Sx = require('./say');                                  // what the server says in its own words: each text a user on the ledger

const ADDRESS = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const refused = new Map();                                   // address -> when SES last said it is not verified

// listed: the users under @EmailUs with the value of each link, as [{ id, value }]. home: the id of the site whose address is the default.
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
    if (!/not verified|MessageRejected/i.test(said)) throw e;
    const own = said.toLowerCase().includes(from.address);
    if (own) refused.set(from.address, now);
    return { id: await deliver(written(from.name, from.standard)), from: from.standard, refused: own ? from.address : '' };
  }
}

// The email a member gets when another member writes to them directly: the message as it was written, where to answer it,
// and how to stop hearing from that member. by: { handle, name }. origin: the site's address, such as https://mench.com.
function notice({ site, by, words, files, origin, messages }) {
  const line = t => String(t || '').replace(/[\r\n\t]+/g, ' ').trim(), handle = line(by.handle), name = line(by.name).slice(0, 80), who = name && name.toLowerCase() !== handle.toLowerCase() ? name + ' (@' + handle + ')' : '@' + handle;
  const n = Number(files) || 0, sent = String(words || '').trim(), where = line(site) || 'Mench';
  const body = [Sx('SaySentYouAMessageOn32s7', "{} sent you a message on {}:", who, where), sent, n === 1 ? Sx('Say1PhotoOrVideoOpenTheChatToSeeIt885m', "[1 photo or video: open the chat to see it]") : n ? Sx('SayPhotosOrVideosOpenTheChatToSeeThem6cl3', "[{} photos or videos: open the chat to see them]", n) : '',
    Sx('SayReplyHere3s1v', "Reply here: {}", origin + messages + '/' + encodeURIComponent(handle)),
    Sx('SayYouGetThisEmailBecauseAMemberWroteToYouOnToS554o', "You get this email because a member wrote to you on {}. To stop messages from @{}, mute them on their profile: {}", where, handle, origin + '/@' + encodeURIComponent(handle))];
  return { subject: Sx('SaySentYouAMessageOn1lvo', "{} sent you a message on {}", who, where).slice(0, 200), text: body.filter(Boolean).join('\n\n') };
}

module.exports = { sender, send, written, refused, notice };
