// App 5709957 on mench.com: Channels (@Channels, born @ListingChannels). How a home gets on a channel, as Mench says it. What Mench is, in full: https://mench.com/about
'use strict';
/* An intent that references @HowAHomeGetsThere and a channel, each alone on a line, says what that channel asks of a home and what to press for it, such as #PublishAHomeOnVrbo. The window of what is missing on a channel, or not live there, leads to it.
   One that is kept from somebody is none here: whoever opens that window has to be able to read it */
const mench = require('../interactions'), born = require('../born'), { made } = require('../memory'), { MENTION } = require('../ids'), N = Number, BARE = { entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE };
/** `LIMITS`: the types of link that keep an intent to some. Gives { the number of a channel: the hashtag of its intent }, of two for one channel the newer */
module.exports = ({ q, LIMITS }) => () => made('how a home gets on each channel', async () => {
  const at = N(await born.idOf(q, 'HowAHomeGetsThere')) || 0; if (!at) return {};
  const all = new Map((await mench.links(q, { with: { p: 'intent_in' }, entity_in: at, ...BARE, if: 'NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type = ANY(:limits::bigint[]))', given: { limits: LIMITS } }, 'p.id, p.hashtag', 'p.id')).map(r => [N(r.id), r.hashtag]));
  return Object.fromEntries((all.size ? await mench.links(q, { intent_in: [...all.keys()], entity_in: { not: at }, ...BARE }, 'l.intent_in, l.entity_in', 'l.intent_in') : []).map(r => [N(r.entity_in), all.get(N(r.intent_in))]));
});
