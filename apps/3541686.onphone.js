// App 3541686 on mench.com: Messages (@Messages): what guests write, as pages of a phone app (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* The chats with people and the groups of projects are drawn by a phone itself, out of the messages it holds (3901682.phone.js). The conversations with guests are pages: the list of them, by how they stand, and one of them
   with what was said and what happened, the home and the stay it is about, and where Genie AI wrote an answer that waits for somebody, that answer to be sent, changed or set aside.

   An answer is written on the phone as what it is, an intent that answers the first one of the conversation, so it waits there without a signal as anything else does, and goes out through whatever brought the conversation in
   (`answer`, 3901682.phone.js). Done and pending are said the same way, and each line of the list says the number of that intent, so a phone takes the line out as somebody presses it: a mention of @PMSConversationDone by that first intent, or its being taken back. */
const Sx = require('../say');
const TABS = ['pending', 'done', 'snoozed'], flat = s => String(s || '').replace(/\s+/g, ' ').trim();

module.exports = async c => (c.a.thread ? one(c) : list(c));
/** the conversations with guests that stand in one way, the newest first */
async function list(c) {
  const state = TABS.includes(c.a.state) ? c.a.state : 'pending', r = await c.read('inbox', { kind: 'Conversations', state, before: c.a.before }), title = (await c.called('Guests')).name, no = c.not(r, title); if (no) return no;
  const names = new Map((await c.menu('MessagesTabs')).map(t => [t.key, t.name])), n = { pending: r.pending, done: r.done, snoozed: r.snoozed };
  const says = x => (x.last.act ? flat(x.last.act.said) || Sx('SayReview', "{Review}") : (x.last.mine ? Sx('SayYou0yqt', "You:") + ' ' : x.last.way === 'out' && x.last.who ? x.last.who + ': ' : '') + flat(x.last.text));
  const ids = await c.numbersOf(r.threads.map(x => x.tag));
  return { title, tabs: TABS.filter(k => names.has(k)).map(k => ({ name: names.get(k), at: c.here({ state: k }), on: k === state || undefined, n: k === 'done' ? undefined : n[k] || undefined })),
    rows: r.threads.length ? r.threads.map(x => ({ title: x.called || x.title, about: [x.listing && x.listing.name, x.snoozed ? Sx('SaySnoozedUntil3mhs', "Snoozed until {}", c.ago(x.snoozed)) : ''].filter(Boolean).join(' · ') || undefined, more: says(x), when: c.ago(x.time), cover: x.way && x.way.cover, fresh: !x.read || undefined, tone: x.priority ? 'red' : undefined, thread: ids.get(x.tag), done: x.done || undefined, at: c.here({ thread: x.tag }) }))
      : [{ words: state === 'pending' ? Sx('SayNothingIsPending', "Nothing is pending") : state === 'snoozed' ? Sx('SayNothingIsSnoozed', "Nothing is snoozed") : Sx('SayNothingDoneYet', "Nothing done yet"), quiet: true }], next: r.more ? c.here({ state, before: r.more }) : undefined };
}
/** one conversation */
async function one(c) {
  const tag = String(c.a.thread).replace(/^#/, ''), [r, by] = await Promise.all([c.read('messages/in:' + tag, { before: c.a.before }), c.read('msg/thread', { thread: tag }).catch(() => null)]), no = c.not(r); if (no) return no; if (r.missing || r.view || !r.tag) return { no: Sx('SayThatConversationCannotBeOpened', "That {conversation} cannot be opened") };
  const about = kind => (r.about || []).find(u => u.kind === kind), home = about('Listing'), booking = about('Reservation'), stay = r.stay, guests = stay && stay.guests ? (stay.guests === 1 ? Sx('Say1Guest8u8q', "1 {guest}") : Sx('SayGuests4wwl', "{} {guests}", c.n(stay.guests))) : '', menus = new Map([...await c.menu('ActionsThatCount'), ...await c.menu('ActionsOnlyShown')].map(x => [x.key, x.name]));
  const rows = r.items.map(x => { const note = x.type !== 'msg' || x.way === 'note', words = x.type === 'msg' ? x.text : String(x.said || '').trim() || menus.get(x.kind) || ''; return words ? { says: words, way: note ? 'note' : x.way, who: note ? undefined : x.way === 'in' ? r.called || x.who : (x.by && x.by.name) || x.who || undefined, when: c.ago(x.time || x.at) } : null; }).filter(Boolean);
  const g = r.genie && r.genie.state === 'read' && r.genie.current && r.genie.reply ? r.genie : null, can = by && by.can && by.can.text, id = can ? await c.numberOf(r.tag) : 0, way = ((by && by.ways) || [])[0];
  return { title: r.called || r.title, about: [home && home.name, stay ? c.days(stay.in, stay.out) : '', guests].filter(Boolean).join(' · ') || undefined, chat: true, done: r.done || undefined, thread: await c.numberOf(r.tag) || undefined, before: r.older ? c.here({ thread: r.tag, before: r.older }) : undefined, rows,
    leads: [home && { title: home.name, at: c.to(3900242, { listing: home.handle }) }, booking && { title: Sx('SayOpenTheReservation', "Open the {reservation}"), at: c.to(3900264, { booking: booking.handle }) }].filter(Boolean),
    why: can ? undefined : (by && by.why) || undefined,
    write: id ? { to: id, text: g ? g.reply : undefined, about: g ? Sx('SayGenieWroteThisAnswerChangeItOrSendItAsItIs8ius', "{Genie} wrote this answer. Change it, or send it as it is") : way ? Sx('SayGoesToTheGuestBy8w00', "Goes to the {guest} by {}", way.name) : undefined, by: g ? g.reading : undefined } : undefined };
}
