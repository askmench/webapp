// @ts-check
// App 44403 on mench.com: New (@New, born @NewIdea). A member's first tree. What Mench is, in full: https://mench.com/about
'use strict';
/* Whoever wants to write a tree and has never done it says it in the words of a form (apps/44403.forms.js): what it asks, two answers to that, what whoever gives each of them reads next, and who may read it. It is written as they
   could have typed it: an intent for each answer, its first line the answer and under it what comes next, and an intent that asks, leads on to both and is where a walk starts. So the tree is there at once, to be gone through, changed
   and gone on with like any other. Where only they may read it, that holds for all three. It is a form as well, one that stands in Forms and whose answers are read in a sheet, where they were given to make one (@MayMakeForms, rights.js):
   anybody else's is a tree all the same, and is walked through from its first step. */
const mench = require('../interactions'), { START, SINGLE } = require('../ids');
const Sx = require('../say');
const { holds } = require('../rights');
const LONGEST = 5000, line = (/** @type {any} */ v) => String(v || '').replace(/\s+/g, ' ').trim(), words = (/** @type {any} */ v) => String(v || '').replace(/\r\n?/g, '\n').trim().slice(0, LONGEST);

/**
 * write     an intent in the name of its writer, as New writes one, with all that follows (writeIntent in server.js)
 * one       an intent written in the same change: (run, { site, me, text }) => { hashtag }
 * @param {{ q: Mench.Query, write: (site: any, me: any, body: any, how: any) => Promise<any>, one: (run: any, what: any) => Promise<{ hashtag: string }>, Say: any }} at
 */
module.exports = ({ q, write, one, Say }) => async function first(site, me, body) {
  const asks = line(body.asks), ways = [body.one || {}, body.two || {}].map(w => ({ says: line(w.says), next: words(w.next) }));
  if (!asks || ways.some(w => !w.says)) throw new Say(Sx('SayATreeBeginsWithAQuestionAndTwoAnswersToIt', "A tree begins with a question and two answers to it"));
  if (ways[0].says.toLowerCase() === ways[1].says.toLowerCase()) throw new Say(Sx('SayTwoOfTheOptionsSayTheSameThing', "Two of the options say the same thing"));
  const of = Object.fromEntries((await mench.entities(q, { id: [START, SINGLE] }, 'id, handle')).map(u => [u.id, u.handle])), mine = String(body.who) === '1' ? '\n;@' + me.handle : '', kept = (/** @type {string} */ text) => text + (mine && '\n' + mine);
  const form = await holds(me, 'MayMakeForms');
  const all = [asks, ...ways.flatMap(w => [w.says, w.next])].join('\n') + mine;      // (all that they typed, for what is asked of any intent before it is written)
  return write(site, me, { text: all, public: !mine }, { first: async (/** @type {any} */ run) => {
    const tags = []; for (const w of ways) tags.push((await one(run, { site, me, text: kept(w.says + (w.next ? '\n' + w.next : '')) })).hashtag);
    return kept(asks + '\n\n' + (form ? '@' + of[START] + '\n' : '') + '@' + of[SINGLE] + '\n\n' + tags.map(t => '#' + t).join('\n'));
  } });
};
