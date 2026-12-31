// App 7994493 on mench.com: Lob (@Lob), which prints a letter and mails it. What Mench is, in full: https://mench.com/about
//
// How Lob is asked is not here. An intent on Mench says it, #MailALetterOnPaper: its address, how a key is sent, the letters there are (apps/3900164.said.js). This file stands on what that makes (`on`) and
// holds the one thing a list does not say:
//
//   What is sent   a letter, once its member read it whole and said yes: POST /v1/letters { to, from, file, color, use_type, address_placement, description }. Lob prints and mails it within days, and charges the
//                  account the key is of. A key that begins with test_ prints and mails nothing: the proposal says which of the two it is
//   How it looks   the words alone, on a white page. Lob prints both addresses at the head of the first page, where the envelope has its windows, so the words begin below them
//   From where     Lob mails from the United States. A letter to another country has to come from an address there (help.lob.com, International mail)
//   Not sent twice a request that got no answer may have been taken all the same: it is not asked again (send, apps/3900164.said.js), and its member is told to look
//
// Read from Lob's own description (docs.lob.com), December 2026: an address takes { name, address_line1, address_line2, address_city, address_state, address_zip, address_country }, a name of 40 letters and a street of 64
// at the most; `file` is a page of HTML; `use_type` is marketing or operational; the answer holds { id, expected_delivery_date, … }
'use strict';
const Sx = require('../say');
const { PmsError } = require('./43017');
const MOST = require('../numbers')({ words: 'CharactersInALetter' });      // so that the words stay on one sheet
const line = (v, most = 200) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most), refuse = say => { throw new PmsError(say, { kind: 'asked' }); };
const plain = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** The page Lob prints: the words, a paragraph for each empty line, below the two addresses it prints itself. Pure @param {string} words */
const page = words => '<html><head><meta charset="utf-8"><style>body{margin:0;font-family:Georgia,serif;font-size:11.5pt;line-height:1.5}div{padding:3.6in 1in .8in}p{margin:0 0 11pt}</style></head><body><div>'
  + words.split(/\n\s*\n/).map(p => '<p>' + plain(p.trim()).replace(/\n/g, '<br>') + '</p>').join('') + '</div></body></html>';
const COUNTRY = /^[A-Z]{2}$/, inUS = a => a.address_country === 'US';
/** An address as Lob takes it, or what it lacks @param {Record<string, any>} g @param {string} [of] what its fields begin with */
function addressOf(g, of = '') {
  const a = { name: line(g[of + 'name'], 40), address_line1: line(g[of + 'street'], 64), address_line2: line(g[of + 'unit'], 64), address_city: line(g[of + 'city'], 200), address_state: line(g[of + 'state'], 40), address_zip: line(g[of + 'zip'], 40), address_country: line(g[of + 'country'], 40).toUpperCase() || 'US' };
  if (!a.name || !a.address_line1 || !a.address_city || !COUNTRY.test(a.address_country) || (inUS(a) && (!/^[A-Za-z]{2}$/.test(a.address_state) || !/^\d{5}(-\d{4})?$/.test(a.address_zip)))) return null;
  return Object.fromEntries(Object.entries(a).filter(([, v]) => v));
}
const said = a => [a.name, a.address_line1, a.address_line2, [a.address_city, [a.address_state, a.address_zip].filter(Boolean).join(' '), inUS(a) ? '' : a.address_country].filter(Boolean).join(', ')].filter(Boolean);

/** What an AI model may do with it, beside what its description looks up. Its skill is named as this file is read, so that the server reads it with all the others as it starts */
const ACTS = require('../skills').actions([
  { key: 'send_letter', is: 'SendALetterOnceApproved', kind: 'PMSAccount', changes: true, takes: ['name', 'street', 'unit?', 'city', 'state?', 'zip?', 'country?', 'from_name', 'from_street', 'from_unit?', 'from_city', 'from_state?', 'from_zip?', 'from_country?', 'words', 'use?'],
    plan: async (client, g) => {
      const to = addressOf(g), from = addressOf(g, 'from_'), words = String(g.words ?? '').replace(/\r/g, '').trim();
      if (!to) refuse(Sx('SaySayWhomTheLetterGoesToTheirNameTheStreetTheC5g44', "Say whom the letter goes to: their name, the street, the city, and in the United States the state in two letters and the zip"));
      if (!from) refuse(Sx('SaySayWhoTheLetterIsFromYourNameTheStreetTheCit4rx7', "Say who the letter is from: your name, the street, the city, and in the United States the state in two letters and the zip"));
      if (!inUS(to) && !inUS(from)) refuse(Sx('SayLobMailsFromTheUnitedStatesALetterToAnotherC6zmq', "{Lob} mails from the United States: a letter to another country needs a sender's address there"));
      if (!words) refuse(Sx('SaySayWhatToWrite', "Say what to write")); if (words.length > MOST.words) refuse(Sx('SayALetterIsCharactersAtMost4oca', "A letter is {} characters at most", MOST.words));
      const use = String(g.use || '').toLowerCase() === 'operational' ? 'operational' : 'marketing', where = to.address_city;
      return { on: to.name, with: { to, from, words, use }, says: client.trial ? Sx('SayMailALetterWithATestKeyNothingIsPrintedOrMai938i', "Mail a letter with a test key: nothing is printed or mailed. It goes to: {}, {}", to.name, where) : Sx('SayMailALetterItGoesToLobPrintsItAndChargesYour9chk', "Mail a letter. It goes to: {}, {}. {Lob} prints it and charges your account there", to.name, where),
        shows: [{ path: said(to).join(', '), what: 'change', lines: [Sx('SayFrom34gk', "From: {}", said(from).join(', ')), '', ...words.split('\n')].map(x => ' ' + x) }] };
    },
    run: async (client, w) => {
      const r = await client.send('/letters', { description: line(w.to.name + ', ' + w.to.address_line1, 255), to: w.to, from: w.from, file: page(w.words), color: false, use_type: w.use, address_placement: 'top_first_page' }), day = /^\d{4}-\d{2}-\d{2}/.exec(String((r && r.expected_delivery_date) || ''));
      return { said: client.trial ? Sx('SayLobTookItWithATestKeySoNothingIsMailed76sn', "{Lob} took it with a test key, so nothing is mailed") : day ? Sx('SayLobPrintsItItShouldArriveBy75ep', "{Lob} prints it. It should arrive by {}", day[0]) : Sx('SayLobPrintsItAndMailsIt', "{Lob} prints it and mails it") };
    } }
]);

/** What Lob's description makes, with the letter @param {any} a the adapter it made (apps/3900164.said.js) */
function on(a) {
  // whether the key prints for real. It is told apart as the connection is opened, and stands nowhere else
  const open = at => ({ ...a.open(at), trial: /^test_/.test(String((at.creds || {}).pmsapikey || '')) });
  return { ...a, born: 'Lob', open, sends: { PMSAccount: true }, acts: [...(a.acts || []), ...ACTS] };
}
module.exports = { born: 'Lob', kinds: [{ born: 'PMSAccount' }], before: [], on, page, addressOf };
