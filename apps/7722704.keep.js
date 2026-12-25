// App 7722704 on mench.com: Mench for Chrome, save from the browser. What Mench is, in full: https://mench.com/about
'use strict';
/* The extension opens the site at /#keep= with a page's address, its title, what was selected and its description; the page asks here for the
   intent that would keep it, and opens the writing window with that intent. Nothing is written here, the address is never asked, and nothing is read
   from it: what is kept is what the browser showed.

   The intent: the words selected, or the page's title and what it says of itself; the page's address on a line of its own, as where it is from; its
   writer, whom it is about until they name another entity; and a line that keeps it to them until they choose otherwise in the writing window.
   No sign in what a page says references anything. */
const MOST = require('../numbers')({ words: 'CharactersKeptOfASelection', title: 'CharactersInTheTitleOfAKeptPage', description: 'CharactersInTheDescriptionOfAKeptPage',
  address: 'CharactersInAKeptAddress', titled: 'SelectionsThatGetATitle' }), WJ = '\u2060';      // characters; `titled`: a selection longer than this stands under the page's title
const clean = t => String(t === null || t === undefined ? '' : t).replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]|\u0000|\u2060/g, '').replace(/\r\n?/g, '\n');
const inert = t => clean(t).replace(/([@#;:=+!?|~^*_.,-])(?=[@#])/g, '$1' + WJ).replace(/([@#])(?=\S)/g, '$1' + WJ);
// a web address as a line of an intent: http or https, without what follows a #, without a name and a password, and with no sign an intent would read
function addressOf(raw) {
  try {
    const u = new URL(String(raw || '').trim()); if (!/^https?:$/.test(u.protocol)) return '';
    u.hash = ''; u.username = ''; u.password = ''; const out = u.toString().replace(/@/g, '%40').replace(/#/g, '%23').replace(/\s/g, '%20');
    return out.length <= MOST.address ? out : '';
  } catch (e) { return ''; }
}
/** The intent that would keep a page or a selection: { text, cut }, or null where there is nothing to keep. `me`: its writer's handle */
function keepText({ url, title, text, description, me }) {
  const address = addressOf(url), line = (t, n) => inert(clean(t).replace(/\s+/g, ' ').trim().slice(0, n)), head = line(title, MOST.title), about = line(description, MOST.description);
  const picked = clean(text).split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim(); if (!address || (!picked && !head)) return null;
  const cut = picked.length > MOST.words, words = inert(cut ? picked.slice(0, MOST.words).replace(/\s+\S*$/, '') + ' …' : picked);
  const body = !picked ? [head, about].filter(Boolean).join('\n') : [picked.length > MOST.titled ? head : '', words].filter(Boolean).join('\n\n');
  return { text: [body, address, '@' + me, ';@' + me].join('\n'), cut };
}
module.exports = { MOST, keepText, addressOf, inert };
