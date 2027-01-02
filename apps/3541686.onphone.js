// App 3541686 on mench.com: Messages (@Messages): what guests write, as pages of a phone app (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* The chats with people and the groups of projects are drawn by a phone itself, out of the messages it holds (3901682.phone.js). The conversations with guests are pages: the list of them, by how they stand, and one of them
   with what was said and what happened, the home and the stay it is about, and where Genie AI wrote an answer that waits for somebody, that answer to be sent, changed or set aside.

   So are the chats with AI models and agents (`with`, and `ai` for the list of them). One that was opened from a task, a home or a booking names it (`about`) in every word somebody writes there, and so it is part of what whoever answers is told
   (#MakeEveryEntityAndIntentAContext). What an agent proposes stands under its words until somebody says yes or no. Before the first word goes to an AI model it is said where that goes, and somebody agrees to it once (@AgreedToAskAIInAnApp), as Apple asks of every app.

   An answer is written on the phone as what it is, an intent that answers the first one of the conversation, so it waits there without a signal as anything else does, and goes out through whatever brought the conversation in
   (`answer`, 3901682.phone.js). Done and pending are said the same way, and each line of the list says the number of that intent, so a phone takes the line out as somebody presses it: a mention of @PMSConversationDone by that first intent, or its being taken back. */
const Sx = require('../say');
const mench = require('../interactions');
const { address, words: reads } = require('./3901682.pages');
const TABS = ['pending', 'done', 'snoozed'], flat = s => String(s || '').replace(/\s+/g, ' ').trim();

module.exports = async c => (c.a.thread ? one(c) : c.a.with ? talk(c, { handle: c.a.with }) : c.a.ai ? robots(c) : list(c));
/** the chats with AI models and agents, the last first: the agent that welcomes on this site stands over them */
async function robots(c) {
  const [all, agent, is] = await Promise.all([c.more.robots(c.me), c.more.agent(c.site, c.me), c.called('MessagesWithAI')]), at = h => c.here({ with: h }), own = agent && all.find(x => x.handle === agent.handle), rest = all.filter(x => x !== own);
  const row = x => ({ title: x.name, cover: x.cover || undefined, more: flat(x.says) || undefined, when: c.ago(x.time), fresh: x.fresh || undefined, at: at(x.handle) });
  return { title: is.name, rows: [...(agent ? [own ? row(own) : { title: agent.name, cover: agent.cover || undefined, more: flat(agent.about) || undefined, at: at(agent.handle) }] : []), ...rest.map(row)].concat(agent || rest.length ? [] : [{ words: Sx('SayNothingHere', "Nothing here"), quiet: true }]) };
}
/** One of them: what was said, what was proposed, and the box. `title`, `tabs`: where it is a part of another page @param {any} c @param {{ handle: string, title?: string, tabs?: any[] }} who */
async function talk(c, { handle, title, tabs }) {
  const h = String(handle).replace(/^@/, ''), [r, who, thing] = await Promise.all([c.read('messages/@' + h, { before: c.a.before }), c.more.whois(h), c.a.about ? c.more.thing(c.me, c.a.about) : null]), name = title || (who && who.name) || h, no = c.not(r, name); if (no) return { ...no, tabs }; if (!who || r.missing || r.kind !== 'ai') return { title: name, tabs, no: Sx('SayThatConversationCannotBeOpened', "That {conversation} cannot be opened") };
  const items = r.items || [], last = items[items.length - 1], rows = [], can = !!r.connected && !r.stops, agreed = can && await c.more.agreed(c.me), by = r.lent;
  for (const x of items) {
    const words = x.type === 'act' ? '' : reads(x.text, x.known); if (words || (x.files || []).length) rows.push({ says: words, way: x.mine ? 'out' : 'in', who: x.mine ? undefined : x.by && x.by.name, when: c.ago(x.time) });
    for (const p of x.asked || []) { const open = p.can && (p.state === 'waiting' || p.stands === 'waiting'), with$ = { intent: x.id, n: p.n }; rows.push({ title: p.says, about: p.said || undefined, tone: open ? 'orange' : 'muted' }); if (open) rows.push({ does: { name: Sx('SayApprove', "Approve"), to: 'pms/act', with: { ...with$, approve: true }, main: true } }, { does: { name: Sx('SayDecline', "Decline"), to: 'pms/act', with: { ...with$, approve: false }, tone: 'red' } }); }
  }
  if (!rows.length && r.agent) { if (r.agent.about) rows.push({ words: r.agent.about, quiet: true }); if (agreed) for (const w of r.agent.asks || []) rows.push({ title: w, puts: w }); }
  if (can && !agreed) rows.push({ words: [by ? Sx('SayAnAIModelWritesTheAnswersOfWhatYouWriteHereG6arv', "{An AI model} writes the answers of {}. What you write here goes to {}, with what is looked up on {Mench} to answer you.", name, by.name) : Sx('SayAnAIModelWritesTheAnswersOfWhatYouWriteHereG9v0q', "{An AI model} writes the answers of {}. What you write here goes to the company that makes it, with what is looked up on {Mench} to answer you.", name), by && by.by ? Sx('SayPaysForItAndCanReadWhatYouAskAndWhatItAnswer0svo', "{} pays for it, and can read what you ask and what it answers.", by.by) : ''].filter(Boolean).join(' ') },
    { does: { name: Sx('SayIAgree', "I agree"), to: 'keep', with: { what: 'phoneAI', value: true }, main: true } });
  return { title: name, chat: true, tabs, rows, before: r.older ? c.here({ ...c.a, before: r.older }) : undefined, about: thing ? thing.name : undefined, why: can ? undefined : r.stops || Sx('SayNobodyAnswersHereForYouYet', "Nobody answers here for you yet"),
    write: can && agreed ? { who: who.id, names: thing ? [thing.is] : undefined, about: Sx('SayOnlyYouReadThis', "Only you read this") } : undefined, wait: last && last.mine ? 3 : undefined };
}
module.exports.talk = talk;
/** What these pages ask of Mench itself (`more` of 3901682.pages.js). talks: 3541686.own.js.  welcomes(site): the agent that welcomes there.  answers(me, id): whether it answers a member.  called(me, rows): what an entity a connection brought in is called to them.  agreed(me): whether they agreed to ask an AI model
    @param {any} at */
module.exports.asks = ({ q, pub, talks, welcomes, answers, called, readable, agreed, address: open = (/** @type {any} */ c) => c }) => {
  const named = async h => { const [u] = await mench.entities(q, { named: String(h).replace(/^@/, '') }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`); return u && { id: Number(u.id), handle: u.handle, name: u.name, cover: open(u.cover) }; };
  const agent = async (site, me) => { const a = me && await welcomes(site); return a && await answers(me, a.id) ? { id: Number(a.id), handle: a.handle, name: a.name, cover: open(a.cover || ''), about: a.about } : null; }, rows = async me => (await talks.index(me)).rows.filter(c => c.kind === 'ai' && !c.bare && c.last).sort((a, b) => b.last - a.last);
  return { agreed, whois: named, agent,
    robots: async me => (await talks.dress(me, (await rows(me)).slice(0, 60))).filter(Boolean).map(x => ({ ...x.with[0], cover: open(x.with[0].cover), says: x.last && (x.last.text || (x.last.act && x.last.act.said)), time: x.time, fresh: !x.read })),
    // how the chats with AI models stand, without what was said in them: the agent of the site, whether there is any other, how many were not looked at yet, and a mark of how the one with that agent stands
    async stand(site, me) { const [a, all] = await Promise.all([agent(site, me), rows(me)]), own = a && all.find(c => Number(c.who[0]) === a.id); return { agent: a, others: all.length > (own ? 1 : 0), n: all.filter(c => !c.read).length, mark: own ? own.top + (own.read ? '' : '!') : '' }; },
    // what a chat is opened about, as this member calls it: nothing where they are not told its name, or may not open it
    async thing(me, name) {
      if (String(name)[0] === '#') { const [p] = await pub.titled(q, await mench.intents(q, { named: String(name).slice(1), if: readable(me) }, `p.id, ${pub.TITLE_PLAIN('p.body')} AS title`)); return p ? { name: p.title || name, is: { intent_out: Number(p.id) } } : null; }
      const u = await named(name), its = u && await called(me, [u]), says = its && its.has(u.id) ? its.get(u.id) : u && u.name; return says ? { name: says, is: { entity_in: u.id } } : null;
    } };
};
// who else is writing to this guest, as the site says it (`writing`, 3541686.js)
const writes = x => { const all = x.writing || []; return all.length ? (all.length === 1 ? Sx('SayIsWriting5eun', "{} is writing", all[0].name) : Sx('SayAreWriting99xj', "{} are writing", all.map(w => w.name).join(', '))) : ''; };
/** the conversations with guests that stand in one way, the newest first */
async function list(c) {
  const state = TABS.includes(c.a.state) ? c.a.state : 'pending', r = await c.read('inbox', { kind: 'Conversations', state, before: c.a.before }), title = (await c.called('Guests')).name, no = c.not(r, title); if (no) return no;
  const names = new Map((await c.menu('MessagesTabs')).map(t => [t.key, t.name])), n = { pending: r.pending, done: r.done, snoozed: r.snoozed };
  const says = x => (x.last.act ? flat(x.last.act.said) || Sx('SayReview', "{Review}") : (x.last.mine ? Sx('SayYou0yqt', "You:") + ' ' : x.last.way === 'out' && x.last.who ? x.last.who + ': ' : '') + flat(x.last.text));
  const ids = await c.numbersOf(r.threads.map(x => x.tag));
  return { title, tabs: TABS.filter(k => names.has(k)).map(k => ({ name: names.get(k), at: c.here({ state: k }), on: k === state || undefined, n: k === 'done' ? undefined : n[k] || undefined })),
    rows: r.threads.length ? r.threads.map(x => ({ title: x.called || x.title, about: [x.listing && x.listing.name, x.snoozed ? Sx('SaySnoozedUntil3mhs', "Snoozed until {}", c.ago(x.snoozed)) : ''].filter(Boolean).join(' · ') || undefined, more: writes(x) || says(x), when: c.ago(x.time), cover: x.way && x.way.cover, fresh: !x.read || undefined, tone: x.priority ? 'red' : undefined, thread: ids.get(x.tag), done: x.done || undefined, at: c.here({ thread: x.tag }) }))
      : [{ words: state === 'pending' ? Sx('SayNothingIsPending', "Nothing is pending") : state === 'snoozed' ? Sx('SayNothingIsSnoozed', "Nothing is snoozed") : Sx('SayNothingDoneYet', "Nothing done yet"), quiet: true }], next: r.more ? c.here({ state, before: r.more }) : undefined };
}
/** one conversation */
async function one(c) {
  const tag = String(c.a.thread).replace(/^#/, ''), [r, by] = await Promise.all([c.read('messages/in:' + tag, { before: c.a.before }), c.read('msg/thread', { thread: tag }).catch(() => null)]), no = c.not(r); if (no) return no; if (r.missing || r.view || !r.tag) return { no: Sx('SayThatConversationCannotBeOpened', "That {conversation} cannot be opened") };
  const about = kind => (r.about || []).find(u => u.kind === kind), home = about('Listing'), booking = about('Reservation'), stay = r.stay, guests = stay && stay.guests ? (stay.guests === 1 ? Sx('Say1Guest8u8q', "1 {guest}") : Sx('SayGuests4wwl', "{} {guests}", c.n(stay.guests))) : '', menus = new Map([...await c.menu('ActionsThatCount'), ...await c.menu('ActionsOnlyShown')].map(x => [x.key, x.name]));
  const rows = r.items.map(x => { const note = x.type !== 'msg' || x.way === 'note', words = x.type === 'msg' ? x.text : String(x.said || '').trim() || menus.get(x.kind) || ''; return words ? { says: words, way: note ? 'note' : x.way, who: note ? undefined : x.way === 'in' ? r.called || x.who : (x.by && x.by.name) || x.who || undefined, when: c.ago(x.time || x.at) } : null; }).filter(Boolean); if (writes(r)) rows.push({ words: writes(r), quiet: true });
  const g = r.genie && r.genie.state === 'read' && r.genie.current && r.genie.reply ? r.genie : null, can = by && by.can && by.can.text, id = can ? await c.numberOf(r.tag) : 0, way = ((by && by.ways) || [])[0];
  return { title: r.called || r.title, about: [home && home.name, stay ? c.days(stay.in, stay.out) : '', guests].filter(Boolean).join(' · ') || undefined, chat: true, done: r.done || undefined, thread: await c.numberOf(r.tag) || undefined, before: r.older ? c.here({ thread: r.tag, before: r.older }) : undefined, rows,
    leads: [home && { title: home.name, at: c.to(3900242, { listing: home.handle }) }, booking && { title: Sx('SayOpenTheReservation', "Open the {reservation}"), at: c.to(3900264, { booking: booking.handle }) }].filter(Boolean),
    why: can ? undefined : (by && by.why) || undefined,
    write: id ? { to: id, text: g ? g.reply : undefined, about: g ? Sx('SayGenieWroteThisAnswerChangeItOrSendItAsItIs8ius', "{Genie} wrote this answer. Change it, or send it as it is") : way ? Sx('SayGoesToTheGuestBy8w00', "Goes to the {guest} by {}", way.name) : undefined, by: g ? g.reading : undefined } : undefined };
}
