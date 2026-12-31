// @ts-check
// App 14565 on mench.com: Home (@Home). The two links under the left menu of Mench's own home page: the privacy policy and the terms. What Mench is, in full: https://mench.com/about
'use strict';
/* They stand in the page as it is sent, so whoever runs none of its code finds them too, such as a program that looks whether a home page leads to its policy. Each is an intent, found by the
   hashtag it was born with, and goes by the title and the address it has today. One that is not there, or not open to everyone, is left out. The styles show them on the home page alone (.law). */
const mench = require('../interactions'), born = require('../born');
const LAW = ['PrivacyPolicy', 'TermsofService'], KEPT = 60000;
/** @param {{ q: Mench.Query, title: string, open: string, limits: any, esc: (s: any) => string, now?: () => number }} with$ title, open: how a question says an intent's title, and that everyone may read it */
module.exports = ({ q, title, open, limits, esc, now = Date.now }) => {
  let had = { at: -KEPT, html: '' };
  /** the two links, as HTML; '' on every other site @param {{ home?: boolean }} site */
  async function law(site) {
    if (!site.home) return '';
    if (now() - had.at < KEPT) return had.html;
    const at = await born.intentsOf(q, LAW), ids = LAW.map(t => Number(at.get(t.toLowerCase())) || 0).filter(Boolean);
    const held = ids.length ? await mench.intents(q, { id: ids, if: open, given: { limits } }, `p.id, p.hashtag, ${title} AS title`) : [];
    const two = ids.map(id => held.find((/** @type {any} */ p) => Number(p.id) === id)).filter(Boolean);
    had = { at: now(), html: two.length ? '<p class="law">' + two.map(p => '<a href="/' + esc(p.hashtag) + '">' + esc(p.title || '#' + p.hashtag) + '</a>').join('') + '</p>' : '' };
    return had.html;
  }
  return { law };
};
