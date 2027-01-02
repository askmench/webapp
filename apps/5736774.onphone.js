// App 5736774 on mench.com: Entity (@Profile): anybody and anything, as a page of a phone app (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* What it is called and says of itself, and what its page lists, a tab for each: the intents it wrote, those that name it, and the entities that stand under it or that it stands under.
   Whoever is signed in follows it, blocks it and reports it here, each the link it is on the site (apps/3453406.js). The App Store and Google Play want the last two of every app that shows what anybody may write. */
const Sx = require('../say');
const { FOLLOW, BLOCK, REPORT_INTENT } = require('../ids');
/** Where something is reported, in words of theirs: it goes to those who moderate, as on the site @param {any} c @param {{ intent?: string, entity?: string }} of */
const report = async (c, of) => {
  const what = of.entity ? '@' + of.entity : '#' + of.intent, { name } = await c.called(REPORT_INTENT);
  return { title: name, about: what, rows: [{ words: Sx('SayThisGoesToTheModeratorsOfAsAnIntentOfYoursTh7mxo', "This goes to the moderators of {}, as {an intent} of yours that only they and you can open.", c.site.name), quiet: true }, { asks: 'reason', kind: 'words', title: Sx('SayWhatIsWrongWith0umy', "What is wrong with {}", what) }], does: [{ name, to: 'report', with: of, main: true, then: 'back' }] };
};
/** How whoever is signed in stands to an entity: whether they follow it, and whether one of the two blocked the other. Nothing for themselves @param {any} c @param {any} u */
const relOf = (c, u) => (c.me && !u.own && u.social && u.social.rel) || null;
/** What its reader can do with somebody or something: nothing with themselves @param {any} c @param {any} u @param {string} at where it is reported */
const acts = async (c, u, at) => {
  const r = relOf(c, u); if (!r) return []; const say = (/** @type {number} */ id) => c.called(id).then((/** @type {any} */ x) => x.name), act = (/** @type {string} */ verb, /** @type {boolean} */ on) => ({ to: 'act', with: { verb, entity: u.handle, on } });
  return [...(r.block || r.blockedBy ? [] : [{ does: r.follow ? { name: Sx('SayFollowing', "Following"), ...act('follow', false), sure: Sx('SayStopFollowing5981', "Stop following {}?", '@' + u.handle) } : { name: await say(FOLLOW), ...act('follow', true), main: true } }]),
    { does: r.block ? { name: Sx('SayUnblock', "Unblock"), ...act('block', false) } : { name: await say(BLOCK), ...act('block', true), tone: 'red', sure: Sx('SayBlockNeitherOfYouSeesOrReachesTheOtherAfterT8yyl', "Block {}? Neither of you sees or reaches the other after that.", '@' + u.handle) } }, { does: { name: await say(REPORT_INTENT), at } }];
};

module.exports = async c => {
  const h = String(c.a.entity || '').replace(/^@/, ''), r = await c.read('entity/' + h, { tab: c.a.tab, before: c.a.before }), u = r && r.moved ? await c.read('entity/' + String(r.moved).replace(/^@/, ''), { tab: c.a.tab }) : r, no = c.not(u); if (no) return no; if (!u.handle) return { no: Sx('SayNotFound', "Not found") };
  if (c.a.report && relOf(c, u)) return report(c, { entity: u.handle });
  const here = on => c.here({ entity: u.handle, ...on }), rows = (u.rows || []).filter(x => x.handle || x.hashtag).map(x => (x.hashtag ? { title: x.title || '#' + x.hashtag, about: x.by && x.by.name || undefined, at: c.to(5736771, { intent: x.hashtag }) } : { title: x.name || '@' + x.handle, about: '@' + x.handle, cover: x.cover || undefined, at: c.here({ entity: x.handle }) }));
  return { title: u.name || '@' + u.handle, photo: /^(https:\/)?\//.test(u.cover || '') ? u.cover : undefined, about: '@' + u.handle, tabs: (u.tabs || []).filter(t => t.count).map(t => ({ name: t.name, n: undefined, at: here({ tab: t.key }), on: t.key === u.tab || undefined })), next: u.more ? here({ tab: u.tab, before: u.more }) : undefined,
    rows: [...(c.a.before || !String(u.bio || '').trim() ? [] : [{ words: c.plain(u.bio) }]), ...(c.a.before ? [] : await acts(c, u, here({ report: 1 }))), ...await c.cards(u.intents || []), ...rows].filter(x => x.words !== '') };
};
module.exports.anybody = module.exports;
module.exports.report = report;
