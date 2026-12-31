// @ts-check
// App 9347229 on mench.com: Genie Law (@GenieLaw). Many intents of the law at once, from a list.
// What Mench is, in full: https://mench.com/about
'use strict';
/* The law of a place is some dozens of intents, each naming the ones it leads to. Whoever runs Mench brings them in here, from a page of the site they are signed in on, in an order in which nothing is named before it is
   written. The list stays with them: nothing here says where it is, and nothing runs by itself.

     { intents: [{ h, text }] }     h: the hashtag it is to have; text: its words, as in the New window

   The site itself writes them, not whoever brings them. An intent that says the same already is left as it is, so a list that broke off is sent again. One the site wrote before that says something else now is written anew,
   and one that somebody changed by hand since is left alone, and said so. An intent that names what is not on Mench is not written. */
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const mench = require('../interactions'), together = require('../together'), Mench = require('../engine/mench.js'), { refused, may } = require('../rights'), { MENTION } = require('../ids');
const N = Number, low = v => String(v || '').toLowerCase(), AT_ONCE = 100;

/** @param {any} at */
module.exports = ({ q, pool, pub, born, changed = () => {}, log = () => {} }) => async function many(site, me, body = {}) {
  if (!me || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInFirst', "Sign in first")); if (!may(me, 'MayChangeIntents')) throw new pub.Refuse(refused());
  const asked = (Array.isArray(body.intents) ? body.intents : []).filter(x => x && typeof x === 'object').map(x => ({ h: String(x.h || '').replace(/^#/, ''), text: String(x.text || '').trim() })), left = [], done = { made: 0, changed: 0, there: 0 };
  if (asked.length > AT_ONCE) throw new pub.Say(Sx('SayAtOnceAtMost9sel', "{} at once at most", AT_ONCE)); const law = N((await born.idsOf(q, ['GenieLaw'])).genielaw), self = { id: site.id, handle: site.handle, admin: true };
  await together(pool, async run => {
    for (const x of asked) {
      if (!/^[A-Za-z0-9]{1,55}$/.test(x.h) || !x.text) { left.push([x.h, 'form']); continue; }
      const parsed = await pub.parse(run, x.text), none = parsed.refs.filter(r => r.creates || !r.node).map(r => r.sign + r.name); if (none.length || /(^|\n)@[A-Za-z]/.test(parsed.lines.filter(l => !l.segs.some(s => s.ref)).map(l => l.raw).join('\n'))) { left.push([x.h, 'names', none]); continue; }
      const [p] = await mench.intents(run, { with: { c: 'version' }, named: x.h, given: { mention: MENTION, law } }, `p.id, p.body, p.entity_creator AS creator, c.entity_creator AS hand, EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_type = :mention AND l.entity_in = :law) AS its`);
      if (!p) { await pub.writeOne(run, { site, me: self, text: x.text, hashtag: x.h, language: 'en', trusted: true }); done.made++; continue; }
      if (!p.its || N(p.creator) !== N(site.id)) { left.push([x.h, 'taken']); continue; } if (String(p.body) === Mench.canonical(parsed, s => s.node.id)) { done.there++; continue; }
      if (N(p.hand) !== N(site.id)) { left.push([x.h, 'hand']); continue; } await pub.writeOne(run, { site, me: self, text: x.text, hashtag: x.h, edit: N(p.id), language: 'en', trusted: true }); done.changed++;
    }
  });
  if (done.made || done.changed) { log('[law] ' + done.made + ' intents of the law were written and ' + done.changed + ' written anew, brought by member ' + me.id); changed(); } return { ok: true, ...done, left };
};
