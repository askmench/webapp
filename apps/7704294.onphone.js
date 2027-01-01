// App 7704294 on mench.com: Genie AI (@GenieAI), as pages of a phone app (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* The answers Genie AI wrote to guests that wait for somebody, each a press from its conversation, where it is sent, changed or set aside; and a talk with the agent the site chose to welcome people with, which looks things
   up and proposes what to do. What it proposes stands under its words until somebody says yes or no. */
const Sx = require('../say');
const { Messages } = require('../ids').WORDS;
const { address } = require('./3901682.pages'), flat = s => String(s || '').replace(/\s+/g, ' ').trim();
// the words of an intent without the lines that only name somebody or something
const said = text => String(text || '').split('\n').filter(l => !/^\s*[+\-!?:;.,|=_~^*]{0,2}[@#][A-Za-z0-9_.]+\s*$/.test(l)).join('\n').trim();

module.exports = async c => {
  const agent = await c.more.agent(c.site), names = new Map((await c.menu('GenieAITabs')).map(t => [t.key, t.name])), title = (await c.called('GenieAI')).name, talk = c.a.talk && agent, tabs = agent ? [{ name: names.get('waiting') || title, at: c.here({}), on: !talk || undefined }, { name: agent.name, at: c.here({ talk: 1 }), on: !!talk || undefined }] : undefined;
  if (talk) return chat(c, agent, tabs);
  const r = await c.read('genieai'), no = c.not(r, title); if (no) return { ...no, tabs }; const all = r.waiting || []; if (tabs) tabs[0].n = all.length || undefined;
  return { title, tabs, rows: all.length ? all.map(x => ({ title: x.title, about: [x.listing, x.want && x.want.name].filter(Boolean).join(' · ') || undefined, more: flat(x.reply) ? '🧞 ' + flat(x.reply) : flat(x.asked), when: c.ago(x.time), at: address(Messages, { thread: x.thread }) })) : [{ words: Sx('SayNothingWaitsForYou', "Nothing waits for you"), quiet: true }] };
};
async function chat(c, agent, tabs) {
  const r = await c.read('messages/@' + agent.handle, { before: c.a.before }), no = c.not(r, agent.name); if (no) return { ...no, tabs }; const items = r.items || [], last = items[items.length - 1], rows = [];
  for (const x of items) {
    const words = x.type === 'act' ? '' : said(x.text); if (words || (x.files || []).length) rows.push({ says: words, way: x.mine ? 'out' : 'in', who: x.mine ? undefined : x.by && x.by.name, when: c.ago(x.time) });
    for (const p of x.asked || []) { const open = p.can && (p.state === 'waiting' || p.stands === 'waiting'), with$ = { intent: x.id, n: p.n }; rows.push({ title: p.says, about: p.said || undefined, tone: open ? 'orange' : 'muted' }); if (open) rows.push({ does: { name: Sx('SayApprove', "Approve"), to: 'pms/act', with: { ...with$, approve: true }, main: true } }, { does: { name: Sx('SayDecline', "Decline"), to: 'pms/act', with: { ...with$, approve: false }, tone: 'red' } }); }
  }
  if (!rows.length && r.agent) { if (r.agent.about) rows.push({ words: r.agent.about, quiet: true }); for (const w of r.agent.asks || []) rows.push({ title: w, puts: w }); }
  return { title: agent.name, chat: true, tabs, rows, before: r.older ? c.here({ talk: 1, before: r.older }) : undefined, write: { who: agent.id, about: Sx('SayOnlyYouReadThis', "Only you read this") }, wait: last && last.mine ? 3 : undefined };
}
