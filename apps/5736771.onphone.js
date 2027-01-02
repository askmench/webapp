// App 5736771 on mench.com: Intent (@Intent): any intent, as a page of a phone app (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* What it says, whole, with its photos and films; where it leads to, each a press further; and what answers it. One that leads on can be gone through step by step (44172.onphone.js). Whoever may not read it is told so, as on the site. What
   somebody else wrote is reported from here (5736774.onphone.js). */
const Sx = require('../say');
const { address, ENTITY, SLIDE } = require('./3901682.pages');
const { REPORT_INTENT } = require('../ids');

module.exports = async c => {
  const tag = String(c.a.intent || '').replace(/^#/, ''), r = await c.read('intent/' + tag, { links: 'NextIntents', before: c.a.before }), p = r && r.moved ? await c.read('intent/' + String(r.moved).replace(/^#/, '')) : r, no = c.not(p); if (no) return no; if (!p.hashtag) return { no: Sx('SayNotFound', "Not found") };
  const others = c.me && !p.mine; if (others && c.a.report) return require('./5736774.onphone').report(c, { intent: p.hashtag });
  const [own] = await c.cards([p]), list = p.list || {}, answers = (list.rows || []).filter(x => x.hashtag && !(p.nexts || []).some(n => n.hashtag === x.hashtag)), line = x => ({ title: x.title || '#' + x.hashtag, at: c.here({ intent: x.hashtag }) });
  return { title: p.title || '#' + p.hashtag, next: list.more ? c.here({ intent: p.hashtag, before: list.more }) : undefined, rows: c.a.before ? answers.map(line) : [{ ...own, at: p.author && p.author.handle ? address(ENTITY, { entity: p.author.handle }) : undefined, whole: true },
    ...(p.starts || (p.nexts || []).length ? [{ does: { name: Sx('SayStart', "Start"), at: address(SLIDE, { walk: p.hashtag }), main: true } }] : []), { does: { name: Sx('SayOpenOnTheWebsite', "Open on the website"), at: 'web/' + p.hashtag } },
    ...(others ? [{ does: { name: (await c.called(REPORT_INTENT)).name, at: c.here({ intent: p.hashtag, report: 1 }) } }] : []),
    ...((p.nexts || []).length ? [{ head: (await c.called('NextIntents')).name, n: p.nexts.length }, ...p.nexts.map(line)] : []), ...(answers.length ? [{ head: Sx('SayReplies', "Replies"), n: answers.length }, ...answers.map(line)] : [])] };
};
module.exports.anybody = module.exports;
