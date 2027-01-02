// App 7756197 on mench.com: Yes or No (@YesOrNo), as a page of a phone app (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* What waits for the yes or the no of whoever opens it: what is asked, by whom and under what, the oldest first; and under it what they said last, which can be changed. On a phone a yes is the link it is on Mench (3901682.phone.js), with
   their words as its value, so it waits there without a signal as anything else does. A task that asks the same of each of its steps is answered on its own page, and is not here. */
const crypto = require('crypto');
const Sx = require('../say');
const mench = require('../interactions');
const { address, INTENT } = require('./3901682.pages');
const N = Number;

module.exports = async c => {
  const all = await c.more.questions(c.me), open = all.filter(x => !x.say).reverse(), said = all.filter(x => x.say);
  const line = x => ({ yesno: { of: x.id, under: x.of || undefined, said: x.say || undefined, words: x.words || undefined }, title: x.title, about: [x.who, x.above, c.ago(x.time)].filter(Boolean).join(' · '), more: x.text || undefined, at: address(INTENT, { intent: x.tag }) });
  return { title: (await c.called('YesOrNo')).name, rows: [...(open.length ? open.map(line) : [{ words: Sx('SayNothingWaitsForYourYesOrNo', "Nothing waits for your yes or no"), quiet: true }]), ...(said.length ? [{ head: Sx('SayDecided', "Decided"), n: said.length }, ...said.map(line)] : [])] };
};
/** What this page asks of Mench (`more` of 3901682.pages.js). asked(me): 7756197.js.  titled(rows): intents by their titles.  since(): how long what was decided stays on it, in milliseconds
    @param {any} at */
module.exports.asks = ({ q, asked, titled, since }) => {
  const late = async me => { const from = Date.now() - since(); return (await asked(me)).filter(x => !x.say || Date.parse(x.time) > from); };
  return {
    async questions(me) {
      const all = await late(me), by = [...new Set(all.map(x => x.by))], up = [...new Set(all.map(x => x.of).filter(Boolean))];
      const [who, above] = await Promise.all([by.length ? mench.entities(q, { id: by }, `id, coalesce(nullif(name, ''), handle) AS name`) : [], up.length ? titled(up) : []]), name = new Map(who.map(u => [N(u.id), u.name])), title = new Map(above.map(p => [N(p.id), p.title]));
      return all.map(x => ({ ...x, who: x.by === N(me.id) ? '' : name.get(x.by) || '', above: title.get(x.of) || '' }));
    },
    /** whether there is any, how many wait, and a mark of how they stand @param {any} me */
    async unsaid(me) { const all = await late(me); return all.length ? { n: all.filter(x => !x.say).length, mark: crypto.createHash('sha1').update(all.map(x => [x.id, x.say, x.words].join(':')).join()).digest('base64url').slice(0, 8) } : null; } };
};
