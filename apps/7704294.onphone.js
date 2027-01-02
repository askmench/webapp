// App 7704294 on mench.com: Genie AI (@GenieAI), as pages of a phone app (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* The answers Genie AI wrote to guests that wait for somebody, each a press from its conversation, where it is sent, changed or set aside; and a talk with the agent the site chose to welcome people with (3541686.onphone.js),
   which looks things up and proposes what to do. */
const Sx = require('../say');
const { Messages } = require('../ids').WORDS;
const { address } = require('./3901682.pages'), { talk } = require('./3541686.onphone'), flat = s => String(s || '').replace(/\s+/g, ' ').trim();

module.exports = async c => {
  const agent = await c.more.agent(c.site, c.me), names = new Map((await c.menu('GenieAITabs')).map(t => [t.key, t.name])), title = (await c.called('GenieAI')).name, on = c.a.talk && agent, tabs = agent ? [{ name: names.get('waiting') || title, at: c.here({}), on: !on || undefined }, { name: agent.name, at: c.here({ talk: 1 }), on: !!on || undefined }] : undefined;
  if (on) return talk(c, { handle: agent.handle, title: agent.name, tabs });
  const r = await c.read('genieai'), no = c.not(r, title); if (no) return { ...no, tabs }; const all = r.waiting || []; if (tabs) tabs[0].n = all.length || undefined;
  return { title, tabs, rows: all.length ? all.map(x => ({ title: x.title, about: [x.listing, x.want && x.want.name].filter(Boolean).join(' · ') || undefined, more: flat(x.reply) ? '🧞 ' + flat(x.reply) : flat(x.asked), when: c.ago(x.time), at: address(Messages, { thread: x.thread }) })) : [{ words: Sx('SayNothingWaitsForYou', "Nothing waits for you"), quiet: true }] };
};
