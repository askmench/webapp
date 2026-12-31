// @ts-check
// App 14565 on mench.com: Home (@Home). The two links under the left menu of Mench's own home page: the privacy policy and the terms. What Mench is, in full: https://mench.com/about
'use strict';
/* They stand in the page as it is sent, so whoever runs none of its code finds them too, such as a program that looks whether a home page leads to its policy. Each is an intent, found by the
   hashtag it was born with, and goes by the title and the address it has today. One that is not there, or not open to everyone, is left out. The styles show them on the home page alone (.law). */
const mench = require('../interactions'), born = require('../born'), { made } = require('../memory');
const LAW = ['PrivacyPolicy', 'TermsofService'];
/** @param {{ q: Mench.Query, title: string, open: string, limits: any, esc: (s: any) => string }} with$ title, open: how a question says an intent's title, and that everyone may read it */
module.exports = ({ q, title, open, limits, esc }) => {
  const both = () => made('the two links of the law under the home page', async () => {
    const at = await born.intentsOf(q, LAW), ids = LAW.map(t => Number(at.get(t.toLowerCase())) || 0).filter(Boolean);
    const held = ids.length ? await mench.intents(q, { id: ids, if: open, given: { limits } }, `p.id, p.hashtag, ${title} AS title`) : [];
    const two = ids.map(id => held.find((/** @type {any} */ p) => Number(p.id) === id)).filter(Boolean);
    return { all: ids.length === LAW.length, html: two.length ? '<p class="law">' + two.map(p => '<a href="/' + esc(p.hashtag) + '">' + esc(p.title || '#' + p.hashtag) + '</a>').join('') + '</p>' : '' };
  }, { of: x => (x.all ? [] : null) });      // (one that is not there yet may be any intent that is written)
  /** the two links, as HTML; '' on every other site @param {{ home?: boolean }} site */
  const law = async site => (site.home ? (await both()).html : '');
  return { law };
};
